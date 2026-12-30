// Islands world (task 1): the Nil Sagar archipelago, seven islands in the Bay of Bengal named after Bangladesh's
// divisions (as in Mustafa City; Mymensingh left out), Chattogram the capital. Terrain, sea, roads, bridges, trees,
// streaming, the mode's start/stop and the shared interaction prompt. Businesses and people are invented.
// The internal island ids (city, port, airport, beach, jungle, village, army) are kept from the first layout:
//   city -> Chattogram, port -> Khulna, airport -> Dhaka, beach -> Rajshahi, jungle -> Sylhet,
//   village -> Barishal, army -> Rangpur.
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
  // profile: flat (plateau height p), dunes (beach hills), hills (jungle mountains); role: what the island is for (en, bn)
  const ISLANDS = [
    { id: 'city', name: 'Chattogram', bn: 'চট্টগ্রাম', role: 'Capital: the biggest, densest city, Mustafa Group HQ, markets, container terminal and launch terminal', roleBn: 'রাজধানী: সবচেয়ে বড় শহর, মোস্তফা গ্রুপের সদর দপ্তর, বাজার, কন্টেইনার টার্মিনাল আর লঞ্চ ঘাট', kind: 'city', x: 0, z: 0, R: 760, profile: 'flat', p: 5.5, seed: 11 },
    { id: 'port', name: 'Khulna', bn: 'খুলনা', role: 'Container port, Sundarbans mangroves, Mustafa Cement Mill and ship yard, jetties', roleBn: 'কন্টেইনার বন্দর, সুন্দরবনের ম্যানগ্রোভ, মোস্তফা সিমেন্ট মিল ও শিপ ইয়ার্ড, জেটি', kind: 'port', x: 1290, z: 0, R: 400, profile: 'flat', p: 4.2, seed: 23 },
    { id: 'airport', name: 'Dhaka', bn: 'ঢাকা', role: 'International airport and the AERD space centre (Amateur Experimental Rocketry Dhaka)', roleBn: 'আন্তর্জাতিক বিমানবন্দর আর এআরডি মহাকাশ কেন্দ্র', kind: 'airport', x: -1420, z: 0, R: 520, profile: 'flat', p: 4.8, seed: 37 },
    { id: 'beach', name: 'Rajshahi', bn: 'রাজশাহী', role: 'Farmland on the Padma: rice paddies, a mango orchard, sand banks and the river ghat', roleBn: 'পদ্মাপাড়ের খামার: ধানক্ষেত, আমবাগান, চর আর নদীর ঘাট', kind: 'beach', x: 0, z: 1330, R: 430, profile: 'dunes', p: 3, seed: 41 },
    { id: 'jungle', name: 'Sylhet', bn: 'সিলেট', role: 'Tea-garden hills, the Jhorna waterfall, a zipline and the Mustafa Agro Farm', roleBn: 'চা বাগানের পাহাড়, ঝর্ণা, জিপলাইন আর মোস্তফা এগ্রো ফার্ম', kind: 'jungle', x: 1350, z: -1550, R: 740, profile: 'hills', p: 110, seed: 53 },
    { id: 'village', name: 'Barishal', bn: 'বরিশাল', role: 'Rivers and boats, fishing village, launch terminal and floating market', roleBn: 'নদী আর নৌকা, জেলেপল্লী, লঞ্চ টার্মিনাল আর ভাসমান হাট', kind: 'village', x: -1250, z: -1400, R: 340, profile: 'flat', p: 2.6, seed: 67 },
    { id: 'army', name: 'Rangpur', bn: 'রংপুর', role: 'Small town and countryside, cantonment with firing range, town bazaar and rail yard', roleBn: 'ছোট শহর আর গ্রাম, ফায়ারিং রেঞ্জসহ সেনানিবাস, শহরের বাজার আর রেল ইয়ার্ড', kind: 'army', x: -150, z: -1900, R: 400, profile: 'flat', p: 4, seed: 79 },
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
    const hm = isl.harm;
    for (let i = 0; i < hm.length; i++) { const h = hm[i]; k += h[1] * Math.sin(h[0] * ang + h[2]); }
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
    if (pd.r) {
      const e = pd.r + pd.b; if (x - pd.x >= e || pd.x - x >= e || z - pd.z >= e || pd.z - z >= e) return 0; // outside the blend: 1 - sstep(..) = 0
      return 1 - sstep(pd.r, e, Math.hypot(x - pd.x, z - pd.z));
    }
    const ox = Math.max(pd.x0 - x, 0, x - pd.x1), oz = Math.max(pd.z0 - z, 0, z - pd.z1);
    if (ox >= pd.b || oz >= pd.b) return 0;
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
  // AERD (Amateur Experimental Rocketry Dhaka): on Dhaka, between the terminal and the south ring road
  const LAUNCH = { x: A.x + 170, z: A.z + 225, r: 60, y: 4.8 };
  const AERD = { x: A.x - 5, z: A.z + 225 }; // space centre campus, 175 m west of the pad (east of the stunt park)
  addPad(A, { x: LAUNCH.x, z: LAUNCH.z, r: 70, y: 4.8, b: 50, paint: 'concrete' });
  addPad(A, { x: AERD.x, z: AERD.z, r: 70, y: 4.8, b: 50, paint: 'concrete' });
  addPad(PO, { x0: PO.x - 180, z0: PO.z - 200, x1: PO.x + 250, z1: PO.z + 220, y: 4.2, b: 30, paint: 'concrete' });
  addPad(AR, { x0: AR.x - 230, z0: AR.z - 200, x1: AR.x + 230, z1: AR.z + 180, y: 4, b: 40, paint: 'concrete' });
  addPad(CI, { x: CI.x, z: CI.z, r: 560, y: 5.5, b: 90, paint: 'city' });

  // ---------- bridges (axis-aligned, so their railings are ordinary collision boxes) ----------
  function coastAlong(isl, dirX, dirZ, ox, oz) { // distance to the shore along a direction, from the centre (or from ox/oz on the centre line)
    const sx = ox !== undefined ? ox : isl.x, sz = oz !== undefined ? oz : isl.z;
    let a = 0, b = isl.R * 1.6;
    for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (islandHeight(isl, sx + dirX * m, sz + dirZ * m) > 0) a = m; else b = m; }
    return a;
  }
  function makeBridge(id, from, to, axis, cLine) { // cLine: optional line (z for an 'x' bridge, x for a 'z' bridge)
    const s = axis === 'x' ? Math.sign(to.x - from.x) : Math.sign(to.z - from.z);
    const dX = axis === 'x' ? s : 0, dZ = axis === 'z' ? s : 0;
    const cl = cLine !== undefined ? cLine : axis === 'x' ? from.z : from.x;
    const at = (isl) => (axis === 'x' ? [isl.x, cl] : [cl, isl.z]);
    const ca = coastAlong(from, dX, dZ, ...at(from)), cb = coastAlong(to, -dX, -dZ, ...at(to));
    const inland = 70;
    const a = (axis === 'x' ? from.x : from.z) + s * (ca - inland), b = (axis === 'x' ? to.x : to.z) - s * (cb - inland);
    const c = cl;
    const pa = axis === 'x' ? [a, c] : [c, a], pb = axis === 'x' ? [b, c] : [c, b];
    const yA = islandHeight(from, pa[0], pa[1]), yB = islandHeight(to, pb[0], pb[1]);
    const len = Math.abs(b - a);
    return { id, axis, c, a, b, s, w: 16, yA, yB, rise: Math.min(16, 6 + len * 0.04), len, from: from.id, to: to.id };
  }
  const BRIDGES = [
    makeBridge('east', CI, PO, 'x'),
    makeBridge('west', CI, A, 'x'),
    makeBridge('north', CI, byId.beach, 'z'),
    // every island on the road network: port to the jungle hills, airport to the fishing village, city to the army base
    makeBridge('jungle', PO, J, 'z', PO.x - 150), // west of the cement mill on the port's north shore
    makeBridge('village', A, byId.village, 'z'),
    makeBridge('army', CI, byId.army, 'z', -125), // lines up with a city street
  ];
  // bridge local coords: t along (0..1 from a to b), u across (m)
  function bridgeLocal(br, x, z) {
    const along = br.axis === 'x' ? x : z, across = br.axis === 'x' ? z : x;
    return [(along - br.a) / (br.b - br.a), across - br.c];
  }
  function deckY(br, t) { return lerp(br.yA, br.yB, t) + br.rise * Math.sin(Math.PI * clamp(t, 0, 1)); }
  function deckAt(x, z) { // (bridgeLocal inlined: no array per bridge per call, this runs hundreds of times a frame)
    for (let i = 0; i < BRIDGES.length; i++) {
      const br = BRIDGES[i], x1 = br.axis === 'x';
      const t = ((x1 ? x : z) - br.a) / (br.b - br.a), u = (x1 ? z : x) - br.c;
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
    ['city', 'city', 0, 0, 520, 'Chattogram downtown', 'চট্টগ্রাম কেন্দ্র'],
    ['city', 'hospital', 0.28, -0.22, 40, 'Chattogram General Hospital', 'চট্টগ্রাম সাধারণ হাসপাতাল'],
    ['city', 'armory', -0.3, 0.26, 30, 'Shapla Arms Depot', 'শাপলা অস্ত্রাগার'],
    ['city', 'garage', -0.22, -0.3, 35, 'Kornofuli Motors', 'কর্ণফুলী মোটরস'],
    ['city', 'safehouse', 0.12, 0.34, 25, 'Safehouse, Lalbagh Lane', 'নিরাপদ ঘর'],
    ['city', 'helipad', 0.02, -0.05, 20, 'Tower helipad', 'হেলিপ্যাড'],
    ['port', 'port', 0.05, 0, 260, 'Khulna container port', 'খুলনা কন্টেইনার বন্দর'],
    ['port', 'garage', -0.35, 0.45, 25, 'Harbour boatyard', 'নৌকা ঘাট'],
    ['airport', 'airport', 0, 0, 330, 'Dhaka International Airport', 'ঢাকা আন্তর্জাতিক বিমানবন্দর'],
    ['airport', 'runway', -0.08, -0.33, 30, 'Runway 09', 'রানওয়ে'],
    ['airport', 'helipad', 0.35, 0.25, 20, 'Airport helipad', 'হেলিপ্যাড'],
    ['beach', 'beach', 0, 0.1, 300, 'Padma char, Rajshahi', 'পদ্মার চর, রাজশাহী'],
    ['beach', 'safehouse', -0.3, -0.1, 25, 'Char hut', 'চরের কুটির'],
    ['jungle', 'jungle', 0.1, -0.1, 500, 'Sylhet tea hills', 'সিলেটের চা পাহাড়'],
    ['airport', 'launchpad', (LAUNCH.x - A.x) / A.R, (LAUNCH.z - A.z) / A.R, 60, 'AERD launch pad', 'এআরডি উৎক্ষেপণ মঞ্চ'],
    ['airport', 'aerd', (AERD.x - A.x) / A.R, (AERD.z - A.z) / A.R, 70, 'AERD space centre, Dhaka', 'এআরডি মহাকাশ কেন্দ্র, ঢাকা'],
    ['village', 'village', 0, 0, 220, 'Barishal fishing village', 'বরিশালের জেলেপল্লী'],
    ['village', 'garage', 0.45, 0.4, 25, 'Village ghat', 'গ্রামের ঘাট'],
    ['army', 'army', 0, 0, 260, 'Rangpur cantonment', 'রংপুর সেনানিবাস'],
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
      for (const br of BRIDGES) {
        if (br.to === isl.id) ends.push(br.axis === 'x' ? [br.b, br.c] : [br.c, br.b]);
        if (br.from === isl.id) ends.push(br.axis === 'x' ? [br.a, br.c] : [br.c, br.a]); // bridges leaving a non-city island
      }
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

  // ground layers (pure, mirrors the terrain shader): pave, mud, sand (dunes), lush (jungle) 0..1
  function groundLayers(x, z, h, out) {
    out = out || {};
    const isl = islandAt(x, z);
    let pave = 0, mud = 0, sand = 0, lush = 0;
    if (isl && h > 0.3) {
      const n2 = vnoise(x * 0.011, z * 0.011, 9), n3 = vnoise(x * 0.045, z * 0.045, 17);
      lush = isl.profile === 'hills' ? 1 : 0;
      mud = sstep(0.6, 0.8, n2 * 0.75 + n3 * 0.25) * (lush ? 0.5 : 0.85);
      if (isl.kind === 'village' || isl.kind === 'army') mud = Math.max(mud, sstep(0.42, 0.62, n2 * 0.6 + n3 * 0.4) * 0.9);
      if (isl.kind === 'beach') {
        const s = 1 - Math.hypot(x - isl.x, z - isl.z) / shapeR(isl, Math.atan2(z - isl.z, x - isl.x));
        sand = 1 - sstep(0.66, 0.78, n2 * 0.6 + n3 * 0.2 + s * 0.3);
      }
      for (const pd of isl.pads) {
        if (!pd.paint) continue;
        const w = padWeight(pd, x, z); if (w <= 0) continue;
        const k = sstep(0.2, 0.9, w);
        if (pd.paint === 'city') { pave = Math.max(pave, k * sstep(0.42, 0.55, n3 * 0.6 + n2 * 0.4) * 0.92); mud = Math.max(mud, k * 0.88); }
        else pave = Math.max(pave, k);
      }
    }
    out.pave = pave; out.mud = mud; out.sand = sand; out.lush = lush;
    return out;
  }

  Object.assign(I, {
    ISLANDS, BRIDGES, RUNWAY, LAUNCH, zones: ZONES, roads: ROADS, spawn: SPAWN,
    heightAt, groundAt, deckAt, isWater, islandAt, coast: (isl, n) => coast(typeof isl === 'string' ? byId[isl] : isl, n), surfaceMat,
    byId, rng, fbm, vnoise, shapeR, groundLayers,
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

  // ---------- terrain: splat material (grass, mud, sand, rock, paving) with PBR detail ----------
  // Per vertex: aTint = macro grass colour (linear), aSplat = (pave, mud, dune sand, lush). Per pixel: the shore
  // sand band and wet line come from the height, rock from the slope; two tiling scales blended by distance.
  const tmpT = [0, 0, 0], tmpL = {};
  const GR = { green: [0.36, 0.47, 0.2], dry: [0.54, 0.5, 0.3], deep: [0.22, 0.33, 0.13] };
  function tintAt(x, z, lush, out) {
    const n = fbm(x * 0.0045, z * 0.0045, 2, 5), n2 = vnoise(x * 0.035, z * 0.035, 21);
    const t = sstep(0.42, 0.72, n) * (lush ? 0.25 : 0.85);
    for (let i = 0; i < 3; i++) {
      let v = lerp(GR.green[i], GR.dry[i], t);
      if (lush) v = lerp(v, GR.deep[i], 0.55);
      out[i] = Math.pow(v * (0.86 + 0.28 * n2), 2.2);
    }
    return out;
  }
  function canvasTex(w, h, draw, srgb) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    draw(cv.getContext('2d'), rng(w * 7 + h));
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    if (srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  // grass: thousands of short blades over a mottled base (a near-neutral multiplier for the macro tint)
  let grassTex = null;
  function getGrassTex() {
    if (grassTex) return grassTex;
    grassTex = canvasTex(256, 256, (g, r) => {
      g.fillStyle = 'rgb(118,124,96)'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 260; i++) { const v = 80 + r() * 70 | 0; g.fillStyle = `rgba(${v + 10},${v},${v - 30},0.35)`; g.beginPath(); g.arc(r() * 256, r() * 256, 3 + r() * 9, 0, 7); g.fill(); }
      g.lineCap = 'round';
      for (let i = 0; i < 5200; i++) {
        const x = r() * 256, y = r() * 256, l = 3 + r() * 7, a = -1.57 + (r() - 0.5) * 1.3, v = 70 + r() * 120 | 0, y2 = r() < 0.2;
        g.strokeStyle = y2 ? `rgb(${v + 25},${v + 15},${v - 40})` : `rgb(${v - 8},${v + 12},${v - 45})`;
        g.lineWidth = 0.6 + r() * 0.9;
        for (const ox of [0, 256, -256]) for (const oy of [0, 256, -256]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke(); }
      }
    });
    return grassTex;
  }
  const TER_PARS_V = `#include <common>
  attribute vec3 aTint; attribute vec4 aSplat;
  varying vec3 vTW; varying vec3 vTN; varying vec3 vTint; varying vec4 vSplat;`;
  const TER_V = `#include <worldpos_vertex>
  vTW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz; vTN = normalize( mat3( modelMatrix ) * objectNormal );
  vTint = aTint; vSplat = aSplat;`;
  const TER_PARS_F = `#include <common>
  uniform sampler2D tGrass, tSandD, tSandN, tMudD, tMudN, tPaveD, tPaveN, tNz;
  varying vec3 vTW; varying vec3 vTN; varying vec3 vTint; varying vec4 vSplat;
  float tRough; vec3 tNrm;
  #ifdef TER_LITE
  vec3 tl2( sampler2D t, vec2 p, float s, float f ) { return texture2D( t, p * s * mix( 1.0, 0.27, f ) ).rgb; }
  #else
  vec3 tl2( sampler2D t, vec2 p, float s, float f ) { return mix( texture2D( t, p * s ).rgb, texture2D( t, p * s * 0.27 + 0.37 ).rgb, f ); }
  #endif`;
  const TER_MAP = `{
    vec2 p = vTW.xz; float dist = length( vTW - cameraPosition );
    float fd = smoothstep( 20.0, 150.0, dist );
    vec4 nz = texture2D( tNz, p * 0.0031 ), nz2 = texture2D( tNz, p * 0.027 );
    float h = vTW.y, slope = 1.0 - clamp( normalize( vTN ).y, 0.0, 1.0 );
    vec3 gC = tl2( tGrass, p, 0.42, fd ) * vTint * 4.3;
    vec3 sC = tl2( tSandD, p, 0.3, fd ) * vec3( 2.05, 1.95, 1.75 );
    vec3 mC = tl2( tMudD, p, 0.22, fd );
    vec3 rC = vec3( dot( tl2( tMudD, p, 0.07, fd ), vec3( 0.36 ) ) ) * vec3( 0.95, 0.93, 0.9 );
    vec3 pC = tl2( tPaveD, p, 0.2, fd );
    // height blending: the coarser texture wins where it is bright, so edges look like real ground, not fades
    float sandW = max( 1.0 - smoothstep( 1.4, 2.35, h + ( nz.g - 0.5 ) * 1.7 + ( nz2.r - 0.5 ) * 0.5 ), vSplat.z );
    float mudW = smoothstep( 0.25, 0.75, vSplat.y + ( dot( mC, vec3( 0.33 ) ) - 0.25 ) * 1.2 + ( nz2.g - 0.5 ) * 0.5 ) * step( 0.02, vSplat.y );
    float rockW = smoothstep( 0.34, 0.56, slope + ( nz.b - 0.5 ) * 0.3 ) * ( 1.0 - vSplat.x );
    float paveW = smoothstep( 0.2, 0.7, vSplat.x + ( nz2.b - 0.5 ) * 0.6 * ( 1.0 - vSplat.x ) );
    vec3 col = mix( gC, mC, mudW );
    col = mix( col, sC, sandW ); col = mix( col, rC, rockW ); col = mix( col, pC, paveW );
    tRough = mix( mix( mix( mix( 0.97, 0.92, mudW ), 0.88, sandW ), 0.82, rockW ), 0.86, paveW );
    // wet shore line: darker, glossy sand just above the water; then the sea floor turns green-grey
    float wet = ( 1.0 - smoothstep( 0.18, 0.62, h + ( nz2.g - 0.5 ) * 0.3 ) ) * ( 1.0 - paveW );
    col *= mix( 1.0, 0.62, wet ); tRough = mix( tRough, 0.28, wet );
    col *= mix( vec3( 1.0 ), vec3( 0.5, 0.66, 0.62 ), 1.0 - smoothstep( -4.0, 0.0, h ) );
    diffuseColor.rgb *= col;
    #ifndef TER_LITE
    vec3 nG = texture2D( tMudN, p * 0.9 ).xyz * 2.0 - 1.0;
    vec3 nS = texture2D( tSandN, p * 0.3 ).xyz * 2.0 - 1.0, nM = texture2D( tMudN, p * 0.22 ).xyz * 2.0 - 1.0;
    vec3 nR = texture2D( tMudN, p * 0.07 ).xyz * 2.0 - 1.0, nP = texture2D( tPaveN, p * 0.2 ).xyz * 2.0 - 1.0;
    tNrm = mix( mix( mix( mix( nG * 0.45, nM, mudW ), nS * 0.8, sandW ), nR * 1.6, rockW ), nP, paveW );
    tNrm *= ( 1.0 - fd * 0.75 ) * ( 1.0 - wet * 0.6 );
    #endif
  }`;
  const TER_NRM = `#include <normal_fragment_maps>
  #ifndef TER_LITE
  { vec3 nW = normalize( normalize( vTN ) + vec3( tNrm.x, 0.0, tNrm.y ) * 0.85 );
    normal = normalize( ( viewMatrix * vec4( nW, 0.0 ) ).xyz ); }
  #endif`;
  const terrainMats = {};
  function pbrSet(set) {
    const A = VG.Assets;
    return A && A.pbr ? A.pbr(set, 1) : { map: null, normalMap: null };
  }
  function getTerrainMat(gfx) {
    const lite = gfx === 0 ? 1 : 0;
    if (terrainMats[lite]) return terrainMats[lite];
    const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
    const sand = pbrSet('damp_beach_sand'), mud = pbrSet('brown_mud_dry'), pave = pbrSet('dirty_concrete');
    const nzTex = VG.MatFX && VG.MatFX.U ? VG.MatFX.U.fxNoiseTex.value : getGrassTex();
    const uni = {
      tGrass: { value: getGrassTex() }, tSandD: { value: sand.map }, tSandN: { value: sand.normalMap }, tMudD: { value: mud.map },
      tMudN: { value: mud.normalMap }, tPaveD: { value: pave.map }, tPaveN: { value: pave.normalMap }, tNz: { value: nzTex },
    };
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, uni);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', TER_PARS_V).replace('#include <worldpos_vertex>', TER_V);
      sh.fragmentShader = (lite ? '#define TER_LITE\n' : '') + sh.fragmentShader.replace('#include <common>', TER_PARS_F)
        .replace('#include <map_fragment>', TER_MAP)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = tRough;')
        .replace('#include <normal_fragment_maps>', TER_NRM);
    };
    m.customProgramCacheKey = () => 'isTerrain' + lite;
    m.userData.isTerrain = true;
    return (terrainMats[lite] = m);
  }
  // A chunk is built in steps so that driving into new ground never stalls a frame: chunkJob() sets it up,
  // chunkRows() fills vertex rows until a time limit (a fine chunk is ~20k height samples), chunkMesh() makes the
  // mesh. buildChunk() does all three at once.
  function buildChunk(cx, cz, seg) { const J = chunkJob(cx, cz, seg); chunkRows(J, Infinity); return chunkMesh(J); }
  function chunkJob(cx, cz, seg) {
    const n = seg + 1, skirt = 4 * seg + 1, count = n * n + skirt * 2;
    return { cx, cz, seg, x0: cx * CH, z0: cz * CH, step: CH / seg, n, row: 0,
      pos: new Float32Array(count * 3), nor: new Float32Array(count * 3), tin: new Float32Array(count * 3), spl: new Float32Array(count * 4) };
  }
  function chunkRows(J, until) { // true when every row is done
    const x0 = J.x0, z0 = J.z0, step = J.step, n = J.n, pos = J.pos, nor = J.nor, tin = J.tin, spl = J.spl;
    const e = 1.5;
    while (J.row < n) {
      const j = J.row;
      for (let i = 0; i < n; i++) {
        const k = j * n + i, x = x0 + i * step, z = z0 + j * step, h = heightAt(x, z);
        pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z;
        const hx = heightAt(x + e, z) - heightAt(x - e, z), hz = heightAt(x, z + e) - heightAt(x, z - e);
        const nl = Math.hypot(hx, 2 * e, hz);
        nor[k * 3] = -hx / nl; nor[k * 3 + 1] = 2 * e / nl; nor[k * 3 + 2] = -hz / nl;
        const L = groundLayers(x, z, h, tmpL);
        tintAt(x, z, L.lush, tmpT);
        tin[k * 3] = tmpT[0]; tin[k * 3 + 1] = tmpT[1]; tin[k * 3 + 2] = tmpT[2];
        spl[k * 4] = L.pave; spl[k * 4 + 1] = L.mud; spl[k * 4 + 2] = L.sand; spl[k * 4 + 3] = L.lush;
      }
      J.row++;
      if (until !== Infinity && performance.now() >= until) break;
    }
    return J.row >= n;
  }
  function chunkMesh(J) {
    const seg = J.seg, n = J.n, pos = J.pos, nor = J.nor, tin = J.tin, spl = J.spl;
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
        for (let c = 0; c < 3; c++) { nor[v * 3 + c] = nor[s * 3 + c]; tin[v * 3 + c] = tin[s * 3 + c]; }
        for (let c = 0; c < 4; c++) spl[v * 4 + c] = spl[s * 4 + c];
        v++;
      }
    }
    for (let a = first; a + 3 < v; a += 2) idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3, a, a + 2, a + 1, a + 2, a + 3, a + 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos.subarray(0, v * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor.subarray(0, v * 3), 3));
    g.setAttribute('aTint', new THREE.BufferAttribute(tin.subarray(0, v * 3), 3));
    g.setAttribute('aSplat', new THREE.BufferAttribute(spl.subarray(0, v * 4), 4));
    g.setIndex(idx);
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, getTerrainMat(W ? W.gfx : 2));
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
  // maxChunks: how many chunks may be finished this call; ms: time for building (Infinity at the start). A chunk
  // that doesn't fit carries on next frame (W.job); its coarse version (or the fine one) shows meanwhile.
  function updateTerrain(cam, maxChunks, ms) {
    const view = VIEW[W.gfx] || 900;
    let built = 0;
    const wants = W.wants || (W.wants = []);
    wants.length = 0;
    for (const c of W.chunks) {
      const cdx = cam.x - c.x, cdz = cam.z - c.z, d = Math.max(0, Math.sqrt(cdx * cdx + cdz * cdz) - CH * 0.7);
      let want = d > view ? -1 : d < NEAR ? 0 : d < NEAR_OUT && c.showing === 0 ? 0 : 1;
      if (W.gfx === 0 && want === 0 && d > 150) want = 1;
      c.d = d; c.want = want;
      if (want >= 0 && !c.lod[want]) wants.push(c);
    }
    if (wants.length > 1) wants.sort((a, b) => a.d - b.d);
    const until = ms === undefined || ms === Infinity ? Infinity : performance.now() + ms;
    // the chunk being built: keep at it while it's still wanted, else drop it
    let job = W.job;
    if (job && (job.c.want !== job.want || job.c.lod[job.want])) job = W.job = null;
    for (let w = 0; built < maxChunks && (job || w < wants.length); ) {
      if (!job) {
        const c = wants[w++];
        if (c.lod[c.want]) continue;
        job = W.job = { c, want: c.want, J: chunkJob(c.cx, c.cz, c.want === 0 ? (W.gfx === 0 ? 32 : 64) : 16) };
      }
      if (!chunkRows(job.J, until)) break; // out of time: next frame
      const m = chunkMesh(job.J); m.visible = false; m.updateMatrix();
      W.group.add(m); job.c.lod[job.want] = m; built++;
      job = W.job = null;
      if (performance.now() >= until) break;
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
    const w = VG.Water.create({ width: size, depth: size, kind: 'sea', amp: gfx >= 1 ? 0.32 : 0, gfx, center: [0, 0], y: 0, deep: 0x0d2a30, shallow: 0x1f4a48,
      floor: { at: heightAt, rect: [I.BOUNDS.x0, I.BOUNDS.z0, I.BOUNDS.x1, I.BOUNDS.z1], res: 512 } }); // [render] shallows + caustics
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

  // shore surf: broken foam lines that wash up and back where the sea meets each island
  const surfU = { uT: { value: 0 }, tNz: { value: null } };
  function buildSurf(scene) {
    const pos = [], col = [], sv = [], idx = [];
    const rows = [[-3.5, 0, 0], [-0.5, 0.75, 0.2], [2.5, 1, 0.45], [7, 0.6, 0.7], [14, 0, 1]];
    for (const isl of ISLANDS) {
      const pts = coast(isl, 320), n = pts.length, base = pos.length / 3;
      let along = 0;
      for (let i = 0; i < n; i++) {
        const [x, z] = pts[i], dx = x - isl.x, dz = z - isl.z, d = Math.hypot(dx, dz) || 1;
        if (i) along += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
        for (const [off, a, v] of rows) {
          const px = x + dx / d * off, pz = z + dz / d * off;
          pos.push(px, Math.max(0.07, heightAt(px, pz) + 0.05), pz); col.push(1, 1, 1, a); sv.push(along, v);
        }
      }
      const R = rows.length;
      for (let i = 0; i < n; i++) {
        const a = base + i * R, b = base + ((i + 1) % n) * R;
        for (let r = 0; r < R - 1; r++) idx.push(a + r, b + r, a + r + 1, a + r + 1, b + r, b + r + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
    g.setAttribute('aSurf', new THREE.Float32BufferAttribute(sv, 2));
    g.setIndex(idx);
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide, color: 0xf4f6f2 });
    W.surfMat = mat; // [render] unlit: dimmed at night below, or the foam glows white in the dark
    surfU.tNz.value = VG.MatFX && VG.MatFX.U ? VG.MatFX.U.fxNoiseTex.value : getGrassTex();
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, surfU);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aSurf; varying vec2 vSurf;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = aSurf;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT; uniform sampler2D tNz; varying vec2 vSurf;')
        .replace('#include <color_fragment>', `#include <color_fragment>
        {
          float sw = sin( uT * 0.55 + vSurf.x * 0.004 ) * 0.5 + 0.5;
          float v = vSurf.y - sw * 0.22;
          vec4 a = texture2D( tNz, vec2( vSurf.x * 0.006, v * 0.35 - uT * 0.012 ) ), b = texture2D( tNz, vec2( vSurf.x * 0.021 + 0.3, v * 0.9 + uT * 0.02 ) );
          float lines = smoothstep( 0.45, 0.8, sin( ( v * 7.0 - uT * 0.35 ) * 6.283 + a.r * 9.0 ) * 0.5 + 0.5 );
          float foam = smoothstep( 0.35, 0.7, b.g * 0.7 + lines * 0.45 + a.b * 0.3 );
          float edge = smoothstep( 0.12, 0.3, v + sw * 0.15 );
          diffuseColor.a *= clamp( foam * edge * 1.3 + 0.08 * edge, 0.0, 1.0 );
        }`);
    };
    mat.customProgramCacheKey = () => 'isSurf1';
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
  // distance (m) from a road point to the carriageway of any OTHER road of the island (negative inside it)
  function junctionIndex(isl) {
    const cell = 32, grid = new Map();
    ROADS.forEach((r, ri) => {
      if (r.island !== isl) return;
      for (let i = 0; i < r.pts.length - 1; i++) {
        const [x0, z0] = r.pts[i], [x1, z1] = r.pts[i + 1], hw = r.width / 2;
        const seg = [x0, z0, x1, z1, hw, ri];
        for (let cx = Math.floor((Math.min(x0, x1) - 24) / cell); cx <= Math.floor((Math.max(x0, x1) + 24) / cell); cx++)
          for (let cz = Math.floor((Math.min(z0, z1) - 24) / cell); cz <= Math.floor((Math.max(z0, z1) + 24) / cell); cz++) {
            const k = cx * 65536 + cz; let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(seg);
          }
      }
    });
    return function (ri, x, z) {
      const a = grid.get(Math.floor(x / cell) * 65536 + Math.floor(z / cell));
      let best = 20;
      if (a) for (const [x0, z0, x1, z1, hw, rj] of a) {
        if (rj === ri) continue;
        const dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz || 1;
        const t = clamp(((x - x0) * dx + (z - z0) * dz) / l2, 0, 1);
        const d = Math.hypot(x - x0 - dx * t, z - z0 - dz * t) - hw;
        if (d < best) best = d;
      }
      return best;
    };
  }
  // asphalt: PBR worn asphalt in world space; lane paint, tyre wear, dusty edges and zebra crossings by shader
  const ROAD_PARS_V = '#include <common>\nattribute vec4 aRoad; varying vec4 vRoad;';
  const ROAD_PARS_F = '#include <common>\nvarying vec4 vRoad; float rWear, rPaint;\nfloat rHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }';
  const ROAD_MAP = `#include <map_fragment>
  {
    float w = vRoad.z, hw = w * 0.5, xm = ( vRoad.x - 0.5 ) * w, ax = abs( xm ), al = vRoad.y, jd = vRoad.w;
    float mk = smoothstep( 0.3, 0.9, jd );
    float lane = w >= 13.0 ? hw * 0.25 : hw * 0.5;
    float d1 = abs( mod( ax, hw * ( w >= 13.0 ? 0.5 : 1.0 ) ) - lane );
    float tr = ( exp( -pow( ( d1 - 0.85 ) / 0.32, 2.0 ) ) + exp( -pow( ( d1 + 0.85 ) / 0.32, 2.0 ) ) ) * ( 0.6 + 0.4 * mk );
    float oil = exp( -pow( d1 / 0.45, 2.0 ) ) * mk;
    rWear = tr;
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( dot( diffuseColor.rgb, vec3( 0.333 ) ) ), 0.65 ) * 1.8;
    diffuseColor.rgb *= ( 1.0 - 0.16 * tr ) * ( 1.0 - 0.18 * oil );
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.36, 0.32, 0.26 ), smoothstep( hw - 1.3, hw, ax ) * 0.5 );
    float aa = 0.04;
    float pm = 0.0; vec3 pc = vec3( 0.82, 0.8, 0.74 );
    if ( w >= 9.0 ) pm = max( pm, 1.0 - smoothstep( 0.07, 0.07 + aa, abs( ax - ( hw - 0.45 ) ) ) );
    if ( w >= 13.0 ) {
      float yl = 1.0 - smoothstep( 0.06, 0.06 + aa, abs( ax - 0.16 ) );
      pc = mix( pc, vec3( 0.85, 0.62, 0.16 ), yl ); pm = max( pm, yl );
      pm = max( pm, ( 1.0 - smoothstep( 0.06, 0.06 + aa, abs( ax - hw * 0.5 ) ) ) * step( fract( al / 9.0 ), 0.35 ) );
    } else pm = max( pm, ( 1.0 - smoothstep( 0.06, 0.06 + aa, ax ) ) * step( fract( al / 9.0 ), 0.45 ) );
    pm *= mk;
    if ( w >= 10.0 ) { // zebra crossing just before each junction
      float zb = step( 0.9, jd ) * step( jd, 4.4 ) * step( 0.5, fract( xm / 1.1 ) ) * step( ax, hw - 0.6 );
      if ( zb > 0.5 ) { pm = 1.0; pc = vec3( 0.84, 0.83, 0.78 ); }
    }
    float n = rHash( floor( vec2( al * 4.0, xm * 4.0 ) ) ) * 0.5 + rHash( floor( vec2( al * 0.7, xm * 1.3 ) ) ) * 0.5;
    pm *= smoothstep( 0.15, 0.55, n ) * ( 1.0 - 0.5 * tr );
    rPaint = pm;
    diffuseColor.rgb = mix( diffuseColor.rgb, pc, pm * 0.9 );
  }`;
  function roadMaterial() {
    const t = pbrSet('worn_asphalt');
    const m = new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap, roughness: 1, color: 0xffffff,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide });
    m.normalScale.set(0.8, 0.8);
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', ROAD_PARS_V).replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoad = aRoad;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', ROAD_PARS_F).replace('#include <map_fragment>', ROAD_MAP)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix( mix( roughnessFactor, 0.62, rWear * 0.5 ), 0.7, rPaint );');
    };
    m.customProgramCacheKey = () => 'isRoad1';
    return m;
  }
  // one road: ribbon with world-space uvs and (u across, metres along, width, junction distance)
  function roadRibbon(pts, width, yOff, jd, B) {
    const base = B.pos.length / 3;
    let along = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[Math.min(pts.length - 1, i + 1)], o = pts[Math.max(0, i - 1)];
      let tx = q[0] - o[0], tz = q[1] - o[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      if (i > 0) along += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
      const nx = -tz * width / 2, nz = tx * width / 2, j = jd(p[0], p[1]);
      for (const s of [-1, 1]) {
        const x = p[0] + nx * s, z = p[1] + nz * s;
        const y = Math.max(groundAt(x, z), groundAt(p[0], p[1])) + yOff;
        B.pos.push(x, y, z); B.uv.push(x / 7, z / 7); B.rd.push(s < 0 ? 0 : 1, along, width, j);
      }
    }
    for (let i = 0; i < pts.length - 1; i++) { const a = base + i * 2; B.idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  function geoOf(pos, idx, attrs) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    for (const k in attrs) g.setAttribute(k, new THREE.Float32BufferAttribute(attrs[k][0], attrs[k][1]));
    if (!attrs.normal) g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((v, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setIndex(idx);
    g.computeBoundingSphere();
    return g;
  }

  // ---------- sidewalks, kerbs, street lamps, power poles and cables ----------
  const SW = 3, KERB = 0.15; // sidewalk width inside the 3.5 m band buildings.js keeps clear; kerb height
  function buildStreets(scene, gfx, jdOf) {
    const D = W.dress = { lamps: [], poles: [], weeds: [] };
    const top = { pos: [], uv: [], idx: [] }, kerb = { pos: [], uv: [], nor: [], idx: [] };
    const quad = (B, a, b, c, d, n, uvs) => {
      const o = B.pos.length / 3; B.pos.push(...a, ...b, ...c, ...d); B.uv.push(...uvs);
      if (B.nor) for (let i = 0; i < 4; i++) B.nor.push(...n);
      B.idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    };
    const R = rng(77);
    ROADS.forEach((r, ri) => {
      const city = r.island === 'city', hw = r.width / 2, jd = (x, z) => jdOf[r.island](ri, x, z);
      const pts = densify(r.pts, 4);
      // runs of points outside other carriageways (sidewalks stop at junctions, kerbs ramp down at the corners)
      let run = [];
      const runs = [];
      for (const p of pts) { const j = jd(p[0], p[1]); if (j > 0.2) run.push([p[0], p[1], j]); else { if (run.length > 1) runs.push(run); run = []; } }
      if (run.length > 1) runs.push(run);
      let lampSide = (ri % 2) ? 1 : -1;
      for (const rn of runs) {
        let along = 0, nextLamp = 6 + R() * 10, nextPole = 14 + R() * 10, prevPole = null;
        for (let i = 0; i < rn.length; i++) {
          const p = rn[i], q = rn[Math.min(rn.length - 1, i + 1)], o = rn[Math.max(0, i - 1)];
          let tx = q[0] - o[0], tz = q[1] - o[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
          const nx = -tz, nz = tx;
          if (i > 0) along += Math.hypot(p[0] - rn[i - 1][0], p[1] - rn[i - 1][1]);
          p.push(along, tx, tz, nx, nz);
          // street furniture
          const yb = groundAt(p[0], p[1]) + 0.09;
          if (along >= nextLamp && p[2] > 6 && (city || r.kind === 'ring' && gfx >= 1)) {
            const sides = r.kind === 'avenue' ? [-1, 1] : [lampSide];
            for (const s of sides) {
              const off = city ? hw + 0.55 : hw + 1.2, x = p[0] + nx * s * off, z = p[1] + nz * s * off;
              D.lamps.push({ x, y: (city ? yb + KERB : groundAt(x, z)), z, yaw: Math.atan2(-nx * s, -nz * s), isl: r.island });
            }
            nextLamp = along + (city ? 30 : 45);
          }
          if (along >= nextPole && p[2] > 4 && (city || (r.kind === 'ring' || r.kind === 'spoke') && gfx >= 1)) {
            const s = -lampSide, off = city ? hw + 0.35 : hw + 2.2, x = p[0] + nx * s * off, z = p[1] + nz * s * off;
            const pole = { x, y: city ? yb + KERB : groundAt(x, z), z, yaw: Math.atan2(tx, tz), isl: r.island, prev: prevPole, city };
            D.poles.push(pole); prevPole = pole;
            nextPole = along + (city ? 34 + R() * 8 : 42 + R() * 10);
          }
        }
        if (!city) continue;
        // sidewalk strips on both sides
        for (const s of [-1, 1]) {
          for (let i = 0; i < rn.length - 1; i++) {
            const a = rn[i], b = rn[i + 1];
            const ramp = (j) => sstep(2.6, 4.2, j); // corners: kerb ramps down to the crossing
            const ya = groundAt(a[0], a[1]) + 0.09, yb2 = groundAt(b[0], b[1]) + 0.09;
            const ta = ya + 0.03 + (KERB - 0.03) * ramp(a[2]), tb = yb2 + 0.03 + (KERB - 0.03) * ramp(b[2]);
            const P = (pt, off, y) => [pt[0] + pt[6] * s * off, y, pt[1] + pt[7] * s * off];
            const k0a = P(a, hw, ya - 0.02), k0b = P(b, hw, yb2 - 0.02), k1a = P(a, hw, ta), k1b = P(b, hw, tb);
            const c1a = P(a, hw + 0.28, ta), c1b = P(b, hw + 0.28, tb), o1a = P(a, hw + SW, ta), o1b = P(b, hw + SW, tb);
            const o0a = P(a, hw + SW, ta - 0.4), o0b = P(b, hw + SW, tb - 0.4);
            const inN = [-a[6] * s, 0, -a[7] * s], outN = [a[6] * s, 0, a[7] * s], up = [0, 1, 0];
            const la = a[3], lb = b[3];
            const wind = s < 0 ? (A, B2, C, D2) => [A, B2, C, D2] : (A, B2, C, D2) => [A, D2, C, B2];
            quad(kerb, ...wind(k0a, k0b, k1b, k1a), inN, s < 0 ? [la, 0, lb, 0, lb, 0.15, la, 0.15] : [la, 0, la, 0.15, lb, 0.15, lb, 0]);
            quad(kerb, ...wind(k1a, k1b, c1b, c1a), up, s < 0 ? [la, 0.2, lb, 0.2, lb, 0.5, la, 0.5] : [la, 0.2, la, 0.5, lb, 0.5, lb, 0.2]);
            quad(kerb, ...wind(o1a, o1b, o0b, o0a), outN, s < 0 ? [la, 0, lb, 0, lb, 0.4, la, 0.4] : [la, 0, la, 0.4, lb, 0.4, lb, 0]);
            const t4 = wind(c1a, c1b, o1b, o1a);
            quad(top, ...t4, up, [].concat(...t4.map(v => [v[0] / 2.2, v[2] / 2.2])));
            // weeds in the joints between kerb and pavers, and along the building line
            if (gfx >= 1 && R() < 0.22) {
              const off = R() < 0.5 ? hw + 0.3 : hw + SW - 0.15, f = R();
              D.weeds.push([lerp(a[0], b[0], f) + a[6] * s * off, lerp(ta, tb, f), lerp(a[1], b[1], f) + a[7] * s * off, 0.35 + R() * 0.5]);
            }
          }
        }
      }
    });
    const paveT = pbrSet('worn_patterned_pavers'), conc = pbrSet('dirty_concrete');
    const topMat = new THREE.MeshStandardMaterial({ map: paveT.map, normalMap: paveT.normalMap, roughnessMap: paveT.roughnessMap, roughness: 1, color: 0xd8d2c8 });
    topMat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( dot( diffuseColor.rgb, vec3( 0.333 ) ) ), 0.5 ) * 1.1;'); };
    topMat.customProgramCacheKey = () => 'isPave1';
    const kerbMat = new THREE.MeshStandardMaterial({ map: conc.map, normalMap: conc.normalMap, roughness: 0.85, color: 0xcfcac0 });
    if (top.pos.length) {
      const m = new THREE.Mesh(geoOf(top.pos, top.idx, { uv: [top.uv, 2] }), topMat); m.receiveShadow = true; m.name = 'isSidewalks'; scene.add(m);
      const k = new THREE.Mesh(geoOf(kerb.pos, kerb.idx, { uv: [kerb.uv, 2], normal: [kerb.nor, 3] }), kerbMat); k.receiveShadow = true; k.name = 'isKerbs'; scene.add(k);
    }
    buildLamps(scene, gfx, D.lamps);
    buildPoles(scene, gfx, D.poles);
  }

  // street lamp: steel pole with an arm over the road (+z local) and a sodium head
  function lampGeos() {
    const parts = [];
    const pole = new THREE.CylinderGeometry(0.07, 0.11, 8, 6, 1, true); pole.translate(0, 4, 0); parts.push([pole, [0.36, 0.37, 0.36]]);
    const base = new THREE.CylinderGeometry(0.16, 0.18, 0.6, 6, 1, true); base.translate(0, 0.3, 0); parts.push([base, [0.3, 0.31, 0.3]]);
    const arm = new THREE.CylinderGeometry(0.045, 0.05, 2.2, 4, 1, true); arm.rotateX(Math.PI / 2 - 0.18); arm.translate(0, 8.1, 1.05); parts.push([arm, [0.36, 0.37, 0.36]]);
    const hood = new THREE.BoxGeometry(0.34, 0.14, 0.75); hood.translate(0, 8.25, 2.15); parts.push([hood, [0.28, 0.29, 0.28]]);
    const head = new THREE.BoxGeometry(0.26, 0.05, 0.6); head.translate(0, 8.16, 2.15);
    return { body: mergeColored(parts), head };
  }
  function instanced(geo, mat, list, mk, name) {
    const im = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    list.forEach((t, i) => { const r = mk ? mk(t) : t; im.setMatrixAt(i, m.compose(p.set(r.x, r.y, r.z), q.setFromAxisAngle(up, r.yaw || 0), s.setScalar(r.s || 1))); });
    im.count = list.length; im.name = name; im.computeBoundingSphere();
    return im;
  }
  function buildLamps(scene, gfx, lamps) {
    if (!lamps.length) return;
    const G = lampGeos();
    const body = instanced(G.body, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.5 }), lamps, null, 'isLamps');
    body.castShadow = gfx >= 1; body.receiveShadow = true;
    const headMat = new THREE.MeshStandardMaterial({ color: 0x2a2620, emissive: 0xffb45a, emissiveIntensity: 0, roughness: 0.3 });
    headMat.userData.noFX = true;
    const head = instanced(G.head, headMat, lamps, null, 'isLampHeads');
    // night: warm light pools on the road (additive decals) instead of hundreds of real lights
    const pc = canvasTex(64, 64, (g) => {
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,190,110,0.9)'); gr.addColorStop(0.5, 'rgba(255,160,80,0.35)'); gr.addColorStop(1, 'rgba(255,140,60,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    });
    const pg = new THREE.PlaneGeometry(13, 13); pg.rotateX(-Math.PI / 2); pg.translate(0, 0.25, 2.4);
    const poolMat = new THREE.MeshBasicMaterial({ map: pc, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    poolMat.userData.noFX = true;
    const pools = instanced(pg, poolMat, lamps, (t) => ({ x: t.x, y: t.y - KERB, z: t.z, yaw: t.yaw }), 'isLampPools');
    pools.renderOrder = 3; pools.visible = false;
    scene.add(body, head, pools);
    W.lampHead = headMat; W.lampPools = pools;
    // [render] lamp heads for the volumetric light cones at night (VG.Render picks the nearest few)
    if (VG.Render && VG.Render.setLamps) VG.Render.setLamps(lamps.map(t => [t.x + Math.sin(t.yaw || 0) * 2.15, t.y + 8.1, t.z + Math.cos(t.yaw || 0) * 2.15]), () => headMat.emissiveIntensity > 0.05, scene);
  }
  // concrete power pole (tapered, crossarm, insulators) with sagging wires and fat telecom bundles to the previous pole
  function poleGeo() {
    const parts = [];
    const pole = new THREE.CylinderGeometry(0.1, 0.17, 9.5, 4, 1); pole.rotateY(Math.PI / 4); pole.translate(0, 4.75, 0); parts.push([pole, [0.6, 0.58, 0.54]]);
    const arm = new THREE.BoxGeometry(2.4, 0.12, 0.12); arm.translate(0, 8.9, 0); parts.push([arm, [0.42, 0.4, 0.37]]);
    for (const x of [-1.05, 0, 1.05]) { const ins = new THREE.BoxGeometry(0.1, 0.22, 0.1); ins.translate(x, 9.07, 0); parts.push([ins, [0.85, 0.85, 0.82]]); }
    const box = new THREE.BoxGeometry(0.4, 0.55, 0.25); box.translate(0, 5.6, 0.2); parts.push([box, [0.32, 0.34, 0.3]]);
    const br = new THREE.BoxGeometry(0.9, 0.08, 0.08); br.translate(0, 7.1, 0); parts.push([br, [0.4, 0.38, 0.35]]);
    return mergeColored(parts);
  }
  function buildPoles(scene, gfx, poles) {
    if (!poles.length) return;
    const im = instanced(poleGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), poles, null, 'isPoles');
    im.castShadow = gfx >= 1; im.receiveShadow = true;
    scene.add(im);
    // cables: crossed thin ribbons along a sag curve, all in one mesh
    const pos = [], idx = [], R = rng(91);
    const wire = (a, b, sag, w, segs) => {
      const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz) || 1, px = -dz / L * w, pz = dx / L * w;
      for (const [ox, oy, oz] of [[px, 0, pz], [0, w, 0]]) {
        const o = pos.length / 3;
        for (let i = 0; i <= segs; i++) {
          const t = i / segs, x = a[0] + dx * t, y = a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), z = a[2] + dz * t;
          pos.push(x - ox, y - oy, z - oz, x + ox, y + oy, z + oz);
        }
        for (let i = 0; i < segs; i++) { const k = o + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
      }
    };
    const segs = gfx >= 2 ? 6 : 4;
    for (const p of poles) {
      const q = p.prev; if (!q) continue;
      if (Math.hypot(p.x - q.x, p.z - q.z) > 70) continue;
      const ca = Math.cos(p.yaw), sa = Math.sin(p.yaw), cb = Math.cos(q.yaw), sb = Math.sin(q.yaw);
      for (const x of [-1.05, 0, 1.05]) wire([q.x + cb * x, q.y + 9.15, q.z - sb * x], [p.x + ca * x, p.y + 9.15, p.z - sa * x], 0.5 + R() * 0.3, 0.018, segs);
      const nb = p.city ? 1 + Math.floor(R() * (gfx >= 2 ? 4 : 2)) : 1;
      for (let i = 0; i < nb; i++) {
        const y = 6.6 + R() * 0.9, o = (R() - 0.5) * 0.5;
        wire([q.x + cb * o, q.y + y, q.z - sb * o], [p.x + ca * o, p.y + y, p.z - sa * o], 0.6 + R() * 1.2, 0.03 + R() * 0.03, segs);
      }
    }
    if (!pos.length) return;
    const g = geoOf(pos, idx, {}); g.computeVertexNormals();
    const cm = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.6, side: THREE.DoubleSide }));
    cm.name = 'isCables';
    scene.add(cm);
  }
  function buildRoads(scene) {
    const mat = roadMaterial(), jdOf = {};
    W.roads = [];
    for (const isl of ISLANDS) jdOf[isl.id] = junctionIndex(isl.id);
    for (const isl of ISLANDS) { // one mesh per island: hidden with the island's terrain when far away
      const B = { pos: [], uv: [], rd: [], idx: [] };
      ROADS.forEach((r, ri) => { if (r.island === isl.id) roadRibbon(densify(r.pts, r.island === 'city' ? 2 : 4), r.width, 0.09, (x, z) => jdOf[isl.id](ri, x, z), B); });
      if (!B.pos.length) continue;
      const m = new THREE.Mesh(geoOf(B.pos, B.idx, { uv: [B.uv, 2], aRoad: [B.rd, 4] }), mat); m.receiveShadow = true; m.name = 'isRoads-' + isl.id;
      scene.add(m);
      W.roads.push({ mesh: m, isl });
    }
    buildStreets(scene, W.gfx, jdOf);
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
  // ---------- vegetation: coconut palms, tropical trees, shrubs (alpha cards, instanced, wind sway) ----------
  // one atlas: [0, .5) leaf clusters, [.5, .75) palm frond, [.75, 1) bark
  let vegTex = null;
  function getVegTex() {
    if (vegTex) return vegTex;
    vegTex = canvasTex(512, 256, (g, r) => {
      g.clearRect(0, 0, 512, 256);
      // leaves: overlapping pointed ovals, dark inside, lit at the rim
      for (let i = 0; i < 520; i++) {
        const x = 14 + r() * 228, y = 14 + r() * 228, l = 9 + r() * 12, a = r() * 6.28, v = r();
        const cx = x - 128, cy = y - 128; if (cx * cx + cy * cy > 118 * 118 * (0.7 + 0.3 * r())) continue;
        const k = 0.75 + 0.5 * v;
        g.fillStyle = `rgb(${(48 + 40 * v) * k | 0},${(82 + 60 * v) * k | 0},${(30 + 22 * v) * k | 0})`;
        g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * 0.42, l, 0); g.quadraticCurveTo(0, l * 0.42, -l, 0); g.fill();
        g.strokeStyle = 'rgba(20,35,10,0.5)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke(); g.restore();
      }
      // frond: a rib with leaflets angled toward the tip
      g.save(); g.translate(256, 0);
      for (let y = 6; y < 252; y += 3.2) {
        const t = y / 256, len = 58 * Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.05)) * (0.85 + 0.3 * r()), v = 0.75 + 0.35 * r();
        g.strokeStyle = `rgb(${62 * v | 0},${104 * v | 0},${34 * v | 0})`; g.lineWidth = 2.2 * (1 - t * 0.5);
        for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64, y); g.quadraticCurveTo(64 + s * len * 0.5, y - 4, 64 + s * len, y - 14 - r() * 6); g.stroke(); }
      }
      g.strokeStyle = '#8a8450'; g.lineWidth = 3; g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 256); g.stroke();
      g.restore();
      // bark: ringed grey-brown
      g.fillStyle = '#6a5f52'; g.fillRect(384, 0, 128, 256);
      for (let y = 0; y < 256; y += 5 + r() * 4) { const v = 70 + r() * 40 | 0; g.fillStyle = `rgb(${v},${v - 8},${v - 18})`; g.fillRect(384, y, 128, 1.5 + r() * 2); }
      for (let i = 0; i < 300; i++) { const v = 60 + r() * 50 | 0; g.fillStyle = `rgba(${v},${v - 6},${v - 14},0.6)`; g.fillRect(384 + r() * 128, r() * 256, 1 + r() * 3, 2 + r() * 8); }
    });
    vegTex.wrapS = vegTex.wrapT = THREE.ClampToEdgeWrapping;
    return vegTex;
  }
  // geometry builder with uv + per-vertex colour + custom normals
  function VegB() { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.idx = []; }
  VegB.prototype.v = function (p, n, u, c) { this.pos.push(p[0], p[1], p[2]); this.nor.push(n[0], n[1], n[2]); this.uv.push(u[0], u[1]); this.col.push(c[0], c[1], c[2]); return this.pos.length / 3 - 1; };
  VegB.prototype.geo = function () {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx); g.computeBoundingSphere();
    return g;
  };
  // tube along a polyline (bark)
  function vegTube(B, pts, rads, sides, col) {
    const base = B.pos.length / 3;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[Math.min(pts.length - 1, i + 1)], o = pts[Math.max(0, i - 1)];
      const t = new THREE.Vector3(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize();
      const a = new THREE.Vector3(1, 0, 0).cross(t).normalize(), b = t.clone().cross(a);
      for (let k = 0; k <= sides; k++) {
        const ang = k / sides * Math.PI * 2, c = Math.cos(ang), s = Math.sin(ang);
        const n = [a.x * c + b.x * s, a.y * c + b.y * s, a.z * c + b.z * s];
        B.v([p[0] + n[0] * rads[i], p[1] + n[1] * rads[i], p[2] + n[2] * rads[i]], n, [0.76 + 0.23 * k / sides, (i / (pts.length - 1)) * 0.98 + 0.01], col);
      }
    }
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < sides; k++) {
      const a = base + i * (sides + 1) + k, b = a + sides + 1;
      B.idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  function palmGeo(seed, gfx) {
    const B = new VegB(), R = rng(seed), H = 9;
    const segs = gfx >= 1 ? 8 : 5, pts = [], rads = [];
    const lean = 0.08 + R() * 0.1;
    for (let i = 0; i <= segs; i++) { const t = i / segs; pts.push([lean * H * t * t * 1.4, H * t, 0]); rads.push(0.21 - 0.07 * t + (i === 0 ? 0.08 : 0)); }
    vegTube(B, pts, rads, gfx >= 1 ? 6 : 4, [0.95, 0.92, 0.88]);
    const top = pts[segs], nf = gfx >= 2 ? 13 : gfx >= 1 ? 11 : 8, fs = gfx >= 1 ? 5 : 3;
    for (let f = 0; f < nf; f++) {
      const yaw = f / nf * Math.PI * 2 + R() * 0.3, up = f % 3 === 0 ? 0.55 : -0.05 + R() * 0.35, L = 3.6 + R() * 1.3, wd = 1.5;
      const dx = Math.cos(yaw), dz = Math.sin(yaw), base = B.pos.length / 3, tint = 0.85 + R() * 0.3;
      const c = [tint, tint * (0.95 + R() * 0.1), tint * 0.9];
      for (let i = 0; i <= fs; i++) {
        const t = i / fs, along = L * t, droop = t * t * (1.6 + R() * 0.3) - up * t * 1.6;
        const cx = top[0] + dx * along * Math.cos(up * 0.6), cy = top[1] + 0.1 - droop, cz = top[2] + dz * along * Math.cos(up * 0.6);
        const w = wd * 0.5 * (0.4 + 0.6 * Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.1)));
        const px = -dz * w, pz = dx * w, fold = w * 0.35; // V fold along the rib
        const n = [dx * 0.2, 1, dz * 0.2];
        B.v([cx - px, cy - fold, cz - pz], n, [0.5, 1 - t], c); B.v([cx + px, cy - fold, cz + pz], n, [0.75, 1 - t], c);
      }
      for (let i = 0; i < fs; i++) { const a = base + i * 2; B.idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    // coconuts: tiny dark cluster under the crown
    return B.geo();
  }
  // leaf cards around blobs; normals point out of the crown so it shades like a soft volume
  function cardCrown(B, cx, cy, cz, rx, ry, n, size, R, tint) {
    for (let i = 0; i < n; i++) {
      const u = R() * 2 - 1, th = R() * Math.PI * 2, rr = Math.sqrt(1 - u * u) * (0.55 + 0.45 * R());
      const ox = Math.cos(th) * rr * rx, oy = u * ry * 0.8, oz = Math.sin(th) * rr * rx;
      const px = cx + ox, py = cy + oy, pz = cz + oz, s = size * (0.75 + 0.5 * R());
      const yaw = R() * Math.PI, tilt = (R() - 0.5) * 1.2;
      const ax = [Math.cos(yaw) * s, Math.sin(tilt) * s * 0.4, Math.sin(yaw) * s], ay = [-Math.sin(yaw) * Math.sin(tilt) * s * 0.5, Math.cos(tilt) * s, Math.cos(yaw) * Math.sin(tilt) * s * 0.5];
      const nl = Math.hypot(ox, oy + ry * 0.3, oz) || 1, nn = [ox / nl, (oy + ry * 0.3) / nl, oz / nl];
      const k = (0.8 + 0.4 * R()) * (0.8 + 0.25 * (u + 1)), c = [tint[0] * k, tint[1] * k, tint[2] * k];
      const u0 = R() < 0.5 ? 0 : 0.25, v0 = R() < 0.5 ? 0 : 0.5, base = B.pos.length / 3;
      // quarter of the leaf atlas each, so cards differ
      B.v([px - ax[0] - ay[0], py - ax[1] - ay[1], pz - ax[2] - ay[2]], nn, [u0, v0], c);
      B.v([px + ax[0] - ay[0], py + ax[1] - ay[1], pz + ax[2] - ay[2]], nn, [u0 + 0.25, v0], c);
      B.v([px + ax[0] + ay[0], py + ax[1] + ay[1], pz + ax[2] + ay[2]], nn, [u0 + 0.25, v0 + 0.5], c);
      B.v([px - ax[0] + ay[0], py - ax[1] + ay[1], pz - ax[2] + ay[2]], nn, [u0, v0 + 0.5], c);
      B.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  function broadGeo(seed, gfx) {
    const B = new VegB(), R = rng(seed);
    const H = 4.2 + R() * 1.5, bend = (R() - 0.5) * 0.8;
    vegTube(B, [[0, 0, 0], [bend * 0.3, H * 0.5, 0], [bend, H, 0.2]], [0.3, 0.22, 0.16], gfx >= 1 ? 6 : 4, [0.85, 0.8, 0.75]);
    const blobs = gfx >= 1 ? 4 : 2, cards = gfx >= 2 ? 11 : gfx >= 1 ? 8 : 6;
    for (let b = 0; b < blobs; b++) {
      const a = b / blobs * Math.PI * 2 + R(), d = b === 0 ? 0 : 1.6 + R() * 0.8;
      const cx = bend + Math.cos(a) * d, cz = 0.2 + Math.sin(a) * d, cy = H + 1.1 + (b === 0 ? 1.2 : R() * 0.8);
      if (b) vegTube(B, [[bend, H - 0.4, 0.2], [cx * 0.8, cy - 1.0, cz * 0.8]], [0.12, 0.06], 4, [0.85, 0.8, 0.75]);
      cardCrown(B, cx, cy, cz, 2.2, 1.7, cards, 1.45, R, [0.85, 0.95, 0.8]);
    }
    return B.geo();
  }
  function shrubGeo(seed) {
    const B = new VegB(), R = rng(seed);
    cardCrown(B, 0, 0.55, 0, 0.9, 0.6, 7, 0.75, R, [0.95, 1, 0.85]);
    return B.geo();
  }
  const windU = { uVegT: { value: 0 }, uVegW: { value: 1 } };
  function vegMaterial(name) {
    const m = new THREE.MeshStandardMaterial({ map: getVegTex(), vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.78 });
    m.userData.sss = 'leaf'; // [render] VG.MatFX: light through the leaves
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, windU);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uVegT, uVegW;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        { // leaf flutter (props.js adds the whole-tree sway to the materials in world.trees)
          vec3 ip = vec3( 0.0 );
          #ifdef USE_INSTANCING
          ip = instanceMatrix[3].xyz;
          #endif
          float hgt = max( position.y - 0.6, 0.0 ), ph = uVegT * 1.3 + ip.x * 0.071 + ip.z * 0.053;
          float leaf = step( 0.001, 0.76 - uv.x ) * min( hgt, 6.0 ) * 0.01 * uVegW;
          transformed += vec3( sin( ph * 4.1 + position.z * 2.0 ), sin( ph * 3.3 + position.x * 2.0 ) * 0.6, cos( ph * 3.7 + position.y ) ) * leaf;
        }`);
    };
    m.customProgramCacheKey = () => 'isVeg1';
    m.name = name;
    return m;
  }
  function roadCells() {
    const s = new Set();
    for (const r of ROADS) for (const [x, z] of densify(r.pts, 4)) {
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) s.add((Math.floor(x / 10) + a) * 100000 + Math.floor(z / 10) + b);
    }
    return s;
  }
  // fine road mask (4 m cells) for grass and shrubs: the carriageway, sidewalks and a verge
  let fineRoad = null;
  function nearRoad(x, z) {
    if (!fineRoad) {
      fineRoad = new Set();
      for (const r of ROADS) {
        const m = r.width / 2 + (r.island === 'city' ? SW + 1 : 1.5);
        for (const [px, pz] of densify(r.pts, 2)) for (let a = Math.floor((px - m) / 4); a <= Math.floor((px + m) / 4); a++) for (let b = Math.floor((pz - m) / 4); b <= Math.floor((pz + m) / 4); b++) fineRoad.add(a * 100000 + b);
      }
    }
    return fineRoad.has(Math.floor(x / 4) * 100000 + Math.floor(z / 4));
  }
  // deterministic tree list (also used by tests): [{x, y, z, type, s, rot, island}]
  function treePlan(maxPer) {
    const out = [], cells = roadCells();
    for (const isl of ISLANDS) {
      const r = rng(isl.seed * 7 + 3), list = [];
      const step = isl.profile === 'hills' ? 9 : 14;
      for (let gx = -isl.R * 1.2; gx < isl.R * 1.2; gx += step) for (let gz = -isl.R * 1.2; gz < isl.R * 1.2; gz += step) {
        const x = isl.x + gx + (r() - 0.5) * step, z = isl.z + gz + (r() - 0.5) * step, roll = r();
        const h = heightAt(x, z);
        if (h < 0.6 || deckAt(x, z) !== null || cells.has(Math.floor(x / 10) * 100000 + Math.floor(z / 10))) continue;
        const s = 1 - Math.hypot(x - isl.x, z - isl.z) / shapeR(isl, Math.atan2(z - isl.z, x - isl.x));
        let paved = false; for (const pd of isl.pads) if (pd.paint && padWeight(pd, x, z) > 0.3) paved = true;
        if (paved) continue;
        let type = null;
        if (isl.profile === 'hills') { if (roll < (s < 0.08 ? 0.55 : 0.88)) type = s < 0.12 || roll < 0.12 ? 'palm' : 'broad'; }
        else if (s < 0.2) { if (roll < (isl.kind === 'beach' || isl.kind === 'village' ? 0.6 : 0.3)) type = 'palm'; }
        else if (roll < (isl.kind === 'airport' || isl.kind === 'army' ? 0.06 : 0.3)) type = roll < 0.12 ? 'palm' : 'broad';
        if (!type) continue;
        list.push({ x, y: h, z, type, s: 0.8 + r() * 0.5, rot: r() * 6.283, island: isl.id });
      }
      out.push(...(list.length > maxPer ? list.filter((_, i) => (i * maxPer) % list.length < maxPer) : list));
    }
    return out;
  }
  I.treePlan = treePlan;
  function shrubPlan(maxPer) {
    const out = [];
    for (const isl of ISLANDS) {
      const r = rng(isl.seed * 13 + 5), list = [], step = isl.profile === 'hills' ? 7 : 9;
      for (let gx = -isl.R * 1.15; gx < isl.R * 1.15; gx += step) for (let gz = -isl.R * 1.15; gz < isl.R * 1.15; gz += step) {
        const x = isl.x + gx + (r() - 0.5) * step, z = isl.z + gz + (r() - 0.5) * step, roll = r(), sc = r(), rot = r();
        if (roll > (isl.profile === 'hills' ? 0.7 : 0.33)) continue;
        const h = heightAt(x, z);
        if (h < 1.9 || deckAt(x, z) !== null || nearRoad(x, z)) continue;
        const L = groundLayers(x, z, h, tmpL);
        if (L.pave > 0.25 || L.sand > 0.55 && roll > 0.08) continue;
        list.push({ x, y: h, z, type: 'shrub', s: 0.7 + sc * 1.1, rot: rot * 6.283, island: isl.id });
      }
      out.push(...(list.length > maxPer ? list.filter((_, i) => (i * maxPer) % list.length < maxPer) : list));
    }
    return out;
  }
  // instances are bucketed into 400 m cells so frustum culling and the shadow camera skip what is off screen
  function buildTrees(scene, gfx) {
    const plan = treePlan([400, 900, 1500, 2000][gfx] || 900);
    if (gfx >= 1) plan.push(...shrubPlan([250, 900, 1500, 2000][gfx]));
    const V = 2, geos = { palm: [], broad: [], shrub: [] }, lo = { palm: [], broad: [], shrub: [] };
    for (let v = 0; v < V; v++) {
      geos.palm.push(palmGeo(11 + v * 7, gfx)); geos.broad.push(broadGeo(5 + v * 13, gfx)); geos.shrub.push(shrubGeo(3 + v * 5));
      lo.palm.push(gfx ? palmGeo(11 + v * 7, 0) : geos.palm[v]); lo.broad.push(gfx ? broadGeo(5 + v * 13, 0) : geos.broad[v]);
    }
    const mat = vegMaterial('isVeg');
    // [perf] Low / Phone: 600 m cells (about half the draw calls; a few more off-screen low-poly trees, cheap)
    const groups = [], cells = new Map(), TC = gfx === 0 ? 600 : 400;
    plan.forEach((t, i) => {
      const k = t.type + (i % V) + '|' + Math.floor(t.x / TC) + ',' + Math.floor(t.z / TC);
      let c = cells.get(k); if (!c) cells.set(k, c = { type: t.type, v: i % V, list: [] }); c.list.push(t);
    });
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (const [k, c] of cells) {
      const im = new THREE.InstancedMesh(geos[c.type][c.v], mat, c.list.length);
      c.list.forEach((t, i) => im.setMatrixAt(i, m.compose(p.set(t.x, t.y - 0.15, t.z), q.setFromAxisAngle(up, t.rot), s.set(t.s, t.s * (0.9 + (i % 5) * 0.05), t.s))));
      im.castShadow = gfx >= 1 && c.type !== 'shrub' || gfx >= 2; im.receiveShadow = gfx >= 2; im.name = 'isTrees-' + k;
      im.computeBoundingSphere();
      scene.add(im);
      const cx = c.list.reduce((a, t) => a + t.x, 0) / c.list.length, cz = c.list.reduce((a, t) => a + t.z, 0) / c.list.length;
      groups.push({ mesh: im, list: c.list, type: c.type, isl: { x: cx, z: cz, R: TC * 0.825 }, hi: geos[c.type][c.v], lo: lo[c.type][c.v] });
      if (c.type !== 'shrub') for (const t of c.list) P.add({ x0: t.x - 0.3, x1: t.x + 0.3, z0: t.z - 0.3, z1: t.z + 0.3, y0: t.y - 1, y1: t.y + 5 * t.s, mat: 'wood', tree: true });
    }
    return groups;
  }

  // ---------- grass tufts around the camera and weeds along the kerbs ----------
  let tuftTex = null;
  function getTuftTex() {
    if (tuftTex) return tuftTex;
    tuftTex = canvasTex(128, 128, (g, r) => {
      g.clearRect(0, 0, 128, 128); g.lineCap = 'round';
      for (let i = 0; i < 70; i++) {
        const x = 8 + r() * 112, h = 50 + r() * 74, bend = (r() - 0.5) * 40, v = 0.7 + r() * 0.5;
        g.strokeStyle = `rgb(${150 * v | 0},${170 * v | 0},${100 * v | 0})`; g.lineWidth = 1.5 + r() * 2;
        g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x + bend * 0.3, 128 - h * 0.6, x + bend, 128 - h); g.stroke();
      }
    });
    tuftTex.wrapS = tuftTex.wrapT = THREE.ClampToEdgeWrapping;
    return tuftTex;
  }
  function tuftGeo() {
    const B = new VegB();
    for (let k = 0; k < 3; k++) {
      const a = k / 3 * Math.PI, dx = Math.cos(a) * 0.3, dz = Math.sin(a) * 0.3, base = B.pos.length / 3, n = [0, 1, 0], c = [1, 1, 1];
      B.v([-dx, 0, -dz], n, [0, 0], c); B.v([dx, 0, dz], n, [1, 0], c); B.v([dx, 0.42, dz], n, [1, 1], c); B.v([-dx, 0.42, -dz], n, [0, 1], c);
      B.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    return B.geo();
  }
  function tuftMaterial() {
    const m = new THREE.MeshStandardMaterial({ map: getTuftTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 });
    m.userData.sss = 'leaf'; // [render] VG.MatFX: light through the grass
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, windU);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uVegT, uVegW;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec3 ip = vec3( 0.0 );
          #ifdef USE_INSTANCING
          ip = instanceMatrix[3].xyz;
          #endif
          float ph = uVegT * 2.1 + ip.x * 0.31 + ip.z * 0.23;
          transformed.xz += vec2( sin( ph ), cos( ph * 0.7 ) ) * position.y * 0.16 * uVegW; }`);
    };
    m.customProgramCacheKey = () => 'isTuft1';
    return m;
  }
  const TILE = 14;
  function buildGrass(scene, gfx) {
    if (gfx < 1) return null;
    const half = gfx >= 2 ? 3 : 2, per = gfx >= 2 ? 110 : 60, nt = (half * 2 + 1) * (half * 2 + 1);
    const im = new THREE.InstancedMesh(tuftGeo(), tuftMaterial(), nt * per);
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    im.setColorAt(0, new THREE.Color(1, 1, 1));
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < nt * per; i++) im.setMatrixAt(i, zero);
    im.frustumCulled = false; im.receiveShadow = true; im.name = 'isGrass';
    scene.add(im);
    return { im, half, per, slots: new Array(nt).fill(null), zero };
  }
  const gm = new THREE.Matrix4(), gq = new THREE.Quaternion(), gs = new THREE.Vector3(), gp = new THREE.Vector3(), gup = new THREE.Vector3(0, 1, 0), gc = new THREE.Color();
  function fillTile(Gs, slot, tx, tz) {
    const r = rng((tx * 7919) ^ (tz * 104729) ^ 0x5bd1), base = slot * Gs.per;
    let n = 0;
    for (let i = 0; i < Gs.per; i++) {
      const x = (tx + r()) * TILE, z = (tz + r()) * TILE, sc = 0.7 + r() * 0.8, rot = r() * 6.28, keep = r();
      const h = heightAt(x, z);
      let ok = h > 2.3 && deckAt(x, z) === null && !nearRoad(x, z);
      if (ok) { const L = groundLayers(x, z, h, tmpL); ok = L.pave < 0.25 && L.sand < 0.35 && keep > L.mud * 1.1; if (ok) tintAt(x, z, L.lush, tmpT); }
      if (!ok) continue;
      Gs.im.setMatrixAt(base + n, gm.compose(gp.set(x, h - 0.04, z), gq.setFromAxisAngle(gup, rot), gs.set(sc, sc * (0.8 + keep * 0.6), sc)));
      Gs.im.setColorAt(base + n, gc.setRGB(tmpT[0] * 3.4, tmpT[1] * 3.4, tmpT[2] * 3.4));
      n++;
    }
    for (; n < Gs.per; n++) Gs.im.setMatrixAt(base + n, Gs.zero);
  }
  function updateGrass(Gs, cam) {
    if (!Gs) return;
    const cx = Math.floor(cam.x / TILE), cz = Math.floor(cam.z / TILE), want = new Set();
    for (let a = -Gs.half; a <= Gs.half; a++) for (let b = -Gs.half; b <= Gs.half; b++) want.add((cx + a) + ',' + (cz + b));
    const have = new Set();
    Gs.slots.forEach((k, i) => { if (k && want.has(k)) have.add(k); else Gs.slots[i] = null; });
    let done = 0;
    for (const k of want) {
      if (have.has(k)) continue;
      if (done >= 2) break;
      const slot = Gs.slots.indexOf(null), [tx, tz] = k.split(',').map(Number);
      fillTile(Gs, slot, tx, tz); Gs.slots[slot] = k; done++;
    }
    if (done) { Gs.im.instanceMatrix.needsUpdate = true; if (Gs.im.instanceColor) Gs.im.instanceColor.needsUpdate = true; }
  }
  function buildWeeds(scene, gfx) {
    const list = W.dress ? W.dress.weeds : [];
    if (gfx < 1 || !list.length) return;
    const im = new THREE.InstancedMesh(tuftGeo(), tuftMaterial(), list.length), R = rng(3);
    list.forEach(([x, y, z, s], i) => {
      im.setMatrixAt(i, gm.compose(gp.set(x, y - 0.03, z), gq.setFromAxisAngle(gup, R() * 6.28), gs.set(s, s * (0.7 + R() * 0.7), s)));
      const k = 0.7 + R() * 0.5; im.setColorAt(i, gc.setRGB(0.55 * k, 0.6 * k, 0.28 * k));
    });
    im.computeBoundingSphere(); im.name = 'isWeeds'; im.receiveShadow = true;
    scene.add(im);
  }

  // ---------- interaction prompt (shared by every module) ----------
  // item: {x, y, z, r, label, fn(player), at?() -> [x, y, z], ok?() -> bool, h?}
  I.use = function (item) {
    if (!W) return () => {};
    W.uses.push(item);
    return () => { const i = W ? W.uses.indexOf(item) : -1; if (i >= 0) W.uses.splice(i, 1); };
  };
  // The search walks every prompt in the world (vehicles, doors, shops, activities: hundreds), so it runs at
  // ~15 Hz and on the frame the use key is pressed (the action always uses a fresh result); prompts at a fixed
  // spot are tested by distance before their ok().
  function findUse(G) {
    const p = G.player;
    let best = null, bd = 1e9;
    if (p.alive && !G.driving && !G.cinematic) {
      const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), px = p.pos.x, py = p.pos.y + 1, pz = p.pos.z;
      for (let i = 0; i < W.uses.length; i++) {
        const it = W.uses[i], r = it.r || 2.5;
        let ax, ay, az;
        if (it.at) {
          if (it.ok && !it.ok()) continue;
          const at = it.at(); ax = at[0]; ay = at[1]; az = at[2];
        } else {
          ax = it.x; ay = it.y; az = it.z;
          if (Math.abs(ax - px) > r || Math.abs(az - pz) > r) continue;
          if (it.ok && !it.ok()) continue;
        }
        const dx = ax - px, dz = az - pz, d = Math.sqrt(dx * dx + dz * dz);
        if (d > r || Math.abs(ay - py) > (it.h || 2.4)) continue;
        const facing = d < 1.2 ? 1 : (dx * fx + dz * fz) / d;
        const score = d - facing * 1.5;
        if (facing > -0.2 && score < bd) { bd = score; best = it; }
      }
    }
    return best;
  }
  function updateUse(G) {
    const p = G.player, hint = $('useHint'), btn = $('tUse');
    const press = !!G.input.pressed.KeyE;
    if (press || !(--W.useN > 0)) { W.useN = 4; W.useBest = findUse(G); }
    const best = W.useBest;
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
    if (--W.panelN > 0) return; // 10 Hz: the place name needs islandAt() (terrain of every island) and the zones
    W.panelN = 6;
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
    // hide the gun while swimming; the player's own view-model code shows it again (and keeps it hidden while scoped)
    if (swim) G.vmRoot.visible = false; else if (W.swamLast && G.player && !G.player.scopedNow) G.vmRoot.visible = true;
    W.swamLast = swim;
  }

  // ---------- islands look: clearer air, firmer sun, a filmic grade per time of day ----------
  // the per-weather grade (tone curve, split toning, white balance) lives in render.js: VG.Render.GRADES
  const GRADE = (VG.Render && VG.Render.GRADES) || {};
  const FOG_K = { golden: 0.5, morning: 0.55, noon: 0.75, overcast: 0.85, rain: 0.9, night: 0.8 };
  function islandLight(sky, wx, gfx) {
    const ctx = sky.ctx, scene = W.scene;
    if (!ctx) return;
    const k = FOG_K[wx] || 0.75;
    if (scene.fog && scene.fog.isFogExp2) scene.fog.density *= k;
    if (ctx.fogLin) ctx.fogLin.multiply(new THREE.Color(0.9, 0.94, 1.0)); // less milky, a touch cooler toward the horizon
    const u = ctx.dome && ctx.dome.material.uniforms;
    if (u && u.haze) { u.haze.value *= 0.55; if (u.hazeCol && ctx.fogLin) u.hazeCol.value.copy(ctx.fogLin); }
    if (!(VG.Sky.state && VG.Sky.state.night)) {
      if (ctx.sunBase) ctx.sunBase *= 1.15;
      if (ctx.hemiBase) ctx.hemiBase *= 0.9;
    }
    if (sky.sun && sky.sun.shadow && gfx >= 1) { sky.sun.shadow.bias = -0.0004; sky.sun.shadow.normalBias = 0.03; }
    // Phone / Low have no post grade: the same per-weather split tone goes into the light colours instead (sunlight
    // takes the highlight tint, the sky fill the shadow tint), which costs nothing per pixel
    const g = GRADE[wx], R = VG.Render;
    if (!gfx && g && R && R.gradeTint) {
      const hi = R.gradeTint(g.highlights), sh = R.gradeTint(g.shadows), k = 0.6;
      if (sky.sun) sky.sun.color.multiply(new THREE.Color(1 + (hi[0] - 1) * k, 1 + (hi[1] - 1) * k, 1 + (hi[2] - 1) * k));
      if (ctx.hemi) ctx.hemi.color.multiply(new THREE.Color(1 + (sh[0] - 1) * k, 1 + (sh[1] - 1) * k, 1 + (sh[2] - 1) * k));
    }
  }

  // ---------- matrices: dirty-checked update (CPU) ----------
  // three.js recomputes every object's local and world matrix on every render (the scene's own auto-updated matrix
  // forces the whole tree). Islands holds ~3500 objects and most of them (parked vehicles, props, signs, markers)
  // don't move, so its scene gets a dirty-checked update instead:
  //   1. a flat list of the tree's objects is checked for changed position / rotation / scale; a changed one gets
  //      updateMatrix(), as three.js would. Added objects join the list on the next update; after removals the list
  //      is rebuilt now and then (a removed object left in it is harmless meanwhile);
  //   2. objects whose world matrix needs an update (changed, added, or updateMatrix() called by game code) mark
  //      their ancestors, and a walk that only enters marked branches recomputes them and everything below them;
  //   3. objects with their own updateMatrixWorld (cameras, skinned meshes) get three.js's update for their
  //      subtree every frame.
  // (three.js does all of it for every object every frame; while driving, getWorldPosition() calls even re-flag the
  // scene itself, which forces the whole tree)
  // The results are the same as three.js's (test/islands-cpu-budget.test.js compares every matrix each frame).
  const O3 = THREE.Object3D.prototype, baseUMW = O3.updateMatrixWorld;
  const mxAdded = []; let mxRemoved = 0, mxOverflow = false;
  for (const k of ['add', 'remove', 'clear', 'removeFromParent']) {
    const f = O3[k];
    if (typeof f !== 'function' || f._mx) continue;
    const w = k === 'add'
      ? function () { for (let i = 0; i < arguments.length; i++) if (arguments[i] !== this) mxAdded.push(arguments[i]); if (mxAdded.length > 4000) { mxAdded.length = 0; mxOverflow = true; } return f.apply(this, arguments); }
      : function () { mxRemoved++; return f.apply(this, arguments); };
    w._mx = true; O3[k] = w;
  }
  function mxRec(o) {
    return o._mxr || (o._mxr = { o, p: o.position, q: o.quaternion, k: o.scale, s: new Float64Array(10).fill(NaN), stamp: 0 });
  }
  function mxCollect(st, o) {
    const c = o.children;
    for (let i = 0, n = c.length; i < n; i++) {
      const ch = c[i], r = mxRec(ch);
      // new in the tree, back in it, or under another parent: its world matrix (and its subtree's) is recomputed
      if (r.parent !== o || r.lg !== st.lg - 1) ch.matrixWorldNeedsUpdate = true;
      r.parent = o; r.lg = st.lg;
      if (ch.updateMatrixWorld !== baseUMW) { st.customs.push(ch); continue; } // three.js updates its subtree
      st.recs.push(r);
      mxCollect(st, ch);
    }
  }
  function mxAddTree(st, o) { // o was just added (or moved): it and its subtree join the list, its world is recomputed
    const r = mxRec(o);
    o.matrixWorldNeedsUpdate = true; r.parent = o.parent;
    const custom = o.updateMatrixWorld !== baseUMW;
    if (r.lg !== st.lg) { r.lg = st.lg; (custom ? st.customs : st.recs).push(custom ? o : r); }
    if (custom) return;
    const c = o.children;
    for (let i = 0, n = c.length; i < n; i++) mxAddTree(st, c[i]);
  }
  function mxMark(o, stamp) { // o and its ancestors lie on a branch that needs the walk
    while (o) { const r = o._mxr; if (!r || r.stamp === stamp) return; r.stamp = stamp; o = o.parent; }
  }
  // the flag can come from getWorldPosition() & co. (updateWorldMatrix() recomposes every ancestor, the scene too,
  // which would force the whole tree): with an unchanged transform, recompose and keep the flag only when the
  // world matrix really differs
  const mxTmp = new THREE.Matrix4();
  function mxSameWorld(o) {
    o.updateMatrix();
    if (o.parent === null) mxTmp.copy(o.matrix); else mxTmp.multiplyMatrices(o.parent.matrixWorld, o.matrix);
    const a = mxTmp.elements, b = o.matrixWorld.elements;
    for (let i = 0; i < 16; i++) if (a[i] !== b[i]) return false;
    return true;
  }
  function mxWalk(o, force, stamp) {
    if (force || o.matrixWorldNeedsUpdate) {
      if (o.parent === null) o.matrixWorld.copy(o.matrix); else o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix);
      o.matrixWorldNeedsUpdate = false; force = true;
    }
    const c = o.children;
    for (let i = 0, n = c.length; i < n; i++) {
      const ch = c[i], r = ch._mxr;
      if (ch.updateMatrixWorld !== baseUMW) { if (force || ch.matrixWorldNeedsUpdate) { ch.updateMatrixWorld(true); if (r) r.done = stamp; } continue; }
      if (force || (r && r.stamp === stamp && ch.matrixWorldAutoUpdate === true)) mxWalk(ch, force, stamp);
    }
  }
  function dirtyUpdate(force) { // this = the scene
    const st = this._mx || (this._mx = { recs: [], customs: [], stamp: 0, lg: 0, removed: -1, built: -1e9 });
    const full = !!force;
    if (st.removed === -1 || mxOverflow || (st.removed !== mxRemoved && st.stamp - st.built > 120)) {
      // the first update, or removals since the last list (every ~2 s at most): a new list
      st.removed = mxRemoved; st.built = st.stamp; mxOverflow = false; mxAdded.length = 0;
      st.recs.length = 0; st.customs.length = 0; st.lg++;
      st.recs.push(mxRec(this)); mxCollect(st, this); st.rebuilds = (st.rebuilds || 0) + 1;
    } else if (mxAdded.length) {
      for (let i = 0; i < mxAdded.length; i++) {
        const o = mxAdded[i];
        let top = o; while (top.parent) top = top.parent;
        if (top === this) mxAddTree(st, o); // (added to something not in this scene: joins with its parent later)
      }
      mxAdded.length = 0;
    }
    const stamp = ++st.stamp, recs = st.recs;
    for (let i = 0, n = recs.length; i < n; i++) {
      const r = recs[i], o = r.o;
      if (o.matrixAutoUpdate) {
        const p = r.p, q = r.q, k = r.k, s = r.s;
        if (s[0] !== p.x || s[1] !== p.y || s[2] !== p.z || s[3] !== q._x || s[4] !== q._y || s[5] !== q._z || s[6] !== q._w || s[7] !== k.x || s[8] !== k.y || s[9] !== k.z) {
          s[0] = p.x; s[1] = p.y; s[2] = p.z; s[3] = q._x; s[4] = q._y; s[5] = q._z; s[6] = q._w; s[7] = k.x; s[8] = k.y; s[9] = k.z;
          o.updateMatrix();
        } else if (o.matrixWorldNeedsUpdate && mxSameWorld(o)) o.matrixWorldNeedsUpdate = false;
      }
      if (o.matrixWorldNeedsUpdate) mxMark(o, stamp);
    }
    if (full || recs[0].stamp === stamp) mxWalk(this, full, stamp);
    for (let i = 0, cs = st.customs, n = cs.length; i < n; i++) { const c = cs[i]; if (c._mxr.done !== stamp && c.matrixWorldAutoUpdate === true) c.updateMatrixWorld(c.matrixWorldNeedsUpdate); }
  }
  I.dirtyMatrices = (scene) => { scene.updateMatrixWorld = dirtyUpdate; return scene; };
  I._baseMatrices = baseUMW;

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
    const scene = G.scene = I.dirtyMatrices(new THREE.Scene());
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
    buildWeeds(scene, gfx);
    W.grass = buildGrass(scene, gfx);
    if (sky) VG.safe('islands-light', () => islandLight(sky, wx, gfx));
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
    if (VG.Post && VG.Post.setGrade) VG.Post.setGrade(GRADE[wx] || GRADE.golden || null);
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
        if (o.material) for (const m of [].concat(o.material)) if (!m.userData.isTerrain && !m.userData.keep) m.dispose();
      });
      for (const c of W.chunks) for (const m of c.lod) if (m) m.geometry.dispose();
      for (const t of W.trees || []) { if (t.lo) t.lo.dispose(); if (t.hi) t.hi.dispose(); }
    }
    W = null; I.active = false; I.world = null;
    if (VG.Post && VG.Post.setGrade) VG.Post.setGrade(null);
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
    updateTerrain(cam, 3, 2); // at most ~2 ms of terrain building a frame
    W.sea.update(dt, cam);
    surfU.uT.value = W.t;
    const view = VIEW[W.gfx] || 900;
    for (const t of W.trees) { // far cells: low-detail palms and trees; shrubs only near
      const tdx = t.isl.x - cam.x, tdz = t.isl.z - cam.z, d = Math.sqrt(tdx * tdx + tdz * tdz);
      t.mesh.visible = d < (t.type === 'shrub' ? 480 : t.isl.R * 1.3 + view * 0.8);
      if (t.lo) { const g = d > 400 ? t.lo : t.hi; if (t.mesh.geometry !== g) t.mesh.geometry = g; }
    }
    for (const r of W.roads) r.mesh.visible = Math.hypot(r.isl.x - cam.x, r.isl.z - cam.z) < r.isl.R * 1.1 + view;
    // Low/Medium: the sun's shadow box follows the camera (High/Ultra: render.js does it, texel-snapped)
    if (W.sky && W.sky.sun && W.sky.sun.castShadow && !(VG.Render && VG.Render.preset && VG.Render.preset(W.gfx).shadowFollow)) {
      const s = W.sky.sun, d = W.sky.ctx && W.sky.ctx.sunDir;
      if (d) { s.target.position.set(cam.x, 0, cam.z); s.position.set(cam.x + d.x * 150, d.y * 150, cam.z + d.z * 150); s.target.updateMatrixWorld(); }
    }
    windU.uVegT.value = W.t;
    updateGrass(W.grass, cam);
    const night = !!(VG.Sky && VG.Sky.state && VG.Sky.state.night);
    if (W.lampHead && W.night !== night) { W.night = night; W.lampHead.emissiveIntensity = night ? 7 : 0; W.lampHead.color.setHex(night ? 0xfff0d0 : 0x2a2620); W.lampPools.visible = night; if (W.surfMat) W.surfMat.color.setHex(night ? 0x39424a : 0xf4f6f2); }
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
