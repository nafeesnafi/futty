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
  J.runtime = true;
})(typeof window !== 'undefined' ? window : globalThis);
