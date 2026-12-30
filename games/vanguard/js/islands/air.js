// Air (task 4): the Shalik propeller plane, the Nil Sagar jetliner and Gangchil cargo plane (big planes: same controls,
// heavier, need the runway, G gear), the Chil helicopter, the AERD Tara-1 rocket and the parachute.
// Every aircraft is a VG.Vehicles kind (V.define) and sits in V.list, so the radar, bullets (V.damage), props.js
// smoke / fire / burnt wrecks, car bumps and the parked collision boxes work as for cars. The flight physics are
// arcade and pure (no THREE): they run in node for test/islands-air.test.js. Designs and names are original
// (shalik = myna, chil = kite, tara = star).
//
// Controls (keyboard; touch in brackets). Shown in the drive hint (I.setDriveHint) while flying.
//   Plane:  SHIFT throttle up, C throttle down, W nose down, S nose up (pull), A/D bank (steer on the ground),
//           SPACE wheel brakes. Rotate with S above ~105 km/h; below ~85 km/h in the air it stalls (the nose drops).
//           [stick = pitch and bank, throttle rises by itself, JUMP = throttle off + brakes]
//   Heli:   SPACE or SHIFT climb, C descend, W/S tilt forward / back, A/D turn. Hover assist holds the height and
//           brakes to a hover when the keys are released. [stick = tilt and turn, JUMP climbs, stick fully back descends]
//   Rocket: use (F) at the foot of the rocket on the AERD pad boards it: 10 s countdown (use aborts), the engines
//           light, liftoff, climb; use or SPACE ejects after liftoff; at ~650 m you are thrown out anyway.
//   Exit:   use (F). Landed (or hovering below ~6 m) you step out beside it; higher up you jump out and fall.
//   Fall:   after jumping out, or on any long fall (a tower roof), use or SPACE opens the parachute; W/A/S/D steer
//           the free fall; under the canopy W faster, S flare (slower), A/D turn. Landing a long fall without it kills.
//
// Public
//   VG.Air.SPECS, ROCKET, CHUTE, makeAir(kind, x, y, z, yaw), makeChute(x, y, z, vx, vy, vz, yaw), fallDamage(speed, water)
//   VG.Air.planeStep(v, inp, dt, env), heliStep(v, inp, dt, env) -> impact speed (v.crashed set on a crash)
//   VG.Air.rocketStep(r, dt) -> event, rocketBoard(r), rocketAbort(r), canEject(r); chuteStep(c, inp, dt, ground) -> landing speed
//   env = {ground(x, z, y) -> floor (terrain, bridge decks, roof tops), water(x, z) -> depth (> 0 is sea),
//          boxes(x0, z0, x1, z1) -> [{x0, x1, y0, y1, z0, z1}], bounds {x0, x1, z0, z1}}
//   runtime: VG.Air.list, spawn(kind, x, y, z, yaw, opts), chute (active parachute or null), startChute(player, o),
//   Islands hook 'air' (spawns 3 planes at the airport, 3 helicopters on helipads, the rocket on the AERD pad).
//   The Baaz fighter jet (jet.js, kind 'fighter': air 'plane', fighter: true) is spawned, parked, placed, crashed and
//   ejected from here; its state, flight model, model, cockpit, HUD and weapons come from VG.Air.Jet. AIR._k hands
//   jet.js the shared helpers (geometry, particle pools, sound, getting in and out); AIR.damage(v, amount, why).
(function (root) {
  const VG = root.VG = root.VG || {};
  const AIR = VG.Air = VG.Air || {};
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const G0 = 9.81;

  // ---------- specs (registered as vehicle kinds too) ----------
  // len/wid/hgt: the body for parked boxes and car bumps; cam: chase distance; the rest are flight numbers
  const SPECS = {
    plane: { name: 'Shalik plane', bn: 'শালিক বিমান', air: 'plane', max: 70, len: 8.4, wid: 1.4, hgt: 2.6, span: 10.6, mass: 1.6, hp: 120, cam: 15, seatY: 1.7,
      thrust: 11, vmax: 70, vLift: 33, vRot: 29, vStall: 23, pitchRate: 0.95, rollRate: 1.7, maxBank: 1.15, groundTurn: 0.9, brake: 7, ceiling: 900 },
    // big planes (air 'plane', flown with the same controls): heavier, slower to roll and pitch, need the runway
    airliner: { name: 'Nil Sagar jetliner', bn: 'নীল সাগর জেটলাইনার', air: 'plane', big: true, jet: true, max: 150, len: 36, wid: 3.9, hgt: 11.6, span: 34, mass: 40, hp: 600, cam: 50, seatY: 4.2,
      thrust: 6.4, vmax: 150, vLift: 80, vRot: 70, vStall: 54, pitchRate: 0.42, rollRate: 0.62, maxBank: 0.8, groundTurn: 0.35, brake: 3.2, ceiling: 1500, pitchCap: 0.2, rough: 3.6,
      probe: { nose: [2.0, 1.4, 5.6], wing: [1.2, 2.6, 4.4], tail: [1.6, 3.4, 11.4] } },
    cargo: { name: 'Gangchil cargo plane', bn: 'গাংচিল কার্গো বিমান', air: 'plane', big: true, max: 110, len: 30, wid: 4.4, hgt: 11.2, span: 38, mass: 34, hp: 520, cam: 46, seatY: 4.4,
      thrust: 5.6, vmax: 110, vLift: 63, vRot: 55, vStall: 43, pitchRate: 0.5, rollRate: 0.75, maxBank: 0.85, groundTurn: 0.4, brake: 3, ceiling: 1200, pitchCap: 0.22, rough: 3.4,
      probe: { nose: [2.2, 1.0, 5.4], wing: [1.2, 5.4, 6.6], tail: [1.6, 3.0, 11.0] } },
    heli: { name: 'Chil helicopter', bn: 'চিল হেলিকপ্টার', air: 'heli', max: 50, len: 11.4, wid: 2.2, hgt: 3.5, rotor: 5.2, mass: 1.8, hp: 140, cam: 16, seatY: 1.7,
      climb: 9, tilt: 0.34, yawRate: 1.3, drag: 0.07, brakeDrag: 0.9, spool: 3, ceiling: 460 },
    rocket: { name: 'Tara-1 rocket', bn: 'তারা-১ রকেট', air: 'rocket', max: 400, len: 3.4, wid: 3.4, hgt: 31, mass: 40, hp: 400, cam: 46, seatY: 26 },
  };
  AIR.SPECS = SPECS;
  const isPlane = (v) => !!v && !!v.spec && v.spec.air === 'plane';
  AIR.isPlane = isPlane;
  // rocket: countdown, engines lit on the pad, climb (acceleration ramps ACC0 -> ACC1), eject and gone heights (m above the pad)
  const ROCKET = { COUNT: 10, HOLD: 2.5, ACC0: 8, ACC1: 30, RAMP: 18, EJECT_ALT: 650, GONE_ALT: 2600, EJECT_MIN: 2 };
  AIR.ROCKET = ROCKET;
  // parachute: free-fall terminal speed, deploy time, canopy sink / glide speeds (m/s), turn rates
  const CHUTE = { G: 9.81, TERM: 52, OPEN: 1.0, SINK: 5.2, SINK_FAST: 6.8, SINK_FLARE: 3.4, GLIDE: 7.5, GLIDE_FAST: 11, GLIDE_SLOW: 2.5, TURN: 1.2, FREE_TURN: 1.6, FREE_MOVE: 7 };
  AIR.CHUTE = CHUTE;

  // landing / falling damage: nothing up to 12 m/s (about 4 m with the game's gravity), lethal from 28 m/s;
  // deep water forgives up to 30 m/s
  function fallDamage(speed, water) {
    if (!(speed > 0)) return 0;
    if (water) return speed <= 30 ? 0 : (speed - 30) * 6;
    return speed <= 12 ? 0 : (speed - 12) * 6.25;
  }
  AIR.fallDamage = fallDamage;

  function makeAir(kind, x, y, z, yaw) {
    const spec = SPECS[kind];
    if (spec.fighter && AIR.Jet && AIR.Jet.makeJet) return AIR.Jet.makeJet(x, y, z, yaw); // the Baaz fighter (jet.js)
    return { kind, spec, pos: { x, y, z }, yaw: yaw || 0, pitch: 0, roll: 0, bank: 0, vx: 0, vy: 0, vz: 0, speed: 0, sink: 0, thr: 0,
      steer: 0, tiltF: 0, tiltS: 0, spool: 0, onGround: true, afloat: false, sunk: false, stall: false, edge: false, health: spec.hp,
      phase: 'idle', t: 0, h: 0, lean: 0, drift: 0, landed: 0, crashed: null, rotorA: 0, propA: 0, gear: 1, gearUp: false };
  }
  AIR.makeAir = makeAir;

  // ---------- shared ----------
  // soft wall at the edge of the world: the plane turns back toward the middle, the rest are pushed back
  const EDGE = 260;
  function edge(v, env, dt, push) {
    const b = env.bounds; if (!b) return false;
    const ox = Math.max(b.x0 + EDGE - v.pos.x, 0) - Math.max(v.pos.x - (b.x1 - EDGE), 0);
    const oz = Math.max(b.z0 + EDGE - v.pos.z, 0) - Math.max(v.pos.z - (b.z1 - EDGE), 0);
    v.pos.x = clamp(v.pos.x, b.x0 + 30, b.x1 - 30); v.pos.z = clamp(v.pos.z, b.z0 + 30, b.z1 - 30);
    if (!ox && !oz) return false;
    if (push) {
      v.vx += ox * 0.45 * dt; v.vz += oz * 0.45 * dt;
      if (ox * v.vx < 0) v.vx *= Math.exp(-1.5 * dt);
      if (oz * v.vz < 0) v.vz *= Math.exp(-1.5 * dt);
    } else {
      const want = Math.atan2(v.pos.x, v.pos.z); // heading that faces the middle of the map
      const d = Math.atan2(Math.sin(want - v.yaw), Math.cos(want - v.yaw));
      v.yaw += d * Math.min(1, dt * 0.9 * Math.min(1, Math.hypot(ox, oz) / 100 + 0.3));
    }
    return true;
  }
  AIR.edge = edge;
  // circles [x, z, r, h0, h1] (height band above the body origin) against boxes: push out, return the worst impact speed
  function wallHits(v, env, pts) {
    if (!env.boxes) return 0;
    let worst = 0;
    for (const [cx, cz, r, h0, h1] of pts) {
      const list = env.boxes(cx - r, cz - r, cx + r, cz + r);
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        if (b.dead || b.vehicle) continue;
        if (b.y1 < v.pos.y + h0 || b.y0 > v.pos.y + h1) continue; // the floor under us, or something overhead
        const nx = clamp(cx, b.x0, b.x1), nz = clamp(cz, b.z0, b.z1);
        let dx = cx - nx, dz = cz - nz, d = Math.hypot(dx, dz);
        if (d >= r) continue;
        if (d < 1e-4) {
          const ex = Math.min(cx - b.x0, b.x1 - cx), ez = Math.min(cz - b.z0, b.z1 - cz);
          if (ex < ez) { dx = cx - b.x0 < b.x1 - cx ? -1 : 1; dz = 0; } else { dz = cz - b.z0 < b.z1 - cz ? -1 : 1; dx = 0; }
          d = 0;
        } else { dx /= d; dz /= d; }
        const push = r - d;
        v.pos.x += dx * push; v.pos.z += dz * push;
        const vn = v.vx * dx + v.vz * dz;
        if (vn < 0) { v.vx -= vn * dx * 1.3; v.vz -= vn * dz * 1.3; worst = Math.max(worst, -vn); }
      }
    }
    return worst;
  }
  function finite(v) {
    if (isFinite(v.pos.x) && isFinite(v.pos.y) && isFinite(v.pos.z) && isFinite(v.vx) && isFinite(v.vy) && isFinite(v.vz) && isFinite(v.speed)) {
      const L = v.last || (v.last = [0, 0, 0]); L[0] = v.pos.x; L[1] = v.pos.y; L[2] = v.pos.z; return;
    }
    const L = v.last || [0, 60, 0];
    v.pos.x = L[0]; v.pos.y = L[1]; v.pos.z = L[2]; v.vx = v.vy = v.vz = 0; v.speed = 0; v.sink = 0;
  }

  // ---------- plane ----------
  // inp: {pitch -1..1 (+ nose up), roll -1..1 (+ bank right / steer right), thr -1..1 (throttle change per s) or throttle 0..1, brake}
  // returns an impact speed; v.crashed names a crash ('ground', 'wall', 'water'); v.landed = sink speed of a touchdown
  function planeStep(v, inp, dt, env) {
    const s = v.spec, dead = v.health <= 0 || v.sunk;
    if (inp.throttle !== undefined) v.thr = clamp(inp.throttle, 0, 1);
    else v.thr = clamp(v.thr + clamp(inp.thr || 0, -1, 1) * 0.6 * dt, 0, 1);
    if (dead) v.thr = 0;
    const pit = clamp(inp.pitch || 0, -1, 1), rol = clamp(inp.roll || 0, -1, 1);
    // thrust (thinner air up high), drag, gravity along the nose; wheels and brakes on the ground
    const altF = clamp(1 - (v.pos.y - 600) / 500, 0.15, 1);
    let a = s.thrust * v.thr * altF - s.thrust / (s.vmax * s.vmax) * v.speed * v.speed - G0 * Math.sin(v.pitch);
    if (v.onGround) a -= 0.3 + (inp.brake ? s.brake : 0) + (v.thr < 0.02 && v.speed < 4 ? 1.5 : 0)
      + (s.rough && env.paved && !env.paved(v.pos.x, v.pos.z) ? s.rough : 0); // big planes bog down off the paved runway / apron
    v.speed = Math.max(0, v.speed + a * dt);
    const auth = clamp(v.speed / s.vStall, 0.15, 1);
    if (v.onGround) {
      // nose-wheel steering (strongest slow); the nose comes up only past the rotation speed
      v.yaw -= rol * s.groundTurn * clamp(v.speed / 5, 0, 1) * (1 - 0.75 * clamp(v.speed / s.vRot, 0, 1)) * dt;
      if (v.speed > s.vRot && pit > 0) v.pitch = clamp(v.pitch + pit * s.pitchRate * 0.6 * dt, 0, s.pitchCap || 0.3);
      else v.pitch += (0 - v.pitch) * Math.min(1, dt * 2.5);
      v.bank += (0 - v.bank) * Math.min(1, dt * 6);
      v.stall = false;
    } else {
      v.pitch += pit * s.pitchRate * auth * dt;
      if (rol) v.bank += rol * s.rollRate * auth * dt; else v.bank -= v.bank * Math.min(1, dt * 1.3); // levels its wings by itself
      v.bank = clamp(v.bank, -s.maxBank, s.maxBank);
      v.yaw -= G0 * Math.tan(v.bank) / Math.max(v.speed, 18) * dt; // banked turn
      v.stall = v.speed < s.vStall;
      if (v.stall) v.pitch += (-0.6 - v.pitch) * Math.min(1, dt * 0.9); // the nose drops until it flies again
      if (v.pos.y > s.ceiling) v.pitch -= (v.pos.y - s.ceiling) * 0.004 * dt;
      v.pitch = clamp(v.pitch, -1.25, 1.1);
    }
    v.edge = edge(v, env, dt, false);
    // lift carries the weight once fast enough (a raised nose helps on the take-off roll), a little less in steep banks
    const lr = (v.speed / s.vLift) * (v.speed / s.vLift) * (v.onGround ? 1 + v.pitch * 1.6 : 1);
    const lift = G0 * Math.min(lr, 1) * (v.onGround ? 1 : 0.8 + 0.2 * Math.cos(v.bank));
    if (v.onGround) v.sink = 0;
    else {
      v.sink += (lift - G0) * dt;
      if (lift >= G0 * 0.98) v.sink *= Math.exp(-1.6 * dt);
      v.sink = clamp(v.sink, -55, 0);
    }
    const cp = Math.cos(v.pitch);
    v.vx = -Math.sin(v.yaw) * cp * v.speed; v.vz = -Math.cos(v.yaw) * cp * v.speed;
    v.vy = Math.sin(v.pitch) * v.speed + v.sink;
    if (v.onGround && v.vy > 0.3 && lr >= 0.98) v.onGround = false; // wheels up
    if (v.onGround && v.vy < 0) v.vy = 0;
    const n = Math.max(1, Math.ceil(Math.hypot(v.vx, v.vy, v.vz) * dt / 2));
    let crash = 0;
    v.landed = 0;
    for (let i = 0; i < n && !crash; i++) {
      v.pos.x += v.vx * dt / n; v.pos.y += v.vy * dt / n; v.pos.z += v.vz * dt / n;
      crash = planeContact(v, env);
    }
    finite(v);
    return crash;
  }
  const PROBE = { nose: [0.9, 0.7, 2.0], wing: [0.7, 1.9, 2.5], tail: [0.8, 1.0, 3.0] }; // [radius, h0, h1] for the small plane
  function planeContact(v, env) {
    const s = v.spec, fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw);
    if (v.pos.y < 200 && env.boxes) { // nose, wing tips, tail against walls
      const hl = s.len / 2, hs = s.span / 2, bx = v.vx, bz = v.vz, P = s.probe || PROBE;
      const hit = wallHits(v, env, [
        [v.pos.x + fx * hl, v.pos.z + fz * hl, P.nose[0], P.nose[1], P.nose[2]],
        [v.pos.x + rx * hs, v.pos.z + rz * hs, P.wing[0], P.wing[1], P.wing[2]],
        [v.pos.x - rx * hs, v.pos.z - rz * hs, P.wing[0], P.wing[1], P.wing[2]],
        [v.pos.x - fx * hl, v.pos.z - fz * hl, P.tail[0], P.tail[1], P.tail[2]],
      ]);
      if (hit > 0) {
        if (v.speed > 9) { v.crashed = 'wall'; v.vx = bx * 0.3; v.vz = bz * 0.3; const sp = v.speed; v.speed *= 0.2; return sp; }
        v.speed = 0; v.vx = v.vz = 0; // taxied into something: stop
      }
    }
    const depth = env.water ? env.water(v.pos.x, v.pos.z) : -1;
    const g = env.ground(v.pos.x, v.pos.z, v.pos.y), floor = depth > 0.6 ? Math.max(g, -0.5) : g;
    if (!v.onGround) {
      if (v.pos.y > floor) return 0;
      const down = -v.vy;
      v.pos.y = floor;
      if (depth > 0.6) { // ditched in the sea
        const imp = Math.hypot(v.speed, down);
        v.sunk = true; v.onGround = true; v.afloat = true; v.thr = 0; v.speed *= 0.2; v.sink = 0; v.vy = 0;
        if (imp > 16) { v.crashed = 'water'; return imp; }
        return 0;
      }
      // touchdown: gentle, or a crash (too fast down, nose first, a wing first, into a slope)
      const ahead = env.ground(v.pos.x + fx * s.len * 0.5, v.pos.z + fz * s.len * 0.5, v.pos.y + 3);
      if (down > 7 || v.pitch < -0.22 || Math.abs(v.bank) > 0.5 || ahead > v.pos.y + 1.5) {
        v.crashed = 'ground';
        const imp = Math.max(down, ahead > v.pos.y + 1.5 || v.pitch < -0.22 ? v.speed : down);
        v.onGround = true; v.speed *= 0.2; v.sink = 0; v.vy = 0; v.pitch = Math.max(v.pitch, -0.3); v.bank *= 0.5;
        return imp;
      }
      v.onGround = true; v.landed = Math.max(0.01, down); v.sink = 0; v.vy = 0; v.bank = 0;
      return 0;
    }
    // rolling: follow the ground; roll off an edge (a roof, a cliff) into the air
    if (v.pos.y > floor + 1.2) { v.onGround = false; return 0; }
    if (floor > v.pos.y + 1.2 && v.speed > 9) { v.crashed = 'ground'; const sp = v.speed; v.speed = 0; return sp; } // ran into a bank
    v.pos.y = floor;
    if (depth > 0.6) { v.sunk = true; v.thr = 0; v.speed *= 0.5; }
    return 0;
  }
  AIR.planeStep = planeStep;

  // ---------- helicopter ----------
  // inp: {crew (someone flies it), lift -1..1 (collective), fwd -1..1 (+ tilt forward), side -1..1, yaw -1..1 (+ turn right)}
  // returns an impact speed (hard landings and rotor strikes too); v.crashed names a crash
  function heliStep(v, inp, dt, env) {
    const s = v.spec, dead = v.health <= 0 || v.sunk, crewed = !!inp.crew && !dead;
    v.spool = clamp(v.spool + (crewed ? 1 / s.spool : -0.35) * dt, 0, 1);
    const lift = clamp(inp.lift || 0, -1, 1), fwd = clamp(inp.fwd || 0, -1, 1), side = clamp(inp.side || 0, -1, 1), yw = clamp(inp.yaw || 0, -1, 1);
    // collective with hover assist: the rotor holds the asked climb rate (no input = hold the height)
    let target = lift * s.climb * (lift < 0 ? 0.8 : 1);
    // landing assist: the descent eases off over the last metres (a held 'down' still touches down softly)
    if (crewed && target < 0 && !v.onGround) target = Math.max(target, -(1.6 + 0.6 * Math.max(0, v.pos.y - env.ground(v.pos.x, v.pos.z, v.pos.y))));
    let thrust = crewed ? clamp(G0 + (target - v.vy) * 2.6, 0, 2.2 * G0) : G0 * 0.55;
    if (v.pos.y > s.ceiling) thrust = Math.min(thrust, G0 * (1 - (v.pos.y - s.ceiling) / 60));
    thrust *= v.spool * v.spool;
    const up = v.spool > 0.6;
    // cyclic tilt eases in; turning banks it a little
    v.tiltF += ((up && !v.onGround ? fwd : 0) * s.tilt - v.tiltF) * Math.min(1, dt * 2.6);
    v.tiltS += ((up && !v.onGround ? side * s.tilt * 0.7 + yw * 0.12 : 0) - v.tiltS) * Math.min(1, dt * 2.6);
    if (up) v.yaw -= yw * s.yawRate * (v.onGround ? 0.4 : 1) * dt;
    if (!v.onGround || thrust > G0 * 1.05) {
      v.vy += (thrust - G0) * dt;
      v.vy *= Math.exp(-0.25 * dt);
    }
    const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw);
    if (!v.onGround) {
      const af = G0 * Math.tan(v.tiltF) * v.spool, as = G0 * Math.tan(v.tiltS) * v.spool;
      v.vx += (fx * af + rx * as) * dt; v.vz += (fz * af + rz * as) * dt;
      // hover assist: a released cyclic brakes to a hover
      const k = crewed && Math.abs(fwd) < 0.05 && Math.abs(side) < 0.05 ? s.brakeDrag : s.drag;
      const e = Math.exp(-k * dt); v.vx *= e; v.vz *= e;
    } else { const e = Math.exp(-6 * dt); v.vx *= e; v.vz *= e; } // skids
    v.edge = edge(v, env, dt, true);
    v.speed = v.vx * fx + v.vz * fz;
    const n = Math.max(1, Math.ceil(Math.hypot(v.vx, v.vy, v.vz) * dt / 1.5));
    let hit = 0;
    v.landed = 0;
    for (let i = 0; i < n && !v.crashed; i++) {
      v.pos.x += v.vx * dt / n; v.pos.y += v.vy * dt / n; v.pos.z += v.vz * dt / n;
      hit = Math.max(hit, heliContact(v, env));
    }
    finite(v);
    return hit;
  }
  function heliContact(v, env) {
    const s = v.spec, fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
    let hit = 0;
    if (v.pos.y < 200 && env.boxes) { // rotor disc, cabin and tail against walls (the roof under the skids does not count)
      hit = wallHits(v, env, [
        [v.pos.x, v.pos.z, s.rotor * 0.85, 2.9, 3.6],
        [v.pos.x, v.pos.z, 1.3, 0.6, 2.8],
        [v.pos.x - fx * 5.6, v.pos.z - fz * 5.6, 0.7, 1.5, 3.0],
      ]);
      if (hit > 13) v.crashed = 'wall';
    }
    const depth = env.water ? env.water(v.pos.x, v.pos.z) : -1;
    const g = env.ground(v.pos.x, v.pos.z, v.pos.y), floor = depth > 0.6 ? Math.max(g, -1.2) : g;
    if (v.pos.y <= floor) {
      const down = -v.vy;
      v.pos.y = floor;
      if (v.vy < 0) v.vy = 0;
      if (!v.onGround) { v.landed = Math.max(0.01, down); v.onGround = true; v.tiltF = v.tiltS = 0; }
      if (depth > 0.6) { v.sunk = true; v.afloat = true; }
      if (down > 12) { v.crashed = 'ground'; return down; }
      if (down > 6) hit = Math.max(hit, down);
    } else if (v.onGround && v.pos.y > floor + 0.25) v.onGround = false;
    return hit;
  }
  AIR.heliStep = heliStep;

  // ---------- rocket ----------
  // r.phase: idle -> count -> ignite -> climb -> gone; r.h height above the pad, r.vy, r.lean (rad), r.drift (m east), r.t time in phase
  // returns the event of this step: 'ignite', 'liftoff', 'eject' (passing the eject height), 'gone' or ''
  function rocketStep(r, dt) {
    r.t += dt;
    switch (r.phase) {
      case 'count': if (r.t >= ROCKET.COUNT) { r.phase = 'ignite'; r.t = 0; return 'ignite'; } return '';
      case 'ignite': if (r.t >= ROCKET.HOLD) { r.phase = 'climb'; r.t = 0; r.vy = 0; return 'liftoff'; } return '';
      case 'climb': {
        const acc = ROCKET.ACC0 + (ROCKET.ACC1 - ROCKET.ACC0) * Math.min(1, r.t / ROCKET.RAMP);
        r.vy += acc * dt;
        const was = r.h;
        r.h += r.vy * dt;
        r.lean = Math.min(0.5, Math.max(0, (r.t - 5) * 0.025)); // gravity turn toward the sea (east)
        r.drift += Math.sin(r.lean) * r.vy * dt;
        if (r.h >= ROCKET.GONE_ALT) { r.phase = 'gone'; r.t = 0; return 'gone'; }
        if (was < ROCKET.EJECT_ALT && r.h >= ROCKET.EJECT_ALT) return 'eject';
        return '';
      }
      default: return '';
    }
  }
  AIR.rocketStep = rocketStep;
  AIR.rocketBoard = (r) => { if (r.phase !== 'idle' || r.health <= 0) return false; r.phase = 'count'; r.t = 0; r.h = 0; r.vy = 0; r.drift = 0; r.lean = 0; return true; };
  AIR.rocketAbort = (r) => { if (r.phase !== 'count') return false; r.phase = 'idle'; r.t = 0; return true; };
  AIR.canEject = (r) => r.phase === 'gone' || (r.phase === 'climb' && r.t >= ROCKET.EJECT_MIN);

  // ---------- parachute ----------
  function makeChute(x, y, z, vx, vy, vz, yaw) {
    return { kind: 'parachute', pos: { x, y, z }, vx: vx || 0, vy: vy || 0, vz: vz || 0, yaw: yaw || 0, open: false, openT: 0, swing: 0, landed: false, impact: 0, upright: false, t: 0 };
  }
  AIR.makeChute = makeChute;
  // inp: {fwd -1..1, turn -1..1 (+ right), open}; ground(x, z, y) -> floor; returns the landing speed on the step it lands, else 0
  function chuteStep(c, inp, dt, ground) {
    if (c.landed) return 0;
    c.t += dt;
    if (inp.open && !c.open) c.open = true;
    const fwd = clamp(inp.fwd || 0, -1, 1), turn = clamp(inp.turn || 0, -1, 1);
    const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw);
    if (!c.open) { // free fall: drag gives a terminal speed; leaning moves you a little
      c.vy -= CHUTE.G * dt;
      if (c.vy < 0) c.vy += (CHUTE.G / (CHUTE.TERM * CHUTE.TERM)) * c.vy * c.vy * dt;
      c.yaw -= turn * CHUTE.FREE_TURN * dt;
      c.vx += fx * fwd * CHUTE.FREE_MOVE * dt; c.vz += fz * fwd * CHUTE.FREE_MOVE * dt;
      const e = Math.exp(-0.35 * dt); c.vx *= e; c.vz *= e;
    } else {
      c.openT = Math.min(1, c.openT + dt / CHUTE.OPEN);
      const k = c.openT * c.openT * (3 - 2 * c.openT);
      const sink = fwd > 0.2 ? CHUTE.SINK_FAST : fwd < -0.2 ? CHUTE.SINK_FLARE : CHUTE.SINK;
      c.vy += (-sink - c.vy) * Math.min(1, dt * (0.5 + 7 * k));
      const glide = fwd > 0.2 ? CHUTE.GLIDE_FAST : fwd < -0.2 ? CHUTE.GLIDE_SLOW : CHUTE.GLIDE;
      c.yaw -= turn * CHUTE.TURN * k * dt;
      const r = Math.min(1, dt * (0.3 + 1.5 * k));
      c.vx += (fx * glide - c.vx) * r; c.vz += (fz * glide - c.vz) * r;
      c.swing += (turn * 0.35 - c.swing) * Math.min(1, dt * 2); // the jumper swings out in a turn
    }
    c.pos.x += c.vx * dt; c.pos.y += c.vy * dt; c.pos.z += c.vz * dt;
    const g = ground(c.pos.x, c.pos.z, c.pos.y);
    if (c.pos.y <= g) {
      c.impact = Math.max(0.01, -c.vy);
      c.pos.y = g; c.vy = 0; c.vx *= 0.2; c.vz *= 0.2;
      c.landed = true; c.upright = true; c.swing = 0;
      return c.impact;
    }
    return 0;
  }
  AIR.chuteStep = chuteStep;

  // aircraft are vehicle kinds when the vehicle framework is loaded
  if (VG.Vehicles && VG.Vehicles.define) for (const k in SPECS) VG.Vehicles.define(k, SPECS[k]);

  if (typeof root.THREE === 'undefined' || !root.document) return; // node: physics only

  // ======================================================================================================
  // runtime (browser)
  // ======================================================================================================
  const THREE = root.THREE;
  const I = VG.Islands = VG.Islands || {};
  I.hooks = I.hooks || [];
  const FALL = { id: 'fall', name: 'Fall', icon: '⤓' };
  const CRASH = { id: 'crash', name: 'Crash', icon: '✹' };
  const CHUTE_SPEC = { name: 'Parachute', bn: 'প্যারাসুট', air: 'chute', max: 60, len: 1, wid: 1, hgt: 1.8, mass: 0.1, hp: 100, cam: 7 };
  AIR.list = [];
  AIR.chute = null;
  let world = null, seq = 0, parts = null, snd = null;
  const fall = { lastVy: 0, wasGround: true, timers: [] };
  const Veh = () => VG.Vehicles;

  // ---------- ground under an aircraft: terrain, bridge decks and box tops (roofs, helipads, pads) ----------
  function groundTop(x, z, y, r, swim) {
    let g = I.groundAt(x, z, y);
    if (swim && g < -1.35) g = -1.35; // deep water: the swimming floor, as for the player
    if (y > 175 || !VG.Phys) return g; // above every roof
    const list = VG.Phys.query(x - r, z - r, x + r, z + r);
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b.dead || b.vehicle || x + r <= b.x0 || x - r >= b.x1 || z + r <= b.z0 || z - r >= b.z1) continue;
      if (b.y1 <= y + 1.0 && b.y1 > g) g = b.y1;
    }
    return g;
  }
  AIR.groundTop = groundTop;
  const ENV = {
    ground: (x, z, y) => groundTop(x, z, y, 1.2),
    water: (x, z) => -I.heightAt(x, z),
    boxes: (x0, z0, x1, z1) => VG.Phys.query(x0, z0, x1, z1),
    bounds: null,
    paved: (x, z) => paved(x, z),
  };
  // runway, apron and other concrete pads (big planes roll on these; grass bogs them down)
  function paved(x, z) {
    for (const isl of I.ISLANDS || []) for (const pd of isl.pads || []) {
      if (!pd.paint || pd.paint === 'grass') continue;
      if (pd.r ? Math.hypot(x - pd.x, z - pd.z) < pd.r : x > pd.x0 && x < pd.x1 && z > pd.z0 && z < pd.z1) return true;
    }
    return false;
  }

  // ---------- models: merged, vertex-coloured; moving parts (propeller, rotors, flame, canopy) are separate ----------
  const c3 = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
  function box(w, h, d, x, y, z, color, rx, ry, rz) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz);
    g.translate(x, y, z); return [g, c3(color)];
  }
  function cyl(rt, rb, h, x, y, z, color, axis, seg) {
    const g = new THREE.CylinderGeometry(rt, rb, h, seg || 10);
    if (axis === 'x') g.rotateZ(Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2);
    g.translate(x, y, z); return [g, c3(color)];
  }
  // a thin bar from a to b (struts, rigging lines)
  const Y = new THREE.Vector3(0, 1, 0);
  function bar(a, b, t, color) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
    const g = new THREE.BoxGeometry(t, len, t);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, d.normalize()));
    g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    return [g, c3(color)];
  }
  const merge = (p) => I.mergeColored(p);
  const GLASS = 0x1c2733, DARK = 0x1e1e1e, GREY = 0x8c8c8c;
  const HELI_PAINT = { city: [0xe9ebee, 0x2257a8, 0xe9ebee], airport: [0xeeeeee, 0xc23b22, 0xeeeeee], army: [0x4d5a32, 0x39432a, 0x3c4a35] };
  function heliDesign(look) {
    const [B, S, T] = HELI_PAINT[look] || HELI_PAINT.city, p = [];
    p.push(box(1.9, 1.6, 3.0, 0, 1.55, -0.2, B), box(1.7, 1.2, 1.0, 0, 1.4, -2.15, B)); // cabin, nose
    p.push(box(1.72, 0.72, 1.06, 0, 1.68, -2.12, GLASS), box(1.93, 0.62, 1.5, 0, 1.88, -0.55, GLASS)); // glazing
    p.push(box(1.94, 0.22, 3.02, 0, 1.08, -0.2, S)); // stripe
    p.push(box(1.2, 0.55, 2.0, 0, 2.62, 0.2, T), cyl(0.1, 0.12, 0.55, 0, 3.12, 0, DARK, null, 8)); // engine hump, mast
    p.push(box(0.5, 0.55, 5.0, 0, 2.0, 3.6, T), box(1.7, 0.08, 0.5, 0, 2.05, 5.3, T), box(0.1, 1.4, 0.9, 0, 2.65, 6.0, S)); // boom, stabiliser, fin
    for (const sx of [-1, 1]) {
      p.push(box(0.1, 0.1, 3.6, sx * 1.0, 0.05, -0.2, DARK));
      for (const z of [-1.1, 0.8]) p.push(bar([sx * 1.0, 0.05, z], [sx * 0.75, 0.8, z], 0.08, DARK));
    }
    return p;
  }
  function rocketDesign() {
    const W = 0xeeeeea, GR = 0x1d6b3f, RD = 0xb8261f, p = [];
    p.push(cyl(0.55, 1.0, 1.3, 0, 0.65, 0, 0x2c2c2c, null, 14)); // engine bell
    p.push(cyl(1.5, 1.5, 19, 0, 10.8, 0, W, null, 18)); // first stage
    p.push(cyl(1.52, 1.52, 1.4, 0, 6, 0, GR, null, 18), cyl(1.52, 1.52, 0.7, 0, 18.6, 0, RD, null, 18));
    p.push(cyl(1.3, 1.5, 0.8, 0, 20.7, 0, 0x9a9a9a, null, 18), cyl(1.3, 1.3, 6, 0, 24.1, 0, W, null, 18)); // interstage, second stage
    p.push(cyl(1.32, 1.32, 0.5, 0, 25.9, 0, GR, null, 18), cyl(0.06, 1.3, 4, 0, 29.1, 0, W, null, 18)); // band, fairing
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; p.push(box(0.16, 3.4, 1.7, Math.cos(a) * 1.85, 2.9, Math.sin(a) * 1.85, 0x2c2c2c, 0, -a)); }
    return p;
  }
  function chuteDesign() {
    const canopy = [], jumper = [], cols = [0x1d6b3f, 0xc8312a, 0xe8e0c8];
    const R = 6, n = 7, a0 = -0.78, da = 1.56 / n;
    for (let i = 0; i < n; i++) { // cells on an arc across x, centred 7.5 m above the feet (the mesh sits at the shoulders, y 1.5)
      const a = a0 + (i + 0.5) * da;
      canopy.push(box(R * da * 1.02, 0.35, 2.8, R * Math.sin(a), R * Math.cos(a), 0, cols[i % 3], 0, 0, -a));
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) canopy.push(bar([sx * 0.18, 0, 0], [sx * R * Math.sin(-a0), R * Math.cos(a0) - 0.2, sz * 1.3], 0.03, 0xdddddd));
    const OL = 0x4a5530, BT = 0x2a2a24;
    jumper.push(box(0.45, 0.62, 0.28, 0, 1.2, 0, OL), box(0.24, 0.26, 0.26, 0, 1.68, 0, 0xa87b55), box(0.28, 0.12, 0.3, 0, 1.83, 0, BT));
    jumper.push(box(0.36, 0.46, 0.2, 0, 1.25, 0.24, BT)); // pack
    for (const sx of [-1, 1]) jumper.push(box(0.17, 0.88, 0.2, sx * 0.11, 0.45, 0, BT), box(0.12, 0.62, 0.12, sx * 0.3, 1.78, 0, OL));
    return { canopy, jumper };
  }
  // ---------- fixed-wing models: lofted fuselages, livery textures, clearcoat paint ----------
  // Every plane draws: body (livery texture x vertex colour, clearcoat on Medium+), the propeller / both fans / all four
  // props as one mesh (InstancedMesh for several), the gear (big planes: folds into the belly), the nav lights (beacon and
  // strobes flash by draw range), the Shalik's glass, the jetliner's lit cabin windows at night. Liveries are original:
  // Nil Sagar Airways (নীল সাগর এয়ারওয়েজ), green and red on white; registrations are invented (BD-...).
  const tier = () => ((VG.Game && VG.Game.settings && +VG.Game.settings.gfx) >= 1 ? 1 : 0);
  const WUV = 0.996; // a white texel in every livery (the right-hand strip): parts that only use their vertex colour
  const BN = '"Noto Sans Bengali", "Hind Siliguri", sans-serif', EN = '"Arial Narrow", Arial, Helvetica, sans-serif';
  const GREEN = '#0b6b4c', RED = '#d42a3c';
  // parts: [geometry, [r, g, b], keepUV]; merged into one geometry with uv (white texel unless keepUV)
  function mergeUV(parts) {
    let nv = 0, ni = 0;
    for (const [g] of parts) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), uv = new Float32Array(nv * 2);
    const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let o = 0, oi = 0;
    for (const [g, c, keep] of parts) {
      const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, n = P.count;
      for (let i = 0; i < n; i++) {
        const k = (o + i) * 3;
        pos[k] = P.getX(i); pos[k + 1] = P.getY(i); pos[k + 2] = P.getZ(i);
        nor[k] = N.getX(i); nor[k + 1] = N.getY(i); nor[k + 2] = N.getZ(i);
        col[k] = c[0]; col[k + 1] = c[1]; col[k + 2] = c[2];
        uv[(o + i) * 2] = keep && U ? U.getX(i) : WUV; uv[(o + i) * 2 + 1] = keep && U ? U.getY(i) : WUV;
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) idx[oi++] = g.index.getX(i) + o;
      else for (let i = 0; i < n; i++) idx[oi++] = i + o;
      o += n; g.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    out.setIndex(new THREE.BufferAttribute(idx, 1)); out.computeBoundingSphere();
    return out;
  }
  // lofted body: stations [z, cy, hw, hh] nose first (elliptic sections); angle t from the top, clockwise seen from behind
  // (t = pi/2 is the right side, +x). uv: u along z into reg[0..1], v around (top at reg[3]); a0/a1 make a partial shell.
  function loft(st, seg, reg, color, a0, a1, grow) {
    a0 = a0 || 0; a1 = a1 === undefined ? Math.PI * 2 : a1; grow = grow || 0;
    const ring = seg + 1, pos = [], uv = [], idx = [], z0 = st[0][0], z1 = st[st.length - 1][0];
    for (const [z, cy, hw, hh] of st) for (let j = 0; j < ring; j++) {
      const t = a0 + (a1 - a0) * j / seg;
      pos.push((hw + grow) * Math.sin(t), cy + (hh + grow) * Math.cos(t), z);
      uv.push(reg[0] + (reg[1] - reg[0]) * (z - z0) / (z1 - z0), reg[3] - (reg[3] - reg[2]) * t / (Math.PI * 2));
    }
    for (let i = 0; i < st.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * ring + j, b = a + ring; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    if (a1 - a0 > 6.28) { // weld the seam's normals
      const N = g.attributes.normal;
      for (let i = 0; i < st.length; i++) {
        const a = i * ring, b = a + seg, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1;
        N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l);
      }
    }
    return [g, c3(color), !!reg.tex];
  }
  function stAt(st, z) { let i = 0; while (i < st.length - 2 && st[i + 1][0] < z) i++; const A = st[i], B = st[i + 1], k = clamp((z - A[0]) / (B[0] - A[0]), 0, 1); return [z, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k, A[3] + (B[3] - A[3]) * k]; }
  // where a point at (z, t) of a loft lies (for lights and frames that sit on the skin)
  function onLoft(st, z, t, out) {
    let i = 0; while (i < st.length - 2 && st[i + 1][0] < z) i++;
    const A = st[i], B = st[i + 1], k = clamp((z - A[0]) / (B[0] - A[0]), 0, 1), L = (j) => A[j] + (B[j] - A[j]) * k;
    return [(L(2) + (out || 0)) * Math.sin(t), L(1) + (L(3) + (out || 0)) * Math.cos(t), z];
  }
  // a flat plate from a 2D outline: axis 'y' = outline in (x, z), thickness along y (wings); 'x' = outline in (z, y),
  // thickness along x (fins); 'z' = outline in (x, y), thickness along z (prop blades). Centred on the thickness.
  function plate(pts, t, axis) {
    const sh = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(axis === 'x' ? -a : a, b)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false, curveSegments: 1 });
    if (axis === 'x') { g.rotateY(Math.PI / 2); g.translate(-t / 2, 0, 0); }
    else if (axis === 'y') { g.rotateX(Math.PI / 2); g.translate(0, t / 2, 0); }
    else g.translate(0, 0, -t / 2);
    return g;
  }
  const P3 = (g, color, keep) => [g, c3(color), !!keep];
  // a plate whose faces take the livery: uv from the (z, y) position into reg [u0, u1, v0, v1] over the box [z0, z1, y0, y1]
  function painted(g, reg, box) {
    const p = g.attributes.position, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      uv[i * 2] = reg[0] + (reg[1] - reg[0]) * clamp((p.getZ(i) - box[0]) / (box[1] - box[0]), 0, 1);
      uv[i * 2 + 1] = reg[2] + (reg[3] - reg[2]) * clamp((p.getY(i) - box[2]) / (box[3] - box[2]), 0, 1);
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return g;
  }
  // a wing half: outline [[x, z]...] for the right side (mirrored for the left), dihedral about the root
  function wingHalf(pts, t, y, dih, side, color) {
    const g = plate(pts.map(([x, z]) => [x * side, z]), t, 'y');
    const rx = Math.abs(pts[0][0]) * side;
    g.translate(-rx, 0, 0); g.rotateZ(dih * side); g.translate(rx, y, 0);
    return P3(g, color);
  }
  function ell(rx, ry, rz, x, y, z, color, seg) { const g = new THREE.SphereGeometry(1, seg || 12, Math.max(4, (seg || 12) >> 1)); g.scale(rx, ry, rz); g.translate(x, y, z); return P3(g, color); }
  function lathe(prof, seg, x, y, z, color) { // profile [[r, y]...] back to front; axis along z, front at -z
    const g = new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(r, h)), seg);
    g.rotateX(-Math.PI / 2); g.translate(x, y, z); return P3(g, color);
  }
  function wheel(r, w, x, y, z, seg) { return cyl(r, r, w, x, y, z, 0x161616, 'x', seg); }
  // a light (small box) on the nav-light mesh
  const lamp = (x, y, z, color, s) => box(s || 0.18, s || 0.18, s || 0.18, x, y, z, color);

  // ---------- livery textures ----------
  // canvas: the fuselage band on the top half (u 0..0.98 nose to tail, v around from the top spine), the fin below-left,
  // a white strip on the right. sides() draws in metres in a side view: x to the viewer's right, y down (0 = side midline).
  function canvasTex(size, draw) {
    const cv = document.createElement('canvas'); cv.width = cv.height = size;
    const x = cv.getContext('2d');
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, size, size);
    draw(x, size);
    x.fillStyle = '#ffffff'; x.fillRect(size * 0.98, 0, size * 0.02 + 1, size);
    const t = new THREE.CanvasTexture(cv);
    if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; else t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    return t;
  }
  function sides(x, S, len, circ, fn) {
    const L = S * 0.98, BH = S * 0.5;
    for (const left of [true, false]) {
      x.save();
      if (left) { x.translate(0, 0.75 * BH); x.scale(1, -1); } else { x.translate(L, 0.25 * BH); x.scale(-1, 1); }
      x.scale(L / len, BH / circ);
      x.beginPath(); x.rect(-1, -circ / 4, len + 2, circ / 2); x.clip(); // this side's half of the band only
      // d metres from the nose -> x in the side view
      fn((d) => (left ? d : len - d), left);
      x.restore();
    }
  }
  function text(x, str, cx, cy, h, font, color, maxW) { // centred text h metres tall (font sized in px, then scaled)
    x.save(); x.translate(cx, cy); x.font = font.replace('#', '100'); x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle';
    const w = x.measureText(str).width, k = h / 100;
    x.scale(maxW && w * k > maxW ? maxW / w : k, k); x.fillText(str, 0, 0); x.restore();
  }
  function rrect(x, a, b, w, h, r) { x.beginPath(); if (x.roundRect) x.roundRect(a, b, w, h, r); else x.rect(a, b, w, h); }
  function finArt(x, S, base, flag) { // fin region: base colour, a red sun over green waves (reads the same from both sides)
    const X0 = 0, Y0 = S * 0.5, W = S * 0.5, H = S * 0.5;
    x.fillStyle = base; x.fillRect(X0, Y0, W, H);
    if (!flag) return;
    x.fillStyle = RED; x.beginPath(); x.arc(X0 + W * 0.6, Y0 + H * 0.42, H * 0.17, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#ffffff'; x.lineWidth = H * 0.035;
    for (let i = 0; i < 3; i++) {
      x.beginPath();
      for (let k = 0; k <= 24; k++) { const u = k / 24, px = X0 + W * (0.2 + 0.75 * u), py = Y0 + H * (0.68 + i * 0.08) + Math.sin(u * 12) * H * 0.015; if (k) x.lineTo(px, py); else x.moveTo(px, py); }
      x.stroke();
    }
  }
  const PLANE_LOOK = [{ a: GREEN, b: RED, reg: 'BD-SLK' }, { a: '#b5372b', b: '#1d3e78', reg: 'BD-SLM' }, { a: '#1d4f8f', b: '#d9a11c', reg: 'BD-SLN' }];
  const LIVERY = {
    plane: (seed, S) => canvasTex(S, (x) => {
      const L = PLANE_LOOK[seed % PLANE_LOOK.length];
      sides(x, S, 8.8, 4.3, (D, left) => {
        x.fillStyle = L.a; x.fillRect(0, 0.28, 8.8, 2); // belly colour
        x.fillStyle = L.b; x.fillRect(0, 0.12, 8.8, 0.1); // pinstripe
        x.fillStyle = L.a; x.beginPath(); x.moveTo(D(0.6), 0.05); x.lineTo(D(8.8), -0.62); x.lineTo(D(8.8), -0.4); x.lineTo(D(0.6), 0.2); x.fill(); // swoosh
        text(x, L.reg, D(6.1), -0.42, 0.48, '700 #px ' + EN, '#1b1b1b', 2.1);
        text(x, 'শালিক', D(1.5), -0.25, 0.32, '700 #px ' + BN, L.a, 1.2);
        x.fillStyle = '#20262c'; rrect(x, D(left ? 3.35 : 3.65) - 0.15, -0.05, 0.3, 0.3, 0.05); x.fill(); // fuel cap / step marking
      });
      finArt(x, S, '#ffffff', false);
      x.fillStyle = L.a; x.fillRect(0, S * 0.8, S * 0.5, S * 0.07); x.fillStyle = L.b; x.fillRect(0, S * 0.89, S * 0.5, S * 0.03);
    }),
    airliner: (seed, S) => canvasTex(S, (x) => {
      const len = 36, circ = 12.3;
      sides(x, S, len, circ, (D, left) => {
        x.fillStyle = GREEN; x.fillRect(0, 0.75, len, 3); // green belly
        x.fillStyle = RED; x.fillRect(0, 0.38, len, 0.22); // red cheatline
        // windows: one row of rounded panes; doors; the cockpit
        x.fillStyle = '#1a222b';
        for (let d = 6.3; d < len - 7.2; d += 0.54) { if (Math.abs(d - 14.2) < 0.4) continue; rrect(x, D(d) - 0.13, -0.72, 0.26, 0.36, 0.11); x.fill(); }
        x.strokeStyle = '#9aa3ab'; x.lineWidth = 0.05;
        for (const d of [4.6, 14.2, len - 6.2]) { rrect(x, D(d) - 0.42, -1.45, 0.84, 1.95, 0.18); x.stroke(); }
        x.fillStyle = '#10161c';
        for (const [d0, d1, y0, y1] of [[1.55, 2.25, -1.05, -0.62], [2.3, 2.9, -1.0, -0.62], [2.95, 3.4, -0.96, -0.64], [1.2, 1.9, -2.2, -1.12]]) {
          x.beginPath(); x.moveTo(D(d0), y1); x.lineTo(D(d1), y1); x.lineTo(D(d1) + (left ? 0.08 : -0.08), y0); x.lineTo(D(d0) + (left ? 0.18 : -0.18), y0); x.fill();
        }
        text(x, 'NIL SAGAR AIRWAYS', D(15.5), -1.62, 0.95, '700 italic #px ' + EN, GREEN, 15);
        text(x, 'নীল সাগর এয়ারওয়েজ', D(25.2), -1.6, 0.85, '700 #px ' + BN, RED, 8);
        text(x, ['BD-NSA', 'BD-NSB'][seed % 2], D(len - 4.2), -0.55, 0.45, '700 #px ' + EN, '#2a2a2a', 2.4);
      });
      finArt(x, S, GREEN, true);
    }),
    cargo: (seed, S) => canvasTex(S, (x) => {
      const len = 30, circ = 13.5;
      x.fillStyle = '#8b949c'; x.fillRect(0, 0, S, S * 0.5);
      sides(x, S, len, circ, (D, left) => {
        x.fillStyle = '#727b83'; x.fillRect(0, 1.0, len, 3); // darker belly
        x.fillStyle = '#10161c';
        for (const [d0, d1, y0, y1] of [[1.0, 1.7, -1.3, -0.75], [1.75, 2.4, -1.25, -0.75], [2.45, 2.95, -1.2, -0.78]]) { x.beginPath(); x.moveTo(D(d0), y1); x.lineTo(D(d1), y1); x.lineTo(D(d1), y0); x.lineTo(D(d0) + (left ? 0.2 : -0.2), y0); x.fill(); }
        for (const d of [5.2, 6.4, 13, 15]) { x.beginPath(); x.arc(D(d), -0.7, 0.17, 0, 6.3); x.fill(); }
        x.strokeStyle = '#5b636a'; x.lineWidth = 0.05; rrect(x, D(4.0) - 0.45, -1.4, 0.9, 1.9, 0.12); x.stroke();
        text(x, 'NIL SAGAR CARGO', D(10.5), -1.75, 0.7, '700 #px ' + EN, '#123d2e', 9);
        text(x, 'নীল সাগর কার্গো', D(17.8), -1.72, 0.62, '700 #px ' + BN, '#123d2e', 5.5);
        text(x, 'BD-GCL', D(len - 6.5), -0.2, 0.5, '700 #px ' + EN, '#1d1d1d', 2.5);
        x.fillStyle = '#5d666e'; x.fillRect(D(left ? 19.5 : 26.5), 1.9, 7, 0.06); // ramp hinge line
      });
      finArt(x, S, '#8b949c', false);
      x.fillStyle = GREEN; x.fillRect(S * 0.18, S * 0.6, S * 0.2, S * 0.12); x.fillStyle = RED; x.beginPath(); x.arc(S * 0.27, S * 0.66, S * 0.035, 0, 6.3); x.fill();
    }),
  };
  // ---------- materials (per gfx tier) ----------
  const PM = {};
  function planeMats(kind, seed) {
    const T = tier(), key = kind + ':' + seed + ':' + T;
    if (PM[key]) return PM[key];
    const map = LIVERY[kind](seed, T ? (kind === 'plane' ? 512 : 1024) : (kind === 'plane' ? 256 : 512));
    const paint = T ? new THREE.MeshPhysicalMaterial({ map, vertexColors: true, metalness: 0.18, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.2 })
      : new THREE.MeshStandardMaterial({ map, vertexColors: true, metalness: 0.15, roughness: 0.4 });
    return (PM[key] = { paint, map });
  }
  function sharedMats() {
    const T = tier(), key = 'shared:' + T;
    return PM[key] || (PM[key] = {
      glass: T ? new THREE.MeshPhysicalMaterial({ color: 0x0a1016, metalness: 0.4, roughness: 0.05, transparent: true, opacity: 0.78, envMapIntensity: 1.1 })
        : new THREE.MeshStandardMaterial({ color: 0x141b22, metalness: 0.3, roughness: 0.1, transparent: true, opacity: 0.75 }),
      nav: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
      cabin: new THREE.MeshBasicMaterial({ color: 0xffd79a, toneMapped: false }),
    });
  }
  function disposePlaneCache() {
    for (const k in PM) { const m = PM[k]; for (const n in m) if (m[n] && m[n].dispose) m[n].dispose(); delete PM[k]; }
    for (const k in PG) { const d = PG[k]; for (const n in d) if (d[n] && d[n].dispose) d[n].dispose(); delete PG[k]; }
    navGeos.length = 0;
  }
  // ---------- Shalik (small plane): high wing, struts, glass cabin, 2-blade prop, wheel spats ----------
  const SH_ST = [[-3.5, 1.42, 0.27, 0.27], [-3.38, 1.42, 0.46, 0.47], [-3.05, 1.44, 0.58, 0.6], [-2.35, 1.5, 0.62, 0.72], [-1.6, 1.53, 0.64, 0.79],
    [0.5, 1.53, 0.63, 0.78], [1.6, 1.6, 0.47, 0.57], [3.0, 1.7, 0.29, 0.38], [4.6, 1.78, 0.15, 0.22], [5.3, 1.82, 0.04, 0.05]];
  function shalikParts(seed, T) {
    const seg = T ? 26 : 12, W = 0xf4f2ec, LK = PLANE_LOOK[seed % PLANE_LOOK.length], A = new THREE.Color(LK.a).getHex(), MET = 0xb9c0c7;
    const reg = [0, 0.98, 0.5, 1]; reg.tex = true;
    const body = [loft(SH_ST, seg, reg, 0xffffff)];
    // high wing with rounded tips, coloured tips; struts; tail
    const wing = [[0.3, -1.7], [5.1, -1.6], [5.3, -1.35], [5.35, -0.4], [5.2, -0.15], [0.3, -0.15]];
    for (const sd of [-1, 1]) {
      body.push(wingHalf(wing, 0.15, 2.38, 0.03, sd, W));
      body.push(P3(plate([[4.5, -1.62], [5.36, -1.62], [5.36, -0.13], [4.5, -0.13]].map(([x, z]) => [x * sd, z]), 0.16, 'y').translate(0, 2.38 + 0.03 * 4.8, 0), A));
      body.push(bar([sd * 0.55, 1.0, -0.75], [sd * 2.75, 2.35, -1.0], 0.07, MET), bar([sd * 0.55, 1.0, -0.6], [sd * 2.75, 2.35, -0.35], 0.06, MET));
      // main gear leg, wheel and spat
      body.push(bar([sd * 0.45, 0.85, -0.25], [sd * 1.18, 0.32, -0.2], 0.09, MET), wheel(0.27, 0.16, sd * 1.2, 0.27, -0.2, T ? 14 : 8));
      body.push(ell(0.17, 0.3, 0.55, sd * 1.2, 0.34, -0.15, A, T ? 12 : 8));
      // horizontal stabiliser
      body.push(P3(plate([[0.1, 3.95], [1.75, 4.35], [1.8, 4.85], [0.1, 5.0]].map(([x, z]) => [x * sd, z]), 0.08, 'y').translate(0, 1.84, 0), W));
    }
    const fin = painted(plate([[3.55, 1.95], [5.3, 1.9], [5.35, 3.45], [4.75, 3.45]], 0.09, 'x'), [0, 0.5, 0, 0.5], [3.5, 5.4, 1.8, 3.5]);
    body.push(P3(fin, 0xffffff, true));
    body.push(P3(plate([[3.0, 1.98], [3.7, 1.97], [3.7, 2.15]], 0.06, 'x'), W)); // dorsal fillet
    body.push(bar([0, 0.92, -2.55], [0, 0.27, -2.6], 0.08, MET), wheel(0.22, 0.12, 0, 0.22, -2.6, T ? 14 : 8), ell(0.12, 0.25, 0.42, 0, 0.3, -2.56, A, T ? 10 : 6));
    body.push(box(0.75, 0.18, 0.12, 0, 1.05, -3.25, 0x262a2e), box(0.06, 0.06, 0.5, 0.42, 0.98, -2.8, 0x3a3a3a)); // intake, exhaust
    // window frames over the glass: windscreen post, door posts, belt line
    for (const z of [-2.05, -0.85, 0.35]) body.push(loft([stAt(SH_ST, z - 0.04), stAt(SH_ST, z + 0.04)], 8, [WUV, WUV, WUV, WUV], W, -1.2, 1.2, 0.035));
    // glass: the upper cabin (windscreen and side windows) as a slightly larger partial shell
    const gl = loft(SH_ST.slice(3, 6).map(([z, cy, hw, hh], i) => [i === 0 ? -2.25 : z, cy, hw, hh]), seg, [WUV, WUV, WUV, WUV], 0xffffff, -1.18, 1.18, 0.02);
    // prop: spinner and two twisted blades with yellow tips (spins about z)
    const blade = [[-0.07, 0.1], [0.08, 0.1], [0.07, 0.86], [0.03, 0.97], [-0.04, 0.97], [-0.07, 0.86]];
    const prop = [];
    for (const r of [0, Math.PI]) {
      const g = plate(blade, 0.035, 'z'); g.rotateY(0.32); g.rotateZ(r); prop.push(P3(g, 0x1d1d1d));
      const tip = plate([[-0.07, 0.86], [0.07, 0.86], [0.03, 0.97], [-0.04, 0.97]], 0.04, 'z'); tip.rotateY(0.32); tip.rotateZ(r); prop.push(P3(tip, 0xe0b81f));
    }
    const sp = new THREE.ConeGeometry(0.25, 0.48, T ? 18 : 10); sp.rotateX(-Math.PI / 2); sp.translate(0, 0, -0.2); prop.push(P3(sp, W));
    const steady = [lamp(-5.36, 2.47, -0.9, 0xff2020, 0.14), lamp(5.36, 2.47, -0.9, 0x20ff40, 0.14), lamp(0, 1.84, 5.34, 0xffffff, 0.12)];
    const flash = [lamp(0, 3.5, 5.05, 0xff3020, 0.16), lamp(-5.37, 2.47, -0.6, 0xffffff, 0.12), lamp(5.37, 2.47, -0.6, 0xffffff, 0.12)];
    return { body, glass: [gl], prop, steady, flash, propAt: [[0, 1.42, -3.56]] };
  }

  // ---------- Nil Sagar jetliner: swept low wing, two underwing turbofans, low tail, retracting gear ----------
  const JET_ST = [[-18, 3.2, 0.05, 0.05], [-17.75, 3.18, 0.62, 0.6], [-17.2, 3.22, 1.08, 1.1], [-16.2, 3.35, 1.55, 1.6], [-14.8, 3.5, 1.86, 1.92],
    [-13.2, 3.58, 1.95, 2.0], [8.5, 3.58, 1.95, 2.0], [11.2, 3.8, 1.74, 1.72], [14, 4.18, 1.28, 1.18], [16.5, 4.55, 0.72, 0.62], [18, 4.72, 0.18, 0.16]];
  function jetParts(seed, T) {
    const seg = T ? 32 : 14, W = 0xf6f6f4, GR = 0xc7ccd2, GN = 0x0b6b4c, RD = 0xd42a3c, MET = 0xcfd5db, reg = [0, 0.98, 0.5, 1]; reg.tex = true;
    const body = [loft(JET_ST, seg, reg, 0xffffff)];
    body.push(ell(2.2, 0.9, 6.2, 0, 2.05, -0.4, 0xe9ebee, T ? 16 : 8)); // wing-body fairing
    const wing = [[1.8, -4.3], [17, 3.3], [17.1, 5.25], [6.4, 3.45], [1.8, 3.3]], DIH = 0.095, WY = 2.15;
    const nacY = 1.5, nacZ = -4.5, fanZ = nacZ - 2.0, fans = [];
    for (const sd of [-1, 1]) {
      body.push(wingHalf(wing, 0.38, WY, DIH, sd, GR));
      const ty = WY + 15.2 * Math.tan(DIH);
      body.push(P3(painted(plate([[3.3, 0.2], [5.35, 0.2], [5.9, 2.4], [5.0, 2.4]], 0.14, 'x'), [0.05, 0.45, 0.05, 0.45], [3, 6, 0, 2.6]).translate(sd * 17.05, ty, 0), 0xffffff, true)); // winglet
      // turbofan: green nacelle, silver lip, exhaust cone, pylon
      const x = sd * 5.9;
      body.push(lathe([[0.52, -2.45], [0.82, -2.05], [1.02, -0.9], [1.07, 0.5], [1.03, 1.75]], T ? 28 : 12, x, nacY, nacZ, GN));
      body.push(lathe([[1.03, 1.75], [0.97, 2.25], [0.88, 2.15], [0.84, 1.6], [0.8, 0.9]], T ? 28 : 12, x, nacY, nacZ, MET));
      body.push(lathe([[0.02, -3.3], [0.28, -2.95], [0.5, -2.35]], T ? 16 : 8, x, nacY, nacZ, 0x5a5f64));
      body.push(P3(plate([[-5.8, 2.35], [-1.2, 2.35], [1.0, WY + 4 * Math.tan(DIH) + 0.05], [-2.8, WY + 0.55]], 0.32, 'x').translate(x, 0, 0), GR));
      fans.push([x, nacY, fanZ]);
      // horizontal stabiliser (low tail, swept, dihedral)
      body.push(wingHalf([[0.8, 12.6], [6.7, 16.3], [6.7, 17.4], [0.8, 17.3]], 0.2, 4.35, 0.1, sd, GR));
      // flap track fairings
      for (const fx of [4.2, 9.5, 13.2]) body.push(ell(0.18, 0.2, 1.3, sd * fx, WY + fx * Math.tan(DIH) - 0.2, 2.4 + (fx - 1.8) * 0.12 + 1.3, GR, 6));
    }
    const fin = painted(plate([[10.6, 4.9], [17.7, 4.7], [18.5, 11.6], [16.0, 11.6]], 0.36, 'x'), [0, 0.5, 0, 0.5], [10, 19, 4.6, 11.8]);
    body.push(P3(fin, 0xffffff, true), P3(plate([[8.6, 5.25], [11.2, 5.1], [11.2, 5.7]], 0.25, 'x'), W)); // fin, dorsal fillet
    body.push(cyl(0.18, 0.22, 0.5, 0, 4.74, 18.1, 0x3b3f44, 'z', 8)); // APU exhaust
    body.push(box(0.3, 0.05, 0.9, 0, 5.6, -3, 0x9aa1a8), box(0.05, 0.4, 0.06, 0, 5.75, -9, 0x55595e), box(0.05, 0.3, 0.06, 0, 1.45, -11, 0x55595e)); // antennas
    // gear (built at full size; the mesh scales it up into the belly): nose leg + 2 wheels, two main legs + 4 wheels
    const ws = T ? 18 : 8, gear = [];
    gear.push(cyl(0.12, 0.12, 1.7, 0, 1.35, -14.1, MET, null, 8), wheel(0.42, 0.26, -0.2, 0.42, -14.1, ws), wheel(0.42, 0.26, 0.2, 0.42, -14.1, ws));
    for (const sd of [-1, 1]) {
      gear.push(cyl(0.16, 0.16, 1.9, sd * 3.0, 1.5, 1.2, MET, null, 8), bar([sd * 3.0, 1.9, 1.2], [sd * 1.4, 2.4, 0.4], 0.12, MET));
      gear.push(wheel(0.62, 0.38, sd * 2.72, 0.62, 1.2, ws), wheel(0.62, 0.38, sd * 3.28, 0.62, 1.2, ws));
    }
    // fan: spinner with a white swirl mark and 22 twisted blades
    const fan = [], fb = T ? 22 : 12;
    const sp = new THREE.ConeGeometry(0.34, 0.6, T ? 18 : 10); sp.rotateX(-Math.PI / 2); sp.translate(0, 0, -0.18); fan.push(P3(sp, 0x2a2e33));
    fan.push(box(0.05, 0.22, 0.3, 0, 0.14, -0.22, 0xffffff, 0.6));
    for (let i = 0; i < fb; i++) { const g = new THREE.BoxGeometry(0.16, 0.56, 0.03); g.translate(0, 0.56, 0); g.rotateY(0.45); g.rotateZ(i * Math.PI * 2 / fb); fan.push(P3(g, 0x3c4147)); }
    fan.push(cyl(0.84, 0.84, 0.04, 0, 0, 0.12, 0x202326, 'z', T ? 24 : 10));
    const y17 = WY + 15.25 * Math.tan(DIH) + 0.1;
    const steady = [lamp(-17.1, y17, 3.6, 0xff2020, 0.2), lamp(17.1, y17, 3.6, 0x20ff40, 0.2), lamp(0, 4.72, 18.2, 0xffffff, 0.16)];
    const flash = [lamp(0, 5.62, 1.5, 0xff3020, 0.26), lamp(0, 1.55, 2.0, 0xff3020, 0.24), lamp(-17.12, y17, 4.2, 0xffffff, 0.18), lamp(17.12, y17, 4.2, 0xffffff, 0.18)];
    // cabin windows lit at night: a small quad at every painted window, both sides
    const cabin = [], circ = 12.3;
    for (let d = 6.3; d < 36 - 7.2; d += 0.54) {
      if (Math.abs(d - 14.2) < 0.4) continue;
      for (const sd of [-1, 1]) {
        const t = Math.PI * 2 * (sd > 0 ? 0.25 - 0.54 / circ : 0.75 + 0.54 / circ), p = onLoft(JET_ST, -18 + d, t, 0.025);
        const g = new THREE.PlaneGeometry(0.24, 0.32); g.rotateY(sd * Math.PI / 2); g.rotateZ(0); g.translate(p[0], p[1], p[2]);
        cabin.push(P3(g, 0xffffff));
      }
    }
    return { body, gear, gearY: 2.0, fan, fanAt: fans, steady, flash, cabin };
  }

  // ---------- Gangchil cargo plane: high straight wing, four turboprops, upswept tail with a rear ramp ----------
  const CG_ST = [[-15, 3.3, 0.05, 0.05], [-14.6, 3.25, 0.95, 0.92], [-13.7, 3.22, 1.65, 1.68], [-12.2, 3.3, 2.05, 2.08], [-10.5, 3.32, 2.18, 2.18],
    [4, 3.32, 2.18, 2.18], [7, 3.85, 1.9, 1.62], [10, 4.65, 1.42, 1.0], [13, 5.25, 0.88, 0.6], [15, 5.5, 0.16, 0.15]];
  function cargoParts(seed, T) {
    const seg = T ? 30 : 14, G = 0x8b949c, GD = 0x6f787f, MET = 0xc4cad0, reg = [0, 0.98, 0.5, 1]; reg.tex = true;
    const body = [loft(CG_ST, seg, reg, 0xffffff)];
    const wing = [[1.6, -4.4], [19, -3.3], [19.1, -0.7], [1.6, 0.4]], WY = 5.7, props = [];
    for (const sd of [-1, 1]) {
      body.push(wingHalf(wing, 0.5, WY, -0.01, sd, G));
      for (const ex of [5.7, 10.9]) {
        const x = sd * ex;
        body.push(lathe([[0.3, -3.2], [0.62, -2.2], [0.72, 0.2], [0.68, 1.4], [0.45, 2.05], [0.2, 2.15]], T ? 20 : 10, x, 5.25, -4.2, G));
        body.push(box(0.9, 0.5, 1.2, x, 4.75, -3.0, GD), cyl(0.12, 0.12, 0.6, x + sd * 0.4, 5.1, -1.2, 0x3a3a3a, 'z', 6)); // oil cooler, exhaust
        props.push([x, 5.25, -6.48]);
      }
      body.push(ell(0.62, 0.62, 3.0, sd * 1.98, 1.72, 0.45, G, T ? 16 : 8)); // gear sponsons
      body.push(wingHalf([[0.7, 11.2], [7.4, 12.8], [7.4, 14.2], [0.7, 14.3]], 0.26, 5.35, 0, sd, G));
    }
    const fin = painted(plate([[9.2, 5.0], [14.9, 5.2], [15.6, 11.2], [12.6, 11.2]], 0.4, 'x'), [0, 0.5, 0, 0.5], [9, 16, 4.8, 11.4]);
    body.push(P3(fin, 0xffffff, true), P3(plate([[6.5, 5.3], [9.5, 5.1], [9.5, 6.0]], 0.3, 'x'), G));
    // the rear ramp under the upswept tail, closed, with its hinge and strakes
    body.push(bar([0, 1.32, 4.6], [0, 3.62, 10.4], 3.0, GD), box(3.1, 0.08, 0.12, 0, 1.25, 4.6, 0x3a3f44));
    for (const sd of [-1, 1]) body.push(bar([sd * 1.6, 1.6, 4.8], [sd * 1.2, 3.6, 10.0], 0.12, GD));
    body.push(ell(0.55, 0.32, 1.6, 0, 5.62, -7.5, G, T ? 12 : 6)); // radome bump / cockpit roof fairing
    const ws = T ? 18 : 8, gear = [];
    gear.push(cyl(0.12, 0.12, 1.3, 0, 1.05, -11.6, MET, null, 8), wheel(0.48, 0.3, -0.22, 0.48, -11.6, ws), wheel(0.48, 0.3, 0.22, 0.48, -11.6, ws));
    for (const sd of [-1, 1]) for (const z of [-0.6, 1.5]) gear.push(wheel(0.68, 0.42, sd * 2.0, 0.68, z, ws), cyl(0.14, 0.14, 0.9, sd * 1.75, 1.0, z, MET, null, 8));
    // props: 4 blades round a spinner
    const prop = [];
    for (let i = 0; i < 4; i++) {
      const g = plate([[-0.13, 0.2], [0.15, 0.2], [0.13, 1.85], [0.05, 1.98], [-0.08, 1.95], [-0.12, 1.8]], 0.06, 'z'); g.rotateY(0.3); g.rotateZ(i * Math.PI / 2);
      prop.push(P3(g, 0x22262a));
    }
    const sp = new THREE.ConeGeometry(0.42, 0.9, T ? 16 : 8); sp.rotateX(-Math.PI / 2); sp.translate(0, 0, -0.3); prop.push(P3(sp, G));
    const steady = [lamp(-19.1, WY, -2.0, 0xff2020, 0.22), lamp(19.1, WY, -2.0, 0x20ff40, 0.22), lamp(0, 5.5, 15.1, 0xffffff, 0.18)];
    const flash = [lamp(0, 11.3, 13.9, 0xff3020, 0.26), lamp(0, 1.12, -4, 0xff3020, 0.24), lamp(-19.12, WY, -1.4, 0xffffff, 0.2), lamp(19.12, WY, -1.4, 0xffffff, 0.2)];
    return { body, gear, gearY: 1.9, fan: prop, fanAt: props, steady, flash };
  }
  const PG = {}, navGeos = []; // nav-light geometries (their flash is set once per frame)
  const PARTS = { plane: shalikParts, airliner: jetParts, cargo: cargoParts };
  function planeGeos(kind, seed) {
    const T = tier(), key = kind + ':' + seed + ':' + T;
    if (PG[key]) return PG[key];
    const d = PARTS[kind](seed, T), out = { body: mergeUV(d.body) };
    out.nav = mergeUV(d.steady.concat(d.flash));
    out.nav.userData.steady = d.steady.reduce((n, [g]) => n + (g.index ? g.index.count : g.attributes.position.count), 0);
    navGeos.push(out.nav);
    if (d.glass) out.glass = mergeUV(d.glass);
    if (d.prop) out.prop = mergeUV(d.prop);
    if (d.fan) out.fan = mergeUV(d.fan);
    if (d.gear) { out.gear = mergeUV(d.gear); out.gear.translate(0, -d.gearY, 0); }
    if (d.cabin) out.cabin = mergeUV(d.cabin);
    out.fanAt = d.fanAt; out.gearY = d.gearY;
    return (PG[key] = out);
  }
  const _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _z = new THREE.Vector3(0, 0, 1);
  function buildPlane(v, opts, g, mv) {
    const kind = v.kind, seed = kind === 'plane' ? (opts.seed || 0) % PLANE_LOOK.length : (opts.seed || 0) % 2;
    const G = planeGeos(kind, seed), M = planeMats(kind, seed), S = sharedMats();
    const body = mesh(G.body, 'isAirBody', M.paint); g.add(body);
    const nav = mesh(G.nav, 'isAirNav', S.nav); nav.castShadow = nav.receiveShadow = false; g.add(nav);
    if (G.glass) { const gl = mesh(G.glass, 'isAirGlass', S.glass); gl.castShadow = false; g.add(gl); }
    if (G.prop) { mv.prop = mesh(G.prop, 'isAirProp', M.paint); mv.prop.castShadow = false; mv.prop.position.set(0, 1.42, -3.56); g.add(mv.prop); }
    if (G.fan) {
      mv.fans = new THREE.InstancedMesh(G.fan, M.paint, G.fanAt.length); mv.fans.name = 'isAirFans'; mv.fans.frustumCulled = false;
      mv.fanAt = G.fanAt; g.add(mv.fans); spinFans(mv, 0);
    }
    if (G.gear) { mv.gear = mesh(G.gear, 'isAirGear', M.paint); mv.gear.castShadow = false; mv.gear.position.y = G.gearY; mv.gearY = G.gearY; g.add(mv.gear); }
    if (G.cabin) { mv.cabin = mesh(G.cabin, 'isAirCabin', S.cabin); mv.cabin.castShadow = mv.cabin.receiveShadow = false; mv.cabin.visible = false; g.add(mv.cabin); }
  }
  function spinFans(mv, a) {
    const f = mv.fans;
    if (!f) return;
    for (let i = 0; i < mv.fanAt.length; i++) {
      const p = mv.fanAt[i];
      _q.setFromAxisAngle(_z, (i % 2 ? -a : a) + i);
      _m.compose(_p.set(p[0], p[1], p[2]), _q, _s); f.setMatrixAt(i, _m);
    }
    f.instanceMatrix.needsUpdate = true;
  }
  const geo = {};
  let mat = null, flameMat = null;
  const bodyMat = () => mat || (mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.12 }));
  function cached(key, make) { return geo[key] || (geo[key] = make()); }
  function mesh(g, name, m) { const o = new THREE.Mesh(g, m || bodyMat()); o.name = name; o.castShadow = true; o.receiveShadow = true; return o; }
  function buildModel(v, opts) {
    const g = new THREE.Group(); g.name = 'isAir-' + v.kind;
    const mv = {};
    if (v.spec.fighter) AIR.Jet.build(v, opts, g, mv);
    else if (isPlane(v)) buildPlane(v, opts, g, mv);
    else if (v.kind === 'heli') {
      const look = opts.look || 'city';
      g.add(mesh(cached('heli' + look, () => merge(heliDesign(look))), 'isAirBody'));
      mv.rotor = mesh(cached('rotor', () => merge([cyl(0.28, 0.28, 0.22, 0, 0, 0, DARK, null, 8), box(10.4, 0.05, 0.32, 0, 0.1, 0, DARK), box(0.32, 0.05, 10.4, 0, 0.1, 0, DARK)])), 'isAirRotor');
      mv.rotor.position.set(0, 3.36, 0); g.add(mv.rotor);
      mv.tail = mesh(cached('tailrotor', () => merge([box(0.05, 1.5, 0.16, 0, 0, 0, DARK), box(0.05, 0.16, 1.5, 0, 0, 0, DARK)])), 'isAirTail');
      mv.tail.position.set(0.14, 2.75, 6.1); g.add(mv.tail);
    } else if (v.kind === 'rocket') {
      g.add(mesh(cached('rocket', () => merge(rocketDesign())), 'isAirBody'));
      const fg = cached('flame', () => {
        const o = new THREE.CylinderGeometry(1.0, 0.12, 12, 14, 1, true), i = new THREE.CylinderGeometry(0.55, 0.05, 7, 12, 1, true);
        o.translate(0, -6, 0); i.translate(0, -3.5, 0);
        return merge([[o, [1.4, 0.5, 0.1]], [i, [1.6, 1.35, 0.8]]]);
      });
      flameMat = flameMat || new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
      mv.flame = new THREE.Mesh(fg, flameMat); mv.flame.name = 'isAirFlame'; mv.flame.visible = false; mv.flame.position.y = 0.2;
      g.add(mv.flame);
    }
    return { group: g, mv };
  }

  // ---------- particles: one smoke pool and one fire pool (2 draw calls) ----------
  const PVS = 'attribute float size; attribute vec4 pcol; varying vec4 vC; uniform float uScale;\n'
    + 'void main() { vC = pcol; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = min(size * uScale / max(0.5, -mv.z), 512.0); gl_Position = projectionMatrix * mv; }';
  const PFS = 'varying vec4 vC;\nvoid main() { vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; if (r > 1.0) discard; gl_FragColor = vec4(vC.rgb, vC.a * (1.0 - r) * (1.0 - r)); }';
  function pool(scene, n, additive) {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 4), size = new Float32Array(n);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('pcol', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('size', new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage));
    g.setDrawRange(0, 0);
    const m = new THREE.ShaderMaterial({ vertexShader: PVS, fragmentShader: PFS, uniforms: { uScale: { value: 600 } }, transparent: true, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.name = additive ? 'isAirFire' : 'isAirSmoke'; pts.renderOrder = 6;
    scene.add(pts);
    const P = { n, pos, col, size, g, m, pts, next: 0, hi: 0, live: 0,
      age: new Float32Array(n), life: new Float32Array(n), vel: new Float32Array(n * 3), s0: new Float32Array(n), s1: new Float32Array(n),
      rgba: new Float32Array(n * 4), drag: new Float32Array(n), rise: new Float32Array(n), fire: !!additive };
    P.emit = function (x, y, z, vx, vy, vz, life, s0, s1, r, gg, b, a, drag, rise) {
      let k = -1;
      for (let i = 0; i < 24; i++) { const j = (P.next + i) % n; if (P.life[j] <= 0) { k = j; break; } }
      if (k < 0) k = P.next;
      P.next = (k + 1) % n;
      P.pos[k * 3] = x; P.pos[k * 3 + 1] = y; P.pos[k * 3 + 2] = z;
      P.vel[k * 3] = vx; P.vel[k * 3 + 1] = vy; P.vel[k * 3 + 2] = vz;
      P.age[k] = 0; P.life[k] = life; P.s0[k] = s0; P.s1[k] = s1;
      P.rgba[k * 4] = r; P.rgba[k * 4 + 1] = gg; P.rgba[k * 4 + 2] = b; P.rgba[k * 4 + 3] = a;
      P.drag[k] = drag || 0; P.rise[k] = rise || 0;
      if (k + 1 > P.hi) P.hi = k + 1;
    };
    P.update = function (dt, scale) {
      let hi = 0, live = 0;
      for (let k = 0; k < P.hi; k++) {
        if (P.life[k] <= 0) { P.col[k * 4 + 3] = 0; P.size[k] = 0; continue; }
        P.age[k] += dt;
        const t = P.age[k] / P.life[k];
        if (t >= 1) { P.life[k] = 0; P.col[k * 4 + 3] = 0; P.size[k] = 0; continue; }
        const e = Math.exp(-P.drag[k] * dt);
        P.vel[k * 3] *= e; P.vel[k * 3 + 1] = P.vel[k * 3 + 1] * e + P.rise[k] * dt; P.vel[k * 3 + 2] *= e;
        P.pos[k * 3] += P.vel[k * 3] * dt; P.pos[k * 3 + 1] += P.vel[k * 3 + 1] * dt; P.pos[k * 3 + 2] += P.vel[k * 3 + 2] * dt;
        P.size[k] = P.s0[k] + (P.s1[k] - P.s0[k]) * Math.sqrt(t);
        if (P.fire) { // hot: yellow-white cooling to red
          const h = 1 - t;
          P.col[k * 4] = P.rgba[k * 4]; P.col[k * 4 + 1] = P.rgba[k * 4 + 1] * (0.35 + 0.65 * h); P.col[k * 4 + 2] = P.rgba[k * 4 + 2] * h * h;
          P.col[k * 4 + 3] = P.rgba[k * 4 + 3] * h;
        } else {
          P.col[k * 4] = P.rgba[k * 4]; P.col[k * 4 + 1] = P.rgba[k * 4 + 1]; P.col[k * 4 + 2] = P.rgba[k * 4 + 2];
          P.col[k * 4 + 3] = P.rgba[k * 4 + 3] * Math.min(1, t * 8) * (1 - t);
        }
        hi = k + 1; live++;
      }
      P.hi = hi; P.live = live;
      P.g.setDrawRange(0, hi);
      P.m.uniforms.uScale.value = scale;
      if (hi) { P.g.attributes.position.needsUpdate = true; P.g.attributes.pcol.needsUpdate = true; P.g.attributes.size.needsUpdate = true; }
      P.pts.visible = hi > 0;
    };
    P.dispose = () => { if (pts.parent) pts.parent.remove(pts); g.dispose(); m.dispose(); };
    return P;
  }
  const rnd = (a, b) => a + Math.random() * (b - a);
  function emitN(rate, dt, fn) { let n = rate * dt; while (n > 0) { if (n >= 1 || Math.random() < n) fn(); n -= 1; } }

  // ---------- sound: one engine voice for what the player flies (prop drone, rotor chop, rocket roar, wind) ----------
  let noiseBuf = null;
  function noise(ctx) {
    if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); let b = 0;
    for (let i = 0; i < d.length; i++) { b = b * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = b; } // a little darker than white
    return noiseBuf;
  }
  function startSound(kind) {
    stopSound();
    const A = VG.Audio, ctx = A && A.ctx && A.ctx();
    if (!ctx || !A.bus) return;
    try {
      const out = ctx.createGain(); out.gain.value = 0; out.connect(A.bus());
      const chop = ctx.createGain(); chop.gain.value = 1; chop.connect(out);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; lp.connect(chop);
      const nz = ctx.createBufferSource(); nz.buffer = noise(ctx); nz.loop = true;
      const ng = ctx.createGain(); ng.gain.value = 0; nz.connect(ng); ng.connect(lp);
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 60;
      const og = ctx.createGain(); og.gain.value = 0; o.connect(og); og.connect(lp);
      const lfo = ctx.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 5;
      const lg = ctx.createGain(); lg.gain.value = 0; lfo.connect(lg); lg.connect(chop.gain);
      nz.start(); o.start(); lfo.start();
      snd = { kind, ctx, out, lp, ng, og, o, lfo, lg, nz };
    } catch (_) { snd = null; }
  }
  function soundTick(v) {
    if (!snd) return;
    const t = snd.ctx.currentTime, S = (p, val, tc) => p.setTargetAtTime(val, t, tc || 0.08);
    const dead = v.health <= 0 || v.sunk;
    if (snd.kind === 'plane') { // prop drone (the four-prop cargo plane: deeper and louder)
      const lo = v.spec.big ? 0.55 : 1, f = (48 + 75 * v.thr + v.speed * 0.5) * lo;
      S(snd.o.frequency, f); S(snd.lfo.frequency, f * 0.5); S(snd.lg.gain, 0.22); S(snd.og.gain, 0.55); S(snd.ng.gain, 0.18 / lo);
      S(snd.lp.frequency, (380 + 1000 * v.thr) * (v.spec.big ? 0.7 : 1)); S(snd.out.gain, dead ? 0 : (0.05 + 0.07 * v.thr) / Math.sqrt(lo), 0.15);
    } else if (snd.kind === 'jet') { // turbine whine over a roar that opens up with the throttle
      S(snd.o.frequency, 380 + 900 * v.thr + v.speed * 2); S(snd.og.gain, 0.22); S(snd.lg.gain, 0); S(snd.ng.gain, 0.5 + 1.1 * v.thr);
      S(snd.lp.frequency, 900 + 2600 * v.thr, 0.3); S(snd.out.gain, dead ? 0 : 0.05 + 0.11 * v.thr, 0.4);
    } else if (snd.kind === 'fighter') { // turbine whine over a roar; the afterburner adds a deep rumble and opens the roar
      const ab = v.ab || 0;
      S(snd.o.frequency, 300 + 1100 * v.thr + v.speed * 1.2); S(snd.og.gain, 0.16 + 0.08 * v.thr); S(snd.lfo.frequency, 22); S(snd.lg.gain, 0.05 * ab);
      S(snd.ng.gain, 0.6 + 1.0 * v.thr + 1.6 * ab); S(snd.lp.frequency, 700 + 2400 * v.thr + 2600 * ab, 0.25);
      S(snd.out.gain, dead ? 0 : 0.06 + 0.1 * v.thr + 0.11 * ab, 0.3);
    } else if (snd.kind === 'heli') {
      S(snd.o.frequency, 26 + 22 * v.spool); S(snd.lfo.frequency, 1 + 4.6 * v.spool); S(snd.lg.gain, 0.65 * v.spool); S(snd.og.gain, 0.4); S(snd.ng.gain, 0.7);
      S(snd.lp.frequency, 260 + 420 * v.spool); S(snd.out.gain, 0.12 * v.spool, 0.2);
    } else if (snd.kind === 'rocket') {
      const lit = v.phase === 'ignite' || v.phase === 'climb';
      S(snd.o.frequency, 32); S(snd.lfo.frequency, 13); S(snd.lg.gain, 0.12); S(snd.og.gain, 0.35); S(snd.ng.gain, 1.2);
      S(snd.lp.frequency, lit ? 520 + Math.min(900, v.t * 60) : 200); S(snd.out.gain, lit ? 0.32 : 0, 0.3);
    } else { // wind in a fall / under the canopy
      const sp = Math.hypot(v.vx, v.vy, v.vz);
      S(snd.o.frequency, 30); S(snd.og.gain, 0); S(snd.lfo.frequency, 0.6); S(snd.lg.gain, 0.3); S(snd.ng.gain, 1);
      S(snd.lp.frequency, 250 + sp * 22); S(snd.out.gain, Math.min(0.2, sp * 0.004), 0.2);
    }
  }
  function stopSound() {
    if (!snd) return;
    const s = snd; snd = null;
    try { s.out.gain.setTargetAtTime(0, s.ctx.currentTime, 0.06); setTimeout(() => { for (const o of [s.nz, s.o, s.lfo]) o.stop(); s.out.disconnect(); }, 350); } catch (_) { /* closed */ }
  }
  function beep(f, dur, vol) {
    const A = VG.Audio, ctx = A && A.ctx && A.ctx();
    if (!ctx || !A.bus) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(A.bus());
    g.gain.setValueAtTime(vol || 0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.start(t); o.stop(t + dur + 0.05);
  }
  const say = (bn, en) => { if (VG.IslandSound && VG.IslandSound.say) VG.safe('air-say', () => VG.IslandSound.say({ bn, en, who: { bn: 'এআরডি নিয়ন্ত্রণ', en: 'AERD control' } })); };
  const banner = (a, b) => { if (VG.HUD && VG.HUD.banner) VG.HUD.banner(a, b || ''); };

  // ---------- spawning ----------
  function parkAir(v) {
    const P = VG.Phys, s = v.spec;
    if (v.park) { P.remove(v.park); v.park = null; }
    if (v.removed || v.driver) return;
    const c = Math.abs(Math.cos(v.yaw)), sn = Math.abs(Math.sin(v.yaw));
    const w = v.kind === 'heli' ? 1.9 : s.wid, l = isPlane(v) ? s.len * 0.85 : v.kind === 'heli' ? 4.2 : s.len;
    const hx = (w * c + l * sn) / 2, hz = (w * sn + l * c) / 2;
    const y0 = v.kind === 'rocket' ? v.pos.y : v.pos.y + (s.big ? 1.2 : 0.75), y1 = v.kind === 'rocket' ? v.pos.y + 30 : v.pos.y + (v.kind === 'heli' ? 3 : s.big ? s.seatY + 1.8 : 2.2);
    v.park = P.add({ x0: v.pos.x - hx, x1: v.pos.x + hx, z0: v.pos.z - hz, z1: v.pos.z + hz, y0, y1, mat: 'metal', vehicle: v, pen: false,
      onHit: (x, y, z, dir, def) => { if (Veh()) Veh().damage(v, (def && def.dmg ? def.dmg : 20) * 0.25, 'bullet'); } });
  }
  function spawn(kind, x, y, z, yaw, opts) {
    if (!world && I.world && I.world.scene) world = I.world;
    if (!SPECS[kind] || !world) return null;
    opts = opts || {};
    const v = makeAir(kind, x, y, z, yaw);
    const m = buildModel(v, opts);
    v.group = m.group; v.mv = m.mv; v.quat = m.group.quaternion; v.wheels = []; v.wheelsShown = true;
    v.vel = { get x() { return v.vx; }, get z() { return v.vz; } };
    v.driver = null; v.seats = kind === 'heli' ? 4 : SPECS[kind].big ? 8 : SPECS[kind].air === 'plane' ? 2 : 1; v.id = 'air' + (++seq);
    v.home = { x, y, z, yaw: yaw || 0, opts };
    v.spin = 0; v.park = null; v.lookT = 0;
    if (kind === 'rocket') v.base = { x, y, z };
    world.scene.add(v.group);
    // the rocket is stepped by this module only (the vehicles' idle simulation would step it twice)
    v.update = kind === 'rocket' || v.spec.fighter ? (dt, inp, mine) => (mine ? updateAir(v, dt, inp || {}) : 0) : (dt, inp) => updateAir(v, dt, inp || {});
    v.enter = (a) => enterAir(v, a);
    v.exit = () => exitAir(v);
    const s = v.spec;
    v.removeUse = I.use(kind === 'rocket'
      ? { r: 7, h: 3, label: 'Board the Tara-1 rocket · তারা-১ রকেটে চড়ুন', at: () => [v.base.x, v.base.y + 1, v.base.z], ok: () => v.phase === 'idle' && !v.driver && !v.removed && v.health > 0, fn: (p) => enterAir(v, p) }
      : { r: s.big ? 7 : s.air === 'plane' ? 5 : 4.6, h: s.big ? 4 : 2.6, label: `Fly ${s.name} · ${s.bn}`,
        // big planes: at the forward door on the left side
        at: () => (s.big ? [v.pos.x - Math.sin(v.yaw) * (s.len / 2 - 5) - Math.cos(v.yaw) * s.wid / 2, v.pos.y + 1, v.pos.z - Math.cos(v.yaw) * (s.len / 2 - 5) + Math.sin(v.yaw) * s.wid / 2] : [v.pos.x, v.pos.y + 1, v.pos.z]), ok: () => !v.driver && !v.removed && v.health > 0 && v.onGround && Math.abs(v.speed) < 3, fn: (p) => enterAir(v, p) });
    parkAir(v);
    AIR.list.push(v);
    if (Veh() && Veh().list) Veh().list.push(v);
    place(v);
    return v;
  }
  AIR.spawn = spawn;
  AIR.despawn = (v) => despawn(v);
  function despawn(v) {
    if (!v || v.removed) return;
    const G = VG.Game;
    if (v.driver && G && G.driving === v) exitAir(v, true);
    if (Veh() && Veh().remove && Veh().list && Veh().list.includes(v)) Veh().remove(v);
    else {
      v.removed = true;
      if (v.park) { VG.Phys.remove(v.park); v.park = null; }
      if (v.removeUse) v.removeUse();
      if (v.group.parent) v.group.parent.remove(v.group);
    }
    const i = AIR.list.indexOf(v); if (i >= 0) AIR.list.splice(i, 1);
  }
  // somewhere clear for an aircraft footprint (w across, l along) at height y
  function clear(x, z, y, w, l) {
    const list = VG.Phys.query(x - w / 2, z - l / 2, x + w / 2, z + l / 2);
    for (const b of list) if (!b.dead && b.y1 > y + 0.3 && b.y0 < y + 4 && x + w / 2 > b.x0 && x - w / 2 < b.x1 && z + l / 2 > b.z0 && z - l / 2 < b.z1) return false;
    return Math.abs(I.heightAt(x, z) - y) < 1.5;
  }
  function spawnAll() {
    const zone = (il, k) => I.zones.find(z => z.island === il && z.kind === k);
    const ap = I.byId ? I.byId.airport : I.ISLANDS.find(i => i.id === 'airport');
    const roomFor = (s, x, z) => !AIR.list.some(o => Math.hypot(o.pos.x - x, o.pos.z - z) < ((o.spec.span || 8) + (s.span || 8)) / 2 + 4);
    // big planes first: two jetliners nose-out at the terminal gates, the cargo plane by the hangars (yaw 0 faces the runway)
    const big = (kind, xs, zs, seeds) => {
      let n = 0;
      for (const z of zs) for (const x of xs) {
        if (n >= seeds.length) return;
        const y = I.groundAt(x, z), s = SPECS[kind];
        if (!clear(x, z, y, 6, s.len * 0.9) || !roomFor(s, x, z)) continue;
        spawn(kind, x, y, z, 0, { seed: seeds[n++] });
      }
    };
    // (the stands are at x -1545 / -1500 / -1455, z 34, jet bridges reach out to z ~45: parked nose-out the tail stays clear)
    big('airliner', [ap.x - 125, ap.x - 35, ap.x - 80, ap.x + 60], [ap.z + 26, ap.z + 22], [0, 1]);
    big('cargo', [ap.x - 228, ap.x - 215, ap.x - 190], [ap.z - 22, ap.z - 10, ap.z - 35], [0]);
    // small planes: one lined up at the west end of the runway, two on the apron facing it
    const rw = I.RUNWAY, rz = (rw.z0 + rw.z1) / 2;
    spawn('plane', rw.x0 + 45, groundTop(rw.x0 + 45, rz, rw.y + 1, 1), rz, -Math.PI / 2, { seed: 0 });
    let n = 0;
    for (let x = ap.x - 230; x < ap.x + 180 && n < 2; x += 6) {
      const z = ap.z - 62, y = I.groundAt(x, z);
      if (!clear(x, z, y, 12, 10) || !roomFor(SPECS.plane, x, z)) continue;
      if (AIR.list.some(o => o.spec.big && z < o.pos.z && Math.abs(x - o.pos.x) < o.spec.span / 2 + 8)) continue; // not in a big plane's way out
      spawn('plane', x, y, z, 0, { seed: ++n }); x += 16;
    }
    // helicopters: airport and army helipads, the downtown tower roof
    for (const [il, look] of [['airport', 'airport'], ['army', 'army']]) {
      const zh = zone(il, 'helipad'); if (!zh) continue;
      spawn('heli', zh.x, groundTop(zh.x, zh.z, I.groundAt(zh.x, zh.z) + 1.5, 2), zh.z, 0.6, { look });
    }
    const hz = zone('city', 'helipad'), pads = (VG.Buildings && VG.Buildings.helipads) || [];
    let roof = hz && pads.find(h => h.zone === hz.id);
    if (!roof && hz) roof = pads.filter(h => h.y > 20).sort((a, b) => Math.hypot(a.x - hz.x, a.z - hz.z) - Math.hypot(b.x - hz.x, b.z - hz.z))[0];
    if (roof) spawn('heli', roof.x, groundTop(roof.x, roof.z, roof.y + 0.5, 2), roof.z, 2.2, { look: 'city' });
    spawnRocket();
  }
  function spawnRocket() {
    const L = I.LAUNCH;
    return spawn('rocket', L.x, groundTop(L.x, L.z, L.y + 1, 1), L.z, 0, {});
  }

  // ---------- per frame: physics, crashes, effects ----------
  function place(v) {
    const g = v.group;
    g.position.set(v.pos.x, v.pos.y, v.pos.z);
    if (v.q) g.quaternion.set(v.q[0], v.q[1], v.q[2], v.q[3]);
    else if (isPlane(v)) g.rotation.set(v.pitch, v.yaw, -v.bank, 'YXZ');
    else if (v.kind === 'heli') g.rotation.set(-v.tiltF, v.yaw, -v.tiltS, 'YXZ');
    else if (v.kind === 'rocket') g.rotation.set(0, 0, -v.lean, 'YXZ');
  }
  function spin(v, dt) {
    const mv = v.mv;
    if (v.spec.fighter) return; // jet.js animates its gear, flaps and flame
    if (isPlane(v)) {
      v.propA += (v.health > 0 && !v.sunk ? (v.spec.jet ? 10 + 60 * v.thr : 8 + 70 * v.thr) : 0) * dt;
      if (mv.prop) mv.prop.rotation.z = v.propA;
      if (mv.fans) spinFans(mv, v.propA);
    }
    else if (v.kind === 'heli') { v.rotorA += v.spool * 32 * dt; mv.rotor.rotation.y = v.rotorA; mv.tail.rotation.x = v.rotorA * 2.7; }
  }
  function updateAir(v, dt, inp) {
    const V = Veh(), G = VG.Game;
    ENV.bounds = I.BOUNDS;
    if (v.kind === 'rocket') { rocketTick(v, dt); place(v); return 0; }
    if (!v.driver && !v.ai) inp = isPlane(v) ? { thr: -1, brake: v.onGround } : {}; // nobody flying: power off
    const hit = v.spec.fighter ? AIR.Jet.jetStep(v, inp, dt, ENV) : isPlane(v) ? planeStep(v, inp, dt, ENV) : heliStep(v, inp, dt, ENV);
    v.spin += v.speed * dt;
    const knock = v.knock || 0; v.knock = 0; // bumped by a car
    if (knock > 7 && V) V.damage(v, V.crashDamage(v.spec, knock), 'crash');
    if (v.crashed) crash(v, hit);
    else if (hit > 6 && V) V.damage(v, (hit - 5) * 6 * v.spec.mass, 'crash');
    if (v.landed > 2 && v.driver && VG.Audio && VG.Audio.land) VG.Audio.land(v.landed > 5);
    if (v.mv.gear && !v.spec.fighter) { // the gear folds up into the belly (cosmetic: a belly landing is not a crash)
      const want = v.gearUp && !v.onGround ? 0 : 1;
      if (v.gear !== want) {
        v.gear = clamp(v.gear + Math.sign(want - v.gear) * dt / 4, 0, 1);
        v.mv.gear.scale.y = Math.max(0.02, v.gear); v.mv.gear.scale.x = v.mv.gear.scale.z = 0.6 + 0.4 * v.gear; v.mv.gear.visible = v.gear > 0.03;
      }
    }
    place(v);
    return hit;
  }
  function crash(v, speed) {
    const V = Veh(), G = VG.Game, why = v.crashed;
    v.crashed = null;
    const alive = v.health > 0;
    if (alive && V) V.damage(v, v.health + 1, 'crash');
    if (alive && VG.IslandPhys && VG.IslandPhys.explode) VG.IslandPhys.explode(v.pos.x, Math.max(v.pos.y, 0) + 1, v.pos.z, { radius: 10, power: 18, dmg: 140, fire: 1.6 });
    else if (alive && VG.FX && VG.FX.explosion) VG.FX.explosion(v.pos.x, v.pos.y, v.pos.z);
    if (why === 'water' && VG.IslandPhys && VG.IslandPhys.splash) VG.IslandPhys.splash(v.pos.x, 0, v.pos.z, 4);
    if (VG.FX) VG.FX.shake = Math.max(VG.FX.shake || 0, 1.2);
    // whoever was flying it does not walk away from a crash
    const p = v.driver;
    if (p && G && G.driving === v) {
      exitAir(v, true);
      if (p.alive) G.damage(p, 400, null, CRASH, false, { x: 0, y: -1, z: 0 }, 0);
    }
  }
  function rocketTick(v, dt) {
    const G = VG.Game, ev = rocketStep(v, dt), cam = G.camera.position;
    v.vx = v.vz = 0;
    v.pos.x = v.base.x + v.drift; v.pos.y = v.base.y + v.h; v.pos.z = v.base.z;
    v.onGround = v.phase !== 'climb';
    const near = Math.hypot(v.pos.x - cam.x, v.pos.y - cam.y, v.pos.z - cam.z), me = v.driver && G.driving === v;
    if (ev === 'ignite') { if (me) { banner('IGNITION · প্রজ্বলন', 'ENGINES LIT'); beep(1320, 0.4, 0.15); } }
    else if (ev === 'liftoff') {
      if (v.park) { VG.Phys.remove(v.park); v.park = null; }
      if (near < 1500) { banner('LIFTOFF · উৎক্ষেপণ', `${v.spec.name.toUpperCase()} · ${v.spec.bn}`); say('উৎক্ষেপণ! তারা-১ আকাশে।', 'Liftoff! Tara-1 is in the sky.'); }
    } else if (ev === 'eject' && me) { say('বের হয়ে যান, প্যারাসুট খুলুন!', 'Bail out, open your parachute!'); exitAir(v); }
    else if (ev === 'gone' && me) exitAir(v);
    // countdown beeps
    if (v.phase === 'count' && me) {
      const left = Math.ceil(ROCKET.COUNT - v.t);
      if (left !== v.lastBeep) { v.lastBeep = left; beep(left <= 3 ? 1100 : 880, 0.12, 0.12); }
    }
    // fire, smoke, shake
    const lit = v.phase === 'ignite' || v.phase === 'climb';
    v.mv.flame.visible = lit && v.health > 0;
    if (lit) {
      const k = v.phase === 'ignite' ? Math.min(1, v.t / 1.2) : 1;
      v.mv.flame.scale.set(0.8 + 0.25 * Math.random(), k * (0.85 + 0.3 * Math.random()) * (v.phase === 'climb' ? 1.4 : 1), 0.8 + 0.25 * Math.random());
      if (VG.FX && near < 400) VG.FX.shake = Math.max(VG.FX.shake || 0, (me ? 0.9 : 0.6) * k * Math.max(0, 1 - near / 400) * (v.phase === 'climb' ? Math.max(0, 1 - v.h / 500) : 1));
      if (parts && near < 2500) {
        const bx = v.pos.x, by = v.pos.y, bz = v.pos.z, sm = parts.smoke, fi = parts.fire;
        if (v.phase === 'ignite' || v.h < 40) { // the pad's exhaust cloud rolls out sideways
          emitN(60 * k, dt, () => { const a = Math.random() * 6.283, sp = rnd(10, 24); sm.emit(v.base.x + Math.cos(a) * 2, v.base.y + 0.8 + Math.random() * 2, v.base.z + Math.sin(a) * 2, Math.cos(a) * sp, rnd(0.5, 4), Math.sin(a) * sp, rnd(5, 8), 5, rnd(18, 30), 0.84, 0.83, 0.8, 0.7, 0.4, 0.7); });
        }
        emitN(70 * k, dt, () => fi.emit(bx + rnd(-0.4, 0.4), by - 0.5, bz + rnd(-0.4, 0.4), rnd(-2.5, 2.5), -rnd(25, 40) + (v.vy || 0) * 0.6, rnd(-2.5, 2.5), rnd(0.3, 0.6), 3, 7.5, 1, 0.75, 0.35, 0.95, 1.5, 0));
        if (v.phase === 'climb') emitN(35, dt, () => sm.emit(bx + rnd(-1, 1), by - 3 - Math.random() * Math.min(40, v.vy * dt * 3), bz + rnd(-1, 1), rnd(-1, 1), rnd(-3, 0), rnd(-1, 1), rnd(7, 11), 3.5, rnd(12, 20), 0.9, 0.9, 0.88, 0.55, 0.15, 0.2));
      }
    }
  }
  function downwash(v, dt) {
    if (!parts || v.spool < 0.4) return;
    const fl = groundTop(v.pos.x, v.pos.z, v.pos.y, 1), h = v.pos.y - Math.max(fl, I.heightAt(v.pos.x, v.pos.z) < -0.5 ? 0 : -99);
    if (h > 16) return;
    const water = I.heightAt(v.pos.x, v.pos.z) < -0.5 && fl < 0, y = water ? 0.1 : fl + 0.2, k = v.spool * (1 - h / 16);
    const c = water ? [0.92, 0.95, 0.98] : fl > I.heightAt(v.pos.x, v.pos.z) + 2 ? [0.62, 0.62, 0.6] : [0.72, 0.65, 0.5];
    emitN(28 * k, dt, () => {
      const a = Math.random() * 6.283, r = rnd(2, 5), sp = rnd(7, 12);
      parts.smoke.emit(v.pos.x + Math.cos(a) * r, y, v.pos.z + Math.sin(a) * r, Math.cos(a) * sp, rnd(0.2, 1.2), Math.sin(a) * sp, rnd(0.8, 1.5), 1.5, 5, c[0], c[1], c[2], water ? 0.5 : 0.32, 1.2, 0.3);
    });
  }

  // ---------- getting in and out ----------
  function hint(v) {
    if (v.spec && v.spec.fighter && AIR.Jet.hint) { AIR.Jet.hint(v); return; }
    const G = VG.Game, t = G.touch;
    let h = '';
    if (isPlane(v)) h = (t ? '[{use}] EXIT · STICK PITCH/BANK · JUMP BRAKE' : '[{use}] EXIT · W GO / TAKE OFF · W/S PITCH IN AIR · A/D BANK · SHIFT/C THROTTLE · SPACE BRAKE') + (v.spec.big && !t ? ' · G GEAR' : '');
    else if (v.kind === 'heli') h = t ? '[{use}] EXIT · STICK TILT/TURN · JUMP UP · PULL BACK DOWN' : '[{use}] EXIT · SPACE/SHIFT UP · C DOWN · W/S TILT · A/D TURN';
    else if (v.kind === 'rocket') {
      if (v.phase === 'count') h = `T-${Math.ceil(ROCKET.COUNT - v.t)} · [{use}] ABORT`;
      else if (v.phase === 'ignite') h = 'ENGINES LIT · HOLD ON';
      else h = AIR.canEject(v) ? (t ? '[{use}] EJECT' : '[{use}] / SPACE EJECT') : 'LIFTOFF';
    } else if (v.kind === 'parachute') h = v.open ? (t ? 'STICK STEERS · UP FASTER · DOWN FLARE' : 'W FASTER · S FLARE · A/D TURN') : (t ? '[{use}] / JUMP OPEN PARACHUTE · STICK STEERS' : '[{use}] / SPACE OPEN PARACHUTE · W/A/S/D STEER');
    I.setDriveHint(h);
  }
  function takeBody(p) {
    const G = VG.Game;
    G.vmRoot.visible = false; p.reload = null; p.ads = 0;
    document.body.classList.add('driving');
    if (VG.Audio && VG.Audio.init) VG.Audio.init();
  }
  function giveBody() {
    const G = VG.Game;
    G.driving = null; G.driveHook = null;
    G.vmRoot.visible = true;
    document.body.classList.remove('driving');
    I.setDriveHint(''); I.panel.speed = ''; I.panel.bar = -1;
    stopSound();
    fall.wasGround = true; fall.lastVy = 0;
  }
  function enterAir(v, p) {
    const G = VG.Game;
    if (v.driver || G.driving || v.health <= 0 || !p || !p.alive) return;
    if (v.kind === 'rocket') { if (!AIR.rocketBoard(v)) return; say('উৎক্ষেপণের দশ সেকেন্ড বাকি।', 'Ten seconds to launch.'); banner('LAUNCH SEQUENCE · উৎক্ষেপণ', 'T-10'); }
    v.driver = p; G.driving = v; G.driveHook = driveAir;
    if (v.park) { VG.Phys.remove(v.park); v.park = null; }
    takeBody(p);
    p.yaw = v.yaw; p.pitch = v.kind === 'rocket' ? 0.05 : -0.15; v.lookT = 0;
    if (isPlane(v) && v.onGround) v.thr = 0;
    hint(v);
    startSound(v.spec.fighter ? 'fighter' : v.spec.jet ? 'jet' : isPlane(v) ? 'plane' : v.kind);
    if (I.onEnter) VG.safe('enter', () => I.onEnter(v));
  }
  AIR.enter = enterAir;
  function exitAir(v, force) {
    const G = VG.Game, p = v.driver, P = VG.Phys;
    if (!p) return;
    const s = v.spec;
    v.driver = null;
    giveBody();
    if (v.kind === 'rocket' && v.phase === 'count') AIR.rocketAbort(v);
    const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw);
    const fl = groundTop(v.pos.x, v.pos.z, v.pos.y, 1);
    const high = v.kind === 'rocket' ? v.phase === 'climb' || v.phase === 'gone' : !v.onGround && v.pos.y - fl > 6;
    if (high && !force && p.alive) {
      // jump: out of the door into a fall (the parachute opens on use / jump)
      const cap = (x) => clamp(x, -25, 25);
      if (v.kind === 'rocket') startChute(p, { x: v.pos.x + 5, y: v.pos.y + 22, z: v.pos.z + 3, vx: 9, vy: 12, vz: 4, yaw: p.yaw });
      else if (v.spec.fighter) { // the ejection seat fires the pilot up out of the canopy
        const c = startChute(p, { x: v.pos.x + v.U[0] * 3, y: v.pos.y + v.U[1] * 3 + 1, z: v.pos.z + v.U[2] * 3, vx: clamp(v.vx * 0.3, -40, 40) + v.U[0] * 24,
          vy: clamp(v.vy * 0.3, -30, 20) + Math.max(10, v.U[1] * 24), vz: clamp(v.vz * 0.3, -40, 40) + v.U[2] * 24, yaw: v.yaw });
        if (c) c.seat = true;
      } else startChute(p, { x: v.pos.x + rx * (s.wid / 2 + 1.5), y: v.pos.y + 0.5, z: v.pos.z + rz * (s.wid / 2 + 1.5), vx: cap(v.vx), vy: clamp(v.vy, -25, 8), vz: cap(v.vz), yaw: v.yaw });
    } else {
      const d = v.kind === 'rocket' ? 4.5 : s.wid / 2 + 1;
      const far = isPlane(v) ? s.span / 2 + 1 : v.kind === 'heli' ? 3.2 : 7;
      const tries = [[rx, rz, d], [-rx, -rz, d], [-fx, -fz, s.len / 2 + 1], [fx, fz, s.len / 2 + 1.3], [rx, rz, far], [-rx, -rz, far], [-fx, -fz, s.len / 2 + 3]];
      let spot = null;
      for (const [dx, dz, dd] of tries) {
        const x = v.pos.x + dx * dd, z = v.pos.z + dz * dd, y = Math.max(groundTop(x, z, v.pos.y + 1, 0.4), -1.35);
        if (Math.abs(y - v.pos.y) < 3 && P.fits(x, y + 0.02, z, p.radius, p.height)) { spot = [x, y, z]; break; }
      }
      if (!spot && !v.onGround) spot = [v.pos.x + rx * d, Math.max(v.pos.y, fl), v.pos.z + rz * d]; // low hover: drop beside it
      if (!spot) { // nothing free: the nearest open ground around it
        for (let r = 3; r < 30 && !spot; r += 2) for (let a = 0; a < 6.28 && !spot; a += 0.5) {
          const x = v.pos.x + Math.cos(a) * r, z = v.pos.z + Math.sin(a) * r, y = Math.max(groundTop(x, z, v.pos.y + 1, 0.4), -1.35);
          if (Math.abs(y - v.pos.y) < 4 && P.fits(x, y + 0.02, z, p.radius, p.height)) spot = [x, y, z];
        }
      }
      if (!spot) spot = [v.pos.x, v.pos.y + (v.kind === 'rocket' ? 0 : s.hgt + 0.1), v.pos.z];
      p.pos.set(spot[0], spot[1] + 0.02, spot[2]);
      p.vel.set(v.vx * 0.3, Math.min(0, v.vy), v.vz * 0.3);
      p.pitch = 0;
    }
    if (v.onGround && (v.kind !== 'rocket' || v.phase === 'idle')) parkAir(v);
    if (I.onExit) VG.safe('exit', () => I.onExit(v));
  }
  AIR.exit = exitAir;
  function readInput(inp) {
    const d = inp.down, st = inp.stick;
    return {
      x: clamp((d.KeyD ? 1 : 0) - (d.KeyA ? 1 : 0) + (st ? st.x : 0), -1, 1),
      y: clamp((d.KeyW ? 1 : 0) - (d.KeyS ? 1 : 0) + (st ? -st.y : 0), -1, 1),
      space: !!d.Space, shift: !!(d.ShiftLeft || d.ShiftRight), down: !!d.KeyC,
      use: !!(inp.pressed.KeyF || inp.pressed.KeyE), jump: !!inp.pressed.Space, back: !!(st && st.y > 0.75),
    };
  }
  function driveAir(dt, inp) {
    const G = VG.Game, v = G.driving, p = G.player;
    if (!v || v.removed || !AIR.list.includes(v)) { giveBody(); return false; }
    if (v.spec.fighter) return AIR.Jet.drive(dt, inp, v);
    const k = readInput(inp), touch = !!G.touch;
    if (k.use || (v.kind === 'rocket' && k.jump && AIR.canEject(v))) {
      inp.pressed.KeyE = false; inp.pressed.KeyF = false; inp.pressed.Space = false;
      if (v.kind !== 'rocket' || v.phase === 'count' || AIR.canEject(v)) { exitAir(v); return true; }
    }
    if (isPlane(v)) {
      // GTA-style on the ground: W accelerates (and the plane lifts off by itself at rotation speed), S brakes.
      // In the air W/S pitch the nose as before; SHIFT/C still set the throttle, which stays where it is.
      let thr = touch ? (k.space ? -1 : 1) : (k.shift ? 1 : 0) - (k.down ? 1 : 0), pitch = -k.y, brake = k.space || (k.down && v.thr === 0);
      // W held through the take-off keeps meaning "go" (a gentle climb-out) until it is let go; only a fresh
      // press of W in the air pitches the nose down, so holding W never flies the plane into the ground
      if (!touch && v.wHold && k.y > 0 && !v.onGround) { thr = 1; pitch = v.pitch < 0.18 ? 0.45 : 0; }
      else if (k.y <= 0 || touch) v.wHold = false;
      if (v.onGround && !touch) {
        if (k.y > 0) { v.wHold = true; thr = 1; pitch = v.speed > v.spec.vRot ? 0.8 : 0; }
        else if (k.y < 0) { pitch = v.speed > v.spec.vRot ? 1 : 0; if (v.speed <= v.spec.vRot) { thr = -1; brake = true; } }
      }
      if (v.spec.big) { // G: gear up / down; it also comes up after the climb-out and goes down low on the approach
        if (inp.pressed.KeyG) { inp.pressed.KeyG = false; if (!v.onGround) { v.gearUp = !v.gearUp; banner(v.gearUp ? 'GEAR UP' : 'GEAR DOWN', 'চাকা ' + (v.gearUp ? 'ভিতরে' : 'নামানো')); } }
        if (v.onGround) { v.gearUp = false; v.gearAuto = false; }
        else {
          const agl = v.pos.y - groundTop(v.pos.x, v.pos.z, v.pos.y, 1);
          if (!v.gearAuto && agl > 35 && v.vy > 1) { v.gearUp = true; v.gearAuto = true; }
          if (v.gearUp && agl < 45 && v.vy < -1.5) v.gearUp = false;
        }
      }
      updateAir(v, dt, { pitch, roll: k.x, thr, brake });
    } else if (v.kind === 'heli') {
      const lift = (k.space || k.shift ? 1 : 0) - (k.down || (touch && k.back) ? 1 : 0);
      updateAir(v, dt, { crew: true, lift, fwd: touch && k.back ? 0 : k.y, yaw: k.x });
    } else updateAir(v, dt, {});
    if (G.driving !== v) return true; // crashed, ejected
    p.pos.set(v.pos.x, v.pos.y + 0.3, v.pos.z); p.vel.set(v.vx, 0, v.vz);
    const s = v.spec;
    if (v.kind === 'rocket') chase(v, dt, s.cam, v.phase === 'climb' ? 16 : 18, v.phase === 'climb' ? -0.3 : 0.05, true);
    else chase(v, dt, s.cam + Math.abs(v.speed) * 0.06, s.hgt * 0.7, isPlane(v) ? -0.12 + v.pitch * 0.6 : -0.2 - v.tiltF * 0.4, !v.onGround || Math.abs(v.speed) > 2);
    hud(v);
    hint(v);
    soundTick(v);
    return true;
  }
  // chase camera: the mouse / a drag orbits; after a moment it swings back behind
  const camT = new THREE.Vector3(), camP = new THREE.Vector3();
  function chase(v, dt, dist, up, wantPitch, swing) {
    const G = VG.Game, p = G.player, cam = G.camera;
    const moved = Math.abs(p.lookDX || 0) > 0.5 || Math.abs(p.lookDY || 0) > 0.5;
    p.lookDX = p.lookDY = 0;
    v.lookT = moved ? 0 : (v.lookT || 0) + dt;
    if (v.lookT > 1.2 && swing) {
      const d = Math.atan2(Math.sin(v.yaw - p.yaw), Math.cos(v.yaw - p.yaw));
      p.yaw += d * Math.min(1, dt * 2.2);
      p.pitch += (wantPitch - p.pitch) * Math.min(1, dt * 1.8);
    }
    p.pitch = clamp(p.pitch, -1.3, 0.9);
    camT.set(v.pos.x, v.pos.y + up, v.pos.z);
    const cx = -Math.sin(p.yaw) * Math.cos(p.pitch), cy = Math.sin(p.pitch), cz = -Math.cos(p.yaw) * Math.cos(p.pitch);
    let d = dist;
    if (camT.y < 200) {
      const h = VG.Phys.raycast(camT.x, camT.y, camT.z, -cx, -cy, -cz, dist);
      if (h && (!h.box || !h.box.vehicle)) d = Math.max(2, h.t - 0.3);
    }
    camP.set(camT.x - cx * d, camT.y - cy * d, camT.z - cz * d);
    camP.y = Math.max(camP.y, I.groundAt(camP.x, camP.z, camP.y) + 0.6, 0.8);
    const sh = (VG.FX && VG.FX.shake) || 0;
    if (sh > 0.01) { camP.x += (Math.random() - 0.5) * sh * 0.5; camP.y += (Math.random() - 0.5) * sh * 0.5; camP.z += (Math.random() - 0.5) * sh * 0.5; }
    cam.position.copy(camP);
    cam.lookAt(camT.x, camT.y + 0.3, camT.z);
    const fov = VG.vfov ? VG.vfov(G.settings.fov) : 70, want = fov + clamp(Math.hypot(v.vx, v.vy || 0, v.vz) / 70, 0, 1) * 9;
    if (Math.abs(cam.fov - want) > 0.05) { cam.fov += (want - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix(); }
  }
  function hud(v) {
    const kmh = (ms) => Math.round(Math.abs(ms) * 3.6), alt = Math.round(Math.max(0, v.pos.y));
    if (isPlane(v)) I.panel.speed = `${kmh(v.speed)}<small>KM/H · ALT ${alt} M · THR ${Math.round(v.thr * 100)}%${v.mv && v.mv.gear ? (v.gear > 0.5 ? ' · GEAR DN' : ' · GEAR UP') : ''}${v.stall ? ' · STALL' : ''}</small>`;
    else if (v.kind === 'heli') I.panel.speed = `${kmh(Math.hypot(v.vx, v.vz))}<small>KM/H · ALT ${alt} M · ${v.vy >= 0 ? '▲' : '▼'}${Math.abs(v.vy).toFixed(1)} M/S</small>`;
    else if (v.kind === 'rocket') I.panel.speed = v.phase === 'count' ? `T-${Math.ceil(ROCKET.COUNT - v.t)}<small>${v.spec.bn}</small>` : `${kmh(v.vy || 0)}<small>KM/H · ALT ${alt} M</small>`;
    else I.panel.speed = `${kmh(v.vy)}<small>KM/H ▼ · ${Math.round(v.pos.y - groundTop(v.pos.x, v.pos.z, v.pos.y, 0.4, true))} M${v.open ? '' : ' · FREE FALL'}</small>`;
    I.panel.bar = v.kind === 'parachute' ? -1 : v.health / v.spec.hp;
    if (v.stall && !v.stallSaid) { v.stallSaid = true; banner('STALL', 'NOSE DOWN · THROTTLE UP'); } else if (!v.stall) v.stallSaid = false;
    if (v.edge && !v.edgeSaid) { v.edgeSaid = true; banner('TURN BACK', 'EDGE OF NIL SAGAR · নীল সাগরের সীমানা'); } else if (!v.edge) v.edgeSaid = false;
  }

  // ---------- parachute (the player falling; a G.driving stand-in that is not a vehicle) ----------
  function buildChute(c) {
    const d = cached('chute', () => { const x = chuteDesign(); return { canopy: merge(x.canopy), jumper: merge(x.jumper) }; });
    const g = new THREE.Group(); g.name = 'isAirChute';
    const body = new THREE.Group(); body.name = 'isAirJumperPivot'; body.position.y = 1.5; g.add(body);
    const j = mesh(d.jumper, 'isAirJumper'); j.position.y = -1.5; body.add(j);
    const can = mesh(d.canopy, 'isAirCanopy'); can.visible = false; body.add(can);
    c.group = g; c.body = body; c.canopy = can;
    world.scene.add(g);
  }
  function startChute(p, o) {
    const G = VG.Game;
    if (!world || !p.alive) return null;
    if (AIR.chute) dropChute(AIR.chute);
    const c = makeChute(o.x, o.y, o.z, o.vx, o.vy, o.vz, o.yaw !== undefined ? o.yaw : p.yaw);
    Object.assign(c, { spec: CHUTE_SPEC, health: 100, speed: 0, driver: p, notVehicle: true, onGround: false, steer: 0, pitch: 0, roll: 0, lookT: 0 });
    if (o.open) c.open = true;
    buildChute(c);
    AIR.chute = c;
    G.driving = c; G.driveHook = driveChute;
    takeBody(p);
    p.pitch = -0.45; p.yaw = c.yaw;
    hint(c);
    startSound('wind');
    return c;
  }
  AIR.startChute = startChute;
  function placeChute(c, dt) {
    const g = c.group;
    g.position.set(c.pos.x, c.pos.y, c.pos.z);
    g.rotation.set(0, c.yaw, 0);
    if (!c.open) { c.body.rotation.set(-1.25, 0, 0); return; } // belly down in free fall
    const k = c.openT;
    c.body.rotation.set(0, 0, c.swing);
    c.canopy.visible = true;
    c.canopy.scale.set(0.15 + 0.85 * k, 0.2 + 0.8 * Math.min(1, k * 1.6), 0.15 + 0.85 * k);
  }
  function chuteGround(x, z, y) { return groundTop(x, z, y, 0.4, true); }
  function driveChute(dt, inp) {
    const G = VG.Game, c = AIR.chute, p = G.player;
    if (!c || G.driving !== c) { giveBody(); return false; }
    const k = readInput(inp);
    const open = !c.open && (k.use || k.jump);
    if (k.use) inp.pressed.KeyE = false;
    if (k.jump) inp.pressed.Space = false;
    if (open && VG.Audio && VG.Audio.cloth) VG.Audio.cloth(0.6, 0.45);
    const land = chuteStep(c, { fwd: k.y, turn: k.x, open }, dt, chuteGround);
    edge(c, { bounds: I.BOUNDS }, dt, true);
    // falling past a wall: slide off it (never into a building)
    if (c.pos.y < 200) { const hx = wallHits(c, { boxes: ENV.boxes }, [[c.pos.x, c.pos.z, 0.4, 0.3, 1.8]]); if (hx > 0) { c.vx *= 0.5; c.vz *= 0.5; } }
    c.speed = Math.hypot(c.vx, c.vz);
    placeChute(c, dt);
    p.pos.set(c.pos.x, c.pos.y, c.pos.z); p.vel.set(c.vx, c.vy, c.vz);
    if (land) { landChute(c, land); return true; }
    chase(c, dt, c.open ? 9 : 6, c.open ? 3.5 : 1, c.open ? -0.3 : -0.7, true);
    hud(c); hint(c); soundTick(c);
    return true;
  }
  function landChute(c, speed) {
    const G = VG.Game, p = G.player, P = VG.Phys;
    const water = I.heightAt(c.pos.x, c.pos.z) < -1.2 && c.pos.y < 0;
    giveBody();
    AIR.chute = null;
    // stand up on a free spot
    let x = c.pos.x, z = c.pos.z, y = c.pos.y;
    if (!P.fits(x, y + 0.02, z, p.radius, p.height)) {
      search: for (let r = 1; r < 12; r += 1) for (let a = 0; a < 6.28; a += 0.6) {
        const qx = x + Math.cos(a) * r, qz = z + Math.sin(a) * r, qy = chuteGround(qx, qz, y + 1);
        if (Math.abs(qy - y) < 2 && P.fits(qx, qy + 0.02, qz, p.radius, p.height)) { x = qx; z = qz; y = qy; break search; }
      }
    }
    p.pos.set(x, y + 0.02, z); p.vel.set(0, 0, 0); p.onGround = true; p.pitch = 0; p.yaw = c.yaw;
    // the canopy collapses where it lands
    c.downT = 0; c.down = true; c.body.rotation.set(0, 0, 0);
    downChutes.push(c);
    if (VG.Audio && VG.Audio.land) VG.Audio.land(speed > 7);
    const dmg = fallDamage(speed, water);
    if (dmg > 0 && p.alive) G.damage(p, dmg, null, FALL, false, { x: 0, y: -1, z: 0 }, 0);
  }
  const downChutes = [];
  function dropChute(c) { if (c.group && c.group.parent) c.group.parent.remove(c.group); }

  // ---------- falls on foot: a long fall becomes a free fall (parachute on use / jump); landing hard hurts ----------
  function fallWatch(G, dt) {
    const p = G.player;
    if (G.driving || !p.alive) { fall.wasGround = true; fall.lastVy = 0; return; }
    if (!p.onGround && !p.trav && !p.climbing && p.vel.y < -9) {
      const h = p.pos.y - groundTop(p.pos.x, p.pos.z, p.pos.y, 0.4, true);
      if (h > 22) { startChute(p, { x: p.pos.x, y: p.pos.y, z: p.pos.z, vx: p.vel.x, vy: p.vel.y, vz: p.vel.z, yaw: p.yaw }); banner('FREE FALL', G.touch ? 'TAP JUMP TO OPEN THE PARACHUTE' : `PRESS SPACE OR ${G.keyLabel('use')} TO OPEN THE PARACHUTE`); return; }
    }
    if (p.onGround && !fall.wasGround && fall.lastVy < -12) {
      const water = I.heightAt(p.pos.x, p.pos.z) < -1.2 && p.pos.y < 0;
      const dmg = fallDamage(-fall.lastVy, water);
      if (dmg > 0) G.damage(p, dmg, null, FALL, false, { x: 0, y: -1, z: 0 }, 0);
    }
    fall.wasGround = p.onGround; fall.lastVy = p.onGround ? 0 : p.vel.y;
  }

  // ---------- radar: aircraft as small arrows ----------
  function radar(c, G, k) {
    c.fillStyle = '#ffb347';
    for (const v of AIR.list) {
      if (v === G.driving || v.removed || v.health <= 0) continue;
      c.fillStyle = v.hostile ? '#ff4a3a' : '#ffb347';
      const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), rx = -fz, rz = fx, s = 6 / k;
      c.beginPath();
      c.moveTo(v.pos.x + fx * s, v.pos.z + fz * s);
      c.lineTo(v.pos.x - fx * s * 0.7 + rx * s * 0.65, v.pos.z - fz * s * 0.7 + rz * s * 0.65);
      c.lineTo(v.pos.x - fx * s * 0.35, v.pos.z - fz * s * 0.35);
      c.lineTo(v.pos.x - fx * s * 0.7 - rx * s * 0.65, v.pos.z - fz * s * 0.7 - rz * s * 0.65);
      c.closePath(); c.fill();
    }
  }
  radar.air = true;

  // ---------- for jet.js (the fighter shares the plumbing) and arsenal.js (rockets that hit aircraft) ----------
  AIR.damage = (v, amount, why) => { if (Veh() && Veh().damage) Veh().damage(v, amount, why); };
  AIR._k = {
    mergeUV, loft, plate, wingHalf, painted, ell, lathe, cyl, box, bar, lamp, P3, c3, stAt, onLoft, canvasTex, sides, text, tier, sharedMats, mesh,
    pool, emitN, rnd, groundTop, ENV, updateAir, parkAir, place, chase, takeBody, giveBody, exitAir, startSound, soundTick, stopSound, beep, say, banner,
    readInput, parts: () => parts, world: () => world,
  };

  // ---------- islands hook ----------
  I.hooks.push({
    name: 'air',
    start(w) {
      world = w; AIR.list = []; AIR.chute = null; fall.timers = []; fall.wasGround = true; fall.lastVy = 0;
      parts = { smoke: pool(w.scene, 900, false), fire: pool(w.scene, 260, true) };
      spawnAll();
      I.radarExtra = (I.radarExtra || []).filter(f => !f.air);
      I.radarExtra.push(radar);
    },
    stop() {
      const G = VG.Game;
      if (G && G.driving && (G.driving === AIR.chute || AIR.list.includes(G.driving))) {
        if (G.driving === AIR.chute) giveBody(); else exitAir(G.driving, true);
      }
      if (AIR.chute) dropChute(AIR.chute);
      for (const c of downChutes) dropChute(c);
      downChutes.length = 0;
      for (const v of AIR.list.slice()) despawn(v);
      AIR.list = []; AIR.chute = null; fall.timers = [];
      if (parts) { parts.smoke.dispose(); parts.fire.dispose(); parts = null; }
      stopSound();
      for (const k in geo) { const g = geo[k]; if (g && g.dispose) g.dispose(); else if (g) { g.canopy.dispose(); g.jumper.dispose(); } delete geo[k]; }
      disposePlaneCache();
      if (mat) { mat.dispose(); mat = null; }
      if (flameMat) { flameMat.dispose(); flameMat = null; }
      I.radarExtra = (I.radarExtra || []).filter(f => !f.air);
      world = null;
    },
    tick(dt, real, G) {
      const p = G.player, cam = G.camera.position;
      // died while flying or falling: let go of the controls
      if (!p.alive && G.driving) {
        if (G.driving === AIR.chute) { dropChute(AIR.chute); AIR.chute = null; giveBody(); }
        else if (AIR.list.includes(G.driving)) { const v = G.driving; v.driver = null; giveBody(); }
      }
      // beacons and strobes flash together; jetliner cabins light up at night
      const T = (performance.now() / 1000) % 1.25, flash = T < 0.08 || (T > 0.2 && T < 0.26);
      for (const g of navGeos) g.setDrawRange(0, flash ? Infinity : g.userData.steady);
      const night = !!(VG.Sky && VG.Sky.state && VG.Sky.state.night);
      for (const v of AIR.list.slice()) {
        const near = Math.hypot(v.pos.x - cam.x, v.pos.z - cam.z);
        if (v.mv.cabin) v.mv.cabin.visible = night && near < 900;
        v.group.visible = near < 2400;
        if (v.kind === 'rocket') {
          if (v !== G.driving && v.phase !== 'idle') updateAir(v, dt, {});
          if (v.phase === 'gone' || (v.health <= 0 && (v.deadT = (v.deadT || 0) + dt) > 20)) { despawn(v); fall.timers.push({ t: 45, fn: spawnRocket }); }
          continue;
        }
        if (v !== G.driving && v.onGround && Math.hypot(v.vx, v.vz) < 0.05) { // parked: wind down
          if (v.kind === 'heli') v.spool = Math.max(0, v.spool - 0.35 * dt);
          else v.thr = Math.max(0, v.thr - 0.6 * dt);
        }
        if (near < 600) spin(v, dt);
        if (v.kind === 'heli' && near < 300) downwash(v, dt);
        // wrecks are cleared away after a while (out of sight) and a new one waits at home
        if (v.health <= 0 && v !== G.driving) {
          v.deadT = (v.deadT || 0) + dt;
          if (v.deadT > 90 && near > 200) { const h = v.home; despawn(v); if (h && !v.noRespawn) fall.timers.push({ t: 5, fn: () => spawn(v.kind, h.x, h.y, h.z, h.yaw, h.opts) }); }
        }
      }
      for (let i = fall.timers.length - 1; i >= 0; i--) { const t = fall.timers[i]; if ((t.t -= dt) <= 0) { fall.timers.splice(i, 1); VG.safe('air-respawn', t.fn); } }
      for (let i = downChutes.length - 1; i >= 0; i--) { // collapsed canopies sink into the ground and go
        const c = downChutes[i]; c.downT += dt;
        c.canopy.scale.y = Math.max(0.05, 1 - c.downT * 0.8); c.canopy.position.y = -c.downT * 1.2;
        if (c.downT > 1) c.body.children[0].visible = false;
        if (c.downT > 4) { dropChute(c); downChutes.splice(i, 1); }
      }
      fallWatch(G, dt);
      if (parts) {
        const scale = (G.renderer ? G.renderer.domElement.height : 720) / (2 * Math.tan(G.camera.fov * Math.PI / 360));
        parts.smoke.update(dt, scale); parts.fire.update(dt, scale);
      }
    },
  });
})(typeof window !== "undefined" ? window : globalThis);
