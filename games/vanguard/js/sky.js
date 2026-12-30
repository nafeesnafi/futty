// Sky, image-based lighting and time-of-day / weather presets (morning, noon, golden, overcast, rain, night).
// Each preset uses a real sky photographed by Poly Haven (CC0): a 1k .hdr lights the scene (PMREM environment)
// and a 4k background image (encoded HDR, see tools/fetch-sky.js) is drawn on a dome around the camera.
// The sun direction and colour were measured from the brightest region of each HDRI (tools/fetch-sky.js,
// numbers copied into PRESETS below) so shadows line up with the sun in the picture.
// A procedural sky is built immediately; the photographs replace it when they arrive (any failure keeps it).
// Public: VG.Sky.setupCompound(scene, G), applyWeather(scene, G, wx), setupLevel(scene, opts), state, presets.
(function (root) {
  const VG = root.VG = root.VG || {};
  const Sky = VG.Sky = VG.Sky || {};

  // ---------- pure helpers (also run in node: tools/fetch-sky.js and test/sky*.test.js) ----------

  // Decode a Radiance .hdr (RGBE, flat or new-style RLE) -> { width, height, data: Float32Array RGB, top row first }
  function decodeRGBE(bytes) {
    let p = 0;
    const line = () => { let s = ''; while (p < bytes.length && bytes[p] !== 10) s += String.fromCharCode(bytes[p++]); p++; return s; };
    let l = line();
    if (!/^#\?(RADIANCE|RGBE)/.test(l)) throw new Error('not an RGBE file');
    while (p < bytes.length) { l = line(); if (l === '') break; }
    const m = /^-Y (\d+) \+X (\d+)$/.exec(line().trim());
    if (!m) throw new Error('unsupported RGBE orientation');
    const height = +m[1], width = +m[2];
    const data = new Float32Array(width * height * 3), scan = new Uint8Array(width * 4);
    for (let y = 0; y < height; y++) {
      if (width >= 8 && width < 32768 && bytes[p] === 2 && bytes[p + 1] === 2 && !(bytes[p + 2] & 0x80)) {
        p += 4; // new RLE: four planes
        for (let c = 0; c < 4; c++) {
          let x = 0;
          while (x < width) {
            let n = bytes[p++];
            if (n > 128) { n -= 128; const v = bytes[p++]; while (n--) scan[(x++) * 4 + c] = v; }
            else while (n--) scan[(x++) * 4 + c] = bytes[p++];
          }
        }
      } else { for (let i = 0; i < width * 4; i++) scan[i] = bytes[p++]; }
      for (let x = 0; x < width; x++) {
        const e = scan[x * 4 + 3], o = (y * width + x) * 3;
        if (e) { const f = Math.pow(2, e - 136); data[o] = scan[x * 4] * f; data[o + 1] = scan[x * 4 + 1] * f; data[o + 2] = scan[x * 4 + 2] * f; }
      }
    }
    return { width, height, data };
  }

  // three.js equirect convention: u = atan(z, x) / 2pi + 0.5, v = asin(y) / pi + 0.5; file row 0 is the top (v = 1)
  function dirOfPixel(x, y, w, h) {
    const phi = ((x + 0.5) / w - 0.5) * Math.PI * 2, el = (0.5 - (y + 0.5) / h) * Math.PI;
    return [Math.cos(phi) * Math.cos(el), Math.sin(el), Math.sin(phi) * Math.cos(el)];
  }
  const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

  // Measure an equirect sky: sun direction (toward the sun), colour (max channel 1), the sun's share of light,
  // the cosine-weighted sky radiance without the sun (= irradiance on the ground / pi), horizon and zenith colours.
  function analyseSky(img) {
    const { width: w, height: h, data } = img;
    const hh = Math.floor(h / 2);
    let total = 0;
    const L = new Float32Array(w * hh);
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 3; L[y * w + x] = lum(data[o], data[o + 1], data[o + 2]); }
    const sorted = Float32Array.from(L).sort();
    const median = sorted[Math.floor(sorted.length / 2)] || 1e-6, max = sorted[sorted.length - 1];
    // sun pixels: the top of the brightness range, averaged as direction vectors (safe across the u seam)
    const thr = Math.max(Math.min(median * 4, max * 0.9), max * 0.25); // diffuse skies: the brightest patch
    const dir = [0, 0, 0], col = [0, 0, 0];
    let wsum = 0, sunE = 0, n = 0;
    for (let y = 0; y < hh; y++) {
      const cosLat = Math.cos((0.5 - (y + 0.5) / h) * Math.PI);
      for (let x = 0; x < w; x++) {
        const l = L[y * w + x];
        if (l < thr) continue;
        const d = dirOfPixel(x, y, w, h), wt = l * cosLat, o = (y * w + x) * 3;
        dir[0] += d[0] * wt; dir[1] += d[1] * wt; dir[2] += d[2] * wt;
        col[0] += data[o] * wt; col[1] += data[o + 1] * wt; col[2] += data[o + 2] * wt;
        wsum += wt; n++;
        sunE += (l - median) * cosLat * (Math.PI / hh) * (2 * Math.PI / w); // irradiance at normal incidence
      }
    }
    const dl = Math.hypot(dir[0], dir[1], dir[2]) || 1;
    const sunDir = [dir[0] / dl, dir[1] / dl, dir[2] / dl];
    const cm = Math.max(col[0], col[1], col[2]) || 1;
    const sunColor = [col[0] / cm, col[1] / cm, col[2] / cm];
    // sky light without the sun: clamp everything to a few times the median
    const cap = median * 6;
    let skyE = 0, skyW = 0;
    const hor = [0, 0, 0], zen = [0, 0, 0];
    let horN = 0, zenN = 0;
    for (let y = 0; y < hh; y++) {
      const el = (0.5 - (y + 0.5) / h) * Math.PI, cw = Math.sin(el) * Math.cos(el);
      for (let x = 0; x < w; x++) {
        const o = (y * w + x) * 3, l = L[y * w + x], k = l > cap ? cap / l : 1;
        skyE += l * k * cw; skyW += cw;
        if (el < 0.14) { hor[0] += data[o] * k; hor[1] += data[o + 1] * k; hor[2] += data[o + 2] * k; horN++; }
        else if (el > 1.1) { zen[0] += data[o] * k; zen[1] += data[o + 1] * k; zen[2] += data[o + 2] * k; zenN++; }
      }
    }
    const r4 = (v) => Math.round(v * 1e4) / 1e4;
    return {
      sunDir: sunDir.map(r4), sunColor: sunColor.map(r4), sunPixels: n,
      contrast: r4(max / median), skyMean: r4(skyE / skyW), sunToSky: r4(sunE / Math.max(1e-6, skyE / skyW * Math.PI)),
      horizon: hor.map(v => r4(v / Math.max(1, horN))), zenith: zen.map(v => r4(v / Math.max(1, zenN))),
    };
  }

  // Rotate a direction about +Y by yaw (radians): matches the dome / environment rotation
  function yawDir(d, yaw) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    return [d[0] * c - d[2] * s, d[1], d[0] * s + d[2] * c];
  }
  // Lift the sun to at least minEl radians above the horizon (playable shadows), keeping its azimuth
  function liftSun(d, minEl) {
    const el = Math.asin(Math.max(-1, Math.min(1, d[1])));
    if (el >= minEl) return d.slice();
    const hz = Math.hypot(d[0], d[2]) || 1, c = Math.cos(minEl);
    return [d[0] / hz * c, Math.sin(minEl), d[2] / hz * c];
  }

  const WX = ['morning', 'noon', 'golden', 'overcast', 'rain', 'night'];
  const resolveWx = (c, rnd) => (WX.indexOf(c) >= 0 ? c : WX[Math.floor((rnd || Math.random)() * WX.length) % WX.length]);

  // Presets. hdri, sun (direction toward the sun in the photograph), sunColor, skyMean, horizon, zenith and encK are
  // measurements written by tools/fetch-sky.js into assets/sky/<preset>/sky.json (a test checks they match).
  // Tuning: sky = cosine-weighted sky radiance after normalising the photograph (fill light in shade);
  // sunI = DirectionalLight intensity; yaw = rotation of photo + sun around the map; minEl = lowest sun elevation
  // used for shadows (radians); exposure multiplies the game's exposure; cloud = cloud-shadow strength;
  // wet = surface wetness 0..1; fogTint scales the haze colour; ground = albedo of the ground seen in reflections and bounce light.
  const PRESETS = {
    morning: {
      hdri: 'kloofendal_28d_misty_puresky', yaw: 0.35, minEl: 0.3,
      sun: [0.863, 0.4773, -0.1655], sunColor: [0.9914, 1, 0.9602], skyMean: 1.0047, encK: 0.2986,
      horizon: [1.2168, 1.2072, 1.2193], zenith: [0.452, 0.5099, 0.6405],
      sky: 0.5, sunI: 2.6, sunTint: [1, 0.9, 0.76], hemi: 0.3, fog: 0.0078, haze: 0.55, exposure: 1.0,
      cloud: 0.2, wet: 0.12, ground: [0.42, 0.37, 0.31],
    },
    noon: {
      hdri: 'kloofendal_48d_partly_cloudy_puresky', yaw: 0, minEl: 0.5,
      sun: [0.554, 0.7421, 0.3774], sunColor: [0.9836, 1, 0.9045], skyMean: 0.4304, encK: 0.69703,
      horizon: [0.4411, 0.4811, 0.5945], zenith: [0.4662, 0.5129, 0.6713],
      sky: 0.6, sunI: 3.4, sunTint: [1, 0.96, 0.88], hemi: 0.28, fog: 0.0036, haze: 0.3, exposure: 0.9,
      cloud: 0.5, wet: 0, ground: [0.45, 0.4, 0.34],
    },
    golden: {
      hdri: 'table_mountain_2_puresky', yaw: -0.25, minEl: 0.24,
      sun: [0.6402, 0.1266, 0.7577], sunColor: [1, 0.8437, 0.4396], skyMean: 0.1948, encK: 1.54004,
      horizon: [0.4364, 0.524, 0.5146], zenith: [0.0887, 0.1011, 0.1382],
      sky: 0.38, sunI: 3.0, sunTint: [1, 0.8, 0.58], hemi: 0.3, fog: 0.0055, fogTint: [0.95, 0.72, 0.52], haze: 0.4, exposure: 1.05,
      cloud: 0.3, wet: 0, ground: [0.45, 0.36, 0.28],
    },
    overcast: {
      hdri: 'kloofendal_overcast_puresky', yaw: 0, minEl: 0.75,
      sun: [0.7776, 0.3839, 0.4979], sunColor: [1, 0.8916, 0.7712], skyMean: 1.2841, encK: 0.23363,
      horizon: [0.7146, 0.7651, 0.862], zenith: [0.9736, 1.1153, 1.3934],
      sky: 0.8, sunI: 0.5, sunTint: [0.95, 0.97, 1], hemi: 0.3, fog: 0.0075, haze: 0.5, exposure: 1.05,
      cloud: 0, wet: 0.2, ground: [0.38, 0.36, 0.33],
    },
    rain: {
      hdri: 'overcast_soil_puresky', yaw: 0, minEl: 0.8,
      sun: [0.8032, 0.5714, -0.1686], sunColor: [1, 0.9131, 0.8083], skyMean: 1.4865, encK: 0.20182,
      horizon: [0.7857, 0.7385, 0.6923], zenith: [1.8245, 1.8101, 1.8258],
      sky: 0.42, sunI: 0.25, sunTint: [0.85, 0.9, 1], hemi: 0.35, fog: 0.011, fogTint: [0.85, 0.87, 0.9], haze: 0.7, exposure: 1.05,
      cloud: 0, wet: 1, ground: [0.3, 0.3, 0.3], rain: 1, lightning: true,
    },
    night: {
      hdri: 'kloppenheim_07_puresky', yaw: 0.5, minEl: 0.7,
      sun: [0.6319, 0.6226, 0.4616], sunColor: [0.7521, 0.9118, 1], skyMean: 0.3275, encK: 0.91603,
      horizon: [0.3221, 0.3236, 0.3356], zenith: [0.2683, 0.3189, 0.3889],
      sky: 0.07, sunI: 0.45, sunTint: [0.62, 0.74, 1], hemi: 0.5, hemiSky: [0.3, 0.38, 0.6], fog: 0.0085, haze: 0.5, exposure: 1.7,
      cloud: 0, wet: 0.15, ground: [0.22, 0.2, 0.18], night: true,
    },
  };


  // Derived per-preset values (pure): world sun direction, colours, fog. Used by the runtime and tests.
  function derive(name) {
    const p = PRESETS[name] || PRESETS.noon;
    const scale = p.sky / p.skyMean;                       // photograph -> game radiance
    const s0 = yawDir(p.sun, p.yaw), n0 = Math.hypot(s0[0], s0[1], s0[2]);
    const sunDir = liftSun(s0.map(v => v / n0), p.minEl);
    const sunColor = p.sunTint.map((t, i) => t * (0.5 + 0.5 * p.sunColor[i]));
    const m = Math.max(sunColor[0], sunColor[1], sunColor[2]);
    for (let i = 0; i < 3; i++) sunColor[i] /= m;
    const hor = p.horizon.map(v => v * scale);
    // haze toward the horizon colour, a little lighter and less saturated than the sky band
    const hl = lum(hor[0], hor[1], hor[2]);
    const fog = hor.map((v, i) => (v * 0.7 + hl * 0.3) * 1.05 * (p.fogTint ? p.fogTint[i] : 1));
    const zen = p.zenith.map(v => v * scale);
    // radiance of the (invisible) ground for the environment: albedo * (sun + sky) / pi
    const gE = p.sunI * Math.max(0, sunDir[1]) / Math.PI + p.sky;
    const ground = p.ground.map(a => a * gE);
    return { p, scale, sunDir, sunColor, fog, zen, hor, ground };
  }

  Sky.presets = PRESETS;
  Sky.WX = WX;
  Sky.resolveWx = resolveWx;
  Sky._test = { decodeRGBE, analyseSky, dirOfPixel, yawDir, liftSun, resolveWx, derive, PRESETS, WX };
  if (typeof root.THREE === 'undefined' || !root.document) return; // node: helpers only

  // ======================================================================================================
  // runtime (browser)
  // ======================================================================================================
  const THREE = root.THREE;
  const BASE = 'assets/sky/';
  const lumW = new THREE.Vector3(0.2126, 0.7152, 0.0722);
  const S = Sky.state = {
    sunDir: new THREE.Vector3(0.45, 0.75, 0.45).normalize(), sunColor: new THREE.Color(1, 0.95, 0.88), sunIntensity: 3,
    fogColor: new THREE.Color(0.6, 0.6, 0.6), fogDensity: 0.005, wet: 0, night: false, exposure: 1,
    preset: 'noon', flash: 0, ready: false,
  };
  const cache = {}; // preset -> { env, bg, loading }
  const contexts = []; // weak enough: one per level built
  let active = null, tickAdded = false, time = 0, rescanT = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const gfxNow = () => (VG.Game && VG.Game.settings ? +VG.Game.settings.gfx : 2);
  const liteNow = () => !!(VG.Game && VG.Game.settings && VG.Game.settings.lite); // Phone (lightest)
  const rendererNow = () => {
    const G = VG.Game;
    if (G && !G.renderer && G.setupRenderer) G.setupRenderer();
    return G && G.renderer;
  };

  // ---------- sky dome: the photograph (or a procedural gradient until it loads) around the camera ----------
  const DOME_VERT = `varying vec3 vDir;
    void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); gl_Position.z = gl_Position.w * 0.99999; }`;
  const DOME_FRAG = `
    uniform sampler2D tBg; uniform float hasBg, decode, yaw, crop, flash, haze;
    uniform vec3 zen, hor, hazeCol, sunDir, sunCol;
    varying vec3 vDir;
    void main() {
      vec3 d = normalize( vDir );
      vec3 c;
      if ( hasBg > 0.5 ) {
        float u = fract( ( atan( d.z, d.x ) - yaw ) / 6.2831853 + 0.5 );
        float row = ( 0.5 - asin( clamp( d.y, -1.0, 1.0 ) ) / 3.1415927 ) / crop;
        vec3 y = min( texture2D( tBg, vec2( u, 1.0 - clamp( row, 0.0, 0.998 ) ) ).rgb, vec3( 0.985 ) );
        c = y / ( 1.0 - y ) * decode;
      } else {
        float e = max( d.y, 0.0 );
        c = mix( hor, zen, pow( e, 0.55 ) );
        float s = max( dot( d, sunDir ), 0.0 );
        c += sunCol * ( pow( s, 900.0 ) * 40.0 + pow( s, 12.0 ) * 0.25 );
      }
      // haze over the horizon and below it (the city and the sea fade into it)
      c = mix( c, hazeCol, haze * pow( 1.0 - abs( d.y ), 10.0 ) );
      c = mix( c, hazeCol, smoothstep( 0.01, -0.1, d.y ) );
      c *= 1.0 + flash * vec3( 5.0, 5.4, 6.5 );
      gl_FragColor = vec4( c, 1.0 );
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  function makeDome() {
    const mat = new THREE.ShaderMaterial({
      vertexShader: DOME_VERT, fragmentShader: DOME_FRAG, side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        tBg: { value: null }, hasBg: { value: 0 }, decode: { value: 1 }, yaw: { value: 0 }, crop: { value: 0.5625 },
        flash: { value: 0 }, haze: { value: 0.4 }, zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() },
        hazeCol: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() },
      },
    });
    mat.userData.noFX = true;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), mat);
    dome.name = 'vgSkyDome'; dome.frustumCulled = false; dome.renderOrder = -1000; dome.castShadow = dome.receiveShadow = false;
    dome.onBeforeRender = function (r, sc, cam) { this.position.setFromMatrixPosition(cam.matrixWorld); this.updateMatrixWorld(); };
    return dome;
  }

  // ---------- environment (IBL): the HDRI, rotated, normalised, sun clamped, ground filled in ----------
  const BAKE_FRAG = `
    uniform sampler2D tHdr; uniform float yaw, scale, cap; uniform vec3 ground;
    varying vec3 vDir;
    void main() {
      vec3 d = normalize( vDir );
      float u = fract( ( atan( d.z, d.x ) - yaw ) / 6.2831853 + 0.5 );
      float v = asin( clamp( d.y, -1.0, 1.0 ) ) / 3.1415927 + 0.5;
      vec3 c = texture2D( tHdr, vec2( u, v ) ).rgb * scale;
      float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
      if ( l > cap ) c *= cap / l;   // the sun itself comes from the DirectionalLight
      c = mix( c, ground, smoothstep( 0.02, -0.12, d.y ) );
      gl_FragColor = vec4( c, 1.0 );
    }`;
  function bakeEnv(renderer, hdrTex, D) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 64, 32), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: BAKE_FRAG,
      uniforms: { tHdr: { value: hdrTex }, yaw: { value: D.p.yaw }, scale: { value: D.scale }, cap: { value: Math.max(D.p.sky, lum(...D.hor)) * 5 }, ground: { value: new THREE.Color().fromArray(D.ground) } },
    }));
    const sc = new THREE.Scene(); sc.add(mesh);
    const pm = new THREE.PMREMGenerator(renderer);
    const tex = pm.fromScene(sc, 0, 0.1, 100).texture;
    pm.dispose(); mesh.geometry.dispose(); mesh.material.dispose();
    return tex;
  }
  function fallbackEnv(D) {
    const r = rendererNow();
    if (!r || !VG.Post || !VG.Post.makeEnv) return null;
    const c = (a) => new THREE.Color().fromArray(a);
    return VG.Post.makeEnv(r, { zenith: c(D.zen), horizon: c(D.hor), ground: c(D.ground), sunPower: 0 }, 'vgsky-' + D.p.hdri);
  }

  // async: HDRI -> environment, JPG -> background. Failures keep the procedural sky (console.warn only).
  function load(name) {
    const e = cache[name] || (cache[name] = { env: null, bg: null, loading: false, failed: false });
    if (e.loading || e.failed) return e;
    e.loading = true;
    const D = derive(name), dir = BASE + name + '/';
    // Phone (lightest): no 1.2-1.4 MB HDRI download and no PMREM bake; the procedural stand-in lights the scene
    if (THREE.RGBELoader && !liteNow()) {
      new THREE.RGBELoader().load(dir + 'sky_1k.hdr', (tex) => {
        const r = rendererNow();
        try { if (r) e.env = bakeEnv(r, tex, D); } catch (err) { console.warn('[sky] environment bake failed', err); }
        tex.dispose();
        refresh();
      }, undefined, (err) => { console.warn('[sky] could not load ' + dir + 'sky_1k.hdr', err && err.message); });
    }
    const bgFile = gfxNow() <= 0 ? 'bg_2k.jpg' : 'bg_4k.jpg';
    new THREE.TextureLoader().load(dir + bgFile, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
      tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.ClampToEdgeWrapping; tex.needsUpdate = true;
      e.bg = tex; refresh();
    }, undefined, () => { console.warn('[sky] could not load ' + dir + bgFile); });
    return e;
  }

  // ---------- rain: line streaks wrapped around the camera, animated on the GPU ----------
  function makeRain(count) {
    const pos = new Float32Array(count * 6), end = new Float32Array(count * 2), seed = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const x = rnd(-18, 18), y = rnd(-6, 16), z = rnd(-18, 18), s = Math.random();
      pos.set([x, y, z, x, y, z], i * 6); end[i * 2 + 1] = 1; seed[i * 2] = seed[i * 2 + 1] = s;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false,
      uniforms: { cam: { value: new THREE.Vector3() }, time: { value: 0 }, vel: { value: new THREE.Vector3(1.6, -11, 0.8) }, col: { value: new THREE.Color(0.6, 0.62, 0.66) }, amount: { value: 1 } },
      vertexShader: `
        uniform vec3 cam, vel; uniform float time, amount; attribute float aEnd, aSeed; varying float vA;
        void main() {
          vec3 box = vec3( 36.0, 22.0, 36.0 );
          vec3 v = vel * ( 0.8 + 0.4 * aSeed );
          vec3 p = position + v * time;
          p = mod( p - cam + box * 0.5, box ) - box * 0.5 + cam;
          p -= v * ( 0.045 + 0.02 * aSeed ) * aEnd;
          vec4 mv = modelViewMatrix * vec4( p, 1.0 );
          vA = ( 1.0 - aEnd * 0.85 ) * step( aSeed, amount ) * smoothstep( 18.0, 6.0, length( mv.xyz ) ) * smoothstep( 0.3, 1.2, -mv.z );
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform vec3 col; varying float vA;
        void main() { gl_FragColor = vec4( col, vA * 0.42 );
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const lines = new THREE.LineSegments(g, mat);
    lines.name = 'vgRain'; lines.frustumCulled = false; lines.renderOrder = 10;
    lines.onBeforeRender = function (r, sc, cam) { mat.uniforms.cam.value.setFromMatrixPosition(cam.matrixWorld); };
    return lines;
  }

  // ---------- context: one per scene (Compound, each campaign level) ----------
  function createContext(scene, o) {
    const ctx = {
      scene, center: o.center || [0, 0], size: o.size || 64, shadows: o.shadows !== false, gfx: gfxNow(),
      dome: makeDome(),
      sun: new THREE.DirectionalLight(0xffffff, 3),
      hemi: new THREE.HemisphereLight(0xbcd0ff, 0x6a5a48, 0.3),
      rain: null, preset: null, D: null, lightT: rnd(5, 12), flashT: -1, flash: 0, thunder: -1,
    };
    const sun = ctx.sun;
    sun.castShadow = ctx.shadows;
    if (ctx.shadows) {
      const sc = sun.shadow.camera, s = ctx.size;
      sc.left = -s; sc.right = s; sc.top = s; sc.bottom = -s; sc.near = 10; sc.far = 320;
      sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
    }
    sun.target.position.set(ctx.center[0], 0, ctx.center[1]);
    scene.add(ctx.dome, ctx.hemi, sun, sun.target);
    scene.background = null;
    scene.fog = new THREE.FogExp2(0xb0b4b8, 0.005);
    scene.userData.vgSky = ctx;
    contexts.push(ctx); if (contexts.length > 4) contexts.shift();
    ctx.patchPending = true;
    if (!tickAdded) { tickAdded = true; VG.ticks = VG.ticks || []; VG.ticks.push(tick); }
    active = ctx;
    return ctx;
  }

  // set a preset on a context: lights, fog, dome, environment (procedural now, photograph when loaded)
  function applyPreset(ctx, name, noLoad) {
    if (!PRESETS[name]) name = 'noon';
    const D = ctx.D = derive(name), p = D.p;
    ctx.preset = name;
    const sd = new THREE.Vector3().fromArray(D.sunDir).normalize();
    ctx.sunDir = sd;
    ctx.sun.position.set(ctx.center[0] + sd.x * 150, sd.y * 150, ctx.center[1] + sd.z * 150);
    ctx.sun.target.position.set(ctx.center[0], 0, ctx.center[1]);
    ctx.sun.target.updateMatrixWorld();
    ctx.sun.color.fromArray(D.sunColor);
    ctx.sunBase = p.sunI;
    ctx.sun.intensity = p.sunI;
    const hs = p.hemiSky || D.zen.map(v => v / Math.max(...D.zen));
    ctx.hemi.color.fromArray(hs);
    ctx.hemi.groundColor.fromArray(p.ground.map(v => v * 0.9));
    ctx.hemiBase = p.hemi;
    ctx.hemi.intensity = p.hemi;
    ctx.fogLin = new THREE.Color().fromArray(D.fog);
    ctx.scene.fog.density = p.fog;
    const u = ctx.dome.material.uniforms;
    u.zen.value.fromArray(D.zen); u.hor.value.fromArray(D.hor); u.hazeCol.value.copy(ctx.fogLin); u.haze.value = p.haze;
    u.sunDir.value.copy(sd); u.sunCol.value.fromArray(D.sunColor).multiplyScalar(p.sunI);
    u.yaw.value = p.yaw; u.decode.value = D.scale / p.encK; u.hasBg.value = 0; u.tBg.value = null;
    // rain
    if (p.rain) {
      if (!ctx.rain) { ctx.rain = makeRain(liteNow() ? 500 : [1200, 2400, 4000, 5000][ctx.gfx] || 3000); ctx.scene.add(ctx.rain); }
      ctx.rain.visible = true;
      ctx.rain.material.uniforms.col.value.fromArray(D.fog).multiplyScalar(1.15);
    } else if (ctx.rain) ctx.rain.visible = false;
    ctx.flash = 0; ctx.flashT = -1; ctx.lightT = rnd(4, 10);
    // environment: the photograph if it is ready, else a procedural stand-in
    const e = noLoad ? (cache[name] || {}) : load(name);
    ctx.scene.environment = e.env || fallbackEnv(D);
    if (e.bg) { u.tBg.value = e.bg; u.hasBg.value = 1; }
    updateFog(ctx);
    publish(ctx, 0);
    applyMatFX(ctx);
    applyExposure(ctx);
  }

  // when a photograph finishes loading, every context showing that preset switches to it
  function refresh() {
    for (const ctx of contexts) {
      if (!ctx.preset) continue;
      const e = cache[ctx.preset];
      if (!e) continue;
      if (e.env && ctx.scene.environment !== e.env) ctx.scene.environment = e.env;
      const u = ctx.dome.material.uniforms;
      if (e.bg && !u.hasBg.value) { u.tBg.value = e.bg; u.hasBg.value = 1; }
    }
    S.ready = !!(active && cache[active.preset] && cache[active.preset].env && cache[active.preset].bg);
  }

  // Low graphics renders straight to the screen, where three.js applies fog after tone mapping: the fog colour
  // must then be the displayed (tone-mapped, sRGB) horizon. With post (Medium+) fog mixes in linear HDR.
  function aces(x) { return Math.min(1, Math.max(0, (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14))); }
  const srgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
  function updateFog(ctx) {
    const f = ctx.scene.fog;
    if (!f || !ctx.fogLin) return;
    const post = VG.Post && VG.Post.active;
    if (post) f.color.copy(ctx.fogLin);
    else {
      // three's ACES (r160) = exposure / 0.6, RRT+ODT fit; the simple curve is close enough for a haze colour
      const e = (VG.Game && VG.Game.renderer ? VG.Game.renderer.toneMappingExposure : 1);
      f.color.setRGB(srgb(aces(ctx.fogLin.r * e)), srgb(aces(ctx.fogLin.g * e)), srgb(aces(ctx.fogLin.b * e)), THREE.LinearSRGBColorSpace);
    }
  }
  function applyExposure(ctx) {
    if (VG.Render && VG.Render.ownsExposure) return; // the render module reads VG.Sky.state.exposure itself
    const e = ctx.D.p.exposure, G = VG.Game;
    if (G && G.renderer) G.renderer.toneMappingExposure = 1.05 * e;
    if (VG.Post && VG.Post.u && VG.Post.u.exposure) VG.Post.u.exposure.value = 1.15 * e;
  }
  function applyMatFX(ctx) {
    const M = VG.MatFX;
    if (!M || !M.U) return;
    const p = ctx.D.p, U = M.U;
    U.fxWet.value = p.wet; U.fxRain.value = p.rain ? 1 : 0; U.fxCloud.value = ctx.gfx > 0 ? p.cloud : p.cloud * 0.7;
    U.fxSun.value.copy(ctx.sunDir);
    U.fxDirt.value = 1; U.fxVar.value = 1;
  }
  function publish(ctx, flash) {
    const p = ctx.D.p;
    S.sunDir.copy(ctx.sunDir); S.sunColor.copy(ctx.sun.color); S.sunIntensity = ctx.sun.intensity;
    S.fogColor.copy(ctx.fogLin); S.fogDensity = ctx.scene.fog ? ctx.scene.fog.density : p.fog;
    S.wet = p.wet; S.night = !!p.night; S.exposure = p.exposure; S.preset = ctx.preset; S.flash = flash;
  }

  // ---------- per frame ----------
  function tick(dt, real, G) {
    const ctx = (G && G.scene && G.scene.userData.vgSky) || active;
    if (!ctx || !ctx.D) return;
    active = ctx;
    time += dt;
    const M = VG.MatFX;
    if (M && M.U) M.U.fxTime.value = time;
    // patch materials added after the level was built (bots, effects, detail), a few times a second at most
    rescanT -= real;
    if (ctx.patchPending || rescanT <= 0) {
      ctx.patchPending = false; rescanT = 2;
      if (M && M.patchScene) VG.safe('matfx', () => M.patchScene(ctx.scene, { quality: ctx.gfx }));
    }
    if (ctx.rain && ctx.rain.visible) ctx.rain.material.uniforms.time.value = time;
    // lightning: a double flicker lights the sky and the scene, thunder follows
    let flash = 0;
    if (ctx.D.p.lightning) {
      ctx.lightT -= dt;
      if (ctx.lightT <= 0) { ctx.flashT = 0; ctx.lightT = rnd(7, 20); ctx.near = Math.random() < 0.35; ctx.thunder = ctx.near ? 0.15 : rnd(0.8, 2.5); }
      if (ctx.flashT >= 0) {
        const t = ctx.flashT; ctx.flashT += dt;
        flash = Math.max(0, 1 - Math.abs(t - 0.05) / 0.06) + 0.7 * Math.max(0, 1 - Math.abs(t - 0.22) / 0.09) + 0.25 * Math.max(0, 1 - (t - 0.3) / 0.5) * (t > 0.3 ? 1 : 0);
        flash *= ctx.near ? 1 : 0.55;
        if (t > 0.9) ctx.flashT = -1;
      }
      if (ctx.thunder >= 0) { ctx.thunder -= dt; if (ctx.thunder < 0 && VG.Audio && VG.Audio.thunder) VG.safe('thunder', () => VG.Audio.thunder(ctx.near)); }
    }
    ctx.dome.material.uniforms.flash.value = flash * 0.6;
    ctx.hemi.intensity = ctx.hemiBase * (1 + flash * 7);
    ctx.sun.intensity = ctx.sunBase;
    updateFog(ctx);
    applyExposure(ctx);
    publish(ctx, flash);
  }

  // ---------- public API ----------
  // Compound: called once from buildWorld; lights + sky + fog + environment; G.sun = shadow-casting sun.
  Sky.setupCompound = function (scene, G) {
    const ctx = createContext(scene, { center: [0, 0], size: 64, shadows: true });
    G.sun = ctx.sun;
    applyPreset(ctx, G.wx || 'noon', true); // applyWeather follows with the match's preset
    return true;
  };
  // Every match: time of day / weather. wx in morning|noon|golden|overcast|rain|night.
  Sky.applyWeather = function (scene, G, wx) {
    let ctx = scene && scene.userData.vgSky;
    if (!ctx) { ctx = createContext(scene, { center: [0, 0], size: 64, shadows: true }); if (G) G.sun = ctx.sun; }
    ctx.gfx = gfxNow();
    applyPreset(ctx, resolveWx(wx));
    if (VG.MatFX && VG.MatFX.patchScene) VG.MatFX.patchScene(scene, { quality: ctx.gfx });
    return ctx;
  };
  // Campaign levels: {preset, center: [x, z], shadows, size} -> { sun, hemi }
  Sky.setupLevel = function (scene, o) {
    o = o || {};
    const ctx = createContext(scene, { center: o.center || [0, 0], size: o.size || 45, shadows: !!o.shadows });
    applyPreset(ctx, resolveWx(o.preset || 'night'));
    return { sun: ctx.sun, hemi: ctx.hemi, dome: ctx.dome, ctx };
  };
  Sky.preload = (name) => load(resolveWx(name));
  Sky.patchScene = (scene) => VG.MatFX && VG.MatFX.patchScene && VG.MatFX.patchScene(scene, { quality: gfxNow() });
})(typeof window !== 'undefined' ? window : globalThis);
