// Visual effects: tracer ribbons, muzzle flashes, lit volumetric-looking smoke, per-surface bullet impacts (dust and
// chips, metal sparks, wood splinters), tumbling brass, blood, decals, explosions with rising smoke columns.
// Everything is pooled so firing never allocates meshes (or option objects) mid-match.
(function () {
  const VG = window.VG = window.VG || {};
  const F = VG.FX = {};
  let scene, q = 1, tracers = [], sprites = [], decals = [], decalIdx = 0, splats = [], splatIdx = 0;
  let pts, ptsGeo, pPos, pCol, pVel, pLife, pFloor, pCount = 700, pNext = 0, pLive = 0;
  let spk, spkGeo, sPos, sCol, sVel, sLife, sMax, sFloor, sBase, sCount = 220, sNext = 0, sLive = 0;
  let bodies = [], brassNext = 0, chunkNext = 0, BRASS = 40, CHUNKS = 36, chunkMats = {}, chunkGeo, splinterGeo;
  let flashLight, flashT = 0, time = 0;
  F.shake = 0;

  const v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), tc = new THREE.Color();

  // two crossed quads along +Z (tail at z=0, head at z=1) so a tracer reads as a ribbon from any angle
  function ribbonGeo(w) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([
      -w, 0, 0, w, 0, 0, -w, 0, 1, w, 0, 1,
      0, -w, 0, 0, w, 0, 0, -w, 1, 0, w, 1], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0, 0, 1, 1, 1, 0, 0, 1, 0], 2));
    g.setIndex([0, 1, 2, 2, 1, 3, 4, 5, 6, 6, 5, 7]);
    return g;
  }

  // ---------- soft lit smoke: one instanced draw of camera-facing puffs ----------
  // The puff atlas (2x2 cells) is a union of spheres ("cauliflower" billows): RG = normal, B = thickness, A = density.
  // The shader lights each puff with the level's sun (wrap diffuse + forward scattering) and sky/ground ambient,
  // fogs it like the world and fades puffs that get close to the camera. Sorted back to front on the CPU.
  function hash(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function vnoise(x, y, s) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), w = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
  }
  let puffTex = null, smokeMat = null;
  function puffAtlas() {
    if (puffTex) return puffTex;
    const S = 256, C = 128, d = new Uint8Array(S * S * 4);
    for (let cell = 0; cell < 4; cell++) {
      const ox = (cell & 1) * C, oy = (cell >> 1) * C, sph = [];
      let seed = 1234 + cell * 977;
      const r = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
      for (let i = 0; i < 11; i++) { const a = r() * 6.283, dd = Math.sqrt(r()) * 0.42; sph.push([Math.cos(a) * dd, Math.sin(a) * dd * 0.9, 0.2 + r() * 0.24]); }
      for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) {
        const u = (x + 0.5) / C * 2 - 1, w = (y + 0.5) / C * 2 - 1;
        let best = 0, nx = 0, ny = 0, nz = 1;
        for (const s of sph) {
          const dx = u - s[0], dy = w - s[1], h2 = s[2] * s[2] - dx * dx - dy * dy;
          if (h2 > 0) { const h = Math.sqrt(h2); if (h > best) { best = h; nx = dx / s[2]; ny = dy / s[2]; nz = h / s[2]; } }
        }
        const n1 = vnoise(u * 5 + cell * 7, w * 5, 3) * 0.6 + vnoise(u * 11, w * 11 + cell, 5) * 0.4;
        nx += (vnoise(u * 9 + 3, w * 9, 9) - 0.5) * 0.5; ny += (vnoise(u * 9, w * 9 + 3, 11) - 0.5) * 0.5;
        const l = Math.hypot(nx, ny, nz) || 1, rr = Math.hypot(u, w);
        const dens = Math.min(1, best / 0.2) * (0.5 + 0.5 * n1) * Math.max(0, Math.min(1, (0.98 - rr) / 0.2));
        const i = ((oy + y) * S + ox + x) * 4;
        d[i] = (nx / l * 0.5 + 0.5) * 255; d[i + 1] = (ny / l * 0.5 + 0.5) * 255; d[i + 2] = Math.min(1, best / 0.36) * 255; d[i + 3] = Math.max(0, Math.min(1, dens)) * 255;
      }
    }
    puffTex = new THREE.DataTexture(d, S, S, THREE.RGBAFormat);
    puffTex.magFilter = THREE.LinearFilter; puffTex.minFilter = THREE.LinearMipmapLinearFilter; puffTex.generateMipmaps = true; puffTex.needsUpdate = true;
    return puffTex;
  }
  function smokeMaterial() {
    if (smokeMat) return smokeMat;
    smokeMat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
        tPuff: { value: null }, sunDir: { value: new THREE.Vector3(0.4, 0.8, 0.3) }, sunCol: { value: new THREE.Color(1, 0.95, 0.85) },
        skyCol: { value: new THREE.Color(0.5, 0.55, 0.62) }, groundCol: { value: new THREE.Color(0.32, 0.28, 0.24) },
      }]),
      vertexShader: `
        attribute vec3 iPos; attribute vec4 iA; attribute vec4 iC;
        varying vec2 vUv; varying vec2 vRot; varying float vAlpha; varying vec3 vCol; varying float vEm; varying vec3 vView;
        #include <common>
        #include <fog_pars_vertex>
        void main() {
          vec4 mvPosition = modelViewMatrix * vec4(iPos, 1.0);
          float c = cos(iA.y), s = sin(iA.y);
          vec2 p = position.xy * iA.x;
          mvPosition.xy += vec2(c * p.x - s * p.y, s * p.x + c * p.y);
          vUv = uv * 0.5 + vec2(mod(iC.w, 2.0), floor(iC.w * 0.5)) * 0.5;
          vRot = vec2(c, s); vCol = iC.rgb; vEm = iA.w;
          vAlpha = iA.z * smoothstep(0.08, 0.35 + iA.x * 0.6, -mvPosition.z);
          vView = normalize(mvPosition.xyz);
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `
        uniform sampler2D tPuff; uniform vec3 sunDir, sunCol, skyCol, groundCol;
        varying vec2 vUv; varying vec2 vRot; varying float vAlpha; varying vec3 vCol; varying float vEm; varying vec3 vView;
        #include <common>
        #include <fog_pars_fragment>
        void main() {
          vec4 t = texture2D(tPuff, vUv);
          float a = t.a * vAlpha;
          if (a < 0.004) discard;
          vec2 nx = t.rg * 2.0 - 1.0;
          nx = vec2(vRot.x * nx.x - vRot.y * nx.y, vRot.y * nx.x + vRot.x * nx.y);
          vec3 n = normalize(vec3(nx, sqrt(max(0.04, 1.0 - dot(nx, nx)))));
          vec3 L = normalize((viewMatrix * vec4(sunDir, 0.0)).xyz);
          vec3 U = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
          float thick = t.b;
          float wrap = clamp(dot(n, L) * 0.55 + 0.45, 0.0, 1.0) * (1.0 - 0.4 * thick);
          float fwd = pow(max(dot(vView, L), 0.0), 6.0) * (1.1 - thick);
          vec3 amb = mix(groundCol, skyCol, clamp(dot(n, U) * 0.5 + 0.5, 0.0, 1.0));
          vec3 col = vCol * (amb + sunCol * (wrap + fwd * 1.4));
          col += vec3(1.0, 0.42, 0.1) * vEm * (0.25 + thick * thick * 1.5);
          gl_FragColor = vec4(col, a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
      transparent: true, depthWrite: false, fog: true,
    });
    smokeMat.uniforms.tPuff.value = puffAtlas();
    return smokeMat;
  }
  let SM = 0, smoke = null, smGeo, aPos, aA, aC, smOrder, smDist;
  const sm = {}; // struct of arrays
  function initSmoke() {
    SM = q === 0 ? 72 : q === 1 ? 160 : 256;
    for (const k of ['life', 'max', 's0', 's1', 'a0', 'rot', 'rotV', 'drag', 'rise', 'em', 'vr', 'grow']) sm[k] = new Float32Array(SM);
    sm.pos = new Float32Array(SM * 3); sm.vel = new Float32Array(SM * 3); sm.col = new Float32Array(SM * 3); sm.on = new Uint8Array(SM);
    sm.next = 0; sm.live = 0;
    smOrder = new Uint16Array(SM); smDist = new Float32Array(SM);
    smGeo = new THREE.InstancedBufferGeometry();
    const base = new THREE.PlaneGeometry(1, 1);
    smGeo.index = base.index; smGeo.setAttribute('position', base.attributes.position); smGeo.setAttribute('uv', base.attributes.uv);
    aPos = new THREE.InstancedBufferAttribute(new Float32Array(SM * 3), 3); aA = new THREE.InstancedBufferAttribute(new Float32Array(SM * 4), 4); aC = new THREE.InstancedBufferAttribute(new Float32Array(SM * 4), 4);
    for (const a of [aPos, aA, aC]) a.setUsage(THREE.DynamicDrawUsage);
    smGeo.setAttribute('iPos', aPos); smGeo.setAttribute('iA', aA); smGeo.setAttribute('iC', aC);
    smGeo.instanceCount = 0;
    smoke = new THREE.Mesh(smGeo, smokeMaterial()); smoke.frustumCulled = false; smoke.renderOrder = 5; scene.add(smoke);
  }
  // spawn one puff (positional args: no per-call allocation). col = linear albedo, em = fire glow
  function puff(x, y, z, vx, vy, vz, size0, size1, life, alpha, r, g, b, drag, rise, em) {
    let k = -1;
    for (let n = 0; n < SM; n++) { const i = (sm.next + n) % SM; if (!sm.on[i]) { k = i; break; } }
    if (k < 0) k = sm.next; // pool full: recycle the oldest slot in ring order
    sm.next = (k + 1) % SM;
    sm.on[k] = 1; sm.life[k] = 0; sm.max[k] = life; sm.s0[k] = size0; sm.s1[k] = size1; sm.a0[k] = alpha;
    sm.rot[k] = Math.random() * 6.283; sm.rotV[k] = (Math.random() - 0.5) * 0.6; sm.drag[k] = drag; sm.rise[k] = rise; sm.em[k] = em || 0;
    sm.vr[k] = (Math.random() * 4) | 0; sm.grow[k] = 1.6 + Math.random();
    sm.pos[k * 3] = x; sm.pos[k * 3 + 1] = y; sm.pos[k * 3 + 2] = z; sm.vel[k * 3] = vx; sm.vel[k * 3 + 1] = vy; sm.vel[k * 3 + 2] = vz;
    const sh = 0.92 + Math.random() * 0.16;
    sm.col[k * 3] = r * sh; sm.col[k * 3 + 1] = g * sh; sm.col[k * 3 + 2] = b * sh;
  }
  // light the smoke with whatever sun / hemisphere / fog the current level uses (looked up lazily, guarded)
  let sunLight = null, hemiLight = null, lightScan = 0;
  function scanLights() {
    sunLight = (VG.Game && VG.Game.sun && VG.Game.sun.parent) ? VG.Game.sun : null; hemiLight = null;
    if (!scene) return;
    scene.traverse(o => { if (!sunLight && o.isDirectionalLight) sunLight = o; if (!hemiLight && o.isHemisphereLight) hemiLight = o; });
  }
  function updateLighting() {
    const u = smokeMat.uniforms;
    if (sunLight) {
      u.sunDir.value.copy(sunLight.position); if (sunLight.target) u.sunDir.value.sub(sunLight.target.position);
      if (u.sunDir.value.lengthSq() < 1e-6) u.sunDir.value.set(0.4, 0.8, 0.3);
      u.sunDir.value.normalize();
      u.sunCol.value.copy(sunLight.color).multiplyScalar(Math.min(4, sunLight.intensity) * 0.36);
    } else u.sunCol.value.setRGB(0.3, 0.3, 0.32);
    if (hemiLight) {
      u.skyCol.value.copy(hemiLight.color).multiplyScalar(0.18 + hemiLight.intensity * 0.28);
      u.groundCol.value.copy(hemiLight.groundColor).multiplyScalar(0.18 + hemiLight.intensity * 0.28);
    } else { u.skyCol.value.setRGB(0.45, 0.5, 0.56); u.groundCol.value.setRGB(0.3, 0.27, 0.23); }
    if (scene && scene.fog) { tc.copy(scene.fog.color).multiplyScalar(0.35); u.skyCol.value.add(tc); u.groundCol.value.add(tc.multiplyScalar(0.6)); }
  }
  const camPos = new THREE.Vector3();
  function updateSmoke(dt) {
    if (!smoke) return;
    lightScan -= dt; if (lightScan <= 0 || (sunLight && !sunLight.parent)) { scanLights(); lightScan = 2; }
    updateLighting();
    const cam = VG.Game && VG.Game.camera;
    if (cam) camPos.setFromMatrixPosition(cam.matrixWorld); else camPos.set(0, 1.6, 0);
    const wx = 0.35, wz = 0.15, P = sm.pos, V = sm.vel;
    let live = 0;
    for (let k = 0; k < SM; k++) {
      if (!sm.on[k]) continue;
      sm.life[k] += dt;
      if (sm.life[k] >= sm.max[k]) { sm.on[k] = 0; continue; }
      const i = k * 3, f = Math.max(0, 1 - sm.drag[k] * dt);
      // drift toward the wind, buoyancy, a little turbulence
      V[i] = V[i] * f + (wx - V[i]) * 0.25 * dt + Math.sin(time * 0.9 + k) * 0.06 * dt;
      V[i + 1] = V[i + 1] * f + sm.rise[k] * dt;
      V[i + 2] = V[i + 2] * f + (wz - V[i + 2]) * 0.25 * dt + Math.cos(time * 0.7 + k * 1.3) * 0.06 * dt;
      P[i] += V[i] * dt; P[i + 1] += V[i + 1] * dt; P[i + 2] += V[i + 2] * dt;
      sm.rot[k] += sm.rotV[k] * dt;
      const dx = P[i] - camPos.x, dy = P[i + 1] - camPos.y, dz = P[i + 2] - camPos.z;
      smDist[k] = dx * dx + dy * dy + dz * dz;
      // insertion into the back-to-front order
      let j = live++;
      while (j > 0 && smDist[smOrder[j - 1]] < smDist[k]) { smOrder[j] = smOrder[j - 1]; j--; }
      smOrder[j] = k;
    }
    sm.live = live;
    const pa = aPos.array, aa = aA.array, ca = aC.array;
    for (let n = 0; n < live; n++) {
      const k = smOrder[n], t = sm.life[k] / sm.max[k], i = k * 3;
      pa[n * 3] = sm.pos[i]; pa[n * 3 + 1] = sm.pos[i + 1]; pa[n * 3 + 2] = sm.pos[i + 2];
      aa[n * 4] = sm.s0[k] + (sm.s1[k] - sm.s0[k]) * (1 - Math.pow(1 - t, sm.grow[k]));
      aa[n * 4 + 1] = sm.rot[k];
      aa[n * 4 + 2] = sm.a0[k] * Math.min(1, t / 0.06) * Math.pow(1 - t, 1.5);
      aa[n * 4 + 3] = sm.em[k] * Math.pow(Math.max(0, 1 - t * 3), 2);
      ca[n * 4] = sm.col[i]; ca[n * 4 + 1] = sm.col[i + 1]; ca[n * 4 + 2] = sm.col[i + 2]; ca[n * 4 + 3] = sm.vr[k];
    }
    smGeo.instanceCount = live;
    if (live) { aPos.needsUpdate = aA.needsUpdate = aC.needsUpdate = true; }
  }

  F.init = function (s) {
    scene = s; tracers = []; sprites = []; decals = []; decalIdx = 0; splats = []; splatIdx = 0; bodies = [];
    q = VG.Game ? +VG.Game.settings.gfx : 1;
    // tracers: tapered additive ribbons, HDR bright when the bloom pass is running
    const tg = ribbonGeo(0.035);
    const tm = new THREE.MeshBasicMaterial({ map: VG.Tex.streak(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    if (q > 0) tm.color.setRGB(5, 3.4, 1.6); else tm.color.setHex(0xffd890);
    for (let i = 0; i < 48; i++) {
      const m = new THREE.Mesh(tg, tm); m.visible = false; m.frustumCulled = false; scene.add(m);
      tracers.push({ m, on: false, sx: 0, sy: 0, sz: 0, dx: 0, dy: 0, dz: 0, dist: 0, trav: 0 });
    }
    // sprites: flashes, blood mist, fireballs (smoke lives in the instanced puff system)
    for (let i = 0; i < 80; i++) {
      const mat = new THREE.SpriteMaterial({ map: VG.Tex.soft(), transparent: true, depthWrite: false });
      const sp = new THREE.Sprite(mat); sp.visible = false; scene.add(sp);
      sprites.push({ sp, on: false, life: 0, max: 1, vx: 0, vy: 0, vz: 0, s0: 1, s1: 1, a0: 1, drag: 0 });
    }
    // bullet holes and blood splatter
    const dg = new THREE.PlaneGeometry(0.13, 0.13);
    const dm = new THREE.MeshBasicMaterial({ map: VG.Tex.bulletHole(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
    for (let i = 0; i < 120; i++) { const m = new THREE.Mesh(dg, dm); m.visible = false; m.matrixAutoUpdate = false; scene.add(m); decals.push(m); }
    const sg = new THREE.PlaneGeometry(1, 1);
    const smt = new THREE.MeshBasicMaterial({ map: VG.Tex.splat(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
    for (let i = 0; i < 48; i++) { const m = new THREE.Mesh(sg, smt); m.visible = false; m.matrixAutoUpdate = false; scene.add(m); splats.push(m); }
    // point particles: chips, grit, blood droplets
    ptsGeo = new THREE.BufferGeometry();
    pPos = new Float32Array(pCount * 3).fill(-999); pCol = new Float32Array(pCount * 3);
    pVel = new Float32Array(pCount * 3); pLife = new Float32Array(pCount); pFloor = new Float32Array(pCount);
    ptsGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    ptsGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
    pts = new THREE.Points(ptsGeo, new THREE.PointsMaterial({ size: 0.04, map: VG.Tex.soft(), alphaTest: 0.35, vertexColors: true, sizeAttenuation: true }));
    pts.frustumCulled = false; scene.add(pts); pLive = 0; pNext = 0;
    // sparks: velocity-stretched additive line segments
    spkGeo = new THREE.BufferGeometry();
    sPos = new Float32Array(sCount * 6).fill(-999); sCol = new Float32Array(sCount * 6);
    sVel = new Float32Array(sCount * 3); sLife = new Float32Array(sCount); sMax = new Float32Array(sCount);
    sFloor = new Float32Array(sCount); sBase = new Float32Array(sCount * 3);
    spkGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    spkGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
    spk = new THREE.LineSegments(spkGeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    spk.frustumCulled = false; scene.add(spk); sLive = 0; sNext = 0;
    // rigid little bodies: brass casings (lathed, with rim and neck) and debris chunks / wood splinters
    const bg = new THREE.LatheGeometry([[0.0001, -0.016], [0.0058, -0.016], [0.0058, -0.0145], [0.0052, -0.014], [0.0056, -0.012], [0.0055, 0.008], [0.0042, 0.011], [0.0035, 0.012], [0.0035, 0.016], [0.0001, 0.016]].map(p => new THREE.Vector2(p[0], p[1])), 8);
    bg.rotateZ(Math.PI / 2); // long axis along x
    const bm = new THREE.MeshStandardMaterial({ color: 0xc8963c, metalness: 0.95, roughness: 0.26, side: THREE.DoubleSide });
    for (let i = 0; i < BRASS; i++) bodies.push(body(bg, bm, true));
    chunkGeo = new THREE.DodecahedronGeometry(0.022, 0);
    splinterGeo = new THREE.BoxGeometry(0.008, 0.006, 0.07); splinterGeo.translate(0, 0, 0.01);
    chunkMats = {
      concrete: new THREE.MeshStandardMaterial({ color: 0x9c968a, roughness: 0.95 }),
      brick: new THREE.MeshStandardMaterial({ color: 0x8e4e38, roughness: 0.9 }),
      wood: new THREE.MeshStandardMaterial({ color: 0xb08850, roughness: 0.85 }),
      asphalt: new THREE.MeshStandardMaterial({ color: 0x4a4744, roughness: 0.95 })
    };
    for (let i = 0; i < CHUNKS; i++) bodies.push(body(chunkGeo, chunkMats.concrete, false));
    brassNext = chunkNext = 0;
    initSmoke(); scanLights();
    // one shared light for muzzle flashes / explosions (kept in the scene so shaders never recompile)
    flashLight = new THREE.PointLight(0xffb060, 0, 14, 2); scene.add(flashLight);
  };

  function body(g, m, brass) {
    const mesh = new THREE.Mesh(g, m); mesh.visible = false; mesh.castShadow = false; scene.add(mesh);
    return { m: mesh, on: false, brass, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, floor: 0, life: 0, rest: false, roll: false, tinked: 0, s: 1 };
  }

  // floor height under a point: one ray straight down through the AABB world (ground plane is y=0)
  function floorAt(x, y, z) {
    const h = VG.Phys && VG.Phys.raycast(x, y + 0.05, z, 0, -1, 0, 40);
    return h ? y + 0.05 - h.t : 0;
  }

  // additive / alpha sprite (positional args so no option object is allocated per call)
  function sprite(x, y, z, map, size, size1, life, color, alpha, hdr, add, vx, vy, vz, drag) {
    for (let i = 0; i < sprites.length; i++) {
      const s = sprites[i];
      if (s.on) continue;
      s.on = true; s.life = 0; s.max = life; s.vx = vx || 0; s.vy = vy || 0; s.vz = vz || 0; s.drag = drag || 0;
      s.s0 = size; s.s1 = size1; s.a0 = alpha;
      const m = s.sp.material;
      m.map = map || VG.Tex.soft(); m.color.setHex(color);
      if (hdr && q > 0) m.color.multiplyScalar(hdr);
      m.blending = add ? THREE.AdditiveBlending : THREE.NormalBlending; // blend state only, no shader rebuild
      m.rotation = Math.random() * 6.28;
      s.sp.position.set(x, y, z); s.sp.scale.setScalar(size); s.sp.visible = true;
      return s;
    }
  }

  function particles(x, y, z, n, color, speed, spread, nx, ny, nz, grav, floor) {
    tc.setHex(color);
    const fl = floor == null ? 0.01 : floor + 0.01;
    for (let i = 0; i < n; i++) {
      const k = pNext; pNext = (pNext + 1) % pCount;
      pPos[k * 3] = x; pPos[k * 3 + 1] = y; pPos[k * 3 + 2] = z;
      const s = speed * (0.4 + Math.random() * 0.8);
      pVel[k * 3] = (nx + (Math.random() - 0.5) * spread) * s;
      pVel[k * 3 + 1] = (ny + (Math.random() - 0.2) * spread) * s;
      pVel[k * 3 + 2] = (nz + (Math.random() - 0.5) * spread) * s;
      const sh = 0.75 + Math.random() * 0.5;
      pCol[k * 3] = tc.r * sh; pCol[k * 3 + 1] = tc.g * sh; pCol[k * 3 + 2] = tc.b * sh;
      pLife[k] = (0.35 + Math.random() * 0.45) * (grav ? 1 : 0.6); pFloor[k] = fl;
    }
    pLive = Math.min(pCount, pLive + n);
  }

  // hot metal sparks: fast, stretched along their velocity, cooling from white-yellow to orange
  function sparks(x, y, z, n, nx, ny, nz, speed, floor) {
    if (q === 0) n = Math.ceil(n * 0.5);
    for (let i = 0; i < n; i++) {
      const k = sNext; sNext = (sNext + 1) % sCount;
      const s = speed * (0.35 + Math.random() * 0.9);
      sVel[k * 3] = (nx + (Math.random() - 0.5) * 1.6) * s;
      sVel[k * 3 + 1] = (ny + (Math.random() - 0.25) * 1.6) * s;
      sVel[k * 3 + 2] = (nz + (Math.random() - 0.5) * 1.6) * s;
      sPos[k * 6] = x; sPos[k * 6 + 1] = y; sPos[k * 6 + 2] = z;
      sMax[k] = sLife[k] = 0.18 + Math.random() * 0.45; sFloor[k] = floor + 0.01;
      const hot = q > 0 ? 3.2 : 1;
      sBase[k * 3] = hot; sBase[k * 3 + 1] = hot * (0.62 + Math.random() * 0.25); sBase[k * 3 + 2] = hot * 0.22;
    }
    sLive = Math.min(sCount, sLive + n);
  }

  function chunks(x, y, z, n, nx, ny, nz, mat, floor) {
    if (q === 0) return;
    const m = chunkMats[mat] || chunkMats.concrete, wood = mat === 'wood';
    for (let i = 0; i < n; i++) {
      const b = bodies[BRASS + chunkNext]; chunkNext = (chunkNext + 1) % CHUNKS;
      const s = (wood ? 2.8 : 2.2) + Math.random() * 2.5;
      launch(b, x + nx * 0.04, y + ny * 0.04, z + nz * 0.04,
        (nx + (Math.random() - 0.5) * 1.4) * s, (ny + 0.35 + Math.random() * 0.6) * s, (nz + (Math.random() - 0.5) * 1.4) * s,
        wood ? 0.6 + Math.random() * 0.8 : 0.5 + Math.random() * 1.1, floor);
      b.m.material = m; b.m.geometry = wood ? splinterGeo : chunkGeo; b.life = 1.6 + Math.random() * 1.2;
    }
  }

  function launch(b, x, y, z, vx, vy, vz, scale, floor) {
    b.on = true; b.rest = false; b.roll = false; b.tinked = 0; b.vx = vx; b.vy = vy; b.vz = vz;
    b.wx = (Math.random() - 0.5) * 40; b.wy = (Math.random() - 0.5) * 30; b.wz = (Math.random() - 0.5) * 40;
    b.floor = floor; b.s = scale;
    b.m.position.set(x, y, z); b.m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    b.m.scale.setScalar(scale); b.m.visible = true;
  }

  // ejected casing from the player's ejection port: tumbles end over end, bounces, then rolls to a stop
  F.brass = function (x, y, z, vx, vy, vz, scale) {
    const b = bodies[brassNext]; brassNext = (brassNext + 1) % BRASS;
    launch(b, x, y, z, vx, vy, vz, scale || 1, floorAt(x, y, z));
    b.wx = (Math.random() - 0.5) * 10; b.wy = (Math.random() - 0.5) * 8; b.wz = 22 + Math.random() * 16;
    b.life = 6;
  };

  F.tracer = function (sx, sy, sz, ex, ey, ez) {
    const dx = ex - sx, dy = ey - sy, dz = ez - sz, d = Math.hypot(dx, dy, dz);
    if (d < 2) return;
    for (let i = 0; i < tracers.length; i++) {
      const t = tracers[i];
      if (t.on) continue;
      t.on = true; t.sx = sx; t.sy = sy; t.sz = sz; t.dx = dx / d; t.dy = dy / d; t.dz = dz / d; t.dist = d; t.trav = 0;
      t.m.position.set(sx, sy, sz); t.m.lookAt(ex, ey, ez); t.m.scale.set(1, 1, 0.01); t.m.rotation.z = Math.random() * 1.5; t.m.visible = true;
      return;
    }
  };

  // world-space muzzle flash used for bots and remote players (the player's flash lives on the viewmodel):
  // incandescent core, wider star, a lingering lit puff, and optionally the dynamic light
  F.muzzle = function (x, y, z, light) {
    sprite(x, y, z, VG.Tex.flash(), 0.32, 0.2, 0.04, 0xfff4d8, 1, 3, true);
    sprite(x, y, z, VG.Tex.flash(), 0.7, 0.45, 0.055, 0xffb050, 0.8, 1.6, true);
    puff(x, y + 0.03, z, 0, 0.35, 0, 0.12, 0.7, 0.9 + Math.random() * 0.4, 0.22, 0.62, 0.6, 0.57, 2.5, 0.25, 0);
    if (light) { flashLight.position.set(x, y, z); flashLight.intensity = 25; flashLight.distance = 10; flashT = 0.05; }
  };
  F.playerFlash = function (x, y, z) { flashLight.position.set(x, y, z); flashLight.intensity = 40; flashLight.distance = 12; flashT = 0.05; };
  // expanding grey-blue propellant smoke left at the player's muzzle
  F.muzzleSmoke = function (x, y, z) {
    puff(x, y, z, (Math.random() - 0.5) * 0.25, 0.3, (Math.random() - 0.5) * 0.25, 0.05, 0.36, 0.8 + Math.random() * 0.4, 0.12, 0.66, 0.66, 0.68, 2.2, 0.35, 0);
    if (q > 0 && Math.random() < 0.4) puff(x, y + 0.04, z, 0, 0.2, 0, 0.08, 0.7, 1.6, 0.08, 0.7, 0.7, 0.72, 1.2, 0.25, 0);
  };

  // rocket motor: a grey-white trail puff (callers space them by distance), a hot spark now and then
  F.rocketTrail = function (x, y, z, vx, vy, vz) {
    puff(x, y, z, vx * 0.04 + (Math.random() - 0.5) * 0.4, 0.25 + Math.random() * 0.2, vz * 0.04 + (Math.random() - 0.5) * 0.4,
      0.35, q === 0 ? 1.6 : 2.2, (q === 0 ? 1.0 : 1.6) + Math.random() * 0.5, 0.42, 0.78, 0.77, 0.75, 1.4, 0.25, 0.25);
    if (q > 0 && Math.random() < 0.35) sprite(x, y, z, VG.Tex.flash(), 0.25, 0.05, 0.12, 0xffa040, 1, 2, true);
  };
  // launcher back-blast: a dusty cone thrown out behind the tube
  F.backblast = function (x, y, z, dx, dy, dz) {
    sprite(x, y, z, VG.Tex.flash(), 0.6, 2.2, 0.18, 0xffb060, 0.9, 2, true, -dx * 6, -dy * 6, -dz * 6, 3);
    const n = q === 0 ? 3 : 7;
    for (let i = 0; i < n; i++) {
      const s = 4 + Math.random() * 6;
      puff(x, y, z, -dx * s + (Math.random() - 0.5) * 2, -dy * s + Math.random() * 1.2, -dz * s + (Math.random() - 0.5) * 2, 0.5, 2.8 + Math.random() * 1.5, 1.4 + Math.random() * 1.2, 0.5, 0.7, 0.68, 0.64, 2.5, 0.4, i < 2 ? 1.5 : 0);
    }
  };
  // smoke grenade: thick, slow, long-lived white-grey billows (called a few times a second while it burns)
  F.smokeScreen = function (x, y, z, k) {
    const a = Math.random() * 6.283, r = Math.random() * 1.5 * (k || 1);
    puff(x + Math.cos(a) * r, y + 0.4, z + Math.sin(a) * r, Math.cos(a) * 1.4, 0.5 + Math.random() * 0.5, Math.sin(a) * 1.4,
      1.6, 6 + Math.random() * 2.5, (q === 0 ? 7 : 10) + Math.random() * 3, 0.9, 0.82, 0.83, 0.84, 0.35, 0.18, 0);
  };
  F.quality = () => q;

  // linear albedo of the dust each surface throws up
  const DUST = { concrete: [0.62, 0.58, 0.52], brick: [0.58, 0.4, 0.32], asphalt: [0.42, 0.4, 0.38], wood: [0.55, 0.44, 0.3], metal: [0.45, 0.45, 0.46] };
  const MAT_COL = { concrete: 0xb8b0a0, asphalt: 0x777068, wood: 0xa57a45, metal: 0xffd27a, brick: 0xa0583e };
  F.impact = function (x, y, z, nx, ny, nz, mat, decal) {
    const col = MAT_COL[mat] || MAT_COL.concrete, du = DUST[mat] || DUST.concrete;
    const floor = ny > 0.7 ? y : floorAt(x + nx * 0.05, y, z + nz * 0.05);
    const ox = x + nx * 0.06, oy = y + ny * 0.06, oz = z + nz * 0.06;
    if (mat === 'metal') {
      // spray of hot sparks, a white-hot pin flash, dark grit and a thin wisp of burnt smoke
      sparks(x, y, z, 12 + (Math.random() * 10 | 0), nx, ny, nz, 7.5, floor);
      sprite(x, y, z, VG.Tex.flash(), 0.24, 0.1, 0.05, 0xffdd99, 1, 2.5, true);
      particles(x, y, z, 4, 0x5a5650, 2.5, 1.1, nx, ny, nz, true, floor);
      puff(ox, oy, oz, nx * 0.6, ny * 0.6 + 0.15, nz * 0.6, 0.08, 0.5, 0.9, 0.22, du[0], du[1], du[2], 3, 0.2, 0);
    } else if (mat === 'wood') {
      // splinters and fibre dust
      particles(x, y, z, 8, col, 4, 1.1, nx, ny, nz, true, floor);
      chunks(x, y, z, 2 + (Math.random() < 0.5 ? 1 : 0), nx, ny, nz, 'wood', floor);
      puff(ox, oy, oz, nx * 2.2, ny * 2.2 + 0.2, nz * 2.2, 0.08, 0.5, 0.7, 0.45, du[0], du[1], du[2], 5, 0.1, 0);
      if (q > 0) puff(ox + nx * 0.1, oy + ny * 0.1, oz + nz * 0.1, nx * 0.3, 0.05, nz * 0.3, 0.2, 0.9, 2.0, 0.18, du[0], du[1], du[2], 1.2, -0.05, 0);
    } else {
      // masonry / asphalt: chips, a fast directional jet of dust, then a slow haze that settles
      particles(x, y, z, 7, col, 3.5, 1.1, nx, ny, nz, true, floor);
      chunks(x, y, z, Math.random() < 0.5 ? 1 : 2, nx, ny, nz, mat, floor);
      puff(ox, oy, oz, nx * 3, ny * 3 + 0.25, nz * 3, 0.07, 0.5, 0.6, 0.6, du[0], du[1], du[2], 6, 0.0, 0);
      puff(ox, oy, oz, nx * 1.5 + (Math.random() - 0.5) * 0.6, ny * 1.5 + 0.3, nz * 1.5 + (Math.random() - 0.5) * 0.6, 0.1, 0.65, 0.9, 0.45, du[0], du[1], du[2], 4, 0.0, 0);
      if (q > 0) puff(ox + nx * 0.15, oy + ny * 0.15, oz + nz * 0.15, nx * 0.35, 0.08, nz * 0.35, 0.25, 1.3, 2.6 + Math.random(), 0.26, du[0], du[1], du[2], 1.1, -0.06, 0);
    }
    if (decal !== false) F.decal(x, y, z, nx, ny, nz);
  };

  function place(m, x, y, z, nx, ny, nz, s, off) {
    m.position.set(x + nx * off, y + ny * off, z + nz * off);
    v.set(x + nx, y + ny, z + nz);
    if (Math.abs(ny) > 0.9) m.up.set(0, 0, 1); else m.up.copy(up);
    m.lookAt(v); m.rotateZ(Math.random() * 6.28);
    m.scale.set(s, s, s); m.updateMatrix(); m.visible = true;
  }
  F.decal = function (x, y, z, nx, ny, nz) {
    const m = decals[decalIdx]; decalIdx = (decalIdx + 1) % decals.length;
    place(m, x, y, z, nx, ny, nz, 0.7 + Math.random() * 0.6, 0.012);
  };
  function splat(x, y, z, nx, ny, nz, s) {
    const m = splats[splatIdx]; splatIdx = (splatIdx + 1) % splats.length;
    place(m, x, y, z, nx, ny, nz, s, 0.015);
  }

  // blood: fine mist, heavier droplets, and splatter on whatever is behind or below the victim
  F.blood = function (x, y, z, dx, dy, dz, head) {
    particles(x, y, z, head ? 22 : 12, 0x7a0805, head ? 4.5 : 3, 1.2, dx, dy + 0.2, dz, true, floorAt(x, y, z));
    sprite(x, y, z, VG.Tex.blood(), head ? 0.4 : 0.28, head ? 0.9 : 0.65, 0.3, 0xffffff, 0.95);
    sprite(x + dx * 0.15, y + dy * 0.15, z + dz * 0.15, null, 0.2, head ? 1.2 : 0.8, 0.6, 0x6a0a08, 0.4, 0, false, dx * 1.5, 0.1, dz * 1.5, 4);
    const P = VG.Phys; if (!P) return;
    const dl = Math.hypot(dx, dy, dz);
    if (dl > 0.5) {
      const ux = dx / dl, uy = dy / dl, uz = dz / dl;
      const h = P.raycast(x + ux * 0.35, y + uy * 0.35, z + uz * 0.35, ux, uy, uz, 2.4);
      if (h && h.box) {
        const t = h.t + 0.35;
        splat(x + ux * t, y + uy * t, z + uz * t, h.nx, h.ny, h.nz, (head ? 0.9 : 0.6) * (1.25 - t / 4) * (0.8 + Math.random() * 0.4));
      }
    }
    if (Math.random() < (head ? 0.9 : 0.55)) {
      const fy = floorAt(x, y, z);
      if (y - fy < 2.4) splat(x + dx * 0.4 + (Math.random() - 0.5) * 0.3, fy, z + dz * 0.4 + (Math.random() - 0.5) * 0.3, 0, 1, 0, 0.3 + Math.random() * 0.3);
    }
  };

  // grenade / airstrike: flash, a fireball that glows inside its own smoke, a rising dark column and a
  // ground-hugging ring of dust, plus debris, sparks and grit
  F.explosion = function (x, y, z) {
    const k = q === 0 ? 0.5 : 1;
    sprite(x, y + 1, z, VG.Tex.flash(), 3, 9, 0.35, 0xffc070, 1, 2, true);
    for (let i = 0; i < 2; i++) sprite(x, y + 1, z, null, 1.5, 5, 0.5, 0xff7a20, 0.9, 1.5, true, 0, 3, 0);
    for (let i = 0; i < 6 * k; i++) {
      const a = Math.random() * 6.283, r = Math.random() * 1.2;
      puff(x + Math.cos(a) * r, y + 0.6 + Math.random(), z + Math.sin(a) * r, Math.cos(a) * 2, 3 + Math.random() * 2, Math.sin(a) * 2,
        1.4, 3.6 + Math.random() * 1.5, 1.6 + Math.random() * 0.8, 0.85, 0.22, 0.19, 0.16, 1.4, 1.2, 3.5);
    }
    for (let i = 0; i < 12 * k; i++) {
      const a = Math.random() * 6.283, r = Math.random() * 2;
      puff(x + Math.cos(a) * r, y + 0.6 + Math.random() * 2.2, z + Math.sin(a) * r, Math.cos(a) * 1.5, 1 + Math.random() * 1.8, Math.sin(a) * 1.5,
        2.2, 6.5 + Math.random() * 3, 7 + Math.random() * 4, 0.72, 0.2, 0.19, 0.18, 0.55, 0.3, 0.6);
    }
    for (let i = 0; i < 9 * k; i++) {
      const a = i / (9 * k) * 6.283 + Math.random() * 0.4;
      puff(x + Math.cos(a) * 1.5, y + 0.4, z + Math.sin(a) * 1.5, Math.cos(a) * 7, 0.4, Math.sin(a) * 7,
        1, 5 + Math.random() * 2, 5 + Math.random() * 2.5, 0.55, 0.55, 0.49, 0.4, 1.6, 0.08, 0);
    }
    particles(x, y + 0.5, z, 50, 0x3a3530, 9, 1.4, 0, 1, 0, true, y);
    sparks(x, y + 0.5, z, 50, 0, 1, 0, 14, y);
    chunks(x, y + 0.3, z, 8, 0, 1, 0, 'concrete', y);
    flashLight.position.set(x, y + 3, z); flashLight.intensity = 3000; flashLight.distance = 45; flashT = 0.25;
  };

  // counters for tests / debugging
  F.stats = function () {
    let spr = 0, bod = 0; for (const s of sprites) if (s.on) spr++; for (const b of bodies) if (b.on) bod++;
    return { smoke: sm.live || 0, smokeMax: SM, sprites: spr, spriteMax: sprites.length, bodies: bod, bodyMax: bodies.length, particles: pLive, sparks: sLive };
  };

  F.update = function (dt) {
    time += dt;
    if (VG.Arsenal && VG.Arsenal.update) VG.safe ? VG.safe('arsenal', () => VG.Arsenal.update(dt)) : VG.Arsenal.update(dt); // projectiles, pickups
    for (let i = 0; i < tracers.length; i++) {
      const t = tracers[i];
      if (!t.on) continue;
      t.trav += 420 * dt;
      const head = Math.min(t.trav, t.dist), tail = Math.max(0, t.trav - 7);
      if (tail >= t.dist) { t.on = false; t.m.visible = false; continue; }
      t.m.position.set(t.sx + t.dx * tail, t.sy + t.dy * tail, t.sz + t.dz * tail);
      t.m.scale.z = Math.max(0.01, head - tail);
    }
    for (let i = 0; i < sprites.length; i++) {
      const s = sprites[i];
      if (!s.on) continue;
      s.life += dt;
      const k = s.life / s.max;
      if (k >= 1) { s.on = false; s.sp.visible = false; continue; }
      if (s.drag) { const f = Math.max(0, 1 - s.drag * dt); s.vx *= f; s.vy *= f; s.vz *= f; }
      s.sp.position.x += s.vx * dt; s.sp.position.y += s.vy * dt; s.sp.position.z += s.vz * dt;
      s.sp.scale.setScalar(s.s0 + (s.s1 - s.s0) * (1 - (1 - k) * (1 - k)));
      s.sp.material.opacity = s.a0 * (1 - k) * (1 - k * 0.3);
    }
    updateSmoke(dt);
    if (pLive > 0) {
      let live = 0;
      for (let k = 0; k < pCount; k++) {
        if (pLife[k] <= 0) continue;
        pLife[k] -= dt;
        const i = k * 3;
        if (pLife[k] <= 0) { pPos[i + 1] = -999; continue; }
        live++;
        pVel[i + 1] -= 14 * dt;
        pPos[i] += pVel[i] * dt; pPos[i + 1] += pVel[i + 1] * dt; pPos[i + 2] += pVel[i + 2] * dt;
        if (pPos[i + 1] < pFloor[k]) { pPos[i + 1] = pFloor[k]; pVel[i + 1] *= -0.3; pVel[i] *= 0.6; pVel[i + 2] *= 0.6; }
      }
      pLive = live;
      ptsGeo.attributes.position.needsUpdate = true; ptsGeo.attributes.color.needsUpdate = true;
    }
    if (sLive > 0) {
      let live = 0;
      const drag = Math.max(0, 1 - 2.2 * dt);
      for (let k = 0; k < sCount; k++) {
        if (sLife[k] <= 0) continue;
        sLife[k] -= dt;
        const i = k * 3, j = k * 6;
        if (sLife[k] <= 0) { sPos[j + 1] = sPos[j + 4] = -999; continue; }
        live++;
        sVel[i] *= drag; sVel[i + 1] = sVel[i + 1] * drag - 9.8 * dt; sVel[i + 2] *= drag;
        let x = sPos[j] + sVel[i] * dt, y = sPos[j + 1] + sVel[i + 1] * dt, z = sPos[j + 2] + sVel[i + 2] * dt;
        if (y < sFloor[k]) { y = sFloor[k]; sVel[i + 1] *= -0.35; sVel[i] *= 0.55; sVel[i + 2] *= 0.55; }
        sPos[j] = x; sPos[j + 1] = y; sPos[j + 2] = z;
        sPos[j + 3] = x - sVel[i] * 0.022; sPos[j + 4] = y - sVel[i + 1] * 0.022; sPos[j + 5] = z - sVel[i + 2] * 0.022;
        const a = sLife[k] / sMax[k], cool = a * a;
        sCol[j] = sBase[i] * a; sCol[j + 1] = sBase[i + 1] * cool; sCol[j + 2] = sBase[i + 2] * cool * a;
        sCol[j + 3] = sCol[j] * 0.15; sCol[j + 4] = sCol[j + 1] * 0.1; sCol[j + 5] = 0;
      }
      sLive = live;
      spkGeo.attributes.position.needsUpdate = true; spkGeo.attributes.color.needsUpdate = true;
    }
    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i];
      if (!b.on) continue;
      b.life -= dt;
      const m = b.m;
      if (b.life <= 0) { b.on = false; m.visible = false; continue; }
      if (b.life < 0.4) m.scale.setScalar(b.s * b.life / 0.4);
      if (b.rest) continue;
      if (b.roll) {
        // casing rolling on its side: friction slows it, it spins around its own axis
        const f = Math.max(0, 1 - 3 * dt); b.vx *= f; b.vz *= f;
        const sp = Math.hypot(b.vx, b.vz);
        m.position.x += b.vx * dt; m.position.z += b.vz * dt; m.rotation.x += sp / 0.0055 * dt * 0.3;
        if (sp < 0.04) b.rest = true;
        continue;
      }
      b.vy -= 9.8 * dt;
      m.position.x += b.vx * dt; m.position.y += b.vy * dt; m.position.z += b.vz * dt;
      m.rotation.x += b.wx * dt; m.rotation.y += b.wy * dt; m.rotation.z += b.wz * dt;
      const fl = b.floor + (b.brass ? 0.0058 : 0.012) * b.s;
      if (m.position.y < fl) {
        m.position.y = fl;
        if (b.brass && b.tinked < 2 && Math.abs(b.vy) > 0.5) { b.tinked++; if (VG.Audio && VG.Audio.brass) VG.Audio.brass(m.position.x, m.position.z); }
        if (Math.abs(b.vy) < 0.7) {
          if (b.brass) { b.roll = true; m.rotation.set(Math.random() * 6.28, Math.random() * 6.28, 0, 'YXZ'); b.vx *= 0.6; b.vz *= 0.6; }
          else b.rest = true;
        } else {
          b.vy *= b.brass ? -0.42 : -0.3; b.vx *= 0.6; b.vz *= 0.6;
          b.wx = b.wx * 0.5 + (Math.random() - 0.5) * 18; b.wy *= 0.6; b.wz = b.wz * 0.5 + (Math.random() - 0.5) * 18;
        }
      }
    }
    if (flashT > 0) { flashT -= dt; if (flashT <= 0) flashLight.intensity = 0; else flashLight.intensity *= 0.8; }
    F.shake = Math.max(0, F.shake - dt * 2.5);
  };
})();
