// LAST SIGNAL: CHATTOGRAM — single-player story campaign (a playable slice of four missions).
// Each mission is a small hand-built level plus a top-to-bottom async script. Timed moral decisions
// (narrative.js) feed the Psyche & Guilt matrix (VG.Story.psyche), which changes the squad's lines and
// the world's colour (VG.Trauma). Progress is saved after each mission.
(function () {
  const VG = window.VG, G = VG.Game, P = VG.Phys, N = VG.Nav, A = VG.Audio, FX = VG.FX, S = VG.Story, T = VG.Trauma;
  const $ = (id) => document.getElementById(id);
  const C = VG.Campaign = {};
  const SAVE = 'fsg.vanguard.lastsignal1';
  const PI = Math.PI;

  let run = 0, cp = { x: 0, y: 0, z: 0, yaw: 0 }, conds = [], tasks = [], level = null, flags = {};
  let squad = [], idx = 0, flashlight = null, waterY = null, splashT = 0, ghosts = [], ghostT = 8;
  const v1 = new THREE.Vector3();

  // ---------- small script helpers ----------
  C.checkpoint = () => cp;
  const setCP = (x, y, z, yaw) => { cp = { x, y, z, yaw }; };
  const until = (fn) => new Promise((res) => conds.push({ fn, res }));
  const task = (fn) => new Promise((res) => tasks.push({ fn, res }));
  const wait = (s) => S.wait(s);
  const p = () => G.player;
  const inZone = (x0, z0, x1, z1, y0, y1) => { const q = G.player.pos; return q.x > x0 && q.x < x1 && q.z > z0 && q.z < z1 && q.y >= (y0 ?? -5) && q.y < (y1 ?? 99); };
  const allDead = (list) => list.every(b => !b.alive);
  const orTime = (promise, sec) => Promise.race([promise, wait(sec)]); // never softlock on a stuck enemy
  const yawTo = (from, to) => Math.atan2(-(to.x - from.x), -(to.z - from.z));
  const say = (lines) => S.say(lines.map(([who, text, radio]) => ({ who, text, radio: !!radio })));
  function guard(token) { if (token !== run) throw new Error('campaign stopped'); }

  // ---------- level construction ----------
  const kit = () => VG.Map.kit;
  const box = (x0, y0, z0, x1, y1, z1, key, o) => kit().B(x0, z0, x1, z1, y0, y1, key, o);
  // wall along X at z with openings [{c, w, b (sill), top}]
  function wallX(z, x0, x1, y0, h, t, key, holes, o) {
    let x = x0;
    for (const d of (holes || []).slice().sort((a, b) => a.c - b.c)) {
      const a = d.c - d.w / 2, e = d.c + d.w / 2, bot = d.b || 0, top = d.top || 2.3;
      if (a > x) box(x, y0, z - t / 2, a, y0 + h, z + t / 2, key, o);
      if (bot > 0) box(a, y0, z - t / 2, e, y0 + bot, z + t / 2, key, o);
      if (top < h) box(a, y0 + top, z - t / 2, e, y0 + h, z + t / 2, key, o);
      x = e;
    }
    if (x < x1) box(x, y0, z - t / 2, x1, y0 + h, z + t / 2, key, o);
  }
  function wallZ(x, z0, z1, y0, h, t, key, holes, o) {
    let z = z0;
    for (const d of (holes || []).slice().sort((a, b) => a.c - b.c)) {
      const a = d.c - d.w / 2, e = d.c + d.w / 2, bot = d.b || 0, top = d.top || 2.3;
      if (a > z) box(x - t / 2, y0, z, x + t / 2, y0 + h, a, key, o);
      if (bot > 0) box(x - t / 2, y0, a, x + t / 2, y0 + bot, e, key, o);
      if (top < h) box(x - t / 2, y0 + top, a, x + t / 2, y0 + h, e, key, o);
      z = e;
    }
    if (z < z1) box(x - t / 2, y0, z, x + t / 2, y0 + h, z1, key, o);
  }
  // straight flight rising toward +z
  function stairs(x0, x1, z0, yBase, rise, n, key) {
    for (let i = 0; i < n; i++) box(x0, yBase, z0 + i * 0.5, x1, yBase + (i + 1) * rise, z0 + (i + 1) * 0.5, key, { walk: true, tex: 1.5 });
  }

  // the look of each mission (sky preset, wetness, ground, water): a pure table in water.js (tested in node)
  const LOOK_FALLBACK = [{ preset: 'night', wet: 0.85 }, { preset: 'night', wet: 0.8 }, { preset: 'overcast', wet: 0.6 }, { preset: 'golden', finale: 'overcast', wet: 0.4 }];
  const look = (n) => (VG.Water && VG.Water.MISSIONS && VG.Water.MISSIONS[n]) || LOOK_FALLBACK[n];
  const gfxNow = () => +G.settings.gfx || 0;

  // Per-level copy of the sky preset's values (the shared VG.Sky.presets table is never touched): wetness,
  // exposure. VG.Sky republishes these every frame (wet streets, puddles, reflections), so they stick.
  function skyTune(over) {
    const ctx = level && level.sky;
    if (!ctx || !ctx.D) return;
    const p = Object.assign({}, ctx.D.p, over || {});
    if (over && over.exposureMul) p.exposure = ctx.D.p.exposure * over.exposureMul;
    ctx.D = Object.assign({}, ctx.D, { p });
    const U = VG.MatFX && VG.MatFX.U;
    if (U) { U.fxWet.value = p.wet; U.fxRain.value = level.rainAmt > 0 ? 1 : 0; }
    level.tune = over;
  }

  function newLevel(cfg) {
    G.buildCore();
    restoreGrade(); // night vision grade from the previous level (re-applied if NV is still on)
    if (VG.SOLDIER_RIM) VG.SOLDIER_RIM.value = 0.14; // subtler in the story's dusk and night scenes
    if (!G.player) G.player = new VG.Player(G);
    const gfx = gfxNow();
    const scene = G.scene = new THREE.Scene();
    // real sky, image-based light and fog from VG.Sky; the old hand-set lights stay as the fallback
    let sky = null;
    if (cfg.preset && VG.Sky && VG.Sky.setupLevel) {
      try { sky = VG.Sky.setupLevel(scene, { preset: cfg.preset, center: cfg.center, shadows: gfx > 0 && cfg.shadows !== false, size: cfg.size || 45 }); }
      catch (e) { console.warn('[campaign] sky setup failed, using the plain lights', e); sky = null; }
    }
    let hemi, moon;
    if (sky) {
      hemi = sky.hemi; moon = sky.sun;
      G.sun = moon.castShadow ? moon : null;
      if (cfg.finale && VG.Sky.preload) VG.Sky.preload(cfg.finale);
    } else {
      scene.background = new THREE.Color(cfg.bg);
      scene.fog = new THREE.Fog(cfg.bg, cfg.fog[0], cfg.fog[1]);
      scene.environment = G.envFor(cfg.env || 'night');
      hemi = new THREE.HemisphereLight(cfg.sky, cfg.ground, cfg.hemi);
      scene.add(hemi);
      moon = new THREE.DirectionalLight(cfg.moonColor || 0xa8bcd8, cfg.moon);
      moon.position.set(-30, 60, -25);
      if (cfg.shadows) {
        moon.castShadow = true;
        const sc = moon.shadow.camera; sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 5; sc.far = 160;
        moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.04;
        moon.target.position.set(cfg.center[0], 0, cfg.center[1]); moon.position.set(cfg.center[0] - 30, 60, cfg.center[1] - 25);
      }
      scene.add(moon, moon.target);
      G.sun = cfg.shadows ? moon : null;
    }
    scene.add(G.camera);
    FX.init(scene);
    VG.Map.begin(scene, gfx);
    // the flashlight rides on the camera
    if (flashlight) { G.camera.remove(flashlight); G.camera.remove(flashlight.target); }
    flashlight = new THREE.SpotLight(0xfff0d8, 0, 34, 0.42, 0.6, 1.3);
    flashlight.position.set(0.15, -0.12, 0); flashlight.target.position.set(0.05, -0.2, -6);
    G.camera.add(flashlight); G.camera.add(flashlight.target);
    let ground = null;
    if (cfg.groundKey !== false) {
      // ground: only where there is land (the sea and the river get their own surface), scanned PBR when present
      const gr = cfg.groundRect || [-150, -150, 150, 150], gw = gr[2] - gr[0], gd = gr[3] - gr[1];
      const tile = cfg.groundTile || 4;
      const set = cfg.groundPBR && VG.Assets && VG.Assets.pbr ? VG.safe('assets', () => VG.Assets.pbr(cfg.groundPBR, [gw / tile, gd / tile])) : null;
      let mat;
      if (set && set.map) {
        mat = new THREE.MeshStandardMaterial({ map: set.map, normalMap: set.normalMap, roughnessMap: set.roughnessMap, aoMap: set.aoMap || null, color: cfg.groundTint || 0xffffff, roughness: 1 });
      } else {
        const rr = (t) => { const c2 = t.clone(); c2.needsUpdate = true; c2.repeat.set(gw / 6, gd / 6); return c2; };
        mat = new THREE.MeshStandardMaterial({ map: rr(VG.Tex.asphalt()), color: cfg.groundColor || 0x777777,
          normalMap: rr(VG.Tex.normal('asphalt', 2.2)), roughnessMap: rr(VG.Tex.rough('asphalt', cfg.rain ? 0.55 : 0.9, 0.2)), roughness: 1 });
      }
      ground = new THREE.Mesh(new THREE.PlaneGeometry(gw, gd), mat);
      ground.rotation.x = -PI / 2; ground.position.set((gr[0] + gr[2]) / 2, 0, (gr[1] + gr[3]) / 2); ground.receiveShadow = true; scene.add(ground);
    }
    if (VG.Render && VG.Render.setGround) VG.Render.setGround(ground);
    level = { scene, hemi, hemiBase: cfg.hemi, skyCol: hemi.color.clone(), groundCol: hemi.groundColor.clone(), fogCol: scene.fog.color.clone(), nvOn: false, moon, moonBase: cfg.moon,
      lightningT: cfg.lightning && !sky ? 6 : -1, rain: null, roofs: cfg.roofs || [], light: cfg.flashOn !== false,
      sky: sky ? sky.ctx : null, waters: [], bobbers: [], anims: [], rainAmt: cfg.rain || 0, gfx, ground, rnd: rand(cfg.seed || 1) };
    if (sky) skyTune({ wet: cfg.wet != null ? cfg.wet : look(0).wet, exposureMul: cfg.exposureMul || 1 });
    if (cfg.rain) level.rain = makeRain(scene, cfg.rain);
    waterY = null;
    return scene;
  }
  function finishLevel(bounds) {
    VG.Map.end();
    if (level.pendingWindows) { windows(level.pendingWindows); level.pendingWindows = null; }
    N.build(bounds);
    G.built = 'campaign';
    G.setupRenderer();
  }

  // ---------- realism: water, props, signs, cables (visual only: nothing here adds collision) ----------
  function rand(seed) {
    if (VG.Water && VG.Water.rng) return VG.Water.rng(seed);
    let a = seed >>> 0; return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296);
  }
  function addWater(o) {
    if (!VG.Water || !VG.Water.create) return null;
    const w = VG.safe('water', () => VG.Water.create(Object.assign({ gfx: level.gfx }, o)));
    if (!w) return null;
    level.scene.add(w.mesh); level.waters.push(w);
    return w;
  }
  // a library model placed in the world; resolves to the group (or null if the level was replaced meanwhile)
  function prop(id, x, y, z, rotY, scale, opts) {
    if (!VG.Assets || !VG.Assets.load) return Promise.resolve(null);
    const lv = level;
    return VG.Assets.load(id).then((g) => {
      if (level !== lv || !g || g.userData.missing) return null;
      g.position.set(x, y, z); g.rotation.y = rotY || 0;
      if (scale) g.scale.setScalar(scale);
      if (opts && opts.noShadow) g.traverse((o) => { o.castShadow = false; });
      lv.scene.add(g);
      return g;
    });
  }
  // many copies of one model, one draw call per sub-mesh: items [[x, y, z, rotY, scale], ...]
  function props(id, items, opts) {
    if (!VG.Assets || !VG.Assets.instanced || !items.length) return;
    const lv = level, q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3();
    const ms = items.map(([x, y, z, r, k, tilt]) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(tilt || 0, r || 0, 0)), s.setScalar(k || 1)));
    VG.Assets.instanced(id, ms, opts).then((g) => { if (level === lv && g) lv.scene.add(g); });
  }
  // a Bangla shop signboard (flex print / backlit) on a wall; x/z = centre of the board's face
  function signboard(x, y, z, rotY, w, h, seed, style) {
    if (!VG.Signs || !VG.Signs.texture) return null;
    const pick = VG.Signs.random(seed);
    const tex = VG.Signs.texture(Object.assign({}, pick, { style: style || 'flex', w: 1024, h: Math.round(1024 * h / w) }));
    const lit = style === 'lit';
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, emissiveMap: lit ? tex : null, emissive: lit ? 0xffffff : 0x000000, emissiveIntensity: lit ? 0.42 : 0 });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); m.rotation.y = rotY || 0; m.receiveShadow = true;
    level.scene.add(m);
    return m;
  }
  // sagging cables: [[ax, ay, az, bx, by, bz, sag], ...] merged into one mesh (tubes on Medium+, lines on Low)
  function cables(list, radius) {
    const pos = [], idx = [], lines = level.gfx === 0;
    const r = radius || 0.018, seg = 14, rs = 4;
    for (const [ax, ay, az, bx, by, bz, sag] of list) {
      const pts = [];
      for (let i = 0; i <= seg; i++) { const t = i / seg; pts.push(new THREE.Vector3(ax + (bx - ax) * t, ay + (by - ay) * t - 4 * (sag || 0.5) * t * (1 - t), az + (bz - az) * t)); }
      if (lines) { for (let i = 0; i < seg; i++) pos.push(pts[i].x, pts[i].y, pts[i].z, pts[i + 1].x, pts[i + 1].y, pts[i + 1].z); continue; }
      const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, rs, false);
      const base = pos.length / 3, p = g.attributes.position.array;
      for (let i = 0; i < p.length; i++) pos.push(p[i]);
      const ix = g.index.array; for (let i = 0; i < ix.length; i++) idx.push(ix[i] + base);
      g.dispose();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    let m;
    if (lines) m = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x0c0c0c }));
    else { geo.setIndex(idx); geo.computeVertexNormals(); m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.55 })); m.castShadow = true; }
    level.scene.add(m);
    return m;
  }
  // sandbags stacked over a low cover box (the box keeps its collision; the bags only dress it)
  let bagGeo = null;
  function sandbags(x0, z0, x1, z1, h) {
    if (!bagGeo) {
      bagGeo = new THREE.SphereGeometry(0.5, 10, 6);
      const p = bagGeo.attributes.position;
      for (let i = 0; i < p.count; i++) { // a flattened pillow: squarer ends, a flat bottom
        let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        x = Math.sign(x) * Math.pow(Math.abs(x * 2), 0.35) * 0.5; z = Math.sign(z) * Math.pow(Math.abs(z * 2), 0.6) * 0.5; y = Math.max(Math.min(y, 0.36), -0.3);
        p.setXYZ(i, x * 0.66, y * 0.34, z * 0.4);
      }
      bagGeo.computeVertexNormals();
    }
    const along = (x1 - x0) >= (z1 - z0), L = along ? x1 - x0 : z1 - z0, D = along ? z1 - z0 : x1 - x0;
    const rows = Math.max(1, Math.round(D / 0.36)), layers = Math.max(1, Math.round(h / 0.15)), cols = Math.max(1, Math.round(L / 0.6));
    const R = level.rnd, mats = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1);
    for (let l = 0; l < layers; l++) for (let r = 0; r < rows; r++) for (let c = 0; c < cols + (l % 2); c++) {
      const u = Math.min(L - 0.3, Math.max(0.3, (c + (l % 2 ? 0 : 0.5)) * (L / cols))), v = (r + 0.5) * (D / rows);
      const x = along ? x0 + u : x0 + v, z = along ? z0 + v : z0 + u, y = 0.09 + l * (h - 0.05) / layers + 0.02;
      q.setFromEuler(e.set((R() - 0.5) * 0.08, (along ? 0 : PI / 2) + (R() - 0.5) * 0.25, (R() - 0.5) * 0.08));
      s.set(1 + R() * 0.12, 1 + R() * 0.15, 1.12);
      mats.push(m4.compose(new THREE.Vector3(x, y, z), q, s).clone());
    }
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
    const map = VG.Assets && VG.Assets.pbr ? VG.safe('assets', () => VG.Assets.pbr('weathered_planks', 0.6)) : null;
    if (map && map.normalMap) { mat.normalMap = map.normalMap; mat.normalScale.set(0.6, 0.6); }
    const im = new THREE.InstancedMesh(bagGeo, mat, mats.length);
    mats.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, new THREE.Color(0xa08e68).multiplyScalar(0.8 + R() * 0.3)); });
    im.castShadow = im.receiveShadow = true;
    level.scene.add(im);
  }
  // reed beds and wild grass: crossed bending blades, instanced (walk-through)
  function reeds(count, place, tall) {
    const blades = 9, pos = [], nrm = [];
    const R = rand(77);
    for (let b = 0; b < blades; b++) {
      const a = R() * PI * 2, lean = 0.15 + R() * 0.35, hgt = (tall || 1.8) * (0.6 + R() * 0.5), w = 0.035 + R() * 0.02;
      const ox = (R() - 0.5) * 0.35, oz = (R() - 0.5) * 0.35, dx = Math.cos(a), dz = Math.sin(a);
      const P = (t, side) => { const bend = lean * t * t * hgt; return [ox + dx * bend + (-dz) * w * (1 - t) * side, hgt * t, oz + dz * bend + dx * w * (1 - t) * side]; };
      for (let i = 0; i < 4; i++) {
        const t0 = i / 4, t1 = (i + 1) / 4, A = P(t0, -1), B = P(t0, 1), C = P(t1, -1), D = P(t1, 1);
        pos.push(...A, ...B, ...C, ...B, ...D, ...C);
        for (let k = 0; k < 6; k++) nrm.push(dx * 0.3, 0.6, dz * 0.3);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    const mat = new THREE.MeshStandardMaterial({ color: 0x8a8150, roughness: 0.85, side: THREE.DoubleSide });
    const im = new THREE.InstancedMesh(geo, mat, count);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), c = new THREE.Color();
    const r2 = level.rnd;
    for (let i = 0; i < count; i++) {
      const [x, y, z] = place(r2, i), k = 0.7 + r2() * 0.6;
      im.setMatrixAt(i, m4.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(0, r2() * PI * 2, 0)), s.set(k, k * (0.8 + r2() * 0.4), k)));
      im.setColorAt(i, c.setHSL(0.13 + r2() * 0.06, 0.25 + r2() * 0.15, 0.22 + r2() * 0.14));
    }
    im.castShadow = level.gfx > 0; im.receiveShadow = true;
    level.scene.add(im);
    return im;
  }
  // a wooden country boat (nouka): an open hull with an upswept bow and stern, thwarts, painted strake
  let boatGeo = null;
  function boatGeometry() {
    if (boatGeo) return boatGeo;
    const L = 7, Wd = 0.85, D = 0.62, nu = 24, nv = 10, pos = [], uv = [], idx = [];
    for (let i = 0; i <= nu; i++) {
      const u = i / nu, s = Math.sin(PI * u);
      const w = Wd * Math.pow(s, 0.7), d = D * Math.pow(s, 0.45), rise = 0.75 * Math.pow(Math.abs(2 * u - 1), 3.2);
      for (let j = 0; j <= nv; j++) {
        const v = j / nv * 2 - 1;
        pos.push(v * w, rise - d * (1 - v * v) + d * 0.1, (u - 0.5) * L); uv.push(u * 3, j / nv);
      }
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const a = i * (nv + 1) + j, b = a + nv + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    boatGeo = new THREE.BufferGeometry();
    boatGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    boatGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    boatGeo.setIndex(idx); boatGeo.computeVertexNormals();
    return boatGeo;
  }
  function boat(x, z, rotY, paint, opts) {
    const g = new THREE.Group();
    const wood = VG.Assets && VG.Assets.pbr ? VG.safe('assets', () => VG.Assets.pbr('weathered_planks', 1)) : null;
    const mat = new THREE.MeshStandardMaterial({ color: paint || 0x6a5236, roughness: 0.9, side: THREE.DoubleSide, map: wood ? wood.map : null, normalMap: wood ? wood.normalMap : null });
    const hull = new THREE.Mesh(boatGeometry(), mat); hull.castShadow = hull.receiveShadow = true; g.add(hull);
    const plank = new THREE.MeshStandardMaterial({ color: 0x4a3a28, roughness: 0.95, map: wood ? wood.map : null });
    for (const zz of [-1.6, 0, 1.4]) { const t = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.05, 0.28), plank); t.position.set(0, 0.16, zz); t.castShadow = true; g.add(t); }
    if (opts && opts.canopy) { // a curved bamboo-mat hood over the middle
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 2.2, 12, 1, true, PI / 2, PI), new THREE.MeshStandardMaterial({ color: 0x55483a, roughness: 1, side: THREE.DoubleSide }));
      c.rotation.x = PI / 2; c.position.set(0, 0.12, 0.2); c.castShadow = true; g.add(c);
    }
    g.position.set(x, opts && opts.y != null ? opts.y : 0, z); g.rotation.y = rotY || 0;
    level.scene.add(g);
    if (opts && opts.water) level.bobbers.push({ o: g, w: opts.water, x, z, yaw: rotY || 0, off: opts.off != null ? opts.off : 0.32, ph: level.rnd() * 6 });
    return g;
  }
  // far shore / skyline silhouettes beyond the playable area (no collision, lost in the haze)
  // facing: +1/-1 = the side (z for a row along x, x for a row along z) that gets window panes; litK = lit share
  function skyline(x0, z0, x1, z1, n, hmin, hmax, key, facing, litK) {
    const R = level.rnd, alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0), win = [];
    for (let i = 0; i < n; i++) {
      const t = (i + R() * 0.5) / n, w = 6 + R() * 10, h = hmin + R() * (hmax - hmin), d = 6 + R() * 6;
      const cx = x0 + (x1 - x0) * t, cz = z0 + (z1 - z0) * t;
      if (alongX) kit().visBox(cx - w / 2, 0, cz - d / 2, cx + w / 2, h, cz + d / 2, key || 'concrete', { noAO: true, tex: 4 });
      else kit().visBox(cx - d / 2, 0, cz - w / 2, cx + d / 2, h, cz + w / 2, key || 'concrete', { noAO: true, tex: 4 });
      if (!facing) continue;
      kit().visBox(alongX ? cx - w / 2 - 0.2 : cx - d / 2 - 0.2, h, alongX ? cz - d / 2 - 0.2 : cz - w / 2 - 0.2, alongX ? cx + w / 2 + 0.2 : cx + d / 2 + 0.2, h + 0.35, alongX ? cz + d / 2 + 0.2 : cz + w / 2 + 0.2, 'trim', { noAO: true });
      for (let fy = 2.2; fy < h - 1; fy += 3.1) for (let u = -w / 2 + 1.6; u < w / 2 - 1; u += 2.6) {
        const face = (alongX ? d : d) / 2 + 0.03;
        if (alongX) win.push([cx + u, fy, cz + facing * face, facing > 0 ? 0 : PI, R() < (litK || 0.12)]);
        else win.push([cx + facing * face, fy, cz + u, facing > 0 ? PI / 2 : -PI / 2, R() < (litK || 0.12)]);
      }
    }
    if (win.length) level.pendingWindows = (level.pendingWindows || []).concat(win);
  }
  // the mission's look merged into its level config (explicit cfg values win)
  function lookCfg(n, cfg) {
    const L = look(n);
    return Object.assign({ preset: L.preset, finale: L.finale, wet: L.wet, groundPBR: L.ground, groundTile: L.groundTile, exposureMul: L.exposure, seed: 101 + n * 17 }, cfg);
  }
  // tumbled concrete blocks (breakwater): [[x, y, z, size, yaw, tilt], ...], one instanced mesh
  function blocks(list) {
    const set = VG.Assets && VG.Assets.pbr ? VG.safe('assets', () => VG.Assets.pbr('dirty_concrete', 0.5)) : null;
    const mat = new THREE.MeshStandardMaterial({ color: 0x9a968e, roughness: 0.95, map: set ? set.map : null, normalMap: set ? set.normalMap : null });
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, list.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    list.forEach(([x, y, z, k, yaw, tilt], i) => im.setMatrixAt(i, m4.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(tilt || 0, yaw || 0, (tilt || 0) * 0.7)), new THREE.Vector3(k, k * 0.85, k))));
    im.castShadow = im.receiveShadow = true;
    level.scene.add(im);
    return im;
  }
  // window panes on a facade (dark glass, a few lit), instanced: face = {x|z, dir}
  function windows(list) {
    const dark = [], lit = [];
    for (const w of list) (w[4] ? lit : dark).push(w);
    const add = (arr, mat) => {
      if (!arr.length) return;
      const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, arr.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
      arr.forEach(([x, y, z, rot], i) => im.setMatrixAt(i, m4.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot), new THREE.Vector3(1.1, 1.35, 1))));
      level.scene.add(im);
    };
    add(dark, new THREE.MeshStandardMaterial({ color: 0x0b0d10, roughness: 0.08, metalness: 0.1 }));
    const lm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb46a).multiplyScalar(0.75) }); lm.userData.noFX = true;
    add(lit, lm);
  }
  // a little glowing bulb (emissive only: real lights are kept to a handful)
  function glow(x, y, z, color, size) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(size || 0.06, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(4) }));
    m.position.set(x, y, z); m.material.userData.noFX = true; level.scene.add(m); return m;
  }
  function updateWater(dt) {
    if (!level || !level.waters) return;
    for (const w of level.waters) w.update(dt);
    for (const f of level.anims) f(dt);
    for (const b of level.bobbers) {
      const s = b.w.slopeAt(b.x, b.z);
      b.o.position.y = b.w.heightAt(b.x, b.z) + b.off + Math.sin(G.now * 1.3 + b.ph) * 0.025;
      b.o.rotation.set(Math.atan(-s[1]) * 0.8 + Math.sin(G.now * 0.9 + b.ph) * 0.02, b.yaw, Math.atan(s[0]) * 0.8 + Math.sin(G.now * 1.1 + b.ph) * 0.03, 'YXZ');
    }
  }

  // ---------- night vision: green phosphor through the lights (all graphics levels) and the post grade (Medium+) ----------
  let gradeSaved = null;
  function setNVLook(on) {
    const L = level, ctx = L.sky;
    if (ctx) {
      if (on) {
        L.nvSave = { hemiBase: ctx.hemiBase, sky: L.hemi.color.clone(), gnd: L.hemi.groundColor.clone(), fog: ctx.fogLin ? ctx.fogLin.clone() : null };
        ctx.hemiBase = Math.max(0.35, ctx.hemiBase) * 5;
        L.hemi.color.setRGB(0.55, 1, 0.6); L.hemi.groundColor.setRGB(0.12, 0.35, 0.16);
        if (ctx.fogLin) ctx.fogLin.setRGB(0.012, 0.05, 0.02);
      } else if (L.nvSave) {
        const s = L.nvSave; ctx.hemiBase = s.hemiBase; L.hemi.color.copy(s.sky); L.hemi.groundColor.copy(s.gnd);
        if (s.fog && ctx.fogLin) ctx.fogLin.copy(s.fog);
        L.nvSave = null;
      }
    } else if (on) { L.hemi.color.setHex(0x9dffaa); L.hemi.groundColor.setHex(0x2a6a34); L.scene.fog.color.setHex(0x06140a); }
    else { L.hemi.color.copy(L.skyCol); L.hemi.groundColor.copy(L.groundCol); L.scene.fog.color.copy(L.fogCol); }
    const PP = VG.Post;
    if (PP && PP.setGrade && PP.u) {
      if (on) {
        if (!gradeSaved) gradeSaved = { grade: Object.assign({}, PP.grade), grain: PP.u.grain ? PP.u.grain.value : 0.012 };
        PP.setGrade({ temperature: 0, tint: 0.4, saturation: 0.45, contrast: 1.1, lift: [0.0, 0.018, 0.006], gain: [0.42, 1.18, 0.5] });
        if (PP.u.grain) PP.u.grain.value = 0.07;
      } else restoreGrade();
    }
  }
  function restoreGrade() {
    const PP = VG.Post;
    if (!gradeSaved || !PP || !PP.setGrade) return;
    PP.setGrade(null); PP.setGrade(gradeSaved.grade);
    if (PP.u && PP.u.grain) PP.u.grain.value = gradeSaved.grain;
    gradeSaved = null;
  }

  function makeRain(scene, amount) {
    const n = Math.round(1400 * amount), pos = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) { const x = (Math.random() - 0.5) * 40, y = Math.random() * 20, z = (Math.random() - 0.5) * 40; pos.set([x, y, z, x + 0.03, y - 0.5, z], i * 6); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x8a98a6, transparent: true, opacity: 0.22 }));
    lines.frustumCulled = false; scene.add(lines);
    return { lines, pos, n, off: new Float32Array(n * 3).map(() => 0) };
  }
  function updateRain(dt) {
    const r = level && level.rain; if (!r) return;
    const c = G.camera.position, pos = r.pos;
    for (let i = 0; i < r.n; i++) {
      const k = i * 6;
      let y = pos[k + 1] - 22 * dt;
      let x = pos[k], z = pos[k + 2];
      if (y < c.y - 6 || Math.abs(x - c.x) > 20 || Math.abs(z - c.z) > 20) { x = c.x + (Math.random() - 0.5) * 40; z = c.z + (Math.random() - 0.5) * 40; y = c.y + 8 + Math.random() * 8; }
      let hide = false;
      for (const rf of level.roofs) if (x > rf[0] && x < rf[2] && z > rf[1] && z < rf[3]) { hide = true; break; }
      pos[k] = x; pos[k + 1] = y; pos[k + 2] = z;
      pos[k + 3] = x + 0.03; pos[k + 4] = hide ? y : y - 0.55; pos[k + 5] = z;
    }
    r.lines.geometry.attributes.position.needsUpdate = true;
  }

  // ---------- characters ----------
  function setWpn(b, id) { b.wpn = id; b.def = VG.WEAPONS[id]; b.mag = b.def.mag; for (const k in b.guns) b.guns[k].group.visible = k === id; }
  function style(b, kind) {
    const m = b.mats;
    if (kind === 'insurgent') {
      m.pants.color.setHex([0x2b2f36, 0x3a3127, 0x2f3b2c][idx % 3]); m.vest.color.setHex([0x4a4036, 0x3b3f44, 0x55493a][idx % 3]);
      m.band.color.setHex(0x222222); m.band.emissive.setHex(0); b.helmet.visible = false;
    } else if (kind === 'civ') {
      m.pants.color.setHex([0x3d3a52, 0x5a4a3a, 0x40362e, 0x2e3a4a][idx % 4]); m.vest.color.setHex([0x7a3a3a, 0x8a7a5a, 0x5a6a7a, 0x6b4f6b][idx % 4]);
      m.band.color.copy(m.vest.color); m.band.emissive.setHex(0); b.helmet.visible = false; for (const o of b.kit || []) o.visible = false;
    } else if (kind === 'squad') { m.band.color.setHex(0x55663a); m.band.emissive.setHex(0); }
  }
  function nameTag(b, text) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: VG.Tex.label(text, '#b8d98a'), depthTest: false, transparent: true, opacity: 0.8 }));
    sp.scale.set(0.8, 0.2, 1); sp.position.y = 2.1; sp.renderOrder = 5; b.model.add(sp); b.tag = sp;
  }
  function mkBot(name, team, x, y, z, yaw, wpn) {
    const b = new VG.Bot(G, name, team, idx++);
    b.id = name + idx; b.spawn(x, z, yaw); b.pos.y = y;
    setWpn(b, wpn || 'ar');
    G.bots.push(b); G.actors.push(b); G.byId.set(b.id, b);
    return b;
  }
  function insurgent(x, y, z, yaw, wpn) {
    const b = mkBot('Armed man', 1, x, y, z, yaw, wpn || (Math.random() < 0.5 ? 'ar' : 'smg'));
    b.hold = true; b.holdYaw = yaw; style(b, 'insurgent');
    return b;
  }
  function squaddie(name, x, y, z, yaw, fx, fz) {
    const b = mkBot(name, 0, x, y, z, yaw, name === 'Sohel' ? 'smg' : 'ar');
    b.follow = G.player; b.fx = fx; b.fz = fz; b.immortal = true; b.dmgMul = 0.6;
    style(b, 'squad'); nameTag(b, name.toUpperCase()); squad.push(b);
    return b;
  }
  // a person moved by the script (civilians, the man in the doorway)
  function figure(name, x, y, z, yaw, opts) {
    const f = new VG.Remote(G, name, 2, idx++, 'f' + idx, false);
    f.civ = true; f.scripted = true; f.spawnAt(x, y, z, yaw);
    for (const k in f.guns) f.guns[k].group.visible = false;
    style(f, 'civ');
    if (opts && opts.crouch) { f.tH = 1.2; f.surrender = true; }
    G.remotes.push(f); G.actors.push(f); G.byId.set(f.id, f);
    return f;
  }
  // walk a script-driven figure (or a frozen bot) along points
  function moveAlong(e, pts, speed) {
    let i = 0;
    return task((dt) => {
      if (i >= pts.length) return true;
      const [x, z] = pts[i], tgt = e.tgt || e.pos;
      const dx = x - tgt.x, dz = z - tgt.z, d = Math.hypot(dx, dz), step = speed * dt;
      if (d <= step) { tgt.x = x; tgt.z = z; i++; } else { tgt.x += dx / d * step; tgt.z += dz / d * step; }
      const yaw = Math.atan2(-dx, -dz);
      if (e.tgt) e.tYaw = yaw; else { e.aimYaw = e.yaw = yaw; e.vel.set(dx / (d || 1) * speed, 0, dz / (d || 1) * speed); }
      if (!e.tgt && i >= pts.length) e.vel.set(0, 0, 0);
      return i >= pts.length;
    });
  }
  function killScripted(e, from) {
    const dir = from ? { x: e.pos.x - from.x, z: e.pos.z - from.z } : null;
    e.health = 0; e.alive = false; e.die(dir);
    const h = e.pos.y + 1.3; FX.blood(e.pos.x, h, e.pos.z, dir ? dir.x * 0.2 : 0, 0, dir ? dir.z * 0.2 : 0, false);
  }
  function muzzleAt(e, sound) {
    const x = e.pos.x - Math.sin(e.yaw || e.aimYaw) * 0.6, z = e.pos.z - Math.cos(e.yaw || e.aimYaw) * 0.6, y = e.pos.y + 1.35;
    FX.muzzle(x, y, z, true); A.shot(sound || 'ar', false, x, z);
  }
  // camera assist: ease the player's view toward a point
  function lookAt(target, rate, hideGun) {
    G.camHook = (dt, real) => {
      const pl = p(), c = G.camera.position;
      const ty = Math.atan2(-(target.x - c.x), -(target.z - c.z));
      const tp = Math.atan2(target.y - c.y, Math.hypot(target.x - c.x, target.z - c.z));
      let d = ty - pl.yaw; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI;
      const k = Math.min(1, real * (rate || 3));
      pl.yaw += d * k; pl.pitch += (tp - pl.pitch) * k;
      G.camera.rotation.set(pl.pitch, pl.yaw, 0, 'YXZ');
      if (hideGun) G.vmRoot.visible = false;
    };
  }
  C.onKill = function (victim, attacker) {
    if (!victim.civ || !attacker || !attacker.isPlayer || victim.scriptedKill) return;
    // shooting people who were not fighting is never free
    S.psyche.civilianCasualties++; S.guilt(14); S.trust(-10);
    T.remember('Hold fire. Hold your fire.');
    S.say([{ who: 'TAISIR', text: 'Civilian! Hold fire, Montasir. Hold your fire!' }]);
  };
  // ---------- more helpers for the longer campaign ----------
  function child(name, x, y, z, yaw) { const f = figure(name, x, y, z, yaw); f.baseScale = 0.72; f.tH = 1.3; return f; }
  // lead the player along a route, stopping to wait whenever they fall behind
  function guide(f, pts, speed, waitDist) {
    let i = 0;
    return task((dt) => {
      if (i >= pts.length || !f.alive) return true;
      const pl = G.player;
      if (Math.hypot(pl.pos.x - f.pos.x, pl.pos.z - f.pos.z) > (waitDist || 7)) { f.tYaw = yawTo(f.pos, pl.pos); return false; }
      const [x, z] = pts[i], dx = x - f.tgt.x, dz = z - f.tgt.z, d = Math.hypot(dx, dz), step = speed * dt;
      if (d <= step) { f.tgt.x = x; f.tgt.z = z; i++; } else { f.tgt.x += dx / d * step; f.tgt.z += dz / d * step; f.tYaw = Math.atan2(-dx, -dz); }
      return i >= pts.length;
    });
  }
  // enemies who come looking for you instead of holding a room
  function wave(spawns, target, kind) {
    return spawns.map(([x, z], i) => {
      const b = insurgent(x, 0, z, 0, i % 3 === 2 ? 'smg' : 'ar');
      b.hold = false; b.state = 'investigate'; b.path = null;
      b.lastKnown = new THREE.Vector3(target[0] + (Math.random() - 0.5) * 6, 0, target[1] + (Math.random() - 0.5) * 6);
      return b;
    });
  }
  // [E] to examine
  function examine(x, y, z, label) {
    const it = { x, y, z, label, done: false };
    it.p = new Promise((r) => { it.res = r; });
    (level.items || (level.items = [])).push(it);
    return it;
  }
  // a shell landing somewhere near (never right on top of) the player
  async function mortarRound(area) {
    const pl = G.player;
    let x = 0, z = 0;
    for (let k = 0; k < 8; k++) {
      x = area[0] + Math.random() * (area[2] - area[0]); z = area[1] + Math.random() * (area[3] - area[1]);
      if (Math.hypot(x - pl.pos.x, z - pl.pos.z) > 8) break;
    }
    A.whistle(); await wait(1.1);
    FX.explosion(x, 0, z); A.explosion(x, z);
    FX.shake = Math.max(FX.shake, Math.max(0, 1 - Math.hypot(x - pl.pos.x, z - pl.pos.z) / 30));
  }
  function canvasTex(w, h, draw) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function plane(tex, w, h, x, y, z, rotY) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.9 }));
    m.position.set(x, y, z); m.rotation.y = rotY || 0; level.scene.add(m); return m;
  }
  function boundary(x0, z0, x1, z1) { // invisible walls around open maps
    box(x0 - 1, 0, z0 - 1, x0, 8, z1 + 1, 'concrete', { invisible: true }); box(x1, 0, z0 - 1, x1 + 1, 8, z1 + 1, 'concrete', { invisible: true });
    box(x0, 0, z0 - 1, x1, 8, z0, 'concrete', { invisible: true }); box(x0, 0, z1, x1, 8, z1 + 1, 'concrete', { invisible: true });
  }

  C.onRespawn = function () {
    for (const b of squad) if (b.alive) { b.pos.set(cp.x + (b.fx || 0) * 0.5, cp.y, cp.z + (b.fz || 0) * 0.5); b.path = null; b.state = 'patrol'; }
  };

  // ---------- campaign flow ----------
  const CHAPTERS = [mission1, mission2, mission3, mission4];
  const MISSION_NAMES = ['PROLOGUE', 'CHAPTER 01', 'CHAPTER 02', 'CHAPTER 07'];
  C.open = function () {
    const sv = G.store.get(SAVE, null);
    $('campContinue').classList.toggle('hidden', !sv || !sv.chapter);
    if (sv && sv.chapter) $('campContinue').textContent = `CONTINUE · ${MISSION_NAMES[sv.chapter]}`;
    $('menu').classList.add('hidden'); $('campWarn').classList.remove('hidden');
  };
  C.begin = function (fromSave) {
    const sv = fromSave ? G.store.get(SAVE, null) : null;
    S.reset();
    if (sv && sv.psyche) { Object.assign(S.psyche, sv.psyche); flags = sv.flags || {}; T.memories = sv.memories || []; }
    else { flags = {}; T.memories = []; }
    startChapter(sv ? sv.chapter : 0);
  };
  function save(next) { G.store.set(SAVE, { chapter: next, psyche: S.psyche, flags, memories: T.memories }); }

  function startChapter(n) {
    const token = ++run;
    $('campWarn').classList.add('hidden'); $('menu').classList.add('hidden'); $('end').classList.add('hidden');
    $('campEnd').classList.add('hidden');
    $('loading').classList.remove('hidden');
    setTimeout(() => {
      G.resetModeState();
      Object.assign(G, {
        mode: 'campaign', online: null, net: null, diff: +G.settings.diff, bots: [], remotes: [], airs: [], uavSnap: new Map(),
        uavT: 0, airPending: null, airMark: null, ended: false, timeScale: 1, keepBodies: true, respawnT: 0, deathCam: null,
        firstBlood: true, teamKills: [0, 0], killGoal: 0, timeLeft: 1e9, uavReady: false, airReady: false, now: 0,
      });
      conds = []; tasks = []; squad = []; ghosts = []; idx = 0;
      G.actors = []; G.byId = new Map();
      document.body.classList.add('campaign');
      CHAPTERS[n].build();
      const pl = G.player;
      pl.team = 0; pl.name = 'Montasir'; pl.id = 'me'; pl.cur = 'ar';
      pl.kills = pl.deaths = pl.score = pl.shots = pl.hits = 0;
      G.actors.unshift(pl); G.byId.set('me', pl);
      VG.HUD.init(G); VG.HUD.setDeath(false); VG.HUD.showBoard(false);
      pl.reset(); pl.pos.set(cp.x, cp.y, cp.z); pl.yaw = cp.yaw; pl.pitch = 0;
      CHAPTERS[n].setup();
      $('loading').classList.add('hidden'); $('hud').classList.remove('hidden');
      G.running = true; G.setPaused(false);
      if (!G.touch) G.requestLock();
      if (G.onMatchStart) G.onMatchStart();
      CHAPTERS[n].script(token).catch((e) => { if (e.message !== 'campaign stopped') console.error(e); });
    }, 40);
  }
  async function chapterDone(token, n, lines) {
    guard(token);
    S.objective(''); G.cinematic = true; G.freezeAI = true; S.letterbox(true);
    await wait(1);
    $('fade').classList.add('on'); await wait(1.6); guard(token);
    A.stopAmbience();
    await S.card(lines, 3.5); guard(token);
    if (n + 1 < CHAPTERS.length) { save(n + 1); $('fade').classList.remove('on'); startChapter(n + 1); }
  }

  C.stop = function () {
    run++; conds = []; tasks = [];
    A.stopAmbience(); A.tinnitus(false); A.setMuffle(20000, 0.2);
    S.clearDialogue(); S.letterbox(false); S.objective('');
    $('decision').classList.add('hidden'); $('tunnel').classList.remove('on');
    $('card').classList.add('hidden'); $('fade').classList.remove('on'); $('campEnd').classList.add('hidden'); $('water').classList.remove('on');
    $('useHint').textContent = '';
    G.timeScale = 1; G.camHook = null; G.cinematic = false; G.freezeAI = false;
    if (flashlight) { G.camera.remove(flashlight); G.camera.remove(flashlight.target); flashlight = null; }
    restoreGrade();
    if (VG.Render && VG.Render.setGround) VG.Render.setGround(null);
    T.reset();
  };

  // ---------- per-frame ----------
  C.update = function (dt, real) {
    S.update(real);
    for (let i = conds.length - 1; i >= 0; i--) if (conds[i].fn()) { const c = conds[i]; conds.splice(i, 1); c.res(); }
    for (let i = tasks.length - 1; i >= 0; i--) if (tasks[i].fn(dt)) { const t2 = tasks[i]; tasks.splice(i, 1); t2.res(); }
    T.update(dt, real);
    A.scoreTick(real, flags.mood);
    updateRain(dt);
    const inp = G.input, pl = p();
    // flashlight & night vision
    if (inp.pressed.KeyL && !G.cinematic) { level.light = !level.light; A.dryFire(); }
    if (inp.pressed.KeyN && !G.cinematic) T.setNV(!T.nv);
    if (flashlight) flashlight.intensity = level.light && pl.alive && !level.noLight ? 240 : 0;
    // night vision: green phosphor via the lights themselves (no post-processing, cheap on phones)
    if (level.nvOn !== T.nv) { level.nvOn = T.nv; setNVLook(T.nv); }
    if (!level.sky) level.hemi.intensity = level.hemiBase * (T.nv ? 6 : 1); // with VG.Sky: ctx.hemiBase (setNVLook)
    updateWater(dt);
    for (const b of squad) if (b.tag) b.tag.visible = b.alive && b.pos.distanceTo(pl.pos) > 5;
    // lightning
    if (level.lightningT >= 0) {
      level.lightningT -= real;
      if (level.lightningT <= 0) {
        level.lightningT = 7 + Math.random() * 14;
        const near = Math.random() < 0.4;
        level.flash = 0.35; A.thunder(near);
      }
      if (level.flash > 0) {
        level.flash -= real;
        const k = level.flash > 0.25 ? 1 : level.flash > 0.18 ? 0 : level.flash > 0.1 ? 0.7 : 0;
        level.moon.intensity = level.moonBase + k * 5;
      } else level.moon.intensity = level.moonBase;
    }
    // squadmates who lose the path (stairs, other floors) catch up out of sight
    for (const b of squad) {
      if (!b.alive || !b.follow || G.freezeAI) continue;
      const far = Math.abs(b.pos.y - pl.pos.y) > 1.5 || b.pos.distanceTo(pl.pos) > 16;
      b.lostT = far ? (b.lostT || 0) + real : 0;
      if (b.lostT > 2.5) {
        const n = N.nearest(pl.pos.x - Math.sin(pl.yaw) * -2.5 + (b.fx || 0) * 0.4, pl.pos.y, pl.pos.z - Math.cos(pl.yaw) * -2.5 + (b.fz || 0) * 0.4);
        if (n && Math.abs(n.y - pl.pos.y) < 1) { b.pos.set(n.x, n.y, n.z); b.path = null; b.lostT = 0; }
      }
    }
    // water
    if (waterY !== null) {
      const wet = pl.pos.y < waterY + 0.1;
      G.speedMul = wet ? 0.72 : 1;
      const hs = Math.hypot(pl.vel.x, pl.vel.z);
      if (wet && hs > 1) { splashT -= real * hs; if (splashT <= 0) { splashT = 2.2; A.splash(); } }
    }
    // [E] examine
    let near = null;
    if (level.items) for (const it of level.items) if (!it.done && Math.hypot(it.x - pl.pos.x, it.z - pl.pos.z) < 1.9 && Math.abs(it.y - pl.pos.y - 0.8) < 2) near = it;
    const txt = near && !G.cinematic && pl.alive ? `[${G.touch ? 'USE' : G.keyLabel('use')}]  ${near.label}` : '';
    if ($('useHint').textContent !== txt) $('useHint').textContent = txt;
    const tu = $('tUse'); if (tu) tu.classList.toggle('show', !!txt);
    if (near && txt && inp.pressed.KeyE) { near.done = true; A.ui(); near.res(); }
    if (level.extra) level.extra(dt, real);
  };

  // =====================================================================
  // MISSION 1 — PROLOGUE. THE FIRST DAY (Patenga shore post, night)
  // =====================================================================
  const m2 = {}, m3 = {}, m4 = {};
  function mission1() {}
  mission1.build = function () {
    newLevel(lookCfg(0, { bg: 0x05080b, fog: [14, 70], sky: 0x2c3a4c, ground: 0x0e1012, hemi: 0.4, moon: 0.5, moonColor: 0x9fb4d0, rain: 0.4, center: [0, 18], groundColor: 0x2a2e30,
      size: 50, groundRect: [-150, -150, 150, 30.5] }));
    // sea wall at the south edge (the sea is beyond it, out of the bounds)
    box(-30, 0, 29, 30, 1.3, 30.5, 'concrete', { tex: 4 });
    // the post: a plywood shack with a lamp, sandbags, a generator
    box(-3, 0, 2, 3, 2.8, 6, 'plywood', { tex: 1 }); box(-3.3, 2.8, 1.7, 3.3, 3.1, 6.3, 'roof', { noAO: true });
    box(-6, 0, 8, -2, 1.1, 9, 'cloth', { tex: 2 }); box(3, 0, 9, 7, 1.1, 10, 'cloth', { tex: 2 });
    box(-12, 0, 4, -10, 1.2, 5, 'barrier'); box(4, 0, -2, 6, 1.2, 0, 'metal', { tex: 2 });
    // the relay mast with its red warning lamp
    box(-8.3, 0, 21.7, -7.7, 14, 22.3, 'metal', { tex: 2 });
    kit().visBox(-8.1, 13.9, 21.9, -7.9, 14.4, 22.1, 'redlamp', { noAO: true });
    // cover on the north road: containers and crates
    kit().container(-14, 14, true, 6); kit().container(12, 12, false, 6); kit().crate(8, 4); kit().barrel(-4, 12);
    boundary(-30, -22, 30, 29);
    dressM1a();
    finishLevel({ x0: -30, z0: -22, x1: 30, z1: 29 });
    dressM1b();
    const lamp = new THREE.PointLight(0xffb070, 3, 8, 2); lamp.position.set(0, 2.2, 4); level.scene.add(lamp);
    const blink = new THREE.PointLight(0xff3020, 0, 7, 2); blink.position.set(-8, 13.5, 22); level.scene.add(blink);
    level.extra = () => { blink.intensity = Math.sin(G.now * 4) > 0.4 ? 2.5 : 0; };
    setCP(0, 0, 6, 0);
  };
  // M1 dressing, visual only. (a) merged static boxes before finishLevel, (b) models, water, lights after it.
  function dressM1a() {
    const V = kit().visBox;
    // the sea wall runs on past the post and drops into the water on its far side
    V(-90, 0, 29, -30, 1.3, 30.5, 'concrete', { tex: 4 }); V(30, 0, 29, 90, 1.3, 30.5, 'concrete', { tex: 4 });
    V(-90, -3, 30.5, 90, 0.05, 31.1, 'concrete', { tex: 4, noAO: true });
    // relay mast: panel antennas, a dish bracket and a platform
    V(-8.55, 10.2, 21.9, -8.3, 11.6, 22.1, 'metal', { noAO: true }); V(-7.7, 10.2, 21.9, -7.45, 11.6, 22.1, 'metal', { noAO: true });
    V(-8.1, 11.9, 21.45, -7.9, 13.1, 21.7, 'metal', { noAO: true }); V(-8.7, 8.8, 21.3, -7.3, 8.9, 22.7, 'metal', { noAO: true });
    // old jetty stakes standing in the surf
    for (const [x, z] of [[14, 35], [15.6, 35.3], [17.2, 35.1], [18.8, 35.6], [-21, 38], [-19.4, 38.4]]) V(x - 0.12, -2.5, z - 0.12, x + 0.12, 0.7, z + 0.12, 'burnt', { noAO: true });
    // the town behind the north road, lost in the rain
    skyline(-110, -52, 110, -52, 14, 6, 15, 'dark', 1, 0.16); skyline(-130, -85, 130, -85, 10, 10, 26, 'dark', 1, 0.1);
  }
  function dressM1b() {
    const R = level.rnd, gfx = level.gfx, lk = look(0);
    // the Bay of Bengal: swell, foam against the wall and round the stakes and blocks
    const sea = addWater({ kind: 'sea', width: 700, depth: 360, y: -0.6, center: [0, 31 + 180], amp: lk.water ? lk.water.amp : 0.34,
      shoreLine: { at: [0, 31.1], normal: [0, 1] }, foamWidth: 3.5,
      posts: [[14, 35, 0.12], [15.6, 35.3, 0.12], [17.2, 35.1, 0.12], [18.8, 35.6, 0.12], [-21, 38, 0.12], [-19.4, 38.4, 0.12], [-6, 32.2, 0.8], [6.5, 32.4, 0.8]] });
    // breakwater blocks at the foot of the wall
    const bl = [];
    for (let i = 0; i < (gfx ? 46 : 20); i++) { const x = -60 + R() * 120, z = 31.6 + R() * 2.4; bl.push([x, -0.7 + R() * 0.5, z, 0.9 + R() * 0.7, R() * 3, (R() - 0.5) * 0.7]); }
    bl.push([-6, -0.4, 32.2, 1.4, 0.4, 0.2], [6.5, -0.45, 32.4, 1.3, 1.1, -0.3]);
    blocks(bl);
    // sandbags over the two firing positions, the shack's lamp, Rumi's generator, gas and fuel
    sandbags(-6.05, 7.95, -1.95, 9.05, 1.12); sandbags(2.95, 8.95, 7.05, 10.05, 1.12);
    prop('caged_hanging_light', 0, 2.55, 6.35, 0, 0.8);
    const porch = new THREE.PointLight(0xffb070, 5, 10, 1.8); porch.position.set(0, 2.4, 6.8); level.scene.add(porch);
    glow(0, 2.42, 6.45, 0xffc890, 0.07);
    prop('portable_generator', 3.5, 0, 3.4, PI / 2); prop('small_lpg_tank', -3.35, 0, 2.6, 0.4); prop('metal_jerrycan', -3.3, 0, 3.4, 1.2);
    prop('lifebuoy', 6, 0.75, 28.88, 0); prop('lifebuoy', -19, 0.75, 28.88, 0);
    // fuel drums, tyres and barriers along the inside of the sea wall (out of the way)
    props('Barrel_01', [[10.4, 0, 28.4, 0.3], [11.1, 0, 28.5, 1.2], [10.7, 0, 27.8, 2], [-24.5, 0, 28.4, 0.6], [-27.6, 0, 2, 1], [-27.7, 0, 2.7, 2.2]]);
    props('concrete_road_barrier_02', [[19, 0, 28.55, 0], [20.6, 0, 28.55, 0.05], [22.2, 0, 28.6, -0.04]]);
    if (gfx) props('old_tyre', [[15.5, 0.085, 28.4, 0, 1, PI / 2], [15.5, 0.25, 28.4, 0.4, 1, PI / 2], [15.5, 0.42, 28.4, 0.9, 1, PI / 2], [16.2, 0.3, 28.6, 0.2, 1, 0]]);
    // power poles at the edges, cables to the post and the mast; guy wires on the mast
    if (gfx) for (const [x, z] of [[-27.5, -14], [-27.5, 8], [27.5, -6], [27.5, 16]]) prop('modular_electricity_poles#preset_02*', x, 0, z, PI / 2);
    const cab = [[-27.5, 5.6, -14, -27.5, 5.6, 8, 0.5], [-27.5, 5.45, -14.2, -27.5, 5.45, 8.2, 0.55], [-27.5, 5.6, 8, -3, 2.95, 4, 0.6], [27.5, 5.6, -6, 27.5, 5.6, 16, 0.5],
      [27.5, 5.5, 16, 3, 2.95, 4, 0.7], [-27.5, 5.5, 8, -8, 8.8, 22, 0.4], [-8, 13.5, 22, -14.5, 0, 22.5, 0.05], [-8, 13.5, 22, -3, 0, 17.5, 0.05], [-8, 13.5, 22, -6.5, 0, 28.6, 0.05]];
    cables(cab, 0.016);
    // mast lights: the warning lamp and a white beacon halfway up
    const beacon = glow(-8, 9.2, 21.6, 0xdfe8ff, 0.09);
    // anchored ships far out in the bay, and the lights of the town
    for (const [x, z, c] of [[-150, 260, 0xffe0a0], [120, 230, 0xffffff], [40, 330, 0xff6040]]) glow(x, 3, z, c, 0.9);
        level.anims.push(() => { beacon.visible = Math.sin(G.now * 1.7) > 0.85; });
    return sea;
  }
  mission1.setup = function () {
    squaddie('Taisir', -2, 0, 8, 0, -1.5, 1.2);
    squaddie('Nafees', 2, 0, 9, 0, 1.5, 1.2);
    squaddie('Sohel', 0, 0, 11, 0, 0, 2.2);
    squaddie('Ahanaf', -4, 0, 11.5, 0, -1.5, 2.4);
    squaddie('Rumi', 4, 0, 4, 0, 1.5, 0.4);
    level.light = false;
    A.startAmbience({ rain: 0.4, drone: true, root: 82.4 });
  };
  mission1.script = async function (tk) {
    const pl = p();
    T.setNV(true); // night vision for the night missions (M1 and M2)
    S.letterbox(true); G.cinematic = true;
    await S.card([['small', 'LAST SIGNAL: CHATTOGRAM'], ['big', 'PROLOGUE. THE FIRST DAY'], ['small', 'Patenga shore post · Day 1 · 23:40']], 2.2); guard(tk);
    await say([
      ['TAISIR', 'Log the time. Patenga post, night watch. Sohel, the north road. Rumi, leave the generator alone.'],
      ['NAFEES', 'Boss, the generator and I have an understanding. It knocks, I ignore it.'],
      ['AHANAF', 'The sea is loud tonight.'],
      ['MONTASIR', 'It\'s always loud. You just listen to it differently on watch.'],
    ]); guard(tk);
    S.letterbox(false); G.cinematic = false;
    S.objective(`Keep the relay up · [${G.touch ? 'NV' : G.keyLabel('nv')}] night vision · [${G.touch ? 'LIGHT' : G.keyLabel('light')}] flashlight`);
    await wait(3); guard(tk);
    await say([
      ['CIVIL FREQUENCY', 'Shore road, edge. Riverside block, low. Civil contacts, hold. Shore road, edge. Riverside block, low. Civil contacts, hold.', true],
      ['TAISIR', 'Log it. Civil frequency. Unknown source.'],
      ['NAFEES', 'Abrar, a robot would breathe.'],
      ['AHANAF', 'That\'s what I mean. It didn\'t breathe once. Not at the end of any line.'],
      ['MONTASIR', '(writing) It didn\'t breathe at the end of any line.'],
    ]); guard(tk);
    await wait(2); guard(tk);
    await say([['TAISIR', 'Movement on the north road. Armed men, six or seven. Hold fire until they reach the wall. Hostile act first.']]); guard(tk);
    S.objective('Hold the post · wave 1 of 2');
    const w1 = wave([[-14, -17], [-6, -19], [4, -18], [12, -16]], [0, 8]);
    await orTime(until(() => allDead(w1)), 120); guard(tk);
    S.objective('Hold the post · wave 2 of 2');
    await say([['SOHEL', 'More on the road. Left side, a lot of them. They know where the mast is.']]); guard(tk);
    const w2 = wave([[-18, -12], [-10, -20], [0, -21], [10, -14], [18, -18]], [-8, 22]);
    await orTime(until(() => allDead(w2)), 130); guard(tk);
    S.objective('');
    await say([['TAISIR', 'Mast is still up. Relay is still up. Good.'], ['AHANAF', 'Montu. The lamp. Look at the lamp.'], ['MONTASIR', 'It\'s blinking. It\'s meant to.']]); guard(tk);
    await chapterDone(tk, 0, [['small', 'The relay held through the night.'], ['small', 'The civil frequency read its list once more at 00:12, then went quiet.'], ['small', 'Nobody on the post slept.']]);
  };

  // =====================================================================
  // MISSION 2 — CHAPTER 01. THE STATIC (riverside block, night, the street)
  // =====================================================================
  function mission2() {}
  mission2.build = function () {
    newLevel(lookCfg(1, { env: 'night', bg: 0x0a0d12, fog: [20, 110], sky: 0x3c4c66, ground: 0x2a2a2a, hemi: 0.5, moon: 0.8, moonColor: 0xb8c8e0, rain: 0.2, shadows: +G.settings.gfx > 0, center: [0, 56], roofs: [[6, 86, 14, 100]],
      size: 72 }));
    // west: outer block, back alley (x -14..-9.5) and the street facade with two doors into it
    box(-24, 0, -8, -14, 8, 84, 'concrete', { tex: 4 });
    box(-14, 0, -8, -9.5, 7, 8, 'brick'); box(-14, 0, 82, -9.5, 7, 84, 'brick');
    box(-9.5, 0, 8, -6, 7, 29, 'brick'); box(-9.5, 2.4, 29, -6, 7, 31, 'brick'); box(-9.5, 0, 31, -6, 7, 63, 'brick'); box(-9.5, 2.4, 63, -6, 7, 65, 'brick'); box(-9.5, 0, 65, -6, 7, 82, 'brick');
    box(-9.5, 0, -8, -6, 7, 8, 'brick');
    // east: facades, blocks and the shop (x 6..14, z 86..100)
    box(6, 0, -8, 9.5, 7, 86, 'plaster', { tex: 4 }); box(9.5, 0, -8, 24, 9, 86, 'concrete', { tex: 4 });
    box(6, 0, 86, 14, 7, 86.4, 'brick'); box(6, 0, 99.6, 14, 7, 100, 'brick'); box(13.6, 0, 86, 14, 7, 100, 'brick');
    box(6, 0, 86.4, 6.4, 7, 91.5, 'brick'); box(6, 0, 94.5, 6.4, 7, 99.6, 'brick'); box(6, 2.6, 91.5, 6.4, 7, 94.5, 'brick');
    box(6.4, 3.2, 86.4, 13.6, 3.5, 99.6, 'plaster', { noAO: true });
    box(14, 0, 86, 24, 9, 100, 'concrete', { tex: 4 }); box(6, 0, 100, 9.5, 7, 115, 'plaster', { tex: 4 }); box(9.5, 0, 100, 24, 9, 115, 'concrete', { tex: 4 });
    // the collapsed overpass blocks the main street
    box(-6, 0, 50, 6, 3.2, 56, 'rubble'); box(-6, 3.2, 48, 6, 3.8, 58, 'concrete');
    // market square and the north gate (APC outside)
    box(-24, 0, 84, -20, 8, 115, 'concrete', { tex: 4 }); box(-24, 0, 115, -3, 8, 117, 'concrete', { tex: 4 }); box(3, 0, 115, 24, 8, 117, 'concrete', { tex: 4 });
    box(-1.4, 0, 118, 1.4, 2.4, 124, 'contGreen', { tex: 2 }); box(-6, 0, 124, 6, 6, 126, 'concrete'); box(-6, 0, 117, -3, 6, 126, 'concrete', { invisible: true }); box(3, 0, 117, 6, 6, 126, 'concrete', { invisible: true });
    box(-6, 0, -9, 6, 6, -8, 'concrete');
    // stalls, carts, crates
    const stall = (x, z) => { box(x - 1, 0, z - 0.6, x + 1, 0.9, z + 0.6, 'plywood', { pen: true, tex: 1 }); kit().visBox(x - 1.25, 2.2, z - 0.9, x + 1.25, 2.3, z + 0.9, 'cloth', { noAO: true }); };
    for (const [x, z] of [[-3, 12], [3, 20], [-3, 36], [3, 42], [-3, 62], [3, 72], [-2, 78], [-18, 90], [-12, 96], [-17, 104], [-10, 108], [-5, 92]]) stall(x, z);
    kit().crate(-12, 20); kit().crate(-11, 48); kit().crate(-12.5, 70); kit().crate(-12, 70.2, 1, 1.2); kit().barrel(-13, 36); kit().barrel(-10.3, 58);
    box(1.5, 0, 26, 3.5, 1.4, 30, 'burnt'); box(-4, 0, 66, -1.5, 1.3, 70, 'burnt'); kit().crate(2, 86); kit().crate(-8, 112); kit().barrel(-21, 96);
    box(-15, 0, 99, -13, 0.6, 101.5, 'dark'); // the drone
    finishLevel({ x0: -24, z0: -8, x1: 24, z1: 126 });
    dressM2();
    const blink = new THREE.PointLight(0xff3020, 0, 5, 2); blink.position.set(-14, 0.9, 100.2); level.scene.add(blink);
    const bulb = new THREE.PointLight(0xffc880, 4, 9, 1.6); bulb.position.set(10, 2.9, 93); level.scene.add(bulb);
    level.extra = () => { blink.intensity = Math.sin(G.now * 6) > 0.6 ? 3 : 0; bulb.intensity = Math.random() < 0.02 ? 1 : 4; };
    setCP(0, 0, 2, PI);
  };
  // M2 dressing (visual only): shopfronts with shutters and Bangla signboards on both facades, AC units, windows,
  // a tangle of cables over the street, drums and gas cylinders against the walls, sodium wall lamps.
  function dressM2() {
    const R = level.rnd, gfx = level.gfx;
    // facades: west face x = -6 (faces +x), east face x = 6 (faces -x); door openings in the west at z 29-31, 63-65
    const W = { x: -6, rot: PI / 2, dir: 1, shops: [-4, 3, 12, 19, 25, 36, 43, 57, 70, 77] };
    const E = { x: 6, rot: -PI / 2, dir: -1, shops: [-3, 5, 13, 21, 28, 35, 43, 59, 67, 74, 81] };
    const shutters = { 'rollershutter_door#rollershutter_door': [], 'rollershutter_door#rollershutter_door_graffiti': [] };
    const acs = { 'exterior_aircon_unit#exterior_aircon_unit': [], 'exterior_aircon_unit#exterior_aircon_unit_rusted': [] };
    const win = [], drums = [], crates = [], lpg = [];
    let n = 0;
    for (const F of [W, E]) {
      for (const z of F.shops) {
        n++;
        (R() < 0.3 ? shutters['rollershutter_door#rollershutter_door_graffiti'] : shutters['rollershutter_door#rollershutter_door']).push([F.x + F.dir * 0.12, 0, z, F.rot]);
        if (gfx || n % 2) signboard(F.x + F.dir * 0.05, 2.95, z, F.rot, 3.4, 0.86, 1000 + n * 31, n % 3 === 0 ? 'lit' : n % 4 === 1 ? 'faded' : 'flex');
        if (n % (gfx >= 2 ? 2 : 3) === 0) (R() < 0.5 ? acs['exterior_aircon_unit#exterior_aircon_unit'] : acs['exterior_aircon_unit#exterior_aircon_unit_rusted']).push([F.x + F.dir * 0.2, 4.1 + R() * 1.2, z + (R() - 0.5) * 2.4, F.rot, 0.9]);
        for (const dz of [-1.6, 1.6]) win.push([F.x + F.dir * 0.02, 5.6, z + dz, F.rot, R() < 0.22]);
        const k = R();
        if (k < 0.3) drums.push([F.x + F.dir * 0.45, 0, z + 2.1, R() * 6]);
        else if (k < 0.55 && lpg.length < 8) { lpg.push([F.x + F.dir * 0.3, 0, z + 1.9, R() * 6], [F.x + F.dir * 0.3, 0, z + 2.35, R() * 6]); }
        else if (k < 0.75 && crates.length < 6) crates.push([F.x + F.dir * 0.3, 0, z - 2.0, F.rot], [F.x + F.dir * 0.3, 0.27, z - 2.0, F.rot + 0.2]);
      }
    }
    for (const id in shutters) props(id, shutters[id]);
    for (const id in acs) props(id, acs[id]);
    windows(win);
    props('Barrel_01', drums); props('small_lpg_tank', lpg); props('plastic_crate_03', crates);
    // cables: zigzag across the street, and runs along each facade on brackets
    const cab = [];
    for (let z = -6; z < 84; z += 5 + R() * 4) {
      if (z > 47 && z < 59) continue; // the collapsed overpass
      const y1 = 5.2 + R() * 1.4, y2 = 5.2 + R() * 1.4, dz = (R() - 0.5) * 6;
      cab.push([-6, y1, z, 6, y2, z + dz, 0.35 + R() * 0.5]);
      if (gfx && R() < 0.6) cab.push([-6, y1 - 0.2, z + 0.3, 6, y2 + 0.15, z + dz - 0.4, 0.5 + R() * 0.5]);
    }
    for (const F of [W, E]) for (let z = -8; z < 82; z += 8) cab.push([F.x + F.dir * 0.25, 5.9, z, F.x + F.dir * 0.25, 5.9, z + 8, 0.3], [F.x + F.dir * 0.32, 5.6, z, F.x + F.dir * 0.32, 5.6, z + 8, 0.35]);
    // market square: a string of bulbs over the stalls
    cab.push([-20, 4.2, 88, -4, 4.4, 112, 0.6]);
    cables(cab, 0.014);
    for (let i = 1; i < 10; i++) { const t = i / 10; glow(-20 + 16 * t, 4.2 + 0.2 * t - 4 * 0.6 * t * (1 - t) - 0.08, 88 + 24 * t, 0xffd08a, 0.07); }
    // sodium wall lamps: a few real lights, the rest only glow
    const lamps = [[E, 15], [W, 39], [E, 72], [W, 8], [E, 46]];
    lamps.forEach(([F, z], i) => {
      prop('security_light', F.x + F.dir * 0.2, 4.6, z, F.rot);
      glow(F.x + F.dir * 0.45, 4.5, z, 0xffa040, 0.11);
      if (i < (gfx ? 3 : 2)) { const l = new THREE.PointLight(0xff9a40, 9, 18, 1.6); l.position.set(F.x + F.dir * 1.0, 4.4, z); level.scene.add(l); }
    });
  }
  mission2.setup = function () {
    squaddie('Taisir', -1.5, 0, 0, PI, -1.5, 1.2);
    squaddie('Nafees', 1.5, 0, -0.5, PI, 1.5, 1.4);
    squaddie('Sohel', 0, 0, -2, PI, 0, 2.4);
    squaddie('Rumi', -3.5, 0, -1.5, PI, -1, 2.0);
    m2.alley = [insurgent(-12, 0, 46, PI), insurgent(-11, 0, 56, PI), insurgent(-12.5, 0, 75, PI)];
    m2.street = [insurgent(2, 0, 70, PI), insurgent(-3, 0, 77, PI)];
    m2.square = [[-19, 98], [-12, 102], [-8, 92], [-20, 110], [-14, 112], [2, 104]].map(([x, z]) => insurgent(x, 0, z, yawTo({ x, z }, { x: 0, z: 80 })));
    // the civilians in the shop: they must not be shot
    m2.woman = figure('Woman', 11.8, 0, 90.5, PI / 2, {});
    m2.girl = child('Girl', 11.4, 0, 92.6, PI / 2);
    m2.man = figure('Man with a phone', 10.2, 0, 92, -PI / 2, {});
    level.light = false;
    A.startAmbience({ rain: 0.2, drone: true, root: 69.3 });
  };
  mission2.script = async function (tk) {
    const pl = p(), ps = S.psyche;
    T.setNV(true);
    S.letterbox(true); G.cinematic = true;
    await S.card([['small', 'LAST SIGNAL: CHATTOGRAM'], ['big', 'CHAPTER 01. THE STATIC'], ['small', 'Riverside block, Chattogram · Day 2 · 23:10']], 2.2); guard(tk);
    await say([
      ['COLONEL REZWAN', 'Detachment Nine, Joint Coordination Cell. The riverside block is under curfew. Hostile reports, unconfirmed.', true],
      ['COLONEL REZWAN', 'Civilians have been told to stay indoors. Clear the street and report. Rules of engagement are unchanged: hostile act, hostile intent.', true],
      ['TAISIR', 'Copy. We move on foot, no headlights. Nafees, Sohel, you have the flanks.'],
      ['NAFEES', 'Boss, I always have the flanks. It\'s my favourite thing about you.'],
    ]); guard(tk);
    S.letterbox(false); G.cinematic = false;
    S.objective(`Move up the riverside street · [${G.touch ? 'NV' : G.keyLabel('nv')}] night vision · [${G.touch ? 'LIGHT' : G.keyLabel('light')}] flashlight`);
    await until(() => pl.pos.z > 36); guard(tk);
    S.objective('Clear the back alley');
    await orTime(until(() => allDead(m2.alley)), 150); guard(tk);
    S.objective('Move up the street · stay in cover');
    await until(() => pl.pos.z > 62); guard(tk);
    S.objective('Clear the street');
    await orTime(until(() => allDead(m2.street)), 120); guard(tk);
    await until(() => pl.pos.z > 80); guard(tk);
    S.objective('Clear the square');
    await orTime(until(() => allDead(m2.square)), 150); guard(tk);
    // the shop front: a man in the doorway, and a woman and a girl behind him
    S.objective('Check the shop · civilians are in there');
    await until(() => inZone(6.2, 86.5, 13.6, 99.5)); guard(tk);
    G.cinematic = true; G.freezeAI = true; S.letterbox(true);
    lookAt(new THREE.Vector3(10.2, 1.4, 92), 2.5);
    await say([
      ['TAISIR', 'Shop front. Hands visible. Nobody moves until I say so.'],
      ['SOHEL', 'Boss, someone at the doorway. Something in his hands. Something long.'],
    ]); guard(tk);
    const d = await S.decide({
      prompt: 'A man in the shop doorway. Something in his hands.', time: 4.5, timeoutValue: 'hold',
      options: [{ key: 'F', label: 'FIRE', value: 'fire' }, { key: 'E', label: 'HOLD — VERIFY TARGET', value: 'hold' }],
    }); guard(tk);
    ps.choices.m2 = d.value;
    G.camHook = null; S.letterbox(true);
    if (d.value === 'fire') {
      A.shot('ar', true); FX.playerFlash(G.camera.position.x, G.camera.position.y, G.camera.position.z);
      killScripted(m2.man, pl.pos);
      await wait(1.2); guard(tk);
      await say([
        ['SOHEL', 'It\'s a phone. Boss, it\'s a phone!'],
        ['TAISIR', 'Hold fire. Hold fire. Everybody, hold.'],
        ['NAFEES', 'Montasir. It\'s a phone.'],
      ]); guard(tk);
      ps.civilianCasualties++; S.guilt(30); S.trust(-15);
      T.remember('It\'s a phone.');
    } else {
      await say([
        ['TAISIR', 'Hold. Let him show his hands.'],
        ['MAN', 'Please. It is my daughter\'s phone. Please, I am going inside.'],
        ['SOHEL', 'It\'s a phone. Boss, it\'s a phone.'],
      ]); guard(tk);
      S.trust(4);
      T.remember('It\'s my daughter\'s phone.');
    }
    await chapterDone(tk, 1, [['small', 'Riverside block was reported clear at 00:40.'],
      d.value === 'fire' ? ['small', 'One man in the shop doorway was killed. The report listed him as an armed man.'] : ['small', 'No civilians were harmed on the street.'],
      ['small', 'Night vision was used for the whole block.']]);
  };

  // =====================================================================
  // MISSION 3 — CHAPTER 02. UNVERIFIED (mudflat and river edge, night)
  // =====================================================================
  function mission3() {}
  mission3.build = function () {
    newLevel(lookCfg(2, { env: 'overcast', bg: 0x6a7078, fog: [18, 95], sky: 0x9aa4ae, ground: 0x4a4438, hemi: 0.85, moon: 0.9, moonColor: 0xdfe4ea, rain: 0.1, center: [0, 14], groundColor: 0x5a5040,
      size: 48, groundRect: [-10.6, -150, 150, 150], groundTint: 0xb8aa98 }));
    // the river (x < -10.6, outside the bounds) and the reed beds along the bank: see dressM3 (visual only, walk-through)
    // mudflat debris and a ruined hut on the east side
    box(2, 0, 4, 3.2, 1.2, 5, 'rubble'); kit().barrel(6, 12); kit().crate(-1, 24);
    box(8, 0, 18, 14, 2.8, 22, 'burnt', { tex: 2 });
    boundary(-10, -30, 26, 50);
    // moored boats' bamboo stakes, the far bank's houses and trees in the haze
    for (const [x, z] of M3_STAKES) kit().visBox(x - 0.07, -1.5, z - 0.07, x + 0.07, 1.4, z + 0.07, 'burnt', { noAO: true });
    skyline(-150, -120, -150, 160, 24, 3, 10, 'plaster', 1, 0.05);
    finishLevel({ x0: -10, z0: -30, x1: 26, z1: 50 });
    dressM3();
    setCP(4, 0, -24, 0);
  };
  const M3_STAKES = [[-13.4, 4.2], [-16.2, 16.8], [-12.9, 35.2], [-11.6, -12]];
  // M3 dressing: the murky river, a sloping mud bank, reeds, moored country boats, weeds and debris on the mudflat
  function dressM3() {
    const R = level.rnd, gfx = level.gfx;
    const river = addWater({ kind: 'river', envIntensity: 0.7, width: 260, depth: 400, y: -0.22, center: [-10.2 - 130, 14], shoreLine: { at: [-10.9, 0], normal: [-1, 0] },
      posts: M3_STAKES.map(([x, z]) => [x, z, 0.08]).concat([[-15.2, 5.2, 0.6], [-17.8, 18, 0.6], [-14.6, 36, 0.6]]) });
    // the bank: wet mud sloping from the flat into the water
    const set = VG.Assets && VG.Assets.pbr ? VG.safe('assets', () => VG.Assets.pbr('brown_mud_dry', [1, 75])) : null;
    const bank = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 300), new THREE.MeshStandardMaterial({ color: 0x8a7c6a, roughness: 1, map: set ? set.map : null, normalMap: set ? set.normalMap : null, roughnessMap: set ? set.roughnessMap : null }));
    bank.geometry.rotateX(-PI / 2); bank.geometry.rotateZ(0.21);
    bank.position.set(-10.6 - 1.65, -0.36, 14); bank.receiveShadow = true; level.scene.add(bank);
    // reeds: thick along the bank (where the old reed boxes were) and in the shallows
    reeds(gfx ? 190 : 70, (r, i) => i % 4 === 3 ? [-10.4 - r() * 2.2, -0.25, -40 + r() * 100] : [-8.6 + Math.pow(r(), 1.6) * 4.6, 0, -26 + r() * 74], 2.0);
    if (gfx) reeds(120, (r) => [-6 + r() * 30, 0, -28 + r() * 76], 0.7); // short grass tufts on the flat
    // trees along the far bank between the houses
    if (gfx) props('shrub_02#shrub_02_a', Array.from({ length: 22 }, (_, i) => [-142 + R() * 10, 0, -110 + i * 12 + R() * 6, R() * 6, 3 + R() * 2]), { castShadow: false });
    // country boats tied to stakes, riding the river
    boat(-15.2, 5.2, 0.25, 0x5f7e8a, { water: river, canopy: true, off: 0.3 });
    boat(-17.8, 18, -0.15, 0x9a6a48, { water: river, off: 0.3 });
    if (gfx) boat(-14.6, 36, 0.4, 0x6e8a6a, { water: river, canopy: true, off: 0.3 });
    cables([[-13.4, 0.9, 4.2, -15.0, 0.25, 7.6, 0.15], [-16.2, 0.9, 16.8, -17.6, 0.25, 15.0, 0.15], [-12.9, 0.9, 35.2, -14.4, 0.25, 33.0, 0.15]], 0.012);
    // weeds, a half-buried tyre, a drum on its side, a plastic container by the hut
    if (gfx) props('weed_plant_02#weed_plant_02_a*', Array.from({ length: 14 }, () => [-4 + R() * 28, 0.01, -26 + R() * 72, R() * 6, 2.4 + R() * 1.4]));
    props('shrub_04', Array.from({ length: gfx ? 18 : 6 }, () => [-6 + R() * 30, 0, -26 + R() * 72, R() * 6, 1.5 + R()]));
    props('old_tyre', [[-2.5, 0.1, -8, 0.6, 1, 1.25], [16.5, 0.08, 23.4, 1.7, 1, PI / 2]]);
    props('Barrel_01', [[14.8, 0.28, 17.2, 0.3, 1, PI / 2]]);
    prop('industrial_pastic_container#0', 7.4, 0, 21, 0.4);
  }
  mission3.setup = function () {
    squaddie('Taisir', 3, 0, -22, 0, -1.5, 1.2);
    squaddie('Nafees', 5, 0, -23, 0, 1.5, 1.4);
    squaddie('Sohel', 4, 0, -25, 0, 0, 2.2);
    squaddie('Rumi', 2, 0, -25, 0, -1, 2.4);
    level.light = true;
    A.startAmbience({ rain: 0.1, drone: true, root: 49 });
  };
  mission3.script = async function (tk) {
    const pl = p(), ps = S.psyche;
    T.setNV(false);
    S.letterbox(true); G.cinematic = true;
    await S.card([['small', 'LAST SIGNAL: CHATTOGRAM'], ['big', 'CHAPTER 02. UNVERIFIED'], ['small', 'Mudflat and river edge, Patenga · Day 6 · 22:40']], 2.2); guard(tk);
    await say([
      ['TAISIR', 'Ahanaf left the post at half past nine without a signed movement. His last transmission was at 22:14.', true],
      ['NAFEES', 'He doesn\'t leave without telling me. He tells me when he\'s going to the toilet.'],
      ['TAISIR', 'Search the river edge and the mudflat. Quietly. We are looking for a soldier, not a fight.'],
    ]); guard(tk);
    S.letterbox(false); G.cinematic = false;
    S.objective('Search the river edge · reeds and mudflat');
    await until(() => pl.pos.z > 8); guard(tk);
    await say([['SOHEL', 'Reeds on the left. Anything could be in there.']]); guard(tk);
    const hs = examine(-6.4, 0.8, 26, 'Pick up the handset');
    S.objective('Find the handset in the reeds · [E] examine');
    await hs.p; guard(tk);
    // the tense stretch: men in the reeds, the squad goes to ground
    await say([
      ['TAISIR', 'Handset. Battery out. Somebody took the battery out on purpose.'],
      ['NAFEES', 'Ahanaf would. Then he\'d be annoyed he forgot the spare.'],
    ]); guard(tk);
    const amb = wave([[-5, 15], [-6, 19], [-4, 22]], [pl.pos.x, pl.pos.z]);
    S.say([{ who: 'RUMI', text: 'Contact! Reeds, left! Armed men in the reeds!' }]);
    S.objective('Clear the reeds');
    await orTime(until(() => allDead(amb)), 120); guard(tk);
    await say([['TAISIR', 'Clear. Regroup on me. Nafees, check the bank.'], ['NAFEES', 'Bank is clear. The mud is not. Mud is never clear.']]); guard(tk);
    // the clip arrives on the squad channel
    S.objective('');
    await wait(1.5); guard(tk);
    A.ui();
    await say([['RECORDING · UNVERIFIED', '...we were told to wait at the river edge. We waited. The boats did not come. Nobody came for the families. Nobody came for us.', true]]); guard(tk);
    const d = await S.decide({
      prompt: 'A recording, attributed to Ahanaf. Unverified. The squad phones are waiting.', time: 5, timeoutValue: 'hold',
      options: [{ key: 'F', label: 'FORWARD NOW', value: 'now' }, { key: 'E', label: 'HOLD AND VERIFY', value: 'hold' }],
    }); guard(tk);
    ps.choices.m3 = d.value;
    G.camHook = null; S.letterbox(true);
    // the forward happens either way; the choice only changes the tone of what the squad says
    S.objective('Forwarded to squad 23:52 · unverified');
    if (d.value === 'now') {
      await say([
        ['MONTASIR', '(typing) Verify now. Do not share.'],
        ['TAISIR', 'You sent it before you checked it, Montasir.'],
        ['NAFEES', 'Professor. Did you check it before you forwarded it?'],
      ]);
    } else {
      await say([
        ['MONTASIR', '(typing) Verify now. Do not share.'],
        ['TAISIR', 'You held it for four seconds. Then you sent it anyway. Four seconds is not verification.'],
        ['NAFEES', 'Professor. You held it, and then you sent it. Think about that one.'],
      ]);
    }
    guard(tk);
    S.guilt(d.value === 'now' ? 8 : 6); S.trust(-6);
    T.remember('Verify now. Do not share.');
    await chapterDone(tk, 2, [['small', 'Ahanaf Abrar, 24, unaccounted for since 21:30 on Day 6.'], ['small', 'The recording was forwarded to the squad at 23:52, unverified.'], ['small', 'MISSION INCOMPLETE.']]);
  };

  // =====================================================================
  // MISSION 4 — CHAPTER 07. THE LAST SIGNAL (Patenga sea wall, dusk to dawn)
  // =====================================================================
  function mission4() {}
  mission4.build = function () {
    newLevel(lookCfg(3, { env: 'dusk', bg: 0x4a4038, fog: [30, 150], sky: 0xb4a490, ground: 0x4a4036, hemi: 0.85, moon: 1.2, moonColor: 0xffb070, rain: 0.3, shadows: +G.settings.gfx > 0, center: [0, 16], groundColor: 0x5a5448,
      size: 45, groundRect: [-150, -150, 150, 13.5] }));
    // sea wall with a repaired section in the middle and a rail on top (posts and two bars: the sea shows between them)
    box(-30, 0, 12, 30, 1.3, 13.5, 'concrete', { tex: 4 });
    box(-3, 0, 12, 3, 1.3, 13.5, 'concrete', { tex: 2 });
    for (let x = -30; x <= 30.01; x += 2) kit().visBox(x - 0.04, 1.3, 12.31, x + 0.04, 1.9, 12.39, 'metal', { noAO: true });
    kit().visBox(-30, 1.84, 12.3, 30, 1.9, 12.4, 'metal', { noAO: true }); kit().visBox(-30, 1.55, 12.32, 30, 1.59, 12.38, 'metal', { noAO: true });
    kit().visBox(-90, 0, 12, -30, 1.3, 13.5, 'concrete', { tex: 4 }); kit().visBox(30, 0, 12, 90, 1.3, 13.5, 'concrete', { tex: 4 });
    // the sea beyond the wall and the beach (it rises during the surge): animated water, or a plain plane without VG.Water
    const water = addWater({ kind: 'sea', width: 700, depth: 340, y: -0.4, center: [0, 13.6 + 170], amp: look(3).water ? look(3).water.amp : 0.26,
      shoreLine: { at: [0, 26], normal: [0, 1] }, foamWidth: 4.5, posts: [[-12, 15.6, 0.7], [-20, 16.2, 0.7], [11, 15.8, 0.7], [22, 16.4, 0.7]] });
    let sea = water && water.mesh;
    if (!sea) {
      sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 300), new THREE.MeshStandardMaterial({ color: 0x2a3a40, roughness: 0.3, metalness: 0.2 }));
      sea.rotation.x = -PI / 2; sea.position.set(0, -0.4, 170); level.scene.add(sea);
    }
    m4.sea = sea; m4.water = water;
    dressM4a();
    // relay post with its green lamp, a boat ramp to the east
    box(-1.2, 0, 4, 1.2, 2.4, 6, 'plywood', { tex: 1 });
    box(-0.1, 2.4, 4.9, 0.1, 4.6, 5.1, 'metal', { tex: 2 });
    const green = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshBasicMaterial({ color: 0x40ff70 }));
    green.position.set(0, 4.7, 5); level.scene.add(green);
    box(14, 0, 4, 18, 0.6, 12, 'concrete', { tex: 4 });
    boundary(-30, -6, 30, 11);
    finishLevel({ x0: -30, z0: -6, x1: 30, z1: 11 });
    const lampL = new THREE.PointLight(0x40ff70, 1.2, 6, 2); lampL.position.set(0, 4.7, 5); level.scene.add(lampL);
    m4.lamp = lampL;
    dressM4b();
    setCP(-1, 0, 7, PI);
  };
  // M4 dressing: the beach below the wall, breakwater blocks, boats tied at the ramp, promenade lamps, the city behind.
  // The surge itself is untouched (the script still raises m4.sea); the water only reacts to its height with a
  // foam front running up the beach.
  const BEACH_SLOPE = 0.04;
  function dressM4a() {
    skyline(-120, -62, 120, -62, 16, 7, 18, 'plaster', 1, 0.1); skyline(-150, -105, 150, -105, 12, 12, 30, 'concrete', 1, 0.08);
  }
  function dressM4b() {
    const R = level.rnd, gfx = level.gfx;
    // damp sand from the wall down into the sea (flat to z 16, then 4 cm per metre)
    const set = VG.Assets && VG.Assets.pbr ? VG.safe('assets', () => VG.Assets.pbr('damp_beach_sand', [60, 14])) : null;
    const bg = new THREE.PlaneGeometry(300, 70, 1, 28); bg.rotateX(-PI / 2);
    const bp = bg.attributes.position;
    for (let i = 0; i < bp.count; i++) { const z = bp.getZ(i) + 13.5 + 35; bp.setY(i, -Math.max(0, z - 16) * BEACH_SLOPE); }
    bg.computeVertexNormals();
    const beach = new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ color: 0xb0a490, roughness: 1, map: set ? set.map : null, normalMap: set ? set.normalMap : null, roughnessMap: set ? set.roughnessMap : null }));
    beach.position.set(0, 0, 13.5 + 35); beach.receiveShadow = true; level.scene.add(beach);
    // breakwater blocks below the wall, clear of the steps in the middle
    const bl = [];
    for (let i = 0; i < (gfx ? 40 : 18); i++) { let x = -60 + R() * 120; if (x > -2 && x < 9) x += 12; bl.push([x, 0.25 + R() * 0.2, 14.2 + R() * 2.6, 0.9 + R() * 0.6, R() * 3, (R() - 0.5) * 0.6]); }
    bl.push([-12, 0.3, 15.6, 1.3, 0.5, 0.2], [-20, 0.3, 16.2, 1.2, 1.4, -0.2], [11, 0.3, 15.8, 1.3, 2.2, 0.3], [22, 0.3, 16.4, 1.2, 0.2, -0.1]);
    blocks(bl);
    // boats tied off below the ramp, riding the swell; mooring lines to rings on the wall
    if (m4.water) {
      boat(15.2, 30, 0.08, 0x4f86a0, { water: m4.water, canopy: true, off: 0.32 });
      boat(18.4, 31.5, -0.12, 0xa84a30, { water: m4.water, off: 0.32 });
      if (gfx) boat(21.8, 30.5, 0.2, 0x5f8a5a, { water: m4.water, canopy: true, off: 0.32 });
      cables([[15.6, 1.2, 13.6, 15.3, 0.3, 26.6, 0.4], [17.6, 1.2, 13.6, 18.2, 0.3, 28.0, 0.45], [19.6, 1.2, 13.6, 21.6, 0.3, 27.0, 0.45]], 0.012);
    }
    // promenade lamps against the wall; two light the scene, the rest glow
    [-24, -12, 12, 24].forEach((x, i) => {
      prop('street_lamp_01', x, 0, 11.4, PI);
      glow(x, 3.75, 11.2, 0xffc070, 0.12);
      if (i === 1 || i === 2) { const l = new THREE.PointLight(0xffb060, 6, 16, 1.6); l.position.set(x, 3.6, 10.8); level.scene.add(l); }
    });
    prop('lifebuoy', -6, 1.25, 12.25, 0); prop('lifebuoy', 8, 1.25, 12.25, 0);
    props('Barrel_01', [[-28.5, 0, 10.5, 0.4], [-27.8, 0, 10.6, 1.3]]);
    if (gfx) props('plastic_crate_03', [[26, 0, 10.6, 0.2], [26, 0.27, 10.6, -0.1], [26.6, 0, 10.5, 0.4]]);
    // the surge: the water's own height drives the foam front and the waterline up the beach
    const y0 = m4.sea.position.y;
    level.anims.push(() => {
      if (!m4.water) return;
      const rise = Math.max(0, m4.sea.position.y - y0);
      m4.water.setShoreShift(Math.min(13, rise / BEACH_SLOPE));
      m4.water.setFoamFront(Math.min(1, rise * 1.6));
    });
  }
  // Day 19, dawn after the storm: grey sky, wet stone (switched behind the title card)
  function m4Dawn() {
    if (level.sky && VG.Sky.applyWeather) {
      VG.Sky.applyWeather(level.scene, null, look(3).finale || 'overcast');
      skyTune({ wet: 0.55, exposureMul: 0.95 }); level.nvOn = null;
    } else {
      level.hemi.color.setHex(0x9fb0a4); level.hemi.intensity = 0.9; level.scene.fog.color.setHex(0x7d8a88); level.scene.background = new THREE.Color(0x7d8a88);
      level.scene.fog.near = 25; level.scene.fog.far = 130;
    }
  }
  mission4.setup = function () {
    const t = squaddie('Taisir', -2.5, 0, 9.4, PI, 0, 0); t.follow = null; t.hold = true; t.holdYaw = PI;
    m4.heba = figure('Dr Heba', -0.8, 0, 9.6, PI, {});
    m4.ahanaf = figure('Ahanaf', 6, 0, 16, PI, {});
    level.light = false;
    A.startAmbience({ rain: 0.3, drone: true, root: 55 });
  };
  mission4.script = async function (tk) {
    const pl = p();
    T.setNV(false);
    S.letterbox(true); G.cinematic = true;
    await S.card([['small', 'Day 13. Ahanaf Abrar was found alive at the river edge. His leg is broken.'], ['small', 'Nafees Abrar was lost on Day 11.']], 3.5); guard(tk);
    await S.card([['small', 'LAST SIGNAL: CHATTOGRAM'], ['big', 'CHAPTER 07. THE LAST SIGNAL'], ['small', 'Patenga Sea Beach · Day 18 · 17:50']], 2.2); guard(tk);
    await say([
      ['NARRATION', 'Dusk. The boats were tied up at the ramp, the relay lamp was green, and in my pocket was a file Nafees had recorded before he went out on the water.'],
    ]); guard(tk);
    // the recording, once
    await say([
      ['NAFEES (RECORDING)', 'Professor. You didn\'t turn round just now, so I\'m saying this to your back. If you\'re listening to this, you\'ve been accurate and miserable again. I say it with love.', true],
      ['NAFEES (RECORDING)', 'Three things, in order, because you like order.', true],
      ['NAFEES (RECORDING)', 'One. Check the source. Every time. Even when it\'s your mother, even when it\'s me. Check the check.', true],
      ['NAFEES (RECORDING)', 'Two. Forgive the source. Whoever sent you that was frightened of the silence, same as you.', true],
      ['NAFEES (RECORDING)', 'Three. Forgive yourself. This is the hard one, and you\'ll have to do it in front of people, which is the part you hate most. Forgiving yourself is not the same as telling yourself it wasn\'t you. It was you. Say that first, out loud, to the people it landed on. Then let yourself off, and not one minute before.', true],
      ['NAFEES (RECORDING)', 'Ahanaf is the quiet one. When he says something, listen to the whole sentence.', true],
      ['NAFEES (RECORDING)', 'And the jacket is a crime. Buy a new one.', true],
      ['NAFEES (RECORDING)', 'If I\'m lost, don\'t build a shrine. Make tea. Bring it to somebody on the wall. The sea doesn\'t care which of us is the bigger fool.', true],
    ]); guard(tk);
    await say([
      ['NARRATION', 'I didn\'t answer him. I watched the lamp, and then I said the thing he had asked me to say first, out loud, to the people it landed on.'],
      ['MONTASIR', 'Taisir. Heba. Ahanaf. I forwarded a clip I hadn\'t checked, and people walked the edge because of it. It was me.'],
      ['TAISIR', 'Thank you for telling me. Now we fix the next thing.'],
      ['AHANAF', 'Good. That one had a full stop.'],
    ]); guard(tk);
    // Day 19, dawn
    S.objective('');
    await S.card([['small', 'Patenga Sea Beach · Day 19 · 05:40'], ['small', 'Storm advisory in force. Wind only, per the bulletin.']], 2.6); guard(tk);
    m4Dawn();
    m4.lamp.intensity = 0.4;
    await moveAlong(m4.ahanaf, [[1.5, 9.2]], 1.3); guard(tk);
    S.objective('Wall at six. Last check-in at ten past.');
    await say([
      ['TAISIR', 'Patenga relay, unit check-in. Four on the wall. Calling the roll.', true],
      ['TAISIR', 'Here.'],
      ['HEBA', 'Here. (She reads the time from her card.)'],
      ['AHANAF', '(taps the rail twice) Here.'],
      ['MONTASIR', 'Here.'],
      ['TAISIR', 'Relay logs four check-ins. Last scheduled signal at six ten. That\'s the wall. Six minutes, and the boats stay tied.', true],
      ['HEBA', 'Boats stay in.'],
      ['AHANAF', 'Montu. Stand where I can see you.'],
      ['MONTASIR', 'Hanu.'],
      ['AHANAF', 'Whole sentence.'],
      ['RUMI', '(from the foot of the steps) Sir! It\'s still a crime!', true],
      ['MONTASIR', '(calling back, a short laugh) Buy a new one!'],
    ]); guard(tk);
    S.objective('');
    await wait(1); guard(tk);
    await say([['NARRATION', 'The sea was coming up the sand in long grey tongues, and the wall was the last thing between it and the boats, and I was thinking about the stories that had been told about us for twelve days. When the war ends, who takes responsibility for the stories it leaves behind?']]); guard(tk);
    await say([['NARRATION', 'I was going to say the answer to Ahanaf, the short one, the one he had been waiting for me to say all week, and I turned my head to say it, and the sound came before the water, and I was going to say—']]); guard(tk);
    // the surge: non-graphic. The screen goes white, then black. No bodies are shown.
    G.camHook = null;
    A.waterRush(8); FX.shake = 1.2;
    let st = 0; const seaY0 = m4.sea.position.y;
    task((dt) => { st += dt; m4.sea.position.y = seaY0 + Math.min(1.6, st * 1.6); return st >= 1.2; });
    const flash = document.createElement('div');
    flash.style.cssText = 'position:fixed;inset:0;background:#fff;z-index:60;opacity:0;transition:opacity .2s;pointer-events:none';
    document.body.appendChild(flash); requestAnimationFrame(() => { flash.style.opacity = '1'; });
    await wait(0.5); guard(tk);
    m4.heba.model.visible = false; m4.ahanaf.model.visible = false;
    const t4 = squad.find(s => s.name === 'Taisir'); if (t4) t4.model.visible = false;
    await wait(0.4); guard(tk);
    flash.style.transition = 'none'; flash.style.background = '#000';
    await wait(0.2); guard(tk);
    flash.remove();
    $('fade').classList.add('on'); A.stopAmbience();
    await wait(1.2); guard(tk);
    // the signal log, held on a plain field
    await S.card([['small', 'UNIT SIGNAL LOG · PATENGA RELAY POST'], ['small', 'DAY 19 (21 March 2027), 05:40 to 06:10'], ['small', 'CHECK-INS: 4'],
      ['small', '1. 05:44 — CONFIRMED LOSS'], ['small', '2. 05:45 — CONFIRMED LOSS'], ['small', '3. 05:47 — CONFIRMED LOSS'],
      ['small', '4. 05:49 — POSITION NOT CONFIRMED'], ['small', 'SCHEDULED SIGNAL 06:10 — NO FURTHER ENTRY']], 8); guard(tk);
    await S.card([['big', 'LAST SIGNAL: CHATTOGRAM'], ['small', 'The record is incomplete.']], 4); guard(tk);
    finishCampaign();
  };

  // end of the slice: the save is cleared (no continue), and the end screen shows the record
  function finishCampaign() {
    const ps = S.psyche;
    G.store.set(SAVE, null);
    $('fade').classList.remove('on');
    S.letterbox(false);
    A.setMuffle(20000, 1);
    $('ceTitle').textContent = 'LAST SIGNAL';
    $('ceStats').innerHTML = [
      ['MISSIONS', '4 of 4'], ['CIVILIANS KILLED', ps.civilianCasualties], ['GUILT', ps.guiltLevel], ['SQUAD TRUST', ps.squadTrust],
    ].map(([k, v]) => `<div><b>${v}</b><span>${k}</span></div>`).join('');
    $('campEnd').classList.remove('hidden');
    G.running = false;
    if (document.exitPointerLock) document.exitPointerLock();
    $('hud').classList.add('hidden');
    A.cello(98, 9);
  }

  // ---------- menu wiring ----------
  $('campBtn').addEventListener('click', () => { A.init(); A.ui(); C.open(); });
  $('campBegin').addEventListener('click', () => { A.init(); A.ui(); G.store.set(SAVE, null); C.begin(false); });
  $('campContinue').addEventListener('click', () => { A.init(); A.ui(); C.begin(true); });
  $('campBack').addEventListener('click', () => { A.ui(); $('campWarn').classList.add('hidden'); $('menu').classList.remove('hidden'); });
  $('ceMenu').addEventListener('click', () => { A.ui(); C.stop(); G.quitToMenu(); G.mode = null; });
  // test hook: jump straight to a chapter with a given psyche
  C._jump = (n, psyche, f) => { S.reset(); if (psyche) Object.assign(S.psyche, psyche); flags = f || {}; T.memories = []; startChapter(n); };
  C._flags = () => flags;
  C._dev = { level: () => level, m4, m4Dawn }; // screenshot tooling (tools/campaign-shots.js)
})();
