// City outside the Compound walls (task 7): an invented Chattogram neighbourhood, visual only (no colliders).
//
//   VG.City.replacesSkyline = true                 Map.build skips its old beige skyline boxes
//   VG.City.buildCompound(scene, gfx, bounds)      builds everything outside bounds (deterministic, seeded)
//   VG.City.plan(bounds, seed) -> plain data       layout only (pure, used by the tests)
//   VG.City.setNight(bool)                         lit windows / signs / lamps; driven by VG.Sky.state.night
//   VG.City.root                                   the THREE.Group of the last build
//
// Layout: a near ring of detailed 4-10 storey buildings facing the walls across a 6 m street (recessed windows,
// sunshades, balconies with grills and laundry, shop shutters, stacked Bangla signboards, AC units, water tanks,
// stair heads, antennas, rain streaks), concrete poles with sagging cable bundles and lamps, coconut palms in the
// lanes; then a mid/far ring of simple boxes with a painted facade atlas, minarets, and a port with gantry cranes,
// container stacks and a ship to the west. All static geometry is merged per material (about 15 meshes); only the
// near ring casts shadows. Night: candidate windows switch to a lit material, signs/facades get emissive light.
(function (root) {
  'use strict';
  const VG = (root.VG = root.VG || {});
  const City = (VG.City = VG.City || {});
  City.replacesSkyline = true;

  // ---------------------------------------------------------------- pure layout ----------------------------------
  const SEED = 20261214;
  const FLOOR = 3.0, GROUND = 3.6, STREET = 6;
  function mulberry(a) {
    a >>>= 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // linear albedo targets of the painted walls (whitewash, cream, light blue, faded pink, mint, beige, weathered grey,
  // ochre, lilac, peach, sky blue, sea green): means stay in 0.25-0.5, never near-black
  const PALETTE = [
    [0.42, 0.41, 0.38], [0.42, 0.37, 0.26], [0.22, 0.33, 0.42], [0.46, 0.26, 0.28], [0.24, 0.39, 0.29], [0.38, 0.32, 0.24],
    [0.30, 0.30, 0.29], [0.46, 0.38, 0.14], [0.34, 0.27, 0.35], [0.47, 0.30, 0.20], [0.22, 0.32, 0.42], [0.24, 0.36, 0.34],
    [0.40, 0.40, 0.37], [0.36, 0.36, 0.33],
  ];

  function plan(Bd, seed) {
    const R = mulberry(seed == null ? SEED : seed);
    const pick = (a) => a[Math.floor(R() * a.length)];
    const out = { rows: [], near: [], poles: [], palms: [], mid: [], minarets: [], domes: [], cranes: [], stacks: [], ship: null };
    // four rows facing the compound; corners stay open (the SW corner holds the standard overview camera)
    const rows = [
      { o: [Bd.x0 - STREET, Bd.z1 - 4], n: [1, 0], L: (Bd.z1 - 4) - (Bd.z0 - 14) },   // west, runs toward -z
      { o: [Bd.x1 + STREET, Bd.z0 + 4], n: [-1, 0], L: (Bd.z1 + 14) - (Bd.z0 + 4) },  // east, runs toward +z
      { o: [Bd.x0 + 4, Bd.z0 - STREET], n: [0, 1], L: (Bd.x1 + 16) - (Bd.x0 + 4) },   // north, runs toward +x
      { o: [Bd.x1 - 4, Bd.z1 + STREET], n: [0, -1], L: (Bd.x1 - 4) - (Bd.x0 + 6) },   // south, runs toward -x
    ];
    rows.forEach((row, ri) => {
      out.rows.push(row);
      let u = 0, prev = null;
      while (u < row.L - 6) {
        if (prev && R() < 0.16) { // lane between buildings, with a palm or two
          const g = 3.5 + R() * 2.5;
          out.palms.push({ row: ri, u: u + g / 2, d: -1.5 - R() * 5, h: 8 + R() * 6, seed: (R() * 1e9) | 0 });
          u += g; prev = null; continue;
        }
        const W = Math.min(row.L - u, 7 + R() * 6), D = 10 + R() * 5;
        const floors = 4 + Math.floor(Math.pow(R(), 0.85) * 7);
        const b = {
          row: ri, u0: u, W, D, floors, set: R() < 0.55 ? 'A' : (R() < 0.55 ? 'B' : 'C'),
          tint: pick(PALETTE), seed: (R() * 1e9) | 0, hideL: 0, hideR: 0, shops: R() < 0.85, commercial: R() < 0.7,
        };
        const H = GROUND + (floors - 1) * FLOOR + 1;
        if (prev) { // touching neighbours: party wall hidden up to the lower roof
          const Hp = GROUND + (prev.floors - 1) * FLOOR + 1;
          prev.hideR = Math.min(Hp, H); b.hideL = Math.min(Hp, H);
        }
        out.near.push(b); prev = b; u += W;
      }
      // concrete poles along the street side of the footpath
      for (let pu = 3 + R() * 6; pu < row.L - 2; pu += 17 + R() * 7) out.poles.push({ row: ri, u: pu, d: 2.6, h: 8.5 + R() * 1.5, tr: R() < 0.3, lamp: R() < 0.7, seed: (R() * 1e9) | 0 });
    });
    // corner plots: palms
    for (const [x, z] of [[Bd.x0 - 12, Bd.z1 + 13], [Bd.x0 - 18, Bd.z1 + 6], [Bd.x1 + 10, Bd.z1 + 10], [Bd.x1 + 10, Bd.z0 - 12], [Bd.x0 - 10, Bd.z0 - 10]])
      out.palms.push({ x, z, h: 9 + R() * 6, seed: (R() * 1e9) | 0 });
    // mid / far ring on a jittered grid; west of x = -148 is the port
    const ex = { x0: Bd.x0 - 24, x1: Bd.x1 + 24, z0: Bd.z0 - 24, z1: Bd.z1 + 24 };
    const C = 16;
    for (let gx = -200; gx < 200; gx += C) for (let gz = -200; gz < 200; gz += C) {
      const cx = gx + C / 2, cz = gz + C / 2;
      if (cx < -148) continue;
      if (cx > ex.x0 - 6 && cx < ex.x1 + 6 && cz > ex.z0 - 6 && cz < ex.z1 + 6) continue;
      if (R() < 0.16) { if (R() < 0.35) out.palms.push({ x: cx + (R() - 0.5) * 8, z: cz + (R() - 0.5) * 8, h: 9 + R() * 7, seed: (R() * 1e9) | 0, far: true }); continue; }
      const w = 9 + R() * 5, d = 9 + R() * 5;
      const x0 = cx - w / 2 + (R() - 0.5) * (C - w), z0 = cz - d / 2 + (R() - 0.5) * (C - d);
      if (x0 < ex.x1 && x0 + w > ex.x0 && z0 < ex.z1 && z0 + d > ex.z0) continue;
      const far = Math.hypot(cx, cz) > 130;
      const floors = (R() < 0.12 ? 12 + Math.floor(R() * 6) : 4 + Math.floor(R() * (far ? 9 : 7)));
      out.mid.push({ x0, z0, x1: x0 + w, z1: z0 + d, floors, tint: pick(PALETTE), uo: Math.floor(R() * 8), vo: Math.floor(R() * 8), tank: R() < 0.55, stair: R() < 0.4 });
    }
    // horizon ring beyond the ground plane (the sea sector to the west stays open)
    for (let i = 0; i < 150; i++) {
      const a = R() * Math.PI * 2;
      if (Math.cos(a) < -0.72) continue;
      const r = 215 + R() * 120, w = 14 + R() * 16, d = 14 + R() * 16, cx = Math.cos(a) * r, cz = Math.sin(a) * r;
      out.mid.push({ x0: cx - w / 2, z0: cz - d / 2, x1: cx + w / 2, z1: cz + d / 2, floors: 5 + Math.floor(R() * 12), tint: pick(PALETTE), uo: Math.floor(R() * 8), vo: Math.floor(R() * 8), tank: false, stair: false, horizon: true });
    }
    out.minarets.push({ x: 92, z: -168, h: 42 }, { x: 108, z: -168, h: 42 }, { x: -78, z: 178, h: 36 }, { x: 170, z: 96, h: 30 });
    out.domes.push({ x: 100, z: -178, r: 8 }, { x: -70, z: 186, r: 6 });
    // keep the mosque plots clear of grid buildings
    out.mid = out.mid.filter((m) => !(out.minarets.concat(out.domes).some((p) => p.x > m.x0 - 6 && p.x < m.x1 + 6 && p.z > m.z0 - 6 && p.z < m.z1 + 6)));
    for (const z of [-96, -48, 0, 48, 96]) out.cranes.push({ x: -188, z, col: R() < 0.6 ? 0 : 1, boom: R() < 0.3 ? 1 : 0 });
    for (let x = -176; x < -152; x += 3.2) for (let z = -120; z < 120; z += 13) if (R() < 0.75) out.stacks.push({ x, z, n: 1 + Math.floor(R() * 4), c: Math.floor(R() * 6) });
    out.ship = { x0: -238, x1: -208, z0: -110, z1: 70 };
    return out;
  }

  City.plan = plan;
  City._test = { PALETTE, SEED, FLOOR, GROUND, STREET, mulberry,
  };

  const THREE = root.THREE;
  if (typeof THREE === 'undefined') return;

  // ---------------------------------------------------------------- geometry buckets ------------------------------
  function Bucket() { this.p = []; this.uv = []; this.c = []; this.i = []; }
  Bucket.prototype.quad = function (a, b, c, d, uv, col) {
    const k = this.p.length / 3;
    this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]);
    for (let j = 0; j < 8; j++) this.uv.push(uv[j]);
    for (let j = 0; j < 4; j++) this.c.push(col[0], col[1], col[2]);
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  Bucket.prototype.quad2 = function (a, b, c, d, uv, col) { // both windings
    this.quad(a, b, c, d, uv, col);
    this.quad(b, a, d, c, [uv[2], uv[3], uv[0], uv[1], uv[6], uv[7], uv[4], uv[5]], col);
  };
  Bucket.prototype.geometry = function () {
    const g = new THREE.BufferGeometry();
    const nv = this.p.length / 3;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeVertexNormals();
    g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  };

  // facade frame: o = bottom-left corner seen from outside, n = outward normal (horizontal), t = to the right
  function frame(o, n) { return { o, n, t: [n[2], 0, -n[0]] }; }
  function P(f, u, y, d) { return [f.o[0] + f.t[0] * u + f.n[0] * d, f.o[1] + y, f.o[2] + f.t[2] * u + f.n[2] * d]; }
  // quad in the facade plane at depth d, uv in metres * s (+ offset)
  function fqM(B, f, u0, y0, u1, y1, d, col, s, ou, ov) {
    if (u1 - u0 < 1e-3 || y1 - y0 < 1e-3) return;
    s = s || 0.33; ou = ou || 0; ov = ov || 0;
    B.quad(P(f, u0, y0, d), P(f, u1, y0, d), P(f, u1, y1, d), P(f, u0, y1, d),
      [(u0 + ou) * s, (y0 + ov) * s, (u1 + ou) * s, (y0 + ov) * s, (u1 + ou) * s, (y1 + ov) * s, (u0 + ou) * s, (y1 + ov) * s], col);
  }
  // quad mapped onto an atlas rectangle r = [u0, v0, u1, v1]
  function fqR(B, f, u0, y0, u1, y1, d, col, r) {
    B.quad(P(f, u0, y0, d), P(f, u1, y0, d), P(f, u1, y1, d), P(f, u0, y1, d), [r[0], r[1], r[2], r[1], r[2], r[3], r[0], r[3]], col);
  }
  // box in a frame; faces: f(ront +n) b(ack) l(eft -t) r(ight +t) t(op) d(own)
  function fbox(B, f, u0, u1, y0, y1, d0, d1, col, faces, s) {
    s = s || 0.5; faces = faces || 'fblrtd';
    const q = (a, b, c, d, w, h) => B.quad(a, b, c, d, [0, 0, w * s, 0, w * s, h * s, 0, h * s], col);
    const du = u1 - u0, dy = y1 - y0, dd = d1 - d0;
    if (faces.indexOf('f') >= 0) q(P(f, u0, y0, d1), P(f, u1, y0, d1), P(f, u1, y1, d1), P(f, u0, y1, d1), du, dy);
    if (faces.indexOf('b') >= 0) q(P(f, u1, y0, d0), P(f, u0, y0, d0), P(f, u0, y1, d0), P(f, u1, y1, d0), du, dy);
    if (faces.indexOf('r') >= 0) q(P(f, u1, y0, d1), P(f, u1, y0, d0), P(f, u1, y1, d0), P(f, u1, y1, d1), dd, dy);
    if (faces.indexOf('l') >= 0) q(P(f, u0, y0, d0), P(f, u0, y0, d1), P(f, u0, y1, d1), P(f, u0, y1, d0), dd, dy);
    if (faces.indexOf('t') >= 0) q(P(f, u0, y1, d1), P(f, u1, y1, d1), P(f, u1, y1, d0), P(f, u0, y1, d0), du, dd);
    if (faces.indexOf('d') >= 0) q(P(f, u0, y0, d0), P(f, u1, y0, d0), P(f, u1, y0, d1), P(f, u0, y0, d1), du, dd);
  }
  const WF = frame([0, 0, 0], [0, 0, 1]); // world frame: u = x, d = z
  function wbox(B, x0, y0, z0, x1, y1, z1, col, faces, s) { fbox(B, WF, x0, x1, y0, y1, z0, z1, col, faces, s); }
  // vertical frustum / cylinder around (x, z)
  function cyl(B, x, y0, z, r0, r1, h, seg, col, cap, uvr) {
    const uv = uvr || [0, 0, 1, 1];
    for (let k = 0; k < seg; k++) {
      const a0 = (k / seg) * Math.PI * 2, a1 = ((k + 1) / seg) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      B.quad([x + c1 * r0, y0, z + s1 * r0], [x + c0 * r0, y0, z + s0 * r0], [x + c0 * r1, y0 + h, z + s0 * r1], [x + c1 * r1, y0 + h, z + s1 * r1],
        [uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]], col);
      if (cap && r1 > 0.01) B.quad([x, y0 + h, z], [x + c1 * r1, y0 + h, z + s1 * r1], [x + c0 * r1, y0 + h, z + s0 * r1], [x, y0 + h, z], [0, 0, 1, 0, 1, 1, 0, 1], col);
    }
  }
  // tube through points (mostly vertical: rings stay horizontal)
  function tube(B, pts, rads, seg, colAt) {
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i], q = pts[i + 1], col = colAt(i);
      for (let k = 0; k < seg; k++) {
        const a0 = (k / seg) * Math.PI * 2, a1 = ((k + 1) / seg) * Math.PI * 2;
        const ring = (c, r, a) => [c[0] + Math.cos(a) * r, c[1], c[2] + Math.sin(a) * r];
        B.quad(ring(p, rads[i], a1), ring(p, rads[i], a0), ring(q, rads[i + 1], a0), ring(q, rads[i + 1], a1), [0, 0, 1, 0, 1, 1, 0, 1], col);
      }
    }
  }
  // cable: cross-shaped ribbon (two strips, both windings) along a sagging catenary-like curve
  function cable(B, a, b, sag, w, col, segs) {
    segs = segs || 10;
    const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz) || 1;
    const sx = (-dz / L) * w / 2, sz = (dx / L) * w / 2;
    let prev = null;
    for (let i = 0; i <= segs; i++) {
      const s = i / segs;
      const p = [a[0] + dx * s, a[1] + (b[1] - a[1]) * s - sag * 4 * s * (1 - s), a[2] + dz * s];
      if (prev) {
        const q = B.dbl ? 'quad' : 'quad2';
        B[q]([prev[0] - sx, prev[1], prev[2] - sz], [p[0] - sx, p[1], p[2] - sz], [p[0] + sx, p[1], p[2] + sz], [prev[0] + sx, prev[1], prev[2] + sz], [0, 0, 1, 0, 1, 1, 0, 1], col);
        B[q]([prev[0], prev[1] - w / 2, prev[2]], [p[0], p[1] - w / 2, p[2]], [p[0], p[1] + w / 2, p[2]], [prev[0], prev[1] + w / 2, prev[2]], [0, 0, 1, 0, 1, 1, 0, 1], col);
      }
      prev = p;
    }
  }

  // ---------------------------------------------------------------- textures (browser only) ----------------------
  const canDraw = typeof document !== 'undefined' && !!document.createElement;
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function canvasTex(c, srgb) {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    t.anisotropy = 4; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  }
  // detail atlas: 8x8 cells. 0-23 windows, then AC grille, shop interior, lamp head, red light, doors, louvre
  const CELL = { AC: 24, SHOP: 25, LAMP: 26, RED: 27, DOOR: 28, DOOR2: 29, LOUVRE: 30, GLASS: 31 };
  function cellRect(i, n, inset) {
    n = n || 8; inset = inset == null ? 0.004 : inset;
    const c = i % n, r = Math.floor(i / n);
    return [c / n + inset, 1 - (r + 1) / n + inset, (c + 1) / n - inset, 1 - r / n - inset];
  }
  function drawDetail(lit) {
    const S = 128, cv = canvas(S * 8, S * 8), x = cv.getContext('2d');
    const R = mulberry(77);
    x.fillStyle = lit ? '#101010' : '#3a3a3a'; x.fillRect(0, 0, cv.width, cv.height);
    const frames = ['#d9d5ca', '#a3a8aa', '#41704f', '#3e6189', '#7c5b3c', '#c8c1ae', '#8a8f8f', '#b9b3a2'];
    const curtains = ['#b8423a', '#d9b45a', '#5a7fb0', '#7aa36b', '#c77aa8', '#e0d6c0', '#8c5a9e', '#d07a3a'];
    const glows = ['#ffd79a', '#ffe4b8', '#f2f4ff', '#ffc070', '#dff0ff', '#ffb070'];
    for (let i = 0; i < 24; i++) {
      const cx = (i % 8) * S, cy = Math.floor(i / 8) * S;
      const fr = frames[i % frames.length];
      x.fillStyle = lit ? '#2a2620' : fr; x.fillRect(cx, cy, S, S);
      const m = 9, panes = i % 3 === 2 ? 3 : 2, pw = (S - 2 * m) / panes;
      const glow = glows[Math.floor(R() * glows.length)];
      for (let p = 0; p < panes; p++) {
        const px = cx + m + p * pw + 3, py = cy + m, w = pw - 6, h = S - 2 * m;
        if (lit) {
          const g = x.createLinearGradient(px, py, px, py + h); g.addColorStop(0, glow); g.addColorStop(1, '#b07a40');
          x.fillStyle = g;
        } else {
          const g = x.createLinearGradient(px, py, px + w, py + h); g.addColorStop(0, '#5d6e78'); g.addColorStop(0.45, '#2b3840'); g.addColorStop(1, '#1f2a30');
          x.fillStyle = g;
        }
        x.fillRect(px, py, w, h);
        if (!lit) { x.fillStyle = 'rgba(255,255,255,0.10)'; x.beginPath(); x.moveTo(px, py + h * 0.55); x.lineTo(px + w * 0.6, py); x.lineTo(px + w * 0.85, py); x.lineTo(px, py + h * 0.85); x.fill(); }
      }
      if (i % 4 !== 1) { // curtains drawn to one side
        const cc = curtains[(i * 3) % curtains.length];
        x.fillStyle = cc; x.globalAlpha = lit ? 0.75 : 0.55;
        const cw = S * (0.18 + R() * 0.25);
        x.fillRect(i % 2 ? cx + m : cx + S - m - cw, cy + m, cw, S - 2 * m);
        if (lit) { x.globalAlpha = 0.35; x.fillRect(cx + m, cy + m, S - 2 * m, S - 2 * m); }
        x.globalAlpha = 1;
      }
      if (i % 3 !== 0) { // security grill
        x.strokeStyle = lit ? '#1a1714' : (i % 2 ? '#2b2b2b' : '#3f5f46'); x.lineWidth = 3;
        for (let gx = cx + 6; gx < cx + S; gx += 12) { x.beginPath(); x.moveTo(gx, cy + 4); x.lineTo(gx, cy + S - 4); x.stroke(); }
        for (const gy of [cy + 30, cy + S - 30]) { x.beginPath(); x.moveTo(cx + 4, gy); x.lineTo(cx + S - 4, gy); x.stroke(); }
        if (i % 5 === 2) for (let gx = cx + 12; gx < cx + S - 12; gx += 24) { x.beginPath(); x.moveTo(gx, cy + S / 2); x.lineTo(gx + 12, cy + S / 2 - 14); x.lineTo(gx + 24, cy + S / 2); x.lineTo(gx + 12, cy + S / 2 + 14); x.closePath(); x.stroke(); }
      }
      x.strokeStyle = lit ? '#100e0c' : 'rgba(0,0,0,0.35)'; x.lineWidth = 4; x.strokeRect(cx + 2, cy + 2, S - 4, S - 4);
    }
    const at = (i) => [(i % 8) * S, Math.floor(i / 8) * S];
    { // AC grille
      const [cx, cy] = at(CELL.AC);
      x.fillStyle = lit ? '#262626' : '#cfccc4'; x.fillRect(cx, cy, S, S);
      x.fillStyle = lit ? '#111' : '#3a3a3a'; x.beginPath(); x.arc(cx + S * 0.4, cy + S / 2, S * 0.33, 0, 7); x.fill();
      x.strokeStyle = lit ? '#2a2a2a' : '#a8a59c'; x.lineWidth = 3;
      for (let r = 8; r < S * 0.33; r += 8) { x.beginPath(); x.arc(cx + S * 0.4, cy + S / 2, r, 0, 7); x.stroke(); }
      x.fillStyle = lit ? '#1e1e1e' : '#b5b1a7'; x.fillRect(cx + S * 0.8, cy + 10, S * 0.14, S - 20);
    }
    { // shop interior: shelves of goods
      const [cx, cy] = at(CELL.SHOP);
      x.fillStyle = lit ? '#6a5236' : '#2c2620'; x.fillRect(cx, cy, S, S);
      for (let r = 0; r < 4; r++) for (let k = 0; k < 10; k++) {
        x.fillStyle = curtains[(r * 7 + k * 3) % curtains.length]; x.globalAlpha = lit ? 0.9 : 0.5;
        x.fillRect(cx + 4 + k * 12, cy + 14 + r * 28, 9, 16 + (k % 3) * 3);
      }
      x.globalAlpha = 1;
    }
    { const [cx, cy] = at(CELL.LAMP); x.fillStyle = lit ? '#fff2d8' : '#9a9a92'; x.fillRect(cx, cy, S, S); }
    { const [cx, cy] = at(CELL.RED); x.fillStyle = lit ? '#ff2a10' : '#5a1a14'; x.fillRect(cx, cy, S, S); }
    for (const [ci, col] of [[CELL.DOOR, '#6b4a2e'], [CELL.DOOR2, '#4f6b78']]) {
      const [cx, cy] = at(ci);
      x.fillStyle = lit ? '#1a1612' : col; x.fillRect(cx, cy, S, S);
      x.strokeStyle = 'rgba(0,0,0,0.4)'; x.lineWidth = 4; x.strokeRect(cx + 12, cy + 10, S - 24, S * 0.4); x.strokeRect(cx + 12, cy + S * 0.55, S - 24, S * 0.38);
    }
    { const [cx, cy] = at(CELL.LOUVRE); x.fillStyle = lit ? '#181818' : '#8e8a80'; x.fillRect(cx, cy, S, S); x.fillStyle = 'rgba(0,0,0,0.45)'; for (let y = 6; y < S; y += 12) x.fillRect(cx + 6, cy + y, S - 12, 5); }
    { const [cx, cy] = at(CELL.GLASS); x.fillStyle = lit ? '#ffdca0' : '#26323a'; x.fillRect(cx, cy, S, S); }
    return cv;
  }
  // mid/far facade atlas: 8 bays x 8 storeys, 128 px = 3 m; wall is light grey (tinted by vertex colour)
  function drawFacade(R, lit) {
    const S = 128, cv = canvas(S * 8, S * 8), x = cv.getContext('2d');
    x.fillStyle = lit ? '#000' : '#e2ded6'; x.fillRect(0, 0, cv.width, cv.height);
    if (!lit) for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${R() < 0.5 ? '60,55,48' : '255,255,250'},${0.03 + R() * 0.05})`; x.fillRect(R() * 1024, R() * 1024, 4 + R() * 40, 4 + R() * 40); }
    const glows = ['#ffcf88', '#fff0d0', '#e8f0ff', '#ffb060'];
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const cx = c * S, cy = r * S, kind = R();
      const balc = kind < 0.22, wx = cx + 24, wy = cy + 30, ww = 80, wh = 62;
      if (!lit) {
        x.fillStyle = 'rgba(40,38,34,0.55)'; x.fillRect(cx, cy, S, 7);               // slab edge
        x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(cx, cy + 7, S, 4);
        if (balc) { x.fillStyle = '#4a4640'; x.fillRect(cx + 12, cy + 22, S - 24, S - 22); }
        x.fillStyle = R() < 0.5 ? '#3a4650' : '#2e3a40'; x.fillRect(wx, wy, ww, wh);       // window
        if (R() < 0.4) { x.fillStyle = ['#7a4a3a', '#8a7a50', '#4a5a7a', '#6a5a6a'][Math.floor(R() * 4)]; x.fillRect(wx + (R() < 0.5 ? 0 : ww * 0.6), wy, ww * 0.4, wh); }
        x.strokeStyle = '#cfc8bc'; x.lineWidth = 3; x.strokeRect(wx, wy, ww, wh); x.beginPath(); x.moveTo(wx + ww / 2, wy); x.lineTo(wx + ww / 2, wy + wh); x.stroke();
        x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(wx, wy, ww, 10);
        x.fillStyle = 'rgba(40,36,30,0.6)'; x.fillRect(wx - 8, wy - 9, ww + 16, 6);    // sunshade
        if (R() < 0.6) { x.strokeStyle = 'rgba(30,30,30,0.8)'; x.lineWidth = 2; for (let gx = wx + 5; gx < wx + ww; gx += 9) { x.beginPath(); x.moveTo(gx, wy); x.lineTo(gx, wy + wh); x.stroke(); } }
        if (balc) { x.fillStyle = 'rgba(60,64,58,0.9)'; x.fillRect(cx + 10, cy + 86, S - 20, 4); for (let gx = cx + 12; gx < cx + S - 10; gx += 7) x.fillRect(gx, cy + 90, 2, 34); x.fillStyle = '#c9c4b8'; x.fillRect(cx + 8, cy + 122, S - 16, 6);
          if (R() < 0.6) for (let k = 0; k < 4; k++) { x.fillStyle = ['#b33', '#36c', '#eb3', '#3a6', '#eee', '#c6a'][Math.floor(R() * 6)]; x.fillRect(cx + 16 + k * 24, cy + 90, 14, 18 + R() * 12); } }
        else if (R() < 0.3) { x.fillStyle = '#d4d0c6'; x.fillRect(wx + ww + 4, wy + wh - 22, 22, 24); x.fillStyle = '#555'; x.beginPath(); x.arc(wx + ww + 15, wy + wh - 10, 7, 0, 7); x.fill(); }
        // rain streaks under the sill
        const g = x.createLinearGradient(0, wy + wh, 0, wy + wh + 60); g.addColorStop(0, 'rgba(50,45,38,0.35)'); g.addColorStop(1, 'rgba(50,45,38,0)');
        x.fillStyle = g; x.fillRect(wx + 6, wy + wh, ww - 12, 60);
      } else if (R() < 0.34) {
        x.fillStyle = glows[Math.floor(R() * glows.length)]; x.globalAlpha = 0.65 + R() * 0.35;
        x.fillRect(wx + 2, wy + 2, ww - 4, wh - 4); x.globalAlpha = 1;
      }
    }
    return cv;
  }
  function drawGrill() {
    const cv = canvas(128, 128), x = cv.getContext('2d');
    x.clearRect(0, 0, 128, 128); x.fillStyle = '#d0d0d0';
    x.fillRect(0, 0, 128, 7); x.fillRect(0, 121, 128, 7); x.fillRect(0, 60, 128, 4);
    for (let i = 0; i < 128; i += 11) x.fillRect(i, 0, 3, 128);
    x.strokeStyle = '#d0d0d0'; x.lineWidth = 3;
    for (let i = 0; i < 128; i += 32) { x.beginPath(); x.arc(i + 16, 30, 12, 0, 7); x.stroke(); }
    return cv;
  }
  function drawStreaks() {
    const cv = canvas(64, 256), x = cv.getContext('2d'), R = mulberry(5);
    x.clearRect(0, 0, 64, 256);
    for (let i = 0; i < 26; i++) {
      const sx = R() * 64, w = 1 + R() * 6, len = 80 + R() * 176;
      const g = x.createLinearGradient(0, 0, 0, len); g.addColorStop(0, 'rgba(26,23,18,0.8)'); g.addColorStop(0.35, 'rgba(26,23,18,0.45)'); g.addColorStop(1, 'rgba(26,23,18,0)');
      x.fillStyle = g; x.fillRect(sx, 0, w, len);
    }
    return cv;
  }
  function drawFrond() {
    const cv = canvas(64, 256), x = cv.getContext('2d');
    x.clearRect(0, 0, 64, 256);
    x.strokeStyle = '#9a9a6a'; x.lineWidth = 3; x.beginPath(); x.moveTo(32, 256); x.lineTo(32, 0); x.stroke();
    x.lineWidth = 2.2;
    for (let y = 250; y > 6; y -= 4) { // leaflets: long near the base, short at the tip, angled toward the tip
      const t = y / 256, L = 6 + 26 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.95);
      x.strokeStyle = y % 8 ? '#e8f0d0' : '#cfdcb0';
      for (const s of [-1, 1]) { x.beginPath(); x.moveTo(32, y); x.lineTo(32 + s * L, y - L * 0.55); x.stroke(); }
    }
    return cv;
  }

  // ---------------------------------------------------------------- materials -------------------------------------
  // PBR sets are normalised by their mean so vertex colours carry the linear albedo target
  const SETS = {
    A: { id: 'painted_plaster_wall', mean: [0.406, 0.365, 0.351] },
    B: { id: 'peeling_painted_wall', mean: [0.305, 0.15, 0.108] },
    C: { id: 'yellow_plaster_02', mean: [0.137, 0.097, 0.057] },
    T: { id: 'dirty_concrete', mean: [0.253, 0.23, 0.19] },
  };
  const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  function setCol(set, target) { // vertex colour that turns the set's texture into the target albedo
    const m = SETS[set].mean, l = lum(m);
    return [Math.min(1, target[0] * l / m[0]), Math.min(1, target[1] * l / m[1]), Math.min(1, target[2] * l / m[2])];
  }
  City._test.setCol = setCol; City._test.SETS = SETS;

  function pbrMat(set, gfx, extra) {
    const S = SETS[set], l = lum(S.mean);
    const o = Object.assign({ vertexColors: true, roughness: 1, metalness: 0 }, extra || {});
    const p = VG.Assets && VG.Assets.pbr ? VG.Assets.pbr(S.id, 1) : null;
    if (p) {
      o.map = p.map; o.color = new THREE.Color(1 / l, 1 / l, 1 / l);
      if (gfx >= 1) { o.normalMap = p.normalMap; o.roughnessMap = p.roughnessMap; o.normalScale = new THREE.Vector2(0.8, 0.8); }
    } else o.color = new THREE.Color(S.mean[0] / l, S.mean[1] / l, S.mean[2] / l);
    return new THREE.MeshStandardMaterial(o);
  }

  function makeMaterials(gfx, tex) {
    const M = {};
    M.plasterA = pbrMat('A', gfx); M.plasterB = pbrMat('B', gfx); M.plasterC = pbrMat('C', gfx);
    M.trim = pbrMat('T', gfx);
    const sh = VG.Assets && VG.Assets.pbr ? VG.Assets.pbr('rusted_shutter', 1) : null;
    M.shutter = new THREE.MeshStandardMaterial({ vertexColors: true, map: sh ? sh.map : null, normalMap: sh && gfx >= 1 ? sh.normalMap : null, roughnessMap: sh && gfx >= 1 ? sh.roughnessMap : null, color: new THREE.Color(sh ? 6 : 0.25, sh ? 6 : 0.25, sh ? 6 : 0.25), roughness: 1, metalness: 0.2 });
    M.win = new THREE.MeshStandardMaterial({ vertexColors: true, map: tex.detail || null, roughness: 0.28, metalness: 0.05, color: tex.detail ? 0xffffff : 0x303a40 });
    M.winNight = new THREE.MeshStandardMaterial({ vertexColors: true, map: tex.detailLit || null, emissiveMap: tex.detailLit || null, emissive: new THREE.Color(1, 1, 1), emissiveIntensity: 1.6, roughness: 0.5, color: 0x555555 });
    M.winLit = M.win; // the lit-candidate mesh starts with the day material
    M.grill = new THREE.MeshStandardMaterial({ vertexColors: true, map: tex.grill || null, alphaTest: tex.grill ? 0.5 : 0, transparent: false, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.3 });
    M.misc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.05 });
    M.miscFar = M.misc.clone();
    M.cable = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide });
    M.sign = new THREE.MeshStandardMaterial({ vertexColors: true, map: tex.sign || null, emissiveMap: tex.sign || null, emissive: new THREE.Color(0, 0, 0), roughness: 0.55, color: tex.sign ? 0xffffff : 0x9a3030 });
    M.streak = new THREE.MeshBasicMaterial({ map: tex.streak || null, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, color: 0xffffff, opacity: tex.streak ? 1 : 0 });
    M.streak.userData.noFX = true;
    M.frond = new THREE.MeshStandardMaterial({ vertexColors: true, map: tex.frond || null, alphaTest: tex.frond ? 0.45 : 0, side: THREE.DoubleSide, roughness: 0.8 });
    M.facade = new THREE.MeshStandardMaterial({ vertexColors: true, map: tex.facade || null, emissiveMap: tex.facadeLit || null, emissive: new THREE.Color(0, 0, 0), roughness: 0.95 });
    M.sea = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.05, 0.08, 0.09), roughness: 0.1, metalness: 0 });
    M.sea.userData.noFX = true;
    return M;
  }
  // meshes that cast shadows: only the near ring
  const CAST = { plasterA: 1, plasterB: 1, plasterC: 1, trim: 1, grill: 1, misc: 1, frond: 1, sign: 1 };

  // ---------------------------------------------------------------- builders --------------------------------------
  const BRIGHT = [[0.6, 0.06, 0.05], [0.08, 0.2, 0.6], [0.75, 0.6, 0.08], [0.1, 0.45, 0.15], [0.8, 0.8, 0.78], [0.7, 0.25, 0.45], [0.85, 0.35, 0.06], [0.25, 0.1, 0.4]];
  const TANK = [[0.035, 0.035, 0.038], [0.03, 0.03, 0.03], [0.04, 0.04, 0.045], [0.05, 0.12, 0.3]];
  const RAILCOL = [[0.12, 0.28, 0.16], [0.3, 0.08, 0.05], [0.07, 0.07, 0.07], [0.12, 0.2, 0.42], [0.55, 0.55, 0.52]];
  const SHUTCOL = [[1, 1, 1], [0.55, 0.75, 1], [0.6, 1, 0.7], [1, 0.85, 0.6], [0.9, 0.9, 0.9]];
  const W1 = [1, 1, 1];

  function nearBuilding(BK, rowF, b, Q) {
    const R = mulberry(b.seed);
    const pick = (a) => a[Math.floor(R() * a.length)];
    const f = frame(P(rowF, b.u0, 0, 0), rowF.n);
    const W = b.W, D = b.D, H = GROUND + (b.floors - 1) * FLOOR, TOP = H + 1.0;
    const Pl = BK['plaster' + b.set], pc = setCol(b.set, b.tint), tc = setCol('T', [0.36, 0.35, 0.32]);
    const ou = R() * 20, ov = R() * 20;
    const pl = (fr, u0, y0, u1, y1, d) => fqM(Pl, fr, u0, y0, u1, y1, d, pc, 0.33, ou, ov);
    const winStyle = Math.floor(R() * 24), railCol = pick(RAILCOL);
    const winCell = () => cellRect(R() < 0.8 ? winStyle : Math.floor(R() * 24));
    const winBucket = () => (R() < 0.38 ? BK.winLit : BK.win);
    const sign = (fr, u0, y0, u1, y1, d) => { // board with a dark backing box
      fbox(BK.misc, fr, u0 - 0.04, u1 + 0.04, y0 - 0.04, y1 + 0.04, 0.02, d - 0.005, [0.06, 0.06, 0.06], 'tdlr');
      const r = signCellRect(R);
      fqR(BK.sign, fr, u0, y0, u1, y1, d, W1, r);
    };

    // ---- ground floor: shops behind shutters, fascia signs
    const nb = Math.max(1, Math.round(W / 3.3)), bw = W / nb, oh = 2.7;
    for (let k = 0; k < nb; k++) {
      const u0 = k * bw, u1 = u0 + bw, a = u0 + 0.2, c = u1 - 0.2;
      pl(f, u0, 0, a, oh, 0); pl(f, c, 0, u1, oh, 0);
      if (!b.shops) { pl(f, a, 0, c, oh, 0); fqR(BK.win, f, a + 0.3, 0.9, c - 0.3, 2.3, 0.015, W1, winCell()); continue; }
      const dd = Q.recess ? 0.25 : 0.012, sc = pick(SHUTCOL);
      if (Q.recess) {
        Pl.quad(P(f, a, 0, 0), P(f, a, 0, -dd), P(f, a, oh, -dd), P(f, a, oh, 0), [0, 0, 0.1, 0, 0.1, 0.9, 0, 0.9], pc);
        Pl.quad(P(f, c, 0, -dd), P(f, c, 0, 0), P(f, c, oh, 0), P(f, c, oh, -dd), [0, 0, 0.1, 0, 0.1, 0.9, 0, 0.9], pc);
        Pl.quad(P(f, a, oh, -dd), P(f, c, oh, -dd), P(f, c, oh, 0), P(f, a, oh, 0), [0, 0, 1, 0, 1, 0.1, 0, 0.1], pc);
      }
      if (R() < 0.3) { // open shop: interior + rolled-up shutter
        fqR(BK.win, f, a, 0, c, 2.15, -dd, W1, cellRect(CELL.SHOP));
        fqM(BK.shutter, f, a, 2.15, c, oh, -dd + 0.02, sc, 0.45);
      } else fqM(BK.shutter, f, a, 0, c, oh, -dd, sc, 0.45);
      if (b.commercial || R() < 0.6) sign(f, u0 + 0.08, oh + 0.06, u1 - 0.08, GROUND - 0.08, 0.16);
    }
    pl(f, 0, oh, W, GROUND, 0);

    // ---- upper storeys
    const nw = Math.max(1, Math.floor(W / 2.6)), ww_bw = W / nw, ww = Math.min(1.5, ww_bw - 0.8);
    const colType = [];
    for (let k = 0; k < nw; k++) colType.push(b.floors >= 3 && R() < 0.35 ? 'balc' : 'win');
    const signFloors = b.commercial ? 2 + Math.floor(R() * 3) : (R() < 0.3 ? 1 : 0);
    for (let s = 1; s < b.floors; s++) {
      const y0 = GROUND + (s - 1) * FLOOR, ys = y0 + 0.9, yt = y0 + 2.25;
      if (Q.recess) {
        pl(f, 0, y0, W, ys, 0); pl(f, 0, yt, W, y0 + FLOOR, 0);
        let prev = 0;
        for (let k = 0; k < nw; k++) { const cu = (k + 0.5) * ww_bw; pl(f, prev, ys, cu - ww / 2, yt, 0); prev = cu + ww / 2; }
        pl(f, prev, ys, W, yt, 0);
      } else pl(f, 0, y0, W, y0 + FLOOR, 0);
      for (let k = 0; k < nw; k++) {
        const cu = (k + 0.5) * ww_bw, uL = cu - ww / 2, uR = cu + ww / 2;
        if (Q.recess) {
          const dd = 0.17;
          Pl.quad(P(f, uL, ys, 0), P(f, uL, ys, -dd), P(f, uL, yt, -dd), P(f, uL, yt, 0), [0, 0, 0.06, 0, 0.06, 0.45, 0, 0.45], pc);
          Pl.quad(P(f, uR, ys, -dd), P(f, uR, ys, 0), P(f, uR, yt, 0), P(f, uR, yt, -dd), [0, 0, 0.06, 0, 0.06, 0.45, 0, 0.45], pc);
          Pl.quad(P(f, uL, yt, -dd), P(f, uR, yt, -dd), P(f, uR, yt, 0), P(f, uL, yt, 0), [0, 0, 0.5, 0, 0.5, 0.06, 0, 0.06], pc);
          fqR(winBucket(), f, uL, ys, uR, yt, -dd, W1, winCell());
          fbox(BK.trim, f, uL - 0.06, uR + 0.06, ys - 0.07, ys, -dd, 0.08, tc, 'ftlr');
        } else fqR(winBucket(), f, uL, ys, uR, yt, 0.015, W1, winCell());
        if (Q.chajja) fbox(BK.trim, f, uL - 0.22, uR + 0.22, yt + 0.08, yt + 0.17, 0, 0.5, tc, 'ftd');
        if (colType[k] === 'balc') {
          const bl = cu - ww_bw / 2 + 0.15, br = cu + ww_bw / 2 - 0.15, by = y0;
          fbox(BK.trim, f, bl, br, by - 0.06, by + 0.1, 0, 1.15, tc, 'ftdlr');
          if (Q.balcony) {
            const gy0 = by + 0.1, gy1 = by + 1.05;
            BK.grill.quad(P(f, bl, gy0, 1.12), P(f, br, gy0, 1.12), P(f, br, gy1, 1.12), P(f, bl, gy1, 1.12), [0, 0, (br - bl) * 0.9, 0, (br - bl) * 0.9, 1, 0, 1], railCol);
            BK.grill.quad(P(f, bl + 0.02, gy0, 0), P(f, bl + 0.02, gy0, 1.12), P(f, bl + 0.02, gy1, 1.12), P(f, bl + 0.02, gy1, 0), [0, 0, 1, 0, 1, 1, 0, 1], railCol);
            BK.grill.quad(P(f, br - 0.02, gy0, 1.12), P(f, br - 0.02, gy0, 0), P(f, br - 0.02, gy1, 0), P(f, br - 0.02, gy1, 1.12), [0, 0, 1, 0, 1, 1, 0, 1], railCol);
            fbox(BK.misc, f, bl, br, gy1, gy1 + 0.05, 1.08, 1.15, railCol, 'ftd');
            if (Q.laundry && R() < 0.55) {
              let u = bl + 0.15;
              while (u < br - 0.4) {
                const cw = 0.35 + R() * 0.5, ch = 0.45 + R() * 0.5, col = pick(BRIGHT);
                if (u + cw > br - 0.1) break;
                BK.misc.quad2(P(f, u, gy1 - ch, 1.19), P(f, u + cw, gy1 - ch, 1.19), P(f, u + cw, gy1 + 0.03, 1.19), P(f, u, gy1 + 0.03, 1.19), [0, 0, 1, 0, 1, 1, 0, 1], col);
                u += cw + 0.08 + R() * 0.2;
              }
            }
          }
        } else if (R() < 0.2) { // AC unit beside the window
          const ax = uR + (Q.chajja ? 0.3 : 0.12);
          if (ax + 0.85 < W - 0.1) {
            // procedural box with a drawn fan grille: the 7k-triangle AC model would blow the budget in the
            // mirror pass on wet High/Ultra
            fbox(BK.misc, f, ax, ax + 0.85, ys - 0.3, ys + 0.28, 0, 0.3, [0.62, 0.61, 0.58], 'tdlr');
            fqR(BK.win, f, ax, ys - 0.3, ax + 0.85, ys + 0.28, 0.3, W1, cellRect(CELL.AC));
            fbox(BK.misc, f, ax + 0.1, ax + 0.14, ys - 0.45, ys - 0.3, 0.05, 0.25, [0.2, 0.2, 0.2], 'flr');
          }
        }
        if (Q.streaks && R() < 0.6) { const len = 1 + R() * 2.2; fqR(BK.streak, f, uL + 0.05, ys - 0.1 - len, uR - 0.05, ys - 0.07, 0.014, W1, [0, 0, 1, 1]); }
      }
      // stacked signboards on the lower storeys (coaching centres, clinics, tailors...)
      if (s <= signFloors && R() < 0.8) {
        if (R() < 0.45) { // two boards side by side, at slightly different heights
          const yo = (R() - 0.5) * 0.3;
          sign(f, 0.3, y0 + 2.32, W / 2 - 0.1, y0 + 3.2, 0.3);
          sign(f, W / 2 + 0.1, y0 + 2.32 + yo, W - 0.3, y0 + 3.2 + yo, 0.34);
        } else sign(f, 0.3, y0 + 2.32, W - 0.3, y0 + 3.2, 0.3);
      }
    }
    // vertical sign board sticking out at a corner
    if (Q.signs && b.commercial && R() < 0.55 && b.floors >= 4) {
      const u = R() < 0.5 ? 0.35 : W - 0.35, y0 = GROUND + 0.4, y1 = y0 + 3.6 + R() * 2.5, r = signCellRect(R);
      fbox(BK.misc, f, u - 0.05, u + 0.05, y0 - 0.1, y1 + 0.1, 0.25, 1.25, [0.06, 0.06, 0.06], 'ftdlr');
      BK.sign.quad(P(f, u + 0.06, y0, 1.2), P(f, u + 0.06, y0, 0.3), P(f, u + 0.06, y1, 0.3), P(f, u + 0.06, y1, 1.2), [r[0], r[3], r[0], r[1], r[2], r[1], r[2], r[3]], W1);
      BK.sign.quad(P(f, u - 0.06, y0, 0.3), P(f, u - 0.06, y0, 1.2), P(f, u - 0.06, y1, 1.2), P(f, u - 0.06, y1, 0.3), [r[0], r[1], r[0], r[3], r[2], r[3], r[2], r[1]], W1);
    }
    // slab edges and parapet
    for (let k = 0; k < b.floors; k++) {
      const y = GROUND + k * FLOOR;
      fbox(BK.trim, f, -0.06, W + 0.06, y - 0.12, y + 0.1, 0, 0.12, tc, 'ftd');
      if (Q.streaks && k > 0) for (let i = 0, n = Math.floor(R() * 3); i < n; i++) { // run-off below the slab edge
        const w = 0.5 + R() * 1.6, u = R() * (W - w), len = 0.6 + R() * 2;
        fqR(BK.streak, f, u, y - 0.12 - len, u + w, y - 0.12, 0.013, W1, [0, 0, 1, 1]);
      }
    }
    pl(f, 0, H, W, TOP, 0);
    if (Q.roof && b.floors <= 9 && R() < 0.25) { // unfinished storey on the roof: bare columns with rebar
      const cols = [], nu = Math.max(1, Math.round(W / 3.6)), nd = Math.max(1, Math.round(D / 3.6));
      for (let i = 0; i <= nu; i++) for (const d of [-0.2, -D + 0.2]) cols.push([0.2 + (W - 0.4) * i / nu, d]);
      for (let i = 1; i < nd; i++) for (const u of [0.2, W - 0.2]) cols.push([u, -0.2 - (D - 0.4) * i / nd]);
      const ch = 1.2 + R() * 1.8;
      for (const [u, d] of cols) {
        fbox(BK.trim, f, u - 0.15, u + 0.15, TOP, TOP + ch, d - 0.15, d + 0.15, tc, 'fblrt');
        for (const [a, c] of [[-0.09, -0.09], [0.07, -0.09], [-0.09, 0.07], [0.07, 0.07]]) fbox(BK.misc, f, u + a, u + a + 0.025, TOP + ch, TOP + ch + 0.5 + R() * 0.6, d + c, d + c + 0.025, [0.18, 0.08, 0.04], 'fblr');
      }
    }
    if (Q.streaks) for (let i = 0, n = 1 + Math.floor(R() * 3); i < n; i++) {
      const w = 1 + R() * 2.5, u = R() * (W - w), len = 2 + R() * 4;
      fqR(BK.streak, f, u, TOP - len, u + w, TOP - 0.02, 0.013, W1, [0, 0, 1, 1]);
    }

    // ---- sides, back, roof
    const t = f.t, n = f.n;
    const fR = frame(P(f, W, 0, 0), t), fL = frame(P(f, 0, 0, -D), [-t[0], 0, -t[2]]), fB = frame(P(f, W, 0, -D), [-n[0], 0, -n[2]]);
    pl(fR, 0, b.hideR, D, TOP, 0); pl(fL, 0, b.hideL, D, TOP, 0); pl(fB, 0, 0, W, TOP, 0);
    if (Q.sideWindows) for (const [fr, hide] of [[fR, b.hideR], [fL, b.hideL]]) {
      for (let s = 1; s < b.floors; s++) {
        const y0 = GROUND + (s - 1) * FLOOR;
        if (y0 < hide - 0.1) continue;
        if (R() < 0.75) { const u = 1 + R() * (D - 3); fqR(winBucket(), fr, u, y0 + 1.0, u + 1.0, y0 + 2.2, 0.015, W1, winCell()); }
      }
      if (Q.streaks && hide < TOP - 3) { const u = R() * (D - 2); fqR(BK.streak, fr, u, Math.max(hide, TOP - 6), u + 2, TOP - 0.05, 0.013, W1, [0, 0, 1, 1]); }
    }
    fbox(BK.trim, f, -0.06, W + 0.06, TOP, TOP + 0.1, -0.25, 0.06, tc, 'ftlr');
    fbox(BK.trim, f, 0, W, H - 0.2, H, -D, 0, setCol('T', [0.3, 0.29, 0.27]), 't', 0.4);
    if (Q.roof) { // inner parapet faces
      fbox(Pl, f, 0.2, W - 0.2, H, TOP, -0.2, 0, pc, 'b', 0.33);
      fbox(Pl, fB, 0.2, W - 0.2, H, TOP, -0.2, 0, pc, 'b', 0.33);
      fbox(Pl, fR, 0.2, D - 0.2, H, TOP, -0.2, 0, pc, 'b', 0.33);
      fbox(Pl, fL, 0.2, D - 0.2, H, TOP, -0.2, 0, pc, 'b', 0.33);
    }
    // stair head + water tanks
    const sw = 2.6, sd = 3, su = 0.4 + R() * Math.max(0.1, W - sw - 0.8), sdd = -D + 0.4 + R() * Math.max(0.1, D - sd - 0.8);
    fbox(Pl, f, su, su + sw, H, H + 2.6, sdd, sdd + sd, pc, 'fblrt', 0.33);
    fqR(BK.win, f, su + 0.7, H, su + 1.6, H + 2.1, sdd + sd + 0.012, W1, cellRect(R() < 0.5 ? CELL.DOOR : CELL.DOOR2));
    const nt = 1 + Math.floor(R() * 3);
    for (let i = 0; i < nt; i++) {
      const onHead = i === 0 && R() < 0.6, r = 0.55 + R() * 0.25, h = 1.1 + R() * 0.5;
      const pp = onHead ? P(f, su + sw / 2 + (R() - 0.5) * 0.8, 0, sdd + sd / 2) : P(f, 0.9 + R() * (W - 1.8), 0, -1 - R() * (D - 2));
      const y = onHead ? H + 2.6 : H + (Q.roof ? 0.7 : 0);
      if (!onHead && Q.roof) wbox(BK.misc, pp[0] - r, H, pp[2] - r, pp[0] + r, H + 0.7, pp[2] + r, [0.2, 0.19, 0.18], 'fblr');
      cyl(BK.misc, pp[0], y, pp[2], r, r * 0.97, h, Q.roof ? 8 : 6, pick(TANK), true);
    }
    if (Q.roof && R() < 0.6) { // TV antenna
      const p = P(f, 0.5 + R() * (W - 1), 0, -0.5 - R() * (D - 1)), h = 3 + R() * 2.5;
      wbox(BK.misc, p[0] - 0.03, H, p[2] - 0.03, p[0] + 0.03, H + h, p[2] + 0.03, [0.3, 0.3, 0.3], 'fblr');
      for (let i = 0; i < 4; i++) { const y = H + h - 0.15 - i * 0.35, L = 1.1 - i * 0.15; wbox(BK.misc, p[0] - L / 2, y, p[2] - 0.02, p[0] + L / 2, y + 0.03, p[2] + 0.02, [0.3, 0.3, 0.3], 'fbtd'); }
    }
    if (Q.roof && Q.laundry && R() < 0.3) { // washing line on the roof
      const a = P(f, 0.4, H + 1.6, -1.5), c = P(f, W - 0.4, H + 1.6, -2.5);
      cable(BK.misc, a, c, 0.15, 0.02, [0.5, 0.5, 0.5], 4);
      for (let i = 1; i < 5; i++) {
        const s = i / 5, p = [a[0] + (c[0] - a[0]) * s, a[1] - 0.6 * s * (1 - s), a[2] + (c[2] - a[2]) * s], col = pick(BRIGHT);
        BK.misc.quad2([p[0] - t[0] * 0.3, p[1] - 0.7, p[2] - t[2] * 0.3], [p[0] + t[0] * 0.3, p[1] - 0.7, p[2] + t[2] * 0.3], [p[0] + t[0] * 0.3, p[1], p[2] + t[2] * 0.3], [p[0] - t[0] * 0.3, p[1], p[2] - t[2] * 0.3], [0, 0, 1, 0, 1, 1, 0, 1], col);
      }
    }
    if (Q.signs && R() < 0.32 && b.floors <= 8) { // rooftop billboard facing the compound
      const bw2 = Math.min(W - 1, 6.5), u0 = (W - bw2) / 2, y0 = TOP + 1.4, y1 = y0 + bw2 * 0.36, d = -1.2;
      for (const u of [u0 + 0.6, u0 + bw2 - 0.6]) fbox(BK.misc, f, u - 0.08, u + 0.08, H, y1, d - 0.25, d - 0.1, [0.15, 0.14, 0.13], 'fblr');
      fbox(BK.misc, f, u0 - 0.1, u0 + bw2 + 0.1, y0 - 0.1, y1 + 0.1, d - 0.12, d - 0.01, [0.1, 0.1, 0.1], 'fbtdlr');
      fqR(BK.sign, f, u0, y0, u0 + bw2, y1, d, W1, signCellRect(R));
    }
  }
  function signCellRect(R) { const i = Math.floor(R() * 64), c = i % 4, r = Math.floor(i / 4); return [c / 4 + 0.002, 1 - (r + 1) / 16 + 0.002, (c + 1) / 4 - 0.002, 1 - r / 16 - 0.002]; }

  function palm(BK, x, z, h, seed, Q) {
    const R = mulberry(seed);
    const la = R() * Math.PI * 2, lean = 0.06 + R() * 0.14, segs = Q.palmSeg, pts = [], rads = [];
    for (let i = 0; i <= segs; i++) {
      const s = i / segs;
      pts.push([x + Math.cos(la) * lean * h * s * s, h * s, z + Math.sin(la) * lean * h * s * s]);
      rads.push(i === 0 ? 0.32 : 0.24 - 0.08 * s);
    }
    tube(BK.misc, pts, rads, Q.palmSides, (i) => (i % 2 ? [0.25, 0.22, 0.19] : [0.3, 0.27, 0.23]));
    const top = pts[segs];
    wbox(BK.misc, top[0] - 0.25, top[1] - 0.55, top[2] - 0.25, top[0] + 0.25, top[1] - 0.1, top[2] + 0.25, [0.22, 0.2, 0.08], 'fblrt');
    const nf = Q.fronds;
    for (let k = 0; k < nf; k++) {
      const az = (k / nf) * Math.PI * 2 + R() * 0.4, el = 0.2 + R() * 0.7, L = 4.6 + R() * 1.8, droop = 0.5 + R() * 0.35;
      const dx = Math.cos(az), dz = Math.sin(az), sx = -dz, sz = dx;
      const col = [0.09 + R() * 0.06, 0.15 + R() * 0.07, 0.035 + R() * 0.03];
      let pa = null, pb = null;
      const N = 4;
      for (let i = 0; i <= N; i++) {
        const s = i / N, r = L * s;
        const c = [top[0] + dx * r * Math.cos(el), top[1] + r * Math.sin(el) - droop * L * s * s, top[2] + dz * r * Math.cos(el)];
        const w = 0.95 * Math.min(1, 0.35 + s * 1.6) * (1 - 0.6 * s * s), fold = w * 0.25;
        const a = [c[0] - sx * w, c[1] - fold, c[2] - sz * w], b = [c[0] + sx * w, c[1] - fold, c[2] + sz * w];
        if (pa) BK.frond.quad(pa, pb, b, a, [0, 1 - (i - 1) / N, 1, 1 - (i - 1) / N, 1, 1 - s, 0, 1 - s], col);
        pa = a; pb = b;
      }
    }
  }

  function pole(BK, rowF, p, Q, next) {
    const R = mulberry(p.seed);
    const b = P(rowF, p.u, 0, p.d), h = p.h, t = rowF.t, n = rowF.n;
    tube(BK.misc, [b, [b[0], b[1] + h, b[2]]], [0.17, 0.1], 4, () => [0.36, 0.35, 0.33]);
    const arms = [h - 0.4, h - 1.3];
    for (const y of arms) {
      const a0 = P(rowF, p.u - 0.9, y, p.d - 0.06), a1 = P(rowF, p.u + 0.9, y + 0.1, p.d + 0.06);
      wbox(BK.misc, Math.min(a0[0], a1[0]), y, Math.min(a0[2], a1[2]), Math.max(a0[0], a1[0]), y + 0.1, Math.max(a0[2], a1[2]), [0.2, 0.2, 0.2], 'fblrtd');
      for (const du of [-0.75, -0.25, 0.25, 0.75]) { const q = P(rowF, p.u + du, 0, p.d); cyl(BK.misc, q[0], y + 0.1, q[2], 0.05, 0.035, 0.16, 5, [0.55, 0.5, 0.42], true); }
    }
    if (p.tr) { const q = P(rowF, p.u, 0, p.d + 0.45); wbox(BK.misc, q[0] - 0.4, h - 4.6, q[2] - 0.35, q[0] + 0.4, h - 3.4, q[2] + 0.35, [0.3, 0.32, 0.3], 'fblrtd'); }
    if (Q.cables) for (let i = 0; i < 3; i++) { // cable coils / junction boxes
      const q = P(rowF, p.u, 0, p.d + 0.15); const y = h - 2.2 - i * 0.6 - R() * 0.3;
      wbox(BK.misc, q[0] - 0.15, y, q[2] - 0.12, q[0] + 0.15, y + 0.3, q[2] + 0.12, i ? [0.04, 0.04, 0.04] : [0.55, 0.55, 0.5], 'fblrtd');
    }
    if (p.lamp) { // lamp arm over the street (toward the compound wall)
      const a = P(rowF, p.u, h - 2.6, p.d), c = P(rowF, p.u, h - 2.35, p.d + 1.6);
      cable(BK.misc, a, c, -0.15, 0.07, [0.25, 0.25, 0.25], 3);
      const hf = frame(P(rowF, p.u - 0.25, 0, p.d + 1.35), n);
      fbox(BK.misc, hf, 0, 0.5, h - 2.42, h - 2.25, 0, 0.5, [0.3, 0.3, 0.28], 'fblrt');
      BK.winLit.quad(P(hf, 0, h - 2.43, 0), P(hf, 0.5, h - 2.43, 0), P(hf, 0.5, h - 2.43, 0.5), P(hf, 0, h - 2.43, 0.5), cellRectArr(CELL.LAMP), W1);
    }
    // cable bundle to the next pole
    if (next) {
      const nb = Q.cables ? 7 + Math.floor(R() * 7) : 3;
      for (let i = 0; i < nb; i++) {
        const y = arms[i % 2] + 0.15 - (i > 3 ? R() * 1.6 : 0), du = (R() - 0.5) * 1.6;
        const a = P(rowF, p.u + du * 0.2, y, p.d + (R() - 0.5) * 0.3), c = P(rowF, next.u + du * 0.2, next.h - (p.h - y), next.d + (R() - 0.5) * 0.3);
        cable(BK.cable, a, c, 0.35 + R() * 1.1, 0.035 + R() * 0.02, [0.03, 0.03, 0.03], Q.cables ? 9 : 6);
      }
    }
  }
  function cellRectArr(i) { const r = cellRect(i); return [r[0], r[1], r[2], r[1], r[2], r[3], r[0], r[3]]; }

  function midBuilding(BK, m) {
    const S = 1 / 24, h = GROUND + (m.floors - 1) * FLOOR + 0.8;
    const col = [Math.min(1, m.tint[0] / 0.75), Math.min(1, m.tint[1] / 0.75), Math.min(1, m.tint[2] / 0.75)];
    const B = BK.facade;
    // faces with uv: 1 bay (3 m) = 1/8 of the atlas; offsets pick a different patch per building
    const face = (a, b, c, d, len) => {
      const u0 = m.uo / 8, v0 = m.vo / 8;
      B.quad(a, b, c, d, [u0, v0, u0 + len * S, v0, u0 + len * S, v0 + h * S, u0, v0 + h * S], col);
    };
    const { x0, x1, z0, z1 } = m;
    face([x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x0, h, z1], x1 - x0);
    face([x1, 0, z0], [x0, 0, z0], [x0, h, z0], [x1, h, z0], x1 - x0);
    face([x1, 0, z1], [x1, 0, z0], [x1, h, z0], [x1, h, z1], z1 - z0);
    face([x0, 0, z0], [x0, 0, z1], [x0, h, z1], [x0, h, z0], z1 - z0);
    const rc = [col[0] * 0.55, col[1] * 0.55, col[2] * 0.55], ru = [0.004, 0.996 - 0.03, 0.03, 0.996];
    B.quad([x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0], [ru[0], ru[1], ru[2], ru[1], ru[2], ru[3], ru[0], ru[3]], rc);
    return h;
  }

  function landmarks(BK, pl, Q) {
    const white = [0.62, 0.62, 0.58], cream = [0.58, 0.55, 0.46];
    for (const m of pl.minarets) {
      const B = BK.miscFar;
      wbox(B, m.x - 2.2, 0, m.z - 2.2, m.x + 2.2, 8, m.z + 2.2, cream, 'fblrt');
      cyl(B, m.x, 8, m.z, 1.6, 1.3, m.h * 0.45, 8, white, false);
      cyl(B, m.x, 8 + m.h * 0.45, m.z, 2.1, 2.1, 0.7, 8, cream, true);
      cyl(B, m.x, 8.7 + m.h * 0.45, m.z, 1.3, 1.1, m.h * 0.3, 8, white, false);
      const y2 = 8.7 + m.h * 0.75;
      cyl(B, m.x, y2, m.z, 1.8, 1.8, 0.6, 8, cream, true);
      cyl(B, m.x, y2 + 0.6, m.z, 1.0, 0.9, 3, 8, white, true);
      cyl(B, m.x, y2 + 3.6, m.z, 1.1, 0.0, 4.5, 8, [0.3, 0.45, 0.36], false);
      cyl(B, m.x, y2 + 8.1, m.z, 0.06, 0.04, 1.6, 4, [0.6, 0.5, 0.2], false);
      BK.winLit.quad([m.x - 0.3, y2 + 2.4, m.z + 1.02], [m.x + 0.3, y2 + 2.4, m.z + 1.02], [m.x + 0.3, y2 + 3.1, m.z + 1.02], [m.x - 0.3, y2 + 3.1, m.z + 1.02], cellRectArr(CELL.LAMP), W1);
    }
    for (const d of pl.domes) {
      const B = BK.miscFar;
      wbox(B, d.x - d.r * 1.6, 0, d.z - d.r * 1.6, d.x + d.r * 1.6, 9, d.z + d.r * 1.6, white, 'fblrt');
      cyl(B, d.x, 9, d.z, d.r * 1.05, d.r * 1.05, 2, 12, cream, false);
      for (let i = 0; i < 6; i++) {
        const a0 = (i / 6) * Math.PI / 2, a1 = ((i + 1) / 6) * Math.PI / 2;
        cyl(B, d.x, 11 + Math.sin(a0) * d.r, d.z, Math.cos(a0) * d.r, Math.cos(a1) * d.r, (Math.sin(a1) - Math.sin(a0)) * d.r, 12, i < 5 ? white : [0.3, 0.45, 0.36], false);
      }
    }
    // port: quay, container stacks, ship-to-shore cranes, a ship
    const B = BK.miscFar;
    wbox(B, -200.5, -1.5, -200, -199.5, 0.05, 200, [0.3, 0.29, 0.27], 'blt');
    const CC = [[0.45, 0.1, 0.06], [0.08, 0.22, 0.4], [0.12, 0.3, 0.16], [0.55, 0.28, 0.05], [0.35, 0.36, 0.36], [0.55, 0.5, 0.42]];
    for (const s of pl.stacks) wbox(B, s.x, 0, s.z, s.x + 2.45, 2.6 * s.n, s.z + 12.2, CC[s.c], 'fblrt', 0.2);
    for (const c of pl.cranes) {
      const col = c.col ? [0.12, 0.2, 0.42] : [0.5, 0.08, 0.05], wht = [0.6, 0.6, 0.58];
      for (const dx of [-8, 8]) for (const dz of [-7, 7]) wbox(B, c.x + dx - 0.6, 0, c.z + dz - 0.6, c.x + dx + 0.6, 30, c.z + dz + 0.6, col, 'fblr');
      for (const dz of [-7, 7]) wbox(B, c.x - 9, 27, c.z + dz - 0.8, c.x + 9, 30.5, c.z + dz + 0.8, col, 'fblrtd');
      for (const dx of [-8, 8]) wbox(B, c.x + dx - 0.7, 27, c.z - 7.5, c.x + dx + 0.7, 30.5, c.z + 7.5, col, 'fblrtd');
      // boom out over the water (raised on some cranes) + backreach, A-frame and stays
      const by = 38;
      if (c.boom) {
        cable(B, [c.x, by, c.z], [c.x - 40, by + 34, c.z], 0, 2.2, col, 1);
      } else {
        for (const dz of [-1.2, 1.2]) wbox(B, c.x - 52, by, c.z + dz - 0.7, c.x + 22, by + 2.6, c.z + dz + 0.7, wht, 'fblrtd');
        wbox(B, c.x - 50, by - 1.8, c.z - 1.6, c.x - 44, by, c.z + 1.6, col, 'fblrtd'); // trolley
        cable(B, [c.x - 47, by - 1.8, c.z], [c.x - 47, 12, c.z], 0, 0.15, [0.1, 0.1, 0.1], 1);
      }
      for (const dz of [-7, 7]) { cable(B, [c.x - 8, 30, c.z + dz], [c.x, 56, c.z], 0, 0.9, col, 1); cable(B, [c.x + 8, 30, c.z + dz], [c.x, 56, c.z], 0, 0.9, col, 1); }
      if (!c.boom) { cable(B, [c.x, 56, c.z], [c.x - 50, by + 2.6, c.z], 0, 0.35, wht, 1); cable(B, [c.x, 56, c.z], [c.x + 20, by + 2.6, c.z], 0, 0.35, wht, 1); }
      wbox(B, c.x + 8, 31, c.z - 3, c.x + 18, 36, c.z + 3, wht, 'fblrt'); // machinery house
      BK.winLit.quad([c.x - 0.5, 56, c.z + 0.6], [c.x + 0.5, 56, c.z + 0.6], [c.x + 0.5, 57, c.z + 0.6], [c.x - 0.5, 57, c.z + 0.6], cellRectArr(CELL.RED), W1);
    }
    const sh = pl.ship;
    wbox(B, sh.x0, -2, sh.z0, sh.x1, 9, sh.z1, [0.12, 0.13, 0.17], 'fblrt');
    wbox(B, sh.x0 + 0.5, -2, sh.z0 - 6, sh.x1 - 0.5, 9, sh.z0, [0.45, 0.08, 0.06], 'fblrt');
    wbox(B, sh.x0 + 3, 9, sh.z1 - 22, sh.x1 - 3, 26, sh.z1 - 10, [0.62, 0.6, 0.55], 'fblrt');
    const R = mulberry(99);
    for (let z = sh.z0 + 4; z < sh.z1 - 26; z += 12.6) for (let x = sh.x0 + 1.5; x < sh.x1 - 3.5; x += 2.5) {
      const n = 1 + Math.floor(R() * 5); wbox(B, x, 9, z, x + 2.4, 9 + n * 2.6, z + 12.2, CC[Math.floor(R() * CC.length)], 'fblrt', 0.2);
    }
    // sea, and land beyond the ground plane
    const sea = BK.sea;
    sea.quad([-900, -0.6, 900], [-200, -0.6, 900], [-200, -0.6, -900], [-900, -0.6, -900], [0, 0, 1, 0, 1, 1, 0, 1], W1);
    const g = [0.12, 0.115, 0.105];
    B.quad([-200, -0.05, 900], [900, -0.05, 900], [900, -0.05, 200], [-200, -0.05, 200], [0, 0, 1, 0, 1, 1, 0, 1], g);
    B.quad([-200, -0.05, -200], [900, -0.05, -200], [900, -0.05, -900], [-200, -0.05, -900], [0, 0, 1, 0, 1, 1, 0, 1], g);
    B.quad([200, -0.05, 200], [900, -0.05, 200], [900, -0.05, -200], [200, -0.05, -200], [0, 0, 1, 0, 1, 1, 0, 1], g);
  }

  // ---------------------------------------------------------------- textures / signs ------------------------------
  function composeSigns(cv, lit, seed) {
    const x = cv.getContext('2d'), R = mulberry(seed);
    for (let i = 0; i < 64; i++) {
      const c = i % 4, r = Math.floor(i / 4), cx = c * 512, cy = r * 128;
      try {
        const s = VG.Signs.random((R() * 1e9) | 0);
        const st = lit ? 'lit' : (R() < 0.2 ? 'painted' : R() < 0.2 ? 'faded' : 'flex');
        const t = VG.Signs.texture({ bn: s.bn, en: s.en, kind: s.kind, bg: s.bg, fg: s.fg, seed: s.seed, style: st, w: 1024, h: 256 });
        x.drawImage(t.image, cx, cy, 512, 128);
        if (t.dispose) t.dispose();
      } catch (e) { x.fillStyle = '#a33'; x.fillRect(cx, cy, 512, 128); }
    }
  }
  function signPlaceholder(cv) {
    const x = cv.getContext('2d'), P2 = ['#d81e1e', '#0a6e3c', '#0b4fa8', '#ffd400', '#f4f0e6', '#e8650d'];
    for (let i = 0; i < 64; i++) { x.fillStyle = P2[i % P2.length]; x.fillRect((i % 4) * 512, Math.floor(i / 4) * 128, 512, 128); }
  }

  let cur = null;
  function makeTextures(gfx) {
    if (!canDraw) return {};
    const T = {};
    T.detail = canvasTex(drawDetail(false)); T.detailLit = canvasTex(drawDetail(true));
    T.facade = canvasTex(drawFacade(mulberry(31), false)); T.facadeLit = canvasTex(drawFacade(mulberry(31), true));
    T.facade.wrapS = T.facade.wrapT = T.facadeLit.wrapS = T.facadeLit.wrapT = THREE.RepeatWrapping;
    T.grill = canvasTex(drawGrill()); T.grill.wrapS = THREE.RepeatWrapping;
    T.streak = canvasTex(drawStreaks()); T.frond = canvasTex(drawFrond());
    const sc = canvas(2048, 2048); signPlaceholder(sc); T.sign = canvasTex(sc); T.signCanvas = sc;
    T.sign.anisotropy = 8;
    if (gfx === 0) T.sign.generateMipmaps = true;
    return T;
  }

  City.setNight = function (night) {
    if (!cur) return;
    night = !!night;
    if (cur.night === night) return;
    cur.night = night;
    const M = cur.mats;
    if (cur.litMesh) cur.litMesh.material = night ? M.winNight : M.win;
    M.sign.emissive.setScalar(night ? 0.85 : 0);
    if (night && cur.tex.signCanvas && !cur.litSigns && VG.Signs && VG.Signs.texture) {
      try { const c = canvas(2048, 2048); composeSigns(c, true, 4242); cur.litSigns = canvasTex(c); M.sign.emissiveMap = cur.litSigns; } catch (e) { /* keep day atlas */ }
    }
    M.facade.emissive.setRGB(night ? 1.6 : 0, night ? 1.4 : 0, night ? 1.1 : 0);
  };
  function tick(dt, real, G) {
    if (!cur) return;
    const S = VG.Sky && VG.Sky.state;
    const night = S ? !!S.night : !!(G && G.wx === 'night');
    if (night !== cur.night) City.setNight(night);
  }

  // ---------------------------------------------------------------- build ----------------------------------------
  City.buildCompound = function (scene, gfx, bounds) {
    gfx = Math.max(0, Math.min(3, +gfx || 0));
    const Bd = bounds || (VG.Map && VG.Map.BOUNDS) || { x0: -46, x1: 46, z0: -56, z1: 56 };
    const pl = plan(Bd, SEED);
    const Q = {
      recess: gfx >= 1, chajja: gfx >= 1, balcony: gfx >= 1, laundry: gfx >= 1, streaks: gfx >= 1, roof: gfx >= 1,
      sideWindows: gfx >= 1, signs: true, cables: gfx >= 1, palmSeg: gfx >= 1 ? 6 : 4, palmSides: gfx >= 1 ? 6 : 4, fronds: gfx >= 2 ? 12 : gfx >= 1 ? 11 : 8,
    };
    const BK = {};
    for (const k of ['plasterA', 'plasterB', 'plasterC', 'trim', 'shutter', 'win', 'winLit', 'grill', 'misc', 'cable', 'miscFar', 'sign', 'streak', 'frond', 'facade', 'sea']) BK[k] = new Bucket();
    BK.cable.dbl = true;
    const rowFrames = pl.rows.map((r) => frame([r.o[0], 0, r.o[1]], [r.n[0], 0, r.n[1]]));

    for (const b of pl.near) nearBuilding(BK, rowFrames[b.row], b, Q);
    // footpaths along the building fronts
    if (gfx >= 1) pl.rows.forEach((r, i) => fbox(BK.trim, rowFrames[i], 0, r.L, 0, 0.15, 0, 1.8, setCol('T', [0.3, 0.29, 0.27]), 'ftlr', 0.5));
    // poles + cables; drops from poles to the facades
    for (let i = 0; i < pl.poles.length; i++) {
      const p = pl.poles[i], nx = pl.poles[i + 1] && pl.poles[i + 1].row === p.row ? pl.poles[i + 1] : null;
      pole(BK, rowFrames[p.row], p, Q, nx);
      if (Q.cables) {
        const R = mulberry(p.seed + 1);
        for (let k = 0; k < 3; k++) {
          const a = P(rowFrames[p.row], p.u, p.h - 1.3 - R() * 0.8, p.d), c = P(rowFrames[p.row], p.u + (R() - 0.5) * 12, 4 + R() * 5, 0.05);
          cable(BK.cable, a, c, 0.3 + R() * 0.5, 0.03, [0.03, 0.03, 0.03], 8);
        }
      }
    }
    for (const t of pl.palms) {
      const p = t.row != null ? P(rowFrames[t.row], t.u, 0, t.d) : [t.x, 0, t.z];
      palm(t.far ? { misc: BK.miscFar, frond: BK.frond } : BK, p[0], p[2], t.h, t.seed, t.far ? Object.assign({}, Q, { palmSeg: 3, palmSides: 4, fronds: 8 }) : Q);
    }
    for (const m of pl.mid) {
      const h = midBuilding(BK, m);
      if (m.stair) wbox(BK.facade, m.x0 + 1.5, h, m.z0 + 1.5, m.x0 + 4, h + 2.6, m.z0 + 4.5, [0.5, 0.5, 0.48], 'fblrt', 1 / 24);
      if (m.tank) cyl(BK.miscFar, m.x0 + (m.x1 - m.x0) * 0.7, h, m.z0 + (m.z1 - m.z0) * 0.6, 0.7, 0.68, 1.3, gfx >= 1 ? 8 : 6, TANK[0], true);
    }
    landmarks(BK, pl, Q);

    const tex = makeTextures(gfx);
    const mats = makeMaterials(gfx, tex);
    const group = new THREE.Group();
    group.name = 'city';
    let litMesh = null;
    for (const k in BK) {
      if (!BK[k].i.length) continue;
      const mesh = new THREE.Mesh(BK[k].geometry(), mats[k]);
      mesh.name = 'city-' + k;
      mesh.castShadow = !!CAST[k];
      mesh.receiveShadow = k !== 'miscFar' && k !== 'facade' && k !== 'sea' && k !== 'streak';
      mesh.matrixAutoUpdate = false;
      if (k === 'streak') mesh.renderOrder = 1;
      if (k === 'frond') mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex.frond || null, alphaTest: tex.frond ? 0.45 : 0 });
      if (k === 'winLit') litMesh = mesh;
      group.add(mesh);
    }
    group.updateMatrixWorld(true);
    scene.add(group);
    City.root = group;
    cur = { mats, tex, litMesh, night: null, gfx };
    City.setNight(false);
    tick(0, 0, VG.Game);
    if (!City._ticked) { City._ticked = true; VG.ticks = VG.ticks || []; VG.ticks.push(tick); }

    // sign atlas once the Bengali font is usable
    if (tex.signCanvas && VG.Signs && VG.Signs.texture) {
      const me = cur;
      const go = () => { if (cur !== me) return; try { composeSigns(tex.signCanvas, false, 1717); tex.sign.needsUpdate = true; } catch (e) { console.warn('[city] signs', e); } };
      (VG.Signs.ready && VG.Signs.ready.then ? VG.Signs.ready : Promise.resolve()).then(go, go);
    }
    return group;
  };
})(typeof window !== 'undefined' ? window : globalThis);
