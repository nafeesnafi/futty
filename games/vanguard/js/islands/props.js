// Islands physics (task 5b): ragdolls, props, explosions, splashes and wind.
//
// Pure part (also runs in node, see test/islands-props.test.js):
//   VG.IslandPhys.Rag: points/links of the soldier ragdoll, ragNew(points, vel), ragStand(x, y, z, yaw),
//     ragStep(rd, dt, env), ragPush(rd, x, y, z, vx, vy, vz, radius)
//     env = {ground(x, z, y) -> height, boxes(x0, z0, x1, z1) -> [{x0..z1}], water?(x, z) -> surface y | null}
//   VG.IslandPhys.TYPES (barrel, drum, lpg, crate, jerrycan), falloff(d, R), makeSim(env) -> sim
//     sim.add(type, x, y, z, yaw), sim.hit(prop, dmg, dx, dy, dz, src), sim.explode(x, y, z, ex, src),
//     sim.queueBoom(x, y, z, ex, delay, src), sim.step(dt); hooks sim.onBoom / onBreak / onSplash / onSettle
// Runtime (browser, Islands hook "physics"):
//   VG.IslandPhys.ragdoll(actorOrPose, impulse) -> ragdoll handle (hides an actor's model, max 8 at once)
//   VG.IslandPhys.explode(x, y, z, opts) -> area damage to the player, actors, dummies, props and vehicles
//   VG.IslandPhys.splash(x, y, z, size), .wind {x, z, speed, dir}, .props (the sim's list), .dummies
//   Firing range of soldier dummies at the army base; barrels, drums, LPG tanks, crates and jerrycans at the
//   port, the village and the base; vehicle smoke, fire and burnt-out shells; splashes; palms swaying in wind.
(function (root) {
  const VG = root.VG = root.VG || {};
  const I = VG.Islands = VG.Islands || {};
  I.hooks = I.hooks || [];
  const Phys = VG.IslandPhys = VG.IslandPhys || {};
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const fin = (v) => typeof v === 'number' && isFinite(v);

  // =====================================================================================================
  // ragdoll: Verlet points + distance links, matching the soldier's skeleton (bots.js BONES, bind pose)
  // =====================================================================================================
  // bone bind positions (model space, bots.js BONES)
  const BONE_BIND = [
    [0, 0.95, 0], [0, 1.07, 0], [0, 1.27, 0], [0, 1.49, 0], [0, 1.58, 0],
    [-0.18, 1.44, 0], [-0.18, 1.14, 0], [-0.18, 0.87, 0], [0.18, 1.44, 0], [0.18, 1.14, 0], [0.18, 0.87, 0],
    [-0.1, 0.92, 0], [-0.1, 0.48, 0], [-0.1, 0.08, 0], [0.1, 0.92, 0], [0.1, 0.48, 0], [0.1, 0.08, 0],
  ];
  // points: name, bone, bind x, y, z (model space; the soldier faces -z), radius
  const RP = [
    ['head', 4, 0, 1.7, 0, 0.12], ['neck', 3, 0, 1.49, 0, 0.07], ['chest', 2, 0, 1.27, 0, 0.13], ['pelvis', 0, 0, 0.95, 0, 0.12],
    ['belly', 1, 0, 1.12, -0.1, 0.1],
    ['shL', 5, -0.18, 1.44, 0, 0.07], ['elL', 6, -0.18, 1.14, 0, 0.06], ['haL', 7, -0.18, 0.84, 0, 0.05],
    ['shR', 8, 0.18, 1.44, 0, 0.07], ['elR', 9, 0.18, 1.14, 0, 0.06], ['haR', 10, 0.18, 0.84, 0, 0.05],
    ['hipL', 11, -0.1, 0.92, 0, 0.09], ['knL', 12, -0.1, 0.48, 0, 0.07], ['ftL', 13, -0.1, 0.08, 0, 0.06],
    ['hipR', 14, 0.1, 0.92, 0, 0.09], ['knR', 15, 0.1, 0.48, 0, 0.07], ['ftR', 16, 0.1, 0.08, 0, 0.06],
  ];
  const NP = RP.length;
  const PI = {}; RP.forEach((p, i) => { PI[p[0]] = i; });
  const bindDist = (a, b) => Math.hypot(RP[a][2] - RP[b][2], RP[a][3] - RP[b][3], RP[a][4] - RP[b][4]);
  // links: [a, b, stiffness 0..1, kind (0 exact length, 1 at least), factor, length]
  const LINKS = [];
  function rigid(ids) { for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) LINKS.push([ids[i], ids[j], 1, 0, 1]); }
  rigid([PI.neck, PI.chest, PI.belly, PI.shL, PI.shR]);        // rib cage
  rigid([PI.pelvis, PI.belly, PI.hipL, PI.hipR]);              // pelvis (shares the belly point: a ball joint)
  const BONE_LINKS = [['shL', 'elL'], ['elL', 'haL'], ['shR', 'elR'], ['elR', 'haR'], ['hipL', 'knL'], ['knL', 'ftL'], ['hipR', 'knR'], ['knR', 'ftR'], ['neck', 'head']];
  for (const [a, b] of BONE_LINKS) LINKS.push([PI[a], PI[b], 1, 0, 1]);
  LINKS.push([PI.head, PI.chest, 0.5, 0, 1]);                  // the head stays roughly on the neck
  LINKS.push([PI.chest, PI.pelvis, 0.35, 0, 1]);               // a spine that bends a little
  LINKS.push([PI.shL, PI.hipL, 0.25, 0, 1], [PI.shR, PI.hipR, 0.25, 0, 1]); // and twists a little
  LINKS.push([PI.neck, PI.pelvis, 1, 1, 0.92]);                // can't fold in half
  LINKS.push([PI.head, PI.shL, 1, 1, 0.8], [PI.head, PI.shR, 1, 1, 0.8]);
  LINKS.push([PI.shL, PI.haL, 1, 1, 0.3], [PI.shR, PI.haR, 1, 1, 0.3]); // elbows fold, not fully
  LINKS.push([PI.hipL, PI.ftL, 1, 1, 0.45], [PI.hipR, PI.ftR, 1, 1, 0.45]); // knees too
  LINKS.push([PI.knL, PI.knR, 1, 1, 0.7], [PI.ftL, PI.ftR, 1, 1, 0.6]);    // legs don't merge
  LINKS.push([PI.haL, PI.chest, 1, 1, 0.45], [PI.haR, PI.chest, 1, 1, 0.45]); // hands stay outside the chest
  for (const l of LINKS) l.push(bindDist(l[0], l[1]) * (l[3] ? l[4] : 1));
  // limb links (for tests): index pairs whose length must hold
  const LIMBS = BONE_LINKS.map(([a, b]) => [PI[a], PI[b], bindDist(PI[a], PI[b])]);

  const GRAV = 14;
  // standing pose at feet (x, y, z), facing yaw (forward = (-sin yaw, -cos yaw)) -> Float64Array NP*3
  function ragStand(x, y, z, yaw, out) {
    const o = out || new Float64Array(NP * 3), c = Math.cos(yaw || 0), s = Math.sin(yaw || 0);
    for (let i = 0; i < NP; i++) {
      const px = RP[i][2], py = RP[i][3], pz = RP[i][4];
      o[i * 3] = x + px * c + pz * s; o[i * 3 + 1] = y + py; o[i * 3 + 2] = z - px * s + pz * c;
    }
    return o;
  }
  // a ragdoll from world points; vel: [vx, vy, vz] for every point or a Float64Array NP*3 (m/s)
  function ragNew(pts, vel) {
    const rd = { p: new Float64Array(NP * 3), o: new Float64Array(NP * 3), g: new Float64Array(NP), c: new Uint8Array(NP), sleep: false, still: 0, t: 0, h: 1 / 90, acc: 0, boxes: [] };
    for (let i = 0; i < NP * 3; i++) rd.p[i] = pts[i];
    ragSetVel(rd, vel);
    return rd;
  }
  function ragSetVel(rd, vel) {
    const h = rd.h;
    for (let i = 0; i < NP; i++) for (let k = 0; k < 3; k++) {
      const v = vel ? (vel.length === 3 ? vel[k] : vel[i * 3 + k]) : 0;
      rd.o[i * 3 + k] = rd.p[i * 3 + k] - (fin(v) ? v : 0) * h;
    }
    rd.sleep = false; rd.still = 0;
  }
  // impulse on the points near (x, y, z) (velocity change in m/s, falling off over radius)
  function ragPush(rd, x, y, z, vx, vy, vz, radius) {
    const h = rd.h, R = radius || 0.6;
    let any = false;
    for (let i = 0; i < NP; i++) {
      const d = Math.hypot(rd.p[i * 3] - x, rd.p[i * 3 + 1] - y, rd.p[i * 3 + 2] - z);
      const k = d >= R ? 0 : 1 - d / R;
      if (k <= 0) continue;
      rd.o[i * 3] -= vx * k * h; rd.o[i * 3 + 1] -= vy * k * h; rd.o[i * 3 + 2] -= vz * k * h;
      any = true;
    }
    if (any) { rd.sleep = false; rd.still = 0; rd.t = Math.min(rd.t, 20); }
    return any;
  }
  // torso forward from the points: up (pelvis -> chest) x right (hipL -> hipR)
  function ragForward(rd, out) {
    const p = rd.p, L = PI.hipL * 3, R = PI.hipR * 3, Pv = PI.pelvis * 3, C = PI.chest * 3;
    const rx = p[R] - p[L], ry = p[R + 1] - p[L + 1], rz = p[R + 2] - p[L + 2];
    const ux = p[C] - p[Pv], uy = p[C + 1] - p[Pv + 1], uz = p[C + 2] - p[Pv + 2];
    const fx = uy * rz - uz * ry, fy = uz * rx - ux * rz, fz = ux * ry - uy * rx;
    const l = Math.hypot(fx, fy, fz) || 1;
    out[0] = fx / l; out[1] = fy / l; out[2] = fz / l;
    return out;
  }
  const fwd = [0, 0, 0];
  // knees bend forward, elbows bend back: push a joint that crossed its hinge line back over it
  function hinge(p, a, j, b, sign) {
    const mx = (p[a * 3] + p[b * 3]) / 2, my = (p[a * 3 + 1] + p[b * 3 + 1]) / 2, mz = (p[a * 3 + 2] + p[b * 3 + 2]) / 2;
    const d = ((p[j * 3] - mx) * fwd[0] + (p[j * 3 + 1] - my) * fwd[1] + (p[j * 3 + 2] - mz) * fwd[2]) * sign;
    if (d < 0) { const c = Math.max(d, -0.06) * sign * 0.7; p[j * 3] -= fwd[0] * c; p[j * 3 + 1] -= fwd[1] * c; p[j * 3 + 2] -= fwd[2] * c; }
  }
  function solveLinks(p) {
    for (let k = 0; k < LINKS.length; k++) {
      const l = LINKS[k], a = l[0] * 3, b = l[1] * 3, len = l[5];
      const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2];
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
      if (l[3] === 1 && d >= len) continue;
      const f = (d - len) / d * 0.5 * l[2];
      p[a] += dx * f; p[a + 1] += dy * f; p[a + 2] += dz * f;
      p[b] -= dx * f; p[b + 1] -= dy * f; p[b + 2] -= dz * f;
    }
  }
  function collide(rd) {
    const p = rd.p, bx = rd.boxes;
    for (let i = 0; i < NP; i++) {
      const r = RP[i][5], i3 = i * 3;
      let x = p[i3], y = p[i3 + 1], z = p[i3 + 2];
      for (let k = 0; k < bx.length; k++) {
        const b = bx[k];
        if (x < b.x0 - r || x > b.x1 + r || z < b.z0 - r || z > b.z1 + r || y < b.y0 - r || y > b.y1 + r) continue;
        // push out through the face the point came in by (its previous position), else the shortest way
        const ox = rd.o[i3], oy = rd.o[i3 + 1], oz = rd.o[i3 + 2];
        if (oy >= b.y1 + r - 1e-3) { y = b.y1 + r; rd.c[i] = 1; continue; }
        if (ox <= b.x0 - r) { x = b.x0 - r; continue; }
        if (ox >= b.x1 + r) { x = b.x1 + r; continue; }
        if (oz <= b.z0 - r) { z = b.z0 - r; continue; }
        if (oz >= b.z1 + r) { z = b.z1 + r; continue; }
        const ex0 = x - (b.x0 - r), ex1 = b.x1 + r - x, ey0 = y - (b.y0 - r), ey1 = b.y1 + r - y, ez0 = z - (b.z0 - r), ez1 = b.z1 + r - z;
        const m = Math.min(ex0, ex1, ey0, ey1, ez0, ez1);
        if (m === ey1) { y = b.y1 + r; rd.c[i] = 1; } else if (m === ex0) x -= ex0; else if (m === ex1) x += ex1;
        else if (m === ez0) z -= ez0; else if (m === ez1) z += ez1; else y -= ey0;
      }
      const g = rd.g[i] + r;
      if (y < g) { y = g; rd.c[i] = 1; }
      if (rd.c[i] && rd.o[i3 + 1] < y) rd.o[i3 + 1] = y; // landing is inelastic (no Verlet bounce)
      p[i3] = x; p[i3 + 1] = y; p[i3 + 2] = z;
    }
  }
  // one frame; env.ground(x, z, y), env.boxes(x0, z0, x1, z1) (called once per frame), env.water(x, z) optional
  function ragStep(rd, dt, env) {
    if (rd.sleep || !(dt > 0)) return;
    dt = Math.min(dt, 0.05);
    rd.t += dt;
    const p = rd.p, o = rd.o, h = rd.h;
    // boxes near the body, once per frame (copied: P.query reuses its array)
    rd.boxes.length = 0;
    if (env.boxes) {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (let i = 0; i < NP; i++) { const x = p[i * 3], z = p[i * 3 + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
      const list = env.boxes(x0 - 1, z0 - 1, x1 + 1, z1 + 1) || [];
      for (let i = 0; i < list.length; i++) if (!list[i].dead && !list[i].noRag) rd.boxes.push(list[i]);
    }
    rd.acc += dt;
    let moved = 0, n = 0;
    while (rd.acc >= h && n < 6) {
      rd.acc -= h; n++;
      for (let i = 0; i < NP; i++) {
        const i3 = i * 3;
        rd.g[i] = env.ground(p[i3], p[i3 + 2], p[i3 + 1]);
        const wy = env.water ? env.water(p[i3], p[i3 + 2]) : null;
        const wet = wy !== null && wy !== undefined && p[i3 + 1] < wy;
        const damp = wet ? 0.95 : 0.995, acc = wet ? GRAV * 0.12 : -GRAV; // bodies float just under the surface
        for (let k = 0; k < 3; k++) {
          const v = (p[i3 + k] - o[i3 + k]) * damp;
          o[i3 + k] = p[i3 + k];
          p[i3 + k] += v + (k === 1 ? acc * h * h : 0);
        }
        rd.c[i] = 0;
      }
      for (let it = 0; it < 12; it++) {
        solveLinks(p);
        if (it % 2 === 1 && it < 7) { // hinges first, plain links last (they are not length-preserving)
          ragForward(rd, fwd);
          hinge(p, PI.hipL, PI.knL, PI.ftL, 1); hinge(p, PI.hipR, PI.knR, PI.ftR, 1);
          hinge(p, PI.shL, PI.elL, PI.haL, -1); hinge(p, PI.shR, PI.elR, PI.haR, -1);
        }
        collide(rd);
      }
      // friction on the ground: slide less
      for (let i = 0; i < NP; i++) {
        const i3 = i * 3;
        if (rd.c[i]) { o[i3] += (p[i3] - o[i3]) * 0.35; o[i3 + 2] += (p[i3 + 2] - o[i3 + 2]) * 0.35; }
        const dm = Math.abs(p[i3] - o[i3]) + Math.abs(p[i3 + 1] - o[i3 + 1]) + Math.abs(p[i3 + 2] - o[i3 + 2]);
        if (dm > moved) moved = dm;
        if (!fin(p[i3]) || !fin(p[i3 + 1]) || !fin(p[i3 + 2])) rd.bad = true;
      }
    }
    if (rd.bad) { // never let NaN reach the renderer: stop where it was last finite
      for (let i = 0; i < NP * 3; i++) if (!fin(p[i])) p[i] = fin(o[i]) ? o[i] : 0;
      for (let i = 0; i < NP * 3; i++) o[i] = p[i];
      rd.bad = false; rd.sleep = true; return;
    }
    // asleep after half a second of (almost) no movement
    if (n) { if (moved < 0.0025) rd.still += dt; else rd.still = 0; }
    if (rd.still > 0.5 || rd.t > 30) rd.sleep = true;
  }
  Phys.Rag = { RP, PI, NP, LINKS, LIMBS, BONE_BIND, ragNew, ragStand, ragStep, ragPush, ragSetVel, ragForward, GRAV };

  // =====================================================================================================
  // props: rigid bodies (box or cylinder) with sampled contacts, buoyancy, sleep; damage and explosions
  // =====================================================================================================
  // hx/hy/hz: half extents (cylinders: r = hx = hz); mass: relative; ex: explosion when destroyed
  const TYPES = {
    barrel: { asset: 'Barrel_01', shape: 'cyl', hx: 0.28, hy: 0.44, hz: 0.28, mass: 1, hp: 45, mat: 'metal', color: 0x2c4c78, float: true,
      ex: { radius: 8, power: 15, dmg: 120, fire: 1 } },
    drum: { asset: 'barrel_03', shape: 'cyl', hx: 0.32, hy: 0.465, hz: 0.32, mass: 1.1, hp: 50, mat: 'metal', color: 0x8c2a1a, float: true,
      ex: { radius: 8, power: 15, dmg: 120, fire: 1 } },
    lpg: { asset: 'small_lpg_tank', shape: 'cyl', hx: 0.205, hy: 0.32, hz: 0.205, mass: 0.6, hp: 28, mat: 'metal', color: 0xd8d4c8, float: true,
      ex: { radius: 10, power: 20, dmg: 150, fire: 1.3 } },
    crate: { asset: 'wooden_crate_02', shape: 'box', hx: 0.265, hy: 0.232, hz: 0.583, mass: 0.8, hp: 35, mat: 'wood', color: 0x8a6a40, float: true, breaks: true },
    jerrycan: { asset: 'metal_jerrycan', shape: 'box', hx: 0.175, hy: 0.228, hz: 0.086, mass: 0.3, hp: 14, mat: 'metal', color: 0x5d6b34, float: true,
      ex: { radius: 4, power: 8, dmg: 55, fire: 0.6, small: true } },
  };
  for (const k in TYPES) {
    const t = TYPES[k];
    t.id = k;
    // contact samples in body space: boxes use their 8 corners, cylinders two rings of 8 (so they roll)
    const pts = [];
    if (t.shape === 'cyl') for (const sy of [-1, 1]) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; pts.push([Math.cos(a) * t.hx, sy * t.hy, Math.sin(a) * t.hz]); }
    else for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) pts.push([sx * t.hx, sy * t.hy, sz * t.hz]);
    t.pts = pts;
    t.inertia = t.mass * (t.hx * t.hx + t.hy * t.hy + t.hz * t.hz) * 0.35;
    t.rad = Math.hypot(t.hx, t.hy, t.hz);
  }
  // quaternion helpers ([x, y, z, w])
  function qrot(q, x, y, z, out) {
    const qx = q[0], qy = q[1], qz = q[2], qw = q[3];
    const ix = qw * x + qy * z - qz * y, iy = qw * y + qz * x - qx * z, iz = qw * z + qx * y - qy * x, iw = -qx * x - qy * y - qz * z;
    out[0] = ix * qw + iw * -qx + iy * -qz - iz * -qy;
    out[1] = iy * qw + iw * -qy + iz * -qx - ix * -qz;
    out[2] = iz * qw + iw * -qz + ix * -qy - iy * -qx;
    return out;
  }
  function qint(q, wx, wy, wz, h) { // q += 0.5 h (w, 0) q
    const x = q[0], y = q[1], z = q[2], w = q[3], k = 0.5 * h;
    q[0] += k * (wx * w + wy * z - wz * y); q[1] += k * (wy * w + wz * x - wx * z);
    q[2] += k * (wz * w + wx * y - wy * x); q[3] += k * (-wx * x - wy * y - wz * z);
    const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
    q[0] /= l; q[1] /= l; q[2] /= l; q[3] /= l;
  }
  const qYaw = (yaw) => [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];
  // blast strength at distance d of radius R: 1 at the centre, 0 at the edge and beyond
  function falloff(d, R) { if (!(d < R)) return 0; const k = 1 - Math.max(0, d) / R; return k * k; }

  const tv = [0, 0, 0], cpos = [];
  for (let i = 0; i < 16; i++) cpos.push([0, 0, 0, 0]); // contact: rx, ry, rz, pen
  // one rigid body step; env: floor(x, z, y, self) -> support height, water(x, z) -> surface y | null,
  // boxes(x0, z0, x1, z1) for side pushes. Returns true while awake.
  function propStep(pr, dt, env) {
    if (pr.sleep || pr.dead) return false;
    const t = pr.def, m = t.mass, I = t.inertia;
    const sub = Math.max(1, Math.ceil(dt / (1 / 120)));
    const h = Math.min(dt, 0.05) / sub;
    let touching = false;
    for (let s = 0; s < sub; s++) {
      // water: buoyancy towards floating half-sunk, heavy drag
      const wy = env.water ? env.water(pr.x, pr.z) : null;
      let wet = false;
      if (wy !== null && wy !== undefined && pr.y < wy + t.hy * 0.3) {
        wet = true;
        if (!pr.wet) { pr.wet = true; if (pr.onSplash) pr.onSplash(pr); }
        if (t.float) pr.vy += ((wy - t.hy * 0.25) - pr.y) * 30 * h + GRAV * h * 0.9;
        const dr = Math.exp(-2.2 * h);
        pr.vx *= dr; pr.vy *= Math.exp(-4 * h); pr.vz *= dr; pr.wx *= dr; pr.wy *= dr; pr.wz *= dr;
      } else pr.wet = false;
      pr.vy -= GRAV * h;
      pr.x += pr.vx * h; pr.y += pr.vy * h; pr.z += pr.vz * h;
      qint(pr.q, pr.wx, pr.wy, pr.wz, h);
      // side pushes out of solid boxes (walls, cars): the centre as a sphere
      if (env.boxes) {
        const r = Math.min(t.hx, t.hy, t.hz) + 0.05;
        const list = env.boxes(pr.x - r, pr.z - r, pr.x + r, pr.z + r) || [];
        for (let i = 0; i < list.length; i++) {
          const b = list[i];
          if (b.dead || b.prop === pr || pr.y - t.hy * 0.3 > b.y1 || pr.y + r < b.y0) continue;
          if (pr.x < b.x0 - r || pr.x > b.x1 + r || pr.z < b.z0 - r || pr.z > b.z1 + r) continue;
          const ex0 = pr.x - (b.x0 - r), ex1 = b.x1 + r - pr.x, ez0 = pr.z - (b.z0 - r), ez1 = b.z1 + r - pr.z;
          const mm = Math.min(ex0, ex1, ez0, ez1);
          if (b.y1 - pr.y < t.hy && b.y1 - pr.y < mm) continue; // low enough to stand on: the floor handles it
          if (mm === ex0) { pr.x -= ex0; if (pr.vx > 0) pr.vx *= -0.3; } else if (mm === ex1) { pr.x += ex1; if (pr.vx < 0) pr.vx *= -0.3; }
          else if (mm === ez0) { pr.z -= ez0; if (pr.vz > 0) pr.vz *= -0.3; } else { pr.z += ez1; if (pr.vz < 0) pr.vz *= -0.3; }
        }
      }
      // contacts: body samples below the support surface
      let nc = 0, maxPen = 0;
      for (let i = 0; i < t.pts.length; i++) {
        const lp = t.pts[i];
        qrot(pr.q, lp[0], lp[1], lp[2], tv);
        const wx = pr.x + tv[0], wyy = pr.y + tv[1], wz = pr.z + tv[2];
        const f = env.floor(wx, wz, wyy + 0.3, pr);
        const pen = f - wyy;
        if (pen > 0 && nc < 16) { const c = cpos[nc++]; c[0] = tv[0]; c[1] = tv[1]; c[2] = tv[2]; c[3] = pen; if (pen > maxPen) maxPen = pen; }
      }
      if (nc) {
        touching = true;
        pr.y += maxPen;
        const e = 0.18, mu = 0.55;
        for (let it = 0; it < 2; it++) for (let i = 0; i < nc; i++) {
          const c = cpos[i], rx = c[0], ry = c[1], rz = c[2];
          // contact point velocity v + w x r
          const vx = pr.vx + pr.wy * rz - pr.wz * ry, vy = pr.vy + pr.wz * rx - pr.wx * rz, vz = pr.vz + pr.wx * ry - pr.wy * rx;
          if (vy >= 0) continue;
          // r x n with n = up: (-rz, 0, rx)
          const kn = 1 / m + (rz * rz + rx * rx) / I;
          const j = -(1 + (it === 0 ? e : 0)) * vy / kn / (it === 0 ? Math.max(1, nc * 0.5) : nc);
          pr.vy += j / m; pr.wx += (-rz * j) / I; pr.wz += (rx * j) / I;
          // friction against the sliding direction
          const ts = Math.hypot(vx, vz);
          if (ts > 1e-4) {
            const tx = vx / ts, tz = vz / ts;
            // r x t
            const ax = ry * tz, ay = rz * tx - rx * tz, az = -ry * tx;
            const kt = 1 / m + (ax * ax + ay * ay + az * az) / I;
            const jt = Math.min(ts / kt / nc, mu * j);
            pr.vx -= tx * jt / m; pr.vz -= tz * jt / m;
            pr.wx -= ax * jt / I; pr.wy -= ay * jt / I; pr.wz -= az * jt / I;
          }
        }
        // resting contact drains spin (rolling resistance) so bodies come to rest
        const ad = Math.exp(-(t.shape === 'cyl' ? 1.2 : 3) * h);
        pr.wx *= ad; pr.wy *= Math.exp(-4 * h); pr.wz *= ad;
        const ld = Math.exp(-1.5 * h); pr.vx *= ld; pr.vz *= ld;
      }
      const sp = Math.hypot(pr.vx, pr.vy, pr.vz);
      if (sp > 45) { pr.vx *= 45 / sp; pr.vy *= 45 / sp; pr.vz *= 45 / sp; }
      const ws = Math.hypot(pr.wx, pr.wy, pr.wz);
      if (ws > 30) { pr.wx *= 30 / ws; pr.wy *= 30 / ws; pr.wz *= 30 / ws; }
      if (wet) touching = true;
    }
    if (!fin(pr.x) || !fin(pr.y) || !fin(pr.z) || !fin(pr.q[3])) { // safety: back home, asleep
      pr.x = pr.hx0; pr.y = pr.hy0; pr.z = pr.hz0; pr.q = qYaw(pr.yaw0); pr.vx = pr.vy = pr.vz = pr.wx = pr.wy = pr.wz = 0;
      pr.sleep = true; return false;
    }
    const v = Math.hypot(pr.vx, pr.vy, pr.vz), w = Math.hypot(pr.wx, pr.wy, pr.wz);
    if (touching && v < 0.18 && w < 0.35) pr.restT += dt; else pr.restT = 0;
    pr.age += dt;
    if (pr.restT > 0.4 || pr.age > 25) {
      pr.sleep = true; pr.vx = pr.vy = pr.vz = pr.wx = pr.wy = pr.wz = 0;
      return false;
    }
    return true;
  }
  // world AABB of a body (for its collision box)
  function propAABB(pr, out) {
    const t = pr.def;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      qrot(pr.q, sx * t.hx, sy * t.hy, sz * t.hz, tv);
      const x = pr.x + tv[0], y = pr.y + tv[1], z = pr.z + tv[2];
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    out.x0 = x0; out.x1 = x1; out.y0 = y0; out.y1 = y1; out.z0 = z0; out.z1 = z1;
    return out;
  }
  function wake(pr) { if (!pr.dead) { pr.sleep = false; pr.restT = 0; pr.age = 0; } }

  // the simulation: props, damage, explosions and chain reactions (no graphics)
  function makeSim(env, seed) {
    let s = (seed || 12345) >>> 0;
    const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const sim = {
      props: [], queue: [], time: 0, env, rnd, booms: 0,
      onBoom: null, onBreak: null, onSplash: null, onWake: null, onSettle: null,
      add(type, x, y, z, yaw) {
        const def = TYPES[type];
        if (!def) return null;
        const pr = { def, type, id: sim.props.length, x, y: y + def.hy, z, q: qYaw(yaw || 0), vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0,
          hp: def.hp, dead: false, armed: false, sleep: true, restT: 0, age: 0, wet: false, hx0: x, hy0: y + def.hy, hz0: z, yaw0: yaw || 0 };
        pr.onSplash = (p) => { if (sim.onSplash) sim.onSplash(p); };
        sim.props.push(pr);
        return pr;
      },
      // a hit: damage plus a velocity kick (dx, dy, dz in m/s at mass 1) with some spin
      hit(pr, dmg, dx, dy, dz, src) {
        if (!pr || pr.dead) return;
        const m = pr.def.mass;
        pr.vx += (dx || 0) / m; pr.vy += (dy || 0) / m; pr.vz += (dz || 0) / m;
        const sp = Math.hypot(dx || 0, dy || 0, dz || 0) / m;
        if (sp > 0.05) { pr.wx += (rnd() - 0.5) * sp * 3; pr.wy += (rnd() - 0.5) * sp * 2; pr.wz += (rnd() - 0.5) * sp * 3; }
        const was = pr.sleep;
        wake(pr);
        if (was && sim.onWake) sim.onWake(pr);
        pr.hp -= dmg || 0;
        const fuse = pr.fuse !== undefined ? pr.fuse : 0.06;
        pr.fuse = undefined;
        if (pr.hp > 0) return;
        if (pr.def.ex) {
          if (!pr.armed) { pr.armed = true; sim.queue.push({ t: sim.time + fuse, prop: pr, src }); }
        } else if (pr.def.breaks) {
          pr.dead = true; pr.deadAt = sim.time;
          if (sim.onBreak) sim.onBreak(pr, src);
        }
      },
      queueBoom(x, y, z, ex, delay, src) { sim.queue.push({ t: sim.time + (delay || 0), x, y, z, ex, src }); },
      // area effect on every prop; the runtime's onBoom handles everything else (actors, vehicles, FX)
      explode(x, y, z, ex, src, self) {
        sim.booms++;
        if (sim.onBoom) sim.onBoom(x, y, z, ex, src);
        const R = ex.radius;
        for (const pr of sim.props) {
          if (pr.dead || pr === self) continue;
          const dx = pr.x - x, dy = pr.y - y, dz = pr.z - z, d = Math.hypot(dx, dy, dz);
          const k = falloff(d, R * 1.2);
          if (k <= 0) continue;
          const l = d || 1, up = 0.55 + rnd() * 0.3;
          // velocity (m/s) the blast gives: heavy things fly less far; times mass because hit() divides by it
          const kick = Math.min(13, ex.power * k * 0.7) / Math.sqrt(pr.def.mass) * pr.def.mass;
          // explosives nearby go off a moment later (closer = sooner): chain reactions
          if (pr.def.ex && !pr.armed) pr.fuse = 0.12 + 0.3 * (d / R) + rnd() * 0.12;
          // crates only shatter right next to a blast; further out they are thrown
          sim.hit(pr, pr.def.breaks ? (k > 0.6 ? ex.dmg : 0) : ex.dmg * k, dx / l * kick, (dy / l + up) * kick, dz / l * kick, src);
          pr.wx += (rnd() - 0.5) * 8 * k; pr.wz += (rnd() - 0.5) * 8 * k;
        }
      },
      step(dt) {
        sim.time += dt;
        // due explosions (an explosion may queue more: handled on a later step)
        if (sim.queue.length) {
          const due = [];
          for (let i = sim.queue.length - 1; i >= 0; i--) if (sim.queue[i].t <= sim.time) due.push(sim.queue.splice(i, 1)[0]);
          due.sort((a, b) => a.t - b.t);
          for (const q of due) {
            if (q.prop) {
              const pr = q.prop;
              if (pr.dead) continue;
              pr.dead = true; pr.deadAt = sim.time;
              sim.explode(pr.x, pr.y, pr.z, pr.def.ex, q.src, pr);
            } else sim.explode(q.x, q.y, q.z, q.ex, q.src, null);
          }
        }
        let awake = 0;
        for (const pr of sim.props) {
          if (pr.sleep || pr.dead) continue;
          awake++;
          if (!propStep(pr, dt, env) && sim.onSettle) sim.onSettle(pr);
        }
        // awake bodies shove each other (as discs)
        if (awake) for (const a of sim.props) {
          if (a.sleep || a.dead) continue;
          for (const b of sim.props) {
            if (b === a || b.dead) continue;
            const dx = b.x - a.x, dz = b.z - a.z, dy = b.y - a.y, rr = (Math.min(a.def.hx, a.def.hz) + Math.min(b.def.hx, b.def.hz)) * 1.05;
            if (Math.abs(dx) > rr || Math.abs(dz) > rr || Math.abs(dy) > a.def.hy + b.def.hy) continue;
            const d = Math.hypot(dx, dz);
            if (d >= rr || d < 1e-5) continue;
            const nx = dx / d, nz = dz / d, push = (rr - d) * 0.5;
            const rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
            if (b.sleep) {
              if (rel > 1.5) { wake(b); if (sim.onWake) sim.onWake(b); } else { a.x -= nx * push * 2; a.z -= nz * push * 2; continue; }
            }
            a.x -= nx * push; a.z -= nz * push; b.x += nx * push; b.z += nz * push;
            if (rel > 0) {
              const ma = a.def.mass, mb = b.def.mass, j = rel * 1.3 / (1 / ma + 1 / mb);
              a.vx -= nx * j / ma; a.vz -= nz * j / ma; b.vx += nx * j / mb; b.vz += nz * j / mb;
            }
          }
        }
        return awake;
      },
      awake() { let n = 0; for (const p of sim.props) if (!p.sleep && !p.dead) n++; return n; },
    };
    return sim;
  }
  // a floor function for props from a ground function and boxes (box tops at or below the body count)
  function floorWith(ground, boxes) {
    return function (x, z, y, self) {
      let f = ground(x, z, y);
      if (boxes) {
        const list = boxes(x - 0.01, z - 0.01, x + 0.01, z + 0.01) || [];
        for (let i = 0; i < list.length; i++) {
          const b = list[i];
          if (b.dead || (self && b.prop === self) || x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) continue;
          if (b.y1 <= y + 0.05 && b.y1 > f) f = b.y1;
        }
      }
      return f;
    };
  }
  Object.assign(Phys, { TYPES, falloff, makeSim, propStep, propAABB, qrot, qYaw, wake, floorWith, clamp });

  if (typeof root.THREE === 'undefined' || !root.document) return; // node: physics only
  // =====================================================================================================
  // runtime (browser)
  // =====================================================================================================
  const THREE = root.THREE;
  const RAG_MAX = 8, DUMMIES = 5;
  const EXPLOSION = { id: 'explosion', name: 'Explosion', icon: '✹' };
  const BONE_PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 2, 8, 9, 0, 11, 12, 0, 14, 15];
  let W = null;
  const v3 = new THREE.Vector3(), m4 = new THREE.Matrix4(), m4b = new THREE.Matrix4();
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), IDENT = new THREE.Matrix4();
  const rnd = (a, b) => a + Math.random() * (b - a);
  Phys.wind = { x: 0, z: 0, speed: 0, dir: 0, strength: 0, gust: 0 };
  Phys.autoRagdoll = true;
  Phys.active = false;

  // ---------- environment adapters ----------
  const seaY = (x, z) => (W && W.world.sea && W.world.sea.heightAt ? W.world.sea.heightAt(x, z) : I.SEA);
  const waterAt = (x, z) => (I.heightAt(x, z) < -0.3 && I.deckAt(x, z) === null ? seaY(x, z) : null);
  const boxesAt = (x0, z0, x1, z1) => (VG.Phys ? VG.Phys.query(x0, z0, x1, z1) : []);
  const ragEnv = { ground: (x, z, y) => I.groundAt(x, z, y), boxes: boxesAt, water: waterAt };
  const propEnv = { floor: Phys.floorWith((x, z, y) => I.groundAt(x, z, y), boxesAt), water: waterAt, boxes: boxesAt };

  // ---------- particles: three pooled point clouds (spray, smoke, fire), one draw each ----------
  let puffTexC = null;
  function puffTex() {
    if (puffTexC) return puffTexC;
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    for (let i = 0; i < 7; i++) { // a lumpy cloud: a few soft blobs
      const a = i / 7 * 6.283, r = i ? 11 : 0, x = 32 + Math.cos(a) * r, y = 32 + Math.sin(a) * r, s = i ? 14 : 22;
      const gr = g.createRadialGradient(x, y, 0, x, y, s);
      gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    }
    puffTexC = new THREE.CanvasTexture(c);
    return puffTexC;
  }
  let dropTexC = null;
  function dropTex() { // spray droplets: a crisp bright disc with a soft rim
    if (dropTexC) return dropTexC;
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
    dropTexC = new THREE.CanvasTexture(c);
    return dropTexC;
  }
  const PVS = [
    'attribute float size; attribute vec4 pcol; varying vec4 vCol; uniform float uScale;',
    '#include <common>', '#include <fog_pars_vertex>',
    'void main() {', '  vCol = pcol;', '  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);',
    '  gl_PointSize = size * uScale / max(0.2, -mvPosition.z);', '  gl_Position = projectionMatrix * mvPosition;',
    '  #include <fog_vertex>', '}'].join('\n');
  const PFS = [
    'uniform sampler2D map; varying vec4 vCol;', '#include <common>', '#include <fog_pars_fragment>',
    'void main() {', '  float a = texture2D(map, gl_PointCoord).a * vCol.a;', '  if (a < 0.003) discard;',
    '  gl_FragColor = vec4(vCol.rgb, a);', '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>', '  #include <fog_fragment>', '}'].join('\n');
  function makeParts(scene, n, map, additive, hot, order) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 4), size = new Float32Array(n);
    const aP = new THREE.BufferAttribute(pos, 3), aC = new THREE.BufferAttribute(col, 4), aS = new THREE.BufferAttribute(size, 1);
    for (const a of [aP, aC, aS]) a.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', aP); geo.setAttribute('pcol', aC); geo.setAttribute('size', aS);
    geo.setDrawRange(0, 0);
    const uni = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: null }, uScale: { value: 600 } }]);
    uni.map.value = map;
    const mat = new THREE.ShaderMaterial({ uniforms: uni, vertexShader: PVS, fragmentShader: PFS, transparent: true, depthWrite: false, fog: true,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
    const mesh = new THREE.Points(geo, mat);
    mesh.frustumCulled = false; mesh.renderOrder = order; mesh.name = 'phyParts';
    scene.add(mesh);
    const S = {
      n, pos, col, size, mesh, geo, mat, hot, next: 0, hi: 0, live: 0,
      vel: new Float32Array(n * 3), life: new Float32Array(n), max: new Float32Array(n), s0: new Float32Array(n), s1: new Float32Array(n),
      a0: new Float32Array(n), rgb: new Float32Array(n * 3), grav: new Float32Array(n), drag: new Float32Array(n), wk: new Float32Array(n),
      emit(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, grav, drag, wind) {
        const k = S.next; S.next = (S.next + 1) % n;
        if (S.life[k] <= 0) S.live++;
        pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z;
        S.vel[k * 3] = vx; S.vel[k * 3 + 1] = vy; S.vel[k * 3 + 2] = vz;
        S.life[k] = life; S.max[k] = life; S.s0[k] = s0; S.s1[k] = s1; S.a0[k] = a;
        S.rgb[k * 3] = r; S.rgb[k * 3 + 1] = g; S.rgb[k * 3 + 2] = b; S.grav[k] = grav || 0; S.drag[k] = drag || 0; S.wk[k] = wind || 0;
        if (k + 1 > S.hi) S.hi = k + 1;
      },
      update(dt, wind, cam, gl) {
        const wx = wind.x, wz = wind.z;
        let live = 0, top = 0;
        for (let k = 0; k < S.hi; k++) {
          if (S.life[k] <= 0) continue;
          S.life[k] -= dt;
          if (S.life[k] <= 0) { size[k] = 0; col[k * 4 + 3] = 0; continue; }
          live++; top = k + 1;
          const t = 1 - S.life[k] / S.max[k], dr = Math.exp(-S.drag[k] * dt), w = S.wk[k] * dt;
          const vx = S.vel[k * 3] = S.vel[k * 3] * dr + wx * w;
          const vy = S.vel[k * 3 + 1] = S.vel[k * 3 + 1] * dr - S.grav[k] * 9.81 * dt;
          const vz = S.vel[k * 3 + 2] = S.vel[k * 3 + 2] * dr + wz * w;
          pos[k * 3] += vx * dt; pos[k * 3 + 1] += vy * dt; pos[k * 3 + 2] += vz * dt;
          size[k] = S.s0[k] + (S.s1[k] - S.s0[k]) * Math.sqrt(t);
          const fade = t < 0.08 ? t / 0.08 : Math.pow(1 - t, 1.3);
          if (hot) { // fire: white-yellow core cooling to deep red, HDR so it blooms
            const h = 1 - t;
            col[k * 4] = S.rgb[k * 3] * (0.9 + h); col[k * 4 + 1] = S.rgb[k * 3 + 1] * (0.15 + h * h * 1.2); col[k * 4 + 2] = S.rgb[k * 3 + 2] * h * h * h;
          } else { col[k * 4] = S.rgb[k * 3]; col[k * 4 + 1] = S.rgb[k * 3 + 1]; col[k * 4 + 2] = S.rgb[k * 3 + 2]; }
          col[k * 4 + 3] = S.a0[k] * fade;
        }
        S.live = live; S.hi = top;
        if (S.next > top && live === 0) S.next = 0;
        S.geo.setDrawRange(0, top);
        if (top) { S.geo.attributes.position.needsUpdate = true; S.geo.attributes.pcol.needsUpdate = true; S.geo.attributes.size.needsUpdate = true; }
        if (cam) S.mat.uniforms.uScale.value = gl / (2 * Math.tan(cam.fov * Math.PI / 360));
      },
      dispose() { if (mesh.parent) mesh.parent.remove(mesh); geo.dispose(); mat.dispose(); },
    };
    return S;
  }
  // spray of water: droplets thrown up, a white mist and a foam ring (size ~0.3 bullet .. 3 a car)
  function splash(x, y, z, size) {
    if (!W) return;
    size = clamp(size || 1, 0.2, 4);
    if (y === undefined || y === null) y = seaY(x, z);
    const n = Math.min(90, Math.round(8 + size * 22)), sp = W.parts.spray, sm = W.parts.smoke, q = Math.sqrt(size);
    for (let i = 0; i < n; i++) { // droplets: a crown thrown out and a jet straight up
      const jet = i < n * 0.35, a = Math.random() * 6.283, r = Math.random() * (jet ? 0.15 : 0.35) * size, out = (jet ? rnd(0.1, 0.6) : rnd(0.8, 2.2)) * q;
      const up = (jet ? rnd(5, 8) : rnd(2.5, 4.5)) * q;
      sp.emit(x + Math.cos(a) * r, y + 0.05, z + Math.sin(a) * r, Math.cos(a) * out, up, Math.sin(a) * out,
        rnd(0.7, 1.3) * Math.min(1.6, 0.7 + size * 0.3), 0.16 * q + 0.08, 0.3 * q + 0.14, 0.9, 0.94, 0.98, 1, 1, 0.3, 0.15);
    }
    for (let i = 0; i < Math.min(16, 3 + size * 4); i++) { // white water: a column of mist that collapses and drifts
      const a = Math.random() * 6.283, r = Math.random() * 0.3 * size;
      sm.emit(x + Math.cos(a) * r, y + 0.2 + Math.random() * 0.3 * size, z + Math.sin(a) * r, Math.cos(a) * 0.6 * q, rnd(1.5, 4) * q, Math.sin(a) * 0.6 * q,
        rnd(1.2, 2.2), 0.3 * size + 0.2, 1.6 * size + 0.6, 0.93, 0.95, 0.98, 0.42, 0.25, 1.2, 0.5);
    }
    for (let i = 0; i < Math.min(16, 4 + size * 4); i++) { // foam ring spreading on the surface
      const a = i / (4 + size * 4) * 6.283;
      sp.emit(x + Math.cos(a) * 0.2 * size, y + 0.03, z + Math.sin(a) * 0.2 * size, Math.cos(a) * 1.4 * size, 0.05, Math.sin(a) * 1.4 * size,
        1.6, 0.45 * size + 0.1, 1.1 * size + 0.2, 0.93, 0.96, 0.98, 0.75, 0, 2.2, 0.05);
    }
  }
  Phys.splash = (x, y, z, size) => VG.safe('splash', () => splash(x, y, z, size));
  function fireBurst(x, y, z, k) {
    const f = W.parts.fire, sm = W.parts.smoke;
    for (let i = 0; i < 26 * k; i++) {
      const a = Math.random() * 6.283, r = Math.random() * 1.2 * k, s = rnd(2, 6) * k;
      f.emit(x + Math.cos(a) * r, y + Math.random() * 0.8, z + Math.sin(a) * r, Math.cos(a) * s, rnd(2, 7) * k, Math.sin(a) * s,
        rnd(0.35, 0.8), 0.8 * k, 2.6 * k, 2.2, 1, 0.5, 1, -0.15, 2.5, 0.3);
    }
    for (let i = 0; i < 10 * k; i++) {
      const a = Math.random() * 6.283, r = Math.random() * 1.5 * k;
      sm.emit(x + Math.cos(a) * r, y + 0.5 + Math.random() * 1.5, z + Math.sin(a) * r, Math.cos(a) * 1.2, rnd(2, 4), Math.sin(a) * 1.2,
        rnd(3, 6), 1.5 * k, 5.5 * k, 0.09, 0.085, 0.08, 0.75, -0.03, 0.7, 0.6);
    }
  }
  // a steady fire (burning car, barrel about to go): call every frame with dt
  function burn(x, y, z, k, dt, smoke) {
    const f = W.parts.fire, sm = W.parts.smoke;
    let n = 34 * k * dt; while (n > 0) { if (n >= 1 || Math.random() < n) {
      const a = Math.random() * 6.283, r = Math.random() * 0.4 * k;
      f.emit(x + Math.cos(a) * r, y, z + Math.sin(a) * r, Math.cos(a) * 0.3, rnd(1.5, 3) * Math.sqrt(k), Math.sin(a) * 0.3, rnd(0.4, 0.8), 0.5 * k, 1.1 * k, 2, 1, 0.45, 0.9, -0.1, 1, 0.25);
    } n -= 1; }
    let m = (smoke || 8) * k * dt; while (m > 0) { if (m >= 1 || Math.random() < m) {
      sm.emit(x + rnd(-0.2, 0.2), y + 0.6 * k, z + rnd(-0.2, 0.2), rnd(-0.3, 0.3), rnd(1.2, 2.2), rnd(-0.3, 0.3), rnd(3, 5), 0.6 * k, 3.5 * k, 0.07, 0.065, 0.06, 0.6, -0.02, 0.5, 0.7);
    } m -= 1; }
  }

  // ---------- wind: a slowly turning breeze with gusts; palms and broadleaf trees sway in the vertex shader ----------
  const WU = { wind: { value: new THREE.Vector3() }, time: { value: 0 } };
  const SWAY = [
    '#ifdef USE_INSTANCING', '{',
    '  float hh = max(transformed.y - 0.8, 0.0);',
    '  vec4 wl4 = vec4(uWind.x, 0.0, uWind.y, 0.0) * instanceMatrix;',
    '  float s2 = max(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), 1e-4);',
    '  float ph = instanceMatrix[3].x * 0.071 + instanceMatrix[3].z * 0.053;',
    '  float sway = 0.75 + 0.25 * sin(uWindT * 1.1 + ph) + uWind.z * 0.6 * sin(uWindT * 2.3 + ph * 1.7);',
    '  transformed.xz += wl4.xz / s2 * hh * hh * 0.006 * sway;',
    '  transformed.y += sin(uWindT * 6.0 + ph * 3.0 + transformed.x * 2.0 + transformed.z * 2.0) * 0.035 * hh * length(uWind.xy) * step(5.0, transformed.y);',
    '}', '#endif'].join('\n');
  function patchTrees(trees) {
    const done = new Set();
    for (const t of trees || []) {
      const m = t.mesh && t.mesh.material;
      if (!m || done.has(m) || m.userData.phyWind) continue;
      done.add(m); m.userData.phyWind = true;
      const prev = m.onBeforeCompile, own = Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile');
      const prevKey = m.customProgramCacheKey, ownKey = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey');
      m.onBeforeCompile = function (sh, r) {
        if (own) prev.call(this, sh, r);
        sh.uniforms.uWind = WU.wind; sh.uniforms.uWindT = WU.time;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uWind; uniform float uWindT;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SWAY);
      };
      m.customProgramCacheKey = function () { return (ownKey ? prevKey.call(this) : '') + '|phyWind1'; };
      m.needsUpdate = true;
    }
  }
  function updateWind(dt) {
    const w = Phys.wind, t = (W.windT += dt);
    const dir = W.windBase + 0.7 * Math.sin(t * 0.013) + 0.3 * Math.sin(t * 0.041 + 1.3);
    const gust = Math.max(0, Math.sin(t * 0.31) * Math.sin(t * 0.17 + 2));
    const wx = W.G && W.G.wx, storm = wx === 'rain' ? 1.6 : wx === 'overcast' ? 1.2 : 1;
    const s = clamp((0.42 + 0.22 * Math.sin(t * 0.05) + 0.45 * gust) * storm, 0.1, 1.6);
    w.dir = dir; w.strength = s; w.gust = gust; w.speed = s * 8; w.x = Math.cos(dir) * w.speed; w.z = Math.sin(dir) * w.speed;
    WU.wind.value.set(Math.cos(dir) * s, Math.sin(dir) * s, gust);
    WU.time.value = t;
  }

  // ---------- ragdoll visuals ----------
  // bone frames from the points: per bone [joint, toward, ref kind, refA, refB]; 'x' = right axis from two
  // points, 'zc' / 'zh' = the chest's / the hips' current forward axis
  const RIG = [
    [PI.pelvis, PI.chest, 'x', PI.hipL, PI.hipR], [PI.pelvis, PI.neck, 'x', PI.hipL, PI.hipR], [PI.chest, PI.neck, 'x', PI.shL, PI.shR],
    [PI.neck, PI.head, 'x', PI.shL, PI.shR], [PI.neck, PI.head, 'x', PI.shL, PI.shR],
    [PI.shL, PI.elL, 'zc'], [PI.elL, PI.haL, 'zc'], [PI.elL, PI.haL, 'zc'],
    [PI.shR, PI.elR, 'zc'], [PI.elR, PI.haR, 'zc'], [PI.elR, PI.haR, 'zc'],
    [PI.hipL, PI.knL, 'zh'], [PI.knL, PI.ftL, 'zh'], [PI.knL, PI.ftL, 'zh'],
    [PI.hipR, PI.knR, 'zh'], [PI.knR, PI.ftR, 'zh'], [PI.knR, PI.ftR, 'zh'],
  ];
  const fx3 = new THREE.Vector3(), fy3 = new THREE.Vector3(), fz3 = new THREE.Vector3(), zC = new THREE.Vector3(), zH = new THREE.Vector3();
  function frameOf(p, rig, out) {
    fy3.set(p[rig[1] * 3] - p[rig[0] * 3], p[rig[1] * 3 + 1] - p[rig[0] * 3 + 1], p[rig[1] * 3 + 2] - p[rig[0] * 3 + 2]).normalize();
    if (rig[2] === 'x') {
      fx3.set(p[rig[4] * 3] - p[rig[3] * 3], p[rig[4] * 3 + 1] - p[rig[3] * 3 + 1], p[rig[4] * 3 + 2] - p[rig[3] * 3 + 2]);
      fx3.addScaledVector(fy3, -fx3.dot(fy3)).normalize(); fz3.crossVectors(fx3, fy3);
    } else {
      fz3.copy(rig[2] === 'zc' ? zC : zH); fz3.addScaledVector(fy3, -fz3.dot(fy3));
      if (fz3.lengthSq() < 1e-8) fz3.set(0, 0, 1);
      fz3.normalize(); fx3.crossVectors(fy3, fz3);
    }
    return out.makeBasis(fx3, fy3, fz3);
  }
  const BIND_INV = [];
  { // bind frames, inverted once
    const bp = ragStand(0, 0, 0, 0), f = new THREE.Matrix4();
    zH.set(0, 0, 1); zC.set(0, 0, 1);
    for (let i = 0; i < RIG.length; i++) BIND_INV.push(frameOf(bp, RIG[i], f).clone().transpose());
  }
  const wq = []; for (let i = 0; i < 17; i++) wq.push(new THREE.Quaternion());
  const qInv = new THREE.Quaternion();
  // pose a skeleton (BONES layout, bind rotations identity) from ragdoll points; root has no rotation
  function poseBones(bones, rootObj, p) {
    rootObj.position.set(p[PI.pelvis * 3] - BONE_BIND[0][0], p[PI.pelvis * 3 + 1] - BONE_BIND[0][1], p[PI.pelvis * 3 + 2] - BONE_BIND[0][2]);
    rootObj.rotation.set(0, 0, 0);
    for (let i = 0; i < RIG.length; i++) {
      frameOf(p, RIG[i], m4);
      if (i === 0) zH.set(m4.elements[8], m4.elements[9], m4.elements[10]);
      if (i === 2) zC.set(m4.elements[8], m4.elements[9], m4.elements[10]);
      m4.multiply(BIND_INV[i]);
      wq[i].setFromRotationMatrix(m4);
      const par = BONE_PARENT[i];
      if (par < 0) bones[i].quaternion.copy(wq[i]);
      else bones[i].quaternion.copy(qInv.copy(wq[par]).invert().multiply(wq[i]));
    }
  }
  function skinnedVis(rootObj, bones, onDispose) {
    return {
      kind: 'skinned', root: rootObj,
      sync(p) { poseBones(bones, rootObj, p); },
      visible(v) { rootObj.visible = v; },
      dispose() { if (rootObj.parent) rootObj.parent.remove(rootObj); if (onDispose) onDispose(); },
    };
  }
  // a soldier dummy: a real soldier model (bots.js) with its guns put away
  function soldierVis(idx) {
    if (!VG.Bot || !W.G) return null;
    const bot = VG.safe('dummy-model', () => new VG.Bot(W.G, 'Dummy', 1, idx));
    if (!bot || !bot.model || !bot.bones || bot.bones.length !== 17) return null;
    for (const id in bot.guns) bot.guns[id].group.visible = false;
    bot.model.visible = true; bot.model.name = 'phyDummy';
    if (bot.model.parent !== W.scene) W.scene.add(bot.model);
    return skinnedVis(bot.model, bot.bones, () => {
      for (const k in bot.mats) if (bot.mats[k] && bot.mats[k].dispose) bot.mats[k].dispose();
      if (bot.skel && bot.skel.dispose) bot.skel.dispose();
    });
  }
  // a copy of an actor's soldier model (shared geometry and materials, own skeleton)
  function cloneVis(actor) {
    const src = actor.model, sb = actor.bones;
    if (!src || !sb || sb.length !== 17) return null;
    const rootObj = new THREE.Group(); rootObj.name = 'phyRagdoll';
    const nb = sb.map((b) => { const c = new THREE.Bone(); c.name = b.name; return c; });
    sb.forEach((b, i) => {
      const par = BONE_PARENT[i], bp = BONE_BIND[i];
      if (par < 0) { nb[i].position.set(bp[0], bp[1], bp[2]); rootObj.add(nb[i]); return; }
      const pp = BONE_BIND[par]; nb[i].position.set(bp[0] - pp[0], bp[1] - pp[1], bp[2] - pp[2]); nb[par].add(nb[i]);
    });
    rootObj.updateMatrixWorld(true);
    const skel = new THREE.Skeleton(nb);
    const shown = (o) => { for (let q = o; q && q !== src; q = q.parent) if (!q.visible) return false; return true; };
    src.traverse((o) => {
      if (!o.isSkinnedMesh || !shown(o)) return;
      const m = new THREE.SkinnedMesh(o.geometry, o.material);
      m.bind(skel, IDENT); m.boundingSphere = o.boundingSphere || new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.1);
      m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow;
      rootObj.add(m);
    });
    W.scene.add(rootObj);
    return skinnedVis(rootObj, nb, () => skel.dispose());
  }
  // fallback: capsules from one shared InstancedMesh (pedestrians without a soldier model, no bots.js)
  const SEGS = [[PI.pelvis, PI.chest, 0.15, 1.15, 1], [PI.chest, PI.neck, 0.17, 1.1, 1], [PI.head, PI.head, 0.12, 1, 2],
    [PI.shL, PI.elL, 0.06, 1, 1], [PI.elL, PI.haL, 0.05, 1, 2], [PI.shR, PI.elR, 0.06, 1, 1], [PI.elR, PI.haR, 0.05, 1, 2],
    [PI.hipL, PI.knL, 0.085, 1, 0], [PI.knL, PI.ftL, 0.065, 1, 0], [PI.hipR, PI.knR, 0.085, 1, 0], [PI.knR, PI.ftR, 0.065, 1, 0]];
  // draw only up to the highest capsule slot in use (unused slots used to be drawn as zero-size capsules)
  function capCount(C) { let m = -1; if (C.used) for (const s of C.used) if (s > m) m = s; C.mesh.count = (m + 1) * SEGS.length; }
  function capsuleVis(colors) {
    const C = W.caps;
    if (!C || !C.free.length) return null;
    const slot = C.free.pop(), base = slot * SEGS.length, col = new THREE.Color();
    (C.used || (C.used = new Set())).add(slot); capCount(C);
    const cs = colors || [0x5f6250, 0x666a55, 0x9c6b4c];
    for (let i = 0; i < SEGS.length; i++) C.mesh.setColorAt(base + i, col.setHex(cs[SEGS[i][4]]));
    if (C.mesh.instanceColor) C.mesh.instanceColor.needsUpdate = true;
    const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
    return {
      kind: 'capsule',
      sync(p) {
        const rx = p[PI.shR * 3] - p[PI.shL * 3], ry = p[PI.shR * 3 + 1] - p[PI.shL * 3 + 1], rz = p[PI.shR * 3 + 2] - p[PI.shL * 3 + 2];
        for (let i = 0; i < SEGS.length; i++) {
          const [a, b, r, wide] = SEGS[i];
          Y.set(p[b * 3] - p[a * 3], p[b * 3 + 1] - p[a * 3 + 1], p[b * 3 + 2] - p[a * 3 + 2]);
          const L = Y.length();
          if (L > 1e-4) Y.multiplyScalar(1 / L); else Y.set(0, 1, 0);
          X.set(rx, ry, rz).addScaledVector(Y, -(rx * Y.x + ry * Y.y + rz * Y.z));
          if (X.lengthSq() < 1e-8) X.set(1, 0, 0);
          X.normalize(); Z.crossVectors(X, Y);
          m4.makeBasis(X.multiplyScalar(2 * r * wide), Y.multiplyScalar((L + 2 * r) / 2), Z.multiplyScalar(2 * r / (wide > 1 ? 1.5 : 1)));
          m4.setPosition((p[a * 3] + p[b * 3]) / 2, (p[a * 3 + 1] + p[b * 3 + 1]) / 2, (p[a * 3 + 2] + p[b * 3 + 2]) / 2);
          C.mesh.setMatrixAt(base + i, m4);
        }
        C.mesh.instanceMatrix.needsUpdate = true; C.dirty = true;
      },
      visible(v) { if (!v) { for (let i = 0; i < SEGS.length; i++) C.mesh.setMatrixAt(base + i, ZERO); C.mesh.instanceMatrix.needsUpdate = true; } },
      dispose() { this.visible(false); C.free.push(slot); if (C.used) C.used.delete(slot); capCount(C); },
    };
  }

  // ---------- ragdolls ----------
  function freeRag(r) {
    const i = W.rags.indexOf(r);
    if (i >= 0) W.rags.splice(i, 1);
    if (r.dummy) { r.dummy.rag = null; return; } // a dummy keeps its model
    if (r.vis) r.vis.dispose();
    r.vis = null; r.freed = true;
  }
  function makeRoom() {
    while (W.rags.length >= RAG_MAX) {
      const r = W.rags[0];
      if (r.dummy) standNow(r.dummy); else freeRag(r);
    }
  }
  // points of an actor's current (animated) pose
  function actorPoints(actor) {
    const out = new Float64Array(NP * 3);
    if (actor.model && actor.bones && actor.bones.length === 17) {
      actor.model.updateMatrixWorld(true);
      for (let i = 0; i < NP; i++) {
        const b = RP[i][1], bp = BONE_BIND[b];
        v3.set(RP[i][2] - bp[0], RP[i][3] - bp[1], RP[i][4] - bp[2]).applyMatrix4(actor.bones[b].matrixWorld);
        out[i * 3] = v3.x; out[i * 3 + 1] = v3.y; out[i * 3 + 2] = v3.z;
      }
      let ok = true; for (let i = 0; i < out.length; i++) if (!fin(out[i])) ok = false;
      if (ok) return out;
    }
    const p = actor.pos || actor;
    return ragStand(p.x || 0, p.y || 0, p.z || 0, actor.yaw || 0, out);
  }
  // ragdoll(actorOrPose, impulse): impulse {x, y, z} m/s for the whole body, optional at: [x, y, z] gets a
  // harder push (a shot). actorOrPose: an actor (pos, yaw, model + bones of a soldier) or {x, y, z, yaw, colors}
  function ragdoll(a, imp) {
    if (!W || !a) return null;
    makeRoom();
    const pts = actorPoints(a);
    imp = imp || {};
    const av = a.vel || {}, vel = [(imp.x || 0) + (av.x || 0), (imp.y || 0) + Math.max(0, av.y || 0), (imp.z || 0) + (av.z || 0)];
    const rd = ragNew(pts, vel);
    if (imp.at) ragPush(rd, imp.at[0], imp.at[1], imp.at[2], (imp.x || 0) * 1.5, (imp.y || 0) * 0.5 + 1, (imp.z || 0) * 1.5, 0.7);
    else if (imp.blast) flail(rd, vel);
    let vis = a.model ? cloneVis(a) : null;
    if (!vis) {
      const ms = a.mats, cols = ms && ms.pants ? [ms.pants.color.getHex(), ms.vest.color.getHex(), ms.skin.color.getHex()] : a.colors;
      vis = capsuleVis(cols);
    }
    if (!vis) return null;
    if (a.model) a.model.visible = false;
    vis.sync(rd.p);
    const r = { rd, vis, actor: a.model ? a : null, born: W.t };
    r.free = () => { if (W && !r.freed) freeRag(r); };
    W.rags.push(r);
    return r;
  }
  Phys.ragdoll = (a, imp) => VG.safe('ragdoll', () => ragdoll(a, imp)) || null;

  // ---------- firing range: soldier dummies that fall when shot and stand back up ----------
  function dummyBox(dm) {
    return VG.Phys.add({ x0: dm.x - 0.26, x1: dm.x + 0.26, z0: dm.z - 0.26, z1: dm.z + 0.26, y0: dm.y, y1: dm.y + 1.82, mat: 'dummy', noRag: true, dummy: dm,
      onHit: (x, y, z, dir, def, shooter) => VG.safe('dummy-hit', () => hitDummy(dm, x, y, z, dir, def, shooter)) });
  }
  function hitDummy(dm, x, y, z, dir, def, shooter) {
    if (dm.state !== 'stand') return;
    const head = y > dm.y + 1.5;
    dm.hp -= ((def && def.dmg) || 30) * (head ? 3 : 1);
    if (shooter && shooter.isPlayer && VG.HUD && VG.HUD.hitmarker) VG.HUD.hitmarker(dm.hp <= 0 ? 'kill' : head ? 'head' : 'hit');
    dm.wob = Math.min(1, (dm.wob || 0) + 0.5); dm.wobDir = [dir.x, dir.z];
    if (dm.hp <= 0) knockDown(dm, [dir.x * 3.2, 1 + dir.y * 2, dir.z * 3.2], [x, y, z]);
  }
  function knockDown(dm, vel, at) {
    if (dm.state === 'down' && dm.rag) {
      const p = dm.rag.rd.p;
      ragPush(dm.rag.rd, at ? at[0] : p[PI.chest * 3], at ? at[1] : p[PI.chest * 3 + 1], at ? at[2] : p[PI.chest * 3 + 2], vel[0], vel[1], vel[2], at ? 0.8 : 3);
      return;
    }
    if (dm.state === 'down') return;
    makeRoom();
    const rd = ragNew(dm.pts, vel);
    if (at) ragPush(rd, at[0], at[1], at[2], vel[0] * 1.6, vel[1] * 0.5, vel[2] * 1.6, 0.6);
    else flail(rd, vel);
    dm.state = 'down'; dm.t = 0; dm.wob = 0;
    if (dm.box) { VG.Phys.remove(dm.box); dm.box = null; }
    dm.rag = { rd, vis: dm.vis, dummy: dm, born: W.t };
    W.rags.push(dm.rag);
  }
  // a blast throws the top of the body harder than the feet (it tumbles) and the limbs flail
  function flail(rd, vel) {
    const p = rd.p, H = PI.head * 3;
    ragPush(rd, p[H], p[H + 1], p[H + 2], vel[0] * 0.7, vel[1] * 0.2, vel[2] * 0.7, 0.9);
    for (const i of [PI.haL, PI.haR, PI.ftL, PI.elR]) ragPush(rd, p[i * 3], p[i * 3 + 1], p[i * 3 + 2], rnd(-3, 3), rnd(-1, 2), rnd(-3, 3), 0.3);
  }
  function standNow(dm) {
    if (dm.rag) freeRag(dm.rag);
    dm.rag = null; dm.state = 'stand'; dm.hp = 60; dm.t = 0; dm.wob = 0;
    ragStand(dm.x, dm.y, dm.z, dm.yaw, dm.pts);
    if (dm.vis) dm.vis.sync(dm.pts);
    if (!dm.box) dm.box = dummyBox(dm);
  }
  function updateDummy(dm, dt) {
    dm.t += dt;
    if (dm.state === 'stand') {
      if (dm.wob > 0) { // a hit rocks the dummy on its stand
        dm.wob = Math.max(0, dm.wob - dt * 2.5);
        const k = Math.sin(dm.t * 22) * dm.wob * 0.09, s = dm.pts;
        ragStand(dm.x, dm.y, dm.z, dm.yaw, s);
        for (let i = 0; i < NP; i++) { const hgt = RP[i][3] / 1.7; s[i * 3] += dm.wobDir[0] * k * hgt; s[i * 3 + 2] += dm.wobDir[1] * k * hgt; }
        dm.vis.sync(s);
      }
      return;
    }
    if (dm.state === 'down') {
      if (dm.t > 6 && (dm.rag ? dm.rag.rd.sleep : true) || dm.t > 12 || !dm.rag) {
        dm.from = Float64Array.from(dm.rag ? dm.rag.rd.p : dm.pts);
        if (dm.rag) freeRag(dm.rag);
        dm.rag = null; dm.state = 'rise'; dm.t = 0;
      }
      return;
    }
    if (dm.state === 'rise') { // get up: pelvis first, then the rest
      const stand = ragStand(dm.x, dm.y, dm.z, dm.yaw, dm.tmp || (dm.tmp = new Float64Array(NP * 3)));
      const u = clamp(dm.t / 1.4, 0, 1);
      for (let i = 0; i < NP; i++) {
        const lag = RP[i][3] > 1.2 ? 0.25 : RP[i][3] < 0.5 ? 0.1 : 0;
        const k = clamp((u - lag) / (1 - lag), 0, 1), e = k * k * (3 - 2 * k);
        for (let c = 0; c < 3; c++) dm.pts[i * 3 + c] = dm.from[i * 3 + c] + (stand[i * 3 + c] - dm.from[i * 3 + c]) * e;
      }
      dm.vis.sync(dm.pts);
      if (u >= 1) standNow(dm);
    }
  }
  function placeRange() {
    const ar = I.zones.find((z) => z.kind === 'army');
    if (!ar) return null;
    const P = VG.Phys;
    const flat = (cx, cz) => {
      const h0 = I.heightAt(cx, cz);
      if (h0 < 1.5) return false;
      for (let dx = -14; dx <= 14; dx += 3.5) for (let dz = -9; dz <= 9; dz += 3) {
        const h = I.heightAt(cx + dx, cz + dz);
        if (Math.abs(h - h0) > 0.35 || !P.fits(cx + dx, h + 0.1, cz + dz, 1.2, 2)) return false;
      }
      return true;
    };
    const tries = [[70, -60], [-70, -80], [90, 50], [0, -110], [-100, 40], [40, 90], [-40, 100], [120, -20], [-130, -20], [0, 0]];
    for (const [dx, dz] of tries) if (flat(ar.x + dx, ar.z + dz)) return { x: ar.x + dx, z: ar.z + dz };
    return null;
  }
  function buildRange() {
    const c = placeRange();
    if (!c) return;
    W.range = c;
    const y0 = I.groundAt(c.x, c.z);
    for (let i = 0; i < DUMMIES; i++) {
      const x = c.x - 6 + i * 3, z = c.z - 5, y = I.groundAt(x, z);
      const dm = { x, y, z, yaw: Math.PI, hp: 60, state: 'stand', t: 0, pts: ragStand(x, y, z, Math.PI), wob: 0, idx: i };
      dm.vis = soldierVis(i + 2) || capsuleVis([0xa08a62, 0x8a7550, 0xc9a77c]);
      if (!dm.vis) continue;
      dm.vis.sync(dm.pts);
      dm.box = dummyBox(dm);
      W.dummies.push(dm);
    }
    // fuel and gas next to the targets: shoot them for a chain reaction
    W.rangeGroup = zoneGroup({ x: c.x, z: c.z, r: 30 });
    const add = (t, x, z, yaw, up) => addProp(W.rangeGroup, t, c.x + x, c.z + z, yaw || 0, up);
    add('barrel', -9.2, -5.4, 0.3); add('barrel', -9.9, -4.8, 1.2); add('drum', -9.4, -4.1, 2); add('jerrycan', -8.6, -3.9, 0.4);
    add('lpg', 8.9, -5.3, 0); add('lpg', 9.4, -4.8, 1); add('barrel', 9.2, -4, 0.7);
    add('crate', -2, 5.5, 0.1); add('crate', -2.6, 5.5, 0.05); add('crate', -2.3, 5.4, 1.62, 0.464); add('jerrycan', 1.6, 5.8, 2.2);
    add('crate', -7.4, -2.6, 0.2); add('crate', -7.4, -2.6, 1.4, 0.464); add('crate', -11.2, -6.2, 0.6); add('jerrycan', -7.9, -6.4, 1); add('crate', 7.2, -3.4, 2.5); add('jerrycan', 7.6, -6.2, 0.3);
    W.removeUse = I.use({ x: c.x + 4, y: y0 + 1, z: c.z + 6, r: 2.6, label: 'Reset targets · টার্গেট রিসেট', fn: () => { for (const dm of W.dummies) standNow(dm); } });
  }
  Phys.resetRange = () => { if (W) for (const dm of W.dummies) standNow(dm); };

  // ---------- props: placement, rendering (instanced per zone and type), collision boxes ----------
  const RECIPES = {
    fuel: [['barrel', 0, 0], ['barrel', 0.62, 0], ['barrel', 0, 0.62], ['drum', 0.66, 0.66], ['barrel', 1.3, 0.2], ['jerrycan', -0.6, 0.4]],
    crates: [['crate', 0, 0], ['crate', 0.56, 0], ['crate', 1.12, 0], ['crate', 0.28, 0, 0.464], ['crate', 0.5, 1.4, 0, 1.57]],
    gas: [['lpg', 0, 0], ['lpg', 0.45, 0.05], ['lpg', 0.9, -0.02]],
    mixed: [['crate', 0, 0], ['drum', 0.9, 0.2], ['jerrycan', 0.4, 0.9], ['crate', -0.3, 1.4, 0, 1.2]],
  };
  const ZONE_PLAN = { port: ['fuel', 'fuel', 'crates', 'crates', 'gas', 'mixed'], village: ['mixed', 'mixed', 'gas', 'crates'], army: ['fuel', 'fuel', 'crates', 'gas', 'crates'] };
  function zoneGroup(z) {
    const g = { x: z.x, z: z.z, r: z.r + 40, types: {}, visible: true, lod: -1 };
    W.zgroups.push(g);
    return g;
  }
  function addProp(g, type, x, z, yaw, yOff) {
    const y = I.groundAt(x, z) + (yOff || 0);
    const pr = W.sim.add(type, x, y, z, yaw);
    if (!pr) return null;
    let tg = g.types[type];
    if (!tg) tg = g.types[type] = { type, props: [], meshes: [], fb: null };
    pr.tg = tg; pr.ti = tg.props.length; tg.props.push(pr);
    return pr;
  }
  function onRoad(x, z) {
    for (const r of I.roads) {
      const pts = r.pts, w = r.width / 2 + 2.5;
      for (let i = 1; i < pts.length; i++) {
        const ax = pts[i - 1][0], az = pts[i - 1][1], bx = pts[i][0], bz = pts[i][1];
        if (Math.min(ax, bx) - w > x || Math.max(ax, bx) + w < x || Math.min(az, bz) - w > z || Math.max(az, bz) + w < z) continue;
        const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
        if (Math.hypot(ax + dx * t - x, az + dz * t - z) < w) return true;
      }
    }
    return false;
  }
  function scatter() {
    const P = VG.Phys, rng = I.rng(5150);
    for (const kind of Object.keys(ZONE_PLAN)) {
      const z = I.zones.find((q) => q.kind === kind);
      if (!z) continue;
      const g = zoneGroup(z);
      for (const rec of ZONE_PLAN[kind]) {
        for (let tries = 0; tries < 50; tries++) {
          const a = rng() * 6.283, d = Math.sqrt(rng()) * z.r * 0.7, cx = z.x + Math.cos(a) * d, cz = z.z + Math.sin(a) * d, h = I.heightAt(cx, cz);
          if (h < 1 || Math.abs(I.heightAt(cx + 2, cz) - h) > 0.3 || Math.abs(I.heightAt(cx, cz + 2) - h) > 0.3) continue;
          if (!P.fits(cx + 0.5, h + 0.1, cz + 0.5, 2.2, 2) || onRoad(cx, cz)) continue;
          if (W.range && Math.hypot(cx - W.range.x, cz - W.range.z) < 22) continue;
          const yaw = rng() * 6.283, c = Math.cos(yaw), s = Math.sin(yaw);
          for (const [t, lx, lz, ly, ry] of RECIPES[rec]) {
            const x = cx + lx * c + lz * s, zz = cz - lx * s + lz * c;
            addProp(g, t, x, zz, yaw + (ry || 0) + (rng() - 0.5) * 0.5, ly || 0);
          }
          break;
        }
      }
    }
  }
  function fallbackGeo(def) {
    let g;
    if (def.shape === 'cyl') g = new THREE.CylinderGeometry(def.hx, def.hx, def.hy * 2, 14);
    else g = new THREE.BoxGeometry(def.hx * 2, def.hy * 2, def.hz * 2);
    g.translate(0, def.hy, 0); // model origin at the bottom, like the scanned assets
    return g;
  }
  function buildMeshes() {
    const gfx = W.gfx, fb = {}, mats = {};
    for (const g of W.zgroups) for (const type in g.types) {
      const tg = g.types[type], def = TYPES[type];
      if (!fb[type]) { fb[type] = fallbackGeo(def); mats[type] = new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.7, metalness: def.mat === 'metal' ? 0.4 : 0 }); W.own.push(fb[type], mats[type]); }
      tg.fb = new THREE.InstancedMesh(fb[type], mats[type], tg.props.length);
      tg.fb.name = 'phyProps-' + type; tg.fb.castShadow = gfx >= 1; tg.fb.receiveShadow = true;
      W.scene.add(tg.fb); tg.all = [tg.fb];
      for (const pr of tg.props) writeProp(pr);
      finishTG(tg);
    }
    if (gfx < 1 || !VG.Assets) return; // Low: simple shapes only
    for (const type in TYPES) {
      const def = TYPES[type], live = W;
      VG.Assets.load(def.asset).then((grp) => {
        if (W !== live || !grp || grp.userData.missing) return;
        grp.updateMatrixWorld(true);
        const parts = [];
        grp.traverse((m) => { if (m.isMesh) parts.push({ geo: m.geometry, mat: m.material, off: m.matrixWorld.clone() }); });
        if (!parts.length) return;
        for (const g of W.zgroups) {
          const tg = g.types[type];
          if (!tg) continue;
          tg.parts = parts;
          tg.meshes = parts.map((pt) => {
            const im = new THREE.InstancedMesh(pt.geo, pt.mat, tg.props.length);
            im.name = 'phyProps-' + type + '-glb'; im.castShadow = gfx >= 1; im.receiveShadow = true;
            W.scene.add(im);
            return im;
          });
          tg.all = tg.meshes.concat([tg.fb]);
          for (const pr of tg.props) writeProp(pr);
          finishTG(tg);
          g.lod = -1; // re-pick the detail level
        }
      }).catch(() => {});
    }
  }
  const pq = new THREE.Quaternion(), pp = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), lift = new THREE.Matrix4();
  function writeProp(pr) {
    const tg = pr.tg;
    if (!tg || !tg.fb) return;
    if (pr.dead) { tg.fb.setMatrixAt(pr.ti, ZERO); for (const im of tg.meshes) im.setMatrixAt(pr.ti, ZERO); tg.dirty = true; return; }
    m4.compose(pp.set(pr.x, pr.y, pr.z), pq.set(pr.q[0], pr.q[1], pr.q[2], pr.q[3]), one).multiply(lift.makeTranslation(0, -pr.def.hy, 0));
    tg.fb.setMatrixAt(pr.ti, m4);
    if (tg.parts) for (let i = 0; i < tg.meshes.length; i++) tg.meshes[i].setMatrixAt(pr.ti, m4b.multiplyMatrices(m4, tg.parts[i].off));
    tg.dirty = true;
  }
  function finishTG(tg) {
    for (const im of tg.all) { im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); }
    tg.dirty = false;
  }
  const bbox = {}, CELL = 4; // physics.js grid cell size
  const span = (b) => Math.floor(b.x0 / CELL) + ',' + Math.floor(b.x1 / CELL) + ',' + Math.floor(b.z0 / CELL) + ',' + Math.floor(b.z1 / CELL);
  // keep a moving prop shootable: its box follows it, in place while it stays in the same grid cells
  function moveBox(pr) {
    if (pr.dead) return;
    Phys.propAABB(pr, bbox);
    const b = pr.box;
    if (b && !b.dead && span(b) === span(bbox)) { b.x0 = bbox.x0; b.x1 = bbox.x1; b.y0 = bbox.y0; b.y1 = bbox.y1; b.z0 = bbox.z0; b.z1 = bbox.z1; return; }
    propBox(pr);
  }
  function propBox(pr) {
    if (pr.box) { VG.Phys.remove(pr.box); pr.box = null; }
    if (pr.dead) return;
    Phys.propAABB(pr, bbox);
    pr.box = VG.Phys.add({ x0: bbox.x0, x1: bbox.x1, y0: bbox.y0, y1: bbox.y1, z0: bbox.z0, z1: bbox.z1, mat: pr.def.mat, prop: pr,
      onHit: (x, y, z, dir, def, shooter) => VG.safe('prop-hit', () => shootProp(pr, x, y, z, dir, def, shooter)),
      onBump: (v, sp) => VG.safe('prop-bump', () => bumpProp(pr, v, sp)) });
  }
  const PUSH = { crate: 1.3, jerrycan: 2.4, barrel: 0.55, drum: 0.5, lpg: 0.9 };
  function shootProp(pr, x, y, z, dir, def, shooter) {
    if (pr.dead) return;
    const dmg = (def && def.dmg) || 25, k = (PUSH[pr.type] || 1) * (dmg > 80 ? 2 : 1) * pr.def.mass;
    if (pr.def.ex && !pr.armed && pr.hp - dmg <= 0) { pr.fuse = pr.type === 'lpg' ? 1.1 : pr.type === 'jerrycan' ? 0.25 : 0.8; pr.burnT = pr.fuse; }
    if (pr.def.ex && !pr.armed && pr.type === 'lpg' && pr.hp - dmg > 0) pr.hiss = 0.6; // a jet of gas from the hole
    W.sim.hit(pr, dmg, dir.x * k, Math.max(0, dir.y) * k + 0.25 * pr.def.mass, dir.z * k, shooter);
    if (pr.def.ex && !pr.dead) { // a little spin around the hole
      pr.wx += (z - pr.z) * dir.y * 2; pr.wz -= (x - pr.x) * dir.y * 2;
    }
  }
  function bumpProp(pr, v, sp) {
    if (pr.dead || !(sp > 0.5)) return;
    if (!pr.sleep && pr.vx * v.vx + pr.vz * v.vz > (v.vx * v.vx + v.vz * v.vz) * 0.7) return; // already on its way
    const k = clamp(Math.hypot(v.vx, v.vz), 1, 30), m = pr.def.mass;
    W.sim.hit(pr, sp * 1.5, v.vx * 1.1 * m, (1 + k * 0.12) * m, v.vz * 1.1 * m, v.driver || null);
  }
  function breakProp(pr) { // a crate shot to splinters
    if (VG.FX) for (let i = 0; i < 4; i++) VG.FX.impact(pr.x + rnd(-0.3, 0.3), pr.y + rnd(-0.2, 0.2), pr.z + rnd(-0.3, 0.3), rnd(-1, 1), 0.6, rnd(-1, 1), 'wood', false);
    const sm = W.parts.smoke;
    for (let i = 0; i < 6; i++) sm.emit(pr.x, pr.y, pr.z, rnd(-1, 1), rnd(0.3, 1), rnd(-1, 1), rnd(1, 2), 0.4, 1.5, 0.55, 0.45, 0.32, 0.45, 0, 1.5, 0.4);
  }

  // ---------- explosions ----------
  const blasts = new WeakMap();
  function onBoom(x, y, z, ex, src) {
    const G = W.G, P = VG.Phys;
    const shooter = src && typeof src === 'object' && 'isPlayer' in src ? src : null;
    if (G.explosionFx) G.explosionFx(x, ex.small ? y : y + 0.2, z);
    fireBurst(x, y, z, ex.fire || 1);
    const wy = waterAt(x, z);
    if (wy !== null && y < wy + 2) splash(x, wy, z, ex.small ? 1.5 : 3);
    // the player and every actor: damage falls off with distance, cover softens it
    for (const a of (G.actors || [])) {
      if (!a || !a.alive || !a.pos) continue;
      const cy = a.pos.y + (a.height || 1.8) * 0.5, dx = a.pos.x - x, dy = cy - y, dz = a.pos.z - z, d = Math.hypot(dx, dy, dz);
      const k = falloff(d, ex.radius);
      if (k <= 0) continue;
      let dmg = ex.dmg * k;
      if (P && !P.los(x, y + 0.6, z, a.pos.x, cy, a.pos.z)) dmg *= 0.4;
      const l = Math.hypot(dx, dz) || 1, push = Math.min(9, ex.power * k * 0.8);
      blasts.set(a, { x: dx / l * push, y: 1.2 + push * 0.35, z: dz / l * push, t: W.t, blast: true });
      VG.safe('blast-damage', () => G.damage(a, dmg, shooter, EXPLOSION, false, { x: dx / l, y: 0.5, z: dz / l }, d));
      if (a.isPlayer && a.alive && a.vel) { a.vel.x += dx / l * push * 0.5; a.vel.z += dz / l * push * 0.5; a.vel.y = Math.max(a.vel.y, push * 0.35); }
    }
    // dummies and lying bodies
    for (const dm of W.dummies) {
      const dx = dm.x - x, dz = dm.z - z, d = Math.hypot(dx, dm.y + 1 - y, dz), k = falloff(d, ex.radius * 1.25);
      if (k <= 0) continue;
      const l = Math.hypot(dx, dz) || 1, s = Math.min(9, ex.power * k * 0.8);
      knockDown(dm, [dx / l * s, 1.2 + s * 0.35, dz / l * s], null);
    }
    for (const r of W.rags) {
      if (r.dummy) continue; // dummies were handled above
      const p = r.rd.p, cx = p[PI.pelvis * 3], cz = p[PI.pelvis * 3 + 2];
      const dx = cx - x, dz = cz - z, d = Math.hypot(dx, p[PI.pelvis * 3 + 1] - y, dz), k = falloff(d, ex.radius * 1.25);
      if (k <= 0) continue;
      const l = Math.hypot(dx, dz) || 1, s = Math.min(9, ex.power * k * 0.8);
      ragPush(r.rd, cx, p[PI.pelvis * 3 + 1], cz, dx / l * s, 1.2 + s * 0.35, dz / l * s, 4);
      flail(r.rd, [dx / l * s, 0, dz / l * s]);
    }
    // vehicles: damage, a shove and a hop
    const V = VG.Vehicles;
    if (V && V.list) for (const v of V.list.slice()) {
      if (v.removed) continue;
      const dx = v.pos.x - x, dz = v.pos.z - z, d = Math.hypot(dx, v.pos.y + 0.8 - y, dz), k = falloff(d, ex.radius + v.spec.len * 0.35);
      if (k <= 0) continue;
      V.damage(v, ex.dmg * k * 1.3, 'explosion');
      const l = Math.hypot(dx, dz) || 1, m = v.spec.mass || 1, s = ex.power * k * 0.55 / m;
      v.vx += dx / l * s; v.vz += dz / l * s;
      if (!v.spec.boat && v.driver !== G.player) { v.onGround = false; v.vy = Math.max(v.vy || 0, s * 0.8); v.pos.y += 0.05; if (v.park) { VG.Phys.remove(v.park); v.park = null; } }
    }
  }
  // public: explode(x, y, z, {radius, power, dmg, fire, small}, src)
  Phys.explode = function (x, y, z, o, src) {
    if (!W) return;
    o = Object.assign({ radius: 8, power: 15, dmg: 120, fire: 1 }, o || {});
    if (y === undefined || y === null) y = I.groundAt(x, z);
    VG.safe('explode', () => W.sim.explode(x, y, z, o, src || null, null));
  };

  // ---------- vehicles: smoke, fire, burnt shells, crash sparks, splashes, bow spray ----------
  const vst = new WeakMap();
  const vs = (v) => { let s = vst.get(v); if (!s) vst.set(v, s = { fire: 0, smoke: 0, wet: false, y: v.pos.y, spray: 0 }); return s; };
  function burnOut(v) {
    if (v._phyBurnt || !v.group) return;
    v._phyBurnt = true;
    v.group.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const one = (m) => {
        const c = m.clone();
        if (c.color) c.color.multiplyScalar(0.11).addScalar(0.015);
        if (c.emissive) c.emissive.setRGB(0, 0, 0);
        if ('roughness' in c) c.roughness = 1;
        if ('metalness' in c) c.metalness = 0.15;
        W.clones.push(c);
        return c;
      };
      o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
    });
  }
  function vehicleDestroyed(v) {
    if (!W || !v || v.removed) return;
    const s = vs(v);
    burnOut(v);
    s.fire = v.spec.boat ? 10 : 22; s.smoke = 60;
    W.sim.queueBoom(v.pos.x, v.pos.y + 0.9, v.pos.z, { radius: 9, power: 17, dmg: 130, fire: 1.6 }, 0.3, null);
  }
  function vehicleDamaged(v, amount, why) {
    if (!W || !v || why !== 'crash' || !VG.FX) return;
    const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), sgn = (v.vx * fx + v.vz * fz) >= 0 ? 1 : -1;
    const x = v.pos.x + fx * v.spec.len * 0.5 * sgn, z = v.pos.z + fz * v.spec.len * 0.5 * sgn;
    VG.FX.impact(x, v.pos.y + 0.6, z, fx * sgn, 0.3, fz * sgn, 'metal', false);
  }
  function vehicleTick(v, dt, cam) {
    const s = vs(v), sp = v.spec, ddx = v.pos.x - cam.x, ddz = v.pos.z - cam.z, d = Math.sqrt(ddx * ddx + ddz * ddz);
    if (d > 300) { s.y = v.pos.y; return; }
    const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), ratio = v.health / (sp.hp || 100);
    // engine smoke when badly damaged (cars: the bonnet; boats: the stern)
    const ex = v.pos.x + fx * sp.len * (sp.boat ? -0.35 : 0.33), ez = v.pos.z + fz * sp.len * (sp.boat ? -0.35 : 0.33), ey = v.pos.y + sp.hgt * 0.75;
    if (v.health > 0 && ratio < 0.45 && !sp.fighter) { // (the fighter jet smokes from its engine: jet.js)
      const k = (0.45 - ratio) / 0.45;
      let n = (3 + 14 * k) * dt;
      while (n > 0) { if (n >= 1 || Math.random() < n) W.parts.smoke.emit(ex + rnd(-0.2, 0.2), ey, ez + rnd(-0.2, 0.2), v.vx * 0.3, rnd(1, 2), v.vz * 0.3, rnd(2, 4), 0.35, 2.5 + k * 2, 0.32 - k * 0.24, 0.31 - k * 0.24, 0.3 - k * 0.23, 0.5 + k * 0.3, -0.02, 0.8, 0.8); n -= 1; }
      if (ratio < 0.15) burn(ex, ey, ez, 0.45, dt, 2);
    }
    if (v.health <= 0) {
      if (s.fire > 0) { s.fire -= dt; burn(v.pos.x, v.pos.y + sp.hgt * 0.55, v.pos.z, Math.min(1.4, sp.len / 4), dt, 9); }
      else if (s.smoke > 0) { s.smoke -= dt; burn(v.pos.x, v.pos.y + sp.hgt * 0.5, v.pos.z, 0.25, dt * 0.3, 10); }
    }
    // cars into the sea: one big splash
    if (!sp.boat) {
      const wy = waterAt(v.pos.x, v.pos.z), inW = wy !== null && v.pos.y < wy + 0.3;
      if (inW && !s.wet) splash(v.pos.x, wy, v.pos.z, clamp(1.5 + Math.abs(Math.min(0, v.vy || 0)) * 0.25 + Math.hypot(v.vx, v.vz) * 0.08, 1.5, 4));
      s.wet = inW;
    } else if (v.health > 0) {
      // boats at speed: spray from both sides of the bow
      const spd = Math.hypot(v.vx, v.vz);
      if (spd > 5 && v.afloat !== false) {
        const rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw), wy = seaY(v.pos.x, v.pos.z);
        s.spray += (spd - 5) * dt * (sp.len < 8 ? 14 : 8);
        while (s.spray >= 1) {
          s.spray -= 1;
          const side = Math.random() < 0.5 ? -1 : 1, bx = v.pos.x + fx * sp.len * 0.3 + rx * side * sp.wid * 0.45, bz = v.pos.z + fz * sp.len * 0.3 + rz * side * sp.wid * 0.45;
          const out = rnd(1.5, 3.5) + spd * 0.12;
          W.parts.spray.emit(bx, wy + 0.1, bz, rx * side * out + v.vx * 0.5, rnd(1.5, 3) + spd * 0.08, rz * side * out + v.vz * 0.5, rnd(0.5, 0.9), 0.18, 0.5, 0.88, 0.93, 0.97, 1, 1, 0.6, 0.2);
          if (Math.random() < 0.3) W.parts.smoke.emit(bx, wy + 0.3, bz, rx * side * 1.5 + v.vx * 0.2, 0.6, rz * side * 1.5 + v.vz * 0.2, rnd(0.8, 1.4), 0.6, 2.4, 0.93, 0.95, 0.98, 0.45, 0, 1.5, 0.5);
        }
      }
    }
    s.y = v.pos.y;
  }
  // moving vehicles knock props out of the way just before they hit them (no dead stop on a jerrycan)
  function vehiclePushProps(v) {
    const spd = Math.sqrt(v.vx * v.vx + v.vz * v.vz); // (every vehicle, every frame: no Math.hypot call)
    if (spd < 1.2 || v.removed) return;
    const sp = v.spec, fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), r = sp.wid * 0.5, off = Math.max(0, sp.len / 2 - r), look = spd * 0.06;
    for (const g of W.zgroups) {
      if (Math.abs(g.x - v.pos.x) > g.r + 20 || Math.abs(g.z - v.pos.z) > g.r + 20) continue;
      for (const type in g.types) for (const pr of g.types[type].props) {
        if (pr.dead || Math.abs(pr.x - v.pos.x) > sp.len || Math.abs(pr.z - v.pos.z) > sp.len) continue;
        if (pr.y - pr.def.hy > v.pos.y + sp.hgt || pr.y + pr.def.hy < v.pos.y - 0.5) continue;
        const pr0 = Math.min(pr.def.hx, pr.def.hz) + 0.1;
        for (const k of [-1, 0, 1]) {
          const cx = v.pos.x + fx * off * k + v.vx * look / spd * 0.5, cz = v.pos.z + fz * off * k + v.vz * look / spd * 0.5;
          if (Math.hypot(pr.x - cx, pr.z - cz) > r + pr0 + look) continue;
          const nx = pr.x - v.pos.x, nz = pr.z - v.pos.z, nl = Math.hypot(nx, nz) || 1, m = pr.def.mass;
          const out = spd * 0.35;
          W.sim.hit(pr, spd * (pr.def.ex ? 1.2 : 2), (v.vx * 1.15 + nx / nl * out) * m, (1.2 + spd * 0.1) * m, (v.vz * 1.15 + nz / nl * out) * m, v.driver || null);
          v.vx *= 1 - 0.04 * m; v.vz *= 1 - 0.04 * m;
          break;
        }
      }
    }
  }

  // ---------- hooks into the game (chained, removed on stop) ----------
  function bulletHit(x, y, z, dir, def, shooter, hit) {
    if (!W) return;
    if (hit && hit.mat === 'water') splash(x, seaY(x, z), z, (def && def.dmg > 80) ? 0.6 : 0.3);
    // a shot that passes a lying body nudges it (the bullet stops on the ground just behind)
    for (const r of W.rags) {
      const p = r.rd.p;
      if (Math.abs(p[PI.pelvis * 3] - x) > 3 || Math.abs(p[PI.pelvis * 3 + 2] - z) > 3) continue;
      let best = -1, bd = 0.35;
      for (let i = 0; i < NP; i++) {
        const dx = p[i * 3] - x, dy = p[i * 3 + 1] - y, dz = p[i * 3 + 2] - z, t = dx * dir.x + dy * dir.y + dz * dir.z;
        if (t > 0.5 || t < -4) continue;
        const ex = dx - dir.x * t, ey = dy - dir.y * t, ez = dz - dir.z * t, d = Math.hypot(ex, ey, ez);
        if (d < bd) { bd = d; best = i; }
      }
      if (best >= 0) {
        const k = def && def.dmg > 80 ? 5 : 2.5;
        ragPush(r.rd, p[best * 3], p[best * 3 + 1], p[best * 3 + 2], dir.x * k, Math.max(0.5, dir.y * k), dir.z * k, 0.45);
        if (VG.FX) VG.FX.impact(p[best * 3], p[best * 3 + 1], p[best * 3 + 2], -dir.x, -dir.y, -dir.z, 'dummy');
      }
    }
  }
  function installHooks() {
    const G = W.G, F = VG.FX, V = VG.Vehicles, H = W.hooked = {};
    // bullets into the sea splash; bodies get nudged
    H.prevBullet = G.onBulletHit;
    H.bullet = function (x, y, z, dir, def, shooter, hit) {
      if (H.prevBullet) VG.safe('onBulletHit', () => H.prevBullet(x, y, z, dir, def, shooter, hit));
      VG.safe('phy-bullet', () => bulletHit(x, y, z, dir, def, shooter, hit));
    };
    G.onBulletHit = H.bullet;
    // water impacts: no dust and no floating decal (the splash replaces them); dummies: a cloth puff
    if (F && F.impact) {
      H.prevImpact = F.impact;
      H.impact = function (x, y, z, nx, ny, nz, mat, decal) {
        if (W && mat === 'water') return;
        if (W && mat === 'dummy') {
          for (let i = 0; i < 4; i++) W.parts.smoke.emit(x, y, z, nx * rnd(0.5, 1.5) + rnd(-0.3, 0.3), ny * 0.5 + rnd(0, 0.5), nz * rnd(0.5, 1.5) + rnd(-0.3, 0.3), rnd(0.5, 1), 0.08, 0.5, 0.5, 0.47, 0.4, 0.5, 0, 3, 0.3);
          return;
        }
        return H.prevImpact.apply(this, arguments);
      };
      F.impact = H.impact;
    }
    // soldiers that die in the Islands ragdoll instead of the canned topple
    if (G.applyKill) {
      H.prevKill = G.applyKill;
      H.kill = function (victim, attacker, def, head, dir, dist) {
        const was = victim && victim.alive;
        const r = H.prevKill.apply(this, arguments);
        if (W && was && Phys.autoRagdoll && victim && !victim.isPlayer && !victim.alive && victim.model && victim.bones) VG.safe('ragdoll', () => {
          const b = blasts.get(victim);
          let imp;
          if (b && W.t - b.t < 0.2) imp = { x: b.x, y: b.y, z: b.z, blast: true };
          else {
            const k = def && def.dmg > 80 ? 5 : 3, l = dir ? Math.hypot(dir.x, dir.z) || 1 : 1;
            imp = dir ? { x: dir.x / l * k, y: 0.6, z: dir.z / l * k, at: [victim.pos.x, victim.pos.y + (head ? 1.65 : 1.25), victim.pos.z] } : { x: 0, y: 0, z: 0 };
          }
          ragdoll(victim, imp);
        });
        return r;
      };
      G.applyKill = H.kill;
    }
    // jumping into the sea
    H.prevSwim = I.onSwim;
    H.swim = function (on) {
      if (H.prevSwim) VG.safe('swim', () => H.prevSwim(on));
      if (!W) return;
      W.swim = on;
      if (on && G.player) { const p = G.player.pos; splash(p.x, seaY(p.x, p.z), p.z, clamp(0.9 + Math.abs(Math.min(0, G.player.vel.y)) * 0.12, 0.9, 2.5)); }
    };
    I.onSwim = H.swim;
    // vehicles
    if (V) {
      H.prevDes = V.onDestroyed; H.des = function (v, why) { if (H.prevDes) VG.safe('vehicle-destroyed', () => H.prevDes(v, why)); VG.safe('phy-veh', () => vehicleDestroyed(v, why)); };
      V.onDestroyed = H.des;
      H.prevDam = V.onDamage; H.dam = function (v, a, why) { if (H.prevDam) VG.safe('vehicle-damage', () => H.prevDam(v, a, why)); VG.safe('phy-veh', () => vehicleDamaged(v, a, why)); };
      V.onDamage = H.dam;
    }
  }
  function removeHooks() {
    const H = W.hooked, G = W.G, F = VG.FX, V = VG.Vehicles;
    if (!H) return;
    // only undo a hook that is still ours; otherwise someone chained after us and our wrapper goes inert (W = null)
    if (G.onBulletHit === H.bullet) G.onBulletHit = H.prevBullet || null;
    if (F && F.impact === H.impact) F.impact = H.prevImpact;
    if (G.applyKill === H.kill) G.applyKill = H.prevKill;
    if (I.onSwim === H.swim) I.onSwim = H.prevSwim || null;
    if (V && V.onDestroyed === H.des) V.onDestroyed = H.prevDes || null;
    if (V && V.onDamage === H.dam) V.onDamage = H.prevDam || null;
  }

  // ---------- start / stop / tick ----------
  function start(world) {
    stop();
    const G = world.G;
    W = {
      world, scene: world.scene, G, gfx: world.gfx || 0, t: 0, windT: Math.random() * 1000, windBase: Math.random() * 6.283,
      rags: [], dummies: [], zgroups: [], own: [], clones: [], swim: false, swimT: 0,
      sim: Phys.makeSim(propEnv, 9001), parts: null, caps: null, range: null, removeUse: null,
    };
    Phys.active = true;
    const pc = W.gfx === 0 ? 0.5 : 1;
    W.parts = {
      spray: makeParts(W.scene, Math.round(900 * pc), dropTex(), false, false, 6),
      smoke: makeParts(W.scene, Math.round(700 * pc), puffTex(), false, false, 7),
      fire: makeParts(W.scene, Math.round(500 * pc), VG.Tex && VG.Tex.soft ? VG.Tex.soft() : puffTex(), true, true, 8),
    };
    // capsule bodies (fallback visuals), one instanced draw
    const capN = SEGS.length * (RAG_MAX + DUMMIES + 2);
    const capGeo = new THREE.CapsuleGeometry(0.5, 1, 3, 8), capMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
    const capMesh = new THREE.InstancedMesh(capGeo, capMat, capN);
    for (let i = 0; i < capN; i++) capMesh.setMatrixAt(i, ZERO);
    capMesh.setColorAt(0, new THREE.Color(1, 1, 1));
    capMesh.frustumCulled = false; capMesh.castShadow = W.gfx >= 1; capMesh.name = 'phyCapsules';
    W.scene.add(capMesh); W.own.push(capGeo, capMat);
    capMesh.count = 0;
    W.caps = { mesh: capMesh, free: [], dirty: false };
    for (let i = RAG_MAX + DUMMIES + 1; i >= 0; i--) W.caps.free.push(i);
    // the sim's callbacks
    const sim = W.sim;
    sim.onBoom = (x, y, z, ex, src) => VG.safe('phy-boom', () => onBoom(x, y, z, ex, src));
    sim.onBreak = (pr) => VG.safe('phy-break', () => { breakProp(pr); if (pr.box) { VG.Phys.remove(pr.box); pr.box = null; } writeProp(pr); });
    sim.onSettle = (pr) => { writeProp(pr); moveBox(pr); };
    sim.onSplash = (pr) => { const sp = Math.abs(pr.vy); if (sp > 1.5) splash(pr.x, seaY(pr.x, pr.z), pr.z, clamp(0.4 + sp * 0.08, 0.4, 1.6)); };
    VG.safe('phy-range', buildRange);
    VG.safe('phy-scatter', scatter);
    VG.safe('phy-meshes', buildMeshes);
    for (const pr of sim.props) propBox(pr);
    VG.safe('phy-trees', () => patchTrees(world.trees));
    installHooks();
    updateWind(0);
    Phys.props = sim.props; Phys.dummies = W.dummies; Phys.sim = sim;
  }
  function stop() {
    if (!W) return;
    const w = W;
    VG.safe('phy-unhook', removeHooks);
    if (w.removeUse) w.removeUse();
    for (const r of w.rags.slice()) if (!r.dummy && r.vis) r.vis.dispose();
    for (const dm of w.dummies) { if (dm.vis) dm.vis.dispose(); if (dm.box) VG.Phys.remove(dm.box); }
    for (const pr of w.sim.props) if (pr.box) { VG.Phys.remove(pr.box); pr.box = null; }
    for (const g of w.zgroups) for (const type in g.types) for (const im of g.types[type].all || []) { if (im.parent) im.parent.remove(im); im.dispose && im.dispose(); }
    if (w.caps) { w.caps.mesh.parent && w.caps.mesh.parent.remove(w.caps.mesh); w.caps.mesh.dispose && w.caps.mesh.dispose(); }
    for (const k in w.parts) w.parts[k].dispose();
    for (const o of w.own) o.dispose && o.dispose();
    for (const m of w.clones) m.dispose();
    W = null; Phys.active = false; Phys.props = []; Phys.dummies = []; Phys.sim = null;
    Phys.wind.x = Phys.wind.z = Phys.wind.speed = 0;
  }
  function tick(dt, real, G) {
    if (!W || !(dt > 0)) return;
    dt = Math.min(dt, 0.05);
    W.t += dt;
    const cam = G.camera.position;
    updateWind(dt);
    // props: due explosions, flying bodies, burning fuses
    W.sim.step(dt);
    for (const pr of W.sim.props) {
      if (pr.dead) { if (!pr.hid) { pr.hid = true; writeProp(pr); if (pr.box) { VG.Phys.remove(pr.box); pr.box = null; } } continue; }
      if (!pr.sleep) { // nudged props stay shootable; fast flying ones drop their box (cars and people pass)
        writeProp(pr);
        if (Math.hypot(pr.vx, pr.vy, pr.vz) < 4) moveBox(pr); else if (pr.box) { VG.Phys.remove(pr.box); pr.box = null; }
      }
      if (pr.armed && pr.burnT > 0) { pr.burnT -= dt; burn(pr.x, pr.y + pr.def.hy, pr.z, 0.5, dt, 6); }
      if (pr.hiss > 0) { pr.hiss -= dt; W.parts.smoke.emit(pr.x, pr.y + pr.def.hy * 0.6, pr.z, rnd(-2, 2), rnd(0.5, 2), rnd(-2, 2), 0.6, 0.1, 0.8, 0.92, 0.93, 0.95, 0.5, 0, 2, 0.3); }
    }
    // the player shoves light props walking into them
    const p = G.player;
    if (p && p.alive && !G.driving && p.vel) {
      const sp = Math.hypot(p.vel.x, p.vel.z);
      if (sp > 0.8) for (const pr of W.sim.props) {
        if (pr.dead || pr.def.mass > 0.85 || Math.abs(pr.x - p.pos.x) > 1.2 || Math.abs(pr.z - p.pos.z) > 1.2 || Math.abs(pr.y - pr.def.hy - p.pos.y) > 0.6) continue;
        const d = Math.hypot(pr.x - p.pos.x, pr.z - p.pos.z);
        if (d < (p.radius || 0.35) + Math.max(pr.def.hx, pr.def.hz) + 0.12) {
          const nx = (pr.x - p.pos.x) / (d || 1), nz = (pr.z - p.pos.z) / (d || 1), k = Math.max(sp, 2) * 0.8 * pr.def.mass;
          W.sim.hit(pr, 0, nx * k, 0.6 * pr.def.mass, nz * k, p);
        }
      }
    }
    for (const g of W.zgroups) {
      const d = Math.hypot(g.x - cam.x, g.z - cam.z), vis = d < g.r + 450, lod = d < g.r * 0.5 + 140 ? 1 : 0;
      for (const type in g.types) {
        const tg = g.types[type];
        if (tg.dirty) finishTG(tg);
        const hi = lod === 1 && tg.meshes.length > 0;
        tg.fb.visible = vis && !hi;
        for (const im of tg.meshes) im.visible = vis && hi;
      }
    }
    // vehicles
    const V = VG.Vehicles;
    if (V && V.list) for (const v of V.list) { if (v.removed) continue; vehiclePushProps(v); vehicleTick(v, dt, cam); }
    // ragdolls (near ones only) and the range
    for (const r of W.rags.slice()) {
      const pv = r.rd.p, far = Math.hypot(pv[PI.pelvis * 3] - cam.x, pv[PI.pelvis * 3 + 2] - cam.z) > 220;
      if (r.actor && W.t - r.born > 25) { freeRag(r); continue; }
      if (far || r.rd.sleep) continue;
      ragStep(r.rd, dt, ragEnv);
      if (r.vis) r.vis.sync(r.rd.p);
    }
    for (const dm of W.dummies) updateDummy(dm, dt);
    // swimming: little splashes as you swim
    if (W.swim && p && p.alive && Math.hypot(p.vel.x, p.vel.z) > 1) {
      W.swimT -= dt;
      if (W.swimT <= 0) { W.swimT = 0.35; splash(p.pos.x - Math.sin(p.yaw) * 0.5, seaY(p.pos.x, p.pos.z), p.pos.z - Math.cos(p.yaw) * 0.5, 0.22); }
    }
    // destroyed props come back after a while, out of sight
    for (const pr of W.sim.props) {
      if (!pr.dead || W.sim.time - pr.deadAt < 150 || Math.hypot(pr.hx0 - cam.x, pr.hz0 - cam.z) < 90) continue;
      Object.assign(pr, { x: pr.hx0, y: pr.hy0, z: pr.hz0, q: Phys.qYaw(pr.yaw0), vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, hp: pr.def.hp, dead: false, armed: false, sleep: true, burnT: 0, hiss: 0, hid: false, fuse: undefined, wet: false, restT: 0, age: 0 });
      writeProp(pr); propBox(pr);
    }
    const gl = (W.G.renderer && W.G.renderer.domElement && W.G.renderer.domElement.height) || root.innerHeight || 720;
    for (const k in W.parts) W.parts[k].update(dt, Phys.wind, G.camera, gl);
  }
  // dev / screenshots: advance the physics without rendering (FX smoke too)
  Phys._advance = function (sec, step) {
    const G = VG.Game; if (!W || !G) return;
    const h = step || 1 / 30;
    for (let t = 0; t < sec; t += h) { tick(h, h, G); if (VG.FX && VG.FX.update) VG.FX.update(h); }
  };
  Phys._state = () => (W ? { rags: W.rags.length, dummies: W.dummies.map((d) => d.state), props: W.sim.props.length, awake: W.sim.awake(), dead: W.sim.props.filter((p) => p.dead).length, range: W.range, parts: { spray: W.parts.spray.live, smoke: W.parts.smoke.live, fire: W.parts.fire.live } } : null);

  I.hooks.push({ name: 'physics', start, stop, tick });
})(typeof window !== 'undefined' ? window : globalThis);
