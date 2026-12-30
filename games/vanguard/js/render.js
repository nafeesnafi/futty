// Rendering upgrades around the post pipeline (task 2):
//   - per-preset quality table (read by post.js and setupRenderer)
//   - camera-following, texel-snapped sun shadow frustum (crisper near shadows on High/Ultra)
//   - Ultra: contact-hardening soft shadows (PCSS patched into three's PCF shadow branch)
//   - High/Ultra: planar ground reflection when the street is wet (mirror render, composited in post)
//   - dynamic resolution: pixel ratio follows the frame rate (VG.Render.dynRes = true/false)
// The pure helpers at the top have no THREE dependency so node can test them (test/render*.test.js).
(function () {
  // ---------- pure helpers ----------
  // gfx: 0 Low (phones, no post), 1 Medium, 2 High, 3 Ultra
  // Effects added by the render-quality pass (all off on Low, so Low costs exactly what it did):
  //   sss / caustics (material ALU, Medium+), detail (close-range detail normals, High+), aoBilateral (depth-aware
  //   AO upsample), vol / volSteps / volDiv / volFar (raymarched fog with shadowed sun light and lamp cones, at
  //   1/volDiv resolution, blended over time), bloomMips (dual-filter mip bloom levels), lensDirt.
  // Graphics pass 2: aerial (distance desaturation toward the sky's hue, Medium+, ALU only), ssr / ssrDiv
  //   (screen-space reflections on water: ray steps, at 1/ssrDiv resolution; High/Ultra, one pass), flare (lens
  //   ghosts toward the sun, ALU in the final pass, High/Ultra).
  const PRESETS = [
    { name: 'Low', pr: 1, post: false, shadowSize: 2048, shadowFollow: false, shadowExtent: 64, pcss: false, reflect: false,
      msaa: 0, aoSamples: 0, aoStr: 0, bloomHalf: false, fog: false, shafts: false, shaftSamples: 0, ae: false, mb: 0, sharpen: 0,
      sss: false, caustics: false, detail: false, aoBilateral: false, vol: false, volSteps: 0, volDiv: 0, volFar: 0, bloomMips: 0, lensDirt: false, aerial: false, ssr: 0, ssrDiv: 0, flare: false },
    { name: 'Medium', pr: 1.25, post: true, shadowSize: 2048, shadowFollow: false, shadowExtent: 64, pcss: false, reflect: false,
      msaa: 2, aoSamples: 7, aoStr: 1.3, bloomHalf: false, fog: true, shafts: true, shaftSamples: 20, ae: true, mb: 0, sharpen: 0,
      sss: true, caustics: true, detail: false, aoBilateral: false, vol: false, volSteps: 0, volDiv: 0, volFar: 0, bloomMips: 0, lensDirt: false, aerial: true, ssr: 0, ssrDiv: 0, flare: false },
    { name: 'High', pr: 2, post: true, shadowSize: 4096, shadowFollow: true, shadowExtent: 64, pcss: false, reflect: true,
      msaa: 4, aoSamples: 12, aoStr: 1.6, bloomHalf: false, fog: true, shafts: true, shaftSamples: 28, ae: true, mb: 8, sharpen: 0.18,
      sss: true, caustics: true, detail: true, aoBilateral: true, vol: true, volSteps: 8, volDiv: 4, volFar: 56, bloomMips: 4, lensDirt: false, aerial: true, ssr: 12, ssrDiv: 2, flare: true },
    { name: 'Ultra', pr: 2, post: true, shadowSize: 4096, shadowFollow: true, shadowExtent: 60, pcss: true, reflect: true,
      msaa: 4, aoSamples: 16, aoStr: 1.7, bloomHalf: true, fog: true, shafts: true, shaftSamples: 40, ae: true, mb: 12, sharpen: 0.26,
      sss: true, caustics: true, detail: true, aoBilateral: true, vol: true, volSteps: 16, volDiv: 2, volFar: 64, bloomMips: 5, lensDirt: true, aerial: true, ssr: 16, ssrDiv: 2, flare: true },
  ];
  function preset(gfx) { return PRESETS[Math.max(0, Math.min(3, Math.round(+gfx || 0)))]; }

  // dynamic resolution: pixel ratio range for a preset on a display.
  // lite ("Phone (lightest)", a flag on top of Low): at most 0.75 render scale, down to 0.5
  const LITE_PR = 0.75, LITE_MIN = 0.5;
  function dynResRange(gfx, dpr, lite) {
    if (lite) { const max = Math.min(dpr || 1, LITE_PR); return { min: Math.min(LITE_MIN, max), max }; }
    const max = Math.min(dpr || 1, preset(gfx).pr);
    // down to 75% of the top ratio; on high-DPI screens (High / Ultra render up to 2 pixels per CSS pixel) down to
    // one pixel per CSS pixel, which still looks sharp there and is a quarter of the fill work
    return { min: Math.max(0.5, +Math.min(max * 0.75, Math.max(1, max * 0.5)).toFixed(3)), max };
  }
  // graphics menu <select>: values 3..0 are the presets, -1 is "Phone (lightest)" = Low + the lite flag.
  // Settings always keep gfx in 0..3 (many modules index tables by it); lite is a separate boolean.
  function gfxChoice(value) {
    const v = Math.round(+value);
    if (v === -1) return { gfx: 0, lite: true };
    return { gfx: Number.isFinite(v) ? Math.max(0, Math.min(3, v)) : 1, lite: false };
  }
  // settings -> clean {gfx, lite} (old saves, bad values, a stray gfx -1) and the <select> value to show
  function gfxSettings(s) {
    s = s || {};
    const c = gfxChoice(s.gfx == null ? 1 : s.gfx);
    return { gfx: c.gfx, lite: c.lite || (s.lite === true && c.gfx === 0) };
  }
  const gfxSelectValue = (s) => { const c = gfxSettings(s); return c.lite ? '-1' : String(c.gfx); };
  // one controller step. st = { ratio, min, max, fps (smoothed), sinceChange, goodFor }
  // Lower 12% when below 52 fps, raise 6% after 3 s steadily above 58 fps (dead band between = hysteresis);
  // never more often than every 2 s. Returns the (possibly new) ratio.
  const DR = { low: 52, high: 58, every: 2, goodNeeded: 3, down: 0.88, up: 1.06 };
  function dynResStep(st, dt) {
    st.sinceChange += dt;
    st.goodFor = st.fps > DR.high ? st.goodFor + dt : 0;
    if (st.sinceChange < DR.every) return st.ratio;
    let r = st.ratio;
    if (st.fps < DR.low && r > st.min) r = Math.max(st.min, r * DR.down);
    else if (st.goodFor >= DR.goodNeeded && r < st.max) r = Math.min(st.max, r * DR.up);
    if (r !== st.ratio) { st.ratio = +r.toFixed(3); st.sinceChange = 0; st.goodFor = 0; }
    return st.ratio;
  }

  // automatic quality (perf.js): one graphics step down when the frame rate stays under AQ.low while dynamic
  // resolution is already at its floor (it does the fine control first), or under AQ.panic whatever the resolution.
  // Only ever steps down (never back up by itself), and waits AQ.cool seconds after a step (the new preset's shaders
  // compile, the resolution starts again from the top), so it cannot flip-flop. st = { slowT, panicT, coolT }
  const AQ = { low: 48, lowFor: 4, panic: 30, panicFor: 3, cool: 10 };
  function aqStep(st, dt, fps, atFloor) {
    st.coolT = Math.max(0, (st.coolT || 0) - dt);
    st.slowT = fps < AQ.low && atFloor ? (st.slowT || 0) + dt : Math.max(0, (st.slowT || 0) - dt * 2);
    st.panicT = fps < AQ.panic ? (st.panicT || 0) + dt : Math.max(0, (st.panicT || 0) - dt * 2);
    if (st.coolT > 0 || (st.slowT < AQ.lowFor && st.panicT < AQ.panicFor)) return false;
    st.slowT = st.panicT = 0; st.coolT = AQ.cool;
    return true;
  }

  // shadow camera basis, matching three's lookAt from (target + sunDir) toward target with up = +Y
  function norm(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function lightBasis(sunDir) {
    const z = norm(sunDir);
    let x = cross([0, 1, 0], z);
    if (Math.hypot(x[0], x[1], x[2]) < 1e-4) x = cross([0, 0, 1], z); // sun straight overhead
    x = norm(x);
    return { x, y: cross(z, x), z };
  }
  // move the frustum centre only in whole shadow-map texels (in light space), so static shadows don't shimmer
  // while the camera moves. extent = half width of the ortho frustum (m), mapSize = shadow map texels.
  function snapShadowCenter(center, sunDir, extent, mapSize) {
    const b = lightBasis(sunDir), t = (2 * extent) / mapSize;
    const u = Math.round(dot(center, b.x) / t) * t, v = Math.round(dot(center, b.y) / t) * t, w = dot(center, b.z);
    return [0, 1, 2].map(i => b.x[i] * u + b.y[i] * v + b.z[i] * w);
  }
  // frustum centre: on the ground, pushed ahead of the camera so what you look at gets the texels
  function followCenter(camPos, camFwd, extent) {
    const h = Math.hypot(camFwd[0], camFwd[2]) || 1, k = extent * 0.45;
    return [camPos[0] + camFwd[0] / h * k, 0, camPos[2] + camFwd[2] / h * k];
  }

  // ---------- colour grade per time of day (graphics pass 2; post.js FINAL mirrors these in GLSL) ----------
  // Medium/High/Ultra only (Low draws straight to the canvas with three's tone mapping). Zero extra passes: a few
  // instructions in the final pass. temperature/tint -1..1, saturation/contrast around 1, lift/gain per channel;
  // shadows/highlights: split toning, a colour multiplied into the dark / bright end (normalised to luminance 1 by
  // gradeTint, so they shift hue, not brightness). hue: share of the hue-keeping tone curve (0 = plain per-channel
  // ACES, which turns bright saturated colours yellow/pink; 1 = the curve on the brightest channel, hue and
  // saturation kept, only hot lights roll off to white).
  const LUMA = [0.2126, 0.7152, 0.0722];
  const luma = (c) => LUMA[0] * c[0] + LUMA[1] * c[1] + LUMA[2] * c[2];
  const GRADES = {
    golden: { temperature: 0.03, tint: 0.01, saturation: 1.07, contrast: 1.1, lift: [0.0, 0.002, 0.008], gain: [1.0, 0.99, 0.96],
      shadows: [0.92, 1.0, 1.1], highlights: [1.1, 0.99, 0.84], hue: 0.5 },
    morning: { temperature: 0.01, saturation: 1.06, contrast: 1.08, lift: [0, 0.002, 0.006], gain: [1, 1, 0.99],
      shadows: [0.95, 0.99, 1.08], highlights: [1.06, 0.99, 0.92], hue: 0.4 },
    noon: { temperature: 0.02, saturation: 1.08, contrast: 1.1, lift: [0, 0.002, 0.006], gain: [1, 1, 0.99],
      shadows: [0.97, 1.0, 1.05], highlights: [1.03, 1.0, 0.97], hue: 0.35 },
    overcast: { temperature: -0.02, saturation: 1.03, contrast: 1.1, lift: [-0.006, -0.004, 0], gain: [1, 1, 1],
      shadows: [0.97, 1.0, 1.04], highlights: [1.0, 1.0, 1.0], hue: 0.3 },
    rain: { temperature: -0.04, saturation: 0.96, contrast: 1.1, lift: [-0.004, -0.002, 0.002], gain: [0.98, 1, 1.02],
      shadows: [0.94, 1.0, 1.08], highlights: [0.99, 1.0, 1.01], hue: 0.3 },
    night: { temperature: -0.05, saturation: 1.04, contrast: 1.14, lift: [-0.006, -0.004, 0.002], gain: [1, 1, 1.02],
      shadows: [0.86, 0.97, 1.22], highlights: [1.04, 1.0, 0.94], hue: 0.45 },
  };
  const gradeFor = (wx) => GRADES[wx] || GRADES.golden;
  // a split-tone colour with luminance 1 (only the hue and strength of the shift remain)
  function gradeTint(c) { c = c || [1, 1, 1]; const l = luma(c) || 1; return [c[0] / l, c[1] / l, c[2] / l]; }
  // Narkowicz ACES fit (what post.js used alone before), per channel
  function acesCurve(x) { x = Math.max(0, x); return Math.min(1, Math.max(0, (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14))); }
  // the tone curve of the final pass: per-channel ACES blended with the same curve applied to the brightest channel
  // and the colour scaled by it, which keeps hue and saturation (a sunset stays orange instead of turning yellow);
  // past 2x over-exposure that branch whitens (fully white by 16x), like film, so hot lights still bloom to white
  function toneMap(c, hue) {
    const x = c.map(v => Math.max(0, v)), a = x.map(acesCurve), m = Math.max(x[0], x[1], x[2], 1e-5), tm = acesCurve(m);
    const t = Math.min(1, Math.max(0, (m - 2) / 14)), w = t * t * (3 - 2 * t);
    const b = x.map(v => v * tm / m + (tm - v * tm / m) * w);
    const k = hue == null ? 0.5 : hue;
    return a.map((v, i) => Math.min(1, Math.max(0, v + (b[i] - v) * k)));
  }
  // split toning on a display-referred colour: the shadow tint fades into the highlight tint with luminance
  function splitTone(c, sh, hi) {
    const s = gradeTint(sh), h = gradeTint(hi), l = luma(c), t = Math.min(1, Math.max(0, (l - 0.05) / 0.7)), k = t * t * (3 - 2 * t);
    return c.map((v, i) => v * (s[i] + (h[i] - s[i]) * k));
  }

  const api = { PRESETS, preset, dynResRange, GRADES, gradeFor, gradeTint, acesCurve, toneMap, splitTone, LUMA, LITE_PR, gfxChoice, gfxSettings, gfxSelectValue, dynResStep, DR, AQ, aqStep, lightBasis, snapShadowCenter, followCenter };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window === 'undefined' || typeof THREE === 'undefined') return;

  // ---------- browser ----------
  const VG = window.VG = window.VG || {};
  const R = VG.Render = Object.assign(VG.Render || {}, api);
  R.dynRes = !navigator.webdriver; // automated screenshots: software GL, frame rate means nothing
  R.forceWet = -1;                  // debug: >= 0 overrides the sky's wetness
  let renderer = null, gfx = 0, P = PRESETS[0], ground = null, errLogged = false;
  const dyn = { ratio: 1, min: 0.75, max: 1, fps: 60, sinceChange: 0, goodFor: 0 };
  R.dyn = dyn;

  // ---- PCSS: replaces three's 17-tap PCF in getShadow() (only reached when shadowMap.type = PCFShadowMap,
  // which only Ultra uses). Blocker search -> penumbra from receiver/blocker depth gap -> wide or tight PCF.
  // Tuned for the Ultra frustum (120 m wide, ~260 m deep): a sun disc ~1 degree across.
  const PCSS_FN = `
    #define PCSS_K 0.037
    #define PCSS_SEARCH 0.0026
    #define PCSS_MIN 0.00028
    #define PCSS_MAX 0.0026
    float pcssIGN(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
    vec2 pcssVogel(float i, float n, float phi) { float r = sqrt((i + 0.5) / n); float t = i * 2.39996323 + phi; return r * vec2(cos(t), sin(t)); }
    float PCSS(sampler2D sm, vec4 sc) {
      float phi = pcssIGN(gl_FragCoord.xy) * 6.2831853;
      float sum = 0.0, cnt = 0.0;
      for (int i = 0; i < 8; i++) {
        float d = unpackRGBAToDepth(texture2D(sm, sc.xy + pcssVogel(float(i), 8.0, phi) * PCSS_SEARCH));
        if (d < sc.z) { sum += d; cnt += 1.0; }
      }
      if (cnt < 0.5) return 1.0;
      float pen = clamp((sc.z - sum / cnt) * PCSS_K, PCSS_MIN, PCSS_MAX);
      float s = 0.0;
      for (int i = 0; i < 16; i++) s += texture2DCompare(sm, sc.xy + pcssVogel(float(i), 16.0, phi + 1.7) * pen, sc.z);
      return s / 16.0;
    }
  `;
  let pcssReady = false;
  (function patchPCSS() {
    try {
      const C = THREE.ShaderChunk, s = C.shadowmap_pars_fragment;
      const i = s.indexOf('float getShadow(');
      const tag = '#if defined( SHADOWMAP_TYPE_PCF )';
      const j = s.indexOf(tag, i);
      if (i < 0 || j < 0 || s.indexOf('unpackRGBAToDepth') < 0) return;
      C.shadowmap_pars_fragment = s.slice(0, i) + PCSS_FN + s.slice(i, j + tag.length) + '\n\t\t\treturn PCSS( shadowMap, shadowCoord );' + s.slice(j + tag.length);
      pcssReady = true;
    } catch (e) { console.warn('[render] PCSS patch skipped', e); }
  })();
  // ---- shadow edge fade (every preset with shadows): the sun's shadow map covers a box around the camera; at its
  // border shadows used to stop on a hard line that slid along the street. They now fade out over the last 7%.
  (function patchShadowEdge() {
    try {
      const C = THREE.ShaderChunk, s = C.shadowmap_pars_fragment;
      const i = s.indexOf('float getShadow('), j = s.indexOf('return shadow;', i), k = s.indexOf('vec2 cubeToUV', i);
      if (i < 0 || j < 0 || (k > 0 && j > k)) return;
      const FN = 'float vgShadowEdge( float s, vec2 uv ) { vec2 e = abs( uv - 0.5 ) * 2.0; return mix( s, 1.0, smoothstep( 0.86, 1.0, max( e.x, e.y ) ) ); }\n';
      let out = s.slice(0, i) + FN + s.slice(i, j) + 'return vgShadowEdge( shadow, shadowCoord.xy );' + s.slice(j + 'return shadow;'.length);
      out = out.replace('return PCSS( shadowMap, shadowCoord );', 'return vgShadowEdge( PCSS( shadowMap, shadowCoord ), shadowCoord.xy );');
      C.shadowmap_pars_fragment = out;
      R.shadowEdge = true;
    } catch (e) { console.warn('[render] shadow edge patch skipped', e); }
  })();
  R.shadowType = function (g) { return preset(g).pcss && pcssReady ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; };

  // called from setupRenderer() every match / settings change
  R.init = function (r, g, G) {
    renderer = r; gfx = +g || 0; P = preset(gfx);
    const range = dynResRange(gfx, window.devicePixelRatio || 1, !!(G && G.settings && G.settings.lite));
    dyn.min = range.min; dyn.max = range.max; dyn.ratio = range.max; dyn.fps = 60; dyn.sinceChange = 0; dyn.goodFor = 0;
    if (!P.reflect) freeRefl();
    const U = VG.MatFX && VG.MatFX.U;
    if (U) { U.fxSSS.value = P.sss ? 1 : 0; U.fxDetail.value = P.detail ? 1 : 0; if (!P.caustics) U.fxCaustK.value = 0; }
    if (!R._ticked && VG.ticks) { R._ticked = true; VG.ticks.push((dt, real, GG) => R.update(real, GG)); }
  };

  // true when dynamic resolution has nothing left to give (or is off): automatic quality may step the preset down
  R.dynAtFloor = function () { return !R.dynRes || !renderer || dyn.ratio <= dyn.min * 1.01; };

  // ---------- dynamic resolution (tick: runs only while the match is unpaused) ----------
  R.update = function (real, G) {
    if (!renderer || !(real > 0)) return;
    dyn.fps += (1 / real - dyn.fps) * Math.min(1, real * 2); // ~0.5 s smoothing
    if (!R.dynRes) { if (renderer.getPixelRatio() !== dyn.max) { dyn.ratio = dyn.max; renderer.setPixelRatio(dyn.max); } return; }
    const before = dyn.ratio, r = dynResStep(dyn, real);
    if (r !== before || Math.abs(renderer.getPixelRatio() - r) > 1e-3) renderer.setPixelRatio(r);
  };

  // ---------- water caustics on nearby surfaces (VG.Water instances report every frame) ----------
  let waterT = -1, waterY = 0;
  const waterShore = new THREE.Vector3(0, 0, 1e4);
  // shore: (nx, nz, c) with dot(xz, n) + c = distance from the shore line (> 0 over water); shift moves it
  R.waterSeen = function (y, shore, shift) { waterT = performance.now(); waterY = y; if (shore) waterShore.set(shore.x, shore.y, shore.z + (shift || 0)); else waterShore.set(0, 0, 1e4); };
  // post.js water reflections: the water level while some water surface reported in the last 0.6 s, else null
  const waterNow = { y: 0 };
  R.waterNow = function () { if (!(waterT > 0) || performance.now() - waterT > 600) return null; waterNow.y = waterY; return waterNow; };
  function updateCaustics() {
    const U = VG.MatFX && VG.MatFX.U;
    if (!U) return;
    const on = P.caustics && waterT > 0 && performance.now() - waterT < 600;
    const st = VG.Sky && VG.Sky.state, day = st && st.night ? 0.25 : 1, sunUp = st && st.sunDir ? Math.max(0, Math.min(1, st.sunDir.y * 4)) : 1;
    U.fxCaustK.value = on ? 0.9 * day * sunUp : 0; U.fxWaterY.value = waterY; U.fxShore.value.copy(waterShore);
  }

  // ---------- characters: sky-tinted fresnel rim (bots.js shares RIM_COL with every soldier material) ----------
  function updateRim() {
    const c = VG.SOLDIER_RIM_COL, st = VG.Sky && VG.Sky.state;
    if (!c || !st || !st.fogColor) return;
    const f = st.fogColor, l = Math.max(1e-3, 0.2126 * f.r + 0.7152 * f.g + 0.0722 * f.b);
    // hue from the sky (blue noon, warm dusk, grey rain), brightness kept at the original rim level (RIM.value
    // already dims it where a level wants), half way toward the neutral default so it never turns garish
    const k = 0.79 / l;
    c.setRGB(0.5 * 0.75 + 0.5 * f.r * k, 0.5 * 0.8 + 0.5 * f.g * k, 0.5 * 0.85 + 0.5 * f.b * k);
    if (st.sunColor && !st.night) c.lerp(st.sunColor, 0.12);
  }

  // ---------- light cones: Islands street lamps (setLamps) + spot lights found in the scene ----------
  // R.cones: up to 8 { p: [x, y, z], d: [x, y, z] (unit, cone axis), cos (outer), i (intensity), c: THREE.Color }
  let lampList = [], lampOn = null, lampScene = null, conesT = 0, spotScene = null, spots = [];
  R.cones = [];
  R.setLamps = function (list, onFn, scene) { lampList = list || []; lampOn = onFn || null; lampScene = scene || null; };
  const LAMP_COL = new THREE.Color(1.0, 0.72, 0.42);
  function updateCones(scene, camera) {
    if (!P.vol) { R.cones.length = 0; return; }
    const now = performance.now();
    if (now - conesT < 250) return;
    conesT = now;
    if (scene !== spotScene) { spotScene = scene; spots = []; scene.traverse(o => { if (o.isSpotLight) spots.push(o); }); }
    camera.getWorldPosition(v3);
    const cand = [];
    if (lampList.length && (!lampScene || lampScene === scene) && (!lampOn || lampOn())) {
      for (const l of lampList) {
        const dx = l[0] - v3.x, dz = l[2] - v3.z, d2 = dx * dx + dz * dz;
        if (d2 < 90 * 90) cand.push({ d2, p: l, d: [0, -1, 0], cos: 0.5, i: 1, c: LAMP_COL });
      }
    }
    for (const s of spots) {
      if (!s.visible || !(s.intensity > 0) || !s.parent) continue;
      const p = s.getWorldPosition(tgt), dx = p.x - v3.x, dz = p.z - v3.z, d2 = dx * dx + dz * dz;
      if (d2 > 120 * 120) continue;
      const t = s.target.getWorldPosition(up).sub(p).normalize();
      cand.push({ d2: d2 * 0.5, p: [p.x, p.y, p.z], d: [t.x, t.y, t.z], cos: Math.cos(s.angle), i: Math.min(2, s.intensity / 40 + 0.4), c: s.color });
    }
    cand.sort((a, b) => a.d2 - b.d2);
    R.cones = cand.slice(0, 8);
  }

  // ---------- ground for reflections ----------
  R.setGround = function (mesh) { ground = mesh || null; };
  function findGround(scene) {
    let best = null, area = 0;
    const box = new THREE.Box3(), sz = new THREE.Vector3();
    scene.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || !o.geometry || !o.visible) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); box.getSize(sz);
      if (sz.y > 0.05 || Math.abs(box.max.y) > 0.3) return;
      const a = sz.x * sz.z;
      if (a > area) { area = a; best = o; }
    });
    return area > 400 ? best : null;
  }

  // ---------- per-frame, right before the world render (also while paused: screenshots move the camera) ----------
  const v3 = new THREE.Vector3(), fwd = new THREE.Vector3(), sunDir = new THREE.Vector3();
  R.sunDir = function (G) {
    const st = VG.Sky && VG.Sky.state;
    if (st && st.sunDir) return sunDir.copy(st.sunDir).normalize();
    const s = G && G.sun;
    if (!s) return null;
    return sunDir.subVectors(s.position, s.target.position).normalize();
  };
  R.preRender = function (scene, camera) {
    if (gfx === 0) return;
    try {
      const G = VG.Game;
      if (!G || !renderer) return;
      if (G.sun && G.sun.castShadow && P.shadowFollow && G.mode !== 'campaign') followShadow(G, camera);
      reflect(scene, camera, G);
      updateCaustics(); updateRim(); updateCones(scene, camera);
    } catch (e) { if (!errLogged) { errLogged = true; console.error('[render]', e); } }
  };

  function followShadow(G, camera) {
    const s = G.sun, d = R.sunDir(G);
    if (!d || d.y < 0.02) return;
    const sc = s.shadow.camera, ext = P.shadowExtent, size = s.shadow.mapSize.x || 2048;
    if (sc.right !== ext || sc.far !== 300) {
      sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 300; sc.updateProjectionMatrix();
    }
    camera.getWorldDirection(fwd); camera.getWorldPosition(v3);
    const c = snapShadowCenter(followCenter([v3.x, v3.y, v3.z], [fwd.x, fwd.y, fwd.z], ext), [d.x, d.y, d.z], ext, size);
    s.target.position.set(c[0], c[1], c[2]);
    s.position.set(c[0] + d.x * 160, c[1] + d.y * 160, c[2] + d.z * 160);
    s.updateMatrixWorld(); s.target.updateMatrixWorld();
  }

  // ---------- planar reflection of the street (rendered half-res, composited by post.js from depth) ----------
  const REFL_NEAR_GROUND = 160; // post.js composites puddles within 160 m of the camera
  const refl = R.refl = { active: false, texture: null, vp: new THREE.Matrix4(), groundY: 0, wet: 0 };
  let rtRefl = null, mirrorCam = null, scannedScene = null;
  const plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4(), tgt = new THREE.Vector3(), up = new THREE.Vector3(), sz2 = new THREE.Vector2();
  function freeRefl() { if (rtRefl) { rtRefl.dispose(); rtRefl = null; } refl.active = false; refl.texture = null; }
  R.wetness = function () {
    if (R.forceWet >= 0) return R.forceWet;
    const st = VG.Sky && VG.Sky.state;
    return st && st.wet > 0 ? st.wet : 0;
  };
  function reflect(scene, camera, G) {
    refl.active = false;
    const wet = R.wetness();
    if (!P.reflect || wet <= 0.2 || !VG.Post || !VG.Post.active) return;
    if (!ground && scannedScene !== scene) { scannedScene = scene; R._autoGround = findGround(scene); }
    const gm = ground || R._autoGround;
    const gy = gm ? gm.getWorldPosition(v3).y : 0;
    camera.getWorldPosition(v3);
    if (v3.y < gy + 0.05 || v3.y > gy + REFL_NEAR_GROUND) return; // high above the street no puddle is close enough
    renderer.getDrawingBufferSize(sz2);
    const w = Math.max(1, sz2.x >> 1), h = Math.max(1, sz2.y >> 1);
    if (!rtRefl) rtRefl = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    if (rtRefl.width !== w || rtRefl.height !== h) rtRefl.setSize(w, h);
    if (!mirrorCam) mirrorCam = new THREE.PerspectiveCamera();
    // mirror the camera position, look target and up across y = gy
    // (a shorter far plane does not help here: the oblique near plane below rebuilds the frustum, and three culls
    // with that one)
    mirrorCam.fov = camera.fov; mirrorCam.aspect = camera.aspect; mirrorCam.near = camera.near; mirrorCam.far = camera.far;
    mirrorCam.position.set(v3.x, 2 * gy - v3.y, v3.z);
    camera.getWorldDirection(fwd); tgt.copy(v3).add(fwd); tgt.y = 2 * gy - tgt.y;
    up.set(0, 1, 0).applyQuaternion(camera.quaternion); up.y = -up.y;
    mirrorCam.up.copy(up); mirrorCam.lookAt(tgt); mirrorCam.updateMatrixWorld(); mirrorCam.updateProjectionMatrix();
    // oblique near plane = the ground, so nothing below the street leaks into the mirror (as three's Reflector)
    plane.set(new THREE.Vector3(0, 1, 0), -gy).applyMatrix4(mirrorCam.matrixWorldInverse);
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const e = mirrorCam.projectionMatrix.elements;
    q.x = (Math.sign(clip.x) + e[8]) / e[0]; q.y = (Math.sign(clip.y) + e[9]) / e[5]; q.z = -1; q.w = (1 + e[10]) / e[14];
    clip.multiplyScalar(2 / clip.dot(q));
    e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1 - 0.003; e[14] = clip.w;
    mirrorCam.projectionMatrixInverse.copy(mirrorCam.projectionMatrix).invert();
    refl.vp.multiplyMatrices(mirrorCam.projectionMatrix, mirrorCam.matrixWorldInverse);
    const auto = renderer.shadowMap.autoUpdate, gvis = gm ? gm.visible : true;
    renderer.shadowMap.autoUpdate = false; // reuse this frame's shadow map instead of drawing it twice
    if (gm) gm.visible = false;
    // [perf] small street furniture far from the camera is a blur in a puddle: the mirror skips it (perf.js list)
    const PF = VG.Perf, thin = PF && PF.detail && PF.detail.length && PF.MIRROR;
    if (thin) PF.updateDetail(v3, PF.MIRROR);
    renderer.setRenderTarget(rtRefl);
    try { renderer.render(scene, mirrorCam); } finally {
      renderer.setRenderTarget(null);
      renderer.shadowMap.autoUpdate = auto;
      if (gm) gm.visible = gvis;
      if (thin) PF.updateDetail(v3);
    }
    refl.active = true; refl.texture = rtRefl.texture; refl.groundY = gy; refl.wet = Math.min(1, wet);
  }
})();
