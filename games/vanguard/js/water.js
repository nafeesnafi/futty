// Water surfaces for the campaign: the Bay of Bengal off Patenga (M1, M4) and the Karnaphuli river edge (M3).
//
//   VG.Water.create({ width, depth, y, kind: 'sea'|'river', center: [x, z], shoreLine, posts, gfx, amp })
//     -> { mesh, uniforms, update(dt), heightAt(x, z), setLevel(y), setFoamFront(k), setShoreShift(m) }
//   shoreLine: { at: [x, z], normal: [nx, nz] }  a straight shore; normal points out over the water.
//              Depth tint and shore foam follow the distance from it.
//   posts:     [[x, z, radius], ...] (up to 8) stakes or blocks standing in the water: foam rings round them.
//
// One MeshStandardMaterial patched with onBeforeCompile, so the engine's lights, flashlight, scene environment
// (sky reflection with Fresnel), fog and tone mapping all apply as usual. On top of it:
//   - sea swell: vertex displacement by a few directional sine waves (gfx >= 1 only; gfx 0 stays flat)
//   - small ripples: two scrolling, procedurally generated normal maps (no texture downloads)
//   - depth tint (shallow -> deep away from the shore), foam at the shore, round posts and on wave crests
//   - a foam front and a moving shoreline for the M4 surge (setFoamFront / setShoreShift)
//   - (gfx >= 1) shallows: the sea floor seen through clear water, with animated procedural caustics. Depth comes
//     from o.floor = { at(x, z) -> ground height, rect: [x0, z0, x1, z1], res } (baked once into a small texture)
//     or, without it, from the distance to shoreLine. Each update() also tells VG.MatFX where the water is, so
//     sand and walls just above / below the waterline get caustics too (VG.Render switches that off on Low).
// The material opts out of VG.MatFX weathering (userData.noFX): it is water, it is already wet.
// Pure helpers (wave height, the mission look table, a seeded RNG) also run in node: test/campaign-*.test.js.
(function (root) {
  const VG = root.VG = root.VG || {};
  const W = VG.Water = VG.Water || {};

  // ---------- pure helpers ----------
  // swell components: direction (unit, x/z), wavelength (m), relative amplitude, speed factor, phase.
  // Relative amplitudes sum to 1, so |waveHeight| <= amp.
  const WAVES = [
    { d: [0.12, 0.99], len: 34, a: 0.42, s: 1.0, p: 0.0 },
    { d: [-0.42, 0.91], len: 17, a: 0.27, s: 1.05, p: 1.7 },
    { d: [0.55, 0.83], len: 9.5, a: 0.19, s: 1.1, p: 4.1 },
    { d: [-0.8, 0.6], len: 5.2, a: 0.12, s: 1.2, p: 2.6 },
  ];
  const G = 9.81;
  for (const w of WAVES) {
    const l = Math.hypot(w.d[0], w.d[1]); w.d = [w.d[0] / l, w.d[1] / l];
    w.k = 2 * Math.PI / w.len;
    w.w = Math.sqrt(G * w.k) * w.s; // deep-water dispersion: long waves travel faster
  }
  // height of the swell at a world point (metres), amp = largest possible height
  function waveHeight(x, z, t, amp) {
    if (!amp) return 0;
    let h = 0;
    for (const w of WAVES) h += w.a * Math.sin((w.d[0] * x + w.d[1] * z) * w.k - w.w * t + w.p);
    return h * amp;
  }
  // slope (dh/dx, dh/dz) of the swell, for normals and bobbing boats
  function waveSlope(x, z, t, amp) {
    let sx = 0, sz = 0;
    if (amp) for (const w of WAVES) {
      const c = w.a * w.k * Math.cos((w.d[0] * x + w.d[1] * z) * w.k - w.w * t + w.p);
      sx += c * w.d[0]; sz += c * w.d[1];
    }
    return [sx * amp, sz * amp];
  }
  // signed distance from a shoreLine ({at, normal}): > 0 over the water
  function shoreDist(x, z, shore, shift) {
    if (!shore) return 1e4;
    const n = shore.normal, l = Math.hypot(n[0], n[1]) || 1;
    return ((x - shore.at[0]) * n[0] + (z - shore.at[1]) * n[1]) / l + (shift || 0);
  }
  // deterministic RNG (mulberry32): seeded placement of props
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // the look of each campaign mission (read by campaign.js). preset = VG.Sky preset; wet = street wetness 0..1;
  // ground = PBR set under the level; water = the water body; finale = the preset the last scene changes to.
  const MISSIONS = [
    { id: 'm1', place: 'Patenga shore post, night, rain', preset: 'night', wet: 0.85, rain: 0.4, exposure: 0.72,
      ground: 'worn_asphalt', groundTile: 5, water: { kind: 'sea', amp: 0.34 } },
    { id: 'm2', place: 'Riverside street block, night', preset: 'night', wet: 0.8, rain: 0.2, exposure: 0.8,
      ground: 'worn_asphalt', groundTile: 5, water: null },
    { id: 'm3', place: 'River edge and mudflat, overcast', preset: 'overcast', wet: 0.6, rain: 0.1, exposure: 0.9,
      ground: 'brown_mud_dry', groundTile: 4, water: { kind: 'river', amp: 0 } },
    { id: 'm4', place: 'Patenga sea wall, dusk to dawn', preset: 'golden', finale: 'overcast', wet: 0.4, rain: 0.3, exposure: 0.8,
      ground: 'worn_patterned_pavers', groundTile: 3, water: { kind: 'sea', amp: 0.26 } },
  ];
  // colours (linear-ish sRGB hex) per water kind
  const KINDS = {
    sea: { deep: 0x0b1a1e, shallow: 0x23403f, foam: 0xd8dedc, rough: 0.05, detail: 0.55, scale1: 0.11, scale2: 0.31, flow: [0.05, 0.12], depthFade: 22, foamW: 3.2, crest: 1 },
    river: { deep: 0x1d2117, shallow: 0x3f3d2a, foam: 0x9d9a86, rough: 0.09, detail: 0.32, scale1: 0.16, scale2: 0.47, flow: [0, -0.35], depthFade: 14, foamW: 0.9, crest: 0 },
  };
  Object.assign(W, { WAVES, waveHeight, waveSlope, shoreDist, rng, MISSIONS, KINDS });
  W._test = { WAVES, waveHeight, waveSlope, shoreDist, rng, MISSIONS, KINDS };
  if (typeof root.THREE === 'undefined' || !root.document) return; // node: helpers only

  // ======================================================================================================
  // runtime (browser)
  // ======================================================================================================
  const THREE = root.THREE;

  // tileable ripple normal map + foam noise in alpha, made once (256^2: a few ms)
  let normTex = null;
  function rippleTexture() {
    if (normTex) return normTex;
    const N = 256, h = new Float32Array(N * N), foam = new Float32Array(N * N), R = rng(9127);
    const comps = [];
    for (let i = 0; i < 26; i++) {
      const fx = Math.round((R() - 0.5) * 2 * (2 + i * 0.6)), fy = Math.round((R() - 0.5) * 2 * (2 + i * 0.6));
      if (!fx && !fy) continue;
      comps.push([fx, fy, 1 / Math.pow(Math.hypot(fx, fy), 1.25), R() * 6.283]);
    }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let v = 0;
      for (const c of comps) v += c[2] * Math.sin(6.2832 * (c[0] * x + c[1] * y) / N + c[3]);
      h[y * N + x] = v;
    }
    // foam: tileable value noise, a few octaves
    for (const [cells, amp] of [[8, 0.5], [16, 0.3], [32, 0.2]]) {
      const lat = new Float32Array(cells * cells).map(() => R());
      const at = (i, j) => lat[((j % cells + cells) % cells) * cells + ((i % cells + cells) % cells)];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const fx = x / N * cells, fy = y / N * cells, i = Math.floor(fx), j = Math.floor(fy);
        let u = fx - i, v = fy - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
        const a = at(i, j) + (at(i + 1, j) - at(i, j)) * u, b = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * u;
        foam[y * N + x] += (a + (b - a) * v) * amp;
      }
    }
    const data = new Uint8Array(N * N * 4), k = 0.9;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x;
      const dx = (h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N]) * k;
      const dy = (h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]) * k;
      const l = Math.hypot(dx, dy, 1);
      data[i * 4] = Math.round((-dx / l * 0.5 + 0.5) * 255);
      data[i * 4 + 1] = Math.round((-dy / l * 0.5 + 0.5) * 255);
      data[i * 4 + 2] = Math.round((1 / l * 0.5 + 0.5) * 255);
      data[i * 4 + 3] = Math.round(Math.min(1, foam[i]) * 255);
    }
    normTex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
    normTex.wrapS = normTex.wrapT = THREE.RepeatWrapping;
    normTex.magFilter = THREE.LinearFilter; normTex.minFilter = THREE.LinearMipmapLinearFilter;
    normTex.generateMipmaps = true; normTex.anisotropy = 4; normTex.needsUpdate = true;
    return normTex;
  }

  // the swell, generated from WAVES so the shader and waveHeight() agree exactly
  function waveGLSL() {
    const f = (v) => (Number.isInteger(v) ? v.toFixed(1) : String(+v.toFixed(6)));
    return WAVES.map((w) =>
      `{ float ph = dot(vec2(${f(w.d[0])}, ${f(w.d[1])}), wp.xz) * ${f(w.k)} - ${f(w.w)} * wTime + ${f(w.p)};
         wh += ${f(w.a)} * sin(ph); wd += ${f(w.a * w.k)} * cos(ph) * vec2(${f(w.d[0])}, ${f(w.d[1])}); }`).join('\n');
  }

  const VERT_PARS = `
    uniform float wTime, wAmp;
    varying vec3 vWPos; varying vec3 vWN; varying float vWH;
  `;
  const VERT_MAIN = `
    vec4 wp = modelMatrix * vec4(transformed, 1.0);
    float wh = 0.0; vec2 wd = vec2(0.0);
    if (wAmp > 0.0) {
      ${'WAVES'}
    }
    wh *= wAmp; wd *= wAmp;
    transformed.y += wh;
    vWH = wAmp > 0.0 ? wh / wAmp : 0.0;
    vWN = normalize(vec3(-wd.x, 1.0, -wd.y));
    vWPos = wp.xyz + vec3(0.0, wh, 0.0);
  `;
  const FRAG_PARS = `
    uniform float wTime, wAmp, wDetail, wScale1, wScale2, wDepthFade, wFoamW, wFront, wShift, wCrest, wPostN;
    uniform vec2 wFlow; uniform vec3 wShore, wDeep, wShallow, wFoamCol; uniform vec3 wPosts[8];
    uniform sampler2D wNorm, wFloor; uniform vec4 wFloorRect; uniform float wFloorOn, wCaust, wMark; uniform vec3 wSand, wTurq;
    varying vec3 vWPos; varying vec3 vWN; varying float vWH;
    float wFoam = 0.0;
  `;
  // depth tint and foam (after the base colour)
  const FRAG_COLOR = `
    {
      vec2 xz = vWPos.xz;
      float sd = dot(xz, wShore.xy) + wShore.z + wShift;       // distance from the shore, > 0 over water
      float nz = texture2D(wNorm, xz * 0.045 + wFlow * wTime * 0.05).a;
      float nz2 = texture2D(wNorm, xz * 0.13 - wFlow.yx * wTime * 0.07 + 0.37).a;
      float n = nz * 0.6 + nz2 * 0.4;
      vec3 water = mix(wShallow, wDeep, smoothstep(0.0, wDepthFade, sd + (n - 0.5) * 4.0));
      // shore foam: a band that breaks up with noise and pulses as the swash runs in and out
      float band = 1.0 - smoothstep(0.0, wFoamW * (0.6 + n), sd);
      float swash = 0.55 + 0.45 * sin(sd * 1.7 - wTime * 1.3 + n * 5.0);
      float f = band * smoothstep(0.25, 0.65, n + band * 0.35) * swash;
      // round posts and blocks standing in the water
      for (int i = 0; i < 8; i++) {
        if (float(i) >= wPostN) break;
        float d = length(xz - wPosts[i].xy) - wPosts[i].z;
        f = max(f, (1.0 - smoothstep(0.0, 0.9, d)) * smoothstep(0.3, 0.7, nz2 + 0.25));
      }
      // whitecaps on the swell crests
      f = max(f, wCrest * smoothstep(0.55, 0.95, vWH) * smoothstep(0.45, 0.8, n));
      // the surge: a churned front and streaks of foam everywhere near the shore
      f = max(f, wFront * (1.0 - smoothstep(0.0, 3.0 + n * 4.0, abs(sd - 1.0))) * smoothstep(0.3, 0.6, n));
      f = max(f, wFront * 0.5 * smoothstep(0.62, 0.8, nz2) * (1.0 - smoothstep(0.0, 30.0, sd)));
      water = mix(water, vec3(0.16, 0.14, 0.1), wFront * 0.6 * (1.0 - smoothstep(0.0, 40.0, sd))); // churned sand
      wFoam = clamp(f, 0.0, 1.0);
      diffuseColor.rgb = mix(water, wFoamCol, wFoam);
      #ifdef W_CAUST
      if (wCaust > 0.001) {
        // shallows: the floor seen through the water, lit by caustics, absorbed toward the deep colour
        float dep = wFloorOn > 0.5 ? texture2D(wFloor, (xz - wFloorRect.xy) * wFloorRect.zw).r * 12.0 : max(sd, 0.0) * 0.12 + 0.4;
        float sh = 1.0 - smoothstep(0.3, 4.5, dep + (n - 0.5) * 1.0);
        if (sh > 0.001) {
          vec2 cw = (texture2D(wNorm, xz * 0.021 + wTime * 0.004).xy - 0.5) * 0.9;
          float ca = texture2D(wNorm, xz * 0.16 + cw + vec2(wTime * 0.045, wTime * 0.016)).a;
          float cb = texture2D(wNorm, xz * 0.21 - cw + vec2(-wTime * 0.024, wTime * 0.05) + 0.43).a;
          float r = clamp(1.0 - abs(ca - cb) * 5.5, 0.0, 1.0);
          float cst = r * r * r * (1.0 - smoothstep(0.5, 7.0, dep));
          vec3 floorC = wSand * (0.6 + cst * 1.5);
          vec3 seen = mix(floorC, wTurq, smoothstep(0.0, 2.2, dep));
          diffuseColor.rgb = mix(diffuseColor.rgb, seen, sh * (1.0 - wFoam) * wCaust * 0.9);
        }
      }
      #endif
    }
  `;
  const FRAG_ROUGH = `
    roughnessFactor = mix(roughnessFactor, 0.75, wFoam);
  `;
  // ripples: two scrolling normal maps over the swell normal (world space -> view space)
  const FRAG_NORMAL = `
    {
      vec2 xz = vWPos.xz;
      float dist = length(vWPos - cameraPosition);
      vec3 a = texture2D(wNorm, xz * wScale1 + wFlow * wTime * 0.6).xyz * 2.0 - 1.0;
      vec3 b = texture2D(wNorm, xz * wScale2 * vec2(1.0, 1.3) + vec2(wFlow.y, -wFlow.x) * wTime * 0.5 + 0.21).xyz * 2.0 - 1.0;
      float k = wDetail * (1.0 - 0.6 * smoothstep(20.0, 160.0, dist)) * (1.0 - wFoam * 0.7);
      vec3 nW = normalize(vWN + vec3(a.x + b.x, 0.0, a.y + b.y) * k);
      normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);
    }
  `;

  W.create = function (o) {
    o = o || {};
    const kind = KINDS[o.kind] ? o.kind : 'sea', K = KINDS[kind];
    const gfx = o.gfx != null ? +o.gfx : (VG.Game && VG.Game.settings ? +VG.Game.settings.gfx : 2);
    const width = o.width || 200, depth = o.depth || 200;
    const amp = gfx >= 1 ? (o.amp != null ? o.amp : (kind === 'sea' ? 0.3 : 0)) : 0;
    // swell needs vertices: ~2-3 m spacing for the sea on Medium+, a single quad otherwise
    const seg = amp > 0 ? (gfx >= 2 ? 2.4 : 3.6) : 0;
    const sx = seg ? Math.min(256, Math.ceil(width / seg)) : 1, sz = seg ? Math.min(160, Math.ceil(depth / seg)) : 1;
    const geo = new THREE.PlaneGeometry(width, depth, sx, sz);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({ color: K.deep, roughness: o.roughness != null ? o.roughness : K.rough, metalness: 0, envMapIntensity: o.envIntensity != null ? o.envIntensity : 1.0 });
    mat.userData.noFX = true;
    const shore = o.shoreLine;
    const sn = shore ? (() => { const n = shore.normal, l = Math.hypot(n[0], n[1]) || 1; return [n[0] / l, n[1] / l]; })() : [0, 1];
    const posts = (o.posts || []).slice(0, 8);
    const U = {
      wTime: { value: 0 }, wAmp: { value: amp }, wDetail: { value: o.detail != null ? o.detail : K.detail },
      wScale1: { value: K.scale1 }, wScale2: { value: K.scale2 }, wFlow: { value: new THREE.Vector2(o.flow ? o.flow[0] : K.flow[0], o.flow ? o.flow[1] : K.flow[1]) },
      wShore: { value: shore ? new THREE.Vector3(sn[0], sn[1], -(shore.at[0] * sn[0] + shore.at[1] * sn[1])) : new THREE.Vector3(0, 0, 1e4) },
      wDeep: { value: new THREE.Color(o.deep != null ? o.deep : K.deep) }, wShallow: { value: new THREE.Color(o.shallow != null ? o.shallow : K.shallow) },
      wFoamCol: { value: new THREE.Color(K.foam) }, wDepthFade: { value: K.depthFade }, wFoamW: { value: o.foamWidth != null ? o.foamWidth : K.foamW },
      wFront: { value: 0 }, wShift: { value: 0 }, wCrest: { value: amp > 0 ? K.crest : 0 },
      wPosts: { value: Array.from({ length: 8 }, (_, i) => new THREE.Vector3(...(posts[i] || [1e5, 1e5, 0]))) }, wPostN: { value: posts.length },
      wNorm: { value: rippleTexture() },
      wFloor: { value: null }, wFloorRect: { value: new THREE.Vector4(0, 0, 1, 1) }, wFloorOn: { value: 0 },
      wCaust: { value: gfx >= 1 && o.caustics !== false ? 1 : 0 }, wSand: { value: new THREE.Color(o.sand != null ? o.sand : 0x8c7b5a) },
      wTurq: { value: new THREE.Color(o.turquoise != null ? o.turquoise : (kind === 'sea' ? 0x13605e : 0x3a5a48)) },
      wMark: { value: 1 }, // 0.5 marks water pixels for the post pipeline's screen-space reflections (VG.Post.ssr)
    };
    const caust = U.wCaust.value > 0;
    if (caust && o.floor && o.floor.at && o.floor.rect) {
      // sea depth (0..12 m) baked once; land and deep water both clamp
      const fr = o.floor.rect, res = o.floor.res || 512, data = new Uint8Array(res * res * 4), sy = o.y || 0;
      for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) {
        const x = fr[0] + (i + 0.5) / res * (fr[2] - fr[0]), z = fr[1] + (j + 0.5) / res * (fr[3] - fr[1]);
        const d = Math.max(0, Math.min(1, (sy - o.floor.at(x, z)) / 12));
        data[(j * res + i) * 4] = Math.round(d * 255); data[(j * res + i) * 4 + 3] = 255;
      }
      const ft = new THREE.DataTexture(data, res, res, THREE.RGBAFormat);
      ft.magFilter = ft.minFilter = THREE.LinearFilter; ft.needsUpdate = true;
      U.wFloor.value = ft; U.wFloorOn.value = 1;
      U.wFloorRect.value.set(fr[0], fr[1], 1 / (fr[2] - fr[0]), 1 / (fr[3] - fr[1]));
    }
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_PARS)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT_MAIN.replace('WAVES', waveGLSL()));
      sh.fragmentShader = (caust ? '#define W_CAUST\n' : '') + sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_PARS)
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + FRAG_COLOR)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + FRAG_ROUGH)
        .replace('#include <normal_fragment_maps>', FRAG_NORMAL)
        .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n  gl_FragColor.a = wMark;');
    };
    mat.customProgramCacheKey = () => 'vgWater4' + (caust ? 'c' : '');
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'vgWater-' + kind;
    const c = o.center || [0, 0];
    mesh.position.set(c[0], o.y || 0, c[1]);
    mesh.receiveShadow = gfx >= 1; mesh.castShadow = false;
    mesh.frustumCulled = amp === 0; // displaced: the bounding box is too flat
    let shift = 0;
    return {
      mesh, uniforms: U, kind, amp,
      update(dt) {
        U.wTime.value += dt || 0;
        // follows the live graphics level (auto-quality can drop to Low without rebuilding the water)
        const gNow = VG.Game && VG.Game.settings ? +VG.Game.settings.gfx : gfx;
        U.wCaust.value = caust && gNow >= 1 ? 1 : 0;
        U.wMark.value = VG.Post && VG.Post.active && VG.Post.ssr ? 0.5 : 1;
        // caustics on nearby surfaces: VG.Render zeroes this when no water has reported for a while
        if (U.wCaust.value && VG.Render && VG.Render.waterSeen) VG.Render.waterSeen(mesh.position.y, U.wShore.value, U.wShift.value);
      },
      time: () => U.wTime.value,
      // the water's surface height at a world point (boats, splashes)
      heightAt(x, z) { return mesh.position.y + waveHeight(x, z, U.wTime.value, amp); },
      slopeAt(x, z) { return waveSlope(x, z, U.wTime.value, amp); },
      setLevel(y) { mesh.position.y = y; },
      setFoamFront(k) { U.wFront.value = Math.max(0, Math.min(1, k)); },
      setShoreShift(m) { shift = m; U.wShift.value = m; },
      shoreDist(x, z) { return shoreDist(x, z, shore, shift); },
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
