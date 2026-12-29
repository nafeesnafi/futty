// Islands fun (task 11): activities on the empty land of every island. Each is started with the use key (F) at
// its sign, has a start and a finish, a timer or a score, pays taka (VG.Islands.Econ) and XP
// (VG.Islands.Missions.award) and keeps a best score in localStorage 'fsg.vanguard.islands.fun'.
//
//   city     Boishakhi Mela: nagordola (ferris wheel, catch the sky lanterns), chorki (carousel, grab the ring),
//            bonduk khela (shooting gallery)
//   airport  Megh stunt park (ramps, a table-top, a hoop; airtime score in a 4x4) and the CNG race track (3 laps
//            against three CNGs)
//   beach    Fanush hot-air balloon (burner up, vent down, steer through rings over the islands), Baatighar
//            lighthouse (climb race up the outside ladder), picnic with a kite (ghuri) fight
//   jungle   hilltop zipline and rope lift, Jhorna waterfall trail run to the viewpoint, picnic and kite fight
//   village  Futty football ground (penalty shootout), a fishing ghat
//   port     fishing ghat, picnic and kite fight
//   army     Durjoy jump tower (skydive, land on the target), sniper challenge (steel plates at 120-330 m)
//   all      24 golden mangoes hidden in the empty corners
//
// Public: VG.Fun (= VG.Islands.Fun)
//   SITES [{id, kind, island, x, z, yaw, r, name, bn}], ACTS [{id, site, kind, x, z, name, bn, fee}], MANGOES [[x, z]],
//   landmarks (map icons), rampAt(x, z) -> deck height or -Infinity, ZIP {a, b, ...}, cableY(t),
//   penalty(aimX, aimY, power, guess) -> {res, x, y, t}, stuntScore(air, height, hoop, landSpeed),
//   kartPrize(place), chuteScore(dist), fishOf(r, dist), best(id), setBest(id, v, lower), loadSave/serialize
// Runtime (Islands hook 'fun'): sites (one group each, at most 8 draw calls, hidden beyond the view distance),
//   use prompts, the activity runner (a G.driving stand-in for rides), overlays, map icons.
//   VG.Fun.stats() -> {sites: {id: visible meshes}}, VG.Fun.playtest(act, phase) for screenshots / checks.
(function (root) {
  const VG = root.VG = root.VG || {};
  const I = VG.Islands;
  if (!I || !I.heightAt) return;
  I.hooks = I.hooks || [];
  const F = VG.Fun = I.Fun = VG.Fun || {};
  const PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
  F.SAVE = 'fsg.vanguard.islands.fun';

  // =====================================================================================================
  // sites (constant table; test/islands-fun.test.js checks every footprint against roads, buildings, dressing,
  // the Mustafa sites, economy stalls, mission givers, pads, bridges and the runway)
  // =====================================================================================================
  const SITES = [
    { id: 'mela', kind: 'mela', island: 'city', x: -662, z: 300, yaw: PI / 2, r: 44, name: 'Boishakhi Mela', bn: 'বৈশাখী মেলা' },
    { id: 'stunt', kind: 'stunt', island: 'airport', x: -1570, z: 291, yaw: 0, r: 70, name: 'Megh Stunt Park', bn: 'মেঘ স্টান্ট পার্ক' },
    { id: 'kart', kind: 'kart', island: 'airport', x: -1780, z: 160, yaw: PI / 2, r: 95, name: 'CNG Race Track', bn: 'সিএনজি রেস ট্র্যাক' },
    { id: 'balloon', kind: 'balloon', island: 'beach', x: -10, z: 1300, yaw: 0, r: 22, name: 'Fanush Balloon Field', bn: 'ফানুস বেলুন মাঠ' },
    { id: 'light', kind: 'light', island: 'beach', x: -150, z: 1655, yaw: 0, r: 10, name: 'Baatighar Lighthouse', bn: 'বাতিঘর' },
    { id: 'picnic-beach', kind: 'picnic', island: 'beach', x: 290, z: 1100, yaw: 0, r: 14, name: 'Jhau Bon picnic spot', bn: 'ঝাউবন পিকনিক স্পট' },
    { id: 'zip', kind: 'zip', island: 'jungle', x: 1460, z: -1560, yaw: 0, r: 12, name: 'Sabuj Pahar zipline', bn: 'সবুজ পাহাড় জিপলাইন' },
    { id: 'falls', kind: 'falls', island: 'jungle', x: 1195, z: -1846, yaw: 0, r: 30, name: 'Jhorna waterfall', bn: 'ঝর্ণা জলপ্রপাত' },
    { id: 'picnic-hill', kind: 'picnic', island: 'jungle', x: 860, z: -1150, yaw: 0, r: 14, name: 'Pahar Tola picnic spot', bn: 'পাহাড় তলা পিকনিক স্পট' },
    { id: 'futty', kind: 'futty', island: 'village', x: -1185, z: -1500, yaw: 0, r: 40, name: 'Futty football ground', bn: 'ফুটি ফুটবল মাঠ' },
    { id: 'ghat-village', kind: 'fish', island: 'village', x: -1520, z: -1345, yaw: 0, r: 10, name: 'Jele Para fishing ghat', bn: 'জেলে পাড়া মাছ ধরার ঘাট' },
    { id: 'ghat-port', kind: 'fish', island: 'port', x: 1000, z: 210, yaw: 0, r: 10, name: 'Bandar Char fishing ghat', bn: 'বন্দর চর মাছ ধরার ঘাট' },
    { id: 'picnic-port', kind: 'picnic', island: 'port', x: 1560, z: -230, yaw: 0, r: 14, name: 'Kornofuli picnic spot', bn: 'কর্ণফুলী পিকনিক স্পট' },
    { id: 'jump', kind: 'jump', island: 'army', x: 110, z: -2040, yaw: 0, r: 30, name: 'Durjoy jump tower', bn: 'দুর্জয় জাম্প টাওয়ার' },
    { id: 'sniper', kind: 'sniper', island: 'army', x: -400, z: -1740, yaw: 0, r: 12, name: 'Sniper challenge', bn: 'স্নাইপার চ্যালেঞ্জ' },
  ];
  const byId = {}; for (const s of SITES) byId[s.id] = s;
  F.SITES = SITES; F.site = (id) => byId[id];

  // local (site) -> world
  function L(s, lx, lz) { const c = Math.cos(s.yaw), n = Math.sin(s.yaw); return [s.x + c * lx + n * lz, s.z - n * lx + c * lz]; }
  F.local = L;

  // activities: [id, site, kind, sign local x, z, English, Bangla, fee]
  const ADEF = [
    ['wheel', 'mela', 'wheel', 9, 22, 'Nagordola ferris wheel', 'নাগরদোলা', 40],
    ['carousel', 'mela', 'carousel', -18, 18, 'Chorki carousel', 'চরকি', 30],
    ['gallery', 'mela', 'gallery', 8, -24, 'Bonduk khela shooting gallery', 'বন্দুক খেলা', 50],
    ['stunt', 'stunt', 'stunt', 0, 62, 'Stunt park run', 'স্টান্ট পার্ক', 100],
    ['kart', 'kart', 'kart', 0, 0, 'CNG race, 3 laps', 'সিএনজি রেস', 100],
    ['balloon', 'balloon', 'balloon', 0, 12, 'Hot-air balloon ride', 'বেলুন ভ্রমণ', 150],
    ['light', 'light', 'light', 0, 6.5, 'Lighthouse climb race', 'বাতিঘরে ওঠা', 0],
    ['kite-beach', 'picnic-beach', 'kite', 2, 3, 'Ghuri kite fight', 'ঘুড়ি কাটাকাটি', 20],
    ['zip', 'zip', 'zip', 0, 5, 'Zipline down the hill', 'জিপলাইন', 60],
    ['falls', 'falls', 'falls', 0, 0, 'Waterfall trail run', 'ঝর্ণা দৌড়', 0],
    ['kite-hill', 'picnic-hill', 'kite', 2, 3, 'Ghuri kite fight', 'ঘুড়ি কাটাকাটি', 20],
    ['penalty', 'futty', 'penalty', 0, 22, 'Penalty shootout', 'পেনাল্টি শুটআউট', 50],
    ['fish-village', 'ghat-village', 'fish', 0, 0, 'Fishing, 60 seconds', 'মাছ ধরা', 30],
    ['fish-port', 'ghat-port', 'fish', 0, 0, 'Fishing, 60 seconds', 'মাছ ধরা', 30],
    ['kite-port', 'picnic-port', 'kite', 2, 3, 'Ghuri kite fight', 'ঘুড়ি কাটাকাটি', 20],
    ['jump', 'jump', 'jump', 0, 8, 'Skydive onto the target', 'স্কাইডাইভ', 120],
    ['sniper', 'sniper', 'sniper', 0, 3, 'Sniper challenge', 'স্নাইপার চ্যালেঞ্জ', 80],
  ];
  const ACTS = ADEF.map(([id, site, kind, lx, lz, name, bn, fee]) => {
    const s = byId[site], p = L(s, lx, lz);
    return { id, site, kind, x: Math.round(p[0] * 10) / 10, z: Math.round(p[1] * 10) / 10, name, bn, fee };
  });
  F.ACTS = ACTS;
  F.act = (id) => ACTS.find(a => a.id === id);

  // ---------- site-specific layouts (pure) ----------
  // the waterfall: cascade from the viewpoint (top) down to the pool (site centre), along the slope
  // the trail run: flags from the pool up to the viewpoint
  // falls: site at the pool, head of the falls up the slope towards the hilltop
  const FALLS = (() => {
    const s = byId.falls, dx = 1360 - s.x, dz = -1560 - s.z, d = Math.hypot(dx, dz), ux = dx / d, uz = dz / d;
    const pts = [];
    for (let i = 0; i <= 12; i++) { const k = i * 7; pts.push([s.x + ux * k, s.z + uz * k]); }
    const top = pts[pts.length - 1];
    const flags = [];
    for (let i = 1; i <= 6; i++) { const k = 15 + i * 30, side = (i % 2 ? 1 : -1) * 14; flags.push([s.x + ux * k - uz * side, s.z + uz * k + ux * side]); }
    return { ux, uz, pts, top, view: [top[0] - uz * 9, top[1] + ux * 9], flags };
  })();
  F.FALLS = FALLS;
  // the zipline: from a pole on the hilltop down to a landing pole near the waterfall pool
  const ZIP = (() => {
    const s = byId.zip, a = [s.x, s.z], b = [1858, -1790], tower = 16; // a 16 m tower on the hilltop (ladder), a low pole below
    const ga = I.heightAt(a[0], a[1]), ya = ga + tower + 3, yb = I.heightAt(b[0], b[1]) + 3.2;
    return { a, b, ga, tower, ya, yb, len: Math.hypot(b[0] - a[0], b[1] - a[1], yb - ya), sag: 3 };
  })();
  F.ZIP = ZIP;
  F.cableAt = (t) => [lerp(ZIP.a[0], ZIP.b[0], t), lerp(ZIP.ya, ZIP.yb, t) - ZIP.sag * 4 * t * (1 - t), lerp(ZIP.a[1], ZIP.b[1], t)];

  // stunt park: ramps (local frame: +z towards the sign). kicker rises over len to h; table: up, flat, down
  const RAMPS = [
    { lx: -30, lz: 30, yaw: 0, w: 8, len: 14, h: 3.2, kind: 'kicker' },
    { lx: 0, lz: 15, yaw: 0, w: 10, len: 40, h: 4.5, kind: 'table' },
    { lx: 30, lz: 30, yaw: 0, w: 8, len: 18, h: 5.5, kind: 'kicker' },
    { lx: -22, lz: -40, yaw: PI / 2, w: 8, len: 12, h: 2.6, kind: 'kicker' },
    { lx: 22, lz: -40, yaw: -PI / 2, w: 8, len: 12, h: 2.6, kind: 'kicker' },
  ];
  const HOOP = { lx: 30, lz: 6, y: 9.5, r: 4.2 };
  const stuntBase = () => I.heightAt(byId.stunt.x, byId.stunt.z);
  function rampList() {
    const s = byId.stunt, y0 = stuntBase();
    return RAMPS.map(r => { const p = L(s, r.lx, r.lz); return Object.assign({}, r, { x: p[0], z: p[1], wyaw: s.yaw + r.yaw, y0 }); });
  }
  const RLIST = rampList();
  F.RAMPS = RLIST;
  F.HOOP = (() => { const p = L(byId.stunt, HOOP.lx, HOOP.lz); return { x: p[0], z: p[1], y: stuntBase() + HOOP.y, r: HOOP.r }; })();
  // ramp profile along u (0 at the low end, len at the high end / far end), returns the height above the base
  function rampH(r, u) {
    if (r.kind === 'kicker') return u < 0 || u > r.len ? -1 : r.h * Math.pow(u / r.len, 1.4);
    const up = r.len * 0.3; // table: 30% up, 40% flat, 30% down
    if (u < 0 || u > r.len) return -1;
    return u < up ? r.h * u / up : u > r.len - up ? r.h * (r.len - u) / up : r.h;
  }
  const SB = (() => { const s = byId.stunt; return { x0: s.x - s.r, x1: s.x + s.r, z0: s.z - s.r, z1: s.z + s.r }; })();
  function rampAt(x, z) {
    if (x < SB.x0 || x > SB.x1 || z < SB.z0 || z > SB.z1) return -Infinity;
    let best = -Infinity;
    for (const r of RLIST) {
      // ramp local: along = direction the ramp faces (driving up goes along -z of the ramp frame, i.e. towards the sign side)
      const dx = x - r.x, dz = z - r.z, c = Math.cos(r.wyaw), s = Math.sin(r.wyaw);
      const lx = c * dx - s * dz, lz = s * dx + c * dz; // inverse of L()
      if (Math.abs(lx) > r.w / 2) continue;
      const u = r.len / 2 - lz; // u = 0 at local z = +len/2 (low end, sign side)
      const h = rampH(r, u);
      if (h >= 0 && r.y0 + h > best) best = r.y0 + h;
    }
    return best;
  }
  F.rampAt = rampAt;

  // the kart track: a rounded rectangle (stadium) around the site centre, 9 m wide
  const KART = (() => {
    const s = byId.kart, pts = [], A = 70, B = 32;
    for (let i = 0; i < 64; i++) {
      const t = i / 64 * PI * 2, c = Math.cos(t), n = Math.sin(t);
      const lx = Math.sign(c) * Math.pow(Math.abs(c), 0.6) * A, lz = Math.sign(n) * Math.pow(Math.abs(n), 0.6) * B + Math.sin(t * 3) * 4;
      const p = L(s, lx, lz); pts.push([Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]);
    }
    const seg = [], acc = [0];
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; seg.push(Math.hypot(b[0] - a[0], b[1] - a[1])); acc.push(acc[i] + seg[i]); }
    return { pts, acc, len: acc[pts.length], w: 9 };
  })();
  F.KART = KART;
  function kartPoint(s) { // distance along the lap -> [x, z, heading]
    s = ((s % KART.len) + KART.len) % KART.len;
    let i = 0; while (KART.acc[i + 1] < s) i++;
    const a = KART.pts[i], b = KART.pts[(i + 1) % KART.pts.length], t = (s - KART.acc[i]) / (KART.acc[i + 1] - KART.acc[i]);
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]))];
  }
  function kartProject(x, z) { // nearest distance along the lap and the distance off the centre line
    let best = 1e9, bs = 0;
    for (let i = 0; i < KART.pts.length; i++) {
      const a = KART.pts[i], b = KART.pts[(i + 1) % KART.pts.length], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
      const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l2, 0, 1), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
      if (d < best) { best = d; bs = KART.acc[i] + t * Math.sqrt(l2); }
    }
    return { s: bs, off: best };
  }
  F.kartPoint = kartPoint; F.kartProject = kartProject;
  F.kartPrize = (place) => [0, 1500, 800, 400, 150][place] || 0;

  // army: skydive target and sniper plates
  const JUMP = (() => { const p = L(byId.jump, 0, -6); return { x: p[0], z: p[1], r: 12 }; })();
  F.JUMP = JUMP;
  F.chuteScore = (d) => (d < 3 ? 1000 : d < 8 ? 700 : d < 15 ? 450 : d < 30 ? 200 : d < 60 ? 80 : 0);
  const PLATES = [[120, -10], [160, 25], [200, -30], [240, 10], [280, -20], [330, 30]].map(([d, side]) => {
    const s = byId.sniper, ang = 0.55; // looking south-east from the hide, over the empty corner of the base
    const fx = Math.sin(ang), fz = -Math.cos(ang); // forward
    return [Math.round(s.x + fx * d - fz * side), Math.round(s.z + fz * d + fx * side)];
  });
  F.PLATES = PLATES;

  // golden mangoes, hidden in empty corners of every island
  const MANGOES = [
    [-700, 120], [-610, 360], [240, 690], [60, 700], [-690, 30], // city outskirts
    [1600, -300], [960, 300], [1040, -260], // port
    [-1780, 300], [-1250, 420], [-1700, -400], [-1000, -300], // airport
    [-200, 1150], [250, 1250], [-120, 1560], // beach
    [1500, -1700], [1650, -1300], [900, -1000], [1600, -2000], // jungle
    [-1420, -1300], [-1100, -1650], // village
    [-450, -1650], [150, -2150], [-250, -2120], // army
  ];
  F.MANGOES = MANGOES;

  // =====================================================================================================
  // game rules (pure)
  // =====================================================================================================
  // penalty: aim (x across the goal, 0 centre, m; y up, m), power 0..1, keeper's guess (x). Goal 7.32 x 2.44.
  function penalty(ax, ay, power, guess, react) {
    const speed = 16 + power * 16, t = 11 / speed;
    // power over 0.85 balloons the shot, weak shots drop
    const y = ay + (power > 0.85 ? (power - 0.85) * 9 : 0) - (power < 0.3 ? (0.3 - power) * 3 : 0);
    const x = ax;
    if (Math.abs(x) > 3.66 + 0.12 || y > 2.44 + 0.12 || y < -0.05) return { res: 'miss', x, y, t };
    if (Math.abs(Math.abs(x) - 3.66) < 0.12 || Math.abs(y - 2.44) < 0.12) return { res: 'post', x, y, t };
    // the keeper starts towards his guess at 0.12 s, or reads the shot (react 0..1) and moves towards it
    const kx = lerp(guess, x, clamp(react === undefined ? 0.35 : react, 0, 1));
    const reach = clamp((t - 0.12) * 7.5, 0, 3.2), move = clamp(kx, -reach, reach);
    const dx = Math.abs(x - move), hand = y < 1.9 ? 0.95 : 0.6;
    if (dx < hand && y < 2.3) return { res: 'save', x, y, t, kx: move };
    return { res: 'goal', x, y, t, kx: move };
  }
  F.penalty = penalty;
  // stunt: airtime (s), peak height (m), through the hoop, landing speed (m/s down)
  F.stuntScore = (air, height, hoop, land) => {
    if (air < 0.35) return 0;
    const base = Math.round(air * 120 + height * 30 + (hoop ? 600 : 0));
    return land > 14 ? Math.round(base * 0.4) : land < 7 ? Math.round(base * 1.25) : base;
  };
  // fishing: species by luck and cast distance; [en, bn, min kg, max kg]
  const FISH = [['Hilsa', 'ইলিশ', 0.6, 2.2], ['Rui', 'রুই', 1, 6], ['Pangas', 'পাঙ্গাস', 1.5, 9], ['Tiger prawn', 'বাগদা চিংড়ি', 0.1, 0.4], ['Boal', 'বোয়াল', 2, 14], ['Old sandal', 'পুরান স্যান্ডেল', 0.3, 0.3]];
  F.FISH = FISH;
  F.fishOf = (r, dist) => {
    const k = r(), far = clamp(dist, 0, 1);
    const i = k < 0.07 ? 5 : k < 0.3 ? 3 : k < 0.6 ? 0 : k < 0.8 ? 1 : k < 0.92 + far * 0.03 ? 2 : 4;
    const f = FISH[i];
    return { i, en: f[0], bn: f[1], kg: Math.round((f[2] + (f[3] - f[2]) * Math.pow(r(), 1.5) * (0.6 + far * 0.4)) * 100) / 100 };
  };
  // reward from a score: [taka, xp]
  const REWARD = {
    wheel: (n) => [n * 40, 20 + n * 10], carousel: (n) => [n * 60, 15 + n * 10], gallery: (n) => [n * 25, 20 + n * 4],
    stunt: (n) => [Math.round(n / 4), 20 + Math.round(n / 40)], kart: (pl) => [F.kartPrize(pl), [0, 250, 150, 90, 40][pl] || 0],
    balloon: (n) => [n * 120, 40 + n * 20], light: (t) => [t < 25 ? 400 : t < 40 ? 250 : 120, 60], kite: (n) => [n * 150, 20 + n * 25],
    zip: () => [200, 60], falls: (t) => [t < 60 ? 500 : t < 90 ? 300 : 150, 80], penalty: (n) => [n * 120 + (n === 5 ? 400 : 0), 20 + n * 20],
    fish: (kg) => [Math.round(kg * 90), 20 + Math.round(kg * 8)], jump: (p) => [p, 30 + Math.round(p / 10)], sniper: (n) => [n * 90 + (n === 6 ? 300 : 0), 20 + n * 15],
    mango: () => [250, 50],
  };
  F.reward = (kind, score) => (REWARD[kind] ? REWARD[kind](score) : [0, 0]).map(v => Math.max(0, Math.round(v || 0)));
  // bests: lower is better for times
  const LOWER = { light: 1, falls: 1, zip: 1, kart: 1 };
  F.LOWER = LOWER;

  // ---------- save ----------
  function newSave() { return { v: 1, best: {}, plays: {}, found: [] }; }
  function loadSave(o) {
    const s = newSave();
    if (!o || typeof o !== 'object') return s;
    if (o.best && typeof o.best === 'object') for (const k in o.best) if (isFinite(o.best[k])) s.best[k] = +o.best[k];
    if (o.plays && typeof o.plays === 'object') for (const k in o.plays) if (isFinite(o.plays[k])) s.plays[k] = Math.max(0, Math.round(o.plays[k]));
    if (Array.isArray(o.found)) s.found = o.found.filter(i => Number.isInteger(i) && i >= 0 && i < MANGOES.length).filter((v, i, a) => a.indexOf(v) === i);
    return s;
  }
  // records a result; returns true for a new best
  function record(s, id, v) {
    s.plays[id] = (s.plays[id] || 0) + 1;
    const kind = (F.act(id) || {}).kind || id, lower = !!LOWER[kind], old = s.best[id];
    if (!isFinite(v)) return false;
    if (old === undefined || (lower ? v < old : v > old)) { s.best[id] = Math.round(v * 100) / 100; return true; }
    return false;
  }
  F.newSave = newSave; F.loadSave = loadSave; F.record = record;
  let SV = null;
  function save() { try { root.localStorage.setItem(F.SAVE, JSON.stringify(SV)); } catch (_) { /* private mode */ } }
  function sv() { if (!SV) { try { SV = loadSave(JSON.parse(root.localStorage.getItem(F.SAVE) || 'null')); } catch (_) { SV = newSave(); } } return SV; }
  F.best = (id) => sv().best[id];
  F.save = () => sv();
  F._reset = (o) => { SV = loadSave(o || null); };

  // =====================================================================================================
  // placement check (pure; tests and tools/islands-fun-empty.js)
  // =====================================================================================================
  // footprints: circles {x, z, r} that must be dry land clear of everything else
  function footprints() {
    const out = [];
    for (const s of SITES) {
      if (s.kind === 'kart') { for (let i = 0; i < KART.pts.length; i += 2) out.push({ id: s.id, x: KART.pts[i][0], z: KART.pts[i][1], r: KART.w / 2 + 3 }); continue; }
      if (s.kind === 'zip') { out.push({ id: s.id, x: s.x, z: s.z, r: s.r }); out.push({ id: 'zip-b', x: ZIP.b[0], z: ZIP.b[1], r: 6, hill: true }); continue; }
      if (s.kind === 'fish') { out.push({ id: s.id, x: s.x, z: s.z, r: 4, shore: true }); continue; }
      out.push({ id: s.id, x: s.x, z: s.z, r: s.r, hill: s.kind === 'falls' || s.island === 'jungle' });
    }
    PLATES.forEach((p, i) => out.push({ id: 'plate' + i, x: p[0], z: p[1], r: 2, pad: true }));
    out.push({ id: 'jump-target', x: JUMP.x, z: JUMP.z, r: JUMP.r });
    MANGOES.forEach((p, i) => out.push({ id: 'mango' + i, x: p[0], z: p[1], r: 1.5, hill: true }));
    return out;
  }
  F.footprints = footprints;
  function segD(px, pz, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1; const t = clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / L2, 0, 1); return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t); }
  // obstacles: {rects, items, eco, givers}; returns the first problem at (x, z) or ''
  function problemAt(x, z, ob, o) {
    o = o || {};
    if (I.heightAt(x, z) < (o.shore ? -2.5 : 0.8)) return 'water';
    if (I.deckAt(x, z) !== null) return 'bridge';
    for (const r of I.roads) for (let i = 0; i + 1 < r.pts.length; i++) if (segD(x, z, r.pts[i], r.pts[i + 1]) < r.width / 2 + 2) return 'road';
    for (const q of ob.rects) if (x > q.x0 - 2 && x < q.x1 + 2 && z > q.z0 - 2 && z < q.z1 + 2) return 'building';
    for (const it of ob.items) if (Math.abs(it.x - x) < 4 && Math.abs(it.z - z) < 4) return 'dressing ' + it.t;
    const isl = I.islandAt(x, z);
    if (isl && !o.pad) for (const pd of isl.pads) if (pd.paint && (pd.r ? Math.hypot(x - pd.x, z - pd.z) < pd.r : x > pd.x0 && x < pd.x1 && z > pd.z0 && z < pd.z1)) return 'pad ' + pd.paint;
    for (const zn of I.zones) if (zn.r < 200 && zn.kind !== zn.island && Math.hypot(zn.x - x, zn.z - z) < zn.r) return 'zone ' + zn.kind;
    for (const q of ob.eco) if (Math.hypot(q.x - x, q.z - z) < 22) return 'economy ' + q.id;
    for (const q of ob.givers) if (Math.hypot(q[0] - x, q[1] - z) < 12) return 'mission giver';
    const RW = I.RUNWAY; if (x > RW.x0 - 30 && x < RW.x1 + 30 && z > RW.z0 - 30 && z < RW.z1 + 30) return 'runway';
    return '';
  }
  function obstacles() {
    const B = VG.Buildings, D = VG.IslandDress, E = I.Econ, M = I.Missions;
    const all = (B && (B.lastPlan || (B.plan && B.plan())) || { buildings: [] }).buildings.map(b => b.rect).filter(Boolean);
    const rects = all.filter(r => (r.x1 - r.x0) * (r.z1 - r.z0) < 40000).concat(D && D.SITES ? Object.values(D.SITES) : []);
    const FLATT = new Set(['sand', 'light', 'approach', 'taxi', 'stand', 'apronline', 'parade', 'tsign', 'papi', 'ils', 'glide', 'ptaxi', 'block']);
    const items = D && D.plan ? Object.values(D.plan({ rects: all }).zones).flat().filter(it => !FLATT.has(it.t)) : [];
    const eco = E && E.SITES && E.findSpot ? E.SITES.map(d => Object.assign({ id: d.id }, E.findSpot(d, null) || {})).filter(q => isFinite(q.x)) : [];
    const givers = M && M.MISSIONS ? M.MISSIONS.map(m => m.giver.at) : [];
    return { rects, items, eco, givers };
  }
  // every problem of the table: [{id, x, z, why}]
  function check(ob) {
    ob = ob || obstacles();
    const out = [];
    for (const f of footprints()) {
      const st = f.r > 8 ? 5 : Math.max(1, f.r / 2);
      for (let dx = -f.r; dx <= f.r + 1e-6; dx += st) for (let dz = -f.r; dz <= f.r + 1e-6; dz += st) {
        if (dx * dx + dz * dz > f.r * f.r + 1e-6) continue;
        const why = problemAt(f.x + dx, f.z + dz, ob, f);
        if (why) { out.push({ id: f.id, x: Math.round(f.x + dx), z: Math.round(f.z + dz), why }); dx = dz = 1e9; }
      }
    }
    // the stunt park, the pitch and the mela want fairly flat ground
    for (const id of ['stunt', 'futty', 'mela', 'balloon', 'jump']) {
      const s = byId[id]; let lo = 1e9, hi = -1e9;
      for (let dx = -s.r; dx <= s.r; dx += 6) for (let dz = -s.r; dz <= s.r; dz += 6) if (dx * dx + dz * dz <= s.r * s.r) { const h = I.heightAt(s.x + dx, s.z + dz); lo = Math.min(lo, h); hi = Math.max(hi, h); }
      if (hi - lo > (id === 'balloon' ? 5 : 3.6)) out.push({ id, x: s.x, z: s.z, why: 'uneven ' + (hi - lo).toFixed(1) + ' m' });
    }
    // the zipline cable clears the hill
    for (let t = 0.04; t < 0.97; t += 0.02) { const c = F.cableAt(t); const g = I.heightAt(c[0], c[2]); if (c[1] - 2.6 < g) { out.push({ id: 'zip', x: Math.round(c[0]), z: Math.round(c[2]), why: 'cable ' + (c[1] - g).toFixed(1) + ' m over the ground' }); break; } }
    if (ZIP.ya - ZIP.yb < 25) out.push({ id: 'zip', x: ZIP.a[0], z: ZIP.a[1], why: 'zipline drop only ' + (ZIP.ya - ZIP.yb).toFixed(0) + ' m' });
    // sites do not overlap each other
    for (let i = 0; i < SITES.length; i++) for (let j = i + 1; j < SITES.length; j++) {
      const a = SITES[i], b = SITES[j];
      if (Math.hypot(a.x - b.x, a.z - b.z) < a.r + b.r + 6) out.push({ id: a.id + '/' + b.id, x: a.x, z: a.z, why: 'overlap' });
    }
    return out;
  }
  F.check = check; F.obstacles = obstacles; F.problemAt = problemAt;

  // map icons
  F.ICON = ['#ff5fa2', '☺'];
  F.landmarks = SITES.map(s => ({ id: 'fun-' + s.id, kind: 'fun', x: s.x, z: s.z, r: Math.max(30, s.r), name: s.name, bn: s.bn, island: s.island }));
  if (I.Map && I.Map.addLandmark) {
    if (I.Map.ICON && !I.Map.ICON.fun) I.Map.ICON.fun = F.ICON;
    for (const l of F.landmarks) I.Map.addLandmark(Object.assign({}, l));
  }

  if (typeof root.THREE === 'undefined' || !root.document) return; // node: data and rules only
  // FUN_RUNTIME
})(typeof window !== 'undefined' ? window : globalThis);
