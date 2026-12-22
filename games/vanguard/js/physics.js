// Collision world made of axis-aligned boxes, ray casts and the shared FPS character controller.
(function () {
  const VG = window.VG = window.VG || {};
  const P = VG.Phys = {};
  const CELL = 4;
  let grid = new Map(), stamp = 0;

  P.boxes = [];
  P.ladders = [];
  P.GRAVITY = 17;

  P.remove = function (b) { b.dead = true; };
  // Terrain hooks (Islands mode). null = the flat ground at y = 0 every other mode uses.
  //   P.groundAt(x, z, y)  -> walkable ground height under a body whose feet are at y (bridges, swimming floor)
  //   P.surfaceAt(x, z, y) -> first solid or water surface for rays (bullets, line of sight)
  //   P.surfaceMat(x, z)   -> impact material of that surface ('asphalt' when missing)
  P.groundAt = null; P.surfaceAt = null; P.surfaceMat = null;
  P.reset = function () { P.boxes = []; P.ladders = []; grid = new Map(); P.groundAt = P.surfaceAt = P.surfaceMat = null; };
  const groundY = (x, z, y) => (P.groundAt ? P.groundAt(x, z, y) : 0);
  P.groundY = groundY;
  // where a ray meets the ground: t in [0, maxT) or -1. Flat ground: exact; terrain: march + bisection.
  function rayGround(ox, oy, oz, dx, dy, dz, maxT) {
    if (!P.surfaceAt) {
      if (dy < -1e-6) { const tg = -oy / dy; if (tg >= 0 && tg < maxT) return tg; }
      return -1;
    }
    const S = P.surfaceAt;
    let t0 = 0, f0 = oy - S(ox, oz, oy);
    if (f0 <= 0) return 0;
    while (t0 < maxT) {
      const step = t0 < 30 ? 1.5 : 4;
      const t1 = Math.min(maxT, t0 + step);
      const y1 = oy + dy * t1, f1 = y1 - S(ox + dx * t1, oz + dz * t1, y1);
      if (f1 <= 0) {
        let a = t0, b = t1;
        for (let i = 0; i < 7; i++) { const m = (a + b) * 0.5, ym = oy + dy * m; if (ym - S(ox + dx * m, oz + dz * m, ym) > 0) a = m; else b = m; }
        return b < maxT ? b : -1;
      }
      // climbing above anything the terrain can reach: no hit possible further on
      if (dy > 0 && y1 > (P.surfaceTop || 1e9)) return -1;
      t0 = t1; f0 = f1;
      if (t1 >= maxT) break;
    }
    return -1;
  }
  P.rayGround = rayGround;
  const groundMat = (x, z) => (P.surfaceMat ? P.surfaceMat(x, z) || 'asphalt' : 'asphalt');

  // b = { x0,y0,z0,x1,y1,z1, mat, pen (bullets pass), walk (bots walk on top) }
  P.add = function (b) {
    b.id = P.boxes.length; b._s = 0;
    P.boxes.push(b);
    const cx0 = Math.floor(b.x0 / CELL), cx1 = Math.floor(b.x1 / CELL);
    const cz0 = Math.floor(b.z0 / CELL), cz1 = Math.floor(b.z1 / CELL);
    for (let i = cx0; i <= cx1; i++) for (let k = cz0; k <= cz1; k++) {
      const key = i * 1000 + k;
      let c = grid.get(key); if (!c) grid.set(key, c = []);
      c.push(b);
    }
    return b;
  };

  const qOut = [];
  P.query = function (x0, z0, x1, z1) {
    stamp++; qOut.length = 0;
    const cx0 = Math.floor(x0 / CELL), cx1 = Math.floor(x1 / CELL);
    const cz0 = Math.floor(z0 / CELL), cz1 = Math.floor(z1 / CELL);
    for (let i = cx0; i <= cx1; i++) for (let k = cz0; k <= cz1; k++) {
      const c = grid.get(i * 1000 + k); if (!c) continue;
      for (let j = 0; j < c.length; j++) { const b = c[j]; if (b._s !== stamp && !b.dead) { b._s = stamp; qOut.push(b); } }
    }
    return qOut;
  };

  // ---------- rays ----------
  // slab test; returns entry distance or -1. Sets P.tExit and P.nAxis/P.nSign for the entered face.
  function rayBox(ox, oy, oz, dx, dy, dz, b, maxT) {
    let tmin = 0, tmax = maxT, axis = -1, sign = 0, t1, t2, s, inv;
    if (Math.abs(dx) < 1e-9) { if (ox < b.x0 || ox > b.x1) return -1; }
    else {
      inv = 1 / dx; t1 = (b.x0 - ox) * inv; t2 = (b.x1 - ox) * inv; s = -1;
      if (t1 > t2) { const t = t1; t1 = t2; t2 = t; s = 1; }
      if (t1 > tmin) { tmin = t1; axis = 0; sign = s; }
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) return -1;
    }
    if (Math.abs(dy) < 1e-9) { if (oy < b.y0 || oy > b.y1) return -1; }
    else {
      inv = 1 / dy; t1 = (b.y0 - oy) * inv; t2 = (b.y1 - oy) * inv; s = -1;
      if (t1 > t2) { const t = t1; t1 = t2; t2 = t; s = 1; }
      if (t1 > tmin) { tmin = t1; axis = 1; sign = s; }
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) return -1;
    }
    if (Math.abs(dz) < 1e-9) { if (oz < b.z0 || oz > b.z1) return -1; }
    else {
      inv = 1 / dz; t1 = (b.z0 - oz) * inv; t2 = (b.z1 - oz) * inv; s = -1;
      if (t1 > t2) { const t = t1; t1 = t2; t2 = t; s = 1; }
      if (t1 > tmin) { tmin = t1; axis = 2; sign = s; }
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) return -1;
    }
    P.tExit = tmax; P.nAxis = axis; P.nSign = sign;
    return tmin;
  }
  P.rayBox = rayBox;

  function candidates(ox, oz, dx, dz, dist) {
    if (dist > 24) return P.boxes;
    const ex = ox + dx * dist, ez = oz + dz * dist;
    return P.query(Math.min(ox, ex), Math.min(oz, ez), Math.max(ox, ex), Math.max(oz, ez));
  }

  // nearest hit: { t, box (null = ground), nx, ny, nz }
  const hit = { t: 0, box: null, nx: 0, ny: 0, nz: 0, mat: '' };
  P.raycast = function (ox, oy, oz, dx, dy, dz, maxDist) {
    let best = maxDist, bb = null, ax = -1, sg = 0;
    const list = candidates(ox, oz, dx, dz, maxDist);
    for (let i = 0; i < list.length; i++) {
      if (list[i].dead) continue;
      const t = rayBox(ox, oy, oz, dx, dy, dz, list[i], best);
      if (t >= 0 && t < best) { best = t; bb = list[i]; ax = P.nAxis; sg = P.nSign; }
    }
    let ground = false;
    { const tg = rayGround(ox, oy, oz, dx, dy, dz, best); if (tg >= 0 && tg < best) { best = tg; ground = true; } }
    if (!ground && !bb) return null;
    hit.t = best; hit.box = ground ? null : bb; hit.mat = ground ? groundMat(ox + dx * best, oz + dz * best) : bb.mat;
    hit.nx = hit.ny = hit.nz = 0;
    if (ground || ax === -1) hit.ny = 1; else if (ax === 0) hit.nx = sg; else if (ax === 1) hit.ny = sg; else hit.nz = sg;
    return hit;
  };

  // every surface along a ray, sorted. Used by bullets for penetration.
  P.raycastAll = function (ox, oy, oz, dx, dy, dz, maxDist) {
    const res = [];
    const list = candidates(ox, oz, dx, dz, maxDist);
    for (let i = 0; i < list.length; i++) {
      if (list[i].dead) continue;
      const t = rayBox(ox, oy, oz, dx, dy, dz, list[i], maxDist);
      if (t >= 0) {
        const n = [0, 0, 0];
        if (P.nAxis === -1) n[1] = 1; else n[P.nAxis] = P.nSign;
        res.push({ t, tExit: P.tExit, box: list[i], mat: list[i].mat, n });
      }
    }
    { const tg = rayGround(ox, oy, oz, dx, dy, dz, maxDist); if (tg >= 0) res.push({ t: tg, tExit: tg, box: null, mat: groundMat(ox + dx * tg, oz + dz * tg), n: [0, 1, 0] }); }
    res.sort((a, b) => a.t - b.t);
    return res;
  };

  P.los = function (ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz);
    if (d < 1e-4) return true;
    const h = P.raycast(ax, ay, az, dx / d, dy / d, dz / d, d);
    return !h || h.t >= d - 0.05;
  };

  // ---------- character controller ----------
  // e: { pos: Vector3 (feet), vel: Vector3, radius, height, onGround, stepUp, blocked }
  function overlaps(b, x, y, z, r, h) {
    return x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1 && y + h > b.y0 + 1e-4 && y < b.y1 - 1e-4;
  }
  P.fits = function (x, y, z, r, h) {
    const list = P.query(x - r, z - r, x + r, z + r);
    for (let i = 0; i < list.length; i++) if (overlaps(list[i], x, y, z, r, h)) return false;
    return true;
  };

  const STEP = 0.52;
  function resolveH(e, axis, d, canStep) {
    const r = e.radius, p = e.pos;
    const list = P.query(p.x - r - 0.1, p.z - r - 0.1, p.x + r + 0.1, p.z + r + 0.1);
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (!overlaps(b, p.x, p.y, p.z, r, e.height)) continue;
      const rise = b.y1 - p.y;
      if (canStep && rise > 0 && rise <= STEP && P.fits(p.x, b.y1 + 0.001, p.z, r, e.height)) {
        e.stepUp += rise; p.y = b.y1 + 0.001; continue;
      }
      if (axis === 0) { p.x = d > 0 ? b.x0 - r - 1e-3 : b.x1 + r + 1e-3; e.vel.x = 0; }
      else { p.z = d > 0 ? b.z0 - r - 1e-3 : b.z1 + r + 1e-3; e.vel.z = 0; }
      e.blocked = true;
    }
  }

  P.move = function (e, dt) {
    const p = e.pos, r = e.radius, wasGround = e.onGround;
    e.blocked = false;
    // sub-step so fast movers never tunnel through thin walls
    const steps = Math.max(1, Math.ceil(Math.hypot(e.vel.x, e.vel.z) * dt / 0.25));
    const h = dt / steps;
    for (let s = 0; s < steps; s++) {
      const dx = e.vel.x * h; if (dx) { p.x += dx; resolveH(e, 0, dx, wasGround || e.climbing); }
      const dz = e.vel.z * h; if (dz) { p.z += dz; resolveH(e, 2, dz, wasGround || e.climbing); }
    }
    e.onGround = false;
    p.y += e.vel.y * dt;
    const list = P.query(p.x - r, p.z - r, p.x + r, p.z + r);
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (!overlaps(b, p.x, p.y, p.z, r, e.height)) continue;
      if (e.vel.y > 0 && p.y + e.height - b.y0 < 0.6) { p.y = b.y0 - e.height - 1e-3; e.vel.y = 0; }
      else { p.y = b.y1; if (e.vel.y < 0) e.vel.y = 0; e.onGround = true; }
    }
    const gy = groundY(p.x, p.z, p.y);
    if (p.y <= gy) { p.y = gy; if (e.vel.y < 0) e.vel.y = 0; e.onGround = true; }
    // ground snap: stick to stairs/ledges (and slopes) when walking down instead of floating off
    if (!e.onGround && wasGround && e.vel.y <= 0 && !e.climbing) {
      let top = p.y <= gy + 0.45 ? gy : -1e9;
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        if (p.x + r > b.x0 && p.x - r < b.x1 && p.z + r > b.z0 && p.z - r < b.z1 && b.y1 <= p.y + 0.01 && b.y1 >= p.y - 0.45 && b.y1 > top) top = b.y1;
      }
      if (top > -1e8) { e.stepUp -= (p.y - top); p.y = top; e.vel.y = 0; e.onGround = true; }
    }
    // ceiling stays the job of the caller (crouch checks P.fits before standing up)
  };

  // ---------- ledges (vault / mantle) ----------
  // Highest box top in a small column around (px, pz), among boxes that reach into [yLo, yHi]. -1 = nothing.
  function colTop(px, pz, yLo, yHi, wx, wz) {
    if (wz === undefined) wz = wx;
    const list = P.query(px - wx, pz - wz, px + wx, pz + wz);
    let top = -1;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (px + wx <= b.x0 || px - wx >= b.x1 || pz + wz <= b.z0 || pz - wz >= b.z1) continue;
      if (b.y1 > yLo && b.y0 < yHi && b.y1 > top) top = b.y1;
    }
    return top;
  }
  P.colTop = colTop;
  P.LEDGE_CAP = 4.9;   // no ledge top at or above this height (perimeter walls 6 m, building 7 m, warehouse 5 m)
  P.LEDGE_MIN = 0.55;  // lower than this is a step, P.move handles it
  // What is in front of a body at feet (x, y, z) facing (dirX, dirZ)? Returns null, or
  // { top, thick, dist, dx, dz, beyond }: top = height of the obstacle's top surface (absolute y, at most y + maxH),
  // thick = its depth along the (face-aligned) direction dx/dz, dist = distance from the centre to the face,
  // beyond = height of the surface just past it (0 = ground), rises = a taller obstacle ends the ledge.
  P.ledgeAt = function (x, y, z, dirX, dirZ, maxH, r) {
    r = r || 0.35;
    const dl = Math.hypot(dirX, dirZ); if (dl < 1e-6) return null;
    let dx = dirX / dl, dz = dirZ / dl;
    const reach = r + 0.75;
    // 1. the face: horizontal rays at a few body heights
    let face = null;
    for (const hy of [0.62, 0.95, 1.35, 1.8, 2.3, 2.65]) {
      if (hy > maxH + 0.05) break;
      const h = P.raycast(x, y + hy, z, dx, 0, dz, reach);
      if (h && h.box && h.ny === 0 && (!face || h.t < face.t - 0.01)) face = { t: h.t, nx: h.nx, nz: h.nz, mat: h.mat };
    }
    if (!face) return null;
    // go straight at the face (boxes are axis aligned) if we are roughly facing it
    const ux = -face.nx, uz = -face.nz, cos = dx * ux + dz * uz;
    if (cos < 0.5) return null;
    dx = ux; dz = uz;
    const dist = face.t * cos;
    const yLo = y + 0.05, yHi = y + maxH + 0.3;
    // thin along the direction, a hand's width across it
    const wx = Math.abs(dx) > 0.5 ? 0.02 : 0.15, wz = Math.abs(dx) > 0.5 ? 0.15 : 0.02;
    // 2. top of the obstacle right behind the face
    const top = colTop(x + dx * (dist + 0.05), z + dz * (dist + 0.05), yLo, yHi, wx, wz);
    if (top < y + P.LEDGE_MIN || top > y + maxH || top >= P.LEDGE_CAP) return null;
    // 3. depth: walk along until the column drops back to near our feet
    let s = 0.05, rises = false;
    while (s < 4) {
      const t2 = colTop(x + dx * (dist + s + 0.05), z + dz * (dist + s + 0.05), yLo, yHi, wx, wz);
      if (t2 < y + P.LEDGE_MIN) break;
      if (t2 > top + 0.6) { rises = true; break; } // something taller stands on it: the ledge ends there
      s += 0.05;
    }
    const thick = Math.min(4, s + 0.025);
    // 4. surface beyond (for landing a vault)
    const bx = x + dx * (dist + thick + r + 0.2), bz = z + dz * (dist + thick + r + 0.2);
    const beyond = Math.max(0, colTop(bx, bz, -1, top - 0.2, r * 0.5));
    return { top, thick, dist, dx, dz, beyond, rises, mat: face.mat };
  };

  P.ladderAt = function (x, y, z, r) {
    for (const l of P.ladders) {
      if (x + r > l.x0 && x - r < l.x1 && z + r > l.z0 && z - r < l.z1 && y < l.y1 && y >= l.y0 - 0.1) return l;
    }
    return null;
  };

  // ---------- hitboxes ----------
  // returns { t, zone: 'head'|'upper'|'lower' } or null. actor: pos (feet), height
  // a.lean (-1..1, + = right) moves the head and upper body sideways (relative to a.yaw), like the camera does
  const LEAN_HEAD = 0.35, LEAN_BODY = 0.18;
  P.rayActor = function (ox, oy, oz, dx, dy, dz, a, maxT) {
    const p = a.pos, h = a.height;
    const ln = a.lean ? Math.max(-1, Math.min(1, a.lean)) : 0;
    const rx = ln ? Math.cos(a.yaw || 0) * ln : 0, rz = ln ? -Math.sin(a.yaw || 0) * ln : 0;
    // head sphere
    const hx = p.x + rx * LEAN_HEAD, hy = p.y + h - 0.17 - Math.abs(ln) * 0.06, hz = p.z + rz * LEAN_HEAD, hr = 0.2;
    const lx = ox - hx, ly = oy - hy, lz = oz - hz;
    const bq = lx * dx + ly * dy + lz * dz, cq = lx * lx + ly * ly + lz * lz - hr * hr;
    const disc = bq * bq - cq;
    let best = -1, zone = null;
    if (disc >= 0) { const t = -bq - Math.sqrt(disc); if (t > 0 && t < maxT) { best = t; zone = 'head'; } }
    // torso + legs box (split at the hips when leaning: the upper half shifts with the lean)
    const w = 0.3;
    if (!ln) {
      const box = { x0: p.x - w, x1: p.x + w, y0: p.y, y1: p.y + h - 0.34, z0: p.z - w, z1: p.z + w };
      const t = rayBox(ox, oy, oz, dx, dy, dz, box, maxT);
      if (t >= 0 && (best < 0 || t < best)) {
        best = t; const yy = oy + dy * t - p.y;
        zone = yy > h * 0.52 ? 'upper' : 'lower';
      }
    } else {
      const hip = p.y + h * 0.52, ux = rx * LEAN_BODY, uz = rz * LEAN_BODY;
      const lo = { x0: p.x - w, x1: p.x + w, y0: p.y, y1: hip, z0: p.z - w, z1: p.z + w };
      const up = { x0: p.x + ux - w, x1: p.x + ux + w, y0: hip, y1: p.y + h - 0.34, z0: p.z + uz - w, z1: p.z + uz + w };
      let t = rayBox(ox, oy, oz, dx, dy, dz, lo, maxT);
      if (t >= 0 && (best < 0 || t < best)) { best = t; zone = 'lower'; }
      t = rayBox(ox, oy, oz, dx, dy, dz, up, maxT);
      if (t >= 0 && (best < 0 || t < best)) { best = t; zone = 'upper'; }
    }
    return best < 0 ? null : { t: best, zone };
  };
})();
