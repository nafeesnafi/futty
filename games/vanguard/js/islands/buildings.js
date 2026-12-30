// Islands buildings (task 3): Chattogram's downtown high-rises and the functional buildings of every island.
//
// Downtown fills the city blocks between the street grid (every 125 m) with towers of 4-20 floors. About a dozen
// high-rises can be entered: a lobby with doors at street level, open-plan office floors, a switchback stairwell
// (0.25 m steps, every floor and the roof), a working lift (call it from any floor with the use key; inside, a floor
// panel takes you to any floor, up or down: keys G, 1-9, R or a tap), rooftop housings, parapets and helipads.
// The rest are solid shells with the same facades.
// Functional buildings stand at their zones: hospital (heal), armory (refill ammo), garage (spawn a car, or a
// speedboat at the boatyard / village ghat) and safehouse (save the position used by VG.Islands.respawn).
// The other islands get their character: port warehouses, gantry cranes and containers; the airport terminal,
// control tower and hangars; army barracks, walls and watchtowers; village huts; beach hotels; the AERD space
// centre and its launch tower. Every name is invented.
//
// Public:
//   VG.Buildings.plan(seed?) -> {buildings, helipads, groups, decals, rejected}   pure layout, colliders, boxes
//   VG.Buildings.build(scene, gfx) -> state      meshes, colliders (P.add), lifts, use prompts, signs
//   VG.Buildings.list                            buildings of the running world ({id, kind, name, rect, y0, top, N...})
//   VG.Buildings.helipads -> [{x, y, z, r, zone}] rooftop and ground helipads (for air.js spawns)
//   VG.Buildings.Lift(spec)                      lift logic (pure; runtime and tests)
//   VG.Buildings.liftPanel(b, at, note?)         the lift's buttons [{k, key, name, bn, note, cur}] (pure)
//   VG.Buildings.floorNote(b, k) -> ''          optional, set by interiors.js (your flat, wards...)
// Registered as an I.hooks entry ('buildings'): start / stop / tick (LOD, interior colliders, lifts).
// Draw calls: per city block one near mesh per material (solid, dark glass, clear glass) or one far mesh;
// other islands one group each. Interior colliders only exist near the player (walls, ground and roof always),
// so long rays and bot line-of-sight do not pay for thousands of stair steps.
(function (root) {
  const VG = root.VG = root.VG || {};
  const B = VG.Buildings = VG.Buildings || {};
  const I = VG.Islands;
  if (!I || !I.heightAt) return;

  // ---------- dimensions ----------
  const FH = 3.5;        // floor to floor
  const SL = 0.3;        // slab thickness
  const T = 0.3;         // exterior wall thickness
  const PAR = 1.1;       // parapet above the roof
  // stairwell (local, back-left corner of the interior): mid landing | flights | floor landing
  const RISE = 0.25, NST = 6, TREAD = 0.32, LAND = 1.6, FLW = 2.3, DIV = 0.2;
  const RUN = NST * TREAD, WELL_W = 2 * FLW + DIV; // 1.92, 4.8
  const STEP_THICK = 0.4;
  // lift shaft right of the stairwell
  const SH = { x0: WELL_W + 0.2, x1: WELL_W + 2.6, z0: 0, z1: 2.4 }; // 5.0..7.4 x 0..2.4 (inside)
  const DOOR = { x0: SH.x0 + 0.5, x1: SH.x1 - 0.5, h: 2.4 };
  const CORE_W = SH.x1 + 0.2;                                         // 7.6
  const LIFT_SPEED = 6;

  const LAMP = { mask: 1 | 2 | 4 | 16 | 32 }; // ceiling lamps: only the face that looks down
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rng = I.rng;

  // ---------- colours (linear) ----------
  const C = {
    floor: [0.46, 0.44, 0.40], ceil: [0.62, 0.62, 0.60], core: [0.55, 0.53, 0.49], stair: [0.42, 0.41, 0.39],
    rail: [0.18, 0.18, 0.19], desk: [0.34, 0.22, 0.13], deskTop: [0.52, 0.50, 0.46], plinth: [0.32, 0.31, 0.29],
    roof: [0.17, 0.17, 0.165], pad: [0.20, 0.21, 0.22], yellow: [0.75, 0.55, 0.05], white: [0.80, 0.80, 0.78],
    red: [0.55, 0.06, 0.05], metal: [0.38, 0.39, 0.40], dark: [0.10, 0.10, 0.11],
    lamp: [1.0, 0.97, 0.88], lift: [0.50, 0.48, 0.44], plant: [0.12, 0.30, 0.10],
    pot: [0.30, 0.20, 0.14], sofa: [0.16, 0.22, 0.32], tin: [0.40, 0.40, 0.42], rust: [0.38, 0.20, 0.10],
    sand: [0.62, 0.52, 0.36], wood: [0.36, 0.24, 0.14], khaki: [0.33, 0.33, 0.22], olive: [0.20, 0.24, 0.13],
  };
  const WALLS = [
    [0.40, 0.34, 0.25], [0.42, 0.26, 0.19], [0.26, 0.33, 0.23], [0.23, 0.30, 0.38], [0.44, 0.32, 0.14],
    [0.29, 0.29, 0.27], [0.37, 0.20, 0.13], [0.41, 0.30, 0.28], [0.32, 0.28, 0.36], [0.38, 0.34, 0.28],
  ];
  const GLASS = [[0.05, 0.08, 0.11], [0.06, 0.10, 0.09], [0.09, 0.09, 0.10], [0.04, 0.06, 0.12], [0.10, 0.08, 0.06]];
  const BOX_COLORS = [[0.55, 0.12, 0.08], [0.10, 0.25, 0.45], [0.12, 0.35, 0.20], [0.60, 0.45, 0.08], [0.45, 0.45, 0.47], [0.50, 0.25, 0.10], [0.15, 0.40, 0.42]];

  // ---------- names (invented) ----------
  const TOWER_NAMES = [
    ['Nil Akash Tower', 'নীল আকাশ টাওয়ার'], ['Meghdut Centre', 'মেঘদূত সেন্টার'], ['Kashful Heights', 'কাশফুল হাইটস'],
    ['Dolonchapa Tower', 'দোলনচাঁপা টাওয়ার'], ['Hijol Plaza', 'হিজল প্লাজা'], ['Shimul Trade Centre', 'শিমুল ট্রেড সেন্টার'],
    ['Kadam Bhaban', 'কদম ভবন'], ['Shapla Square', 'শাপলা স্কয়ার'], ['Bokul Point', 'বকুল পয়েন্ট'], ['Sagor Lahori Tower', 'সাগর লহরী টাওয়ার'],
    ['Rongdhonu Complex', 'রংধনু কমপ্লেক্স'], ['Jonaki House', 'জোনাকি হাউস'], ['Palash Tower', 'পলাশ টাওয়ার'], ['Kokil Centre', 'কোকিল সেন্টার'],
    ['Chader Alo Plaza', 'চাঁদের আলো প্লাজা'], ['Dakhina Tower', 'দখিনা টাওয়ার'],
  ];
  const HOTEL_NAMES = [['Hotel Jhinuk Bay', 'হোটেল ঝিনুক বে'], ['Probal Resort', 'প্রবাল রিসোর্ট'], ['Hotel Gangchil', 'হোটেল গাংচিল'], ['Dheu Palace', 'ঢেউ প্যালেস']];

  // ======================================================================================================
  // building records: built in local coordinates (inside 0..W x 0..D, back at z = 0, entrance front at
  // z = D), then turned by a quarter turn q (front toward +z, +x, -z, -x) and moved to the centre (cx, cz)
  // ======================================================================================================
  function newB(o) {
    return Object.assign({ q: 0, parts: [], cols: [], lifts: [], uses: [], signs: [], N: 0, enter: false, helipad: null }, o);
  }
  // visual box (m: 's' solid colour, 'g' clear glass, 'd' dark glossy glass; ct top colour; mask hidden faces)
  let INT = false; // while true, visual parts are interior detail (drawn only when the camera is close)
  function vis(b, x0, y0, z0, x1, y1, z1, c, m, o) {
    const p = { x0, y0, z0, x1, y1, z1, c, m: m || 's' };
    if (INT) p.int = true;
    if (o) Object.assign(p, o);
    b.parts.push(p); return p;
  }
  function col(b, x0, y0, z0, x1, y1, z1, mat, inner) {
    const k = { x0, y0, z0, x1, y1, z1, mat: mat || 'concrete' };
    if (inner) k.inner = true;
    b.cols.push(k); return k;
  }
  function solid(b, x0, y0, z0, x1, y1, z1, c, mat, inner, o) { vis(b, x0, y0, z0, x1, y1, z1, c, 's', o); return col(b, x0, y0, z0, x1, y1, z1, mat, inner); }
  function gable(b, x0, y0, z0, x1, y1, z1, c) { b.parts.push({ x0, y0, z0, x1, y1, z1, c, m: 's', gable: true }); }

  function xf(b, x, z) { // local -> world
    const lx = x - b.W / 2, lz = z - b.D / 2;
    switch (b.q) {
      case 0: return [b.cx + lx, b.cz + lz];
      case 1: return [b.cx + lz, b.cz - lx];
      case 2: return [b.cx - lx, b.cz - lz];
      default: return [b.cx - lz, b.cz + lx];
    }
  }
  function xbox(b, o) { // a local box -> world AABB, in place
    const [ax, az] = xf(b, o.x0, o.z0), [bx, bz] = xf(b, o.x1, o.z1);
    o.x0 = Math.min(ax, bx); o.x1 = Math.max(ax, bx); o.z0 = Math.min(az, bz); o.z1 = Math.max(az, bz);
    return o;
  }
  const YAW = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
  // hidden-face bits after a quarter turn (local +x/-x/+z/-z -> world)
  const QMAP = [null, { 1: 32, 2: 16, 16: 1, 32: 2 }, { 1: 2, 2: 1, 16: 32, 32: 16 }, { 1: 16, 2: 32, 16: 2, 32: 1 }];
  function rotMask(m, q) { let r = m & 12; for (const k of [1, 2, 16, 32]) if (m & k) r |= QMAP[q][k]; return r; }
  function finish(b) {
    if (b.done) return b;
    b.done = true;
    for (const p of b.parts) { xbox(b, p); if (p.mask && b.q) p.mask = rotMask(p.mask, b.q); }
    for (const k of b.cols) xbox(b, k);
    for (const u of b.uses) { const [x, z] = xf(b, u.x, u.z); u.x = x; u.z = z; }
    for (const s of b.signs) { const [x, z] = xf(b, s.x, s.z); s.x = x; s.z = z; s.yaw += YAW[b.q]; }
    if (b.spawnAt) { const [x, z] = xf(b, b.spawnAt.x, b.spawnAt.z); b.spawnAt = { x, z, yaw: YAW[b.q] + Math.PI }; }
    for (const L of b.lifts) {
      xbox(b, L.shaft); xbox(b, L.doorZone);
      for (const c of L.callAt) { const [x, z] = xf(b, c[0], c[2]); c[0] = x; c[2] = z; }
    }
    if (b.helipad) { const [x, z] = xf(b, b.helipad.x, b.helipad.z); b.helipad.x = x; b.helipad.z = z; }
    // world footprint: everything that stands on the ground (not booms or roofs hanging over)
    const r = { x0: 1e9, z0: 1e9, x1: -1e9, z1: -1e9 }, lowY = (b.y0 || 0) + 4;
    for (const list of [b.parts, b.cols]) for (const p of list) {
      if (p.y0 > lowY) continue;
      r.x0 = Math.min(r.x0, p.x0); r.z0 = Math.min(r.z0, p.z0); r.x1 = Math.max(r.x1, p.x1); r.z1 = Math.max(r.z1, p.z1);
    }
    if (r.x0 > r.x1) { r.x0 = r.x1 = b.cx; r.z0 = r.z1 = b.cz; }
    b.rect = r;
    // interior colliders (stairs, upper slabs, desks, the lift) exist only near the player; the walls, the ground
    // and roof slabs and the rooftop housings always do, so nothing can get inside while they are off
    b.hasInner = b.cols.some(k => k.inner);
    return b;
  }

  // ground under a world rect: [min, max]
  function groundRange(x0, z0, x1, z1) {
    let lo = 1e9, hi = -1e9;
    const nx = Math.max(2, Math.ceil((x1 - x0) / 6)), nz = Math.max(2, Math.ceil((z1 - z0) / 6));
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
      const h = I.heightAt(x0 + (x1 - x0) * i / nx, z0 + (z1 - z0) * j / nz);
      if (h < lo) lo = h; if (h > hi) hi = h;
    }
    return [lo, hi];
  }
  const worldSize = (W, D, q) => (q % 2 ? [D + 2 * T, W + 2 * T] : [W + 2 * T, D + 2 * T]);
  function baseFor(cx, cz, W, D, q) {
    const [sx, sz] = worldSize(W, D, q);
    return groundRange(cx - sx / 2 - 1, cz - sz / 2 - 1, cx + sx / 2 + 1, cz + sz / 2 + 1);
  }
  // plinth from below the terrain up to the ground slab
  function plinth(b, lo) {
    vis(b, -T - 0.2, lo - 1.2, -T - 0.2, b.W + T + 0.2, b.y0 - SL, b.D + T + 0.2, C.plinth, 's', { mask: 8 });
    col(b, -T - 0.2, lo - 1.2, -T - 0.2, b.W + T + 0.2, b.y0 - SL, b.D + T + 0.2, 'concrete');
  }
  // steps outside a front door (local x range) down to the terrain
  function entrySteps(b, dx0, dx1) {
    const [gx, gz] = xf(b, (dx0 + dx1) / 2, b.D + T + 1.5);
    const g = I.heightAt(gx, gz), drop = b.y0 - g;
    if (drop <= 0.45) return;
    const n = Math.ceil(drop / 0.3), rise = drop / n;
    for (let i = 0; i < n; i++) {
      const top = b.y0 - (i + 1) * rise, z0 = b.D + T + 0.2 + i * 0.35, z1 = z0 + 0.35;
      solid(b, dx0 - 0.3, g - 1, z0 - (i === 0 ? 0.2 : 0), dx1 + 0.3, top, z1, C.plinth, 'concrete');
    }
  }

  // ---------- facades ----------
  // one wall side: 'f' front (z = D), 'b' back, 'l' left (x = 0), 'r' right; corners belong to front/back
  function sideGeo(b, side) {
    const W = b.W, D = b.D;
    if (side === 'f') return { L: W + 2 * T, a0: -T, along: 'x', n0: D, n1: D + T, out: 1 };
    if (side === 'b') return { L: W + 2 * T, a0: -T, along: 'x', n0: -T, n1: 0, out: -1 };
    if (side === 'l') return { L: D, a0: 0, along: 'z', n0: -T, n1: 0, out: -1 };
    return { L: D, a0: 0, along: 'z', n0: W, n1: W + T, out: 1 };
  }
  function sbox(b, s, a0, a1, y0, y1, c, m, n0, n1, o) {
    n0 = n0 === undefined ? s.n0 : n0; n1 = n1 === undefined ? s.n1 : n1;
    if (s.along === 'x') return vis(b, a0, y0, n0, a1, y1, n1, c, m, o);
    return vis(b, n0, y0, a0, n1, y1, a1, c, m, o);
  }
  function scol(b, s, a0, a1, y0, y1, inner) {
    if (s.along === 'x') return col(b, a0, y0, s.n0, a1, y1, s.n1, 'concrete', inner);
    return col(b, s.n0, y0, a0, s.n1, y1, a1, 'concrete', inner);
  }
  // bands at the slabs, piers between windows, glass in the openings; doors (front ground floor) stay open
  function facade(b, side, st, doors) {
    const s = sideGeo(b, side), N = b.N, y0 = b.y0;
    const mod = st.mod, win = st.win, nWin = Math.max(1, Math.floor((s.L - 1.2) / mod));
    const start = s.a0 + (s.L - nWin * mod) / 2;
    const glassM = b.enter ? 'g' : 'd';
    const gIn0 = s.out > 0 ? s.n0 + 0.1 : s.n1 - 0.14, gIn1 = gIn0 + 0.04;
    const wallC = st.wall, pierC = st.pier || st.wall, gc = st.glass;
    const finOut = st.fin ? (s.out > 0 ? [s.n1, s.n1 + 0.25] : [s.n0 - 0.25, s.n0]) : null;
    // hidden faces: y faces between stacked pieces, the inside of a shell, everything of a pane but its outside
    const inward = s.along === 'x' ? (s.out > 0 ? 32 : 16) : (s.out > 0 ? 2 : 1);
    const ends = s.along === 'x' ? 3 : 48, inv = b.enter ? 0 : inward;
    const mPier = 12 | inv, mBand = 12 | inv, mGlass = 12 | ends | inward;
    if (!b.enter) { // shells: one wall slab per side and flush panes (a third of the triangles)
      const pn = s.out > 0 ? [s.n1, s.n1 + 0.03] : [s.n0 - 0.03, s.n0];
      sbox(b, s, s.a0, s.a0 + s.L, y0 - SL, y0 + N * FH + PAR, wallC, 's', undefined, undefined, { mask: 8 | inward, role: 'wall' });
      for (let k = 0; k < N; k++) for (let w = 0; w < nWin; w++) {
        const e = start + w * mod + (mod - win) / 2, yk = y0 + k * FH;
        sbox(b, s, e, e + win, yk + 0.9, yk + 2.9, gc, glassM, pn[0], pn[1], { mask: 12 | ends | inward, role: 'pane' });
      }
      if (finOut) for (let w = 0; w <= nWin; w++) {
        const e = start + w * mod - 0.1;
        if (e > s.a0 && e < s.a0 + s.L) sbox(b, s, e, e + 0.2, y0 + FH - SL, y0 + N * FH, pierC, 's', finOut[0], finOut[1], { mask: 8 | inward });
      }
      return;
    }
    const lobby = !!doors;
    const sill = lobby ? 0 : 0.9, head = lobby ? 3.0 : 2.9;
    if (sill > 0) sbox(b, s, s.a0, s.a0 + s.L, y0 - SL, y0 + sill, wallC, 's', undefined, undefined, { mask: 8 | inv, role: 'wall' });
    for (let k = 0; k < N; k++) {
      const yk = y0 + k * FH, wy0 = yk + (k === 0 ? sill : 0.9), wy1 = yk + (k === 0 ? head : 2.9);
      const top = k === N - 1 ? y0 + N * FH + PAR : yk + FH + 0.9;
      sbox(b, s, s.a0, s.a0 + s.L, wy1, top, wallC, 's', undefined, undefined, { mask: k === N - 1 ? 0 : mBand, role: 'wall' });
      if (k === 0 && lobby) { // glazed lobby: piers at the ends of each glass run, open doors
        let a = s.a0;
        const piece = (a0, a1) => {
          if (a1 - a0 < 0.05) return;
          const pw = Math.min(0.6, (a1 - a0) / 2);
          sbox(b, s, a0, a0 + pw, wy0 - SL, wy1, pierC, 's', undefined, undefined, { mask: 12 });
          sbox(b, s, a1 - pw, a1, wy0 - SL, wy1, pierC, 's', undefined, undefined, { mask: 12 });
          if (a1 - a0 > 2 * pw + 0.05) sbox(b, s, a0 + pw, a1 - pw, wy0, wy1, gc, glassM, gIn0, gIn1, { mask: mGlass });
        };
        for (const [d0, d1] of doors.slice().sort((p, q) => p[0] - q[0])) {
          piece(a, d0);
          sbox(b, s, d0, d1, wy0 - 0.02, wy0 + 0.01, C.dark, 's', undefined, undefined, { mask: 8 }); // threshold
          a = d1;
        }
        piece(a, s.a0 + s.L);
        continue;
      }
      let a = s.a0;
      for (let w = 0; w <= nWin; w++) {
        const e = w < nWin ? start + w * mod + (mod - win) / 2 : s.a0 + s.L;
        if (e - a > 0.01) sbox(b, s, a, e, wy0, wy1, pierC, 's', undefined, undefined, { mask: mPier, role: 'wall' });
        if (w < nWin) { sbox(b, s, e, e + win, wy0, wy1, gc, glassM, gIn0, gIn1, { mask: mGlass }); a = e + win; }
      }
      if (finOut && k > 0) for (let w = 0; w <= nWin; w++) { // vertical fins above the ground floor
        const e = start + w * mod - 0.1;
        if (e > s.a0 && e < s.a0 + s.L) sbox(b, s, e, e + 0.2, yk - SL, yk + FH - SL, pierC, 's', finOut[0], finOut[1], { mask: 12 | inward });
      }
    }
  }
  // wall colliders of one side (door openings cut out of the ground floor)
  function sideCols(b, side, doors) {
    const s = sideGeo(b, side), yA = b.y0 - SL, yTop = b.y0 + b.N * FH + PAR;
    if (!doors || !doors.length) { scol(b, s, s.a0, s.a0 + s.L, yA, yTop); return; }
    const dh = 3.0;
    scol(b, s, s.a0, s.a0 + s.L, b.y0 + dh, yTop);
    let a = s.a0;
    for (const [d0, d1] of doors.slice().sort((p, q) => p[0] - q[0])) { if (d0 - a > 0.01) scol(b, s, a, d0, yA, b.y0 + dh); a = d1; }
    if (s.a0 + s.L - a > 0.01) scol(b, s, a, s.a0 + s.L, yA, b.y0 + dh);
  }

  function style(R, palette) {
    const wall = palette || WALLS[Math.floor(R() * WALLS.length)];
    const kind = R();
    const mod = kind < 0.35 ? 3.2 : kind < 0.7 ? 4 : 2.6;
    const win = kind < 0.35 ? 2.6 : kind < 0.7 ? 3.0 : 1.5;
    const pier = R() < 0.4 ? wall.map(v => v * 0.75) : wall;
    return { wall, pier, glass: GLASS[Math.floor(R() * GLASS.length)], mod, win, fin: R() < 0.3 };
  }

  // ---------- the stairwell and lift core ----------
  // slab of floor k; above the ground it has holes over the stair flights and the lift shaft
  function slab(b, k, lift) {
    const y = b.y0 + k * FH, W = b.W, D = b.D;
    if (k === 0) { solid(b, 0, y - SL, 0, W, y, D, C.ceil, 'concrete', false, { ct: C.floor, mask: 8 }); return; }
    const sx = lift ? SH.x1 : WELL_W, roof = k === b.N, ct = roof ? C.roof : C.floor, inner = !roof;
    solid(b, sx, y - SL, 0, W, y, D, C.ceil, 'concrete', inner, { ct });                      // right of the core
    if (lift) solid(b, WELL_W, y - SL, SH.z1, sx, y, D, C.ceil, 'concrete', inner, { ct });   // in front of the shaft
    solid(b, 0, y - SL, LAND + RUN, WELL_W, y, D, C.ceil, 'concrete', inner, { ct });         // floor landing and in front
  }
  // two flights from floor k to floor k + 1 (7 rises of 0.25 each, a mid landing between)
  function flights(b, k) {
    const y = b.y0 + k * FH;
    for (let j = 1; j <= NST; j++) { // flight A: left half, rising toward the back
      const top = y + j * RISE, z1 = LAND + RUN - (j - 1) * TREAD;
      solid(b, 0, top - STEP_THICK, z1 - TREAD, FLW, top, z1, C.stair, 'concrete', true);
    }
    const mid = y + (NST + 1) * RISE;
    solid(b, 0, mid - SL, 0, WELL_W, mid, LAND, C.stair, 'concrete', true);
    for (let j = 1; j <= NST; j++) { // flight B: right half, rising toward the front
      const top = mid + j * RISE, z0 = LAND + (j - 1) * TREAD;
      solid(b, FLW + DIV, top - STEP_THICK, z0, WELL_W, top, z0 + TREAD, C.stair, 'concrete', true);
    }
  }
  function core(b, lift) {
    const N = b.N, y0 = b.y0, roof = y0 + N * FH, capY = roof + 3.0, top = capY + SL, cw = lift ? CORE_W : WELL_W + 0.2;
    solid(b, FLW, y0, LAND, FLW + DIV, roof + PAR, LAND + RUN, C.rail, 'metal', true);               // divider
    const was = INT; INT = false; // tall walls reach the rooftop housing: always drawn
    solid(b, WELL_W, y0 - SL, 0, WELL_W + 0.2, top, LAND + RUN, C.core, 'concrete', true);           // well wall
    if (lift) {
      solid(b, SH.x1, y0 - SL, 0, CORE_W, top, SH.z1 + 0.2, C.core, 'concrete', true);               // shaft side
      solid(b, SH.x0, y0 - SL, SH.z1, DOOR.x0, top, SH.z1 + 0.2, C.core, 'concrete', true);         // jambs
      solid(b, DOOR.x1, y0 - SL, SH.z1, SH.x1, top, SH.z1 + 0.2, C.core, 'concrete', true);
      solid(b, DOOR.x0, roof + DOOR.h, SH.z1, DOOR.x1, capY, SH.z1 + 0.2, C.core, 'concrete', true); // roof header
    }
    INT = was;
    solid(b, -T, roof + PAR, -T, 0, top, LAND + RUN, C.core, 'concrete');                            // housing
    solid(b, 0, roof + PAR, -T, cw, top, 0, C.core, 'concrete');
    solid(b, -T, capY, 0, cw, top, LAND + RUN, C.roof, 'concrete');
    solid(b, 0, roof, LAND + RUN - 0.12, FLW, roof + PAR, LAND + RUN, C.rail, 'metal', true);       // rail over flight A on the roof
    for (let k = 0; k < N; k++) flights(b, k);
    for (let k = 0; k <= N; k++) vis(b, 1.2, y0 + k * FH + 2.92, LAND + RUN + 0.4, 3.6, y0 + k * FH + 2.95, LAND + RUN + 1.0, C.lamp, 's', LAMP);
    if (!lift) return;
    const L = { shaft: { x0: SH.x0, z0: SH.z0, x1: SH.x1, z1: SH.z1 }, ys: [], doors: [], callAt: [], name: b.name };
    for (let k = 0; k <= N; k++) {
      const yk = y0 + k * FH;
      if (k < N) solid(b, DOOR.x0, yk + DOOR.h, SH.z1, DOOR.x1, yk + FH - SL, SH.z1 + 0.2, C.core, 'concrete', true);
      L.ys.push(yk);
      L.doors.push(col(b, DOOR.x0, yk, SH.z1 + 0.02, DOOR.x1, yk + DOOR.h, SH.z1 + 0.18, 'metal', true));
      vis(b, DOOR.x1 + 0.15, yk + 1.1, SH.z1 + 0.2, DOOR.x1 + 0.35, yk + 1.45, SH.z1 + 0.24, C.lamp); // call panel
      L.callAt.push([(DOOR.x0 + DOOR.x1) / 2, yk + 1, SH.z1 + 1.0]);
    }
    L.car = col(b, SH.x0, y0 - 0.2, SH.z0, SH.x1, y0, SH.z1, 'metal', true);       // moving platform
    L.ceil = col(b, SH.x0, y0 + 2.75, SH.z0, SH.x1, y0 + 2.85, SH.z1, 'metal', true); // and its ceiling
    L.doorZone = { x0: DOOR.x0, z0: SH.z1 - 0.2, x1: DOOR.x1, z1: SH.z1 + 0.4 };
    b.lifts.push(L);
  }
  // office floor: rows of desks away from the core and the landing, lamps, a plant
  function furnish(b, k, R) {
    const y = b.y0 + k * FH, W = b.W, D = b.D;
    const xA = CORE_W + 2.5, rows = Math.max(1, Math.floor((D - 4) / 4.5));
    for (let r = 0; r < rows; r++) {
      const z = 2.5 + r * 4.5 + (D - 4 - rows * 4.5) / 2;
      if (z + 0.8 > D - 1.5) continue;
      for (let x = xA; x + 1.6 < W - 1.5; x += 3.4) {
        if (R() < 0.3) continue;
        vis(b, x, y + 0.72, z, x + 1.6, y + 0.76, z + 0.8, C.deskTop);
        solid(b, x + 0.05, y, z + 0.05, x + 1.55, y + 0.72, z + 0.75, C.desk, 'wood', true);
      }
    }
    vis(b, W - 1.4, y + 2.92, D / 2 - 1, W - 0.6, y + 2.95, D / 2 + 1, C.lamp, 's', LAMP);
    vis(b, CORE_W + 4, y + 2.92, D - 3, CORE_W + 6, y + 2.95, D - 2.4, C.lamp, 's', LAMP);
    solid(b, W - 1.2, y, D - 1.2, W - 0.6, y + 0.5, D - 0.6, C.pot, 'wood', true);
    vis(b, W - 1.3, y + 0.5, D - 1.3, W - 0.5, y + 1.3, D - 0.5, C.plant);
  }
  function helipadMarks(b, x, y, z, r) {
    r = clamp(r, 5, 11);
    vis(b, x - r, y, z - r, x + r, y + 0.02, z + r, C.pad);
    vis(b, x - r, y + 0.02, z - r, x + r, y + 0.03, z - r + 0.4, C.yellow);
    vis(b, x - r, y + 0.02, z + r - 0.4, x + r, y + 0.03, z + r, C.yellow);
    vis(b, x - r, y + 0.02, z - r, x - r + 0.4, y + 0.03, z + r, C.yellow);
    vis(b, x + r - 0.4, y + 0.02, z - r, x + r, y + 0.03, z + r, C.yellow);
    const h = r * 0.45, w = r * 0.12;
    vis(b, x - h, y + 0.02, z - h, x - h + w * 2, y + 0.035, z + h, C.white);
    vis(b, x + h - w * 2, y + 0.02, z - h, x + h, y + 0.035, z + h, C.white);
    vis(b, x - h, y + 0.02, z - w, x + h, y + 0.035, z + w, C.white);
    return r;
  }

  // ---------- an enterable tower (also the hospital, armory, safehouse and small army buildings) ----------
  // o: {cx, cz, W, D, q, N, R, st, name, bn, kind, lift, helipad, doors: [[x0, x1]]}
  function tower(o) {
    const R = o.R, b = newB(o);
    b.enter = true;
    const lift = o.lift !== false && o.N >= 3;
    const [lo, hi] = baseFor(o.cx, o.cz, o.W, o.D, o.q);
    b.y0 = hi + 0.2; b.ground = lo; b.top = b.y0 + b.N * FH;
    const W = b.W, D = b.D, y = b.y0;
    const doors = o.doors || (W >= 22 ? [[W * 0.5 - 4.2, W * 0.5 - 1.8], [W * 0.5 + 1.8, W * 0.5 + 4.2]] : [[W / 2 - 1.2, W / 2 + 1.2]]);
    plinth(b, lo);
    for (const d of doors) entrySteps(b, d[0], d[1]);
    for (const sd of ['f', 'b', 'l', 'r']) { facade(b, sd, o.st, sd === 'f' ? doors : null); sideCols(b, sd, sd === 'f' ? doors : null); }
    for (let k = 0; k <= b.N; k++) slab(b, k, lift);
    INT = true;
    core(b, lift);
    b.fur = [b.parts.length, b.cols.length]; // [interiors hook] office furniture range, replaced by interiors.js
    for (let k = 1; k < b.N; k++) furnish(b, k, R);
    b.fur.push(b.parts.length, b.cols.length);
    // lobby: reception desk, sofa, lamps
    const dx0 = Math.max(CORE_W + 1.5, W / 2 - 2.5), dz0 = D / 2 - 0.5;
    solid(b, dx0, y, dz0, dx0 + 4, y + 1.05, dz0 + 0.8, o.deskC || C.desk, 'wood', true);
    vis(b, dx0 - 0.05, y + 1.05, dz0 - 0.05, dx0 + 4.05, y + 1.1, dz0 + 0.85, C.deskTop);
    b.desk = { x: dx0 + 2, z: dz0 + 1.6, y: y + 1 };
    if (W > 18) solid(b, W - 3.2, y, D - 5, W - 1.2, y + 0.45, D - 2.6, C.sofa, 'wood', true);
    for (let i = 0; i < 3; i++) vis(b, W * (0.25 + i * 0.25) - 1, y + 2.92, D - 3, W * (0.25 + i * 0.25) + 1, y + 2.95, D - 2.4, C.lamp, 's', LAMP);
    INT = false;
    // roof: helipad, or a plant room and a water tank
    const roof = b.top;
    if (o.helipad) {
      const hx = (W + CORE_W) / 2, hz = (D + LAND + RUN) / 2 + 0.5;
      const r = helipadMarks(b, hx, roof, hz, Math.min(W - CORE_W, D - LAND - RUN) / 2 - 1.5);
      b.helipad = { x: hx, y: roof, z: hz, r, zone: o.helipadZone || null };
    } else {
      solid(b, W - 6, roof, 2, W - 2, roof + 2.2, 5, C.metal, 'metal');
      solid(b, W - 5.5, roof + 2.2, 2.5, W - 2.5, roof + 3.6, 4.5, C.tin, 'metal');
      if (R() < 0.6 && D > 9) solid(b, CORE_W + 3, roof, D - 4, CORE_W + 5, roof + 1.2, D - 2, C.metal, 'metal');
    }
    vis(b, 1.0, roof + 3.3, 1.0, 1.15, roof + 9, 1.15, C.rail); // aerial on the stair housing
    if (o.name) { const sw = Math.min(W * 0.6, 12); b.signs.push({ x: W / 2, z: D + T + 0.06, y: y + 3.6, w: sw, h: sw / 4, yaw: 0, bn: o.bn, en: o.name, style: 'lit', seed: o.seed || 1 }); }
    return b;
  }

  // ---------- a solid shell (not enterable) with the same facade language ----------
  function shell(o) {
    const R = o.R, b = newB(o);
    const [lo, hi] = baseFor(o.cx, o.cz, o.W, o.D, o.q);
    b.y0 = hi + 0.2; b.ground = lo; b.top = b.y0 + b.N * FH;
    plinth(b, lo);
    // tall shells may step back above a podium of a few floors
    const inset = o.N >= 12 && R() < 0.5 ? Math.min(4 + R() * 5, (Math.min(b.W, b.D) - 16) / 2) : 0;
    const Np = inset >= 3 ? 3 + Math.floor(R() * 3) : b.N;
    b.tiers = [];
    const tier = (x0, z0, W, D, y0, N, top) => { // one block of the shell, local offset (x0, z0)
      const t = newB({ W, D, N, y0, enter: false });
      for (const sd of ['f', 'b', 'l', 'r']) facade(t, sd, o.st, null);
      const yt = y0 + N * FH;
      col(t, -T, y0 - SL, -T, W + T, yt, D + T, 'concrete');
      for (const sd of ['f', 'b', 'l', 'r']) { const sg = sideGeo(t, sd); scol(t, sg, sg.a0, sg.a0 + sg.L, yt, yt + PAR); }
      vis(t, 0, y0 - SL, 0, W, yt, D, C.dark, 's', { mask: 8, ct: top ? o.roofC || C.roof : C.roof }); // body behind the dark glass, carries the roof
      for (const list of [t.parts, t.cols]) for (const p of list) { p.x0 += x0; p.x1 += x0; p.z0 += z0; p.z1 += z0; b[list === t.parts ? 'parts' : 'cols'].push(p); }
      b.tiers.push({ x0: x0 - T, z0: z0 - T, x1: x0 + W + T, z1: z0 + D + T, y0, N });
    };
    tier(0, 0, b.W, b.D, b.y0, Np, Np === b.N);
    let rx = 0, rz = 0, rw = b.W, rd = b.D;
    if (Np < b.N) { rx = rz = inset; rw = b.W - 2 * inset; rd = b.D - 2 * inset; tier(rx, rz, rw, rd, b.y0 + Np * FH, b.N - Np, true); }
    if (o.helipad) {
      const r = helipadMarks(b, rx + rw / 2, b.top, rz + rd / 2, Math.min(rw, rd) / 2 - 2);
      b.helipad = { x: rx + rw / 2, y: b.top, z: rz + rd / 2, r, zone: null };
    } else {
      const nb = 1 + Math.floor(R() * 3);
      for (let i = 0; i < nb; i++) {
        const w = 3 + R() * 5, d = 3 + R() * 4, x = rx + 1 + R() * Math.max(0.1, rw - w - 2), z = rz + 1 + R() * Math.max(0.1, rd - d - 2), h = 1.5 + R() * 3;
        solid(b, x, b.top, z, x + w, b.top + h, z + d, R() < 0.5 ? C.metal : o.st.wall, 'concrete');
      }
      if (R() < 0.35) vis(b, rx + rw / 2, b.top, rz + rd / 2, rx + rw / 2 + 0.2, b.top + 8 + R() * 10, rz + rd / 2 + 0.2, C.rail);
    }
    if (o.shops && b.W > 14) shopfront(b, R);
    if (o.name) { const sw = Math.min(rw * 0.7, 16); b.signs.push({ x: b.W / 2, z: rz + rd + T + 0.06, y: b.top - 2.2, w: sw, h: sw / 4, yaw: 0, bn: o.bn, en: o.name, style: 'lit', seed: o.seed || 1 }); }
    return b;
  }
  function shopfront(b, R) { // shutters and awnings on a shell's ground floor front
    const y = b.y0, n = Math.max(1, Math.floor(b.W / 6));
    for (let i = 0; i < n; i++) {
      const x0 = b.W * i / n + 0.4, x1 = b.W * (i + 1) / n - 0.4;
      vis(b, x0, y + 0.02, b.D + T, x1, y + 2.6, b.D + T + 0.05, R() < 0.5 ? C.metal : C.tin, 's', { role: 'shop' }); // drawn by the dressing
      vis(b, x0 - 0.2, y + 2.8, b.D + T, x1 + 0.2, y + 3.0, b.D + T + 1.4, BOX_COLORS[Math.floor(R() * BOX_COLORS.length)], 's', { role: 'shop' });
    }
  }

  // ---------- simple solid buildings (warehouse, barracks, hangar, village hut) ----------
  function blockHouse(o) {
    const b = newB(o);
    const [lo, hi] = baseFor(o.cx, o.cz, o.W, o.D, o.q);
    b.y0 = hi + 0.15; b.ground = lo; b.N = 1; b.top = b.y0 + o.H;
    plinth(b, lo);
    solid(b, -T, b.y0 - SL, -T, b.W + T, b.top, b.D + T, o.wall || C.khaki, o.mat || 'concrete');
    if (o.gable) {
      gable(b, -T - 0.3, b.top, -T - 0.3, b.W + T + 0.3, b.top + o.gable, b.D + T + 0.3, o.roofC || C.tin);
      const lng = b.W >= b.D; // ridge along the longer side: a stepped collider under the slopes
      if (lng) col(b, -T, b.top, b.D * 0.25, b.W + T, b.top + o.gable * 0.5, b.D * 0.75, 'metal');
      else col(b, b.W * 0.25, b.top, -T, b.W * 0.75, b.top + o.gable * 0.5, b.D + T, 'metal');
    } else solid(b, -T - 0.1, b.top, -T - 0.1, b.W + T + 0.1, b.top + 0.3, b.D + T + 0.1, o.roofC || C.roof, 'concrete');
    if (o.bigDoor) vis(b, b.W / 2 - o.bigDoor / 2, b.y0, b.D + T, b.W / 2 + o.bigDoor / 2, b.y0 + Math.min(o.H - 1, o.bigDoor * 0.6), b.D + T + 0.05, C.metal);
    else vis(b, b.W / 2 - 0.6, b.y0, b.D + T, b.W / 2 + 0.6, b.y0 + 2.1, b.D + T + 0.05, C.wood);
    if (o.windows) for (let x = 2; x < b.W - 2; x += 4) {
      if (Math.abs(x + 0.6 - b.W / 2) < 1.8) continue;
      vis(b, x, b.y0 + 1.1, b.D + T, x + 1.2, b.y0 + 2.1, b.D + T + 0.05, C.dark);
      vis(b, x, b.y0 + 1.1, -T - 0.05, x + 1.2, b.y0 + 2.1, -T, C.dark);
    }
    return b;
  }

  // ---------- an enterable one-room hut or shed (door or open front, roof, counter) ----------
  function hut(o) {
    const b = newB(o);
    b.enter = true;
    const [lo, hi] = baseFor(o.cx, o.cz, o.W, o.D, o.q);
    b.y0 = hi + 0.2; b.ground = lo; b.N = 1;
    const H = o.H || 3.2; b.top = b.y0 + H;
    plinth(b, lo);
    solid(b, 0, b.y0 - SL, 0, b.W, b.y0, b.D, C.ceil, 'concrete', false, { ct: o.floorC || C.floor, mask: 8 });
    const wc = o.wall || C.sand, yA = b.y0 - SL, yB = b.top;
    const ow = o.open ? Math.min(o.open, b.W - 1) : 1.4, f0 = b.W / 2 - ow / 2, f1 = b.W / 2 + ow / 2, dh = o.open ? Math.min(H - 0.5, 4.5) : 2.3;
    solid(b, -T, yA, -T, b.W + T, yB, 0, wc, 'concrete');
    solid(b, -T, yA, 0, 0, yB, b.D, wc, 'concrete');
    solid(b, b.W, yA, 0, b.W + T, yB, b.D, wc, 'concrete');
    solid(b, -T, yA, b.D, f0, yB, b.D + T, wc, 'concrete');
    solid(b, f1, yA, b.D, b.W + T, yB, b.D + T, wc, 'concrete');
    solid(b, f0, b.y0 + dh, b.D, f1, yB, b.D + T, wc, 'concrete');
    entrySteps(b, f0, f1);
    if (!o.open) for (const x of [b.W * 0.25, b.W * 0.75]) vis(b, x - 0.5, b.y0 + 1.1, -T - 0.03, x + 0.5, b.y0 + 2.0, -T, C.dark);
    if (o.gable) {
      solid(b, -T - 0.2, yB, -T - 0.2, b.W + T + 0.2, yB + 0.15, b.D + T + 0.2, C.ceil, 'concrete', false, { ct: o.roofC || C.tin });
      gable(b, -T - 0.4, yB + 0.15, -T - 0.4, b.W + T + 0.4, yB + 0.15 + o.gable, b.D + T + 0.4, o.roofC || C.tin);
      if (b.W >= b.D) col(b, -T, yB + 0.15, b.D * 0.25, b.W + T, yB + 0.15 + o.gable * 0.5, b.D * 0.75, 'metal');
      else col(b, b.W * 0.25, yB + 0.15, -T, b.W * 0.75, yB + 0.15 + o.gable * 0.5, b.D + T, 'metal');
    } else solid(b, -T - 0.2, yB, -T - 0.2, b.W + T + 0.2, yB + 0.25, b.D + T + 0.2, C.ceil, 'concrete', false, { ct: o.roofC || C.roof });
    vis(b, b.W / 2 - 0.5, b.y0 + H - 0.12, b.D / 2 - 0.3, b.W / 2 + 0.5, b.y0 + H - 0.08, b.D / 2 + 0.3, C.lamp);
    const cw = Math.min(b.W - 0.8, Math.max(2, b.W * 0.5));
    solid(b, 0.4, b.y0, 0.6, 0.4 + cw, b.y0 + 1.0, 1.3, o.deskC || C.desk, 'wood');
    b.desk = { x: 0.4 + cw / 2, z: 2.0, y: b.y0 + 1 };
    if (o.name) { const sw = Math.min(b.W * 0.8, 8); b.signs.push({ x: b.W / 2, z: b.D + T + 0.06, y: b.y0 + dh + Math.min(0.6, (H - dh) / 2) + 0.05, w: sw, h: Math.min(sw / 4, Math.max(0.5, H - dh - 0.1)), yaw: 0, bn: o.bn, en: o.name, style: o.signStyle || 'flex', seed: o.seed || 1 }); }
    return b;
  }

  // free-standing structures (cranes, towers, walls, container stacks): parts in world offsets from (cx, cz)
  function structure(o) { const b = newB(Object.assign({ W: 0, D: 0, q: 0, N: 0 }, o)); b.y0 = o.y0; b.top = o.top || o.y0; return b; }

  // ======================================================================================================
  // layout
  // ======================================================================================================
  function densify(pts, step) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / step));
      for (let k = 0; k < n; k++) out.push([x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n]);
    }
    out.push(pts[pts.length - 1]);
    return out;
  }
  let roadIdx = null;
  function roadIndex() {
    if (roadIdx) return roadIdx;
    const cells = new Map();
    for (const r of I.roads) for (const [x, z] of densify(r.pts, 2)) {
      const k = Math.floor(x / 20) * 100000 + Math.floor(z / 20);
      let c = cells.get(k); if (!c) cells.set(k, c = []);
      c.push([x, z, r.width / 2]);
    }
    return (roadIdx = cells);
  }
  // distance from a rect to the nearest road edge (negative = overlaps)
  function roadClear(r) {
    const cells = roadIndex();
    let best = 1e9;
    for (let i = Math.floor((r.x0 - 30) / 20); i <= Math.floor((r.x1 + 30) / 20); i++) for (let j = Math.floor((r.z0 - 30) / 20); j <= Math.floor((r.z1 + 30) / 20); j++) {
      const c = cells.get(i * 100000 + j); if (!c) continue;
      for (const [x, z, hw] of c) {
        const dx = Math.max(r.x0 - x, 0, x - r.x1), dz = Math.max(r.z0 - z, 0, z - r.z1);
        const d = Math.hypot(dx, dz) - hw;
        if (d < best) best = d;
      }
    }
    return best;
  }
  const rectsOverlap = (a, b, m) => a.x0 < b.x1 + m && a.x1 > b.x0 - m && a.z0 < b.z1 + m && a.z1 > b.z0 - m;
  function bridgeClear(r) {
    for (const br of I.BRIDGES) {
      const lo = Math.min(br.a, br.b) - 40, hi = Math.max(br.a, br.b) + 40, hw = br.w / 2 + 6;
      const bb = br.axis === 'x' ? { x0: lo, x1: hi, z0: br.c - hw, z1: br.c + hw } : { x0: br.c - hw, x1: br.c + hw, z0: lo, z1: hi };
      if (rectsOverlap(r, bb, 0)) return false;
    }
    return true;
  }
  // keep-out areas: the spawn point, runway, launch pad, ground helipads (the city one is a rooftop)
  function keepOut() {
    const k = [], s = I.spawn, rw = I.RUNWAY, L = I.LAUNCH;
    k.push({ x0: s.x - 8, x1: s.x + 8, z0: s.z - 8, z1: s.z + 8 });
    k.push({ x0: rw.x0 - 30, x1: rw.x1 + 30, z0: rw.z0 - 25, z1: rw.z1 + 25 });
    k.push({ x0: L.x - 22, x1: L.x + 22, z0: L.z - 22, z1: L.z + 22 });
    for (const z of I.zones) if (z.kind === 'helipad' && z.island !== 'city') k.push({ x0: z.x - z.r, x1: z.x + z.r, z0: z.z - z.r, z1: z.z + z.r });
    return k;
  }

  function plan(seed) {
    seed = seed === undefined ? 20261221 : seed;
    const R = rng(seed);
    const out = [], helipads = [], decals = [], rejected = [], KEEP = keepOut();
    const zone = (island, kind) => I.zones.find(z => z.island === island && z.kind === kind);
    function why(b, m) {
      const r = b.rect;
      if (roadClear(r) < (m === undefined ? 1.5 : m)) return 'road';
      if (!bridgeClear(r)) return 'bridge';
      for (const k of KEEP) if (rectsOverlap(r, k, 0)) return 'keepout';
      for (const p of out) if (!p.noBlock && rectsOverlap(r, p.rect, 1)) return 'overlap';
      const [lo, hi] = groundRange(r.x0, r.z0, r.x1, r.z1);
      if (lo < 0.6) return 'water';
      if (hi - lo > 9) return 'slope';
      return null;
    }
    function take(b) { b.id = b.kind + '-' + out.length; out.push(b); if (b.helipad) helipads.push(b.helipad); return b; }
    function accept(b, m) {
      finish(b);
      const w = why(b, m);
      if (w) { rejected.push([b.kind, b.name || '', w]); return null; }
      return take(b);
    }
    // a building at a few nudged positions; the first that fits stays
    function tryPlace(make, cx, cz, m) {
      let w = null;
      for (const [dx, dz] of [[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6], [12, 0], [-12, 0], [0, 12], [0, -12], [12, 12], [-12, -12], [12, -12], [-12, 12], [20, 0], [-20, 0], [0, 20], [0, -20], [30, 0], [-30, 0], [0, 30], [0, -30]]) {
        const b = finish(make(cx + dx, cz + dz));
        w = why(b, m);
        if (!w) return take(b);
      }
      rejected.push([make.name || 'building', '', w]);
      return null;
    }
    const X = { R, zone, accept, tryPlace, decals, take };

    // ---------------- Chattogram downtown ----------------
    const LINES = [-500, -375, -250, -125, 0, 125, 250, 375, 500];
    const hw = (v) => (v === 0 ? 7 : 5) + 3.5; // half the street + the sidewalk
    const special = ['hospital', 'armory', 'garage', 'safehouse', 'helipad'].map(k => [k, zone('city', k)]).filter(e => e[1]);
    let enterCount = 0, nFront = 1, nBack = TOWER_NAMES.length - 1; // index 0 is the helipad tower's
    const towerName = (enter) => (nFront > nBack ? null : enter ? TOWER_NAMES[nFront++] : TOWER_NAMES[nBack--]);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      const bx0 = LINES[i] + hw(LINES[i]), bx1 = LINES[i + 1] - hw(LINES[i + 1]);
      const bz0 = LINES[j] + hw(LINES[j]), bz1 = LINES[j + 1] - hw(LINES[j + 1]);
      const cx = (bx0 + bx1) / 2, cz = (bz0 + bz1) / 2, d = Math.hypot(cx, cz);
      if (d > 490) continue;
      const group = 'city-' + i + '-' + j, mx = cx, mz = cz;
      const lots = [];
      const sp = special.find(([, z]) => z.x > LINES[i] && z.x <= LINES[i + 1] && z.z > LINES[j] && z.z <= LINES[j + 1]);
      const faceOf = (x0, z0, x1, z1) => { // the lot side nearest the block edge -> quarter turn
        const dl = x0 - bx0, dr = bx1 - x1, db = z0 - bz0, df = bz1 - z1, m = Math.min(dl, dr, db, df);
        return m === df ? 0 : m === dr ? 1 : m === db ? 2 : 3;
      };
      if (sp) {
        const fb = accept(functional(sp[0], sp[1], bx0, bz0, bx1, bz1, R, group), 1);
        if (fb && fb.kind === 'tower') enterCount++;
        for (const [qx, qz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
          const lot = { x0: qx ? mx + 3 : bx0, x1: qx ? bx1 : mx - 3, z0: qz ? mz + 3 : bz0, z1: qz ? bz1 : mz - 3, low: true };
          if (fb && rectsOverlap(lot, fb.rect, 4)) continue;
          lots.push(lot);
        }
      } else {
        const roll = R();
        if (d < 200 && roll < 0.35) lots.push({ x0: bx0, z0: bz0, x1: bx1, z1: bz1, big: true });
        else if (roll < 0.6) {
          if (R() < 0.5) { lots.push({ x0: bx0, z0: bz0, x1: mx - 3, z1: bz1 }); lots.push({ x0: mx + 3, z0: bz0, x1: bx1, z1: bz1 }); }
          else { lots.push({ x0: bx0, z0: bz0, x1: bx1, z1: mz - 3 }); lots.push({ x0: bx0, z0: mz + 3, x1: bx1, z1: bz1 }); }
        } else for (const [qx, qz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) lots.push({ x0: qx ? mx + 3 : bx0, x1: qx ? bx1 : mx - 3, z0: qz ? mz + 3 : bz0, z1: qz ? bz1 : mz - 3 });
      }
      for (const lot of lots) {
        if (!lot.big && R() < (d > 380 ? 0.25 : 0.08)) continue; // left open: a small plaza
        const lw = lot.x1 - lot.x0, ld = lot.z1 - lot.z0;
        const sw = Math.min(lot.big ? 56 : 48, lw - 2 - R() * 6), sd = Math.min(lot.big ? 52 : 46, ld - 2 - R() * 6);
        if (sw < 14 || sd < 14) continue;
        const q = faceOf(lot.x0, lot.z0, lot.x1, lot.z1);
        let cx2 = (lot.x0 + lot.x1) / 2, cz2 = (lot.z0 + lot.z1) / 2;
        if (q === 0) cz2 = lot.z1 - sd / 2; else if (q === 2) cz2 = lot.z0 + sd / 2; else if (q === 1) cx2 = lot.x1 - sw / 2; else cx2 = lot.x0 + sw / 2;
        const W = (q % 2 ? sd : sw) - 2 * T, D = (q % 2 ? sw : sd) - 2 * T;
        const dl = Math.hypot(cx2, cz2);
        let N = dl < 160 ? 13 + Math.floor(R() * 8) : dl < 300 ? 8 + Math.floor(R() * 8) : 4 + Math.floor(R() * 6);
        if (lot.big) N = Math.min(20, N + 3);
        if (lot.low) N = Math.min(N, 6);
        const st = style(R), sub = R();
        const canEnter = N >= 8 && dl < 340 && W >= 18 && D >= 14 && W <= 54 && D <= 50;
        const enter = canEnter && enterCount < 12 && sub < 0.36;
        const nm = enter || N >= 14 ? towerName(enter) : null;
        const o = { cx: cx2, cz: cz2, W, D, q, N, R, st, kind: enter ? 'tower' : 'shell', group, seed: (R() * 1e9) | 0, name: nm ? nm[0] : null, bn: nm ? nm[1] : null };
        const hp = R();
        if (enter) { o.helipad = hp < 0.4; if (accept(tower(o), 1)) enterCount++; }
        else { o.helipad = N >= 14 && hp < 0.2; o.shops = N < 12 || R() < 0.5; accept(shell(o), 1); }
      }
    }

    const landmarks = brandCity(out);

    // ---------------- the other islands ----------------
    port(X); airport(X); army(X); village(X); beach(X); aerd(X);
    // [interiors hook] js/islands/interiors.js types and furnishes buildings, may add school and homes (own rng)
    if (VG.Interiors && VG.Interiors.onPlan) VG.Interiors.onPlan(Object.assign(X, { out, tower, hut, style, finish }));
    streetCounters(out);

    const groups = {};
    for (const b of out) {
      const g = groups[b.group] || (groups[b.group] = { id: b.group, x0: 1e9, z0: 1e9, x1: -1e9, z1: -1e9, top: 0, list: [] });
      g.list.push(b);
      g.x0 = Math.min(g.x0, b.rect.x0); g.z0 = Math.min(g.z0, b.rect.z0); g.x1 = Math.max(g.x1, b.rect.x1); g.z1 = Math.max(g.z1, b.rect.z1);
      g.top = Math.max(g.top, b.top || 0);
    }
    for (const g of Object.values(groups)) { g.x = (g.x0 + g.x1) / 2; g.z = (g.z0 + g.z1) / 2; g.r = Math.hypot(g.x1 - g.x0, g.z1 - g.z0) / 2; }
    B.landmarks = landmarks;
    return { buildings: out, helipads, groups, decals, rejected, landmarks };
  }

  // street counters: the open shopfronts on the street side of the city shells sell over the counter (a grocery, a
  // sweet shop, a pharmacy, a tea stall, a rice hotel). One counter per front, two on wide fronts, at the middle of a
  // shop bay (the bays follow the facade dressing: 4.6 m). b.counters = [{x, y, z, fx, fz, shop, title, bay}] in
  // world space; y is the prompt height (ground + 1), (fx, fz) points out of the facade. A counter whose bay the
  // dressing draws shuttered is dropped at build time (markShut).
  const COUNTER_SHOPS = [
    ['mudi', 3, [['Maa Store', 'মা স্টোর'], ['Bhai Bhai Store', 'ভাই ভাই স্টোর'], ['Notun Bazar Store', 'নতুন বাজার স্টোর'], ['Shapla General Store', 'শাপলা জেনারেল স্টোর'], ['Amar Dokan', 'আমার দোকান']]],
    ['mishti', 2, [['Moyra Mishti Ghor', 'ময়রা মিষ্টি ঘর'], ['Rosh Kadamba', 'রস কদম্ব'], ['Notun Mishtanno Bhandar', 'নতুন মিষ্টান্ন ভাণ্ডার']]],
    ['pharmacy', 2, [['Shefa Pharmacy', 'শেফা ফার্মেসি'], ['Arogya Drug House', 'আরোগ্য ড্রাগ হাউস'], ['Jibon Medical Hall', 'জীবন মেডিকেল হল']]],
    ['chaghor', 2, [['Tong Cha Dokan', 'টং চা দোকান'], ['Adda Tea Stall', 'আড্ডা টি স্টল'], ['Bhorer Cha', 'ভোরের চা']]],
    ['bhaat', 2, [['Shahi Bhaat Ghor', 'শাহী ভাত ঘর'], ['Matir Hari Hotel', 'মাটির হাঁড়ি হোটেল'], ['Ghoroa Hotel', 'ঘরোয়া হোটেল']]],
  ];
  const BAY = 4.6;
  function streetCounters(list) {
    const total = COUNTER_SHOPS.reduce((a, c) => a + c[1], 0);
    for (const b of list) {
      if (b.kind !== 'shell' || !b.tiers || b.brand || String(b.group || '').indexOf('city') !== 0) continue;
      const Lk = look(b);
      if (!Lk.shopSides.f) continue;
      const F = frame(b, b.tiers[0], 'f'), Lw = F.u1 - F.u0;
      if (Lw <= 12) continue;
      const n = Math.max(1, Math.floor(Lw / BAY)), bw = Lw / n, R = rng(hashStr('counter:' + b.id));
      const bays = n >= 6 ? [Math.floor(n / 3), Math.floor(2 * n / 3)] : [Math.floor(n / 2)];
      b.counters = [];
      for (const i of bays) {
        let roll = R() * total, kind = COUNTER_SHOPS[0];
        for (const c of COUNTER_SHOPS) { if (roll < c[1]) { kind = c; break; } roll -= c[1]; }
        const nm = kind[2][Math.floor(R() * kind[2].length)], u = F.u0 + (i + 0.5) * bw, p = Pt(F, u, 0, 0.9), g = I.groundAt(p[0], p[2]);
        if (b.y0 - g > 1.3 || g - b.y0 > 0.4) continue; // the shop floor high above the street (a hillside plinth): no counter
        b.counters.push({ x: p[0], z: p[2], y: g + 1, fx: F.nx, fz: F.nz, face: Pt(F, u, b.y0 + 1, 0), shop: kind[0], title: [nm[1], nm[0]], bay: i });
      }
    }
  }
  // drop the counters whose bay the dressing shuttered (the shutter quads of the group's 'h' buffer)
  function markShut(g, h) {
    const P2 = h && h.pos, nq = P2 ? P2.length / 12 : 0;
    for (const b of g.list) for (const c of (b.counters || [])) {
      c.shut = false;
      const [x, y, z] = c.face;
      for (let q = 0; q < nq && !c.shut; q++) {
        let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
        for (let v = 0; v < 4; v++) {
          const o = q * 12 + v * 3, vx = P2[o], vy = P2[o + 1], vz = P2[o + 2];
          if (vx < x0) x0 = vx; if (vx > x1) x1 = vx; if (vy < y0) y0 = vy; if (vy > y1) y1 = vy; if (vz < z0) z0 = vz; if (vz > z1) z1 = vz;
        }
        c.shut = x > x0 - 0.2 && x < x1 + 0.2 && z > z0 - 0.2 && z < z1 + 0.2 && y > y0 && y < y1;
      }
    }
  }

  // the Mustafa group: HQ (the tallest shell downtown, glass, a crown and rooftop signs), the corporate house next to
  // it, the family foundation (a dignified mid-rise with a portico and planters) and Mustafa Trades (a showroom)
  const BRANDS = [
    { key: 'hq', en: 'Mustafa Group of Industries', bn: 'মুস্তাফা গ্রুপ অব ইন্ডাস্ট্রিজ' },
    { key: 'corp', en: 'Mustafa Corporate House', bn: 'মুস্তাফা কর্পোরেট হাউস' },
    { key: 'found', en: 'Mustafa Family Foundation', bn: 'মুস্তাফা ফ্যামিলি ফাউন্ডেশন' },
    { key: 'trades', en: 'Mustafa Trades', bn: 'মুস্তাফা ট্রেডস' },
  ];
  const BRAND_C = [0.03, 0.24, 0.15], GOLD = [0.62, 0.45, 0.12];
  function brandCity(list) {
    const city = list.filter(b => b.kind === 'shell' && String(b.group).indexOf('city') === 0 && b.tiers);
    const d = (b) => Math.hypot(b.cx, b.cz), used = new Set();
    const pick = (f, score) => { const c = city.filter(b => !used.has(b) && f(b)).sort((a, c2) => score(a) - score(c2))[0]; if (c) used.add(c); return c; };
    const hq = pick(b => d(b) < 260 && !b.helipad, b => -b.N * 100 + d(b));
    const corp = hq ? pick(b => b.N >= 10 && !b.helipad, b => Math.hypot(b.cx - hq.cx, b.cz - hq.cz) - b.N * 3) : null;
    const found = pick(b => b.N >= 5 && b.N <= 12 && d(b) < 320, d);
    const trades = pick(b => b.shops && d(b) < 320, d);
    const marks = [];
    [hq, corp, found, trades].forEach((b, i) => {
      if (!b) return;
      const M = BRANDS[i];
      b.brand = M.key; b.name = M.en; b.bn = M.bn;
      b.signs = b.signs.filter(s => s.style !== 'lit'); // the brand boards replace the generic name sign
      if (M.key === 'found') b.st = Object.assign({}, b.st, { wall: [0.45, 0.41, 0.33] });
      if (M.key === 'trades') b.st = Object.assign({}, b.st, { wall: [0.31, 0.33, 0.32] });
      const tr = b.tiers[b.tiers.length - 1];
      marks.push({ id: b.id, key: M.key, name: M.en, bn: M.bn, x: b.cx, z: b.cz, top: b.top + (M.key === 'hq' ? 2 * FH + PAR + 24 : PAR), front: YAW[b.q], tier: tr });
    });
    return marks;
  }

  // a functional building in its city block
  function functional(key, z, bx0, bz0, bx1, bz1, R, group) {
    if (key === 'garage') { // workshop facing +x, the spawn point on its forecourt
      const W = 26, D = 30, q = 1, cx = I.spawn.x - 13 - D / 2 - T, cz = z.z + 6;
      const b = hut({ cx, cz, W, D, q, H: 7, open: 12, wall: [0.36, 0.38, 0.42], roofC: C.metal, kind: 'garage', group, name: z.name, bn: z.bn, seed: 77, deskC: C.metal });
      const y = b.y0;
      solid(b, 3, y, 6, 3.4, y + 2.2, 6.4, C.yellow, 'metal'); solid(b, 3, y, 11, 3.4, y + 2.2, 11.4, C.yellow, 'metal');
      solid(b, W - 1.2, y, 3, W - 0.3, y + 0.95, 12, C.metal, 'metal');
      solid(b, W - 1.3, y, D - 6, W - 0.5, y + 0.9, D - 5.2, C.red, 'metal');
      b.func = 'garage'; b.vehicle = 'car';
      b.uses.push({ x: W / 2, z: D + 2.5, y: y + 1, r: 4, label: 'Get a car · গাড়ি নিন', fn: 'garage' });
      b.uses.push({ x: W / 2 + 8.5, z: D + 2, y: y + 1, r: 3, label: 'Repair · মেরামত', fn: 'repair', reach: 12 }); // the mechanic, beside the door: park the damaged vehicle on the forecourt
      b.spawnAt = { x: W / 2, z: D + 9 };
      return b;
    }
    const dl = z.x - bx0, dr = bx1 - z.x, db = z.z - bz0, df = bz1 - z.z, m = Math.min(dl, dr, db, df);
    const q = m === df ? 0 : m === dr ? 1 : m === db ? 2 : 3;
    const spec = {
      hospital: { W: 46, D: 28, N: 7, wall: [0.66, 0.66, 0.64], helipad: true, label: 'Get treated · চিকিৎসা নিন' },
      armory: { W: 30, D: 20, N: 3, wall: [0.30, 0.32, 0.24], label: 'Restock ammo · গোলাবারুদ নিন' },
      safehouse: { W: 22, D: 16, N: 4, wall: [0.50, 0.40, 0.30], label: 'Save position · অবস্থান সংরক্ষণ' },
      helipad: { W: 40, D: 36, N: 20, wall: [0.22, 0.28, 0.34], helipad: true },
    }[key];
    const [sx, sz] = worldSize(spec.W, spec.D, q);
    const cx = clamp(z.x, bx0 + sx / 2 + 1, bx1 - sx / 2 - 1), cz = clamp(z.z, bz0 + sz / 2 + 1, bz1 - sz / 2 - 1);
    const nm = key === 'helipad' ? TOWER_NAMES[0] : [z.name, z.bn];
    const b = tower({ cx, cz, W: spec.W, D: spec.D, q, N: spec.N, R, st: style(R, spec.wall), kind: 'tower', group, helipad: spec.helipad, helipadZone: key === 'helipad' || key === 'hospital' ? z.id : null, name: nm[0], bn: nm[1], seed: 1000 + spec.W, deskC: key === 'hospital' ? C.white : null });
    if (key === 'hospital') for (const x of [b.W / 2 - 9, b.W / 2 + 9]) { // red crosses on the front
      const zz = b.D + T + 0.05;
      vis(b, x - 1.2, b.y0 + 4.6, zz, x + 1.2, b.y0 + 5.4, zz + 0.04, C.red);
      vis(b, x - 0.4, b.y0 + 3.8, zz, x + 0.4, b.y0 + 6.2, zz + 0.04, C.red);
    }
    if (spec.label) { b.func = key; b.uses.push({ x: b.desk.x, z: b.desk.z, y: b.desk.y, r: 2.6, label: spec.label, fn: key }); }
    return b;
  }

  // ---------------- port: warehouses, gantry cranes, container stacks, the boatyard ----------------
  function port(X) {
    const { R, zone, accept, tryPlace } = X, y = 4.2, group = 'port';
    for (const [x, z] of [[1170, -150], [1250, -150], [1330, -150], [1170, -85], [1250, -85], [1130, -20]]) {
      tryPlace(function warehouse(cx, cz) { return blockHouse({ cx, cz, W: 56, D: 22, q: 0, H: 10, gable: 2.5, wall: [0.38, 0.40, 0.42], roofC: [0.30, 0.34, 0.36], bigDoor: 7, kind: 'warehouse', group, windows: true }); }, x, z);
    }
    for (let row = 0; row < 6; row++) for (let c = 0; c < 6; c++) {
      if (R() < 0.2) continue;
      const cx = 1360 + c * 15, cz = -110 + row * 22, h = 1 + Math.floor(R() * 3);
      const b = structure({ cx, cz, y0: y, kind: 'containers', group, top: y + h * 2.6 });
      const [lo] = groundRange(cx - 7, cz - 5, cx + 7, cz + 5);
      for (let k = 0; k < 3; k++) {
        const z0 = -4 + k * 2.6;
        for (let l = 0; l < h; l++) {
          const gy = y + l * 2.6, cc = BOX_COLORS[Math.floor(R() * BOX_COLORS.length)];
          vis(b, -6.1, gy, z0 + 0.05, 6.1, gy + 2.55, z0 + 2.5, cc);
          vis(b, -6.12, gy + 0.3, z0 + 0.3, 6.12, gy + 2.3, z0 + 2.25, cc.map(v => v * 0.7));
        }
        vis(b, -6.1, Math.min(lo, y) - 0.5, z0 + 0.05, 6.1, y, z0 + 2.5, C.plinth, 's', { mask: 8 });
        col(b, -6.1, Math.min(lo, y) - 0.5, z0 + 0.05, 6.1, y + h * 2.6, z0 + 2.5, 'metal');
      }
      accept(b, 1);
    }
    for (const z of [-60, 0, 60]) tryPlace(function crane(cx, cz) { return craneB(cx, cz, group, R); }, 1555, z, 1);
    const gz = zone('port', 'garage');
    tryPlace(function boatyard(cx, cz) { return boatShed(cx, cz, gz, group); }, gz.x + 10, gz.z - 18, 1);
  }
  function craneB(cx, cz, group, R) {
    const [lo, hi] = groundRange(cx - 12, cz - 9, cx + 12, cz + 9);
    const y = hi + 0.1, b = structure({ cx, cz, y0: y, kind: 'crane', group, top: y + 41 });
    const c = R() < 0.5 ? [0.70, 0.45, 0.06] : [0.20, 0.30, 0.45];
    vis(b, -12, lo - 1, -9, 12, y, 9, C.plinth, 's', { mask: 8 }); col(b, -12, lo - 1, -9, 12, y, 9, 'concrete');
    for (const [x, z] of [[-10, -7], [10, -7], [-10, 7], [10, 7]]) solid(b, x - 0.7, y, z - 0.7, x + 0.7, y + 32, z + 0.7, c, 'metal');
    solid(b, -11, y + 30, -8, 11, y + 33, -6, c, 'metal');
    solid(b, -11, y + 30, 6, 11, y + 33, 8, c, 'metal');
    solid(b, -30, y + 33, -1.5, 45, y + 35.5, 1.5, c, 'metal'); // boom over the water (east)
    solid(b, -4, y + 35.5, -3, 4, y + 41, 3, c.map(v => v * 0.85), 'metal');
    vis(b, 20, y + 20, -0.05, 20.1, y + 33, 0.05, C.rail);
    return b;
  }
  function boatShed(cx, cz, z, group) {
    const b = hut({ cx, cz, W: 14, D: 10, q: 0, H: 5, open: 8, gable: 2, wall: [0.42, 0.34, 0.24], roofC: C.rust, kind: 'garage', group, name: z.name, bn: z.bn, seed: 31 });
    b.func = 'garage'; b.vehicle = 'speedboat';
    b.uses.push({ x: b.W / 2, z: b.D + 1.5, y: b.y0 + 1, r: 3.5, label: 'Get a speedboat · স্পিডবোট নিন', fn: 'garage' });
    b.uses.push({ x: b.W / 2 + 6.5, z: b.D + 0.8, y: b.y0 + 1, r: 2.5, label: 'Repair · মেরামত', fn: 'repair', reach: 14 }); // the mechanic at the corner: a boat moored in front
    b.spawnAt = { x: b.W / 2, z: b.D + 4 };
    return b;
  }

  // ---------------- airport: terminal, control tower, hangars, fire station ----------------
  function airport(X) {
    const { R, tryPlace } = X, group = 'airport';
    const st = { wall: [0.62, 0.62, 0.60], pier: [0.5, 0.52, 0.55], glass: [0.06, 0.09, 0.12], mod: 4, win: 3.4, fin: true };
    tryPlace(function terminal(cx, cz) { return shell({ cx, cz, W: 120, D: 30, q: 2, N: 3, R, st, kind: 'terminal', group, name: 'Dhaka International Airport', bn: 'ঢাকা আন্তর্জাতিক বিমানবন্দর', seed: 5 }); }, -1500, 88);
    tryPlace(function controlTower(cx, cz) {
      const [lo, hi] = groundRange(cx - 6, cz - 6, cx + 6, cz + 6);
      const y = hi + 0.2, b = structure({ cx, cz, y0: y, kind: 'atc', group, top: y + 34 });
      vis(b, -6, lo - 1, -6, 6, y, 6, C.plinth, 's', { mask: 8 }); col(b, -6, lo - 1, -6, 6, y, 6, 'concrete');
      solid(b, -3, y, -3, 3, y + 28, 3, [0.60, 0.60, 0.58], 'concrete');
      solid(b, -5.5, y + 28, -5.5, 5.5, y + 29, 5.5, [0.5, 0.5, 0.5], 'concrete');
      vis(b, -5, y + 29, -5, 5, y + 33, 5, [0.05, 0.08, 0.10], 'd'); col(b, -5, y + 29, -5, 5, y + 33, 5, 'glass');
      solid(b, -6, y + 33, -6, 6, y + 34, 6, [0.5, 0.5, 0.5], 'concrete');
      vis(b, -0.1, y + 34, -0.1, 0.1, y + 40, 0.1, C.red);
      return b;
    }, -1300, 92);
    for (const z of [-60, 0]) tryPlace(function hangar(cx, cz) { return blockHouse({ cx, cz, W: 44, D: 40, q: 1, H: 14, gable: 4, wall: [0.55, 0.56, 0.58], roofC: [0.42, 0.44, 0.46], bigDoor: 30, kind: 'hangar', group }); }, -1735, z);
    tryPlace(function fireStation(cx, cz) { return blockHouse({ cx, cz, W: 22, D: 14, q: 2, H: 6, wall: [0.62, 0.20, 0.14], bigDoor: 8, kind: 'firestation', group, windows: true }); }, -1380, 92);
  }

  // ---------------- army base: walls, watchtowers, barracks, armory, field hospital ----------------
  function army(X) {
    const { R, zone, tryPlace, decals } = X, group = 'army', AR = I.byId.army;
    const x0 = AR.x - 215, x1 = AR.x + 215, z0 = AR.z - 185, z1 = AR.z + 165, y = 4;
    const wall = structure({ cx: 0, cz: 0, y0: y, kind: 'wall', group, top: y + 3.2 });
    const seg = (sx0, sz0, sx1, sz1) => { // 10 m wall segments; the ones on a road drop out (gates)
      if (roadClear({ x0: sx0, z0: sz0, x1: sx1, z1: sz1 }) < 2) return;
      const [lo] = groundRange(sx0, sz0, sx1, sz1);
      solid(wall, sx0, Math.min(lo, y) - 0.6, sz0, sx1, y + 3.2, sz1, [0.50, 0.48, 0.42], 'concrete');
      vis(wall, sx0 - 0.1, y + 3.2, sz0 - 0.1, sx1 + 0.1, y + 3.35, sz1 + 0.1, [0.40, 0.38, 0.33]);
    };
    for (let x = x0; x < x1; x += 10) { seg(x, z0, Math.min(x + 10, x1), z0 + 0.5); seg(x, z1 - 0.5, Math.min(x + 10, x1), z1); }
    for (let z = z0 + 0.5; z < z1 - 0.5; z += 10) { seg(x0, z, x0 + 0.5, Math.min(z + 10, z1 - 0.5)); seg(x1 - 0.5, z, x1, Math.min(z + 10, z1 - 0.5)); }
    finish(wall); wall.noBlock = true; X.take(wall);
    for (const [x, z] of [[x0 + 8, z0 + 8], [x1 - 8, z0 + 8], [x0 + 8, z1 - 8], [x1 - 8, z1 - 8]]) {
      tryPlace(function watchtower(cx, cz) {
        const b = structure({ cx, cz, y0: y, kind: 'watchtower', group, top: y + 9.4 });
        for (const [px, pz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) solid(b, px - 0.15, y - 0.5, pz - 0.15, px + 0.15, y + 6, pz + 0.15, C.wood, 'wood');
        solid(b, -2, y + 6, -2, 2, y + 6.25, 2, C.wood, 'wood');
        for (const [a0, a1, c0, c1] of [[-2, 2, -2, -1.9], [-2, 2, 1.9, 2], [-2, -1.9, -1.9, 1.9], [1.9, 2, -1.9, 1.9]]) solid(b, a0, y + 6.25, c0, a1, y + 7.3, c1, C.wood, 'wood');
        for (const [px, pz] of [[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9]]) vis(b, px - 0.08, y + 7.3, pz - 0.08, px + 0.08, y + 8.4, pz + 0.08, C.wood);
        gable(b, -2.4, y + 8.4, -2.4, 2.4, y + 9.4, 2.4, C.olive);
        return b;
      }, x, z, 0.5);
    }
    for (let i = 0; i < 6; i++) {
      const bx = AR.x - 120 + (i % 3) * 48, bz = AR.z + (i < 3 ? 60 : 105);
      tryPlace(function barracks(cx, cz) { return blockHouse({ cx, cz, W: 34, D: 10, q: 0, H: 4.2, gable: 1.6, wall: [0.42, 0.42, 0.30], roofC: C.olive, kind: 'barracks', group, windows: true }); }, bx, bz);
    }
    tryPlace(function motorpool(cx, cz) { return blockHouse({ cx, cz, W: 40, D: 16, q: 0, H: 6, wall: [0.36, 0.38, 0.30], bigDoor: 12, kind: 'motorpool', group }); }, AR.x + 120, AR.z + 100);
    const az = zone('army', 'armory'), hz = zone('army', 'hospital');
    tryPlace(function armyArmory(cx, cz) {
      const b = tower({ cx, cz, W: 16, D: 12, q: 0, N: 1, R, st: style(R, [0.32, 0.34, 0.24]), kind: 'tower', group, name: az.name, bn: az.bn, seed: 21, lift: false });
      b.func = 'armory'; b.uses.push({ x: b.desk.x, z: b.desk.z, y: b.desk.y, r: 2.6, label: 'Restock ammo · গোলাবারুদ নিন', fn: 'armory' });
      return b;
    }, az.x, az.z, 1);
    tryPlace(function fieldHospital(cx, cz) {
      const b = tower({ cx, cz, W: 22, D: 14, q: 2, N: 2, R, st: style(R, [0.60, 0.60, 0.56]), kind: 'tower', group, name: hz.name, bn: hz.bn, seed: 22, lift: false, deskC: C.white });
      b.func = 'hospital'; b.uses.push({ x: b.desk.x, z: b.desk.z, y: b.desk.y, r: 2.6, label: 'Get treated · চিকিৎসা নিন', fn: 'hospital' });
      return b;
    }, hz.x, hz.z, 1);
    const pz = zone('army', 'helipad');
    const hb = structure({ cx: pz.x, cz: pz.z, y0: y, kind: 'helipad', group });
    const r = helipadMarks(hb, 0, I.groundAt(pz.x, pz.z) + 0.06, 0, 9);
    finish(hb); decals.push(hb);
    hb.pads = [{ x: pz.x, y: I.groundAt(pz.x, pz.z), z: pz.z, r, zone: pz.id }];
  }

  // ---------------- fishing village: huts with tin roofs, the ghat ----------------
  function village(X) {
    const { R, zone, accept, tryPlace } = X, V = I.byId.village, group = 'village';
    for (let i = 0; i < 26; i++) {
      const a = R() * Math.PI * 2, r = 25 + R() * 150;
      const cx = V.x + Math.cos(a) * r, cz = V.z + Math.sin(a) * r;
      const W = 5 + R() * 3, D = 4 + R() * 2, q = Math.floor(R() * 4);
      const wall = [[0.45, 0.36, 0.22], [0.30, 0.40, 0.42], [0.50, 0.30, 0.25], [0.38, 0.40, 0.28]][Math.floor(R() * 4)];
      accept(blockHouse({ cx, cz, W, D, q, H: 2.6, gable: 1.2, wall, roofC: R() < 0.5 ? C.tin : C.rust, kind: 'hut', group }), 1.5);
    }
    const gz = zone('village', 'garage');
    tryPlace(function ghat(cx, cz) { return boatShed(cx, cz, gz, group); }, gz.x - 8, gz.z - 8, 1);
  }

  // ---------------- beach: hotels on the dunes, the beach-hut safehouse ----------------
  function beach(X) {
    const { R, zone, tryPlace } = X, group = 'beach';
    [[-150, 1440, 0], [-40, 1490, 0], [100, 1470, 0], [150, 1330, 1]].forEach(([x, z, q], i) => {
      const nm = HOTEL_NAMES[i % HOTEL_NAMES.length];
      const wall = [[0.62, 0.60, 0.55], [0.55, 0.45, 0.35], [0.40, 0.50, 0.52]][i % 3];
      tryPlace(function hotel(cx, cz) { return shell({ cx, cz, W: 36, D: 16, q, N: 5 + (i % 3), R: rng(400 + i), st: style(rng(500 + i), wall), kind: 'hotel', group, name: nm[0], bn: nm[1], seed: 300 + i }); }, x, z);
    });
    const sz = zone('beach', 'safehouse');
    tryPlace(function beachHut(cx, cz) {
      const b = hut({ cx, cz, W: 7, D: 6, q: 0, H: 2.9, gable: 1.4, wall: [0.55, 0.42, 0.26], roofC: C.rust, kind: 'safehouse', group, name: sz.name, bn: sz.bn, seed: 41 });
      b.func = 'safehouse'; b.uses.push({ x: b.desk.x, z: b.desk.z, y: b.desk.y, r: 2.6, label: 'Save position · অবস্থান সংরক্ষণ', fn: 'safehouse' });
      return b;
    }, sz.x, sz.z, 1);
    void R;
  }

  // ---------------- AERD space centre and the launch tower ----------------
  function aerd(X) {
    const { R, tryPlace } = X, group = 'aerd', L = I.LAUNCH, Z = I.zones.find(z => z.kind === 'aerd');
    tryPlace(function assembly(cx, cz) { return blockHouse({ cx, cz, W: 34, D: 28, q: 1, H: 46, wall: [0.70, 0.70, 0.68], roofC: [0.5, 0.5, 0.5], bigDoor: 16, kind: 'assembly', group }); }, Z.x - 45, Z.z - 35);
    tryPlace(function control(cx, cz) { return shell({ cx, cz, W: 30, D: 16, q: 0, N: 2, R, st: { wall: [0.62, 0.62, 0.60], pier: [0.5, 0.5, 0.5], glass: [0.05, 0.07, 0.10], mod: 3, win: 2.4 }, kind: 'control', group, name: 'AERD Mission Control', bn: 'এআরডি মিশন নিয়ন্ত্রণ', seed: 9 }); }, Z.x + 30, Z.z - 55);
    tryPlace(function fuelTank(cx, cz) { return blockHouse({ cx, cz, W: 12, D: 12, q: 0, H: 14, wall: [0.78, 0.78, 0.76], kind: 'tank', group }); }, Z.x - 50, Z.z + 40);
    tryPlace(function launchTower(cx, cz) { // beside the pad: the rocket stands at the pad centre
      const y = L.y, b = structure({ cx, cz, y0: y, kind: 'launchtower', group, top: y + 61 });
      const red = [0.55, 0.12, 0.06], grey = [0.45, 0.45, 0.46];
      for (const [px, pz] of [[-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5], [2.5, 2.5]]) solid(b, px - 0.4, y - 0.5, pz - 0.4, px + 0.4, y + 60, pz + 0.4, red, 'metal');
      for (let h = 4; h < 60; h += 4) {
        vis(b, -2.9, y + h, -2.9, 2.9, y + h + 0.3, -2.1, red); vis(b, -2.9, y + h, 2.1, 2.9, y + h + 0.3, 2.9, red);
        vis(b, -2.9, y + h, -2.1, -2.1, y + h + 0.3, 2.1, red); vis(b, 2.1, y + h, -2.1, 2.9, y + h + 0.3, 2.1, red);
      }
      for (const h of [20, 36, 50]) solid(b, 2.9, y + h, -0.8, 7.5, y + h + 1, 0.8, grey, 'metal'); // arms toward the rocket
      solid(b, -3.5, y + 60, -3.5, 3.5, y + 61, 3.5, grey, 'metal');
      vis(b, -0.1, y + 61, -0.1, 0.1, y + 66, 0.1, C.rail);
      return b;
    }, L.x - 12, L.z, 0.5);
  }

  // ======================================================================================================
  // lifts (pure logic, also used by tests)
  // ======================================================================================================
  // spec: {shaft {x0, z0, x1, z1}, ys [floor tops], doors [collider per floor], car, ceil, doorZone}
  // states: 'open' (stopped at floor, its door collider off) and 'moving' (every door closed)
  function Lift(spec) {
    const L = Object.assign({ y: spec.ys[0], floor: 0, target: -1, state: 'open', wait: 0, speed: LIFT_SPEED }, spec);
    for (let k = 0; k < L.doors.length; k++) L.doors[k].dead = k === 0;
    L.place = function (y) {
      L.y = y;
      L.car.y1 = y; L.car.y0 = y - 0.2;
      L.ceil.y0 = y + 2.75; L.ceil.y1 = y + 2.85;
    };
    L.place(L.y);
    L.call = function (k) {
      k = clamp(k | 0, 0, L.ys.length - 1);
      if (L.state !== 'moving' && L.floor === k) { L.target = -1; return 'here'; }
      L.target = k; return 'coming';
    };
    L.inDoorway = function (bodies) {
      const z = L.doorZone, d = L.doors[L.floor];
      for (const e of bodies) {
        if (!e || !e.pos) continue;
        const p = e.pos, r = e.radius || 0.35;
        if (p.x + r > z.x0 && p.x - r < z.x1 && p.z + r > z.z0 && p.z - r < z.z1 && p.y < d.y1 && p.y + (e.height || 1.8) > d.y0) return true;
      }
      return false;
    };
    L.onCar = function (e) {
      const s = L.shaft, p = e.pos;
      return p.x > s.x0 - 0.1 && p.x < s.x1 + 0.1 && p.z > s.z0 - 0.1 && p.z < s.z1 + 0.1 && Math.abs(p.y - L.y) < 0.35;
    };
    // bodies: [{pos, vel?, radius, height}] ride along and keep the doors open while in the doorway
    L.update = function (dt, bodies) {
      bodies = bodies || [];
      if (L.state === 'open') {
        L.wait += dt;
        if (L.target >= 0 && L.target !== L.floor && L.wait > 0.6 && !L.inDoorway(bodies)) { L.doors[L.floor].dead = false; L.state = 'moving'; }
        return 0;
      }
      const goal = L.ys[L.target], dir = Math.sign(goal - L.y);
      let ny = L.y + dir * L.speed * dt;
      if (dir === 0 || (dir > 0 && ny >= goal) || (dir < 0 && ny <= goal)) ny = goal;
      const dy = ny - L.y, riders = bodies.filter(e => e && e.pos && L.onCar(e));
      L.place(ny);
      for (const e of riders) { e.pos.y += dy; if (e.vel && e.vel.y < 0) e.vel.y = 0; }
      if (ny === goal) { L.floor = L.target; L.target = -1; L.state = 'open'; L.wait = 0; L.doors[L.floor].dead = true; }
      return dy;
    };
    return L;
  }

  // the lift's floor panel (pure; runtime and tests): one button per stop, with its key and Bangla/English name
  // b: the building (N floors, helipad?), at: the floor the car stands at; note(b, k) -> extra line or ''
  const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
  const bnNum = (n) => String(n).replace(/\d/g, (d) => BN_DIGITS[+d]);
  function liftPanel(b, at, note) {
    const out = [];
    for (let k = 0; k <= b.N; k++) {
      const roof = k === b.N, r = { k, cur: k === at };
      if (k === 0) Object.assign(r, { key: 'G', name: 'Ground', bn: 'নিচতলা · লবি' });
      else if (roof) Object.assign(r, { key: 'R', name: 'Roof', bn: b.helipad ? 'ছাদ · হেলিপ্যাড' : 'ছাদ' });
      else Object.assign(r, { key: k <= 9 ? String(k) : '', name: 'Floor ' + k, bn: bnNum(k) + ' তলা' });
      r.note = r.cur ? 'You are here · আপনি এখানে' : (note && note(b, k)) || '';
      out.push(r);
    }
    return out;
  }

  // ======================================================================================================
  // runtime (browser): meshes, colliders, lifts, prompts, signs
  // ======================================================================================================
  // box writer: 4 vertices per face; mask bits hide faces (1 +x, 2 -x, 4 +y, 8 -y, 16 +z, 32 -z)
  const FACES = [
    [1, [1, 0, 0], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]],
    [2, [-1, 0, 0], [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]]],
    [4, [0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]],
    [8, [0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
    [16, [0, 0, 1], [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]]],
    [32, [0, 0, -1], [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]]],
  ];
  function buf() { return { pos: [], nor: [], col: [], uv: [], idx: [] }; }
  function appendBuf(o, b) { // o += b (same layout; a buffer has uvs for all its vertices or none)
    const base = o.pos.length / 3;
    for (const k of ['pos', 'nor', 'col', 'uv']) for (let i = 0; i < b[k].length; i++) o[k].push(b[k][i]);
    for (let i = 0; i < b.idx.length; i++) o.idx.push(b.idx[i] + base);
  }
  // world-planar uv (metres / us), or p.uvFn(normal, x, y, z) -> [u, v]
  function writeBox(o, p) {
    const x = [p.x0, p.x1], y = [p.y0, p.y1], z = [p.z0, p.z1], mask = p.mask || 0, us = p.us || 2.5;
    for (const [bit, n, vs] of FACES) {
      if (mask & bit) continue;
      const c = bit === 4 && p.ct ? p.ct : p.c, base = o.pos.length / 3;
      for (const v of vs) {
        const X = x[v[0]], Y = y[v[1]], Z = z[v[2]];
        o.pos.push(X, Y, Z); o.nor.push(n[0], n[1], n[2]); o.col.push(c[0], c[1], c[2]);
        if (p.uvFn) { const t = p.uvFn(n, X, Y, Z); o.uv.push(t[0], t[1]); }
        else if (n[0]) o.uv.push(Z / us * -n[0], Y / us); else if (n[1]) o.uv.push(X / us, Z / us); else o.uv.push(X / us * n[2], Y / us);
      }
      o.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  function writeGable(o, p) { // a gable roof prism, ridge along the longer side
    const c = p.c, { x0, x1, y0, y1, z0, z1 } = p;
    const tri = (a, b2, c2) => {
      const ux = b2[0] - a[0], uy = b2[1] - a[1], uz = b2[2] - a[2], vx = c2[0] - a[0], vy = c2[1] - a[1], vz = c2[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const base = o.pos.length / 3;
      for (const v of [a, b2, c2]) { o.pos.push(v[0], v[1], v[2]); o.nor.push(nx, ny, nz); o.col.push(c[0], c[1], c[2]); o.uv.push((v[0] + v[2]) / 2.5, v[1] / 2.5); }
      o.idx.push(base, base + 1, base + 2);
    };
    const quad = (a, b2, c2, d) => { tri(a, b2, c2); tri(a, c2, d); };
    if (x1 - x0 >= z1 - z0) {
      const zm = (z0 + z1) / 2;
      quad([x0, y0, z1], [x1, y0, z1], [x1, y1, zm], [x0, y1, zm]);
      quad([x1, y0, z0], [x0, y0, z0], [x0, y1, zm], [x1, y1, zm]);
      tri([x0, y0, z0], [x0, y0, z1], [x0, y1, zm]); tri([x1, y0, z1], [x1, y0, z0], [x1, y1, zm]);
    } else {
      const xm = (x0 + x1) / 2;
      quad([x1, y0, z1], [x1, y0, z0], [xm, y1, z0], [xm, y1, z1]);
      quad([x0, y0, z0], [x0, y0, z1], [xm, y1, z1], [xm, y1, z0]);
      tri([x0, y0, z1], [x1, y0, z1], [xm, y1, z1]); tri([x1, y0, z0], [x0, y0, z0], [xm, y1, z0]);
    }
  }
  function toGeo(o) {
    const THREE = root.THREE, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(o.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(o.col, 3));
    if (o.uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(o.uv, 2));
    g.setIndex(o.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(o.idx, 1) : new THREE.Uint16BufferAttribute(o.idx, 1));
    g.computeBoundingSphere();
    return g;
  }
  // ======================================================================================================
  // exterior dressing (visual only, pure data): tinted plaster or concrete PBR walls, a window atlas (frames,
  // grills, curtains; some lit at night), floor ledges and sunshades, balconies with railings and laundry, AC
  // units, downpipes, rain streaks and grime, shopfronts (shop interiors, roller shutters, striped awnings,
  // stacked Bangla signboards), rooftop water tanks, antennas and rebar; curtain-wall glass on some tall shells.
  // It reads the finished building (never its parts, colliders or random stream) and writes into its own buckets.
  // ======================================================================================================
  const WA = { RAIL: 24, RAIL2: 25, AC: 26, SHOP: 27, LOUVRE: 30, DOOR: 31 }; // window atlas cells (8 x 4)
  function cellUV(i) { const c = i % 8, r = Math.floor(i / 8), e = 0.004; return [c / 8 + e, 1 - (r + 1) / 4 + e, (c + 1) / 8 - e, 1 - r / 4 - e]; }
  function signUV(i) { const c = i % 4, r = Math.floor(i / 4) % 16; return [c / 4 + 0.002, 1 - (r + 1) / 16 + 0.003, (c + 1) / 4 - 0.002, 1 - r / 16 - 0.003]; }
  const W1 = [1, 1, 1];
  const CURTAIN = [[0.42, 0.56, 0.64], [0.38, 0.6, 0.54], [0.6, 0.5, 0.38], [0.54, 0.57, 0.6], [0.3, 0.42, 0.6]];
  const SHUT = [[0.55, 0.55, 0.55], [0.3, 0.42, 0.6], [0.3, 0.5, 0.36], [0.62, 0.5, 0.36], [0.5, 0.46, 0.42]];
  const AWN = [[0.55, 0.08, 0.06], [0.08, 0.22, 0.5], [0.1, 0.38, 0.16], [0.7, 0.5, 0.06], [0.5, 0.2, 0.08], [0.12, 0.4, 0.42]];
  const ROT = [(x, z) => [x, z], (x, z) => [z, -x], (x, z) => [-x, -z], (x, z) => [-z, x]];
  const mix = (a, b2, t) => [a[0] + (b2[0] - a[0]) * t, a[1] + (b2[1] - a[1]) * t, a[2] + (b2[2] - a[2]) * t];
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function look(b) {
    if (b._look) return b._look;
    const R = rng(((b.seed || hashStr(String(b.id || b.kind))) ^ 0x5bd1e995) >>> 0);
    const shellish = !!b.tiers && !b.enter;
    const curtain = shellish && b.kind === 'shell' && b.N >= 12 && R() < 0.5;
    return (b._look = Object.assign({
      seed: (R() * 1e9) | 0, curtain, wall: R() < 0.3 ? 'q' : 's', fam: Math.floor(R() * 6),
      glass: CURTAIN[Math.floor(R() * CURTAIN.length)], light: R() < 0.5, rebar: shellish && !curtain && R() < 0.35,
      tanks: 1 + Math.floor(R() * 3), lit: 0.22 + R() * 0.2, fam2: Math.floor(R() * 6),
      shopSides: { f: 1, l: R() < 0.6, r: R() < 0.6, b: R() < 0.25 },
    }, b.brand ? {
      curtain: b.brand === 'hq' || b.brand === 'corp', wall: 's', light: true, rebar: false, tanks: 0,
      glass: b.brand === 'hq' ? [0.3, 0.55, 0.5] : [0.36, 0.48, 0.56], fam: b.brand === 'found' ? 5 : 0, fam2: 0, lit: 0.45,
      shopSides: { f: b.brand === 'trades' ? 'show' : 0, l: 0, r: 0, b: 0 },
    } : {}));
  }
  // a side of a tier rect (local, outer faces): origin, right-hand tangent and outward normal in world space
  function frame(b, r, side) {
    let o, t, n, u0, u1;
    if (side === 'f') { o = [0, r.z1]; t = [1, 0]; n = [0, 1]; u0 = r.x0; u1 = r.x1; }
    else if (side === 'b') { o = [0, r.z0]; t = [-1, 0]; n = [0, -1]; u0 = -r.x1; u1 = -r.x0; }
    else if (side === 'l') { o = [r.x0, 0]; t = [0, 1]; n = [-1, 0]; u0 = r.z0; u1 = r.z1; }
    else { o = [r.x1, 0]; t = [0, -1]; n = [1, 0]; u0 = -r.z1; u1 = -r.z0; }
    const w = xf(b, o[0], o[1]), rt = ROT[b.q || 0], T2 = rt(t[0], t[1]), N2 = rt(n[0], n[1]);
    return { ox: w[0], oz: w[1], tx: T2[0], tz: T2[1], nx: N2[0], nz: N2[1], u0, u1, L: u1 - u0 };
  }
  function Pt(F, u, y, d) { return [F.ox + F.tx * u + F.nx * d, y, F.oz + F.tz * u + F.nz * d]; }
  // quad a b c d counter-clockwise seen from the front; uv [u0, v0, u1, v1]
  function quad(o, a, b2, c2, d2, c, uv) {
    const ux = b2[0] - a[0], uy = b2[1] - a[1], uz = b2[2] - a[2], vx = c2[0] - a[0], vy = c2[1] - a[1], vz = c2[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const base = o.pos.length / 3, U = [uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]], V = [a, b2, c2, d2];
    for (let i = 0; i < 4; i++) { const v = V[i]; o.pos.push(v[0], v[1], v[2]); o.nor.push(nx, ny, nz); o.col.push(c[0], c[1], c[2]); o.uv.push(U[2 * i], U[2 * i + 1]); }
    o.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const pl = (u0, v0, u1, v1, s) => { s = s || 2.5; return [u0 / s, v0 / s, u1 / s, v1 / s]; };
  function fq(o, F, u0, y0, u1, y1, d, c, uv) { quad(o, Pt(F, u0, y0, d), Pt(F, u1, y0, d), Pt(F, u1, y1, d), Pt(F, u0, y1, d), c, uv || pl(u0, y0, u1, y1)); }
  // a box standing out of a side (d0..d1 metres out); faces: 1 front, 2 top, 4 bottom, 8 ends, 16 back
  function fbox(o, F, u0, u1, y0, y1, d0, d1, c, faces, uv) {
    if (faces & 1) fq(o, F, u0, y0, u1, y1, d1, c, uv);
    if (faces & 2) quad(o, Pt(F, u0, y1, d1), Pt(F, u1, y1, d1), Pt(F, u1, y1, d0), Pt(F, u0, y1, d0), c, uv || pl(u0, d0, u1, d1));
    if (faces & 4) quad(o, Pt(F, u0, y0, d0), Pt(F, u1, y0, d0), Pt(F, u1, y0, d1), Pt(F, u0, y0, d1), c, uv || pl(u0, d0, u1, d1));
    if (faces & 8) {
      quad(o, Pt(F, u1, y0, d1), Pt(F, u1, y0, d0), Pt(F, u1, y1, d0), Pt(F, u1, y1, d1), c, uv || pl(d0, y0, d1, y1));
      quad(o, Pt(F, u0, y0, d0), Pt(F, u0, y0, d1), Pt(F, u0, y1, d1), Pt(F, u0, y1, d0), c, uv || pl(d0, y0, d1, y1));
    }
    if (faces & 16) quad(o, Pt(F, u1, y0, d0), Pt(F, u0, y0, d0), Pt(F, u0, y1, d0), Pt(F, u1, y1, d0), c, uv || pl(u0, y0, u1, y1));
  }
  function wbox(o, x0, y0, z0, x1, y1, z1, c, mask) { writeBox(o, { x0, y0, z0, x1, y1, z1, c, mask: mask || 0 }); }
  function cyl(o, x, y0, z, r, h, seg, c) {
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      const p0 = [x + Math.cos(a0) * r, z + Math.sin(a0) * r], p1 = [x + Math.cos(a1) * r, z + Math.sin(a1) * r];
      quad(o, [p1[0], y0, p1[1]], [p0[0], y0, p0[1]], [p0[0], y0 + h, p0[1]], [p1[0], y0 + h, p1[1]], c, [i / seg, 0, (i + 1) / seg, 1]);
      const base = o.pos.length / 3, top = y0 + h;
      for (const v of [[x, top + 0.12, z], [p1[0], top, p1[1]], [p0[0], top, p0[1]]]) { o.pos.push(v[0], v[1], v[2]); o.nor.push(0, 1, 0); o.col.push(c[0], c[1], c[2]); o.uv.push(0, 0); }
      o.idx.push(base, base + 1, base + 2);
    }
  }
  function dbufs() { return { s: buf(), q: buf(), w: buf(), x: buf(), n: buf(), k: buf(), c: buf(), h: buf() }; }
  function shops(D, F, R, y, a0, a1, wall, trim) {
    const n = Math.max(1, Math.floor((a1 - a0) / 4.6)), bw = (a1 - a0) / n;
    for (let i = 0; i < n; i++) {
      const u0 = a0 + i * bw + 0.35, u1 = a0 + (i + 1) * bw - 0.35;
      fbox(D.s, F, u0 - 0.35, u0, y - SL, y + 3.05, 0, 0.12, trim, 1 | 8);                          // pillar faces
      fq(D.w, F, u0, y, u1, y + 2.75, 0.03, W1, cellUV(WA.SHOP + Math.floor(R() * 3)));              // the shop inside
      const st = R(), sc = SHUT[Math.floor(R() * SHUT.length)];
      if (st < 0.28) fq(D.h, F, u0, y, u1, y + 2.75, 0.08, sc, pl(u0, y, u1, y + 2.75, 2));            // shut
      else if (st < 0.45) { const yb = y + 1.4 + R() * 0.9; fq(D.h, F, u0, yb, u1, y + 2.75, 0.08, sc, pl(u0, yb, u1, y + 2.75, 2)); }
      fbox(D.x, F, u0 - 0.05, u1 + 0.05, y + 2.75, y + 3.02, 0, 0.32, sc.map(v => v * 0.6), 1 | 2 | 4 | 8); // shutter drum
      if (R() < 0.65) { // striped awning
        const c1 = AWN[Math.floor(R() * AWN.length)], c2 = [0.62, 0.6, 0.55], ns = Math.max(2, Math.round((u1 - u0) / 0.55)), sw = (u1 - u0 + 0.3) / ns;
        for (let s = 0; s < ns; s++) {
          const a = u0 - 0.15 + s * sw, b2 = a + sw, c = s % 2 ? c2 : c1;
          const A = Pt(F, a, y + 2.5, 1.35), B2 = Pt(F, b2, y + 2.5, 1.35), C2 = Pt(F, b2, y + 3.0, 0.32), D2 = Pt(F, a, y + 3.0, 0.32);
          quad(D.x, A, B2, C2, D2, c, [0, 0, 1, 1]); quad(D.x, D2, C2, B2, A, c.map(v => v * 0.7), [0, 0, 1, 1]);
        }
        fbox(D.x, F, u0 - 0.15, u1 + 0.15, y + 2.3, y + 2.5, 1.33, 1.37, c1, 1 | 16);
      }
      const h = Math.min(0.95, (u1 - u0) / 4.2);                                                    // name board
      fbox(D.x, F, u0 - 0.15, u1 + 0.15, y + 3.05, y + 3.15 + h, 0, 0.16, [0.08, 0.08, 0.08], 2 | 4 | 8);
      fq(D.n, F, u0 - 0.15, y + 3.05, u1 + 0.15, y + 3.15 + h, 0.17, W1, signUV(Math.floor(R() * 64)));
    }
    for (let k = 1; k <= 2; k++) for (let i = 0; i < n; i++) { // stacked boards on the floors above (Chattogram style)
      if (R() > (k === 1 ? 0.6 : 0.3)) continue;
      const w = bw * (0.6 + R() * 0.4), u0 = a0 + i * bw + (bw - w) * R(), yb = y + k * FH + 0.75 + R() * 0.6, h = Math.min(1.4, w / 4);
      fbox(D.x, F, u0, u0 + w, yb - 0.05, yb + h + 0.05, 0, 0.24, [0.1, 0.1, 0.1], 2 | 4 | 8);
      fq(D.n, F, u0, yb - 0.05, u0 + w, yb + h + 0.05, 0.25, W1, signUV(Math.floor(R() * 64)));
    }
  }
  function showroom(D, F, y, a0, a1) { // Mustafa Trades: a full glass showroom, emerald frame, gold band
    fq(D.c, F, a0 + 0.3, y, a1 - 0.3, y + 3.0, 0.05, [0.45, 0.5, 0.48], [0, 0.05, (a1 - a0) / 6, 0.2]);
    fq(D.w, F, a0 + 0.3, y, a1 - 0.3, y + 2.75, 0.02, W1, cellUV(WA.SHOP + 1));
    for (let u = a0; u <= a1 + 0.01; u += (a1 - a0) / Math.max(1, Math.round((a1 - a0) / 4))) fbox(D.s, F, u - 0.15, u + 0.15, y - SL, y + 3.05, 0, 0.2, BRAND_C, 1 | 8);
    fbox(D.s, F, a0 - 0.2, a1 + 0.2, y + 3.0, y + 3.3, 0, 0.35, BRAND_C, 15);
    fbox(D.s, F, a0 - 0.2, a1 + 0.2, y + 3.3, y + 3.38, 0, 0.36, GOLD, 1 | 2 | 8);
  }
  // crown, mast, portico, planters, flagpole (all visual)
  function brandDress(b, D, tr, topY, trim) {
    const F = frame(b, tr, 'f'), m = (F.u0 + F.u1) / 2, y0 = b.tiers[0].y0;
    if (b.brand === 'hq') { // a glass crown two storeys high, gold bands and a mast
      const ins = { x0: tr.x0 + 1.5, z0: tr.z0 + 1.5, x1: tr.x1 - 1.5, z1: tr.z1 - 1.5 }, yb = topY + PAR, yt = yb + 2 * FH;
      for (const sd of ['f', 'b', 'l', 'r']) {
        const G = frame(b, ins, sd);
        fq(D.c, G, G.u0, yb, G.u1, yt, 0, [0.3, 0.55, 0.5], [G.u0 / 6, 0, G.u1 / 6, 2 / 4]);
        fbox(D.s, G, G.u0 - 0.1, G.u1 + 0.1, yt, yt + 0.5, -0.1, 0.25, GOLD, 1 | 2 | 4 | 8);
        fbox(D.s, G, G.u0 - 0.1, G.u1 + 0.1, yb - 0.1, yb + 0.25, -0.1, 0.2, GOLD, 1 | 2 | 4 | 8);
      }
      const [cx, cz] = xf(b, (ins.x0 + ins.x1) / 2, (ins.z0 + ins.z1) / 2);
      wbox(D.s, Math.min(...[xf(b, ins.x0, ins.z0)[0], xf(b, ins.x1, ins.z1)[0]]), yt, Math.min(xf(b, ins.x0, ins.z0)[1], xf(b, ins.x1, ins.z1)[1]),
        Math.max(xf(b, ins.x0, ins.z0)[0], xf(b, ins.x1, ins.z1)[0]), yt + 0.1, Math.max(xf(b, ins.x0, ins.z0)[1], xf(b, ins.x1, ins.z1)[1]), [0.2, 0.2, 0.2], 8);
      wbox(D.s, cx - 0.35, yt, cz - 0.35, cx + 0.35, yt + 18, cz + 0.35, [0.55, 0.56, 0.58], 8);
      wbox(D.s, cx - 0.12, yt + 18, cz - 0.12, cx + 0.12, yt + 24, cz + 0.12, GOLD, 8);
    }
    if (b.brand === 'found') { // a portico of columns, a pediment slab, planters with shrubs, a flagpole
      fbox(D.s, F, m - 6, m + 6, y0 + 3.6, y0 + 4.1, 0, 3.4, [0.55, 0.53, 0.48], 15);
      fbox(D.s, F, m - 6.05, m + 6.05, y0 + 4.1, y0 + 4.2, 0, 3.45, GOLD, 1 | 2 | 8);
      for (let i = 0; i < 4; i++) { const u = m - 5.2 + i * 3.47; fbox(D.s, F, u - 0.25, u + 0.25, y0 - SL, y0 + 3.6, 2.7, 3.2, [0.58, 0.56, 0.52], 1 | 8 | 16); }
      for (const u of [m - 8.5, m + 7.5]) { fbox(D.x, F, u, u + 1, y0 - SL, y0 + 0.6, 0.6, 2.6, [0.4, 0.38, 0.34], 1 | 2 | 8); fbox(D.x, F, u + 0.1, u + 0.9, y0 + 0.6, y0 + 1.3, 0.7, 2.5, [0.1, 0.3, 0.08], 1 | 2 | 8); }
      fbox(D.x, F, F.u1 - 3, F.u1 - 2.9, y0 - SL, y0 + 10, 4, 4.1, [0.7, 0.7, 0.7], 1 | 8 | 16);
      fq(D.x, F, F.u1 - 2.9, y0 + 8.3, F.u1 - 1.1, y0 + 9.5, 4.05, BRAND_C, [0, 0, 1, 1]);
      quad(D.x, Pt(F, F.u1 - 1.1, y0 + 8.3, 4.05), Pt(F, F.u1 - 2.9, y0 + 8.3, 4.05), Pt(F, F.u1 - 2.9, y0 + 9.5, 4.05), Pt(F, F.u1 - 1.1, y0 + 9.5, 4.05), BRAND_C, [0, 0, 1, 1]);
    }
    if (b.brand === 'corp') fbox(D.s, F, F.u0, F.u1, topY + PAR, topY + PAR + 0.6, -0.1, 0.3, GOLD, 1 | 2 | 8); // gold crown band
  }
  // brand boards (runtime meshes): rooftop signs, entrance sign, plaque; world placement, pure
  function brandBoards(b) {
    const out = [], tr = b.tiers[b.tiers.length - 1], topY = tr.y0 + tr.N * FH, y0 = b.tiers[0].y0;
    const place = (G, u, y, d, w, h, kind) => { const p = Pt(G, u, y, d); out.push({ x: p[0], y, z: p[2], yaw: Math.atan2(G.nx, G.nz), w, h, kind }); };
    if (b.brand === 'hq') {
      const ins = { x0: tr.x0 + 1.5, z0: tr.z0 + 1.5, x1: tr.x1 - 1.5, z1: tr.z1 - 1.5 };
      for (const sd of ['f', 'b', 'l', 'r']) { const G = frame(b, ins, sd), w = G.L * 0.86; place(G, (G.u0 + G.u1) / 2, topY + PAR + FH, 0.06, w, Math.min(2 * FH - 0.8, w / 4), 'roof'); }
    } else {
      const G = frame(b, tr, 'f'), w = Math.min(G.L * 0.7, 26);
      place(G, (G.u0 + G.u1) / 2, topY + PAR + w / 8 + 0.4, 0.2, w, w / 4, 'roof');
    }
    const F0 = frame(b, b.tiers[0], 'f'), m = (F0.u0 + F0.u1) / 2;
    const ent = b.brand === 'found' ? [y0 + 4.75, 3.5, 10] : b.brand === 'trades' ? [y0 + 3.95, 0.4, Math.min(16, F0.L * 0.6)] : [y0 + 3.95, 0.3, 9];
    place(F0, m, ent[0], ent[1], ent[2], ent[2] / 4 * (b.brand === 'found' ? 0.9 : 1), 'door');
    place(F0, m + (b.brand === 'found' ? 6.6 : 5.6), y0 + 1.55, 0.1, 0.8, 0.6, 'plaque');
    return out;
  }
  function dress(b, D) {
    if (!b.st || !(b.tiers || b.enter) || !b.N) return;
    const Lk = look(b), R = rng(Lk.seed), st = b.st, wall = st.wall, shell = !b.enter;
    const trim = Lk.light ? mix(wall, [0.52, 0.51, 0.48], 0.65) : wall.map(v => v * 0.62);
    const tiers = b.tiers || [{ x0: -T, z0: -T, x1: b.W + T, z1: b.D + T, y0: b.y0, N: b.N }];
    const mod = st.mod, win = Math.min(st.win, mod - 0.5);
    const frameC = mix(W1, wall, 0.3);
    tiers.forEach((tr, ti) => {
      const topY = tr.y0 + tr.N * FH, last = ti === tiers.length - 1;
      for (const side of ['f', 'b', 'l', 'r']) {
        const F = frame(b, tr, side), lr = side === 'l' || side === 'r';
        const a0 = F.u0 + (lr ? T : 0), a1 = F.u1 - (lr ? T : 0), Lw = a1 - a0;         // the facade's window layout
        const nWin = Math.max(1, Math.floor((Lw - 1.2) / mod)), start = a0 + (Lw - nWin * mod) / 2;
        const city = String(b.group || '').indexOf('city') === 0;
        const shopSide = shell && ti === 0 && Lw > 12 && (city ? Lk.shopSides[side] : side === 'f' && b.shops);
        fbox(D.s, F, F.u0 - 0.1, F.u1 + 0.1, topY + PAR - 0.12, topY + PAR + 0.06, -0.05, 0.16, trim, 1 | 2 | 4 | 8); // coping
        // rain streaks under the parapet and some ledges, grime at the foot
        const ua = F.u0 / 5, ub = F.u1 / 5;
        fq(D.k, F, F.u0, topY + PAR - 6 - R() * 7, F.u1, topY + PAR - 0.12, 0.02, W1, [ua, 0.5, ub, 1]);
        if (ti === 0) fq(D.k, F, F.u0, tr.y0 - SL - 0.3, F.u1, tr.y0 + 1.2 + R(), 0.02, W1, [ua + 0.37, 0, ub + 0.37, 0.5]);
        if (lr && R() < 0.6) fbox(D.x, F, F.u1 - 0.55, F.u1 - 0.42, (b.ground || tr.y0) - 0.5, topY + PAR, 0, 0.13, [0.36, 0.36, 0.34], 1 | 8); // downpipe
        if (shell && Lk.curtain) { // curtain wall: one glass sheet per side (mullions and spandrels in the texture), corner fins
          const yb = ti === 0 ? tr.y0 + FH - SL + 0.06 : tr.y0, g0 = F.u0 + 0.4, g1 = F.u1 - 0.4;
          fq(D.c, F, g0, yb, g1, topY, 0.05, Lk.glass, [g0 / 6, (yb - tr.y0) / (4 * FH), g1 / 6, (topY - tr.y0) / (4 * FH)]);
          fbox(D.s, F, F.u0 - 0.02, F.u0 + 0.4, yb - 0.1, topY + PAR, 0, 0.3, trim, 1 | 8);
          fbox(D.s, F, F.u1 - 0.4, F.u1 + 0.02, yb - 0.1, topY + PAR, 0, 0.3, trim, 1 | 8);
          for (let u = g0 + 6; u < g1 - 3; u += 6) fbox(D.x, F, u - 0.06, u + 0.06, yb, topY, 0.05, 0.4, [0.3, 0.32, 0.34], 1 | 8);
          if (ti === 0) {
            if (shopSide) shops(D, F, R, tr.y0, a0, a1, wall, trim);
            else {
              fq(D.c, F, F.u0 + 0.6, tr.y0, F.u1 - 0.6, tr.y0 + FH - SL - 0.15, 0.03, Lk.glass.map(v => v * 0.7), [0, 0.05, F.L / 6, 0.2]);
              if (side === 'f') { const m = (a0 + a1) / 2; fbox(D.s, F, m - 5, m + 5, tr.y0 + 3.0, tr.y0 + 3.25, 0, 2.6, b.brand ? BRAND_C : trim, 15); if (b.brand) fbox(D.s, F, m - 5.02, m + 5.02, tr.y0 + 3.25, tr.y0 + 3.33, 0, 2.62, GOLD, 15); }
            }
          }
          if (ti === 0) fbox(D.s, F, F.u0, F.u1, yb - 0.25, yb, 0, 0.2, trim, 1 | 2 | 4 | 8);
          continue;
        }
        const balc = new Set();
        if (shell && side !== 'b' && R() < 0.75) { const nb = 1 + Math.floor(R() * Math.min(3, nWin / 3)); for (let i = 0; i < nb; i++) balc.add(Math.floor(R() * nWin)); }
        for (let k = 0; k < tr.N; k++) {
          const yk = tr.y0 + k * FH;
          if (k > 0) fbox(D.s, F, F.u0 - 0.06, F.u1 + 0.06, yk - SL - 0.1, yk - SL + 0.08, 0, 0.15, trim, 1 | 2 | 4 | 8); // floor ledge
          if (k > 0 && R() < 0.18) fq(D.k, F, F.u0, yk - SL - 2.5 - R() * 3, F.u1, yk - SL - 0.1, 0.02, W1, [ua + 0.5, 0.5, ub + 0.5, 0.85]);
          if (ti === 0 && k === 0 && shopSide === 'show') { showroom(D, F, tr.y0, a0, a1); continue; }
          if (ti === 0 && k === 0 && shopSide) { shops(D, F, R, tr.y0, a0, a1, wall, trim); continue; }
          for (let w = 0; w < nWin; w++) {
            const e = start + w * mod + (mod - win) / 2;
            if (!shell) { // towers have real windows: sills, sunshades, AC units under some sills
              if (k > 0) {
                fbox(D.x, F, e - 0.08, e + win + 0.08, yk + 0.8, yk + 0.9, 0, 0.12, trim, 1 | 2);
                fbox(D.x, F, e - 0.22, e + win + 0.22, yk + 2.92, yk + 3.0, 0, 0.5, trim, 1 | 2 | 4 | 8);
              }
              if (k > 0 && R() < 0.1) { fbox(D.x, F, e + 0.15, e + 1.0, yk + 0.15, yk + 0.7, 0, 0.32, [0.62, 0.62, 0.6], 2 | 4 | 8); fq(D.w, F, e + 0.15, yk + 0.15, e + 1.0, yk + 0.7, 0.32, W1, cellUV(WA.AC)); }
              continue;
            }
            const v = R(), cell = (R() < 0.2 ? Lk.fam2 : Lk.fam) * 4 + (v < Lk.lit * 0.5 ? 0 : v < Lk.lit ? 1 : v < 0.75 ? 2 : 3);
            if (ti === 0 && k === 0 && side === 'f' && w === Math.floor(nWin / 2)) { // entrance
              fq(D.w, F, e, yk, e + win, yk + 2.5, 0.03, W1, cellUV(WA.DOOR));
              fbox(D.s, F, e - 0.6, e + win + 0.6, yk + 2.55, yk + 2.75, 0, 1.4, trim, 15);
              continue;
            }
            const isB = k > 0 && balc.has(w);
            if (isB) {
              const u0 = e - 0.4, u1 = e + win + 0.4;
              fq(D.w, F, e, yk + 0.05, e + win, yk + 2.8, 0.03, frameC, cellUV(cell));
              fbox(D.s, F, u0, u1, yk - 0.06, yk + 0.12, 0, 1.15, trim, 15);
              const rc = cellUV(R() < 0.65 ? WA.RAIL : WA.RAIL2);
              fq(D.w, F, u0, yk + 0.12, u1, yk + 1.1, 1.13, W1, rc);
              quad(D.w, Pt(F, u1, yk + 0.12, 1.13), Pt(F, u1, yk + 0.12, 0.02), Pt(F, u1, yk + 1.1, 0.02), Pt(F, u1, yk + 1.1, 1.13), W1, cellUV(WA.RAIL2));
              quad(D.w, Pt(F, u0, yk + 0.12, 0.02), Pt(F, u0, yk + 0.12, 1.13), Pt(F, u0, yk + 1.1, 1.13), Pt(F, u0, yk + 1.1, 0.02), W1, cellUV(WA.RAIL2));
              continue;
            }
            fq(D.w, F, e, yk + 0.85, e + win, yk + 2.8, 0.03, frameC, cellUV(cell));
            fbox(D.x, F, e - 0.08, e + win + 0.08, yk + 0.76, yk + 0.85, 0, 0.1, trim, 1 | 2);          // sill
            fbox(D.x, F, e - 0.22, e + win + 0.22, yk + 2.86, yk + 2.96, 0, 0.5, trim, 1 | 2 | 4 | 8); // sunshade
            if (R() < 0.1) { fbox(D.x, F, e + 0.15, e + 1.0, yk + 0.15, yk + 0.7, 0, 0.32, [0.62, 0.62, 0.6], 2 | 4 | 8); fq(D.w, F, e + 0.15, yk + 0.15, e + 1.0, yk + 0.7, 0.32, W1, cellUV(WA.AC)); }
          }
        }
      }
      if (last && b.brand) brandDress(b, D, tr, topY, trim);
      if (!last || b.helipad) return;
      // roof: black water tanks on stands, an antenna, rebar left for the next floor
      const ry = topY, at = (lx, lz) => xf(b, lx, lz);
      for (let i = 0; i < Lk.tanks; i++) {
        const [x, z] = at(tr.x0 + 1.6 + i * 2.1, tr.z1 - 1.8);
        wbox(D.x, x - 0.75, ry, z - 0.75, x + 0.75, ry + 0.6, z + 0.75, [0.3, 0.3, 0.29], 8);
        cyl(D.x, x, ry + 0.6, z, 0.68, 1.5, 10, [0.035, 0.035, 0.04]);
      }
      if (R() < 0.7) {
        const [x, z] = at(tr.x1 - 2, tr.z0 + 2), h = 5 + R() * 6;
        wbox(D.x, x - 0.04, ry, z - 0.04, x + 0.04, ry + h, z + 0.04, [0.2, 0.2, 0.2], 8);
        for (let j = 0; j < 3; j++) wbox(D.x, x - 0.6, ry + h - 0.5 - j * 0.7, z - 0.02, x + 0.6, ry + h - 0.47 - j * 0.7, z + 0.02, [0.25, 0.25, 0.25], 8);
      }
      if (Lk.rebar) {
        const pts = [];
        for (let x = tr.x0 + 0.4; x <= tr.x1 - 0.3; x += 4.5) pts.push([x, tr.z0 + 0.4], [x, tr.z1 - 0.4]);
        for (let z = tr.z0 + 4.9; z <= tr.z1 - 4; z += 4.5) pts.push([tr.x0 + 0.4, z], [tr.x1 - 0.4, z]);
        for (const p of pts) {
          const [x, z] = at(p[0], p[1]);
          wbox(D.x, x - 0.18, ry, z - 0.18, x + 0.18, ry + 0.45 + PAR, z + 0.18, wall, 8);
          for (const [dx, dz] of [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]]) wbox(D.x, x + dx - 0.015, ry + 0.45 + PAR, z + dz - 0.015, x + dx + 0.015, ry + 1.6 + PAR, z + dz + 0.015, [0.22, 0.11, 0.06], 8 | 4);
        }
      }
    });
  }
  // part -> bucket (the dressing replaces shell panes and the old shopfront boxes; walls take the building's set)
  function partBuf(b, p, bs, ib) {
    if (p.role === 'pane' || p.role === 'shop') return null;
    if (p.int) return ib;
    if (p.role === 'wall') { p.us = 4; if (look(b).wall === 'q') return bs.q; }
    return bs[p.m] || bs.s;
  }
  // far LOD: one textured box per tier (the facade atlas, or curtain glass), the plinth; simple buildings' big parts
  const ROOF_UV = [0.5, 1 - 3 / 1024];
  function farUV(y0, su, sv) {
    return (n, x, y, z) => (n[1] ? ROOF_UV : [(n[0] ? -z * n[0] : x * n[2]) / su, (y - y0) / sv]);
  }
  function farParts(b, o, oc) {
    if (b.kind !== 'tower' && b.kind !== 'shell') {
      for (const p of b.parts) {
        if (p.gable) { writeGable(o, p); continue; }
        if (p.m !== 'g' && p.role !== 'pane' && (p.x1 - p.x0) * (p.y1 - p.y0) * (p.z1 - p.z0) > 1.5) writeBox(o, p);
      }
      return;
    }
    const st = b.st || {}, wall = st.wall || C.white, Lk = look(b);
    const tiers = b.tiers || [{ x0: -T, z0: -T, x1: b.W + T, z1: b.D + T, y0: b.y0, N: b.N }];
    tiers.forEach((t, i) => {
      const [ax, az] = xf(b, t.x0, t.z0), [bx, bz] = xf(b, t.x1, t.z1);
      const x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), z0 = Math.min(az, bz), z1 = Math.max(az, bz), top = t.y0 + t.N * FH;
      if (i === 0) writeBox(o, { x0, y0: b.ground - 0.5, z0, x1, y1: t.y0, z1, c: C.plinth, mask: 12, uvFn: () => ROOF_UV });
      const glass = Lk.curtain && oc;
      writeBox(glass ? oc : o, { x0, y0: t.y0, z0, x1, y1: top + PAR, z1, c: glass ? Lk.glass : wall, ct: C.roof, mask: 8, uvFn: glass ? farUV(t.y0, 6, 4 * FH) : farUV(t.y0, 24, 8 * FH) });
    });
  }

  // the buckets of one group: near (walls s/q, glass d/g, windows w, signs n, curtain c), deco (x, streaks k,
  // shutters h; close by only, none at gfx 0) and far (facade atlas f, curtain glass fc)
  const DECO = { x: 1, k: 1, h: 1 };
  function groupBufs(g, gfx, withInt) {
    const city = g.id.indexOf('city') === 0, bs = Object.assign({ d: buf(), g: buf() }, dbufs()), fb = buf(), fc = buf(), ints = [];
    for (const b of g.list) {
      const ib = buf();
      for (const p of b.parts) { const o = partBuf(b, p, bs, ib); if (!o) continue; if (p.gable) writeGable(o, p); else writeBox(o, p); }
      dress(b, bs);
      if (city) farParts(b, fb, fc);
      ints.push({ b, ib });
    }
    if (!gfx) for (const k of Object.keys(DECO)) bs[k] = buf();
    return { bs, fb, fc, ints, city };
  }
  // triangles per group and material (pure: tests and budgets)
  function groupStats(pl, gfx) {
    const out = [];
    gfx = gfx == null ? 2 : gfx;
    for (const g of Object.values(pl.groups)) {
      const { bs, fb, fc, ints, city } = groupBufs(g, gfx);
      const near = {};
      for (const k of Object.keys(bs)) near[k] = bs[k].idx.length / 3;
      out.push({ id: g.id, x: g.x, z: g.z, r: g.r, city, near, deco: DECO, far: (fb.idx.length + fc.idx.length) / 3, farN: (fb.idx.length ? 1 : 0) + (fc.idx.length ? 1 : 0), inside: Math.max(0, ...ints.map(e => e.ib.idx.length / 3)) });
    }
    return out;
  }

  let S = null; // the running state
  const NEARD = [120, 220, 320, 420];   // full detail within (m), city blocks
  const VIEWD = [700, 950, 1300, 1700]; // nothing beyond
  const INSIDE_D = [40, 70, 110, 150];   // interior detail (stairs, desks, lamps) within
  const DECOD = [0, 120, 180, 240];      // balconies' rails, sunshades, AC units, awnings, streaks, tanks within
  // ---------- textures (canvas) and materials ----------
  function cv2(w, h) { const c = root.document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function ctex(c, srgb, wrap) {
    const THREE = root.THREE, t = new THREE.CanvasTexture(c);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4;
    t.wrapS = t.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    return t;
  }
  const FAMS = [ // window families: frame, grill, panes
    { fr: '#d6d4cc', gr: null, pn: 2 }, { fr: '#3f6a48', gr: '#2c4f36', pn: 2 }, { fr: '#3e6189', gr: null, pn: 3 },
    { fr: '#6b4a2e', gr: '#2b2420', pn: 2, dia: 1 }, { fr: '#8c9298', gr: null, pn: 3, tint: 1 }, { fr: '#cfc6b0', gr: '#353535', pn: 2 },
  ];
  const CURT = ['#b8423a', '#d9b45a', '#5a7fb0', '#7aa36b', '#c77aa8', '#e0d6c0', '#8c5a9e', '#d07a3a'];
  const GLOW = ['#ffd79a', '#ffe4b8', '#f2f4ff', '#ffc070'];
  function drawWindows(lit) { // 8 x 4 cells of 128 px, see WA
    const S = 128, cv = cv2(S * 8, S * 4), x = cv.getContext('2d'), R = rng(91);
    x.fillStyle = lit ? '#000' : '#6c6a64'; x.fillRect(0, 0, cv.width, cv.height);
    for (let i = 0; i < 24; i++) {
      const f = FAMS[i >> 2], v = i & 3, cx = (i % 8) * S, cy = Math.floor(i / 8) * S, on = v < 2;
      if (lit) {
        if (on) {
          const g = x.createLinearGradient(0, cy, 0, cy + S); g.addColorStop(0, GLOW[(i + v) % 4]); g.addColorStop(1, '#a8702c');
          x.fillStyle = g; x.fillRect(cx + 16, cy + 14, S - 32, S - 26);
          x.fillStyle = 'rgba(0,0,0,0.45)'; x.fillRect(v ? cx + 16 : cx + S - 50, cy + 14, 34, S - 26); // curtain
          if (f.gr) { x.fillStyle = 'rgba(0,0,0,0.7)'; for (let gx = cx + 20; gx < cx + S - 16; gx += 12) x.fillRect(gx, cy + 14, 3, S - 26); }
        }
        continue;
      }
      // reveal (recess shadow), frame, glass, curtains, grill, sill
      x.fillStyle = '#4c4842'; x.fillRect(cx, cy, S, S);
      x.fillStyle = '#2e2b27'; x.fillRect(cx, cy, S, 12); x.fillRect(cx, cy, 8, S);
      x.fillStyle = '#8a857a'; x.fillRect(cx + S - 6, cy + 10, 6, S - 10);
      x.fillStyle = f.fr; x.fillRect(cx + 9, cy + 12, S - 18, S - 22);
      const m = 15, pw = (S - 2 * m) / f.pn;
      for (let p = 0; p < f.pn; p++) {
        const px = cx + m + p * pw + 2, py = cy + 18, w = pw - 4, h = S - 36;
        const g = x.createLinearGradient(px, py, px + w * 0.6, py + h);
        if (f.tint) { g.addColorStop(0, '#6f8a96'); g.addColorStop(0.5, '#2d4450'); g.addColorStop(1, '#22323a'); }
        else { g.addColorStop(0, '#8d9aa2'); g.addColorStop(0.4, '#3a464c'); g.addColorStop(1, '#1d2428'); }
        x.fillStyle = g; x.fillRect(px, py, w, h);
        x.fillStyle = 'rgba(255,255,255,0.12)'; x.beginPath(); x.moveTo(px, py + h * 0.6); x.lineTo(px + w * 0.7, py); x.lineTo(px + w, py); x.lineTo(px, py + h * 0.95); x.fill();
      }
      if (v < 3 && !f.tint) { // curtains
        x.fillStyle = CURT[(i * 5 + v * 3) % CURT.length]; x.globalAlpha = 0.55;
        const cw = S * (0.2 + R() * 0.3); x.fillRect(v === 1 ? cx + m : cx + S - m - cw, cy + 18, cw, S - 36);
        x.globalAlpha = 1;
      }
      if (f.gr) {
        x.strokeStyle = f.gr; x.lineWidth = 3;
        for (let gx = cx + 18; gx < cx + S - 12; gx += 11) { x.beginPath(); x.moveTo(gx, cy + 14); x.lineTo(gx, cy + S - 12); x.stroke(); }
        for (const gy of [cy + 40, cy + S - 40]) { x.beginPath(); x.moveTo(cx + 12, gy); x.lineTo(cx + S - 12, gy); x.stroke(); }
        if (f.dia) for (let gx = cx + 16; gx < cx + S - 30; gx += 24) { x.beginPath(); x.moveTo(gx, cy + S / 2); x.lineTo(gx + 12, cy + S / 2 - 14); x.lineTo(gx + 24, cy + S / 2); x.lineTo(gx + 12, cy + S / 2 + 14); x.closePath(); x.stroke(); }
      }
      x.fillStyle = '#b9b4a8'; x.fillRect(cx, cy + S - 10, S, 10); x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(cx, cy + S - 12, S, 2);
    }
    const at = (i) => [(i % 8) * S, Math.floor(i / 8) * S];
    for (const [ci, laundry] of [[WA.RAIL, 1], [WA.RAIL2, 0]]) { // railings: transparent between the bars
      const [cx, cy] = at(ci);
      x.clearRect(cx, cy, S, S);
      if (lit) continue;
      x.fillStyle = '#2b2d2a'; x.fillRect(cx, cy + 2, S, 9); x.fillRect(cx, cy + S - 8, S, 8); x.fillRect(cx, cy + S / 2, S, 4);
      for (let gx = cx + 3; gx < cx + S; gx += 10) x.fillRect(gx, cy + 2, 3, S - 4);
      if (laundry) for (let k = 0; k < 5; k++) {
        const w = 14 + R() * 18, lx = cx + 4 + k * 25, h = 30 + R() * 70;
        x.fillStyle = ['#c0392b', '#2e6fb5', '#e6c229', '#3a9a5b', '#eeeeee', '#c45aa0', '#e67e22'][Math.floor(R() * 7)];
        x.fillRect(lx, cy + 6, w, h); x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(lx, cy + 6 + h * 0.6, w, 3);
      }
    }
    { const [cx, cy] = at(WA.AC); // AC front
      x.fillStyle = lit ? '#000' : '#d2cfc6'; x.fillRect(cx, cy, S, S);
      if (!lit) { x.fillStyle = '#3c3c3c'; x.beginPath(); x.arc(cx + S * 0.38, cy + S / 2, S * 0.34, 0, 7); x.fill(); x.strokeStyle = '#a8a59c'; x.lineWidth = 3; for (let r = 8; r < S * 0.34; r += 8) { x.beginPath(); x.arc(cx + S * 0.38, cy + S / 2, r, 0, 7); x.stroke(); } x.fillStyle = 'rgba(90,60,30,0.35)'; x.fillRect(cx, cy + S - 18, S, 18); } }
    for (let j = 0; j < 3; j++) { // shop interiors: a dim room, shelves of goods, hanging packets, a counter, a tube light
      const [cx, cy] = at(WA.SHOP + j);
      const g = x.createLinearGradient(0, cy, 0, cy + S); g.addColorStop(0, lit ? '#6a5030' : '#2c2620'); g.addColorStop(1, lit ? '#3a2a18' : '#15120f');
      x.fillStyle = g; x.fillRect(cx, cy, S, S);
      for (let r = 0; r < 4; r++) {
        const sy = cy + 22 + r * 22;
        x.fillStyle = lit ? '#2a1e12' : '#3a3028'; x.fillRect(cx + 4, sy + 16, S - 8, 3);
        for (let gx = cx + 6; gx < cx + S - 8;) {
          const w = 3 + R() * 8, h = 6 + R() * 10;
          x.fillStyle = CURT[Math.floor(R() * CURT.length)]; x.globalAlpha = lit ? 0.75 : 0.45 + R() * 0.25;
          x.fillRect(gx, sy + 16 - h, w, h); gx += w + 1 + R() * 2;
        }
        x.globalAlpha = 1;
      }
      if (j !== 1) for (let k = 0; k < 9; k++) { x.fillStyle = CURT[(k * 3 + j) % CURT.length]; x.globalAlpha = lit ? 0.8 : 0.6; x.fillRect(cx + 8 + k * 13, cy + 10, 8, 12 + (k % 3) * 4); }
      x.globalAlpha = 1;
      x.fillStyle = lit ? '#4a3320' : '#4f3a26'; x.fillRect(cx + (j === 2 ? 50 : 8), cy + S - 34, 70, 34);   // counter
      x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(cx + (j === 2 ? 50 : 8), cy + S - 34, 70, 4);
      x.fillStyle = lit ? '#fffbea' : '#d8d4ca'; x.fillRect(cx + 20, cy + 3, S - 40, 4);
    }
    { const [cx, cy] = at(WA.LOUVRE); x.fillStyle = lit ? '#000' : '#8e8a80'; x.fillRect(cx, cy, S, S); if (!lit) { x.fillStyle = 'rgba(0,0,0,0.45)'; for (let y = 6; y < S; y += 12) x.fillRect(cx + 6, cy + y, S - 12, 5); } }
    { const [cx, cy] = at(WA.DOOR); // lobby door: steel frame, glass, a lit hall behind at night
      if (lit) { x.fillStyle = '#c8a878'; x.fillRect(cx + 12, cy + 12, S - 24, S - 12); }
      else { x.fillStyle = '#3a3c3e'; x.fillRect(cx, cy, S, S); x.fillStyle = '#2b3a42'; x.fillRect(cx + 12, cy + 12, S / 2 - 16, S - 12); x.fillRect(cx + S / 2 + 4, cy + 12, S / 2 - 16, S - 12); x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(cx + 14, cy + 14, 20, S - 20); }
    }
    return cv;
  }
  // far facade atlas: 8 bays x 8 storeys (3 m x FH), light wall tinted by vertex colour
  function drawFar(lit) {
    const S = 128, cv = cv2(S * 8, S * 8), x = cv.getContext('2d'), R = rng(17);
    x.fillStyle = lit ? '#000' : '#e2ded6'; x.fillRect(0, 0, cv.width, cv.height);
    if (!lit) for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(${R() < 0.6 ? '60,55,48' : '255,255,250'},${0.03 + R() * 0.05})`; x.fillRect(R() * 1024, R() * 1024, 4 + R() * 40, 4 + R() * 40); }
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const cx = c * S, cy = r * S, balc = R() < 0.2, wx = cx + 22, wy = cy + 30, ww = 84, wh = 66;
      if (lit) { if (R() < 0.3) { x.fillStyle = GLOW[Math.floor(R() * 4)]; x.globalAlpha = 0.6 + R() * 0.4; x.fillRect(wx + 3, wy + 3, ww - 6, wh - 6); x.globalAlpha = 1; } continue; }
      x.fillStyle = 'rgba(40,38,34,0.5)'; x.fillRect(cx, cy, S, 7);
      if (balc) { x.fillStyle = '#4a4640'; x.fillRect(cx + 12, cy + 22, S - 24, S - 22); }
      x.fillStyle = R() < 0.5 ? '#38444c' : '#2c363c'; x.fillRect(wx, wy, ww, wh);
      if (R() < 0.45) { x.fillStyle = CURT[Math.floor(R() * CURT.length)]; x.globalAlpha = 0.7; x.fillRect(wx + (R() < 0.5 ? 0 : ww * 0.6), wy, ww * 0.4, wh); x.globalAlpha = 1; }
      x.strokeStyle = '#cfc8bc'; x.lineWidth = 3; x.strokeRect(wx, wy, ww, wh);
      x.fillStyle = 'rgba(40,36,30,0.6)'; x.fillRect(wx - 8, wy - 9, ww + 16, 6);
      if (balc) { x.fillStyle = 'rgba(50,52,48,0.9)'; x.fillRect(cx + 10, cy + 88, S - 20, 4); for (let gx = cx + 12; gx < cx + S - 10; gx += 7) x.fillRect(gx, cy + 92, 2, 32); x.fillStyle = '#c9c4b8'; x.fillRect(cx + 8, cy + 122, S - 16, 6); }
      const g = x.createLinearGradient(0, wy + wh, 0, wy + wh + 56); g.addColorStop(0, 'rgba(50,45,38,0.35)'); g.addColorStop(1, 'rgba(50,45,38,0)');
      x.fillStyle = g; x.fillRect(wx + 6, wy + wh, ww - 12, 56);
    }
    return cv;
  }
  // curtain wall: 4 panels (1.5 m) x 4 floors, spandrel at the bottom of each floor, mullions; tinted by vertex colour
  function drawCurtain(lit) {
    const S = 128, cv = cv2(S * 4, S * 4), x = cv.getContext('2d'), R = rng(23);
    x.fillStyle = '#000'; x.fillRect(0, 0, cv.width, cv.height);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const cx = c * S, cy = r * S, sp = 30;
      if (lit) { if (R() < 0.3) { x.fillStyle = GLOW[Math.floor(R() * 4)]; x.globalAlpha = 0.5 + R() * 0.4; x.fillRect(cx + 3, cy + 6, S - 6, S - sp - 8); x.globalAlpha = 1; x.fillStyle = '#fff'; x.fillRect(cx + 3, cy + 6, S - 6, 3); } continue; }
      const k = 0.85 + R() * 0.3, g = x.createLinearGradient(cx, cy, cx + S * 0.4, cy + S);
      g.addColorStop(0, `rgb(${170 * k | 0},${185 * k | 0},${195 * k | 0})`); g.addColorStop(1, `rgb(${92 * k | 0},${108 * k | 0},${122 * k | 0})`);
      x.fillStyle = g; x.fillRect(cx, cy, S, S - sp);
      x.fillStyle = '#3b4248'; x.fillRect(cx, cy + S - sp, S, sp);            // spandrel
      x.fillStyle = '#c8cdd0'; x.fillRect(cx, cy, 4, S); x.fillRect(cx, cy + S - sp - 3, S, 4); x.fillRect(cx, cy + S - 3, S, 3); // mullion, transoms
    }
    return cv;
  }
  function drawStreaks() { // top half: drips from above; bottom half: grime rising from the ground
    const cv = cv2(128, 256), x = cv.getContext('2d'), R = rng(5);
    x.clearRect(0, 0, 128, 256);
    for (let i = 0; i < 40; i++) {
      const sx = R() * 128, w = 1 + R() * 7, len = 30 + R() * 98;
      const g = x.createLinearGradient(0, 0, 0, len); g.addColorStop(0, 'rgba(30,26,20,0.55)'); g.addColorStop(0.4, 'rgba(30,26,20,0.3)'); g.addColorStop(1, 'rgba(30,26,20,0)');
      x.fillStyle = g; x.fillRect(sx, 0, w, len);
    }
    const g = x.createLinearGradient(0, 256, 0, 140); g.addColorStop(0, 'rgba(36,30,22,0.6)'); g.addColorStop(1, 'rgba(36,30,22,0)');
    x.fillStyle = g; x.fillRect(0, 140, 128, 116);
    for (let i = 0; i < 30; i++) { x.fillStyle = `rgba(40,34,26,${0.1 + R() * 0.2})`; x.fillRect(R() * 128, 200 + R() * 56, 4 + R() * 20, 256); }
    return cv;
  }
  function composeSigns(cv) {
    const x = cv.getContext('2d'), R = rng(4242);
    for (let i = 0; i < 64; i++) {
      const c = i % 4, r = Math.floor(i / 4), cx = c * 512, cy = r * 128;
      try {
        const s = VG.Signs.random((R() * 1e9) | 0), st = R() < 0.2 ? 'painted' : R() < 0.2 ? 'faded' : 'flex';
        const t = VG.Signs.texture({ bn: s.bn, en: s.en, kind: s.kind, bg: s.bg, fg: s.fg, seed: s.seed, style: st, w: 1024, h: 256 });
        x.drawImage(t.image, cx, cy, 512, 128); if (t.dispose) t.dispose();
      } catch (e) { x.fillStyle = '#a33'; x.fillRect(cx, cy, 512, 128); }
    }
  }
  // Mustafa group boards: emerald field, gold rule and M logo (two peaks in a ring), Bangla over English; bronze plaque
  function drawLogo(x, cx, cy, r, gold) {
    x.strokeStyle = gold; x.lineWidth = r * 0.12; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke();
    x.fillStyle = gold; x.beginPath();
    const w = r * 0.62, h = r * 0.55;
    x.moveTo(cx - w, cy + h); x.lineTo(cx - w, cy - h); x.lineTo(cx, cy + h * 0.15); x.lineTo(cx + w, cy - h); x.lineTo(cx + w, cy + h);
    x.lineTo(cx + w * 0.62, cy + h); x.lineTo(cx + w * 0.62, cy - h * 0.2); x.lineTo(cx, cy + h * 0.75); x.lineTo(cx - w * 0.62, cy - h * 0.2); x.lineTo(cx - w * 0.62, cy + h); x.closePath(); x.fill();
  }
  function drawBrand(c, o) {
    const x = c.getContext('2d'), W = c.width, H = c.height, BN = '"Noto Sans Bengali", sans-serif', EN = '"Arial Narrow", Arial, sans-serif';
    const fit = (txt, font, max, size) => { let s2 = size; do { x.font = font.replace('#', s2 | 0); s2 *= 0.94; } while (x.measureText(txt).width > max && s2 > 8); };
    if (o.kind === 'plaque') {
      const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#8a6a32'); g.addColorStop(0.5, '#c9a45a'); g.addColorStop(1, '#6e5226');
      x.fillStyle = g; x.fillRect(0, 0, W, H); x.strokeStyle = '#4a3618'; x.lineWidth = 10; x.strokeRect(12, 12, W - 24, H - 24);
      drawLogo(x, W / 2, H * 0.24, H * 0.12, '#3e2c12');
      x.fillStyle = '#2e2010'; x.textAlign = 'center'; x.textBaseline = 'middle';
      fit(o.bn, '700 #px ' + BN, W * 0.86, H * 0.13); x.fillText(o.bn, W / 2, H * 0.5);
      fit(o.en.toUpperCase(), '700 #px ' + EN, W * 0.86, H * 0.09); x.fillText(o.en.toUpperCase(), W / 2, H * 0.66);
      fit('A MEMBER OF MUSTAFA GROUP OF INDUSTRIES', '400 #px ' + EN, W * 0.8, H * 0.05); x.fillText('A MEMBER OF MUSTAFA GROUP OF INDUSTRIES', W / 2, H * 0.8);
      return;
    }
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0c5a3a'); g.addColorStop(1, '#063522');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = '#d4a63a'; x.fillRect(0, 0, W, H * 0.05); x.fillRect(0, H * 0.95, W, H * 0.05);
    drawLogo(x, H * 0.55, H / 2, H * 0.34, '#e8bf4c');
    x.fillStyle = '#ffffff'; x.textAlign = 'left'; x.textBaseline = 'middle';
    const tx = H * 1.08, max = W - tx - H * 0.2;
    fit(o.bn, '700 #px ' + BN, max, H * 0.36); x.fillText(o.bn, tx, H * 0.36);
    x.fillStyle = '#e8bf4c'; fit(o.en.toUpperCase(), '700 #px ' + EN, max, H * 0.22); x.fillText(o.en.toUpperCase(), tx, H * 0.72);
  }
  // PBR sets normalised by their mean so the vertex colour is the albedo
  const PBR = { s: ['painted_plaster_wall', [0.406, 0.365, 0.351]], q: ['dirty_concrete', [0.253, 0.23, 0.19]] };
  function mats(gfx) {
    const THREE = root.THREE, doc = !!root.document, A = VG.Assets && VG.Assets.pbr ? VG.Assets : null;
    const pbrMat = (k, extra) => {
      const [id, m] = PBR[k], o = Object.assign({ vertexColors: true, roughness: 1, metalness: 0, shadowSide: THREE.BackSide }, extra || {});
      const p = A ? VG.safe('pbr', () => A.pbr(id, 1)) : null;
      if (p && p.map) {
        o.map = p.map; o.color = new THREE.Color(1 / m[0], 1 / m[1], 1 / m[2]);
        if (gfx >= 1) { o.normalMap = p.normalMap; o.roughnessMap = p.roughnessMap; o.normalScale = new THREE.Vector2(0.9, 0.9); }
      } else o.roughness = 0.85;
      return new THREE.MeshStandardMaterial(o);
    };
    const T = doc ? {
      win: ctex(drawWindows(false), true), winLit: ctex(drawWindows(true), true), far: ctex(drawFar(false), true, true), farLit: ctex(drawFar(true), true, true),
      cw: ctex(drawCurtain(false), true, true), cwLit: ctex(drawCurtain(true), true, true), streak: ctex(drawStreaks(), true), sign: cv2(2048, 2048),
    } : {};
    if (T.streak) T.streak.wrapS = THREE.RepeatWrapping;
    if (T.sign) { const c = T.sign; T.sign = ctex(c, true); const go = () => { if (VG.Signs && VG.Signs.texture) { composeSigns(c); T.sign.needsUpdate = true; } }; go(); if (VG.Signs && VG.Signs.ready && VG.Signs.ready.then) VG.Signs.ready.then(go, () => 0); }
    const sh = A ? VG.safe('pbr', () => A.pbr('rusted_shutter', 1)) : null;
    const M = {
      s: pbrMat('s'), q: pbrMat('q'),
      d: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.55 }),
      g: new THREE.MeshStandardMaterial({ color: 0x55707e, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }),
      w: new THREE.MeshStandardMaterial({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, vertexColors: true, map: T.win || null, emissiveMap: T.winLit || null, emissive: new THREE.Color(0, 0, 0), roughness: 0.4, metalness: 0.1, alphaTest: 0.5, side: THREE.DoubleSide }),
      x: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.05, side: THREE.DoubleSide }),
      n: new THREE.MeshStandardMaterial({ vertexColors: true, map: T.sign || null, emissiveMap: T.sign || null, emissive: new THREE.Color(0, 0, 0), roughness: 0.6 }),
      k: new THREE.MeshBasicMaterial({ map: T.streak || null, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, opacity: T.streak ? 0.85 : 0 }),
      c: new THREE.MeshStandardMaterial({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, vertexColors: true, map: T.cw || null, emissiveMap: T.cwLit || null, emissive: new THREE.Color(0, 0, 0), roughness: 0.05, metalness: 0.85, envMapIntensity: 1.5 }),
      h: new THREE.MeshStandardMaterial({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, vertexColors: true, map: sh ? sh.map : null, normalMap: sh && gfx >= 1 ? sh.normalMap : null, roughnessMap: sh && gfx >= 1 ? sh.roughnessMap : null, color: new THREE.Color(sh ? 5 : 1, sh ? 5 : 1, sh ? 5 : 1), roughness: 1, metalness: 0.25 }),
      f: new THREE.MeshStandardMaterial({ vertexColors: true, map: T.far || null, emissiveMap: T.farLit || null, emissive: new THREE.Color(0, 0, 0), color: new THREE.Color(T.far ? 1.3 : 1, T.far ? 1.3 : 1, T.far ? 1.3 : 1), roughness: 0.9, metalness: 0.02 }),
      fc: new THREE.MeshStandardMaterial({ vertexColors: true, map: T.cw || null, emissiveMap: T.cwLit || null, emissive: new THREE.Color(0, 0, 0), roughness: 0.08, metalness: 0.8, envMapIntensity: 1.3 }),
    };
    M.k.userData.noFX = true;
    if (gfx >= 2 && T.win) winInterior(M.w); // [gfx] rooms behind the panes, High/Ultra
    for (const k of Object.keys(M)) M[k].name = 'shared'; // its textures are disposed once, in stop()
    return M;
  }
  // [gfx] High/Ultra: rooms behind the window panes (interior mapping). Each pane of the window atlas (cells 0-23)
  // becomes a window into a box-shaped room traced per pixel (no textures): back wall with a sofa and a picture, side
  // walls, floor and ceiling, its depth and colours hashed per window. The room shows through the glass by day and
  // shapes the lit windows at night (walls and ceiling bright, floor dark). Fades out by 70 m; Low/Medium unchanged.
  const WIN_INT_PARS_V = '#include <common>\nvarying vec3 vWinW;';
  const WIN_INT_V = '#include <project_vertex>\nvWinW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;';
  const WIN_INT_PARS_F = `#include <common>
  varying vec3 vWinW;
  float wiHash( vec3 p ) { return fract( sin( dot( p, vec3( 12.9898, 78.233, 37.719 ) ) ) * 43758.5453 ); }`;
  const WIN_INT_F = `#include <emissivemap_fragment>
  #ifdef USE_MAP
  {
    vec2 wiG = vMapUv * vec2( 8.0, 4.0 );
    vec3 wiP1 = dFdx( vWinW ), wiP2 = dFdy( vWinW ); vec2 wiU1 = dFdx( wiG ), wiU2 = dFdy( wiG ); // outside any branch
    vec2 wiC = floor( wiG ), wiL = wiG - wiC;
    float wiIdx = ( 3.0 - wiC.y ) * 8.0 + wiC.x, wiDist = distance( vWinW, cameraPosition );
    vec2 pp = ( wiL - vec2( 0.117, 0.14 ) ) / vec2( 0.766, 0.72 );    // position on the pane, 0..1
    float wiDet = wiU1.x * wiU2.y - wiU1.y * wiU2.x;
    if ( wiIdx < 23.5 && wiDist < 70.0 && abs( wiDet ) > 1e-12 && pp.x > 0.0 && pp.x < 1.0 && pp.y > 0.0 && pp.y < 1.0 ) {
      vec3 Tu = ( wiP1 * wiU2.y - wiP2 * wiU1.y ) / wiDet * 0.766;      // metres per pane width
      vec3 Tv = ( wiP2 * wiU1.x - wiP1 * wiU2.x ) / wiDet * 0.72;       // metres per pane height
      vec3 Nc = normalize( cross( Tu, Tv ) ), d = normalize( vWinW - cameraPosition );
      vec3 rd = vec3( dot( d, Tu ) / max( dot( Tu, Tu ), 1e-6 ), dot( d, Tv ) / max( dot( Tv, Tv ), 1e-6 ), abs( dot( d, Nc ) ) );
      float h = wiHash( floor( ( vWinW - Tu * pp.x - Tv * pp.y ) * 2.0 + 0.37 ) );
      // the room around the pane, in pane units (x, y) and metres (z): wider than the pane, floor below the sill
      vec3 b0 = vec3( -0.7, -0.75, 0.0 ), b1 = vec3( 1.7, 1.5, 2.6 + 2.4 * h );
      vec3 o = vec3( pp, 0.0 ), sg = step( vec3( 0.0 ), rd );
      vec3 den = mix( mix( vec3( -1e-5 ), vec3( 1e-5 ), sg ), rd, step( vec3( 1e-5 ), abs( rd ) ) );
      vec3 tt = ( mix( b0, b1, sg ) - o ) / den;
      float t = min( min( tt.x, tt.y ), tt.z );
      vec3 hp = o + rd * t;
      vec3 wall = mix( vec3( 0.80, 0.75, 0.66 ), vec3( 0.62, 0.71, 0.74 ), fract( h * 7.31 ) ) * mix( 0.8, 1.08, fract( h * 13.7 ) );
      vec3 rc; float sh;
      if ( t == tt.z ) {               // back wall: a low sofa or cupboard, a picture
        rc = wall * 0.9; sh = 1.0;
        float cx = 0.5 + ( fract( h * 3.13 ) - 0.5 ) * 0.8;
        if ( hp.y < -0.2 && abs( hp.x - cx ) < 0.45 ) { rc = mix( vec3( 0.36, 0.22, 0.14 ), vec3( 0.18, 0.26, 0.38 ), fract( h * 5.71 ) ); sh = 0.75; }
        else if ( hp.y > 0.45 && hp.y < 0.85 && abs( hp.x - 1.0 + cx ) < 0.16 ) { rc = mix( vec3( 0.55, 0.36, 0.18 ), vec3( 0.25, 0.4, 0.3 ), fract( h * 9.1 ) ); sh = 0.9; }
      } else if ( t == tt.x ) { rc = wall * 0.78; sh = 0.7; }                       // side walls
      else if ( rd.y < 0.0 ) { rc = vec3( 0.40, 0.31, 0.23 ) * ( 0.8 + 0.4 * fract( h * 17.3 ) ); sh = 0.45; } // floor
      else { rc = vec3( 0.86, 0.85, 0.82 ); sh = 1.2; }                             // ceiling (the light hangs here)
      float deep = exp( -hp.z * 0.16 );
      float mull = 98.0 * abs( fract( pp.x * ( wiIdx >= 8.0 && wiIdx < 12.0 || wiIdx >= 16.0 && wiIdx < 20.0 ? 3.0 : 2.0 ) + 0.5 ) - 0.5 ) / ( wiIdx >= 8.0 && wiIdx < 12.0 || wiIdx >= 16.0 && wiIdx < 20.0 ? 3.0 : 2.0 );
      float k = ( 1.0 - smoothstep( 45.0, 70.0, wiDist ) ) * smoothstep( 1.5, 3.0, mull );
      // by day: dim room behind the (darker, reflective) glass texel; at night: the lit pane takes the room's shading
      diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 0.6 + rc * ( 0.05 + 0.1 * deep ), k );
      totalEmissiveRadiance *= mix( 1.0, sh * ( 0.45 + 0.55 * deep ) * 1.25, k );
    }
  }
  #endif`;
  function winInterior(m) {
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', WIN_INT_PARS_V).replace('#include <project_vertex>', WIN_INT_V);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', WIN_INT_PARS_F).replace('#include <emissivemap_fragment>', WIN_INT_F);
    };
    m.customProgramCacheKey = () => 'isWinInt1';
    return m;
  }
  function setNight(M, on) {
    for (const k of ['w', 'c', 'f', 'fc']) M[k].emissive.setScalar(on ? 1.3 : 0); M.n.emissive.setScalar(on ? 0.7 : 0);
    if (S && S.brandMats) for (const m of S.brandMats) m.emissive.setScalar(on ? 1.1 : 0.12);
  }
  function isNight() { const G = VG.Game; return /night|dusk/i.test((G && G.wx) || '');
  }

  function build(scene, gfx) {
    const THREE = root.THREE, P = VG.Phys;
    stop();
    const pl = plan();
    const M = mats(gfx);
    S = { scene, gfx, P, M, groups: [], list: pl.buildings, lifts: [], removers: [], signs: [], enter: [], interiors: [], helipads: pl.helipads.slice() };
    B.list = pl.buildings; B.helipads = S.helipads; B.lastPlan = pl;
    for (const d of pl.decals) for (const h of (d.pads || [])) S.helipads.push(h);
    const grp = new THREE.Group(); grp.name = 'isBuildings'; scene.add(grp); S.root = grp;
    // colliders (interior ones start switched off; the far box stands in)
    for (const b of pl.buildings) {
      for (const k of b.cols) P.add(k);
      if (b.hasInner) { S.enter.push(b); b.innerOn = null; setInner(b, false); }
    }
    // meshes per group: near (walls, glass, windows, signs, curtain glass), deco close by, and for city blocks a far LOD
    const supers = new Map(); // [perf] 2x2 city blocks share one far mesh per material while all four are far
    for (const g of Object.values(pl.groups)) {
      const { bs, fb, fc, ints, city } = groupBufs(g, gfx);
      if (city) markShut(g, bs.h);
      const ij = city && /^city-(\d+)-(\d+)$/.exec(g.id);
      if (ij) {
        const k = (ij[1] >> 1) + '-' + (ij[2] >> 1);
        let sg = supers.get(k); if (!sg) supers.set(k, sg = { id: 'city-' + k, members: [], fb: buf(), fc: buf() });
        appendBuf(sg.fb, fb); appendBuf(sg.fc, fc);
      }
      for (const { b, ib } of ints) if (ib.pos.length) { // interior detail: drawn only with the camera close by
        const m = new THREE.Mesh(toGeo(ib), M.s); m.name = 'isBldInt-' + b.id; m.matrixAutoUpdate = false; m.visible = false;
        m.receiveShadow = true; grp.add(m); S.interiors.push({ m, b });
      }
      const G = { id: g.id, x: g.x, z: g.z, r: g.r, near: [], deco: [], far: [], city };
      for (const k of Object.keys(bs)) {
        if (!bs[k].pos.length) continue;
        const m = new THREE.Mesh(toGeo(bs[k]), M[k]);
        m.name = 'isBld-' + g.id + '-' + k; m.castShadow = (k === 's' || k === 'q') && gfx >= 1; m.receiveShadow = k !== 'g' && k !== 'k';
        m.matrixAutoUpdate = false; m.visible = false;
        if (k === 'g') m.renderOrder = 3;
        if (k === 'k') m.renderOrder = 2;
        grp.add(m); (DECO[k] ? G.deco : G.near).push(m);
      }
      for (const [o, mat] of [[fb, M.f], [fc, M.fc]]) {
        if (!o.pos.length) continue;
        const m = new THREE.Mesh(toGeo(o), mat); m.name = 'isBldFar-' + g.id; m.matrixAutoUpdate = false; m.visible = false;
        m.receiveShadow = true; grp.add(m); G.far.push(m);
      }
      S.groups.push(G);
      if (ij) supers.get((ij[1] >> 1) + '-' + (ij[2] >> 1)).members.push(G);
    }
    S.supers = [];
    for (const sg of supers.values()) {
      if (sg.members.length < 2) continue;
      const far = [];
      for (const [o, mat] of [[sg.fb, M.f], [sg.fc, M.fc]]) {
        if (!o.pos.length) continue;
        const m = new THREE.Mesh(toGeo(o), mat); m.name = 'isBldFar2-' + sg.id; m.matrixAutoUpdate = false; m.visible = false;
        m.receiveShadow = true; grp.add(m); far.push(m);
      }
      if (far.length) S.supers.push({ members: sg.members, far });
    }
    // the Mustafa group's boards (always drawn: the HQ's crown signs read across the city)
    S.brandMats = [];
    if (root.document) for (const b of pl.buildings) if (b.brand) VG.safe('brand', () => {
      for (const s of brandBoards(b)) {
        const plq = s.kind === 'plaque', c = cv2(plq ? 512 : 1024, plq ? 384 : 256), o = { kind: s.kind, en: b.name, bn: b.bn };
        drawBrand(c, o);
        const t = ctex(c, true); if (VG.Signs && VG.Signs.ready && VG.Signs.ready.then) VG.Signs.ready.then(() => { drawBrand(c, o); t.needsUpdate = true; }, () => 0);
        const mat = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color(0.12, 0.12, 0.12), roughness: plq ? 0.35 : 0.5, metalness: plq ? 0.6 : 0, side: THREE.DoubleSide });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), mat);
        m.position.set(s.x, s.y, s.z); m.rotation.y = s.yaw; m.name = plq ? 'isBldPlaque' : 'isBldBrand-' + b.brand; m.updateMatrix(); m.matrixAutoUpdate = false; // [perf] plaques: dropped beyond a distance on lighter settings (perf.js)
        grp.add(m); if (!plq) S.brandMats.push(mat);
      }
    });
    S.night = isNight(); setNight(M, S.night);
    if (pl.decals.length) {
      const o = buf(); for (const b of pl.decals) for (const p of b.parts) writeBox(o, p);
      const m = new THREE.Mesh(toGeo(o), M.s); m.name = 'isBldDecals'; m.matrixAutoUpdate = false; m.receiveShadow = true;
      grp.add(m); S.groups.push({ id: 'decals', x: m.geometry.boundingSphere.center.x, z: m.geometry.boundingSphere.center.z, r: m.geometry.boundingSphere.radius, near: [m], deco: [], far: [], city: false });
    }
    // lifts
    for (const b of pl.buildings) for (const spec of b.lifts) {
      const L = Lift(spec); L.b = b;
      L.mesh = liftMesh(L);
      grp.add(L.mesh.cab, L.mesh.doors);
      S.lifts.push(L);
      if (!I.use) continue;
      spec.callAt.forEach((c, k) => S.removers.push(I.use({
        x: c[0], y: c[1], z: c[2], r: 1.5, h: 1.6, label: 'Call lift · লিফট ডাকুন',
        ok: () => !(L.floor === k && L.state === 'open') && b.innerOn,
        fn: () => { L.call(k); if (VG.Audio && VG.Audio.ui) VG.Audio.ui(); },
      })));
      S.removers.push(I.use({ // inside the car: the floor panel (any floor, up or down)
        x: 0, y: 0, z: 0, r: 1.3, h: 1.4,
        at: () => [(L.shaft.x0 + L.shaft.x1) / 2, L.y + 1, (L.shaft.z0 + L.shaft.z1) / 2],
        ok: () => L.state === 'open' && b.innerOn,
        label: 'Lift · choose floor · তলা বাছুন',
        fn: (p) => liftChoose(L, p),
      }));
    }
    // functional prompts
    if (I.use) for (const b of pl.buildings) for (const u of b.uses) {
      if (u.fn === 'repair') { S.removers.push(I.use(repairUse(b, u))); continue; }
      S.removers.push(I.use({ x: u.x, y: u.y, z: u.z, r: u.r, h: 1.8, label: u.label, fn: (p) => useFn(b, u, p) }));
    }
    // street counters (sold through the economy's shop window)
    if (I.use) for (const b of pl.buildings) for (const c of (b.counters || [])) {
      if (c.shut) continue;
      const site = { def: { id: 'counter-' + b.id + '-' + c.bay, kind: 'shop', shop: c.shop }, title: c.title, x: c.x, z: c.z, yaw: Math.atan2(c.fx, c.fz), robbedT: 0 };
      S.removers.push(I.use({
        x: c.x, y: c.y, z: c.z, r: 1.7, h: 1.8,
        ok: () => !!(I.Econ && I.Econ.useSite),
        get label() { return I.Econ && I.Econ.siteLabel ? I.Econ.siteLabel(site) : c.title[1]; },
        fn: () => I.Econ.useSite(site),
      }));
    }
    // signs (canvas textures need the DOM)
    if (VG.Signs && VG.Signs.texture && root.document) {
      for (const b of pl.buildings) for (const s of b.signs) VG.safe('bld-sign', () => {
        const tex = VG.Signs.texture({ bn: s.bn, en: s.en, style: s.style, w: 512, h: 128, seed: s.seed });
        const mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new THREE.Color(0.35, 0.35, 0.35), roughness: 0.6 });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), mat);
        m.position.set(s.x, s.y, s.z); m.rotation.y = s.yaw; m.name = 'isBldSign'; m.visible = false;
        m.updateMatrix(); m.matrixAutoUpdate = false;
        grp.add(m); S.signs.push({ m, b });
      });
    }
    if (I.radarExtra) { // building footprints on the radar
      // static: map.js draws it into its cached minimap layer around (cx, cz), out to reach
      S.radar = (c, G0, k, cx, cz, reach) => {
        const G = VG.Game; if (!G || !G.player) return;
        const px = cx === undefined ? G.player.pos.x : cx, pz = cz === undefined ? G.player.pos.z : cz, lim = Math.max(400, reach || 0);
        c.fillStyle = 'rgba(78,80,78,.9)';
        for (const b of S.list) {
          const r = b.rect; if (Math.abs(r.x0 - px) > lim || Math.abs(r.z0 - pz) > lim || r.x1 - r.x0 < 1.5 || r.z1 - r.z0 < 1.5) continue;
          c.fillRect(r.x0, r.z0, r.x1 - r.x0, r.z1 - r.z0);
        }
      };
      S.radar.static = true;
      I.radarExtra.unshift(S.radar);
    }
    return S;
  }
  // the panel inside the car: E.choose (keys G, 1-9, R; tap on touch), or without the economy's window the old
  // two-stop behaviour (ground <-> roof)
  function liftChoose(L, p) {
    const E = I.Econ, b = L.b, beep = () => { if (VG.Audio && VG.Audio.ui) VG.Audio.ui(); };
    const go = (k) => { L.call(k); L.rider = true; beep(); };
    if (!E || !E.choose) { go(L.floor === 0 ? L.ys.length - 1 : 0); return; }
    E.choose({
      title: ['লিফট · ' + (b.bn || b.name || ''), 'Lift · ' + (b.name || 'Tower')], grid: true, verb: 'go', sel: L.floor === 0 ? b.N : 0,
      sub: 'Choose a floor · তলা বাছুন  (' + (L.floor === 0 ? 'Ground' : L.floor === b.N ? 'Roof' : 'Floor ' + L.floor) + ')',
      rows: () => liftPanel(b, L.floor, B.floorNote).map(r => ({
        name: r.name, bn: r.bn, note: r.note, key: r.key, cur: r.cur, ok: !r.cur,
        act: () => { E.close(); if (L.state === 'open' && L.onCar(p)) go(r.k); return ''; },
      })),
    });
  }
  // interior colliders on (player near) or off
  function setInner(b, on) {
    if (b.innerOn === on) return;
    b.innerOn = on;
    for (const k of b.cols) if (k.inner) k.dead = !on;
    if (on && S) for (const L of S.lifts) if (L.b === b) for (let i = 0; i < L.doors.length; i++) L.doors[i].dead = L.state === 'open' && i === L.floor;
  }
  function liftMesh(L) {
    const THREE = root.THREE, s = L.shaft, o = buf();
    const hx = (s.x1 - s.x0) / 2 - 0.02, hz = (s.z1 - s.z0) / 2 - 0.02, cx = (s.x0 + s.x1) / 2, cz = (s.z0 + s.z1) / 2;
    const z = L.doorZone, alongX = z.x1 - z.x0 > z.z1 - z.z0;
    const doorSide = alongX ? ((z.z0 + z.z1) / 2 > cz ? '+z' : '-z') : ((z.x0 + z.x1) / 2 > cx ? '+x' : '-x');
    writeBox(o, { x0: -hx, y0: -0.2, z0: -hz, x1: hx, y1: 0, z1: hz, c: C.dark, ct: [0.30, 0.28, 0.26] });
    writeBox(o, { x0: -hx, y0: 2.75, z0: -hz, x1: hx, y1: 2.85, z1: hz, c: C.lamp });
    if (doorSide !== '+x') writeBox(o, { x0: hx - 0.03, y0: 0, z0: -hz, x1: hx, y1: 2.75, z1: hz, c: C.lift });
    if (doorSide !== '-x') writeBox(o, { x0: -hx, y0: 0, z0: -hz, x1: -hx + 0.03, y1: 2.75, z1: hz, c: C.lift });
    if (doorSide !== '+z') writeBox(o, { x0: -hx, y0: 0, z0: hz - 0.03, x1: hx, y1: 2.75, z1: hz, c: C.lift });
    if (doorSide !== '-z') writeBox(o, { x0: -hx, y0: 0, z0: -hz, x1: hx, y1: 2.75, z1: -hz + 0.03, c: C.lift });
    const cab = new THREE.Mesh(toGeo(o), S.M.s); cab.name = 'isBldLift';
    cab.position.set(cx, L.y, cz);
    // landing doors: one instance per floor, the open floor's shrunk away
    const d0 = L.doors[0];
    const dg = new THREE.BoxGeometry(d0.x1 - d0.x0, 2.4, d0.z1 - d0.z0);
    const dm = new THREE.MeshStandardMaterial({ color: 0x8b8e92, roughness: 0.35, metalness: 0.6 });
    const doors = new THREE.InstancedMesh(dg, dm, L.ys.length); doors.name = 'isBldLiftDoors';
    const dx = (d0.x0 + d0.x1) / 2, dzz = (d0.z0 + d0.z1) / 2, m = new THREE.Matrix4(), tiny = new THREE.Vector3(0.001, 0.001, 0.001);
    L.doorMtx = (open) => {
      for (let k = 0; k < L.ys.length; k++) {
        m.makeTranslation(dx, L.ys[k] + 1.2, dzz);
        if (k === open) m.scale(tiny);
        doors.setMatrixAt(k, m);
      }
      doors.instanceMatrix.needsUpdate = true;
    };
    L.doorMtx(L.state === 'open' ? L.floor : -1);
    doors.computeBoundingSphere();
    return { cab, doors };
  }
  // the garage's repair bay: shown only while a damaged vehicle (yours or anyone's, not one being driven) stands
  // within u.reach of the bay; the price follows the damage (Econ.repairCost), free without the economy
  function damagedNear(b, u) {
    const V = VG.Vehicles, at = b.spawnAt || u;
    if (!V || !V.nearest) return null;
    return V.nearest(at.x, at.z, u.reach || 8, (v) => !v.driver && !v.sunk && v.health > 0 && v.spec && v.health < v.spec.hp);
  }
  function repairUse(b, u) {
    let seen = null;
    const cost = (v) => (I.Econ && I.Econ.repairCost ? I.Econ.repairCost(v.health, v.spec.hp) : 0);
    return {
      x: u.x, y: u.y, z: u.z, r: u.r, h: 1.8,
      ok: () => !!(seen = damagedNear(b, u)),
      get label() { const v = seen; return v ? `Repair the ${(v.spec.name || 'vehicle').toLowerCase()}, ${(I.Econ && I.Econ.fmt ? I.Econ.fmt : (n) => '৳' + n)(cost(v))} · মেরামত` : u.label; },
      fn: () => {
        const v = damagedNear(b, u), H = VG.HUD;
        if (!v) return;
        const c = cost(v), E = I.Econ;
        if (E && E.spend && c > 0 && !E.spend(c, 'Repair · মেরামত')) { if (H && H.banner) H.banner('টাকা নেই · NOT ENOUGH CASH', 'Repair ' + (E.fmt ? E.fmt(c) : c)); return; }
        v.health = v.spec.hp;
        if (H && H.banner) H.banner('মেরামত হয়েছে · REPAIRED', (v.spec.name || 'Vehicle') + ' · ' + (b.name || 'Garage'));
        if (VG.Audio && VG.Audio.ui) VG.Audio.ui();
      },
    };
  }
  function useFn(b, u, p) {
    if (I.Econ && I.Econ.intercept && VG.safe('econ', () => I.Econ.intercept(b, u, p))) return; // prices: hospital fee, arms counter, garage rent
    const G = VG.Game, H = VG.HUD;
    const say = (a, s) => { if (H && H.banner) H.banner(a, s); if (VG.Audio && VG.Audio.ui) VG.Audio.ui(); };
    if (u.fn === 'hospital') { p.health = 100; say('TREATED · সুস্থ', b.name || 'Hospital'); }
    else if (u.fn === 'armory') {
      for (const id of (VG.WEAPON_ORDER || Object.keys(p.ammo || {}))) {
        const d = VG.WEAPONS && VG.WEAPONS[id], a = p.ammo && p.ammo[id];
        if (d && a) { a.mag = d.mag; a.reserve = d.reserve; }
      }
      say('AMMO RESTOCKED · গোলাবারুদ পূর্ণ', b.name || 'Armory');
    } else if (u.fn === 'safehouse') {
      if (G && G.store) {
        const sv = G.store.get(I.saveKey, null) || {};
        sv.safe = { x: +p.pos.x.toFixed(2), y: +p.pos.y.toFixed(2), z: +p.pos.z.toFixed(2), yaw: +p.yaw.toFixed(3) };
        G.store.set(I.saveKey, sv);
      }
      say('POSITION SAVED · সংরক্ষিত', 'You will return here');
    } else if (u.fn === 'garage') {
      const V = VG.Vehicles;
      if (!V || !V.spawnNear) { say('GARAGE CLOSED', 'No vehicles today'); return; }
      if (b.lastVehicle && !b.lastVehicle.removed && !b.lastVehicle.driver && V.remove) V.remove(b.lastVehicle);
      const sp = b.spawnAt || { x: u.x, z: u.z, yaw: 0 };
      const v = V.spawnNear(b.vehicle || 'car', sp.x, sp.z, sp.yaw);
      b.lastVehicle = v;
      say(v ? (b.vehicle === 'speedboat' ? 'SPEEDBOAT READY · স্পিডবোট তৈরি' : 'CAR READY · গাড়ি তৈরি') : 'NO ROOM', b.name || 'Garage');
    }
  }

  function tick(dt, real, G) {
    if (!S) return;
    const cam = G.camera.position, p = G.player, at = G.driving ? G.driving.pos : p.pos;
    const near = NEARD[S.gfx] || 320, view = VIEWD[S.gfx] || 1300, deco = DECOD[S.gfx] || 170;
    for (const g of S.groups) {
      const d = Math.max(0, Math.hypot(g.x - cam.x, g.z - cam.z) - g.r);
      const showNear = g.city ? d < near : d < view;
      for (const m of g.near) m.visible = showNear;
      for (const m of g.deco) m.visible = showNear && d < deco;
      g.farOn = !showNear && d < view;
      for (const m of g.far) m.visible = g.farOn;
    }
    for (const sg of S.supers) { // a block of four all far: one merged mesh per material instead of four
      const all = sg.members.every(g => g.farOn);
      for (const m of sg.far) m.visible = all;
      if (all) for (const g of sg.members) for (const m of g.far) m.visible = false;
    }
    const nt = isNight(); if (nt !== S.night) { S.night = nt; setNight(S.M, nt); }
    for (const s of S.signs) s.m.visible = Math.hypot(s.m.position.x - cam.x, s.m.position.z - cam.z) < near * 0.8;
    for (const it of S.interiors) {
      const r = it.b.rect, dd = Math.hypot(Math.max(r.x0 - cam.x, 0, cam.x - r.x1), Math.max(r.z0 - cam.z, 0, cam.z - r.z1));
      it.m.visible = dd < INSIDE_D[S.gfx];
    }
    for (const b of S.enter) { // interior colliders around the player
      const r = b.rect, dd = Math.hypot(Math.max(r.x0 - at.x, 0, at.x - r.x1), Math.max(r.z0 - at.z, 0, at.z - r.z1));
      if (dd < 60) setInner(b, true); else if (dd > 90) setInner(b, false);
    }
    const bodies = G.bots && G.bots.length ? [p].concat(G.bots) : [p];
    for (const L of S.lifts) {
      const r = L.b.rect;
      L.mesh.cab.visible = L.mesh.doors.visible = Math.hypot((r.x0 + r.x1) / 2 - cam.x, (r.z0 + r.z1) / 2 - cam.z) < near;
      if (!L.b.innerOn && L.state !== 'moving') continue;
      const was = L.state, riding = !G.driving && L.onCar(p);
      const dy = L.update(dt, bodies);
      if (dy && riding) cam.y += dy; // the camera was placed before the lift moved this frame
      L.mesh.cab.position.y = L.y;
      if (was !== L.state) {
        L.doorMtx(L.state === 'open' ? L.floor : -1);
        if (L.state === 'open' && L.rider) { // arrived: say where (only to someone who rode it)
          L.rider = false;
          if (riding && VG.HUD && VG.HUD.banner) { const r = liftPanel(L.b, L.floor)[L.floor]; VG.HUD.banner(r.name.toUpperCase() + ' · ' + r.bn, L.b.name || ''); }
          if (VG.Audio && VG.Audio.ui) VG.Audio.ui();
        }
      }
    }
  }
  function stop() {
    if (!S) return;
    for (const r of S.removers) VG.safe('bld', r);
    if (S.radar && I.radarExtra) { const i = I.radarExtra.indexOf(S.radar); if (i >= 0) I.radarExtra.splice(i, 1); }
    if (S.root) {
      S.root.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) for (const m of [].concat(o.material)) { if (m.map && m.name !== 'shared') m.map.dispose(); m.dispose(); }
      });
      if (S.root.parent) S.root.parent.remove(S.root);
    }
    for (const k of Object.keys(S.M || {})) { for (const t of ['map', 'emissiveMap']) if (S.M[k][t] && S.M[k][t].isCanvasTexture) S.M[k][t].dispose(); S.M[k].dispose(); }
    S = null; B.list = []; B.helipads = [];
  }

  Object.assign(B, {
    plan, build, Lift, stop, list: [], helipads: [], landmarks: [],
    FH, SL, RISE, NST, TREAD, LAND, RUN, FLW, DIV, WELL_W, SH, DOOR, CORE_W,
    liftPanel, bnNum, repairUse, damagedNear,
    _test: { roadClear, bridgeClear, keepOut, groundRange, xf, groupStats, brandBoards, groupBufs, markShut, COUNTER_SHOPS },
    state: () => S,
  });
  I.hooks.push({ name: 'buildings', start(world) { build(world.scene, world.gfx); }, stop, tick });
})(typeof window !== 'undefined' ? window : globalThis);
