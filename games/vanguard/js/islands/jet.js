// Jet (task 8): the Baaz fighter jet (baaz = hawk), an original single-seat design flown by the player, and the air
// guard's AI jets that come after a player who causes trouble in one. It is a VG.Vehicles kind ('fighter') and an
// air.js aircraft (air 'plane', fighter: true): air.js spawns, parks, places and crashes it like the other planes and
// hands the flying, the model and the cockpit to this module (VG.Air.Jet).
//
// Pure part (also runs in node, see test/islands-jet.test.js):
//   VG.Air.Jet.SPEC, MSL, LOCK, LOADOUT, Q (quaternion helpers)
//   makeJet(x, y, z, yaw) -> state;  jetStep(v, inp, dt, env) -> impact speed (v.crashed names a crash)
//     inp {pitch -1..1 (+ nose up), roll -1..1 (+ right), yaw -1..1 (+ nose right), thr -1..1 (throttle change per s)
//          or throttle 0..1, ab (afterburner held), brake (wheel brakes on the ground, airbrake in the air)}
//     v.gearUp / v.flapsOn are set by the pilot; v.gear / v.flaps (0..1) move toward them
//     env as air.js: {ground(x, z, y), water(x, z) -> depth, boxes(x0, z0, x1, z1), bounds}
//   autopilot(v, tx, ty, tz, tvx, tvy, tvz, env, out) -> inputs that chase a point (the AI jets)
//   lockStep(L, shooter, cands, dt) -> lock state; makeMissile(...), missileStep(m, dt, decoys, ground) -> event
//   makeStores(), useStore(st, kind, n), rearmStep(st, dt, ok) -> full; bombStep(b, dt, ground) -> hit
//   findStrip(grid, opts) -> a clear take-off run (and a shelter spot behind it) on an occupancy grid
// Runtime (browser, Islands hook 'jet'): the model (≤ 7 draw calls: body, canopy, gear, lights, stores, flame, heat
// haze), the chase and cockpit cameras and the HUD, the cannon, heat-seeking missiles with lock-on, bombs, flares,
// afterburner, sonic boom, contrails, damage smoke / fire / loss of control, the ejection seat (air.js parachute),
// rearming at the airport apron and the Rangpur shelter, the air guard's jets at trouble 4-5, touch buttons.
//
// Controls (keyboard; default keys, rebinding follows the action they share):
//   W/S pitch (S pulls), A/D roll, Q/E rudder; on the ground W throttles up and lifts off by itself past ~245 km/h.
//   SHIFT throttle up (hold at 100 % = afterburner), C throttle down, SPACE wheel brakes / airbrake, G gear, H flaps,
//   left mouse cannon, right mouse (or 2) missile (hold the target in the HUD circle until the tone is steady),
//   B (or 3) bomb, X flares, T next target, V cockpit / chase view, F exit (in the air: eject).
//   [touch: stick pitch/roll, FIRE cannon, MSL, BOMB, FLARE, AB (hold), BRK (hold), GEAR, VIEW, USE = exit / eject]
(function (root) {
  const VG = root.VG = root.VG || {};
  const AIR = VG.Air = VG.Air || {};
  const J = AIR.Jet = AIR.Jet || {};
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const G0 = 9.81;

  // ---------- the airframe ----------
  // thrust / abThrust: m/s² at full military power / extra with the afterburner; vmax / vAB: level top speeds (drag balances);
  // vRot: nose comes up; vLift: lift carries the weight on the take-off roll; vStall: slower than this it stalls (flaps
  // lower it); pitchRate / rollRate / yawRate: rad/s at full stick; gMax / gMin: load limits; aoaMax: stall angle of attack
  const SPEC = {
    name: 'Baaz fighter jet', bn: 'বাজ যুদ্ধবিমান', air: 'plane', fighter: true, jet: true, max: 395, len: 15.2, wid: 1.7, hgt: 4.4, span: 9.4,
    mass: 3, hp: 260, cam: 17, seatY: 2.1,
    thrust: 9, abThrust: 11, vmax: 265, vAB: 395, vRot: 66, vLift: 74, vStall: 58, pitchRate: 1.7, rollRate: 4.0, yawRate: 0.45,
    gMax: 10, gMin: -3.5, aoaMax: 0.42, groundTurn: 0.65, brake: 11, ceiling: 3000, boom: 333, groundPitch: 0.22,
    // [radius, h0, h1] wall probes (heights above the wheels)
    probe: { nose: [0.9, 0.7, 2.4], wing: [0.6, 1.0, 2.2], tail: [1.0, 0.9, 4.2] },
  };
  J.SPEC = SPEC;
  if (AIR.SPECS) AIR.SPECS.fighter = SPEC;
  if (VG.Vehicles && VG.Vehicles.define) VG.Vehicles.define('fighter', SPEC);

  // ---------- quaternions [x, y, z, w] (no allocation: every function writes into out) ----------
  const Q = {
    set(o, x, y, z, w) { o[0] = x; o[1] = y; o[2] = z; o[3] = w; return o; },
    mul(a, b, o) { // o = a * b
      const ax = a[0], ay = a[1], az = a[2], aw = a[3], bx = b[0], by = b[1], bz = b[2], bw = b[3];
      o[0] = aw * bx + ax * bw + ay * bz - az * by; o[1] = aw * by - ax * bz + ay * bw + az * bx;
      o[2] = aw * bz + ax * by - ay * bx + az * bw; o[3] = aw * bw - ax * bx - ay * by - az * bz;
      return o;
    },
    axis(o, x, y, z, a) { const s = Math.sin(a / 2); o[0] = x * s; o[1] = y * s; o[2] = z * s; o[3] = Math.cos(a / 2); return o; },
    norm(o) { const l = Math.hypot(o[0], o[1], o[2], o[3]) || 1; o[0] /= l; o[1] /= l; o[2] /= l; o[3] /= l; return o; },
    rot(q, x, y, z, o) { // o = q · (x, y, z)
      const qx = q[0], qy = q[1], qz = q[2], qw = q[3];
      const tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
      o[0] = x + qw * tx + qy * tz - qz * ty; o[1] = y + qw * ty + qz * tx - qx * tz; o[2] = z + qw * tz + qx * ty - qy * tx;
      return o;
    },
    inv(q, x, y, z, o) { // o = q⁻¹ · (x, y, z)
      const qx = -q[0], qy = -q[1], qz = -q[2], qw = q[3];
      const tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
      o[0] = x + qw * tx + qy * tz - qz * ty; o[1] = y + qw * ty + qz * tx - qx * tz; o[2] = z + qw * tz + qx * ty - qy * tx;
      return o;
    },
    // three.js Euler (pitch, yaw, -bank, 'YXZ') as a quaternion: yaw about y, then pitch about x, then roll about z
    ypr(o, yaw, pitch, bank) {
      const cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2), cp = Math.cos(pitch / 2), sp = Math.sin(pitch / 2), cr = Math.cos(-bank / 2), sr = Math.sin(-bank / 2);
      o[0] = cy * sp * cr + sy * cp * sr; o[1] = sy * cp * cr - cy * sp * sr; o[2] = cy * cp * sr - sy * sp * cr; o[3] = cy * cp * cr + sy * sp * sr;
      return o;
    },
  };
  J.Q = Q;
  const _a = [0, 0, 0, 1], _b = [0, 0, 0, 1], _f = [0, 0, 0], _u = [0, 0, 0], _r = [0, 0, 0], _t = [0, 0, 0];
  // forward (F), up (U), right (R) of an orientation, and the Euler angles the rest of the game reads (yaw, pitch, bank)
  function axes(v) {
    const q = v.q;
    Q.rot(q, 0, 0, -1, v.F); Q.rot(q, 0, 1, 0, v.U); Q.rot(q, 1, 0, 0, v.R);
    v.pitch = Math.asin(clamp(v.F[1], -1, 1));
    if (Math.abs(v.F[1]) < 0.9999) v.yaw = Math.atan2(-v.F[0], -v.F[2]);
    v.bank = Math.atan2(-v.R[1], v.U[1]);
  }
  J.axes = axes;

  function makeJet(x, y, z, yaw) {
    const v = {
      kind: 'fighter', spec: SPEC, pos: { x, y, z }, yaw: yaw || 0, pitch: 0, roll: 0, bank: 0, q: Q.ypr([0, 0, 0, 1], yaw || 0, 0, 0),
      F: [0, 0, -1], U: [0, 1, 0], R: [1, 0, 0], vx: 0, vy: 0, vz: 0, speed: 0, thr: 0, ab: 0, brakeA: 0, gear: 1, gearUp: false, flaps: 0, flapsOn: false,
      g: 1, aoa: 0, stall: false, onGround: true, afloat: false, sunk: false, edge: false, health: SPEC.hp, landed: 0, crashed: null, belly: false,
      t: 0, sink: 0, steer: 0, propA: 0, spool: 0, mach: 0, wobble: 0,
    };
    axes(v);
    return v;
  }
  J.makeJet = makeJet;

  // ---------- flight model ----------
  // Arcade but physical in the ways a player feels: thrust along the nose, drag (gear, flaps and airbrake add to it),
  // gravity, and lift that turns the flight path toward the nose as fast as the wing allows (lift falls off below the
  // stall speed and past the stall angle; it never exceeds gMax). The pilot commands rotation rates in the jet's own
  // axes (loops and rolls work in any attitude); the pitch rate is capped by the G limit; the nose weathervanes into the
  // airflow, so a stalled jet drops its nose and flies again once it has speed.
  const _w = [0, 0, 0];
  function stallSpeed(v) { return v.spec.vStall * (1 - 0.16 * v.flaps); }
  function jetStep(v, inp, dt, env) {
    const s = v.spec, dead = v.health <= 0 || v.sunk;
    v.t += dt;
    if (inp.throttle !== undefined) v.thr = clamp(inp.throttle, 0, 1);
    else v.thr = clamp(v.thr + clamp(inp.thr || 0, -1, 1) * 0.7 * dt, 0, 1);
    const hurt = clamp(1 - v.health / s.hp, 0, 1);
    if (dead) v.thr = 0;
    const abWant = !dead && inp.ab && v.thr > 0.98 && hurt < 0.85 ? 1 : 0;
    v.ab += clamp(abWant - v.ab, -3 * dt, 2 * dt);
    v.brakeA += clamp((inp.brake && !v.onGround ? 1 : 0) - v.brakeA, -2 * dt, 2 * dt);
    v.gear += clamp((v.gearUp && !v.onGround ? 0 : v.belly ? 0 : 1) - v.gear, -dt / 2.2, dt / 2.2);
    v.flaps += clamp((v.flapsOn ? 1 : 0) - v.flaps, -dt / 1.5, dt / 1.5);
    let pit = clamp(inp.pitch || 0, -1, 1), rol = clamp(inp.roll || 0, -1, 1), yw = clamp(inp.yaw || 0, -1, 1);
    // a jet whose pilot ejected rolls off and noses down
    if (v.ejected && !v.onGround) { pit = -0.25; rol = 0.45; yw = 0; }
    // a badly hit jet fights the pilot: the controls wander, then it rolls away by itself when it is done for
    if (hurt > 0.6 || dead) {
      v.wobble += dt;
      const k = dead ? 1 : (hurt - 0.6) / 0.4;
      pit = clamp(pit * (1 - 0.6 * k) + Math.sin(v.wobble * 1.7) * 0.5 * k - (dead ? 0.4 : 0), -1, 1);
      rol = clamp(rol * (1 - 0.7 * k) + Math.sin(v.wobble * 0.9 + 1) * 0.6 * k + (dead ? 0.7 : 0), -1, 1);
    }
    const vst = stallSpeed(v);
    // thrust, drag (k from the clean top speed), rolling resistance and brakes on the ground
    const kD = s.thrust / (s.vmax * s.vmax) * (1 + 0.55 * v.gear + 0.25 * v.flaps + 2.2 * v.brakeA);
    const ceil = clamp(1 - (v.pos.y - s.ceiling) / 400, 0, 1);
    const T = (s.thrust * v.thr * (1 - 0.5 * hurt) + s.abThrust * v.ab) * ceil;
    if (v.onGround) {
      let sp = v.speed + (T - kD * v.speed * v.speed - 0.25 - (inp.brake ? s.brake : 0) - (v.belly ? 7 : 0) - (v.thr < 0.02 && v.speed < 4 ? 1.5 : 0)) * dt;
      v.speed = Math.max(0, sp);
      // nose-wheel steering and rudder (strongest slow); the nose comes up past the rotation speed
      if (!v.belly) v.yaw -= clamp(rol + yw, -1, 1) * s.groundTurn * clamp(v.speed / 5, 0, 1) * (1 - 0.8 * clamp(v.speed / s.vRot, 0, 1)) * dt;
      let pitch = v.pitch;
      if (v.speed > s.vRot && pit > 0 && !v.belly) pitch = clamp(pitch + pit * 0.6 * dt, 0, s.groundPitch);
      else pitch += (0 - pitch) * Math.min(1, dt * 2.5);
      Q.ypr(v.q, v.yaw, pitch, 0);
      axes(v);
      const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
      v.vx = fx * v.speed; v.vz = fz * v.speed; v.vy = 0;
      // lift-off: lift carries the weight once fast enough with the nose up
      const lr = (v.speed / s.vLift) * (v.speed / s.vLift) * (1 + v.pitch * 1.6);
      if (lr >= 1 && v.pitch > 0.04 && !v.belly) {
        v.onGround = false;
        v.vx = v.F[0] * v.speed; v.vy = v.F[1] * v.speed; v.vz = v.F[2] * v.speed;
      }
      v.stall = false; v.aoa = 0; v.g = 1;
    } else {
      // pilot: rotation rates in the jet's axes; the G limit caps the pitch rate (lift can only turn the path so fast)
      const auth = clamp(v.speed / vst, 0.25, 1);
      const sp = Math.max(v.speed, 30);
      let pr = pit * s.pitchRate * auth;
      pr = clamp(pr, s.gMin * G0 / sp, s.gMax * G0 / sp);
      _w[0] = pr; _w[1] = -yw * s.yawRate * auth; _w[2] = -rol * s.rollRate * auth;
      const wl = Math.hypot(_w[0], _w[1], _w[2]);
      if (wl > 1e-6) { Q.axis(_a, _w[0] / wl, _w[1] / wl, _w[2] / wl, wl * dt); Q.mul(v.q, _a, v.q); Q.norm(v.q); }
      axes(v);
      // forces
      let vx = v.vx, vy = v.vy, vz = v.vz;
      let spd = Math.hypot(vx, vy, vz) || 1e-3;
      const dx = vx / spd, dy = vy / spd, dz = vz / spd;
      const drag = kD * spd * spd;
      // the most lift the wing has: 1 g at the stall speed, growing with the square of the speed up to gMax
      const aoa0 = Math.acos(clamp(dx * v.F[0] + dy * v.F[1] + dz * v.F[2], -1, 1));
      const capG = Math.min(s.gMax, (spd / vst) * (spd / vst)) * (aoa0 > s.aoaMax ? 0.35 : 1);
      // 1 g of it along the jet's up axis (square to the path) holds the weight in level flight; banked, it turns the jet
      const l1 = Math.min(1, capG) * G0, ud = v.U[0] * dx + v.U[1] * dy + v.U[2] * dz;
      const lx = v.U[0] - ud * dx, ly = v.U[1] - ud * dy, lz = v.U[2] - ud * dz;
      vx += (v.F[0] * T - dx * drag + lx * l1) * dt; vy += (v.F[1] * T - dy * drag + ly * l1 - G0) * dt; vz += (v.F[2] * T - dz * drag + lz * l1) * dt;
      // the ceiling: thin air pushes it back down
      if (v.pos.y > s.ceiling) vy -= (v.pos.y - s.ceiling) * 0.03 * dt;
      spd = Math.hypot(vx, vy, vz) || 1e-3;
      let ex = vx / spd, ey = vy / spd, ez = vz / spd;
      // the rest of the lift turns the path toward the nose (the pilot's pull), up to gMax in all
      const cosA = clamp(ex * v.F[0] + ey * v.F[1] + ez * v.F[2], -1, 1), aoa = Math.acos(cosA);
      const want = aoa * (1 - Math.exp(-3.5 * dt)), cap = Math.max(0, capG * G0 - l1) / spd * dt;
      const turn = Math.min(want, cap);
      if (aoa > 1e-6 && turn > 0) {
        // rotate the path direction toward F by 'turn' (in the plane of the two)
        let px = v.F[0] - ex * cosA, py = v.F[1] - ey * cosA, pz = v.F[2] - ez * cosA;
        const pl = Math.hypot(px, py, pz) || 1; px /= pl; py /= pl; pz /= pl;
        const c = Math.cos(turn), sn = Math.sin(turn);
        const nx = ex * c + px * sn, ny = ey * c + py * sn, nz = ez * c + pz * sn;
        // load factor: lift acceleration along the jet's up axis, in g
        v.g = ((nx - ex) * v.U[0] + (ny - ey) * v.U[1] + (nz - ez) * v.U[2]) * spd / dt / G0 + l1 * (lx * v.U[0] + ly * v.U[1] + lz * v.U[2]) / G0;
        ex = nx; ey = ny; ez = nz;
      } else v.g = l1 * (lx * v.U[0] + ly * v.U[1] + lz * v.U[2]) / G0;
      v.aoa = Math.acos(clamp(ex * v.F[0] + ey * v.F[1] + ez * v.F[2], -1, 1));
      v.stall = spd < vst || aoa > s.aoaMax;
      // weathervane: the nose swings into the airflow (strongly when stalled)
      const trim = 0;
      if (v.aoa > trim + 0.01) {
        let ax = v.F[1] * ez - v.F[2] * ey, ay = v.F[2] * ex - v.F[0] * ez, az = v.F[0] * ey - v.F[1] * ex;
        const al = Math.hypot(ax, ay, az);
        if (al > 1e-6) {
          ax /= al; ay /= al; az /= al;
          const k = (v.stall ? 1.6 : 0.35) * clamp(spd / 60, 0.3, 1.5), ex2 = v.aoa - trim;
          Q.axis(_b, ax, ay, az, Math.min(ex2, k * ex2 * dt + (v.stall ? 0.4 * dt : 0)));
          Q.mul(_b, v.q, v.q); Q.norm(v.q); axes(v);
        }
      }
      v.vx = ex * spd; v.vy = ey * spd; v.vz = ez * spd; v.speed = spd;
    }
    v.mach = v.speed / 340;
    v.edge = jetEdge(v, env, dt);
    // move in sub-steps no longer than 2 m (walls, ground)
    const n = Math.max(1, Math.ceil(v.speed * dt / 2));
    let crash = 0;
    v.landed = 0;
    for (let i = 0; i < n && !crash; i++) {
      v.pos.x += v.vx * dt / n; v.pos.y += v.vy * dt / n; v.pos.z += v.vz * dt / n;
      crash = jetContact(v, env);
    }
    if (!(isFinite(v.pos.x) && isFinite(v.pos.y) && isFinite(v.pos.z) && isFinite(v.vx) && isFinite(v.vy) && isFinite(v.vz))) {
      const L = v.last || [0, 300, 0]; v.pos.x = L[0]; v.pos.y = L[1]; v.pos.z = L[2]; v.vx = v.vy = v.vz = 0; v.speed = 0; Q.ypr(v.q, v.yaw || 0, 0, 0); axes(v);
    } else { const L = v.last || (v.last = [0, 0, 0]); L[0] = v.pos.x; L[1] = v.pos.y; L[2] = v.pos.z; }
    return crash;
  }
  J.jetStep = jetStep;
  // the edge of the world: a wide soft wall that turns the jet back toward the middle (fast jets need room)
  const JEDGE = 700;
  function jetEdge(v, env, dt) {
    const b = env.bounds; if (!b) return false;
    const ox = Math.max(b.x0 + JEDGE - v.pos.x, 0) - Math.max(v.pos.x - (b.x1 - JEDGE), 0);
    const oz = Math.max(b.z0 + JEDGE - v.pos.z, 0) - Math.max(v.pos.z - (b.z1 - JEDGE), 0);
    v.pos.x = clamp(v.pos.x, b.x0 + 30, b.x1 - 30); v.pos.z = clamp(v.pos.z, b.z0 + 30, b.z1 - 30);
    if (!ox && !oz) return false;
    if (v.onGround) return true;
    // turn the flight path toward the middle of the map (yaw the jet and its velocity about the world's up axis)
    const tx = -v.pos.x, tz = -v.pos.z, cross = v.vz * tx - v.vx * tz, dot = v.vx * tx + v.vz * tz;
    if (dot > 0 && Math.abs(cross) < 0.2 * Math.hypot(v.vx, v.vz) * Math.hypot(tx, tz)) return true; // already heading in
    const rate = clamp(Math.hypot(ox, oz) / JEDGE, 0.2, 1) * 0.8 * (cross >= 0 ? 1 : -1) * dt;
    Q.axis(_a, 0, 1, 0, rate); Q.mul(_a, v.q, v.q); Q.norm(v.q);
    const c = Math.cos(rate), sn = Math.sin(rate), vx = v.vx, vz = v.vz;
    v.vx = vx * c + vz * sn; v.vz = -vx * sn + vz * c;
    axes(v);
    return true;
  }
  // circles [x, z, r, h0, h1] against boxes: push out, return the worst impact speed
  function wallHits(v, env, P) {
    let worst = 0;
    for (let k = 0; k < 4; k++) {
      const hl = v.spec.len / 2, hs = v.spec.span / 2, fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw);
      const pr = k === 0 ? P.nose : k === 3 ? P.tail : P.wing;
      const cx = v.pos.x + (k === 0 ? fx * hl : k === 3 ? -fx * hl : k === 1 ? rx * hs : -rx * hs), cz = v.pos.z + (k === 0 ? fz * hl : k === 3 ? -fz * hl : k === 1 ? rz * hs : -rz * hs);
      const r = pr[0], list = env.boxes(cx - r, cz - r, cx + r, cz + r);
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        if (b.dead || b.vehicle || b.y1 < v.pos.y + pr[1] || b.y0 > v.pos.y + pr[2]) continue;
        const nx = clamp(cx, b.x0, b.x1), nz = clamp(cz, b.z0, b.z1), d = Math.hypot(cx - nx, cz - nz);
        if (d >= r) continue;
        worst = Math.max(worst, v.speed);
      }
    }
    return worst;
  }
  function jetContact(v, env) {
    const s = v.spec;
    if (v.pos.y < 220 && env.boxes) {
      const hit = wallHits(v, env, s.probe);
      if (hit > 0) {
        if (v.speed > 12) { v.crashed = 'wall'; const sp = v.speed; v.speed *= 0.15; v.vx *= 0.15; v.vy *= 0.15; v.vz *= 0.15; return sp; }
        // taxied into something: back off and stop
        v.pos.x -= v.vx * 0.05; v.pos.z -= v.vz * 0.05; v.speed = 0; v.vx = v.vz = 0;
      }
    }
    const depth = env.water ? env.water(v.pos.x, v.pos.z) : -1;
    const g = env.ground(v.pos.x, v.pos.z, v.pos.y), floor = depth > 0.6 ? Math.max(g, -0.6) : g;
    if (!v.onGround) {
      if (v.pos.y > floor) return 0;
      const down = -v.vy, hs = Math.hypot(v.vx, v.vz);
      v.pos.y = floor;
      if (depth > 0.6) { // into the sea
        const imp = Math.hypot(hs, down);
        v.sunk = true; v.onGround = true; v.afloat = true; v.thr = 0; v.ab = 0; v.speed *= 0.2; v.vx *= 0.2; v.vz *= 0.2; v.vy = 0;
        if (imp > 14) { v.crashed = 'water'; return imp; }
        return 0;
      }
      const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
      const ahead = env.ground(v.pos.x + fx * s.len * 0.5, v.pos.z + fz * s.len * 0.5, v.pos.y + 3);
      const level = v.pitch > -0.14 && Math.abs(v.bank) < 0.42 && ahead <= v.pos.y + 1.5 && v.U[1] > 0.5;
      if (level && down < 7 && v.gear > 0.9 && hs < 120) { // a landing
        v.onGround = true; v.landed = Math.max(0.01, down); v.speed = hs; v.vy = 0; v.gearUp = false; v.belly = false;
        v.pitch = clamp(v.pitch, 0, s.groundPitch); Q.ypr(v.q, v.yaw, v.pitch, 0); axes(v);
        return 0;
      }
      if (level && down < 6 && hs < 110) { // wheels up: a belly landing (sparks, damage, a long scrape)
        v.onGround = true; v.belly = true; v.landed = Math.max(0.01, down); v.speed = hs; v.vy = 0;
        Q.ypr(v.q, v.yaw, 0, 0); axes(v);
        return 8 + hs * 0.12;
      }
      v.crashed = 'ground';
      const imp = Math.max(down, hs * 0.5, 20);
      v.onGround = true; v.speed *= 0.15; v.vx *= 0.15; v.vz *= 0.15; v.vy = 0;
      Q.ypr(v.q, v.yaw, Math.max(-0.2, Math.min(v.pitch, 0.2)), v.bank * 0.3); axes(v);
      return imp;
    }
    // rolling: follow the ground; roll off an edge into the air
    if (v.pos.y > floor + 1.2) { v.onGround = false; return 0; }
    if (floor > v.pos.y + 1.2 && v.speed > 9) { v.crashed = 'ground'; const sp = v.speed; v.speed = 0; v.vx = v.vz = 0; return sp; }
    v.pos.y = floor;
    if (depth > 0.6) { v.sunk = true; v.thr = 0; v.ab = 0; v.speed *= 0.5; }
    return 0;
  }
  J.jetContact = jetContact;

  // ---------- AI pilot: bank-to-turn pursuit with ground avoidance ----------
  const _d = [0, 0, 0];
  function autopilot(v, tx, ty, tz, tvx, tvy, tvz, env, out) {
    out = out || {};
    const s = v.spec;
    // lead the target by the time a cannon round (or the jet) needs to get there
    let dx = tx - v.pos.x, dy = ty - v.pos.y, dz = tz - v.pos.z;
    const dist = Math.hypot(dx, dy, dz) || 1, tl = clamp(dist / 900, 0, 1.5);
    dx += (tvx || 0) * tl; dy += (tvy || 0) * tl; dz += (tvz || 0) * tl;
    // keep clear of the ground: below the safe height (more when fast and diving) the target point is lifted
    const floor = Math.max(env.ground(v.pos.x, v.pos.z, v.pos.y + 400), 0);
    const look = env.ground(v.pos.x + v.vx * 3, v.pos.z + v.vz * 3, v.pos.y + 400);
    const safe = Math.max(floor, look, 0) + 90 + Math.max(0, -v.vy) * 3;
    const low = v.pos.y < safe;
    const l = Math.hypot(dx, dy, dz) || 1;
    dx /= l; dy /= l; dz /= l;
    if (low) { dy = Math.max(dy, 0.55); const h = Math.hypot(dx, dz) || 1, k = Math.sqrt(1 - dy * dy) / h; dx *= k; dz *= k; }
    else if (v.pos.y + dy * 600 < safe) dy = Math.max(dy, -0.05);
    // into the jet's frame: x right, y up, -z ahead
    Q.inv(v.q, dx, dy, dz, _d);
    const rx = _d[0], ry = _d[1], fz = -_d[2];
    const off = Math.atan2(Math.hypot(rx, ry), fz); // angle off the nose
    // roll so that the target is "above" (in the lift plane), then pull; small offsets: just pull / push and rudder
    let roll = 0, pitch = 0;
    if (off < 0.06) { pitch = clamp(ry * 8, -0.4, 0.6); roll = clamp(-v.bank * 1.5, -0.6, 0.6); }
    else {
      const rollErr = Math.atan2(rx, ry);
      roll = clamp(rollErr * 2.2, -1, 1);
      pitch = Math.abs(rollErr) < 1.1 ? clamp(off * 3, 0.1, 1) : 0.15;
      if (low) { roll = clamp(-v.bank * 2, -1, 1); pitch = 1; } // wings level and climb
    }
    out.pitch = pitch; out.roll = roll; out.yaw = clamp(rx * 4, -1, 1) * (off < 0.3 ? 1 : 0);
    // speed: afterburner to close a long gap or when slow; close behind, throttle back (and the airbrake when closing fast)
    const closing = (v.vx - (tvx || 0)) * (tx - v.pos.x) / dist + (v.vy - (tvy || 0)) * (ty - v.pos.y) / dist + (v.vz - (tvz || 0)) * (tz - v.pos.z) / dist;
    out.throttle = dist > 900 || off > 1.2 ? 1 : clamp(0.35 + dist / 1500, 0.35, 1);
    out.ab = !low && (dist > 1400 || v.speed < s.vStall * 1.8) || (low && v.speed < 120);
    out.brake = !low && dist < 450 && closing > 60 && off < 0.6;
    if (dist < 160 && off < 0.5 && !low) { out.roll = clamp(-v.bank + 1, -1, 1); out.pitch = 0.8; out.throttle = 1; } // too close: break away
    out.off = off; out.dist = dist;
    return out;
  }
  J.autopilot = autopilot;

  // ---------- weapons: lock-on, missiles, bombs, stores ----------
  // LOCK: the seeker looks along the nose: a target inside CONE (rad) and RANGE (m) for TIME s is locked;
  // out of the cone for longer than GRACE it is lost
  const LOCK = { CONE: 0.21, RANGE: 2800, TIME: 1.1, GRACE: 0.5, MIN: 120 };
  J.LOCK = LOCK;
  function newLock() { return { target: null, t: 0, lost: 0, state: 'none', off: 0 }; }
  J.newLock = newLock;
  // shooter {pos, F}; cands: [{pos, alive, ...}] (anything with a position); los(x, y, z, tx, ty, tz) optional
  function lockStep(L, sh, cands, dt, los) {
    let best = null, bo = LOCK.CONE;
    for (let i = 0; i < cands.length; i++) {
      const c = cands[i];
      if (!c || c.alive === false || c === sh) continue;
      const dx = c.pos.x - sh.pos.x, dy = c.pos.y - sh.pos.y, dz = c.pos.z - sh.pos.z, d = Math.hypot(dx, dy, dz);
      if (d > LOCK.RANGE || d < LOCK.MIN) continue;
      const off = Math.acos(clamp((dx * sh.F[0] + dy * sh.F[1] + dz * sh.F[2]) / d, -1, 1));
      const keep = c === L.target ? LOCK.CONE * 1.6 : LOCK.CONE; // a held target is easier to keep than to get
      if (off > keep) continue;
      if (los && !los(sh.pos.x, sh.pos.y, sh.pos.z, c.pos.x, c.pos.y + 1, c.pos.z)) continue;
      const score = off - (c === L.target ? 0.1 : 0);
      if (score < bo || !best) { bo = score; best = c; L.off = off; }
    }
    if (best && best === L.target) { L.t += dt; L.lost = 0; }
    else if (best && (!L.target || L.lost > LOCK.GRACE || L.state !== 'locked')) { L.target = best; L.t = 0; L.lost = 0; }
    else if (!best && L.target) { L.lost += dt; if (L.lost > LOCK.GRACE) { L.target = null; L.t = 0; } }
    L.state = !L.target ? 'none' : L.t >= LOCK.TIME && L.lost === 0 ? 'locked' : L.lost > 0 && L.state === 'locked' ? 'locked' : 'tracking';
    return L;
  }
  J.lockStep = lockStep;

  // MSL: a heat-seeker. Boost for BOOST s at ACC m/s² (from the launch speed), then coast with drag; turns at most
  // GMAX g; the seeker sees CONE rad off its nose; proximity fuse PROX m; gone after LIFE s
  const MSL = { ACC: 260, BOOST: 2.2, VMAX: 720, DRAG: 0.00035, GMAX: 32, CONE: 0.75, PROX: 9, LIFE: 11, ARM: 0.25, FLARE: 2.2, DMG: 230, RADIUS: 10 };
  J.MSL = MSL;
  function makeMissile(x, y, z, vx, vy, vz, target, seed) {
    const sp = Math.hypot(vx, vy, vz) || 1;
    return { pos: { x, y, z }, vel: { x: vx, y: vy, z: vz }, speed: sp, t: 0, target: target || null, live: true, rng: (seed >>> 0) || 12345, decoy: null, miss: 0, closest: 1e9 };
  }
  J.makeMissile = makeMissile;
  function rnd01(m) { m.rng = (Math.imul(m.rng, 1664525) + 1013904223) >>> 0; return m.rng / 4294967296; }
  // decoys: [{pos, t, alive}] (flares); ground(x, z, y) -> floor or null; returns '' | 'hit' | 'ground' | 'expire' | 'decoy'
  function missileStep(m, dt, decoys, ground) {
    if (!m.live) return '';
    m.t += dt;
    // motor and drag
    let sp = m.speed;
    if (m.t < MSL.BOOST) sp = Math.min(MSL.VMAX, sp + MSL.ACC * dt);
    sp -= MSL.DRAG * sp * sp * dt * (m.t < MSL.BOOST ? 0.3 : 1);
    sp = Math.max(sp, 60);
    let dx = m.vel.x / m.speed, dy = m.vel.y / m.speed, dz = m.vel.z / m.speed;
    // a flare inside the seeker's view, hotter than the jet, can steal the missile (once per flare)
    if (decoys && m.target && !m.decoy) {
      for (let i = 0; i < decoys.length; i++) {
        const f = decoys[i];
        if (!f.alive || f.tried === m) continue;
        const ex = f.pos.x - m.pos.x, ey = f.pos.y - m.pos.y, ez = f.pos.z - m.pos.z, d = Math.hypot(ex, ey, ez);
        if (d < 1 || (ex * dx + ey * dy + ez * dz) / d < Math.cos(MSL.CONE)) continue;
        f.tried = m;
        if (rnd01(m) < (f.heat !== undefined ? f.heat : 0.6)) { m.decoy = f; break; }
      }
    }
    const tg = m.decoy && m.decoy.alive ? m.decoy : m.target && m.target.alive !== false ? m.target : null;
    if (tg) {
      const tp = tg.pos, tv = tg.vel || null;
      let rx = tp.x - m.pos.x, ry = tp.y + (tg.aimY || 0) - m.pos.y, rz = tp.z - m.pos.z;
      const d = Math.hypot(rx, ry, rz) || 1;
      if ((rx * dx + ry * dy + rz * dz) / d < Math.cos(MSL.CONE)) { if (tg === m.target) m.target = null; else m.decoy = null; } // out of the seeker's view
      else {
        // lead: aim where the target will be when the missile gets there
        const tgo = clamp(d / Math.max(sp, 1), 0, 4);
        if (tv) { rx += tv.x * tgo; ry += tv.y * tgo; rz += tv.z * tgo; }
        const rl = Math.hypot(rx, ry, rz) || 1;
        const wx = rx / rl, wy = ry / rl, wz = rz / rl;
        const cosA = clamp(wx * dx + wy * dy + wz * dz, -1, 1), ang = Math.acos(cosA);
        const turn = Math.min(ang, MSL.GMAX * G0 / sp * dt);
        if (ang > 1e-6) {
          let px = wx - dx * cosA, py = wy - dy * cosA, pz = wz - dz * cosA;
          const pl = Math.hypot(px, py, pz) || 1; px /= pl; py /= pl; pz /= pl;
          const c = Math.cos(turn), sn = Math.sin(turn);
          dx = dx * c + px * sn; dy = dy * c + py * sn; dz = dz * c + pz * sn;
        }
      }
    } else dy -= 3 * dt / sp * G0; // unguided: gravity slowly bends it down
    const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
    m.speed = sp; m.vel.x = dx * sp; m.vel.y = dy * sp; m.vel.z = dz * sp;
    // move; proximity fuse on the closest approach along the step (no fly-through at 700 m/s)
    const ox = m.pos.x, oy = m.pos.y, oz = m.pos.z;
    m.pos.x += m.vel.x * dt; m.pos.y += m.vel.y * dt; m.pos.z += m.vel.z * dt;
    const goal = m.decoy && m.decoy.alive ? m.decoy : m.target;
    if (goal && m.t > MSL.ARM) {
      const gx = goal.pos.x - ox, gy = goal.pos.y + (goal.aimY || 0) - oy, gz = goal.pos.z - oz;
      const sx = m.pos.x - ox, sy = m.pos.y - oy, sz = m.pos.z - oz, sl2 = sx * sx + sy * sy + sz * sz || 1;
      const u = clamp((gx * sx + gy * sy + gz * sz) / sl2, 0, 1);
      const cd = Math.hypot(gx - sx * u, gy - sy * u, gz - sz * u);
      m.closest = Math.min(m.closest, cd);
      if (cd < MSL.PROX) {
        m.live = false; m.pos.x = ox + sx * u; m.pos.y = oy + sy * u; m.pos.z = oz + sz * u;
        return goal === m.decoy ? 'decoy' : 'hit';
      }
    }
    if (ground) { const g = ground(m.pos.x, m.pos.z, m.pos.y); if (g !== null && m.pos.y <= g) { m.pos.y = g; m.live = false; return 'ground'; } }
    if (m.t > MSL.LIFE) { m.live = false; return 'expire'; }
    return '';
  }
  J.missileStep = missileStep;

  // a free-fall bomb (drag-retarded a little); returns true when it hits the ground (b.pos at the impact)
  function bombStep(b, dt, ground) {
    b.t = (b.t || 0) + dt;
    const sp = Math.hypot(b.vel.x, b.vel.y, b.vel.z), k = Math.exp(-0.04 * dt);
    b.vel.x *= k; b.vel.z *= k; b.vel.y = b.vel.y * k - G0 * dt;
    const n = Math.max(1, Math.ceil(sp * dt / 3));
    for (let i = 0; i < n; i++) {
      b.pos.x += b.vel.x * dt / n; b.pos.y += b.vel.y * dt / n; b.pos.z += b.vel.z * dt / n;
      const g = ground(b.pos.x, b.pos.z, b.pos.y);
      if (b.pos.y <= g) { b.pos.y = g; return true; }
    }
    return b.t > 40;
  }
  J.bombStep = bombStep;
  // where a bomb dropped now would land (the HUD's bomb pipper), on flat ground at height gy
  function bombImpact(x, y, z, vx, vy, vz, gy, out) {
    const b = { pos: { x, y, z }, vel: { x: vx, y: vy, z: vz }, t: 0 };
    for (let i = 0; i < 600; i++) if (bombStep(b, 1 / 20, () => gy)) break;
    out = out || {}; out.x = b.pos.x; out.y = b.pos.y; out.z = b.pos.z; out.t = b.t;
    return out;
  }
  J.bombImpact = bombImpact;

  // stores: cannon rounds, missiles, bombs, flares; rearm on the ground at a base (REARM s for a full load)
  const LOADOUT = { gun: 480, msl: 4, bomb: 4, flare: 24 };
  const REARM = 4;
  J.LOADOUT = LOADOUT; J.REARM = REARM;
  function makeStores() { return { gun: LOADOUT.gun, msl: LOADOUT.msl, bomb: LOADOUT.bomb, flare: LOADOUT.flare, part: 0 }; }
  J.makeStores = makeStores;
  function useStore(st, kind, n) { n = n || 1; if (!(st[kind] >= n)) return false; st[kind] -= n; return true; }
  J.useStore = useStore;
  function full(st) { for (const k in LOADOUT) if (st[k] < LOADOUT[k]) return false; return true; }
  J.storesFull = full;
  // ok: parked at a base (on the ground, stopped); returns true while it is topped up
  function rearmStep(st, dt, ok) {
    if (!ok) { st.part = 0; return full(st); }
    if (full(st)) { st.part = 0; return true; }
    st.part += dt / REARM;
    for (const k in LOADOUT) st[k] = Math.min(LOADOUT[k], Math.max(st[k], Math.floor(LOADOUT[k] * Math.min(1, st.part) + 1e-9)));
    if (st.part >= 1) { for (const k in LOADOUT) st[k] = LOADOUT[k]; st.part = 0; }
    return full(st);
  }
  J.rearmStep = rearmStep;

  // ---------- a take-off run on an occupancy grid ----------
  // grid {x0, z0, cell, nx, nz, free: Uint8Array (1 = clear flat land)}; opts {cx, cz, minLen, maxLen, back, width, dirs}
  // returns {x, z, yaw, len} (x, z: where the run starts; yaw faces along it; 'back' m behind it is clear too) or null
  function findStrip(grid, o) {
    const cell = grid.cell, W = (o.width || 16) / 2, back = o.back || 0, maxLen = o.maxLen || 420, minLen = o.minLen || 240, dirs = o.dirs || 16;
    const at = (x, z) => {
      const i = Math.floor((x - grid.x0) / cell), j = Math.floor((z - grid.z0) / cell);
      return i >= 0 && j >= 0 && i < grid.nx && j < grid.nz && grid.free[j * grid.nx + i] === 1;
    };
    const clearAt = (x, z, rx, rz) => at(x, z) && at(x + rx * W, z + rz * W) && at(x - rx * W, z - rz * W);
    let best = null, bs = -1e9;
    for (let j = 0; j < grid.nz; j++) for (let i = 0; i < grid.nx; i++) {
      if (grid.free[j * grid.nx + i] !== 1) continue;
      const x = grid.x0 + (i + 0.5) * cell, z = grid.z0 + (j + 0.5) * cell;
      for (let k = 0; k < dirs; k++) {
        const yaw = k / dirs * Math.PI * 2, fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
        let ok = true;
        for (let d = -back; d <= 0 && ok; d += cell * 0.75) ok = clearAt(x + fx * d, z + fz * d, rx, rz);
        if (!ok) continue;
        let len = 0;
        while (len < maxLen && clearAt(x + fx * (len + cell * 0.75), z + fz * (len + cell * 0.75), rx, rz)) len += cell * 0.75;
        if (len < minLen) continue;
        const score = len - 0.25 * Math.hypot(x - o.cx, z - o.cz);
        if (score > bs) { bs = score; best = { x, z, yaw, len }; }
      }
    }
    return best;
  }
  J.findStrip = findStrip;

  if (typeof root.THREE === 'undefined' || !root.document) return; // node: physics only

  // ======================================================================================================
  // runtime (browser)
  // ======================================================================================================
  const THREE = root.THREE;
  const I = VG.Islands = VG.Islands || {};
  I.hooks = I.hooks || [];
  const K = () => AIR._k; // air.js's shared helpers (geometry, particles, sound, camera, getting in and out)
  const Veh = () => VG.Vehicles;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const WUV = 0.996;
  // particles to emit this frame for a rate per second (stochastic rounding; no closures in the per-frame loops)
  const nEmit = (rate, dt) => { const n = rate * dt, w = Math.floor(n); return w + (Math.random() < n - w ? 1 : 0); };
  const munGround = (x, z, y) => Math.max(AIR._k.groundTop(x, z, y, 0.5), -0.5);
  const gfx = () => +((VG.Game && VG.Game.settings && VG.Game.settings.gfx) || 0);
  const lite = () => !!(VG.Game && VG.Game.settings && VG.Game.settings.lite);
  let S = null; // runtime state while the Islands run

  // ---------- model: lofted body with a livery, canopy, folding gear, lights, stores, afterburner flame, heat haze ----------
  // Original design: a single-seat, single-engine fighter with a cropped-delta wing, canards, twin canted fins and side
  // intakes. Liveries: the Baaz squadron (two-tone grey, a green ring with a red hawk wing) and the air guard (dark blue grey).
  const BODY_ST = [[-7.6, 1.95, 0.02, 0.02], [-7.2, 1.95, 0.17, 0.17], [-6.5, 1.97, 0.36, 0.37], [-5.6, 2.0, 0.53, 0.55], [-4.5, 2.04, 0.65, 0.69],
    [-3.3, 2.06, 0.72, 0.76], [-2.0, 2.04, 0.92, 0.77], [-0.5, 2.0, 1.12, 0.79], [2.0, 2.0, 1.12, 0.77], [4.5, 2.0, 0.98, 0.72], [6.4, 2.0, 0.76, 0.66], [7.4, 2.0, 0.62, 0.6]];
  const CANOPY_ST = [[-4.55, 2.5, 0.06, 0.04], [-4.05, 2.56, 0.36, 0.34], [-3.25, 2.66, 0.47, 0.47], [-2.35, 2.66, 0.46, 0.45], [-1.55, 2.57, 0.36, 0.3], [-1.05, 2.5, 0.08, 0.06]];
  const LOOKS = {
    baaz: { base: '#8a939b', camo: '#6d767e', belly: '#b9c0c5', trim: '#0b6b4c', mark: '#d42a3c', code: 'BZ-0', bn: 'বাজ', body: 0x8a939b, dark: 0x5d656c },
    guard: { base: '#4b5866', camo: '#3a4652', belly: '#7d8a96', trim: '#c8312a', mark: '#f2f2f2', code: 'AG-1', bn: 'এয়ার গার্ড', body: 0x4b5866, dark: 0x2f3841 },
  };
  const MATS = {};
  function liveryTex(look, seed, size) {
    const k = K(), L = LOOKS[look];
    return k.canvasTex(size, (x, S2) => {
      x.fillStyle = L.base; x.fillRect(0, 0, S2, S2 * 0.5);
      // soft-edged camouflage blotches (seeded: the same jet looks the same every time)
      let r = 9301 + seed * 77;
      const R = () => ((r = (r * 16807) % 2147483647) / 2147483647);
      x.fillStyle = L.camo;
      for (let i = 0; i < 26; i++) { x.beginPath(); x.ellipse(R() * S2, R() * S2 * 0.5, S2 * (0.03 + R() * 0.06), S2 * (0.01 + R() * 0.03), R() * 3, 0, 6.3); x.fill(); }
      // lighter belly
      x.fillStyle = L.belly; x.fillRect(0, S2 * 0.2, S2 * 0.98, S2 * 0.1);
      k.sides(x, S2, 15, 5.6, (at) => {
        // nose: dark radome tip
        x.fillStyle = '#2b3036'; x.fillRect(Math.min(at(0), at(0.9)), -3, 0.9, 6);
        // emblem: a green ring around a red hawk's wing
        const ex = at(7.2);
        x.fillStyle = '#f4f4f0'; x.beginPath(); x.arc(ex, 0.15, 0.42, 0, 6.3); x.fill();
        x.fillStyle = L.trim; x.beginPath(); x.arc(ex, 0.15, 0.36, 0, 6.3); x.fill();
        x.fillStyle = L.mark; x.beginPath(); x.moveTo(ex - 0.26, 0.24); x.quadraticCurveTo(ex, -0.3, ex + 0.27, 0.05); x.quadraticCurveTo(ex, 0.0, ex - 0.26, 0.24); x.fill();
        // name under the canopy and the tail code
        k.text(x, L.bn, at(3.3), 0.25, 0.3, '700 # "Noto Sans Bengali", "Hind Siliguri", sans-serif', '#1d2126');
        k.text(x, L.code + (seed + 1), at(12.4), 0.05, 0.42, '700 # "Arial Narrow", Arial, sans-serif', '#22272c');
        x.fillStyle = L.trim; x.fillRect(Math.min(at(10.6), at(11.4)), -0.62, 0.8, 0.12);
        // warning chevron by the intake
        x.fillStyle = '#c8312a'; x.fillRect(Math.min(at(5.2), at(5.5)), -0.35, 0.3, 0.1);
      });
      x.fillStyle = '#ffffff'; x.fillRect(S2 * 0.98, 0, S2 * 0.02 + 1, S2);
    });
  }
  function jetMats(look, seed) {
    const T = K().tier(), key = look + ':' + seed + ':' + T;
    if (MATS[key]) return MATS[key];
    const map = liveryTex(look, seed, T ? 512 : 256);
    const paint = T ? new THREE.MeshPhysicalMaterial({ map, vertexColors: true, metalness: 0.3, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.4, envMapIntensity: 1 })
      : new THREE.MeshStandardMaterial({ map, vertexColors: true, metalness: 0.25, roughness: 0.55 });
    return (MATS[key] = { paint, map });
  }
  let flameMat = null, hazeMat = null, storeMat = null, navMat = null, shelterMat = null;
  const GEO = {};
  function jetGeos(look) {
    const T = K().tier(), key = look + ':' + T;
    if (GEO[key]) return GEO[key];
    const k = K(), L = LOOKS[look], seg = T ? 28 : 14, B = L.body, D = L.dark, MET = 0x9aa1a7, BLK = 0x1b1e21;
    const reg = [0, 0.98, 0.5, 1]; reg.tex = true;
    const body = [k.loft(BODY_ST, seg, reg, 0xffffff)];
    // side intakes (dark mouths), dorsal spine, cropped-delta wing, canards, stabilators
    for (const sd of [-1, 1]) {
      body.push(k.box(0.5, 0.86, 2.7, sd * 1.18, 1.74, -0.95, B), k.box(0.44, 0.74, 0.06, sd * 1.18, 1.74, -2.32, BLK));
      body.push(k.wingHalf([[0.95, -2.3], [4.7, 2.5], [4.75, 3.45], [0.95, 4.1]], 0.18, 1.86, -0.03, sd, B));
      body.push(k.wingHalf([[0.85, -4.45], [2.15, -3.65], [2.15, -3.25], [0.85, -3.2]], 0.08, 2.24, 0.04, sd, D));
      body.push(k.wingHalf([[0.95, 5.15], [3.0, 6.55], [3.05, 7.25], [0.95, 7.2]], 0.1, 1.98, 0, sd, D));
      // twin fins, canted out
      const fin = k.plate([[4.2, 0], [6.9, 0], [7.45, 2.45], [6.35, 2.45]], 0.12, 'x');
      fin.rotateZ(-sd * 0.33); fin.translate(sd * 0.82, 2.5, 0);
      body.push(k.P3(fin, D));
      const tip = k.plate([[6.25, 2.2], [7.38, 2.2], [7.45, 2.45], [6.35, 2.45]], 0.13, 'x');
      tip.rotateZ(-sd * 0.33); tip.translate(sd * 0.82, 2.5, 0);
      body.push(k.P3(tip, look === 'guard' ? 0xc8312a : 0x0b6b4c));
      // wing pylons
      body.push(k.box(0.12, 0.3, 1.4, sd * 3.0, 1.66, 1.5, D), k.box(0.12, 0.3, 1.2, sd * 1.9, 1.62, 0.9, D), k.box(0.1, 0.12, 2.2, sd * 4.78, 1.86, 3.0, D));
    }
    body.push(k.box(0.5, 0.4, 7, 0, 2.72, 2.4, B)); // dorsal spine behind the canopy
    // nozzle: a dark metal ring with a darker inside
    body.push(k.lathe([[0.56, -0.1], [0.62, 0.3], [0.64, 0.95]], seg, 0, 2.0, 7.4, MET));
    body.push(k.cyl(0.5, 0.5, 0.05, 0, 2.0, 7.9, BLK, 'z', seg));
    body.push(k.cyl(0.03, 0.03, 0.8, 0, 1.95, -7.9, MET, 'z', 6)); // pitot
    body.push(k.box(0.06, 0.06, 0.6, 0.55, 2.35, -4.6, BLK)); // the cannon's muzzle port
    // canopy glass and its frame
    const glass = [k.loft(CANOPY_ST, seg, [WUV, WUV, WUV, WUV], 0xffffff, -1.35, 1.35, 0)];
    for (const z of [-3.95, -2.0]) body.push(k.loft([k.stAt(CANOPY_ST, z - 0.05), k.stAt(CANOPY_ST, z + 0.05)], 8, [WUV, WUV, WUV, WUV], D, -1.4, 1.4, 0.03));
    // gear (built standing on y = 0; folded about its top at gearY)
    const gear = [];
    gear.push(k.bar([0, 1.5, -5.0], [0, 0.3, -5.05], 0.12, MET), k.cyl(0.3, 0.3, 0.2, 0, 0.3, -5.05, BLK, 'x', 12));
    for (const sd of [-1, 1]) {
      gear.push(k.bar([sd * 1.05, 1.55, 0.7], [sd * 1.35, 0.38, 0.8], 0.14, MET), k.cyl(0.38, 0.38, 0.26, sd * 1.38, 0.38, 0.8, BLK, 'x', 14));
      gear.push(k.box(0.06, 0.9, 1.1, sd * 1.12, 1.25, 0.6, D)); // gear door
    }
    // lights: steady red / green wing tips and white tail first, then the flashing strobes
    const steady = [k.lamp(-4.8, 1.9, 3.75, 0xff2020, 0.14), k.lamp(4.8, 1.9, 3.75, 0x20ff40, 0.14), k.lamp(0, 2.0, 7.95, 0xffffff, 0.12)];
    const flash = [k.lamp(-0.82 - 0.75, 4.9, 7.0, 0xffffff, 0.13), k.lamp(0.82 + 0.75, 4.9, 7.0, 0xffffff, 0.13), k.lamp(0, 1.2, -1.5, 0xff3020, 0.16)];
    const out = { body: k.mergeUV(body), glass: k.mergeUV(glass), gear: k.mergeUV(gear), nav: k.mergeUV(steady.concat(flash)), gearY: 1.55 };
    out.nav.userData.steady = steady.reduce((n, [g]) => n + (g.index ? g.index.count : g.attributes.position.count), 0);
    out.gear.translate(0, -out.gearY, 0);
    return (GEO[key] = out);
  }
  // shared: one missile shape (bombs are the same, fatter and shorter, set by the instance matrix), the flame and haze cones
  function storeGeo() {
    if (GEO.store) return GEO.store;
    const k = K(), W = 0xe2e4e2, p = [];
    p.push(k.cyl(0.09, 0.09, 2.6, 0, 0, 0, W, 'z', 8), k.lathe([[0.09, 0], [0.05, 0.3], [0.0, 0.45]], 8, 0, 0, -1.3, 0x4a4f53));
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, fx = Math.cos(a) * 0.17, fy = Math.sin(a) * 0.17; p.push(k.box(Math.abs(fx) > 0.1 ? 0.2 : 0.02, Math.abs(fy) > 0.1 ? 0.2 : 0.02, 0.35, fx, fy, 1.05, 0x4a4f53)); }
    p.push(k.cyl(0.092, 0.092, 0.12, 0, 0, -0.6, 0xd4a017, 'z', 8)); // yellow live band
    return (GEO.store = k.mergeUV(p));
  }
  function flameGeo() {
    if (GEO.flame) return GEO.flame;
    // two cones along +z behind the nozzle; bright bands fake the shock diamonds
    const parts = [];
    for (const [r, len, br] of [[0.56, 5.2, 1], [0.34, 3.6, 1.5]]) {
      const g = new THREE.CylinderGeometry(r, 0.04, len, 14, 8, true);
      g.rotateX(Math.PI / 2); g.translate(0, 0, len / 2);
      const P = g.attributes.position, col = new Float32Array(P.count * 3);
      for (let i = 0; i < P.count; i++) {
        const t = P.getZ(i) / len, band = 0.75 + 0.25 * Math.cos(t * Math.PI * 8);
        col[i * 3] = 1.3 * br * band; col[i * 3 + 1] = (0.55 + 0.35 * (1 - t)) * br * band; col[i * 3 + 2] = (0.25 + 0.7 * (1 - t) * (1 - t)) * br;
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      parts.push(g);
    }
    const m = mergeGeos(parts);
    return (GEO.flame = m);
  }
  function mergeGeos(list) {
    let nv = 0, ni = 0;
    for (const g of list) { nv += g.attributes.position.count; ni += g.index.count; }
    const pos = new Float32Array(nv * 3), col = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint16Array(ni);
    let o = 0, oi = 0;
    for (const g of list) {
      pos.set(g.attributes.position.array, o * 3); col.set(g.attributes.color.array, o * 3); uv.set(g.attributes.uv.array, o * 2);
      for (let i = 0; i < g.index.count; i++) idx[oi++] = g.index.getX(i) + o;
      o += g.attributes.position.count; g.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    out.setIndex(new THREE.BufferAttribute(idx, 1)); out.computeBoundingSphere();
    return out;
  }
  const HAZE_VS = 'varying vec2 vUv; varying float vZ; void main() { vUv = uv; vZ = position.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const HAZE_FS = 'uniform float uT; uniform float uK; varying vec2 vUv; varying float vZ;\n'
    + 'void main() { float w = sin(vUv.x * 40.0 + uT * 23.0 + vZ * 3.0) * sin(vUv.y * 31.0 - uT * 17.0) * 0.5 + 0.5;\n'
    + '  float a = uK * w * (1.0 - vUv.y) * smoothstep(0.0, 0.15, vUv.y); gl_FragColor = vec4(vec3(0.95, 0.93, 0.9), a * 0.16); }';
  function build(v, opts, g, mv) {
    const look = opts.look === 'guard' ? 'guard' : 'baaz', seed = (opts.seed || 0) % 9;
    const G2 = jetGeos(look), M = jetMats(look, seed), k = K(), SM = k.sharedMats();
    const body = k.mesh(G2.body, 'isJetBody', M.paint); g.add(body);
    const gl = k.mesh(G2.glass, 'isJetGlass', SM.glass); gl.castShadow = false; g.add(gl);
    mv.gear = k.mesh(G2.gear, 'isJetGear', M.paint); mv.gear.castShadow = false; mv.gear.position.y = G2.gearY; mv.gearY = G2.gearY; g.add(mv.gear);
    navMat = navMat || new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    mv.nav = k.mesh(G2.nav, 'isJetNav', navMat); mv.nav.castShadow = mv.nav.receiveShadow = false; g.add(mv.nav); // (strobes flash together: tick)
    // stores on the pylons: 4 missiles (tips and outer pylons), 4 bombs (inner pylons and belly) in one instanced mesh
    storeMat = storeMat || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.3 });
    mv.stores = new THREE.InstancedMesh(storeGeo(), storeMat, 8); mv.stores.name = 'isJetStores'; mv.stores.castShadow = true; mv.stores.frustumCulled = false;
    g.add(mv.stores); mv.shown = -1;
    flameMat = flameMat || new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
    mv.flame = new THREE.Mesh(flameGeo(), flameMat); mv.flame.name = 'isJetFlame'; mv.flame.position.set(0, 2.0, 7.55); mv.flame.visible = false; mv.flame.frustumCulled = false;
    g.add(mv.flame);
    if (gfx() >= 2) {
      hazeMat = hazeMat || new THREE.ShaderMaterial({ vertexShader: HAZE_VS, fragmentShader: HAZE_FS, uniforms: { uT: { value: 0 }, uK: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide });
      if (!GEO.haze) { const hg = new THREE.CylinderGeometry(0.75, 2.2, 9, 16, 1, true); hg.rotateX(Math.PI / 2); hg.translate(0, 0, 4.5 + 0.3); GEO.haze = hg; }
      mv.haze = new THREE.Mesh(GEO.haze, hazeMat); mv.haze.name = 'isJetHaze'; mv.haze.position.set(0, 2.0, 7.6); mv.haze.visible = false; mv.haze.renderOrder = 7; mv.haze.frustumCulled = false;
      g.add(mv.haze);
    }
    v.look = look; v.stores = makeStores(); v.lock = newLock();
    showStores(v);
  }
  J.build = build;
  // pylon slots: missiles 0-3, bombs 4-7 [x, y, z]
  const PYL = [[-4.78, 1.86, 3.0], [4.78, 1.86, 3.0], [-3.0, 1.4, 1.6], [3.0, 1.4, 1.6], [-1.9, 1.32, 0.9], [1.9, 1.32, 0.9], [-0.55, 1.12, 1.2], [0.55, 1.12, 1.2]];
  const _m4 = new THREE.Matrix4(), _q4 = new THREE.Quaternion(), _p3 = new THREE.Vector3(), _s3 = new THREE.Vector3(), _zero = new THREE.Vector3(0, 0, 0);
  function showStores(v) {
    const mv = v.mv, st = v.stores, key = st.msl * 10 + st.bomb;
    if (!mv || !mv.stores || mv.shown === key) return;
    mv.shown = key;
    for (let i = 0; i < 8; i++) {
      const isB = i >= 4, on = isB ? i - 4 < st.bomb : i < st.msl, p = PYL[i];
      _s3.set(isB ? 2.6 : 1, isB ? 2.6 : 1, isB ? 0.72 : 1);
      if (!on) _s3.set(0, 0, 0);
      _m4.compose(_p3.set(p[0], p[1], p[2]), _q4.set(0, 0, 0, 1), _s3); mv.stores.setMatrixAt(i, _m4);
    }
    mv.stores.instanceMatrix.needsUpdate = true;
  }
  // per frame: gear, flame, haze, lights
  function animate(v, dt, near, flash) {
    const mv = v.mv;
    if (!mv || !mv.gear) return;
    const gk = v.gear;
    if (mv.gearK !== gk) { mv.gearK = gk; mv.gear.scale.set(0.6 + 0.4 * gk, Math.max(0.02, gk), 0.6 + 0.4 * gk); mv.gear.visible = gk > 0.03; }
    const lit = v.health > 0 && !v.sunk && (v.ab > 0.02 || v.thr > 0.6) && near < 1600;
    mv.flame.visible = lit;
    if (lit) {
      const a = v.ab, len = 0.18 + 0.25 * Math.max(0, v.thr - 0.6) + 0.95 * a, w = 0.55 + 0.45 * Math.max(a, v.thr * 0.6);
      mv.flame.scale.set(w * (0.95 + 0.1 * Math.random()), w * (0.95 + 0.1 * Math.random()), len * (0.9 + 0.2 * Math.random()));
    }
    if (mv.haze) {
      const on = v.health > 0 && !v.sunk && (v.ab > 0.1 || v.thr > 0.8) && near < 500;
      mv.haze.visible = on;
      if (on) { hazeMat.uniforms.uT.value = S ? S.t : 0; hazeMat.uniforms.uK.value = 0.5 + 0.5 * v.ab; mv.haze.scale.set(1, 1, 0.6 + 0.6 * v.ab); }
    }
    showStores(v);
  }

  // ---------- particles: the jets' own smoke and fire pools (2 draw calls) ----------
  function pools(scene) {
    const k = K(), L = lite();
    return { smoke: k.pool(scene, L ? 500 : gfx() >= 2 ? 1400 : 900, false), fire: k.pool(scene, L ? 160 : 320, true) };
  }

  // ---------- spawning: two at the Dhaka apron, one in a hardened shelter at the Rangpur cantonment ----------
  function clearFoot(x, z, y, w, l, yaw) {
    const P = VG.Phys, c = Math.abs(Math.cos(yaw)), sn = Math.abs(Math.sin(yaw)), hx = (w * c + l * sn) / 2, hz = (w * sn + l * c) / 2;
    const list = P.query(x - hx, z - hz, x + hx, z + hz);
    for (const b of list) if (!b.dead && !b.jetShelter && b.y1 > y + 0.3 && b.y0 < y + 5 && x + hx > b.x0 && x - hx < b.x1 && z + hz > b.z0 && z - hz < b.z1) return false;
    return I.heightAt(x, z) > 0.5 && Math.abs(I.groundAt(x, z) - y) < 1.2;
  }
  J.clearFoot = clearFoot;
  function spawnApron() {
    const ap = I.byId ? I.byId.airport : I.ISLANDS.find(i => i.id === 'airport');
    const A = AIR, out = [];
    let n = 0;
    for (let x = ap.x + 175; x > ap.x + 60 && n < 2; x -= 4) {
      const z = ap.z - 45, y = I.groundAt(x, z);
      if (!clearFoot(x, z, y, SPEC.span + 3, SPEC.len + 3, 0)) continue;
      if (A.list.some(o => Math.hypot(o.pos.x - x, o.pos.z - z) < ((o.spec.span || 8) + SPEC.span) / 2 + 5)) continue;
      const v = A.spawn('fighter', x, y, z, 0, { seed: n, look: 'baaz', base: 'apron' });
      if (v) { out.push(v); n++; x -= SPEC.span + 6; }
    }
    return out;
  }
  // the occupancy grid of the cantonment: 1 = clear flat land at the pad's height
  function armyGrid() {
    const AR = I.byId ? I.byId.army : I.ISLANDS.find(i => i.id === 'army'), pad = (AR.pads || []).find(p => p.x0 !== undefined) || { x0: AR.x - 230, x1: AR.x + 230, z0: AR.z - 200, z1: AR.z + 180, y: AR.p || 4 };
    const cell = 8, x0 = pad.x0 - 120, z0 = pad.z0 - 120, nx = Math.ceil((pad.x1 - pad.x0 + 240) / cell), nz = Math.ceil((pad.z1 - pad.z0 + 240) / cell);
    const free = new Uint8Array(nx * nz), P = VG.Phys;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + (i + 0.5) * cell, z = z0 + (j + 0.5) * cell, h = I.heightAt(x, z);
      if (h < 1 || Math.abs(I.groundAt(x, z, h + 2) - h) > 0.3) continue; // sea, shore, bridge decks
      const list = P.query(x - cell / 2, z - cell / 2, x + cell / 2, z + cell / 2);
      let ok = true;
      for (let q = 0; q < list.length && ok; q++) { const b = list[q]; if (!b.dead && b.y1 > h + 0.25 && b.y0 < h + 12) ok = false; }
      if (ok) free[j * nx + i] = 1;
    }
    return { x0, z0, cell, nx, nz, free, AR, pad };
  }
  function spawnShelter() {
    const g = S.grid = armyGrid(), z = I.zones.find(q => q.island === 'army' && q.kind === 'army') || g.AR;
    const strip = findStrip(g, { cx: z.x, cz: z.z, minLen: 240, maxLen: 420, back: 34, width: 22, dirs: 16 });
    if (!strip) return null;
    const fx = -Math.sin(strip.yaw), fz = -Math.cos(strip.yaw);
    // the shelter's mouth at the start of the run, the jet parked inside it facing out
    const sx = strip.x - fx * 16, sz = strip.z - fz * 16, y = I.groundAt(sx, sz);
    buildShelter(sx, y, sz, strip.yaw);
    const jx = strip.x - fx * 15, jz = strip.z - fz * 15;
    const v = AIR.spawn('fighter', jx, I.groundAt(jx, jz), jz, strip.yaw, { seed: 3, look: 'baaz', base: 'shelter' });
    if (v) S.strip = strip;
    return v;
  }
  // a hardened aircraft shelter: an arched concrete hangar (one draw call) with walls you can't drive through
  function buildShelter(x, y, z, yaw) {
    const k = K(), CON = 0x8d8a80, DK = 0x55534d, p = [], R = 9.5, H = 8.2, L = 30, seg = 14;
    // the arch as a lofted half tube along z (length L), open at the front (-z)
    const pos = [], idx = [];
    for (const [zz, rr] of [[-L / 2, 1], [L / 2, 1]]) for (let i = 0; i <= seg; i++) { const a = Math.PI * i / seg; pos.push(Math.cos(a) * R * rr, Math.sin(a) * H, zz); }
    for (let i = 0; i < seg; i++) idx.push(i, i + 1, i + seg + 1, i + 1, i + seg + 2, i + seg + 1);
    const arch = new THREE.BufferGeometry(); arch.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); arch.setIndex(idx); arch.computeVertexNormals();
    arch.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
    const outer = arch.clone(); outer.scale(1.08, 1.08, 1); // a thick shell: the inside faces and the outside faces
    const ip = arch.index.array; for (let i = 0; i < ip.length; i += 3) { const t = ip[i]; ip[i] = ip[i + 1]; ip[i + 1] = t; } arch.computeVertexNormals();
    p.push([arch, k.c3(DK)], [outer, k.c3(CON)]);
    // back wall, front pillars and a lintel, a blast deflector wall behind
    const back = k.plate(Array.from({ length: seg + 1 }, (_, i) => [Math.cos(Math.PI * i / seg) * R * 1.08, Math.sin(Math.PI * i / seg) * H * 1.08]), 0.8, 'z');
    back.translate(0, 0, L / 2 + 0.4); p.push(k.P3(back, CON));
    p.push(k.box(1.2, 3.4, 1.4, -R + 0.2, 1.7, -L / 2, CON), k.box(1.2, 3.4, 1.4, R - 0.2, 1.7, -L / 2, CON));
    p.push(k.box(2 * R + 1.6, 0.25, 6, 0, 0.12, -L / 2 - 3, 0x6f6c66)); // concrete apron at the mouth
    const g = k.mergeUV(p);
    g.rotateY(yaw); g.translate(x, y, z);
    shelterMat = shelterMat || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
    const m = k.mesh(g, 'isJetShelter', shelterMat);
    S.scene.add(m); S.own.push(m);
    // collision: two side walls, the back wall and the roof (axis-aligned boxes in the rotated footprint)
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const wall = (cx, cz, along, across, y0, y1) => {
      const hx = Math.abs(fx) * along / 2 + Math.abs(rx) * across / 2, hz = Math.abs(fz) * along / 2 + Math.abs(rz) * across / 2;
      const b = VG.Phys.add({ x0: cx - hx, x1: cx + hx, z0: cz - hz, z1: cz + hz, y0: y + y0, y1: y + y1, mat: 'concrete', jetShelter: true });
      S.boxes.push(b);
    };
    for (const sd of [-1, 1]) wall(x + rx * sd * (R + 0.2), z + rz * sd * (R + 0.2), L, 1.2, 0, 5.5);
    wall(x - fx * (L / 2 + 0.4), z - fz * (L / 2 + 0.4), 1, 2 * R + 1.5, 0, H);
    wall(x, z, L, 2 * R + 1.5, H - 0.4, H + 0.6);
    S.shelter = { x, y, z, yaw };
  }

  // on the map: where the Baaz jets wait
  function landmarks() {
    const M = I.Map;
    if (!M || !M.addLandmark) return;
    if (M.ICON && !M.ICON.jet) M.ICON.jet = ['#86ff9e', '✈'];
    const ap = AIR.list.filter(v => isFighter(v) && v.home && v.home.opts.base === 'apron');
    if (ap.length) M.addLandmark({ id: 'jet-apron', kind: 'jet', x: Math.round(ap[0].pos.x), z: Math.round(ap[0].pos.z), r: 30, name: 'Baaz fighter jets', bn: 'বাজ যুদ্ধবিমান', island: 'airport' });
    if (S.shelter) M.addLandmark({ id: 'jet-shelter', kind: 'jet', x: Math.round(S.shelter.x), z: Math.round(S.shelter.z), r: 30, name: 'Baaz jet shelter', bn: 'বাজ বিমান আশ্রয়', island: 'army' });
  }

  // ---------- the SAM site at the Rangpur cantonment: at trouble 4-5 it fires at a Baaz that comes within range ----------
  const SAM = { RANGE: 2600, MIN: 300, CEIL: 2600, RELOAD: 11, LOCK: 1.6 };
  J.SAM = SAM;
  function buildSam() {
    const g = S.grid; if (!g) return;
    // a free cell near the middle of the cantonment, off the take-off run and away from the shelter
    const AR = g.AR, st = S.strip, sh = S.shelter;
    let best = null, bd = 1e9;
    for (let j = 1; j < g.nz - 1; j++) for (let i = 1; i < g.nx - 1; i++) {
      let ok = true;
      for (let a = -1; a <= 1 && ok; a++) for (let b = -1; b <= 1 && ok; b++) ok = g.free[(j + a) * g.nx + i + b] === 1;
      if (!ok) continue;
      const x = g.x0 + (i + 0.5) * g.cell, z = g.z0 + (j + 0.5) * g.cell;
      if (sh && Math.hypot(x - sh.x, z - sh.z) < 50) continue;
      if (st) { const fx = -Math.sin(st.yaw), fz = -Math.cos(st.yaw), along = (x - st.x) * fx + (z - st.z) * fz, across = Math.abs((x - st.x) * fz - (z - st.z) * fx); if (along > -40 && along < st.len + 20 && across < 30) continue; }
      const d = Math.hypot(x - AR.x, z - AR.z);
      if (d < bd) { bd = d; best = [x, z]; }
    }
    if (!best) return;
    const k = K(), y = I.groundAt(best[0], best[1]), OL = 0x4d5a32, DK = 0x2b2f24, p = [];
    p.push(k.box(3.2, 1.0, 5.2, 0, 0.5, 0, OL), k.box(2.6, 1.4, 1.8, 0, 1.6, -1.6, OL)); // truck bed and cab
    for (const sx of [-1, 1]) for (const z of [-1.8, 0.2, 1.8]) p.push(k.cyl(0.45, 0.45, 0.35, sx * 1.55, 0.45, z, 0x161616, 'x', 10));
    const turret = [];
    turret.push(k.box(1.6, 0.5, 1.6, 0, 0.25, 0, DK));
    for (const sx of [-0.45, 0.45]) for (const sy of [0.45, 0.95]) { const tb = k.cyl(0.22, 0.22, 3.6, sx, sy + 0.4, 0, 0xc9cbc4, 'z', 10); tb[0].rotateX(0.55); turret.push(tb); }
    const base = k.mesh(k.mergeUV(p), 'isJetSam', jetMats('baaz', 0).paint), tur = k.mesh(k.mergeUV(turret), 'isJetSamTurret', jetMats('baaz', 0).paint);
    const grp = new THREE.Group(); grp.name = 'isJetSamSite'; grp.position.set(best[0], y, best[1]); grp.add(base); tur.position.set(0, 1.1, 1.2); grp.add(tur);
    S.scene.add(grp); S.own.push(base, tur); S.samGroup = grp;
    S.sam = { x: best[0], y: y + 2.4, z: best[1], tur, t: 0, lockT: 0, reload: 4, alive: true, health: 160 };
    S.boxes.push(VG.Phys.add({ x0: best[0] - 1.7, x1: best[0] + 1.7, z0: best[1] - 2.7, z1: best[1] + 2.7, y0: y, y1: y + 2.4, mat: 'metal',
      onHit: (x, yy, z, dir, def) => hurtSam((def && def.dmg ? def.dmg : 20) * 0.4) }));
  }
  function hurtSam(dmg) {
    const sm = S && S.sam; if (!sm || !sm.alive) return;
    sm.health -= dmg;
    if (sm.health > 0) return;
    sm.alive = false; sm.tur.visible = false;
    if (VG.IslandPhys && VG.IslandPhys.explode) VG.IslandPhys.explode(sm.x, sm.y - 1, sm.z, { radius: 8, power: 14, dmg: 120, fire: 2 }, VG.Game.player);
    banner('SAM SITE DESTROYED', 'রংপুরের মিসাইল ঘাঁটি ধ্বংস');
    lifeTrouble('killLaw');
  }
  function samTick(dt, G) {
    const sm = S.sam; if (!sm || !sm.alive) return;
    const me = isFighter(G.driving) ? G.driving : null, lv = guardWant(G).lv;
    sm.reload -= dt;
    if (!me || lv < 4 || me.onGround) { sm.lockT = 0; return; }
    const dx = me.pos.x - sm.x, dy = me.pos.y - sm.y, dz = me.pos.z - sm.z, d = Math.hypot(dx, dy, dz);
    // the turret turns toward the jet
    const want = Math.atan2(dx, dz);
    sm.tur.rotation.y += Math.atan2(Math.sin(want - sm.tur.rotation.y), Math.cos(want - sm.tur.rotation.y)) * Math.min(1, dt * 2);
    if (d > SAM.RANGE || d < SAM.MIN || me.pos.y > SAM.CEIL) { sm.lockT = 0; return; }
    if ((sm.losT = (sm.losT || 0) - dt) <= 0) { sm.losT = 0.5; sm.los = !VG.Phys.los || VG.Phys.los(sm.x, sm.y + 1, sm.z, me.pos.x, me.pos.y + 1, me.pos.z); }
    if (!sm.los) { sm.lockT = 0; return; }
    sm.lockT += dt;
    if (sm.lockT > SAM.LOCK && sm.reload <= 0) {
      sm.reload = SAM.RELOAD;
      const m = S.mun.msl.find(q => !q.live);
      if (!m) return;
      m.pos.x = sm.x; m.pos.y = sm.y + 1; m.pos.z = sm.z;
      const l = d || 1; m.vel.x = dx / l * 60; m.vel.y = Math.max(dy / l, 0.5) * 60; m.vel.z = dz / l * 60;
      m.speed = Math.hypot(m.vel.x, m.vel.y, m.vel.z); m.t = 0; m.live = true; m.decoy = null; m.closest = 1e9;
      m.target = proxyOf(me); m.owner = shooterAI; m.from = null; m.trail = 0;
      S.warnT = 6;
      if (VG.Audio && VG.Audio.shot) VG.Audio.shot('rpg', false, sm.x, sm.z);
      if (S.parts) for (let i = 0; i < 14; i++) S.parts.smoke.emit(sm.x, sm.y, sm.z, rnd(-6, 6), rnd(0, 4), rnd(-6, 6), rnd(1.5, 3), 2, 7, 0.8, 0.78, 0.74, 0.7, 1, 0.3);
      say('রংপুর থেকে মিসাইল উঠছে!', 'SAM launch from Rangpur!');
    }
  }

  // ---------- weapons ----------
  const CANNON = { id: 'cannon', name: 'Baaz 23 mm cannon', icon: '✈', kind: 'primary', dmg: 55, headMult: 1, upperMult: 1, lowerMult: 1, falloff: [150, 260], minMult: 0.85, sound: 'lmg', tracerEvery: 2 };
  const MSL_DEF = { id: 'missile', name: 'Heat-seeking missile', icon: '➶', kind: 'explosive', dmg: 0, headMult: 1, upperMult: 1, lowerMult: 1, falloff: [1, 2], minMult: 1 };
  J.CANNON = CANNON;
  const GUN = { RATE: 22, RANGE: 950, SPREAD: 0.0035, VDMG: 26 };
  const _o = new THREE.Vector3(), _dir = new THREE.Vector3(), _tf = new THREE.Vector3();
  // a target in the world: aircraft, vehicles, the life.js helicopter (pos shared with the vehicle, vel kept up to date)
  const proxies = new WeakMap();
  function proxyOf(v) {
    let p = proxies.get(v);
    if (!p) proxies.set(v, p = { pos: v.pos, vel: { x: 0, y: 0, z: 0 }, alive: true, ref: v, aimY: (v.spec && v.spec.hgt ? v.spec.hgt * 0.45 : 1) });
    p.vel.x = v.vx || 0; p.vel.y = v.vy || 0; p.vel.z = v.vz || 0; p.alive = v.health > 0 && !v.removed;
    return p;
  }
  // one cannon round from a jet: buildings, props, people (G.fireBullet, 260 m), vehicles and aircraft out to GUN.RANGE
  function gunRound(v, shooter, tracer) {
    const G = VG.Game, mv = v.mv;
    Q.rot(v.q, 0.55, 2.35, -5.0, _t);
    _o.set(v.pos.x + _t[0], v.pos.y + _t[1], v.pos.z + _t[2]);
    const spr = shooter && shooter.isPlayer ? GUN.SPREAD : GUN.SPREAD * 3;
    _dir.set(v.F[0] + rnd(-spr, spr), v.F[1] + rnd(-spr, spr), v.F[2] + rnd(-spr, spr)).normalize();
    // solid things first: how far the round can go
    let end = GUN.RANGE;
    const h = VG.Phys.raycast(_o.x, _o.y, _o.z, _dir.x, _dir.y, _dir.z, end);
    if (h) end = h.t;
    // vehicles and aircraft along the line (spheres)
    let best = null, bt = end;
    const L = Veh() ? Veh().list : [];
    for (let i = 0; i < L.length; i++) {
      const o = L[i];
      if (o === v || o.removed || !o.spec) continue;
      const r = Math.max(o.spec.len || 4, o.spec.wid || 2) * (o.spec.fighter ? 0.38 : 0.45), cy = o.pos.y + (o.spec.hgt || 1.5) * 0.45;
      const dx = o.pos.x - _o.x, dy = cy - _o.y, dz = o.pos.z - _o.z, t = dx * _dir.x + dy * _dir.y + dz * _dir.z;
      if (t < 0 || t - r > bt) continue;
      const ex = dx - _dir.x * t, ey = dy - _dir.y * t, ez = dz - _dir.z * t, d2 = ex * ex + ey * ey + ez * ez;
      if (d2 > r * r) continue;
      const th = t - Math.sqrt(r * r - d2);
      if (th < bt) { bt = Math.max(0, th); best = o; }
    }
    if (best) {
      end = bt;
      const x = _o.x + _dir.x * end, y = _o.y + _dir.y * end, z = _o.z + _dir.z * end;
      if (VG.FX && Math.random() < 0.6) VG.FX.impact(x, y, z, -_dir.x, -_dir.y, -_dir.z, 'metal', false);
      hurtVehicle(best, GUN.VDMG * (shooter && shooter.isPlayer ? 1 : 0.4), shooter, CANNON, 'bullet');
    } else {
      // the game's own bullet: people, props, walls within 260 m (impacts, decals, ragdolls)
      if (shooter && shooter.isPlayer && G.fireBullet) VG.safe('jet-gun', () => G.fireBullet(shooter, _o, _dir, CANNON, null, 1, true));
    }
    if (!best && h && (end > 262 || !(shooter && shooter.isPlayer)) && VG.FX && Math.random() < 0.5) {
      const x = _o.x + _dir.x * end, y = _o.y + _dir.y * end, z = _o.z + _dir.z * end;
      VG.FX.impact(x, y, z, h.nx, h.ny, h.nz, h.mat || 'dirt', false);
      if (h.box && h.box.onHit) VG.safe('jet-gun-hit', () => h.box.onHit(x, y, z, _dir, CANNON, shooter, h));
    }
    if (tracer && VG.FX) {
      // the tracer leaves from just ahead of the nose so it does not draw through the cockpit
      const a = 6, b = Math.min(end, 700);
      if (b > a + 2) VG.FX.tracer(_o.x + _dir.x * a + v.vx * 0.02, _o.y + _dir.y * a + v.vy * 0.02, _o.z + _dir.z * a + v.vz * 0.02, _o.x + _dir.x * b, _o.y + _dir.y * b, _o.z + _dir.z * b);
    }
  }
  // damage to a vehicle or aircraft from a jet's weapon (the life.js helicopter takes it through its gunner)
  function hurtVehicle(o, dmg, shooter, def, why) {
    const G = VG.Game, ai = o.lifeAI;
    if (ai && ai.gunner && o.aiPilot) { if (ai.gunner.alive) G.damage(ai.gunner, dmg * 2.2, shooter, def, false, _dir, 100); return; }
    const was = o.health > 0;
    if (Veh()) Veh().damage(o, dmg, why);
    if (shooter && shooter.isPlayer && was) {
      if (VG.HUD && VG.HUD.hitmarker) VG.HUD.hitmarker(o.health <= 0 ? 'kill' : 'hit');
      if (o.health <= 0 && o.hostile) { lifeTrouble('killLaw', o.pos.x, o.pos.z); banner('AIR GUARD JET DOWN', 'এয়ার গার্ডের জেট ভূপাতিত'); }
      else if (o.lifeAI && !o.hostile && VG.Life && VG.Life.addTrouble) lifeTrouble(o.lifeAI.lawCar ? 'hitLaw' : 'hitCar', o.pos.x, o.pos.z);
    }
  }
  function lifeTrouble(kind) { if (VG.Life && VG.Life.addTrouble) VG.safe('jet-trouble', () => VG.Life.addTrouble(kind)); }

  // missiles and bombs in flight: pooled state, one instanced mesh each (hidden when none are out)
  const NMSL = 14, NBOMB = 8, NFLARE = 18;
  function munitions(scene) {
    const mm = new THREE.InstancedMesh(storeGeo(), storeMat || (storeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.3 })), NMSL);
    mm.name = 'isJetMissiles'; mm.frustumCulled = false; mm.count = 0; scene.add(mm);
    const bm = new THREE.InstancedMesh(storeGeo(), storeMat, NBOMB);
    bm.name = 'isJetBombs'; bm.frustumCulled = false; bm.count = 0; scene.add(bm);
    const msl = [], bombs = [], flares = [];
    for (let i = 0; i < NMSL; i++) msl.push(Object.assign(makeMissile(0, 0, 0, 0, 0, -1, null, i + 1), { live: false, owner: null, trail: 0, from: null }));
    for (let i = 0; i < NBOMB; i++) bombs.push({ live: false, pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 }, t: 0, owner: null, from: null, yaw: 0 });
    for (let i = 0; i < NFLARE; i++) flares.push({ alive: false, pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 }, t: 0, heat: 0.7, tried: null });
    return { mm, bm, msl, bombs, flares };
  }
  function fireMissile(v, target, shooter) {
    if (!useStore(v.stores, 'msl')) return null;
    const m = S.mun.msl.find(q => !q.live);
    if (!m) { v.stores.msl++; return null; }
    const slot = PYL[v.stores.msl] || PYL[0]; // the pylon it leaves from (tips first)
    Q.rot(v.q, slot[0], slot[1] - 0.3, slot[2], _t);
    m.pos.x = v.pos.x + _t[0]; m.pos.y = v.pos.y + _t[1]; m.pos.z = v.pos.z + _t[2];
    m.vel.x = v.vx + v.F[0] * 12 - v.U[0] * 6; m.vel.y = v.vy + v.F[1] * 12 - v.U[1] * 6; m.vel.z = v.vz + v.F[2] * 12 - v.U[2] * 6;
    m.speed = Math.hypot(m.vel.x, m.vel.y, m.vel.z); m.t = 0; m.live = true; m.decoy = null; m.closest = 1e9; m.miss = 0;
    m.target = target ? proxyOf(target) : null; m.owner = shooter; m.from = v; m.trail = 0; m.rng = (m.rng * 7 + 13) >>> 0 || 99;
    if (VG.Audio && VG.Audio.shot) VG.Audio.shot('rpg', shooter && shooter.isPlayer, m.pos.x, m.pos.z);
    if (target && target === S.mine) { S.warnT = 6; } // an AI missile at the player
    return m;
  }
  function dropBomb(v, shooter) {
    if (!useStore(v.stores, 'bomb')) return null;
    const b = S.mun.bombs.find(q => !q.live);
    if (!b) { v.stores.bomb++; return null; }
    const slot = PYL[4 + v.stores.bomb] || PYL[4];
    Q.rot(v.q, slot[0], slot[1] - 0.4, slot[2], _t);
    b.pos.x = v.pos.x + _t[0]; b.pos.y = v.pos.y + _t[1]; b.pos.z = v.pos.z + _t[2];
    b.vel.x = v.vx - v.U[0] * 3; b.vel.y = v.vy - v.U[1] * 3; b.vel.z = v.vz - v.U[2] * 3;
    b.t = 0; b.live = true; b.owner = shooter; b.from = v;
    beepOne(180, 0.08, 0.12, 'square');
    return b;
  }
  function popFlares(v) {
    if (!useStore(v.stores, 'flare', 2)) return false;
    let n = 0;
    for (const f of S.mun.flares) {
      if (f.alive) continue;
      const sd = n ? 1 : -1;
      f.alive = true; f.t = 0; f.heat = v.ai ? 0.45 : 0.75; f.tried = null;
      f.pos.x = v.pos.x + v.R[0] * sd * 1.2 - v.F[0] * 4; f.pos.y = v.pos.y + 1.2 - v.F[1] * 4; f.pos.z = v.pos.z + v.R[2] * sd * 1.2 - v.F[2] * 4;
      f.vel.x = v.vx * 0.8 + v.R[0] * sd * 18 - v.U[0] * 8; f.vel.y = v.vy * 0.8 - 10; f.vel.z = v.vz * 0.8 + v.R[2] * sd * 18 - v.U[2] * 8;
      if (++n >= 2) break;
    }
    beepOne(900, 0.05, 0.08, 'triangle');
    return true;
  }
  function boomAt(x, y, z, o, src) {
    const X = VG.IslandPhys;
    if (S && S.sam && S.sam.alive) { const d = Math.hypot(x - S.sam.x, y - S.sam.y, z - S.sam.z), R = (o && o.radius) || 8; if (d < R * 1.5) hurtSam((o.dmg || 100) * (1 - d / (R * 1.5)) * 1.5); }
    if (X && X.explode) X.explode(x, y, z, o, src);
    else if (VG.FX && VG.FX.explosion) VG.FX.explosion(x, y, z);
    // in the air explode() puts its fireball at the ground; the jets' own fire pool lights the sky where it is
    if (S && S.parts && y > I.groundAt(x, z, y) + 6) {
      const f = S.parts.fire, sm = S.parts.smoke;
      for (let i = 0; i < 26; i++) f.emit(x, y, z, rnd(-14, 14), rnd(-10, 14), rnd(-14, 14), rnd(0.4, 0.9), 3, rnd(7, 12), 1, 0.7, 0.3, 1, 1.4, 0);
      for (let i = 0; i < 16; i++) sm.emit(x, y, z, rnd(-6, 6), rnd(-3, 5), rnd(-6, 6), rnd(3, 6), 4, rnd(12, 20), 0.18, 0.17, 0.16, 0.8, 0.6, 0.4);
      if (VG.FX && VG.FX.explosion && Math.hypot(x - VG.Game.camera.position.x, z - VG.Game.camera.position.z) < 600) VG.FX.explosion(x, y, z);
    }
  }
  function stepMunitions(dt) {
    const G = VG.Game, sm = S.parts.smoke, fi = S.parts.fire, cam = G.camera.position;
    const ground = munGround;
    // flares: burn and fall for 3 s
    for (const f of S.mun.flares) {
      if (!f.alive) continue;
      f.t += dt;
      f.vel.y -= 9.81 * 0.5 * dt; const e = Math.exp(-1.2 * dt); f.vel.x *= e; f.vel.z *= e;
      f.pos.x += f.vel.x * dt; f.pos.y += f.vel.y * dt; f.pos.z += f.vel.z * dt;
      if (f.t > 3.2 || f.pos.y < ground(f.pos.x, f.pos.z, f.pos.y)) { f.alive = false; continue; }
      if (Math.hypot(f.pos.x - cam.x, f.pos.z - cam.z) < 2500) {
        fi.emit(f.pos.x, f.pos.y, f.pos.z, 0, 0, 0, 0.15, 3.2, 1.2, 1, 0.95, 0.8, 1, 0, 0);
        for (let e = nEmit(18, dt); e > 0; e--) sm.emit(f.pos.x, f.pos.y, f.pos.z, rnd(-0.5, 0.5), rnd(-0.5, 0.5), rnd(-0.5, 0.5), rnd(1.5, 2.6), 0.8, 3.5, 0.92, 0.92, 0.9, 0.55, 0.3, 0.3);
      }
    }
    // missiles
    let n = 0;
    for (const m of S.mun.msl) {
      if (!m.live) continue;
      if (m.target && m.target.ref) proxyOf(m.target.ref);
      const ox = m.pos.x, oy = m.pos.y, oz = m.pos.z;
      const ev = missileStep(m, dt, S.mun.flares, ground);
      // smoke trail every ~4 m, the motor glow while it burns
      const near = Math.hypot(m.pos.x - cam.x, m.pos.z - cam.z) < 2600;
      if (near) {
        const d = Math.hypot(m.pos.x - ox, m.pos.y - oy, m.pos.z - oz), gap = lite() ? 9 : 4;
        m.trail += d;
        while (m.trail > gap) { m.trail -= gap; const k = m.trail / Math.max(d, 1e-3); sm.emit(m.pos.x - (m.pos.x - ox) * k, m.pos.y - (m.pos.y - oy) * k, m.pos.z - (m.pos.z - oz) * k, rnd(-0.6, 0.6), rnd(0, 0.8), rnd(-0.6, 0.6), rnd(3, 5), 1.0, rnd(4, 6), 0.88, 0.88, 0.86, 0.6, 0.2, 0.15); }
        if (m.t < MSL.BOOST) fi.emit(m.pos.x - m.vel.x * 0.006, m.pos.y - m.vel.y * 0.006, m.pos.z - m.vel.z * 0.006, 0, 0, 0, 0.08, 2.4, 1.2, 1, 0.8, 0.5, 1, 0, 0);
      }
      if (ev) { missileDone(m, ev); continue; }
      _m4.lookAt(_p3.set(0, 0, 0), _tf.set(m.vel.x, m.vel.y, m.vel.z), _s3.set(0, 1, 0));
      _q4.setFromRotationMatrix(_m4); // three's lookAt points -z at the target for non-cameras when eye == origin... (store geometry: nose at -z)
      _m4.compose(_p3.set(m.pos.x, m.pos.y, m.pos.z), _q4, _s3.set(1, 1, 1));
      S.mun.mm.setMatrixAt(n++, _m4);
    }
    S.mun.mm.count = n; S.mun.mm.visible = n > 0; if (n) S.mun.mm.instanceMatrix.needsUpdate = true;
    // bombs
    n = 0;
    for (const b of S.mun.bombs) {
      if (!b.live) continue;
      if (bombStep(b, dt, ground)) { bombDone(b); continue; }
      _m4.lookAt(_p3.set(0, 0, 0), _tf.set(b.vel.x, b.vel.y, b.vel.z), _s3.set(0, 1, 0)); _q4.setFromRotationMatrix(_m4);
      _m4.compose(_p3.set(b.pos.x, b.pos.y, b.pos.z), _q4, _s3.set(2.6, 2.6, 0.72));
      S.mun.bm.setMatrixAt(n++, _m4);
    }
    S.mun.bm.count = n; S.mun.bm.visible = n > 0; if (n) S.mun.bm.instanceMatrix.needsUpdate = true;
  }
  function missileDone(m, ev) {
    const G = VG.Game, tg = m.target && m.target.ref, mine = m.owner && m.owner.isPlayer;
    m.live = false;
    if (ev === 'hit' && tg) {
      if (tg.lifeAI && tg.lifeAI.gunner && tg.aiPilot) { if (tg.lifeAI.gunner.alive) G.damage(tg.lifeAI.gunner, 900, m.owner, MSL_DEF, false, _dir.set(m.vel.x, m.vel.y, m.vel.z).normalize(), 100); }
      else hurtVehicle(tg, m.owner && m.owner.isPlayer ? 190 : 140, m.owner, MSL_DEF, 'explosion');
      if (tg === S.mine) { S.hitT = 1; banner('HIT · আঘাত', tg.health > 0 ? 'EJECT IF SHE STARTS TO ROLL' : ''); }
    }
    if (ev === 'expire') boomAt(m.pos.x, m.pos.y, m.pos.z, { radius: 6, power: 8, dmg: 40, fire: 0.3 }, m.owner);
    else if (ev === 'ground' && I.heightAt(m.pos.x, m.pos.z) < -0.6 && m.pos.y < 0.5) { if (VG.IslandPhys && VG.IslandPhys.splash) VG.IslandPhys.splash(m.pos.x, 0, m.pos.z, 3); }
    else boomAt(m.pos.x, m.pos.y, m.pos.z, { radius: 10, power: 16, dmg: ev === 'decoy' ? 30 : 120, fire: 0.8 }, m.owner);
    if (mine && (ev === 'hit' || ev === 'ground')) lifeTrouble('wreck');
    if (mine && ev === 'hit' && VG.HUD && VG.HUD.hitmarker) VG.HUD.hitmarker(tg && tg.health <= 0 ? 'kill' : 'hit');
  }
  function bombDone(b) {
    b.live = false;
    const water = I.heightAt(b.pos.x, b.pos.z) < -0.6 && b.pos.y < 0.5;
    if (water && VG.IslandPhys && VG.IslandPhys.splash) VG.IslandPhys.splash(b.pos.x, 0, b.pos.z, 4);
    boomAt(b.pos.x, Math.max(b.pos.y, water ? 0 : b.pos.y), b.pos.z, { radius: water ? 9 : 15, power: 26, dmg: 280, fire: 2 }, b.owner);
    if (VG.FX) VG.FX.shake = Math.max(VG.FX.shake || 0, Math.max(0, 1.4 - Math.hypot(b.pos.x - VG.Game.camera.position.x, b.pos.z - VG.Game.camera.position.z) / 200));
    if (b.owner && b.owner.isPlayer) lifeTrouble('wreck');
  }

  // ---------- sounds: cannon, seeker tone, missile warning (made on entering, stopped on leaving), one-shot booms ----------
  function voice(kind) {
    const A = VG.Audio, ctx = A && A.ctx && A.ctx();
    if (!ctx || !A.bus) return null;
    try {
      const out = ctx.createGain(); out.gain.value = 0; out.connect(A.bus());
      const o = ctx.createOscillator();
      if (kind === 'gun') { // a buzzing tear: a square wave at the firing rate through a band of noise-ish harmonics
        o.type = 'sawtooth'; o.frequency.value = 75;
        const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; o.connect(f); f.connect(out);
        const lfo = ctx.createOscillator(); lfo.type = 'square'; lfo.frequency.value = GUN.RATE; const lg = ctx.createGain(); lg.gain.value = 0.5;
        lfo.connect(lg); lg.connect(out.gain); lfo.start(); o.start();
        return { ctx, out, o, extra: [lfo] };
      }
      o.type = kind === 'warn' ? 'square' : 'sine'; o.frequency.value = kind === 'warn' ? 1150 : 700; o.connect(out); o.start();
      return { ctx, out, o, extra: [] };
    } catch (_) { return null; }
  }
  function voiceSet(vc, gain, freq, tc) {
    if (!vc) return;
    const t = vc.ctx.currentTime;
    vc.out.gain.setTargetAtTime(gain, t, tc || 0.02);
    if (freq) vc.o.frequency.setTargetAtTime(freq, t, 0.01);
  }
  function voiceStop(vc) { if (!vc) return; try { vc.out.gain.setTargetAtTime(0, vc.ctx.currentTime, 0.03); setTimeout(() => { vc.o.stop(); for (const e of vc.extra) e.stop(); vc.out.disconnect(); }, 200); } catch (_) { /* closed */ } }
  function beepOne(f, dur, vol, type) {
    const A = VG.Audio, ctx = A && A.ctx && A.ctx();
    if (!ctx || !A.bus) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.value = f; o.connect(g); g.connect(A.bus());
    g.gain.setValueAtTime(vol || 0.1, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.start(t); o.stop(t + dur + 0.05);
  }
  // the sonic boom: a double crack and a rolling thump (a near pass rattles the camera)
  function sonicBoom(x, z, mine) {
    const A = VG.Audio, ctx = A && A.ctx && A.ctx();
    const cam = VG.Game.camera.position, d = Math.hypot(x - cam.x, z - cam.z);
    if (VG.FX) VG.FX.shake = Math.max(VG.FX.shake || 0, mine ? 0.5 : Math.max(0, 1.2 - d / 500));
    if (!ctx || !A.bus || d > 3000) return;
    try {
      const t = ctx.currentTime + (mine ? 0 : Math.min(2, d / 340)), vol = mine ? 0.35 : 0.9 / (1 + d / 300);
      for (const dt2 of [0, 0.12]) {
        const n = ctx.createBufferSource(), len = Math.floor(ctx.sampleRate * 0.9), buf = ctx.createBuffer(1, len, ctx.sampleRate), dd = buf.getChannelData(0);
        for (let i = 0; i < len; i++) dd[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.12));
        n.buffer = buf;
        const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400;
        const g = ctx.createGain(); g.gain.value = vol;
        n.connect(f); f.connect(g); g.connect(A.bus()); n.start(t + dt2);
      }
      const o = ctx.createOscillator(), g2 = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(55, t); o.frequency.exponentialRampToValueAtTime(25, t + 1);
      g2.gain.setValueAtTime(vol * 1.2, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 1.2); o.connect(g2); g2.connect(A.bus()); o.start(t); o.stop(t + 1.3);
    } catch (_) { /* closed */ }
  }
  const banner = (a, b) => { if (VG.HUD && VG.HUD.banner) VG.HUD.banner(a, b || ''); };

  // ---------- flying it ----------
  const isFighter = (v) => !!v && !!v.spec && !!v.spec.fighter;
  J.isFighter = isFighter;
  // keys (the internal codes the game translates bound keys to): see the header
  const RJ = { x: 0, y: 0, rud: 0, shift: false, down: false, brake: false, abHeld: false, gun: false, msl: false, bomb: false, flare: false, gear: false, flaps: false, view: false, next: false, use: false };
  function readJet(inp) {
    const d = inp.down, p = inp.pressed, st = inp.stick, o = RJ;
    o.x = clamp((d.KeyD ? 1 : 0) - (d.KeyA ? 1 : 0) + (st ? st.x : 0), -1, 1);
    o.y = clamp((d.KeyW ? 1 : 0) - (d.KeyS ? 1 : 0) + (st ? -st.y : 0), -1, 1);
    o.rud = (d.LeanR ? 1 : 0) - (d.LeanL ? 1 : 0);
    o.shift = !!(d.ShiftLeft || d.ShiftRight); o.down = !!d.KeyC; o.brake = !!(d.Space || d.JetBrake); o.abHeld = !!d.JetAB;
    o.gun = !!inp.mouse[0]; o.msl = !!(p.Mouse2 || p.Digit2 || p.JetMsl); o.bomb = !!(p.KeyV || p.Digit3 || p.JetBomb); o.flare = !!(p.WheelKey || p.JetFlare);
    o.gear = !!(p.KeyG || p.JetGear); o.flaps = !!p.Pistol; o.view = !!(p.Melee || p.JetView); o.next = !!p.Smoke; o.use = !!p.KeyE;
    return o;
  }
  let rmbWas = false;
  function drive(dt, inp, v) {
    const G = VG.Game, p = G.player, k = K(), touch = !!G.touch;
    if (!v || v.removed || !AIR.list.includes(v)) { k.giveBody(); hudHide(); return false; }
    if (!S) return false;
    // the right mouse button is a held button in the game's input: make a fresh press of it a 'pressed' event
    const rmb = !!inp.mouse[2]; if (rmb && !rmbWas) inp.pressed.Mouse2 = true; rmbWas = rmb;
    const c = readJet(inp);
    S.mine = v;
    // F: out (on the ground) or the ejection seat (in the air)
    if (c.use) {
      inp.pressed.KeyE = false;
      if (!v.onGround && v.pos.y - k.groundTop(v.pos.x, v.pos.z, v.pos.y, 1) > 6) { eject(v); return true; }
      if (Math.abs(v.speed) < 8) { k.exitAir(v); return true; }
    }
    // flying controls; on the ground W is "go" (full throttle, nose up past the rotation speed) and S brakes
    let thr = touch ? (c.brake ? -1 : 1) : (c.shift ? 1 : 0) - (c.down ? 1 : 0), pitch = -c.y, roll = c.x, brake = c.brake; // S (y < 0) pulls the nose up
    if (!touch && v.wHold && c.y > 0 && !v.onGround) { thr = 1; pitch = v.pitch < 0.18 ? 0.35 : 0; }
    else if (c.y <= 0 || touch) v.wHold = false;
    if (v.onGround && !touch) {
      if (c.y > 0) { v.wHold = true; thr = 1; pitch = v.speed > v.spec.vRot ? 0.8 : 0; }
      else if (c.y < 0) { pitch = v.speed > v.spec.vRot ? 1 : 0; if (v.speed <= v.spec.vRot) { thr = -1; brake = true; } }
    }
    // taxiing: steering hard holds it at taxi speed (so W and A/D turn it onto the runway without overshooting)
    if (v.onGround && Math.abs(c.x) > 0.3 && v.speed > 14 && v.speed < v.spec.vRot * 0.8) { thr = -1; brake = true; }
    // the afterburner: SHIFT held at full throttle (touch: the AB button)
    const ab = touch ? c.abHeld : c.shift && v.thr > 0.98;
    if (c.gear) { if (v.onGround) banner('GEAR LOCKED DOWN', 'ON THE GROUND'); else { v.gearUp = !v.gearUp; banner(v.gearUp ? 'GEAR UP' : 'GEAR DOWN', 'চাকা ' + (v.gearUp ? 'ভিতরে' : 'নামানো')); } }
    if (c.flaps) { v.flapsOn = !v.flapsOn; banner(v.flapsOn ? 'FLAPS DOWN' : 'FLAPS UP', ''); }
    // auto gear / flaps: up after the climb-out, down low and slow on the approach (a choice the pilot can override)
    if (!v.onGround) {
      const agl = v.pos.y - k.groundTop(v.pos.x, v.pos.z, v.pos.y, 1);
      if (!v.gearAuto && agl > 40 && v.vy > 1) { v.gearUp = true; v.gearAuto = true; v.flapsOn = false; }
      if (v.gearAuto && v.gearUp && agl < 60 && v.vy < -1 && v.speed < 110) { v.gearUp = false; v.flapsOn = true; banner('GEAR DOWN', 'চাকা নামানো'); }
    } else v.gearAuto = false;
    if (c.view) { S.view = S.view === 'cockpit' ? 'chase' : 'cockpit'; S.lookYaw = S.lookPitch = 0; }
    const DI = S.drv; DI.pitch = pitch; DI.roll = roll; DI.yaw = c.rud; DI.thr = thr; DI.ab = ab; DI.brake = brake;
    k.updateAir(v, dt, DI);
    if (G.driving !== v) { hudHide(); return true; } // crashed
    // weapons
    weapons(v, c, dt, p);
    p.pos.set(v.pos.x, v.pos.y + 0.3, v.pos.z); p.vel.set(v.vx, 0, v.vz); p.yaw = v.yaw;
    camera(v, dt, p);
    jetHud(v, dt);
    hint(v);
    k.soundTick(v);
    return true;
  }
  J.drive = drive;
  function weapons(v, c, dt, p) {
    const G = VG.Game, st = v.stores;
    // cannon: a steady rate while held (a tracer every second round)
    S.gunAcc = c.gun && st.gun > 0 && v.health > 0 ? (S.gunAcc || 0) + dt * GUN.RATE : 0;
    let fired = 0;
    while (S.gunAcc >= 1 && st.gun > 0) { S.gunAcc -= 1; st.gun--; fired++; S.round = (S.round || 0) + 1; gunRound(v, p, S.round % 2 === 0); }
    if (fired) {
      p.lastFired = G.now;
      if (VG.FX && VG.FX.muzzle && S.round % 3 === 0) { Q.rot(v.q, 0.55, 2.35, -5.3, _t); VG.FX.muzzle(v.pos.x + _t[0] + v.vx * 0.016, v.pos.y + _t[1] + v.vy * 0.016, v.pos.z + _t[2] + v.vz * 0.016, false); }
    }
    if (c.gun && st.gun <= 0 && !S.gunEmptySaid) { S.gunEmptySaid = true; banner('CANNON EMPTY', 'REARM AT DHAKA AIRPORT OR THE RANGPUR SHELTER'); }
    if (st.gun > 0) S.gunEmptySaid = false;
    if (!S.vGun) S.vGun = voice('gun');
    voiceSet(S.vGun, c.gun && st.gun > 0 ? 0.16 : 0, 0, 0.015);
    // missiles: lock what the seeker sees (aircraft in the air, moving vehicles), fire at the locked target (or straight ahead)
    if ((S.candT -= dt) <= 0) { S.candT = 0.25; lockCands(v); }
    lockStep(v.lock, v, S.cands, dt);
    if (v.lock.target && v.lock.target.ref) proxyOf(v.lock.target.ref);
    if (c.next && S.cands.length) { // T: next target (drops the current one)
      const i = (S.cands.indexOf(v.lock.target) + 1) % S.cands.length; v.lock.target = S.cands[i]; v.lock.t = 0; v.lock.lost = 0;
    }
    if (c.msl) {
      if (st.msl <= 0) banner('NO MISSILES', 'REARM AT A BASE');
      else { const tg = v.lock.state === 'locked' && v.lock.target ? v.lock.target.ref : null; fireMissile(v, tg, p); if (!tg) banner('NO LOCK', 'MISSILE FIRED UNGUIDED'); }
    }
    if (c.bomb) { if (st.bomb <= 0) banner('NO BOMBS', 'REARM AT A BASE'); else dropBomb(v, p); }
    if (c.flare) { if (!popFlares(v)) banner('NO FLARES', ''); else S.flareRun = 0.45; }
    if (S.flareRun > 0) { S.flareRun -= dt; if (S.flareRun <= 0.2 && S.flareRun + dt > 0.2) popFlares(v); } // a second pair just after
    // tones: growl while tracking, steady high tone when locked; the missile warning when one is after us
    if (!S.vSeek) S.vSeek = voice('seek');
    const ls = v.lock.state;
    voiceSet(S.vSeek, st.msl > 0 && ls !== 'none' ? (ls === 'locked' ? 0.07 : (Math.sin(S.t * 26) > 0 ? 0.05 : 0)) : 0, ls === 'locked' ? 1500 : 650);
    let threat = false;
    for (let i = 0; i < S.mun.msl.length; i++) { const m = S.mun.msl[i]; if (m.live && m.target && m.target.ref === v && !m.decoy) { threat = true; break; } }
    if (threat) S.warnT = 0.3;
    if (!S.vWarn) S.vWarn = voice('warn');
    voiceSet(S.vWarn, S.warnT > 0 && threat && Math.sin(S.t * 30) > 0 ? 0.05 : 0, 0, 0.005);
    S.threat = threat;
  }
  // what the seeker can lock: aircraft in the air (AI jets, helicopters, planes), the trouble helicopter, moving vehicles
  function lockCands(v) {
    const out = S.cands; out.length = 0;
    const L = Veh() ? Veh().list : [];
    for (let i = 0; i < L.length; i++) {
      const o = L[i];
      if (o === v || o.removed || o.health <= 0 || !o.spec) continue;
      const air = !!o.spec.air && !o.onGround, moving = Math.abs(o.speed || 0) > 3 || Math.hypot(o.vx || 0, o.vz || 0) > 3;
      if (!air && !moving) continue;
      const dx = o.pos.x - v.pos.x, dy = o.pos.y - v.pos.y, dz = o.pos.z - v.pos.z, d = Math.hypot(dx, dy, dz);
      if (d > LOCK.RANGE + 200) continue;
      // the seeker cannot see through hills and buildings (checked here, a few times a second, near the nose only)
      if ((dx * v.F[0] + dy * v.F[1] + dz * v.F[2]) / (d || 1) > Math.cos(LOCK.CONE * 2.5) && VG.Phys && VG.Phys.los && !VG.Phys.los(v.pos.x, v.pos.y + 2, v.pos.z, o.pos.x, o.pos.y + 1, o.pos.z)) continue;
      out.push(proxyOf(o));
    }
  }
  function eject(v) {
    const k = K();
    banner('EJECT · EJECT', VG.Game.touch ? 'TAP JUMP TO OPEN THE PARACHUTE' : 'SPACE OPENS THE PARACHUTE (IT OPENS BY ITSELF LOW DOWN)');
    beepOne(400, 0.25, 0.15, 'sawtooth');
    if (VG.FX) VG.FX.shake = Math.max(VG.FX.shake || 0, 0.8);
    // the canopy blows off: a puff of smoke and sparks over the cockpit
    Q.rot(v.q, 0, 3, -3, _t);
    if (S.parts) for (let i = 0; i < 12; i++) S.parts.smoke.emit(v.pos.x + _t[0], v.pos.y + _t[1], v.pos.z + _t[2], v.vx * 0.3 + rnd(-3, 3), v.vy * 0.3 + rnd(2, 8), v.vz * 0.3 + rnd(-3, 3), rnd(1, 2), 1, 4, 0.8, 0.78, 0.75, 0.6, 0.6, 0.2);
    v.ejected = true;
    hudHide();
    k.exitAir(v);
  }

  // ---------- cameras: chase (rolls with the jet, swings back behind it) and cockpit ----------
  const _cp = new THREE.Vector3(), _ct = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _cu = new THREE.Vector3(), _cq = new THREE.Quaternion(), _lq = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
  function camera(v, dt, p) {
    const G = VG.Game, cam = G.camera, k = K();
    // mouse / drag look: offsets that ease back after a moment
    const moved = Math.abs(p.lookDX || 0) > 0.5 || Math.abs(p.lookDY || 0) > 0.5;
    S.lookYaw = clamp((S.lookYaw || 0) - (p.lookDX || 0) * 0.004, -2.6, 2.6); S.lookPitch = clamp((S.lookPitch || 0) - (p.lookDY || 0) * 0.004, -1.2, 1.2);
    p.lookDX = p.lookDY = 0;
    S.lookT = moved ? 0 : (S.lookT || 0) + dt;
    if (S.lookT > 1.3) { const e = Math.exp(-2.5 * dt); S.lookYaw *= e; S.lookPitch *= e; }
    const sh = (VG.FX && VG.FX.shake) || 0, gsh = Math.max(0, v.g - 6) * 0.02 + (v.ab > 0.5 && v.speed < 150 ? 0.02 : 0) + Math.max(0, v.mach - 0.95) * 0.08;
    let fov = VG.vfov ? VG.vfov(G.settings.fov) : 70;
    if (S.view === 'cockpit') {
      Q.rot(v.q, 0, 2.95, -3.1, _t);
      cam.position.set(v.pos.x + _t[0], v.pos.y + _t[1], v.pos.z + _t[2]);
      _cq.set(v.q[0], v.q[1], v.q[2], v.q[3]);
      _lq.setFromEuler(_e.set(S.lookPitch, S.lookYaw, 0, 'YXZ'));
      cam.quaternion.copy(_cq).multiply(_lq);
      if (sh + gsh > 0.005) { cam.position.x += (Math.random() - 0.5) * (sh * 0.15 + gsh); cam.position.y += (Math.random() - 0.5) * (sh * 0.15 + gsh); }
      fov += 4;
      if (v.mv && v.mv.glass) { /* the canopy is seen from inside: its back faces are culled */ }
    } else {
      // behind and above along the jet's own axes, smoothed (so the jet visibly pitches and rolls inside the frame)
      const dist = v.spec.cam + Math.min(10, v.speed * 0.025), up = 3.4;
      Q.rot(v.q, 0, 0, 1, _t); // backward
      // the up vector drifts toward the jet's up, leaning to the world's up (banks show, the horizon stays readable);
      // world up on the ground
      _cu.set(v.U[0], v.U[1] + 0.6, v.U[2]);
      if (_cu.lengthSq() < 0.04) _cu.set(v.U[0], v.U[1], v.U[2]);
      _cu.normalize();
      const wantUp = v.onGround ? _up : _cu;
      if (!S.camUp) S.camUp = new THREE.Vector3(0, 1, 0);
      S.camUp.lerp(wantUp, Math.min(1, dt * (v.onGround ? 4 : 2.2))).normalize();
      // free look rotates the offset about the camera's up
      _cq.setFromAxisAngle(S.camUp, S.lookYaw);
      _cp.set(_t[0] * dist, _t[1] * dist, _t[2] * dist).addScaledVector(S.camUp, up).applyQuaternion(_cq);
      _ct.copy(_cp).cross(S.camUp).normalize();
      _lq.setFromAxisAngle(_ct, S.lookPitch); _cp.applyQuaternion(_lq);
      if (!S.camOff) S.camOff = _cp.clone();
      S.camOff.lerp(_cp, Math.min(1, dt * 6));
      cam.position.set(v.pos.x + S.camOff.x, v.pos.y + 1.8 + S.camOff.y, v.pos.z + S.camOff.z);
      // never under the ground / inside a wall close by
      const gy = I.groundAt(cam.position.x, cam.position.z, cam.position.y) + 0.8;
      if (cam.position.y < gy) cam.position.y = gy;
      if (sh + gsh > 0.005) { const a = sh * 0.5 + gsh * 3; cam.position.x += (Math.random() - 0.5) * a; cam.position.y += (Math.random() - 0.5) * a; cam.position.z += (Math.random() - 0.5) * a; }
      cam.up.copy(S.camUp);
      cam.lookAt(v.pos.x + v.F[0] * 30, v.pos.y + 1.8 + v.F[1] * 30, v.pos.z + v.F[2] * 30);
      cam.up.set(0, 1, 0);
      fov += clamp(v.speed / 300, 0, 1) * 10 + v.ab * 3;
    }
    if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix(); }
    cam.updateMatrixWorld();
  }

  // ---------- HUD (one 2D canvas over the game while flying) ----------
  let hc = null, hx = null;
  function hudEl() {
    if (hc) return hc;
    hc = document.createElement('canvas'); hc.id = 'jetHud';
    hc.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:4;display:none';
    (document.body).appendChild(hc);
    hx = hc.getContext('2d');
    return hc;
  }
  function hudHide() { if (hc && hc.style.display !== 'none') hc.style.display = 'none'; if (S) S.hudOn = false; }
  const _sv = new THREE.Vector3();
  // world point -> screen px (returns false behind the camera)
  function proj(x, y, z, out) {
    const cam = VG.Game.camera;
    _sv.set(x, y, z).project(cam);
    if (_sv.z > 1 || _sv.z < -1) return false;
    out.x = (_sv.x * 0.5 + 0.5) * hc.width; out.y = (-_sv.y * 0.5 + 0.5) * hc.height;
    return true;
  }
  const _s1 = { x: 0, y: 0 }, _s2 = { x: 0, y: 0 }, _bi = { x: 0, y: 0, z: 0, t: 0 };
  const GREEN = '#86ff9e', RED = '#ff5a4a', AMBER = '#ffcc4d';
  function jetHud(v, dt) {
    const G = VG.Game, k = K();
    hudEl();
    const W = Math.max(320, (root.innerWidth || 960) | 0), H = Math.max(200, (root.innerHeight || 540) | 0);
    if (hc.width !== W || hc.height !== H) { hc.width = W; hc.height = H; }
    if (!S.hudOn) { hc.style.display = 'block'; S.hudOn = true; }
    const x = hx, cock = S.view === 'cockpit', cx = W / 2, cy = H / 2, u = Math.min(W, H) / 540;
    x.clearRect(0, 0, W, H);
    x.lineWidth = Math.max(1, 1.4 * u); x.strokeStyle = GREEN; x.fillStyle = GREEN; x.font = `700 ${Math.round(14 * u)}px Rajdhani, sans-serif`; x.textBaseline = 'middle';
    x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = 3;
    const agl = v.pos.y - k.groundTop(v.pos.x, v.pos.z, v.pos.y, 1);
    // gun cross (where the cannon points, 600 m out) and the flight path marker
    if (proj(v.pos.x + v.F[0] * 600, v.pos.y + 2.3 + v.F[1] * 600, v.pos.z + v.F[2] * 600, _s1)) {
      const r = 9 * u; x.beginPath(); x.moveTo(_s1.x - r, _s1.y); x.lineTo(_s1.x - r * 0.35, _s1.y); x.moveTo(_s1.x + r * 0.35, _s1.y); x.lineTo(_s1.x + r, _s1.y);
      x.moveTo(_s1.x, _s1.y - r); x.lineTo(_s1.x, _s1.y - r * 0.35); x.moveTo(_s1.x, _s1.y + r * 0.35); x.lineTo(_s1.x, _s1.y + r); x.stroke();
      // the seeker's circle around it (missiles left)
      if (v.stores.msl > 0) { x.globalAlpha = 0.6; x.beginPath(); x.arc(_s1.x, _s1.y, Math.tan(LOCK.CONE) / Math.tan(G.camera.fov * Math.PI / 360) * H / 2, 0, 6.3); x.stroke(); x.globalAlpha = 1; }
    }
    if (!v.onGround && v.speed > 20 && proj(v.pos.x + v.vx / v.speed * 600, v.pos.y + v.vy / v.speed * 600, v.pos.z + v.vz / v.speed * 600, _s2)) {
      const r = 6 * u; x.beginPath(); x.arc(_s2.x, _s2.y, r, 0, 6.3); x.moveTo(_s2.x - r * 2.4, _s2.y); x.lineTo(_s2.x - r, _s2.y); x.moveTo(_s2.x + r, _s2.y); x.lineTo(_s2.x + r * 2.4, _s2.y); x.moveTo(_s2.x, _s2.y - r); x.lineTo(_s2.x, _s2.y - r * 2); x.stroke();
    }
    // targets: boxes; the lock: a diamond with range; tracking: a shrinking circle
    const L = v.lock;
    for (const c of S.cands) {
      if (!proj(c.pos.x, c.pos.y + (c.aimY || 1), c.pos.z, _s1)) continue;
      const d = Math.hypot(c.pos.x - v.pos.x, c.pos.y - v.pos.y, c.pos.z - v.pos.z), hostile = c.ref && c.ref.hostile;
      x.strokeStyle = hostile ? RED : GREEN;
      const r = 8 * u;
      if (c === L.target) {
        if (L.state === 'locked') {
          x.lineWidth = 2.2 * u; x.beginPath(); x.moveTo(_s1.x, _s1.y - r * 1.8); x.lineTo(_s1.x + r * 1.8, _s1.y); x.lineTo(_s1.x, _s1.y + r * 1.8); x.lineTo(_s1.x - r * 1.8, _s1.y); x.closePath(); x.stroke();
          x.fillStyle = hostile ? RED : GREEN; x.textAlign = 'center'; x.fillText('LOCK ' + (d / 1000).toFixed(1) + ' KM', _s1.x, _s1.y + r * 3); x.lineWidth = Math.max(1, 1.4 * u);
        } else {
          const kk = 1 - clamp(L.t / LOCK.TIME, 0, 1); x.beginPath(); x.arc(_s1.x, _s1.y, r * (1.4 + 3 * kk), 0, 6.3); x.stroke();
        }
      } else if (d < LOCK.RANGE) x.strokeRect(_s1.x - r, _s1.y - r, r * 2, r * 2);
    }
    x.strokeStyle = GREEN; x.fillStyle = GREEN;
    // incoming missiles: red boxes
    for (const m of S.mun.msl) if (m.live && m.target && m.target.ref === v && proj(m.pos.x, m.pos.y, m.pos.z, _s1)) { x.strokeStyle = RED; x.strokeRect(_s1.x - 6 * u, _s1.y - 6 * u, 12 * u, 12 * u); x.strokeStyle = GREEN; }
    // bomb pipper: where a bomb dropped now would land
    if (v.stores.bomb > 0 && !v.onGround && agl < 2000 && ++S.bombN % 3 === 0) bombImpact(v.pos.x, v.pos.y, v.pos.z, v.vx, v.vy, v.vz, v.pos.y - agl, _bi);
    if (v.stores.bomb > 0 && !v.onGround && agl < 2000 && proj(_bi.x, _bi.y + 0.5, _bi.z, _s1)) {
      x.strokeStyle = AMBER; x.beginPath(); x.arc(_s1.x, _s1.y, 7 * u, 0, 6.3); x.moveTo(_s1.x - 2 * u, _s1.y); x.lineTo(_s1.x + 2 * u, _s1.y); x.stroke();
      if (proj(v.pos.x + v.vx / Math.max(1, v.speed) * 600, v.pos.y + v.vy / Math.max(1, v.speed) * 600, v.pos.z + v.vz / Math.max(1, v.speed) * 600, _s2)) { x.globalAlpha = 0.5; x.beginPath(); x.moveTo(_s2.x, _s2.y); x.lineTo(_s1.x, _s1.y); x.stroke(); x.globalAlpha = 1; }
      x.strokeStyle = GREEN;
    }
    // cockpit: the horizon and pitch ladder (rolled with the jet), the heading tape
    if (cock) {
      x.save(); x.beginPath(); x.rect(W * 0.2, H * 0.12, W * 0.6, H * 0.72); x.clip();
      const pxDeg = H / 2 / (G.camera.fov / 2); // px per degree
      x.translate(cx, cy); x.rotate(-v.bank);
      const p0 = v.pitch * 180 / Math.PI;
      for (let a = -90; a <= 90; a += 10) {
        const yy = (p0 - a) * pxDeg; if (Math.abs(yy) > H * 0.45) continue;
        const w = a === 0 ? W * 0.28 : W * 0.07;
        x.beginPath();
        if (a < 0) x.setLineDash([6 * u, 5 * u]);
        x.moveTo(-w, yy); x.lineTo(-w * 0.25, yy); x.moveTo(w * 0.25, yy); x.lineTo(w, yy); x.stroke(); x.setLineDash([]);
        if (a) { x.textAlign = 'right'; x.fillText(String(Math.abs(a)), -w - 4 * u, yy); }
      }
      x.restore();
      // heading tape
      const hd = ((-v.yaw * 180 / Math.PI) % 360 + 360) % 360; // 0 = north (-z), clockwise
      x.textAlign = 'center';
      for (let a = Math.floor(hd / 10) * 10 - 40; a <= hd + 40; a += 10) {
        const xx = cx + (a - hd) * W * 0.004, hh = ((a % 360) + 360) % 360;
        x.beginPath(); x.moveTo(xx, H * 0.07); x.lineTo(xx, H * 0.07 + (hh % 30 ? 5 : 10) * u); x.stroke();
        if (hh % 30 === 0) x.fillText(hh === 0 ? 'N' : hh === 90 ? 'E' : hh === 180 ? 'S' : hh === 270 ? 'W' : String(hh / 10), xx, H * 0.07 + 20 * u);
      }
      x.fillText(String(Math.round(hd)).padStart(3, '0'), cx, H * 0.035);
      // the waterline (where the nose points)
      x.beginPath(); x.moveTo(cx - 22 * u, cy); x.lineTo(cx - 9 * u, cy); x.lineTo(cx - 4 * u, cy + 6 * u); x.lineTo(cx, cy); x.lineTo(cx + 4 * u, cy + 6 * u); x.lineTo(cx + 9 * u, cy); x.lineTo(cx + 22 * u, cy); x.stroke();
    } else {
      const hd = ((-v.yaw * 180 / Math.PI) % 360 + 360) % 360;
      x.textAlign = 'center'; x.fillText('HDG ' + String(Math.round(hd) % 360).padStart(3, '0'), cx, H * 0.1);
    }
    // numbers: speed left, altitude right, the rest along the bottom
    const kmh = Math.round(v.speed * 3.6);
    x.font = `700 ${Math.round(22 * u)}px Rajdhani, sans-serif`;
    x.textAlign = 'right'; x.fillText(kmh + '', W * 0.22, cy); x.strokeRect(W * 0.22 - 64 * u, cy - 15 * u, 70 * u, 30 * u);
    x.textAlign = 'left'; x.fillText(Math.round(v.pos.y) + '', W * 0.78, cy); x.strokeRect(W * 0.78 - 6 * u, cy - 15 * u, 76 * u, 30 * u);
    x.font = `700 ${Math.round(13 * u)}px Rajdhani, sans-serif`;
    x.textAlign = 'right'; x.fillText('KM/H · M ' + v.mach.toFixed(2), W * 0.22, cy + 26 * u); x.fillText('G ' + v.g.toFixed(1), W * 0.22, cy + 44 * u);
    x.textAlign = 'left'; x.fillText('ALT M · AGL ' + Math.max(0, Math.round(agl)), W * 0.78, cy + 26 * u);
    x.fillText((v.vy >= 0 ? '▲ ' : '▼ ') + Math.abs(v.vy).toFixed(0) + ' M/S', W * 0.78, cy + 44 * u);
    // throttle, gear, flaps, brakes, stores
    const st = v.stores, by = H * 0.86;
    x.textAlign = 'center';
    x.fillText(`THR ${Math.round(v.thr * 100)}%${v.ab > 0.5 ? ' · AB' : ''} · GEAR ${v.gear > 0.95 ? 'DN' : v.gear < 0.05 ? 'UP' : '··'}${v.flaps > 0.5 ? ' · FLAPS' : ''}${v.brakeA > 0.3 ? ' · AIRBRAKE' : ''}`, cx, by);
    x.fillText(`GUN ${st.gun} · MSL ${st.msl} · BOMB ${st.bomb} · FLR ${st.flare}`, cx, by + 18 * u);
    // the throttle bar (yellow past 100 % = afterburner)
    const tx = W * 0.22 - 64 * u, ty = cy + 60 * u, th = 60 * u;
    x.strokeRect(tx, ty, 8 * u, th); x.fillRect(tx, ty + th * (1 - v.thr), 8 * u, th * v.thr);
    if (v.ab > 0.02) { x.fillStyle = AMBER; x.fillRect(tx, ty - 14 * u * v.ab, 8 * u, 14 * u * v.ab); x.fillStyle = GREEN; }
    // warnings
    const warn = S.warn; warn.length = 0;
    if (S.threat && Math.sin(S.t * 12) > -0.3) warn.push(RED, 'MISSILE · FLARES (' + (G.touch ? 'FLARE' : G.keyLabel('wheel')) + ')');
    if (v.stall && !v.onGround) warn.push(RED, 'STALL');
    if (!v.onGround && v.vy < -12 && agl < -v.vy * 4 && agl < 400) warn.push(RED, 'PULL UP');
    if (v.health < v.spec.hp * 0.35 && v.health > 0) warn.push(AMBER, v.health < v.spec.hp * 0.15 ? 'ENGINE FIRE · EJECT' : 'DAMAGE');
    if (v.edge && !v.onGround) warn.push(AMBER, 'TURN BACK · EDGE OF NIL SAGAR');
    if (S.rearm) warn.push(GREEN, S.rearm);
    else if (!J.storesFull(st) && (st.msl === 0 || st.gun < 60)) warn.push(AMBER, 'RTB · REARM AT DHAKA AIRPORT OR RANGPUR');
    x.font = `700 ${Math.round(17 * u)}px Rajdhani, sans-serif`;
    for (let i = 0; i < warn.length; i += 2) { x.fillStyle = warn[i]; x.fillText(warn[i + 1], cx, H * (cock ? 0.2 : 0.17) + i * 11 * u); }
    x.shadowBlur = 0;
    // high G: the edges grey out
    if (v.g > 7.5) { const a = clamp((v.g - 7.5) / 3, 0, 0.6); const gr = x.createRadialGradient(cx, cy, H * 0.25, cx, cy, H * 0.8); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${a})`); x.fillStyle = gr; x.fillRect(0, 0, W, H); }
    // the panel under the radar
    I.panel.speed = `${kmh}<small>KM/H · ALT ${Math.round(Math.max(0, v.pos.y))} M · THR ${Math.round(v.thr * 100)}%${v.ab > 0.5 ? ' AB' : ''}</small>`;
    I.panel.bar = v.health / v.spec.hp;
  }

  function hint(v) {
    const G = VG.Game, t = !!G.touch, ground = v.onGround;
    const key = (t ? 't' : 'k') + (ground ? 'g' : 'a') + (S && S.view === 'cockpit' ? 'c' : '');
    if (S && S.hintKey === key) return;
    if (S) S.hintKey = key;
    const L = (a) => G.keyLabel(a);
    let h;
    if (t) h = ground ? '[{use}] EXIT · STICK STEER, PULL TO LIFT OFF · AB HOLD · BRK HOLD · GEAR · VIEW' : '[{use}] EJECT · STICK PITCH/ROLL · FIRE GUN · MSL · BOMB · FLARE · AB · BRK · GEAR · VIEW';
    else if (ground) h = `[{use}] EXIT · W GO / TAKE OFF · A/D STEER · ${L('sprint')}/${L('crouch')} THROTTLE (HOLD ${L('sprint')} AT 100%: AFTERBURNER) · ${L('jump')} BRAKE · ${L('melee')} VIEW`;
    else h = `[{use}] EJECT · W/S PITCH · A/D ROLL · ${L('leanL')}/${L('leanR')} RUDDER · ${L('fire')} GUN · ${L('ads')} MISSILE · ${L('talk')} BOMB · ${L('wheel')} FLARES · ${L('frag')} GEAR · ${L('pistol')} FLAPS · ${L('smoke')} TARGET · ${L('melee')} VIEW`;
    I.setDriveHint(h);
  }
  J.hint = hint;

  // ---------- the air guard: AI jets at trouble 4-5 while the player flies a Baaz ----------
  function guardWant(G) {
    const L = VG.Life, ls = L && L._s ? L._s() : null, lv = ls && L.troubleLevel ? L.troubleLevel(ls.trouble) : 0;
    const dv = G.driving;
    if (!isFighter(dv) || !G.player.alive) return { lv, n: 0 };
    return { lv, n: lv >= 5 ? 2 : lv >= 4 ? 1 : 0 };
  }
  function spawnGuard(G) {
    const me = G.driving, AR = I.byId ? I.byId.army : null;
    // they come from the army base's side, at the player's height, 2.2 km out
    const ax = (AR ? AR.x : 0) - me.pos.x, az = (AR ? AR.z : -1900) - me.pos.z, al = Math.hypot(ax, az) || 1;
    let x = me.pos.x + ax / al * 2200 + rnd(-300, 300), z = me.pos.z + az / al * 2200 + rnd(-300, 300);
    const b = I.BOUNDS; x = clamp(x, b.x0 + 200, b.x1 - 200); z = clamp(z, b.z0 + 200, b.z1 - 200);
    const y = Math.max(me.pos.y + rnd(50, 200), Math.max(0, I.groundAt(x, z)) + 350);
    const yaw = Math.atan2(-(me.pos.x - x), -(me.pos.z - z));
    const v = AIR.spawn('fighter', x, y, z, yaw, { look: 'guard', seed: S.guards.length });
    if (!v) return null;
    if (v.park) { VG.Phys.remove(v.park); v.park = null; }
    if (v.removeUse) { v.removeUse(); v.removeUse = null; }
    v.onGround = false; v.gearUp = true; v.gear = 0; v.thr = 1; v.speed = 230;
    v.vx = v.F[0] * 230; v.vy = v.F[1] * 230; v.vz = v.F[2] * 230;
    v.ai = { t: 0, burst: 0, gunT: 2, mslT: 6, lock: newLock(), out: {}, leave: 0, flareT: 0 };
    v.hostile = true; v.noRespawn = true; v.home = null;
    S.guards.push(v);
    say('এয়ার গার্ড উড়ছে, বাজ-কে নামাও!', 'Air guard scrambling, bring that Baaz down!');
    banner('AIR GUARD SCRAMBLED', 'এয়ার গার্ডের জেট আসছে · FLARES ON ' + (G.touch ? 'FLARE' : G.keyLabel('wheel')));
    return v;
  }
  const say = (bn, en) => { if (VG.IslandSound && VG.IslandSound.say) VG.safe('jet-say', () => VG.IslandSound.say({ bn, en, who: { bn: 'এয়ার গার্ড', en: 'Air guard' } })); };
  const shooterAI = { id: 'airGuard', name: 'Air guard', isPlayer: false, team: 1, alive: true, pos: { x: 0, y: 0, z: 0 }, lastFired: -99 };
  function guardTick(v, dt, G) {
    const a = v.ai, me = isFighter(G.driving) ? G.driving : null, k = K();
    a.t += dt;
    if (v.health <= 0 || v.removed) { k.updateAir(v, dt, {}); return; }
    let tx, ty, tz, tvx = 0, tvy = 0, tvz = 0;
    const want = guardWant(G).n;
    if (me && want > 0) { tx = me.pos.x; ty = me.pos.y; tz = me.pos.z; tvx = me.vx; tvy = me.vy; tvz = me.vz; a.leave = 0; }
    else {
      // nothing to chase: circle the last spot a while, then head for the edge of the map and go
      a.leave += dt;
      const ang = a.t * 0.15, c = a.leave > 20 ? { x: v.pos.x * 3, z: v.pos.z * 3 } : (S.lastMe || v.pos);
      tx = c.x + Math.cos(ang) * 900; tz = c.z + Math.sin(ang) * 900; ty = 600;
    }
    k.updateAir(v, dt, autopilot(v, tx, ty, tz, tvx, tvy, tvz, k.ENV, a.out));
    if (!me || want === 0) return;
    // guns: bursts when the player is in front and close
    const o = a.out;
    a.gunT -= dt;
    if (o.off < 0.045 && o.dist < 700 && a.gunT <= 0 && (!VG.Phys.los || VG.Phys.los(v.pos.x, v.pos.y, v.pos.z, me.pos.x, me.pos.y + 1, me.pos.z))) { a.burst = 12; a.gunT = rnd(2.8, 4.2); }
    if (a.burst > 0) {
      a.acc = (a.acc || 0) + dt * GUN.RATE;
      while (a.acc >= 1 && a.burst > 0) { a.acc -= 1; a.burst--; shooterAI.pos.x = v.pos.x; shooterAI.pos.y = v.pos.y; shooterAI.pos.z = v.pos.z; gunRound(v, shooterAI, a.burst % 2 === 0); }
      if (VG.Audio && VG.Audio.shot && a.burst % 4 === 0) VG.Audio.shot('lmg', false, v.pos.x, v.pos.z);
    }
    // missiles: locked on the player, from range; two each
    S.oneCand[0] = proxyOf(me);
    lockStep(a.lock, v, S.oneCand, dt);
    a.mslT -= dt;
    if (a.lock.state === 'locked' && o.dist > 600 && o.dist < 2400 && a.mslT <= 0 && v.stores.msl > 2) {
      a.mslT = rnd(9, 14);
      if (fireMissile(v, me, shooterAI)) say('মিসাইল ছাড়া হলো!', 'Fox two!');
    }
    // flares when the player's missile comes for it
    a.flareT -= dt;
    if (a.flareT <= 0) for (let i = 0; i < S.mun.msl.length; i++) {
      const m = S.mun.msl[i];
      if (!(m.live && m.target && m.target.ref === v && m.owner && m.owner.isPlayer && Math.hypot(m.pos.x - v.pos.x, m.pos.y - v.pos.y, m.pos.z - v.pos.z) < 900)) continue;
      if (Math.random() < 0.6) popFlares(v);
      a.flareT = 2.5; break;
    }
  }

  // ---------- per-jet effects: contrails, wingtip vapour, damage smoke and fire, the sonic boom ----------
  function effects(v, dt, near) {
    if (!S.parts || near > 2200) return;
    const sm = S.parts.smoke, fi = S.parts.fire, k = K(), hurt = 1 - v.health / v.spec.hp, L = lite();
    // the sonic boom: crossing the sound barrier (once per crossing), a vapour cone ring
    const sup = v.speed > v.spec.boom;
    if (sup && !v.supersonic) {
      sonicBoom(v.pos.x, v.pos.z, v === S.mine);
      if (v === S.mine) banner('SONIC BOOM', 'শব্দের চেয়ে দ্রুত · MACH ' + v.mach.toFixed(2));
      for (let i = 0; i < (L ? 14 : 36); i++) {
        const a = i / (L ? 14 : 36) * 6.283, ca = Math.cos(a), sa = Math.sin(a);
        const ox = (v.R[0] * ca + v.U[0] * sa) * 2.6, oy = (v.R[1] * ca + v.U[1] * sa) * 2.6, oz = (v.R[2] * ca + v.U[2] * sa) * 2.6;
        sm.emit(v.pos.x + ox + v.F[0] * 2, v.pos.y + 2 + oy + v.F[1] * 2, v.pos.z + oz + v.F[2] * 2, v.vx * 0.9 + ox * 3, v.vy * 0.9 + oy * 3, v.vz * 0.9 + oz * 3, rnd(0.35, 0.6), 2.2, 5, 0.95, 0.96, 0.98, 0.7, 3, 0);
      }
    }
    v.supersonic = v.speed > v.spec.boom - (v.supersonic ? 12 : 0);
    if (v.onGround || v.sunk) return;
    // contrails high up, wingtip vapour in hard turns
    const high = v.pos.y > 900 && v.speed > 120, vapour = v.g > 5.5 && v.speed > 120;
    if ((high || vapour) && near < 2200) {
      v.trail = (v.trail || 0) + v.speed * dt;
      const gap = L ? 14 : high ? 7 : 5;
      while (v.trail > gap) {
        v.trail -= gap;
        const back = v.trail / Math.max(1, v.speed);
        for (let sd = -1; sd <= 1; sd += 2) {
          const x = v.pos.x + v.R[0] * sd * 4.8 - v.vx * back, y = v.pos.y + 1.9 + v.R[1] * sd * 4.8 - v.vy * back, z = v.pos.z + v.R[2] * sd * 4.8 - v.vz * back;
          if (high) sm.emit(x, y, z, 0, 0, 0, rnd(5, 8), 0.8, rnd(5, 8), 0.97, 0.97, 0.99, 0.55, 0.05, 0);
          else sm.emit(x, y, z, v.vx * 0.1, v.vy * 0.1, v.vz * 0.1, rnd(0.25, 0.45), 0.4, 1.4, 0.95, 0.96, 0.98, 0.45, 1, 0);
        }
      }
    }
    // the afterburner's sparks at night / close by
    if (v.ab > 0.5 && near < 300 && !L) for (let e = nEmit(25 * v.ab, dt); e > 0; e--) fi.emit(v.pos.x - v.F[0] * 8, v.pos.y + 2 - v.F[1] * 8, v.pos.z - v.F[2] * 8, -v.F[0] * 30 + v.vx * 0.7 + rnd(-2, 2), -v.F[1] * 30 + v.vy * 0.7 + rnd(-2, 2), -v.F[2] * 30 + v.vz * 0.7 + rnd(-2, 2), rnd(0.1, 0.2), 0.8, 0.4, 1, 0.7, 0.4, 0.9, 0, 0);
    // damage: grey smoke from the engine past half damage, black smoke and fire when it is going down
    if (hurt > 0.45) {
      const kk = clamp((hurt - 0.45) / 0.55, 0, 1), dead = v.health <= 0;
      const ex = v.pos.x - v.F[0] * 7.5, ey = v.pos.y + 2 - v.F[1] * 7.5, ez = v.pos.z - v.F[2] * 7.5;
      for (let e = nEmit((L ? 10 : 22) + 30 * kk, dt); e > 0; e--) sm.emit(ex + rnd(-0.5, 0.5), ey + rnd(-0.5, 0.5), ez + rnd(-0.5, 0.5), v.vx * 0.15 + rnd(-1, 1), v.vy * 0.15 + rnd(0, 1.5), v.vz * 0.15 + rnd(-1, 1), rnd(2.5, 4.5), 1.2, 4 + 5 * kk,
        0.45 - 0.35 * kk, 0.44 - 0.35 * kk, 0.43 - 0.34 * kk, 0.6 + 0.3 * kk, 0.2, 0.3);
      if (hurt > 0.85 || dead) for (let e = nEmit(L ? 18 : 40, dt); e > 0; e--) fi.emit(ex + rnd(-0.6, 0.6), ey + rnd(-0.4, 0.4), ez + rnd(-0.6, 0.6), v.vx * 0.3 + rnd(-2, 2), v.vy * 0.3 + rnd(0, 3), v.vz * 0.3 + rnd(-2, 2), rnd(0.3, 0.6), 2, 4.5, 1, 0.6, 0.25, 0.95, 0.8, 0);
    }
  }

  // ---------- rearming and repairs: parked at the Dhaka apron or by the Rangpur shelter ----------
  function atBase(v) {
    if (!v.onGround || Math.abs(v.speed) > 1) return '';
    for (const isl of I.ISLANDS || []) {
      if (isl.id !== 'airport') continue;
      for (const pd of isl.pads || []) if (pd.paint === 'concrete' && pd.x0 !== undefined && v.pos.x > pd.x0 && v.pos.x < pd.x1 && v.pos.z > pd.z0 && v.pos.z < pd.z1) return 'DHAKA APRON';
      const rw = I.RUNWAY; if (rw && v.pos.x > rw.x0 && v.pos.x < rw.x1 && v.pos.z > rw.z0 - 15 && v.pos.z < rw.z1 + 15) return 'DHAKA RUNWAY';
    }
    if (S.shelter && Math.hypot(v.pos.x - S.shelter.x, v.pos.z - S.shelter.z) < 40) return 'RANGPUR SHELTER';
    return '';
  }
  function rearmTick(v, dt) {
    const at = atBase(v), was = J.storesFull(v.stores) && v.health >= v.spec.hp;
    const full = rearmStep(v.stores, dt, !!at);
    if (at && v.health < v.spec.hp && v.health > 0) v.health = Math.min(v.spec.hp, v.health + v.spec.hp * dt / REARM);
    if (v === S.mine) {
      S.rearm = at && !(full && v.health >= v.spec.hp) ? `REARMING AND REPAIRS · ${at} · ${Math.round(100 * Math.min(1, v.stores.part || 0.99))}%` : '';
      if (at && !was && full && v.health >= v.spec.hp) { banner('REARMED', `${at} · অস্ত্র ভরা হয়েছে`); beepOne(1200, 0.15, 0.1); }
    }
  }

  // ---------- touch buttons (in the touch layer, shown only in the jet) ----------
  function touchUI(G) {
    if (!G.touch || S.touch) return;
    const rootEl = document.getElementById('touch');
    if (!rootEl) return;
    // left of FIRE (clear of USE above it): AB and BRK held under the thumb, MSL and FLARE above them; BOMB, GEAR, VIEW
    // along the top right
    const near = document.createElement('div'), top = document.createElement('div');
    near.id = 'jetTouch'; top.id = 'jetTouchTop';
    near.style.cssText = 'position:absolute;right:calc(128px + env(safe-area-inset-right));bottom:30px;display:none;flex-wrap:wrap-reverse;gap:8px;width:144px;z-index:4';
    top.style.cssText = 'position:absolute;right:calc(12px + env(safe-area-inset-right));top:54px;display:none;gap:8px;z-index:4';
    const inp = G.input, mk = (box, label, down, up, w) => {
      const b = document.createElement('button'); b.className = 'tb'; b.textContent = label;
      b.style.cssText = `position:static;width:${w || 64}px;height:50px;font-size:13px;border-radius:10px;display:flex;align-items:center;justify-content:center`;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); b.classList.add('held'); down(); });
      const rel = () => { b.classList.remove('held'); if (up) up(); };
      b.addEventListener('pointerup', rel); b.addEventListener('pointercancel', rel);
      box.appendChild(b); return b;
    };
    mk(near, 'AB', () => { inp.down.JetAB = true; }, () => { inp.down.JetAB = false; }); mk(near, 'BRK', () => { inp.down.JetBrake = true; }, () => { inp.down.JetBrake = false; });
    mk(near, 'MSL', () => { inp.pressed.JetMsl = true; }); mk(near, 'FLARE', () => { inp.pressed.JetFlare = true; });
    mk(top, 'BOMB', () => { inp.pressed.JetBomb = true; }, null, 58); mk(top, 'GEAR', () => { inp.pressed.JetGear = true; }, null, 58); mk(top, 'VIEW', () => { inp.pressed.JetView = true; }, null, 58);
    rootEl.appendChild(near); rootEl.appendChild(top);
    S.touch = [near, top];
  }
  function touchShow(on) { if (S.touch && S.touchOn !== on) { S.touchOn = on; for (const el of S.touch) el.style.display = on ? 'flex' : 'none'; } }

  // ---------- the hook ----------
  I.hooks.push({
    name: 'jet',
    start(w) {
      if (!AIR._k) return;
      S = { world: w, scene: w.scene, t: 0, view: 'chase', own: [], boxes: [], cands: [], oneCand: [null], guards: [], guardT: 8, mine: null, warnT: 0, rearm: '',
        candT: 0, bombN: 0, drv: { pitch: 0, roll: 0, yaw: 0, thr: 0, ab: false, brake: false }, warn: [], lookYaw: 0, lookPitch: 0, lookT: 0, hudOn: false, hintKey: '', touch: null, touchOn: false, strip: null, shelter: null, lastMe: null, flareRun: 0 };
      S.parts = pools(w.scene);
      S.mun = munitions(w.scene);
      S.spawnDue = true; // on the first tick: every hook has started by then (props, the firing range: their boxes count)
      VG.safe('jet-touch', () => touchUI(VG.Game));
    },
    stop() {
      if (!S) return;
      const G = VG.Game;
      hudHide();
      for (const vc of [S.vGun, S.vSeek, S.vWarn]) voiceStop(vc);
      for (const v of S.guards) if (!v.removed && AIR.despawn) AIR.despawn(v);
      for (const m of S.own) { if (m.parent) m.parent.remove(m); m.geometry.dispose(); }
      if (S.samGroup && S.samGroup.parent) S.samGroup.parent.remove(S.samGroup);
      for (const b of S.boxes) VG.Phys.remove(b);
      if (S.parts) { S.parts.smoke.dispose(); S.parts.fire.dispose(); }
      for (const m of [S.mun.mm, S.mun.bm]) if (m.parent) m.parent.remove(m);
      if (S.touch) for (const el of S.touch) if (el.parentNode) el.parentNode.removeChild(el);
      for (const k in MATS) { const m = MATS[k]; m.paint.dispose(); m.map.dispose(); delete MATS[k]; }
      for (const k in GEO) { if (GEO[k] && GEO[k].dispose) GEO[k].dispose(); else if (GEO[k]) for (const n in GEO[k]) if (GEO[k][n] && GEO[k][n].dispose) GEO[k][n].dispose(); delete GEO[k]; }
      for (const m of [flameMat, hazeMat, storeMat, navMat, shelterMat]) if (m) m.dispose();
      flameMat = hazeMat = storeMat = navMat = shelterMat = null;
      if (G) G.camera.up.set(0, 1, 0);
      S = null;
    },
    tick(dt, real, G) {
      if (!S) return;
      if (S.spawnDue) {
        S.spawnDue = false;
        VG.safe('jet-spawn', () => spawnApron()); VG.safe('jet-shelter', () => spawnShelter()); VG.safe('jet-sam', () => buildSam());
        VG.safe('jet-map', () => landmarks());
      }
      S.t += dt;
      const cam = G.camera.position, mine = isFighter(G.driving) ? G.driving : null, k = AIR._k;
      if (!mine) { if (S.hudOn) hudHide(); S.mine = null; voiceSet(S.vGun, 0); voiceSet(S.vSeek, 0); voiceSet(S.vWarn, 0); }
      else S.lastMe = { x: mine.pos.x, z: mine.pos.z };
      touchShow(!!mine);
      S.warnT = Math.max(0, S.warnT - dt);
      // every fighter: unmanned ones glide on (after an ejection) or sit parked; effects and animation for all
      const ft = S.t % 1.25, flash = ft < 0.07 || (ft > 0.2 && ft < 0.26);
      for (const key in GEO) if (GEO[key] && GEO[key].nav) GEO[key].nav.setDrawRange(0, flash ? Infinity : GEO[key].nav.userData.steady);
      for (let i = 0; i < AIR.list.length; i++) {
        const v = AIR.list[i];
        if (!isFighter(v) || v.removed) continue;
        const near = Math.hypot(v.pos.x - cam.x, v.pos.z - cam.z);
        if (v.ai) { try { guardTick(v, dt, G); } catch (e) { console.error('[jet-ai]', e); v.ai = null; } }
        else if (v !== G.driving && !v.driver && (!v.onGround || v.speed > 0.05)) {
          k.updateAir(v, dt, {});
          if (v.onGround && v.speed <= 0.05 && !v.park && v.health > 0) k.parkAir(v);
        }
        if (!v.ai) rearmTick(v, dt);
        animate(v, dt, near, flash);
        effects(v, dt, near);
      }
      // the parachute from the ejection seat opens by itself low down
      const c = AIR.chute;
      if (c && c.seat && !c.open && c.t > 1.2 && c.pos.y - k.groundTop(c.pos.x, c.pos.z, c.pos.y, 0.4, true) < 300) { c.open = true; if (VG.Audio && VG.Audio.cloth) VG.Audio.cloth(0.6, 0.45); }
      // the air guard
      const want = guardWant(G);
      for (let i = S.guards.length - 1; i >= 0; i--) {
        const v = S.guards[i];
        if (v.removed) { S.guards.splice(i, 1); continue; }
        const far = Math.hypot(v.pos.x - cam.x, v.pos.z - cam.z);
        if (v.health > 0 && v.ai && v.ai.leave > 35 && far > 1500) { AIR.despawn(v); S.guards.splice(i, 1); }
      }
      let alive = 0;
      for (let i = 0; i < S.guards.length; i++) if (S.guards[i].health > 0) alive++;
      S.guardT -= dt;
      if (want.n > alive && S.guardT <= 0 && S.guards.length < 4) { S.guardT = 14; VG.safe('jet-guard', () => spawnGuard(G)); }
      else if (want.n <= alive) S.guardT = Math.max(S.guardT, 4);
      if (S.sam && S.sam.alive) samTick(dt, G);
      stepMunitions(dt);
      if (S.parts) {
        const scale = (G.renderer ? G.renderer.domElement.height : 720) / (2 * Math.tan(G.camera.fov * Math.PI / 360));
        S.parts.smoke.update(dt, scale); S.parts.fire.update(dt, scale);
      }
    },
  });
  J.state = () => S;
  J.fireMissile = (v, t) => fireMissile(v, t, VG.Game.player);
  J.dropBomb = (v) => dropBomb(v, VG.Game.player);
  J.popFlares = (v) => popFlares(v);
  J.spawnGuard = () => spawnGuard(VG.Game);
  J.atBase = (v) => atBase(v);
  J.runtime = true;
})(typeof window !== 'undefined' ? window : globalThis);
