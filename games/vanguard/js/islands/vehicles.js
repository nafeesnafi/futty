// Vehicles (task 2): the framework every drivable thing uses, plus the land and sea vehicles of the Islands:
// car, jeep, pickup, microbus, CNG auto-rickshaw, cycle rickshaw, speedboat and fishing trawler.
// Arcade handling: grip and drift, four-wheel ground sampling (slopes, bridges), collisions with the
// world's boxes and other vehicles, boats on the swell. Designs and colours are original.
//
//   VG.Vehicles.KINDS[kind] = spec          (define(kind, spec) adds or replaces one; air.js adds aircraft)
//   VG.Vehicles.spawn(kind, x, y, z, yaw, opts) -> vehicle
//     vehicle = {kind, spec, group, pos, quat, vel, yaw, speed, health, driver, seats, update(dt, input), enter(actor), exit()}
//   VG.Vehicles.spawnNear(kind, x, z, yaw) -> vehicle | null   (road side / open water near a point)
//   VG.Vehicles.list, nearest(x, z, r, filter), remove(v), enter(v, player), exit(v)
//   VG.Vehicles.damage(v, amount, why); callbacks (single slot, chain them): onDamage(v, amount, why), onDestroyed(v, why)
//   VG.Vehicles.step(v, input, dt, env) -> impact speed (pure physics, used by the tests;
//     env = {ground(x, z, y), water(x, z) -> depth, waveAt(x, z), boxes(x0, z0, x1, z1), vehicles}); crashDamage(spec, speed)
//   enter/exit with the 'use' action (KeyE, shown as F); chase camera while driving (mouse / touch drag orbits)
(function (root) {
  const VG = root.VG = root.VG || {};
  const V = VG.Vehicles = VG.Vehicles || {};
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  // ---------- specs ----------
  // max: top speed (m/s), acc: m/s², rev: reverse top speed, turn: yaw rate at full lock (rad/s), grip: lateral
  // grip (1/s), len/wid/hgt: body (m), wb: wheelbase, track, seatY: eye height above the body origin,
  // cam: chase distance, boat: floats, draft: how deep it sits, mass (impact damage), hp
  const KINDS = {
    car:       { name: 'Car', bn: 'গাড়ি', max: 38, acc: 8.5, brake: 16, rev: 8, turn: 1.9, grip: 7, len: 4.4, wid: 1.8, hgt: 1.45, wb: 2.6, track: 1.5, seatY: 1.15, cam: 6.5, mass: 1.2, hp: 100, wheels: 4, wheelR: 0.33 },
    jeep:      { name: 'Jeep', bn: 'জিপ', max: 32, acc: 7.5, brake: 15, rev: 8, turn: 1.8, grip: 6.5, len: 4.0, wid: 1.85, hgt: 1.9, wb: 2.4, track: 1.55, seatY: 1.45, cam: 7, mass: 1.5, hp: 140, wheels: 4, wheelR: 0.42, rough: true },
    pickup:    { name: 'Pickup', bn: 'পিকআপ', max: 30, acc: 6.5, brake: 14, rev: 7, turn: 1.6, grip: 6, len: 5.2, wid: 1.9, hgt: 1.8, wb: 3.1, track: 1.6, seatY: 1.45, cam: 8, mass: 1.8, hp: 130, wheels: 4, wheelR: 0.38 },
    microbus:  { name: 'Microbus', bn: 'মাইক্রোবাস', max: 27, acc: 5.5, brake: 12, rev: 6, turn: 1.4, grip: 5.5, len: 4.7, wid: 1.85, hgt: 2.1, wb: 2.7, track: 1.6, seatY: 1.55, cam: 8, mass: 1.8, hp: 120, wheels: 4, wheelR: 0.34 },
    cng:       { name: 'CNG', bn: 'সিএনজি', max: 17, acc: 4.5, brake: 10, rev: 4, turn: 2.3, grip: 8, len: 2.7, wid: 1.35, hgt: 1.8, wb: 1.9, track: 1.15, seatY: 1.2, cam: 5.5, mass: 0.5, hp: 70, wheels: 3, wheelR: 0.24 },
    rickshaw:  { name: 'Rickshaw', bn: 'রিকশা', max: 6.5, acc: 1.8, brake: 6, rev: 1.5, turn: 1.6, grip: 9, len: 2.6, wid: 1.2, hgt: 1.9, wb: 1.7, track: 1.0, seatY: 1.5, cam: 5, mass: 0.2, hp: 50, wheels: 3, wheelR: 0.36, pedal: true },
    speedboat: { name: 'Speedboat', bn: 'স্পিডবোট', max: 24, acc: 6, brake: 6, rev: 4, turn: 1.2, grip: 2.2, len: 6, wid: 2.2, hgt: 1.3, wb: 4, track: 2, seatY: 1.25, cam: 9, mass: 1.2, hp: 110, boat: true, draft: 0.25 },
    trawler:   { name: 'Fishing trawler', bn: 'মাছ ধরার ট্রলার', max: 9, acc: 1.6, brake: 2.5, rev: 2, turn: 0.45, grip: 1.6, len: 11, wid: 3.4, hgt: 3.6, wb: 8, track: 3, seatY: 2.6, cam: 15, mass: 4, hp: 220, boat: true, draft: 0.5 },
  };
  V.KINDS = KINDS;
  V.define = function (kind, spec) { KINDS[kind] = Object.assign({}, KINDS[kind] || {}, spec); return KINDS[kind]; };

  // ---------- pure physics ----------
  // v: {pos{x,y,z}, yaw, vx, vz, vy, steer, pitch, roll, onGround, sunk, health}
  // inp: {throttle -1..1, steer -1..1, handbrake bool}
  // env: {ground(x, z, y) -> height, water(x, z) -> depth (> 0 is water), waveAt(x, z) -> sea surface y,
  //       boxes(x0, z0, x1, z1) -> [{x0, x1, y0, y1, z0, z1}]}
  // returns the impact speed of the worst collision this step (0 = none)
  const tmpHits = [];
  function step(v, inp, dt, env) {
    const s = v.spec;
    let fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw);
    let f = v.vx * fx + v.vz * fz, l = v.vx * rx + v.vz * rz;
    const dead = v.health <= 0 || v.sunk;
    const thr = dead ? 0 : clamp(inp.throttle || 0, -1, 1);
    v.steer += (clamp(inp.steer || 0, -1, 1) - v.steer) * Math.min(1, dt * (s.boat ? 3 : 7));
    // a boat in the shallows can only crawl (reverse out); a car needs its wheels on something
    const power = s.boat ? (v.afloat ? 1 : v.shallow ? 0.25 : 0) : v.onGround ? 1 : 0;
    if (power > 0) {
      // steering: a yaw rate that needs some speed, softer at the top end
      const sp = Math.abs(f), k = clamp(sp / (s.boat ? 4 : 5), 0, 1) * (1 - 0.45 * clamp(sp / s.max, 0, 1));
      v.yaw -= v.steer * s.turn * k * Math.sign(f || 1) * dt;
      // the body turned but the momentum did not: part of it is now sideways, and the tyres (or hull) grip it away
      fx = -Math.sin(v.yaw); fz = -Math.cos(v.yaw); rx = Math.cos(v.yaw); rz = -Math.sin(v.yaw);
      f = v.vx * fx + v.vz * fz; l = v.vx * rx + v.vz * rz;
      // engine (strong low down, fading near the top speed), brakes, reverse
      const r = clamp(Math.abs(f) / s.max, 0, 1);
      if (thr > 0) {
        if (f < -0.4) f = Math.min(0, f + s.brake * thr * dt);
        else f += s.acc * thr * (1 - r * r * r) * power * dt;
      } else if (thr < 0) {
        if (f > 0.4) f = Math.max(0, f + s.brake * thr * dt);
        else f = Math.max(-s.rev, f + s.acc * 0.6 * thr * power * dt);
      }
      if (inp.handbrake && !s.boat) f -= Math.sign(f) * Math.min(Math.abs(f), s.brake * 0.45 * dt);
      // air/water drag, engine braking when coasting, rolling resistance
      const drag = s.boat ? 0.03 + (thr === 0 ? 0.3 : 0) : 0.015 + (thr === 0 ? 0.08 : 0);
      f -= f * drag * dt + Math.sign(f) * Math.min(Math.abs(f), (s.boat ? 0.1 : 0.2) * dt);
      // lateral grip: the handbrake lets the back step out (drift)
      const grip = s.boat ? s.grip : inp.handbrake ? s.grip * 0.18 : s.grip;
      // grip turns sideways slip into forward motion (mostly) instead of just eating it
      const keep = Math.exp(-grip * dt), lost = l * (1 - keep);
      l *= keep;
      if (!inp.handbrake) f += Math.sign(f) * Math.abs(lost) * 0.3;
      if (f > s.max) f = s.max;
    } else if (s.boat) {
      f *= Math.exp(-3 * dt); l *= Math.exp(-3 * dt); // aground
    } else {
      f -= f * 0.01 * dt; // airborne
    }
    // slopes pull the car back (or speed it up downhill); wading slows it down
    if (!s.boat && v.onGround) {
      f -= 9.81 * Math.sin(v.pitch) * dt;
      const wade = env.water && env.water(v.pos.x, v.pos.z) > 0 ? -v.pos.y : 0; // sea level is y = 0
      if (wade > 0.15) { const k = Math.exp(-wade * 1.2 * dt); f *= k; l *= k; }
    }
    v.vx = fx * f + rx * l; v.vz = fz * f + rz * l;
    v.speed = f;
    // move with sub-steps (no tunnelling through thin railings)
    const dist = Math.hypot(v.vx, v.vz) * dt, n = Math.max(1, Math.ceil(dist / 0.4));
    let worst = 0;
    for (let i = 0; i < n; i++) {
      v.pos.x += v.vx * dt / n; v.pos.z += v.vz * dt / n;
      worst = Math.max(worst, collide(v, env));
    }
    // the speed along the nose after the knocks (a wall stops you)
    v.speed = v.vx * fx + v.vz * fz;
    if (s.boat) floatOn(v, dt, env); else suspend(v, dt, env);
    if (!(v.pos.y > -1e4) || !isFinite(v.pos.x) || !isFinite(v.pos.z)) { // never let NaN escape
      v.pos.x = v.last ? v.last[0] : 0; v.pos.z = v.last ? v.last[2] : 0; v.pos.y = v.last ? v.last[1] : 0; v.vx = v.vz = v.vy = 0; v.speed = 0;
    } else { const L = v.last || (v.last = [0, 0, 0]); L[0] = v.pos.x; L[1] = v.pos.y; L[2] = v.pos.z; }
    return worst;
  }
  // four wheels on the ground: height, pitch and roll; airborne when the ground drops away
  function suspend(v, dt, env) {
    const s = v.spec, fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw);
    const hb = s.wb / 2, ht = s.track / 2, y = v.pos.y + 0.9;
    const g = env.ground;
    const fl = g(v.pos.x + fx * hb - rx * ht, v.pos.z + fz * hb - rz * ht, y), fr = g(v.pos.x + fx * hb + rx * ht, v.pos.z + fz * hb + rz * ht, y);
    const bl = g(v.pos.x - fx * hb - rx * ht, v.pos.z - fz * hb - rz * ht, y), br = g(v.pos.x - fx * hb + rx * ht, v.pos.z - fz * hb + rz * ht, y);
    // the average of the wheels, but never with the middle of the car (or a wheel) sunk into a step or an edge
    const target = Math.max((fl + fr + bl + br) / 4, g(v.pos.x, v.pos.z, y), Math.max(fl, fr, bl, br) - 0.5);
    const tp = Math.atan2((fl + fr) / 2 - (bl + br) / 2, s.wb), tr = Math.atan2((fr + br) / 2 - (fl + bl) / 2, s.track);
    if (v.onGround ? v.pos.y > target + 0.9 : v.pos.y > target) {
      v.onGround = false; v.vy -= 9.81 * 1.6 * dt; v.pos.y += v.vy * dt;
      v.pitch += (Math.max(-0.5, Math.min(0.5, v.pitch)) - v.pitch) * dt; // keep the nose roughly where it was
      if (v.pos.y <= target) { v.land = -v.vy; v.pos.y = target; v.vy = 0; v.climb = 0; v.onGround = true; }
    } else {
      // springy, but never under the ground
      const was = v.pos.y;
      v.pos.y = Math.max(target, v.pos.y + (target - v.pos.y) * Math.min(1, dt * 14));
      const climb = (v.pos.y - was) / Math.max(dt, 1e-4);
      // crest: the road was carrying the car up and now falls away under it -> it flies on with that lift
      if (v.climb > 1.5 && v.climb < 12 && v.climb - climb > 3.5 && Math.abs(v.speed) > 12) {
        v.onGround = false; v.vy = v.climb * 0.8; v.climb = 0;
      } else { v.onGround = true; v.vy = 0; v.climb = climb; }
      v.pitch += (tp - v.pitch) * Math.min(1, dt * 10);
      v.roll += (tr - v.roll) * Math.min(1, dt * 10);
    }
    // driven into deep water: the engine floods and the car settles on the bottom (or bobs at the surface)
    const depth = env.water ? env.water(v.pos.x, v.pos.z) : 0;
    if (depth > s.hgt * 0.55 && v.pos.y < 0) {
      v.sunk = true; v.vx *= Math.exp(-2.5 * dt); v.vz *= Math.exp(-2.5 * dt);
    }
  }
  // boats: sit on the swell, nose follows the slope, grounded in shallows
  function floatOn(v, dt, env) {
    const s = v.spec, fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw);
    const wave = env.waveAt || (() => 0), hl = s.len * 0.4, hw = s.wid * 0.4;
    const wf = wave(v.pos.x + fx * hl, v.pos.z + fz * hl), wb = wave(v.pos.x - fx * hl, v.pos.z - fz * hl);
    const wl = wave(v.pos.x - rx * hw, v.pos.z - rz * hw), wr = wave(v.pos.x + rx * hw, v.pos.z + rz * hw);
    const depth = env.water ? env.water(v.pos.x, v.pos.z) : 5;
    v.afloat = depth > s.draft + 0.3; v.shallow = !v.afloat && depth > 0.05;
    // planing: a fast boat lifts its nose
    const plane = clamp(v.speed / s.max, 0, 1) * (s.len < 8 ? 0.09 : 0.02);
    const target = (wf + wb + wl + wr) / 4 - s.draft + plane * 2;
    const bed = env.ground(v.pos.x, v.pos.z);
    v.pos.y += (Math.max(target, bed) - v.pos.y) * Math.min(1, dt * 4);
    v.pitch += (Math.atan2(wf - wb, s.len * 0.8) + plane - v.pitch) * Math.min(1, dt * 3);
    v.roll += (Math.atan2(wr - wl, s.wid * 0.8) - v.steer * 0.08 * clamp(v.speed / 8, 0, 1) - v.roll) * Math.min(1, dt * 3);
    v.onGround = true;
  }
  // the hull as three circles along its length against boxes and other vehicles; returns the impact speed
  function collide(v, env) {
    const s = v.spec, fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
    const r = s.wid * 0.5, off = Math.max(0, s.len / 2 - r);
    let worst = 0;
    for (const k of [-1, 0, 1]) {
      const cx = v.pos.x + fx * off * k, cz = v.pos.z + fz * off * k;
      const list = env.boxes ? env.boxes(cx - r, cz - r, cx + r, cz + r) : tmpHits;
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        if (b.dead || b.vehicle) continue;
        // curbs and steps are driven over; things above the roof are passed under
        if (b.y1 < v.pos.y + 0.45 || b.y0 > v.pos.y + s.hgt) continue;
        const nx = clamp(cx, b.x0, b.x1), nz = clamp(cz, b.z0, b.z1);
        let dx = cx - nx, dz = cz - nz, d = Math.hypot(dx, dz);
        if (d >= r) continue;
        if (d < 1e-4) { // centre inside the box: push out the short way
          const ex = Math.min(cx - b.x0, b.x1 - cx), ez = Math.min(cz - b.z0, b.z1 - cz);
          if (ex < ez) { dx = cx - b.x0 < b.x1 - cx ? -1 : 1; dz = 0; } else { dz = cz - b.z0 < b.z1 - cz ? -1 : 1; dx = 0; }
          d = 0;
        } else { dx /= d; dz /= d; }
        const push = r - d;
        v.pos.x += dx * push; v.pos.z += dz * push;
        // velocity into the surface is lost (a little bounce)
        const vn = v.vx * dx + v.vz * dz;
        if (vn < 0) { v.vx -= vn * dx * 1.25; v.vz -= vn * dz * 1.25; worst = Math.max(worst, -vn); }
        if (b.onBump) b.onBump(v, -vn);
      }
    }
    // other vehicles: three discs each along the length (push this one out, share the momentum by mass)
    const vs = env.vehicles;
    if (vs) for (let j = 0; j < vs.length; j++) {
      const o = vs[j];
      if (o === v || o.removed || o.ghost) continue;
      const os = o.spec, or = os.wid * 0.5, reach = s.len / 2 + os.len / 2 + 0.5;
      const ddx = v.pos.x - o.pos.x, ddz = v.pos.z - o.pos.z;
      if (ddx * ddx + ddz * ddz > reach * reach || Math.abs(v.pos.y - o.pos.y) > Math.max(s.hgt, os.hgt)) continue;
      const ofx = -Math.sin(o.yaw), ofz = -Math.cos(o.yaw), ooff = Math.max(0, os.len / 2 - or);
      let bx = 0, bz = 0, bd = 0;
      for (const k of [-1, 0, 1]) for (const q of [-1, 0, 1]) {
        const ax = v.pos.x + fx * off * k, az = v.pos.z + fz * off * k, cx = o.pos.x + ofx * ooff * q, cz = o.pos.z + ofz * ooff * q;
        const dx = ax - cx, dz = az - cz, d = Math.hypot(dx, dz), pen = r + or - d;
        if (pen > bd && d > 1e-4) { bd = pen; bx = dx / d; bz = dz / d; }
      }
      if (bd <= 0) continue;
      v.pos.x += bx * bd; v.pos.z += bz * bd;
      const rel = (v.vx - (o.vx || 0)) * bx + (v.vz - (o.vz || 0)) * bz;
      if (rel < 0) {
        const m = s.mass / (s.mass + os.mass), mine = -rel * (1 - m) * 1.2, theirs = -rel * m * 1.2;
        v.vx += bx * mine; v.vz += bz * mine;
        o.vx -= bx * theirs; o.vz -= bz * theirs;
        o.knock = Math.max(o.knock || 0, theirs); o.asleep = false;
        worst = Math.max(worst, mine);
      }
    }
    return worst;
  }
  // a new vehicle state (no graphics): used by tests and by spawn()
  function makeState(kind, x, y, z, yaw) {
    const spec = KINDS[kind];
    return { kind, spec, pos: { x, y, z }, yaw: yaw || 0, vx: 0, vz: 0, vy: 0, speed: 0, steer: 0, pitch: 0, roll: 0, onGround: true, afloat: true, sunk: false, health: spec.hp };
  }
  // crash damage: nothing below a bump, a 90 km/h tree hit costs a car about two thirds of its health
  const IMPACT_MIN = 7;
  const crashDamage = (spec, speed) => (speed - IMPACT_MIN) * 3.5 * spec.mass;
  V.step = step; V.makeState = makeState; V.crashDamage = crashDamage; V.IMPACT_MIN = IMPACT_MIN;
  V._test = { step, makeState, collide, suspend, floatOn };

  if (typeof root.THREE === 'undefined' || !root.document) return; // node: physics only

  // ======================================================================================================
  // runtime (browser)
  // ======================================================================================================
  const THREE = root.THREE;
  const I = VG.Islands = VG.Islands || {};
  I.hooks = I.hooks || [];
  V.list = [];
  let world = null, engine = null;
  // while driving: no crosshair or ammo, and on touch only the stick, look, USE, JUMP (handbrake) and R (horn)
  if (!document.getElementById('isVehicleCss')) {
    const st = document.createElement('style'); st.id = 'isVehicleCss';
    st.textContent = 'body.driving #crosshair, body.driving #ammo, body.driving #hitmarker { display: none !important; }'
      + ' body.driving #touch #tFire, body.driving #touch #tAds, body.driving #touch .lean, body.driving #touch #tCrouch,'
      + ' body.driving #touch #tSwap, body.driving #touch #tSteady, body.driving #touch #tUav, body.driving #touch #tAir { display: none !important; }';
    document.head.appendChild(st);
  }

  // ---------- models (original, low-poly, vertex-coloured, merged: 1 body + wheels per vehicle) ----------
  const c3 = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
  function box(w, h, d, x, y, z, color, rx, ry) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx); if (ry) g.rotateY(ry);
    g.translate(x, y, z); return [g, c3(color)];
  }
  function cyl(rt, rb, h, x, y, z, color, axis, seg) {
    const g = new THREE.CylinderGeometry(rt, rb, h, seg || 10);
    if (axis === 'x') g.rotateZ(Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2);
    g.translate(x, y, z); return [g, c3(color)];
  }
  // a wedge hull for boats: deck outline narrows to a point at the bow (-z)
  function hull(len, wid, h, color, stripe) {
    const pts = [], hl = len / 2, hw = wid / 2;
    const out = [[0, -hl], [hw * 0.75, -hl * 0.55], [hw, -hl * 0.1], [hw, hl], [-hw, hl], [-hw, -hl * 0.1], [-hw * 0.75, -hl * 0.55]];
    const shape = new THREE.Shape(out.map(([x, z]) => new THREE.Vector2(x, z)));
    const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
    g.rotateX(Math.PI / 2); g.translate(0, h, 0);
    // taper the keel: bottom vertices pulled in
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) < h * 0.5) { p.setX(i, p.getX(i) * 0.45); }
    g.computeVertexNormals();
    const parts = [[g, c3(color)]];
    if (stripe) parts.push(box(wid * 1.01, h * 0.18, len * 0.62, 0, h * 0.78, hl * 0.32, stripe));
    return parts;
  }
  const PAINT = [0xb8b2a6, 0x3d4f66, 0x8a1e1e, 0x1f1f22, 0xd9d4c7, 0x52606b, 0x6b7f3a, 0xc9a23b];
  function design(kind, seed) {
    const r = I.rng ? I.rng(seed) : Math.random, pick = (a) => a[Math.floor(r() * a.length) % a.length];
    const s = KINDS[kind], parts = [], wheels = [];
    const glass = 0x2a3440, dark = 0x1b1b1b, tyre = 0x161616;
    const wheelAt = (x, z, rad, front) => wheels.push({ x, y: rad, z, r: rad, front });
    switch (kind) {
      case 'car': {
        const col = pick(PAINT);
        parts.push(box(1.8, 0.55, 4.4, 0, 0.68, 0, col), box(1.56, 0.48, 2.1, 0, 1.19, 0.2, glass), box(1.62, 0.08, 1.75, 0, 1.46, 0.3, col));
        for (const x of [-0.79, 0.79]) for (const [z, t] of [[-0.85, 0.35], [0.3, 0], [1.22, -0.3]]) parts.push(box(0.07, 0.5, 0.1, x, 1.19, z, col, t));
        parts.push(box(1.7, 0.06, 0.05, 0, 0.96, -2.2, 0x777777)); // grille line
        parts.push(box(1.7, 0.12, 0.2, 0, 0.45, -2.2, 0x9a9a9a), box(1.7, 0.12, 0.2, 0, 0.45, 2.2, 0x9a9a9a));
        parts.push(box(0.3, 0.15, 0.06, -0.62, 0.75, -2.21, 0xf5f2d8), box(0.3, 0.15, 0.06, 0.62, 0.75, -2.21, 0xf5f2d8));
        parts.push(box(0.32, 0.12, 0.06, -0.62, 0.78, 2.21, 0xb01414), box(0.32, 0.12, 0.06, 0.62, 0.78, 2.21, 0xb01414));
        for (const [x, z, fr] of [[-0.84, -1.3, 1], [0.84, -1.3, 1], [-0.84, 1.3, 0], [0.84, 1.3, 0]]) wheelAt(x, z, 0.33, fr);
        break;
      }
      case 'jeep': {
        const col = pick([0x4d5a32, 0x5b5a3e, 0x3c4a35]);
        parts.push(box(1.85, 0.8, 4.0, 0, 0.85, 0, col), box(1.8, 0.08, 1.6, 0, 1.92, 0.6, 0x2c3022), box(1.7, 0.7, 0.06, 0, 1.55, -0.45, glass));
        for (const x of [-0.88, 0.88]) parts.push(box(0.06, 0.7, 0.06, x, 1.55, 1.35, dark), box(0.06, 0.7, 0.06, x, 1.55, -0.45, dark));
        parts.push(box(1.9, 0.2, 0.25, 0, 0.6, -2.05, dark), cyl(0.38, 0.38, 0.25, 0, 1.0, 2.1, tyre, 'z', 12));
        for (const [x, z, fr] of [[-0.86, -1.2, 1], [0.86, -1.2, 1], [-0.86, 1.2, 0], [0.86, 1.2, 0]]) wheelAt(x, z, 0.42, fr);
        break;
      }
      case 'pickup': {
        const col = pick([0xd9d4c7, 0x7b2b20, 0x2d4a6b, 0x8f8a7a]);
        parts.push(box(1.9, 0.7, 5.2, 0, 0.75, 0, col), box(1.8, 0.62, 1.75, 0, 1.42, -0.95, glass), box(1.86, 0.1, 1.85, 0, 1.78, -0.92, col));
        for (const x of [-0.9, 0.9]) for (const z of [-1.8, -0.1]) parts.push(box(0.08, 0.62, 0.1, x, 1.42, z, col));
        parts.push(box(1.9, 0.08, 0.08, 0, 1.12, -2.6, 0x888888), box(0.3, 0.14, 0.06, -0.68, 0.85, -2.61, 0xf5f2d8), box(0.3, 0.14, 0.06, 0.68, 0.85, -2.61, 0xf5f2d8));
        parts.push(box(1.9, 0.5, 0.08, 0, 1.35, 2.56, col), box(0.08, 0.5, 2.4, -0.91, 1.35, 1.35, col), box(0.08, 0.5, 2.4, 0.91, 1.35, 1.35, col));
        parts.push(box(1.8, 0.15, 2.4, 0, 1.12, 1.35, 0x3a3a38));
        for (const [x, z, fr] of [[-0.9, -1.6, 1], [0.9, -1.6, 1], [-0.9, 1.5, 0], [0.9, 1.5, 0]]) wheelAt(x, z, 0.38, fr);
        break;
      }
      case 'microbus': {
        const col = pick([0xe8e6df, 0xd6d0c0, 0xb7c3c9]);
        parts.push(box(1.85, 1.7, 4.7, 0, 1.15, 0, col), box(1.87, 0.6, 3.6, 0, 1.55, 0.45, glass), box(1.7, 0.7, 0.06, 0, 1.6, -2.36, glass));
        parts.push(box(1.88, 0.14, 4.72, 0, 0.75, 0, 0x2f6a9a)); // stripe
        parts.push(box(0.3, 0.15, 0.06, -0.65, 0.65, -2.36, 0xf5f2d8), box(0.3, 0.15, 0.06, 0.65, 0.65, -2.36, 0xf5f2d8));
        for (const [x, z, fr] of [[-0.86, -1.45, 1], [0.86, -1.45, 1], [-0.86, 1.45, 0], [0.86, 1.45, 0]]) wheelAt(x, z, 0.34, fr);
        break;
      }
      case 'cng': {
        const green = pick([0x2f7d3a, 0x2a6e35, 0x3a8a43]);
        parts.push(box(1.3, 0.45, 2.5, 0, 0.5, 0.05, green)); // floor pan
        parts.push(box(0.85, 0.55, 0.5, 0, 0.75, -1.05, green)); // nose
        parts.push(box(1.1, 0.6, 0.05, 0, 1.35, -0.95, glass), box(1.2, 0.12, 0.12, 0, 1.03, -0.95, green)); // windscreen
        parts.push(box(1.28, 0.95, 0.07, 0, 1.2, 1.25, green), box(1.3, 0.14, 0.08, 0, 0.98, 1.3, 0xd8d2bf)); // rear wall + trim
        for (const x of [-0.63, 0.63]) parts.push(box(0.05, 0.32, 1.4, x, 0.88, 0.55, green)); // low side panels
        parts.push(box(1.0, 0.18, 0.6, 0, 0.92, 0.75, 0x3a2b22), box(1.0, 0.5, 0.12, 0, 1.15, 1.12, 0x3a2b22)); // back seat
        parts.push(box(0.3, 0.12, 0.35, 0, 0.98, -0.45, 0x222222)); // driver's saddle
        // the black canvas canopy with rounded edges
        parts.push(box(1.36, 0.08, 2.45, 0, 1.76, 0.12, 0x1b1f1c), box(1.2, 0.08, 2.3, 0, 1.82, 0.12, 0x1b1f1c));
        for (const x of [-0.66, 0.66]) parts.push(box(0.05, 0.06, 2.3, x, 1.65, 0.12, 0x1b1f1c));
        // the cage: thin bars down the open sides
        for (const x of [-0.64, 0.64]) for (let i = 0; i < 6; i++) parts.push(box(0.03, 0.66, 0.03, x, 1.37, -0.35 + i * 0.3, 0x2a2a2a));
        parts.push(cyl(0.26, 0.26, 0.14, 0, 1.25, 1.33, 0x161616, 'z', 10), cyl(0.12, 0.12, 0.15, 0, 1.25, 1.34, 0x9a9a9a, 'z', 8)); // spare wheel
        parts.push(box(0.14, 0.09, 0.04, -0.5, 0.72, 1.3, 0xb01414), box(0.14, 0.09, 0.04, 0.5, 0.72, 1.3, 0xb01414));
        parts.push(box(0.2, 0.12, 0.05, 0, 0.82, -1.31, 0xf5f2d8));
        wheelAt(0, -1.0, 0.24, 1); wheelAt(-0.63, 0.75, 0.24, 0); wheelAt(0.63, 0.75, 0.24, 0);
        break;
      }
      case 'rickshaw': {
        const hood = pick([0xc8302e, 0x2a5fa8, 0xd98c1c, 0x8a2f8f]);
        parts.push(box(1.05, 0.12, 0.9, 0, 0.75, 0.45, 0x5a3d24), box(1.0, 0.45, 0.45, 0, 1.0, 0.75, 0xa8322e)); // seat
        parts.push(box(1.05, 0.55, 0.05, 0, 0.9, 0.97, hood)); // painted back panel
        parts.push(box(0.05, 0.05, 1.5, 0, 0.62, -0.35, 0x666666), box(0.25, 0.08, 0.3, 0, 1.12, -0.95, 0x222222)); // frame, saddle
        parts.push(box(0.05, 0.75, 0.05, 0, 0.75, -1.15, 0x666666), box(0.55, 0.04, 0.04, 0, 1.12, -1.18, 0x777777)); // fork, bars
        // the folding hood: a few curved ribs
        // an arc of panels from behind the seat, up and over the passengers (circle in the y/z plane)
        const hp = (f) => [1.05 + 0.68 * Math.sin(f), 0.6 + 0.68 * Math.cos(f)];
        for (let i = 0; i < 6; i++) {
          const [y0, z0] = hp(0.15 + i * 0.3), [y1, z1] = hp(0.15 + (i + 1) * 0.3), dy = y1 - y0, dz = z1 - z0;
          parts.push(box(1.12, 0.05, Math.hypot(dy, dz) + 0.03, 0, (y0 + y1) / 2, (z0 + z1) / 2, i % 2 ? hood : 0x1d1d1d, Math.atan2(-dy, dz)));
        }
        // decorative tassels
        for (let i = 0; i < 6; i++) parts.push(box(0.04, 0.18, 0.02, -0.45 + i * 0.18, 1.25, 0.98, [0xf2d230, 0x2fb5d6, 0xe8402f][i % 3]));
        wheelAt(0, -1.15, 0.33, 1); wheelAt(-0.52, 0.55, 0.36, 0); wheelAt(0.52, 0.55, 0.36, 0);
        break;
      }
      case 'speedboat': {
        parts.push(...hull(6, 2.2, 1.0, 0xeeeeea, pick([0x1e5aa8, 0xc23b22, 0x1d1d1d])));
        parts.push(box(1.6, 0.5, 0.06, 0, 1.25, -0.6, glass, -0.5), box(1.4, 0.4, 1.2, 0, 1.0, 1.4, 0xb8a888), box(0.4, 0.7, 0.5, 0, 0.75, 2.9, 0x2a2a2a));
        break;
      }
      case 'trawler': {
        const hc = pick([0x2e5d8a, 0x9e3324, 0x2f6e4a]);
        parts.push(...hull(11, 3.4, 1.8, 0x6b4a2e, hc));
        parts.push(box(3.3, 0.1, 9, 0, 1.78, 0.6, 0x8a6a48)); // deck
        parts.push(box(2.2, 1.6, 2.2, 0, 2.6, 2.6, 0xe6dfcf), box(2.4, 0.15, 2.5, 0, 3.45, 2.6, hc), box(1.9, 0.5, 0.05, 0, 2.9, 1.48, glass));
        parts.push(cyl(0.08, 0.1, 5, 0, 4.2, -1.5, 0x5a4330), box(0.06, 0.06, 4, 0, 5.4, -0.2, 0x5a4330, 0.4));
        // the painted eye on the bow, as on many Bay of Bengal boats (simple shapes, original)
        for (const x of [-1, 1]) parts.push(box(0.04, 0.3, 0.6, x * 1.1, 1.3, -4.2, 0xf0e6c8), box(0.05, 0.16, 0.25, x * 1.12, 1.3, -4.2, 0x111111));
        parts.push(box(3.2, 0.5, 1.2, 0, 2.05, -1.5, 0x3a5a3a)); // net pile
        break;
      }
    }
    return { parts, wheels };
  }
  const geoCache = {};
  function buildModel(kind, seed) {
    const key = kind + ':' + (seed % 8);
    let m = geoCache[key];
    if (!m) {
      const d = design(kind, seed % 8 + 1);
      m = geoCache[key] = { body: I.mergeColored(d.parts), wheels: d.wheels };
    }
    const group = new THREE.Group(); group.name = 'isVehicle-' + kind;
    const body = new THREE.Mesh(m.body, bodyMat()); body.castShadow = true; body.receiveShadow = true; body.name = 'isVehicleBody';
    group.add(body);
    const wheels = [];
    for (const w of m.wheels) {
      const pivot = new THREE.Group(); pivot.position.set(w.x, w.y, w.z);
      const wm = new THREE.Mesh(wheelGeo(w.r), wheelMat()); wm.castShadow = true; wm.name = 'isWheel';
      pivot.add(wm); group.add(pivot);
      wheels.push({ pivot, mesh: wm, front: w.front, r: w.r });
    }
    return { group, wheels };
  }
  let bmat = null, wmat = null; const wgeo = {};
  const bodyMat = () => bmat || (bmat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.15 }));
  const wheelMat = () => wmat || (wmat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 }));
  function wheelGeo(r) {
    const k = r.toFixed(2);
    if (!wgeo[k]) { const g = new THREE.CylinderGeometry(r, r, r * 0.6, 12); g.rotateZ(Math.PI / 2); wgeo[k] = g; }
    return wgeo[k];
  }

  // ---------- the vehicle object ----------
  function spawn(kind, x, y, z, yaw, opts) {
    if (!world && I.world && I.world.scene) world = I.world; // another module's start hook may run before ours
    if (!KINDS[kind] || !world) return null;
    opts = opts || {};
    const v = makeState(kind, x, y, z, yaw);
    const m = buildModel(kind, opts.seed || V.list.length + 1);
    v.group = m.group; v.wheels = m.wheels; v.quat = m.group.quaternion; v.vel = { get x() { return v.vx; }, get z() { return v.vz; } };
    v.driver = null; v.seats = kind === 'trawler' ? 4 : kind === 'microbus' ? 8 : kind === 'rickshaw' ? 2 : 4;
    v.spin = 0; v.park = null; v.id = 'veh' + (++V.seq);
    world.scene.add(v.group);
    v.update = (dt, inp) => update(v, dt, inp);
    v.enter = (actor) => enter(v, actor);
    v.exit = () => exit(v);
    v.removeUse = I.use({ r: Math.max(2.6, KINDS[kind].len * 0.45 + 1), h: KINDS[kind].boat ? 3.5 : 2.4, label: `Drive ${KINDS[kind].name} · ${KINDS[kind].bn}`, at: () => [v.pos.x, v.pos.y + 0.8, v.pos.z], ok: () => !v.driver && !v.removed && v.health > 0, fn: (p) => enter(v, p) });
    if (!KINDS[kind].boat) parkBox(v);
    V.list.push(v);
    place(v);
    return v;
  }
  V.seq = 0;
  V.spawn = spawn;
  V.nearest = function (x, z, r, filter) {
    let best = null, bd = r || 1e9;
    for (const v of V.list) { if (v.removed || (filter && !filter(v))) continue; const d = Math.hypot(v.pos.x - x, v.pos.z - z); if (d < bd) { bd = d; best = v; } }
    return best;
  };
  V.remove = function (v) {
    if (!v || v.removed) return;
    if (v.driver) exit(v, true);
    v.removed = true;
    if (v.park) { VG.Phys.remove(v.park); v.park = null; }
    if (v.removeUse) v.removeUse();
    if (v.group.parent) v.group.parent.remove(v.group);
    V.list.splice(V.list.indexOf(v), 1);
  };
  // a parked vehicle blocks people walking (an axis-aligned box inside its rotated footprint)
  function parkBox(v) {
    const P = VG.Phys, s = v.spec;
    if (v.park) { P.remove(v.park); v.park = null; }
    const c = Math.abs(Math.cos(v.yaw)), sn = Math.abs(Math.sin(v.yaw));
    const hx = (s.wid * c + s.len * sn) / 2 * 0.8, hz = (s.wid * sn + s.len * c) / 2 * 0.8;
    v.park = P.add({ x0: v.pos.x - hx, x1: v.pos.x + hx, z0: v.pos.z - hz, z1: v.pos.z + hz, y0: v.pos.y + 0.2, y1: v.pos.y + s.hgt, mat: 'metal', vehicle: v, pen: false,
      onHit: (x, y, z, dir, def) => damage(v, (def && def.dmg ? def.dmg : 20) * 0.25, 'bullet') });
  }
  function place(v) {
    const g = v.group;
    g.position.set(v.pos.x, v.pos.y, v.pos.z);
    g.rotation.set(v.pitch, v.yaw, v.roll, 'YXZ');
    // wheels: spin with the distance driven, front ones steer
    for (const w of v.wheels) {
      w.mesh.rotation.x = -v.spin / w.r;
      w.pivot.rotation.y = w.front ? -v.steer * 0.5 : 0;
    }
  }
  function env() {
    const P = VG.Phys;
    return {
      ground: (x, z, y) => I.groundAt(x, z, y),
      water: (x, z) => -I.heightAt(x, z),
      waveAt: world && world.sea ? world.sea.heightAt : () => 0,
      boxes: (x0, z0, x1, z1) => P.query(x0, z0, x1, z1),
      vehicles: V.list,
    };
  }
  function update(v, dt, inp) {
    const before = Math.hypot(v.vx, v.vz);
    const hit = step(v, inp || {}, dt, env());
    v.spin += v.speed * dt;
    // damage from hard knocks (this one's and the ones it was given by others)
    const knock = Math.max(hit, v.knock || 0); v.knock = 0;
    if (knock > IMPACT_MIN) damage(v, crashDamage(v.spec, knock), 'crash');
    if (v.land && v.land > 9) { damage(v, (v.land - 9) * 8, 'land'); v.land = 0; }
    v.lastImpact = knock;
    if (v.sunk && !v.sinkWarned) { v.sinkWarned = true; if (v.driver && VG.HUD) VG.HUD.banner('ENGINE FLOODED', 'GET OUT · ' + VG.Game.keyLabel('use')); }
    place(v);
    return before;
  }
  function damage(v, amount, why) {
    if (v.health <= 0) return;
    v.health = Math.max(0, v.health - amount);
    if (V.onDamage) VG.safe('vehicle-damage', () => V.onDamage(v, amount, why));
    if (v.health <= 0) {
      if (V.onDestroyed) VG.safe('vehicle-destroyed', () => V.onDestroyed(v, why));
      if (v.driver && VG.HUD) VG.HUD.banner('VEHICLE DESTROYED', '');
    }
  }
  V.damage = damage;

  // ---------- entering, driving, leaving ----------
  function enter(v, p) {
    const G = VG.Game;
    if (v.driver || G.driving || v.health <= 0) return;
    v.driver = p; G.driving = v; G.driveHook = drive;
    if (v.park) { VG.Phys.remove(v.park); v.park = null; }
    G.vmRoot.visible = false;
    p.reload = null; p.ads = 0;
    p.yaw = v.yaw; p.pitch = -0.12;
    v.lookT = 0;
    document.body.classList.add('driving');
    const keys = v.spec.boat ? 'W/S THROTTLE · A/D STEER · R HORN' : v.spec.pedal ? 'W PEDAL · S BRAKE · A/D STEER · R BELL' : 'W/S THROTTLE · A/D STEER · SPACE HANDBRAKE · R HORN';
    I.setDriveHint(`[{use}] EXIT · ${G.touch ? 'STICK DRIVES · DRAG TO LOOK' : keys}`);
    if (VG.Audio) VG.Audio.init();
    startEngine(v);
    if (I.onEnter) VG.safe('enter', () => I.onEnter(v));
  }
  V.enter = enter;
  function exit(v, force) {
    const G = VG.Game, p = v.driver, P = VG.Phys;
    if (!p) return;
    const s = v.spec, rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw), fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
    // first free spot: driver's door (right-hand drive), the other side, behind, in front, further out, on top
    const tries = [[rx, rz, s.wid / 2 + 0.7], [-rx, -rz, s.wid / 2 + 0.7], [-fx, -fz, s.len / 2 + 0.8], [fx, fz, s.len / 2 + 0.8], [rx, rz, s.wid / 2 + 2], [-rx, -rz, s.wid / 2 + 2]];
    let spot = null;
    for (const [dx, dz, d] of tries) {
      const x = v.pos.x + dx * d, z = v.pos.z + dz * d, y = Math.max(I.groundAt(x, z, v.pos.y + 1), -1.35);
      if (Math.abs(y - v.pos.y) < 2.5 && P.fits(x, y + 0.02, z, p.radius, p.height)) { spot = [x, y, z]; break; }
    }
    if (!spot && !force) spot = [v.pos.x, v.pos.y + s.hgt + 0.1, v.pos.z];
    if (spot) { p.pos.set(spot[0], spot[1] + 0.02, spot[2]); }
    p.vel.set(v.vx * 0.3, 0, v.vz * 0.3);
    v.driver = null; G.driving = null; G.driveHook = null;
    G.vmRoot.visible = true;
    document.body.classList.remove('driving');
    I.setDriveHint('');
    I.panel.speed = ''; I.panel.bar = -1;
    stopEngine();
    if (!s.boat) parkBox(v);
    if (I.onExit) VG.safe('exit', () => I.onExit(v));
  }
  V.exit = exit;
  const camTarget = new THREE.Vector3(), camPos = new THREE.Vector3();
  function drive(dt, inp) {
    const G = VG.Game, v = G.driving, p = G.player;
    if (!v || v.removed) { G.driving = null; return false; }
    if (inp.pressed.KeyE) { inp.pressed.KeyE = false; exit(v); return true; }
    let thr = 0, st = 0;
    if (inp.stick) { thr = -inp.stick.y; st = inp.stick.x; }
    if (inp.down.KeyW) thr += 1; if (inp.down.KeyS) thr -= 1;
    if (inp.down.KeyA) st -= 1; if (inp.down.KeyD) st += 1;
    const pedal = v.spec.pedal ? 0.6 + 0.4 * Math.abs(Math.sin(G.now * 3)) : 1; // rickshaw: pedalling surges
    v.update(dt, { throttle: thr * pedal, steer: st, handbrake: !!inp.down.Space });
    if (inp.pressed.KeyR) horn(v);
    // the driver rides along (radar, bullets, sounds)
    p.pos.set(v.pos.x, v.pos.y + 0.3, v.pos.z); p.vel.set(v.vx, 0, v.vz);
    // chase camera: mouse orbits; after a moment it swings back behind the vehicle
    const moved = Math.abs(p.lookDX || 0) > 0.5 || Math.abs(p.lookDY || 0) > 0.5;
    p.lookDX = p.lookDY = 0;
    v.lookT = moved ? 0 : v.lookT + dt;
    if (v.lookT > 1.2 && Math.abs(v.speed) > 2) {
      let d = v.yaw - p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      p.yaw += d * Math.min(1, dt * 2.5);
      p.pitch += (-0.12 - p.pitch) * Math.min(1, dt * 2);
    }
    p.pitch = clamp(p.pitch, -0.9, 0.5);
    const s = v.spec, dist = s.cam + Math.abs(v.speed) * 0.05;
    camTarget.set(v.pos.x, v.pos.y + s.hgt + 0.4, v.pos.z);
    const cx = -Math.sin(p.yaw) * Math.cos(p.pitch), cy = Math.sin(p.pitch), cz = -Math.cos(p.yaw) * Math.cos(p.pitch);
    // pull in when something is in the way
    let d = dist;
    const h = VG.Phys.raycast(camTarget.x, camTarget.y, camTarget.z, -cx, -cy, -cz, dist);
    if (h && (!h.box || !h.box.vehicle)) d = Math.max(1.5, h.t - 0.3);
    camPos.set(camTarget.x - cx * d, camTarget.y - cy * d, camTarget.z - cz * d);
    camPos.y = Math.max(camPos.y, I.groundAt(camPos.x, camPos.z, camPos.y) + 0.4, (s.boat ? 0.8 : -50));
    const cam = G.camera;
    cam.position.copy(camPos);
    cam.lookAt(camTarget.x, camTarget.y + 0.3, camTarget.z);
    const fov = VG.vfov ? VG.vfov(G.settings.fov) : 70, want = fov + clamp(Math.abs(v.speed) / s.max, 0, 1) * 8;
    if (Math.abs(cam.fov - want) > 0.05) { cam.fov += (want - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix(); }
    // HUD
    const kmh = Math.round(Math.abs(v.speed) * 3.6);
    I.panel.speed = `${kmh}<small>KM/H${v.speed < -0.3 ? ' · R' : ''}</small>`;
    I.panel.bar = v.health / s.hp;
    engineTick(v, dt);
    return true;
  }

  // ---------- engine sound (the driven vehicle only) ----------
  function startEngine(v) {
    const A = VG.Audio, ctx = A && A.ctx && A.ctx();
    stopEngine();
    if (!ctx || !A.bus) return;
    const out = ctx.createGain(); out.gain.value = 0; out.connect(A.bus());
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600; lp.connect(out);
    const s = v.spec, o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
    o1.type = v.kind === 'cng' ? 'square' : 'sawtooth'; o2.type = 'sawtooth';
    o1.connect(lp); o2.connect(lp);
    // two-stroke putter (CNG) / pedal clicks (rickshaw) / boat rumble: an amplitude wobble
    const trem = ctx.createGain(); trem.gain.value = 0;
    const lfo = ctx.createOscillator(); lfo.frequency.value = v.kind === 'cng' ? 22 : 9;
    lfo.connect(trem); trem.connect(out.gain);
    o1.start(); o2.start(); lfo.start();
    engine = { out, lp, o1, o2, lfo, trem, kind: v.kind, base: s.boat ? 38 : v.kind === 'cng' ? 70 : v.kind === 'rickshaw' ? 0 : 45 };
  }
  function engineTick(v, dt) {
    if (!engine) return;
    const ctx = VG.Audio.ctx(), t = ctx.currentTime, k = clamp(Math.abs(v.speed) / v.spec.max, 0, 1);
    if (engine.kind === 'rickshaw') { engine.out.gain.setTargetAtTime(0, t, 0.1); return; }
    const dead = v.health <= 0 || v.sunk;
    // three gears on land, one long pull on water
    const gear = v.spec.boat ? k : (k * 3) % 1 * 0.7 + k * 0.3;
    const f = engine.base * (1 + gear * 2.2);
    engine.o1.frequency.setTargetAtTime(f, t, 0.05); engine.o2.frequency.setTargetAtTime(f * 0.5 * 1.01, t, 0.05);
    engine.lp.frequency.setTargetAtTime(300 + gear * 1400, t, 0.08);
    engine.out.gain.setTargetAtTime(dead ? 0 : 0.05 + 0.06 * k, t, 0.1);
    engine.trem.gain.setTargetAtTime(dead ? 0 : 0.03, t, 0.1);
  }
  function stopEngine() {
    if (!engine) return;
    const e = engine; engine = null;
    try { const t = VG.Audio.ctx().currentTime; e.out.gain.setTargetAtTime(0, t, 0.05); setTimeout(() => { for (const o of [e.o1, e.o2, e.lfo]) o.stop(); e.out.disconnect(); }, 300); } catch (_) { /* closed context */ }
  }
  function horn(v) {
    const A = VG.Audio, ctx = A && A.ctx && A.ctx();
    if (!ctx || !A.bus) return;
    const t = ctx.currentTime, g = ctx.createGain(); g.connect(A.bus());
    if (v.kind === 'rickshaw') { // bicycle bell: two bright rings
      for (const d of [0, 0.16]) { const o = ctx.createOscillator(), e = ctx.createGain(); o.type = 'sine'; o.frequency.value = 2400; o.connect(e); e.connect(g); e.gain.setValueAtTime(0.18, t + d); e.gain.exponentialRampToValueAtTime(0.001, t + d + 0.35); o.start(t + d); o.stop(t + d + 0.4); }
      return;
    }
    const f = v.spec.boat ? 180 : v.kind === 'cng' ? 520 : 400;
    for (const m of [1, 1.26]) { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f * m; o.connect(g); o.start(t); o.stop(t + 0.45); }
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
    g.disconnect(); g.connect(lp); lp.connect(A.bus());
    g.gain.setValueAtTime(0.06, t); g.gain.setTargetAtTime(0, t + 0.38, 0.04);
  }

  // ---------- where the vehicles are parked at the start ----------
  // first open water (deep enough, clear of the bridges) going out from the island's centre through (x, z);
  // tries other headings when that line runs along a bridge or into another island
  const clearOfDecks = (x, z) => I.deckAt(x, z) === null && I.deckAt(x + 14, z) === null && I.deckAt(x - 14, z) === null && I.deckAt(x, z + 14) === null && I.deckAt(x, z - 14) === null;
  function waterSpotNear(x, z, minDepth) {
    const isl = I.islandAt(x, z);
    const cx = isl ? isl.x : x, cz = isl ? isl.z : z;
    const base = Math.atan2(z - cz, x - cx) || 0, far = isl ? isl.R * 1.8 : 400;
    for (const turn of [0, 0.35, -0.35, 0.7, -0.7, 1.2, -1.2, 1.8, -1.8, 2.6, -2.6, Math.PI]) {
      const dx = Math.cos(base + turn), dz = Math.sin(base + turn);
      for (let d = 0; d < far; d += 4) {
        const px = x + dx * d, pz = z + dz * d;
        if (-I.heightAt(px, pz) > minDepth && I.deckAt(px, pz) === null) {
          const qx = px + dx * 6, qz = pz + dz * 6;
          if (-I.heightAt(qx, qz) > minDepth && clearOfDecks(qx, qz)) return [qx, qz, Math.atan2(dx, dz)];
          break;
        }
      }
    }
    return null;
  }
  V.waterSpotNear = waterSpotNear;
  // [kind, count] per island; parked on the side of the island's roads, boats off its shore
  const FLEET = {
    city: [['car', 9], ['cng', 6], ['rickshaw', 5], ['microbus', 2], ['pickup', 2], ['jeep', 1]],
    port: [['pickup', 3], ['microbus', 1], ['car', 1], ['cng', 1]],
    airport: [['jeep', 2], ['car', 2], ['microbus', 1]],
    beach: [['rickshaw', 3], ['cng', 2], ['car', 1]],
    jungle: [['jeep', 2], ['pickup', 1]],
    village: [['rickshaw', 3], ['cng', 2]],
    army: [['jeep', 4], ['pickup', 1]],
  };
  const BOATS = [['port', 'speedboat', 2], ['port', 'trawler', 1], ['village', 'trawler', 2], ['village', 'speedboat', 1], ['beach', 'speedboat', 2], ['city', 'speedboat', 1], ['army', 'speedboat', 1]];
  function parkPlan() {
    const out = [], r = I.rng(4242);
    for (const isl of I.ISLANDS) {
      const roads = I.roads.filter(x => x.island === isl.id);
      if (!roads.length) continue;
      const spots = [];
      for (const rd of roads) {
        const pts = I.densify(rd.pts, 9);
        for (let i = 1; i < pts.length - 1; i++) {
          const [x0, z0] = pts[i - 1], [x1, z1] = pts[i + 1], tx = x1 - x0, tz = z1 - z0, tl = Math.hypot(tx, tz) || 1;
          const side = r() < 0.5 ? -1 : 1, off = rd.width / 2 + 1.3;
          spots.push([pts[i][0] - tz / tl * off * side, pts[i][1] + tx / tl * off * side, Math.atan2(-tx, -tz) + (side > 0 ? 0 : Math.PI)]);
        }
      }
      // near the spawn first in the city, so a car is always close
      if (isl.id === 'city') spots.sort((a, b) => Math.hypot(a[0] - I.spawn.x, a[1] - I.spawn.z) - Math.hypot(b[0] - I.spawn.x, b[1] - I.spawn.z));
      let k = 0;
      for (const [kind, n] of FLEET[isl.id] || []) for (let i = 0; i < n; i++) {
        if (!spots.length) break;
        const idx = isl.id === 'city' && k < 6 ? k * 3 : Math.floor(r() * spots.length);
        const sp = spots.splice(Math.min(idx, spots.length - 1), 1)[0];
        k++;
        if (I.heightAt(sp[0], sp[1]) < 0.8) continue;
        out.push({ kind, x: sp[0], z: sp[1], yaw: sp[2], seed: Math.floor(r() * 1000) });
      }
    }
    for (const [il, kind, n] of BOATS) {
      const zs = I.zones.filter(z => z.island === il && (z.kind === 'garage' || z.kind === il || z.kind === 'safehouse'));
      for (let i = 0; i < n; i++) {
        const z0 = zs[i % zs.length], ang = i * 0.5;
        const ws = waterSpotNear(z0.x + Math.cos(ang) * 30, z0.z + Math.sin(ang) * 30, kind === 'trawler' ? 2.5 : 1.5);
        if (!ws) continue;
        // slide along the shore until no other boat is near (two kinds can share a starting spot)
        const tx = Math.cos(ws[2]), tz = -Math.sin(ws[2]);
        let x = ws[0], z = ws[1];
        for (let t = 0; t < 12 && out.some(o => KINDS[o.kind].boat && Math.hypot(o.x - x, o.z - z) < (KINDS[o.kind].len + KINDS[kind].len) * 0.6 + 2); t++) { x += tx * 9; z += tz * 9; }
        if (-I.heightAt(x, z) < (kind === 'trawler' ? 2 : 1.2)) continue;
        out.push({ kind, x, z, yaw: ws[2] + Math.PI / 2, seed: Math.floor(r() * 1000) });
      }
    }
    return out;
  }
  V.parkPlan = parkPlan;

  // ---------- islands hooks ----------
  I.hooks.push({
    name: 'vehicles',
    start(w) {
      world = w; // V.list may already hold vehicles another module spawned in its own start hook
      for (const sp of parkPlan()) {
        const y = KINDS[sp.kind].boat ? 0 : I.groundAt(sp.x, sp.z);
        if (!KINDS[sp.kind].boat && !VG.Phys.fits(sp.x, y + 0.3, sp.z, 1.2, 1.5)) continue; // something already there
        spawn(sp.kind, sp.x, y, sp.z, sp.yaw, { seed: sp.seed });
      }
      // show vehicles on the radar
      I.radarExtra = (I.radarExtra || []).filter(f => !f.vehicles);
      const dots = (c, G, k) => {
        for (const v of V.list) {
          if (v === G.driving) continue;
          const x = v.pos.x, z = v.pos.z;
          c.fillStyle = v.spec.boat ? '#7fd0ff' : '#e6e6e6';
          c.fillRect(x - 2.5 / k * 0.6, z - 2.5 / k * 0.6, 5 / k * 0.6, 5 / k * 0.6);
        }
      };
      dots.vehicles = true;
      I.radarExtra.push(dots);
    },
    stop() {
      const G = VG.Game;
      if (G && G.driving) exit(G.driving, true);
      for (const v of V.list.slice()) V.remove(v);
      V.list = []; world = null; stopEngine();
      document.body.classList.remove('driving');
    },
    tick(dt, real, G) {
      const cam = G.camera.position;
      for (const v of V.list) {
        // simulate vehicles that are moving or afloat; parked cars sleep
        const near = Math.hypot(v.pos.x - cam.x, v.pos.z - cam.z);
        v.group.visible = near < (v.spec.boat ? 900 : 600);
        const wv = near < 160 || v === G.driving; // wheels are separate meshes: only close up
        if (v.wheelsShown !== wv) { v.wheelsShown = wv; for (const w of v.wheels) w.pivot.visible = wv; }
        if (v === G.driving) continue;
        const moving = Math.hypot(v.vx, v.vz) > 0.05 || !v.onGround || (v.spec.boat && near < 400);
        if (moving && near < 700) {
          if (v.park) { VG.Phys.remove(v.park); v.park = null; }
          v.update(dt, {});
          if (!v.spec.boat && Math.hypot(v.vx, v.vz) < 0.05 && v.onGround) { v.vx = v.vz = 0; parkBox(v); }
        }
      }
    },
  });

  // tiny helper for other modules: spawn next to a point, on the road side when possible
  V.spawnNear = function (kind, x, z, yaw) {
    if (KINDS[kind] && KINDS[kind].boat) {
      const ws = waterSpotNear(x, z, 1.5);
      return ws ? spawn(kind, ws[0], 0, ws[1], ws[2]) : null;
    }
    for (let r = 0; r < 30; r += 3) for (let a = 0; a < 6.28; a += 0.8) {
      const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, y = I.groundAt(px, pz);
      if (I.heightAt(px, pz) > 0.5 && VG.Phys.fits(px, y + 0.3, pz, 1.3, 1.6)) return spawn(kind, px, y, pz, yaw || 0);
    }
    return null;
  };
})(typeof window !== 'undefined' ? window : globalThis);
