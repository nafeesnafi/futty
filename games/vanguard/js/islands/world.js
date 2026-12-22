// Islands world (task 1): the Nil Sagar archipelago, a fictional group of seven islands in the Bay of Bengal
// off Chattogram. Terrain, sea, roads, bridges, trees, streaming, the mode's start/stop and the shared
// interaction prompt. Every name here is invented.
//
// Public (pure, also in node):
//   VG.Islands.SEA = 0, BOUNDS, ISLANDS, heightAt(x, z), groundAt(x, z, y), isWater(x, z), islandAt(x, z),
//   zones [{id, island, kind, x, z, r, name, bn}], roads [{pts, width, island}], bridges, spawn {x, y, z, yaw},
//   coast(island) -> [[x, z], ...], deckAt(x, z) -> bridge deck height or null
// Runtime (browser):
//   VG.Islands.start(), stop(), active, respawn(player), drawRadar(ctx, G, R),
//   hooks: modules push {name, start(world), stop(), tick(dt, real, G)} (vehicles, buildings, audio, physics...)
//   use(item): interaction prompt "[F] label" -> item {x, y, z, r, label, fn, at?(), ok?()}; returns a remover
//   panel: {place, speed, radio, bar} texts in the bottom-right panel
(function (root) {
  const VG = root.VG = root.VG || {};
  const I = VG.Islands = VG.Islands || {};
  I.hooks = I.hooks || [];
  I.SEA = 0;
  I.BOUNDS = { x0: -2600, x1: 2600, z0: -2600, z1: 2600 };
  const SEABED = -32;

  // ---------- pure helpers ----------
  function rng(seed) { // mulberry32
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash2(i, j, s) {
    let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul(s | 0, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function vnoise(x, z, s) {
    const i = Math.floor(x), j = Math.floor(z);
    let u = x - i, v = z - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const a = hash2(i, j, s), b = hash2(i + 1, j, s), c = hash2(i, j + 1, s), d = hash2(i + 1, j + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, z, oct, s) {
    let f = 0, amp = 0.5, n = 0;
    for (let o = 0; o < oct; o++) { f += vnoise(x, z, s + o * 101) * amp; n += amp; x *= 2.03; z *= 2.03; amp *= 0.5; }
    return f / n;
  }
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;

  // ---------- the islands ----------
  // profile: flat (plateau height p), dunes (beach hills), hills (jungle mountains)
  const ISLANDS = [
    { id: 'city', name: 'Nil Nagar', bn: 'নীল নগর', kind: 'city', x: 0, z: 0, R: 760, profile: 'flat', p: 5.5, seed: 11 },
    { id: 'port', name: 'Bandar Char', bn: 'বন্দর চর', kind: 'port', x: 1290, z: 0, R: 400, profile: 'flat', p: 4.2, seed: 23 },
    { id: 'airport', name: 'Megh Bandar', bn: 'মেঘ বন্দর', kind: 'airport', x: -1420, z: 0, R: 520, profile: 'flat', p: 4.8, seed: 37 },
    { id: 'beach', name: 'Sonali Saikat', bn: 'সোনালি সৈকত', kind: 'beach', x: 0, z: 1330, R: 430, profile: 'dunes', p: 3, seed: 41 },
    { id: 'jungle', name: 'Sabuj Pahar', bn: 'সবুজ পাহাড়', kind: 'jungle', x: 1350, z: -1550, R: 740, profile: 'hills', p: 110, seed: 53 },
    { id: 'village', name: 'Jele Para', bn: 'জেলে পাড়া', kind: 'village', x: -1250, z: -1400, R: 340, profile: 'flat', p: 2.6, seed: 67 },
    { id: 'army', name: 'Durjoy Ghati', bn: 'দুর্জয় ঘাঁটি', kind: 'army', x: -150, z: -1900, R: 400, profile: 'flat', p: 4, seed: 79 },
  ];
  // coastline wobble: a few low harmonics (seeded), keeps every island roughly round so bridges line up
  for (const isl of ISLANDS) {
    const r = rng(isl.seed);
    isl.harm = [];
    for (let k = 2; k <= 7; k++) isl.harm.push([k, (r() * 2 - 1) * 0.11 / Math.sqrt(k - 1), r() * Math.PI * 2]);
    isl.pads = [];
    isl.reach = isl.R * 1.4 + 260; // seabed shelf reaches this far
  }
  const byId = {}; for (const isl of ISLANDS) byId[isl.id] = isl;

  function shapeR(isl, ang) {
    let k = 1;
    for (const [n, a, ph] of isl.harm) k += a * Math.sin(n * ang + ph);
    return isl.R * k;
  }
  // terrain of one island without pads (flattened areas); null if far away
  function baseHeight(isl, x, z) {
    const dx = x - isl.x, dz = z - isl.z;
    if (Math.abs(dx) > isl.reach || Math.abs(dz) > isl.reach) return null;
    const d = Math.hypot(dx, dz), r = shapeR(isl, Math.atan2(dz, dx));
    const s = 1 - d / r; // 1 centre, 0 coast, < 0 sea
    if (s < 0) { // underwater shelf: shallow near the beach, then down to the seabed
      const off = -s * r;
      return 0.15 - 2.65 * sstep(0, 25, off) + (SEABED + 2.5) * sstep(25, 280, off) - fbm(x * 0.01, z * 0.01, 2, isl.seed) * 1.5 * sstep(10, 60, off);
    }
    const n = fbm(x * 0.006, z * 0.006, 4, isl.seed);
    const tb = Math.min(1, s / 0.05), beach = 0.15 + 1.6 * (1 - (1 - tb) * (1 - tb));
    if (isl.profile === 'flat') return beach + (isl.p - 1.75) * sstep(0.03, 0.16, s) + (n - 0.5) * 1.6 * sstep(0.08, 0.3, s);
    if (isl.profile === 'dunes') return beach + 2 * sstep(0.04, 0.18, s) + 16 * sstep(0.35, 1, s) * (0.4 + n);
    // hills: ridged mountains, steeper inland
    const ridge = 1 - Math.abs(fbm(x * 0.004, z * 0.004, 4, isl.seed + 7) * 2 - 1);
    return beach + 2.5 * sstep(0.03, 0.12, s) + isl.p * Math.pow(sstep(0.08, 1, s), 1.25) * (0.35 + 0.45 * ridge + 0.3 * n);
  }
  // flattened areas: {x, z, r} circles or {x0, z0, x1, z1} rectangles, y = height, b = blend width (m)
  function padWeight(pd, x, z) {
    if (pd.r) return 1 - sstep(pd.r, pd.r + pd.b, Math.hypot(x - pd.x, z - pd.z));
    const ox = Math.max(pd.x0 - x, 0, x - pd.x1), oz = Math.max(pd.z0 - z, 0, z - pd.z1);
    return 1 - sstep(0, pd.b, Math.hypot(ox, oz));
  }
  function islandHeight(isl, x, z) {
    let h = baseHeight(isl, x, z);
    if (h === null) return null;
    for (const pd of isl.pads) {
      if (h < 0.3 && !pd.sea) continue; // pads never fill in the sea
      const w = padWeight(pd, x, z); if (w > 0) h = lerp(h, pd.y, w);
    }
    return h;
  }
  // terrain height (sea floor below 0)
  function heightAt(x, z) {
    let h = SEABED;
    for (let i = 0; i < ISLANDS.length; i++) {
      const v = islandHeight(ISLANDS[i], x, z);
      if (v !== null && v > h) h = v;
    }
    return h;
  }
  function islandAt(x, z) { // the island whose land (or shelf) is under a point, or null for open sea
    let best = null, bh = -1e9;
    for (const isl of ISLANDS) { const v = islandHeight(isl, x, z); if (v !== null && v > bh) { bh = v; best = isl; } }
    return bh > -6 ? best : null;
  }

  // pads (flat building sites, runway, launch pad)
  function addPad(isl, o) {
    const pd = Object.assign({ b: 40 }, o);
    if (pd.y === undefined) pd.y = baseHeight(isl, pd.r ? pd.x : (pd.x0 + pd.x1) / 2, pd.r ? pd.z : (pd.z0 + pd.z1) / 2);
    isl.pads.push(pd);
    return pd;
  }
  const A = byId.airport, J = byId.jungle, PO = byId.port, AR = byId.army, CI = byId.city;
  const RUNWAY = { x0: A.x - 420, x1: A.x + 380, z0: A.z - 170 - 24, z1: A.z - 170 + 24, y: 4.8 };
  addPad(A, { x0: RUNWAY.x0 - 20, z0: RUNWAY.z0 - 15, x1: RUNWAY.x1 + 20, z1: RUNWAY.z1 + 15, y: 4.8, b: 60, paint: 'runway' });
  addPad(A, { x0: A.x - 260, z0: A.z - 90, x1: A.x + 200, z1: A.z + 60, y: 4.8, b: 40, paint: 'concrete' }); // apron
  const LAUNCH = { x: J.x - 120, z: J.z + 470, r: 60, y: 18 };
  addPad(J, { x: LAUNCH.x, z: LAUNCH.z, r: 70, y: 18, b: 70, paint: 'concrete' });
  addPad(J, { x: J.x - 300, z: J.z + 470, r: 80, y: 18, b: 60, paint: 'concrete' }); // space centre campus, same level
  addPad(PO, { x0: PO.x - 180, z0: PO.z - 200, x1: PO.x + 250, z1: PO.z + 220, y: 4.2, b: 30, paint: 'concrete' });
  addPad(AR, { x0: AR.x - 230, z0: AR.z - 200, x1: AR.x + 230, z1: AR.z + 180, y: 4, b: 40, paint: 'concrete' });
  addPad(CI, { x: CI.x, z: CI.z, r: 560, y: 5.5, b: 90, paint: 'city' });

  // ---------- bridges (axis-aligned, so their railings are ordinary collision boxes) ----------
  function coastAlong(isl, dirX, dirZ) { // distance from the centre to the shore along a direction
    let a = 0, b = isl.R * 1.6;
    for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (islandHeight(isl, isl.x + dirX * m, isl.z + dirZ * m) > 0) a = m; else b = m; }
    return a;
  }
  function makeBridge(id, from, to, axis) {
    const s = axis === 'x' ? Math.sign(to.x - from.x) : Math.sign(to.z - from.z);
    const dX = axis === 'x' ? s : 0, dZ = axis === 'z' ? s : 0;
    const ca = coastAlong(from, dX, dZ), cb = coastAlong(to, -dX, -dZ);
    const inland = 70;
    const a = (axis === 'x' ? from.x : from.z) + s * (ca - inland), b = (axis === 'x' ? to.x : to.z) - s * (cb - inland);
    const c = axis === 'x' ? from.z : from.x;
    const pa = axis === 'x' ? [a, c] : [c, a], pb = axis === 'x' ? [b, c] : [c, b];
    const yA = islandHeight(from, pa[0], pa[1]), yB = islandHeight(to, pb[0], pb[1]);
    const len = Math.abs(b - a);
    return { id, axis, c, a, b, s, w: 16, yA, yB, rise: Math.min(16, 6 + len * 0.04), len, from: from.id, to: to.id };
  }
  const BRIDGES = [
    makeBridge('east', CI, PO, 'x'),
    makeBridge('west', CI, A, 'x'),
    makeBridge('north', CI, byId.beach, 'z'),
  ];
  // bridge local coords: t along (0..1 from a to b), u across (m)
  function bridgeLocal(br, x, z) {
    const along = br.axis === 'x' ? x : z, across = br.axis === 'x' ? z : x;
    return [(along - br.a) / (br.b - br.a), across - br.c];
  }
  function deckY(br, t) { return lerp(br.yA, br.yB, t) + br.rise * Math.sin(Math.PI * clamp(t, 0, 1)); }
  function deckAt(x, z) {
    for (const br of BRIDGES) {
      const [t, u] = bridgeLocal(br, x, z);
      if (t >= 0 && t <= 1 && Math.abs(u) <= br.w / 2) return deckY(br, t);
    }
    return null;
  }
  // walkable ground under a body at height y (bridge decks count only from just below them)
  function groundAt(x, z, y) {
    let h = heightAt(x, z);
    const d = deckAt(x, z);
    if (d !== null && (y === undefined || y >= d - 2.2) && d > h) h = d;
    return h;
  }
  const isWater = (x, z) => heightAt(x, z) < -0.5;

  // ---------- zones ----------
  // [island, kind, local x (fraction of R), local z, radius m, English name, Bangla name]
  const ZDEF = [
    ['city', 'city', 0, 0, 520, 'Nil Nagar downtown', 'নীল নগর কেন্দ্র'],
    ['city', 'hospital', 0.28, -0.22, 40, 'Nil Nagar General Hospital', 'নীল নগর সাধারণ হাসপাতাল'],
    ['city', 'armory', -0.3, 0.26, 30, 'Shapla Arms Depot', 'শাপলা অস্ত্রাগার'],
    ['city', 'garage', -0.22, -0.3, 35, 'Kornofuli Motors', 'কর্ণফুলী মোটরস'],
    ['city', 'safehouse', 0.12, 0.34, 25, 'Safehouse, Lalbagh Lane', 'নিরাপদ ঘর'],
    ['city', 'helipad', 0.02, -0.05, 20, 'Tower helipad', 'হেলিপ্যাড'],
    ['port', 'port', 0.05, 0, 260, 'Bandar Char container port', 'বন্দর চর কন্টেইনার বন্দর'],
    ['port', 'garage', -0.35, 0.45, 25, 'Harbour boatyard', 'নৌকা ঘাট'],
    ['airport', 'airport', 0, 0, 330, 'Megh Bandar airport', 'মেঘ বন্দর বিমানবন্দর'],
    ['airport', 'runway', -0.08, -0.33, 30, 'Runway 09', 'রানওয়ে'],
    ['airport', 'helipad', 0.35, 0.25, 20, 'Airport helipad', 'হেলিপ্যাড'],
    ['beach', 'beach', 0, 0.1, 300, 'Sonali Saikat beach', 'সোনালি সৈকত'],
    ['beach', 'safehouse', -0.3, -0.1, 25, 'Beach hut', 'সৈকত কুটির'],
    ['jungle', 'jungle', 0.1, -0.1, 500, 'Sabuj Pahar hills', 'সবুজ পাহাড়'],
    ['jungle', 'launchpad', (LAUNCH.x - J.x) / J.R, (LAUNCH.z - J.z) / J.R, 60, 'AERD launch pad', 'এআরডি উৎক্ষেপণ মঞ্চ'],
    ['jungle', 'aerd', -300 / J.R, 470 / J.R, 70, 'AERD space centre', 'এআরডি মহাকাশ কেন্দ্র'],
    ['village', 'village', 0, 0, 220, 'Jele Para fishing village', 'জেলে পাড়া'],
    ['village', 'garage', 0.45, 0.4, 25, 'Village ghat', 'গ্রামের ঘাট'],
    ['army', 'army', 0, 0, 260, 'Durjoy Ghati army base', 'দুর্জয় ঘাঁটি সেনানিবাস'],
    ['army', 'helipad', 0.3, 0.15, 20, 'Base helipad', 'হেলিপ্যাড'],
    ['army', 'armory', -0.25, 0.1, 25, 'Base armory', 'অস্ত্রাগার'],
    ['army', 'hospital', 0.1, -0.3, 25, 'Field hospital', 'ফিল্ড হাসপাতাল'],
  ];
  const ZONES = ZDEF.map(([il, kind, fx, fz, r, name, bn], i) => {
    const isl = byId[il];
    return { id: il + '-' + kind + '-' + i, island: il, kind, x: Math.round(isl.x + fx * isl.R), z: Math.round(isl.z + fz * isl.R), r, name, bn };
  });

  // ---------- roads ----------
  // sample a straight line, keep the runs that stay on land, each run is one road
  function landRuns(x0, z0, x1, z1, step, minH) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / step)), runs = [];
    let cur = null;
    for (let i = 0; i <= n; i++) {
      const x = lerp(x0, x1, i / n), z = lerp(z0, z1, i / n), ok = heightAt(x, z) > minH && deckAt(x, z) === null;
      if (ok) { if (!cur) runs.push(cur = []); cur.push([x, z]); } else cur = null;
    }
    return runs.filter(r => r.length >= 3);
  }
  function makeRoads() {
    const roads = [];
    const add = (pts, width, island, kind) => { if (pts.length >= 2) roads.push({ pts: pts.map(p => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]), width, island, kind: kind || 'road' }); };
    // city grid: avenues through the centre continue to the bridges
    for (let k = -4; k <= 4; k++) {
      const off = k * 125;
      for (const run of landRuns(CI.x - 900, CI.z + off, CI.x + 900, CI.z + off, 10, 1.2)) add(run, k === 0 ? 14 : 10, 'city', k === 0 ? 'avenue' : 'street');
      for (const run of landRuns(CI.x + off, CI.z - 900, CI.x + off, CI.z + 900, 10, 1.2)) add(run, k === 0 ? 14 : 10, 'city', k === 0 ? 'avenue' : 'street');
    }
    // other islands: a ring road and spokes to every zone and bridge end
    for (const isl of ISLANDS) {
      if (isl.id === 'city') continue;
      const ring = [], N = 72, frac = isl.profile === 'hills' ? 0.8 : 0.7;
      for (let i = 0; i <= N; i++) {
        const a = i / N * Math.PI * 2, r = shapeR(isl, a) * frac;
        ring.push([isl.x + Math.cos(a) * r, isl.z + Math.sin(a) * r]);
      }
      add(ring, 9, isl.id, 'ring');
      const ends = ZONES.filter(z => z.island === isl.id && z.kind !== isl.kind).map(z => [z.x, z.z]);
      for (const br of BRIDGES) if (br.to === isl.id) ends.push(br.axis === 'x' ? [br.b, br.c] : [br.c, br.b]);
      if (isl.profile !== 'hills') ends.push([isl.x, isl.z]); // no road up the jungle mountain
      for (const [ex, ez] of ends) {
        let best = ring[0], bd = 1e9;
        for (const p of ring) { const d = Math.hypot(p[0] - ex, p[1] - ez); if (d < bd) { bd = d; best = p; } }
        if (bd < 15) continue;
        for (const run of landRuns(best[0], best[1], ex, ez, 8, 0.6)) add(run, 8, isl.id, 'spoke');
      }
    }
    return roads;
  }
  const ROADS = makeRoads();

  // spawn: the city's garage street, facing the centre
  const gz = ZONES.find(z => z.kind === 'garage' && z.island === 'city');
  const SPAWN = { x: gz.x + 30, z: gz.z + 20 };
  SPAWN.y = groundAt(SPAWN.x, SPAWN.z);
  SPAWN.yaw = Math.atan2(-(CI.x - SPAWN.x), -(CI.z - SPAWN.z));

  // coastline polygon of an island (shore where the terrain crosses the sea level), cached
  const coastCache = {};
  function coast(isl, n) {
    n = n || 160;
    const key = isl.id + n;
    if (coastCache[key]) return coastCache[key];
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a), d = coastAlong(isl, dx, dz);
      pts.push([isl.x + dx * d, isl.z + dz * d]);
    }
    return (coastCache[key] = pts);
  }

  // what kind of ground a bullet hits
  function surfaceMat(x, z) {
    if (deckAt(x, z) !== null) return 'concrete';
    const h = heightAt(x, z);
    if (h < 0.05) return 'water';
    const isl = islandAt(x, z);
    if (isl) for (const pd of isl.pads) if (pd.paint && padWeight(pd, x, z) > 0.8) return pd.paint === 'city' ? 'concrete' : 'asphalt';
    return 'dirt';
  }

  Object.assign(I, {
    ISLANDS, BRIDGES, RUNWAY, LAUNCH, zones: ZONES, roads: ROADS, spawn: SPAWN,
    heightAt, groundAt, deckAt, isWater, islandAt, coast: (isl, n) => coast(typeof isl === 'string' ? byId[isl] : isl, n), surfaceMat,
    byId, rng, fbm, vnoise, shapeR,
  });
  I._test = { padWeight, baseHeight, islandHeight, bridgeLocal, deckY, landRuns, SEABED };

  if (typeof root.THREE === 'undefined' || !root.document) return; // node: data and maths only

  // ======================================================================================================
  // runtime (browser)
  // ======================================================================================================
  const THREE = root.THREE;
  const $ = (id) => document.getElementById(id);
  const CH = 256;                        // terrain chunk size (m)
  const VIEW = [750, 1000, 1400, 1800];   // view distance by graphics preset
  const NEAR = 380, NEAR_OUT = 470;      // fine terrain within this distance (hysteresis)
  let W = null;                          // the running world (null when the mode is off)
  let P = null;                          // VG.Phys, bound at start
  I.active = false;

  // terrain colour rules
  const COL = {
    sand: [0.80, 0.72, 0.55], wetSand: [0.60, 0.53, 0.40], seabed: [0.42, 0.40, 0.33], grass: [0.38, 0.47, 0.25],
    darkGrass: [0.25, 0.34, 0.17], mud: [0.43, 0.36, 0.25], rock: [0.45, 0.43, 0.40], concrete: [0.56, 0.55, 0.52],
    city: [0.50, 0.48, 0.44],
  };
  const tmpC = [0, 0, 0];
  function mix3(o, a, b, t) { o[0] = a[0] + (b[0] - a[0]) * t; o[1] = a[1] + (b[1] - a[1]) * t; o[2] = a[2] + (b[2] - a[2]) * t; return o; }
  function colorAt(x, z, h, slope, out) {
    const isl = islandAt(x, z);
    const n = vnoise(x * 0.05, z * 0.05, 5), n2 = vnoise(x * 0.011, z * 0.011, 9);
    if (h < -0.2) mix3(out, COL.wetSand, COL.seabed, sstep(-0.2, -8, h));
    else if (h < 1.5) mix3(out, COL.wetSand, COL.sand, sstep(-0.2, 0.6, h));
    else {
      const lush = isl && isl.profile === 'hills';
      mix3(out, lush ? COL.darkGrass : COL.grass, COL.mud, sstep(0.55, 0.8, n2) * (lush ? 0.4 : 0.8));
      if (h < 2.4) mix3(out, COL.sand, out, sstep(1.5, 2.4, h));
      if (slope > 0.45) mix3(out, out, COL.rock, sstep(0.45, 0.9, slope));
      if (lush && h > 70) mix3(out, out, COL.rock, sstep(70, 110, h) * 0.6);
    }
    if (isl && h > 0.3) for (const pd of isl.pads) {
      if (!pd.paint) continue;
      const w = padWeight(pd, x, z);
      if (w <= 0) continue;
      const c = pd.paint === 'city' ? COL.city : COL.concrete;
      mix3(out, out, c, sstep(0.2, 0.9, w) * (pd.paint === 'city' ? 0.75 : 0.95));
    }
    const k = 0.9 + n * 0.2;
    // the table is in sRGB; vertex colours are linear
    out[0] = Math.pow(out[0] * k, 2.2); out[1] = Math.pow(out[1] * k, 2.2); out[2] = Math.pow(out[2] * k, 2.2);
    return out;
  }

  // ---------- terrain chunks ----------
  let terrainMat = null;
  function getTerrainMat() {
    if (terrainMat) return terrainMat;
    terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
    // grain: a tiling grey noise multiplies the vertex colours (no download)
    const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N;
    const g = cv.getContext('2d'), img = g.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const v = 205 + 50 * (vnoise(x / 8, y / 8, 3) * 0.5 + vnoise(x / 2, y / 2, 4) * 0.5) - 30 * (hash2(x, y, 7) > 0.92 ? 1 : 0);
      const o = (y * N + x) * 4; img.data[o] = img.data[o + 1] = img.data[o + 2] = Math.min(255, v); img.data[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    terrainMat.map = tex;
    return terrainMat;
  }
  function buildChunk(cx, cz, seg) {
    const x0 = cx * CH, z0 = cz * CH, step = CH / seg, n = seg + 1;
    const skirt = 4 * seg + 1, count = n * n + skirt * 2;
    const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), col = new Float32Array(count * 3), uv = new Float32Array(count * 2);
    const e = 1.5;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, x = x0 + i * step, z = z0 + j * step, h = heightAt(x, z);
      pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z;
      const hx = heightAt(x + e, z) - heightAt(x - e, z), hz = heightAt(x, z + e) - heightAt(x, z - e);
      const nl = Math.hypot(hx, 2 * e, hz);
      nor[k * 3] = -hx / nl; nor[k * 3 + 1] = 2 * e / nl; nor[k * 3 + 2] = -hz / nl;
      colorAt(x, z, h, 1 - 2 * e / nl, tmpC);
      col[k * 3] = tmpC[0]; col[k * 3 + 1] = tmpC[1]; col[k * 3 + 2] = tmpC[2];
      uv[k * 2] = x / 9; uv[k * 2 + 1] = z / 9;
    }
    const idx = [];
    for (let j = 0; j < seg; j++) for (let i = 0; i < seg; i++) {
      const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    // skirts: a curtain hanging from every edge hides cracks between fine and coarse neighbours
    const edge = [];
    for (let i = 0; i < seg; i++) edge.push(i);
    for (let j = 0; j < seg; j++) edge.push(j * n + seg);
    for (let i = seg; i > 0; i--) edge.push(seg * n + i);
    for (let j = seg; j > 0; j--) edge.push(j * n);
    edge.push(0);
    let v = n * n;
    const first = v;
    for (let q = 0; q < edge.length; q++) {
      const s = edge[q];
      for (let r = 0; r < 2; r++) {
        pos[v * 3] = pos[s * 3]; pos[v * 3 + 1] = pos[s * 3 + 1] - (r ? 6 : 0); pos[v * 3 + 2] = pos[s * 3 + 2];
        nor[v * 3] = nor[s * 3]; nor[v * 3 + 1] = nor[s * 3 + 1]; nor[v * 3 + 2] = nor[s * 3 + 2];
        col[v * 3] = col[s * 3]; col[v * 3 + 1] = col[s * 3 + 1]; col[v * 3 + 2] = col[s * 3 + 2];
        uv[v * 2] = uv[s * 2]; uv[v * 2 + 1] = uv[s * 2 + 1];
        v++;
      }
    }
    for (let a = first; a + 3 < v; a += 2) idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3, a, a + 2, a + 1, a + 2, a + 3, a + 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos.subarray(0, v * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor.subarray(0, v * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(col.subarray(0, v * 3), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv.subarray(0, v * 2), 2));
    g.setIndex(idx);
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, getTerrainMat());
    m.receiveShadow = true; m.castShadow = false; m.name = 'isTerrain';
    m.matrixAutoUpdate = false;
    return m;
  }
  function landChunkList() {
    const out = [];
    const c0 = Math.floor(I.BOUNDS.x0 / CH), c1 = Math.ceil(I.BOUNDS.x1 / CH);
    for (let cz = c0; cz < c1; cz++) for (let cx = c0; cx < c1; cx++) {
      const mx = cx * CH + CH / 2, mz = cz * CH + CH / 2;
      let hit = false;
      for (const isl of ISLANDS) if (Math.abs(mx - isl.x) < isl.R * 1.3 + 160 + CH / 2 && Math.abs(mz - isl.z) < isl.R * 1.3 + 160 + CH / 2) hit = true;
      if (hit) out.push({ cx, cz, x: mx, z: mz, lod: [null, null], showing: -1 });
    }
    return out;
  }
  function updateTerrain(cam, budget) {
    const view = VIEW[W.gfx] || 900;
    let built = 0;
    const wants = [];
    for (const c of W.chunks) {
      const d = Math.max(0, Math.hypot(cam.x - c.x, cam.z - c.z) - CH * 0.7);
      let want = d > view ? -1 : d < NEAR ? 0 : d < NEAR_OUT && c.showing === 0 ? 0 : 1;
      if (W.gfx === 0 && want === 0 && d > 150) want = 1;
      c.d = d; c.want = want;
      if (want >= 0 && !c.lod[want]) wants.push(c);
    }
    wants.sort((a, b) => a.d - b.d);
    for (const c of wants) {
      if (built >= budget) break;
      const seg = c.want === 0 ? (W.gfx === 0 ? 32 : 64) : 16;
      const m = buildChunk(c.cx, c.cz, seg); m.visible = false; m.updateMatrix();
      W.group.add(m); c.lod[c.want] = m; built++;
    }
    for (const c of W.chunks) {
      let show = c.want;
      if (show >= 0 && !c.lod[show]) show = c.lod[1 - show] ? 1 - show : -1; // no holes while building
      c.showing = show;
      for (let l = 0; l < 2; l++) {
        const m = c.lod[l]; if (!m) continue;
        m.visible = l === show;
        // free what is far out of use: memory stays bounded however long the session runs
        const drop = l === 0 ? c.d > NEAR_OUT + 200 : c.d > view + 300;
        if (drop && !m.visible) { W.group.remove(m); m.geometry.dispose(); c.lod[l] = null; }
      }
    }
    return built;
  }
  I._chunkStats = () => {
    if (!W) return null;
    let near = 0, far = 0, vis = 0;
    for (const c of W.chunks) { if (c.lod[0]) near++; if (c.lod[1]) far++; if (c.showing >= 0) vis++; }
    return { near, far, vis, total: W.chunks.length };
  };

  // ---------- sea ----------
  function buildSea(scene, gfx) {
    if (!VG.Water || !VG.Water.create) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(14000, 14000), new THREE.MeshStandardMaterial({ color: 0x1c3a40, roughness: 0.1 }));
      m.rotation.x = -Math.PI / 2; m.name = 'isSea'; scene.add(m);
      return { update() {}, heightAt: () => 0 };
    }
    const size = gfx >= 1 ? 1200 : 14000;
    const w = VG.Water.create({ width: size, depth: size, kind: 'sea', amp: gfx >= 1 ? 0.32 : 0, gfx, center: [0, 0], y: 0, deep: 0x0d2a30, shallow: 0x1f4a48 });
    w.mesh.name = 'isSea';
    scene.add(w.mesh);
    const segX = w.mesh.geometry.parameters.widthSegments, cell = size / segX;
    let far = null;
    if (gfx >= 1) {
      // flat sea out to the horizon (its own calm material: long thin triangles can't carry the swell)
      far = VG.Water.create({ width: 10, depth: 10, kind: 'sea', amp: 0, gfx: 0, center: [0, 0], y: -0.06, deep: 0x0d2a30, shallow: 0x0d2a30 });
      const half = size / 2 - cell, R = 7000, pos = [], idx = [];
      const ring = [[-half, -half], [half, -half], [half, half], [-half, half]], out = [[-R, -R], [R, -R], [R, R], [-R, R]];
      for (let i = 0; i < 4; i++) pos.push(ring[i][0], 0, ring[i][1]);
      for (let i = 0; i < 4; i++) pos.push(out[i][0], 0, out[i][1]);
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; idx.push(i, i + 4, j, j, i + 4, j + 4, i, j, i + 4, j, j + 4, i + 4); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((v, i) => (i % 3 === 1 ? 1 : 0)), 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2));
      g.setIndex(idx);
      far.mesh.geometry.dispose(); far.mesh.geometry = g;
      far.mesh.frustumCulled = false; far.mesh.name = 'isSeaFar';
      scene.add(far.mesh);
    }
    return {
      water: w,
      update(dt, cam) {
        w.update(dt);
        if (far) { far.update(dt); far.mesh.position.x = Math.round(cam.x / (cell * 2)) * cell * 2; far.mesh.position.z = Math.round(cam.z / (cell * 2)) * cell * 2; }
        // follow the camera in whole grid cells: the swell is computed in world space, so it never jumps
        const k = cell * 2;
        w.mesh.position.x = Math.round(cam.x / k) * k; w.mesh.position.z = Math.round(cam.z / k) * k;
      },
      heightAt: (x, z) => w.heightAt(x, z),
    };
  }

  // shore surf: a soft white band where the sea meets each island
  function buildSurf(scene) {
    const pos = [], col = [], idx = [];
    for (const isl of ISLANDS) {
      const pts = coast(isl, 200), n = pts.length, base = pos.length / 3;
      for (let i = 0; i < n; i++) {
        const [x, z] = pts[i], dx = x - isl.x, dz = z - isl.z, d = Math.hypot(dx, dz) || 1;
        for (const [off, a] of [[-2, 0], [1, 0.6], [6, 0]]) {
          const px = x + dx / d * off, pz = z + dz / d * off;
          pos.push(px, Math.max(0.06, heightAt(px, pz) + 0.05), pz); col.push(1, 1, 1, a);
        }
      }
      for (let i = 0; i < n; i++) {
        const a = base + i * 3, b = base + ((i + 1) % n) * 3;
        for (let r = 0; r < 2; r++) idx.push(a + r, b + r, a + r + 1, a + r + 1, b + r, b + r + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
    g.setIndex(idx);
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
    mat.userData.noFX = true;
    const m = new THREE.Mesh(g, mat); m.name = 'isSurf'; m.renderOrder = 2;
    scene.add(m);
    return m;
  }

  // ---------- roads, runway and bridges ----------
  let roadTex = null;
  function getRoadTex() {
    if (roadTex) return roadTex;
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256;
    const g = cv.getContext('2d'), r = rng(5);
    g.fillStyle = '#4a4a48'; g.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 900; i++) { const v = 60 + r() * 40 | 0; g.fillStyle = `rgb(${v},${v},${v - 4})`; g.fillRect(r() * 64, r() * 256, 2, 2); }
    g.fillStyle = '#8a8676'; g.fillRect(0, 0, 3, 256); g.fillRect(61, 0, 3, 256);
    g.fillStyle = '#e8dfc4'; g.fillRect(30, 0, 4, 120);
    roadTex = new THREE.CanvasTexture(cv);
    roadTex.wrapS = roadTex.wrapT = THREE.RepeatWrapping; roadTex.colorSpace = THREE.SRGBColorSpace; roadTex.anisotropy = 8;
    return roadTex;
  }
  function densify(pts, step) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / step));
      for (let k = 0; k < n; k++) out.push([lerp(x0, x1, k / n), lerp(z0, z1, k / n)]);
    }
    out.push(pts[pts.length - 1]);
    return out;
  }
  I.densify = densify;
  function ribbon(pts, width, yOff, pos, uv, idx, vRepeat) {
    const base = pos.length / 3;
    let along = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[Math.min(pts.length - 1, i + 1)], o = pts[Math.max(0, i - 1)];
      let tx = q[0] - o[0], tz = q[1] - o[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      if (i > 0) along += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
      const nx = -tz * width / 2, nz = tx * width / 2;
      for (const s of [-1, 1]) {
        const x = p[0] + nx * s, z = p[1] + nz * s;
        const y = Math.max(groundAt(x, z), groundAt(p[0], p[1])) + yOff; // never under the terrain
        pos.push(x, y, z); uv.push(s < 0 ? 0 : 1, along / vRepeat);
      }
    }
    for (let i = 0; i < pts.length - 1; i++) { const a = base + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  function buildRoads(scene) {
    const mat = new THREE.MeshStandardMaterial({ map: getRoadTex(), roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide });
    W.roads = [];
    for (const isl of ISLANDS) { // one mesh per island: hidden with the island's terrain when far away
      const pos = [], uv = [], idx = [];
      for (const r of ROADS) if (r.island === isl.id) ribbon(densify(r.pts, 4), r.width, 0.09, pos, uv, idx, 12);
      if (!pos.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((v, i) => (i % 3 === 1 ? 1 : 0)), 3));
      g.setIndex(idx);
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.name = 'isRoads-' + isl.id;
      scene.add(m);
      W.roads.push({ mesh: m, isl });
    }
    // runway: one long slab with its own markings
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 512;
    const c2 = cv.getContext('2d');
    c2.fillStyle = '#3c3d3b'; c2.fillRect(0, 0, 128, 512);
    c2.fillStyle = '#e9e6dc'; c2.fillRect(4, 0, 3, 512); c2.fillRect(121, 0, 3, 512); c2.fillRect(62, 40, 4, 160); c2.fillRect(62, 300, 4, 160);
    const rt = new THREE.CanvasTexture(cv); rt.wrapS = rt.wrapT = THREE.RepeatWrapping; rt.colorSpace = THREE.SRGBColorSpace; rt.anisotropy = 8;
    const rw = RUNWAY, rlen = rw.x1 - rw.x0, rwid = rw.z1 - rw.z0;
    const rg = new THREE.PlaneGeometry(rwid, rlen); rg.rotateX(-Math.PI / 2); rg.rotateY(Math.PI / 2);
    const ua = rg.attributes.uv; for (let i = 0; i < ua.count; i++) ua.setY(i, ua.getY(i) * rlen / 60);
    const rm = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ map: rt, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    rm.position.set((rw.x0 + rw.x1) / 2, rw.y + 0.08, (rw.z0 + rw.z1) / 2); rm.receiveShadow = true; rm.name = 'isRunway';
    scene.add(rm);
  }
  function buildBridges(scene) {
    const pos = [], uv = [], idx = [], side = [], sideIdx = [];
    const pillars = [];
    for (const br of BRIDGES) {
      const n = Math.ceil(br.len / 4), pts = [];
      for (let i = 0; i <= n; i++) { const along = lerp(br.a, br.b, i / n); pts.push(br.axis === 'x' ? [along, br.c] : [br.c, along]); }
      const base = pos.length / 3;
      for (let i = 0; i <= n; i++) {
        const t = i / n, y = deckY(br, t) + 0.02, [x, z] = pts[i];
        for (const s of [-1, 1]) {
          const px = br.axis === 'x' ? x : x + s * br.w / 2, pz = br.axis === 'x' ? z + s * br.w / 2 : z;
          pos.push(px, y, pz); uv.push(s < 0 ? 0 : 1, t * br.len / 12);
        }
      }
      for (let i = 0; i < n; i++) { const a = base + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      const quad = (q) => { const b0 = side.length / 3; side.push(...q); sideIdx.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3); };
      for (let i = 0; i < n; i++) {
        const y0 = deckY(br, i / n), y1 = deckY(br, (i + 1) / n), [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
        for (const s of [-1, 1]) {
          const ox = br.axis === 'x' ? 0 : s * br.w / 2, oz = br.axis === 'x' ? s * br.w / 2 : 0;
          quad([x0 + ox, y0 - 1.6, z0 + oz, x1 + ox, y1 - 1.6, z1 + oz, x1 + ox, y1 + 1.1, z1 + oz, x0 + ox, y0 + 1.1, z0 + oz]);
        }
        const ox = br.axis === 'x' ? 0 : br.w / 2, oz = br.axis === 'x' ? br.w / 2 : 0;
        quad([x0 - ox, y0 - 1.6, z0 - oz, x1 - ox, y1 - 1.6, z1 - oz, x1 + ox, y1 - 1.6, z1 + oz, x0 + ox, y0 - 1.6, z0 + oz]);
      }
      // railings: collision boxes every 8 m
      for (let s0 = 0; s0 < br.len; s0 += 8) {
        const t0 = s0 / br.len, t1 = Math.min(1, (s0 + 8) / br.len);
        const ylo = Math.min(deckY(br, t0), deckY(br, t1)), yhi = Math.max(deckY(br, t0), deckY(br, t1));
        const a0 = lerp(br.a, br.b, t0), a1 = lerp(br.a, br.b, t1), lo = Math.min(a0, a1), hi = Math.max(a0, a1);
        for (const s of [-1, 1]) {
          const ca = br.c + s * (br.w / 2 + 0.2);
          const b = br.axis === 'x' ? { x0: lo, x1: hi, z0: ca - 0.25, z1: ca + 0.25 } : { x0: ca - 0.25, x1: ca + 0.25, z0: lo, z1: hi };
          b.y0 = ylo - 1.6; b.y1 = yhi + 1.1; b.mat = 'concrete';
          P.add(b);
        }
      }
      // pillars down to the seabed, every 36 m over water
      for (let s0 = 36; s0 < br.len - 20; s0 += 36) {
        const t = s0 / br.len, along = lerp(br.a, br.b, t), [x, z] = br.axis === 'x' ? [along, br.c] : [br.c, along];
        const top = deckY(br, t) - 1.6, bot = heightAt(x, z) - 1;
        if (top - bot < 2) continue;
        pillars.push([x, (top + bot) / 2, z, top - bot, br.axis]);
        const hw = br.axis === 'x' ? [1.5, 2.5] : [2.5, 1.5];
        P.add({ x0: x - hw[0], x1: x + hw[0], z0: z - hw[1], z1: z + hw[1], y0: bot, y1: top, mat: 'concrete' });
      }
    }
    const concrete = new THREE.MeshStandardMaterial({ color: 0x8d8a82, roughness: 0.85, side: THREE.DoubleSide });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((v, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setIndex(idx);
    const deck = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: getRoadTex(), roughness: 0.9, side: THREE.DoubleSide }));
    deck.receiveShadow = true; deck.castShadow = true; deck.name = 'isBridgeDeck';
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(side, 3));
    sg.setIndex(sideIdx); sg.computeVertexNormals();
    const sides = new THREE.Mesh(sg, concrete); sides.castShadow = true; sides.receiveShadow = true; sides.name = 'isBridgeSides';
    const pm = new THREE.InstancedMesh(new THREE.BoxGeometry(3, 1, 5), concrete, Math.max(1, pillars.length));
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p3 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    pillars.forEach(([x, y, z, h, ax], i) => pm.setMatrixAt(i, mtx.compose(p3.set(x, y, z), q.setFromAxisAngle(up, ax === 'x' ? 0 : Math.PI / 2), sc.set(1, h, 1))));
    pm.count = pillars.length; pm.castShadow = true; pm.name = 'isBridgePillars';
    scene.add(deck, sides, pm);
  }

  // ---------- trees ----------
  function mergeColored(parts) {
    const pos = [], nor = [], col = [], idx = [];
    for (const [geo, color] of parts) {
      const base = pos.length / 3, p = geo.attributes.position.array, nn = geo.attributes.normal.array;
      for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(nn[i]); }
      for (let i = 0; i < p.length / 3; i++) col.push(color[0], color[1], color[2]);
      const ix = geo.index ? geo.index.array : [...Array(p.length / 3).keys()];
      for (const v of ix) idx.push(v + base);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    return g;
  }
  I.mergeColored = mergeColored;
  function treeGeos() {
    const palm = [];
    let x = 0, y = 0;
    for (let i = 0; i < 4; i++) { // trunk in 4 leaning segments
      const c = new THREE.CylinderGeometry(0.16 - i * 0.02, 0.2 - i * 0.02, 2.2, 6, 1);
      c.translate(0, 1.1, 0); c.rotateZ(-0.06 * (i + 1)); c.translate(x, y, 0);
      x += Math.sin(0.06 * (i + 1)) * 2.2; y += Math.cos(0.06 * (i + 1)) * 2.2;
      palm.push([c, [0.42, 0.34, 0.24]]);
    }
    for (let i = 0; i < 8; i++) {
      const f = new THREE.PlaneGeometry(0.9, 3.6, 1, 3);
      const pa = f.attributes.position;
      for (let v = 0; v < pa.count; v++) { const t = (pa.getY(v) + 1.8) / 3.6; pa.setX(v, pa.getX(v) * (1 - t * 0.7)); pa.setZ(v, -t * t * 1.4); }
      f.translate(0, 1.8, 0); f.rotateX(-1.1); f.rotateY(i / 8 * Math.PI * 2); f.translate(x, y, 0);
      f.computeVertexNormals();
      palm.push([f, i % 2 ? [0.22, 0.38, 0.14] : [0.28, 0.44, 0.18]]);
    }
    const broad = [];
    const tr = new THREE.CylinderGeometry(0.18, 0.28, 4, 6); tr.translate(0, 2, 0); broad.push([tr, [0.33, 0.26, 0.19]]);
    const b1 = new THREE.IcosahedronGeometry(2.6, 0); b1.scale(1, 0.85, 1); b1.translate(0, 5.2, 0); broad.push([b1, [0.2, 0.34, 0.13]]);
    const b2 = new THREE.IcosahedronGeometry(1.8, 0); b2.translate(0.9, 6.6, 0.5); broad.push([b2, [0.25, 0.4, 0.16]]);
    return { palm: mergeColored(palm), broad: mergeColored(broad) };
  }
  function roadCells() {
    const s = new Set();
    for (const r of ROADS) for (const [x, z] of densify(r.pts, 4)) {
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) s.add((Math.floor(x / 10) + a) * 100000 + Math.floor(z / 10) + b);
    }
    return s;
  }
  // deterministic tree list (also used by tests): [{x, y, z, type, s, rot, island}]
  function treePlan(maxPer) {
    const out = [], cells = roadCells();
    for (const isl of ISLANDS) {
      const r = rng(isl.seed * 7 + 3), list = [];
      const step = isl.profile === 'hills' ? 11 : 17;
      for (let gx = -isl.R * 1.2; gx < isl.R * 1.2; gx += step) for (let gz = -isl.R * 1.2; gz < isl.R * 1.2; gz += step) {
        const x = isl.x + gx + (r() - 0.5) * step, z = isl.z + gz + (r() - 0.5) * step, roll = r();
        const h = heightAt(x, z);
        if (h < 0.6 || deckAt(x, z) !== null || cells.has(Math.floor(x / 10) * 100000 + Math.floor(z / 10))) continue;
        const s = 1 - Math.hypot(x - isl.x, z - isl.z) / shapeR(isl, Math.atan2(z - isl.z, x - isl.x));
        let paved = false; for (const pd of isl.pads) if (pd.paint && padWeight(pd, x, z) > 0.3) paved = true;
        if (paved) continue;
        let type = null;
        if (isl.profile === 'hills') { if (roll < (s < 0.08 ? 0.5 : 0.85)) type = s < 0.1 ? 'palm' : 'broad'; }
        else if (s < 0.18) { if (roll < (isl.kind === 'beach' || isl.kind === 'village' ? 0.55 : 0.25)) type = 'palm'; }
        else if (roll < (isl.kind === 'airport' || isl.kind === 'army' ? 0.05 : 0.2)) type = roll < 0.07 ? 'palm' : 'broad';
        if (!type) continue;
        list.push({ x, y: h, z, type, s: 0.8 + r() * 0.5, rot: r() * 6.283, island: isl.id });
      }
      out.push(...(list.length > maxPer ? list.filter((_, i) => (i * maxPer) % list.length < maxPer) : list));
    }
    return out;
  }
  I.treePlan = treePlan;
  function buildTrees(scene, gfx) {
    const geos = treeGeos(), plan = treePlan([300, 900, 1600, 2200][gfx] || 900);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
    const groups = [];
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (const isl of ISLANDS) for (const type of ['palm', 'broad']) {
      const list = plan.filter(t => t.island === isl.id && t.type === type);
      if (!list.length) continue;
      const im = new THREE.InstancedMesh(geos[type], mat, list.length);
      list.forEach((t, i) => im.setMatrixAt(i, m.compose(p.set(t.x, t.y - 0.2, t.z), q.setFromAxisAngle(up, t.rot), s.set(t.s, t.s, t.s))));
      im.castShadow = gfx >= 2; im.receiveShadow = false; im.name = 'isTrees-' + isl.id + '-' + type;
      im.computeBoundingSphere();
      scene.add(im);
      groups.push({ mesh: im, isl, list, type });
      for (const t of list) P.add({ x0: t.x - 0.3, x1: t.x + 0.3, z0: t.z - 0.3, z1: t.z + 0.3, y0: t.y - 1, y1: t.y + 5 * t.s, mat: 'wood', tree: true });
    }
    return groups;
  }

  // ---------- interaction prompt (shared by every module) ----------
  // item: {x, y, z, r, label, fn(player), at?() -> [x, y, z], ok?() -> bool, h?}
  I.use = function (item) {
    if (!W) return () => {};
    W.uses.push(item);
    return () => { const i = W ? W.uses.indexOf(item) : -1; if (i >= 0) W.uses.splice(i, 1); };
  };
  function updateUse(G) {
    const p = G.player, hint = $('useHint'), btn = $('tUse');
    let best = null, bd = 1e9;
    if (p.alive && !G.driving && !G.cinematic) {
      const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
      for (const it of W.uses) {
        if (it.ok && !it.ok()) continue;
        const at = it.at ? it.at() : [it.x, it.y, it.z];
        const dx = at[0] - p.pos.x, dz = at[2] - p.pos.z, d = Math.hypot(dx, dz);
        if (d > (it.r || 2.5) || Math.abs(at[1] - (p.pos.y + 1)) > (it.h || 2.4)) continue;
        const facing = d < 1.2 ? 1 : (dx * fx + dz * fz) / d;
        const score = d - facing * 1.5;
        if (facing > -0.2 && score < bd) { bd = score; best = it; }
      }
    }
    const key = G.touch ? 'USE' : G.keyLabel('use');
    const label = G.driving ? (W.driveHint || '').replace('{use}', key) : best ? `[${key}] ${best.label}` : '';
    if (hint && hint.textContent !== label) hint.textContent = label;
    if (btn) btn.classList.toggle('show', !!best || !!G.driving);
    if (best && G.input.pressed.KeyE) { G.input.pressed.KeyE = false; VG.safe('use', () => best.fn(p)); }
  }
  I.setDriveHint = (t) => { if (W) W.driveHint = t; };

  // ---------- bottom-right panel ----------
  function panelEl() {
    let el = $('isPanel');
    if (!el) {
      el = document.createElement('div'); el.id = 'isPanel';
      el.innerHTML = '<div class="place"></div><div class="speed"></div><div class="radio"></div><div class="bar"><i></i></div>';
      document.body.appendChild(el);
    }
    return el;
  }
  I.panel = { place: '', speed: '', radio: '', bar: -1 };
  let lastPanel = '';
  function updatePanel(G) {
    const p = G.player, at = G.driving ? G.driving.pos : p.pos, isl = islandAt(at.x, at.z);
    let place = isl ? `${isl.bn} · ${isl.name.toUpperCase()}` : 'বঙ্গোপসাগর · BAY OF BENGAL';
    for (const z of ZONES) if (z.kind !== z.island && Math.hypot(z.x - at.x, z.z - at.z) < z.r + 15) { place = `${z.bn} · ${z.name.toUpperCase()}`; break; }
    const S = I.panel; S.place = place;
    const key = S.place + '|' + S.speed + '|' + S.radio + '|' + S.bar;
    if (key === lastPanel) return;
    lastPanel = key;
    const el = panelEl();
    el.children[0].textContent = S.place;
    el.children[1].innerHTML = S.speed;
    el.children[2].textContent = S.radio;
    el.children[3].style.display = S.bar >= 0 ? 'block' : 'none';
    el.children[3].firstChild.style.width = Math.max(0, Math.min(1, S.bar)) * 100 + '%';
  }

  // ---------- radar ----------
  I.radarExtra = I.radarExtra || [];
  I.drawRadar = function (c, G, R) {
    const p = G.player, k = R / 300; // 300 m to the rim
    const dv = G.driving, yaw = p.yaw;
    const cx = dv ? dv.pos.x : p.pos.x, cz = dv ? dv.pos.z : p.pos.z;
    c.save();
    c.beginPath(); c.arc(R, R, R - 1, 0, Math.PI * 2); c.clip();
    c.fillStyle = 'rgba(16,40,52,.88)'; c.fillRect(0, 0, 2 * R, 2 * R);
    c.translate(R, R); c.rotate(yaw); c.scale(k, k); c.translate(-cx, -cz);
    c.fillStyle = 'rgba(132,140,96,.95)';
    for (const isl of ISLANDS) {
      if (Math.hypot(isl.x - cx, isl.z - cz) > isl.R * 1.3 + 500) continue;
      const pts = coast(isl, 96);
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const q of pts) c.lineTo(q[0], q[1]); c.closePath(); c.fill();
    }
    c.strokeStyle = 'rgba(40,40,38,.9)'; c.lineCap = 'round';
    for (const r of ROADS) {
      const a = r.pts[0], b = r.pts[r.pts.length - 1];
      if (Math.min(Math.hypot(a[0] - cx, a[1] - cz), Math.hypot(b[0] - cx, b[1] - cz)) > 1500) continue;
      c.lineWidth = r.width; c.beginPath(); c.moveTo(a[0], a[1]); for (const q of r.pts) c.lineTo(q[0], q[1]); c.stroke();
    }
    for (const br of BRIDGES) {
      c.lineWidth = br.w; c.beginPath();
      if (br.axis === 'x') { c.moveTo(br.a, br.c); c.lineTo(br.b, br.c); } else { c.moveTo(br.c, br.a); c.lineTo(br.c, br.b); }
      c.stroke();
    }
    for (const f of I.radarExtra) VG.safe('radar', () => f(c, G, k));
    const icons = { hospital: ['#ff5a5a', '+'], armory: ['#ffcc4d', 'A'], garage: ['#6fc3ff', 'G'], safehouse: ['#9fd356', 'S'], helipad: ['#e0e0e0', 'H'], launchpad: ['#ff9b4d', 'R'] };
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const z of ZONES) {
      const ic = icons[z.kind]; if (!ic) continue;
      if (Math.hypot(z.x - cx, z.z - cz) > 340) continue;
      c.save(); c.translate(z.x, z.z); c.rotate(-yaw); c.scale(1 / k, 1 / k);
      c.fillStyle = 'rgba(0,0,0,.6)'; c.beginPath(); c.arc(0, 0, 7, 0, Math.PI * 2); c.fill();
      c.fillStyle = ic[0]; c.font = '700 10px Rajdhani, sans-serif'; c.fillText(ic[1], 0, 1);
      c.restore();
    }
    c.restore();
    c.fillStyle = '#ffcc4d';
    c.beginPath(); c.moveTo(R, R - 7); c.lineTo(R + 5, R + 5); c.lineTo(R, R + 2); c.lineTo(R - 5, R + 5); c.closePath(); c.fill();
  };

  // ---------- respawn and safety ----------
  I.saveKey = 'fsg.vanguard.islands';
  I.respawn = function (p) {
    const G = VG.Game, sv = G && G.store ? G.store.get(I.saveKey, null) : null;
    let s = SPAWN;
    if (sv && sv.safe && isFinite(sv.safe.x) && isFinite(sv.safe.z) && heightAt(sv.safe.x, sv.safe.z) > 0.3) s = sv.safe;
    const y = sv && sv.safe === s && isFinite(s.y) ? s.y : groundAt(s.x, s.z);
    p.pos.set(s.x, y + 0.05, s.z); p.yaw = s.yaw || 0; p.vel.set(0, 0, 0);
  };
  function guard(G) {
    const p = G.player, b = I.BOUNDS;
    if (G.driving || !p.alive) return;
    if (!isFinite(p.pos.x) || !isFinite(p.pos.y) || !isFinite(p.pos.z) || p.pos.y < -40) { I.respawn(p); return; }
    const g = Math.max(groundAt(p.pos.x, p.pos.z, p.pos.y), -1.35);
    if (p.pos.y < g - 1) { p.pos.y = g; p.vel.y = 0; } // fell through something: back on top
    p.pos.x = clamp(p.pos.x, b.x0 + 20, b.x1 - 20); p.pos.z = clamp(p.pos.z, b.z0 + 20, b.z1 - 20);
    // swimming: deep water slows you down and hides the gun
    const swim = heightAt(p.pos.x, p.pos.z) < -1.2 && p.pos.y < -0.9 && deckAt(p.pos.x, p.pos.z) === null;
    if (swim !== W.swim) { W.swim = swim; G.speedMul = swim ? 0.5 : 1; if (I.onSwim) VG.safe('swim', () => I.onSwim(swim)); }
    if (swim) G.vmRoot.visible = false; else if (!G.vmRoot.visible) G.vmRoot.visible = true;
  }

  // ---------- mode start / stop ----------
  I.start = function () {
    const G = VG.Game;
    if (!G) return;
    $('menu').classList.add('hidden'); $('end').classList.add('hidden');
    const ld = $('loading'), lt = ld && ld.querySelector('.logo'), old = lt ? lt.textContent : '';
    if (lt) lt.textContent = 'BUILDING ISLANDS…';
    if (ld) ld.classList.remove('hidden');
    setTimeout(() => {
      try { build(G); } catch (e) { console.error('[islands] start failed', e); I.stop(); G.quitToMenu(); }
      if (lt) lt.textContent = old;
      if (ld) ld.classList.add('hidden');
    }, 40);
  };
  function build(G) {
    P = VG.Phys;
    G.resetModeState(); // also stops an earlier islands session
    if (VG.Net && VG.Net.role) VG.Net.leave();
    Object.assign(G, {
      mode: 'islands', online: null, net: null, diff: +G.settings.diff, bots: [], remotes: [], airs: [], uavSnap: new Map(),
      uavT: 0, airPending: null, airMark: null, ended: false, timeScale: 1, keepBodies: false, respawnT: 0, deathCam: null,
      firstBlood: true, teamKills: [0, 0], killGoal: 1e9, timeLeft: 1e9, uavReady: false, airReady: false, now: 0, driving: null,
    });
    G.buildCore();
    if (!G.player) G.player = new VG.Player(G);
    const gfx = +G.settings.gfx || 0;
    const scene = G.scene = new THREE.Scene();
    P.reset();
    P.groundAt = (x, z, y) => Math.max(groundAt(x, z, y), -1.35); // deep water: you tread water at the surface
    P.surfaceAt = (x, z, y) => Math.max(groundAt(x, z, y), I.SEA);
    P.surfaceMat = surfaceMat; P.surfaceTop = 140;
    const wx = G.wx = G.resolveWx(G.settings.wx);
    let sky = null;
    if (VG.Sky && VG.Sky.setupLevel) sky = VG.safe('sky', () => VG.Sky.setupLevel(scene, { preset: wx, center: [SPAWN.x, SPAWN.z], shadows: gfx > 0, size: 70 }));
    if (sky) { G.sun = sky.sun.castShadow ? sky.sun : null; if (scene.fog && scene.fog.isFogExp2) scene.fog.density *= 0.22; }
    else {
      scene.background = new THREE.Color(0x9fb4c4); scene.fog = new THREE.FogExp2(0x9fb4c4, 0.0009);
      scene.add(new THREE.HemisphereLight(0xd6e6ff, 0x5a6a45, 1.1));
      const sun = new THREE.DirectionalLight(0xfff0d6, 2.6); sun.position.set(SPAWN.x + 60, 120, SPAWN.z + 40); sun.target.position.set(SPAWN.x, 0, SPAWN.z);
      scene.add(sun, sun.target); G.sun = null;
    }
    scene.add(G.camera);
    VG.FX.init(scene);
    W = { scene, gfx, uses: [], chunks: landChunkList(), group: new THREE.Group(), swim: false, sky, t: 0, driveHint: '' };
    W.group.name = 'isTerrainChunks'; scene.add(W.group);
    I.active = true;
    W.sea = buildSea(scene, gfx);
    W.surf = buildSurf(scene);
    buildRoads(scene);
    buildBridges(scene);
    W.trees = buildTrees(scene, gfx);
    updateTerrain({ x: SPAWN.x, z: SPAWN.z }, 999); // everything in view at the start
    if (VG.Render && VG.Render.setGround) VG.Render.setGround(null);
    G.spawns = [[SPAWN.x, SPAWN.z]];
    G.camera.far = 2600; G.camera.near = 0.25; G.camera.updateProjectionMatrix(); // keeps depth precise enough for the AO pass
    document.body.classList.add('islands');
    G.built = 'islands';
    // other modules (vehicles, buildings, audio, physics, air, life...)
    I.world = { scene, gfx, P, G, sea: W.sea, trees: W.trees };
    for (const h of I.hooks) if (h.start) VG.safe(h.name || 'islands-hook', () => h.start(I.world));
    if (VG.Sky && VG.Sky.patchScene) VG.safe('sky', () => VG.Sky.patchScene(scene));
    G.setupRenderer();
    const p = G.player;
    p.team = 0; p.name = 'You'; p.id = 'me'; p.cur = 'ar';
    p.kills = p.deaths = p.score = p.headshots = p.shots = p.hits = p.bestStreak = 0; p.nemesis = null;
    G.actors = [p]; G.byId = new Map([['me', p]]);
    p.reset(); I.respawn(p); p.pitch = 0; p.alive = true; p.health = 100;
    VG.HUD.init(G); VG.HUD.setDeath(false); VG.HUD.showBoard(false);
    G.vmRoot.visible = true;
    $('hud').classList.remove('hidden');
    G.running = true; G.setPaused(false);
    if (!G.touch) G.requestLock();
    if (G.onMatchStart) G.onMatchStart();
    VG.HUD.banner('NIL SAGAR ISLANDS', 'FREE ROAM · ' + (G.touch ? 'TAP USE' : 'PRESS ' + G.keyLabel('use')) + ' NEAR A VEHICLE OR DOOR');
  }
  I.stop = function () {
    if (!I.active) return;
    const G = VG.Game;
    for (const h of I.hooks.slice().reverse()) if (h.stop) VG.safe(h.name || 'islands-hook', () => h.stop());
    if (W) {
      W.scene.traverse((o) => {
        if (!o.name || o.name.indexOf('is') !== 0) return;
        if (o.geometry) o.geometry.dispose();
        if (o.material) for (const m of [].concat(o.material)) if (m !== terrainMat) m.dispose();
      });
      for (const c of W.chunks) for (const m of c.lod) if (m) m.geometry.dispose();
    }
    W = null; I.active = false; I.world = null;
    if (G) {
      G.driving = null; G.driveHook = null; G.speedMul = 1;
      if (G.camera) { G.camera.far = 900; G.camera.near = 0.1; G.camera.updateProjectionMatrix(); }
      if (G.built === 'islands') G.built = null;
      if (G.vmRoot) G.vmRoot.visible = true;
    }
    if (VG.Phys) { VG.Phys.groundAt = VG.Phys.surfaceAt = VG.Phys.surfaceMat = null; }
    document.body.classList.remove('islands');
    const h = $('useHint'); if (h) h.textContent = '';
    const b = $('tUse'); if (b) b.classList.remove('show');
    I.panel.speed = I.panel.radio = ''; I.panel.bar = -1; lastPanel = '';
  };

  // ---------- per frame ----------
  function tick(dt, real, G) {
    if (!I.active || G.mode !== 'islands' || !W) return;
    W.t += dt;
    const cam = G.camera.position;
    updateTerrain(cam, 3);
    W.sea.update(dt, cam);
    if (W.surf) W.surf.material.opacity = 0.4 + 0.18 * Math.sin(W.t * 0.9);
    const view = VIEW[W.gfx] || 900;
    for (const t of W.trees) t.mesh.visible = Math.hypot(t.isl.x - cam.x, t.isl.z - cam.z) < t.isl.R * 1.3 + view * 0.8;
    for (const r of W.roads) r.mesh.visible = Math.hypot(r.isl.x - cam.x, r.isl.z - cam.z) < r.isl.R * 1.1 + view;
    // Low/Medium: the sun's shadow box follows the camera (High/Ultra: render.js does it, texel-snapped)
    if (W.sky && W.sky.sun && W.sky.sun.castShadow && !(VG.Render && VG.Render.preset && VG.Render.preset(W.gfx).shadowFollow)) {
      const s = W.sky.sun, d = W.sky.ctx && W.sky.ctx.sunDir;
      if (d) { s.target.position.set(cam.x, 0, cam.z); s.position.set(cam.x + d.x * 150, d.y * 150, cam.z + d.z * 150); s.target.updateMatrixWorld(); }
    }
    guard(G);
    for (const h of I.hooks) if (h.tick) { try { h.tick(dt, real, G); } catch (e) { console.error('[' + (h.name || 'islands') + ']', e); } }
    updateUse(G);
    updatePanel(G);
  }
  VG.ticks = VG.ticks || [];
  VG.ticks.push(tick);

  const btn = $('islandsBtn');
  if (btn) btn.addEventListener('click', () => { if (VG.Audio) { VG.Audio.init(); VG.Audio.ui(); } I.start(); });
})(typeof window !== 'undefined' ? window : globalThis);
