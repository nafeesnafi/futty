// Islands interiors: what is inside the enterable buildings. A school (classrooms, staff room, a flag corner and
// a playground with a small Shaheed Minar), the hospital (reception, queue benches, pharmacy, waiting TV, wards
// with curtained beds and IV stands, an operating theatre), Padma Bank (teller counters behind glass, queue
// barriers, an ATM wall, manager cabins, the vault), apartment towers (flats with living rooms, kitchens,
// bedrooms with mosquito nets and steel almirahs, bathrooms, balconies; the Lalbagh Lane safehouse is the
// player's own flat), and homes: tin and bamboo village and beach houses (charpai, clay stove, water pots) and
// a few concrete town houses at the port. Every name is invented.
//
// How it hooks in: buildings.js calls VG.Interiors.onPlan(X) at the end of plan(), after every building is
// finished (world coordinates). onPlan types buildings, drops the office desks of typed towers (b.fur ranges),
// adds the school and the homes (own rng, never the layout's), and adds furniture colliders (inner: true, so
// buildings.js switches them with the rest of the interior). The visuals are generated again at runtime, only
// for the building the player is in or next to and only the floors around the player's: one merged mesh per
// material (furniture, lamps, wall pictures from one canvas atlas, lit screens, glass and nets) plus instanced
// ceiling fans and clay pots. A few point lights follow the lit rooms near the player (none at gfx 0).
// Use key: room lights, TVs, the school bell, the ATM wall, the vault (locked), your own bed (sleep and save, the
// wardrobe). The caretaker at an apartment tower's lobby desk rents (30 minutes of play) or sells flat 1A on floor 1;
// once it is yours it is furnished as a home (lights on, the bed's panel) like the Lalbagh Lane safehouse.
//
// Public:
//   VG.Interiors.onPlan(X)                 the buildings.js hook (pure)
//   VG.Interiors.floor(b, k, mode)         generate floor k of a typed building: 'cols' or 'vis' (pure)
//   VG.Interiors.spots(list?) -> {school, hospital, bank, apartment, home, ...: {x, y, z, yaw, id}}
//   VG.Interiors.bank -> {id, vault: {x, y, z}, guards: [{x, y, z, yaw}], tellers: [...]}   (a later heist)
//   VG.Interiors.state() -> runtime state (tests, tools)
(function (root) {
  const VG = root.VG = root.VG || {};
  const I = VG.Islands, B = VG.Buildings;
  if (!I || !I.heightAt || !B || !B._test) return;
  const IN = VG.Interiors = VG.Interiors || {};
  const FH = B.FH, SL = B.SL, CORE_W = B.CORE_W, WELL_W = B.WELL_W, LAND = B.LAND, RUN = B.RUN;
  const CH = FH - SL; // room height
  const xf = B._test.xf;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rng = I.rng;

  // ---------- colours (linear) ----------
  const C = {
    wood: [0.30, 0.17, 0.08], woodL: [0.50, 0.33, 0.17], woodD: [0.16, 0.09, 0.05], teak: [0.38, 0.20, 0.09],
    steel: [0.55, 0.57, 0.58], steelD: [0.28, 0.30, 0.31], white: [0.82, 0.82, 0.80], cream: [0.78, 0.72, 0.58],
    black: [0.03, 0.03, 0.035], board: [0.05, 0.10, 0.07], red: [0.60, 0.06, 0.05], green: [0.02, 0.28, 0.12],
    blue: [0.08, 0.20, 0.45], almirah: [0.30, 0.38, 0.34], jute: [0.62, 0.50, 0.30], clay: [0.50, 0.24, 0.10],
    clayD: [0.25, 0.12, 0.06], mattress: [0.70, 0.66, 0.60], sheetW: [0.85, 0.86, 0.88], pillow: [0.88, 0.86, 0.80],
    curtain: [0.42, 0.62, 0.58], hospW: [0.80, 0.82, 0.80], hospG: [0.36, 0.52, 0.46], tile: [0.62, 0.68, 0.70],
    tileB: [0.40, 0.55, 0.62], glassC: [0.55, 0.72, 0.78], net: [0.92, 0.94, 0.96], lamp: [1.0, 0.96, 0.84],
    lampOff: [0.35, 0.35, 0.33], tube: [0.90, 0.97, 1.0], counter: [0.42, 0.40, 0.38], marble: [0.70, 0.68, 0.64],
    brass: [0.62, 0.45, 0.12], plant: [0.10, 0.32, 0.08], bamboo: [0.55, 0.45, 0.24], tin: [0.40, 0.40, 0.42],
    mat: [0.55, 0.44, 0.22], dark: [0.08, 0.08, 0.09], vault: [0.36, 0.37, 0.38], belt: [0.12, 0.16, 0.42],
  };
  const SOFAS = [[0.35, 0.08, 0.06], [0.10, 0.22, 0.38], [0.36, 0.28, 0.12], [0.12, 0.28, 0.16], [0.30, 0.12, 0.30]];
  const RUGS = [[0.45, 0.06, 0.06], [0.12, 0.10, 0.35], [0.50, 0.30, 0.06], [0.08, 0.28, 0.25]];
  const PAINT = [[0.74, 0.70, 0.58], [0.56, 0.70, 0.72], [0.72, 0.62, 0.70], [0.66, 0.74, 0.56], [0.80, 0.74, 0.62], [0.62, 0.66, 0.76]];
  const FLOORC = [[0.52, 0.48, 0.42], [0.44, 0.40, 0.38], [0.58, 0.56, 0.52], [0.40, 0.28, 0.20], [0.60, 0.54, 0.46]];
  const SHEETS = [[0.55, 0.12, 0.25], [0.12, 0.35, 0.55], [0.60, 0.45, 0.10], [0.20, 0.45, 0.25], [0.55, 0.30, 0.45]];

  // ---------- names (invented) ----------
  const NAMES = {
    school: ['Meghdut Model High School', 'মেঘদূত মডেল উচ্চ বিদ্যালয়'],
    bank: ['Padma Bank', 'পদ্মা ব্যাংক'],
  };
  const APT = [['Kashful Residency', 'কাশফুল রেসিডেন্সি'], ['Dolonchapa Apartments', 'দোলনচাঁপা অ্যাপার্টমেন্ট'], ['Kadam Nibas', 'কদম নিবাস'],
    ['Bokul Mansion', 'বকুল ম্যানশন'], ['Sagor Lahori Residency', 'সাগর লহরী রেসিডেন্সি'], ['Rongdhonu Abasik', 'রংধনু আবাসিক'], ['Shapla Nibas', 'শাপলা নিবাস'],
    ['Kokil Kunja', 'কোকিল কুঞ্জ'], ['Palash Apartments', 'পলাশ অ্যাপার্টমেন্ট']];
  const OFFICE = new Set(['Hijol Plaza', 'Nil Akash Tower']);

  // ======================================================================================================
  // generation sink: furniture in a building's local frame (0..W x 0..D, entrance at z = D), floor k
  // mode 'cols': only colliders (plan time); 'vis': visuals, rooms, prompts (runtime)
  // ======================================================================================================
  function Sink(b, k, mode) {
    const s = { b, k, mode, y: b.y0 + k * FH, boxes: [], soft: [], glow: [], decals: [], fans: [], pots: [], uses: [], rooms: [], cols: [] };
    const vis = mode === 'vis';
    const wpt = (x, z) => xf(b, x, z);
    s.wpt = wpt;
    const wbox = (x0, y0, z0, x1, y1, z1) => {
      const [ax, az] = wpt(x0, z0), [bx, bz] = wpt(x1, z1);
      return { x0: Math.min(ax, bx), y0: s.y + y0, z0: Math.min(az, bz), x1: Math.max(ax, bx), y1: s.y + y1, z1: Math.max(az, bz) };
    };
    s.wbox = wbox;
    // furniture box (local x/z, y above the floor); col: collider material (true = 'wood')
    s.box = (x0, y0, z0, x1, y1, z1, c, col) => {
      if (x1 - x0 < 1e-3 || z1 - z0 < 1e-3 || y1 - y0 < 1e-3) return;
      if (col) { const k2 = wbox(x0, y0, z0, x1, y1, z1); k2.mat = col === true ? 'wood' : col; k2.inner = true; k2.ifur = true; s.cols.push(k2); }
      if (vis && c) { const w = wbox(x0, y0, z0, x1, y1, z1); w.c = c; s.boxes.push(w); }
    };
    s.softBox = (x0, y0, z0, x1, y1, z1, c, a) => { if (vis) { const w = wbox(x0, y0, z0, x1, y1, z1); w.c = c; w.a = a; s.soft.push(w); } };
    s.glowBox = (x0, y0, z0, x1, y1, z1, room) => { if (vis) { const w = wbox(x0, y0, z0, x1, y1, z1); w.room = room; s.glow.push(w); if (room) room.lamps.push(w); } };
    // a picture on a wall: centre (x, y, z) local, inward normal (nx, nz) local, size w x h, atlas tile
    s.decal = (x, y, z, nx, nz, w, h, tile, o) => {
      if (!vis) return null;
      const [px, pz] = wpt(x + nx * 0.025, z + nz * 0.025), [qx, qz] = wpt(x + nx * 1.025, z + nz * 1.025);
      const d = Object.assign({ x: px, y: s.y + y, z: pz, nx: qx - px, nz: qz - pz, w, h, tile }, o || {});
      s.decals.push(d); return d;
    };
    s.fan = (x, z, room) => { if (vis) { const [px, pz] = wpt(x, z); s.fans.push({ x: px, y: s.y + CH - 0.45, z: pz, room, ph: (x * 7 + z * 3) % 6 }); } s.box(x - 0.03, CH - 0.45, z - 0.03, x + 0.03, CH, z + 0.03, C.steelD); };
    s.pot = (x, y, z, r, c) => { if (vis) { const [px, pz] = wpt(x, z); s.pots.push({ x: px, y: s.y + y, z: pz, r, c: c || C.clay }); } };
    s.use = (x, y, z, o) => { if (vis) { const [px, pz] = wpt(x, z); s.uses.push(Object.assign({ x: px, y: s.y + y, z: pz, r: 1.6, h: 1.5 }, o)); } };
    s.room = (name, lit, o) => { const r = Object.assign({ name, key: b.id + ':' + k + ':' + s.rooms.length, lit0: lit, lamps: [], tvs: [], c: [0, 0, 0] }, o || {}); s.rooms.push(r); return r; };
    // partition wall along x (z fixed) or along z (x fixed), full height, with door gaps [[a0, a1]] (local)
    s.wallX = (z, x0, x1, c, gaps, t) => {
      t = t || 0.12; let a = x0;
      for (const [g0, g1] of (gaps || []).slice().sort((p, q) => p[0] - q[0])) {
        s.box(a, 0, z - t / 2, g0, CH, z + t / 2, c, 'concrete');
        s.box(g0, 2.2, z - t / 2, g1, CH, z + t / 2, c); a = g1;
      }
      s.box(a, 0, z - t / 2, x1, CH, z + t / 2, c, 'concrete');
    };
    s.wallZ = (x, z0, z1, c, gaps, t) => {
      t = t || 0.12; let a = z0;
      for (const [g0, g1] of (gaps || []).slice().sort((p, q) => p[0] - q[0])) {
        s.box(x - t / 2, 0, a, x + t / 2, CH, g0, c, 'concrete');
        s.box(x - t / 2, 2.2, g0, x + t / 2, CH, g1, c); a = g1;
      }
      s.box(x - t / 2, 0, a, x + t / 2, CH, z1, c, 'concrete');
    };
    return s;
  }

  // a room frame: rect (local) with its door wall on one side; u runs along the door wall, v away from it
  function frame(s, r, side) {
    let O, eu, ev, w, d;
    if (side === 'z1') { O = [r.x0, r.z1]; eu = [1, 0]; ev = [0, -1]; w = r.x1 - r.x0; d = r.z1 - r.z0; }
    else if (side === 'z0') { O = [r.x1, r.z0]; eu = [-1, 0]; ev = [0, 1]; w = r.x1 - r.x0; d = r.z1 - r.z0; }
    else if (side === 'x0') { O = [r.x0, r.z0]; eu = [0, 1]; ev = [1, 0]; w = r.z1 - r.z0; d = r.x1 - r.x0; }
    else { O = [r.x1, r.z1]; eu = [0, -1]; ev = [-1, 0]; w = r.z1 - r.z0; d = r.x1 - r.x0; }
    const P = (u, v) => [O[0] + eu[0] * u + ev[0] * v, O[1] + eu[1] * u + ev[1] * v];
    const f = { s, w, d, P, eu, ev };
    const lb = (u0, v0, u1, v1) => { const [ax, az] = P(u0, v0), [bx, bz] = P(u1, v1); return [Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz)]; };
    f.box = (u0, v0, u1, v1, y0, y1, c, col) => { const [x0, z0, x1, z1] = lb(u0, v0, u1, v1); s.box(x0, y0, z0, x1, y1, z1, c, col); };
    f.soft = (u0, v0, u1, v1, y0, y1, c, a) => { const [x0, z0, x1, z1] = lb(u0, v0, u1, v1); s.softBox(x0, y0, z0, x1, y1, z1, c, a); };
    f.glow = (u0, v0, u1, v1, y0, y1, room) => { const [x0, z0, x1, z1] = lb(u0, v0, u1, v1); s.glowBox(x0, y0, z0, x1, y1, z1, room); };
    f.fan = (u, v, room) => { const [x, z] = P(u, v); s.fan(x, z, room); };
    f.pot = (u, v, y, r, c) => { const [x, z] = P(u, v); s.pot(x, y, z, r, c); };
    f.use = (u, v, y, o) => { const [x, z] = P(u, v); s.use(x, y, z, o); };
    // wall pictures: 'far' (v = d), 'left' (u = 0), 'right' (u = w), 'door' (v = 0); at = position along the wall
    f.decal = (wall, at, y, w2, h2, tile, o) => {
      let p, n;
      if (wall === 'far') { p = P(at, d); n = [-ev[0], -ev[1]]; }
      else if (wall === 'door') { p = P(at, 0); n = ev; }
      else if (wall === 'left') { p = P(0, at); n = eu; }
      else { p = P(w, at); n = [-eu[0], -eu[1]]; }
      return s.decal(p[0], y, p[1], n[0], n[1], w2, h2, tile, o);
    };
    f.lamp = (u, v, room, tube) => { // ceiling lamp: a tube light or a round fitting
      if (tube) f.glow(u - 0.6, v - 0.05, u + 0.6, v + 0.05, CH - 0.08, CH - 0.03, room);
      else f.glow(u - 0.22, v - 0.22, u + 0.22, v + 0.22, CH - 0.06, CH - 0.02, room);
    };
    return f;
  }

  // ======================================================================================================
  // furniture (in a frame)
  // ======================================================================================================
  const F = {
    table(f, u0, v0, u1, v1, h, c, legs) {
      f.box(u0, v0, u1, v1, h - 0.04, h, c || C.wood, true);
      if (legs !== false) for (const [u, v] of [[u0 + 0.05, v0 + 0.05], [u1 - 0.1, v0 + 0.05], [u0 + 0.05, v1 - 0.1], [u1 - 0.1, v1 - 0.1]]) f.box(u, v, u + 0.05, v + 0.05, 0, h - 0.04, C.woodD);
      // the collider of a table reaches the floor so nobody walks through it
      f.box(u0 + 0.05, v0 + 0.05, u1 - 0.05, v1 - 0.05, 0, h - 0.04, null, true);
    },
    chair(f, u, v, c, face) { // face: the back on the far side of 'face' ('u+', 'u-', 'v+', 'v-')
      c = c || C.wood;
      f.box(u - 0.22, v - 0.22, u + 0.22, v + 0.22, 0.42, 0.46, c);
      for (const [a, b2] of [[-0.2, -0.2], [0.16, -0.2], [-0.2, 0.16], [0.16, 0.16]]) f.box(u + a, v + b2, u + a + 0.04, v + b2 + 0.04, 0, 0.42, C.woodD);
      const bk = { 'u+': [-0.22, -0.22, -0.18, 0.22], 'u-': [0.18, -0.22, 0.22, 0.22], 'v+': [-0.22, -0.22, 0.22, -0.18], 'v-': [-0.22, 0.18, 0.22, 0.22] }[face || 'v+'];
      f.box(u + bk[0], v + bk[1], u + bk[2], v + bk[3], 0.46, 0.95, c);
    },
    sofa(f, u0, v0, u1, v1, c, backSide) { // back along backSide ('u0','u1','v0','v1')
      f.box(u0, v0, u1, v1, 0.05, 0.42, c, true);
      f.box(u0, v0, u1, v1, 0, 0.05, C.woodD);
      const t = 0.22;
      const back = { u0: [u0, v0, u0 + t, v1], u1: [u1 - t, v0, u1, v1], v0: [u0, v0, u1, v0 + t], v1: [u0, v1 - t, u1, v1] }[backSide];
      f.box(back[0], back[1], back[2], back[3], 0.42, 0.85, c.map(x => x * 0.85), true);
      const along = backSide[0] === 'u' ? 'v' : 'u';
      if (along === 'v') { f.box(u0, v0, u1, v0 + 0.18, 0.42, 0.62, c, true); f.box(u0, v1 - 0.18, u1, v1, 0.42, 0.62, c, true); }
      else { f.box(u0, v0, u0 + 0.18, v1, 0.42, 0.62, c, true); f.box(u1 - 0.18, v0, u1, v1, 0.42, 0.62, c, true); }
      // cushions
      const n = Math.max(1, Math.round(((along === 'v' ? v1 - v0 : u1 - u0) - 0.4) / 0.7));
      for (let i = 0; i < n; i++) {
        const a = (along === 'v' ? v0 : u0) + 0.2 + i * (((along === 'v' ? v1 - v0 : u1 - u0) - 0.4) / n);
        const L = ((along === 'v' ? v1 - v0 : u1 - u0) - 0.4) / n - 0.06;
        const cc = c.map(x => Math.min(1, x * 1.25));
        if (along === 'v') f.box(backSide === 'u0' ? u0 + t : u0 + 0.05, a, backSide === 'u0' ? u1 - 0.05 : u1 - t, a + L, 0.42, 0.5, cc);
        else f.box(u0 + 0.0 + (a - u0), backSide === 'v0' ? v0 + t : v0 + 0.05, a + L, backSide === 'v0' ? v1 - 0.05 : v1 - t, 0.42, 0.5, cc);
      }
    },
    bed(f, u0, v0, u1, v1, sheet, net, headSide) { // a double/single bed; net: 'down' | 'up' | false
      f.box(u0, v0, u1, v1, 0.18, 0.45, C.teak, true);
      f.box(u0 + 0.05, v0 + 0.05, u1 - 0.05, v1 - 0.05, 0.45, 0.6, C.mattress);
      f.box(u0 + 0.06, v0 + 0.06, u1 - 0.06, v1 - 0.06, 0.6, 0.62, sheet || C.sheetW);
      const hs = headSide || 'u0', alongU = hs[0] === 'v';
      const head = { u0: [u0, v0, u0 + 0.08, v1], u1: [u1 - 0.08, v0, u1, v1], v0: [u0, v0, u1, v0 + 0.08], v1: [u0, v1 - 0.08, u1, v1] }[hs];
      f.box(head[0], head[1], head[2], head[3], 0.45, 1.15, C.teak);
      // pillows
      const pw = 0.38;
      if (!alongU) { const pu = hs === 'u0' ? [u0 + 0.12, u0 + 0.5] : [u1 - 0.5, u1 - 0.12]; const n = v1 - v0 > 1.3 ? 2 : 1; for (let i = 0; i < n; i++) { const c0 = v0 + 0.1 + i * ((v1 - v0 - 0.2) / n); f.box(pu[0], c0 + 0.03, pu[1], c0 + (v1 - v0 - 0.2) / n - 0.03, 0.62, 0.72, C.pillow); } }
      else { const pv = hs === 'v0' ? [v0 + 0.12, v0 + 0.12 + pw] : [v1 - 0.12 - pw, v1 - 0.12]; const n = u1 - u0 > 1.3 ? 2 : 1; for (let i = 0; i < n; i++) { const c0 = u0 + 0.1 + i * ((u1 - u0 - 0.2) / n); f.box(c0 + 0.03, pv[0], c0 + (u1 - u0 - 0.2) / n - 0.03, pv[1], 0.62, 0.72, C.pillow); } }
      if (net) { // mosquito net: four bamboo posts and a top frame, the net hung down or tied up
        const top = 1.95;
        for (const [u, v] of [[u0, v0], [u1 - 0.04, v0], [u0, v1 - 0.04], [u1 - 0.04, v1 - 0.04]]) f.box(u, v, u + 0.04, v + 0.04, 0.45, top, C.bamboo);
        f.box(u0, v0, u1, v0 + 0.03, top - 0.03, top, C.bamboo); f.box(u0, v1 - 0.03, u1, v1, top - 0.03, top, C.bamboo);
        f.box(u0, v0, u0 + 0.03, v1, top - 0.03, top, C.bamboo); f.box(u1 - 0.03, v0, u1, v1, top - 0.03, top, C.bamboo);
        if (net === 'down') f.soft(u0 - 0.02, v0 - 0.02, u1 + 0.02, v1 + 0.02, 0.5, top, C.net, 0.32);
        else f.soft(u0, v0, u1, v1, top - 0.35, top, C.net, 0.55);
      }
    },
    almirah(f, u0, v0, u1, v1, c) { // the steel almirah, two doors and a mirror
      f.box(u0, v0, u1, v1, 0, 1.9, c || C.almirah, 'metal');
      f.box(u0, v0, u1, v1, 1.9, 1.95, C.steelD);
    },
    tv(f, wall, at, y, room, big) { // a flat TV on a unit; returns the screen decal
      const w2 = big ? 1.3 : 1.0, h2 = big ? 0.75 : 0.58;
      const d = f.decal(wall, at, y, w2, h2, 'tvoff', { screen: true, room });
      if (d && room) room.tvs.push(d);
      return d;
    },
    shelfWithThings(f, u0, v0, u1, v1, y, R, kind) { // a wall shelf and the things on it
      f.box(u0, v0, u1, v1, y - 0.03, y, C.woodL);
      const n = Math.floor(Math.max(u1 - u0, v1 - v0) / 0.22);
      const alongU = u1 - u0 > v1 - v0;
      for (let i = 0; i < n; i++) {
        if (R() < 0.25) continue;
        const a = (alongU ? u0 : v0) + 0.05 + i * 0.22, h = 0.12 + R() * 0.2;
        const c = kind === 'steel' ? C.steel.map(x => x * (0.8 + R() * 0.3)) : kind === 'books' ? SHEETS[Math.floor(R() * SHEETS.length)] : [0.3 + R() * 0.5, 0.2 + R() * 0.5, 0.15 + R() * 0.5];
        if (alongU) f.box(a, v0 + 0.03, a + 0.16, v1 - 0.03, y, y + h, c);
        else f.box(u0 + 0.03, a, u1 - 0.03, a + 0.16, y, y + h, c);
      }
    },
    plant(f, u, v, s2) { s2 = s2 || 1; f.pot(u, v, 0.18 * s2, 0.18 * s2, C.clay); f.box(u - 0.25 * s2, v - 0.25 * s2, u + 0.25 * s2, v + 0.25 * s2, 0.3 * s2, 0.9 * s2, C.plant); },
    rug(f, u0, v0, u1, v1, c) { f.box(u0, v0, u1, v1, 0.005, 0.02, c); f.box(u0 + 0.15, v0 + 0.15, u1 - 0.15, v1 - 0.15, 0.02, 0.025, c.map(x => Math.min(1, x * 1.6 + 0.05))); },
    floorCover(f, c) { f.box(0.02, 0.02, f.w - 0.02, f.d - 0.02, 0.0, 0.012, c); },
  };

  // ======================================================================================================
  // rooms
  // ======================================================================================================
  function classroom(f, R, no) {
    const room = f.s.room('Class ' + no, true);
    F.floorCover(f, [0.50, 0.47, 0.42]);
    // the dais and the blackboard on the left wall, desks facing it
    f.box(0, 0.6, 2.0, f.d - 0.6, 0, 0.16, C.woodL, true);
    f.decal('left', f.d / 2, 1.65, Math.min(4.2, f.d - 1.6), 1.25, 'board' + (1 + (no % 3)));
    f.box(0, f.d / 2 - 2.2, 0.06, f.d / 2 + 2.2, 0.98, 1.02, C.woodD); // chalk ledge
    F.table(f, 0.75, f.d / 2 - 1.6, 1.45, f.d / 2 - 0.2, 0.92, C.teak);
    F.chair(f, 0.45, f.d / 2 - 0.9, C.teak, 'u-');
    f.decal('left', 1.0, 2.1, 0.7, 0.45, 'flag'); // the flag beside the board
    f.decal('left', f.d - 0.9, 2.2, 0.5, 0.5, 'clock');
    f.decal('far', f.w * 0.5, 1.75, 1.2, 0.85, R() < 0.5 ? 'map' : 'alpha');
    f.decal('right', f.d * 0.3, 1.7, 0.9, 1.2, 'poster' + (1 + (no % 4)));
    f.decal('right', f.d * 0.7, 1.7, 0.9, 1.2, 'routine');
    // rows of bench-desks (two or three pupils each)
    for (let u = 3.0; u + 0.95 < f.w - 0.4; u += 1.7) {
      for (let v = 0.9; v + 1.5 < f.d - 0.6; v += 2.0) {
        if (Math.abs(v + 0.75 - f.d / 2) < 0.6 && f.d > 8) continue; // the aisle
        f.box(u, v, u + 0.42, v + 1.5, 0.68, 0.72, C.teak, true);           // desk top
        f.box(u + 0.36, v, u + 0.42, v + 1.5, 0.3, 0.68, C.wood);            // front panel
        f.box(u, v, u + 0.04, v + 1.5, 0.08, 0.12, C.woodD);                 // shelf rail
        f.box(u + 0.62, v, u + 0.92, v + 1.5, 0.42, 0.46, C.teak, true);    // bench
        f.box(u + 0.62, v + 0.05, u + 0.92, v + 0.1, 0, 0.42, C.woodD); f.box(u + 0.62, v + 1.4, u + 0.92, v + 1.45, 0, 0.42, C.woodD);
        if (R() < 0.4) f.box(u + 0.08, v + 0.3 + R() * 0.8, u + 0.3, v + 0.5 + R() * 0.8, 0.72, 0.75, SHEETS[Math.floor(R() * 5)]); // a book
      }
    }
    for (let v = f.d * 0.25; v < f.d; v += f.d * 0.5) for (let u = f.w * 0.3; u < f.w; u += f.w * 0.4) f.fan(u, v, room);
    for (const v of [f.d * 0.25, f.d * 0.75]) f.lamp(f.w * 0.5, v, room, true);
    f.use(0.6, 0.9, 1, lightUse(room));
    return room;
  }
  function staffRoom(f, R) {
    const room = f.s.room('Staff room', true);
    F.floorCover(f, [0.46, 0.42, 0.36]);
    const u0 = f.w * 0.25, u1 = f.w * 0.75, v0 = f.d * 0.35, v1 = Math.min(f.d - 1.5, v0 + 1.4);
    F.table(f, u0, v0, u1, v1, 0.76, C.teak);
    f.box(u0 + 0.1, v0 + 0.1, u1 - 0.1, v1 - 0.1, 0.76, 0.77, C.green); // green baize
    for (let u = u0 + 0.4; u < u1 - 0.2; u += 0.8) { F.chair(f, u, v0 - 0.4, C.teak, 'v+'); F.chair(f, u, v1 + 0.4, C.teak, 'v-'); }
    for (let i = 0; i < 3; i++) F.almirah(f, 0.1, 1.2 + i * 1.05, 0.65, 2.15 + i * 1.05, i % 2 ? C.almirah : [0.42, 0.42, 0.40]);
    F.shelfWithThings(f, f.w - 0.35, 1.2, f.w - 0.05, f.d - 1.2, 1.5, R, 'books');
    F.shelfWithThings(f, f.w - 0.35, 1.2, f.w - 0.05, f.d - 1.2, 1.1, R, 'books');
    f.box(f.w - 0.6, f.d - 1.0, f.w - 0.1, f.d - 0.5, 0, 1.1, C.blue, true); f.box(f.w - 0.55, f.d - 0.95, f.w - 0.15, f.d - 0.55, 1.1, 1.5, C.white); // water filter
    f.decal('far', f.w * 0.3, 1.8, 1.6, 1.1, 'notice');
    f.decal('far', f.w * 0.7, 1.8, 0.9, 1.2, 'cal1');
    f.decal('door', f.w - 1.2, 2.2, 0.5, 0.5, 'clock');
    // the school bell (brass) by the door
    f.box(0.5, 0.05, 0.6, 0.15, 2.0, 2.3, C.brass);
    f.use(0.6, 0.4, 1, { label: 'Ring the bell · ঘণ্টা বাজান', fn: () => bell(true) });
    f.fan(f.w / 2, f.d / 2, room); f.lamp(f.w / 2, f.d * 0.25, room, true); f.lamp(f.w / 2, f.d * 0.75, room, true);
    f.use(f.w - 0.6, 0.9, 1, lightUse(room));
    return room;
  }
  function headOffice(f, R) {
    const room = f.s.room('Head teacher', true);
    F.floorCover(f, [0.40, 0.26, 0.16]);
    F.table(f, f.w / 2 - 1.0, f.d - 2.4, f.w / 2 + 1.0, f.d - 1.5, 0.78, C.teak);
    F.chair(f, f.w / 2, f.d - 1.0, C.red, 'v-');
    F.chair(f, f.w / 2 - 0.5, f.d - 3.0, C.teak, 'v+'); F.chair(f, f.w / 2 + 0.5, f.d - 3.0, C.teak, 'v+');
    f.decal('far', f.w / 2, 2.0, 0.9, 0.55, 'flag');
    f.decal('left', f.d * 0.5, 1.7, 1.4, 1.0, 'trophy');
    f.box(0.05, f.d * 0.5 - 0.8, 0.45, f.d * 0.5 + 0.8, 0, 0.9, C.teak, true);
    for (let i = 0; i < 4; i++) f.box(0.1, f.d * 0.5 - 0.7 + i * 0.4, 0.3, f.d * 0.5 - 0.5 + i * 0.4, 0.9, 1.15 + (i % 2) * 0.15, C.brass); // cups
    F.almirah(f, f.w - 0.65, 0.8, f.w - 0.1, 1.8);
    f.fan(f.w / 2, f.d / 2, room); f.lamp(f.w / 2, f.d / 2 - 1, room);
    f.use(0.6, 0.9, 1, lightUse(room));
  }
  function ward(f, R, no) {
    const room = f.s.room('Ward ' + no, true);
    F.floorCover(f, [0.60, 0.62, 0.60]);
    const n = Math.max(1, Math.floor((f.d - 1.6) / 2.3));
    for (let i = 0; i < n; i++) {
      const v = 1.5 + i * 2.3;
      for (const side of [0, 1]) {
        const u0 = side ? f.w - 2.05 : 0.1, u1 = u0 + 1.95;
        if (side === 1 && u0 < 4.2) continue;
        F.bed(f, u0, v, u1, v + 0.95, R() < 0.3 ? [0.55, 0.70, 0.80] : C.sheetW, false, side ? 'u1' : 'u0');
        f.box(side ? u0 - 0.06 : u1, v + 0.05, side ? u0 - 0.02 : u1 + 0.04, v + 0.9, 0.6, 0.62, C.steelD); // foot rail
        const iu = side ? f.w - 0.35 : 0.35, iv = v + 1.2;
        f.box(iu - 0.02, iv - 0.02, iu + 0.02, iv + 0.02, 0, 1.9, C.steel);         // IV stand
        f.box(iu - 0.2, iv - 0.2, iu + 0.2, iv + 0.2, 0, 0.04, C.steelD);
        if (R() < 0.7) f.soft(iu - 0.07, iv - 0.03, iu + 0.07, iv + 0.03, 1.55, 1.85, [0.9, 0.95, 0.92], 0.6); // the bag
        f.box(side ? u0 - 0.55 : u1 + 0.05, v + 0.95, side ? u0 - 0.1 : u1 + 0.5, v + 1.35, 0, 0.75, C.hospW, true); // locker
        // curtain between beds, on a rail
        f.box(side ? u0 - 0.1 : u0, v - 0.25, side ? u1 : u1 + 0.1, v - 0.22, 2.25, 2.28, C.steel);
        if (R() < 0.8) f.box(side ? u0 + 0.2 : u0, v - 0.26, side ? u1 : u1 - 0.2, v - 0.21, 0.25, 2.25, C.curtain);
      }
    }
    f.decal('far', f.w / 2, 1.8, 0.8, 1.1, 'hposter' + (1 + (no % 2)));
    f.decal('door', f.w / 2, 2.0, 0.5, 0.5, 'clock');
    for (let v = 2; v < f.d; v += 3.5) f.lamp(f.w / 2, v, room, true);
    for (let v = f.d * 0.3; v < f.d; v += f.d * 0.45) f.fan(f.w / 2, v, room);
    f.use(f.w / 2 - 1.0, 0.7, 1, lightUse(room));
  }
  function theatre(f, R) {
    const room = f.s.room('Operating theatre', true);
    F.floorCover(f, [0.30, 0.48, 0.44]);
    const cu = f.w / 2, cv = f.d / 2;
    f.box(cu - 1.0, cv - 0.35, cu + 1.0, cv + 0.35, 0.85, 0.95, C.steel, 'metal');
    f.box(cu - 0.15, cv - 0.15, cu + 0.15, cv + 0.15, 0, 0.85, C.steelD, 'metal');
    f.box(cu - 0.95, cv - 0.3, cu + 0.95, cv + 0.3, 0.95, 1.0, C.hospG);
    // the big lamp on its arm
    f.box(cu - 0.03, cv - 0.03, cu + 0.03, cv + 0.03, 2.3, CH, C.steel);
    f.box(cu - 0.45, cv - 0.45, cu + 0.45, cv + 0.45, 2.22, 2.32, C.steel);
    f.glow(cu - 0.38, cv - 0.38, cu + 0.38, cv + 0.38, 2.18, 2.22, room);
    // anaesthesia machine, trolleys, the monitor
    f.box(cu + 1.5, cv - 0.4, cu + 2.1, cv + 0.4, 0, 1.3, C.steelD, 'metal');
    f.decal('right', cv, 1.6, 0.9, 0.6, 'ecg', { screen: true, on: true });
    f.box(cu - 2.2, cv - 0.9, cu - 1.5, cv - 0.3, 0.75, 0.8, C.steel, 'metal');
    for (let i = 0; i < 5; i++) f.box(cu - 2.15 + i * 0.13, cv - 0.8, cu - 2.07 + i * 0.13, cv - 0.4, 0.8, 0.83, C.steel.map(x => x * 1.2));
    f.box(0.05, 1.0, 0.6, 2.6, 0, 0.9, C.steel, 'metal'); // scrub sink
    f.decal('far', f.w / 2, 2.2, 1.6, 0.4, 'ot');
    f.lamp(f.w / 2, 1.5, room, true); f.lamp(f.w / 2, f.d - 1.5, room, true);
    f.use(f.w / 2 - 1.0, 0.7, 1, lightUse(room));
  }

  // a flat: living and dining at the door, kitchen and bathroom behind, bedrooms (and a balcony) at the windows
  function flat(f, R, o) {
    o = o || {};
    const s = f.s, w = f.w, d = f.d, home = !!o.home;
    const paint = PAINT[Math.floor(R() * PAINT.length)], sofaC = SOFAS[Math.floor(R() * SOFAS.length)], rugC = RUGS[Math.floor(R() * RUGS.length)];
    F.floorCover(f, FLOORC[Math.floor(R() * FLOORC.length)]);
    const dl = clamp(d * 0.42, 3.8, 6.5), ks = d >= 10.5 ? 3.0 : 0, pa = Math.max(2.2, w * 0.42), pb = pa + 1.2;
    const vB = dl + ks, hall = 1.1, vR = vB + hall;
    const litL = R(); // every roll is drawn whether or not the flat is someone's home: the furniture stays put when it is rented
    const living = s.room('Living room', home || litL < 0.55, { flat: o.no });
    // living room: sofa on the left wall, TV on the right wall, rug, coffee table, showcase
    F.sofa(f, 0.1, 1.3, 0.95, Math.min(dl - 0.5, 3.6), sofaC, 'u0');
    if (Math.min(3.4, pa - 0.3) - 1.7 > 1.2) F.sofa(f, 1.7, dl - 1.0, Math.min(3.4, pa - 0.3), dl - 0.15, sofaC, 'v1');
    F.rug(f, 1.3, 1.3, w - 1.6, dl - 1.3, rugC);
    F.table(f, 1.8, 1.9, 2.7, 2.7, 0.42, C.teak);
    f.box(w - 0.5, 1.3, w - 0.05, 3.3, 0, 0.55, C.teak, true); // TV unit
    const tv = F.tv(f, 'right', 2.3, 1.15, living, w > 8);
    const tvR = R(); if (tv && (home || tvR < 0.25)) tv.on = true;
    if (w > 7.5) { f.box(w - 0.5, 3.6, w - 0.05, Math.min(dl - 0.3, 5.0), 0, 1.9, C.teak, true); F.shelfWithThings(f, w - 0.45, 3.65, w - 0.1, Math.min(dl - 0.35, 4.95), 1.2, R, 'plates'); }
    f.decal('left', Math.min(dl - 0.4, 3.6) / 2 + 0.6, 1.75, 0.6, 0.85, 'cal' + (1 + Math.floor(R() * 2)));
    const pic = R(); f.decal('door', w * 0.6, 1.8, 0.7, 0.5, home || pic < 0.5 ? 'photo' : 'calli');
    f.box(w - 0.4, 0.15, w - 0.05, 1.0, 0, 0.45, C.woodL, true); // shoe rack
    f.fan(w / 2, dl / 2, living); f.lamp(w / 2 - 1.2, dl / 2, living, true);
    f.use(0.6, 0.6, 1, lightUse(living));
    if (tv) f.use(w - 1.2, 2.3, 1, tvUse(living, tv));
    if (ks) {
      // kitchen (left of the passage) and bathroom (right)
      const litK = R(), kit = s.room('Kitchen', home || litK < 0.4, { flat: o.no });
      wallU(f, dl, 0, pa, paint, [[0.45, 1.45]]);
      wallV(f, pa, dl, vB, paint);
      wallV(f, pb, dl, vB, paint);
      wallU(f, dl, pb, w, paint, [[pb + 0.3, pb + 1.2]]);
      f.box(0.05, dl + 0.1, 0.65, vB - 0.1, 0, 0.88, C.marble, true);            // counter
      f.box(0.1, dl + 0.5, 0.55, dl + 1.2, 0.88, 0.98, C.dark);                  // gas stove
      for (const v of [dl + 0.7, dl + 1.0]) f.box(0.25, v - 0.06, 0.4, v + 0.06, 0.98, 1.0, C.steelD);
      f.pot(0.32, dl + 0.68, 1.08, 0.1, C.steelD);                                // a pot on the burner
      F.shelfWithThings(f, 0.05, dl + 0.1, 0.35, vB - 0.1, 1.55, R, 'steel');
      F.shelfWithThings(f, 0.05, dl + 0.1, 0.35, vB - 0.1, 1.95, R, 'jars');
      if (pa > 2.4) { f.box(pa - 0.75, vB - 0.75, pa - 0.08, vB - 0.08, 0, 1.6, C.white, true); f.pot(pa - 0.4, dl + 0.4, 0.25, 0.25, C.steel); }
      f.lamp(pa / 2, dl + ks / 2, kit, true);
      f.use(0.9, dl + 0.3, 1, lightUse(kit));
      const bath = s.room('Bathroom', false, { flat: o.no });
      f.box(pb + 0.05, dl + 0.05, w - 0.05, vB - 0.05, 0.012, 0.02, C.tile);
      f.box(w - 0.6, vB - 0.8, w - 0.1, vB - 0.2, 0, 0.42, C.white, true); f.box(w - 0.25, vB - 0.75, w - 0.08, vB - 0.25, 0.42, 0.85, C.white); // commode
      f.box(pb + 0.1, vB - 0.6, pb + 0.6, vB - 0.1, 0.75, 0.9, C.white); f.box(pb + 0.3, vB - 0.4, pb + 0.4, vB - 0.1, 0, 0.75, C.white); // basin
      f.pot(pb + 0.9, dl + 0.5, 0.15, 0.2, C.blue);                                // bucket
      f.lamp((pb + w) / 2, dl + ks / 2, bath);
    } else {
      // small flat: a kitchen corner by the door
      f.box(0.05, dl - 1.4, 0.6, dl - 0.1, 0, 0.88, C.marble, true);
      f.box(0.1, dl - 1.1, 0.55, dl - 0.5, 0.88, 0.98, C.dark);
      F.shelfWithThings(f, 0.05, dl - 1.4, 0.3, dl - 0.1, 1.55, R, 'steel');
    }
    // bedrooms
    const rest = d - vR;
    wallU(f, vB, 0, w, paint, [[pa, pb]]);
    if (rest > 2.6) {
      const two = w >= 7.5, um = two ? (pa + pb) / 2 : w;
      wallU(f, vR, 0, w, paint, two ? [[um - 1.3, um - 0.35], [um + 0.35, um + 1.3]] : [[pa, pb]]);
      if (two) wallV(f, um, vR, d, paint);
      const bal = rest > 6 ? 1.5 : 0;
      const beds = two ? [[0, um], [um, w]] : [[0, w]];
      beds.forEach(([a0, a1], i) => {
        const litB = R(), br = s.room(i ? 'Bedroom 2' : 'Bedroom', home ? i === 0 : litB < 0.35, { flat: o.no });
        const bw = a1 - a0, top = d - bal, mid = (a0 + a1) / 2;
        const dbl = i === 0 && bw > 3.2;
        const bu0 = dbl ? mid - 0.8 : a0 + 0.25, bu1 = dbl ? mid + 0.8 : a0 + 1.25;
        F.bed(f, bu0, top - 2.15, bu1, top - 0.1, SHEETS[Math.floor(R() * SHEETS.length)], R() < 0.5 ? 'down' : 'up', 'v1');
        if (home && i === 0) f.use(mid, top - 2.5, 1, { label: 'Bed · sleep, save, clothes · বিছানা', fn: (p) => bedPanel(s.b, p) });
        if (top - vR > 4.2) F.almirah(f, i ? a1 - 0.62 : a0 + 0.1, vR + 0.4, i ? a1 - 0.1 : a0 + 0.62, vR + 1.4, R() < 0.5 ? C.almirah : [0.45, 0.30, 0.25]);
        if (!dbl) { F.table(f, a1 - 1.3, top - 1.0, a1 - 0.2, top - 0.35, 0.74, C.woodL); F.chair(f, a1 - 0.75, top - 1.4, C.woodL, 'v-'); F.shelfWithThings(f, a1 - 1.3, top - 0.35, a1 - 0.2, top - 0.15, 1.2, R, 'books'); f.decal(i ? 'far' : 'far', a1 - 0.75, 1.7, 0.7, 0.95, bal ? 'poster' + (1 + Math.floor(R() * 4)) : 'poster3'); }
        else { f.box(a0 + 0.1, top - 1.2, a0 + 0.5, top - 0.4, 0, 0.8, C.teak, true); f.decal(i ? 'right' : 'left', top - 0.8, 1.45, 0.45, 0.75, 'mirror'); }
        f.fan(mid, (vR + top) / 2, br); f.lamp(mid, vR + 0.8, br);
        f.use(i ? um + 0.8 : um - 0.8, vR + 0.6, 1, lightUse(br));
        if (bal) { // balcony behind a grille, plants and the washing line
          f.box(a0 + 0.05, top - 0.04, a1 - 0.05, top + 0.04, 0, 1.0, C.steelD);
          f.box(a0 + 0.05, top - 0.04, a0 + 0.9, top + 0.04, 0, 2.1, C.steelD);
          f.box(a0 + 0.05, top - 0.06, a1 - 0.05, top + 0.06, 0, 1.0, null, 'metal');
          F.plant(f, a1 - 0.4, d - 0.4, 0.8); if (R() < 0.6) F.plant(f, a0 + 1.4, d - 0.35, 0.6);
          f.box(a0 + 0.2, d - 0.8, a1 - 0.2, d - 0.78, 2.0, 2.02, C.white);
          for (let u = a0 + 0.5; u < a1 - 0.6; u += 0.55) if (R() < 0.7) f.box(u, d - 0.82, u + 0.4, d - 0.76, 1.35 + R() * 0.3, 2.0, SHEETS[Math.floor(R() * SHEETS.length)]);
        }
      });
    }
    f.pot(w - 0.3, 0.4, 0.15, 0.15, C.clay);
    if (home) f.decal('door', 1.4, 2.0, 0.6, 0.3, 'home');
    return living;
  }
  // flat partitions in frame terms: a wall at v from u0 to u1 (gaps along u); a wall at u from v0 to v1
  function wallU(f, v, u0, u1, c, gaps) {
    const t = 0.1; let a = u0;
    for (const [g0, g1] of (gaps || [])) { f.box(a, v - t / 2, g0, v + t / 2, 0, CH, c, 'concrete'); f.box(g0, v - t / 2, g1, v + t / 2, 2.2, CH, c); a = g1; }
    f.box(a, v - t / 2, u1, v + t / 2, 0, CH, c, 'concrete');
  }
  function wallV(f, u, v0, v1, c) { f.box(u - 0.05, v0, u + 0.05, v1, 0, CH, c, 'concrete'); }

  // ======================================================================================================
  // floors of the typed towers
  // ======================================================================================================
  // corridor plan: corridor A beside the core (x < xr), rooms right of it in a back band and a front band
  // (double: a cross corridor at mid depth) or one band behind a front corridor (single)
  function bands(b) {
    const lift = b.lifts && b.lifts.length ? 1 : 0;
    const xr = (lift ? CORE_W : WELL_W + 0.2) + 1.6, W = b.W, D = b.D;
    if (D < 20) return { xr, single: true, list: [{ z0: 0, z1: D - 2.6, side: 'z1', cz: D - 2.6 }] };
    const zc = D / 2;
    return { xr, single: false, list: [{ z0: 0, z1: zc - 1.2, side: 'z1', cz: zc - 1.2 }, { z0: zc + 1.2, z1: D, side: 'z0', cz: zc + 1.2 }] };
  }
  function splitX(x0, x1, target) {
    const n = Math.max(1, Math.round((x1 - x0) / target)), w = (x1 - x0) / n, out = [];
    for (let i = 0; i < n; i++) out.push([x0 + i * w, x0 + (i + 1) * w]);
    return out;
  }
  // rooms of one upper floor: walls (corridor side with doors, between rooms) and the furnisher per room
  function roomFloor(s, target, furnishRoom, wallC) {
    const b = s.b, bd = bands(b), W = b.W;
    let idx = 0;
    for (const band of bd.list) {
      const parts = splitX(bd.xr, W, target);
      const gaps = parts.map(([a]) => [a + 0.8, a + 1.8]);
      s.wallX(band.cz, bd.xr, W, wallC, gaps);
      s.wallZ(bd.xr, band.z0, band.z1, wallC);
      for (let i = 1; i < parts.length; i++) s.wallZ(parts[i][0], band.z0, band.z1, wallC);
      for (const [a, c] of parts) {
        const r = { x0: a + 0.06, z0: band.z0, x1: c - 0.06, z1: band.z1 };
        const f = frame(s, r, band.side);
        // the door is at u 0.8..1.8 for 'z1' (from x0); for 'z0' u runs from x1: mirror it into frame terms
        f.doorU = band.side === 'z1' ? [0.74, 1.74] : [f.w - 1.74, f.w - 0.74];
        furnishRoom(f, idx++, band);
      }
    }
    // corridors: tube lights, a bench, notice boards and signs on the walls
    const corr = s.room('Corridor', true);
    const ccz = bd.single ? b.D - 1.3 : b.D / 2;
    for (let x = bd.xr + 3; x < W - 2; x += 7) s.glowBox(x - 0.6, CH - 0.07, ccz - 0.05, x + 0.6, CH - 0.03, ccz + 0.05, corr);
    for (let z = 6.5; z < b.D - 1; z += 6) s.glowBox(bd.xr / 2 - 0.6, CH - 0.07, z - 0.05, bd.xr / 2 + 0.6, CH - 0.03, z + 0.05, corr);
    return bd;
  }

  function schoolFloor(s) {
    const b = s.b, R = rng(b.iseed + s.k * 131), k = s.k;
    const wallC = [0.80, 0.74, 0.56];
    if (k === 0) { // ground: head teacher's office, the flag corner and notice boards; the lobby stays open
      const bd = bands(b), band = bd.list[0];
      const x0 = Math.max(bd.xr, b.W - 10);
      s.wallX(band.cz, x0, b.W, wallC, [[x0 + 0.8, x0 + 1.8]]); s.wallZ(x0, band.z0, band.z1, wallC);
      headOffice(frame(s, { x0: x0 + 0.06, z0: 0, x1: b.W, z1: band.z1 }, 'z1'), R);
      const corr = s.room('Lobby', true);
      // flag corner: plinth, pole and flag, framed pictures of flowers (no portraits)
      const fx = bd.xr + 1.2, fz = 1.0;
      s.box(fx - 0.8, 0, fz - 0.6, fx + 0.8, 0.25, fz + 0.6, C.marble, 'concrete');
      s.box(fx - 0.03, 0.25, fz - 0.03, fx + 0.03, 2.6, fz + 0.03, C.steel);
      s.decal(fx + 0.55, 2.2, fz, 0, 1, 1.0, 0.6, 'flag');
      s.decal(fx + 2.6, 1.8, 0.02, 0, 1, 1.6, 1.1, 'notice');
      s.decal(fx + 4.6, 1.8, 0.02, 0, 1, 1.5, 0.55, 'motto');
      s.decal(x0 - 1.2, 1.7, 0.02, 0, 1, 1.2, 0.9, 'routine');
      for (let x = bd.xr + 2; x < x0 - 3; x += 4) s.glowBox(x - 0.6, CH - 0.07, 3 - 0.05, x + 0.6, CH - 0.03, 3 + 0.05, corr);
      for (const x of [bd.xr + 6.5, bd.xr + 9.5]) { s.box(x - 0.9, 0.42, 1.0, x + 0.9, 0.46, 1.4, C.teak, true); s.box(x - 0.85, 0, 1.05, x - 0.8, 0.42, 1.35, C.woodD); s.box(x + 0.8, 0, 1.05, x + 0.85, 0.42, 1.35, C.woodD); }
      return;
    }
    let no = (k - 1) * 3 + 1;
    roomFloor(s, 10.5, (f, i) => {
      if (k === 1 && i === 0) staffRoom(f, R);
      else classroom(f, R, no++ + 5);
      f.decal('door', f.doorU[1] + 0.9, 1.8, 0.5, 0.35, 'class');
    }, wallC);
    const bd = bands(b);
    s.decal(bd.xr - 0.05, 1.8, b.D - 5, -1, 0, 1.6, 1.1, 'notice');
    s.decal(bd.xr - 0.05, 1.8, b.D - 8, -1, 0, 0.9, 1.2, 'poster' + (1 + k % 4));
  }
  function hospitalFloor(s) {
    const b = s.b, R = rng(b.iseed + s.k * 131), k = s.k, W = b.W, D = b.D;
    const wallC = [0.74, 0.80, 0.76];
    if (k === 0) { // reception counter (the heal desk), queue benches, pharmacy, the waiting area and its TV
      const g = ground(b), corr = s.room('Reception', true);
      const bd = bands(b);
      // queue benches in rows facing the counter (front right of the lobby)
      for (let z = g.dz0 + 2.6; z < D - 5.2; z += 1.4) for (let x = g.dx0 - 1; x + 2.4 < W - 4; x += 3) benchSteel(s, x, z, x + 2.4);
      // pharmacy: counter along the right wall, shelves of medicine behind
      const px0 = W - 3.2, pz0 = 2, pz1 = Math.min(g.dz0 - 1, 10);
      s.box(px0, 0, pz0, px0 + 0.6, 1.05, pz1, C.white, true);
      s.box(px0 - 0.05, 1.05, pz0 - 0.05, px0 + 0.65, 1.1, pz1 + 0.05, C.marble);
      for (const y of [0.4, 0.9, 1.4, 1.9]) {
        s.box(W - 0.45, y - 0.03, pz0, W - 0.05, y, pz1, C.woodL);
        for (let z = pz0 + 0.05; z < pz1 - 0.2; z += 0.18) if (R() < 0.8) s.box(W - 0.4, y, z, W - 0.15, y + 0.12 + R() * 0.1, z + 0.14, [0.3 + R() * 0.6, 0.3 + R() * 0.6, 0.3 + R() * 0.6]);
      }
      s.decal(W - 0.05, 2.45, (pz0 + pz1) / 2, -1, 0, 2.2, 0.55, 'pharmacy');
      s.use(px0 - 0.7, 1, (pz0 + pz1) / 2, { label: 'Buy medicine ৳150 · ওষুধ কিনুন', r: 2, fn: medicine });
      // waiting area TV and posters on the back wall
      const tvx = (g.dx0 + px0) / 2;
      const tv = s.decal(tvx, 2.1, 0.02, 0, 1, 1.4, 0.8, 'tvoff', { screen: true, room: corr, on: true });
      corr.tvs.push(tv);
      s.use(tvx, 1, 1.8, tvUse(corr, tv));
      for (let x = bd.xr + 1.5; x < tvx - 2; x += 3) for (const z of [2.2, 3.8]) benchSteel(s, x, z, x + 2.4);
      s.decal(bd.xr + 2, 1.9, 0.02, 0, 1, 0.8, 1.1, 'hposter1');
      s.decal(g.dx0 + 2, 2.55, g.dz0 - 0.05, 0, -1, 2.4, 0.55, 'recep');
      s.decal(W / 2, 2.6, D - 0.35, 0, -1, 2.6, 0.5, 'emerg');
      // wheelchairs and a stretcher near the door
      s.box(W - 3.6, 0, D - 1.6, W - 1.6, 0.85, D - 0.9, C.steel, 'metal');
      s.box(W - 3.55, 0.85, D - 1.55, W - 1.65, 0.95, D - 0.95, C.hospG);
      for (let z = 4; z < D - 6; z += 6) for (let x = g.dx0 - 1; x < W - 4; x += 8) s.glowBox(x, CH - 0.07, z - 0.05, x + 1.2, CH - 0.03, z + 0.05, corr);
      return;
    }
    let no = (k - 1) * 8 + 1;
    roomFloor(s, 9.2, (f, i) => {
      if (k === 1 && i === 0) { theatre(f, R); f.decal('door', f.doorU[1] + 1.2, 2.0, 1.4, 0.35, 'ot'); }
      else { ward(f, R, no); f.decal('door', f.doorU[1] + 0.9, 2.0, 0.9, 0.35, 'ward' + (no % 3)); no++; }
    }, wallC);
    // nurse station in corridor A
    const bd = bands(b), z = bd.single ? D - 6 : D / 2 + 2;
    s.box(0.05, 0, z, 0.75, 1.05, z + 2.6, C.white, true); s.box(0.02, 1.05, z - 0.05, 0.8, 1.1, z + 2.65, C.marble);
    s.box(0.05, 1.1, z + 0.4, 0.3, 1.45, z + 0.9, C.dark); // the ward phone and register
    s.decal(0.02, 1.9, z + 1.3, 1, 0, 0.9, 0.25, 'ward' + (k % 3));
    s.decal(0.02, 1.8, z + 4.0, 1, 0, 0.8, 1.1, 'hposter2');
  }
  function benchSteel(s, x0, z, x1) { // a row of linked steel chairs
    for (let x = x0; x + 0.48 <= x1 + 0.01; x += 0.6) { // moulded plastic seats on a steel beam
      s.box(x + 0.02, 0.42, z, x + 0.5, 0.47, z + 0.42, C.blue);
      s.box(x + 0.02, 0.5, z + 0.38, x + 0.5, 0.88, z + 0.44, C.blue);
    }
    s.box(x0, 0.36, z + 0.15, x1, 0.42, z + 0.25, C.steel);
    s.box(x0 + 0.1, 0, z + 0.1, x0 + 0.15, 0.42, z + 0.35, C.steelD); s.box(x1 - 0.15, 0, z + 0.1, x1 - 0.1, 0.42, z + 0.35, C.steelD);
    s.box(x0, 0, z, x1, 0.42, z + 0.45, null, 'metal');
  }
  // the lobby furniture buildings.js keeps (reception desk, sofa): local positions
  function ground(b) {
    const dx0 = Math.max(CORE_W + 1.5, b.W / 2 - 2.5), dz0 = b.D / 2 - 0.5;
    return { dx0, dz0, dx1: dx0 + 4, dz1: dz0 + 0.8 };
  }
  function bankFloor(s) {
    const b = s.b, R = rng(b.iseed + s.k * 131), W = b.W, D = b.D;
    if (s.k !== 0) return;
    const g = ground(b), hall = s.room('Banking hall', true), bd = bands(b);
    F.floorCover(frame(s, { x0: bd.xr, z0: 0, x1: W, z1: D }, 'z1'), [0.62, 0.58, 0.52]);
    // the vault at the back right: thick walls, the round door (runtime mesh), a gate in front
    const vx0 = W - 9, vz1 = 6.5;
    s.box(vx0, 0, 0, vx0 + 0.5, CH, vz1, C.vault, 'concrete');
    s.box(vx0, 0, vz1 - 0.5, W, CH, vz1, C.vault, 'concrete');
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) s.box(vx0 + 1 + i * 1.8, 0, 0.3 + j * 1.9, vx0 + 2.4 + i * 1.8, 1.1 + (i + j) % 2 * 0.6, 1.6 + j * 1.9, C.steelD, 'metal'); // deposit lockers inside
    const vd = { x: (vx0 + W) / 2, z: vz1 };
    s.decal(vd.x, 1.25, vz1 + 0.02, 0, 1, 2.3, 2.3, 'vaultdoor');
    s.decal(vd.x, 2.85, vz1 + 0.02, 0, 1, 2.0, 0.35, 'vaultsign');
    s.use(vd.x, 1, vz1 + 1.2, { label: 'Vault · ভল্ট (locked · বন্ধ)', fn: vaultUse });
    s.vault = Object.assign({ y: s.y }, (() => { const [x, z] = s.wpt(vd.x, vz1 + 0.3); return { x, z }; })());
    // teller counters behind glass, the staff desks behind them
    const tz = 11, tx0 = bd.xr + 2, tx1 = vx0 - 1.5;
    s.box(tx0, 0, tz, tx1 - 1.6, 1.1, tz + 0.8, C.teak, true);
    s.box(tx0 - 0.05, 1.1, tz - 0.05, tx1 - 1.55, 1.15, tz + 0.85, C.marble);
    s.softBox(tx0, 1.15, tz + 0.35, tx1 - 1.6, 2.4, tz + 0.4, C.glassC, 0.28);
    s.box(tx0, 2.4, tz + 0.3, tx1 - 1.6, 2.5, tz + 0.45, C.teak);
    s.box(tx0, 1.15, tz + 0.3, tx0 + 0.06, 2.45, tz + 0.45, C.teak, 'glass');
    s.box(tx0, 1.15, tz + 0.33, tx1 - 1.6, 2.4, tz + 0.42, null, 'glass');
    const tellers = [];
    let n = 1;
    for (let x = tx0 + 1.2; x < tx1 - 2.5; x += 2.6) {
      s.decal(x, 2.62, tz + 0.82, 0, 1, 1.1, 0.25, 'teller' + (1 + (n++ - 1) % 4));
      s.box(x - 0.3, 1.15, tz + 0.15, x + 0.3, 1.5, tz + 0.3, C.dark); // monitor
      F.chair(frame(s, { x0: x - 1, z0: tz - 1.2, x1: x + 1, z1: tz }, 'z1'), 1, 0.4, C.blue, 'v-');
      s.box(x - 0.6, 0, tz - 2.8, x + 0.6, 0.76, tz - 2.1, C.woodL, true); // back-office desk
      tellers.push((() => { const [wx, wz] = s.wpt(x, tz - 0.6); return { x: wx, y: s.y, z: wz }; })());
    }
    // queue barriers: posts and belts in front of the counters
    for (let x = tx0 + 1; x < tx1 - 2.5; x += 1.6) for (const z of [tz + 2.0, tz + 3.4]) {
      s.box(x - 0.04, 0, z - 0.04, x + 0.04, 0.95, z + 0.04, C.steel);
      s.box(x - 0.12, 0, z - 0.12, x + 0.12, 0.03, z + 0.12, C.steelD);
      if (x + 1.6 < tx1 - 2.5) s.box(x, 0.86, z - 0.015, x + 1.6, 0.92, z + 0.015, C.belt);
    }
    s.decal(tx0 + 0.4, 1.4, tz + 3.5, 0, 1, 0.6, 0.3, 'queue');
    // the ATM wall on the right side, near the front
    const az0 = D - 13;
    s.box(W - 0.6, 0, az0, W, CH, az0 + 5.2, C.steelD, 'concrete');
    for (let i = 0; i < 3; i++) {
      const z = az0 + 0.9 + i * 1.7;
      s.box(W - 1.1, 0, z - 0.4, W - 0.6, 1.5, z + 0.4, [0.12, 0.18, 0.40], 'metal');
      s.decal(W - 1.12, 1.25, z, -1, 0, 0.45, 0.35, 'atm', { screen: true, on: true });
      s.use(W - 1.8, 1, z, { label: 'Use ATM · এটিএম', r: 1.2, fn: atmUse });
    }
    s.decal(W - 0.62, 2.5, az0 + 2.6, -1, 0, 2.4, 0.45, 'bank');
    // manager cabins: glass walls on the right, between the counters and the ATM wall
    const mz0 = tz + 4.5, mz1 = az0 - 1, mx0 = W - 6;
    if (mz1 - mz0 > 5) {
      const mid = (mz0 + mz1) / 2;
      for (const [a, c2, nm] of [[mz0, mid, 'Manager'], [mid, mz1, 'Credit officer']]) {
        const room = s.room(nm, true);
        s.softBox(mx0, 0, a, mx0 + 0.06, 2.6, c2 - 1.1, C.glassC, 0.25);
        s.box(mx0, 0, a, mx0 + 0.06, 2.6, c2 - 1.1, null, 'glass');
        s.box(mx0, 2.6, a, mx0 + 0.08, CH, c2, C.teak);
        s.box(mx0, 0, a - 0.05, W, CH, a + 0.05, C.teak, 'concrete');
        const f = frame(s, { x0: mx0, z0: a, x1: W, z1: c2 }, 'x0');
        F.table(f, f.w / 2 - 0.9, f.d - 2.2, f.w / 2 + 0.9, f.d - 1.3, 0.78, C.teak);
        F.chair(f, f.w / 2, f.d - 0.8, C.dark, 'u-'); F.chair(f, f.w / 2 - 0.5, f.d - 2.8, C.teak, 'v+'); F.chair(f, f.w / 2 + 0.5, f.d - 2.8, C.teak, 'v+');
        F.plant(f, 0.6, f.d - 0.5); f.decal('far', f.w / 2, 2.0, 1.0, 0.7, 'calli');
        f.lamp(f.w / 2, f.d / 2, room);
      }
      s.box(mx0, 0, mz1 - 0.05, W - 0.6, CH, mz1 + 0.05, C.teak, 'concrete');
    }
    // the guard: a stool and a desk by the door, another by the vault
    const guards = [];
    for (const [x, z, yaw] of [[g.dx0 + 6.5, D - 1.8, 0], [vx0 - 1.2, vz1 + 1.5, 0]]) {
      s.box(x - 0.2, 0, z - 0.2, x + 0.2, 0.5, z + 0.2, C.dark, true);
      const [wx, wz] = s.wpt(x, z); guards.push({ x: wx, y: s.y, z: wz, yaw });
    }
    s.decal(W / 2, 2.6, D - 0.35, 0, -1, 3.0, 0.55, 'bank');
    for (let z = 4; z < D - 3; z += 5) for (let x = bd.xr + 2; x < W - 4; x += 6) s.glowBox(x, CH - 0.07, z - 0.05, x + 1.2, CH - 0.03, z + 0.05, hall);
    s.bankInfo = { tellers, guards };
    void R;
  }
  function apartmentFloor(s) {
    const b = s.b, k = s.k, R = rng(b.iseed + k * 131), D = b.D;
    if (k === 0) { // lobby: mailboxes, a guard's chair, plants, the building's notice board, the caretaker's desk
      const g = ground(b), bd = bands(b), corr = s.room('Lobby', true);
      if (!b.ihome) s.use(g.dx0 + 2, 1, g.dz0 + 1.6, { label: 'Caretaker · rent or buy a flat · কেয়ারটেকার', r: 2.2, fn: () => caretaker(b) });
      s.box(bd.xr + 0.5, 0.9, 0.02, bd.xr + 4.5, 1.9, 0.3, C.steelD, 'metal');
      for (let i = 0; i < 16; i++) s.box(bd.xr + 0.55 + (i % 8) * 0.49, 0.95 + Math.floor(i / 8) * 0.48, 0.3, bd.xr + 0.99 + (i % 8) * 0.49, 1.37 + Math.floor(i / 8) * 0.48, 0.32, C.steel);
      s.decal(bd.xr + 6.5, 1.8, 0.02, 0, 1, 1.4, 1.0, 'rules');
      F.chair(frame(s, { x0: g.dx0, z0: g.dz0 - 1.4, x1: g.dx0 + 2, z1: g.dz0 }, 'z1'), 1, 0.7, C.blue, 'v-');
      for (const [x, z] of [[bd.xr + 1, D - 5.5], [b.W - 1, 1], [b.W - 1, g.dz0]]) F.plant(frame(s, { x0: x - 0.5, z0: z - 0.5, x1: x + 0.5, z1: z + 0.5 }, 'z1'), 0.5, 0.5, 1.2);
      for (let z = 4; z < D - 3; z += 6) s.glowBox(b.W / 2 - 0.6, CH - 0.07, z - 0.05, b.W / 2 + 0.6, CH - 0.03, z + 0.05, corr);
      return;
    }
    let no = 1;
    const homeFloor = k === 1 && (b.ihome || (s.mode === 'vis' && ownFlat(b))); // flat 1A: the safehouse's, or one you rent / own
    roomFloor(s, b.W > 30 ? 9.6 : 8.4, (f, i) => {
      const unit = String.fromCharCode(65 + i);
      flat(f, R, { no: k + unit, home: homeFloor && i === 0 });
      f.decal('door', f.doorU[1] + 0.35, 1.6, 0.3, 0.2, 'flatno', { text: k + unit });
      no++;
    }, PAINT[(b.iseed + k) % PAINT.length].map(x => x * 0.9));
    void no;
  }
  function officeFloor() { /* kept as buildings.js made it */ }

  // ---------- homes (one room huts: village and beach houses, town houses) ----------
  function homeFloor(s) {
    const b = s.b, R = rng(b.iseed), W = b.W, D = b.D;
    if (b.itype === 'townhouse') {
      // two rooms: front living room, back bedroom
      const zm = D * 0.45, paint = PAINT[b.iseed % PAINT.length];
      s.wallX(zm, 0, W, paint, [[W * 0.7, W * 0.7 + 1]]);
      const lf = frame(s, { x0: 0, z0: zm + 0.06, x1: W, z1: D }, 'z1');
      const lr = s.room('Living room', true);
      F.floorCover(lf, FLOORC[b.iseed % FLOORC.length]);
      F.sofa(lf, 0.1, 0.9, 0.95, Math.min(lf.d - 0.3, 2.9), SOFAS[b.iseed % SOFAS.length], 'u0');
      F.rug(lf, 1.2, 0.8, W * 0.55, lf.d - 0.4, RUGS[b.iseed % RUGS.length]);
      lf.box(W - 0.5, 1.0, W - 0.05, 2.4, 0, 0.55, C.teak, true);
      const tv = F.tv(lf, 'right', 1.7, 1.15, lr, false); const tvR = R(); if (tv && tvR < 0.5) tv.on = true;
      lf.use(W - 1.2, 1.7, 1, tvUse(lr, tv));
      lf.decal('left', lf.d - 0.8, 1.7, 0.6, 0.85, 'cal2'); lf.decal('far', W * 0.35, 1.8, 0.7, 0.5, 'photo');
      lf.fan(W / 2, lf.d / 2, lr); lf.lamp(W / 2, lf.d / 2 + 0.8, lr, true); lf.use(0.6, 0.5, 1, lightUse(lr));
      const bf = frame(s, { x0: 0, z0: 0, x1: W, z1: zm - 0.06 }, 'z1');
      const br = s.room('Bedroom', R() < 0.5);
      F.bed(bf, 0.3, bf.d - 2.1, 1.9, bf.d - 0.1, SHEETS[b.iseed % SHEETS.length], 'down', 'v1');
      F.almirah(bf, W - 0.65, 0.3, W - 0.1, 1.3);
      F.table(bf, W - 1.4, bf.d - 0.8, W - 0.2, bf.d - 0.15, 0.74, C.woodL);
      bf.fan(W / 2, bf.d / 2, br); bf.lamp(W / 2, 1.0, br); bf.use(W * 0.7 + 0.5, 0.6, 1, lightUse(br));
      return;
    }
    // village / beach house: earth floor, charpai, clay stove and pots, a trunk, the washing line, a lantern
    const f = frame(s, { x0: 0, z0: 0, x1: W, z1: D }, 'z1');
    const room = s.room('Ghar', R() < 0.8);
    F.floorCover(f, [0.38, 0.28, 0.18]);
    f.box(0.4, f.d - 1.9, Math.min(f.w - 0.3, 2.8), f.d - 0.2, 0.005, 0.015, C.mat); // a mat (pati)
    // charpai: wooden frame, legs, woven jute
    const cu0 = 0.15, cu1 = 2.05, cv1 = f.d - 0.15, cv0 = cv1 - 0.95;
    f.box(cu0, cv0, cu1, cv1, 0.4, 0.46, C.wood, true);
    f.box(cu0 + 0.06, cv0 + 0.06, cu1 - 0.06, cv1 - 0.06, 0.44, 0.47, C.jute);
    for (const [u, v] of [[cu0, cv0], [cu1 - 0.07, cv0], [cu0, cv1 - 0.07], [cu1 - 0.07, cv1 - 0.07]]) f.box(u, v, u + 0.07, v + 0.07, 0, 0.42, C.woodD);
    f.box(cu0 + 0.1, cv0 + 0.1, cu0 + 0.55, cv1 - 0.1, 0.47, 0.56, C.pillow);
    f.box(cu0 + 0.7, cv0 + 0.1, cu1 - 0.1, cv1 - 0.1, 0.47, 0.5, SHEETS[Math.floor(R() * SHEETS.length)]); // kantha
    f.use((cu0 + cu1) / 2, cv0 - 0.4, 1, { label: 'Rest · বিশ্রাম নিন', fn: (p) => { rest(p, 25); } });
    // clay stove (chula) in the far right corner, pots and a kolshi
    const su = f.w - 0.75, sv = f.d - 0.6;
    f.box(su - 0.45, sv - 0.4, su + 0.45, sv + 0.4, 0, 0.32, C.clay, true);
    f.box(su - 0.3, sv - 0.25, su + 0.3, sv + 0.25, 0.32, 0.34, C.clayD);
    f.pot(su, sv, 0.48, 0.17, C.clayD);
    for (let i = 0; i < 3; i++) f.pot(f.w - 0.35, f.d - 1.4 - i * 0.45, 0.2, 0.2, C.clay); // kolshi (water pots)
    f.box(f.w - 0.6, 0.4, f.w - 0.1, 1.5, 0, 0.5, [0.15, 0.25, 0.45], true); // the tin trunk
    f.box(f.w - 0.62, 0.38, f.w - 0.08, 1.52, 0.5, 0.53, C.steelD);
    f.box(f.w - 0.35, 0.1, f.w - 0.05, 1.3, 1.35, 1.38, C.woodL); f.pot(f.w - 0.2, 0.5, 1.48, 0.1, C.steel); f.pot(f.w - 0.2, 0.9, 1.48, 0.1, C.clayD);
    // washing line along the left wall
    f.box(0.15, 0.5, 0.18, f.d - 1.4, 1.95, 1.97, C.white);
    for (let v = 0.7; v < f.d - 1.6; v += 0.5) if (R() < 0.75) f.box(0.13, v, 0.2, v + 0.42, 1.25 + R() * 0.4, 1.95, SHEETS[Math.floor(R() * SHEETS.length)]);
    if (b.ibeach) f.soft(f.w * 0.35, f.d - 0.35, f.w * 0.75, f.d - 0.05, 0.6, 2.0, [0.25, 0.45, 0.35], 0.6); // a fishing net on the wall
    f.decal('far', f.w / 2, 1.7, 0.55, 0.8, 'cal' + (1 + (b.iseed % 2)));
    if (R() < 0.5) f.decal('left', f.d - 1.0, 1.65, 0.6, 0.45, 'calli');
    // hurricane lantern hanging from the roof beam
    f.box(f.w / 2 - 0.01, f.d / 2 - 0.01, f.w / 2 + 0.01, f.d / 2 + 0.01, 2.0, b.top - b.y0, C.steelD);
    f.glow(f.w / 2 - 0.08, f.d / 2 - 0.08, f.w / 2 + 0.08, f.d / 2 + 0.08, 1.75, 2.0, room);
    room.warm = true;
    f.use(f.w / 2 + 0.6, 0.6, 1, lightUse(room, 'Lantern · হারিকেন'));
  }

  // dispatch: generate floor k of a typed building
  const GEN = { school: schoolFloor, hospital: hospitalFloor, bank: bankFloor, apartments: apartmentFloor, office: officeFloor, village: homeFloor, townhouse: homeFloor };
  function genFloor(b, k, mode) {
    const s = Sink(b, k, mode || 'vis');
    const g = GEN[b.itype];
    if (g) g(s);
    return s;
  }

  // ======================================================================================================
  // plan hook
  // ======================================================================================================
  function strip(b) { // drop the office desks buildings.js put on the upper floors
    if (!b.fur || b.fur.length < 4) return;
    const [p0, c0, p1, c1] = b.fur;
    b.parts.splice(p0, p1 - p0); b.cols.splice(c0, c1 - c0);
    b.fur = null;
  }
  function typeTower(b, i, zones) {
    if (b.func === 'hospital') return 'hospital';
    if (b.func === 'safehouse') return 'apartments';
    if (b.func) return null;
    if (OFFICE.has(b.name)) return null;
    return i === 0 ? 'bank' : 'apartments';
  }
  function furnishAll(b) {
    for (let k = 0; k < (b.N || 1); k++) {
      const s = genFloor(b, k, 'cols');
      for (const c of s.cols) b.cols.push(c);
      if (s.cols.length) b.hasInner = true;
    }
  }
  function onPlan(X) {
    const out = X.out;
    const towers = out.filter(b => b.kind === 'tower' && b.enter && b.N >= 2);
    let plain = 0, napt = 0;
    const bankInfo = {};
    for (const b of towers) {
      const t = typeTower(b, b.func ? -1 : (!OFFICE.has(b.name) && b.W >= 30 && b.D >= 30 && b.N >= 8 ? plain++ : -1));
      if (!t) continue;
      b.itype = t; b.iseed = (b.seed || 7) * 7 + Math.round(b.W * 13 + b.D * 7 + b.N);
      if (t === 'bank') { b.name = NAMES.bank[0]; b.bn = NAMES.bank[1]; for (const sg of b.signs) { sg.en = b.name; sg.bn = b.bn; } }
      if (t === 'apartments' && !b.func) { const nm = APT[(napt++) % APT.length]; b.name = nm[0]; b.bn = nm[1]; for (const sg of b.signs) { sg.en = nm[0]; sg.bn = nm[1]; } }
      if (b.func === 'safehouse') b.ihome = true;
      if (t !== 'bank' && t !== 'office') strip(b);
      furnishAll(b);
    }
    // the school: three floors and a walled playground behind, at the west edge of the city
    const school = X.tryPlace(function school(cx, cz) {
      const R = rng(4242);
      const b = X.tower({ cx, cz, W: 36, D: 16, q: 1, N: 3, R, st: X.style(R, [0.72, 0.62, 0.42]), kind: 'tower', group: 'school', name: NAMES.school[0], bn: NAMES.school[1], seed: 4242, lift: false, deskC: [0.40, 0.25, 0.12] });
      playground(b, X);
      return b;
    }, -440, -280, 1.5);
    if (school) { school.itype = 'school'; school.iseed = 4242; strip(school); furnishAll(school); }
    // homes: village houses (tin and bamboo), beach houses, town houses at the port
    const V = I.byId.village, Bc = I.byId.beach, Pt = I.byId.port;
    const R = rng(777);
    const homes = [];
    const addHome = (cx, cz, o) => {
      const h = X.tryPlace(function home(x, z) {
        const b = X.hut(Object.assign({ cx: x, cz: z, q: o.q, kind: 'home', group: o.group }, o));
        b.parts.pop(); b.cols.pop(); b.desk = null; // the hut's counter: homes have none
        return b;
      }, cx, cz, 1.5);
      if (h) { h.itype = o.type; h.iseed = 100 + homes.length * 17; h.ibeach = !!o.beach; furnishAll(h); homes.push(h); }
    };
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + 0.4, r = 60 + i * 14;
      addHome(V.x + Math.cos(a) * r, V.z + Math.sin(a) * r, { type: 'village', W: 6.5 + R() * 1.5, D: 5 + R(), q: Math.floor(R() * 4), H: 2.7, gable: 1.3, wall: [[0.55, 0.44, 0.25], [0.42, 0.40, 0.36], [0.30, 0.40, 0.42]][i % 3], roofC: i % 2 ? [0.40, 0.40, 0.42] : [0.38, 0.20, 0.10], group: 'village' });
    }
    for (let i = 0; i < 3; i++) addHome(Bc.x - 250 + i * 30, Bc.z - 40 - i * 12, { type: 'village', beach: true, W: 6.5, D: 5, q: 0, H: 2.7, gable: 1.3, wall: [0.56, 0.46, 0.30], roofC: [0.32, 0.22, 0.12], group: 'beach' });
    for (let i = 0; i < 3; i++) addHome(Pt.x - 210 + i * 18, Pt.z + 170, { type: 'townhouse', W: 9, D: 7.5, q: 0, H: 3.3, wall: PAINT[i % PAINT.length].map(x => x * 0.8), group: 'port' });
    IN.planInfo = { school: school ? school.id : null, homes: homes.map(h => h.id) };
  }
  // the playground behind the school (local z < 0): a flat yard, a low wall, goalposts, a small Shaheed Minar
  function playground(b, X) {
    const y = b.y0, W = b.W, z0 = -22, add = (x0, y0, z0_, x1, y1, z1, c, col) => {
      b.parts.push({ x0, y0, z0: z0_, x1, y1, z1, c, m: 's' });
      if (col) b.cols.push({ x0, y0, z0: z0_, x1, y1, z1, mat: col });
    };
    const [lo] = B._test.groundRange(...(() => { const [ax, az] = xf(b, -1, z0 - 1), [bx, bz] = xf(b, W + 1, 0); return [Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz)]; })());
    add(-0.5, lo - 1.2, z0, W + 0.5, y - 0.3, -0.3, [0.32, 0.31, 0.29], 'concrete');
    add(-0.5, y - 0.3, z0, W + 0.5, y - 0.28, -0.3, [0.46, 0.36, 0.24]);
    for (const [x0, z0_, x1, z1] of [[-0.5, z0, W + 0.5, z0 + 0.25], [-0.5, z0, -0.25, -0.3], [W + 0.25, z0, W + 0.5, z0 / 2 - 1.6], [W + 0.25, z0 / 2 + 1.6, W + 0.5, -0.3]]) add(x0, y - 0.3, z0_, x1, y + 1.2, z1, [0.70, 0.66, 0.58], 'concrete');
    // goalposts at both ends
    for (const gx of [3, W - 3]) {
      const zm = z0 / 2;
      add(gx - 0.05, y - 0.3, zm - 1.8, gx + 0.05, y + 2.0, zm - 1.7, C.white); add(gx - 0.05, y - 0.3, zm + 1.7, gx + 0.05, y + 2.0, zm + 1.8, C.white);
      add(gx - 0.05, y + 1.95, zm - 1.8, gx + 0.05, y + 2.05, zm + 1.8, C.white);
    }
    add(W / 2 - 0.05, y - 0.28, z0 + 0.5, W / 2 + 0.05, y - 0.27, -0.8, [0.85, 0.85, 0.8]); // halfway line
    // Shaheed Minar: plinth, the tall bent column, side columns and the red sun
    const mx = W / 2, mz = z0 + 2.5;
    add(mx - 2.2, y - 0.3, mz - 1.2, mx + 2.2, y + 0.3, mz + 1.2, C.white, 'concrete');
    for (const [dx, h] of [[-1.5, 1.8], [-0.8, 2.3], [0, 3.0], [0.8, 2.3], [1.5, 1.8]]) {
      add(mx + dx - 0.2, y + 0.3, mz - 0.2, mx + dx - 0.12, y + 0.3 + h, mz - 0.12, C.white);
      add(mx + dx + 0.12, y + 0.3, mz - 0.2, mx + dx + 0.2, y + 0.3 + h, mz - 0.12, C.white);
      add(mx + dx - 0.2, y + 0.22 + h, mz - 0.2, mx + dx + 0.2, y + 0.3 + h, mz - 0.12, C.white);
    }
    add(mx - 0.7, y + 1.4, mz - 0.45, mx + 0.7, y + 2.8, mz - 0.4, C.red);
    void X;
  }

  // ======================================================================================================
  // runtime
  // ======================================================================================================
  let S = null;
  const LIGHTS = [0, 1, 2, 3];
  const FLOORS_AROUND = [0, 1, 1, 1];
  function lightUse(room, label) {
    return { label: label || 'Lights · বাতি', r: 1.3, fn: () => { if (!S) return; S.lit[room.key] = !isLit(room); S.dirtyGlow = true; click(); } };
  }
  function tvUse(room, tv) {
    return { label: 'TV · টিভি', r: 2.2, fn: () => { if (!S || !tv) return; S.tv[tv.key] = !tvOn(tv); S.dirtyDecal = true; click(); } };
  }
  const isLit = (room) => (S && room.key in S.lit ? S.lit[room.key] : room.lit0);
  const tvOn = (tv) => (S && tv.key in S.tv ? S.tv[tv.key] : !!tv.on);
  function click() { if (VG.Audio && VG.Audio.ui) VG.Audio.ui(); }
  function banner(a, b) { if (VG.HUD && VG.HUD.banner) VG.HUD.banner(a, b); }
  function sleep(p) { rest(p, 100); savePlace(p); banner('ঘুম ভাঙল · RESTED', 'Saved: you will wake up here · এখানেই জাগবেন'); }
  // the respawn point (VG.Islands.respawn reads it), as the safehouse desk does
  function savePlace(p) {
    const G = VG.Game;
    if (!p || !p.pos || !G || !G.store || !I.saveKey) return;
    const sv = G.store.get(I.saveKey, null) || {};
    sv.safe = { x: +p.pos.x.toFixed(2), y: +p.pos.y.toFixed(2), z: +p.pos.z.toFixed(2), yaw: +(p.yaw || 0).toFixed(3) };
    G.store.set(I.saveKey, sv);
    if (I.Econ && I.Econ.save) VG.safe('econ-save', I.Econ.save);
  }
  // your bed: sleep (full health, saves the spot) and the clothes you own (the wardrobe)
  function bedPanel(b, p) {
    const E = I.Econ;
    if (!E || !E.choose) { sleep(p); return; }
    E.choose({
      title: ['আমার বাসা · ' + (b.bn || ''), 'Home · ' + (b.name || '') + ' · Flat 1A'], verb: 'choose',
      sub: 'Sleep to rest and save · পোশাক বদলান',
      rows: () => [{ name: 'Sleep and save here', bn: 'ঘুমান ও সংরক্ষণ করুন', note: 'full health', act: () => { E.close(); sleep(p); return ''; } }]
        .concat((E.outfitList ? E.outfitList() : []).map(o => ({
          name: 'Wear: ' + o.name, bn: o.bn, cur: o.wearing, ok: !o.wearing, note: o.wearing ? 'Wearing · পরে আছেন' : 'Wardrobe · আলমারি',
          act: () => { E.wear(o.id); return 'Changed · পোশাক বদলানো হলো'; },
        }))),
    });
  }
  // the caretaker at the lobby desk of an apartment tower: rent flat 1A for a while, buy it, sell it back
  function ownFlat(b) { const E = I.Econ; return !!(b && b.itype === 'apartments' && !b.ihome && E && E.flat && E.flat(b.id)); }
  function caretaker(b) {
    const E = I.Econ;
    if (!E || !E.choose || !E.HOME) { banner('কেয়ারটেকার নেই · NO ONE HERE', 'Come back later'); return; }
    const H = E.HOME, fm = E.fmt || ((n) => '৳' + n);
    E.choose({
      title: ['কেয়ারটেকার · ' + (b.bn || ''), 'Caretaker · ' + (b.name || 'Apartments')], verb: 'pay',
      rows: () => {
        const h = E.flat(b.id), rows = [];
        if (!h) {
          rows.push({ name: 'Rent flat 1A, 30 minutes', bn: 'ফ্ল্যাট ১এ ভাড়া · ৩০ মিনিট', price: H.rent, note: 'bed, save, wardrobe',
            act: () => (E.rentFlat(b.id) ? (moved(b, 'ফ্ল্যাট ভাড়া হলো · FLAT RENTED'), 'Flat 1A, floor 1 is yours for 30 minutes') : 'Not enough cash · টাকা নেই') });
          rows.push({ name: 'Buy flat 1A', bn: 'ফ্ল্যাট ১এ কিনুন', price: H.buy, note: 'yours for good',
            act: () => (E.buyFlat(b.id) ? (moved(b, 'ফ্ল্যাট কেনা হলো · FLAT BOUGHT'), 'Flat 1A, floor 1 is yours') : 'Not enough cash · টাকা নেই') });
        } else if (h.own) {
          rows.push({ name: 'Flat 1A is yours', bn: 'আপনার ফ্ল্যাট · ১ তলা', ok: false, note: 'Floor 1, the first door · ১ তলা' });
          rows.push({ name: 'Sell it back', bn: 'বিক্রি করুন', note: '+' + fm(Math.round(H.buy * H.sellK)), act: () => { const a = E.sellFlat(b.id); return a ? 'Sold for ' + fm(a) : ''; } });
        } else {
          const left = Math.ceil(h.rent / 60), full = h.rent > H.rentSecs * 3;
          rows.push({ name: 'Flat 1A rented, ' + left + ' min left', bn: 'ভাড়া · বাকি ' + left + ' মিনিট', ok: false, note: 'Floor 1 · ১ তলা' });
          rows.push({ name: 'Pay 30 more minutes', bn: 'আরও ৩০ মিনিট', price: full ? undefined : H.rent, ok: !full, note: full ? 'Paid up for now' : '',
            act: () => (E.rentFlat(b.id) ? 'Paid · ভাড়া দেওয়া হলো' : 'Not enough cash · টাকা নেই') });
          rows.push({ name: 'Buy it instead', bn: 'কিনে নিন', price: H.buy, act: () => (E.buyFlat(b.id) ? 'Flat 1A is yours' : 'Not enough cash · টাকা নেই') });
        }
        return rows;
      },
    });
  }
  function moved(b, head) { banner(head, (b.name || '') + ': floor 1, flat 1A · ১ তলা'); }
  // the lift panel's notes (buildings.js)
  B.floorNote = function (b, k) {
    if (k === 1 && b.itype === 'apartments' && (b.ihome || ownFlat(b))) return 'Your flat 1A · আপনার ফ্ল্যাট';
    if (k === 0 && b.itype === 'apartments' && !b.ihome) return 'Caretaker · কেয়ারটেকার';
    if (k === 0 && (b.itype === 'hospital' || b.itype === 'bank')) return b.itype === 'bank' ? 'Tellers, ATM · ব্যাংক' : 'Reception · অভ্যর্থনা';
    return '';
  };
  function rest(p, hp) { if (p) p.health = Math.min(100, Math.max(p.health || 0, Math.min(100, (p.health || 0) + hp))); banner('বিশ্রাম · RESTED', 'Health ' + Math.round(p && p.health || 0)); }
  function medicine(p) {
    const E = I.Econ;
    if (p && p.health >= 100) { banner('আপনি সুস্থ · YOU ARE FINE', 'No medicine needed'); return; }
    if (E && E.spend && !E.spend(150, 'Pharmacy')) { banner('টাকা নেই · NOT ENOUGH CASH', 'Medicine ৳150'); return; }
    if (p) p.health = Math.min(100, (p.health || 0) + 40);
    banner('ওষুধ · MEDICINE', '+40 health');
  }
  function atmUse() { const E = I.Econ; if (E && E.open && E.open('atm')) return; banner('এটিএম বন্ধ · ATM OFFLINE', 'Try again later'); }
  function vaultUse() { banner('ভল্ট বন্ধ · VAULT LOCKED', 'Time lock: only the manager can open it'); if (IN.onVault) VG.safe('vault', () => IN.onVault(IN.bank)); }

  // the school bell: an electric bell (two metal partials struck 18 times a second), heard around the school
  function bell(force) {
    const A = VG.Audio, G = VG.Game;
    if (!A || !A.ctx || !A.bus) return;
    const ctx = A.ctx(), bus = A.bus();
    if (!ctx || !bus) return;
    let vol = 0.35;
    if (!force && S && S.school && G && G.player) {
      const r = S.school.rect, p = G.player.pos;
      const d = Math.hypot(Math.max(r.x0 - p.x, 0, p.x - r.x1), Math.max(r.z0 - p.z, 0, p.z - r.z1));
      vol = 0.35 * clamp(1 - d / 120, 0, 1);
      if (vol < 0.01) return;
    }
    const t = ctx.currentTime, dur = 2.6;
    const out = ctx.createGain(); out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(vol, t + 0.05);
    out.gain.setValueAtTime(vol, t + dur - 0.2); out.gain.linearRampToValueAtTime(0.0001, t + dur);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 0.8;
    const am = ctx.createGain(); am.gain.value = 0;
    const lfo = ctx.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 18;
    const lg = ctx.createGain(); lg.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain);
    for (const [fr, g] of [[1180, 0.5], [2790, 0.35], [4330, 0.2], [5960, 0.1]]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = fr;
      const k = ctx.createGain(); k.gain.value = g; o.connect(k); k.connect(am);
      o.start(t); o.stop(t + dur + 0.05);
    }
    am.connect(bp); bp.connect(out); out.connect(bus);
    lfo.start(t); lfo.stop(t + dur + 0.05);
    if (S) S.bellAt = S.t;
  }

  // ---------- the atlas: every wall picture, board, poster, screen and sign on one canvas ----------
  const TILE = 128, AW = 2048, AH = 2048;
  // [id, w, h] in tiles; packed in rows
  const TILES = [
    ['board1', 4, 2], ['board2', 4, 2], ['board3', 4, 2], ['notice', 3, 2], ['routine', 2, 3], ['map', 3, 2], ['alpha', 3, 2],
    ['flag', 2, 1], ['clock', 1, 1], ['cal1', 2, 3], ['cal2', 2, 3], ['poster1', 2, 3], ['poster2', 2, 3], ['poster3', 2, 3], ['poster4', 2, 3],
    ['tvoff', 2, 1], ['tv1', 2, 1], ['tv2', 2, 1], ['tv3', 2, 1], ['ecg', 2, 1], ['atm', 1, 1], ['photo', 2, 1], ['calli', 2, 1], ['mirror', 1, 2],
    ['hposter1', 2, 3], ['hposter2', 2, 3], ['pharmacy', 4, 1], ['recep', 4, 1], ['emerg', 4, 1], ['ot', 4, 1], ['ward0', 3, 1], ['ward1', 3, 1], ['ward2', 3, 1],
    ['bank', 4, 1], ['teller1', 3, 1], ['teller2', 3, 1], ['teller3', 3, 1], ['teller4', 3, 1], ['queue', 2, 1], ['vaultsign', 4, 1], ['vaultdoor', 3, 3],
    ['motto', 3, 1], ['class', 2, 1], ['trophy', 3, 2], ['home', 2, 1], ['rules', 3, 2], ['flatno', 1, 1],
  ];
  const UV = {};
  (function pack() {
    let x = 0, y = 0, rowH = 0;
    for (const [id, w, h] of TILES.slice().sort((p, q) => q[2] - p[2] || q[1] - p[1])) {
      if (x + w > AW / TILE) { x = 0; y += rowH; rowH = 0; }
      UV[id] = { x, y, w, h };
      x += w; rowH = Math.max(rowH, h);
    }
  })();
  IN.atlasUsed = () => Math.max(...Object.values(UV).map(t => t.y + t.h)) * TILE; // tests: fits in AH
  const BN = '"Noto Sans Bengali", "Noto Sans Bengali UI", "Vrinda", sans-serif';
  function drawAtlas(cv) {
    const c = cv.getContext('2d');
    c.fillStyle = '#777'; c.fillRect(0, 0, AW, AH);
    const R = rng(55);
    const box = (id) => { const t = UV[id]; return [t.x * TILE, t.y * TILE, t.w * TILE, t.h * TILE]; };
    const txt = (s, x, y, size, color, o) => {
      o = o || {};
      c.font = (o.bold ? '700 ' : '400 ') + size + 'px ' + BN; c.fillStyle = color; c.textAlign = o.align || 'left'; c.textBaseline = 'middle';
      if (o.max) { const m = c.measureText(s).width; if (m > o.max) { c.save(); c.translate(x, y); c.scale(o.max / m, 1); c.fillText(s, 0, 0); c.restore(); return; } }
      c.fillText(s, x, y);
    };
    const frameRect = (x, y, w, h, col, t) => { c.fillStyle = col; c.fillRect(x, y, w, t); c.fillRect(x, y + h - t, w, t); c.fillRect(x, y, t, h); c.fillRect(x + w - t, y, t, h); };
    // blackboards with chalk
    const boards = {
      board1: ['তারিখ: ২৩/১২/২০২৬   সপ্তম শ্রেণি', 'গণিত: ভগ্নাংশ', '½ + ¼ = ¾', '৩/৫ × ১০ = ৬', 'Homework: Ex 4.2 (1-6)'],
      board2: ['বাংলা ব্যাকরণ: সন্ধি', 'বিদ্যা + আলয় = বিদ্যালয়', 'English: Present Tense', 'I go to school. She goes to school.', 'উপস্থিত: ৪২   অনুপস্থিত: ৩'],
      board3: ['বিজ্ঞান: সালোকসংশ্লেষণ', 'CO₂ + H₂O + আলো → খাদ্য + O₂', 'পাতা = খাদ্যের কারখানা', 'Class Test: Thursday', ''],
    };
    for (const id in boards) {
      const [x, y, w, h] = box(id);
      c.fillStyle = '#1d3326'; c.fillRect(x, y, w, h);
      for (let i = 0; i < 400; i++) { c.fillStyle = 'rgba(255,255,255,' + (R() * 0.05) + ')'; c.fillRect(x + R() * w, y + R() * h, 2 + R() * 30, 1 + R() * 4); }
      frameRect(x, y, w, h, '#5a3a1c', 10);
      boards[id].forEach((s, i) => txt(s, x + 28 + R() * 8, y + 38 + i * 44, i ? 30 : 32, 'rgba(240,240,230,0.88)', { max: w - 60 }));
      if (id === 'board3') { c.strokeStyle = 'rgba(240,240,230,0.8)'; c.lineWidth = 3; c.beginPath(); c.arc(x + w - 110, y + 180, 40, 0, Math.PI * 2); c.moveTo(x + w - 110, y + 220); c.lineTo(x + w - 110, y + 245); c.stroke(); }
    }
    // notice board: cork with pinned papers
    { const [x, y, w, h] = box('notice'); c.fillStyle = '#9a6a3a'; c.fillRect(x, y, w, h); frameRect(x, y, w, h, '#4a2c12', 8);
      txt('নোটিশ বোর্ড', x + w / 2, y + 26, 26, '#fff', { align: 'center', bold: true });
      const notes = [['বার্ষিক ক্রীড়া', '১৫ জানুয়ারি'], ['Exam Routine', 'Half-yearly'], ['বিজ্ঞান মেলা', 'অংশ নিন!'], ['টিফিন: ১টা', 'ছুটি: ৪টা']];
      notes.forEach((n, i) => { const nx = x + 16 + (i % 2) * (w / 2 - 6), ny = y + 50 + Math.floor(i / 2) * 100; c.fillStyle = ['#f4efe0', '#f6e27a', '#cfe8f5', '#f7d0d8'][i]; c.fillRect(nx, ny, w / 2 - 30, 88); c.fillStyle = '#c22'; c.beginPath(); c.arc(nx + (w / 2 - 30) / 2, ny + 6, 5, 0, 7); c.fill(); txt(n[0], nx + 8, ny + 30, 20, '#222', { max: w / 2 - 46, bold: true }); txt(n[1], nx + 8, ny + 60, 18, '#333', { max: w / 2 - 46 }); }); }
    // class routine table
    { const [x, y, w, h] = box('routine'); c.fillStyle = '#f2efe6'; c.fillRect(x, y, w, h); txt('ক্লাস রুটিন', x + w / 2, y + 24, 22, '#123', { align: 'center', bold: true });
      const days = ['শনি', 'রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ'], subj = ['বাংলা', 'ইংরেজি', 'গণিত', 'বিজ্ঞান', 'ধর্ম', 'সমাজ', 'চারু'];
      c.strokeStyle = '#335'; c.lineWidth = 1;
      days.forEach((d, i) => { txt(d, x + 8, y + 60 + i * 52, 16, '#222'); for (let j = 0; j < 3; j++) { c.strokeRect(x + 62 + j * 62, y + 42 + i * 52, 60, 40); txt(subj[(i * 3 + j) % 7], x + 66 + j * 62, y + 62 + i * 52, 14, '#234', { max: 52 }); } }); }
    // map of Bangladesh rivers (abstract) and the alphabet chart
    { const [x, y, w, h] = box('map'); c.fillStyle = '#e8e2c8'; c.fillRect(x, y, w, h); c.fillStyle = '#7fb069'; c.beginPath(); c.moveTo(x + 120, y + 30); c.bezierCurveTo(x + 260, y + 40, x + 250, y + 120, x + 300, y + 160); c.bezierCurveTo(x + 280, y + 230, x + 200, y + 240, x + 170, y + 200); c.bezierCurveTo(x + 120, y + 230, x + 80, y + 150, x + 110, y + 110); c.closePath(); c.fill();
      c.strokeStyle = '#2a6fb0'; c.lineWidth = 4; c.beginPath(); c.moveTo(x + 140, y + 40); c.bezierCurveTo(x + 170, y + 110, x + 210, y + 140, x + 200, y + 220); c.stroke(); txt('নদীমাতৃক দেশ', x + 16, y + 26, 22, '#333', { bold: true }); txt('পদ্মা · মেঘনা · যমুনা', x + 16, y + h - 20, 18, '#245'); }
    { const [x, y, w, h] = box('alpha'); c.fillStyle = '#fdf6d8'; c.fillRect(x, y, w, h); const L = 'অআইঈউঊঋএঐওঔকখগঘঙচছজঝঞটঠডঢণতথদধন'.split('');
      L.forEach((ch, i) => txt(ch, x + 22 + (i % 8) * 46, y + 34 + Math.floor(i / 8) * 56, 34, ['#c0392b', '#1e6b3a', '#1f4e9c', '#8e44ad'][i % 4])); }
    // the national flag
    { const [x, y, w, h] = box('flag'); c.fillStyle = '#006a4e'; c.fillRect(x, y, w, h); c.fillStyle = '#f42a41'; c.beginPath(); c.arc(x + w * 0.45, y + h / 2, h * 0.32, 0, 7); c.fill(); }
    { const [x, y, w, h] = box('clock'); c.fillStyle = '#777'; c.fillRect(x, y, w, h); c.fillStyle = '#fafaf5'; c.beginPath(); c.arc(x + w / 2, y + h / 2, w / 2 - 4, 0, 7); c.fill(); c.strokeStyle = '#333'; c.lineWidth = 6; c.stroke();
      c.lineWidth = 4; c.beginPath(); c.moveTo(x + w / 2, y + h / 2); c.lineTo(x + w / 2 + 22, y + h / 2 - 26); c.moveTo(x + w / 2, y + h / 2); c.lineTo(x + w / 2 - 34, y + h / 2 + 6); c.stroke(); }
    // calendars with a painted picture on top
    for (const [id, top, title] of [['cal1', '#4f8f3a', 'পৌষ ১৪৩৩'], ['cal2', '#2e6fa6', 'জানুয়ারি ২০২৭']]) {
      const [x, y, w, h] = box(id); c.fillStyle = '#fbfaf4'; c.fillRect(x, y, w, h);
      const g = c.createLinearGradient(x, y, x, y + h * 0.45); g.addColorStop(0, '#f0b56a'); g.addColorStop(1, top); c.fillStyle = g; c.fillRect(x + 8, y + 8, w - 16, h * 0.45);
      c.fillStyle = '#1b3a1b'; for (let i = 0; i < 6; i++) { c.fillRect(x + 20 + i * 38, y + h * 0.3 - i % 2 * 10, 6, 60); c.beginPath(); c.arc(x + 23 + i * 38, y + h * 0.3 - i % 2 * 10, 18, 0, 7); c.fill(); }
      txt(title, x + w / 2, y + h * 0.5 + 18, 22, '#a01818', { align: 'center', bold: true });
      for (let i = 0; i < 35; i++) txt(String((i % 31) + 1).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]), x + 18 + (i % 7) * 33, y + h * 0.5 + 56 + Math.floor(i / 7) * 30, 15, i % 7 === 5 ? '#c22' : '#333');
      txt('মায়ের দোয়া স্টোর', x + w / 2, y + h - 14, 14, '#555', { align: 'center' });
    }
    // posters: cleanliness, a film, a football match, a science fair
    const posters = [
      ['poster1', '#2c7a4b', 'পরিষ্কার পরিচ্ছন্ন থাকুন', 'Keep it clean', '#fff'], ['poster2', '#c0392b', 'মেঘের ঘর', 'এখন প্রেক্ষাগৃহে', '#ffe'],
      ['poster3', '#1f3b70', 'চাটগাঁ চিতা ফুটবল', 'ফাইনাল · শুক্রবার', '#ffd34d'], ['poster4', '#6a3d9a', 'বিজ্ঞান মেলা ২০২৭', 'স্কুল মাঠে', '#fff'],
      ['hposter1', '#e8f4f0', 'হাত ধুয়ে নিন', 'Wash your hands', '#1a6b5a'], ['hposter2', '#fff6e0', 'ডেঙ্গু থেকে সাবধান', 'জমা পানি ফেলুন', '#b03a2e'],
    ];
    for (const [id, bg, a, b2, fg] of posters) {
      const [x, y, w, h] = box(id); c.fillStyle = bg; c.fillRect(x, y, w, h);
      c.fillStyle = 'rgba(255,255,255,0.14)'; c.beginPath(); c.arc(x + w / 2, y + h * 0.42, w * 0.32, 0, 7); c.fill();
      if (id === 'poster3') { c.fillStyle = '#fff'; c.beginPath(); c.arc(x + w / 2, y + h * 0.42, 40, 0, 7); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(x + w / 2, y + h * 0.42, 14, 0, 7); c.fill(); }
      if (id === 'hposter1') { c.fillStyle = '#7fc8b5'; c.fillRect(x + w / 2 - 50, y + h * 0.3, 100, 70); c.fillStyle = '#4aa3df'; for (let i = 0; i < 6; i++) c.fillRect(x + w / 2 - 40 + i * 16, y + h * 0.3 - 20 - i % 2 * 8, 6, 14); }
      if (id === 'hposter2') { c.fillStyle = '#333'; c.beginPath(); c.ellipse(x + w / 2, y + h * 0.4, 46, 16, 0.3, 0, 7); c.fill(); c.fillRect(x + w / 2 - 50, y + h * 0.4, 100, 3); }
      txt(a, x + w / 2, y + h * 0.75, 26, fg, { align: 'center', bold: true, max: w - 20 });
      txt(b2, x + w / 2, y + h * 0.86, 20, fg, { align: 'center', max: w - 20 });
    }
    // TV screens: off, news, cricket, a drama; the OT monitor; the ATM screen
    { const [x, y, w, h] = box('tvoff'); c.fillStyle = '#060708'; c.fillRect(x, y, w, h); c.fillStyle = 'rgba(255,255,255,0.06)'; c.fillRect(x + 20, y + 10, w * 0.4, h * 0.3); }
    { const [x, y, w, h] = box('tv1'); c.fillStyle = '#1b2a4a'; c.fillRect(x, y, w, h); c.fillStyle = '#c9b18a'; c.fillRect(x + 40, y + 20, 70, 70); c.fillStyle = '#e8d0b0'; c.beginPath(); c.arc(x + 75, y + 40, 18, 0, 7); c.fill();
      c.fillStyle = '#c0392b'; c.fillRect(x, y + h - 34, w, 34); txt('সংবাদ · বন্দরে নতুন জেটি চালু', x + 8, y + h - 17, 18, '#fff', { max: w - 16 }); txt('খবর ২৪', x + w - 70, y + 16, 16, '#fff'); }
    { const [x, y, w, h] = box('tv2'); c.fillStyle = '#2f7a2f'; c.fillRect(x, y, w, h); c.fillStyle = '#c8b070'; c.fillRect(x + w / 2 - 14, y + 20, 28, h - 40); c.fillStyle = '#fff'; c.fillRect(x + w / 2 - 4, y + 28, 8, 12); c.fillRect(x + w / 2 - 4, y + h - 40, 8, 12);
      c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(x, y, w, 22); txt('চাটগাঁ ১৮৪/৪ (৩২.২)', x + 8, y + 11, 15, '#fff'); }
    { const [x, y, w, h] = box('tv3'); const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#6b2c3e'); g.addColorStop(1, '#e0a060'); c.fillStyle = g; c.fillRect(x, y, w, h);
      c.fillStyle = '#2a1a14'; c.fillRect(x + 50, y + 40, 40, 80); c.beginPath(); c.arc(x + 70, y + 32, 16, 0, 7); c.fill(); c.fillRect(x + 160, y + 46, 40, 74); c.beginPath(); c.arc(x + 180, y + 38, 15, 0, 7); c.fill(); txt('নাটক', x + w - 60, y + 16, 15, '#fff'); }
    { const [x, y, w, h] = box('ecg'); c.fillStyle = '#031208'; c.fillRect(x, y, w, h); c.strokeStyle = '#38f070'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y + 70);
      for (let i = 0; i < w; i += 64) { c.lineTo(x + i + 20, y + 70); c.lineTo(x + i + 26, y + 30); c.lineTo(x + i + 32, y + 100); c.lineTo(x + i + 38, y + 70); } c.stroke(); txt('HR 78   SpO₂ 98%', x + 8, y + 16, 16, '#7ff7a0'); }
    { const [x, y, w, h] = box('atm'); c.fillStyle = '#0d2c5a'; c.fillRect(x, y, w, h); txt('স্বাগতম', x + w / 2, y + 40, 22, '#f2c21b', { align: 'center' }); txt('Insert card', x + w / 2, y + 80, 14, '#fff', { align: 'center' }); }
    // photo (a family by a river, abstract figures), calligraphy frame, mirror
    { const [x, y, w, h] = box('photo'); c.fillStyle = '#c8a060'; c.fillRect(x, y, w, h); c.fillStyle = '#8fb8d0'; c.fillRect(x + 12, y + 12, w - 24, h * 0.5); c.fillStyle = '#5c8a4a'; c.fillRect(x + 12, y + 12 + h * 0.5, w - 24, h * 0.5 - 24);
      for (let i = 0; i < 4; i++) { c.fillStyle = ['#7a2f2f', '#2f4f7a', '#c07a2a', '#4a7a2f'][i]; c.fillRect(x + 60 + i * 38, y + 60 - (i === 3 ? -16 : 0), 22, 50 - (i === 3 ? 16 : 0)); c.fillStyle = '#5a3a24'; c.beginPath(); c.arc(x + 71 + i * 38, y + 52 + (i === 3 ? 16 : 0), 10, 0, 7); c.fill(); } }
    { const [x, y, w, h] = box('calli'); c.fillStyle = '#123d2a'; c.fillRect(x, y, w, h); frameRect(x, y, w, h, '#b8902a', 8); txt('শান্তি ও সমৃদ্ধি', x + w / 2, y + h / 2, 30, '#e8c860', { align: 'center', bold: true, max: w - 30 }); }
    { const [x, y, w, h] = box('mirror'); const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#9fb4bf'); g.addColorStop(0.5, '#dfe9ee'); g.addColorStop(1, '#8aa0ab'); c.fillStyle = g; c.fillRect(x, y, w, h); frameRect(x, y, w, h, '#6b4422', 8); }
    // signs
    const signs = [
      ['pharmacy', '#1a7a4c', 'ফার্মেসি · PHARMACY', '#fff'], ['recep', '#1f4e9c', 'অভ্যর্থনা · RECEPTION · টিকিট কাউন্টার', '#fff'], ['emerg', '#c0392b', 'জরুরি বিভাগ · EMERGENCY', '#fff'],
      ['ot', '#145a3a', 'অপারেশন থিয়েটার · OT', '#fff'], ['ward0', '#e8f4f0', 'মহিলা ওয়ার্ড · Female Ward', '#145a4a'], ['ward1', '#e8f4f0', 'পুরুষ ওয়ার্ড · Male Ward', '#145a4a'], ['ward2', '#e8f4f0', 'শিশু ওয়ার্ড · Children', '#145a4a'],
      ['bank', '#0d2c5a', 'পদ্মা ব্যাংক · PADMA BANK', '#f2c21b'], ['teller1', '#0d2c5a', 'ক্যাশ ১ · Cash 1', '#fff'], ['teller2', '#0d2c5a', 'ক্যাশ ২ · Cash 2', '#fff'], ['teller3', '#0d2c5a', 'জমা · Deposit', '#fff'], ['teller4', '#0d2c5a', 'হিসাব খুলুন · Accounts', '#fff'],
      ['queue', '#f2c21b', 'লাইনে দাঁড়ান', '#111'], ['vaultsign', '#222', 'ভল্ট · প্রবেশ নিষেধ · NO ENTRY', '#f2c21b'], ['motto', '#7a1f1f', 'শিক্ষাই জাতির মেরুদণ্ড', '#fff'],
      ['class', '#f4efe0', 'শ্রেণিকক্ষ', '#222'], ['home', '#6b4422', 'আমার বাসা · HOME', '#ffe6b0'],
    ];
    for (const [id, bg, s, fg] of signs) { const [x, y, w, h] = box(id); c.fillStyle = bg; c.fillRect(x, y, w, h); frameRect(x, y, w, h, 'rgba(0,0,0,0.3)', 4); txt(s, x + w / 2, y + h / 2 + 2, Math.min(44, h * 0.42), fg, { align: 'center', bold: true, max: w - 24 }); }
    { const [x, y, w, h] = box('trophy'); c.fillStyle = '#efe6cf'; c.fillRect(x, y, w, h); txt('কৃতি শিক্ষার্থী', x + w / 2, y + 26, 24, '#7a1f1f', { align: 'center', bold: true }); ['এসএসসি ২০২৬: জিপিএ ৫ — ৬৪ জন', 'জেলা বিতর্ক: প্রথম', 'আন্তঃস্কুল ফুটবল: রানার্স আপ'].forEach((s, i) => txt(s, x + 18, y + 80 + i * 50, 20, '#222', { max: w - 36 })); }
    { const [x, y, w, h] = box('rules'); c.fillStyle = '#f7f3e8'; c.fillRect(x, y, w, h); txt('ভবনের নিয়মাবলী', x + w / 2, y + 26, 24, '#123', { align: 'center', bold: true });
      ['গেট বন্ধ: রাত ১১টা', 'লিফটে ৮ জনের বেশি নয়', 'ছাদে কাপড় শুকান', 'গার্ড: ০১৮•••••৪৪'].forEach((s, i) => txt('• ' + s, x + 18, y + 70 + i * 40, 20, '#222', { max: w - 30 })); }
    { const [x, y, w, h] = box('flatno'); c.fillStyle = '#b8902a'; c.fillRect(x, y, w, h); txt('ফ্ল্যাট', x + w / 2, y + h / 2, 30, '#2a1a08', { align: 'center', bold: true }); }
    // the vault door: a round steel door with bolts and a wheel
    { const [x, y, w, h] = box('vaultdoor'); c.fillStyle = '#3a3c3e'; c.fillRect(x, y, w, h); const cx = x + w / 2, cy = y + h / 2, r = w / 2 - 8;
      const g = c.createRadialGradient(cx - 40, cy - 40, 20, cx, cy, r); g.addColorStop(0, '#b8bcc0'); g.addColorStop(1, '#5a5e62'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill();
      c.strokeStyle = '#2a2c2e'; c.lineWidth = 10; c.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c.fillStyle = '#8a8e92'; c.beginPath(); c.arc(cx + Math.cos(a) * (r - 22), cy + Math.sin(a) * (r - 22), 9, 0, 7); c.fill(); }
      c.strokeStyle = '#d8b040'; c.lineWidth = 8; c.beginPath(); c.arc(cx, cy, 60, 0, 7); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI; c.moveTo(cx + Math.cos(a) * 70, cy + Math.sin(a) * 70); c.lineTo(cx - Math.cos(a) * 70, cy - Math.sin(a) * 70); } c.stroke(); }
  }
  function atlas() {
    if (S.atlas) return S.atlas;
    const THREE = root.THREE, cv = root.document.createElement('canvas'); cv.width = AW; cv.height = AH;
    drawAtlas(cv);
    const tex = new THREE.CanvasTexture(cv);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    S.atlas = tex;
    if (VG.Signs && VG.Signs.ready && VG.Signs.ready.then) VG.Signs.ready.then(() => { if (S && S.atlas === tex) { drawAtlas(cv); tex.needsUpdate = true; } });
    return tex;
  }

  // ---------- geometry writers ----------
  function buf() { return { pos: [], nor: [], col: [], uv: [], idx: [] }; }
  const FACES = [
    [[1, 0, 0], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]], [[-1, 0, 0], [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]]],
    [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]], [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
    [[0, 0, 1], [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]]], [[0, 0, -1], [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]]],
  ];
  function writeBox(o, p, c, skipBottom) {
    const x = [p.x0, p.x1], y = [p.y0, p.y1], z = [p.z0, p.z1];
    FACES.forEach(([n, vs], i) => {
      if (skipBottom && i === 3) return;
      const base = o.pos.length / 3, sh = n[1] > 0 ? 1 : n[1] < 0 ? 0.6 : (n[0] ? 0.82 : 0.9);
      for (const v of vs) { o.pos.push(x[v[0]], y[v[1]], z[v[2]]); o.nor.push(n[0], n[1], n[2]); o.col.push(c[0] * sh, c[1] * sh, c[2] * sh); }
      o.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    });
  }
  function writeDecal(o, d, tile) {
    const t = UV[tile]; if (!t) return -1;
    const nl = Math.hypot(d.nx, d.nz) || 1, nx = d.nx / nl, nz = d.nz / nl, rx = nz, rz = -nx; // right as seen from the front
    const hw = d.w / 2, hh = d.h / 2, base = o.pos.length / 3;
    const u0 = (t.x * TILE + 2) / AW, u1 = ((t.x + t.w) * TILE - 2) / AW, v0 = 1 - ((t.y + t.h) * TILE - 2) / AH, v1 = 1 - (t.y * TILE + 2) / AH;
    const pts = [[-hw, -hh, u0, v0], [hw, -hh, u1, v0], [hw, hh, u1, v1], [-hw, hh, u0, v1]];
    for (const [a, b2, u, v] of pts) { o.pos.push(d.x + rx * a, d.y + b2, d.z + rz * a); o.nor.push(nx, 0, nz); o.col.push(1, 1, 1); o.uv.push(u, v); }
    o.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    return base;
  }
  function toGeo(o, uv) {
    const THREE = root.THREE, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(o.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(o.col, 3));
    if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(o.uv, 2));
    g.setIndex(o.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(o.idx, 1) : new THREE.Uint16BufferAttribute(o.idx, 1));
    g.computeBoundingSphere();
    return g;
  }
  function fanGeo() { // hub and three blades, around the origin (blades in the xz plane)
    const o = buf();
    writeBox(o, { x0: -0.12, y0: -0.12, z0: -0.12, x1: 0.12, y1: 0.02, z1: 0.12 }, [0.75, 0.72, 0.66]);
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3, ca = Math.cos(a), sa = Math.sin(a), base = o.pos.length / 3;
      const q = [[0.1, -0.06], [0.72, -0.08], [0.72, 0.08], [0.1, 0.06]];
      for (const [r, w] of q) { o.pos.push(ca * r - sa * w, -0.06, sa * r + ca * w); o.nor.push(0, 1, 0); o.col.push(0.55, 0.42, 0.28); }
      o.idx.push(base, base + 2, base + 1, base, base + 3, base + 2, base, base + 1, base + 2, base, base + 2, base + 3);
    }
    return toGeo(o);
  }

  // ---------- build the visible floors of the active building ----------
  function clearMeshes() {
    if (!S || !S.cur) return;
    for (const m of S.cur.meshes) { if (m.parent) m.parent.remove(m); if (m.geometry && m.geometry !== S.fanG && m.geometry !== S.potG) m.geometry.dispose(); }
    for (const r of S.cur.removers) VG.safe('int-use', r);
    S.cur = null;
  }
  function buildActive(b, floors) {
    const THREE = root.THREE;
    clearMeshes();
    const cur = { b, floors, meshes: [], removers: [], rooms: [], screens: [], fans: [], glowRanges: [] };
    const solid = buf(), glow = buf(), soft = buf(), dec = buf(), scr = buf();
    const fans = [], pots = [];
    for (const k of floors) {
      const s = genFloor(b, k, 'vis');
      for (const p of s.boxes) writeBox(solid, p, p.c || C.white, p.y0 - s.y < 0.02);
      for (const p of s.soft) writeBox(soft, p, p.c);
      for (const p of s.glow) {
        const start = glow.col.length;
        writeBox(glow, p, C.lamp);
        if (p.room) cur.glowRanges.push({ room: p.room, a: start, b: glow.col.length, warm: !!p.room.warm });
      }
      for (const d of s.decals) {
        if (!d.tile && !d.screen) continue;
        if (d.screen) { d.key = s.b.id + ':' + k + ':tv' + s.decals.indexOf(d); d.base = writeDecal(scr, d, d.tile === 'tvoff' ? (tvOn(d) ? 'tv1' : 'tvoff') : d.tile); cur.screens.push(d); }
        else writeDecal(dec, d, d.tile);
      }
      for (const f of s.fans) fans.push(f);
      for (const p of s.pots) pots.push(p);
      for (const r of s.rooms) { r.k = k; cur.rooms.push(r); }
      if (I.use) for (const u of s.uses) cur.removers.push(I.use(u));
    }
    const add = (geo, mat, name) => { if (!geo) return null; const m = new THREE.Mesh(geo, mat); m.name = name; m.matrixAutoUpdate = false; m.receiveShadow = S.gfx >= 2; S.root.add(m); cur.meshes.push(m); return m; };
    if (solid.pos.length) add(toGeo(solid), S.M.solid, 'isInt-solid');
    if (glow.pos.length) { cur.glow = add(toGeo(glow), S.M.glow, 'isInt-lamps'); cur.glowBuf = glow; }
    if (soft.pos.length && S.gfx >= 1) { const m = add(toGeo(soft), S.M.soft, 'isInt-soft'); m.renderOrder = 4; }
    if (dec.pos.length) add(toGeo(dec, true), S.M.decal, 'isInt-decals');
    if (scr.pos.length) { cur.scr = add(toGeo(scr, true), S.M.screen, 'isInt-screens'); }
    if (fans.length) {
      const im = new THREE.InstancedMesh(S.fanG, S.M.fan, fans.length); im.name = 'isInt-fans';
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      S.root.add(im); cur.meshes.push(im); cur.fanMesh = im; cur.fans = fans;
    }
    if (pots.length) {
      const im = new THREE.InstancedMesh(S.potG, S.M.pot, pots.length); im.name = 'isInt-pots';
      const m4 = new THREE.Matrix4(), col = new THREE.Color();
      pots.forEach((p, i) => { m4.makeScale(p.r, p.r * 1.1, p.r); m4.setPosition(p.x, p.y, p.z); im.setMatrixAt(i, m4); col.setRGB(p.c[0], p.c[1], p.c[2]); im.setColorAt(i, col); });
      im.computeBoundingSphere(); S.root.add(im); cur.meshes.push(im);
    }
    S.cur = cur; S.dirtyGlow = true; S.dirtyDecal = false;
    updateFans(0);
  }
  function updateGlow() {
    const cur = S.cur; if (!cur || !cur.glow) return;
    const a = cur.glow.geometry.getAttribute('color');
    for (const r of cur.glowRanges) {
      const on = isLit(r.room), c = on ? (r.warm ? [1.0, 0.62, 0.25] : C.lamp) : C.lampOff;
      for (let i = r.a; i < r.b; i += 3) { a.array[i] = c[0]; a.array[i + 1] = c[1]; a.array[i + 2] = c[2]; }
    }
    a.needsUpdate = true;
  }
  function updateScreens() {
    const cur = S.cur; if (!cur || !cur.scr) return;
    const uv = cur.scr.geometry.getAttribute('uv');
    const ch = Math.floor(S.t / 4);
    cur.screens.forEach((d, i) => {
      let tile = d.tile;
      if (d.tile === 'tvoff') tile = tvOn(d) ? ['tv1', 'tv2', 'tv3'][(ch + i) % 3] : 'tvoff';
      const t = UV[tile];
      const u0 = (t.x * TILE + 2) / AW, u1 = ((t.x + t.w) * TILE - 2) / AW, v0 = 1 - ((t.y + t.h) * TILE - 2) / AH, v1 = 1 - (t.y * TILE + 2) / AH;
      const j = d.base * 2;
      uv.array.set([u0, v0, u1, v0, u1, v1, u0, v1], j);
    });
    uv.needsUpdate = true;
  }
  const _m = { m: null, q: null, s: null, p: null };
  function updateFans(dt) {
    const cur = S.cur; if (!cur || !cur.fanMesh) return;
    const THREE = root.THREE;
    if (!_m.m) { _m.m = new THREE.Matrix4(); _m.q = new THREE.Quaternion(); _m.s = new THREE.Vector3(1, 1, 1); _m.p = new THREE.Vector3(); _m.y = new THREE.Vector3(0, 1, 0); }
    cur.fans.forEach((f, i) => {
      const on = !f.room || isLit(f.room);
      f.w = (f.w || 0) + ((on ? 9 : 0) - (f.w || 0)) * Math.min(1, dt * 0.8);
      f.ph = (f.ph + f.w * dt) % (Math.PI * 2);
      _m.q.setFromAxisAngle(_m.y, f.ph); _m.p.set(f.x, f.y, f.z);
      _m.m.compose(_m.p, _m.q, _m.s); cur.fanMesh.setMatrixAt(i, _m.m);
    });
    cur.fanMesh.instanceMatrix.needsUpdate = true;
    if (!cur.fanMesh.boundingSphere) cur.fanMesh.computeBoundingSphere();
  }
  // point lights: the nearest lit lamps of the player's floor
  function updateLights(p) {
    const L = S.lights; if (!L.length) return;
    const cand = [];
    if (S.cur && S.cur.glowRanges.length) {
      const pos = S.cur.glow.geometry.getAttribute('position').array;
      const seen = new Set();
      for (const r of S.cur.glowRanges) {
        if (!isLit(r.room) || seen.has(r.a)) continue; seen.add(r.a);
        const i = r.a; const x = pos[i], y = pos[i + 1], z = pos[i + 2];
        if (Math.abs(y - p.y) > 4) continue;
        cand.push({ x, y: y - 0.4, z, d: Math.hypot(x - p.x, z - p.z), warm: r.warm });
      }
      cand.sort((a, b) => a.d - b.d);
    }
    L.forEach((l, i) => {
      const c = cand[i];
      if (!c || c.d > 14) { l.intensity = 0; return; }
      l.position.set(c.x, c.y, c.z); l.intensity = c.warm ? 3.5 : 5; l.color.setRGB(c.warm ? 1 : 1, c.warm ? 0.65 : 0.95, c.warm ? 0.35 : 0.85);
    });
  }

  function floorOf(b, y) { return clamp(Math.floor((y - b.y0 + 0.6) / FH), 0, Math.max(0, (b.N || 1) - 1)); }
  function start(world) {
    const THREE = root.THREE;
    stop();
    if (!THREE || !B.list) return;
    const gfx = world.gfx | 0;
    S = { gfx, scene: world.scene, t: 0, lit: {}, tv: {}, cur: null, key: '', acc: 1, typed: B.list.filter(b => b.itype), lights: [], bellAt: -1e9, atlas: null };
    S.school = S.typed.find(b => b.itype === 'school') || null;
    if (I.Econ && I.Econ.onHome) S.offHome = I.Econ.onHome(() => { if (S) S.key = ''; }); // a flat rented, bought or given up: draw it again
    S.root = new THREE.Group(); S.root.name = 'isInteriors'; world.scene.add(S.root);
    const tex = atlas();
    S.M = {
      solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.04 }),
      glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
      soft: new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide, roughness: 0.9 }),
      decal: new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, emissive: new THREE.Color(0.18, 0.18, 0.18), emissiveMap: tex }),
      screen: new THREE.MeshBasicMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: -2 }),
      fan: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2 }),
      pot: new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0 }),
    };
    S.fanG = fanGeo();
    S.potG = new THREE.SphereGeometry(1, gfx >= 2 ? 12 : 8, gfx >= 2 ? 9 : 6); S.potG.translate(0, 0, 0);
    for (let i = 0; i < (LIGHTS[gfx] || 0); i++) { const l = new THREE.PointLight(0xfff2dc, 0, 11, 1.6); l.name = 'isIntLight'; S.root.add(l); S.lights.push(l); }
    // the bank's vault for a later heist
    const bank = S.typed.find(b => b.itype === 'bank');
    if (bank) {
      const s = genFloor(bank, 0, 'vis');
      IN.bank = { id: bank.id, name: bank.name, vault: s.vault || null, guards: (s.bankInfo || {}).guards || [], tellers: (s.bankInfo || {}).tellers || [] };
    }
  }
  function stop() {
    if (!S) return;
    if (S.offHome) S.offHome();
    clearMeshes();
    if (S.root) { if (S.root.parent) S.root.parent.remove(S.root); }
    for (const k in (S.M || {})) S.M[k].dispose();
    if (S.atlas) S.atlas.dispose();
    if (S.fanG) S.fanG.dispose(); if (S.potG) S.potG.dispose();
    S = null;
  }
  function tick(dt, real, G) {
    if (!S || !G || !G.player) return;
    S.t += dt; S.acc += dt;
    const p = G.driving ? G.driving.pos : G.player.pos;
    if (S.acc > 0.25) {
      S.acc = 0;
      // the active building: the one the player is inside, or a typed one within a few metres
      let best = null, bd = 1e9;
      for (const b of S.typed) {
        const r = b.rect, d = Math.hypot(Math.max(r.x0 - p.x, 0, p.x - r.x1), Math.max(r.z0 - p.z, 0, p.z - r.z1));
        if (d < bd && d < 20 && p.y > b.y0 - 3 && p.y < (b.top || b.y0) + 3) { bd = d; best = b; }
      }
      let key = '', floors = [];
      if (best) {
        const inside = bd < 0.01, f = inside ? floorOf(best, p.y) : 0, n = FLOORS_AROUND[S.gfx];
        for (let k = Math.max(0, f - n); k <= Math.min((best.N || 1) - 1, f + n); k++) floors.push(k);
        key = best.id + ':' + floors.join(',');
      }
      if (key !== S.key) { S.key = key; if (best) buildActive(best, floors); else clearMeshes(); }
      if (S.dirtyGlow) { S.dirtyGlow = false; updateGlow(); }
      updateScreens();
      updateLights(p);
      // the school bell: when you arrive and then every few minutes nearby
      if (S.school && S.t - S.bellAt > 150) {
        const r = S.school.rect, d = Math.hypot(Math.max(r.x0 - p.x, 0, p.x - r.x1), Math.max(r.z0 - p.z, 0, p.z - r.z1));
        if (d < 50) VG.safe('bell', () => bell(false));
      }
    }
    updateFans(dt);
  }

  // where to stand to see each kind (tools and tests): local spots turned into world positions
  function spots(list) {
    list = list || B.list || [];
    const out = {};
    const put = (key, b, lx, lz, k, yawToward) => {
      if (!b || out[key]) return;
      const [x, z] = xf(b, lx, lz), [tx, tz] = xf(b, yawToward[0], yawToward[1]);
      out[key] = { id: b.id, x, z, y: b.y0 + k * FH + 0.02, yaw: Math.atan2(-(tx - x), -(tz - z)) };
    };
    const find = (t, fn) => list.find(b => b.itype === t && (!fn || fn(b)));
    const sc = find('school');
    if (sc) { const bd = bands(sc); put('school', sc, bd.xr + 10.5 * 0.5 + 10.5 + 0.3, 2 * 0 + (sc.D - 2.6) * 0.5, 1, [bd.xr + 10.5, (sc.D - 2.6) * 0.5]); }
    const ho = find('hospital', b => b.N >= 4) || find('hospital');
    if (ho) { const bd = bands(ho), parts = splitX(bd.xr, ho.W, 9.2), band = bd.list[0]; const p = parts[Math.min(1, parts.length - 1)]; put('hospital', ho, (p[0] + p[1]) / 2, band.cz - 1.2, 2, [(p[0] + p[1]) / 2, 1]); }
    if (ho) { const g = ground(ho); put('hospitalLobby', ho, g.dx0 + 2, ho.D - 2.5, 0, [g.dx0 + 2, g.dz0]); }
    const bk = find('bank');
    if (bk) put('bank', bk, bk.W * 0.55, 19, 0, [bk.W * 0.45, 9]);
    const ap = find('apartments', b => !b.ihome && b.N >= 8);
    if (ap) { const bd = bands(ap), parts = splitX(bd.xr, ap.W, ap.W > 30 ? 9.6 : 8.4), band = bd.list[0], p = parts[0]; put('apartment', ap, p[0] + 0.9, band.cz - 0.8, 2, [p[1] - 1, band.cz - 3]); }
    const hm = list.find(b => b.ihome);
    if (hm) { const bd = bands(hm), parts = splitX(bd.xr, hm.W, hm.W > 30 ? 9.6 : 8.4), band = bd.list[0], p = parts[0]; put('home', hm, p[0] + 1.2, band.cz - 0.6, 1, [p[1] - 1, band.cz - 3]); }
    const vh = find('village', b => !b.ibeach);
    if (vh) put('village', vh, vh.W * 0.5 + 0.4, vh.D - 0.6, 0, [vh.W * 0.3, 0.5]);
    const th = find('townhouse');
    if (th) put('townhouse', th, th.W * 0.6, th.D - 0.6, 0, [th.W * 0.1, th.D * 0.5]);
    return out;
  }

  Object.assign(IN, { onPlan, floor: genFloor, spots, bands, state: () => S, bell, _test: { UV, TILES, AW, AH, TILE, frame, Sink } });
  I.hooks.push({ name: 'interiors', start, stop, tick });
})(typeof window !== 'undefined' ? window : globalThis);
