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
    { id: 'ghat-village', kind: 'fish', island: 'village', x: -1590, z: -1287, yaw: 0, r: 10, name: 'Jele Para fishing ghat', bn: 'জেলে পাড়া মাছ ধরার ঘাট' },
    { id: 'ghat-port', kind: 'fish', island: 'port', x: 938, z: 255, yaw: 0, r: 10, name: 'Bandar Char fishing ghat', bn: 'বন্দর চর মাছ ধরার ঘাট' },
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
    ['wheel', 'mela', 'wheel', 12, 11, 'Nagordola ferris wheel', 'নাগরদোলা', 40],
    ['carousel', 'mela', 'carousel', -18, 17, 'Chorki carousel', 'চরকি', 30],
    ['gallery', 'mela', 'gallery', 10, -15, 'Bonduk khela shooting gallery', 'বন্দুক খেলা', 50],
    ['stunt', 'stunt', 'stunt', 0, 62, 'Stunt park run', 'স্টান্ট পার্ক', 100],
    ['kart', 'kart', 'kart', 0, 0, 'CNG race, 3 laps', 'সিএনজি রেস', 100],
    ['balloon', 'balloon', 'balloon', 0, 12, 'Hot-air balloon ride', 'বেলুন ভ্রমণ', 150],
    ['light', 'light', 'light', 0, 6.5, 'Lighthouse climb race', 'বাতিঘরে ওঠা', 0],
    ['kite-beach', 'picnic-beach', 'kite', 2, 3, 'Ghuri kite fight', 'ঘুড়ি কাটাকাটি', 20],
    ['zip', 'zip', 'zip', 0, 5, 'Zipline down the hill', 'জিপলাইন', 60],
    ['falls', 'falls', 'falls', 0, 0, 'Waterfall trail run', 'ঝর্ণা দৌড়', 0],
    ['kite-hill', 'picnic-hill', 'kite', 2, 3, 'Ghuri kite fight', 'ঘুড়ি কাটাকাটি', 20],
    ['penalty', 'futty', 'penalty', 6, -12, 'Penalty shootout', 'পেনাল্টি শুটআউট', 50],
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
  const HOOP = { lx: 30, lz: 16, y: 5.8, r: 4.2 }; // on the flight path off the big kicker
  const stuntBase = () => I.heightAt(byId.stunt.x, byId.stunt.z);
  function rampList() {
    const s = byId.stunt, y0 = stuntBase();
    return RAMPS.map(r => { const p = L(s, r.lx, r.lz); let lo = 1e9; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) { const q = L(s, r.lx + a * r.w / 2, r.lz + b * r.len / 2); lo = Math.min(lo, I.heightAt(q[0], q[1])); } void y0; return Object.assign({}, r, { x: p[0], z: p[1], wyaw: s.yaw + r.yaw, y0: lo - 0.05 }); });
  }
  const RLIST = rampList();
  F.RAMPS = RLIST;
  F.HOOP = (() => { const p = L(byId.stunt, HOOP.lx, HOOP.lz); return { x: p[0], z: p[1], y: I.heightAt(p[0], p[1]) + HOOP.y, r: HOOP.r }; })();
  // ramp profile along u (0 at the low end, len at the high end / far end), returns the height above the base
  function rampH(r, u) {
    if (r.kind === 'kicker') return u < 0 || u > r.len ? -1 : r.h * Math.pow(u / r.len, 1.4);
    const up = r.len * 0.3; // table: 30% up, then flat to a drop-off (a gap jump)
    if (u < 0 || u > r.len * 0.8) return -1;
    return u < up ? r.h * u / up : r.h;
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
    [-720, 150], [-610, 360], [240, 690], [60, 700], [-690, 30], // city outskirts
    [1600, -300], [980, 250], [1040, -260], // port
    [-1780, 300], [-1250, 420], [-1700, -400], [-1150, -330], // airport
    [-180, 1120], [250, 1250], [-120, 1560], // beach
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
  // =====================================================================================================
  // runtime (browser)
  // =====================================================================================================
  const THREE = root.THREE;
  const $ = (id) => document.getElementById(id);
  const VIEW = [230, 320, 440, 600];   // a site is drawn within this distance (m) of the camera, per graphics level
  const safe = (l, f) => (VG.safe ? VG.safe(l, f) : f());
  const banner = (a, b) => { if (VG.HUD && VG.HUD.banner) safe('fun-hud', () => VG.HUD.banner(a, b)); };
  const popup = (t, pts) => { if (VG.HUD && VG.HUD.popup) safe('fun-hud', () => VG.HUD.popup(t, pts)); };
  const ding = () => { if (VG.Audio && VG.Audio.ui) safe('fun-ui', () => VG.Audio.ui()); };
  // lines in Chittagonian-flavoured Bangla (need a native speaker's review), with an English subtitle
  const say = (bn, en, who) => { if (VG.IslandSound && VG.IslandSound.say) safe('fun-say', () => VG.IslandSound.say({ bn, en, who: who || { bn: 'মেলার লোক', en: 'Fair hand' } })); };
  const tk = (n) => '৳' + Math.round(n).toLocaleString('en-IN');
  const tfmt = (t) => Math.floor(t / 60) + ':' + (t % 60).toFixed(1).padStart(4, '0');
  let R = null; // running state
  let A = null; // the activity in progress

  // ---------- geometry helpers: parts [geo, colour] merged into one vertex-coloured mesh ----------
  const C = {
    wood: [0.45, 0.3, 0.17], dark: [0.25, 0.17, 0.1], white: [0.92, 0.92, 0.9], red: [0.78, 0.12, 0.1], green: [0.1, 0.45, 0.22],
    yellow: [0.95, 0.75, 0.12], blue: [0.15, 0.35, 0.75], pink: [0.92, 0.35, 0.55], orange: [0.95, 0.5, 0.1], steel: [0.55, 0.57, 0.6],
    grass: [0.22, 0.45, 0.15], grass2: [0.26, 0.52, 0.18], sand: [0.78, 0.68, 0.48], rope: [0.6, 0.5, 0.35], black: [0.08, 0.08, 0.08],
    dirt: [0.48, 0.36, 0.24], concrete: [0.62, 0.62, 0.6], skin: [0.55, 0.36, 0.24], teal: [0.1, 0.55, 0.55], cream: [0.95, 0.88, 0.7],
  };
  function Bd(site, y0) { this.s = site; this.p = []; this.y0 = y0 !== undefined ? y0 : I.heightAt(site.x, site.z); }
  Bd.prototype.gy = function (lx, lz) { const w = L(this.s, lx, lz); return I.heightAt(w[0], w[1]) - this.y0; };
  Bd.prototype.add = function (g, col, x, y, z, ry, rx, rz) { if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z); this.p.push([g, col]); return g; };
  Bd.prototype.box = function (w, h, d, x, y, z, col, ry, rx, rz) { return this.add(new THREE.BoxGeometry(w, h, d), col, x, y, z, ry, rx, rz); };
  Bd.prototype.cyl = function (r0, r1, h, x, y, z, col, seg, ry, rx, rz) { return this.add(new THREE.CylinderGeometry(r0, r1, h, seg || 8), col, x, y, z, ry, rx, rz); };
  Bd.prototype.ball = function (r, x, y, z, col, seg) { return this.add(new THREE.SphereGeometry(r, seg || 8, Math.max(4, (seg || 8) >> 1)), col, x, y, z); };
  Bd.prototype.beam = function (a, b, t, col) { // a box from point a to point b (local)
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz) || 1e-3;
    const g = new THREE.BoxGeometry(t, len, t), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / len, dy / len, dz / len));
    g.applyQuaternion(q); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); this.p.push([g, col]); return g;
  };
  Bd.prototype.person = function (x, z, shirt, ry) { // a seated / standing figure, very simple
    const y = this.gy(x, z);
    this.cyl(0.22, 0.25, 0.8, x, y + 0.4, z, [0.2, 0.25, 0.45], 6); this.cyl(0.19, 0.22, 0.6, x, y + 1.1, z, shirt, 6); this.ball(0.13, x, y + 1.55, z, C.skin, 6);
  };
  Bd.prototype.mesh = function (mat, name, shadow) {
    if (!this.p.length) return null;
    const g = I.mergeColored(this.p); for (const [q] of this.p) q.dispose(); this.p = [];
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = !!shadow && R.gfx >= 2; m.receiveShadow = true;
    m.userData.noSplit = true;
    return m;
  };
  function mats() {
    const wtex = waterTex();
    return {
      body: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.05 }),
      metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.55 }),
      glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
      sign: new THREE.MeshStandardMaterial({ map: R.atlas, roughness: 0.75, emissive: 0xffffff, emissiveMap: R.atlas, emissiveIntensity: 0.15, side: THREE.DoubleSide }),
      falls: new THREE.MeshBasicMaterial({ map: wtex, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, color: 0xdff4ff }),
      pool: new THREE.MeshStandardMaterial({ color: 0x2f6f78, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.82 }),
      inst: new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.2 }),
      instGlow: new THREE.MeshBasicMaterial({ toneMapped: false }),
    };
  }
  function waterTex() {
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256;
    const g = cv.getContext('2d'), r = I.rng(77);
    g.fillStyle = 'rgba(200,230,255,0.55)'; g.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`; g.fillRect(r() * 64, r() * 256, 1 + r() * 3, 12 + r() * 40); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  // ---------- sign atlas: one texture for every board (2 columns x 12 rows) ----------
  const SLOTS = ACTS.map(a => a.id).concat(['rope']);
  function atlasTex() {
    const W = 1024, H = 1024, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'), rh = H / 12, cw = W / 2;
    const BG = { wheel: '#b0124f', carousel: '#7a1fa2', gallery: '#a0461a', stunt: '#222', kart: '#0d6b3a', balloon: '#0f4c8a', light: '#8a1a1a', kite: '#0f7d76',
      zip: '#245a1e', falls: '#145a7a', penalty: '#13612b', fish: '#0e4466', jump: '#3e4a1f', sniper: '#38401e', rope: '#245a1e' };
    function draw() {
      SLOTS.forEach((id, i) => {
        const a = F.act(id) || { kind: 'rope', bn: 'রোপ লিফট', name: 'Rope lift to the top' }, x0 = (i % 2) * cw, y0 = Math.floor(i / 2) * rh;
        g.fillStyle = BG[a.kind] || '#333'; g.fillRect(x0, y0, cw, rh);
        g.strokeStyle = '#f5d76e'; g.lineWidth = 6; g.strokeRect(x0 + 5, y0 + 5, cw - 10, rh - 10);
        g.fillStyle = '#fff8e6'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = '700 34px "Noto Sans Bengali", "Hind Siliguri", sans-serif'; g.fillText(a.bn, x0 + cw / 2, y0 + rh * 0.36, cw - 30);
        g.font = '700 22px Rajdhani, Arial, sans-serif'; g.fillText(a.name.toUpperCase(), x0 + cw / 2, y0 + rh * 0.74, cw - 30);
      });
    }
    draw();
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    if (document.fonts && document.fonts.load) document.fonts.load('700 34px "Noto Sans Bengali"', 'মেলা').then(() => { draw(); t.needsUpdate = true; }).catch(() => {});
    return t;
  }
  // boards for the given activity slots at local positions: one mesh per site (posts go in the body mesh)
  function signMesh(site, list, bd) {
    const pos = [], uv = [], nor = [], idx = [];
    for (const [slot, lx, lz, ry] of list) {
      const i = SLOTS.indexOf(slot); if (i < 0) continue;
      const u0 = (i % 2) / 2, u1 = u0 + 0.5, v1 = 1 - Math.floor(i / 2) / 12, v0 = v1 - 1 / 12;
      const y = bd.gy(lx, lz) + 2.1, w = 2.6, h = 0.54, c = Math.cos(ry || 0), s = Math.sin(ry || 0);
      for (const side of [1, -1]) {
        const b = pos.length / 3;
        for (const [px, py, uu, vv] of [[-w / 2, -h / 2, u0, v0], [w / 2, -h / 2, u1, v0], [w / 2, h / 2, u1, v1], [-w / 2, h / 2, u0, v1]]) {
          const qx = px * side, qz = 0.04 * side;
          pos.push(lx + c * qx + s * qz, y + py, lz - s * qx + c * qz); uv.push(uu, vv); nor.push(s * side, 0, c * side);
        }
        idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
      }
      // posts
      bd.box(0.1, 2.4, 0.1, lx - c * 1.2, bd.gy(lx, lz) + 1.2, lz + s * 1.2, C.dark); bd.box(0.1, 2.4, 0.1, lx + c * 1.2, bd.gy(lx, lz) + 1.2, lz - s * 1.2, C.dark);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, R.M.sign); m.name = 'funSigns-' + site.id; m.userData.noSplit = true;
    return m;
  }
  // world -> site local
  function toLocal(s, x, z) { const dx = x - s.x, dz = z - s.z, c = Math.cos(s.yaw), n = Math.sin(s.yaw); return [c * dx - n * dz, n * dx + c * dz]; }
  function inst(geo, mat, n, name) { const m = new THREE.InstancedMesh(geo, mat, n); m.name = name; m.userData.noSplit = true; m.frustumCulled = false; return m; }
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3(), E3 = new THREE.Euler(0, 0, 0, 'YXZ'), COL = new THREE.Color();
  function setInst(m, i, x, y, z, ry, rx, s, rz) { E3.set(rx || 0, ry || 0, rz || 0, 'YXZ'); Q.setFromEuler(E3); V3.set(x, y, z); S3.setScalar(s === undefined ? 1 : s); M4.compose(V3, Q, S3); m.setMatrixAt(i, M4); }

  // =====================================================================================================
  // site builders: each returns {grp, upd(dt, t), cx, cz, reach}. The group sits at the site centre on the ground,
  // turned by the site yaw; meshes are merged per material (body, glow, signs) plus a few animated pieces.
  // =====================================================================================================
  function newGroup(s, y0) { const g = new THREE.Group(); g.name = 'funSite-' + s.id; g.position.set(s.x, y0, s.z); g.rotation.y = s.yaw; return g; }
  function addCol(x0, z0, x1, z1, y0, y1, mat) { const P = VG.Phys; if (!P || !P.add) return null; const b = { x0, z0, x1, z1, y0, y1, mat: mat || 'wood' }; P.add(b); R.cols.push(b); return b; }
  function colLocal(s, y0, lx, lz, hw, hd, y1) { // an axis-aligned box around a local point (site yaws are multiples of 90 degrees)
    const p = L(s, lx, lz), q = Math.abs(Math.sin(s.yaw)) > 0.5; const a = q ? hd : hw, b = q ? hw : hd;
    return addCol(p[0] - a, p[1] - b, p[0] + a, p[1] + b, y0, y1);
  }
  function groundPatch(bd, w, d, col) { // a terrain-following quad grid (local, 6 m cells), lifted a little
    const nx = Math.ceil(w / 6), nz = Math.ceil(d / 6), pos = [], idx = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = -w / 2 + i * w / nx, z = -d / 2 + j * d / nz; pos.push(x, bd.gy(x, z) + 0.08, z); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; idx.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    bd.p.push([g, col]);
  }
  function stall(bd, lx, lz, col, ry) {
    const y = bd.gy(lx, lz);
    bd.box(3, 1, 1, lx, y + 0.5, lz, C.wood, ry); bd.box(3.2, 0.12, 2.6, lx, y + 2.55, lz - 0.4, col, ry, 0.12);
    for (const sx of [-1.45, 1.45]) for (const sz of [0.45, -1.6]) bd.box(0.08, 2.5, 0.08, lx + sx * Math.cos(ry || 0) + sz * Math.sin(ry || 0), y + 1.25, lz - sx * Math.sin(ry || 0) + sz * Math.cos(ry || 0), C.dark);
  }
  function bulbsAlong(bd, a, b, n, sag) { // a string of lights from a to b (local), sagging in the middle
    const cols = [C.yellow, C.red, C.green, C.blue, C.pink];
    for (let i = 1; i < n; i++) { const t = i / n; bd.ball(0.13, lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t), cols[i % cols.length].map(v => Math.min(1, v * 1.4)), 4); }
  }

  // ---------- Boishakhi Mela: ferris wheel, carousel, shooting gallery, stalls, lights ----------
  const WHEEL = { lx: 12, lz: 0, hub: 13, r: 11, n: 8 };
  const CAROUSEL = { lx: -18, lz: 4, r: 7 };
  const GALLERY = { lz: -26, x0: 3, x1: 17 };
  function buildMela(s) {
    const y0 = I.heightAt(s.x, s.z), bd = new Bd(s, y0), gl = new Bd(s, y0), grp = newGroup(s, y0), gfx = R.gfx;
    // ground: a trodden dirt square, bunting poles, stalls
    groundPatch(bd, 84, 76, [0.3, 0.2, 0.11]);
    const aw = [C.red, C.yellow, C.green, C.pink, C.orange, C.blue];
    for (let i = 0; i < 6; i++) stall(bd, -30 + i * 12, 32, aw[i], PI);
    for (let i = 0; i < 3; i++) stall(bd, -36, -24 + i * 9, aw[(i + 3) % 6], -PI / 2);
    for (let i = 0; i < 5; i++) bd.person(-28 + i * 13, 28.5, aw[(i + 2) % 6]);
    // gate: two painted pillars and a beam (the alpona colours of Pohela Boishakh)
    bd.box(1, 6, 1, -6, bd.gy(-6, 38) + 3, 38, C.red); bd.box(1, 6, 1, 6, bd.gy(6, 38) + 3, 38, C.red); bd.box(13, 1.2, 1, 0, bd.gy(0, 38) + 6.4, 38, C.yellow);
    // string lights between poles around the square
    const poles = [[-40, -36], [0, -36], [40, -36], [40, 0], [40, 36], [6, 38], [-6, 38], [-40, 36], [-40, 0]];
    for (const [px, pz] of poles) bd.cyl(0.1, 0.12, 6, px, bd.gy(px, pz) + 3, pz, C.dark, 5);
    if (gfx > 0) for (let i = 0; i < poles.length; i++) { const a = poles[i], b = poles[(i + 1) % poles.length]; bulbsAlong(gl, [a[0], bd.gy(a[0], a[1]) + 5.9, a[1]], [b[0], bd.gy(b[0], b[1]) + 5.9, b[1]], 10, 1.2); }
    // ferris wheel (nagordola): A-frame legs and a boarding deck
    const W = WHEEL, wy = bd.gy(W.lx, W.lz);
    for (const sz of [-1.6, 1.6]) for (const sx of [-7, 7]) bd.beam([W.lx + sx, wy, W.lz + sz * 1.8], [W.lx, wy + W.hub, W.lz + sz], 0.35, C.steel);
    bd.box(0.5, 0.5, 4, W.lx, wy + W.hub, W.lz, C.steel);
    bd.box(5, 0.5, 4, W.lx, wy + 0.25, W.lz + 3.5, C.wood);
    const rot = new Bd(s, y0), rb = new Bd(s, y0);
    for (const z of [-1.1, 1.1]) {
      rot.add(new THREE.TorusGeometry(W.r, 0.14, 4, 40), C.red, 0, 0, z);
      for (let i = 0; i < W.n; i++) { const a = i / W.n * PI * 2; rot.beam([0, 0, z], [Math.cos(a) * W.r, Math.sin(a) * W.r, z], 0.12, C.white); }
      if (gfx > 0) for (let i = 0; i < 32; i++) { const a = i / 32 * PI * 2; rb.ball(0.16, Math.cos(a) * W.r, Math.sin(a) * W.r, z, [C.yellow, C.pink, C.blue, C.green][i % 4].map(v => Math.min(1, v * 1.5)), 4); }
    }
    for (let i = 0; i < W.n; i++) { const a = i / W.n * PI * 2; rot.box(0.12, 0.12, 2.4, Math.cos(a) * W.r, Math.sin(a) * W.r, 0, C.white); }
    const rotor = rot.mesh(R.M.metal, 'funWheel'), bulbs = rb.mesh(R.M.glow, 'funWheelBulbs');
    for (const m of [rotor, bulbs]) if (m) { m.position.set(W.lx, wy + W.hub, W.lz); grp.add(m); }
    const gb = new Bd(s, 0);
    gb.box(1.7, 1.3, 1.5, 0, -1.45, 0, C.white); gb.cyl(0.1, 1.15, 0.5, 0, -0.55, 0, C.white, 6); gb.box(0.08, 0.9, 0.08, 0, -0.45, 0, C.steel);
    const gg = I.mergeColored(gb.p); for (const [q] of gb.p) q.dispose(); gb.p = [];
    const gond = inst(gg, R.M.inst, W.n, 'funGondolas');
    for (let i = 0; i < W.n; i++) gond.setColorAt(i, COL.setRGB(...[C.red, C.yellow, C.green, C.blue, C.pink, C.orange, C.teal, C.cream][i]));
    grp.add(gond);
    // carousel (chorki): pole, striped canopy (static), turning platform with horses
    const K = CAROUSEL, ky = bd.gy(K.lx, K.lz);
    bd.cyl(0.35, 0.35, 5.5, K.lx, ky + 2.75, K.lz, C.yellow, 8);
    for (let i = 0; i < 12; i++) bd.add(new THREE.CylinderGeometry(0.2, K.r + 0.4, 1.8, 3, 1, true, i / 12 * PI * 2, PI / 6), i % 2 ? C.red : C.white, K.lx, ky + 6.2, K.lz);
    if (gfx > 0) for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2; gl.ball(0.14, K.lx + Math.cos(a) * (K.r + 0.4), ky + 5.3, K.lz + Math.sin(a) * (K.r + 0.4), [1, 0.95, 0.6], 4); }
    const cr = new Bd(s, 0);
    cr.cyl(K.r, K.r, 0.35, 0, 0.35, 0, C.wood, 24);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * PI * 2, x = Math.cos(a) * (K.r - 1.3), z = Math.sin(a) * (K.r - 1.3), col = [C.white, C.cream, C.pink, C.blue][i % 4];
      cr.box(0.5, 0.6, 1.5, x, 1.5, z, col, -a); cr.box(0.35, 0.5, 0.4, x + Math.cos(a + PI / 2) * 0.75, 2.0, z + Math.sin(a + PI / 2) * 0.75, col, -a);
      cr.cyl(0.05, 0.05, 4.6, x, 2.6, z, C.yellow, 4);
    }
    const crm = cr.mesh(R.M.body, 'funCarousel'); crm.position.set(K.lx, ky, K.lz); grp.add(crm);
    // brass-ring arm beside the carousel
    bd.box(0.2, 3.4, 0.2, K.lx + K.r + 1.4, ky + 1.7, K.lz, C.steel); bd.box(1.6, 0.12, 0.12, K.lx + K.r + 0.6, ky + 3.3, K.lz, C.steel);
    gl.add(new THREE.TorusGeometry(0.22, 0.05, 4, 10), [1, 0.8, 0.2], K.lx + K.r - 0.1, ky + 3.0, K.lz);
    // shooting gallery booth: counter, back wall, two rails
    const gy = bd.gy(10, GALLERY.lz);
    bd.box(16, 1.1, 0.8, 10, gy + 0.55, -18, C.red); bd.box(16, 4.5, 0.3, 10, gy + 2.25, GALLERY.lz - 4, C.blue);
    bd.box(0.3, 4.5, 8, 2, gy + 2.25, -22, C.blue); bd.box(0.3, 4.5, 8, 18, gy + 2.25, -22, C.blue); bd.box(16.6, 0.3, 8.6, 10, gy + 4.6, -22, C.yellow);
    for (const [rz, ry] of [[GALLERY.lz, 1.0], [GALLERY.lz - 1.6, 1.8]]) bd.box(15, 0.1, 0.1, 10, gy + ry, rz, C.steel);
    if (gfx > 0) bulbsAlong(gl, [2, gy + 4.4, -17.8], [18, gy + 4.4, -17.8], 14, 0);
    // targets: 12 tin cans (gallery) + 12 sky lanterns (the wheel ride), one instanced mesh
    const tg = inst(new THREE.CylinderGeometry(0.28, 0.32, 0.6, 8), R.M.instGlow, 24, 'funTargets');
    for (let i = 0; i < 24; i++) { tg.setColorAt(i, i < 12 ? COL.setRGB(...[C.red, C.yellow, C.green, C.white][i % 4]) : COL.setRGB(1, 0.62, 0.2)); setInst(tg, i, 0, -50, 0, 0, 0, 0); }
    grp.add(tg);
    const signs = signMesh(s, [['wheel', 12, 11, 0], ['carousel', -18, 17, 0], ['gallery', 10, -15, 0]], bd);
    const st = bd.mesh(R.M.body, 'funMela', true), glm = gl.mesh(R.M.glow, 'funMelaLights');
    for (const m of [st, glm, signs]) if (m) grp.add(m);
    // colliders: wheel deck, counter, booth walls, carousel platform, stalls
    const cl = (lx, lz, hw, hd, h) => colLocal(s, y0 + bd.gy(lx, lz), lx, lz, hw, hd, y0 + bd.gy(lx, lz) + h);
    cl(10, -18, 8, 0.4, 1.1); cl(10, GALLERY.lz - 4, 8, 0.2, 4.5); cl(K.lx, K.lz, 0.4, 0.4, 5);
    for (let i = 0; i < 6; i++) cl(-30 + i * 12, 32, 1.5, 0.5, 1);
    const S = { tg, gond, rotor, bulbs, crm, wa: 0, ca: 0, y0, wy, ky };
    return {
      grp, S,
      upd(dt) {
        if (!(A && A.kind === 'wheel')) S.wa += dt * 0.08;
        rotor.rotation.z = bulbs ? (bulbs.rotation.z = S.wa) : S.wa;
        for (let i = 0; i < W.n; i++) { const a = S.wa + i / W.n * PI * 2; setInst(gond, i, W.lx + Math.cos(a) * W.r, wy + W.hub + Math.sin(a) * W.r, W.lz, 0); }
        gond.instanceMatrix.needsUpdate = true;
        if (!(A && A.kind === 'carousel')) S.ca += dt * 0.6;
        crm.rotation.y = S.ca;
        if (!(A && A.kind === 'gallery')) { for (let i = 0; i < 12; i++) { const k = (i % 6) / 6, row = i < 6 ? 0 : 1; setInst(tg, i, galleryX(k, row, R.t), gy + (row ? 2.15 : 1.35), GALLERY.lz - row * 1.6, 0); } }
        tg.instanceMatrix.needsUpdate = true;
      },
    };
  }
  function galleryX(k, row, t) { const span = GALLERY.x1 - GALLERY.x0, u = ((k + t * (row ? -0.07 : 0.1)) % 1 + 1) % 1; return GALLERY.x0 + u * span; }

  // ---------- stunt park: ramps (drivable: I.groundAt is wrapped), a table-top, a hoop, fences ----------
  function buildStunt(s) {
    const y0 = stuntBase(), bd = new Bd(s, y0), gl = new Bd(s, y0), grp = newGroup(s, y0);
    groundPatch(bd, 2 * s.r, 2 * s.r, [0.13, 0.13, 0.13]);
    RAMPS.forEach((r, ri) => { const rb = RLIST[ri].y0 - y0; // prism along the ramp: sampled profile, both sides and the top
      const n = 12, c = Math.cos(r.yaw), sn = Math.sin(r.yaw);
      for (let i = 0; i < n; i++) {
        const u0 = i / n * r.len, u1 = (i + 1) / n * r.len, h0 = rampH(r, u0), h1 = rampH(r, u1), um = (u0 + u1) / 2, hm = (h0 + h1) / 2;
        const lz = r.len / 2 - um, cx = r.lx + sn * lz, cz = r.lz + c * lz, len = Math.hypot(u1 - u0, h1 - h0), tilt = Math.atan2(h1 - h0, u1 - u0);
        bd.box(r.w, 0.25, len, cx, rb + hm, cz, i % 2 ? C.yellow : C.black, r.yaw, -tilt);
        if (hm > 0.3) bd.box(r.w * 0.9, hm + 1, len * 0.9, cx, rb + hm / 2 - 0.5, cz, C.steel, r.yaw);
      }
    });
    const H = F.HOOP, hl = toLocal(s, H.x, H.z);
    gl.add(new THREE.TorusGeometry(H.r, 0.3, 6, 28), [1, 0.45, 0.1], hl[0], H.y - y0, hl[1]);
    const hb = bd.gy(hl[0], hl[1]), ph = H.y - y0 - hb; bd.box(0.4, ph, 0.4, hl[0] - H.r - 0.4, hb + ph / 2, hl[1], C.steel); bd.box(0.4, ph, 0.4, hl[0] + H.r + 0.4, hb + ph / 2, hl[1], C.steel);
    for (let i = -6; i <= 6; i++) for (const k of [-1, 1]) { bd.box(0.6, 0.9, 0.6, i * 11, bd.gy(i * 11, k * s.r) + 0.45, k * s.r, i % 2 ? C.red : C.white); if (Math.abs(i * 11) < s.r - 12) bd.box(0.6, 0.9, 0.6, k * s.r, bd.gy(k * s.r, i * 11) + 0.45, i * 11, i % 2 ? C.red : C.white); }
    const signs = signMesh(s, [['stunt', 0, 62, 0]], bd);
    for (const m of [bd.mesh(R.M.body, 'funStunt', true), gl.mesh(R.M.glow, 'funStuntHoop'), signs]) if (m) grp.add(m);
    return { grp };
  }

  // ---------- CNG race track: dirt ribbon with kerbs, tyre walls, start gantry, three AI CNGs ----------
  function cngGeo() {
    const b = new Bd(byId.kart, 0);
    b.box(1.3, 0.5, 2.6, 0, 0.55, 0, C.green); b.box(1.25, 0.9, 1.7, 0, 1.25, 0.3, C.green); b.box(1.3, 0.08, 2.0, 0, 1.74, 0.2, C.yellow);
    b.box(1.1, 0.5, 0.06, 0, 1.3, -0.62, C.black);
    for (const [x, z] of [[0, -1.05], [-0.6, 0.85], [0.6, 0.85]]) b.cyl(0.24, 0.24, 0.16, x, 0.24, z, C.black, 8, 0, 0, PI / 2);
    const g = I.mergeColored(b.p); for (const [q] of b.p) q.dispose(); return g;
  }
  function buildKart(s) {
    const y0 = I.heightAt(s.x, s.z), grp = newGroup(s, y0), bd = new Bd(s, y0);
    // ribbon in world space (the group is placed at the site, so subtract and unrotate)
    const pos = [], col = [], idx = [], n = KART.pts.length, w = KART.w / 2;
    for (let i = 0; i <= n; i++) {
      const p = KART.pts[i % n], q = KART.pts[(i + 1) % n], o = KART.pts[(i - 1 + n) % n], dx = q[0] - o[0], dz = q[1] - o[1], d = Math.hypot(dx, dz), nx = -dz / d, nz = dx / d;
      for (const k of [-w - 0.8, -w, w, w + 0.8]) {
        const x = p[0] + nx * k, z = p[1] + nz * k, l = toLocal(s, x, z);
        pos.push(l[0], I.heightAt(x, z) - y0 + 0.07, l[1]);
        const kerb = Math.abs(k) > w + 0.1, c = kerb ? (i % 2 ? C.red : C.white) : C.dirt; col.push(c[0], c[1], c[2]);
      }
      if (i < n) for (let j = 0; j < 3; j++) { const a = i * 4 + j; idx.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
    const rib = new THREE.Mesh(g, R.M.body); rib.name = 'funKartTrack'; rib.receiveShadow = true; rib.userData.noSplit = true; grp.add(rib);
    // tyre stacks along the outside, start gantry over the line
    const tyres = [];
    for (let i = 0; i < n; i += 2) {
      const p = KART.pts[i], q = KART.pts[(i + 1) % n], dx = q[0] - p[0], dz = q[1] - p[1], d = Math.hypot(dx, dz);
      for (const k of [-1, 1]) { const x = p[0] - dz / d * k * (w + 2.5), z = p[1] + dx / d * k * (w + 2.5), l = toLocal(s, x, z); if (Math.hypot(l[0], l[1]) > 8) tyres.push([l[0], I.heightAt(x, z) - y0, l[1]]); }
    }
    const ty = inst(new THREE.CylinderGeometry(0.45, 0.45, 0.9, 8), R.M.inst, tyres.length, 'funKartTyres');
    tyres.forEach((t, i) => { setInst(ty, i, t[0], t[1] + 0.45, t[2], 0); ty.setColorAt(i, i % 3 ? COL.setRGB(0.07, 0.07, 0.07) : COL.setRGB(0.8, 0.8, 0.8)); });
    ty.frustumCulled = true; ty.computeBoundingSphere(); grp.add(ty);
    const p0 = kartPoint(0), l0 = toLocal(s, p0[0], p0[1]), ly = I.heightAt(p0[0], p0[1]) - y0, hd = p0[2] - s.yaw;
    for (const k of [-1, 1]) bd.box(0.5, 6, 0.5, l0[0] + Math.cos(hd) * k * (w + 1.5), ly + 3, l0[1] - Math.sin(hd) * k * (w + 1.5), C.steel);
    bd.box(2 * w + 3, 1.2, 0.4, l0[0], ly + 6, l0[1], C.green, hd);
    for (let i = 0; i < 6; i++) bd.box(1, 0.06, 1, l0[0] + Math.cos(hd) * (i - 2.5) * 1.5, ly + 0.1, l0[1] - Math.sin(hd) * (i - 2.5) * 1.5, i % 2 ? C.black : C.white, hd);
    const signs = signMesh(s, [['kart', 0, 0, 0]], bd);
    grp.add(bd.mesh(R.M.body, 'funKart', true)); grp.add(signs);
    const ai = inst(cngGeo(), R.M.inst, 3, 'funKartAI');
    [0.2, 0.9, 0.55].forEach((h, i) => ai.setColorAt(i, COL.setHSL(0.33 + h * 0.15, 0.6, 0.5)));
    grp.add(ai);
    const S = { ai, y0 };
    const park = () => { for (let i = 0; i < 3; i++) { const p = kartPoint(-8 - i * 7), l = toLocal(s, p[0], p[1]), o = (i % 2 ? 2.2 : -2.2); setInst(ai, i, l[0] + Math.cos(p[2] - s.yaw) * o, I.heightAt(p[0], p[1]) - y0, l[1] - Math.sin(p[2] - s.yaw) * o, p[2] - s.yaw + PI); } ai.instanceMatrix.needsUpdate = true; };
    park();
    return { grp, S, park };
  }

  // ---------- balloon field: launch pad, the balloon (it flies during a ride), rings in the sky ----------
  function balloonGeo() {
    const b = new Bd(byId.balloon, 0), prof = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12, a = t * PI; prof.push(new THREE.Vector2(Math.max(0.6, Math.sin(a) * 7.5 * (t > 0.5 ? 1 : 0.65 + 0.35 * Math.sin(t * PI))), 7 + 13 * (1 - Math.cos(a)) / 2 * 1.1)); }
    const stripes = [C.red, C.yellow, C.green, C.white, C.orange, C.blue];
    for (let i = 0; i < 12; i++) b.add(new THREE.LatheGeometry(prof, 3, i / 12 * PI * 2, PI / 6), stripes[i % 6], 0, 0, 0);
    b.box(1.8, 1.1, 1.8, 0, 0.55, 0, C.wood);
    for (const [x, z] of [[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85]]) b.beam([x, 1.1, z], [x * 2.6, 7.6, z * 2.6], 0.04, C.rope);
    b.cyl(0.3, 0.3, 0.5, 0, 2.6, 0, C.steel, 6);
    const g = I.mergeColored(b.p); for (const [q] of b.p) q.dispose(); g.computeBoundingSphere(); return g;
  }
  // the ring course: pure, around the field (heights above the sea)
  const RINGS = (() => {
    const s = byId.balloon, out = [];
    for (let i = 0; i < 6; i++) { const a = -PI / 2 + i / 6 * PI * 2 * 0.85, d = 180 + (i % 2) * 120; out.push([Math.round(s.x + Math.cos(a) * d), 70 + (i % 3) * 35, Math.round(s.z + Math.sin(a) * d)]); }
    return out;
  })();
  F.RINGS = RINGS;
  function buildBalloon(s) {
    const y0 = I.heightAt(s.x, s.z), bd = new Bd(s, y0), grp = newGroup(s, y0);
    bd.cyl(6, 6.4, 0.4, 0, bd.gy(0, 0) + 0.2, 0, C.concrete, 20);
    for (const [x, z] of [[-9, -6], [9, -6], [-9, 6]]) { bd.cyl(0.08, 0.08, 6, x, bd.gy(x, z) + 3, z, C.white, 4); bd.box(0.05, 1, 1.6, x, bd.gy(x, z) + 5.4, z + 0.8, [C.red, C.green, C.yellow][Math.abs(x + z) % 3 | 0]); }
    bd.box(3, 1, 1.5, 7, bd.gy(7, 9) + 0.5, 9, C.wood); bd.person(7, 10.3, C.blue);
    const signs = signMesh(s, [['balloon', 0, 12, 0]], bd);
    grp.add(bd.mesh(R.M.body, 'funBalloonField', true)); grp.add(signs);
    const bal = new THREE.Mesh(balloonGeo(), R.M.body); bal.name = 'funBalloon'; bal.castShadow = R.gfx >= 2; bal.userData.noSplit = true;
    bal.position.set(0, bd.gy(0, 0) + 0.4, 0); grp.add(bal);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.6, 6), R.M.instGlow); fl.name = 'funBalloonFlame'; fl.position.set(0, 3.4, 0); fl.visible = false; bal.add(fl);
    const rg = inst(new THREE.TorusGeometry(11, 0.6, 6, 28), R.M.instGlow, RINGS.length, 'funBalloonRings');
    RINGS.forEach((r, i) => { setInst(rg, i, 0, -999, 0, 0, 0, 0); rg.setColorAt(i, COL.setRGB(1, 0.8, 0.2)); });
    rg.visible = false; R.scene.add(rg); // world space, only shown during a ride
    return { grp, S: { bal, fl, rg, home: bal.position.clone() } };
  }

  // ---------- lighthouse (baatighar): banded tower, gallery, lamp room, outside ladder ----------
  const LIGHT = { h: 24 };
  function buildLight(s) {
    const y0 = I.heightAt(s.x, s.z), bd = new Bd(s, y0), gl = new Bd(s, y0), grp = newGroup(s, y0), H = LIGHT.h;
    for (let i = 0; i < 6; i++) bd.cyl(2.6 - (i + 1) * 0.07, 2.6 - i * 0.07, H / 6, 0, (i + 0.5) * H / 6, 0, i % 2 ? C.white : C.red, 12);
    bd.cyl(3.3, 3.3, 0.3, 0, H - 0.15, 0, C.dark, 16);
    for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; bd.box(0.06, 1, 0.06, Math.cos(a) * 3.2, H + 0.5, Math.sin(a) * 3.2, C.dark); }
    bd.add(new THREE.TorusGeometry(3.2, 0.05, 3, 24), C.dark, 0, H + 1, 0, 0, PI / 2);
    gl.cyl(1.1, 1.1, 2.2, 0, H + 1.1, 0, [1, 0.95, 0.7], 10);
    bd.cyl(0.2, 1.4, 1.2, 0, H + 2.8, 0, C.red, 10);
    // ladder rungs on the +z face
    for (let y = 0.4; y < H; y += 0.45) bd.box(0.8, 0.05, 0.05, 0, y, 2.62, C.steel);
    bd.box(0.05, H, 0.05, -0.4, H / 2, 2.62, C.steel); bd.box(0.05, H, 0.05, 0.4, H / 2, 2.62, C.steel);
    const signs = signMesh(s, [['light', 0, 6.5, 0]], bd);
    for (const m of [bd.mesh(R.M.body, 'funLighthouse', true), gl.mesh(R.M.glow, 'funLighthouseLamp'), signs]) if (m) grp.add(m);
    // beam: a long thin cone, turning (night only)
    const beam = new THREE.Mesh(new THREE.ConeGeometry(4, 60, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }));
    beam.geometry.rotateZ(PI / 2); beam.geometry.translate(30, 0, 0); beam.position.set(0, H + 1.1, 0); beam.name = 'funLighthouseBeam'; grp.add(beam);
    addCol(s.x - 2.5, s.z - 2.5, s.x + 2.5, s.z + 2.5, y0, y0 + H, 'concrete');
    addCol(s.x - 1.1, s.z - 1.1, s.x + 1.1, s.z + 1.1, y0 + H, y0 + H + 2.4, 'metal');
    if (VG.Phys && VG.Phys.ladders) { const ld = { x0: s.x - 0.5, z0: s.z + 2.5, x1: s.x + 0.5, z1: s.z + 3.1, y0, y1: y0 + H + 0.35 }; VG.Phys.ladders.push(ld); R.ladders.push(ld); }
    return { grp, S: { beam, top: y0 + H }, upd(dt) { beam.rotation.y += dt * 0.8; beam.visible = night(); } };
  }
  const night = () => !!(VG.Sky && VG.Sky.state && VG.Sky.state.night);

  // ---------- picnic spot: mats, a basket, an umbrella, kites ----------
  function buildPicnic(s, act) {
    const y0 = I.heightAt(s.x, s.z), bd = new Bd(s, y0), grp = newGroup(s, y0);
    const mats = [C.red, C.blue, C.yellow];
    for (let i = 0; i < 3; i++) { const x = -5 + i * 5, z = (i % 2) * 3 - 3; bd.box(2.4, 0.04, 1.8, x, bd.gy(x, z) + 0.03, z, mats[i], i * 0.4); bd.box(0.6, 0.4, 0.4, x + 0.6, bd.gy(x, z) + 0.2, z, C.rope); }
    bd.cyl(0.04, 0.04, 2.4, 0, bd.gy(0, 0) + 1.2, 0, C.white, 4); for (let i = 0; i < 8; i++) bd.add(new THREE.CylinderGeometry(0.05, 1.6, 0.5, 3, 1, true, i / 8 * PI * 2, PI / 4), i % 2 ? C.orange : C.white, 0, bd.gy(0, 0) + 2.3, 0);
    for (let i = 0; i < 3; i++) bd.box(0.7, 0.7, 0.02, -6 + i * 3, bd.gy(-6 + i * 3, 5) + 0.4, 5, [C.pink, C.green, C.orange][i], 0, 0.3, PI / 4);
    bd.person(-5, -1, C.green); bd.person(5, -4, C.pink);
    const ty = bd.gy(-1, -8); for (const [x, z] of [[-6, -11], [4, -11], [-6, -5], [4, -5]]) bd.box(0.12, 3.2, 0.12, x, bd.gy(x, z) + 1.6, z, C.wood);
    for (let i = 0; i < 10; i++) bd.box(1.05, 0.06, 6.4, -6 + 0.5 + i * 1.02, ty + 3.25, -8, [C.red, C.yellow, C.green, C.white, C.blue][i % 5]);
    for (let i = 0; i < 10; i++) bd.box(1.0, 0.5, 0.04, -6 + 0.5 + i * 1.02, ty + 2.95, -11.2, [C.red, C.yellow, C.green, C.white, C.blue][(i + 2) % 5]);
    const signs = signMesh(s, [[act.id, 2, 3, 0]], bd);
    grp.add(bd.mesh(R.M.body, 'funPicnic')); grp.add(signs);
    return { grp };
  }

  // ---------- zipline: hilltop tower with a ladder, a cable down the hill, a landing pole ----------
  function buildZip(s) {
    const y0 = ZIP.ga, bd = new Bd(s, y0), grp = newGroup(s, y0), T = ZIP.tower;
    for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) bd.box(0.35, T, 0.35, x, T / 2, z, C.wood);
    for (let y = 3; y < T; y += 4) { bd.box(4.3, 0.15, 0.15, 0, y, -2, C.wood); bd.box(4.3, 0.15, 0.15, 0, y, 2, C.wood); bd.box(0.15, 0.15, 4.3, -2, y, 0, C.wood); }
    bd.box(4.8, 0.3, 4.8, 0, T - 0.15, 0, C.dark);
    for (const [x, z, w, d] of [[0, -2.4, 4.8, 0.08], [-2.4, 0, 0.08, 4.8], [2.4, 0, 0.08, 4.8]]) bd.box(w, 1.1, d, x, T + 0.55, z, C.wood);
    for (let y = 0.4; y < T; y += 0.45) bd.box(0.8, 0.05, 0.05, 0, y, 2.4, C.steel);
    // cable (world -> local)
    const al = [0, ZIP.ya - y0, 0];
    let prev = al;
    for (let i = 1; i <= 24; i++) { const c = F.cableAt(i / 24), l = toLocal(s, c[0], c[2]), p = [l[0], c[1] - y0, l[1]]; bd.beam(prev, p, 0.06, C.black); prev = p; }
    bd.box(0.4, 3, 0.4, 0, ZIP.ya - y0 - 1.5, 0, C.steel);
    const bl = toLocal(s, ZIP.b[0], ZIP.b[1]), by = I.heightAt(ZIP.b[0], ZIP.b[1]) - y0;
    bd.box(0.45, 4.2, 0.45, bl[0] + 1.2, by + 2.1, bl[1], C.steel); bd.box(4, 0.2, 4, bl[0], by + 0.1, bl[1], C.wood);
    const signs = signMesh(s, [['zip', 3.6, 3.2, 0], ['rope', bl[0] - 2.5, bl[1] + 2.5, 0]], bd);
    // the zip sign stands on the deck: raise it (its board was placed at ground level + 2.1)
    grp.add(bd.mesh(R.M.body, 'funZip', true)); grp.add(signs);
    addCol(s.x - 2.4, s.z - 2.4, s.x + 2.4, s.z + 2.4, y0, y0 + T, 'wood');
    if (VG.Phys && VG.Phys.ladders) { const ld = { x0: s.x - 0.5, z0: s.z + 2.4, x1: s.x + 0.5, z1: s.z + 3.0, y0, y1: y0 + T + 0.35 }; VG.Phys.ladders.push(ld); R.ladders.push(ld); }
    return { grp, cx: (ZIP.a[0] + ZIP.b[0]) / 2, cz: (ZIP.a[1] + ZIP.b[1]) / 2, reach: ZIP.len / 2 };
  }

  // ---------- waterfall: cascade ribbon (scrolling texture), pool, rocks, viewpoint deck, trail flags ----------
  function buildFalls(s) {
    const y0 = I.heightAt(s.x, s.z), bd = new Bd(s, y0), grp = newGroup(s, y0);
    const pos = [], uv = [], idx = [], P = FALLS.pts, nx = -FALLS.uz, nz = FALLS.ux;
    P.forEach((p, i) => {
      const wd = 3 + i * 0.25;
      for (const k of [-1, 1]) { const x = p[0] + nx * k * wd, z = p[1] + nz * k * wd, l = toLocal(s, x, z); pos.push(l[0], I.heightAt(x, z) - y0 + 0.35, l[1]); uv.push(k < 0 ? 0 : 1, i * 0.6); }
      if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
    const wf = new THREE.Mesh(g, R.M.falls); wf.name = 'funFalls'; wf.userData.noSplit = true; grp.add(wf);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(9, 24), R.M.pool); pool.rotation.x = -PI / 2; pool.position.set(0, bd.gy(0, 0) + 0.3, 0); pool.name = 'funFallsPool'; grp.add(pool);
    const r = I.rng(31);
    for (let i = 0; i < 26; i++) { const a = r() * PI * 2, d = 8 + r() * 4, x = Math.cos(a) * d, z = Math.sin(a) * d; bd.ball(0.8 + r() * 1.2, x, bd.gy(x, z) + 0.2, z, [0.4, 0.4, 0.38], 5); }
    P.forEach((p, i) => { if (i % 2) return; const l = toLocal(s, p[0], p[1]); for (const k of [-1, 1]) { const x = l[0] + nx * k * (4.5 + i * 0.25), z = l[1] + nz * k * (4.5 + i * 0.25); bd.ball(0.9, x, bd.gy(x, z) + 0.3, z, [0.35, 0.36, 0.33], 5); } });
    const v = toLocal(s, FALLS.view[0], FALLS.view[1]), vy = bd.gy(v[0], v[1]);
    bd.box(5, 0.3, 5, v[0], vy + 0.6, v[1], C.wood); for (const [x, z] of [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]]) bd.box(0.15, 1.6, 0.15, v[0] + x, vy + 0.8, v[1] + z, C.wood);
    FALLS.flags.forEach(f => { const l = toLocal(s, f[0], f[1]), fy = bd.gy(l[0], l[1]); bd.box(0.06, 2.4, 0.06, l[0], fy + 1.2, l[1], C.white); bd.box(0.04, 0.6, 0.9, l[0], fy + 2.1, l[1] + 0.45, C.red); });
    const signs = signMesh(s, [['falls', 0, 11, 0]], bd);
    grp.add(bd.mesh(R.M.body, 'funFallsRocks', true)); grp.add(signs);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3, 0.18, 4, 24), R.M.instGlow); ring.rotation.x = -PI / 2; ring.visible = false; ring.name = 'funFallsRing'; R.scene.add(ring);
    return { grp, S: { ring }, upd(dt) { R.M.falls.map.offset.y -= dt * 0.9; } };
  }

  // ---------- Futty football ground: striped pitch, lines, goals with nets, benches, keeper, ball ----------
  const PITCH = { w: 40, l: 64 };
  function buildFutty(s) {
    const y0 = I.heightAt(s.x, s.z), bd = new Bd(s, y0), grp = newGroup(s, y0), w = PITCH.w / 2, l = PITCH.l / 2;
    for (let i = 0; i < 8; i++) { const z = -l + (i + 0.5) * PITCH.l / 8; bd.box(PITCH.w + 6, 0.06, PITCH.l / 8, 0, bd.gy(0, z) + 0.05, z, i % 2 ? [0.07, 0.2, 0.05] : [0.09, 0.25, 0.06]); }
    const line = (x, z, sx, sz) => bd.box(sx, 0.03, sz, x, bd.gy(x, z) + 0.1, z, C.white);
    line(-w, 0, 0.12, PITCH.l); line(w, 0, 0.12, PITCH.l); line(0, -l, PITCH.w, 0.12); line(0, l, PITCH.w, 0.12); line(0, 0, PITCH.w, 0.12);
    for (const k of [-1, 1]) { line(-8, k * (l - 8), 0.12, 16); line(8, k * (l - 8), 0.12, 16); line(0, k * (l - 16), 16, 0.12); line(0, k * (l - 11), 0.4, 0.4); }
    bd.add(new THREE.TorusGeometry(6, 0.06, 3, 32), C.white, 0, bd.gy(0, 0) + 0.1, 0, 0, PI / 2);
    for (const k of [-1, 1]) { // goals: posts, bar, net (grid of thin boxes)
      const z = k * l, gy = bd.gy(0, z);
      bd.box(0.12, 2.44, 0.12, -3.66, gy + 1.22, z, C.white); bd.box(0.12, 2.44, 0.12, 3.66, gy + 1.22, z, C.white); bd.box(7.44, 0.12, 0.12, 0, gy + 2.44, z, C.white);
      for (let x = -3.6; x <= 3.6; x += 0.6) bd.box(0.02, 2.4, 0.02, x, gy + 1.2, z + k * 1.5, [0.85, 0.85, 0.85]);
      for (let y = 0.3; y < 2.44; y += 0.6) bd.box(7.3, 0.02, 0.02, 0, gy + y, z + k * 1.5, [0.85, 0.85, 0.85]);
      bd.box(7.3, 0.02, 1.5, 0, gy + 2.4, z + k * 0.75, [0.85, 0.85, 0.85]);
    }
    for (const k of [-1, 1]) { bd.box(1, 0.5, 12, k * (w + 5), bd.gy(k * (w + 5), 0) + 0.25, 0, C.wood); for (let i = 0; i < 4; i++) bd.person(k * (w + 5), -4 + i * 3, [C.red, C.yellow, C.blue, C.green][i]); }
    const signs = signMesh(s, [['penalty', 6, -12, 0]], bd);
    grp.add(bd.mesh(R.M.body, 'funFutty')); grp.add(signs);
    const kb = new Bd(s, 0);
    kb.box(0.5, 0.8, 0.3, 0, 0.4, 0, C.black); kb.box(0.6, 0.7, 0.35, 0, 1.15, 0, C.orange); kb.ball(0.14, 0, 1.65, 0, C.skin, 6);
    kb.box(1.6, 0.14, 0.14, 0, 1.35, 0, C.orange); kb.ball(0.12, -0.85, 1.35, 0, C.yellow, 4); kb.ball(0.12, 0.85, 1.35, 0, C.yellow, 4);
    const keeper = kb.mesh(R.M.body, 'funKeeper'); const gl = -l; keeper.position.set(0, bd.gy(0, gl + 0.6), gl + 0.6); grp.add(keeper);
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 1), new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.5 })); ball.name = 'funBall';
    ball.position.set(0, bd.gy(0, gl + 11) + 0.11, gl + 11); grp.add(ball);
    for (const k of [-1, 1]) colLocal(s, y0 + bd.gy(k * (w + 5), 0), k * (w + 5), 0, 0.5, 6, y0 + bd.gy(k * (w + 5), 0) + 0.5);
    return { grp, S: { keeper, ball, goalZ: gl, y0, gy: bd.gy(0, gl), spot: [0, bd.gy(0, gl + 11), gl + 11] } };
  }

  // ---------- fishing ghat: brick steps and a bamboo jetty into the water, a moored boat ----------
  function buildFish(s, act) {
    const isl = I.byId[s.island];
    let dx = s.x - isl.x, dz = s.z - isl.z; const d = Math.hypot(dx, dz); dx /= d; dz /= d;
    const y0 = Math.max(I.heightAt(s.x, s.z), 0.4), grp = newGroup(s, y0), bd = new Bd(s, y0);
    grp.rotation.y = 0; const ss = Object.assign({}, s, { yaw: 0 }); bd.s = ss;
    const yaw = Math.atan2(dx, dz); // jetty runs along +dir
    for (let i = 0; i < 9; i++) { const k = i * 2, x = dx * k, z = dz * k; bd.box(2.4, 0.15, 2.1, x, 1.2 - y0, z, C.wood, yaw); addCol(s.x + x - 1.2, s.z + z - 1.2, s.x + x + 1.2, s.z + z + 1.2, Math.min(0.9, y0), 1.27, 'wood'); if (i % 2 === 0) for (const o of [-1.1, 1.1]) bd.cyl(0.08, 0.08, 4, x + dz * o, -1, z - dx * o, C.dark, 5); }
    const bx = dx * 10 + dz * 3, bz = dz * 10 - dx * 3;
    bd.box(1.4, 0.6, 5.5, bx, 0.2 - y0, bz, C.blue, yaw); bd.box(1.2, 0.1, 5, bx, 0.52 - y0, bz, C.wood, yaw);
    bd.person(dx * 14, dz * 14, C.white);
    const signs = signMesh(ss, [[act.id, -dz * 2.4, dx * 2.4, yaw]], bd);
    grp.add(bd.mesh(R.M.body, 'funGhat')); grp.add(signs);
    return { grp, S: { dir: [dx, dz], end: [s.x + dx * 16, s.z + dz * 16] } };
  }

  // ---------- jump tower and the landing target ----------
  function buildJump(s) {
    const y0 = I.heightAt(s.x, s.z), bd = new Bd(s, y0), grp = newGroup(s, y0), T = 26;
    for (const [x, z] of [[-1.6, 10], [1.6, 10], [-1.6, 14], [1.6, 14]]) bd.box(0.25, T, 0.25, x, T / 2, z, C.steel);
    for (let y = 2; y < T; y += 3) { bd.beam([-1.6, y, 10], [1.6, y + 3, 10], 0.1, C.steel); bd.beam([-1.6, y, 14], [1.6, y + 3, 14], 0.1, C.steel); }
    bd.box(4.4, 0.3, 5.4, 0, T, 12, C.dark); bd.box(0.1, 2.5, 5, 2.2, T + 1.25, 12, C.green);
    const tl = toLocal(s, JUMP.x, JUMP.z), ty = bd.gy(tl[0], tl[1]);
    for (const [r, c] of [[12, C.white], [9, C.red], [6, C.white], [3, C.red], [1, C.yellow]]) bd.cyl(r, r, 0.04, tl[0], ty + 0.05 + (12 - r) * 0.004, tl[1], c, 32);
    bd.cyl(0.05, 0.05, 6, tl[0] + 14, ty + 3, tl[1], C.white, 4); bd.cyl(0.35, 0.12, 2, tl[0] + 14, ty + 5.4, tl[1] + 1, C.orange, 6, 0, PI / 2);
    const signs = signMesh(s, [['jump', 0, 8, 0]], bd);
    grp.add(bd.mesh(R.M.body, 'funJump', true)); grp.add(signs);
    colLocal(s, y0, 0, 12, 2, 2.4, y0 + T);
    return { grp };
  }

  // ---------- sniper hide (sandbag tower) and six steel plates ----------
  function buildSniper(s) {
    const y0 = I.heightAt(s.x, s.z), bd = new Bd(s, y0), grp = newGroup(s, y0), T = 3.2;
    for (let i = 0; i < 6; i++) bd.box(5.2 - i * 0.1, T / 6, 5.2 - i * 0.1, 0, (i + 0.5) * T / 6, 0, i % 2 ? [0.55, 0.5, 0.36] : [0.5, 0.45, 0.32]);
    for (const [x, z, w, d] of [[0, -2.4, 5, 0.6], [-2.4, 0, 0.6, 5], [2.4, 0, 0.6, 5]]) bd.box(w, 0.7, d, x, T + 0.35, z, [0.5, 0.45, 0.32]);
    for (let i = 0; i < 7; i++) bd.box(1.4, 0.3, 0.6, 0, i * 0.46 + 0.15, 3 + i * 0.6, [0.5, 0.45, 0.32]); // sandbag steps up to the hide
    const signs = signMesh(s, [['sniper', 3.4, 3, 0]], bd);
    const plates = inst(new THREE.CylinderGeometry(0.6, 0.6, 0.06, 14), R.M.instGlow, PLATES.length, 'funPlates');
    PLATES.forEach((p, i) => { const l = toLocal(s, p[0], p[1]), py = I.heightAt(p[0], p[1]) - y0; bd.box(0.12, 1.6, 0.12, l[0], py + 0.8, l[1], C.dark); plates.setColorAt(i, COL.setRGB(0.95, 0.55, 0.15)); });
    grp.add(bd.mesh(R.M.body, 'funSniper', true)); grp.add(signs); grp.add(plates);
    addCol(s.x - 2.6, s.z - 2.6, s.x + 2.6, s.z + 2.6, y0, y0 + T, 'sand');
    for (let i = 0; i < 7; i++) { const p = L(s, 0, 3 + i * 0.6); addCol(p[0] - 0.7, p[1] - 0.3, p[0] + 0.7, p[1] + 0.3, y0, y0 + i * 0.46 + 0.3, 'sand'); }
    const S = { plates, down: PLATES.map(() => 0), top: y0 + T };
    const pose = () => { PLATES.forEach((p, i) => { const l = toLocal(s, p[0], p[1]), py = I.heightAt(p[0], p[1]) - y0; setInst(plates, i, l[0], py + 1.9 - S.down[i] * 1.3, l[1], -s.yaw + 0.55, PI / 2 - S.down[i] * 1.2); }); plates.instanceMatrix.needsUpdate = true; };
    S.pose = pose; pose();
    return { grp, S, reach: 360 };
  }

  // ---------- golden mangoes: one instanced mesh, bobbing near the player ----------
  function buildMangoes() {
    const g = new THREE.SphereGeometry(0.32, 10, 8); g.scale(0.8, 1, 0.75);
    const m = inst(g, new THREE.MeshStandardMaterial({ color: 0xffc21a, emissive: 0x7a4a00, emissiveIntensity: 0.6, roughness: 0.4, metalness: 0.3 }), MANGOES.length, 'funMangoes');
    R.scene.add(m);
    return m;
  }

  // =====================================================================================================
  // activity runner
  // =====================================================================================================
  const Econ = () => (I.Econ && typeof I.Econ.add === 'function' ? I.Econ : null);
  const award = (xp, why) => { const M = I.Missions; if (M && M.award && xp > 0) safe('fun-xp', () => M.award(xp, why)); };
  function hudEl() {
    let el = $('funHud');
    if (!el) {
      const st = document.createElement('style');
      st.textContent = '#funHud{position:fixed;left:50%;top:15%;transform:translateX(-50%);z-index:8;pointer-events:none;text-align:center;font-family:Rajdhani,"Noto Sans Bengali",system-ui,sans-serif;color:#fff;text-shadow:0 2px 4px rgba(0,0,0,.85);display:none}' +
        '#funHud.on{display:block}#funHud .big{font-size:34px;font-weight:700;color:#ffd98a}#funHud .sm{font-size:16px;font-weight:600}#funHud .bar{width:240px;height:10px;margin:6px auto 0;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.5);display:none}#funHud .bar i{display:block;height:100%;background:linear-gradient(90deg,#7fe07f,#ffd34d,#ff6b4d)}' +
        '#funCanvas{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9;border-radius:10px;box-shadow:0 6px 30px rgba(0,0,0,.6);display:none;max-width:96vw}#funCanvas.on{display:block}';
      document.head.appendChild(st);
      el = document.createElement('div'); el.id = 'funHud'; el.innerHTML = '<div class="big"></div><div class="sm"></div><div class="bar"><i></i></div>'; document.body.appendChild(el);
    }
    return el;
  }
  function hud(big, sm, bar) {
    const el = hudEl(); el.classList.toggle('on', big !== null);
    if (big === null) return;
    if (el.children[0].textContent !== big) el.children[0].textContent = big;
    if (el.children[1].textContent !== (sm || '')) el.children[1].textContent = sm || '';
    el.children[2].style.display = bar >= 0 ? 'block' : 'none';
    if (bar >= 0) el.children[2].firstChild.style.width = Math.round(clamp(bar, 0, 1) * 100) + '%';
  }
  function canvasEl(on) {
    let cv = $('funCanvas');
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'funCanvas'; cv.width = 460; cv.height = 300; cv.addEventListener('pointerdown', (e) => { e.preventDefault(); if (VG.Game) VG.Game.input.pressed.KeyE = true; }); document.body.appendChild(cv); }
    cv.classList.toggle('on', !!on);
    return cv;
  }
  const keyName = () => { const G = VG.Game; return G && G.touch ? 'USE' : G && G.keyLabel ? G.keyLabel('use') : 'F'; };

  function useLabel(a) {
    const b = sv().best[a.id], low = LOWER[a.kind];
    const best = b === undefined ? '' : ' · best ' + (low ? (a.kind === 'kart' ? tfmt(b) : b.toFixed(1) + ' s') : a.kind === 'fish' ? b.toFixed(2) + ' kg' : Math.round(b));
    return `${a.name} · ${a.bn}${a.fee ? ' · ' + tk(a.fee) : ''}${best}`;
  }
  function begin(act) {
    const G = VG.Game, p = G.player;
    if (A || G.driving || !p.alive) return false;
    if (act.fee) { const e = Econ(); if (e && !e.spend(act.fee, act.name)) { banner('টাকা নাই · NOT ENOUGH CASH', 'Entry ' + tk(act.fee)); return false; } }
    A = { act, kind: act.kind, t: 0, score: 0, site: R.byId[act.site] };
    const ok = safe('fun-start', () => START[act.kind](A, G, p));
    if (ok === false) { if (act.fee && Econ()) Econ().add(act.fee, 'Refund'); end(); return false; }
    sv().plays[act.id] = (sv().plays[act.id] || 0); ding();
    return true;
  }
  // a stand-in for G.driving while a ride holds the body (rides move the player themselves)
  function take(hint) {
    const G = VG.Game, p = G.player;
    A.dv = { notVehicle: true, fun: true, kind: 'fun', pos: p.pos.clone(), vx: 0, vy: 0, vz: 0, speed: 0, yaw: p.yaw, spec: { name: A.act.name, bn: A.act.bn, hp: 100 }, health: 100, driver: p };
    G.driving = A.dv; G.driveHook = rideHook; G.vmRoot.visible = false; p.reload = null; p.ads = 0;
    I.setDriveHint && I.setDriveHint(hint || '');
  }
  function rideHook(dt, inp) {
    const G = VG.Game;
    if (!A || !A.dv || G.driving !== A.dv) { G.driveHook = null; return false; }
    const f = RIDE[A.kind]; if (f) f(A, dt, inp, G);
    if (A && A.dv) { const p = G.player; A.dv.pos.copy(p.pos); }
    return true;
  }
  function release(x, y, z) {
    const G = VG.Game, p = G.player;
    if (A && A.dv && G.driving === A.dv) { G.driving = null; G.driveHook = null; }
    if (A) A.dv = null;
    G.vmRoot.visible = true; I.setDriveHint && I.setDriveHint(''); I.panel.speed = ''; I.panel.bar = -1;
    if (x !== undefined) { p.pos.set(x, y, z); p.vel.set(0, 0, 0); p.onGround = true; }
    p.pitch = clamp(p.pitch, -0.5, 0.5);
  }
  function fpCam(x, y, z) { const G = VG.Game, p = G.player, cam = G.camera; p.pitch = clamp(p.pitch, -1.4, 1.4); cam.position.set(x, y, z); E3.set(p.pitch, p.yaw, 0, 'YXZ'); cam.quaternion.setFromEuler(E3); p.pos.set(x, y - 1.6, z); }
  function orbitCam(x, y, z, dist) {
    const G = VG.Game, p = G.player, cam = G.camera; p.pitch = clamp(p.pitch, -1.2, 0.6);
    const cx = -Math.sin(p.yaw) * Math.cos(p.pitch), cy = Math.sin(p.pitch), cz = -Math.cos(p.yaw) * Math.cos(p.pitch);
    cam.position.set(x - cx * dist, Math.max(y - cy * dist, I.groundAt(x - cx * dist, z - cz * dist) + 1), z - cz * dist); cam.lookAt(x, y, z);
  }
  function camRay() { const cam = VG.Game.camera, d = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion); return [cam.position.clone(), d]; }
  function rayT(o, d, cx, cy, cz, r) { const lx = o.x - cx, ly = o.y - cy, lz = o.z - cz, b = lx * d.x + ly * d.y + lz * d.z, c = lx * lx + ly * ly + lz * lz - r * r, D = b * b - c; if (D < 0) return -1; const t = -b - Math.sqrt(D); return t > 0 ? t : -1; }
  const pressedUse = (inp) => { const k = !!(inp.pressed.KeyE || inp.pressed.KeyF || inp.pressed.Space); if (k) { inp.pressed.KeyE = inp.pressed.KeyF = inp.pressed.Space = false; } return k; };
  function trigger(inp) { const m = !!inp.mouse[0], e = m && !A.mouseWas; A.mouseWas = m; return e; }

  // the end of an activity: reward score -> taka + XP; best value (times: lower)
  function done(rewardScore, bestValue, line) {
    const a = A; if (!a) return;
    const [taka, xp] = F.reward(a.kind, rewardScore);
    const isBest = record(sv(), a.act.id, bestValue === undefined ? rewardScore : bestValue); save();
    const e = Econ(); if (taka && e) e.add(taka, a.act.name);
    award(xp, a.act.name);
    banner((isBest ? 'নতুন রেকর্ড! · NEW BEST · ' : '') + (line || a.act.name.toUpperCase()), (taka ? '+' + tk(taka) + ' · ' : '') + '+' + xp + ' XP');
    say(isBest ? 'বাহ্ রে বাহ্! নতুন রেকর্ড!' : 'ভালা খেলছ, আবার আইও!', isBest ? 'Wow! A new record!' : 'Well played, come again!');
    a.result = { score: rewardScore, best: sv().best[a.act.id], taka, xp };
    end();
    R.last = a.result;
  }
  function end() { // cleanup of whatever the activity held
    const a = A; if (!a) return;
    const f = STOP[a.kind]; if (f) safe('fun-stop', () => f(a));
    if (a.dv) release();
    hud(null); canvasEl(false);
    A = null;
  }
  function abort(why) { if (!A) return; banner('শেষ · ' + A.act.name.toUpperCase(), why || 'Stopped'); end(); }

  const START = {}, RIDE = {}, STEP = {}, STOP = {};

  // ---------- ferris wheel: one turn (45 s); catch the sky lanterns from the gondola ----------
  START.wheel = (a) => {
    const m = a.site.S, r = I.rng(1 + (sv().plays.wheel || 0) * 7);
    m.wa = -PI / 2; a.lant = [];
    for (let i = 0; i < 12; i++) a.lant.push({ x: WHEEL.lx + (r() * 2 - 1) * 17, y: m.wy + 5 + r() * 22, z: WHEEL.lz + (r() < 0.5 ? -1 : 1) * (5 + r() * 9), ph: r() * 6, got: false });
    take(`[${keyName()}] / CLICK CATCH A LANTERN · LOOK AROUND`);
    say('নাগরদোলাত উডি ফানুস ধরো!', 'Up on the wheel, catch the lanterns!');
    return true;
  };
  RIDE.wheel = (a, dt, inp) => {
    const m = a.site.S, grp = a.site.grp, tg = m.tg;
    a.t += dt; m.wa = -PI / 2 + a.t / 45 * PI * 2;
    const sa = m.wa; V3.set(WHEEL.lx + Math.cos(sa) * WHEEL.r, m.wy + WHEEL.hub + Math.sin(sa) * WHEEL.r - 0.9, WHEEL.lz); grp.localToWorld(V3);
    fpCam(V3.x, V3.y, V3.z);
    const W2 = new THREE.Vector3();
    a.lant.forEach((l, i) => { l.y += dt * 0.25; const x = l.x + Math.sin(a.t * 0.4 + l.ph) * 1.5; setInst(tg, 12 + i, x, l.y, l.z, a.t + l.ph, 0, l.got ? 0 : 1.6); l.wx = x; });
    tg.instanceMatrix.needsUpdate = true;
    if (pressedUse(inp) | trigger(inp)) {
      const [o, d] = camRay(); let best = -1, bt = 70;
      a.lant.forEach((l, i) => { if (l.got) return; W2.set(l.wx, l.y, l.z); grp.localToWorld(W2); const t = rayT(o, d, W2.x, W2.y, W2.z, 1.5); if (t > 0 && t < bt) { bt = t; best = i; } });
      if (best >= 0) { a.lant[best].got = true; a.score++; popup('FANUSH · ফানুস', 1); ding(); }
    }
    hud(`${a.score} / 12 ফানুস`, `Nagordola · ${Math.ceil(45 - a.t)} s`, -1);
    if (a.t >= 45) { const p = L(a.site.s, WHEEL.lx, WHEEL.lz + 5.5); release(p[0], I.groundAt(p[0], p[1]) + 0.05, p[1]); done(a.score, a.score, `${a.score} LANTERNS · ${a.score}টা ফানুস`); }
  };
  STOP.wheel = (a) => { const tg = a.site.S.tg; for (let i = 12; i < 24; i++) setInst(tg, i, 0, -50, 0, 0, 0, 0); tg.instanceMatrix.needsUpdate = true; };

  // ---------- carousel: five turns; grab the brass ring as you pass the arm ----------
  START.carousel = (a) => { a.pass = -1; take(`[${keyName()}] GRAB THE RING AT THE ARM`); say('চরকিত বইয়া আংটি ধর!', 'Ride the chorki, grab the ring!'); return true; };
  RIDE.carousel = (a, dt, inp) => {
    const m = a.site.S, s = a.site.s; a.t += dt; m.ca += dt * 1.05;
    const ang = -m.ca, rr = CAROUSEL.r - 1.3; V3.set(CAROUSEL.lx + Math.cos(ang) * rr, m.ky + 2.6 + Math.sin(a.t * 3) * 0.25, CAROUSEL.lz + Math.sin(ang) * rr); a.site.grp.localToWorld(V3);
    fpCam(V3.x, V3.y, V3.z);
    const w = Math.atan2(Math.sin(ang), Math.cos(ang)), lap = Math.floor((m.ca + 0.35) / (PI * 2)), near = Math.abs(w) < 0.35;
    if (pressedUse(inp) | trigger(inp)) { if (near && a.pass !== lap) { a.pass = lap; const gold = (lap % 3) === 2; a.score += gold ? 2 : 1; popup(gold ? 'GOLD RING · সোনার আংটি' : 'RING · আংটি', gold ? 2 : 1); ding(); } else if (!near) a.pass = a.pass; }
    hud(`${a.score} আংটি · RINGS`, near ? 'NOW! · এখন!' : `Chorki · ${Math.ceil(32 - a.t)} s`, -1);
    if (a.t >= 32) { const p = L(s, CAROUSEL.lx + CAROUSEL.r + 3, CAROUSEL.lz + 3); release(p[0], I.groundAt(p[0], p[1]) + 0.05, p[1]); done(a.score, a.score, `${a.score} RINGS · আংটি`); }
  };

  // ---------- shooting gallery: 30 s, tin cans on two rails, your own gun ----------
  START.gallery = (a, G, p) => { a.shots = p.shots; a.down = new Array(12).fill(0); say('টিনের কৌটা ফালাও, ত্রিশ সেকেন্ড!', 'Knock down the tins, thirty seconds!'); return true; };
  STEP.gallery = (a, dt, G) => {
    const m = a.site.S, tg = m.tg, grp = a.site.grp, p = G.player, s = a.site.s; a.t += dt;
    const gy = I.heightAt(...L(s, 10, GALLERY.lz)) - m.y0, W2 = new THREE.Vector3();
    for (let i = 0; i < 12; i++) { const k = (i % 6) / 6, row = i < 6 ? 0 : 1; if (a.down[i] > 0) a.down[i] -= dt; setInst(tg, i, galleryX(k, row, a.t), gy + (row ? 2.15 : 1.35), GALLERY.lz - row * 1.6, 0, a.down[i] > 0 ? -1.4 : 0, 1); }
    tg.instanceMatrix.needsUpdate = true;
    while (p.shots > a.shots) {
      a.shots++;
      const [o, d] = camRay(); let best = -1, bt = 40;
      for (let i = 0; i < 12; i++) { if (a.down[i] > 0) continue; const k = (i % 6) / 6, row = i < 6 ? 0 : 1; W2.set(galleryX(k, row, a.t), gy + (row ? 2.15 : 1.35), GALLERY.lz - row * 1.6); grp.localToWorld(W2); const t = rayT(o, d, W2.x, W2.y, W2.z, 0.42); if (t > 0 && t < bt) { bt = t; best = i; } }
      if (best >= 0) { a.down[best] = 1.6; a.score++; popup('TIN · টিন', 1); }
    }
    hud(`${a.score} টিন · TINS`, `Bonduk khela · ${Math.ceil(30 - a.t)} s`, -1);
    const c = L(s, 10, -17); if (Math.hypot(p.pos.x - c[0], p.pos.z - c[1]) > 16) { abort('You walked away'); return; }
    if (a.t >= 30) done(a.score, a.score, `${a.score} TINS · ${a.score}টা টিন`);
  };

  // ---------- stunt park: 90 s in a 4x4, score airtime, height, the hoop, clean landings ----------
  START.stunt = (a, G, p) => {
    const V = VG.Vehicles; if (!V || !V.spawn) return false;
    const s = a.site.s, q = L(s, 0, 52), v = V.spawn(V.KINDS.offroader ? 'offroader' : 'jeep', q[0], I.groundAt(q[0], q[1]) + 0.5, q[1], s.yaw);
    if (!v) return false;
    V.enter(v, p); a.v = v; a.air = 0; a.peak = 0; a.hoop = false; a.away = 0;
    banner('স্টান্ট পার্ক · STUNT PARK', '90 s · jump the ramps, fly through the hoop');
    return true;
  };
  STEP.stunt = (a, dt, G) => {
    const v = a.v; a.t += dt;
    if (!v || v.removed || G.driving !== v) { a.away += dt; if (a.away > 4) { done(a.score, a.score, `${a.score} POINTS · পয়েন্ট`); return; } } else a.away = 0;
    if (v && !v.removed) {
      if (!v.onGround) {
        a.air += dt; a.peak = Math.max(a.peak, v.pos.y - I.groundAt(v.pos.x, v.pos.z, v.pos.y));
        const H = F.HOOP; if (Math.hypot(v.pos.x - H.x, v.pos.y + 0.8 - H.y, v.pos.z - H.z) < H.r) a.hoop = true;
      } else if (a.air > 0) {
        const js = F.stuntScore(a.air, a.peak, a.hoop, v.land || 0);
        if (js > 0) { a.score += js; popup(`AIR ${a.air.toFixed(1)} s${a.hoop ? ' · HOOP' : ''}`, js); ding(); }
        a.air = 0; a.peak = 0; a.hoop = false;
      }
    }
    hud(`${a.score} পয়েন্ট · POINTS`, `Stunt park · ${Math.ceil(90 - a.t)} s${a.air > 0.3 ? ' · AIR ' + a.air.toFixed(1) + ' s' : ''}`, -1);
    if (a.t >= 90) done(a.score, a.score, `${a.score} POINTS · পয়েন্ট`);
  };
  STOP.stunt = (a) => { const V = VG.Vehicles, G = VG.Game; if (a.v && V) { if (G.driving === a.v && V.exit) V.exit(a.v, true); if (V.remove && !a.v.driver) V.remove(a.v); } };

  // ---------- CNG race: three laps against three CNGs ----------
  START.kart = (a, G, p) => {
    const V = VG.Vehicles; if (!V || !V.spawn) return false;
    const k = kartPoint(-1), v = V.spawn('cng', k[0], I.groundAt(k[0], k[1]) + 0.4, k[1], k[2]);
    if (!v) return false;
    V.enter(v, p); a.v = v; a.prog = 0; a.last = kartProject(k[0], k[1]).s; a.count = 3; a.away = 0;
    a.ai = [{ s: -8, v: 14.6 }, { s: -15, v: 14.1 }, { s: -22, v: 13.7 }];
    say('তিন চক্কর, রেডি... গো!', 'Three laps, ready... go!', { bn: 'রেফারি', en: 'Starter' });
    return true;
  };
  STEP.kart = (a, dt, G) => {
    const v = a.v, s = a.site.s, m = a.site.S;
    if (a.count > 0) {
      a.count -= dt; const k = kartPoint(-1);
      if (v && !v.removed) { v.pos.x = k[0]; v.pos.z = k[1]; v.vx = v.vz = 0; v.speed = 0; v.yaw = k[2]; }
      hud(a.count > 0 ? String(Math.ceil(a.count)) : 'GO! · চলো!', 'CNG race · 3 laps', -1); return;
    }
    a.t += dt;
    if (!v || v.removed || G.driving !== v) { a.away += dt; if (a.away > 5) { abort('You left the CNG'); return; } } else a.away = 0;
    if (v && !v.removed) {
      const pr = kartProject(v.pos.x, v.pos.z); let d = pr.s - a.last; if (d < -KART.len / 2) d += KART.len; if (d > KART.len / 2) d -= KART.len;
      if (pr.off < 18) a.prog += d; a.last = pr.s;
    }
    const total = KART.len * 3;
    a.ai.forEach((o, i) => { const gap = o.s - a.prog, want = o.v * (gap > 40 ? 0.9 : gap < -40 ? 1.12 : 1); o.s += want * dt; const p = kartPoint(o.s), l = toLocal(s, p[0], p[1]), off = (i - 1) * 2.4; setInst(m.ai, i, l[0] + Math.cos(p[2] - s.yaw) * off, I.heightAt(p[0], p[1]) - m.y0, l[1] - Math.sin(p[2] - s.yaw) * off, p[2] - s.yaw + PI); });
    m.ai.instanceMatrix.needsUpdate = true;
    const place = 1 + a.ai.filter(o => o.s > a.prog).length, lap = Math.min(3, 1 + Math.floor(Math.max(0, a.prog) / KART.len));
    hud(`LAP ${lap}/3 · ${place}${['', 'st', 'nd', 'rd', 'th'][place]}`, `CNG race · ${tfmt(a.t)}`, clamp(a.prog / total, 0, 1));
    if (a.prog >= total) { const pl = place; done(pl, a.t, `${['', '1st', '2nd', '3rd', '4th'][pl]} · ${tfmt(a.t)}`); return; }
    if (a.t > 300) abort('Out of time');
  };
  STOP.kart = (a) => { STOP.stunt(a); const k = R.byId.kart; if (k && k.park) k.park(); };

  // ---------- hot-air balloon: burner up, vent down, steer through six rings; bail out with the use key ----------
  START.balloon = (a) => {
    const m = a.site.S; a.pos = m.bal.getWorldPosition(new THREE.Vector3()); a.vy = 0; a.hd = a.site.s.yaw; a.ring = 0;
    m.rg.visible = true; RINGS.forEach((r, i) => setInst(m.rg, i, r[0], r[1], r[2], Math.atan2(RINGS[(i + 1) % 6][0] - r[0], RINGS[(i + 1) % 6][2] - r[2]), 0, 1)); m.rg.instanceMatrix.needsUpdate = true;
    take(`W BURNER · S VENT · A/D STEER · [${keyName()}] JUMP OUT`);
    say('আগুন দেও, বেলুন উড়িবো!', 'Fire the burner, up we go!', { bn: 'বেলুনওয়ালা', en: 'Balloon pilot' });
    return true;
  };
  RIDE.balloon = (a, dt, inp, G) => {
    const m = a.site.S, d = inp.down, st = inp.stick, p = G.player; a.t += dt;
    const up = !!(d.KeyW || d.Space) || (st && st.y < -0.4), dn = !!(d.KeyS || d.KeyC) || (st && st.y > 0.4), turn = (d.KeyD ? 1 : 0) - (d.KeyA ? 1 : 0) + (st ? st.x : 0);
    if (pressedUse(inp) && !a.home) { const x = a.pos.x, y = a.pos.y + 0.6, z = a.pos.z; release(); p.pos.set(x, y, z); p.vel.set(-Math.sin(a.hd) * 4, 0, -Math.cos(a.hd) * 4); p.onGround = false; done(a.ring, a.ring, `${a.ring} RINGS · ${a.ring}টা রিং`); return; }
    if (a.home) { // autopilot back to the field
      const h = m.home.clone(); a.site.grp.localToWorld(h);
      const dx = h.x - a.pos.x, dz = h.z - a.pos.z, dd = Math.hypot(dx, dz);
      if (dd > 1) { const sp = Math.min(dd, 18 * dt); a.pos.x += dx / dd * sp; a.pos.z += dz / dd * sp; a.hd = Math.atan2(-dx, -dz); }
      a.pos.y += clamp((dd < 60 ? h.y : Math.max(h.y + 60, a.pos.y)) - a.pos.y, -6 * dt, 6 * dt);
      if (dd < 1.5 && a.pos.y - h.y < 0.3) { const q = L(a.site.s, 3, 7); release(q[0], I.groundAt(q[0], q[1]) + 0.05, q[1]); done(a.ring, a.ring, `${a.ring} RINGS · ${a.ring}টা রিং`); return; }
    } else {
      a.vy = clamp(a.vy + (up ? 2.6 : dn ? -2.8 : -0.5) * dt, -6, 6);
      a.hd -= turn * 0.45 * dt;
      a.pos.x += -Math.sin(a.hd) * 8 * dt; a.pos.z += -Math.cos(a.hd) * 8 * dt; a.pos.y += a.vy * dt;
      const g = I.groundAt(a.pos.x, a.pos.z) + 0.4, sea = Math.max(g, 0.6); if (a.pos.y < sea) { a.pos.y = sea; a.vy = Math.max(0, a.vy); }
      if (a.pos.y > 280) { a.pos.y = 280; a.vy = Math.min(0, a.vy); }
      const r = RINGS[a.ring];
      if (r && Math.hypot(a.pos.x - r[0], a.pos.y + 14 - r[1], a.pos.z - r[2]) < 12) { a.ring++; popup('RING · রিং', 1); ding(); for (let i = 0; i < RINGS.length; i++) m.rg.setColorAt(i, i < a.ring ? COL.setRGB(0.2, 0.9, 0.3) : i === a.ring ? COL.setRGB(1, 0.8, 0.2) : COL.setRGB(0.5, 0.4, 0.2)); m.rg.instanceColor.needsUpdate = true; }
      if (a.ring >= RINGS.length || a.t > 300) { a.home = true; banner(a.ring >= RINGS.length ? 'সব রিং! · ALL RINGS' : 'সময় শেষ · TIME UP', 'The pilot flies you home'); }
    }
    m.fl.visible = up && !a.home;
    const lp = a.pos.clone(); a.site.grp.worldToLocal(lp); m.bal.position.copy(lp); m.bal.rotation.y = a.hd - a.site.s.yaw;
    p.pos.set(a.pos.x, a.pos.y + 0.2, a.pos.z);
    orbitCam(a.pos.x, a.pos.y + 7, a.pos.z, 30);
    const nr = RINGS[a.ring];
    hud(`${a.ring}/${RINGS.length} রিং · RINGS`, a.home ? 'Heading home · বাড়ি ফিরছি' : `ALT ${Math.round(a.pos.y)} m · next ring ${nr ? Math.round(Math.hypot(nr[0] - a.pos.x, nr[2] - a.pos.z)) + ' m, ' + nr[1] + ' m up' : ''}`, -1);
  };
  STOP.balloon = (a) => { const m = a.site.S; m.rg.visible = false; m.bal.position.copy(m.home); m.bal.rotation.y = 0; m.fl.visible = false; };
  function balloonRadar(c, G, k) {
    if (!A || A.kind !== 'balloon' || A.home) return; const r = RINGS[A.ring]; if (!r) return;
    c.fillStyle = '#ffd34d'; c.beginPath(); c.arc(r[0], r[2], 7 / k, 0, PI * 2); c.fill();
  }

  // ---------- lighthouse: climb race up the outside ladder ----------
  START.light = (a) => { say('উপরে উঠো, ঘড়ি চলের!', 'Climb up, the clock is running!', { bn: 'বাতিঘরের রক্ষী', en: 'Keeper' }); return true; };
  STEP.light = (a, dt, G) => {
    const p = G.player, s = a.site.s, top = a.site.S.top; a.t += dt;
    hud(tfmt(a.t), 'Climb the ladder to the lamp gallery · সিঁড়ি বেয়ে উঠুন', clamp((p.pos.y - (top - LIGHT.h)) / LIGHT.h, 0, 1));
    if (p.pos.y > top - 0.4 && Math.hypot(p.pos.x - s.x, p.pos.z - s.z) < 4) { done(a.t, a.t, 'TOP IN ' + a.t.toFixed(1) + ' s'); return; }
    if (a.t > 120 || Math.hypot(p.pos.x - s.x, p.pos.z - s.z) > 40) abort('Out of time');
  };

  // ---------- falls: trail run past six flags up to the viewpoint ----------
  START.falls = (a) => { a.idx = 0; say('ঝর্ণার পাশ দি উপরে দৌড় দেও!', 'Run up beside the falls!'); return true; };
  STEP.falls = (a, dt, G) => {
    const p = G.player, ring = a.site.S.ring, pts = FALLS.flags.concat([FALLS.view]); a.t += dt;
    const q = pts[a.idx]; ring.visible = true; ring.position.set(q[0], I.groundAt(q[0], q[1]) + 0.3 + Math.sin(a.t * 3) * 0.1, q[1]);
    if (Math.hypot(p.pos.x - q[0], p.pos.z - q[1]) < 5) { a.idx++; ding(); if (a.idx >= pts.length) { done(a.t, a.t, 'VIEWPOINT IN ' + a.t.toFixed(1) + ' s'); return; } }
    hud(tfmt(a.t), `Flag ${Math.min(a.idx + 1, 6)}/6${a.idx >= 6 ? ' · the viewpoint!' : ''}`, a.idx / pts.length);
    if (a.t > 180) abort('Out of time');
  };
  STOP.falls = (a) => { a.site.S.ring.visible = false; };

  // ---------- zipline (down) and rope lift (up) ----------
  START.zip = (a) => { a.u = 0.004; a.v = 3; a.top = 0; take('S BRAKE · LOOK AROUND'); const G = VG.Game; G.player.yaw = Math.atan2(-(ZIP.b[0] - ZIP.a[0]), -(ZIP.b[1] - ZIP.a[1])); G.player.pitch = -0.25; say('ধরি রাখো, নামি যাইয়ের!', 'Hold on, down we go!'); return true; };
  RIDE.zip = (a, dt, inp, G) => {
    a.t += dt;
    const c0 = F.cableAt(a.u), c1 = F.cableAt(Math.min(1, a.u + 0.002)), ds = Math.hypot(c1[0] - c0[0], c1[1] - c0[1], c1[2] - c0[2]) || 1, sin = -(c1[1] - c0[1]) / ds;
    const brake = !!inp.down.KeyS || (inp.stick && inp.stick.y > 0.5);
    a.v = clamp(a.v + (9.81 * sin - 0.006 * a.v * a.v - (brake ? 7 : 0)) * dt, 2, 34); a.top = Math.max(a.top, a.v);
    a.u += a.v * dt / ZIP.len;
    const c = F.cableAt(Math.min(1, a.u)); fpCam(c[0], c[1] - 0.6, c[2]);
    I.panel.speed = `${Math.round(a.v * 3.6)}<small>KM/H · ZIPLINE</small>`;
    hud(tfmt(a.t), `Top speed ${Math.round(a.top * 3.6)} km/h`, a.u);
    if (a.u >= 1) { const b = ZIP.b; release(b[0] + 2, I.groundAt(b[0] + 2, b[1] - 2) + 0.05, b[1] - 2); done(1, a.t, `ZIPLINE · ${a.t.toFixed(1)} s · ${Math.round(a.top * 3.6)} KM/H`); }
  };
  function ropeLift() { // a free ride back up to the tower deck
    const G = VG.Game; if (A || G.driving) return;
    A = { act: { id: 'rope', kind: 'rope', name: 'Rope lift', bn: 'রোপ লিফট' }, kind: 'rope', t: 0, u: 1, site: R.byId.zip };
    take('ROPE LIFT · রোপ লিফট');
  }
  RIDE.rope = (a, dt) => {
    a.u -= 7 * dt / ZIP.len; const c = F.cableAt(Math.max(0, a.u)); fpCam(c[0], c[1] - 0.6, c[2]);
    hud('রোপ লিফট · ROPE LIFT', Math.round(a.u * 100) + '%', 1 - a.u);
    if (a.u <= 0) { const s = byId.zip; release(s.x, ZIP.ga + ZIP.tower + 0.05, s.z - 1); end(); }
  };

  // ---------- penalty shootout: five kicks; F sets the power (twice), the crosshair aims ----------
  START.penalty = (a, G, p) => { a.kick = 0; a.ph = 'aim'; a.pt = 0; p.yaw = a.site.s.yaw; p.pitch = -0.02; take(`AIM WITH THE CROSSHAIR · [${keyName()}] POWER, [${keyName()}] SHOOT`); say('গোলকিপাররে ফাঁকি দেও!', 'Fool the keeper!', { bn: 'ফুটি ভাই', en: 'Futty fan' }); return true; };
  RIDE.penalty = (a, dt, inp, G) => {
    const m = a.site.S, grp = a.site.grp, s = a.site.s, p = G.player;
    const st = inp.stick; if (st) { p.yaw -= st.x * dt * 0.8; p.pitch = clamp(p.pitch - st.y * dt * 0.5, -0.3, 0.4); }
    if (inp.down.KeyA) p.yaw += dt * 0.5; if (inp.down.KeyD) p.yaw -= dt * 0.5; if (inp.down.KeyW) p.pitch += dt * 0.3; if (inp.down.KeyS) p.pitch -= dt * 0.3;
    const cl = new THREE.Vector3(m.spot[0], m.spot[1] + 1.6, m.spot[2] + 3.2); grp.localToWorld(cl);
    fpCam(cl.x, cl.y, cl.z); a.pt += dt;
    const use = pressedUse(inp) | trigger(inp);
    if (a.ph === 'aim') {
      if (use) { a.ph = 'power'; a.pt = 0; }
      hud(`${a.score} গোল · GOALS`, `Kick ${a.kick + 1}/5 · aim, then ${keyName()}`, -1);
    } else if (a.ph === 'power') {
      a.pow = 0.5 - 0.5 * Math.cos(a.pt * PI / 0.75);
      if (use) {
        const [o, d] = camRay(); const ol = grp.worldToLocal(o.clone()), dl = d.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -s.yaw);
        const t = (m.goalZ - ol.z) / (dl.z || -1e-3), ax = ol.x + dl.x * t, ay = ol.y + dl.y * t - m.gy;
        const guess = [-2.2, 0, 2.2][Math.floor(Math.random() * 3)];
        a.res = penalty(ax, ay, a.pow, guess, 0.3); a.ph = 'fly'; a.pt = 0; a.kick++;
        if (a.res.res === 'goal') a.score++;
      }
      hud(`${a.score} গোল · GOALS`, `Kick ${a.kick + 1}/5 · ${keyName()} to shoot`, a.pow);
    } else {
      const r = a.res, k = clamp(a.pt / r.t, 0, 1), end2 = r.res === 'save' ? [r.kx, m.gy + Math.min(r.y, 1.6), m.goalZ + 0.7] : [r.x, m.gy + r.y, m.goalZ - (r.res === 'miss' ? 4 : 1)];
      m.ball.position.set(lerp(0, end2[0], k), lerp(m.spot[1] + 0.11, end2[1], k) + Math.sin(k * PI) * 0.6, lerp(m.spot[2], end2[2], k));
      const kx = r.kx !== undefined ? r.kx : lerp(0, r.x, 0.3); m.keeper.position.x = lerp(0, kx, clamp(a.pt / 0.45, 0, 1)); m.keeper.rotation.z = -Math.sign(kx) * clamp(a.pt / 0.45, 0, 1) * Math.min(1.2, Math.abs(kx) * 0.5);
      hud(r.res === 'goal' ? 'গোওওল! · GOAL!' : r.res === 'save' ? 'সেভ! · SAVED' : r.res === 'post' ? 'বারে লাগছে! · POST' : 'বাইরে · MISS', `${a.score} / ${a.kick}`, -1);
      if (a.pt > r.t + 1.4) {
        m.ball.position.set(0, m.spot[1] + 0.11, m.spot[2]); m.keeper.position.x = 0; m.keeper.rotation.z = 0;
        if (a.kick >= 5) { const q = L(s, 4, -8); release(q[0], I.groundAt(q[0], q[1]) + 0.05, q[1]); done(a.score, a.score, `${a.score}/5 GOALS · ${a.score}টা গোল`); return; }
        a.ph = 'aim'; a.pt = 0;
      }
    }
  };
  STOP.penalty = (a) => { const m = a.site.S; m.ball.position.set(0, m.spot[1] + 0.11, m.spot[2]); m.keeper.position.x = 0; m.keeper.rotation.z = 0; };

  // ---------- fishing: cast, wait, strike, reel (overlay); 60 s ----------
  START.fish = (a) => { a.ph = 'cast'; a.pt = 0; a.kg = 0; a.n = 0; a.log = []; a.rng = I.rng(5 + (sv().plays[a.act.id] || 0) * 13); take(`[${keyName()}] / CLICK · মাছ ধরেন`); canvasEl(true); say('বড়শি ফালাও, ধৈর্য ধর!', 'Cast the line, be patient!', { bn: 'জেলে', en: 'Fisherman' }); return true; };
  RIDE.fish = (a, dt, inp) => {
    a.t += dt; a.pt += dt; const use = pressedUse(inp) | trigger(inp), r = a.rng;
    if (a.ph === 'cast') { a.pow = 0.5 - 0.5 * Math.cos(a.pt * PI / 0.9); if (use) { a.dist = a.pow; a.ph = 'wait'; a.pt = 0; a.wait = 1.5 + r() * 3.5; } }
    else if (a.ph === 'wait') { if (a.pt > a.wait) { a.ph = 'bite'; a.pt = 0; } else if (use) { a.ph = 'cast'; a.pt = 0; a.msg = 'Too early! · তাড়াতাড়ি!'; } }
    else if (a.ph === 'bite') { if (use) { a.ph = 'reel'; a.pt = 0; a.ten = 0.5; a.prog = 0; a.low = 0; } else if (a.pt > 0.9) { a.ph = 'cast'; a.pt = 0; a.msg = 'It got away · পালাইছে'; } }
    else if (a.ph === 'reel') {
      if (use) a.ten += 0.2;
      a.ten -= dt * (0.32 + 0.25 * Math.sin(a.t * 5)); a.ten = Math.max(0, a.ten);
      if (a.ten > 0.3 && a.ten < 0.85) a.prog += dt * 0.28;
      a.low = a.ten < 0.08 ? a.low + dt : 0;
      if (a.ten > 1) { a.ph = 'cast'; a.pt = 0; a.msg = 'The line snapped! · সুতা ছিঁড়ছে!'; }
      else if (a.low > 1.6) { a.ph = 'cast'; a.pt = 0; a.msg = 'It slipped off · ছুটি গেছে'; }
      else if (a.prog >= 1) { const f = F.fishOf(r, a.dist); a.kg += f.i === 5 ? 0 : f.kg; a.n++; a.log.push(f); a.msg = `${f.bn} · ${f.en} ${f.i === 5 ? '' : f.kg + ' kg'}`; ding(); a.ph = 'cast'; a.pt = 0; }
    }
    drawFish(a);
    if (a.t >= 60) { a.kg = Math.round(a.kg * 100) / 100; done(a.kg, a.kg, `${a.n} FISH · ${a.kg} KG`); }
  };
  function drawFish(a) {
    const cv = canvasEl(true), g = cv.getContext('2d'), W = cv.width, H = cv.height;
    const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#9fd0ea'); sky.addColorStop(0.45, '#cfe8f0'); sky.addColorStop(0.46, '#2d6f86'); sky.addColorStop(1, '#123c4f'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.fillStyle = '#6b4a2b'; g.fillRect(0, H - 40, 120, 40);
    const fx = 140 + (a.dist || a.pow || 0) * 280, fy = H * 0.55 + (a.ph === 'bite' ? 10 + Math.sin(a.pt * 40) * 4 : Math.sin(a.t * 2) * 2);
    g.strokeStyle = '#eee'; g.lineWidth = 1; g.beginPath(); g.moveTo(60, H - 110); g.quadraticCurveTo(fx * 0.6, H * 0.2, fx, fy); if (a.ph !== 'cast') g.stroke();
    g.strokeStyle = '#5a3b1c'; g.lineWidth = 4; g.beginPath(); g.moveTo(30, H - 30); g.lineTo(60, H - 110); g.stroke();
    if (a.ph !== 'cast') { g.fillStyle = '#e33'; g.beginPath(); g.arc(fx, fy, 5, 0, 7); g.fill(); }
    g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = '700 20px Rajdhani, sans-serif'; g.fillText(`মাছ ধরা · FISHING · ${Math.ceil(60 - a.t)} s`, 12, 24);
    g.font = '600 15px Rajdhani, sans-serif'; g.fillText(`${a.n} fish · ${a.kg.toFixed(2)} kg`, 12, 44);
    const msg = a.ph === 'cast' ? `${keyName()}: cast (power)` : a.ph === 'wait' ? 'Wait for a bite…' : a.ph === 'bite' ? 'BITE! PRESS NOW! · টান দেন!' : `Reel: tap ${keyName()} to keep the line in the green`;
    g.textAlign = 'center'; g.font = '700 18px Rajdhani, sans-serif'; g.fillStyle = a.ph === 'bite' ? '#ffd34d' : '#fff'; g.fillText(msg, W / 2, H - 12);
    if (a.msg) { g.fillStyle = '#ffe9a8'; g.fillText(a.msg, W / 2, 70); }
    const bar = (x, y, w, v, lo, hi) => { g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x, y, w, 12); if (lo !== undefined) { g.fillStyle = 'rgba(127,224,127,.6)'; g.fillRect(x + w * lo, y, w * (hi - lo), 12); } g.fillStyle = '#ffd34d'; g.fillRect(x + w * clamp(v, 0, 1) - 2, y - 2, 4, 16); };
    if (a.ph === 'cast') bar(W - 200, 14, 180, a.pow || 0);
    if (a.ph === 'reel') { bar(W - 200, 14, 180, a.ten, 0.3, 0.85); g.fillStyle = '#7fe07f'; g.fillRect(W - 200, 34, 180 * a.prog, 6); }
  }

  // ---------- kite fight (ghuri): steer, tug to climb, cross a rival's string while tugging to cut it; 45 s ----------
  START.kite = (a) => { a.k = { x: 0.5, y: 0.5, e: 0 }; a.opp = [0, 1, 2].map(i => ({ x: 0.2 + i * 0.3, y: 0.3 + (i % 2) * 0.2, vx: (i - 1) * 0.08, ph: i * 2 })); a.cut = false; a.rng = I.rng(9 + (sv().plays[a.act.id] || 0)); take(`A/D STEER · [${keyName()}] TUG`); canvasEl(true); say('ঘুড়ি উড়াও, কাটি দেও!', 'Fly your kite, cut theirs!', { bn: 'পিকনিকের লোক', en: 'Picnicker' }); return true; };
  RIDE.kite = (a, dt, inp) => {
    a.t += dt; const k = a.k, d = inp.down, st = inp.stick, r = a.rng;
    const steer = (d.KeyD ? 1 : 0) - (d.KeyA ? 1 : 0) + (st ? st.x : 0) + ((VG.Game.player.lookDX || 0) * 0.01);
    VG.Game.player.lookDX = 0;
    if (pressedUse(inp) | trigger(inp)) k.e = 1;
    k.e = Math.max(0, k.e - dt * 1.6);
    k.x = clamp(k.x + (steer * 0.45 + Math.sin(a.t * 0.7) * 0.05) * dt, 0.05, 0.95);
    k.y = clamp(k.y + (k.e * 0.5 - 0.12) * dt, 0, 0.95);
    const anchor = [0.5, 0];
    for (const o of a.opp) {
      o.x += o.vx * dt + Math.sin(a.t + o.ph) * 0.05 * dt; o.y = clamp(o.y + Math.sin(a.t * 0.9 + o.ph) * 0.06 * dt, 0.2, 0.92);
      if (o.x < 0.08 || o.x > 0.92) o.vx = -o.vx;
      o.ax = o.ax !== undefined ? o.ax : (o.x < 0.5 ? 0.15 : 0.85);
      // my kite crossing the rival's string (segment from its anchor to the kite)
      const t = clamp((k.y) / Math.max(0.05, o.y), 0, 1), sx = lerp(o.ax, o.x, t), near = Math.abs(sx - k.x) < 0.03 && k.y < o.y;
      if (near && !o.hit) { o.hit = true; if (k.e > 0.35) { a.score++; popup('ভোকাট্টা! · CUT!', 1); ding(); o.x = r(); o.y = 0.85; o.ax = r() < 0.5 ? 0.15 : 0.85; } else if (r() < 0.45) a.cut = true; }
      if (!near) o.hit = false;
    }
    drawKite(a, anchor);
    if (a.cut || k.y <= 0 || a.t >= 45) done(a.score, a.score, a.cut ? 'YOUR KITE WAS CUT · ঘুড়ি কাটা গেছে' : `${a.score} KITES CUT · ${a.score}টা ঘুড়ি`);
  };
  function drawKite(a, anchor) {
    const cv = canvasEl(true), g = cv.getContext('2d'), W = cv.width, H = cv.height, X = (x) => x * W, Y = (y) => H - 30 - y * (H - 60);
    const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#5fa8e0'); sky.addColorStop(1, '#d9eef7'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.fillStyle = '#3f7d3a'; g.fillRect(0, H - 30, W, 30);
    const kite = (x, y, col, ax) => { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1; g.beginPath(); g.moveTo(X(ax), H - 30); g.lineTo(X(x), Y(y)); g.stroke(); g.fillStyle = col; g.beginPath(); g.moveTo(X(x), Y(y) - 14); g.lineTo(X(x) + 11, Y(y)); g.lineTo(X(x), Y(y) + 14); g.lineTo(X(x) - 11, Y(y)); g.closePath(); g.fill(); };
    a.opp.forEach((o, i) => kite(o.x, o.y, ['#7a1fa2', '#0d6b3a', '#a0461a'][i], o.ax !== undefined ? o.ax : 0.15));
    kite(a.k.x, a.k.y, a.k.e > 0.35 ? '#ff3b3b' : '#ffcf33', anchor[0]);
    g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = '700 20px Rajdhani, sans-serif'; g.fillText(`ঘুড়ি কাটাকাটি · KITE FIGHT · ${Math.ceil(45 - a.t)} s`, 12, 24);
    g.font = '600 15px Rajdhani, sans-serif'; g.fillText(`${a.score} cut · tug (${keyName()}) as you cross a string`, 12, 44);
  }

  // ---------- skydive: a lift to 650 m, free fall, land on the target ----------
  START.jump = (a, G, p) => {
    const Air = VG.Air; if (!Air || !Air.startChute) return false;
    const x = JUMP.x - 180, z = JUMP.z + 240, y = I.groundAt(x, z) + 650;
    p.pos.set(x, y, z); p.vel.set(0, 0, 0);
    a.chute = Air.startChute(p, { x, y, z, vx: 0, vy: 0, vz: 0, yaw: Math.atan2(-(JUMP.x - x), -(JUMP.z - z)) });
    if (!a.chute) return false;
    banner('স্কাইডাইভ · SKYDIVE', (G.touch ? 'JUMP' : 'SPACE / ' + keyName()) + ' OPENS THE CHUTE · LAND ON THE TARGET');
    say('লাফ দেও! টার্গেটে নামিবা!', 'Jump! Land on the target!', { bn: 'জাম্প মাস্টার', en: 'Jump master' });
    return true;
  };
  STEP.jump = (a, dt, G) => {
    const p = G.player, Air = VG.Air; a.t += dt;
    const d = Math.hypot(p.pos.x - JUMP.x, p.pos.z - JUMP.z);
    hud(`${Math.round(d)} m`, `Target ${Math.round(d)} m · ALT ${Math.round(p.pos.y - I.groundAt(p.pos.x, p.pos.z))} m`, -1);
    if (!p.alive) { abort('Hard landing'); return; }
    if (G.driving !== a.chute && Air.chute !== a.chute) done(F.chuteScore(d), F.chuteScore(d), d < 60 ? `${d.toFixed(1)} M FROM THE CENTRE` : 'OFF TARGET');
  };
  function jumpRadar(c) { if (!A || A.kind !== 'jump') return; c.strokeStyle = '#ff5fa2'; c.lineWidth = 3; c.beginPath(); c.arc(JUMP.x, JUMP.z, JUMP.r, 0, PI * 2); c.stroke(); }

  // ---------- sniper challenge: six plates, 75 s ----------
  START.sniper = (a, G, p) => {
    a.shots = p.shots; const S = a.site.S; S.down = PLATES.map(() => 0); S.pose();
    if (p.switchTo) safe('fun-sniper', () => p.switchTo('sniper'));
    const am = p.ammo && p.ammo.sniper; if (am && am.res !== undefined) am.res = Math.max(am.res, 20);
    say('ছয়টা প্লেট, পঁচাত্তর সেকেন্ড। নিশ্বাস ধরি রাখো।', 'Six plates, seventy-five seconds. Hold your breath.', { bn: 'ওস্তাদ', en: 'Instructor' });
    return true;
  };
  STEP.sniper = (a, dt, G) => {
    const p = G.player, S = a.site.S, s = a.site.s, y0 = I.heightAt(s.x, s.z); a.t += dt;
    while (p.shots > a.shots) {
      a.shots++;
      const [o, d] = camRay(); let best = -1, bt = 500;
      PLATES.forEach((q, i) => { if (S.down[i]) return; const t = rayT(o, d, q[0], I.heightAt(q[0], q[1]) + 1.9, q[1], 0.8); if (t > 0 && t < bt) { bt = t; best = i; } });
      if (best >= 0) { S.down[best] = 1; a.score++; popup(`PLATE ${Math.round(bt)} m`, 1); ding(); S.pose(); }
    }
    hud(`${a.score}/6 প্লেট · PLATES`, `Sniper challenge · ${Math.ceil(75 - a.t)} s · 3 = AX-50`, -1);
    if (Math.hypot(p.pos.x - s.x, p.pos.z - s.z) > 25) { abort('You left the hide'); return; }
    if (a.score >= 6 || a.t >= 75) done(a.score, a.score, `${a.score}/6 PLATES · প্লেট`);
    void y0;
  };
  STOP.sniper = (a) => { const S = a.site.S; S.down = PLATES.map(() => 0); S.pose(); };

  // ---------- golden mangoes ----------
  function tickMangoes(dt, G) {
    const m = R.mango; if (!m) return;
    R.mangoT -= dt; if (R.mangoT > 0) return; R.mangoT = 0.2;
    const p = G.driving ? G.driving.pos : G.player.pos, found = sv().found; let any = false;
    MANGOES.forEach((q, i) => {
      const d = Math.hypot(q[0] - p.x, q[1] - p.z), got = found.indexOf(i) >= 0, near = !got && d < 140;
      if (near) any = true;
      setInst(m, i, q[0], I.groundAt(q[0], q[1]) + 0.8 + Math.sin(R.t * 2 + i) * 0.15, q[1], R.t + i, 0, near ? 1 : 0);
      if (!got && d < (G.driving ? 3.5 : 2) && G.player.alive) {
        found.push(i); save();
        const [taka, xp] = F.reward('mango', 1), e = Econ(); if (e) e.add(taka, 'Golden mango'); award(xp, 'Golden mango');
        const all = found.length >= MANGOES.length; if (all && e) e.add(5000, 'All golden mangoes');
        banner('সোনার আম! · GOLDEN MANGO', `${found.length}/${MANGOES.length}` + (all ? ' · ALL FOUND! +' + tk(5000) : ''));
        say('সোনার আম পাইলাম!', 'A golden mango!', { bn: 'আপনি', en: 'You' });
      }
    });
    m.instanceMatrix.needsUpdate = true; m.visible = any;
  }

  // =====================================================================================================
  // hook: start / stop / tick
  // =====================================================================================================
  const BUILD = { mela: buildMela, stunt: buildStunt, kart: buildKart, balloon: buildBalloon, light: buildLight, picnic: buildPicnic, zip: buildZip, falls: buildFalls, futty: buildFutty, fish: buildFish, jump: buildJump, sniper: buildSniper };
  function start(world) {
    stop();
    R = { scene: world.scene, gfx: world.gfx | 0, sites: [], byId: {}, cols: [], ladders: [], uses: [], t: 0, visT: 0, mangoT: 0 };
    R.atlas = atlasTex(); R.M = mats();
    for (const s of SITES) {
      const act = ACTS.find(a => a.site === s.id);
      const o = safe('fun-build-' + s.id, () => BUILD[s.kind](s, act));
      if (!o) continue;
      Object.assign(o, { s, id: s.id, cx: o.cx !== undefined ? o.cx : s.x, cz: o.cz !== undefined ? o.cz : s.z, reach: o.reach || s.r });
      R.scene.add(o.grp); R.sites.push(o); R.byId[s.id] = o;
    }
    // use prompts at every sign (the zipline starts on its tower deck)
    for (const a of ACTS) {
      if (!R.byId[a.site]) continue;
      let x = a.x, z = a.z, y = I.groundAt(x, z) + 1;
      if (a.kind === 'zip') { x = byId.zip.x; z = byId.zip.z - 1; y = ZIP.ga + ZIP.tower + 1; }
      if (a.kind === 'fish') { const S = R.byId[a.site].S; x = S.end[0] - S.dir[0] * 4; z = S.end[1] - S.dir[1] * 4; y = Math.max(I.groundAt(x, z), 1.2) + 1; }
      R.uses.push(I.use({ x, y, z, r: a.kind === 'zip' ? 3.2 : 3, h: 2.8, get label() { return useLabel(a); }, fn: () => begin(a), ok: () => !A }));
    }
    R.uses.push(I.use({ x: ZIP.b[0] - 1, y: I.groundAt(ZIP.b[0], ZIP.b[1]) + 1, z: ZIP.b[1] + 1, r: 3.5, h: 2.8, label: 'Rope lift to the zipline tower · রোপ লিফট', fn: ropeLift, ok: () => !A }));
    R.mango = buildMangoes();
    safe('fun-trees', clearTrees);
    // ramps: vehicles read I.groundAt, walkers P.groundAt (both chained, restored on stop)
    R.g0 = I.groundAt; I.groundAt = R.gI = function (x, z, y) { const h = R.g0(x, z, y), r = rampAt(x, z); return r > h && (y === undefined || y > r - 2.5) ? r : h; };
    const P = VG.Phys;
    if (P && P.groundAt) { R.p0 = P.groundAt; P.groundAt = R.pI = function (x, z, y) { const h = R.p0(x, z, y), r = rampAt(x, z); return r > h && (y === undefined || y > r - 2.5) ? r : h; }; }
    if (I.radarExtra) { I.radarExtra.push(balloonRadar, jumpRadar); }
    F.ready = true;
  }
  function clearTrees() { // hide palms / trees standing in a site (instances scaled to zero, colliders off)
    const fp = footprints().filter(f => f.r > 3);
    const inside = (x, z) => fp.some(f => (x - f.x) * (x - f.x) + (z - f.z) * (z - f.z) < (f.r + 3) * (f.r + 3));
    const Mx = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0), q = new THREE.Vector3();
    R.scene.traverse((o) => {
      if (!o.isInstancedMesh || !o.name || o.name.indexOf('isTrees-') !== 0) return;
      let hit = false;
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, Mx); q.setFromMatrixPosition(Mx); if (inside(q.x, q.z)) { o.setMatrixAt(i, zero); hit = true; } }
      if (hit) o.instanceMatrix.needsUpdate = true;
    });
    const P = VG.Phys; if (P && P.query) for (const f of fp) for (const b of P.query(f.x - f.r, f.z - f.r, f.x + f.r, f.z + f.r)) if (b.tree && inside((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2)) b.dead = true;
  }
  function stop() {
    if (!R) return;
    if (A) { const a = A; A = null; const f = STOP[a.kind]; if (f) safe('fun-stop', () => f(a)); }
    hud(null); canvasEl(false);
    for (const rm of R.uses) safe('fun', rm);
    for (const b of R.cols) b.dead = true;
    if (VG.Phys && VG.Phys.ladders) for (const l of R.ladders) { const i = VG.Phys.ladders.indexOf(l); if (i >= 0) VG.Phys.ladders.splice(i, 1); }
    if (I.groundAt === R.gI) I.groundAt = R.g0;
    if (VG.Phys && R.pI && VG.Phys.groundAt === R.pI) VG.Phys.groundAt = R.p0;
    if (I.radarExtra) for (const f of [balloonRadar, jumpRadar]) { const i = I.radarExtra.indexOf(f); if (i >= 0) I.radarExtra.splice(i, 1); }
    const kill = (o) => { o.traverse((q) => { if (q.geometry) q.geometry.dispose(); if (q.material && !Object.values(R.M).includes(q.material)) q.material.dispose(); }); if (o.parent) o.parent.remove(o); };
    for (const o of R.sites) { kill(o.grp); if (o.S && o.S.rg) kill(o.S.rg); if (o.S && o.S.ring) kill(o.S.ring); }
    if (R.mango) kill(R.mango);
    for (const k in R.M) R.M[k].dispose(); R.atlas.dispose();
    save(); R = null; F.ready = false;
  }
  function tick(dt, real, G) {
    if (!R || !(dt > 0)) return;
    dt = Math.min(dt, 0.1); R.t += dt;
    const cam = G.camera.position, view = VIEW[R.gfx] || 300;
    R.visT -= real > 0 ? Math.min(real, 1) : dt;
    if (R.visT <= 0) { R.visT = 0.25; for (const o of R.sites) { const d = Math.hypot(o.cx - cam.x, o.cz - cam.z); o.grp.visible = d < view + o.reach; o.near = d < view * 0.7 + o.reach; } }
    for (const o of R.sites) if (o.upd && o.grp.visible && o.near) o.upd(dt);
    if (A && STEP[A.kind]) safe('fun-step', () => STEP[A.kind](A, dt, G));
    if (A && !G.player.alive && A.dv) abort('Ouch');
    tickMangoes(dt, G);
  }
  I.hooks.push({ name: 'fun', start, stop, tick });

  // ---------- tools: stats, playtests ----------
  F.sites = SITES; // (pure table; built sites: F.built())
  F.built = () => (R ? R.sites.map(o => o.id) : []);
  F.stats = () => {
    if (!R) return null;
    R.visT = 0; tick(1e-3, 0, VG.Game); // refresh the distance culling now
    const out = {};
    for (const o of R.sites) { let n = 0; if (o.grp.visible) o.grp.traverseVisible((q) => { if (q.isMesh) n++; }); out[o.id] = n; }
    return { sites: out, active: A ? A.kind : null };
  };
  F.current = () => (A ? { kind: A.kind, t: A.t, score: A.score } : null);
  F.lastResult = () => (R ? R.last : null);
  F.abort = () => abort('Stopped');
  // playtest(actId): walk to the sign and press use through G.input; playtest(actId, 'finish'): play it to the end
  F.playtest = async function (id, phase) {
    const G = VG.Game, a = F.act(id), p = G.player, frame = () => new Promise(r => requestAnimationFrame(() => r()));
    if (!a || !R) return { err: 'no activity' };
    if (!phase) {
      if (A) abort('Restart');
      const e = Econ(); if (e && e.balance() < 500) e.add(1000, 'Playtest');
      let x = a.x, z = a.z + 1.2, y = I.groundAt(x, z);
      if (a.kind === 'zip') { x = byId.zip.x; z = byId.zip.z - 1; y = ZIP.ga + ZIP.tower; }
      if (a.kind === 'fish') { const S = R.byId[a.site].S; x = S.end[0] - S.dir[0] * 4; z = S.end[1] - S.dir[1] * 4; y = Math.max(I.groundAt(x, z), 1.2); }
      p.pos.set(x, y + 0.05, z); p.vel.set(0, 0, 0); p.yaw = 0; p.pitch = 0;
      await frame(); await frame();
      G.input.pressed.KeyE = true;
      await frame(); await frame(); await frame();
      return { started: F.current(), label: useLabel(a) };
    }
    // finish: drive the ride with simulated input (rides run in the game step; G._sim does not run module ticks)
    const press = () => { G.input.pressed.KeyE = true; };
    const sim = (s) => { for (let i = 0; i < s * 30 && A; i++) { G.now += 1 / 30; if (G.driveHook) G.driveHook(1 / 30, G.input, G.now); tick(1 / 30, 1 / 30, G); G.input.pressed = {}; } };
    if (A && A.kind === 'penalty') { for (let k = 0; k < 5 && A; k++) { press(); sim(0.3); p.yaw += (k % 2 ? 0.12 : -0.12); press(); sim(0.1); sim(2.6); } }
    else if (A && A.kind === 'wheel') { for (let k = 0; k < 60 && A; k++) { sim(0.5); const W2 = new THREE.Vector3(); const l = A && A.lant.find(q => !q.got); if (l) { W2.set(l.wx || l.x, l.y, l.z); A.site.grp.localToWorld(W2); G.camera.lookAt(W2); E3.setFromQuaternion(G.camera.quaternion, 'YXZ'); p.yaw = E3.y; p.pitch = E3.x; press(); sim(1 / 30); } } sim(20); }
    else if (A && A.kind === 'stunt') { G.input.down.KeyW = true; sim(12); G.input.down.KeyW = false; const sc = A ? A.score : null; sim(90); return { stuntScore: sc, result: R.last, best: sv().best[id] }; }
    else sim(80);
    return { result: R.last, cur: F.current(), best: sv().best[id], cash: Econ() ? Econ().balance() : null };
  };
})(typeof window !== 'undefined' ? window : globalThis);
