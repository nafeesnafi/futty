// Islands set dressing: the detail that makes the port, airport, beach, village, army base and AERD read as lived-in
// places. Everything is procedural (boxes, cylinders, extruded outlines) written into one merged mesh per zone and
// material, plus a few instanced glTF assets on High. Visual only, except a handful of AABB colliders for big things
// (container stacks, the ship, the quay deck, sandbag walls, fuel tanks).
//
//   port     quay deck with bollards and fenders, a moored container ship, two ship-to-shore cranes on rails,
//            container blocks (painted, named, rusty, door ends), reach stackers, forklifts, terminal trucks,
//            floodlight masts, site cabins
//   airport  apron stands and lead-in lines, taxiway lines and edge lights, runway edge / threshold / approach lights,
//            jet bridges, baggage tractors with cart trains, fuel trucks, catering trucks, GPUs, cones, windsock
//   beach    sand blanket over the shore, umbrellas and loungers, tea stalls, fishing boats on the sand, nets, palms
//   village  drying-fish racks, boats on the shore, bamboo fences, haystacks, palms, small bamboo/tin huts
//   army     sandbag walls and gun pits, HESCO lines, trucks and jeeps, flagpole, water tower, parade ground lines
//   aerd     propellant tanks and spheres, pipe racks to the pad, floodlight / lightning masts (on Dhaka)
//   division the islands as Bangladesh's divisions: welcome signs at every bridge end, place signs, Chattogram
//            container terminal, Sylhet tea gardens, Rajshahi paddies and mango orchard, Khulna mangroves,
//            Barishal floating market, Rangpur town bazaar and rail yard
//
// Public:
//   VG.IslandDress.plan({rects}) -> {zones: {port: [item], ...}, cols: [aabb]}   pure, deterministic
//   VG.IslandDress.geometry(plan, gfx) -> {zone: {mat: buf}}                       pure geometry (tests count tris)
//   VG.IslandDress.build(scene, gfx) / stop()                                     runtime, I.hooks entry 'dress'
// item: {t: type, x, y, z, yaw, k: variant/seed, ...}
(function (root) {
  const VG = root.VG = root.VG || {};
  const I = VG.Islands;
  if (!I || !I.heightAt) return;
  I.hooks = I.hooks || [];
  const D = VG.IslandDress = VG.IslandDress || {};
  const rng = I.rng;
  const PI = Math.PI;

  // ======================================================================================================
  // geometry writer: frames (rotation matrix + origin) and primitives into non-indexed buffers
  // ======================================================================================================
  function frame(x, y, z, yaw) { const c = Math.cos(yaw || 0), s = Math.sin(yaw || 0); return { m: [c, 0, s, 0, 1, 0, -s, 0, c], t: [x, y, z] }; }
  // child frame: offset in parent space, then yaw (about y), pitch (about x), roll (about z)
  function sub(F, lx, ly, lz, yaw, pitch, roll) {
    const cy = Math.cos(yaw || 0), sy = Math.sin(yaw || 0), cp = Math.cos(pitch || 0), sp = Math.sin(pitch || 0), cr = Math.cos(roll || 0), sr = Math.sin(roll || 0);
    // R = Ry * Rx * Rz (row-major)
    const ry = [cy, 0, sy, 0, 1, 0, -sy, 0, cy], rx = [1, 0, 0, 0, cp, -sp, 0, sp, cp], rz = [cr, -sr, 0, sr, cr, 0, 0, 0, 1];
    const R = mul(mul(ry, rx), rz), m = mul(F.m, R);
    const t = ap(F, lx, ly, lz);
    return { m, t };
  }
  function mul(a, b) {
    const r = new Array(9);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
    return r;
  }
  function ap(F, x, y, z) { const m = F.m; return [F.t[0] + m[0] * x + m[1] * y + m[2] * z, F.t[1] + m[3] * x + m[4] * y + m[5] * z, F.t[2] + m[6] * x + m[7] * y + m[8] * z]; }
  function an(F, x, y, z) { const m = F.m; return [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z]; }
  function buf() { return { p: [], n: [], c: [], u: [], tris: 0 }; }
  function tri(B, F, a, b, c, n, col, ua, ub, uc) {
    const N = an(F, n[0], n[1], n[2]);
    for (const [v, uv] of [[a, ua], [b, ub], [c, uc]]) {
      const w = ap(F, v[0], v[1], v[2]);
      B.p.push(w[0], w[1], w[2]); B.n.push(N[0], N[1], N[2]); B.c.push(col[0], col[1], col[2]);
      B.u.push(uv ? uv[0] : 0, uv ? uv[1] : 0);
    }
    B.tris++;
  }
  function quad(B, F, a, b, c, d, n, col, uv) { // a b c d counter-clockwise seen from n
    const U = uv || [[0, 0], [1, 0], [1, 1], [0, 1]];
    tri(B, F, a, b, c, n, col, U[0], U[1], U[2]); tri(B, F, a, c, d, n, col, U[0], U[2], U[3]);
  }
  // box: x in [-sx/2, sx/2], y in [0, sy], z in [-sz/2, sz/2]; uvs: {px, nx, pz, nz, py} -> [u0, v0, u1, v1]
  function box(B, F, sx, sy, sz, col, uvs, skipBottom) {
    const x0 = -sx / 2, x1 = sx / 2, z0 = -sz / 2, z1 = sz / 2, y0 = 0, y1 = sy;
    const R = (k) => { const r = uvs && uvs[k]; return r ? [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]] : null; };
    quad(B, F, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], col, R('px'));
    quad(B, F, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], col, R('nx'));
    quad(B, F, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], col, R('pz'));
    quad(B, F, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], col, R('nz'));
    quad(B, F, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], col, R('py'));
    if (!skipBottom) quad(B, F, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], col);
  }
  // a box centred at local (x, y0, z) of F with its own yaw
  function bx(B, F, x, y, z, sx, sy, sz, col, yaw, uvs) { box(B, yaw ? sub(F, x, y, z, yaw) : sub(F, x, y, z), sx, sy, sz, col, uvs); }
  // vertical cylinder / cone along local y, 0..h
  function cyl(B, F, r, h, seg, col, r2, caps) {
    r2 = r2 === undefined ? r : r2;
    const sl = (r - r2) / h;
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * 2 * PI, a1 = (i + 1) / seg * 2 * PI, am = (a0 + a1) / 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const nl = Math.hypot(1, sl), n = [Math.cos(am) / nl, sl / nl, Math.sin(am) / nl];
      quad(B, F, [c1 * r, 0, s1 * r], [c0 * r, 0, s0 * r], [c0 * r2, h, s0 * r2], [c1 * r2, h, s1 * r2], n, col);
      if (caps !== false) {
        if (r2 > 0) tri(B, F, [0, h, 0], [c1 * r2, h, s1 * r2], [c0 * r2, h, s0 * r2], [0, 1, 0], col);
        if (caps === 2) tri(B, F, [0, 0, 0], [c0 * r, 0, s0 * r], [c1 * r, 0, s1 * r], [0, -1, 0], col);
      }
    }
  }
  // horizontal cylinder along local x, centred
  function hcyl(B, F, x, y, z, r, len, seg, col, yaw) { cyl(B, sub(F, x - (Math.cos(yaw || 0) * len / 2), y, z + Math.sin(yaw || 0) * len / 2, (yaw || 0), 0, -PI / 2), r, len, seg, col, r, 2); }
  // extruded convex outline [[x, z]...] (counter-clockwise seen from above), y0..y1
  function prism(B, F, pts, y0, y1, col, colTop) {
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
      quad(B, F, [b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], [dz / l, 0, -dx / l], col);
    }
    for (let i = 1; i < n - 1; i++) tri(B, F, [pts[0][0], y1, pts[0][1]], [pts[i + 1][0], y1, pts[i + 1][1]], [pts[i][0], y1, pts[i][1]], [0, 1, 0], colTop || col);
  }
  function sphere(B, F, r, segU, segV, col) {
    for (let j = 0; j < segV; j++) for (let i = 0; i < segU; i++) {
      const P = (ii, jj) => { const th = jj / segV * PI, ph = ii / segU * 2 * PI; return [Math.sin(th) * Math.cos(ph) * r, Math.cos(th) * r, Math.sin(th) * Math.sin(ph) * r]; };
      const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1), m = P(i + 0.5, j + 0.5), l = Math.hypot(m[0], m[1], m[2]);
      quad(B, F, a, b, c, d, [m[0] / l, m[1] / l, m[2] / l], col);
    }
  }
  // flat horizontal quad (markings), centred, slightly above the frame origin
  function flat(B, F, x, z, sx, sz, col, yaw, y) { const G = sub(F, x, y || 0.04, z, yaw || 0); quad(B, G, [-sx / 2, 0, sz / 2], [sx / 2, 0, sz / 2], [sx / 2, 0, -sz / 2], [-sx / 2, 0, -sz / 2], [0, 1, 0], col); }
  // a thin beam between two local points (square section)
  function beam(B, F, a, b, t, col) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz);
    if (L < 1e-4) return;
    const yaw = Math.atan2(dx, dz), pitch = Math.atan2(Math.hypot(dx, dz), dy);
    // local y of the box runs along the beam: yaw about y then tip forward about x by pitch
    box(B, sub(F, a[0], a[1], a[2], yaw, pitch), t, L, t, col, null, true);
  }
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const sc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

  // ---------- palette (linear) ----------
  const C = {
    concrete: [0.42, 0.41, 0.38], conc2: [0.34, 0.33, 0.31], asphalt: [0.09, 0.09, 0.095], yellow: [0.80, 0.55, 0.03],
    white: [0.85, 0.85, 0.83], black: [0.03, 0.03, 0.03], tyre: [0.035, 0.035, 0.035], steel: [0.36, 0.37, 0.38], dsteel: [0.16, 0.17, 0.18],
    red: [0.55, 0.05, 0.03], orange: [0.85, 0.28, 0.03], navy: [0.04, 0.08, 0.18], blue: [0.08, 0.20, 0.45], green: [0.08, 0.25, 0.10],
    olive: [0.17, 0.19, 0.09], khaki: [0.38, 0.33, 0.20], sand: [0.62, 0.50, 0.30], sandbag: [0.50, 0.42, 0.26], wood: [0.30, 0.18, 0.08],
    bamboo: [0.55, 0.45, 0.22], tin: [0.40, 0.41, 0.43], rust: [0.36, 0.16, 0.06], glass: [0.06, 0.09, 0.12], palm: [0.10, 0.26, 0.06],
    trunk: [0.32, 0.24, 0.15], net: [0.15, 0.22, 0.20], fish: [0.60, 0.62, 0.62], hay: [0.55, 0.42, 0.15], cloth: [0.75, 0.72, 0.62],
    lampW: [3.2, 3.0, 2.6], lampB: [0.4, 0.8, 3.2], lampG: [0.3, 2.8, 0.6], lampR: [3.0, 0.25, 0.15], lampY: [3.0, 2.0, 0.3],
  };
  const PAINT = [[0.55, 0.10, 0.06], [0.06, 0.18, 0.42], [0.10, 0.32, 0.16], [0.70, 0.50, 0.06], [0.42, 0.42, 0.44], [0.48, 0.22, 0.08], [0.10, 0.36, 0.38], [0.82, 0.80, 0.76]];
  const BOAT = [[0.08, 0.30, 0.45], [0.55, 0.12, 0.08], [0.10, 0.35, 0.15], [0.70, 0.55, 0.10], [0.80, 0.78, 0.72], [0.30, 0.10, 0.35]];
  const UMB = [[0.75, 0.10, 0.06], [0.05, 0.25, 0.60], [0.85, 0.65, 0.05], [0.10, 0.45, 0.20], [0.80, 0.80, 0.78], [0.70, 0.25, 0.45]];

  // container atlas: 8 lines (rows); each row's side tile u 0..0.75 and door end u 0.75..1
  const LINES = [
    ['KARNAPHULI LINES', '#8c1d12', 'KFLU'], ['BENGAL STAR', '#123a75', 'BSTU'], ['MEGHNA SHIPPING', '#1f5a2c', 'MGNU'], ['NILSAGAR', '#b5810c', 'NLSU'],
    ['PADMA EXPRESS', '#6b6e72', 'PDXU'], ['SUNDARBAN CARGO', '#7a3510', 'SDBU'], ['HILSA MARITIME', '#17605f', 'HLSU'], ['TEESTA', '#d8d4cc', 'TSTU'],
  ];
  const ROWS = LINES.length;
  function rowUV(row) { const v0 = 1 - (row + 1) / ROWS, v1 = 1 - row / ROWS; return { side: [0, v0, 0.75, v1], door: [0.75, v0, 1, v1], top: [0.05, v0, 0.7, v1] }; }

  // ======================================================================================================
  // placement (pure)
  // ======================================================================================================
  function segsNear(x, z, R) {
    const out = [];
    for (const r of I.roads) for (let i = 0; i + 1 < r.pts.length; i++) {
      const a = r.pts[i], b = r.pts[i + 1];
      if (Math.min(a[0], b[0]) > x + R || Math.max(a[0], b[0]) < x - R || Math.min(a[1], b[1]) > z + R || Math.max(a[1], b[1]) < z - R) continue;
      out.push([a[0], a[1], b[0], b[1], r.width / 2]);
    }
    return out;
  }
  function segDist(px, pz, s) {
    const dx = s[2] - s[0], dz = s[3] - s[1], L = dx * dx + dz * dz || 1;
    let t = ((px - s[0]) * dx + (pz - s[1]) * dz) / L; t = t < 0 ? 0 : t > 1 ? 1 : t;
    return Math.hypot(px - s[0] - dx * t, pz - s[1] - dz * t);
  }
  // a placement site: rejects water, buildings, roads, the runway and earlier footprints
  function site(cx, cz, R, rects) {
    const segs = segsNear(cx, cz, R + 40), taken = [], RW = I.RUNWAY;
    const S = {
      items: [], taken,
      ok(x, z, r, o) {
        o = o || {};
        const minH = o.minH === undefined ? 0.5 : o.minH, maxH = o.maxH === undefined ? 1e9 : o.maxH;
        for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) {
          const h = I.heightAt(x + dx, z + dz); if (h < minH || h > maxH) return false;
          if (I.deckAt && I.deckAt(x + dx, z + dz) !== null) return false;
        }
        if (!o.road) for (const s of segs) if (segDist(x, z, s) < s[4] + r + 1) return false;
        if (!o.runway && x > RW.x0 - 25 - r && x < RW.x1 + 25 + r && z > RW.z0 - 20 - r && z < RW.z1 + 20 + r) return false;
        for (const q of rects) if (x + r > q.x0 - 1.5 && x - r < q.x1 + 1.5 && z + r > q.z0 - 1.5 && z - r < q.z1 + 1.5) return false;
        if (!o.overlap) for (const t of taken) if (Math.hypot(t[0] - x, t[1] - z) < t[2] + r) return false;
        return true;
      },
      put(t, x, z, yaw, r, extra) {
        const it = Object.assign({ t, x, z, y: o3(x, z), yaw: yaw || 0 }, extra || {});
        S.items.push(it); if (r) taken.push([x, z, r]);
        return it;
      },
      try(t, x, z, yaw, r, o, extra) { if (!S.ok(x, z, r, o)) return null; return S.put(t, x, z, yaw, r, extra); },
    };
    return S;
  }
  const o3 = (x, z) => Math.round(I.heightAt(x, z) * 100) / 100;

  function plan(opts) {
    opts = opts || {};
    // the army perimeter wall is one 'building' spanning the whole base: big footprints are not obstacles
    const rects = (opts.rects || []).filter(r => r && (r.x1 - r.x0) * (r.z1 - r.z0) < 40000).concat(siteRects());
    const cols = [], zones = {};
    zones.port = portPlan(rects, cols);
    zones.airport = airportPlan(rects);
    zones.beach = beachPlan(rects);
    zones.village = villagePlan(rects);
    zones.army = armyPlan(rects, cols);
    zones.aerd = aerdPlan(rects, cols);
    Object.assign(zones, mustafaPlan(cols));
    // division dressing: one zone per island (culled with it) and one for all the signs (a few triangles)
    for (const it of divisionPlan(rects, cols)) {
      const isl = it.t === 'isign' ? null : I.islandAt(it.x, it.z), zid = isl ? 'div-' + isl.id : 'div-signs';
      (zones[zid] = zones[zid] || []).push(it);
    }
    return { zones, cols, landmarks };
  }

  // ---------------- port ----------------
  const QUAY = { x0: 1598, x1: 1688, z0: -185, z1: 105, y: 4.3 };
  const SHIP = { x: 1704, z: -18, L: 168, Bm: 26, yaw: 0 };
  function portPlan(rects, cols) {
    const R = rng(9101), PO = I.byId.port, S = site(PO.x, PO.z, 460, rects);
    const Q = QUAY;
    S.put('quay', (Q.x0 + Q.x1) / 2, (Q.z0 + Q.z1) / 2, 0, 0, { y: Q.y, w: Q.x1 - Q.x0, d: Q.z1 - Q.z0 });
    cols.push({ x0: Q.x0, y0: -4, z0: Q.z0, x1: Q.x1, y1: Q.y, z1: Q.z1, mat: 'concrete' });
    S.put('ship', SHIP.x, SHIP.z, 0, 0, { y: 0, k: 3 });
    cols.push({ x0: SHIP.x - SHIP.Bm / 2, y0: -6, z0: SHIP.z - SHIP.L / 2, x1: SHIP.x + SHIP.Bm / 2, y1: 10.5, z1: SHIP.z + SHIP.L / 2, mat: 'metal' });
    cols.push({ x0: SHIP.x - 10, y0: 10.5, z0: SHIP.z + SHIP.L / 2 - 26, x1: SHIP.x + 10, y1: 30, z1: SHIP.z + SHIP.L / 2 - 12, mat: 'metal' });
    for (const z of [-70, 25]) S.put('sts', 1662, z, 0, 0, { y: Q.y, k: z > 0 ? 1 : 0 });
    // cranes stand on the quay deck: keep their feet clear
    for (const z of [-70, 25]) for (const x of [1644, 1680]) S.taken.push([x, z, 9]);
    for (let z = Q.z0 + 6; z < Q.z1 - 4; z += 14) S.put('bollard', Q.x1 - 1.2, z, 0, 0, { y: Q.y });
    for (let z = Q.z0 + 12; z < Q.z1 - 4; z += 14) S.put('fender', Q.x1 + 0.4, z, 0, 0, { y: Q.y });
    // container blocks between the warehouses / crane line and the quay
    let n = 0;
    for (let bz = -190; bz < 210; bz += 26) for (let bxx = 1122; bxx < 1600; bxx += 30) {
      const cxk = bxx + 12.5, czk = bz + 10.5;
      if (!S.ok(cxk, czk, 13, { minH: 3.5 })) continue;
      const hmax = 1 + Math.floor(R() * 4), cells = [];
      for (let i = 0; i < 2; i++) for (let j = 0; j < 8; j++) {
        if (R() < 0.08) continue;
        const h = Math.max(1, Math.min(4, hmax - (R() < 0.35 ? 1 : 0) - (j === 7 && R() < 0.5 ? 1 : 0)));
        const stack = [];
        for (let l = 0; l < h; l++) stack.push({ row: Math.floor(R() * ROWS), rust: R(), tint: 0.8 + R() * 0.25, dirt: R() });
        cells.push({ i, j, stack });
      }
      S.put('block', cxk, czk, 0, 13.5, { cells });
      for (const c of cells) {
        const x = cxk - 6.25 + c.i * 12.5, z = czk - 9.1 + c.j * 2.6;
        cols.push({ x0: x - 6.1, y0: 3.5, z0: z - 1.22, x1: x + 6.1, y1: 4.2 + c.stack.length * 2.6, z1: z + 1.22, mat: 'metal' });
      }
      n++;
    }
    // handling machines, trucks, floodlights, cabins in the lanes
    const kinds = ['stacker', 'stacker', 'forklift', 'truck', 'truck', 'forklift', 'cabin', 'stacker'];
    for (let i = 0, tries = 0; i < 44 && tries < 1500; tries++) {
      const x = 1120 + R() * 550, z = -195 + R() * 410, t = kinds[i % kinds.length];
      if (S.try(t, x, z, Math.floor(R() * 4) * PI / 2 + (R() - 0.5) * 0.3, t === 'cabin' ? 4 : 6, { minH: 3.5, road: t === 'truck' }, { k: Math.floor(R() * 1000) })) i++;
    }
    for (let i = 0, tries = 0; i < 14 && tries < 600; tries++) {
      const x = 1130 + R() * 540, z = -190 + R() * 400;
      if (S.try('mast', x, z, R() * PI * 2, 2, { minH: 3.5 }, { h: 30 })) i++;
    }
    void n;
    return S.items;
  }

  // ---------------- airport ----------------
  function airportPlan(rects) {
    const R = rng(9202), A = I.byId.airport, RW = I.RUNWAY, S = site(A.x, A.z, 560, rects);
    const y = RW.y, rz = (RW.z0 + RW.z1) / 2;
    // runway lights: edges, thresholds, approach bars
    for (let x = RW.x0; x <= RW.x1; x += 30) for (const z of [RW.z0 - 1.5, RW.z1 + 1.5]) S.put('light', x, z, 0, 0, { y, c: 'W' });
    for (let z = RW.z0; z <= RW.z1; z += 3) { S.put('light', RW.x0 - 1.5, z, 0, 0, { y, c: 'G' }); S.put('light', RW.x1 + 1.5, z, 0, 0, { y, c: 'R' }); }
    for (let k = 1; k <= 6; k++) S.put('approach', RW.x0 - 2 - k * 30, rz, 0, 0, { k });
    // taxiways from the apron to the runway: centre line and blue edge lights
    for (const tx of [A.x - 200, A.x + 120]) {
      S.put('taxi', tx, (RW.z1 + A.z - 90) / 2, 0, 0, { y, len: (A.z - 90) - RW.z1 + 6 });
      for (let z = RW.z1 + 6; z < A.z - 88; z += 12) for (const dx of [-12, 12]) S.put('light', tx + dx, z, 0, 0, { y, c: 'B' });
    }
    // apron: stands in front of the terminal, jet bridges, service vehicles
    for (const sx of [-1545, -1500, -1455]) {
      S.put('stand', sx, 34, 0, 0, { y });
      S.put('jetbridge', sx + 10, 72, 0, 0, { y });
      S.taken.push([sx, 34, 16]);
    }
    S.put('apronline', A.x - 30, 10, 0, 0, { y, len: 460 });
    const vk = ['tug', 'fuel', 'tug', 'catering', 'gpu', 'tug', 'fuel', 'stairs', 'gpu', 'tug'];
    for (let i = 0, tries = 0; i < 30 && tries < 1500; tries++) {
      const x = A.x - 250 + R() * 440, z = A.z - 18 + R() * 74, t = vk[i % vk.length];
      if (S.try(t, x, z, Math.floor(R() * 4) * PI / 2 + (R() - 0.5) * 0.4, t === 'fuel' || t === 'catering' ? 7 : 5, { minH: 3, road: true }, { k: Math.floor(R() * 1000) })) i++;
    }
    // ground near stands: cones and chocks
    for (const sx of [-1545, -1500, -1455]) for (let k = 0; k < 4; k++) S.put('cone', sx - 14 + k * 9, 14 + (k % 2) * 30, 0, 0, { y });
    // apron floodlight masts along the terminal side, ULD containers and dollies in rows
    for (let x = A.x - 240; x <= A.x + 180; x += 70) S.try('mast', x, A.z + 58, PI, 2, { minH: 3, road: true }, { h: 26 });
    for (let k = 0; k < 4; k++) { const x = A.x + 60 + k * 9; S.try('uld', x, A.z + 30, 0, 3, { minH: 3, road: true }, { k: k + 3 }); }
    S.put('windsock', A.x + 150, RW.z0 - 34, 0, 0, {});
    S.put('windsock', A.x - 330, RW.z1 + 30, 0, 0, {});
    // runway distance signs
    for (let x = RW.x0 + 150; x < RW.x1; x += 150) S.put('sign', x, RW.z1 + 14, 0, 0, { y, k: Math.round((RW.x1 - x) / 300) });
    // parallel taxiway between the runway and the apron: centre line, blue edge lights, signs, PAPI, ILS
    const pz = RW.z1 + 38;
    S.put('ptaxi', (RW.x0 + RW.x1) / 2, pz, 0, 0, { y, len: RW.x1 - RW.x0 - 80 });
    for (let x = RW.x0 + 40; x < RW.x1 - 40; x += 25) for (const dz of [-11, 11]) S.put('light', x, pz + dz, 0, 0, { y, c: 'B' });
    for (let x = RW.x0 + 90; x < RW.x1 - 60; x += 110) S.put('tsign', x, pz - 15, 0, 0, { y, k: Math.round(x) });
    S.put('papi', RW.x0 + 300, RW.z1 + 14, 0, 0, { y }); S.put('papi', RW.x1 - 300, RW.z0 - 14, PI, 0, { y });
    S.put('ils', RW.x1 + 50, rz, 0, 0, {}); S.put('glide', RW.x0 + 280, RW.z0 - 40, 0, 0, { y });
    for (const it of S.items) if (it.y === undefined || it.y === null) it.y = o3(it.x, it.z);
    return S.items;
  }

  // ---------------- beach ----------------
  function shoreWalk(id, near, maxD, step, fn) {
    const isl = I.byId[id], pts = I.coast(id, 360);
    for (let i = 0; i < pts.length; i += step) {
      const [px, pz] = pts[i];
      if (near && Math.hypot(px - near.x, pz - near.z) > maxD) continue;
      const nx = isl.x - px, nz = isl.z - pz, l = Math.hypot(nx, nz) || 1;
      fn(px, pz, nx / l, nz / l, i);
    }
  }
  function beachPlan(rects) {
    const R = rng(9303), BI = I.byId.beach, Z = I.zones.find(z => z.island === 'beach' && z.kind === 'beach'), S = site(BI.x, BI.z, 520, rects);
    S.put('sand', BI.x, BI.z, 0, 0, { id: 'beach' });
    shoreWalk('beach', { x: BI.x, z: BI.z + 200 }, 520, 3, (px, pz, nx, nz, i) => {
      const yaw = Math.atan2(nx, nz);
      // the waterline: boats pulled up, nets
      const db = 6 + R() * 8;
      if (R() < 0.55) S.try('fboat', px + nx * db, pz + nz * db, yaw + PI / 2 + (R() - 0.5) * 0.6, 4.5, { minH: 0.15, maxH: 3 }, { k: Math.floor(R() * 1000) });
      if (R() < 0.3) S.try('net', px + nx * (db + 6), pz + nz * (db + 6), R() * PI, 1.6, { minH: 0.3, maxH: 4 }, { k: Math.floor(R() * 1000) });
      // umbrellas and loungers a little up the sand
      const du = 22 + R() * 14;
      if (R() < 0.7) S.try('umbrella', px + nx * du, pz + nz * du, R() * PI * 2, 2.4, { minH: 0.6, maxH: 6 }, { k: Math.floor(R() * 1000) });
      if (i % 4 === 0) { const dt = 44 + R() * 16; S.try('stall', px + nx * dt, pz + nz * dt, yaw + PI, 4, { minH: 1, maxH: 9 }, { k: Math.floor(R() * 1000) }); }
      if (R() < 0.45) { const dp = 30 + R() * 50; S.try('palm', px + nx * dp, pz + nz * dp, R() * PI * 2, 1.2, { minH: 0.8 }, { k: Math.floor(R() * 1000), h: 7 + R() * 6 }); }
    });
    // around the dunes / promenade near the zone centre: a few stalls, palms and benches visible from the hill
    for (let i = 0, tries = 0; i < 110 && tries < 2000; tries++) {
      const a = PI * 0.15 + R() * PI * 0.7, r = 20 + R() * 330, x = Z.x + Math.cos(a) * r, z = Z.z + Math.sin(a) * r;
      const t = i % 5 === 0 ? 'stall' : i % 5 === 1 ? 'umbrella' : 'palm';
      if (S.try(t, x, z, R() * PI * 2, t === 'stall' ? 4 : 1.5, { minH: 0.8 }, { k: Math.floor(R() * 1000), h: 7 + R() * 6 })) i++;
    }
    return S.items;
  }

  // ---------------- village ----------------
  function villagePlan(rects) {
    const R = rng(9404), V = I.byId.village, S = site(V.x, V.z, 420, rects);
    S.put('sand', V.x, V.z, 0, 0, { id: 'village' });
    shoreWalk('village', null, 0, 4, (px, pz, nx, nz) => {
      const yaw = Math.atan2(nx, nz), db = 5 + R() * 7;
      if (R() < 0.6) S.try('fboat', px + nx * db, pz + nz * db, yaw + PI / 2 + (R() - 0.5) * 0.8, 4.5, { minH: 0.15, maxH: 3 }, { k: Math.floor(R() * 1000) });
      if (R() < 0.35) S.try('net', px + nx * (db + 5), pz + nz * (db + 5), R() * PI, 1.6, { minH: 0.3, maxH: 4 }, { k: Math.floor(R() * 1000) });
      if (R() < 0.5) { const dp = 18 + R() * 30; S.try('palm', px + nx * dp, pz + nz * dp, R() * PI * 2, 1.2, { minH: 0.6 }, { k: Math.floor(R() * 1000), h: 7 + R() * 6 }); }
    });
    const kinds = ['rack', 'rack', 'hut2', 'hay', 'fence', 'rack', 'palm', 'hut2', 'fence', 'clothes'];
    for (let i = 0, tries = 0; i < 44 && tries < 1200; tries++) {
      const a = R() * PI * 2, r = 15 + R() * 200, x = V.x + Math.cos(a) * r, z = V.z + Math.sin(a) * r, t = kinds[i % kinds.length];
      const rr = t === 'hut2' ? 4 : t === 'fence' ? 5 : t === 'rack' ? 4 : 1.8;
      if (S.try(t, x, z, R() * PI * 2, rr, { minH: 0.6 }, { k: Math.floor(R() * 1000), h: 7 + R() * 5 })) i++;
    }
    return S.items;
  }

  // ---------------- army ----------------
  function armyPlan(rects, cols) {
    const R = rng(9505), AR = I.byId.army, S = site(AR.x, AR.z, 300, rects), y = 4;
    const x0 = AR.x - 215, x1 = AR.x + 215, z0 = AR.z - 185, z1 = AR.z + 165;
    // sandbag walls: inside the perimeter near the corners and the gates, a few gun pits
    const sb = (x, z, len, yaw, h) => {
      const it = S.try('sandbags', x, z, yaw, len / 2, { minH: 3 }, { len, h: h || 1.2 });
      if (it) {
        const ex = Math.abs(Math.sin(yaw)) * len / 2 + 0.6, ez = Math.abs(Math.cos(yaw)) * len / 2 + 0.6; // yaw 0: wall along z? (built along local x)
        const hx = Math.abs(Math.cos(yaw)) * len / 2 + 0.6, hz = Math.abs(Math.sin(yaw)) * len / 2 + 0.6;
        void ex; void ez;
        cols.push({ x0: x - hx, y0: it.y - 0.3, z0: z - hz, x1: x + hx, y1: it.y + (h || 1.2), z1: z + hz, mat: 'dirt' });
      }
    };
    for (let i = 0; i < 10; i++) {
      const x = x0 + 30 + R() * (x1 - x0 - 60), z = z0 + 30 + R() * (z1 - z0 - 60);
      sb(x, z, 6 + R() * 8, R() < 0.5 ? 0 : PI / 2);
    }
    for (let i = 0, tries = 0; i < 6 && tries < 300; tries++) {
      const x = x0 + 20 + R() * (x1 - x0 - 40), z = z0 + 20 + R() * (z1 - z0 - 40);
      if (S.try('gunpit', x, z, R() * PI * 2, 4, { minH: 3 })) i++;
    }
    // HESCO lines just inside the walls
    for (let x = x0 + 25; x < x1 - 25; x += 2.2) if (R() < 0.85) S.try('hesco', x, z0 + 4, 0, 0, { minH: 3 });
    for (let z = z0 + 25; z < z1 - 25; z += 2.2) if (R() < 0.85) S.try('hesco', x1 - 4, z, 0, 0, { minH: 3 });
    const vk = ['armytruck', 'jeep', 'armytruck', 'jeep', 'apc', 'watertank', 'armytruck', 'tent', 'tent', 'jeep', 'apc', 'tent'];
    for (let i = 0, tries = 0; i < 22 && tries < 1200; tries++) {
      const x = x0 + 20 + R() * (x1 - x0 - 40), z = z0 + 20 + R() * (z1 - z0 - 40), t = vk[i % vk.length];
      if (S.try(t, x, z, Math.floor(R() * 4) * PI / 2 + (R() - 0.5) * 0.2, t === 'tent' ? 4.5 : t === 'watertank' ? 3 : 4.5, { minH: 3 }, { k: Math.floor(R() * 1000) })) i++;
    }
    S.try('flag', AR.x - 20, AR.z - 10, 0, 2, { minH: 3 }) || S.try('flag', AR.x + 30, AR.z - 40, 0, 2, { minH: 3 });
    S.try('parade', AR.x - 30, AR.z - 60, 0, 22, { minH: 3, overlap: false }, { y });
    for (let i = 0, tries = 0; i < 6 && tries < 300; tries++) {
      const x = x0 + 15 + R() * (x1 - x0 - 30), z = z0 + 15 + R() * (z1 - z0 - 30);
      if (S.try('mast', x, z, R() * PI * 2, 2, { minH: 3 }, { h: 18 })) i++;
    }
    return S.items;
  }

  // ---------------- AERD ----------------
  function aerdPlan(rects, cols) {
    const R = rng(9606), L = I.LAUNCH, Z = I.zones.find(z => z.kind === 'aerd'), S = site(Z.x, Z.z, 260, rects);
    const tank = (t, x, z, r, h) => {
      const it = S.try(t, x, z, 0, r + 1, { minH: L.y - 2 }, { r, h });
      if (it) cols.push({ x0: x - r, y0: it.y - 0.5, z0: z - r, x1: x + r, y1: it.y + h, z1: z + r, mat: 'metal' });
      return it;
    };
    tank('vtank', L.x - 70, L.z - 48, 5, 16); tank('vtank', L.x - 58, L.z - 48, 5, 16);
    tank('sphere', L.x - 70, L.z + 50, 6, 13); tank('sphere', L.x - 55, L.z + 54, 6, 13);
    tank('vtank', Z.x + 10, Z.z + 55, 4, 12); tank('vtank', Z.x + 22, Z.z + 55, 4, 12); tank('vtank', Z.x + 34, Z.z + 55, 4, 12);
    // pipe rack from the tank farm to the pad
    for (let x = L.x - 50; x < L.x - 18; x += 6) S.try('piperack', x, L.z - 30, 0, 0, { minH: L.y - 2, road: true, overlap: true }, { len: 6 });
    for (let x = Z.x + 40; x < L.x - 50; x += 6) S.try('piperack', x, L.z - 30, 0, 0, { minH: L.y - 2, road: true, overlap: true }, { len: 6 });
    for (const [dx, dz] of [[-52, -52], [52, -52], [-52, 52], [52, 52]]) S.try('mast', L.x + dx, L.z + dz, Math.atan2(-dx, -dz), 2, { minH: L.y - 2, overlap: true }, { h: 70, lightning: true });
    for (let i = 0, tries = 0; i < 5 && tries < 200; tries++) {
      const x = Z.x - 70 + R() * 140, z = Z.z - 70 + R() * 140;
      if (S.try('mast', x, z, R() * PI * 2, 2, { minH: L.y - 2 }, { h: 22 })) i++;
    }
    for (let i = 0, tries = 0; i < 6 && tries < 300; tries++) {
      const x = Z.x - 70 + R() * 160, z = Z.z - 70 + R() * 140;
      if (S.try(i % 2 ? 'fuel' : 'cabin', x, z, Math.floor(R() * 4) * PI / 2, 6, { minH: L.y - 2 }, { k: Math.floor(R() * 1000) })) i++;
    }
    return S.items;
  }

  // ======================================================================================================
  // builders: item -> geometry. Buffers per material: s (standard), m (metal), b (containers, atlas), g (glow),
  // c (cloth, double sided), k (markings), sand (vertex alpha blanket)
  // ======================================================================================================
  function newBufs() { return { s: buf(), m: buf(), b: buf(), g: buf(), c: buf(), k: buf(), sand: buf(), sg: buf(), gl: buf(), isg: buf() }; }
  const BUILD = {};

  // ---------- port ----------
  BUILD.quay = (Z, it) => {
    const F = frame(it.x, 0, it.z, 0), w = it.w, d = it.d;
    bx(Z.s, F, 0, -4, 0, w, it.y + 4, d, C.concrete);
    bx(Z.s, F, w / 2 - 0.4, it.y - 0.01, 0, 0.8, 0.25, d, sc(C.concrete, 1.15)); // cope edge
    flat(Z.k, F, w / 2 - 2.2, 0, 0.25, d, C.yellow, 0, it.y + 0.02);
    flat(Z.k, F, -w / 2 + 6, 0, 0.2, d, C.white, 0, it.y + 0.02);
    // crane rails
    for (const x of [1644, 1680]) flat(Z.k, F, x - it.x, 0, 0.35, d, C.dsteel, 0, it.y + 0.03);
    // weathering streaks on the quay face
    const R = rng(77);
    for (let z = -d / 2 + 3; z < d / 2; z += 5 + R() * 6) bx(Z.s, F, w / 2 + 0.02, -0.5, z, 0.04, it.y - 0.5 + R() * 0.3, 0.6 + R(), sc(C.conc2, 0.6 + R() * 0.2));
  };
  BUILD.bollard = (Z, it) => { const F = frame(it.x, it.y, it.z); cyl(Z.m, F, 0.28, 0.55, 8, C.dsteel); cyl(Z.m, sub(F, 0, 0.55, 0), 0.38, 0.12, 8, C.dsteel); };
  BUILD.fender = (Z, it) => { const F = frame(it.x, it.y, it.z); bx(Z.s, F, 0.2, -2.4, 0, 0.5, 2.2, 1.6, C.tyre); hcyl(Z.s, F, 0.35, -1.4, 0, 0.55, 1.4, 10, C.tyre, PI / 2); };
  function container(Z, F, row, l, tint, rust, dirt, len) {
    const uv = rowUV(row), L = len || 12.2, u = uv.side, d = uv.door;
    const sideUV = L < 7 ? [u[0], u[1], u[0] + (u[2] - u[0]) * 0.5, u[3]] : u;
    const col = mix([tint, tint, tint], [tint * 0.75, tint * 0.55, tint * 0.4], rust * 0.35);
    box(Z.b, F, L, 2.59, 2.44, col, { pz: sideUV, nz: sideUV, px: d, nx: d, py: uv.top }, true);
    // corner castings and bottom rails
    if (l === 0 || dirt > 0.7) for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(Z.m, F, sx * (L / 2 - 0.09), 0, sz * 1.13, 0.2, 0.2, 0.2, C.dsteel);
  }
  BUILD.block = (Z, it) => {
    const F = frame(it.x, it.y0 !== undefined ? it.y0 : 4.2, it.z, 0);
    for (const c of it.cells) {
      const x = -6.25 + c.i * 12.5, z = -9.1 + c.j * 2.6;
      c.stack.forEach((s, l) => container(Z, sub(F, x, l * 2.6, z, c.i ? PI : 0), s.row, l, s.tint, s.rust, s.dirt));
      // lashing / reefer details on some stacks
      if (c.stack.length && c.stack[0].dirt > 0.85) bx(Z.m, F, x + 6.2, 0, z, 0.15, 2.4, 2.2, C.white);
    }
  };
  BUILD.ship = (Z, it) => {
    const F = frame(it.x, 0, it.z, Math.PI / 2), L = SHIP.L, B2 = SHIP.Bm / 2; // local x along the ship (+x = bow, toward -z)
    // hull: flat stern, long parallel body, pointed bow
    const hull = [[-L / 2, -B2], [L / 2 - 26, -B2], [L / 2 - 8, -B2 * 0.6], [L / 2, 0], [L / 2 - 8, B2 * 0.6], [L / 2 - 26, B2], [-L / 2, B2], [-L / 2 - 2, B2 * 0.7], [-L / 2 - 2, -B2 * 0.7]];
    const rev = (p) => p.slice().reverse().map(q => [q[0], -q[1]]); // outline helpers keep ccw from above in local space
    const H = rev(hull);
    prism(Z.m, F, H, -6, 1.2, [0.35, 0.05, 0.03]);           // antifouling red at the waterline
    prism(Z.m, F, H.map(q => [q[0] * 1.0, q[1] * 1.0]), 1.2, 9.6, [0.04, 0.09, 0.20]); // navy topsides
    prism(Z.m, F, H.map(q => [q[0] * 0.995, q[1] * 0.97]), 9.6, 10.4, C.white);       // sheer strake / bulwark
    // deck
    flat(Z.m, F, -4, 0, L - 30, SHIP.Bm - 2, [0.18, 0.12, 0.08], 0, 10.45);
    // name on both sides (painted white bands stand in for letters)
    for (const s of [-1, 1]) for (let k = 0; k < 9; k++) bx(Z.k, F, L / 2 - 34 + k * 1.6, 7.2, s * (B2 + 0.02), 1.1, 1.3, 0.05, C.white);
    // draft marks and boot top line
    for (const s of [-1, 1]) bx(Z.k, F, 0, 1.15, s * (B2 + 0.01), L - 30, 0.18, 0.04, C.white);
    // accommodation at the stern
    const A = sub(F, -L / 2 + 16, 10.4, 0);
    bx(Z.s, A, 0, 0, 0, 12, 16, 20, [0.85, 0.85, 0.82]);
    for (let f = 0; f < 6; f++) for (const s of [-1, 1]) bx(Z.k, A, 0, 1.2 + f * 2.5, s * 10.02, 10, 0.9, 0.05, C.glass);
    for (let f = 0; f < 6; f++) bx(Z.k, A, 6.02, 1.2 + f * 2.5, 0, 0.05, 0.9, 18, C.glass);
    bx(Z.s, A, 1, 16, 0, 9, 3, 26, [0.85, 0.85, 0.82]);             // bridge deck with wings
    bx(Z.k, A, 5.55, 16.8, 0, 0.05, 1.4, 25, C.glass);
    bx(Z.m, A, -4, 16, 0, 3.5, 9, 4.5, [0.70, 0.10, 0.05]);         // funnel
    bx(Z.m, A, -4, 25, 0, 3.6, 0.6, 4.6, C.black);
    bx(Z.m, A, 1, 19, 0, 0.3, 5, 0.3, C.white);                      // mast
    // lifeboat
    hcyl(Z.c, A, -2, 6, 10.6, 1.2, 7, 8, C.orange, 0);
    // cargo: container bays (stacks of 3-5 across the beam), hatch covers
    const R = rng(4242);
    for (let bay = 0; bay < 9; bay++) {
      const x = L / 2 - 34 - bay * 13.2;
      if (x < -L / 2 + 26) break;
      bx(Z.m, F, x, 10.4, 0, 12.6, 0.8, SHIP.Bm - 4, [0.20, 0.28, 0.20]);
      const tiers = 2 + Math.floor(R() * 4);
      for (let j = 0; j < 9; j++) {
        const z = -10.4 + j * 2.6, h = Math.max(1, tiers - (j === 0 || j === 8 ? 1 : 0) - (R() < 0.15 ? 1 : 0));
        for (let l = 0; l < h; l++) container(Z, sub(F, x, 11.2 + l * 2.6, z), Math.floor(R() * ROWS), l, 0.8 + R() * 0.25, R() * 0.6, R(), 12.2);
      }
      // lashing bridges between bays
      bx(Z.m, F, x - 6.8, 10.4, 0, 0.4, 2.6, SHIP.Bm - 4, C.yellow);
    }
    // forecastle, mooring winches, anchor hawse
    bx(Z.s, F, L / 2 - 16, 10.4, 0, 14, 1.8, 16, [0.15, 0.18, 0.15]);
    for (const s of [-1, 1]) { cyl(Z.m, sub(F, L / 2 - 14, 12.2, s * 4), 0.8, 1, 10, C.dsteel); bx(Z.m, F, L / 2 - 8, 6, s * (B2 * 0.55), 1.2, 1.2, 0.3, C.black); }
    // mooring lines to the bollards
    for (const [lx, qz] of [[L / 2 - 6, -70], [L / 2 - 20, -56], [-L / 2 + 4, 52], [-L / 2 + 18, 38]]) {
      const a = [lx, 10.3, -B2], w = [-(qz - it.z) - 0, 0, 0];
      void w;
      const tgt = [-(qz - it.z), 4.85, -(1686.8 - it.x)]; // local coords of the bollard (ship yaw = 90deg)
      // local x = -(world z - z0), local z = -(world x - x0)? derived from frame yaw +90: world x = x0 + lz, world z = z0 - lx
      beam(Z.m, F, a, [-(qz - it.z), 4.85, 1686.8 - it.x], 0.09, [0.70, 0.62, 0.40]);
      void tgt;
    }
  };
  BUILD.sts = (Z, it) => { // ship-to-shore crane: portal on the rails, boom out over the ship
    const F = frame(it.x, it.y, it.z, 0), c = it.k ? [0.08, 0.22, 0.48] : [0.80, 0.45, 0.04], d = sc(c, 0.75);
    const xs = [1644 - it.x, 1680 - it.x], zs = [-8, 8];
    for (const x of xs) for (const z of zs) {
      bx(Z.m, F, x, 0, z, 2.2, 1.6, 3.2, C.dsteel);          // bogie
      beam(Z.m, F, [x, 1.6, z], [x, 34, z * 0.9], 1.3, c);    // leg
      for (let k = 0; k < 4; k++) bx(Z.k, F, x, 1.6 + k * 0.6, z, 1.36, 0.3, 1.36, k % 2 ? C.black : C.yellow);
    }
    for (const x of xs) { beam(Z.m, F, [x, 12, -8], [x, 12, 8], 0.9, d); beam(Z.m, F, [x, 2, -8], [x, 22, 8], 0.4, d); }
    for (const z of zs) { beam(Z.m, F, [xs[0], 34, z * 0.9], [xs[1], 34, z * 0.9], 1.4, c); beam(Z.m, F, [xs[0], 22, z * 0.95], [xs[1], 22, z * 0.95], 0.9, d); }
    // boom: two girders from the backreach over the land to the tip over the ship, with lattice
    const x0 = xs[0] - 22, x1 = xs[1] + 58, y = 40;
    for (const z of [-3.2, 3.2]) {
      beam(Z.m, F, [x0, y, z], [x1, y, z], 1.1, c);
      beam(Z.m, F, [x0, y + 3, z], [xs[1] + 30, y + 3, z], 0.5, c);
      for (let x = x0; x < xs[1] + 28; x += 4) beam(Z.m, F, [x, y, z], [x + 4, y + 3, z], 0.2, d);
    }
    for (let x = x0; x < x1; x += 4) beam(Z.m, F, [x, y + 0.5, -3.2], [x, y + 0.5, 3.2], 0.25, d);
    // A-frame (apex) and forestays to the boom tip and backreach
    for (const z of [-3.6, 3.6]) { beam(Z.m, F, [xs[0], 34, z * 2], [xs[0] + 6, 62, z], 0.9, c); beam(Z.m, F, [xs[1], 34, z * 2], [xs[0] + 6, 62, z], 0.9, c); }
    for (const z of [-3.2, 3.2]) { beam(Z.m, F, [xs[0] + 6, 62, z], [x1 - 6, y + 1, z], 0.18, C.dsteel); beam(Z.m, F, [xs[0] + 6, 62, z], [xs[1] + 22, y + 1, z], 0.18, C.dsteel); beam(Z.m, F, [xs[0] + 6, 62, z], [x0, y + 1, z], 0.18, C.dsteel); }
    // machinery house on the backreach, operator cab and trolley, spreader hanging down
    bx(Z.s, F, x0 + 8, y + 1.1, 0, 14, 5, 9, [0.82, 0.82, 0.80]);
    bx(Z.m, F, xs[1] + 20, y - 3.5, 0, 4, 2.6, 3.4, [0.85, 0.85, 0.82]); bx(Z.k, F, xs[1] + 22.02, y - 3, 0, 0.05, 1.6, 3, C.glass);
    bx(Z.m, F, xs[1] + 26, y - 1, 0, 5, 1.2, 7, d);
    for (const z of [-1.5, 1.5]) beam(Z.m, F, [xs[1] + 26, y - 1, z], [xs[1] + 26, 20, z], 0.06, C.dsteel);
    bx(Z.m, F, xs[1] + 26, 19, 0, 3, 0.7, 12.4, C.yellow);
    // stair tower and walkway lamps
    beam(Z.m, F, [xs[0] + 1, 1.6, 8.8], [xs[0] + 1, 34, 8.8], 0.6, C.dsteel);
    bx(Z.g, F, x1 - 2, y - 0.6, 0, 0.6, 0.3, 0.6, C.lampW);
  };
  BUILD.stacker = (Z, it) => { // reach stacker with a container spreader
    const F = frame(it.x, it.y, it.z, it.yaw), c = (it.k % 3) ? [0.82, 0.55, 0.04] : [0.75, 0.12, 0.06];
    wheels(Z, F, [[-2.6, 1.6], [2.4, 1.6]], 0.85, 0.7, 1.7);
    bx(Z.m, F, 0, 0.6, 0, 8.4, 1.4, 3.2, c);
    bx(Z.m, F, -3.6, 2.0, 0, 1.4, 1.6, 3.0, sc(c, 0.8));               // counterweight
    bx(Z.m, F, 0.4, 2.0, 1.0, 1.8, 2.2, 1.4, sc(c, 0.9)); bx(Z.k, F, 1.32, 2.4, 1.0, 0.04, 1.4, 1.2, C.glass); // cab
    const B = sub(F, -2.4, 2.4, -0.4, 0, 0, 0.42), cr = Math.cos(0.42), sr = Math.sin(0.42);
    bx(Z.m, B, 4.5, 0, 0, 9, 0.9, 0.9, sc(c, 0.9)); bx(Z.m, B, 9.5, 0.1, 0, 3, 0.7, 0.7, sc(c, 0.7));
    const tx = -2.4 + 11 * cr - 0.4 * sr, ty = 2.4 + 11 * sr + 0.4 * cr;
    bx(Z.m, F, tx, ty - 0.9, -0.4, 2.6, 0.5, 6.0, C.yellow, PI / 2);
    bx(Z.g, F, 1.0, 4.2, 1.0, 0.3, 0.2, 0.3, C.lampY);
  };
  BUILD.forklift = (Z, it) => {
    const F = frame(it.x, it.y, it.z, it.yaw), c = [0.85, 0.55, 0.04];
    wheels(Z, F, [[-0.7, 0.55], [0.7, 0.55]], 0.32, 0.25, 0.6);
    bx(Z.m, F, 0, 0.3, 0, 2.2, 0.9, 1.2, c); bx(Z.m, F, -0.9, 0.3, 0, 0.6, 1.1, 1.2, C.dsteel);
    for (const z of [-0.5, 0.5]) for (const x of [-0.6, 0.5]) bx(Z.m, F, x, 1.2, z, 0.08, 1.1, 0.08, C.dsteel);
    bx(Z.m, F, -0.05, 2.3, 0, 1.3, 0.08, 1.15, C.dsteel);
    for (const z of [-0.4, 0.4]) bx(Z.m, F, 1.2, 0.05, z, 0.1, 2.6, 0.12, C.dsteel);
    for (const z of [-0.3, 0.3]) bx(Z.m, F, 1.8, 0.05, z, 1.2, 0.06, 0.12, C.dsteel);
    bx(Z.s, F, 1.85, 0.11, 0, 1.2, 0.14, 1.0, C.wood);
  };
  BUILD.truck = (Z, it) => { // terminal tractor with a skeletal trailer and a container
    const F = frame(it.x, it.y, it.z, it.yaw), cab = [[0.75, 0.75, 0.72], [0.10, 0.25, 0.55], [0.6, 0.1, 0.06]][it.k % 3];
    wheels(Z, F, [[5.6, 1.1], [4.0, 1.1], [-3.4, 1.1], [-4.6, 1.1]], 0.5, 0.35, 1.0);
    bx(Z.m, F, 5.0, 0.55, 0, 3.0, 0.4, 2.2, C.dsteel);
    bx(Z.m, F, 5.6, 0.95, 0, 1.9, 2.1, 2.4, cab); bx(Z.k, F, 6.56, 1.9, 0, 0.04, 0.9, 2.1, C.glass);
    bx(Z.m, F, -0.6, 1.0, 0, 9.4, 0.3, 2.2, C.dsteel);
    if (it.k % 4) container(Z, sub(F, -0.6, 1.3, 0), it.k % ROWS, 0, 0.9, (it.k % 7) / 7, 0.5);
  };
  BUILD.cabin = (Z, it) => { // site office cabin on blocks
    const F = frame(it.x, it.y, it.z, it.yaw), c = [[0.80, 0.80, 0.76], [0.55, 0.62, 0.65], [0.70, 0.60, 0.40]][it.k % 3];
    bx(Z.s, F, 0, 0, 0, 6, 0.3, 2.4, C.conc2);
    bx(Z.s, F, 0, 0.3, 0, 6, 2.6, 2.4, c); bx(Z.s, F, 0, 2.9, 0, 6.2, 0.12, 2.6, sc(c, 0.8));
    for (const x of [-1.8, 1.2]) bx(Z.k, F, x, 1.3, 1.22, 1.1, 0.9, 0.04, C.glass);
    bx(Z.s, F, -0.2, 0.3, 1.22, 0.9, 2.0, 0.04, sc(c, 0.6)); bx(Z.m, F, 2.2, 2.0, -1.3, 0.9, 0.5, 0.3, C.white);
  };
  BUILD.mast = (Z, it) => { // floodlight / lightning mast
    const F = frame(it.x, it.y, it.z, it.yaw), h = it.h || 30;
    if (it.lightning) {
      for (const [x, z] of [[-1.2, -1.2], [1.2, -1.2], [1.2, 1.2], [-1.2, 1.2]]) beam(Z.m, F, [x, 0, z], [x * 0.3, h, z * 0.3], 0.25, [0.55, 0.55, 0.56]);
      for (let y = 3; y < h; y += 3) { const k = 1 - y / h * 0.7; beam(Z.m, F, [-1.2 * k, y, -1.2 * k], [1.2 * k, y + 3, 1.2 * k], 0.12, [0.5, 0.5, 0.5]); }
      bx(Z.g, F, 0, h, 0, 0.4, 0.4, 0.4, C.lampR);
    } else {
      cyl(Z.m, F, 0.45, 1.0, 8, C.conc2); cyl(Z.m, F, 0.3, h, 8, C.steel, 0.18);
      for (let y = 6; y < h - 2; y += 2.4) bx(Z.m, F, 0.32, y, 0, 0.1, 0.06, 0.5, C.dsteel);
    }
    const head = sub(F, 0, h, 0);
    bx(Z.m, head, 0, 0, 0, 0.5, 0.25, 4.2, C.dsteel); bx(Z.m, head, 0, 1.1, 0, 0.5, 0.25, 4.2, C.dsteel);
    for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) {
      const L = sub(head, 0.3, 0.3 + r * 1.1, -1.5 + k, 0, 0.5);
      bx(Z.m, L, 0, -0.35, 0, 0.35, 0.7, 0.8, C.dsteel); bx(Z.g, L, 0.18, -0.3, 0, 0.03, 0.6, 0.7, C.lampW);
    }
  };
  function wheels(Z, F, axles, r, w, half) {
    for (const [x, hz] of axles) for (const s of [-1, 1]) {
      const W = sub(F, x, r, s * half, 0, PI / 2);
      cyl(Z.s, sub(W, 0, -w / 2, 0), r, w, 10, C.tyre, r, 2);
      cyl(Z.m, sub(W, 0, s > 0 ? w / 2 : -w / 2 - 0.01, 0), r * 0.55, 0.01, 8, C.steel);
      void hz;
    }
  }

  // ---------- airport ----------
  BUILD.light = (Z, it) => {
    const F = frame(it.x, it.y, it.z), c = { W: C.lampW, G: C.lampG, R: C.lampR, B: C.lampB }[it.c];
    cyl(Z.m, F, 0.12, 0.25, 6, C.dsteel); bx(Z.g, F, 0, 0.25, 0, 0.18, 0.14, 0.18, c);
  };
  BUILD.approach = (Z, it) => {
    const y = I.heightAt(it.x, it.z), F = frame(it.x, Math.max(y, 0), it.z, PI / 2), h = Math.max(0.6, 4.8 - y + 0.4);
    bx(Z.m, F, 0, 0, 0, 0.3, h, 0.3, C.white);
    bx(Z.m, F, 0, h, 0, it.k === 3 ? 22 : 9, 0.2, 0.2, C.dsteel);
    for (let x = -4; x <= 4; x += 1) bx(Z.g, F, x, h + 0.2, 0, 0.2, 0.18, 0.2, C.lampW);
    if (it.k === 3) for (const x of [-10, -8, 8, 10]) bx(Z.g, F, x, h + 0.2, 0, 0.2, 0.18, 0.2, C.lampW);
  };
  BUILD.taxi = (Z, it) => {
    const F = frame(it.x, it.y, it.z);
    flat(Z.k, F, 0, 0, 0.3, it.len, C.yellow, 0, 0.03);
    for (const s of [-1, 1]) flat(Z.k, F, s * 11.5, 0, 0.18, it.len, C.yellow, 0, 0.03);
    // hold short bars at the runway end
    for (let k = 0; k < 4; k++) flat(Z.k, F, 0, it.len / 2 - 6 - k * 0.6 - (k > 1 ? 0.6 : 0), 22, 0.2, C.yellow, 0, 0.035);
    // taxiway sign
    const G = sub(F, 15, 0, it.len / 2 - 10);
    bx(Z.m, G, 0, 0, 0, 0.1, 0.5, 0.1, C.dsteel); bx(Z.s, G, 0, 0.5, 0, 2.4, 0.8, 0.3, C.black); bx(Z.k, G, 0, 0.62, 0.16, 1.6, 0.56, 0.02, C.yellow);
  };
  BUILD.stand = (Z, it) => {
    const F = frame(it.x, it.y, it.z);
    flat(Z.k, F, 0, -6, 0.3, 74, C.yellow, 0, 0.03);                         // lead-in line
    flat(Z.k, F, 0, 26, 6, 0.4, C.yellow, 0, 0.035);                         // stop bar
    flat(Z.k, F, 0, -4, 34, 0.25, [0.6, 0.06, 0.04], 0, 0.03);                 // safety line
    for (const s of [-1, 1]) flat(Z.k, F, s * 17, -4, 0.25, 60, [0.6, 0.06, 0.04], 0, 0.03);
    for (let k = 0; k < 6; k++) flat(Z.k, F, -16 + k * 6.4, 32, 3.2, 3.2, k % 2 ? C.white : [0.6, 0.06, 0.04], 0, 0.032); // equipment area hatching
  };
  BUILD.apronline = (Z, it) => {
    const F = frame(it.x, it.y, it.z);
    for (let x = -it.len / 2; x < it.len / 2; x += 6) flat(Z.k, F, x, -72, 3.6, 0.25, C.yellow, 0, 0.03);
    flat(Z.k, F, 0, -60, it.len, 0.3, C.yellow, 0, 0.03);
    flat(Z.k, F, 0, 10, it.len, 0.25, C.white, 0, 0.03);
  };
  BUILD.jetbridge = (Z, it) => { // rotunda at the terminal, tunnel sloping out, drive unit, cab
    const F = frame(it.x, it.y, it.z, 0), ty = 4.6, c = [0.72, 0.73, 0.74];
    cyl(Z.m, sub(F, 0, 0, 0), 0.8, ty, 10, C.steel); cyl(Z.s, sub(F, 0, ty, 0), 2.2, 3.4, 12, c);
    const T = sub(F, 0, ty + 0.2, 0, PI + 0.25, -0.03);
    bx(Z.s, T, 0, 0, 13, 3.0, 3.0, 24, c);
    for (let z = 2; z < 25; z += 2.6) bx(Z.k, T, 1.52, 1.1, z, 0.03, 1.0, 1.6, C.glass);
    for (let z = 3; z < 25; z += 6) bx(Z.m, T, 0, 3.0, z, 3.1, 0.12, 0.25, C.dsteel);
    const end = ap(T, 0, 0, 24), lx = end[0] - F.t[0], lz = end[2] - F.t[2];
    bx(Z.m, F, lx, 0, lz, 0.5, ty + 0.2, 0.5, C.steel); bx(Z.m, F, lx, 0, lz, 3.4, 0.9, 1.4, C.dsteel);
    wheels(Z, sub(F, lx, 0, lz), [[0, 0.9]], 0.45, 0.35, 0.9);
    bx(Z.s, F, lx, ty, lz - 1.8, 4.2, 3.4, 3.6, c); bx(Z.c, F, lx, ty + 0.1, lz - 3.7, 3.6, 3.0, 0.3, C.black);
  };
  BUILD.tug = (Z, it) => { // baggage tractor with a cart train
    const F = frame(it.x, it.y, it.z, it.yaw), c = [[0.85, 0.55, 0.03], [0.80, 0.80, 0.78], [0.10, 0.30, 0.60]][it.k % 3];
    wheels(Z, F, [[0.8, 0.6], [-0.8, 0.6]], 0.32, 0.25, 0.65);
    bx(Z.m, F, 0, 0.35, 0, 2.6, 0.8, 1.4, c); bx(Z.m, F, -0.5, 1.15, 0, 0.9, 0.08, 1.3, C.dsteel);
    for (const s of [-1, 1]) bx(Z.m, F, -0.9, 1.15, s * 0.6, 0.06, 1.0, 0.06, C.dsteel); bx(Z.m, F, -0.5, 2.1, 0, 1.4, 0.06, 1.4, c);
    const n = 1 + it.k % 4;
    for (let i = 0; i < n; i++) {
      const x = -3.4 - i * 3.2;
      bx(Z.m, F, x + 1.4, 0.45, 0, 0.9, 0.06, 0.06, C.dsteel);
      wheels(Z, F, [[x + 0.8, 0.6], [x - 0.8, 0.6]], 0.2, 0.15, 0.6);
      bx(Z.m, F, x, 0.4, 0, 2.6, 0.12, 1.4, C.dsteel);
      for (const s of [-1, 1]) bx(Z.m, F, x, 0.5, s * 0.68, 2.6, 1.4, 0.04, C.dsteel); bx(Z.m, F, x, 1.9, 0, 2.7, 0.08, 1.5, [0.10, 0.25, 0.50]);
      if ((it.k + i) % 2) for (let b = 0; b < 4; b++) bx(Z.s, F, x - 0.9 + b * 0.6, 0.52, ((b * 7 + it.k) % 3 - 1) * 0.35, 0.5, 0.3 + (b % 2) * 0.15, 0.35, PAINT[(b + it.k) % PAINT.length]);
    }
  };
  BUILD.fuel = (Z, it) => {
    const F = frame(it.x, it.y, it.z, it.yaw), cab = [0.85, 0.85, 0.82];
    wheels(Z, F, [[3.2, 1.0], [-1.6, 1.0], [-3.0, 1.0]], 0.5, 0.35, 1.0);
    bx(Z.m, F, 0, 0.5, 0, 8.2, 0.35, 2.0, C.dsteel);
    bx(Z.m, F, 3.3, 0.85, 0, 1.9, 2.1, 2.4, cab); bx(Z.k, F, 4.26, 1.85, 0, 0.04, 0.9, 2.1, C.glass);
    hcyl(Z.m, F, -0.9, 2.25, 0, 1.25, 5.6, 14, [0.82, 0.82, 0.80], 0);
    bx(Z.k, F, -0.9, 2.1, 1.26, 5.2, 0.3, 0.02, C.red); bx(Z.k, F, -0.9, 2.1, -1.26, 5.2, 0.3, 0.02, C.red);
    bx(Z.m, F, -0.9, 3.45, 0, 4.6, 0.12, 0.5, C.dsteel); bx(Z.m, F, -3.8, 1.0, 0.8, 0.5, 0.6, 0.6, C.dsteel);
  };
  BUILD.catering = (Z, it) => {
    const F = frame(it.x, it.y, it.z, it.yaw);
    wheels(Z, F, [[2.6, 1.0], [-2.2, 1.0]], 0.5, 0.35, 1.0);
    bx(Z.m, F, 0, 0.5, 0, 7.2, 0.35, 2.0, C.dsteel);
    bx(Z.m, F, 2.8, 0.85, 0, 1.6, 2.0, 2.4, [0.85, 0.85, 0.82]); bx(Z.k, F, 3.61, 1.85, 0, 0.04, 0.8, 2.1, C.glass);
    for (const x of [-1.6, 0.4]) beam(Z.m, F, [x, 0.9, 0], [x + 1.6, 2.8, 0], 0.15, C.yellow);
    bx(Z.s, F, -0.7, 2.9, 0, 4.6, 2.6, 2.4, [0.88, 0.88, 0.86]); bx(Z.k, F, -0.7, 3.8, 1.21, 4.0, 0.5, 0.02, [0.10, 0.25, 0.55]);
  };
  BUILD.gpu = (Z, it) => {
    const F = frame(it.x, it.y, it.z, it.yaw);
    wheels(Z, F, [[0.7, 0.4], [-0.7, 0.4]], 0.25, 0.18, 0.55);
    bx(Z.m, F, 0, 0.3, 0, 2.0, 1.1, 1.1, [0.80, 0.80, 0.78]); bx(Z.m, F, 0.8, 0.3, 0, 0.4, 1.1, 1.1, [0.85, 0.55, 0.03]);
    bx(Z.m, F, 1.5, 0.35, 0, 1.0, 0.08, 0.08, C.dsteel);
  };
  BUILD.stairs = (Z, it) => {
    const F = frame(it.x, it.y, it.z, it.yaw);
    wheels(Z, F, [[1.8, 0.9], [-1.4, 0.9]], 0.4, 0.3, 0.9);
    bx(Z.m, F, 0, 0.5, 0, 5.4, 0.4, 1.8, [0.85, 0.85, 0.82]); bx(Z.m, F, 2.2, 0.8, 0, 1.4, 1.6, 1.8, [0.85, 0.85, 0.82]);
    for (let k = 0; k < 12; k++) bx(Z.m, F, -2.4 + k * 0.33, 0.9 + k * 0.28, 0, 0.35, 0.08, 1.4, C.dsteel);
    for (const s of [-1, 1]) beam(Z.m, F, [-2.6, 1.8, s * 0.75], [1.4, 5.0, s * 0.75], 0.06, C.yellow);
  };
  BUILD.uld = (Z, it) => { // a dolly train of four ULD cargo containers
    const F = frame(it.x, it.y, it.z, it.yaw);
    for (let k = 0; k < 4; k++) {
      const x = (k - 1.5) * 2.4, G = sub(F, 0, 0, x);
      bx(Z.m, G, 0, 0.3, 0, 2.0, 0.15, 2.1, C.dsteel); wheels(Z, G, [[0.7, 0.5], [-0.7, 0.5]], 0.15, 0.1, 0.9);
      if ((k + it.k) % 3) { bx(Z.m, G, 0, 0.45, 0, 1.55, 1.6, 2.0, [0.72, 0.73, 0.74]); prism(Z.m, G, [[0.78, -1.0], [0.78, 1.0], [1.15, 1.0], [1.15, -1.0]].map(p => [p[0] - 0.4, p[1]]), 0.45, 1.0, [0.72, 0.73, 0.74]); bx(Z.k, G, -0.1, 0.6, 1.01, 1.2, 1.2, 0.02, [0.10, 0.25, 0.55]); }
    }
  };
  BUILD.ptaxi = (Z, it) => {
    const F = frame(it.x, it.y, it.z);
    flat(Z.k, F, 0, 0, it.len, 0.3, C.yellow, 0, 0.03);
    for (const s of [-1, 1]) flat(Z.k, F, 0, s * 11, it.len, 0.15, C.yellow, 0, 0.03);
    for (let x = -it.len / 2; x < it.len / 2; x += 9) flat(Z.k, F, x, 0, 4.5, 0.15, C.white, 0, 0.032); // worn rubber / joints
  };
  BUILD.tsign = (Z, it) => { // taxiway guidance sign: black/yellow panels on a frangible stand
    const F = frame(it.x, it.y, it.z), n = 2 + it.k % 2;
    for (const x of [-n * 0.6, n * 0.6]) bx(Z.m, F, x, 0, 0, 0.1, 0.5, 0.1, C.dsteel);
    bx(Z.s, F, 0, 0.5, 0, n * 1.6, 1.0, 0.4, C.black);
    for (let k = 0; k < n; k++) for (const s of [-1, 1]) bx(Z.k, F, -n * 0.8 + 0.8 + k * 1.6, 0.6, s * 0.21, 1.4, 0.8, 0.02, k % 2 ? C.black : C.yellow);
    for (let k = 0; k < n; k++) for (const s of [-1, 1]) bx(Z.k, F, -n * 0.8 + 0.8 + k * 1.6, 0.8, s * 0.225, 0.5, 0.4, 0.02, k % 2 ? C.yellow : C.black);
  };
  BUILD.papi = (Z, it) => {
    const F = frame(it.x, it.y, it.z, it.yaw);
    for (let k = 0; k < 4; k++) { const G = sub(F, -6 + k * 4, 0, 0); bx(Z.m, G, 0, 0, 0, 1.4, 0.7, 1.0, [0.8, 0.8, 0.78]); bx(Z.g, G, -0.71, 0.3, 0, 0.03, 0.25, 0.6, k < 2 ? C.lampW : C.lampR); }
  };
  BUILD.ils = (Z, it) => { // localizer antenna array beyond the runway end
    const y = I.heightAt(it.x, it.z), F = frame(it.x, Math.max(y, 0), it.z, PI / 2);
    bx(Z.s, F, 0, 0, 0, 34, 0.3, 4, C.concrete);
    for (let x = -16; x <= 16; x += 2) { bx(Z.m, F, x, 0.3, 0, 0.12, 2.6, 0.12, C.white); bx(Z.m, F, x, 2.6, 0, 0.6, 0.2, 1.6, C.red); }
    bx(Z.s, F, 0, 0.3, -6, 3, 2.6, 2.5, [0.8, 0.8, 0.78]);
  };
  BUILD.glide = (Z, it) => { // glide slope mast with a shelter
    const F = frame(it.x, it.y, it.z);
    bx(Z.s, F, 3, 0, 0, 3, 2.6, 2.5, [0.8, 0.8, 0.78]);
    for (let k = 0; k < 5; k++) bx(Z.m, F, 0, k * 3, 0, 0.5, 3, 0.5, k % 2 ? C.white : C.orange);
    for (const y of [5, 9, 13]) bx(Z.m, F, 0, y, -0.5, 1.6, 0.6, 0.3, C.white);
  };
  BUILD.cone = (Z, it) => { const F = frame(it.x, it.y, it.z); bx(Z.s, F, 0, 0, 0, 0.4, 0.04, 0.4, C.orange); cyl(Z.s, F, 0.15, 0.7, 6, C.orange, 0.03); };
  BUILD.windsock = (Z, it) => {
    const y = I.heightAt(it.x, it.z), F = frame(it.x, y, it.z, 0.9);
    bx(Z.s, F, 0, 0, 0, 3, 0.3, 3, C.concrete); cyl(Z.m, F, 0.08, 6.5, 6, C.white);
    const S = sub(F, 0, 6.3, 0, 0, 0, -PI / 2 + 0.25);
    for (let k = 0; k < 5; k++) cyl(Z.c, sub(S, 0, k * 0.7, 0), 0.45 - k * 0.06, 0.7, 10, k % 2 ? C.white : C.orange, 0.39 - k * 0.06, false);
  };
  BUILD.sign = (Z, it) => {
    const F = frame(it.x, it.y, it.z);
    bx(Z.s, F, 0, 0, 0, 1.4, 1.0, 0.3, C.black);
    for (let k = 0; k < Math.max(1, it.k); k++) bx(Z.k, F, -0.3 + k * 0.25, 0.25, 0.16, 0.12, 0.5, 0.02, C.white);
  };

  // ---------- beach / village ----------
  BUILD.sand = (Z, it) => { // terrain-hugging sand blanket along the shore, vertex alpha fades it inland
    const isl = I.byId[it.id], R = isl.R * 1.2, st = 5, B = Z.sand, N = Math.ceil(2 * R / st), x0 = isl.x - R, z0 = isl.z - R;
    const full = it.id === 'beach' ? 110 : 26, fade = it.id === 'beach' ? 60 : 20;
    const cst = I.coast(it.id, 240), H = new Float32Array((N + 1) * (N + 1)), Al = new Float32Array((N + 1) * (N + 1));
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const x = x0 + i * st, z = z0 + j * st, h = I.heightAt(x, z), k = j * (N + 1) + i;
      H[k] = h;
      if (h < -1.5 || h > 9) { Al[k] = 0; continue; }
      let d = 1e9; for (const p of cst) { const q = (p[0] - x) * (p[0] - x) + (p[1] - z) * (p[1] - z); if (q < d) d = q; }
      d = Math.sqrt(d); if (h < 0.3) d = 0;
      Al[k] = Math.max(0, Math.min(1, 1 - (d - full) / fade)) * Math.max(0, Math.min(1, (9 - h) / 2));
    }
    const at = (i, j) => H[Math.min(N, Math.max(0, j)) * (N + 1) + Math.min(N, Math.max(0, i))];
    const V = (i, j) => {
      const k = j * (N + 1) + i, x = x0 + i * st, z = z0 + j * st, h = H[k];
      const hx = at(i + 1, j) - at(i - 1, j), hz = at(i, j + 1) - at(i, j - 1), l = Math.hypot(hx, 2 * st, hz);
      const n = I.vnoise ? I.vnoise(x * 0.06, z * 0.06, 7) : 0.5, wet = h < 0.9 ? 0.6 : 1;
      const c = sc([0.66, 0.53, 0.33], wet * (0.86 + n * 0.22));
      return { p: [x, Math.max(h, -0.8) + 0.05, z], n: [-hx / l, 2 * st / l, -hz / l], c, a: Al[k] };
    };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * (N + 1) + i;
      if (Al[k] <= 0 && Al[k + 1] <= 0 && Al[k + N + 1] <= 0 && Al[k + N + 2] <= 0) continue;
      const v = [V(i, j), V(i + 1, j), V(i + 1, j + 1), V(i, j + 1)];
      for (const [a, b, c] of [[0, 3, 2], [0, 2, 1]]) for (const q of [v[a], v[b], v[c]]) { B.p.push(q.p[0], q.p[1], q.p[2]); B.n.push(q.n[0], q.n[1], q.n[2]); B.c.push(q.c[0], q.c[1], q.c[2], q.a); B.u.push(0, 0); }
      B.tris += 2;
    }
    B.alpha = true;
  };
  function boatHull(Z, F, L, W, col, k) { // a Bay-of-Bengal wooden boat: pointed both ends, high prow
    const pts = [[-L / 2, 0], [-L / 2 + L * 0.2, -W / 2], [L / 2 - L * 0.25, -W / 2], [L / 2, 0], [L / 2 - L * 0.25, W / 2], [-L / 2 + L * 0.2, W / 2]];
    prism(Z.s, F, pts, 0, 0.35, sc(C.wood, 0.6));
    prism(Z.s, F, pts.map(p => [p[0] * 1.02, p[1] * 1.06]), 0.35, 0.95, col, sc(C.wood, 0.75));
    flat(Z.s, F, 0, 0, L * 0.7, W * 0.85, sc(C.wood, 0.45), 0, 0.96);
    bx(Z.k, F, 0, 0.62, W * 0.53, L * 0.6, 0.12, 0.02, k % 2 ? C.white : C.yellow); bx(Z.k, F, 0, 0.62, -W * 0.53, L * 0.6, 0.12, 0.02, k % 2 ? C.white : C.yellow);
    beam(Z.s, F, [L / 2 - 0.2, 0.9, 0], [L / 2 + 0.5, 2.1, 0], 0.18, col);          // raised prow
    beam(Z.s, F, [-L / 2 + 0.2, 0.9, 0], [-L / 2 - 0.3, 1.6, 0], 0.16, col);
    for (let x = -L / 2 + 1.5; x < L / 2 - 1.5; x += 1.6) bx(Z.s, F, x, 0.9, 0, 0.18, 0.08, W * 0.9, sc(C.wood, 0.8)); // thwarts
  }
  BUILD.fboat = (Z, it) => {
    const R = rng(it.k + 11), L = 7 + R() * 4, W = 1.8 + R() * 0.6, col = BOAT[it.k % BOAT.length];
    const y = Math.max(0.05, I.heightAt(it.x, it.z)), F = frame(it.x, y - 0.1, it.z, it.yaw);
    boatHull(Z, sub(F, 0, 0, 0, 0, 0, 0.05), L, W, col, it.k);
    if (R() < 0.6) { const T = sub(F, -L * 0.1, 0.95, 0); bx(Z.c, T, 0, 0.0, 0, L * 0.35, 0.05, W * 0.9, C.cloth); for (const s of [-1, 1]) beam(Z.c, T, [-L * 0.17, 0, s * W * 0.45], [0, 1.1, s * 0.0], 0.05, C.bamboo); bx(Z.c, T, 0, 1.0, 0, L * 0.36, 0.08, W * 1.0, [0.35, 0.25, 0.12]); }
    if (R() < 0.5) { beam(Z.s, F, [L * 0.15, 0.9, 0], [L * 0.15, 5.5, 0], 0.12, C.bamboo); }
    if (R() < 0.5) for (let i = 0; i < 3; i++) bx(Z.c, F, -L * 0.3 + i * 0.5, 0.96, 0.2, 0.6, 0.25 + i * 0.05, 0.6, C.net);
  };
  BUILD.net = (Z, it) => {
    const F = frame(it.x, Math.max(0, I.heightAt(it.x, it.z)), it.z, it.yaw), R = rng(it.k + 3);
    for (let i = 0; i < 5; i++) bx(Z.c, F, (R() - 0.5) * 2, 0, (R() - 0.5) * 2, 1.2 + R(), 0.25 + R() * 0.25, 1 + R(), mix(C.net, [0.35, 0.2, 0.1], R() * 0.5), R() * 3);
    for (let i = 0; i < 6; i++) bx(Z.s, F, (R() - 0.5) * 3, 0.2, (R() - 0.5) * 3, 0.15, 0.15, 0.15, C.orange); // floats
  };
  BUILD.umbrella = (Z, it) => {
    const y = I.heightAt(it.x, it.z), F = frame(it.x, y, it.z, it.yaw), R = rng(it.k + 5), c = UMB[it.k % UMB.length], c2 = UMB[(it.k + 3) % UMB.length];
    const P = sub(F, 0, 0, 0, 0, 0.1, 0);
    cyl(Z.s, P, 0.04, 2.5, 5, C.white);
    for (let i = 0; i < 8; i++) { // canopy: 8 panels
      const a0 = i / 8 * 2 * PI, a1 = (i + 1) / 8 * 2 * PI, r = 1.6;
      tri(Z.c, P, [0, 2.75, 0], [Math.cos(a1) * r, 2.25, Math.sin(a1) * r], [Math.cos(a0) * r, 2.25, Math.sin(a0) * r], [0, 1, 0], i % 2 ? c : c2);
    }
    for (const s of [-1, 1]) { // loungers
      const L = sub(F, s * 1.3, 0, 1.2, (R() - 0.5) * 0.4);
      bx(Z.s, L, 0, 0.2, 0, 0.7, 0.08, 1.9, C.white); bx(Z.s, sub(L, 0, 0.25, -0.7, 0, -0.7), 0, 0, 0, 0.7, 0.08, 0.7, C.white);
      if (R() < 0.6) bx(Z.c, L, 0, 0.29, 0.1, 0.6, 0.02, 1.4, UMB[(it.k + 1) % UMB.length]);
    }
    if (R() < 0.5) bx(Z.s, F, 0.6, 0, -1.0, 0.5, 0.45, 0.35, C.white);
  };
  BUILD.stall = (Z, it) => { // tea stall: bamboo posts, tin roof, counter with a kettle, benches, a signboard
    const y = I.heightAt(it.x, it.z), F = frame(it.x, y, it.z, it.yaw), R = rng(it.k + 9);
    bx(Z.s, F, 0, -0.3, 0, 4.4, 0.45, 3.2, C.conc2);
    for (const [x, z] of [[-2, -1.4], [2, -1.4], [-2, 1.4], [2, 1.4]]) cyl(Z.s, sub(F, x, 0, z), 0.07, z < 0 ? 2.8 : 2.4, 5, C.bamboo);
    bx(Z.s, sub(F, 0, 2.5, 0, 0, -0.14), 0, 0, 0, 5, 0.06, 3.8, R() < 0.5 ? C.tin : C.rust);
    bx(Z.s, F, 0, 0, -0.8, 3.6, 1.0, 0.8, C.wood); bx(Z.s, F, 0, 1.0, -0.8, 3.7, 0.06, 0.9, sc(C.wood, 1.3));
    cyl(Z.m, sub(F, -1.0, 1.06, -0.8), 0.18, 0.3, 8, [0.6, 0.6, 0.58], 0.12); cyl(Z.m, sub(F, -0.5, 1.06, -0.8), 0.12, 0.35, 8, [0.4, 0.4, 0.4]);
    for (let k = 0; k < 6; k++) cyl(Z.s, sub(F, 0.2 + k * 0.22, 1.06, -0.7), 0.04, 0.1, 5, C.white);
    for (let k = 0; k < 5; k++) bx(Z.c, F, -1.6 + k * 0.6, 1.9, -1.35, 0.4, 0.5, 0.05, PAINT[(k + it.k) % PAINT.length]); // chips packets hanging
    for (const s of [-1, 1]) { bx(Z.s, F, s * 1.0, 0, 1.6, 1.8, 0.45, 0.35, C.wood); }
    bx(Z.s, F, 0, 2.55, -1.95, 3.0, 0.6, 0.05, UMB[it.k % UMB.length]); bx(Z.k, F, 0, 2.66, -1.98, 2.4, 0.36, 0.02, C.white);
    if (R() < 0.6) bx(Z.c, F, 2.6, 0, 0.2, 0.5, 0.7, 0.5, [0.25, 0.25, 0.3]);
  };
  BUILD.palm = (Z, it) => {
    const y = I.heightAt(it.x, it.z), R = rng(it.k + 21), h = it.h || 9, lean = 0.08 + R() * 0.22;
    let F = frame(it.x, y - 0.2, it.z, it.yaw);
    const segs = 6;
    for (let i = 0; i < segs; i++) {
      const r = 0.24 - i * 0.02;
      cyl(Z.s, F, r, h / segs + 0.05, 6, sc(C.trunk, 0.85 + (i % 2) * 0.15), r - 0.02, false);
      F = sub(F, 0, h / segs, 0, 0, lean / segs * (1 + i * 0.4));
    }
    const nf = 9;
    for (let i = 0; i < nf; i++) { // fronds: arched pair of tapered quads
      const a = i / nf * 2 * PI + R(), droop = 0.25 + R() * 0.5, len = 3.2 + R() * 1.2;
      const G = sub(F, 0, 0, 0, a, -0.45 + droop * 0.3);
      const G2 = sub(G, 0, 0, len * 0.5, 0, 0.55 + droop);
      const col = mix(C.palm, [0.30, 0.32, 0.08], R() * 0.4);
      quad(Z.c, G, [-0.05, 0, 0], [0.05, 0, 0], [0.55, 0, len * 0.5], [-0.55, 0, len * 0.5], [0, 1, 0], col);
      quad(Z.c, G2, [-0.55, 0, 0], [0.55, 0, 0], [0.05, 0, len * 0.55], [-0.05, 0, len * 0.55], [0, 1, 0], sc(col, 0.9));
    }
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.4; sphere(Z.s, sub(F, Math.cos(a) * 0.25, -0.3, Math.sin(a) * 0.25), 0.14, 5, 4, [0.25, 0.28, 0.06]); }
  };
  BUILD.rack = (Z, it) => { // fish drying rack: bamboo poles, rows of fish
    const y = I.heightAt(it.x, it.z), F = frame(it.x, y, it.z, it.yaw), R = rng(it.k + 31), L = 5 + R() * 3;
    for (const x of [-L / 2, 0, L / 2]) for (const z of [-0.7, 0.7]) cyl(Z.s, sub(F, x, 0, z), 0.05, 1.6, 5, C.bamboo);
    for (const z of [-0.7, -0.25, 0.25, 0.7]) beam(Z.s, F, [-L / 2, 1.5, z], [L / 2, 1.5, z], 0.06, C.bamboo);
    for (const z of [-0.25, 0.25]) beam(Z.s, F, [-L / 2, 1.0, z * 3], [L / 2, 1.0, z * 3], 0.05, C.bamboo);
    for (let x = -L / 2 + 0.2; x < L / 2; x += 0.24) for (const z of [-0.7, -0.25, 0.25, 0.7]) if (R() < 0.85) bx(Z.c, F, x, 1.0 + R() * 0.12, z, 0.1, 0.45, 0.02, mix(C.fish, [0.45, 0.35, 0.20], R() * 0.6));
  };
  BUILD.hut2 = (Z, it) => {
    const y = I.heightAt(it.x, it.z), F = frame(it.x, y, it.z, it.yaw), R = rng(it.k + 41), W = 4 + R() * 2, Dd = 3 + R();
    bx(Z.s, F, 0, -0.3, 0, W + 0.4, 0.6, Dd + 0.4, [0.40, 0.30, 0.18]);
    const wall = R() < 0.5 ? C.bamboo : [0.45, 0.32, 0.18];
    bx(Z.s, F, 0, 0.3, 0, W, 2.0, Dd, wall);
    for (let x = -W / 2 + 0.25; x < W / 2; x += 0.5) bx(Z.s, F, x, 0.3, Dd / 2 + 0.02, 0.06, 2.0, 0.04, sc(wall, 0.75));
    const roof = R() < 0.6 ? C.tin : C.rust;
    for (const s of [-1, 1]) bx(Z.s, sub(F, 0, 2.3, s * Dd / 4, 0, s * 0.42), 0, 0, 0, W + 0.6, 0.06, Dd / 2 / Math.cos(0.42) + 0.5, roof);
    bx(Z.s, F, 0.6, 0.3, Dd / 2 + 0.03, 0.8, 1.6, 0.04, [0.15, 0.10, 0.06]);
    if (R() < 0.5) { bx(Z.s, sub(F, 0, 2.0, Dd / 2 + 0.9, 0, 0.25), 0, 0, 0, W, 0.05, 1.8, roof); for (const s of [-1, 1]) cyl(Z.s, sub(F, s * W / 2.2, 0, Dd / 2 + 1.7), 0.05, 1.9, 5, C.bamboo); }
  };
  BUILD.hay = (Z, it) => { const y = I.heightAt(it.x, it.z), F = frame(it.x, y, it.z); cyl(Z.s, F, 0.08, 4, 5, C.bamboo); cyl(Z.s, F, 1.6, 1.6, 10, C.hay, 1.2); cyl(Z.s, sub(F, 0, 1.6, 0), 1.2, 1.6, 10, sc(C.hay, 0.9), 0.1); };
  BUILD.fence = (Z, it) => {
    const y = I.heightAt(it.x, it.z), F = frame(it.x, y, it.z, it.yaw), L = 9;
    for (let x = -L / 2; x <= L / 2; x += 1.5) cyl(Z.s, sub(F, x, 0, 0), 0.04, 1.3, 4, C.bamboo);
    for (const h of [0.4, 0.9, 1.2]) beam(Z.s, F, [-L / 2, h, 0], [L / 2, h, 0], 0.04, sc(C.bamboo, 0.9));
    for (let x = -L / 2; x < L / 2; x += 0.3) beam(Z.s, F, [x, 0.3, 0.03], [x + 0.6, 1.2, 0.03], 0.02, sc(C.bamboo, 0.75));
  };
  BUILD.clothes = (Z, it) => {
    const y = I.heightAt(it.x, it.z), F = frame(it.x, y, it.z, it.yaw), R = rng(it.k + 51);
    for (const x of [-3, 3]) cyl(Z.s, sub(F, x, 0, 0), 0.05, 2.0, 5, C.bamboo);
    beam(Z.s, F, [-3, 1.9, 0], [3, 1.9, 0], 0.02, C.black);
    for (let x = -2.6; x < 2.6; x += 0.7) bx(Z.c, F, x, 1.0 + R() * 0.3, 0, 0.55, 0.9 - R() * 0.3, 0.02, UMB[Math.floor(R() * UMB.length)]);
  };

  // ---------- army ----------
  BUILD.sandbags = (Z, it) => {
    const F = frame(it.x, it.y, it.z, it.yaw), L = it.len, rows = Math.round((it.h || 1.2) / 0.24);
    for (let r = 0; r < rows; r++) for (let x = -L / 2 + (r % 2) * 0.3; x < L / 2 - 0.3; x += 0.62) for (const z of [-0.3, 0.3]) {
      const G = sub(F, x + 0.3, r * 0.24, z, ((x * 7 + r) % 3 - 1) * 0.06);
      bx(Z.s, G, 0, 0, 0, 0.6, 0.24, 0.42, sc(C.sandbag, 0.85 + ((x * 13 + r * 5) % 5) * 0.05));
    }
  };
  BUILD.gunpit = (Z, it) => {
    const F = frame(it.x, it.y, it.z, it.yaw);
    for (let i = 0; i < 10; i++) {
      const a = i / 12 * 2 * PI, G = sub(F, Math.cos(a) * 3, 0, Math.sin(a) * 3, -a);
      for (let r = 0; r < 4; r++) bx(Z.s, G, 0, r * 0.24, (r % 2) * 0.3 - 0.15, 0.42, 0.24, 1.6, sc(C.sandbag, 0.9 + (r % 2) * 0.1));
    }
    const T = sub(F, 0, 0, 0, 0.6);
    cyl(Z.m, T, 0.25, 0.9, 6, C.olive); bx(Z.m, T, 0.4, 0.9, 0, 1.0, 0.3, 0.35, C.dsteel); bx(Z.m, T, 1.4, 1.0, 0, 1.4, 0.08, 0.08, C.dsteel);
    bx(Z.c, F, -1.8, 0, 1.0, 0.8, 0.5, 0.4, C.olive); bx(Z.c, F, -1.8, 0, 0.4, 0.8, 0.5, 0.4, C.olive);
  };
  BUILD.hesco = (Z, it) => {
    const F = frame(it.x, it.y, it.z);
    bx(Z.s, F, 0, 0, 0, 2.1, 2.1, 2.1, [0.48, 0.42, 0.30]);
    for (const x of [-0.7, 0, 0.7]) bx(Z.m, F, x, 0, 1.06, 0.04, 2.1, 0.02, C.dsteel);
    bx(Z.s, F, 0, 2.1, 0, 1.9, 0.12, 1.9, sc(C.sandbag, 0.8));
  };
  BUILD.armytruck = (Z, it) => {
    const F = frame(it.x, it.y, it.z, it.yaw), c = it.k % 2 ? C.olive : [0.30, 0.28, 0.17];
    wheels(Z, F, [[2.6, 1.0], [-1.4, 1.0], [-2.8, 1.0]], 0.55, 0.4, 0.95);
    bx(Z.m, F, 0, 0.6, 0, 7.6, 0.35, 1.8, C.dsteel);
    bx(Z.m, F, 2.8, 0.95, 0, 1.8, 1.9, 2.3, c); bx(Z.m, F, 3.9, 0.95, 0, 0.9, 1.1, 2.1, c); bx(Z.k, F, 3.72, 2.0, 0, 0.04, 0.7, 2.0, C.glass);
    bx(Z.m, F, -1.1, 0.95, 0, 4.6, 0.6, 2.4, c);
    bx(Z.c, F, -1.1, 1.55, 0, 4.6, 1.8, 2.45, sc(c, 0.85)); bx(Z.c, F, -1.1, 3.35, 0, 4.6, 0.12, 2.3, sc(c, 0.75));
    bx(Z.m, F, 4.36, 0.9, 0, 0.1, 0.4, 2.1, C.dsteel);
  };
  BUILD.jeep = (Z, it) => {
    const F = frame(it.x, it.y, it.z, it.yaw), c = it.k % 2 ? C.olive : [0.32, 0.30, 0.18];
    wheels(Z, F, [[1.35, 0.72], [-1.3, 0.72]], 0.4, 0.3, 0.72);
    bx(Z.m, F, 0, 0.45, 0, 4.0, 0.9, 1.7, c); bx(Z.m, F, 1.4, 1.35, 0, 1.2, 0.2, 1.6, sc(c, 0.9));
    bx(Z.k, F, 0.75, 1.35, 0, 0.05, 0.6, 1.5, C.glass); bx(Z.c, F, -0.7, 1.35, 0, 2.3, 0.9, 1.65, sc(c, 0.8));
    bx(Z.m, F, -2.05, 0.7, 0, 0.1, 0.7, 0.7, C.tyre); bx(Z.m, F, 0.8, 1.9, 0.6, 0.04, 1.0, 0.04, C.dsteel);
  };
  BUILD.apc = (Z, it) => {
    const F = frame(it.x, it.y, it.z, it.yaw), c = [0.24, 0.26, 0.14];
    wheels(Z, F, [[2.0, 1.1], [0.6, 1.1], [-0.8, 1.1], [-2.2, 1.1]], 0.55, 0.45, 1.15);
    bx(Z.m, F, -0.2, 0.6, 0, 6.6, 1.6, 2.6, c);
    bx(Z.m, sub(F, 3.2, 0.6, 0, 0, 0, 0.6), 0, 0, 0, 1.4, 1.5, 2.6, c);
    cyl(Z.m, sub(F, -0.4, 2.2, 0), 0.8, 0.5, 10, sc(c, 0.9)); bx(Z.m, F, 0.6, 2.4, 0, 1.6, 0.12, 0.12, C.dsteel);
  };
  BUILD.watertank = (Z, it) => {
    const F = frame(it.x, it.y, it.z, it.yaw);
    for (const [x, z] of [[-1.3, -1.3], [1.3, -1.3], [1.3, 1.3], [-1.3, 1.3]]) beam(Z.m, F, [x, 0, z], [x * 0.8, 6, z * 0.8], 0.15, C.dsteel);
    for (const y of [2, 4]) for (const [a, b] of [[[-1.2, -1.2], [1.2, -1.2]], [[1.2, -1.2], [1.2, 1.2]], [[1.2, 1.2], [-1.2, 1.2]], [[-1.2, 1.2], [-1.2, -1.2]]]) beam(Z.m, F, [a[0], y, a[1]], [b[0], y, b[1]], 0.08, C.dsteel);
    cyl(Z.m, sub(F, 0, 6, 0), 1.7, 2.4, 12, [0.10, 0.10, 0.11], 1.7, 2); cyl(Z.m, sub(F, 0, 8.4, 0), 1.75, 0.3, 12, [0.08, 0.08, 0.08], 0.6);
  };
  BUILD.tent = (Z, it) => {
    const F = frame(it.x, it.y, it.z, it.yaw), c = [0.26, 0.27, 0.15], L = 6, W = 4.4;
    for (const s of [-1, 1]) bx(Z.c, sub(F, 0, 1.3, s * W / 4, 0, s * 0.85), 0, 0, 0, L, 0.05, W / 2 / Math.cos(0.85) + 0.3, sc(c, s > 0 ? 1 : 0.85));
    for (const x of [-L / 2, L / 2]) { const G = sub(F, x, 0, 0, PI / 2); tri(Z.c, G, [-W / 2, 0, 0], [W / 2, 0, 0], [0, 2.6, 0], [0, 0, 1], sc(c, 0.9)); tri(Z.c, G, [W / 2, 0, 0], [-W / 2, 0, 0], [0, 2.6, 0], [0, 0, -1], sc(c, 0.9)); }
  };
  BUILD.flag = (Z, it) => {
    const F = frame(it.x, it.y, it.z);
    bx(Z.s, F, 0, 0, 0, 3, 0.4, 3, C.white); cyl(Z.m, F, 0.08, 12, 6, C.white, 0.05);
    const G = sub(F, 0.1, 10.6, 0, 0.3);
    bx(Z.c, G, 1.2, 0, 0, 2.4, 1.4, 0.03, [0.0, 0.28, 0.14]); cyl(Z.c, sub(G, 1.05, 0.7, 0, 0, PI / 2), 0.42, 0.05, 12, [0.65, 0.04, 0.05], 0.42, 2);
    for (let k = 0; k < 6; k++) bx(Z.s, F, (k % 3 - 1) * 1.1, 0.4, (k < 3 ? -1 : 1) * 1.1, 0.3, 0.3, 0.3, C.white);
  };
  BUILD.parade = (Z, it) => {
    const F = frame(it.x, it.y, it.z);
    for (const s of [-1, 1]) { flat(Z.k, F, 0, s * 18, 40, 0.3, C.white, 0, 0.03); flat(Z.k, F, s * 20, 0, 0.3, 36, C.white, 0, 0.03); }
    for (let x = -15; x <= 15; x += 5) flat(Z.k, F, x, 0, 0.8, 0.8, C.white, PI / 4, 0.035);
    bx(Z.s, F, 0, 0, -20.5, 8, 0.6, 3, C.concrete); bx(Z.s, F, 0, 0.6, -21.4, 8, 1.6, 0.2, C.concrete);
  };

  // ---------- aerd ----------
  BUILD.vtank = (Z, it) => {
    const F = frame(it.x, it.y, it.z);
    bx(Z.s, F, 0, -0.2, 0, it.r * 2 + 1.2, 0.5, it.r * 2 + 1.2, C.concrete);
    cyl(Z.m, sub(F, 0, 0.3, 0), it.r, it.h - 0.3, 18, [0.82, 0.82, 0.80], it.r, false);
    cyl(Z.m, sub(F, 0, it.h, 0), it.r, it.r * 0.35, 18, [0.78, 0.78, 0.76], 0.4);
    bx(Z.k, F, 0, it.h * 0.55, 0, it.r * 2.02, 0.8, it.r * 2.02, [0.10, 0.25, 0.55]);
    for (let y = 1; y < it.h; y += 0.6) bx(Z.m, F, it.r + 0.15, y, 0, 0.08, 0.06, 0.7, C.dsteel);
    bx(Z.m, F, 0, it.h + it.r * 0.35, 0, 1.2, 0.08, 1.2, C.dsteel);
  };
  BUILD.sphere = (Z, it) => {
    const F = frame(it.x, it.y, it.z);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; cyl(Z.m, sub(F, Math.cos(a) * it.r * 0.8, 0, Math.sin(a) * it.r * 0.8), 0.25, it.r + 1, 6, C.steel); }
    sphere(Z.m, sub(F, 0, it.r + 1, 0), it.r, 18, 12, [0.85, 0.85, 0.83]);
    cyl(Z.m, sub(F, it.r * 0.2, 0, 0), 0.4, 2 * it.r + 1.5, 6, C.dsteel);
  };
  BUILD.piperack = (Z, it) => {
    const F = frame(it.x, it.y, it.z, it.yaw), L = it.len;
    for (const z of [-1.2, 1.2]) beam(Z.m, F, [0, 0, z], [0, 4.2, z], 0.25, C.dsteel);
    beam(Z.m, F, [0, 4.2, -1.3], [0, 4.2, 1.3], 0.3, C.dsteel); beam(Z.m, F, [0, 2.4, -1.3], [0, 2.4, 1.3], 0.2, C.dsteel);
    const cols = [[0.85, 0.85, 0.82], [0.10, 0.30, 0.60], [0.65, 0.45, 0.05], [0.12, 0.40, 0.15]];
    [-0.9, -0.3, 0.3, 0.9].forEach((z, k) => hcyl(Z.m, F, 0, 4.55 + (k % 2) * 0.02, z, 0.22 + (k === 0) * 0.15, L + 0.05, 8, cols[k], 0));
    hcyl(Z.m, F, 0, 2.7, 0, 0.18, L + 0.05, 8, [0.5, 0.5, 0.5], 0);
  };

  // ======================================================================================================
  // geometry for a whole plan
  // ======================================================================================================
  const DETAIL = { tsign: 1, papi: 1, light: 1, approach: 1, cone: 1, sign: 1, fender: 1, bollard: 1, net: 1, clothes: 1, hesco: 1, sand: 1, gpu: 1 };
  function geometry(pl, gfx) {
    const out = {};
    for (const zid in pl.zones) {
      const Z = newBufs(); Object.defineProperty(Z, 'gfx', { value: gfx }); // builders may thin out on Low
      for (const it of pl.zones[zid]) {
        if (gfx < 1 && DETAIL[it.t]) continue;
        const f = BUILD[it.t]; if (f) f(Z, it);
      }
      out[zid] = Z;
    }
    return out;
  }

  // ======================================================================================================
  // Mustafa Group of Industries: cement mill and ship yard (Port island), garments (City edge), agro farm with
  // a herd (Sylhet's west lowland). One brand: navy panels, gold stylised M, English + Bangla signs.
  // ======================================================================================================
  const BRAND = { navy: [0.02, 0.07, 0.20], gold: [0.80, 0.55, 0.08], white: [0.85, 0.85, 0.82] };
  // sign atlas rows (one per name, used verbatim)
  const SIGNS = [
    ['Mustafa Group of Industries', 'মোস্তফা গ্রুপ অব ইন্ডাস্ট্রিজ'],
    ['Mustafa Cement Mill', 'মোস্তফা সিমেন্ট মিল'],
    ['Mustafa Ship Yard', 'মোস্তফা শিপ ইয়ার্ড'],
    ['Mustafa Garments', 'মোস্তফা গার্মেন্টস'],
    ['Mustafa Agro Farm', 'মোস্তফা এগ্রো ফার্ম'],
  ];
  const SROWS = 8; // atlas rows (5 used, 3 logo tiles)
  const signUV = (row) => [0, 1 - (row + 1) / SROWS, 1, 1 - row / SROWS];
  const LOGO_UV = [0, 1 - (5 + 1) / SROWS, 0.25, 1 - 5 / SROWS];
  const SITES = {
    cement: { id: 'mustafa-cement', name: SIGNS[1][0], bn: SIGNS[1][1], island: 'port', row: 1, x0: 1175, z0: -372, x1: 1395, z1: -296, y: 4.3, gate: { x: 1285, z: -296, yaw: 0 } },
    shipyard: { id: 'mustafa-shipyard', name: SIGNS[2][0], bn: SIGNS[2][1], island: 'port', row: 2, x0: 1120, z0: 296, x1: 1420, z1: 372, y: 4.3, gate: { x: 1232, z: 296, yaw: 0 } },
    garments: { id: 'mustafa-garments', name: SIGNS[3][0], bn: SIGNS[3][1], island: 'city', row: 3, x0: -244, z0: 506, x1: -131, z1: 619, y: 6.0, gate: { x: -131, z: 545, yaw: -PI / 2 } },
    farm: { id: 'mustafa-farm', name: SIGNS[4][0], bn: SIGNS[4][1], island: 'jungle', row: 4, x0: 600, z0: -1825, x1: 700, z1: -1440, y: null, gate: { x: 700, z: -1640, yaw: -PI / 2 } },
  };
  const PASTURE = { x0: 622, z0: -1588, x1: 694, z1: -1452 };
  const landmarks = Object.values(SITES).map(s => ({ id: s.id, kind: 'industry', brand: 'mustafa', x: (s.x0 + s.x1) / 2, z: (s.z0 + s.z1) / 2, r: Math.max(s.x1 - s.x0, s.z1 - s.z0) / 2, name: s.name, bn: s.bn, island: s.island, gate: s.gate }));
  const siteRects = () => Object.values(SITES).map(s => ({ x0: s.x0, z0: s.z0, x1: s.x1, z1: s.z1 }));

  // ---------- pure plan: items per site ----------
  function mustafaPlan(cols) {
    const out = {};
    const C0 = SITES.cement, SY = SITES.shipyard, GA = SITES.garments, FA = SITES.farm;
    const wallCols = (s, gapAxis, gapAt, gapW, open) => { // perimeter colliders with a gate gap
      const y0 = s.y === null ? 0 : s.y - 1, y1 = (s.y === null ? 12 : s.y) + 2.6;
      const sides = { n: [s.x0, s.z0, s.x1, s.z0 + 0.4], s: [s.x0, s.z1 - 0.4, s.x1, s.z1], w: [s.x0, s.z0, s.x0 + 0.4, s.z1], e: [s.x1 - 0.4, s.z0, s.x1, s.z1] };
      for (const k in sides) {
        if (open && open.indexOf(k) >= 0) continue;
        const [a, b, c, d] = sides[k];
        if (k === gapAxis) {
          if (k === 'n' || k === 's') { cols.push({ x0: a, z0: b, x1: gapAt - gapW / 2, z1: d, y0, y1, mat: 'concrete' }); cols.push({ x0: gapAt + gapW / 2, z0: b, x1: c, z1: d, y0, y1, mat: 'concrete' }); }
          else { cols.push({ x0: a, z0: b, x1: c, z1: gapAt - gapW / 2, y0, y1, mat: 'concrete' }); cols.push({ x0: a, z0: gapAt + gapW / 2, x1: c, z1: d, y0, y1, mat: 'concrete' }); }
        } else cols.push({ x0: a, z0: b, x1: c, z1: d, y0, y1, mat: 'concrete' });
      }
    };
    const box = (x0, z0, x1, z1, y0, y1, mat) => cols.push({ x0, z0, x1, z1, y0, y1, mat: mat || 'metal' });
    // cement mill
    out.cement = [{ t: 'cement', x: (C0.x0 + C0.x1) / 2, z: (C0.z0 + C0.z1) / 2, y: C0.y, yaw: 0 }];
    box(C0.x0, C0.z0, C0.x1, C0.z1, -3, C0.y, 'concrete');
    wallCols(C0, 's', C0.gate.x, 20, ['n']);
    for (let i = 0; i < 4; i++) box(1194 + i * 14 - 6, -346, 1194 + i * 14 + 6, -334, C0.y, C0.y + 34);
    box(1268, -352, 1282, -338, C0.y, C0.y + 62); box(1258, -362, 1266, -354, C0.y, C0.y + 75);
    box(1364, -350, 1392, -318, C0.y, C0.y + 14); box(1305, -322, 1335, -308, C0.y, C0.y + 9);
    box(1326, -445, 1340, -372, -4, 3.3, 'concrete');
    // ship yard
    out.shipyard = [{ t: 'shipyard', x: (SY.x0 + SY.x1) / 2, z: (SY.z0 + SY.z1) / 2, y: SY.y, yaw: 0 }];
    box(SY.x0, SY.z0, 1255, SY.z1, -3, SY.y, 'concrete'); box(1285, SY.z0, SY.x1, SY.z1, -3, SY.y, 'concrete');
    wallCols(SY, 'n', SY.gate.x, 18, ['s']);
    box(1261, 312, 1279, 404, -2, 12, 'metal');                     // the hull on the slipway (rough)
    for (const x of [1244, 1296]) box(x - 1.5, 343, x + 1.5, 357, SY.y, SY.y + 48);
    box(1150, 305, 1210, 345, SY.y, SY.y + 0.6 + 18); box(1392, 302, 1414, 318, SY.y, SY.y + 8);
    // garments
    out.garments = [{ t: 'garments', x: (GA.x0 + GA.x1) / 2, z: (GA.z0 + GA.z1) / 2, y: GA.y, yaw: 0 }];
    box(GA.x0, GA.z0, GA.x1, GA.z1, 0, GA.y, 'concrete');
    wallCols(GA, 'e', GA.gate.z, 12);
    box(-233, 577, -167, 603, GA.y, GA.y + 21, 'concrete');
    box(-135.5, 551.5, -132.5, 554.5, GA.y, GA.y + 2.8, 'concrete');
    // farm: buildings, fences (the herd stays inside the pasture)
    out.farm = [{ t: 'farm', x: (FA.x0 + FA.x1) / 2, z: (FA.z0 + FA.z1) / 2, y: 0, yaw: 0 }];
    const fy = (x, z) => I.heightAt(x, z);
    const by = Math.max(fy(630, -1655), fy(670, -1655)) + 0.3;
    box(616, -1664, 648, -1646, by - 2, by + 9); box(662, -1690, 688, -1674, by - 2, by + 6);
    const P = PASTURE;
    for (const [x0, z0, x1, z1] of [[P.x0, P.z0, P.x1, P.z0 + 0.2], [P.x0, P.z1 - 0.2, P.x1, P.z1], [P.x0, P.z0, P.x0 + 0.2, P.z1], [P.x1 - 0.2, P.z0, P.x1, P.z1]]) box(x0, z0, x1, z1, Math.min(fy(x0, z0), fy(x1, z1)) - 1, Math.max(fy(x0, z0), fy(x1, z1)) + 1.3, 'wood');
    return out;
  }

  // ---------- builders ----------
  // a sign board: navy board with the atlas row on its front (+z) face (and back)
  function signBoard(Z, F, w, h, row, d) {
    const uv = signUV(row);
    box(Z.sg, F, w, h, d || 0.25, [1, 1, 1], { pz: uv, nz: uv });
  }
  function logoPanel(Z, F, s) { box(Z.sg, F, s, s, 0.12, [1, 1, 1], { pz: LOGO_UV, nz: LOGO_UV }); }
  // gate: two pillars, an overhead board, a boom barrier and a guard booth
  function gateArch(Z, F, w, row) {
    for (const s of [-1, 1]) { bx(Z.s, F, s * w / 2, 0, 0, 1.4, 8.4, 1.4, BRAND.navy); bx(Z.m, F, s * w / 2, 8.4, 0, 1.6, 0.3, 1.6, BRAND.gold); }
    signBoard(Z, sub(F, 0, 6.2, 0), w + 1.4, 2.6, row, 0.5);
    bx(Z.m, F, 0, 6.05, 0, w + 1.6, 0.15, 0.6, BRAND.gold);
    bx(Z.s, F, -w / 2 + 2, 0, 0.9, 0.5, 1.0, 0.5, C.dsteel);
    for (let k = 0; k < 6; k++) bx(Z.k, F, -w / 2 + 2.3 + k * (w - 4) / 6 + (w - 4) / 12, 1.0, 0.9, (w - 4) / 6, 0.14, 0.12, k % 2 ? C.white : C.red);
    const B = sub(F, w / 2 + 3, 0, 2.5);
    bx(Z.s, B, 0, 0, 0, 2.6, 2.6, 2.4, [0.82, 0.82, 0.78]); bx(Z.s, B, 0, 2.6, 0, 3.0, 0.2, 2.8, BRAND.navy);
    for (const z of [-1.21, 1.21]) bx(Z.k, B, 0, 1.1, z, 1.8, 1.0, 0.04, C.glass);
    bx(Z.k, B, -1.31, 1.1, 0, 0.04, 1.0, 1.4, C.glass); bx(Z.g, B, 0, 2.45, 1.25, 0.4, 0.1, 0.1, C.lampW);
  }
  // perimeter wall with a gate gap; sides that are listed in open are left out
  function perimeter(Z, s, y, gapSide, gapAt, gapW, open, col) {
    const seg = (ax, az, bx2, bz) => { const L = Math.hypot(bx2 - ax, bz - az), F = frame((ax + bx2) / 2, y, (az + bz) / 2, Math.atan2(-(bz - az), bx2 - ax)); box(Z.s, F, L, 2.4, 0.3, col || [0.62, 0.60, 0.55]); box(Z.k, sub(F, 0, 2.4, 0), L, 0.15, 0.36, BRAND.navy); for (let x = -L / 2; x < L / 2; x += 3.2) bx(Z.s, F, x, 0, 0, 0.45, 2.7, 0.45, sc(col || [0.62, 0.60, 0.55], 0.85)); };
    const sides = { n: [[s.x0, s.z0], [s.x1, s.z0]], s: [[s.x0, s.z1], [s.x1, s.z1]], w: [[s.x0, s.z0], [s.x0, s.z1]], e: [[s.x1, s.z0], [s.x1, s.z1]] };
    for (const k in sides) {
      if (open && open.indexOf(k) >= 0) continue;
      const [[ax, az], [bx2, bz]] = sides[k];
      if (k !== gapSide) { seg(ax, az, bx2, bz); continue; }
      if (k === 'n' || k === 's') { seg(ax, az, gapAt - gapW / 2, bz); seg(gapAt + gapW / 2, az, bx2, bz); }
      else { seg(ax, az, bx2, gapAt - gapW / 2); seg(ax, gapAt + gapW / 2, bx2, bz); }
    }
  }
  function plinthSlab(Z, s, y, col) { // levelled site: slab down to the terrain, a dusty top
    const F = frame((s.x0 + s.x1) / 2, 0, (s.z0 + s.z1) / 2);
    let lo = y; for (let x = s.x0; x <= s.x1; x += 10) for (let z = s.z0; z <= s.z1; z += 10) lo = Math.min(lo, I.heightAt(x, z));
    box(Z.s, sub(F, 0, lo - 2, 0), s.x1 - s.x0, y - lo + 2, s.z1 - s.z0, col);
  }
  function bags(Z, F, n) { // a pallet of 50 kg cement bags, Mustafa print
    bx(Z.s, F, 0, 0, 0, 1.2, 0.14, 1.0, C.wood);
    for (let l = 0; l < n; l++) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const G = sub(F, (i - 0.5) * 0.6, 0.14 + l * 0.16, (j - 0.5) * 0.48, l % 2 ? PI / 2 * 0 : 0);
      bx(Z.s, G, 0, 0, 0, 0.58, 0.15, 0.46, [0.78, 0.76, 0.70]); bx(Z.k, G, 0, 0.04, 0.235, 0.4, 0.07, 0.01, BRAND.navy);
    }
  }
  function lorry(Z, F, k, load) { // a Bangladeshi truck: painted cab and wooden cargo body
    const cab = [[0.75, 0.15, 0.08], [0.10, 0.45, 0.20], [0.85, 0.60, 0.05], [0.10, 0.30, 0.65]][k % 4];
    wheels(Z, F, [[2.4, 1.0], [-1.4, 1.0], [-2.5, 1.0]], 0.48, 0.32, 0.95);
    bx(Z.m, F, 0, 0.55, 0, 6.8, 0.3, 1.8, C.dsteel);
    bx(Z.m, F, 2.6, 0.85, 0, 1.6, 1.9, 2.2, cab); bx(Z.k, F, 3.41, 1.85, 0, 0.04, 0.75, 1.9, C.glass);
    bx(Z.m, F, 3.2, 2.75, 0, 0.6, 0.35, 2.2, mix(cab, C.yellow, 0.5));
    bx(Z.s, F, -1.0, 0.85, 0, 4.4, 0.2, 2.3, C.wood);
    for (const s of [-1, 1]) { bx(Z.s, F, -1.0, 1.05, s * 1.12, 4.4, 1.1, 0.06, mix(cab, C.yellow, 0.35)); for (let x = -3; x < 1.2; x += 0.9) bx(Z.k, F, x + 0.4, 1.3, s * 1.16, 0.5, 0.5, 0.02, PAINT[(k + Math.round(x * 3)) & 7]); }
    bx(Z.s, F, -3.17, 1.05, 0, 0.06, 1.1, 2.3, mix(cab, C.yellow, 0.35));
    if (load) for (let i = 0; i < 3; i++) bags(Z, sub(F, -2.4 + i * 1.3, 1.05, 0), 4);
  }
  function bulker(Z, F) { // cement bulk tanker (V-belly tank)
    wheels(Z, F, [[3.0, 1.0], [-1.6, 1.0], [-2.9, 1.0]], 0.5, 0.34, 1.0);
    bx(Z.m, F, 0, 0.55, 0, 8.2, 0.3, 1.8, C.dsteel);
    bx(Z.m, F, 3.2, 0.85, 0, 1.7, 2.0, 2.3, BRAND.white); bx(Z.k, F, 4.06, 1.85, 0, 0.04, 0.8, 2.0, C.glass);
    hcyl(Z.m, F, -0.8, 2.3, 0, 1.15, 5.6, 14, [0.78, 0.78, 0.76], 0);
    for (const x of [-2.4, -0.8, 0.8]) cyl(Z.m, sub(F, x, 0.8, 0), 0.25, 1.0, 8, [0.6, 0.6, 0.6], 1.0);
    logoPanel(Z, sub(F, -0.8, 1.7, 1.16), 1.2);
  }

  BUILD.cement = (Z, it) => {
    const s = SITES.cement, y = s.y, F = frame(0, 0, 0), dust = [0.56, 0.55, 0.52];
    plinthSlab(Z, s, y, dust);
    for (let i = 0; i < 40; i++) { const R = rng(i + 900); flat(Z.k, F, s.x0 + 10 + R() * (s.x1 - s.x0 - 20), s.z0 + 8 + R() * (s.z1 - s.z0 - 16), 6 + R() * 14, 4 + R() * 10, sc(dust, 1.08 + R() * 0.12), R() * PI, y + 0.02); }
    perimeter(Z, s, y, 's', s.gate.x, 20, ['n']);
    gateArch(Z, frame(s.gate.x, y, s.gate.z + 0.5, PI), 18, 1);
    // silos with a catwalk and the logo
    for (let i = 0; i < 4; i++) {
      const G = frame(1194 + i * 14, y, -340);
      cyl(Z.s, G, 6, 30, 20, [0.74, 0.73, 0.70]); cyl(Z.s, sub(G, 0, 30, 0), 6, 3.5, 20, [0.66, 0.65, 0.62], 0.8);
      for (let h = 4; h < 30; h += 6.5) cyl(Z.m, sub(G, 0, h, 0), 6.08, 0.25, 20, sc([0.74, 0.73, 0.70], 0.8), 6.08, false);
      logoPanel(Z, sub(G, 0, 18, 6.1), 6.5);
      bx(Z.s, G, 0, 0, 6.2, 3, 3, 1.5, [0.6, 0.6, 0.58]); // discharge
      beam(Z.m, G, [6.1, 0, 0], [6.1, 30, 0], 0.5, C.dsteel);
    }
    bx(Z.m, frame(1215, y + 33.5, -340), 0, 0, 0, 46, 2.2, 2.2, [0.66, 0.66, 0.62]);
    signBoard(Z, frame(1215, y + 35.7, -340 + 1.15), 30, 3.2, 1, 0.3);
    // preheater tower: lattice with stacked cyclones
    const T = frame(1275, y, -345);
    for (const [x, z] of [[-7, -7], [7, -7], [7, 7], [-7, 7]]) beam(Z.m, T, [x, 0, z], [x, 62, z], 0.8, [0.55, 0.42, 0.30]);
    for (let h = 10; h <= 60; h += 10) { bx(Z.m, T, 0, h, 0, 15, 0.6, 15, [0.45, 0.40, 0.35]); for (const s2 of [-1, 1]) { beam(Z.m, T, [-7, h - 10, s2 * 7], [7, h, s2 * 7], 0.3, [0.5, 0.4, 0.3]); beam(Z.m, T, [s2 * 7, h - 10, -7], [s2 * 7, h, 7], 0.3, [0.5, 0.4, 0.3]); } }
    for (let k = 0; k < 5; k++) { const G = sub(T, (k % 2 ? 3 : -3), 12 + k * 10, 0); cyl(Z.m, G, 2.6, 5, 12, [0.62, 0.58, 0.52]); cyl(Z.m, sub(G, 0, -4, 0), 0.6, 4, 12, [0.6, 0.56, 0.5], 2.6); }
    cyl(Z.m, sub(T, 0, 62, 0), 1.6, 6, 10, C.dsteel);
    // rotary kiln on piers, hot end glow
    const K = frame(1290, y, -345, 0);
    for (const x of [6, 22, 40, 58]) { bx(Z.s, K, x, 0, 0, 3, 10.5 - x * 0.05, 5, C.concrete); cyl(Z.m, sub(K, x, 12.5 - x * 0.05, 0, 0, PI / 2), 2.8, 0.8, 16, C.dsteel, 2.8, 2); }
    const KA = sub(K, 0, 12.6, 0, 0, 0, -0.05);
    hcyl(Z.m, KA, 32, 0, 0, 2.3, 64, 18, [0.42, 0.28, 0.18], 0);
    bx(Z.g, K, 0.6, 11.4, 0, 0.3, 2.4, 2.4, C.lampY);
    bx(Z.s, K, -2, 0, 0, 7, 14, 8, [0.6, 0.58, 0.54]);
    // chimney with bands
    const H = frame(1262, y, -358);
    cyl(Z.s, H, 2.6, 75, 14, [0.72, 0.70, 0.66], 1.8);
    for (let h = 55; h < 75; h += 7) cyl(Z.k, sub(H, 0, h, 0), 2.6 - h * 0.0107 + 0.06, 3.5, 14, C.red, 2.6 - (h + 3.5) * 0.0107 + 0.06, false);
    bx(Z.g, H, 0, 75, 0, 0.5, 0.4, 0.5, C.lampR);
    // clinker store and bag packing hall
    const shed = (cx, cz, w, d, h, wall, roof, open) => {
      const G = frame(cx, y, cz);
      for (const sx of [-1, 1]) bx(Z.s, G, sx * w / 2, 0, 0, 0.4, h, d, wall);
      bx(Z.s, G, 0, 0, -d / 2, w, h, 0.4, wall); if (!open) bx(Z.s, G, 0, h * 0.6, d / 2, w, h * 0.4, 0.4, wall);
      for (const s2 of [-1, 1]) bx(Z.s, sub(G, 0, h, s2 * d / 4, 0, s2 * 0.2), 0, 0, 0, w + 1, 0.2, d / 2 / Math.cos(0.2) + 0.6, roof);
      return G;
    };
    shed(1378, -334, 28, 32, 12, [0.62, 0.62, 0.60], C.tin, true);
    for (let k = 0; k < 4; k++) cyl(Z.s, frame(1370 + (k % 2) * 12, y, -342 + (k >> 1) * 12), 6, 5, 10, [0.30, 0.29, 0.28], 0.5); // clinker heaps
    const PH = shed(1320, -315, 30, 14, 9, [0.80, 0.80, 0.76], BRAND.navy, false);
    signBoard(Z, sub(PH, 0, 9.5, 7.3), 16, 2.0, 1, 0.2);
    for (let k = 0; k < 4; k++) bx(Z.s, PH, -11 + k * 7, 0, 7.1, 4, 4.5, 0.2, [0.25, 0.25, 0.27]);
    // conveyor galleries: packing hall -> jetty -> ship loader; silos -> tower
    const gal = (a, b) => { beam(Z.m, F, a, b, 2.4, [0.70, 0.70, 0.66]); };
    gal([1335, y + 9, -322], [1335, y + 14, -372]); gal([1335, y + 14, -372], [1335, y + 14, -436]);
    gal([1236, y + 32, -340], [1268, y + 40, -345]);
    for (const [x, z, h] of [[1335, -350, 12], [1335, -390, 11], [1335, -415, 11], [1335, -436, 11]]) beam(Z.m, F, [x, (z < -372 ? 3.2 : y), z], [x, y + h, z], 0.8, C.dsteel);
    // jetty with piles, the ship loader and a moored barge
    const J = frame(1333, 3.2, -408);
    bx(Z.s, J, 0, -0.8, 0, 14, 0.8, 72, C.concrete);
    for (let z = -34; z <= 34; z += 8) for (const x of [-6, 6]) cyl(Z.s, sub(J, x, -7, z), 0.5, 6.2, 8, C.conc2);
    for (let z = -30; z <= 34; z += 10) cyl(Z.m, sub(J, 6.6, 0, z), 0.25, 0.5, 8, C.dsteel);
    beam(Z.m, J, [0, 0, 34], [0, 16, 34], 1.4, BRAND.navy); beam(Z.m, J, [0, 16, 30], [16, 12, 38], 1.4, BRAND.gold); bx(Z.m, sub(J, 16, 6, 38), 0, 0, 0, 1.2, 6, 1.2, C.dsteel);
    const BG = frame(1352, 0, -418, PI / 2);
    prism(Z.m, BG, [[-26, -6], [20, -6], [26, 0], [20, 6], [-26, 6]], -2, 3.4, [0.12, 0.14, 0.12]);
    bx(Z.m, BG, -2, 3.4, 0, 36, 1.2, 10, [0.35, 0.20, 0.10]); bx(Z.s, BG, -22, 3.4, 0, 6, 5, 10, BRAND.white);
    // bag pallets, trucks (painted lorries and bulkers)
    for (let i = 0; i < 18; i++) bags(Z, frame(1292 + (i % 6) * 1.6, y, -303.5 - Math.floor(i / 6) * 1.4, 0), 4 + (i % 3) * 2);
    for (let i = 0; i < 4; i++) lorry(Z, frame(1196 + i * 8, y, -312, PI / 2), i, i % 2 === 0);
    for (let i = 0; i < 3; i++) bulker(Z, frame(1235 + i * 7, y, -312, PI / 2));
    for (const [x, z] of [[1180, -300], [1390, -300], [1250, -366], [1380, -366]]) BUILD.mast(Z, { x, y, z, yaw: Math.atan2(x - 1285, z + 335), h: 24 });
  };

  BUILD.shipyard = (Z, it) => {
    const s = SITES.shipyard, y = s.y, F = frame(0, 0, 0);
    plinthSlab(Z, { x0: s.x0, z0: s.z0, x1: 1255, z1: s.z1 }, y, [0.46, 0.45, 0.42]);
    plinthSlab(Z, { x0: 1285, z0: s.z0, x1: s.x1, z1: s.z1 }, y, [0.46, 0.45, 0.42]);
    perimeter(Z, s, y, 'n', s.gate.x, 18, ['s']);
    gateArch(Z, frame(s.gate.x, y, s.gate.z - 0.5, 0), 16, 2);
    // slipway: concrete ramp into the sea, rails, keel blocks
    const z0 = 300, z1 = 446, y1 = -4, ang = Math.atan2(y - y1, z1 - z0);
    const SW = frame(1270, y, z0, 0);
    const RP = sub(SW, 0, 0, 0, 0, ang);
    bx(Z.s, RP, 0, -1.2, (z1 - z0) / 2 / Math.cos(ang), 30, 1.2, (z1 - z0) / Math.cos(ang), [0.40, 0.39, 0.36]);
    for (const x of [-6, 6]) bx(Z.m, RP, x, 0, (z1 - z0) / 2 / Math.cos(ang), 0.4, 0.2, (z1 - z0) / Math.cos(ang), C.dsteel);
    for (let k = 0; k < 14; k++) bx(Z.s, RP, 0, 0, 14 + k * 6, 2.4, 1.4, 1.2, C.wood);
    // hull under construction: red primer below, grey blocks above with gaps, exposed frames at the bow
    const HL = sub(RP, 0, 1.4, 58, 0, 0, 0), L = 92, B2 = 9;
    const H = sub(HL, 0, 0, 0, -PI / 2);
    const out = [[-L / 2, -B2], [L / 2 - 16, -B2], [L / 2, 0], [L / 2 - 16, B2], [-L / 2, B2], [-L / 2 - 1.5, B2 * 0.7], [-L / 2 - 1.5, -B2 * 0.7]];
    prism(Z.m, H, out, 0, 4.5, [0.48, 0.10, 0.05]);
    prism(Z.m, H, out.map(p => [Math.min(p[0], L / 2 - 26), p[1]]).map(p => [p[0], p[1]]), 4.5, 9, [0.38, 0.40, 0.42]);
    const R = rng(4321);
    for (let x = -L / 2 + 4; x < L / 2 - 28; x += 12) if (R() < 0.5) bx(Z.m, H, x, 9, 0, 10, 2.6, B2 * 2, [0.36 + R() * 0.06, 0.38, 0.40]);
    for (let x = L / 2 - 26; x < L / 2 - 2; x += 1.6) { const w = x < L / 2 - 16 ? B2 : B2 * (L / 2 - x) / 16; for (const s2 of [-1, 1]) beam(Z.m, H, [x, 4.5, s2 * w], [x, 11, s2 * w], 0.25, [0.42, 0.20, 0.10]); beam(Z.m, H, [x, 11, -w], [x, 11, w], 0.2, [0.42, 0.20, 0.10]); }
    bx(Z.s, H, -L / 2 + 8, 9, 0, 12, 7, B2 * 1.6, [0.60, 0.60, 0.58]); // deckhouse block
    // scaffolding along both sides
    for (const s2 of [-1, 1]) for (let x = -L / 2 + 2; x < L / 2 - 4; x += 3) {
      beam(Z.m, H, [x, -1, s2 * (B2 + 1.4)], [x, 12, s2 * (B2 + 1.4)], 0.08, [0.55, 0.55, 0.55]);
      if (x + 3 < L / 2 - 4) for (const h of [2, 5, 8, 11]) { beam(Z.m, H, [x, h, s2 * (B2 + 1.4)], [x + 3, h, s2 * (B2 + 1.4)], 0.06, [0.55, 0.55, 0.55]); bx(Z.s, H, x + 1.5, h, s2 * (B2 + 0.9), 3, 0.06, 1.0, C.wood); }
    }
    // goliath crane straddling the slipway (on land), Mustafa girder sign
    const GC = frame(1270, y, 350, 0), col = [0.82, 0.55, 0.05];
    for (const x of [-26, 26]) {
      for (const z of [-6, 6]) { bx(Z.m, GC, x, 0, z, 3, 1.4, 4, C.dsteel); beam(Z.m, GC, [x, 1.4, z], [x, 46, z * 0.4], 1.4, col); }
      beam(Z.m, GC, [x, 20, -5], [x, 20, 5], 0.8, col);
      bx(Z.m, frame(1270 + x, y, 336), 0, 0, 0, 0.5, 0.2, 72, C.dsteel);
    }
    bx(Z.m, GC, 0, 46, 0, 60, 4.2, 4.6, col); bx(Z.m, GC, 0, 50.2, 0, 60, 0.4, 4.8, sc(col, 0.8));
    signBoard(Z, sub(GC, 0, 46.6, 2.36), 34, 3.0, 2, 0.12); signBoard(Z, sub(GC, 0, 46.6, -2.36, PI), 34, 3.0, 2, 0.12);
    bx(Z.m, GC, 8, 42.5, 0, 6, 3.5, 5.4, [0.85, 0.85, 0.82]); bx(Z.k, GC, 8, 43.5, 2.72, 4, 1.4, 0.04, C.glass);
    for (const x of [6, 10]) beam(Z.m, GC, [x, 42.5, 0], [x, 22, 0], 0.08, C.dsteel);
    bx(Z.m, GC, 8, 20.5, 0, 5, 1.2, 2, C.yellow);
    bx(Z.m, sub(GC, 8, 16, 0), 0, 0, 0, 7, 0.4, 3.5, [0.38, 0.40, 0.42]); // a hull block on the hook
    // second slipway with a tug hull
    const T2 = frame(1350, y, 345, PI / 2);
    bx(Z.s, T2, 0, -0.3, 0, 36, 0.3, 14, [0.40, 0.39, 0.36]);
    for (let k = -2; k <= 2; k++) bx(Z.s, T2, k * 5, 0, 0, 1.2, 1.2, 2.0, C.wood);
    prism(Z.m, sub(T2, 0, 1.2, 0), [[-14, -4.5], [8, -4.5], [15, 0], [8, 4.5], [-14, 4.5]], 0, 3.5, [0.48, 0.10, 0.05]);
    prism(Z.m, sub(T2, 0, 1.2, 0), [[-14, -4.5], [8, -4.5], [15, 0], [8, 4.5], [-14, 4.5]], 3.5, 5, [0.06, 0.18, 0.40]);
    bx(Z.s, T2, -2, 6.2, 0, 8, 3.2, 6, BRAND.white); bx(Z.k, T2, -2, 7.8, 3.02, 6, 0.8, 0.04, C.glass);
    // fabrication shed, plate and pipe stacks, office
    const SH = frame(1180, y, 325);
    for (const x of [-30, -15, 0, 15, 30]) for (const z of [-20, 20]) bx(Z.m, SH, x, 0, z, 0.8, 18, 0.8, [0.30, 0.36, 0.40]);
    for (const z of [-20, 20]) bx(Z.m, SH, 0, 17, z, 61, 1.2, 0.8, [0.30, 0.36, 0.40]);
    bx(Z.s, SH, 0, 0, -20, 60, 14, 0.3, [0.55, 0.60, 0.62]);
    for (const s2 of [-1, 1]) bx(Z.s, sub(SH, 0, 18, s2 * 10, 0, s2 * 0.16), 0, 0, 0, 62, 0.25, 21.5, [0.42, 0.46, 0.50]);
    signBoard(Z, sub(SH, 0, 14.5, -20.4, PI), 22, 2.6, 2, 0.2);
    bx(Z.m, SH, 0, 14, 0, 58, 1, 1.2, C.yellow);
    for (let i = 0; i < 10; i++) { const P = frame(1306 + (i % 2) * 9, y, 306 + Math.floor(i / 2) * 12, 0); for (let l = 0; l < 3 + (i % 4); l++) bx(Z.m, P, 0, l * 0.12, 0, 7.5 - (l % 2) * 0.2, 0.1, 2.4, sc([0.36, 0.30, 0.26], 0.9 + (l % 3) * 0.06)); bx(Z.s, P, 0, -0.1, 0, 7, 0.1, 0.4, C.wood); }
    for (let i = 0; i < 3; i++) { const P = frame(1405, y, 330 + i * 12, 0); for (let l = 0; l < 4; l++) for (let k = 0; k < 6 - l; k++) hcyl(Z.m, P, 0, 0.35 + l * 0.6, (k - (5 - l) / 2) * 0.62, 0.3, 9, 10, [0.30, 0.25, 0.20], PI / 2); }
    const OF = frame(1403, y, 310);
    bx(Z.s, OF, 0, 0, 0, 20, 7.6, 12, [0.80, 0.80, 0.76]);
    for (const h of [1.2, 4.6]) bx(Z.k, OF, 0, h, -6.02, 18, 1.4, 0.04, C.glass);
    signBoard(Z, sub(OF, 0, 7.8, -5.6, PI), 14, 1.8, 0, 0.2);
    for (const [x, z] of [[1130, 300], [1410, 300], [1240, 366], [1300, 366]]) BUILD.mast(Z, { x, y, z, yaw: Math.atan2(x - 1270, z - 330), h: 28 });
    lorry(Z, frame(1150, y, 360, 0), 2, false); lorry(Z, frame(1330, y, 302, 0), 0, false);
  };

  BUILD.garments = (Z, it) => {
    const s = SITES.garments, y = s.y;
    plinthSlab(Z, s, y, [0.44, 0.43, 0.40]);
    perimeter(Z, s, y, 'e', s.gate.z, 12, null, [0.78, 0.76, 0.70]);
    gateArch(Z, frame(s.gate.x - 0.5, y, s.gate.z, -PI / 2), 10, 3);
    // factory: five floors, deep glass bands, a lit work floor visible inside
    const W = 66, Dd = 26, FH = 4.2, N = 5, cx = -200, cz = 590, F = frame(cx, y, cz, 0);
    for (let f = 0; f < N; f++) {
      const fy = f * FH;
      bx(Z.s, F, 0, fy, 0, W, 0.4, Dd, [0.70, 0.69, 0.66]);              // slab
      bx(Z.s, F, 0, fy + FH - 0.25, 0, W - 1, 0.05, Dd - 1, [0.86, 0.86, 0.84]); // ceiling
      for (let x = -W / 2 + 4; x < W / 2 - 3; x += 6) bx(Z.g, F, x, fy + FH - 0.3, 0, 0.3, 0.05, Dd - 6, [2.2, 2.2, 2.0]); // tube lights
      for (let r = 0; r < 5; r++) for (let x = -W / 2 + 3; x < W / 2 - 3; x += 1.5) {
        const z = -Dd / 2 + 4 + r * 4.4;
        bx(Z.s, F, x, fy + 0.4, z, 1.3, 0.75, 0.7, [0.55, 0.52, 0.48]);   // sewing table
        bx(Z.s, F, x - 0.2, fy + 1.15, z - 0.1, 0.45, 0.28, 0.2, [0.10, 0.10, 0.12]); bx(Z.s, F, x - 0.35, fy + 1.43, z - 0.1, 0.12, 0.12, 0.2, [0.10, 0.10, 0.12]); // machine
        bx(Z.c, F, x, fy + 0.4, z + 0.65, 0.42, 0.95, 0.3, [0.35 + (x * 7 & 3) * 0.1, 0.12, 0.25]); // operator torso
        bx(Z.c, F, x, fy + 1.35, z + 0.62, 0.22, 0.24, 0.22, [0.22, 0.14, 0.10]); // head
        if (((x * 13 + r) | 0) % 5 === 0) bx(Z.c, F, x + 0.4, fy + 1.15, z - 0.1, 0.4, 0.25, 0.4, PAINT[(r + f) % 8]); // fabric pile
      }
      for (let x = -W / 2; x <= W / 2; x += 6) for (const z of [-Dd / 2, Dd / 2]) bx(Z.s, F, x, fy, z, 0.6, FH, 0.6, [0.78, 0.77, 0.74]);
      for (const x of [-W / 2, W / 2]) bx(Z.s, F, x, fy, 0, 0.6, FH, Dd, [0.78, 0.77, 0.74]);
      for (const z of [-Dd / 2, Dd / 2]) { bx(Z.s, F, 0, fy, z, W, 0.9, 0.5, [0.78, 0.77, 0.74]); bx(Z.gl, F, 0, fy + 0.9, z, W - 0.4, FH - 1.3, 0.06, [0.30, 0.42, 0.48]); }
    }
    bx(Z.s, F, 0, N * FH, 0, W + 0.6, 0.5, Dd + 0.6, [0.62, 0.61, 0.58]);
    bx(Z.s, F, -W / 2 + 6, N * FH, 3, 8, 6, 7, [0.80, 0.80, 0.78]);   // stair / lift core
    for (const x of [8, 14]) cyl(Z.s, sub(F, x, N * FH + 0.5, 6), 1.3, 2.4, 10, [0.15, 0.30, 0.55]); // water tanks
    for (const x of [-12, 12]) beam(Z.m, F, [x, N * FH + 0.5, -Dd / 2 + 2], [x, N * FH + 6, -Dd / 2 + 2], 0.25, C.dsteel);
    signBoard(Z, sub(F, 0, N * FH + 5.5, -Dd / 2 + 2, PI), 34, 4.2, 3, 0.3);
    logoPanel(Z, sub(F, W / 2 + 0.35, N * FH - 6, 0, PI / 2), 5);
    // entrance canopy facing the gate side
    bx(Z.s, F, W / 2 + 3, 3.2, 0, 6, 0.3, 8, BRAND.navy);
    for (const z of [-3.6, 3.6]) bx(Z.m, F, W / 2 + 5.6, 0, z, 0.3, 3.2, 0.3, C.steel);
    // workers' buses, Mustafa livery
    for (let i = 0; i < 4; i++) bus(Z, frame(-150, y, 515 + i * 4.2, PI), i);
    // bicycles and a tea stall by the wall for the shift change
    BUILD.stall(Z, { x: -230, y, z: 514, yaw: PI, k: 3 });
  };
  function bus(Z, F, k) { // workers' bus (length along local x)
    wheels(Z, F, [[3.6, 1.05], [-3.4, 1.05]], 0.5, 0.35, 1.05);
    bx(Z.m, F, 0, 0.5, 0, 11, 2.7, 2.45, BRAND.white);
    bx(Z.m, F, 0, 3.2, 0, 10.6, 0.15, 2.3, [0.75, 0.75, 0.72]);
    for (const s of [-1, 1]) {
      bx(Z.k, F, -0.4, 1.95, s * 1.235, 9.4, 0.85, 0.02, C.glass);
      bx(Z.k, F, 0, 1.0, s * 1.235, 11, 0.45, 0.02, BRAND.navy); bx(Z.k, F, 0, 1.47, s * 1.235, 11, 0.12, 0.02, BRAND.gold);
      logoPanel(Z, sub(F, -3.2, 0.95, s * 1.27, s > 0 ? 0 : PI), 0.55);
    }
    bx(Z.k, F, 5.51, 1.4, 0, 0.02, 1.4, 2.2, C.glass); bx(Z.g, F, 5.52, 0.75, 0.85, 0.02, 0.2, 0.3, C.lampW); bx(Z.g, F, 5.52, 0.75, -0.85, 0.02, 0.2, 0.3, C.lampW);
    void k;
  }

  // conformal strip (crop rows, paths): from a to b, width w, lifted above the terrain
  function strip(Z, ax, az, bx2, bz, w, col, lift) {
    const L = Math.hypot(bx2 - ax, bz - az), n = Math.max(1, Math.ceil(L / 4)), nx = -(bz - az) / L * w / 2, nz = (bx2 - ax) / L * w / 2;
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, x0 = ax + (bx2 - ax) * t0, z0 = az + (bz - az) * t0, x1 = ax + (bx2 - ax) * t1, z1 = az + (bz - az) * t1;
      const P = (x, z) => [x, I.heightAt(x, z) + (lift || 0.05), z];
      quadUp(Z.k, P(x0 - nx, z0 - nz), P(x0 + nx, z0 + nz), P(x1 + nx, z1 + nz), P(x1 - nx, z1 - nz), col);
    }
  }
  const IDF = frame(0, 0, 0);
  function quadUp(B, a, b, c, d, col) { // an upward-facing quad whatever the order of its corners
    const cy = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    if (cy >= 0) quad(B, IDF, a, b, c, d, [0, 1, 0], col); else quad(B, IDF, a, d, c, b, [0, 1, 0], col);
  }
  BUILD.farm = (Z, it) => {
    const s = SITES.farm, R = rng(777);
    const gy = (x, z) => I.heightAt(x, z);
    // fields: mustard (yellow), paddy (green) and fallow rows, north of the yard
    const fields = [[602, -1822, 650, -1712, [0.78, 0.62, 0.05]], [652, -1822, 698, -1766, [0.18, 0.42, 0.08]], [652, -1762, 698, -1712, [0.30, 0.48, 0.10]]];
    for (const [x0, z0, x1, z1, c] of fields) {
      strip(Z, (x0 + x1) / 2, z0, (x0 + x1) / 2, z1, x1 - x0, [0.24, 0.17, 0.10], 0.04);
      for (let x = x0 + 1; x < x1 - 0.5; x += 1.6) strip(Z, x, z0 + 1, x, z1 - 1, 0.9, sc(c, 0.85 + R() * 0.25), 0.18 + (c[0] > 0.5 ? 0.25 : 0.1));
      for (const z of [z0, z1]) strip(Z, x0, z, x1, z, 0.6, [0.30, 0.24, 0.14], 0.3); // bunds
    }
    strip(Z, 700, -1640, 612, -1640, 3.2, [0.40, 0.32, 0.20], 0.06);      // farm track from the gate
    strip(Z, 655, -1640, 655, -1590, 3.0, [0.40, 0.32, 0.20], 0.06);
    // dairy barn (open front with stalls), red with white trim and the logo
    const by = Math.max(gy(630, -1655), gy(670, -1655)) + 0.3;
    const B = frame(632, by, -1655, 0), red = [0.45, 0.08, 0.05];
    box(Z.s, sub(B, 0, -3, 0), 34, 3, 20, [0.50, 0.48, 0.44]);
    for (const x of [-16, 16]) bx(Z.s, B, x, 0, 0, 0.4, 5, 18, red);
    bx(Z.s, B, 0, 0, -9, 32, 5, 0.4, red); bx(Z.s, B, 0, 3.6, 9, 32, 1.4, 0.4, red);
    for (let x = -14; x <= 14; x += 4) { bx(Z.s, B, x, 0, 9, 0.4, 3.6, 0.4, C.white); bx(Z.s, B, x, 0, 4, 0.12, 1.2, 9, C.white); }
    bx(Z.s, B, 0, 0, -6, 30, 0.9, 1.2, [0.42, 0.40, 0.36]); // feed trough
    for (const sx of [-1, 1]) bx(Z.s, sub(B, 0, 5, sx * 5, 0, sx * 0.45), 0, 0, 0, 34, 0.2, 11.6, [0.32, 0.33, 0.35]);
    for (const x of [-16.1, 16.1]) { const G = sub(B, x, 5, 0, PI / 2); tri(Z.s, G, [-9.2, 0, 0], [9.2, 0, 0], [0, 4.4, 0], [0, 0, 1], red); tri(Z.s, G, [9.2, 0, 0], [-9.2, 0, 0], [0, 4.4, 0], [0, 0, -1], red); }
    signBoard(Z, sub(B, 0, 5.2, 9.3), 16, 1.9, 4, 0.2);
    logoPanel(Z, sub(B, 16.4, 6.2, 0, PI / 2), 2.4);
    cyl(Z.m, sub(B, 20, 0, -6), 2.4, 13, 14, [0.72, 0.72, 0.70]); cyl(Z.m, sub(B, 20, 13, -6), 2.45, 1.6, 14, [0.6, 0.6, 0.6], 0.3); // feed silo
    // open hay shed and tin implement shed
    const HS = frame(675, Math.max(gy(662, -1682), gy(688, -1682)) + 0.2, -1682, 0);
    for (const x of [-12, -4, 4, 12]) for (const z of [-7, 7]) bx(Z.m, HS, x, -1, z, 0.3, 7, 0.3, C.dsteel);
    bx(Z.s, sub(HS, 0, 6, 0, 0, 0.1), 0, 0, 0, 26, 0.12, 16, C.rust);
    for (let i = 0; i < 18; i++) bx(Z.s, HS, -10 + (i % 6) * 3.6, -0.2 + Math.floor(i / 6) * 1.2, -2 + (i % 2) * 2.4, 3.2, 1.2, 2.2, sc(C.hay, 0.9 + (i % 3) * 0.06));
    // haystacks, pond with reeds, a tube well, cow dung cakes drying on a wall (a Bengal touch)
    for (const [x, z] of [[612, -1700], [620, -1694], [692, -1700]]) BUILD.hay(Z, { x, z, y: gy(x, z) });
    const PX = 612, PZ = -1612, pr = 8;
    let pmin = 1e9; for (let a = 0; a < 16; a++) pmin = Math.min(pmin, gy(PX + Math.cos(a / 16 * 2 * PI) * pr, PZ + Math.sin(a / 16 * 2 * PI) * pr));
    const wy = pmin - 0.25;
    for (let a = 0; a < 20; a++) {
      const a0 = a / 20 * 2 * PI, a1 = (a + 1) / 20 * 2 * PI, P0 = [PX + Math.cos(a0) * pr, 0, PZ + Math.sin(a0) * pr], P1 = [PX + Math.cos(a1) * pr, 0, PZ + Math.sin(a1) * pr];
      tri(Z.gl, IDF, [PX, wy, PZ], [P1[0], wy, P1[2]], [P0[0], wy, P0[2]], [0, 1, 0], [0.05, 0.12, 0.10]);
      const t0 = [P0[0], gy(P0[0], P0[2]) + 0.05, P0[2]], t1 = [P1[0], gy(P1[0], P1[2]) + 0.05, P1[2]];
      quad(Z.s, IDF, [P1[0], wy - 0.6, P1[2]], [P0[0], wy - 0.6, P0[2]], t0, t1, [-(P0[0] + P1[0]) / 2 + PX, 0, -(P0[2] + P1[2]) / 2 + PZ], [0.25, 0.18, 0.10]);
      const o0 = [PX + Math.cos(a0) * (pr + 1.5), 0, PZ + Math.sin(a0) * (pr + 1.5)], o1 = [PX + Math.cos(a1) * (pr + 1.5), 0, PZ + Math.sin(a1) * (pr + 1.5)];
      quadUp(Z.k, t1, t0, [o0[0], gy(o0[0], o0[2]) + 0.06, o0[2]], [o1[0], gy(o1[0], o1[2]) + 0.06, o1[2]], [0.28, 0.21, 0.12]);
      if (a % 2) for (let k = 0; k < 4; k++) { const rr = pr - 0.3 - R() * 0.8, aa = a0 + R() * 0.3; cyl(Z.c, frame(PX + Math.cos(aa) * rr, wy - 0.1, PZ + Math.sin(aa) * rr), 0.03, 1.2 + R(), 3, [0.25, 0.40, 0.10], 0.0); }
    }
    for (const [x, z] of [[606, -1626], [618, -1598]]) BUILD.palm(Z, { x, z, yaw: 0, k: x, h: 9 });
    const TW = frame(640, gy(640, -1625), -1625); cyl(Z.m, TW, 0.06, 1.1, 6, [0.15, 0.30, 0.20]); bx(Z.m, TW, 0.25, 0.9, 0, 0.6, 0.08, 0.08, [0.15, 0.30, 0.20]); bx(Z.s, TW, 0, -0.1, 0, 1.6, 0.12, 1.6, C.concrete);
    // fences: pasture (posts and three rails, gate gap toward the yard) and the farm boundary
    const fence = (ax, az, bx2, bz, gapAt) => {
      const L = Math.hypot(bx2 - ax, bz - az), n = Math.ceil(L / 2.5);
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = ax + (bx2 - ax) * t, z = az + (bz - az) * t;
        if (gapAt && Math.hypot(x - gapAt[0], z - gapAt[1]) < 2.5) continue;
        cyl(Z.s, frame(x, gy(x, z) - 0.2, z), 0.08, 1.6, 5, [0.30, 0.20, 0.12]);
        if (i < n) {
          const x2 = ax + (bx2 - ax) * (i + 1) / n, z2 = az + (bz - az) * (i + 1) / n;
          if (gapAt && Math.hypot((x + x2) / 2 - gapAt[0], (z + z2) / 2 - gapAt[1]) < 2.5) continue;
          for (const h of [0.45, 0.85, 1.25]) beam(Z.s, IDF, [x, gy(x, z) + h, z], [x2, gy(x2, z2) + h, z2], 0.06, [0.40, 0.28, 0.16]);
        }
      }
    };
    const P = PASTURE;
    fence(P.x0, P.z0, P.x1, P.z0, [655, P.z0]); fence(P.x1, P.z0, P.x1, P.z1); fence(P.x1, P.z1, P.x0, P.z1); fence(P.x0, P.z1, P.x0, P.z0);
    fence(s.x0, s.z0, s.x1, s.z0); fence(s.x0, s.z1, s.x1, s.z1); fence(s.x1, s.z0, s.x1, s.z1, [s.gate.x, s.gate.z]);
    // water trough, salt lick and a shade tree in the pasture
    const WT = frame(690, gy(690, -1520), -1520); bx(Z.s, WT, 0, 0, 0, 1.0, 0.6, 4, C.concrete); bx(Z.gl, WT, 0, 0.5, 0, 0.8, 0.02, 3.8, [0.08, 0.16, 0.18]);
    gateArch(Z, frame(s.gate.x + 0.5, gy(s.gate.x, s.gate.z), s.gate.z, -PI / 2), 8, 4);
  };

  // ---------- the herd (pure logic, also used by tests) ----------
  // cow: {x, z, yaw, st: 'idle'|'graze'|'walk', t, tx, tz, phase, head (0 up .. 1 down), coat, bull, moo}
  function Herd(n, pen, seed) {
    const R = rng(seed || 99), H = { cows: [], pen, inset: 2.5 };
    const COATS = ['brown', 'white', 'bw', 'red', 'brown', 'bw', 'black', 'red'];
    const ok = (x, z) => x > pen.x0 + H.inset && x < pen.x1 - H.inset && z > pen.z0 + H.inset && z < pen.z1 - H.inset;
    const pick = () => [pen.x0 + H.inset + 1 + R() * (pen.x1 - pen.x0 - 2 * H.inset - 2), pen.z0 + H.inset + 1 + R() * (pen.z1 - pen.z0 - 2 * H.inset - 2)];
    for (let i = 0; i < n; i++) {
      let p = pick();
      for (let k = 0; k < 20 && H.cows.some(c => Math.hypot(c.x - p[0], c.z - p[1]) < 3.5); k++) p = pick();
      H.cows.push({ x: p[0], z: p[1], yaw: R() * PI * 2, st: 'graze', t: R() * 6, tx: p[0], tz: p[1], phase: R() * 6, head: 1, coat: COATS[i % COATS.length], bull: i % 6 === 2, calf: i % 7 === 5, moo: 8 + R() * 40, speed: 0, tail: R() * 6 });
    }
    H.ok = ok;
    H.step = function (dt, onMoo) {
      for (const c of H.cows) {
        c.t -= dt; c.tail += dt * (1.5 + (c.st === 'walk' ? 1 : 0));
        if (c.t <= 0) { // next behaviour
          const r = R();
          if (r < 0.35) { c.st = 'walk'; [c.tx, c.tz] = pick(); c.t = 20; }
          else if (r < 0.8) { c.st = 'graze'; c.t = 5 + R() * 12; }
          else { c.st = 'idle'; c.t = 3 + R() * 6; }
        }
        let want = 0;
        if (c.st === 'walk') {
          const dx = c.tx - c.x, dz = c.tz - c.z, d = Math.hypot(dx, dz);
          if (d < 1) { c.st = 'graze'; c.t = 4 + R() * 8; }
          else {
            const ty = Math.atan2(-dz, dx); let da = ty - c.yaw; da = Math.atan2(Math.sin(da), Math.cos(da));
            c.yaw += Math.max(-0.8 * dt, Math.min(0.8 * dt, da));
            want = Math.abs(da) < 1 ? (c.calf ? 0.9 : 0.7) : 0.15;
          }
        }
        c.speed += (want - c.speed) * Math.min(1, dt * 1.5);
        const nx = c.x + Math.cos(c.yaw) * c.speed * dt, nz = c.z - Math.sin(c.yaw) * c.speed * dt;
        let blocked = !ok(nx, nz);
        for (const o of H.cows) if (o !== c && Math.hypot(o.x - nx, o.z - nz) < 2.2 && Math.hypot(o.x - c.x, o.z - c.z) > Math.hypot(o.x - nx, o.z - nz)) blocked = true;
        if (blocked) { if (c.st === 'walk') { c.st = 'idle'; c.t = 1 + R() * 3; } c.speed = 0; } else { c.x = nx; c.z = nz; }
        c.phase += c.speed * dt * 2.6;
        const hw = c.st === 'graze' ? 1 : 0; c.head += (hw - c.head) * Math.min(1, dt * 1.2);
        c.moo -= dt; if (c.moo <= 0) { c.moo = 25 + R() * 50; if (onMoo) onMoo(c); }
      }
    };
    return H;
  }
  const COAT = { brown: [0.30, 0.16, 0.07], white: [0.80, 0.78, 0.72], bw: [0.05, 0.05, 0.05], red: [0.42, 0.12, 0.05], black: [0.04, 0.04, 0.04] };

  // runtime herd: one InstancedMesh of boxes for every body part, posed each frame
  function herdRuntime(THREE, scene, gfx) {
    const n = gfx >= 2 ? 22 : gfx >= 1 ? 14 : 8;
    const H = Herd(n, PASTURE, 4242), PER = 18;
    const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0 });
    const im = new THREE.InstancedMesh(geo, mat, n * PER); im.name = 'isDressHerd'; im.castShadow = gfx >= 1; im.receiveShadow = true;
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false;
    const col = new THREE.Color();
    const M = new THREE.Matrix4(), Root = new THREE.Matrix4(), J = new THREE.Matrix4(), L = new THREE.Matrix4(), T = new THREE.Matrix4();
    const q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    // part: [pivot x, y, z, size x, y, z, offset x, y, z (from the pivot, box bottom-centred), joint]
    function partColors(c, i) {
      const base = COAT[c.coat], white = COAT.white, pink = [0.70, 0.45, 0.40], horn = [0.75, 0.70, 0.55], dark = [0.05, 0.04, 0.03];
      const muzzle = c.coat === 'white' ? [0.55, 0.45, 0.40] : [0.12, 0.10, 0.09];
      const patch = c.coat === 'bw' ? white : c.coat === 'brown' && i % 2 ? white : sc(base, 0.8);
      return [base, base, base, base, base, base, base, muzzle, horn, horn, base, base, dark, patch, patch, c.bull ? base : pink, base, base];
    }
    let k = 0;
    H.cows.forEach((c, i) => { for (const cc of partColors(c, i)) im.setColorAt(k++, col.setRGB(cc[0], cc[1], cc[2])); });
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    scene.add(im);
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    function set(idx, base, px, py, pz, rx, ry, rz, ox, oy, oz, sx, sy, sz) {
      J.compose(v.set(px, py, pz), q.setFromEuler(e.set(rx, ry, rz)), one);
      L.compose(v.set(ox, oy, oz), q.identity(), s3.set(sx, sy, sz));
      M.multiplyMatrices(base, J).multiply(L); im.setMatrixAt(idx, M);
    }
    function pose() {
      H.cows.forEach((c, i) => {
        const b = i * PER, sz = c.calf ? 0.6 : c.bull ? 1.12 : 1, gy = I.heightAt(c.x, c.z);
        const bob = Math.sin(c.phase * 2) * 0.02 * (c.speed > 0.1 ? 1 : 0);
        Root.compose(v.set(c.x, gy + bob, c.z), q.setFromEuler(e.set(0, c.yaw, 0)), s3.set(sz, sz, sz));
        const sw = Math.sin(c.phase) * 0.45 * Math.min(1, c.speed * 2);
        // body, chest, rump
        set(b, Root, 0, 0.72, 0, 0, 0, 0, 0, 0, 0, 1.85, 0.78, 0.74);
        set(b + 1, Root, 0.62, 0.78, 0, 0, 0, 0, 0, 0, 0, 0.55, 0.78, 0.78);
        set(b + 2, Root, -0.7, 0.76, 0, 0, 0, 0, 0, 0, 0, 0.5, 0.8, 0.72);
        // legs: pivot at the hips/shoulders, swing about z
        set(b + 3, Root, 0.68, 0.78, 0.22, 0, 0, sw, 0, -0.78, 0, 0.16, 0.78, 0.16);
        set(b + 4, Root, 0.68, 0.78, -0.22, 0, 0, -sw, 0, -0.78, 0, 0.16, 0.78, 0.16);
        set(b + 5, Root, -0.72, 0.78, 0.22, 0, 0, -sw, 0, -0.78, 0, 0.17, 0.78, 0.17);
        set(b + 6, Root, -0.72, 0.78, -0.22, 0, 0, sw, 0, -0.78, 0, 0.17, 0.78, 0.17);
        // neck + head: pivot at the withers, lowered when grazing
        const nod = -0.15 - c.head * 0.95 + (c.st === 'idle' ? Math.sin(c.tail * 0.7) * 0.08 : 0) + (c.head > 0.6 ? Math.sin(c.tail * 3) * 0.05 : 0);
        const headTurn = c.st === 'idle' ? Math.sin(c.tail * 0.4) * 0.35 : 0;
        Root.multiply(T.compose(v.set(0.85, 1.3, 0), q.setFromEuler(e.set(0, headTurn, nod)), one));
        set(b + 10, Root, 0, 0, 0, 0, 0, 0, 0.2, -0.22, 0, 0.55, 0.42, 0.34);       // neck
        set(b + 11, Root, 0.55, -0.1, 0, 0, 0, -0.5, 0.05, -0.25, 0, 0.46, 0.36, 0.3); // head
        set(b + 7, Root, 0.55, -0.1, 0, 0, 0, -0.5, 0.33, -0.22, 0, 0.16, 0.26, 0.26); // muzzle
        const hl = c.bull ? 0.36 : c.calf ? 0.01 : 0.16;
        set(b + 8, Root, 0.5, 0.12, 0.13, 0.9, 0, 0, 0, 0, 0, 0.06, hl, 0.06);       // horns
        set(b + 9, Root, 0.5, 0.12, -0.13, -0.9, 0, 0, 0, 0, 0, 0.06, hl, 0.06);
        set(b + 16, Root, 0.45, 0.05, 0.17, 1.3, 0, 0, 0, 0, 0, 0.05, 0.18, 0.12); // ears
        set(b + 17, Root, 0.45, 0.05, -0.17, -1.3, 0, 0, 0, 0, 0, 0.05, 0.18, 0.12);
        Root.compose(v.set(c.x, gy + bob, c.z), q.setFromEuler(e.set(0, c.yaw, 0)), s3.set(sz, sz, sz));
        // tail swishing, patches, udder / dewlap
        set(b + 12, Root, -0.96, 1.42, 0, Math.sin(c.tail * 2.2) * 0.35, 0, -0.12, 0, -0.85, 0, 0.06, 0.85, 0.06);
        if (c.coat === 'bw' || c.coat === 'brown') { set(b + 13, Root, 0.1, 0.95, 0.375, 0, 0, 0, 0, 0, 0, 0.7, 0.42, 0.02); set(b + 14, Root, -0.45, 0.85, -0.375, 0, 0, 0, 0, 0, 0, 0.6, 0.5, 0.02); }
        else { im.setMatrixAt(b + 13, zero); im.setMatrixAt(b + 14, zero); }
        set(b + 15, Root, -0.5, 0.52, 0, 0, 0, 0, 0, 0, 0, 0.32, 0.22, 0.32);         // udder (or sheath, coat coloured on bulls)
      });
      im.instanceMatrix.needsUpdate = true;
    }
    pose();
    return { H, im, geo, mat, pose };
  }
  // moo: a sawtooth through two formant filters, pitch falling, positioned by distance and pan
  function moo(x, z, bull) {
    const A = VG.Audio, ctx = A && A.ctx && A.ctx(), bus = A && A.bus && A.bus(), G = VG.Game;
    if (!ctx || !bus || !G || !G.player) return;
    const p = G.player.pos, d = Math.hypot(x - p.x, z - p.z);
    if (d > 90) return;
    const t = ctx.currentTime, dur = 1.1 + Math.random() * 0.8, f0 = (bull ? 85 : 120) * (0.9 + Math.random() * 0.2);
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0 * 0.85, t); o.frequency.linearRampToValueAtTime(f0 * 1.1, t + 0.25); o.frequency.linearRampToValueAtTime(f0 * 0.75, t + dur);
    const vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = 5.5; vg.gain.value = 3; vib.connect(vg); vg.connect(o.frequency);
    const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.setValueAtTime(400, t); f1.frequency.linearRampToValueAtTime(700, t + 0.3); f1.frequency.linearRampToValueAtTime(350, t + dur); f1.Q.value = 3;
    const f2 = ctx.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = 1500;
    const g = ctx.createGain(), vol = 0.5 / (1 + d * 0.08);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.12); g.gain.setValueAtTime(vol, t + dur - 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let out = g;
    if (ctx.createStereoPanner) { const pn = ctx.createStereoPanner(), yaw = G.player.yaw || 0; pn.pan.value = d > 0.5 ? Math.max(-1, Math.min(1, ((x - p.x) * Math.cos(yaw) - (z - p.z) * Math.sin(yaw)) / d)) * 0.8 : 0; g.connect(pn); out = pn; }
    o.connect(f1); f1.connect(f2); f2.connect(g); out.connect(bus);
    o.start(t); vib.start(t); o.stop(t + dur + 0.05); vib.stop(t + dur + 0.05);
  }
  // welding sparks on the ship yard hull: additive points, brighter at night
  function sparksRuntime(THREE, scene) {
    const SPOTS = [[1262, 14, 360], [1279, 12, 392], [1270, 15, 334], [1263, 13, 378]], N = 40 * SPOTS.length;
    const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), life = new Float32Array(N);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ color: 0xffd27a, size: 0.18, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const pts = new THREE.Points(g, m); pts.name = 'isDressSparks'; pts.frustumCulled = false; scene.add(pts);
    const flashG = new THREE.BufferGeometry(), fp = new Float32Array(SPOTS.length * 3); flashG.setAttribute('position', new THREE.BufferAttribute(fp, 3));
    const flashM = new THREE.PointsMaterial({ color: 0xbfe0ff, size: 1.6, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const flash = new THREE.Points(flashG, flashM); flash.name = 'isDressWeldFlash'; flash.frustumCulled = false; scene.add(flash);
    SPOTS.forEach((s, i) => { fp[i * 3] = s[0]; fp[i * 3 + 1] = s[1]; fp[i * 3 + 2] = s[2]; });
    const on = SPOTS.map(() => 1);
    let t = 0;
    function tick(dt) {
      t += dt;
      const night = VG.Sky && VG.Sky.state && VG.Sky.state.night;
      for (let i = 0; i < N; i++) {
        const sp = Math.floor(i / 40), j = i * 3;
        life[i] -= dt;
        if (life[i] <= 0) {
          if (!on[sp]) { pos[j + 1] = -100; continue; }
          const s = SPOTS[sp]; pos[j] = s[0]; pos[j + 1] = s[1]; pos[j + 2] = s[2];
          vel[j] = (Math.random() - 0.5) * 4; vel[j + 1] = Math.random() * 3; vel[j + 2] = (Math.random() - 0.5) * 4; life[i] = 0.3 + Math.random() * 0.7;
        }
        vel[j + 1] -= 9.8 * dt; pos[j] += vel[j] * dt; pos[j + 1] += vel[j + 1] * dt; pos[j + 2] += vel[j + 2] * dt;
      }
      g.attributes.position.needsUpdate = true;
      // each welder works in bursts
      for (let i = 0; i < SPOTS.length; i++) on[i] = Math.sin(t * (0.6 + i * 0.17) + i * 2) > -0.2 ? 1 : 0;
      flashM.opacity = (0.4 + Math.random() * 0.6) * (night ? 1 : 0.5);
      for (let i = 0; i < SPOTS.length; i++) fp[i * 3 + 1] = on[i] ? SPOTS[i][1] : -100;
      flashG.attributes.position.needsUpdate = true;
      m.size = night ? 0.25 : 0.15;
    }
    return { tick, dispose() { g.dispose(); m.dispose(); flashG.dispose(); flashM.dispose(); scene.remove(pts); scene.remove(flash); } };
  }
  // sign atlas: one row per company name, plus the logo tile
  function signAtlas(THREE) {
    const W = 2048, H = 2048, cv = root.document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'), rh = H / SROWS;
    const logo = (cx, cy, r) => {
      g.fillStyle = '#c9901a'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
      g.fillStyle = '#0a2350'; g.beginPath(); g.arc(cx, cy, r * 0.86, 0, 7); g.fill();
      g.strokeStyle = '#e5b23a'; g.lineWidth = r * 0.16; g.lineJoin = 'miter'; g.lineCap = 'butt';
      g.beginPath(); g.moveTo(cx - r * 0.5, cy + r * 0.45); g.lineTo(cx - r * 0.5, cy - r * 0.4); g.lineTo(cx, cy + r * 0.12); g.lineTo(cx + r * 0.5, cy - r * 0.4); g.lineTo(cx + r * 0.5, cy + r * 0.45); g.stroke();
      g.fillStyle = '#e5b23a'; g.beginPath(); g.moveTo(cx - r * 0.62, cy + r * 0.58); g.lineTo(cx + r * 0.62, cy + r * 0.58); g.lineTo(cx, cy + r * 0.72); g.closePath(); g.fill();
    };
    function draw() {
      for (let r = 0; r < SROWS; r++) {
        const y0 = r * rh;
        const gr = g.createLinearGradient(0, y0, 0, y0 + rh); gr.addColorStop(0, '#0f3470'); gr.addColorStop(1, '#071a3c');
        g.fillStyle = gr; g.fillRect(0, y0, W, rh);
        g.fillStyle = '#c9901a'; g.fillRect(0, y0, W, 10); g.fillRect(0, y0 + rh - 10, W, 10);
        if (r < SIGNS.length) {
          logo(rh * 0.55, y0 + rh / 2, rh * 0.38);
          g.fillStyle = '#ffffff'; g.textBaseline = 'middle';
          g.font = 'bold 92px Rajdhani, "Segoe UI", sans-serif'; g.fillText(SIGNS[r][0].toUpperCase(), rh * 1.05, y0 + rh * 0.33, W - rh * 1.2);
          g.fillStyle = '#f0c85a'; g.font = '600 78px "Noto Sans Bengali", "Noto Sans", sans-serif'; g.fillText(SIGNS[r][1], rh * 1.05, y0 + rh * 0.71, W - rh * 1.2);
        } else if (r === 5) { g.fillStyle = '#0a2350'; g.fillRect(0, y0, rh, rh); logo(rh / 2, y0 + rh / 2, rh * 0.46); }
      }
    }
    draw();
    const t = new THREE.CanvasTexture(cv);
    if ('colorSpace' in t && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; else if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 8;
    if (root.document.fonts && root.document.fonts.load) Promise.all([root.document.fonts.load('600 78px "Noto Sans Bengali"', 'মোস্তফা'), root.document.fonts.load('bold 92px Rajdhani')]).then(() => { draw(); t.needsUpdate = true; }).catch(() => {});
    return t;
  }
  // island sign atlas: green welcome boards (a red disc as on the flag), brown place boards; Bangla on top, English below
  function islandSignAtlas(THREE, gfx) {
    const W = gfx >= 1 ? 1024 : 512, H = W * 2, cv = root.document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'), rh = H / IROWS, rows = signRows();
    function draw() {
      g.clearRect(0, 0, W, H);
      rows.forEach((r, i) => {
        const y0 = i * rh, welcome = r.style === 'welcome';
        g.fillStyle = welcome ? '#006a4e' : '#5a2e12'; g.fillRect(0, y0, W, rh);
        g.strokeStyle = '#f4f1e8'; g.lineWidth = rh * 0.05; g.strokeRect(rh * 0.06, y0 + rh * 0.06, W - rh * 0.12, rh - rh * 0.12);
        let tx = rh * 0.3;
        if (welcome) { g.fillStyle = '#f42a41'; g.beginPath(); g.arc(rh * 0.62, y0 + rh / 2, rh * 0.28, 0, 7); g.fill(); tx = rh * 1.12; }
        g.fillStyle = '#ffffff'; g.textBaseline = 'middle';
        g.font = '600 ' + Math.round(rh * 0.42) + 'px "Noto Sans Bengali", "Noto Sans", sans-serif'; g.fillText(r.bn, tx, y0 + rh * 0.36, W - tx - rh * 0.2);
        g.fillStyle = welcome ? '#e8f2ec' : '#f3dcc0';
        g.font = 'bold ' + Math.round(rh * 0.27) + 'px Rajdhani, "Segoe UI", sans-serif'; g.fillText(r.en.toUpperCase(), tx, y0 + rh * 0.75, W - tx - rh * 0.2);
      });
    }
    draw();
    const t = new THREE.CanvasTexture(cv);
    if ('colorSpace' in t && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; else if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding;
    t.anisotropy = gfx >= 1 ? 4 : 1;
    if (root.document.fonts && root.document.fonts.load) root.document.fonts.load('600 40px "Noto Sans Bengali"', 'স্বাগতম').then(() => { draw(); t.needsUpdate = true; }).catch(() => {});
    return t;
  }
  // map landmarks for the division places (one per place sign)
  function placeLandmarks(pl) {
    const keys = Object.keys(PLACE_ROW), out = [];
    for (const it of (pl.zones['div-signs'] || [])) {
      if (it.t !== 'isign' || it.row < 7) continue;
      const k = keys.find(q => PLACE_ROW[q] === it.row);
      out.push({ id: 'div-' + k, kind: 'place', x: Math.round(it.x), z: Math.round(it.z), r: 60, name: PLACES[k][0], bn: PLACES[k][1], island: it.island });
    }
    return out;
  }
  // hide jungle/port trees standing inside the sites (instances scaled to zero, colliders off)
  function clearTrees(scene, P) {
    const rs = siteRects().concat([{ x0: 1240, z0: 372, x1: 1300, z1: 450 }], DIV_RECTS);
    const inside = (x, z) => rs.some(r => x > r.x0 - 3 && x < r.x1 + 3 && z > r.z0 - 3 && z < r.z1 + 3);
    const M = new root.THREE.Matrix4(), zero = new root.THREE.Matrix4().makeScale(0, 0, 0), p = new root.THREE.Vector3();
    scene.traverse((o) => {
      if (!o.isInstancedMesh || !o.name || o.name.indexOf('isTrees-') !== 0) return;
      let hit = false;
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); p.setFromMatrixPosition(M); if (inside(p.x, p.z)) { o.setMatrixAt(i, zero); hit = true; } }
      if (hit) o.instanceMatrix.needsUpdate = true;
    });
    if (P && P.query) for (const r of rs) for (const b of P.query(r.x0 - 3, r.z0 - 3, r.x1 + 3, r.z1 + 3)) if (b.tree && inside((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2)) b.dead = true;
  }

  // ======================================================================================================
  // Divisions: the islands carry Bangladesh's division names, as in Mustafa City. A green welcome sign at
  // every bridge end and brown place signs (English + Bangla, own atlas), Sylhet tea-garden rows on the south
  // hill slopes, Rajshahi rice paddies and a mango orchard, Khulna mangroves (Sundarbans style) on the west
  // shore, Barishal's floating market, Rangpur's town bazaar and rail yard, Chattogram's container terminal.
  // Zones 'div-<island>' (culled with their island) and 'div-signs'; the tea rows and the orchard thin out on Low.
  // ======================================================================================================
  const PLACES = {
    ctg: ['Chattogram Container Terminal', 'চট্টগ্রাম কন্টেইনার টার্মিনাল'],
    tea: ['Sylhet Tea Estate', 'সিলেট চা বাগান'],
    mango: ['Rajshahi Mango Orchard', 'রাজশাহী আমবাগান'],
    paddy: ['Rajshahi Rice Paddies', 'রাজশাহী ধানক্ষেত'],
    mangrove: ['Sundarbans Mangroves', 'সুন্দরবন ম্যানগ্রোভ'],
    market: ['Barishal Floating Market', 'বরিশাল ভাসমান হাট'],
    bazaar: ['Rangpur Town Bazaar', 'রংপুর শহর বাজার'],
    rail: ['Rangpur Rail Yard', 'রংপুর রেল ইয়ার্ড'],
  };
  // island sign atlas rows: 0..6 the welcome signs (I.ISLANDS order), then the place signs
  const IROWS = 16, PLACE_ROW = {};
  Object.keys(PLACES).forEach((k, i) => { PLACE_ROW[k] = 7 + i; });
  const isignUV = (row) => [0, 1 - (row + 1) / IROWS, 1, 1 - row / IROWS];
  // "Welcome to ..." in Bangla takes the locative ending of each name
  const WELCOME_BN = { city: 'চট্টগ্রামে স্বাগতম', port: 'খুলনায় স্বাগতম', airport: 'ঢাকায় স্বাগতম', beach: 'রাজশাহীতে স্বাগতম', jungle: 'সিলেটে স্বাগতম', village: 'বরিশালে স্বাগতম', army: 'রংপুরে স্বাগতম' };
  const signRows = () => I.ISLANDS.map(i => ({ en: 'WELCOME TO ' + i.name.toUpperCase(), bn: WELCOME_BN[i.id] || (i.bn + ' · স্বাগতম'), style: 'welcome' }))
    .concat(Object.keys(PLACES).map(k => ({ en: PLACES[k][0], bn: PLACES[k][1], style: 'place' })));
  // places the plan keeps clear of (economy stalls and fun sites load after this module): [x, z, r]
  const DIV_AVOID = [[129, 1063, 26], [215, 1124, 26], [21, 1020, 30], [-181, 1093, 24], [290, 1100, 30], [-10, 1300, 40], [860, -1150, 40], [938, 255, 30],
    [980, 250, 6], [1040, -260, 6], [-180, 1120, 6], [250, 1250, 6], [900, -1000, 6], [-1100, -1650, 6], [-450, -1650, 6]]; // ... and golden mangoes
  const TEA_BOX = { x0: 880, x1: 1330, z0: -1330, z1: -1070 }; // the south slopes of the Sylhet hills (where AERD used to be)
  const PADDY_BOX = { x0: -330, x1: -120, z0: 1055, z1: 1225 };
  const MANGO_BOX = { x0: 55, x1: 300, z0: 1055, z1: 1235 };
  const RAIL = { x0: -290, x1: -146, zs: [-1722, -1716.5, -1711] };
  const CTG_YARD = { x0: 535, x1: 700, z0: 135, z1: 238 }; // Chattogram's container terminal, east of the last avenue, by the launch terminal
  const TEA_MAX = 6; // patches (about 200 bushes each)
  let DIV_RECTS = []; // where the islands' own trees give way (tea, orchard, paddies, rail yard)

  function avoided(x, z, r) { for (const [ax, az, ar] of DIV_AVOID) if (Math.hypot(ax - x, az - z) < ar + r) return true; return false; }
  // the boat ghats (vehicles.js, loaded before this module in the game): jetties and their moored boats stay clear
  let GHATS = null;
  function nearGhat(x, z, r) {
    if (!GHATS) { try { GHATS = VG.Vehicles && VG.Vehicles.ghats ? VG.Vehicles.ghats() || [] : []; } catch (e) { GHATS = []; } }
    for (const g of GHATS) {
      if (segDist(x, z, [g.x0, g.z0, g.x1, g.z1]) < r + 10) return true;
      for (const b of g.boats || []) if (Math.hypot(b.x - x, b.z - z) < r + 12) return true;
    }
    return false;
  }
  // a sign beside the nearest road of an island, between that road and (x, z), facing the road
  function roadSign(S, island, x, z, row, w) {
    const near = [];
    for (const r of I.roads) if (r.island === island) for (const p of r.pts) near.push([Math.hypot(p[0] - x, p[1] - z), p]);
    near.sort((p, q) => p[0] - q[0]);
    for (const [, best] of near.slice(0, 40)) { // the nearest road vertices first
      const dx = x - best[0], dz = z - best[1], l = Math.hypot(dx, dz) || 1;
      for (const d of [10, 13, 16, 20, 25]) {
        for (const s of [0, 6, -6]) {
          const px = best[0] + dx / l * d - dz / l * s, pz = best[1] + dz / l * d + dx / l * s;
          if (avoided(px, pz, w / 2)) continue;
          const it = S.try('isign', px, pz, Math.atan2(best[0] - px, best[1] - pz), w / 2 + 0.5, { minH: 0.8 }, { row, w, h: w / 8, post: 2.6, island });
          if (it) return it;
        }
      }
    }
    return null;
  }
  function divisionPlan(rects, cols) {
    const sites = [], keep = (Sx) => { sites.push(Sx); return Sx; }, items = { some: (f) => sites.some(q => q.items.some(f)) };
    DIV_RECTS = [];
    let S = keep(site(0, 0, 3200, rects)); // welcome signs: every bridge end
    // ---- welcome signs: at both ends of every bridge, on the left of the traffic coming off it, facing it
    for (const br of I.BRIDGES) for (const end of ['a', 'b']) {
      const isl = I.byId[end === 'a' ? br.from : br.to], row = I.ISLANDS.indexOf(isl);
      const along = end === 'a' ? br.a : br.b, inl = end === 'a' ? -br.s : br.s;
      const dX = br.axis === 'x' ? inl : 0, dZ = br.axis === 'z' ? inl : 0, lX = dZ, lZ = -dX;
      let done = null;
      for (const back of [14, 22, 30, 42, 56]) {
        for (const side of [15, 18, 22, 27]) {
          const ax = br.axis === 'x' ? along + inl * back : br.c, az = br.axis === 'z' ? along + inl * back : br.c;
          done = S.try('isign', ax + lX * side, az + lZ * side, Math.atan2(-dX, -dZ), 6.5, { minH: 0.8 }, { row, w: 12, h: 1.5, post: 3.2, island: isl.id, bridge: br.id });
          if (done) break;
        }
        if (done) break;
      }
    }
    // ---- Chattogram: a container terminal on the east shore (stacks, reach stackers, terminal trucks, floodlights)
    S = keep(site((CTG_YARD.x0 + CTG_YARD.x1) / 2, (CTG_YARD.z0 + CTG_YARD.z1) / 2, 160, rects));
    const RC = rng(5151); let nBlocks = 0;
    roadSign(S, 'city', CTG_YARD.x0 + 20, (CTG_YARD.z0 + CTG_YARD.z1) / 2, PLACE_ROW.ctg, 10);
    for (let czk = CTG_YARD.z0 + 18; czk < CTG_YARD.z1 - 12; czk += 30) for (let cxk = CTG_YARD.x0 + 24; cxk < CTG_YARD.x1 - 12; cxk += 34) {
      if (nBlocks >= 6 || !S.ok(cxk, czk, 13, { minH: 2.5 })) continue;
      nBlocks++;
      let y0 = -1e9; for (const [ox, oz] of [[-12, -10], [12, -10], [-12, 10], [12, 10], [0, 0]]) y0 = Math.max(y0, I.heightAt(cxk + ox, czk + oz));
      const hmax = 1 + Math.floor(RC() * 3), cells = [];
      for (let i = 0; i < 2; i++) for (let j = 0; j < 8; j++) {
        if (RC() < 0.1) continue;
        const h = Math.max(1, Math.min(4, hmax - (RC() < 0.35 ? 1 : 0)));
        const stack = [];
        for (let l = 0; l < h; l++) stack.push({ row: Math.floor(RC() * ROWS), rust: RC(), tint: 0.8 + RC() * 0.25, dirt: RC() });
        cells.push({ i, j, stack });
      }
      S.put('block', cxk, czk, 0, 13.5, { cells, y0: Math.round(y0 * 100) / 100 });
      for (const c of cells) {
        const x = cxk - 6.25 + c.i * 12.5, z = czk - 9.1 + c.j * 2.6;
        cols.push({ x0: x - 6.1, y0: y0 - 0.7, z0: z - 1.22, x1: x + 6.1, y1: y0 + c.stack.length * 2.6, z1: z + 1.22, mat: 'metal' });
      }
    }
    for (let i = 0, tries = 0; i < 5 && tries < 200; tries++) {
      const x = CTG_YARD.x0 + RC() * (CTG_YARD.x1 - CTG_YARD.x0), z = CTG_YARD.z0 + RC() * (CTG_YARD.z1 - CTG_YARD.z0), t = ['stacker', 'truck', 'mast', 'stacker', 'mast'][i];
      if (S.try(t, x, z, Math.floor(RC() * 4) * PI / 2, t === 'mast' ? 2 : 6, { minH: 2.5 }, { k: Math.floor(RC() * 1000), h: 26 })) i++;
    }
    DIV_RECTS.push({ x0: CTG_YARD.x0, z0: CTG_YARD.z0, x1: CTG_YARD.x1, z1: CTG_YARD.z1 });
    // ---- Sylhet: tea-garden rows along the contours, a few shade trees, the estate sign
    const R = rng(4242), teaAt = [];
    S = keep(site((TEA_BOX.x0 + TEA_BOX.x1) / 2, (TEA_BOX.z0 + TEA_BOX.z1) / 2, 320, rects));
    for (let cz = TEA_BOX.z0 + 30; cz <= TEA_BOX.z1 - 30; cz += 62) for (let cx = TEA_BOX.x0 + 30; cx <= TEA_BOX.x1 - 30; cx += 62) {
      if (teaAt.length >= TEA_MAX || I.islandAt(cx, cz) !== I.byId.jungle || avoided(cx, cz, 34)) continue;
      const h = I.heightAt(cx, cz); if (h < 7 || h > 60) continue;
      const gx = (I.heightAt(cx + 6, cz) - I.heightAt(cx - 6, cz)) / 12, gz = (I.heightAt(cx, cz + 6) - I.heightAt(cx, cz - 6)) / 12, g = Math.hypot(gx, gz);
      if (g < 0.04 || g > 0.75) continue;
      const nx = gx / g, nz = gz / g, tx = -nz, tz = nx, yaw = Math.atan2(-tz, tx), segs = [];
      for (let k = -9; k <= 9; k++) for (let j = -6; j <= 6; j++) {
        const x = cx + nx * k * 3.2 + tx * j * 5, z = cz + nz * k * 3.2 + tz * j * 5;
        if (Math.abs(x - cx) > 31 || Math.abs(z - cz) > 31 || !S.ok(x, z, 1.9, { minH: 4 })) continue;
        segs.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10, Math.round(I.heightAt(x, z) * 100) / 100, k & 1]);
      }
      if (segs.length < 60) continue;
      const trees = [];
      for (let i = 0; i < 5; i++) { const x = cx + (R() - 0.5) * 52, z = cz + (R() - 0.5) * 52; if (S.ok(x, z, 1, { minH: 4 })) trees.push([Math.round(x), Math.round(z), Math.round(I.heightAt(x, z) * 100) / 100]); }
      S.put('teapatch', cx, cz, yaw, 34, { segs, trees });
      teaAt.push([cx, cz]); DIV_RECTS.push({ x0: cx - 33, z0: cz - 33, x1: cx + 33, z1: cz + 33 });
    }
    if (teaAt.length) {
      const m = teaAt.reduce((a, p) => [a[0] + p[0] / teaAt.length, a[1] + p[1] / teaAt.length], [0, 0]);
      roadSign(S, 'jungle', m[0], m[1], PLACE_ROW.tea, 9);
    }
    // ---- Rajshahi: rice paddies (green and ripening), a mango orchard in rows
    S = keep(site(0, 1140, 420, rects));
    for (let z = PADDY_BOX.z0 + 9; z < PADDY_BOX.z1 - 9; z += 19) for (let x = PADDY_BOX.x0 + 12; x < PADDY_BOX.x1 - 12; x += 25) {
      if (avoided(x, z, 14)) continue;
      let lo = 1e9, hi = -1e9;
      for (const [ox, oz] of [[-12, -9], [12, -9], [-12, 9], [12, 9], [0, 0]]) { const h = I.heightAt(x + ox, z + oz); lo = Math.min(lo, h); hi = Math.max(hi, h); }
      if (hi - lo > 1.6 || lo < 1.2) continue;
      if (!S.ok(x, z, 13, { minH: 1.2 })) continue;
      S.put('paddy', x, z, 0, 13, { w: 24, d: 18, k: Math.floor(R() * 1000) });
    }
    if (items.some(i => i.t === 'paddy')) { DIV_RECTS.push({ x0: PADDY_BOX.x0, z0: PADDY_BOX.z0, x1: PADDY_BOX.x1, z1: PADDY_BOX.z1 }); roadSign(S, 'beach', (PADDY_BOX.x0 + PADDY_BOX.x1) / 2, (PADDY_BOX.z0 + PADDY_BOX.z1) / 2, PLACE_ROW.paddy, 8); }
    let mangos = 0;
    const mangoSign = roadSign(S, 'beach', (MANGO_BOX.x0 + MANGO_BOX.x1) / 2, (MANGO_BOX.z0 + MANGO_BOX.z1) / 2, PLACE_ROW.mango, 9);
    for (let z = MANGO_BOX.z0 + 7; z < MANGO_BOX.z1 - 4; z += 15) for (let x = MANGO_BOX.x0 + 7; x < MANGO_BOX.x1 - 4; x += 15) {
      const px = x + (R() - 0.5) * 1.6, pz = z + (R() - 0.5) * 1.6;
      if (avoided(px, pz, 4) || I.heightAt(px, pz) < 1.5) continue;
      if (S.try('mango', px, pz, R() * PI * 2, 3.6, { minH: 1.5 }, { k: Math.floor(R() * 1000), h: 0.85 + R() * 0.35 })) mangos++;
    }
    if (mangos) DIV_RECTS.push({ x0: MANGO_BOX.x0, z0: MANGO_BOX.z0, x1: MANGO_BOX.x1, z1: MANGO_BOX.z1 });
    else if (mangoSign) mangoSign.row = -1; // (never: the orchard always has trees)
    // ---- Khulna: mangroves along the west shore (clear of the bridge, the quay and the fishing ghat)
    const PO = I.byId.port; let mg = null, nm = 0;
    S = keep(site(PO.x - 300, PO.z, 360, rects));
    shoreWalk('port', null, 0, 2, (px, pz, nx, nz) => {
      if (px > PO.x - 230 || pz < PO.z - 330 || pz > PO.z + 290 || Math.abs(pz - PO.z) < 40) return;
      for (const d of [3 + R() * 4, 10 + R() * 5]) {
        const x = px + nx * d + (R() - 0.5) * 3, z = pz + nz * d + (R() - 0.5) * 3;
        if (avoided(x, z, 3) || nearGhat(x, z, 3)) continue;
        if (S.try('mangrove', x, z, R() * PI * 2, 2.6, { minH: 0.4, maxH: 2.6 }, { k: Math.floor(R() * 1000), s: 0.8 + R() * 0.5 })) { nm++; if (!mg) mg = [x, z]; }
      }
    });
    if (nm) roadSign(S, 'port', mg[0] + 40, mg[1], PLACE_ROW.mangrove, 9);
    // ---- Barishal: the floating market, boats of fruit and vegetables off the north shore
    const vc = I.coast('village', 180).reduce((a, p) => (p[1] < a[1] ? p : a));
    let nb = 0;
    S = keep(site(vc[0], vc[1], 160, rects));
    for (let i = 0, tries = 0; i < 14 && tries < 400; tries++) {
      const x = vc[0] + (R() - 0.5) * 90, z = vc[1] - 16 - R() * 44;
      if (nearGhat(x, z, 4)) continue;
      if (S.try('mboat', x, z, (R() < 0.5 ? 0 : PI) + (R() - 0.5) * 0.7, 4.2, { minH: -9, maxH: -0.6 }, { k: Math.floor(R() * 1000) })) { i++; nb++; }
    }
    if (nb) roadSign(S, 'village', vc[0], vc[1] + 4, PLACE_ROW.market, 9);
    // ---- Rangpur: a town bazaar along the south ring road, a rail yard between it and the cantonment wall
    const AR = I.byId.army, ring = I.roads.find(r => r.island === 'army' && r.kind === 'ring');
    let lastB = null, nbz = 0;
    S = keep(site(AR.x, AR.z + 230, 260, rects));
    if (ring) for (let i = 0; i + 1 < ring.pts.length; i++) {
      const a = ring.pts[i], b = ring.pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let t = 0; t < L; t += 9) {
        const x = a[0] + (b[0] - a[0]) * t / L, z = a[1] + (b[1] - a[1]) * t / L;
        if (z < AR.z + 240 || x < AR.x - 135 || x > AR.x + 90) continue; // the bottom of the south arc
        if (lastB && Math.hypot(lastB[0] - x, lastB[1] - z) < 9) continue;
        const nx = AR.x - x, nz = AR.z - z, l = Math.hypot(nx, nz), sx = x + nx / l * 9.5, sz = z + nz / l * 9.5;
        if (S.try('stall', sx, sz, Math.atan2(x - sx, z - sz), 3.4, { minH: 1.5 }, { k: Math.floor(R() * 1000) })) { lastB = [x, z]; nbz++; }
      }
    }
    if (nbz) roadSign(S, 'army', AR.x - 20, AR.z + 270, PLACE_ROW.bazaar, 9);
    let nt = 0;
    for (const zt of RAIL.zs) for (let x = RAIL.x0; x < RAIL.x1; x += 12) if (S.try('track', x + 6, zt, 0, 0, { minH: 1.5, overlap: true }, { len: 12 })) nt++;
    if (nt) {
      DIV_RECTS.push({ x0: RAIL.x0 - 4, z0: RAIL.zs[0] - 6, x1: RAIL.x1 + 4, z1: RAIL.zs[2] + 10 });
      S.put('wagon', RAIL.x0 + 30, RAIL.zs[0], 0, 0, { k: 1 }); S.put('wagon', RAIL.x0 + 41, RAIL.zs[0], 0, 0, { k: 2 });
      S.put('wagon', RAIL.x0 + 70, RAIL.zs[1], 0, 0, { k: 3 }); S.put('wagon', RAIL.x0 + 81, RAIL.zs[1], 0, 0, { k: 4 }); S.put('wagon', RAIL.x0 + 92, RAIL.zs[1], 0, 0, { k: 5 });
      for (const [x, z, n] of [[RAIL.x0 + 30, RAIL.zs[0], 2], [RAIL.x0 + 70, RAIL.zs[1], 3]]) {
        const y = I.heightAt(x, z) + 0.35;
        cols.push({ x0: x - 5.6, z0: z - 1.5, x1: x - 5.6 + n * 11, z1: z + 1.5, y0: y, y1: y + 3.6, mat: 'metal' });
      }
      const st = S.try('station', RAIL.x1 - 6, RAIL.zs[2] + 4.4, 0, 0, { minH: 1.5, overlap: true }, { len: 22 });
      if (st) cols.push({ x0: st.x - 11, z0: st.z - 2.2, x1: st.x + 11, z1: st.z + 2.2, y0: st.y - 1, y1: st.y + 0.75, mat: 'concrete' });
      S.try('isign', RAIL.x1 - 6, RAIL.zs[2] + 7.8, 0, 0, { minH: 1.5, overlap: true }, { row: PLACE_ROW.rail, w: 9, h: 9 / 8, post: 3.6, island: 'army' });
    }
    return [].concat(...sites.map(q => q.items));
  }

  // ---------- builders ----------
  BUILD.isign = (Z, it) => { // a road sign: two posts, a board with its atlas row front and back
    const F = frame(it.x, it.y, it.z, it.yaw), w = it.w, h = it.h, uv = isignUV(it.row), green = it.row < 7;
    for (const s of [-1, 1]) cyl(Z.m, sub(F, s * w * 0.38, -0.4, 0), 0.09, it.post + h + 0.4, 6, C.steel);
    bx(Z.s, F, 0, it.post - 0.06, -0.08, w + 0.12, h + 0.12, 0.06, green ? [0.85, 0.85, 0.82] : [0.30, 0.16, 0.06]);
    box(Z.isg, sub(F, 0, it.post, 0), w, h, 0.1, [1, 1, 1], { pz: uv, nz: uv });
  };
  BUILD.teapatch = (Z, it) => { // tea bushes: low clipped hedges in rows, shade trees above them
    const R = rng(it.k || 7), thin = Z.gfx !== undefined && Z.gfx < 1;
    const tea = [[0.09, 0.26, 0.05], [0.12, 0.30, 0.06], [0.07, 0.22, 0.05]];
    for (const [x, z, y, odd] of it.segs) {
      if (thin && odd) continue;
      const col = tea[Math.floor(R() * 3)], F = frame(x, y - 0.25, z, it.yaw + (R() - 0.5) * 0.06);
      box(Z.s, F, 5.2, 1.15 + R() * 0.15, 1.25, col, null, true);
    }
    for (const [x, z, y] of it.trees) { // albizia shade trees: tall thin trunk, a flat wide crown
      const F = frame(x, y - 0.2, z, R() * PI), h = 8 + R() * 3;
      cyl(Z.s, F, 0.22, h, 6, C.trunk, 0.14, false);
      cyl(Z.s, sub(F, 0, h - 0.4, 0), 2.5, 0.9, 8, [0.12, 0.28, 0.07], 4.2);
      cyl(Z.s, sub(F, 0, h + 0.5, 0), 4.2, 0.5, 8, [0.14, 0.31, 0.08], 2.4);
    }
  };
  BUILD.paddy = (Z, it) => { // a flooded or ripening rice field following the ground, mud bunds round it
    const R = rng(it.k + 13), w = it.w, d = it.d, ripe = it.k % 3 === 0, water = it.k % 3 === 1;
    const hAt = (lx, lz) => I.heightAt(it.x + lx, it.z + lz);
    const corner = (lx, lz, lift) => [it.x + lx, hAt(lx, lz) + lift, it.z + lz];
    const ID = frame(0, 0, 0), base = water ? [0.20, 0.26, 0.22] : [0.22, 0.18, 0.10];
    const q = (x0, z0, x1, z1, lift, col) => quad(Z.k, ID, corner(x0, z1, lift), corner(x1, z1, lift), corner(x1, z0, lift), corner(x0, z0, lift), [0, 1, 0], col);
    q(-w / 2, -d / 2, w / 2, d / 2, 0.08, base);
    const rice = ripe ? [0.55, 0.48, 0.12] : [0.20, 0.46, 0.07];
    for (let z = -d / 2 + 1.2; z < d / 2 - 0.8; z += 1.1) q(-w / 2 + 1, z, w / 2 - 1, z + 0.55, 0.22 + R() * 0.04, mix(rice, [0.3, 0.5, 0.1], R() * 0.25));
    const mud = [0.30, 0.22, 0.12];
    for (const [lx, lz, sx, sz] of [[0, -d / 2, w + 0.6, 0.6], [0, d / 2, w + 0.6, 0.6], [-w / 2, 0, 0.6, d], [w / 2, 0, 0.6, d]]) { // bunds at their own ground height
      const y = (hAt(lx - sx / 2, lz - sz / 2) + hAt(lx + sx / 2, lz + sz / 2)) / 2;
      bx(Z.s, frame(it.x, y - 0.35, it.z, 0), lx, 0, lz, sx, 0.75, sz, mud);
    }
  };
  BUILD.mango = (Z, it) => { // a mango tree: short trunk, a dense dark dome, a few fruit
    if (Z.gfx !== undefined && Z.gfx < 1 && it.k % 2) return; // Low: every other tree
    const y = I.heightAt(it.x, it.z), R = rng(it.k + 17), k = it.h || 1, F = frame(it.x, y - 0.1, it.z, it.yaw);
    cyl(Z.s, F, 0.28 * k, 2.3 * k, 5, C.trunk, 0.2 * k, false);
    const leaf = mix([0.07, 0.20, 0.05], [0.12, 0.27, 0.06], R());
    cyl(Z.s, sub(F, 0, 1.9 * k, 0), 2.3 * k, 1.3 * k, 6, leaf, 3.4 * k, false);
    cyl(Z.s, sub(F, 0, 3.2 * k, 0), 3.4 * k, 1.5 * k, 6, sc(leaf, 1.1), 2.3 * k, false);
    cyl(Z.s, sub(F, 0, 4.7 * k, 0), 2.3 * k, 1.0 * k, 6, sc(leaf, 1.2), 0.2, true);
    if (Z.gfx === undefined || Z.gfx >= 1) for (let i = 0; i < 2; i++) { const a = R() * PI * 2; bx(Z.s, F, Math.cos(a) * 3.1 * k, 2.4 * k, Math.sin(a) * 3.1 * k, 0.28, 0.4, 0.28, [0.62, 0.55, 0.08]); } // ripe mangoes
  };
  BUILD.mangrove = (Z, it) => { // Sundarbans mangrove: arching stilt roots, a crooked trunk, a low leathery crown
    const y = I.heightAt(it.x, it.z), R = rng(it.k + 19), s = it.s || 1, F = frame(it.x, y - 0.5, it.z, it.yaw);
    for (let i = 0; i < 4; i++) { const a = i / 4 * 2 * PI + R() * 0.5, r = (1.2 + R() * 0.6) * s; beam(Z.s, F, [Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a) * 0.25, 1.5 * s, Math.sin(a) * 0.25], 0.09 * s, [0.24, 0.19, 0.13]); }
    beam(Z.s, F, [0, 1.4 * s, 0], [(R() - 0.5) * 0.8, 3.6 * s, (R() - 0.5) * 0.8], 0.2 * s, [0.28, 0.22, 0.15]);
    for (let i = 0; i < 2; i++) { const G = sub(F, (R() - 0.5) * 1.6 * s, (3.2 + i * 0.9) * s, (R() - 0.5) * 1.6 * s); cyl(Z.s, G, (1.6 - i * 0.4) * s, 0.8 * s, 7, [0.10, 0.22, 0.10], (2.4 - i * 0.6) * s, false); cyl(Z.s, sub(G, 0, 0.8 * s, 0), (2.4 - i * 0.6) * s, 0.6 * s, 7, [0.12, 0.25, 0.11], 0.6 * s, true); }
  };
  BUILD.mboat = (Z, it) => { // a floating market boat: a small nouka loaded with produce, a canopy on some
    const R = rng(it.k + 23), L = 6 + R() * 2, W = 1.7 + R() * 0.4, F = frame(it.x, -0.45, it.z, it.yaw);
    boatHull(Z, F, L, W, BOAT[it.k % BOAT.length], it.k);
    const PRODUCE = [[0.20, 0.45, 0.10], [0.75, 0.62, 0.10], [0.80, 0.35, 0.05], [0.60, 0.10, 0.06], [0.35, 0.50, 0.12]];
    for (let i = 0; i < 6; i++) { const c = PRODUCE[Math.floor(R() * PRODUCE.length)]; bx(Z.s, F, -L * 0.3 + i * L * 0.11, 0.95, (R() - 0.5) * W * 0.4, L * 0.1, 0.3 + R() * 0.35, W * 0.55, c); }
    if (R() < 0.45) { const T = sub(F, -L * 0.15, 0.95, 0); for (const s of [-1, 1]) beam(Z.c, T, [-0.8, 0, s * W * 0.4], [-0.8, 1.6, s * W * 0.4], 0.05, C.bamboo); bx(Z.c, T, -0.8, 1.6, 0, 1.6, 0.05, W * 1.1, UMB[it.k % UMB.length]); }
    bx(Z.s, F, L * 0.32, 0.95, 0, 0.45, 0.9, 0.45, [0.55, 0.40, 0.30]); bx(Z.s, F, L * 0.32, 1.85, 0, 0.35, 0.35, 0.35, [0.35, 0.22, 0.14]); // the seller
  };
  BUILD.track = (Z, it) => { // a straight railway piece: ballast, sleepers, two rails (length along x)
    const y = I.heightAt(it.x, it.z), F = frame(it.x, y - 0.25, it.z, it.yaw), L = it.len;
    bx(Z.s, F, 0, 0, 0, L, 0.42, 3.0, [0.30, 0.28, 0.26]);
    for (let x = -L / 2 + 0.4; x < L / 2; x += 0.75) flat(Z.k, F, x, 0, 0.25, 2.5, [0.22, 0.15, 0.09], 0, 0.44);
    for (const s of [-0.72, 0.72]) bx(Z.m, F, 0, 0.44, s, L, 0.16, 0.08, [0.30, 0.27, 0.25]);
  };
  BUILD.wagon = (Z, it) => { // a goods wagon (Bangladesh Railway brown) on its bogies
    const y = I.heightAt(it.x, it.z), F = frame(it.x, y + 0.35, it.z, 0), col = it.k % 2 ? [0.35, 0.12, 0.06] : [0.22, 0.24, 0.20];
    bx(Z.m, F, 0, 0.55, 0, 10.4, 0.25, 2.5, C.dsteel);
    bx(Z.s, F, 0, 0.8, 0, 10, 2.6, 2.8, col);
    bx(Z.s, F, 0, 3.4, 0, 10.2, 0.25, 3.0, sc(col, 0.8));
    for (const s of [-1, 1]) bx(Z.k, F, 0, 1.2, s * 1.42, 3.0, 1.8, 0.02, sc(col, 0.7)); // sliding doors
    for (const x of [-3.6, -2.4, 2.4, 3.6]) for (const s of [-0.72, 0.72]) hcyl(Z.m, F, x, 0.45, s, 0.45, 0.12, 8, C.dsteel, PI / 2);
  };
  BUILD.station = (Z, it) => { // a small station platform with a tin roof on posts
    const y = I.heightAt(it.x, it.z), F = frame(it.x, y, it.z, it.yaw), L = it.len;
    bx(Z.s, F, 0, -1, 0, L, 1.75, 4.4, C.concrete);
    flat(Z.k, F, 0, -1.9, L, 0.25, C.yellow, 0, 0.77);
    for (let x = -L / 2 + 1.5; x < L / 2; x += 4.5) cyl(Z.m, sub(F, x, 0.75, 0.6), 0.08, 3.3, 6, C.steel);
    bx(Z.s, sub(F, 0, 4.0, 0.2, 0, -0.08), 0, 0, 0, L + 0.6, 0.08, 5.2, C.tin);
    for (let x = -L / 2 + 3; x < L / 2 - 2; x += 5) bx(Z.s, F, x, 0.75, 1.4, 1.8, 0.45, 0.45, C.wood); // benches
  };

  // ======================================================================================================
  // runtime
  // ======================================================================================================
  let S = null;
  function atlas(THREE) {
    const W = 1024, H = 1024, cv = root.document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'), R = rng(555), rh = H / ROWS;
    for (let r = 0; r < ROWS; r++) {
      const [name, col, code] = LINES[r], y0 = r * rh;
      g.fillStyle = col; g.fillRect(0, y0, W, rh);
      // corrugation
      for (let x = 0; x < W; x += 9) { g.fillStyle = 'rgba(0,0,0,0.20)'; g.fillRect(x, y0, 3, rh); g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(x + 4, y0, 2, rh); }
      // top / bottom rails
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, y0, W, 5); g.fillRect(0, y0 + rh - 7, W, 7);
      // side: name and code
      g.fillStyle = r === 7 ? '#20344f' : '#f2efe8'; g.font = 'bold 46px sans-serif'; g.textBaseline = 'middle';
      g.fillText(name, 40, y0 + rh * 0.52, 600);
      g.font = 'bold 15px monospace'; g.fillText(code + ' ' + (100000 + Math.floor(R() * 899999)) + ' ' + Math.floor(R() * 10), 590, y0 + 18, 170);
      g.fillText('45G1', 700, y0 + 36);
      // door end: two doors, locking bars, handles, small marks
      const dx = 768, dw = 256;
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(dx, y0, dw, rh);
      g.fillStyle = col; g.fillRect(dx + 6, y0 + 6, dw / 2 - 9, rh - 14); g.fillRect(dx + dw / 2 + 3, y0 + 6, dw / 2 - 9, rh - 14);
      for (let k = 0; k < 4; k++) { const bx0 = dx + 26 + k * 62; g.fillStyle = 'rgba(30,30,30,0.85)'; g.fillRect(bx0, y0 + 4, 5, rh - 10); g.fillRect(bx0 - 6, y0 + rh * 0.55, 17, 6); }
      g.fillStyle = r === 7 ? '#20344f' : '#f2efe8'; g.font = 'bold 13px monospace'; g.fillText(code + ' ' + (100000 + Math.floor(R() * 899999)), dx + 140, y0 + 22, 110);
      // rust and grime streaks
      for (let k = 0; k < 70; k++) {
        const x = R() * W, w = 2 + R() * 10, h = rh * (0.1 + R() * 0.7), top = R() < 0.6;
        const gr = g.createLinearGradient(0, top ? y0 : y0 + rh - h, 0, top ? y0 + h : y0 + rh);
        const c1 = R() < 0.6 ? 'rgba(110,45,15,0.55)' : 'rgba(20,15,10,0.35)';
        gr.addColorStop(top ? 0 : 1, c1); gr.addColorStop(top ? 1 : 0, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.fillRect(x, top ? y0 : y0 + rh - h, w, h);
      }
      for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(90,40,12,' + (0.2 + R() * 0.4) + ')'; g.beginPath(); g.arc(R() * W, y0 + R() * rh, 1 + R() * 5, 0, 7); g.fill(); }
    }
    const t = new THREE.CanvasTexture(cv);
    if ('colorSpace' in t && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; else if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4; t.needsUpdate = true;
    return t;
  }
  function mats(THREE, tex, sgTex, isgTex) {
    return {
      isg: new THREE.MeshStandardMaterial({ vertexColors: true, map: isgTex, roughness: 0.6, metalness: 0, emissive: 0xffffff, emissiveMap: isgTex, emissiveIntensity: 0.18 }),
      s: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.02 }),
      m: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.45 }),
      b: new THREE.MeshStandardMaterial({ vertexColors: true, map: tex, roughness: 0.7, metalness: 0.3 }),
      g: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
      c: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, side: THREE.DoubleSide }),
      k: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      sg: new THREE.MeshStandardMaterial({ vertexColors: true, map: sgTex, roughness: 0.5, metalness: 0.1, emissive: 0xffffff, emissiveMap: sgTex, emissiveIntensity: 0.25 }),
      gl: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.4, transparent: true, opacity: 0.42, depthWrite: false }),
      sand: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    };
  }
  function toMesh(THREE, B, mat, name, gfx, key) {
    if (!B.tris) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, B.alpha ? 4 : 3));
    if (key === 'b' || key === 'sg' || key === 'isg') g.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.name = name;
    m.castShadow = gfx >= 2 && (key === 's' || key === 'm' || key === 'b' || key === 'c' || key === 'sg' || key === 'isg');
    m.receiveShadow = key !== 'g';
    if (key === 'sand') m.renderOrder = -1;
    m.matrixAutoUpdate = false; m.updateMatrix();
    return m;
  }
  function build(scene, gfx, P) {
    const THREE = root.THREE;
    stop();
    const rects = ((VG.Buildings && VG.Buildings.list) || []).map(b => b.rect).filter(Boolean);
    const pl = plan({ rects });
    if (gfx === undefined) gfx = 2;
    const geo = geometry(pl, gfx);
    const tex = atlas(THREE), sgTex = signAtlas(THREE), isgTex = islandSignAtlas(THREE, gfx), M = mats(THREE, tex, sgTex, isgTex);
    const grp = new THREE.Group(); grp.name = 'isDress'; scene.add(grp);
    S = { scene, grp, M, tex, sgTex, isgTex, cols: [], P, plan: pl, tris: 0, calls: 0 };
    for (const zid in geo) for (const key in geo[zid]) {
      const B = geo[zid][key];
      const m = toMesh(THREE, B, M[key], 'isDress-' + zid + '-' + key, gfx, key);
      if (m) { grp.add(m); S.tris += B.tris; S.calls++; }
    }
    if (P) for (const k of pl.cols) { const c = Object.assign({}, k); P.add(c); S.cols.push(c); }
    // a few glTF assets on High (floodlight heads, covered cars, lifebuoys)
    if (gfx >= 2 && VG.Assets && VG.Assets.instanced) {
      const live = S, M4 = (x, y, z, yaw, s) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(s || 1, s || 1, s || 1));
      const lifebuoys = [], cars = [];
      for (let z = QUAY.z0 + 20; z < QUAY.z1; z += 48) lifebuoys.push(M4(QUAY.x1 - 3, QUAY.y + 0.42, z, PI / 2));
      for (const it of pl.zones.army) if (it.t === 'jeep' && cars.length < 4) cars.push(M4(it.x + 4 * Math.cos(it.yaw + 0.7), it.y, it.z + 4 * Math.sin(it.yaw + 0.7), it.yaw));
      const add = (id, mats) => { if (!mats.length) return; VG.Assets.instanced(id, mats, { castShadow: true, receiveShadow: true }).then((g) => { if (S === live && g) { g.name = 'isDressAsset-' + id; live.grp.add(g); } }).catch(() => {}); };
      add('lifebuoy', lifebuoys); add('covered_car', cars);
    }
    // Mustafa sites: trees out of the way, the herd, welding sparks, map landmarks
    VG.safe('dress-trees', () => clearTrees(scene, P));
    S.herd = VG.safe('dress-herd', () => herdRuntime(THREE, scene, gfx));
    S.sparks = VG.safe('dress-sparks', () => sparksRuntime(THREE, scene));
    if (I.Map && I.Map.addLandmark) for (const l of landmarks) VG.safe('dress-landmark', () => I.Map.addLandmark(Object.assign({}, l)));
    if (I.Map && I.Map.addLandmark) VG.safe('dress-places', () => { // the division places (tea estate, orchard, market...) on the map
      if (I.Map.ICON && !I.Map.ICON.place) I.Map.ICON.place = ['#9fd86a', '✿'];
      for (const l of placeLandmarks(pl)) I.Map.addLandmark(l);
    });
    D.stats = { tris: S.tris, calls: S.calls };
    return S;
  }
  function stop() {
    if (!S) return;
    for (const c of S.cols) c.dead = true;
    S.grp.traverse((o) => { if (o.isMesh && o.name.indexOf('isDress-') === 0) o.geometry.dispose(); });
    if (S.grp.parent) S.grp.parent.remove(S.grp);
    for (const k in S.M) S.M[k].dispose();
    S.tex.dispose(); S.sgTex.dispose(); if (S.isgTex) S.isgTex.dispose();
    if (S.herd) { S.scene.remove(S.herd.im); S.herd.geo.dispose(); S.herd.mat.dispose(); S.herd.im.dispose && S.herd.im.dispose(); }
    if (S.sparks) S.sparks.dispose();
    S = null;
  }

  function tick(dt) {
    if (!S || !(dt > 0)) return;
    dt = Math.min(dt, 0.1);
    const p = VG.Game && VG.Game.player && VG.Game.player.pos;
    const near = (x, z, r) => !p || Math.hypot(p.x - x, p.z - z) < r;
    if (S.herd && near(658, -1520, 700)) { S.herd.H.step(dt, (c) => moo(c.x, c.z, c.bull)); S.herd.pose(); }
    if (S.sparks && near(1270, 360, 900)) S.sparks.tick(dt);
  }
  Object.assign(D, { plan, geometry, build, stop, tick, BUILD, QUAY, SHIP, SITES, PASTURE, Herd, landmarks, PLACES, PLACE_ROW, signRows, placeLandmarks, divisionRects: () => DIV_RECTS.slice(), _test: { frame, sub, ap, box, buf } });
  VG.Dress = D;
  if (typeof root.THREE !== 'undefined' && root.document) {
    I.hooks.push({ name: 'dress', start(world) { build(world.scene, world.gfx, world.P || VG.Phys); }, stop, tick });
  }
})(typeof window !== 'undefined' ? window : globalThis);
