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
//   aerd     propellant tanks and spheres, pipe racks to the pad, floodlight / lightning masts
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
    const rects = (opts.rects || []).filter(r => r && (r.x1 - r.x0) * (r.z1 - r.z0) < 40000);
    const cols = [], zones = {};
    zones.port = portPlan(rects, cols);
    zones.airport = airportPlan(rects);
    zones.beach = beachPlan(rects);
    zones.village = villagePlan(rects);
    zones.army = armyPlan(rects, cols);
    zones.aerd = aerdPlan(rects, cols);
    return { zones, cols };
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
      const it = S.try(t, x, z, 0, r + 1, { minH: 10 }, { r, h });
      if (it) cols.push({ x0: x - r, y0: it.y - 0.5, z0: z - r, x1: x + r, y1: it.y + h, z1: z + r, mat: 'metal' });
      return it;
    };
    tank('vtank', L.x - 70, L.z - 48, 5, 16); tank('vtank', L.x - 58, L.z - 48, 5, 16);
    tank('sphere', L.x - 70, L.z + 50, 6, 13); tank('sphere', L.x - 55, L.z + 54, 6, 13);
    tank('vtank', Z.x + 10, Z.z + 55, 4, 12); tank('vtank', Z.x + 22, Z.z + 55, 4, 12); tank('vtank', Z.x + 34, Z.z + 55, 4, 12);
    // pipe rack from the tank farm to the pad
    for (let x = L.x - 50; x < L.x - 18; x += 6) S.try('piperack', x, L.z - 30, 0, 0, { minH: 10, road: true, overlap: true }, { len: 6 });
    for (let x = Z.x + 40; x < L.x - 50; x += 6) S.try('piperack', x, L.z - 30, 0, 0, { minH: 10, road: true, overlap: true }, { len: 6 });
    for (const [dx, dz] of [[-52, -52], [52, -52], [-52, 52], [52, 52]]) S.try('mast', L.x + dx, L.z + dz, Math.atan2(-dx, -dz), 2, { minH: 10, overlap: true }, { h: 70, lightning: true });
    for (let i = 0, tries = 0; i < 5 && tries < 200; tries++) {
      const x = Z.x - 70 + R() * 140, z = Z.z - 70 + R() * 140;
      if (S.try('mast', x, z, R() * PI * 2, 2, { minH: 10 }, { h: 22 })) i++;
    }
    for (let i = 0, tries = 0; i < 6 && tries < 300; tries++) {
      const x = Z.x - 70 + R() * 160, z = Z.z - 70 + R() * 140;
      if (S.try(i % 2 ? 'fuel' : 'cabin', x, z, Math.floor(R() * 4) * PI / 2, 6, { minH: 10 }, { k: Math.floor(R() * 1000) })) i++;
    }
    return S.items;
  }

  // ======================================================================================================
  // builders: item -> geometry. Buffers per material: s (standard), m (metal), b (containers, atlas), g (glow),
  // c (cloth, double sided), k (markings), sand (vertex alpha blanket)
  // ======================================================================================================
  function newBufs() { return { s: buf(), m: buf(), b: buf(), g: buf(), c: buf(), k: buf(), sand: buf() }; }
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
    box(Z.b, F, L, 2.59, 2.44, col, { pz: sideUV, nz: sideUV, px: d, nx: [u[0] + 0.02, u[1], u[0] + 0.1, u[3]], py: uv.top }, true);
    // corner castings and bottom rails
    if (l === 0 || dirt > 0.7) for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(Z.m, F, sx * (L / 2 - 0.09), 0, sz * 1.13, 0.2, 0.2, 0.2, C.dsteel);
  }
  BUILD.block = (Z, it) => {
    const F = frame(it.x, 4.2, it.z, 0);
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
      const Z = newBufs();
      for (const it of pl.zones[zid]) {
        if (gfx < 1 && DETAIL[it.t]) continue;
        const f = BUILD[it.t]; if (f) f(Z, it);
      }
      out[zid] = Z;
    }
    return out;
  }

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
  function mats(THREE, tex) {
    return {
      s: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.02 }),
      m: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.45 }),
      b: new THREE.MeshStandardMaterial({ vertexColors: true, map: tex, roughness: 0.7, metalness: 0.3 }),
      g: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
      c: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, side: THREE.DoubleSide }),
      k: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      sand: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    };
  }
  function toMesh(THREE, B, mat, name, gfx, key) {
    if (!B.tris) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, B.alpha ? 4 : 3));
    if (key === 'b') g.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.name = name;
    m.castShadow = gfx >= 2 && (key === 's' || key === 'm' || key === 'b' || key === 'c');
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
    const tex = atlas(THREE), M = mats(THREE, tex);
    const grp = new THREE.Group(); grp.name = 'isDress'; scene.add(grp);
    S = { scene, grp, M, tex, cols: [], P, plan: pl, tris: 0, calls: 0 };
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
    D.stats = { tris: S.tris, calls: S.calls };
    return S;
  }
  function stop() {
    if (!S) return;
    for (const c of S.cols) c.dead = true;
    S.grp.traverse((o) => { if (o.isMesh && o.name.indexOf('isDress-') === 0) o.geometry.dispose(); });
    if (S.grp.parent) S.grp.parent.remove(S.grp);
    for (const k in S.M) S.M[k].dispose();
    S.tex.dispose();
    S = null;
  }

  Object.assign(D, { plan, geometry, build, stop, BUILD, QUAY, SHIP, _test: { frame, sub, ap, box, buf } });
  if (typeof root.THREE !== 'undefined' && root.document) {
    I.hooks.push({ name: 'dress', start(world) { build(world.scene, world.gfx, world.P || VG.Phys); }, stop });
  }
})(typeof window !== 'undefined' ? window : globalThis);
