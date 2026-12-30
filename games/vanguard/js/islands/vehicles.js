// Vehicles (task 2): the framework every drivable thing uses, plus the land and sea vehicles of the Islands:
// car, jeep, pickup, microbus, CNG auto-rickshaw, cycle rickshaw, speedboat and fishing trawler, plus four
// high-end cars from invented makes (Padma hypercar, Karnaphuli racer, Sundarban 4x4, Meghna SUV).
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
    cng:       { name: 'CNG', bn: 'সিএনজি', max: 17, acc: 4.5, brake: 10, rev: 4, turn: 2.3, grip: 8, len: 2.7, wid: 1.35, hgt: 1.8, wb: 1.9, track: 1.15, seatY: 1.2, cam: 5.5, mass: 0.5, hp: 70, wheels: 3, wheelR: 0.24, craft: true },
    rickshaw:  { name: 'Rickshaw', bn: 'রিকশা', max: 6.5, acc: 1.8, brake: 6, rev: 1.5, turn: 1.6, grip: 9, len: 2.6, wid: 1.2, hgt: 1.9, wb: 1.7, track: 1.0, seatY: 1.5, cam: 5, mass: 0.2, hp: 50, wheels: 3, wheelR: 0.35, pedal: true, craft: true },
    van:       { name: 'Van rickshaw', bn: 'ভ্যান গাড়ি', max: 5.5, acc: 1.4, brake: 5, rev: 1.2, turn: 1.4, grip: 9, len: 2.9, wid: 1.3, hgt: 1.3, wb: 1.8, track: 1.1, seatY: 1.5, cam: 5.5, mass: 0.35, hp: 60, wheels: 3, wheelR: 0.34, pedal: true, craft: true, push: true },
    bicycle:   { name: 'Road bicycle', bn: 'সাইকেল', max: 12.5, acc: 3.4, brake: 8, rev: 1.2, turn: 2.3, grip: 9, len: 1.75, wid: 0.6, hgt: 1.7, wb: 1.02, track: 0.5, seatY: 1.55, cam: 4.5, mass: 0.15, hp: 40, wheels: 2, wheelR: 0.34, pedal: true, craft: true, sandSlow: true },
    speedboat: { name: 'Speedboat', bn: 'স্পিডবোট', max: 24, acc: 6, brake: 6, rev: 4, turn: 1.2, grip: 2.2, len: 6, wid: 2.2, hgt: 1.3, wb: 4, track: 2, seatY: 1.25, cam: 9, mass: 1.2, hp: 110, boat: true, draft: 0.25 },
    // supercars (original designs, invented makes): snd = engine voice (base pitch, gears, second oscillator, burble, filter, volume)
    hypercar:  { name: 'Padma Vayu hypercar', bn: 'পদ্মা বায়ু হাইপারকার', max: 111, acc: 15, brake: 26, rev: 9, turn: 2.0, grip: 9.5, len: 4.65, wid: 2.05, hgt: 1.2, wb: 2.78, track: 1.76, seatY: 1.0, cam: 7, mass: 1.9, hp: 160, wheels: 4, wheelR: 0.36, supercar: true,
      snd: { base: 40, gears: 7, w1: 'sawtooth', w2: 'square', r2: 0.75, lfo: 32, trem: 0.02, lp: 450, lpK: 2600, vol: 0.075, range: 2.4 } },
    racecar:   { name: 'Karnaphuli Toofan RS', bn: 'কর্ণফুলী তুফান আরএস', max: 92, acc: 13, brake: 28, rev: 8, turn: 2.25, grip: 11.5, len: 4.66, wid: 2.0, hgt: 1.2, wb: 2.7, track: 1.74, seatY: 1.0, cam: 7, mass: 1.4, hp: 130, wheels: 4, wheelR: 0.35, supercar: true,
      snd: { base: 62, gears: 6, w1: 'sawtooth', w2: 'sawtooth', r2: 1.5, lfo: 48, trem: 0.015, lp: 800, lpK: 3600, vol: 0.08, range: 2.6 } },
    offroader: { name: 'Sundarban Bagha 4x4', bn: 'সুন্দরবন বাঘা ৪x৪', max: 58, acc: 8, brake: 16, rev: 9, turn: 1.7, grip: 6.8, len: 4.85, wid: 2.0, hgt: 2.02, wb: 2.9, track: 1.72, seatY: 1.6, cam: 8, mass: 2.6, hp: 220, wheels: 4, wheelR: 0.44, rough: true, supercar: true,
      snd: { base: 30, gears: 5, w1: 'sawtooth', w2: 'square', r2: 0.5, lfo: 14, trem: 0.05, lp: 260, lpK: 1000, vol: 0.075, range: 2.0 } },
    luxsuv:    { name: 'Meghna Raja SUV', bn: 'মেঘনা রাজা এসইউভি', max: 62, acc: 8.5, brake: 17, rev: 9, turn: 1.65, grip: 7.2, len: 5.15, wid: 2.02, hgt: 1.95, wb: 3.06, track: 1.76, seatY: 1.55, cam: 8.5, mass: 2.4, hp: 200, wheels: 4, wheelR: 0.42, rough: true, supercar: true,
      snd: { base: 36, gears: 6, w1: 'sawtooth', w2: 'sawtooth', r2: 0.5, lfo: 9, trem: 0.01, lp: 240, lpK: 800, vol: 0.045, range: 1.8 } },
    trawler:   { name: 'Fishing trawler', bn: 'মাছ ধরার ট্রলার', max: 9, acc: 1.6, brake: 2.5, rev: 2, turn: 0.45, grip: 1.6, len: 11, wid: 3.4, hgt: 3.6, wb: 8, track: 3, seatY: 2.6, cam: 15, mass: 4, hp: 220, boat: true, draft: 0.5 },
    // boats and ships (original designs): coast = water drag when the throttle is off (big hulls glide far),
    // horn = horn pitch (Hz), lag = how slowly the rudder answers, oar = rowed by a boatman (no engine)
    nouka:     { name: 'Country boat', bn: 'নৌকা', max: 3.8, acc: 0.9, brake: 1.2, rev: 1.3, turn: 0.62, grip: 1.8, len: 8, wid: 1.9, hgt: 1.7, wb: 5, track: 1.6, seatY: 1.3, cam: 9, mass: 0.8, hp: 80, boat: true, draft: 0.3, coast: 0.25, oar: true, horn: 0 },
    ferry:     { name: 'Ghat ferry', bn: 'ঘাটের ফেরি', max: 7.5, acc: 0.7, brake: 1.0, rev: 2, turn: 0.26, grip: 1.2, len: 26, wid: 9, hgt: 7, wb: 20, track: 8, seatY: 5.5, cam: 30, mass: 20, hp: 600, boat: true, draft: 1.2, coast: 0.07, horn: 140, lag: 1.4, ship: true },
    launch:    { name: 'River launch', bn: 'লঞ্চ', max: 8.5, acc: 0.5, brake: 0.8, rev: 2, turn: 0.16, grip: 1.0, len: 42, wid: 10, hgt: 11, wb: 34, track: 9, seatY: 8, cam: 46, mass: 40, hp: 900, boat: true, draft: 1.6, coast: 0.045, horn: 110, lag: 1, ship: true },
    container: { name: 'Container ship', bn: 'কন্টেইনার জাহাজ', max: 7, acc: 0.25, brake: 0.4, rev: 1.5, turn: 0.085, grip: 0.7, len: 78, wid: 14, hgt: 16, wb: 64, track: 12, seatY: 14, cam: 84, mass: 120, hp: 2000, boat: true, draft: 2.4, coast: 0.02, horn: 75, lag: 0.6, ship: true },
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
    v.steer += (clamp(inp.steer || 0, -1, 1) - v.steer) * Math.min(1, dt * (s.boat ? s.lag || 3 : 7));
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
      const drag = s.boat ? (s.ship ? 0.005 : 0.03) + (thr === 0 ? (s.coast != null ? s.coast : 0.3) : 0) : 0.015 + (thr === 0 ? 0.08 : 0);
      f -= f * drag * dt + Math.sign(f) * Math.min(Math.abs(f), (s.ship ? 0.01 : s.boat ? 0.1 : 0.2) * dt);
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
      const px = v.pos.x, pz = v.pos.z;
      v.pos.x += v.vx * dt / n; v.pos.z += v.vz * dt / n;
      // a hull never climbs onto land: a step that makes the shallowest part of it (bow, middle, stern) shallower
      // than it can float in is undone and the way comes off gently (beached, no damage)
      if (s.boat && env.water) {
        const d1 = keelDepth(v, env);
        if (d1 < s.draft * 0.4 + 0.05) {
          const nx = v.pos.x, nz = v.pos.z; v.pos.x = px; v.pos.z = pz;
          if (keelDepth(v, env) < d1) { v.pos.x = nx; v.pos.z = nz; } // the step goes deeper: let it back out
          else { v.vx *= 0.55; v.vz *= 0.55; v.beached = 1; }
        }
      }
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
  // the shallowest water under the keel line (bow, middle and stern)
  function keelDepth(v, env) {
    const hl = v.spec.len * 0.45, fx = -Math.sin(v.yaw) * hl, fz = -Math.cos(v.yaw) * hl;
    return Math.min(env.water(v.pos.x, v.pos.z), env.water(v.pos.x + fx, v.pos.z + fz), env.water(v.pos.x - fx, v.pos.z - fz));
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
  // disc positions along the hull (-1 stern .. 1 bow): three for a car, one per beam width for a long ship
  const D3 = [-1, 0, 1];
  function discs(s) {
    if (s.len < s.wid * 3.2) return D3;
    if (!s._discs) { const n = Math.ceil(s.len / s.wid) + 1; s._discs = []; for (let i = 0; i < n; i++) s._discs.push(-1 + 2 * i / (n - 1)); }
    return s._discs;
  }
  // the hull as three circles along its length against boxes and other vehicles; returns the impact speed
  function collide(v, env) {
    const s = v.spec, fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
    const r = s.wid * 0.5, off = Math.max(0, s.len / 2 - r), KS = discs(s);
    let worst = 0;
    for (let ki = 0; ki < KS.length; ki++) {
      const k = KS[ki], cx = v.pos.x + fx * off * k, cz = v.pos.z + fz * off * k;
      const list = env.boxes ? env.boxes(cx - r, cz - r, cx + r, cz + r) : tmpHits;
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        if (b.dead || b.vehicle) continue;
        // curbs and steps are driven over; things above the roof are passed under
        if (b.y1 < v.pos.y + 0.45 || b.y0 > v.pos.y + s.hgt) continue;
        const nx = clamp(cx, b.x0, b.x1), nz = clamp(cz, b.z0, b.z1);
        let dx = cx - nx, dz = cz - nz, d = Math.sqrt(dx * dx + dz * dz); // (no Math.hypot call in this hot loop)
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
    // (the cheap distance test comes first: this runs for every pair of moving and nearby vehicles each frame)
    const vs = env.vehicles, halfLen = s.len / 2 + 0.5;
    if (vs) for (let j = 0; j < vs.length; j++) {
      const o = vs[j];
      if (o === v || o.removed || o.ghost) continue;
      const os = o.spec, ddx = v.pos.x - o.pos.x, ddz = v.pos.z - o.pos.z, reach = halfLen + os.len / 2;
      if (ddx * ddx + ddz * ddz > reach * reach || Math.abs(v.pos.y - o.pos.y) > Math.max(s.hgt, os.hgt)) continue;
      const or = os.wid * 0.5, OK = discs(os);
      const ofx = -Math.sin(o.yaw), ofz = -Math.cos(o.yaw), ooff = Math.max(0, os.len / 2 - or);
      let bx = 0, bz = 0, bd = 0;
      for (let ki = 0; ki < KS.length; ki++) for (let qi = 0; qi < OK.length; qi++) {
        const k = KS[ki], q = OK[qi];
        const ax = v.pos.x + fx * off * k, az = v.pos.z + fz * off * k, cx = o.pos.x + ofx * ooff * q, cz = o.pos.z + ofz * ooff * q;
        const dx = ax - cx, dz = az - cz, d = Math.sqrt(dx * dx + dz * dz), pen = r + or - d;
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

  // ---------- ghats: a jetty on every island's shore with boats moored alongside (pure: needs VG.Islands) ----------
  // Each jetty runs straight out along a map axis (its walkway is one ordinary collision box), from dry land to
  // water deep enough for its boats, clear of the bridges and of the container quay. Boats lie along it, bow out.
  // A ghat: {id, island, kind ('ghat' | 'terminal' | 'berth' | 'ferry'), x0, z0 (land end), x1, z1 (sea end), dx, dz,
  //          y (walkway top), w (walkway width), name, bn, boats: [{kind, x, z, yaw, side}]}
  const GHAT_N = { city: 4, port: 3, airport: 3, beach: 3, jungle: 3, village: 4, army: 2 };
  // the special berths first: [island, preferred angle, ghat kind, boats (port side, starboard side), English, Bangla]
  const SPECIAL = [
    ['city', 0.75, 'terminal', ['launch', 'speedboat'], 'Chattogram launch terminal', 'চট্টগ্রাম লঞ্চ ঘাট'],
    ['port', -1.75, 'berth', ['container', 'trawler'], 'Khulna south jetty', 'খুলনা দক্ষিণ জেটি'],
    ['beach', 0.9, 'ferry', ['ferry', 'speedboat'], 'Rajshahi Padma ghat', 'রাজশাহী পদ্মা ঘাট'],
    ['village', 2.6, 'ferry', ['ferry', 'nouka'], 'Barishal launch terminal', 'বরিশাল লঞ্চ টার্মিনাল'],
  ];
  const PAIRS = [['speedboat', 'trawler'], ['nouka', 'speedboat'], ['trawler', 'nouka'], ['speedboat', 'nouka']];
  const NO_GO = [[1540, -240, 1780, 150]]; // the container quay and its moored ship (dress.js)
  const WALK = 3; // walkway width (m)
  let ghatCache = null;
  function nearBridge(I, x, z, m) {
    for (const br of I.BRIDGES) {
      const al = br.axis === 'x' ? x : z, ac = br.axis === 'x' ? z : x;
      if (al > Math.min(br.a, br.b) - m && al < Math.max(br.a, br.b) + m && Math.abs(ac - br.c) < br.w / 2 + m) return true;
    }
    return false;
  }
  function tryGhat(I, isl, ang, kinds) {
    const sp = kinds.map(k => KINDS[k]);
    const need = Math.max(...sp.map(q => q.draft)) + 0.7, blen = Math.max(...sp.map(q => q.len));
    const big = sp.some(q => q.ship);
    const horiz = Math.abs(Math.cos(ang)) > Math.abs(Math.sin(ang));
    const dx = horiz ? Math.sign(Math.cos(ang)) : 0, dz = horiz ? 0 : Math.sign(Math.sin(ang));
    // start on the island at about two thirds of the radius, walk out along the axis to the waterline
    let x = isl.x + Math.cos(ang) * isl.R * 0.55, z = isl.z + Math.sin(ang) * isl.R * 0.55, base = null;
    if (I.heightAt(x, z) < 0.9) return null;
    for (let d = 0; d < isl.R * 1.2; d += 1) {
      const px = x + dx * d, pz = z + dz * d;
      if (I.heightAt(px, pz) < 0.9) { base = [x + dx * (d - 2), z + dz * (d - 2)]; break; }
    }
    if (!base || I.islandAt(base[0], base[1]) !== isl) return (V.why = "base", null);
    // out to the depth the boats need, then a hull length more
    let deep = -1, lo = 1e9;
    for (let d = 0; d < 160; d += 1) {
      const h = I.heightAt(base[0] + dx * d, base[1] + dz * d);
      lo = Math.min(lo, h);
      if (h > lo + 0.4) return (V.why = 'land', null); // runs into land again
      if (-h >= need) { deep = d; break; }
    }
    if (deep < 0) return null;
    const L = deep + blen + 2;
    if (L > (big ? 150 : 70)) return (V.why = "long " + L, null);
    const end = [base[0] + dx * L, base[1] + dz * L], px = -dz, pz = dx;
    // everything (walkway, boats, a turning area) in open water, clear of bridges and the quay
    const lat = WALK / 2 + Math.max(...sp.map(q => q.wid)) + 2;
    for (let d = 0; d <= L + 25; d += 5) for (const o of [-lat, 0, lat]) {
      const qx = base[0] + dx * d + px * o, qz = base[1] + dz * d + pz * o;
      if (nearBridge(I, qx, qz, 30) || NO_GO.some(r => qx > r[0] && qx < r[2] && qz > r[1] && qz < r[3])) return (V.why = "bridge", null);
      if (d > deep && I.heightAt(qx, qz) > -need + 0.2 && o !== 0) return (V.why = "lat", null);
    }
    const h0 = I.heightAt(base[0], base[1]);
    const g = { island: isl.id, x0: base[0], z0: base[1], x1: end[0], z1: end[1], dx, dz, y: Math.max(1.0, h0 + 0.12), w: WALK, len: L, boats: [] };
    kinds.forEach((k, i) => {
      const q = KINDS[k], side = i ? 1 : -1, off = WALK / 2 + q.wid / 2 + 0.7, along = L - q.len / 2 - 1;
      g.boats.push({ kind: k, side, x: base[0] + dx * along + px * off * side, z: base[1] + dz * along + pz * off * side, yaw: Math.atan2(-dx, -dz) });
    });
    return g;
  }
  function ghats() {
    if (ghatCache) return ghatCache;
    const I = VG.Islands;
    if (!I || !I.ISLANDS) return [];
    const out = [], far = (g, m) => out.every(o => Math.hypot((o.x0 + o.x1) / 2 - (g.x0 + g.x1) / 2, (o.z0 + o.z1) / 2 - (g.z0 + g.z1) / 2) > m);
    const add = (g, kind, name, bn) => { g.kind = kind; g.id = 'ghat-' + out.length; g.name = name; g.bn = bn; out.push(g); return g; };
    for (const [il, a0, kind, boats, name, bn] of SPECIAL) {
      const isl = I.byId[il];
      for (const da of [0, 0.12, -0.12, 0.25, -0.25, 0.4, -0.4, 0.6, -0.6, 0.85, -0.85]) {
        const g = tryGhat(I, isl, a0 + da, boats);
        if (g && far(g, 120)) { add(g, kind, name, bn); break; }
      }
    }
    let n = 0;
    for (const isl of I.ISLANDS) {
      const want = GHAT_N[isl.id] || 2, have = () => out.filter(o => o.island === isl.id).length;
      // evenly round the island, starting from its village/boatyard side
      const zone = I.zones.find(q => q.island === isl.id && q.kind === 'garage') || isl;
      const a0 = Math.atan2(zone.z - isl.z, zone.x - isl.x) || 0;
      for (let i = 0; i < 48 && have() < want; i++) {
        const a = a0 + ((i * 17) % 48) / 48 * Math.PI * 2;
        const pair = PAIRS[n % PAIRS.length];
        const g = tryGhat(I, isl, a, pair);
        if (g && far(g, 220)) { n++; add(g, 'ghat', isl.name + ' ghat ' + have(), isl.bn + ' ঘাট'); }
      }
    }
    return (ghatCache = out);
  }
  V.ghats = ghats; V._try = tryGhat;

  if (typeof root.THREE === 'undefined' || !root.document) return; // node: physics only

  // ======================================================================================================
  // runtime (browser)
  // ======================================================================================================
  const THREE = root.THREE;
  const I = VG.Islands = VG.Islands || {};
  I.hooks = I.hooks || [];
  V.list = [];
  let world = null, engine = null, bTop = 0;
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
      case 'nouka': { // wooden country boat: raised bow and stern, a bamboo-and-thatch hood (chhoi), the boatman at the stern
        const wood = pick([0x6b4a2a, 0x5a3e24, 0x7a5532]), tar = 0x2a1e14;
        parts.push(...hull(8, 1.9, 0.75, wood, tar));
        parts.push(box(0.28, 0.75, 0.9, 0, 1.0, -3.75, wood, -0.55), box(0.5, 0.5, 1.2, 0, 0.95, 3.55, wood, 0.45)); // upswept ends
        parts.push(box(1.7, 0.06, 6.2, 0, 0.74, 0.2, 0x8a6a42)); // floor planks
        for (const z of [-2, 0.2, 2.2]) parts.push(box(1.75, 0.08, 0.18, 0, 0.78, z, 0x4a3420)); // thwarts
        parts.push(cyl(0.82, 0.82, 2.4, 0, 0.75, 0.3, pick([0x9a7a40, 0x8a6a34, 0xa88a4a]), 'z', 9)); // chhoi hood
        for (const z of [-0.9, 0.3, 1.5]) parts.push(cyl(0.86, 0.86, 0.08, 0, 0.75, z, 0x5a4428, 'z', 9)); // bamboo hoops
        // the boatman (majhi): checked lungi, vest, gamchha on the head, steering oar over the stern
        const skin = pick([0x6e4a30, 0x7d5536, 0x5e3e28]);
        parts.push(box(0.17, 0.5, 0.2, -0.1, 1.05, 3.0, skin), box(0.17, 0.5, 0.2, 0.1, 1.05, 3.0, skin));
        parts.push(box(0.42, 0.55, 0.3, 0, 1.45, 3.0, pick([0x24508a, 0x2a6a3a, 0x7a2430])), box(0.44, 0.08, 0.32, 0, 1.5, 3.0, 0xd8d0b0));
        parts.push(box(0.42, 0.5, 0.26, 0, 1.95, 3.0, 0xe8e2d2), box(0.12, 0.45, 0.12, -0.27, 1.95, 2.85, skin, -0.6), box(0.12, 0.45, 0.12, 0.27, 1.95, 2.85, skin, -0.6));
        parts.push(cyl(0.12, 0.13, 0.26, 0, 2.36, 3.0, skin, null, 7), box(0.28, 0.08, 0.28, 0, 2.52, 3.0, 0xc23030));
        parts.push(box(0.07, 0.07, 3.8, 0.32, 1.45, 4.0, 0x7a5a30, 0.42), box(0.06, 0.4, 0.5, 0.32, 0.65, 5.5, 0x6a4a28, 0.42)); // oar and blade
        break;
      }
      case 'ferry': { // double-ended car ferry: open vehicle deck, ramps at both ends, the wheelhouse tower on one side
        const hc = 0x2f3d4a, trim = pick([0xe0b020, 0xd0402a, 0x2a8a5a]);
        parts.push(box(9, 2.2, 22, 0, 1.1, 0, hc), box(8, 2.0, 2.2, 0, 1.25, -11.6, hc, 0.25), box(8, 2.0, 2.2, 0, 1.25, 11.6, hc, -0.25));
        parts.push(box(9.04, 0.35, 22.04, 0, 1.0, 0, 0x8a2a22)); // boot-top
        parts.push(box(8.6, 0.12, 24, 0, 2.25, 0, 0x5a5a58)); // vehicle deck
        for (const x of [-1, 1]) parts.push(box(0.35, 1.5, 23, x * 4.35, 3.0, 0, 0xe8e2d0), box(0.4, 0.3, 23, x * 4.36, 3.6, 0, trim));
        for (const z of [-1, 1]) parts.push(box(7, 0.25, 2.8, 0, 2.6, z * 13.2, 0x6a6a66, z * 0.32)); // ramps, raised
        // wheelhouse tower (starboard) with a band of windows, mast, lifebuoys
        parts.push(box(2.8, 3.2, 6, 2.9, 5.3, 1, 0xf0ece0), box(2.86, 0.7, 5.6, 2.9, 6.3, 1, glass), box(3.4, 0.2, 6.6, 2.9, 7.0, 1, trim));
        parts.push(cyl(0.07, 0.09, 3.2, 2.9, 8.6, 2.5, 0x444444), box(0.8, 0.5, 0.04, 3.3, 9.6, 2.5, 0x0a6a3a), cyl(0.15, 0.15, 0.05, 3.3, 9.6, 2.5, 0xd0202a, 'z', 8));
        for (const z of [-6, 6]) parts.push(cyl(0.35, 0.35, 0.12, 4.56, 3.1, z, 0xff7a20, 'x', 8));
        // a lorry and two cars on the deck
        parts.push(box(2.3, 2.4, 6, -1.8, 3.5, -4, pick([0xc8a028, 0x2a6aa8, 0xb83a2a])), box(2.3, 1.8, 1.8, -1.8, 3.2, -8.1, 0x2a5a8a), box(2.0, 0.7, 2.0, -1.8, 3.2, -8.6, glass));
        parts.push(box(1.8, 1.3, 4.2, -1.9, 2.95, 3.5, pick(PAINT)), box(1.8, 1.3, 4.2, 1.8, 2.95, -5, pick(PAINT)));
        break;
      }
      case 'launch': { // a double-decker river passenger launch: white with coloured bands, cabins with long windows
        const trim = pick([[0x1f6fb5, 0xd0202a], [0x0a7a4a, 0xe0b020], [0xc0202a, 0x1f4f9a]]), white = 0xf4f2ea, deck = 0xc8bca8;
        parts.push(...hull(42, 10, 3.3, white, trim[0]));
        parts.push(box(9.6, 0.15, 36, 0, 3.3, 2.5, deck)); // main deck
        // lower deck: open sides with posts (third class), then the first deck cabins (windows), then the cabin deck
        parts.push(box(9.4, 0.25, 33, 0, 5.75, 3.5, trim[1]), box(9.7, 0.3, 34, 0, 6.0, 3.5, white));
        for (let z = -12; z <= 19; z += 3.1) for (const x of [-4.55, 4.55]) parts.push(box(0.18, 2.4, 0.18, x, 4.55, z, white));
        parts.push(box(6, 2.3, 26, 0, 4.5, 4.5, 0xe2dccc)); // inner saloon wall
        parts.push(box(8.6, 2.6, 28, 0, 7.45, 4, white), box(8.66, 0.8, 26.5, 0, 7.6, 4, glass), box(8.7, 0.25, 28, 0, 6.5, 4, trim[0]));
        parts.push(box(9.7, 0.25, 31, 0, 8.85, 3.5, deck), box(9.72, 0.2, 31, 0, 8.7, 3.5, trim[1]));
        for (const x of [-4.8, 4.8]) parts.push(box(0.06, 0.9, 31, x, 9.4, 3.5, white), box(0.06, 0.9, 33, x, 6.6, 3.5, white)); // railings
        // top deck: wheelhouse forward, VIP cabins, twin funnels aft, mast and flag at the bow
        parts.push(box(5, 2.0, 4.5, 0, 9.95, -9.2, white), box(5.06, 0.7, 4.2, 0, 10.3, -9.2, glass), box(5.6, 0.2, 5, 0, 11.05, -9.2, trim[0]));
        parts.push(box(3.6, 0.5, 0.08, 0, 10.0, -11.5, trim[1])); // name board
        parts.push(box(7, 1.8, 12, 0, 9.85, 4, 0xece8dc), box(7.06, 0.6, 11, 0, 10.1, 4, glass));
        for (const x of [-1.6, 1.6]) parts.push(cyl(0.45, 0.55, 3, x, 10.4, 13.5, trim[1], null, 8), cyl(0.47, 0.47, 0.4, x, 11.7, 13.5, 0x1a1a1a, null, 8));
        parts.push(cyl(0.08, 0.1, 6, 0, 6.5, -16, 0x555555), box(1.4, 0.85, 0.04, 0.72, 9.1, -16, 0x0a6a3a), cyl(0.26, 0.26, 0.05, 0.66, 9.1, -16, 0xd0202a, 'z', 10));
        for (const z of [-8, 2, 12]) for (const x of [-1, 1]) parts.push(cyl(0.38, 0.38, 0.12, x * 4.95, 7.4, z, 0xff7a20, 'x', 8));
        parts.push(box(3, 0.6, 2, 0, 3.7, -15, 0x5a5a5a)); // anchor winch
        break;
      }
      case 'container': { // a small coastal container ship: dark hull, red boot-top, container stacks, accommodation aft
        const hc = pick([0x23395a, 0x2a4a3a, 0x3a2a2a]);
        parts.push(...hull(78, 14, 6.6, hc, 0xe8e4d8));
        parts.push(box(13.4, 0.3, 66, 0, 6.6, 3, 0x6b5a4a), box(12, 1.6, 6, 0, 7.4, -29, hc)); // deck, forecastle
        const CC = [0xb83a2a, 0x2a6aa8, 0x3a8a4a, 0xd8a020, 0xe8e4d8, 0x7a3a8a, 0x2a8a8a, 0x9a5a2a];
        for (let bay = 0; bay < 8; bay++) for (let col = 0; col < 5; col++) {
          const tiers = 1 + ((bay * 7 + col * 3 + seed) % 3);
          for (let t = 0; t < tiers; t++) parts.push(box(2.4, 2.5, 5.9, -5 + col * 2.5, 8.05 + t * 2.55, -22 + bay * 6.2, CC[(bay * 5 + col * 3 + t * 7 + seed) % CC.length]));
        }
        // accommodation block, bridge with wings, funnel
        parts.push(box(12, 8, 8, 0, 10.6, 31, 0xf0ece0));
        for (let f = 0; f < 3; f++) parts.push(box(12.06, 0.7, 8.06, 0, 8.4 + f * 2.5, 31, glass));
        parts.push(box(17, 2.4, 4, 0, 15.8, 29.5, 0xf0ece0), box(17.06, 0.9, 4.06, 0, 16.1, 29.5, glass), box(17.4, 0.25, 4.4, 0, 17.1, 29.5, 0xd0d0c8));
        parts.push(box(3.2, 4.5, 3.6, 0, 16.5, 34, 0xd0d0c8), box(3.26, 1, 3.66, 0, 17.6, 34, pick([0xd0402a, 0x1f6fb5, 0xe0b020])), box(3.3, 0.4, 3.7, 0, 18.8, 34, 0x1a1a1a));
        parts.push(cyl(0.12, 0.15, 7, 0, 21, 29.5, 0x444444), cyl(0.15, 0.2, 8, 0, 11, -30, 0x444444));
        for (const x of [-6.6, 6.6]) parts.push(box(0.06, 1, 64, x, 7.3, 3, 0xd8d8d0)); // rails
        break;
      }
    }
    return { parts, wheels };
  }
  const geoCache = {};
  function buildModel(kind, seed) {
    if (KINDS[kind].supercar || KINDS[kind].craft) return scBuild(kind, seed);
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

  // ======================================================================================================
  // supercars: four original high-end cars from invented makes (Padma, Karnaphuli, Sundarban, Meghna).
  // Smooth lofted panels (superellipse sections along the length, Catmull-Rom between keys) with the wheel
  // arches pressed in, clearcoat paint, tinted glass, glowing LED strips, badge/livery decals and instanced
  // wheels: 6 draw calls per car (paint, glass, lights, decals, tyres, rims). The Padma's butterfly doors and
  // active wing are morph targets of the paint and glass meshes.
  // ======================================================================================================
  const scKeyAt = (keys, z, i) => { // Catmull-Rom through the keys ([z, ...fields]) for field i
    let k = 0; while (k < keys.length - 2 && keys[k + 1][0] < z) k++;
    const a = keys[Math.max(0, k - 1)], b = keys[k], c = keys[k + 1], d = keys[Math.min(keys.length - 1, k + 2)], L = c[0] - b[0] || 1;
    const t = clamp((z - b[0]) / L, 0, 1), m1 = (c[i] - a[i]) / ((c[0] - a[0]) || 1) * L, m2 = (d[i] - b[i]) / ((d[0] - b[0]) || 1) * L;
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * b[i] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * c[i] + (t3 - t2) * m2;
  };
  const sgp = (c, e) => Math.sign(c) * Math.pow(Math.abs(c), e);
  // keys: [z, half width, bottom y, top y, squareness n (2 round .. 8 boxy), top width factor (tumblehome)]
  function scRing(keys, z, th, q) {
    const w = scKeyAt(keys, z, 1), y0 = scKeyAt(keys, z, 2), y1 = scKeyAt(keys, z, 3), e = 2 / scKeyAt(keys, z, 4), tw = scKeyAt(keys, z, 5);
    const y = (y0 + y1) / 2 + (y1 - y0) / 2 * sgp(Math.sin(th), e);
    q[0] = w * sgp(Math.cos(th), e) * (1 + (tw - 1) * clamp((y - y0) / (y1 - y0 || 1), 0, 1)); q[1] = y; q[2] = z;
  }
  // where the skin is: x of the side at height y, y of the top at x (both at z)
  function scSide(keys, y, z) {
    const w = scKeyAt(keys, z, 1), y0 = scKeyAt(keys, z, 2), y1 = scKeyAt(keys, z, 3), n = scKeyAt(keys, z, 4), tw = scKeyAt(keys, z, 5);
    const yp = clamp((y - (y0 + y1) / 2) / ((y1 - y0) / 2), -1, 1), sn = Math.pow(Math.abs(yp), n / 2);
    return w * Math.pow(Math.sqrt(Math.max(0, 1 - sn * sn)), 2 / n) * (1 + (tw - 1) * clamp((y - y0) / (y1 - y0 || 1), 0, 1));
  }
  function scTop(keys, x, z) {
    const w = scKeyAt(keys, z, 1), y0 = scKeyAt(keys, z, 2), y1 = scKeyAt(keys, z, 3), n = scKeyAt(keys, z, 4), tw = scKeyAt(keys, z, 5);
    let tf = 1, y = y1;
    for (let i = 0; i < 4; i++) {
      const c = Math.pow(Math.min(1, Math.abs(x) / (w * tf)), n / 2);
      y = (y0 + y1) / 2 + (y1 - y0) / 2 * Math.pow(Math.sqrt(Math.max(0, 1 - c * c)), 2 / n);
      tf = 1 + (tw - 1) * clamp((y - y0) / (y1 - y0 || 1), 0, 1);
    }
    return y;
  }
  const scB = () => ({ p: [], n: [], c: [], uv: [], t: [], idx: [] });
  function scAdd(B, g, color, tag) { // append a geometry (colour: [r,g,b], fn(x,y,z) or its own colour attribute)
    if (!g.attributes.normal) g.computeVertexNormals();
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color, base = B.p.length / 3;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      B.p.push(x, y, z); B.n.push(N.getX(i), N.getY(i), N.getZ(i));
      B.uv.push(U ? U.getX(i) : x + z, U ? U.getY(i) : y);
      const col = C && !color ? [C.getX(i), C.getY(i), C.getZ(i)] : typeof color === 'function' ? color(x, y, z) : color;
      B.c.push(col[0], col[1], col[2]); B.t.push(tag || 0);
    }
    if (g.index) for (const v of g.index.array) B.idx.push(v + base); else for (let i = 0; i < P.count; i++) B.idx.push(base + i);
    g.dispose();
  }
  // a lofted skin: o = {z0, z1, rings, seg, arc: [a0, a1] (open strip) or closed with optional caps,
  //   arch: {x, list: [[zc, r, R]]} pushes the lower sides up around the wheels, sx: x scale, dy, color(x, y, z, inWell)}
  function scLoft(keys, o) {
    const z0 = o.z0 != null ? o.z0 : keys[0][0], z1 = o.z1 != null ? o.z1 : keys[keys.length - 1][0];
    const R = o.rings, M = o.seg, open = !!o.arc, a0 = open ? o.arc[0] : 0, a1 = open ? o.arc[1] : Math.PI * 2, cols = open ? M + 1 : M;
    const pos = [], col = [], uv = [], idx = [], q = [0, 0, 0];
    const vert = (z, th) => {
      scRing(keys, z, th, q);
      q[0] *= o.sx || 1; q[1] += o.dy || 0;
      let well = false;
      if (o.arch && Math.abs(q[0]) > o.arch.x) for (const [zc, r, Rr] of o.arch.list) {
        const dz = q[2] - zc;
        if (Math.abs(dz) < Rr) { const ya = r + Math.sqrt(Rr * Rr - dz * dz); if (q[1] < ya) { q[1] = ya; well = true; } }
      }
      pos.push(q[0], q[1], q[2]); const c = o.color(q[0], q[1], q[2], well); col.push(c[0], c[1], c[2]); uv.push(q[2] * 0.6, th * 0.5);
    };
    for (let r = 0; r <= R; r++) { const z = z0 + (z1 - z0) * r / R; for (let m = 0; m < cols; m++) vert(z, a0 + (a1 - a0) * m / M); }
    for (let r = 0; r < R; r++) for (let m = 0; m < M; m++) {
      const a = r * cols + m, b = r * cols + (m + 1) % cols, c = a + cols, d = b + cols;
      idx.push(a, b, c, b, d, c);
    }
    if (o.caps && !open) for (const [z, front] of [[z0, true], [z1, false]]) {
      const base = pos.length / 3;
      for (let m = 0; m < M; m++) vert(z, Math.PI * 2 * m / M);
      let cy = 0, cx = 0; for (let m = 0; m < M; m++) { cx += pos[(base + m) * 3]; cy += pos[(base + m) * 3 + 1]; }
      pos.push(cx / M, cy / M, z); const c = o.color(0, cy / M, z, false); col.push(c[0], c[1], c[2]); uv.push(0, 0);
      for (let m = 0; m < M; m++) { const a = base + m, b = base + (m + 1) % M; if (front) idx.push(b, a, base + M); else idx.push(a, b, base + M); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  const scBox = (B, w, h, d, x, y, z, col, rx, ry, rz, tag) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rz) g.rotateZ(rz); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry);
    g.translate(x, y, z); scAdd(B, g, col, tag);
  };
  const scCyl = (B, rt, rb, h, x, y, z, col, axis, seg, tag, open, t0, tl) => {
    const g = new THREE.CylinderGeometry(rt, rb, h, seg || 12, 1, !!open, t0 || 0, tl || Math.PI * 2);
    if (axis === 'x') g.rotateZ(Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2);
    g.translate(x, y, z); scAdd(B, g, col, tag);
  };
  // a decal quad facing +x, -x, -z, +z or up, mapped to an atlas cell [col, row, cols wide, rows high] of 8x4
  function scDecal(B, x, y, z, w, h, face, cell, tilt, lean) {
    const g = new THREE.PlaneGeometry(w, h);
    if (tilt) g.rotateX(tilt);
    if (face === 'up') g.rotateX(-Math.PI / 2); else if (face === '-z') g.rotateY(Math.PI); else if (face === '+x') g.rotateY(Math.PI / 2); else if (face === '-x') g.rotateY(-Math.PI / 2);
    if (lean) g.rotateZ(lean);
    g.translate(x, y, z);
    const uv = g.attributes.uv, [cx, cy, cw, ch] = cell;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (cx + uv.getX(i) * (cw || 1)) / 8, 1 - (cy + (1 - uv.getY(i)) * (ch || 1)) / 4);
    scAdd(B, g, [1, 1, 1]);
  }
  function scGeo(B, morph) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(B.uv, 2));
    g.setIndex(B.idx);
    if (morph) {
      g.morphAttributes.position = []; g.morphAttributes.normal = [];
      for (const fn of morph) {
        const P = B.p.slice(), N = B.n.slice();
        for (let i = 0; i < B.t.length; i++) if (B.t[i]) fn(B.t[i], P, N, i * 3);
        g.morphAttributes.position.push(new THREE.Float32BufferAttribute(P, 3));
        g.morphAttributes.normal.push(new THREE.Float32BufferAttribute(N, 3));
      }
    }
    g.computeBoundingSphere();
    return g;
  }
  const rodr = (x, y, z, a, c, s) => { const u = a[0], v = a[1], w = a[2], d = u * x + v * y + w * z; return [u * d * (1 - c) + x * c + (-w * y + v * z) * s, v * d * (1 - c) + y * c + (w * x - u * z) * s, w * d * (1 - c) + z * c + (-v * x + u * y) * s]; };
  // tags: 1 right door (+x), 2 left door (its mirror), 3 rear wing
  function scDoorFn(H, axis, ang) {
    const c = Math.cos(ang), s = Math.sin(ang), l = Math.hypot(...axis), a = axis.map(q => q / l);
    return (tag, P, N, k) => {
      if (tag !== 1 && tag !== 2) return;
      const m = tag === 2 ? -1 : 1, r = rodr(P[k] * m - H[0], P[k + 1] - H[1], P[k + 2] - H[2], a, c, s), q = rodr(N[k] * m, N[k + 1], N[k + 2], a, c, s);
      P[k] = (r[0] + H[0]) * m; P[k + 1] = r[1] + H[1]; P[k + 2] = r[2] + H[2]; N[k] = q[0] * m; N[k + 1] = q[1]; N[k + 2] = q[2];
    };
  }
  function scWingFn(yp, zp, ang, lift) {
    const c = Math.cos(ang), s = Math.sin(ang);
    return (tag, P, N, k) => {
      if (tag !== 3) return;
      const y = P[k + 1] - yp, z = P[k + 2] - zp, ny = N[k + 1], nz = N[k + 2];
      P[k + 1] = yp + y * c - z * s + lift; P[k + 2] = zp + y * s + z * c + lift * 0.15;
      N[k + 1] = ny * c - nz * s; N[k + 2] = ny * s + nz * c;
    };
  }
  // ---------- shared materials and textures ----------
  const SCM = {};
  function scFlakes() {
    const n = 64, d = new Uint8Array(n * n * 4), r = I.rng ? I.rng(77) : Math.random;
    for (let i = 0; i < n * n; i++) { d[i * 4] = 128 + (r() - 0.5) * 150; d[i * 4 + 1] = 128 + (r() - 0.5) * 150; d[i * 4 + 2] = 255; d[i * 4 + 3] = 255; }
    const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5);
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    return t;
  }
  function scAtlas() { // badges, race number, sponsor and plates: all invented
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512;
    const c = cv.getContext('2d'), S = 128, cell = (x, y) => [x * S + S / 2, y * S + S / 2];
    const font = (px, w) => { c.font = (w || 'bold') + ' ' + px + 'px Arial, Helvetica, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; };
    // (0,0) race number roundel
    let [x, y] = cell(0, 0); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 60, 0, 7); c.fill(); c.fillStyle = '#111'; font(80); c.fillText('27', x, y + 4);
    // (1..3,0) sponsor "JHOR" (storm) wordmark, 3 cells wide
    c.save(); c.translate(S * 2.5, S / 2); c.transform(1, 0, -0.25, 1, 0, 0); font(92, 'bold italic'); c.fillStyle = '#fff'; c.fillText('JHOR', -40, 4);
    c.fillStyle = '#f2c200'; c.fillRect(70, -34, 90, 14); c.fillRect(85, -8, 90, 14); c.fillRect(100, 18, 90, 14); c.restore();
    // (4,0) Padma: a gold lotus on a dark oval
    [x, y] = cell(4, 0); c.fillStyle = '#16181c'; c.beginPath(); c.ellipse(x, y, 58, 46, 0, 0, 7); c.fill(); c.strokeStyle = '#d8b25a'; c.lineWidth = 5; c.stroke();
    c.fillStyle = '#d8b25a'; for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) { c.save(); c.translate(x, y + 22); c.rotate(a); c.beginPath(); c.ellipse(0, -24, 9, 24, 0, 0, 7); c.fill(); c.restore(); }
    // (5,0) Karnaphuli: a split shield with a wave
    [x, y] = cell(5, 0); c.fillStyle = '#f2c200'; c.beginPath(); c.moveTo(x - 44, y - 50); c.lineTo(x + 44, y - 50); c.lineTo(x + 44, y + 5); c.quadraticCurveTo(x + 40, y + 40, x, y + 58); c.quadraticCurveTo(x - 40, y + 40, x - 44, y + 5); c.closePath(); c.fill();
    c.strokeStyle = '#111'; c.lineWidth = 8; c.beginPath(); c.moveTo(x - 38, y + 8); c.bezierCurveTo(x - 15, y - 25, x + 10, y + 35, x + 38, y - 5); c.stroke(); font(30); c.fillStyle = '#111'; c.fillText('K', x, y - 28);
    // (6,0) Sundarban: a shield with tiger stripes
    [x, y] = cell(6, 0); c.fillStyle = '#d9861c'; c.beginPath(); c.moveTo(x - 46, y - 52); c.lineTo(x + 46, y - 52); c.lineTo(x + 40, y + 20); c.lineTo(x, y + 58); c.lineTo(x - 40, y + 20); c.closePath(); c.fill();
    c.fillStyle = '#121212'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x - 46, y - 40 + i * 24); c.lineTo(x + 4, y - 30 + i * 24); c.lineTo(x - 40, y - 26 + i * 24); c.fill(); c.beginPath(); c.moveTo(x + 46, y - 40 + i * 24); c.lineTo(x - 4, y - 30 + i * 24); c.lineTo(x + 40, y - 26 + i * 24); c.fill(); }
    c.strokeStyle = '#e8e8e8'; c.lineWidth = 5; c.stroke();
    // (7,0) Meghna: a chrome oval with a river wave
    [x, y] = cell(7, 0); c.fillStyle = '#c9ced4'; c.beginPath(); c.ellipse(x, y, 60, 40, 0, 0, 7); c.fill(); c.fillStyle = '#20283a'; c.beginPath(); c.ellipse(x, y, 50, 31, 0, 0, 7); c.fill();
    c.strokeStyle = '#e4e8ee'; c.lineWidth = 7; c.beginPath(); c.moveTo(x - 42, y + 8); c.bezierCurveTo(x - 20, y - 22, x - 4, y + 26, x + 16, y - 4); c.bezierCurveTo(x + 26, y - 16, x + 36, y - 10, x + 44, y - 2); c.stroke();
    // row 1: wordmarks, 4 cells wide each
    const word = (t, cx, cy, col, px) => { font(px || 70); c.fillStyle = col; c.fillText(t, cx, cy); };
    word('P A D M A', S * 2, S * 1.5, '#e6e6e6'); word('S U N D A R B A N', S * 6, S * 1.5, '#e6e6e6', 58);
    word('M E G H N A', S * 2, S * 2.5, '#e6e6e6'); word('K A R N A P H U L I', S * 6, S * 2.5, '#ffffff', 56);
    // row 3: plates (two cells wide)
    for (let i = 0; i < 4; i++) {
      const px = i * S * 2, py = S * 3;
      c.fillStyle = '#f4f4f0'; c.fillRect(px + 8, py + 30, S * 2 - 16, S - 60); c.strokeStyle = '#222'; c.lineWidth = 4; c.strokeRect(px + 10, py + 32, S * 2 - 20, S - 64);
      font(44); c.fillStyle = '#1a1a1a'; c.fillText(['PDM 0001', 'KRN 27', 'SBN 4X4', 'MGN 777'][i], px + S, py + S / 2 + 2);
    }
    const t = new THREE.CanvasTexture(cv);
    if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; else t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    return t;
  }
  function scMats(gfx) {
    const k = gfx >= 1 ? 'hi' : 'lo';
    if (SCM[k]) return SCM[k];
    const hi = k === 'hi', flakes = hi ? scFlakes() : null;
    const paint = (metal, rough) => hi
      ? new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: metal, roughness: rough, clearcoat: 1, clearcoatRoughness: 0.04, normalMap: flakes, normalScale: new THREE.Vector2(0.08, 0.08), envMapIntensity: 1.3 })
      : new THREE.MeshStandardMaterial({ vertexColors: true, metalness: metal * 0.6, roughness: rough * 0.8 });
    const M = SCM[k] = {
      metallic: paint(0.6, 0.34), solid: paint(0.1, 0.32),
      glass: hi ? new THREE.MeshPhysicalMaterial({ color: 0x080b0e, metalness: 0.3, roughness: 0.06, transparent: true, opacity: 0.8, envMapIntensity: 0.9 })
        : new THREE.MeshStandardMaterial({ color: 0x141b22, metalness: 0.3, roughness: 0.1, transparent: true, opacity: 0.72 }),
      lights: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
      decal: new THREE.MeshStandardMaterial({ map: scAtlas(), transparent: true, alphaTest: 0.08, roughness: 0.35, metalness: 0.1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      art: new THREE.MeshStandardMaterial({ map: scArt(), transparent: true, alphaTest: 0.08, roughness: 0.55, metalness: 0, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      rider: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 }),
      tyre: new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.88, metalness: 0, side: THREE.DoubleSide }),
      rim: hi ? new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 0.95, roughness: 0.18, clearcoat: 0.6, envMapIntensity: 1.6 }) : new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.8, roughness: 0.3 }),
    };
    return M;
  }
  // ---------- wheels: one tyre and one rim geometry per style, drawn as 4 instances ----------
  const scWheelCache = {};
  function scWheel(r, wd, style, gfx) {
    const key = [r, wd, JSON.stringify(style), gfx >= 1 ? 1 : 0].join(':');
    if (scWheelCache[key]) return scWheelCache[key];
    const seg = gfx >= 1 ? 30 : 12, ri = r * (style.ri || 0.7), h = wd / 2, cr = Math.min(0.04, h * 0.5), dr = Math.min(0.035, (r - ri) * 0.4);
    const prof = [[ri, -h * 0.92], [r - dr, -h], [r, -h + cr], [r + 0.004, 0], [r, h - cr], [r - dr, h], [ri, h * 0.92]].map(([a, b]) => new THREE.Vector2(a, b));
    const tg = new THREE.LatheGeometry(prof, seg); tg.rotateZ(-Math.PI / 2);
    const B = scB(), RIM = { chrome: [0.9, 0.9, 0.92], black: [0.05, 0.05, 0.06], gun: [0.28, 0.29, 0.31], gold: [0.75, 0.55, 0.2] }[style.rim] || [0.8, 0.8, 0.8];
    const DARK = [0.06, 0.06, 0.07], DISC = [0.45, 0.45, 0.46];
    scCyl(B, ri, ri, wd * 0.86, 0, 0, 0, style.deep ? RIM : DARK, 'x', seg, 0, true); // barrel
    if (style.deep) scCyl(B, ri, ri * 0.8, wd * 0.6, 0, 0, 0, RIM, 'x', seg, 0, true);
    if (!(style.thick < 0.01)) scCyl(B, ri * 0.8, ri * 0.8, 0.025, -h * 0.25, 0, 0, DISC, 'x', seg); // brake disc (not on spoked wheels)
    scCyl(B, ri * 0.98, ri * 0.98, 0.03, h * 0.62, 0, 0, RIM, 'x', seg, 0, true); // lip
    scCyl(B, ri * 0.22, ri * 0.26, 0.08, h * 0.55, 0, 0, RIM, 'x', gfx >= 1 ? 12 : 6); // hub
    scCyl(B, ri * 0.12, ri * 0.12, 0.02, h * 0.6 + 0.04, 0, 0, style.cap || [0.1, 0.1, 0.1], 'x', 10); // centre cap
    const n = gfx >= 1 ? style.spokes : Math.min(5, style.spokes), twin = style.twin && gfx >= 1;
    for (let i = 0; i < n; i++) for (const o of twin ? [-0.09, 0.09] : [0]) {
      const a = (i / n) * Math.PI * 2 + o, len = ri * 0.78, mid = ri * 0.22 + len / 2;
      scBox(B, 0.03, len, style.thick || 0.05, h * 0.58 - 0.02, Math.cos(a) * mid, Math.sin(a) * mid, RIM, a);
    }
    const rg = scGeo(B);
    return (scWheelCache[key] = { tyre: tg, rim: rg });
  }
  const scTmpM = new THREE.Matrix4();
  function scSyncWheels(fx) {
    const r = fx.renderer || (VG.Game && VG.Game.renderer), f = r && r.info ? r.info.render.frame : -1;
    if (f === fx.frame && f >= 0) return; fx.frame = f;
    const ws = fx.v.wheels;
    for (let i = 0; i < ws.length; i++) {
      ws[i].pivot.updateMatrix(); ws[i].mesh.updateMatrix();
      scTmpM.multiplyMatrices(ws[i].pivot.matrix, ws[i].mesh.matrix);
      fx.tyre.setMatrixAt(i, scTmpM); fx.rim.setMatrixAt(i, scTmpM);
    }
    fx.tyre.instanceMatrix.needsUpdate = true; fx.rim.instanceMatrix.needsUpdate = true;
  }

  // ---------- the four designs ----------
  const SC_PAL = {
    hypercar: [[0x123a8c, 0x0d0f14], [0xd8561a, 0x141414], [0xe9e6df, 0x1d3f7a], [0x0f5a3c, 0x0c0d0f], [0x8f9aa6, 0x182742], [0x6b0f1a, 0x101010]],
    racecar: [[0xc8141c, 0xf2f2f0], [0xc8141c, 0xf2c200], [0xf2c200, 0x111111], [0x0f3f8f, 0xf2f2f0]],
    offroader: [[0x0a0a0c], [0x0a0a0c], [0x1c2a22], [0xb39a6c], [0xe6e6e2], [0x3f444b]],
    luxsuv: [[0xd9d6cf], [0xd9d6cf], [0x0c0c0e], [0x8e949c], [0x2a3442], [0x5a2430]],
  };
  const SC_CFG = {
    hypercar: { mat: 'metallic', wheel: { r: 0.36, wd: 0.33, style: { rim: 'gun', spokes: 10, twin: true, cap: [0.75, 0.6, 0.3] } }, wx: 0.88, wz: [-1.42, 1.36], caliper: 0x2a6cd8 },
    racecar: { mat: 'solid', wheel: { r: 0.35, wd: 0.34, style: { rim: 'gold', spokes: 6, thick: 0.07, cap: [0.9, 0.1, 0.1] } }, wx: 0.87, wz: [-1.38, 1.32], caliper: 0xf2c200 },
    offroader: { mat: 'solid', wheel: { r: 0.44, wd: 0.32, style: { rim: 'black', spokes: 6, thick: 0.08, cap: [0.75, 0.75, 0.78] } }, wx: 0.86, wz: [-1.45, 1.45], caliper: 0x222222 },
    luxsuv: { mat: 'metallic', wheel: { r: 0.42, wd: 0.3, style: { rim: 'chrome', spokes: 10, twin: true, cap: [0.15, 0.2, 0.32] } }, wx: 0.88, wz: [-1.56, 1.5], caliper: 0x8a1a1a },
  };
  function scDesign(kind, seed, gfx) {
    const hi = gfx >= 1, cfg = SC_CFG[kind], pal = SC_PAL[kind][seed % SC_PAL[kind].length];
    const B = scB(), G = scB(), L = scB(), D = scB();
    const RINGS = hi ? 56 : 22, SEG = hi ? 36 : 16, rs = (n) => Math.max(3, Math.round(n * (hi ? 1 : 0.45)));
    const main = c3(pal[0]), second = c3(pal[1] != null ? pal[1] : pal[0]);
    const K = c3(0x0b0b0c), DK = c3(0x1a1b1e), CH = c3(0xc9ccd0), WELL = c3(0x060606);
    const WH = [1, 1, 1], WARM = [1, 0.93, 0.8], RED = [1, 0.05, 0.04], DRED = [0.35, 0.01, 0.01], AMB = [1, 0.45, 0.05];
    const wr = cfg.wheel.r, arch = { x: cfg.wx - cfg.wheel.wd / 2 - 0.04, list: cfg.wz.map(z => [z, wr, wr + 0.07]) };
    const mirror = (fn) => { for (const s of [-1, 1]) fn(s); };
    let morph = null;
    // calipers sit on the body (they do not spin)
    for (const z of cfg.wz) mirror(s => scBox(B, 0.09, 0.2, 0.24, s * (cfg.wx - 0.03), wr + wr * 0.38, z - wr * 0.25, c3(cfg.caliper), -0.6));
    // interior: seats, dash, steering wheel (right-hand drive)
    const interior = (y, z, seat, wide, bh) => { // seats, dash and steering wheel (right-hand drive) standing on the cabin floor y
      mirror(s => { scBox(B, 0.48, 0.1, 0.5, s * wide, y + 0.05, z, seat); scBox(B, 0.46, bh, 0.12, s * wide, y + bh / 2 + 0.05, z + 0.28, seat, -0.18); if (bh > 0.3) scBox(B, 0.26, 0.12, 0.1, s * wide, y + bh + 0.1, z + 0.33, seat, -0.18); });
      scBox(B, 1.4, 0.16, 0.3, 0, y + 0.1, z - 0.8, DK);
      const sw = new THREE.TorusGeometry(0.16, 0.025, 6, hi ? 16 : 8); sw.rotateX(-0.5); sw.translate(wide, y + 0.2, z - 0.5); scAdd(B, sw, K);
    };
    const tub = (keys, fn, ymin) => (x, y, z, well) => (!well && y > ymin && z > keys[0][0] + 0.12 && z < keys[keys.length - 1][0] - 0.1 && Math.abs(x) < scKeyAt(keys, z, 1) * 0.9) ? K : fn(x, y, z, well);
    if (kind === 'hypercar' || kind === 'racecar') {
      const hyper = kind === 'hypercar';
      const body = hyper ? [
        [-2.32, 0.62, 0.30, 0.50, 2.4, 0.8], [-2.14, 0.92, 0.19, 0.64, 3.0, 0.86], [-1.85, 1.00, 0.16, 0.80, 3.4, 0.82], [-1.42, 1.02, 0.15, 0.89, 3.6, 0.8],
        [-0.95, 0.99, 0.15, 0.84, 3.6, 0.78], [-0.30, 0.95, 0.15, 0.85, 3.6, 0.76], [0.40, 1.00, 0.15, 0.92, 3.6, 0.78], [1.36, 1.03, 0.16, 0.99, 3.6, 0.8],
        [1.95, 1.00, 0.21, 0.97, 3.2, 0.84], [2.30, 0.92, 0.30, 0.91, 2.6, 0.86]]
        : [[-2.34, 0.64, 0.22, 0.44, 2.6, 0.85], [-2.15, 0.96, 0.14, 0.56, 3.2, 0.9], [-1.75, 1.00, 0.13, 0.78, 4, 0.82], [-1.38, 1.00, 0.13, 0.87, 4, 0.8],
          [-0.90, 0.95, 0.13, 0.78, 4, 0.78], [-0.20, 0.90, 0.13, 0.80, 4, 0.78], [0.50, 0.98, 0.13, 0.86, 4, 0.8], [1.32, 1.00, 0.15, 0.92, 4, 0.82],
          [1.95, 0.98, 0.20, 0.88, 3.4, 0.86], [2.32, 0.92, 0.26, 0.84, 2.8, 0.9]];
      const cab = hyper ? [[-1.32, 0.40, 0.70, 0.80, 2.2, 0.6], [-0.90, 0.62, 0.70, 1.05, 2.4, 0.62], [-0.30, 0.72, 0.70, 1.17, 2.5, 0.62], [0.40, 0.74, 0.70, 1.15, 2.5, 0.64], [1.10, 0.62, 0.70, 0.99, 2.4, 0.66], [1.72, 0.40, 0.70, 0.92, 2.2, 0.7]]
        : [[-1.30, 0.36, 0.62, 0.74, 2.2, 0.6], [-0.85, 0.58, 0.62, 1.02, 2.4, 0.62], [-0.25, 0.66, 0.62, 1.15, 2.5, 0.62], [0.45, 0.66, 0.62, 1.12, 2.5, 0.64], [1.05, 0.55, 0.62, 0.96, 2.4, 0.66], [1.62, 0.30, 0.62, 0.88, 2.2, 0.7]];
      const DZ = [-0.62, 0.42]; // door opening (Padma)
      // paint: two-tone split rising to the rear (Padma) / race livery with a centre stripe (Karnaphuli)
      const paint = hyper
        ? (x, y, z, well) => well ? WELL : (Math.abs(x) > 0.84 && z > 0.5 && z < 1.15 && y > 0.34 && y < 0.7) ? K : y > 0.6 + 0.09 * (z + 2.3) / 4.6 + 0.05 * Math.cos(z * 1.4) ? second : main
        : (x, y, z, well) => well ? WELL : y < 0.3 ? K : (Math.abs(x) < 0.17 && Math.abs(x) > 0.07 && y > 0.5) ? second : (Math.abs(x) > 0.8 && y < 0.42) ? second : main;
      const bodyPaint = hyper ? (x, y, z, well) => (Math.abs(x) > 0.82 && z > DZ[0] && z < DZ[1] && y > 0.3 && y < 0.82 && !well) ? K : paint(x, y, z, well) : paint;
      scAdd(B, scLoft(body, { rings: RINGS, seg: SEG, caps: true, arch, color: tub(cab, bodyPaint, 0.7) }));
      const roofCol = (x, y, z) => hyper ? second : (Math.abs(x) < 0.17 && Math.abs(x) > 0.07) ? second : main;
      const cz0 = cab[0][0], cz1 = cab[cab.length - 1][0], WZ = hyper ? -0.62 : -0.7, sideArc = (s) => s > 0 ? [-0.6, 0.22] : [Math.PI - 0.22, Math.PI + 0.6];
      const winArc = (s) => s > 0 ? [0.22, 0.92] : [Math.PI - 0.92, Math.PI - 0.22];
      // windscreen, roof, rear deck glass
      scAdd(G, scLoft(cab, { z0: cz0, z1: WZ, rings: rs(10), seg: rs(18), arc: [0.22, Math.PI - 0.22], color: () => WH }));
      scAdd(B, scLoft(cab, { z0: WZ, z1: cz1, rings: rs(20), seg: rs(12), arc: [0.92, Math.PI - 0.92], dy: 0.004, color: roofCol }));
      mirror(s => {
        const tag = hyper ? (s > 0 ? 1 : 2) : 0;
        // fixed front quarter + rear quarter, door window and sill
        for (const [a, b, t] of [[cz0, WZ, 0], [WZ, DZ[1], tag], [DZ[1], cz1, 0]]) {
          if (b - a < 0.05) continue;
          const rr = rs(Math.max(3, Math.round((b - a) * 10)));
          scAdd(G, scLoft(cab, { z0: a, z1: b, rings: rr, seg: rs(8), arc: winArc(s), color: () => WH }), null, t);
          scAdd(B, scLoft(cab, { z0: a, z1: b, rings: rr, seg: rs(6), arc: sideArc(s), sx: 1.004, color: roofCol }), null, t);
        }
        if (hyper) { // the outer door skin (a copy of the body side, standing just proud of it)
          scAdd(B, scLoft(body, { z0: DZ[0], z1: DZ[1], rings: rs(12), seg: rs(10), arc: s > 0 ? [-0.75, 0.62] : [Math.PI - 0.62, Math.PI + 0.75], sx: 1.012, color: paint }), null, tag);
          scAdd(B, scLoft(body, { z0: DZ[0] + 0.04, z1: DZ[1] - 0.04, rings: rs(6), seg: rs(6), arc: s > 0 ? [-0.6, 0.55] : [Math.PI - 0.55, Math.PI + 0.6], sx: 0.94, color: () => c3(0x2a2420) }), null, tag);
        }
        // mirrors on stalks
        const mx = scSide(body, 0.7, -0.8);
        scBox(B, 0.16, 0.04, 0.05, s * (mx + 0.04), 0.86, -0.8, K, 0, 0, s * 0.5);
        scBox(B, 0.2, 0.11, 0.13, s * (mx + 0.14), 0.92, -0.82, hyper ? second : main, 0, s * 0.25);
        // headlights: two slim LED blades per side on the nose, an amber marker; tails on the rear face
        const hz = hyper ? -2.06 : -2.1;
        scBox(L, 0.36, 0.024, 0.05, s * 0.6, scTop(body, 0.6, hz) + 0.005, hz, WH, 0.35, s * -0.3);
        scBox(L, 0.28, 0.018, 0.05, s * 0.64, scTop(body, 0.64, hz + 0.08) - 0.03, hz - 0.02, WARM, 0.35, s * -0.3);
        scBox(L, 0.06, 0.02, 0.08, s * (scSide(body, 0.42, -1.95) + 0.005), 0.42, -1.95, AMB);
        scBox(L, 0.03, 0.2, 0.03, s * 0.72, hyper ? 0.62 : 0.58, body[body.length - 1][0] + 0.01, RED);
        // sills, diffuser strakes
        scBox(B, 0.06, 0.07, 1.7, s * (scSide(body, 0.24, -0.1) + 0.01), 0.24, -0.1, K);
        scBox(B, 0.03, 0.2, 0.26, s * 0.3, 0.24, 2.18, K);
        scBox(B, 0.03, 0.2, 0.26, s * 0.6, 0.24, 2.16, K);
        // exhausts
        scCyl(B, 0.065, 0.065, 0.14, s * (hyper ? 0.14 : 0.42), hyper ? 0.4 : 0.32, 2.28, CH, 'z', hi ? 14 : 8);
        scCyl(B, 0.05, 0.05, 0.02, s * (hyper ? 0.14 : 0.42), hyper ? 0.4 : 0.32, 2.355, K, 'z', hi ? 14 : 8);
        // racing: number roundel and sponsor on the doors; Padma: wordmark low on the front wing
        const sd = (y, z) => [s * (scSide(body, y, z) + 0.012), s * Math.atan2(scSide(body, y - 0.08, z) - scSide(body, y + 0.08, z), 0.16)];
        if (!hyper) { let [x, ln] = sd(0.45, -0.3); scDecal(D, x, 0.45, -0.3, 0.36, 0.36, s > 0 ? '+x' : '-x', [0, 0], 0, ln); [x, ln] = sd(0.36, 0.75); scDecal(D, x, 0.36, 0.75, 0.75, 0.25, s > 0 ? '+x' : '-x', [1, 0, 3, 1], 0, ln); }
        else { const [x, ln] = sd(0.36, -1.0); scDecal(D, x, 0.36, -1.0, 0.5, 0.06, s > 0 ? '+x' : '-x', [0, 1, 4, 1], 0, ln); }
      });
      const zr = body[body.length - 1][0] + 0.012, zf = body[0][0];
      scBox(L, 1.3, 0.03, 0.03, 0, hyper ? 0.78 : 0.72, zr, RED); // full-width tail strip
      scBox(L, 1.36, 0.05, 0.02, 0, hyper ? 0.73 : 0.67, zr - 0.005, DRED);
      scBox(B, 1.0, 0.14, 0.1, 0, hyper ? 0.36 : 0.3, zf + 0.0, K); // low intake
      scBox(B, 1.8, 0.03, 0.3, 0, 0.13, -2.12, K); // splitter
      scBox(B, 1.5, 0.14, 0.3, 0, 0.26, 2.15, K); // diffuser
      interior(0.74, 0.05, hyper ? c3(0x7a5a3a) : c3(0x8a1010), 0.3, 0.22);
      if (hyper) {
        scDecal(D, 0, 0.42, zf - 0.012, 0.2, 0.15, '-z', [4, 0]);
        scDecal(D, 0, 0.55, zr + 0.004, 0.44, 0.11, '+z', [0, 3, 2, 1]);
        // active rear wing: flush in the deck, rises with speed (and its struts appear)
        scBox(B, 1.72, 0.045, 0.34, 0, 0.985, 1.98, second, 0, 0, 0, 3);
        mirror(s => { scBox(B, 0.03, 0.12, 0.36, s * 0.86, 0.97, 1.98, second, 0, 0, 0, 3); scBox(B, 0.05, 0.34, 0.1, s * 0.4, 0.8, 2.0, K, 0, 0, 0, 3); });
        morph = [
          scDoorFn([0.9, 0.72, DZ[0]], [1, -0.3, 0.4], -0.58), scDoorFn([0.9, 0.72, DZ[0]], [1, -0.3, 0.4], -1.16), scDoorFn([0.9, 0.72, DZ[0]], [1, -0.3, 0.4], -1.72),
          scWingFn(0.985, 1.98, -0.22, 0.3),
        ];
      } else {
        scDecal(D, 0, scTop(body, 0, -1.75) + 0.012, -1.75, 0.45, 0.45, 'up', [0, 0]);
        scDecal(D, 0, 0.33, zf - 0.012, 0.16, 0.18, '-z', [5, 0]);
        scDecal(D, 0, 0.5, zr + 0.004, 0.44, 0.11, '+z', [2, 3, 2, 1]);
        // a big fixed wing on swan-neck struts, with end plates
        scBox(B, 1.86, 0.05, 0.36, 0, 1.22, 2.05, K, 0.12);
        scBox(B, 1.86, 0.03, 0.16, 0, 1.29, 2.18, K, 0.45);
        mirror(s => { scBox(B, 0.03, 0.28, 0.5, s * 0.93, 1.2, 2.08, main); scBox(B, 0.05, 0.34, 0.06, s * 0.35, 1.05, 2.02, K, -0.4); });
        scDecal(D, 0, 1.252, 2.05, 1.0, 0.25, 'up', [1, 0, 3, 1]);
        // tow hook, roof intake
        scBox(B, 0.3, 0.14, 0.5, 0, 1.15, 0.6, K);
        scBox(B, 0.05, 0.12, 0.08, 0.5, 0.26, -2.28, c3(0xf2c200));
      }
    } else {
      const suv = kind === 'luxsuv';
      const body = suv
        ? [[-2.56, 0.86, 0.44, 1.02, 4, 0.92], [-2.36, 0.99, 0.40, 1.16, 4.5, 0.92], [-1.6, 1.01, 0.38, 1.24, 5, 0.92], [0.5, 1.01, 0.38, 1.24, 5, 0.92], [2.2, 1.00, 0.40, 1.22, 5, 0.93], [2.55, 0.92, 0.46, 1.16, 4.5, 0.94]]
        : [[-2.40, 0.92, 0.48, 1.08, 6, 0.98], [-2.26, 0.98, 0.45, 1.22, 7, 0.97], [-1.0, 0.99, 0.45, 1.26, 7, 0.97], [1.0, 0.99, 0.45, 1.26, 7, 0.97], [2.24, 0.98, 0.45, 1.24, 7, 0.97], [2.38, 0.92, 0.50, 1.18, 6, 0.98]];
      const cab = suv
        ? [[-1.25, 0.86, 1.12, 1.26, 6, 0.86], [-0.55, 0.92, 1.12, 1.86, 6, 0.86], [1.9, 0.92, 1.12, 1.88, 6, 0.87], [2.46, 0.86, 1.12, 1.72, 6, 0.88]]
        : [[-0.98, 0.90, 1.18, 1.84, 9, 0.93], [-0.72, 0.92, 1.18, 1.98, 9, 0.94], [2.2, 0.93, 1.18, 1.98, 9, 0.95], [2.36, 0.92, 1.18, 1.96, 9, 0.95]];
      const paint = (x, y, z, well) => well ? WELL : y < (suv ? 0.5 : 0.56) ? (suv ? main : K) : main;
      scAdd(B, scLoft(body, { rings: RINGS, seg: SEG, caps: true, arch, color: tub(cab, paint, 1.1) }));
      scAdd(G, scLoft(cab, { rings: rs(18), seg: rs(24), caps: true, color: () => WH }));
      const z0 = cab[1][0] + 0.04, z1 = cab[cab.length - 1][0];
      scAdd(B, scLoft(cab, { z0, z1, rings: rs(18), seg: rs(12), arc: [1.15, Math.PI - 1.15], dy: 0.012, sx: 1.003, color: () => main })); // roof
      // pillars: A along the windscreen corners, then B, C, D
      mirror(s => {
        const pc = suv ? K : main;
        scAdd(B, scLoft(cab, { z0: cab[0][0], z1: z0, rings: rs(8), seg: 2, arc: s > 0 ? [0.86, 1.15] : [Math.PI - 1.15, Math.PI - 0.86], sx: 1.01, dy: 0.006, color: () => main }));
        for (const pz of suv ? [0.45, 1.5] : [0.4, 1.45]) scBox(B, 0.04, 0.68, suv ? 0.12 : 0.16, s * (scSide(cab, 1.55, pz) + 0.012), suv ? 1.52 : 1.6, pz, pc);
        scBox(B, 0.05, suv ? 0.56 : 0.74, 0.22, s * (scSide(cab, 1.45, z1 - 0.14) + 0.012), suv ? 1.45 : 1.58, z1 - 0.14, main, suv ? 0.25 : 0);
        // mirrors, handles, steps
        const mz = suv ? -0.95 : -0.62, mx = scSide(body, 1.15, mz);
        scBox(B, 0.14, 0.05, 0.08, s * (mx + 0.05), 1.3, mz, K);
        scBox(B, 0.22, 0.15, 0.2, s * (mx + 0.18), 1.36, mz - 0.03, suv ? main : K);
        for (const hz of [-0.25, 0.95]) scBox(B, 0.03, 0.035, 0.18, s * (scSide(body, 1.1, hz) + 0.012), 1.1, hz, CH);
        scBox(B, 0.24, 0.05, suv ? 2.3 : 2.1, s * (scSide(body, 0.5, 0) + 0.06), suv ? 0.4 : 0.42, 0, suv ? CH : K);
        if (!suv) for (const z of cfg.wz) scCyl(B, wr + 0.15, wr + 0.15, 0.24, s * 1.0, wr, z, K, 'x', hi ? 18 : 8, 0, true, 0.12, Math.PI - 0.24); // flares
        // lights
        if (suv) {
          scBox(L, 0.36, 0.07, 0.05, s * 0.6, 0.98, -2.585, WH);
          scBox(L, 0.38, 0.018, 0.05, s * 0.6, 0.9, -2.585, WARM);
          scBox(L, 0.05, 0.2, 0.04, s * 0.78, 0.98, 2.575, RED);
          scBox(L, 0.36, 0.05, 0.04, s * 0.56, 1.06, 2.575, RED);
        } else {
          scCyl(B, 0.15, 0.15, 0.08, s * 0.72, 0.96, -2.38, CH, 'z', hi ? 20 : 10);
          const ring = new THREE.TorusGeometry(0.11, 0.014, 6, hi ? 24 : 10); ring.translate(s * 0.72, 0.96, -2.43); scAdd(L, ring, WH);
          scCyl(L, 0.075, 0.075, 0.02, s * 0.72, 0.96, -2.425, WARM, 'z', hi ? 16 : 8);
          scBox(L, 0.12, 0.05, 0.03, s * 0.8, 0.76, -2.42, AMB);
          scBox(L, 0.12, 0.3, 0.04, s * 0.84, 1.0, 2.4, RED);
          scBox(L, 0.1, 0.06, 0.04, s * 0.84, 0.8, 2.4, AMB);
        }
        scCyl(B, 0.05, 0.05, 0.18, s * (suv ? 0.5 : 0.7), suv ? 0.42 : 0.44, suv ? 2.5 : 2.3, CH, 'z', hi ? 12 : 6);
      });
      if (suv) {
        // a tall chrome grille with fine bars, a chrome lower lip, roof rails
        scBox(B, 1.2, 0.52, 0.06, 0, 0.84, -2.55, CH);
        scBox(B, 1.08, 0.42, 0.05, 0, 0.84, -2.565, K);
        for (let i = 0; i < 6; i++) scBox(B, 1.06, 0.022, 0.03, 0, 0.66 + i * 0.07, -2.59, CH);
        scBox(B, 1.7, 0.05, 0.08, 0, 0.5, -2.56, CH);
        scBox(B, 1.0, 0.04, 0.04, 0, 1.0, 2.57, CH);
        scDecal(D, 0, 0.86, -2.62, 0.2, 0.13, '-z', [7, 0]);
        scDecal(D, 0, 0.9, 2.575, 0.6, 0.08, '+z', [0, 2, 4, 1]);
        scDecal(D, 0, 0.66, 2.575, 0.42, 0.1, '+z', [6, 3, 2, 1]);
        scDecal(D, 0, 0.5, -2.62, 0.42, 0.1, '-z', [6, 3, 2, 1]);
        mirror(s => { scBox(B, 0.05, 0.05, 2.5, s * 0.62, 1.95, 0.6, CH); for (const z of [-0.4, 0.6, 1.6]) scBox(B, 0.06, 0.08, 0.08, s * 0.62, 1.9, z, K); });
        interior(1.18, 0.0, c3(0x8a6240), 0.4, 0.5);
      } else {
        // upright face: dark grille with chrome slats, bumper and skid plate; spare wheel on the tail
        scBox(B, 1.12, 0.38, 0.05, 0, 0.92, -2.41, K);
        for (let i = 0; i < 4; i++) scBox(B, 1.08, 0.04, 0.03, 0, 0.79 + i * 0.09, -2.44, CH);
        scBox(B, 1.96, 0.24, 0.24, 0, 0.55, -2.44, K);
        scBox(B, 0.9, 0.04, 0.4, 0, 0.42, -2.3, CH, -0.4);
        scBox(B, 1.96, 0.22, 0.2, 0, 0.55, 2.42, K);
        scCyl(B, 0.4, 0.4, 0.26, 0, 1.0, 2.55, K, 'z', hi ? 24 : 10);
        scCyl(B, 0.32, 0.32, 0.04, 0, 1.0, 2.69, main, 'z', hi ? 24 : 10);
        scDecal(D, 0, 0.98, -2.47, 0.16, 0.17, '-z', [6, 0]);
        scDecal(D, 0, 1.0, 2.715, 0.32, 0.34, '+z', [6, 0]);
        scDecal(D, 0, 1.17, -2.38, 0.9, 0.11, '-z', [4, 1, 4, 1], -1.2);
        scDecal(D, 0, 0.55, -2.565, 0.42, 0.1, '-z', [4, 3, 2, 1]);
        scDecal(D, 0, 0.55, 2.525, 0.42, 0.1, '+z', [4, 3, 2, 1]);
        scBox(L, 1.0, 0.05, 0.06, 0, 2.02, -0.6, WH); // roof light bar
        scBox(B, 1.1, 0.08, 0.12, 0, 2.02, -0.6, K);
        interior(1.24, 0.2, c3(0x2a2420), 0.4, 0.5);
      }
    }
    // a front and rear plate for the sports cars sit in their decals above; wheels
    const wheels = [];
    for (const [i, z] of cfg.wz.entries()) mirror(s => wheels.push({ x: s * cfg.wx, y: wr, z, r: wr, front: i === 0, left: s < 0 }));
    return { body: scGeo(B, morph), glass: scGeo(G, morph), lights: scGeo(L), decal: scGeo(D), wheels, mat: cfg.mat, morph: !!morph };
  }
  // ======================================================================================================
  // street craft: cycle rickshaw (with its painted art), CNG auto-rickshaw, van rickshaw and road bicycle.
  // Same pipeline as the supercars; the rider (puller, driver or cyclist) is one mesh whose pedalling legs are
  // four morph targets (crank at 0, 90, 180 and 270 degrees, solved with two-bone IK).
  // ======================================================================================================
  const _up = new THREE.Vector3(0, 1, 0), _dv = new THREE.Vector3(), _q = new THREE.Quaternion();
  function lcSeg(B, a, b, r, col, seg, rb) { // a tube from point a to point b
    _dv.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = _dv.length() || 0.001, g = new THREE.CylinderGeometry(rb != null ? rb : r, r, len, seg || 6, 1);
    _q.setFromUnitVectors(_up, _dv.normalize()); g.applyQuaternion(_q);
    g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); scAdd(B, g, col);
  }
  const lcBall = (B, r, x, y, z, col, sx, sy, sz, seg) => { const g = new THREE.SphereGeometry(r, seg || 10, Math.max(4, Math.round((seg || 10) * 0.7))); g.scale(sx || 1, sy || 1, sz || 1); g.translate(x, y, z); scAdd(B, g, col); };
  function scArt() { // rickshaw art and street signs: invented, painted procedurally
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512;
    const c = cv.getContext('2d'), S = 128, R = I.rng ? I.rng(1971) : Math.random;
    const flower = (x, y, r, petal, mid) => { c.fillStyle = petal; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; c.beginPath(); c.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.45, r * 0.28, a, 0, 7); c.fill(); } c.fillStyle = mid; c.beginPath(); c.arc(x, y, r * 0.3, 0, 7); c.fill(); };
    const zig = (x0, y0, w, h, a, b) => { c.fillStyle = a; c.fillRect(x0, y0, w, h); c.fillStyle = b; c.beginPath(); for (let x = x0; x < x0 + w; x += h * 2) { c.moveTo(x, y0 + h); c.lineTo(x + h, y0); c.lineTo(x + h * 2, y0 + h); } c.fill(); };
    // back panel (cells 0..3 x 0..1): a peacock by a river at sunset, framed in flowers
    let g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#f5a23c'); g.addColorStop(0.55, '#f7d77a'); g.addColorStop(0.56, '#2f8fb8'); g.addColorStop(1, '#1d5e86');
    c.fillStyle = g; c.fillRect(0, 0, 512, 256);
    c.fillStyle = '#e8492a'; c.beginPath(); c.arc(380, 110, 34, 0, 7); c.fill();
    c.fillStyle = '#3a2a1a'; c.beginPath(); c.moveTo(250, 170); c.lineTo(350, 170); c.lineTo(330, 188); c.lineTo(268, 188); c.closePath(); c.fill(); c.fillRect(298, 120, 4, 52); c.fillStyle = '#f1ece0'; c.beginPath(); c.moveTo(302, 122); c.lineTo(340, 165); c.lineTo(302, 165); c.fill();
    for (let i = 0; i < 9; i++) { const a = -Math.PI * 0.95 + i * 0.12 * Math.PI; c.strokeStyle = '#1f7a4a'; c.lineWidth = 6; c.beginPath(); c.moveTo(150, 190); c.lineTo(150 + Math.cos(a) * 110, 190 + Math.sin(a) * 110); c.stroke();
      c.fillStyle = '#1aa3a0'; c.beginPath(); c.ellipse(150 + Math.cos(a) * 110, 190 + Math.sin(a) * 110, 15, 11, a, 0, 7); c.fill(); c.fillStyle = '#123a8c'; c.beginPath(); c.arc(150 + Math.cos(a) * 110, 190 + Math.sin(a) * 110, 6, 0, 7); c.fill(); c.fillStyle = '#f2c200'; c.beginPath(); c.arc(150 + Math.cos(a) * 110, 190 + Math.sin(a) * 110, 2.5, 0, 7); c.fill(); }
    c.fillStyle = '#1550a8'; c.beginPath(); c.ellipse(150, 190, 22, 34, 0.2, 0, 7); c.fill(); c.beginPath(); c.ellipse(160, 150, 9, 12, 0, 0, 7); c.fill();
    c.fillStyle = '#f2c200'; c.beginPath(); c.moveTo(166, 148); c.lineTo(180, 152); c.lineTo(166, 155); c.fill(); c.fillStyle = '#1550a8'; c.fillRect(158, 130, 3, 10);
    for (let i = 0; i < 18; i++) flower(14 + i * 28.5, 14, 12, ['#e8402f', '#f2c200', '#e85aa8', '#ffffff'][i % 4], '#2a2a2a');
    for (let i = 0; i < 18; i++) flower(14 + i * 28.5, 242, 12, ['#f2c200', '#e85aa8', '#ffffff', '#e8402f'][i % 4], '#2a2a2a');
    // hood side bands (4..7, 0) and (4..7, 1): flowers on deep red, birds and zigzag on blue
    c.fillStyle = '#8e1b26'; c.fillRect(512, 0, 512, 128); zig(512, 0, 512, 14, '#8e1b26', '#f2c200'); zig(512, 114, 512, 14, '#8e1b26', '#2fb5d6');
    for (let i = 0; i < 9; i++) { flower(545 + i * 56, 64, 24, ['#f6f0e0', '#f2c200', '#e85aa8'][i % 3], '#1a7a4a'); c.fillStyle = '#2f9a4a'; c.beginPath(); c.ellipse(572 + i * 56, 92, 10, 4, -0.5, 0, 7); c.fill(); }
    c.fillStyle = '#1c3f8f'; c.fillRect(512, 128, 512, 128); zig(512, 128, 512, 16, '#1c3f8f', '#e8402f');
    for (let i = 0; i < 8; i++) { const x = 550 + i * 62, y = 190 + (i % 2) * 14; c.fillStyle = ['#f2c200', '#ffffff', '#e85aa8'][i % 3]; c.beginPath(); c.moveTo(x - 22, y); c.quadraticCurveTo(x - 10, y - 18, x, y); c.quadraticCurveTo(x + 10, y - 18, x + 22, y); c.quadraticCurveTo(x, y - 6, x - 22, y); c.fill(); }
    for (let i = 0; i < 40; i++) { c.fillStyle = '#ffffff'; c.fillRect(512 + R() * 512, 150 + R() * 100, 2, 2); }
    // plastic fringe (0..7, 2): coloured strips with gaps
    c.clearRect(0, 256, 1024, 128);
    for (let x = 0; x < 1024; x += 16) { c.fillStyle = ['#e8402f', '#f2c200', '#2fb5d6', '#e85aa8', '#3ab54a', '#ffffff'][(x / 16) % 6]; c.fillRect(x + 2, 256, 11, 100 + ((x / 16) % 3) * 9); c.beginPath(); c.moveTo(x + 2, 356 + ((x / 16) % 3) * 9); c.lineTo(x + 7.5, 376); c.lineTo(x + 13, 356 + ((x / 16) % 3) * 9); c.fill(); }
    // steel mesh (0..1, 3), CNG windscreen tint (2, 3), plate (3..4, 3), sack print (5..6, 3), crate label (7, 3)
    c.clearRect(0, 384, 1024, 128);
    c.strokeStyle = '#b8bcc0'; c.lineWidth = 2.5; for (let i = -16; i < 32; i++) { c.beginPath(); c.moveTo(i * 12, 384); c.lineTo(i * 12 + 128, 512); c.stroke(); c.beginPath(); c.moveTo(i * 12 + 128, 384); c.lineTo(i * 12, 512); c.stroke(); }
    c.clearRect(256, 384, 768, 128);
    c.fillStyle = 'rgba(14,22,30,0.62)'; c.fillRect(256, 384, 128, 128);
    c.fillStyle = '#f4f4f0'; c.fillRect(392, 404, 240, 88); c.strokeStyle = '#222'; c.lineWidth = 4; c.strokeRect(396, 408, 232, 80);
    c.fillStyle = '#1a1a1a'; c.font = 'bold 30px Arial, sans-serif'; c.textAlign = 'center'; c.fillText('NIL SAGAR-TH', 512, 440); c.fillText('11-2727', 512, 476);
    c.fillStyle = '#c9b48a'; c.fillRect(640, 384, 256, 128); c.fillStyle = '#2a7a3a'; c.font = 'bold 44px Arial, sans-serif'; c.fillText('CHAAL', 768, 440); c.font = 'bold 30px Arial, sans-serif'; c.fillText('50 KG', 768, 486);
    c.fillStyle = '#b07a42'; c.fillRect(896, 384, 128, 128); c.fillStyle = '#5a3a1e'; for (let i = 0; i < 4; i++) c.fillRect(896, 392 + i * 32, 128, 6); c.fillStyle = '#c23b22'; c.font = 'bold 40px Arial, sans-serif'; c.fillText('AAM', 960, 460);
    const t = new THREE.CanvasTexture(cv);
    if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; else t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    return t;
  }
  // the rider: o = {hip:[y, z], lean, hands:[y, z, x], crank:[y, z], cr (crank radius), outfit, seed, still}
  function lcRider(o, phase, hi) {
    const B = scB(), r = I.rng ? I.rng(o.seed + 5) : Math.random, pick = (a) => a[Math.floor(r() * a.length) % a.length];
    const SKIN = c3(pick([0x9c6b4c, 0x7a5038, 0xb07c5a, 0x8d5f43])), HAIR = c3(0x141210), seg = hi ? 8 : 5;
    const cyc = o.outfit === 'cyclist';
    const shirt = c3(cyc ? pick([0xd8261c, 0x1f6fd8, 0xf2c200, 0x18a058]) : pick([0xd9d4c4, 0x3c6e9e, 0xb8402e, 0x2e7d55, 0xe0b23a, 0x6b4d8a, 0xf2efe8]));
    const lungiA = c3(pick([0x2a4f8a, 0x3a6a3a, 0x6a2a3a, 0x2a2f3a])), lungiB = c3(pick([0x8ab0d8, 0xc8c070, 0xd8a0a0, 0x7a8a9a]));
    const plaid = (x, y, z) => ((Math.floor((x + 1) * 14) + Math.floor((y + 1) * 14) + Math.floor((z + 1) * 14)) % 2 ? lungiA : lungiB);
    const legC = cyc ? c3(0x121214) : plaid;
    const hy = o.hip[0], hz = o.hip[1], L = o.lean, up = [0, Math.cos(L), -Math.sin(L)];
    const at = (k) => [0, hy + up[1] * k, hz + up[2] * k];
    // torso, head, arms
    const chest = at(0.3), sh = at(0.5), nk = at(0.6);
    const tg = new THREE.BoxGeometry(0.34, 0.5, 0.2); tg.rotateX(-L); tg.translate(chest[0], chest[1], chest[2]); scAdd(B, tg, cyc ? (x, y, z) => (Math.abs(x) < 0.05 ? c3(0xffffff) : shirt) : shirt);
    lcBall(B, 0.105, 0, nk[1] + up[1] * 0.12, nk[2] + up[2] * 0.12 - 0.02, (x, y) => y > nk[1] + up[1] * 0.12 + 0.03 && !cyc ? HAIR : SKIN, 1, 1.1, 1, hi ? 12 : 7);
    if (cyc) { // helmet with a vent ridge, shades
      const hg = new THREE.SphereGeometry(0.125, hi ? 12 : 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.55); hg.scale(1, 0.95, 1.25); hg.translate(0, nk[1] + up[1] * 0.14, nk[2] + up[2] * 0.14 - 0.02); scAdd(B, hg, shirt);
      scBox(B, 0.2, 0.035, 0.05, 0, nk[1] + up[1] * 0.12 + 0.02, nk[2] + up[2] * 0.12 - 0.11, c3(0x101010));
    } else {
      // gamcha: a red-and-white checked towel round the neck, one end down the chest
      const gt = new THREE.TorusGeometry(0.11, 0.035, 5, hi ? 12 : 7); gt.rotateX(Math.PI / 2 - L); gt.translate(0, nk[1] - 0.02, nk[2]);
      scAdd(B, gt, (x, y, z) => ((Math.floor(x * 30) + Math.floor(z * 30)) % 2 ? c3(0xc8201e) : c3(0xf0e8e0)));
      scBox(B, 0.09, 0.3, 0.03, 0.09, sh[1] - 0.15, sh[2] - 0.11 - up[2] * -0.1, c3(0xc8201e), -L);
    }
    for (const s of [-1, 1]) {
      const S = [s * 0.19, sh[1] - 0.02, sh[2]], Hn = [s * (o.hands[2] || 0.25), o.hands[0], o.hands[1]];
      const E = [(S[0] + Hn[0]) / 2 + s * 0.06, (S[1] + Hn[1]) / 2 - 0.06, (S[2] + Hn[2]) / 2 + 0.04];
      lcSeg(B, S, E, 0.045, cyc ? shirt : SKIN, seg); lcSeg(B, E, Hn, 0.04, SKIN, seg); lcBall(B, 0.045, Hn[0], Hn[1], Hn[2], cyc ? c3(0x111111) : SKIN, 1, 1, 1, 6);
    }
    // hips and lungi / shorts
    const hp = new THREE.CylinderGeometry(0.17, 0.2, 0.22, hi ? 10 : 6); hp.translate(0, hy + 0.02, hz); scAdd(B, hp, legC);
    // legs: two-bone IK to the pedals
    const L1 = 0.44, L2 = 0.46;
    for (const s of [-1, 1]) {
      const ph = phase + (s > 0 ? 0 : Math.PI), Hj = [s * 0.1, hy, hz];
      const F = o.still ? [s * 0.14, o.crank[0], o.crank[1]] : [s * 0.15, o.crank[0] + Math.sin(ph) * o.cr, o.crank[1] - Math.cos(ph) * o.cr];
      let dy = F[1] - Hj[1], dz = F[2] - Hj[2], d = Math.hypot(dy, dz);
      if (d > L1 + L2 - 0.01) { const k = (L1 + L2 - 0.01) / d; dy *= k; dz *= k; d = L1 + L2 - 0.01; }
      const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
      let py = -dz / d, pz = dy / d; if (pz > 0) { py = -py; pz = -pz; } // knee forward
      const K = [s * 0.12, Hj[1] + dy / d * a + py * h, Hj[2] + dz / d * a + pz * h], Ft = [F[0], Hj[1] + dy, Hj[2] + dz];
      lcSeg(B, Hj, K, 0.075, legC, seg, 0.065); lcSeg(B, K, Ft, 0.055, cyc ? SKIN : SKIN, seg, 0.045);
      scBox(B, 0.09, 0.06, 0.22, Ft[0], Ft[1] + 0.02, Ft[2] - 0.05, cyc ? c3(0xf2f2f2) : c3(0x3a2a1e));
    }
    return B;
  }
  function lcRiderGeo(o, hi) {
    const B0 = lcRider(o, 0, hi), g = scGeo(B0);
    if (o.still) return g;
    g.morphAttributes.position = []; g.morphAttributes.normal = [];
    for (let k = 0; k < 4; k++) {
      const Bk = k ? lcRider(o, k * Math.PI / 2, hi) : B0;
      g.morphAttributes.position.push(new THREE.Float32BufferAttribute(Bk.p, 3)); g.morphAttributes.normal.push(new THREE.Float32BufferAttribute(Bk.n, 3));
    }
    g.computeBoundingSphere();
    return g;
  }
  const LC_PAL = {
    rickshaw: [0x1f5fb8, 0x2a8a3a, 0xc8302e, 0x9aa0a8, 0xe0a020],
    cng: [0x2f7d3a, 0x2a6e35, 0x3a8a43, 0x1f6a30],
    van: [0x2a5fa8, 0x2a7a3a, 0x8a3a2a],
    bicycle: [[0x111114, 0xd8261c], [0x111114, 0xf2c200], [0xf2f2f2, 0x1f6fd8], [0x1a1d22, 0x18a058]],
  };
  Object.assign(SC_CFG, {
    rickshaw: { mat: 'solid', wheel: { r: 0.35, wd: 0.05, style: { rim: 'chrome', spokes: 28, thick: 0.008, ri: 0.9 } } },
    van: { mat: 'solid', wheel: { r: 0.34, wd: 0.05, style: { rim: 'chrome', spokes: 24, thick: 0.008, ri: 0.9 } } },
    cng: { mat: 'solid', wheel: { r: 0.24, wd: 0.13, style: { rim: 'chrome', spokes: 5, thick: 0.04, ri: 0.62, cap: [0.75, 0.75, 0.78] } } },
    bicycle: { mat: 'metallic', wheel: { r: 0.34, wd: 0.028, style: { rim: 'black', spokes: 18, thick: 0.006, ri: 0.86, deep: true } } },
  });
  for (const k of ['rickshaw', 'van', 'cng', 'bicycle']) SC_PAL[k] = LC_PAL[k];
  function lcDesign(kind, seed, gfx) {
    const hi = gfx >= 1, pal = LC_PAL[kind][seed % LC_PAL[kind].length], B = scB(), L = scB(), D = scB(), sg = hi ? 8 : 5;
    const K = c3(0x0b0b0c), CH = c3(0xc9ccd0), WOOD = c3(0x8a5a30), WOOD2 = c3(0x6a4220), RED = c3(0xb0141c);
    const main = c3(Array.isArray(pal) ? pal[0] : pal), acc = c3(Array.isArray(pal) ? pal[1] : 0xf2c200);
    const wheels = [], ride = { seed };
    const W = (x, z, r, front) => wheels.push({ x, y: r, z, r, front, left: x < -0.01 });
    const tube = (a, b, r, col) => lcSeg(B, a, b, r, col, sg);
    const bikeFront = (zw, r, headY, barY, barZ) => { // fork, head tube, bars, mudguard
      for (const s of [-1, 1]) tube([s * 0.05, r, zw], [s * 0.04, headY - 0.1, zw + 0.06], 0.018, CH);
      tube([0, headY - 0.12, zw + 0.06], [0, headY + 0.08, zw + 0.08], 0.03, main);
      tube([0, headY + 0.08, zw + 0.08], [0, barY, barZ], 0.02, CH);
      tube([-0.3, barY, barZ], [0.3, barY, barZ], 0.016, CH);
      for (const s of [-1, 1]) tube([s * 0.24, barY, barZ], [s * 0.32, barY, barZ], 0.024, K);
      scCyl(B, r + 0.04, r + 0.04, 0.08, 0, r, zw, CH, 'x', hi ? 14 : 7, 0, true, 0.5, 2.1);
    };
    if (kind === 'rickshaw' || kind === 'van') {
      const van = kind === 'van', zf = van ? -1.2 : -1.15, zr = van ? 0.6 : 0.55, xr = van ? 0.55 : 0.52, r = 0.35;
      W(0, zf, r, true); W(-xr, zr, r, false); W(xr, zr, r, false);
      bikeFront(zf, r, 1.02, 1.15, zf + 0.1);
      const crank = [0.45, -0.55], seatZ = -0.72;
      tube([0, 0.95, zf + 0.1], [0, crank[0], crank[1]], 0.03, main); // down tube
      tube([0, 0.98, zf + 0.1], [0, 1.02, seatZ], 0.028, main); // top tube
      tube([0, crank[0], crank[1]], [0, 1.04, seatZ + 0.02], 0.028, main); // seat tube
      tube([0, crank[0], crank[1]], [0, 0.42, zr - 0.3], 0.03, main);
      tube([0, 0.42, zr - 0.3], [0, r, zr], 0.03, main);
      tube([-xr - 0.04, r, zr], [xr + 0.04, r, zr], 0.025, K); // rear axle
      scBox(B, 0.16, 0.07, 0.26, 0, 1.08, seatZ, K); // saddle
      const ring = new THREE.TorusGeometry(0.1, 0.012, 4, hi ? 16 : 8); ring.rotateY(Math.PI / 2); ring.translate(0.07, crank[0], crank[1]); scAdd(B, ring, CH);
      for (const s of [-1, 1]) scBox(B, 0.1, 0.025, 0.06, s * 0.17, crank[0], crank[1], K);
      Object.assign(ride, { hip: [1.12, seatZ + 0.02], lean: 0.22, hands: [1.15, zf + 0.12, 0.27], crank, cr: 0.17, outfit: 'puller' });
      for (const s of [-1, 1]) scCyl(B, r + 0.05, r + 0.05, 0.1, s * xr, r, zr, van ? main : CH, 'x', hi ? 14 : 7, 0, true, 0.1, 2.4); // mudguards
      if (!van) {
        // passenger cab: footboard, red padded seat, painted back panel, folding hood with painted sides
        scBox(B, 1.0, 0.04, 0.5, 0, 0.6, 0.02, WOOD); scBox(B, 0.06, 0.25, 0.06, 0, 0.5, -0.25, main);
        scBox(B, 1.06, 0.3, 0.46, 0, 0.8, 0.5, main);
        scBox(B, 1.02, 0.14, 0.46, 0, 1.0, 0.5, RED); for (let i = 0; i < 3; i++) scBox(B, 0.01, 0.145, 0.46, -0.34 + i * 0.34, 1.0, 0.5, c3(0x7a0a10));
        scBox(B, 1.0, 0.44, 0.13, 0, 1.28, 0.78, RED, -0.18);
        scBox(B, 1.1, 0.52, 0.04, 0, 0.84, 0.99, main);
        scDecal(D, 0, 0.84, 1.015, 1.02, 0.48, '+z', [0, 0, 4, 2]);
        for (const s of [-1, 1]) { scDecal(D, s * 0.535, 0.82, 0.5, 0.42, 0.24, s > 0 ? '+x' : '-x', [4, s > 0 ? 0 : 1, 4, 1]); scBox(B, 0.04, 0.5, 0.04, s * 0.5, 1.2, 0.72, CH); }
        const hp = (f) => [1.12 + 0.68 * Math.sin(f), 0.62 + 0.68 * Math.cos(f)], N = hi ? 10 : 6, f0 = 0.15, f1 = 1.98;
        for (let i = 0; i < N; i++) {
          const [y0, z0] = hp(f0 + (f1 - f0) * i / N), [y1, z1] = hp(f0 + (f1 - f0) * (i + 1) / N), dy = y1 - y0, dz = z1 - z0;
          scBox(B, 1.14, 0.03, Math.hypot(dy, dz) + 0.02, 0, (y0 + y1) / 2, (z0 + z1) / 2, i % 3 === 1 ? c3(0x1c3f8f) : i % 3 === 2 ? c3(0x8e1b26) : c3(0x161616), Math.atan2(-dy, dz));
        }
        for (const s of [-1, 1]) for (let j = 0; j <= 3; j++) { const [y, z] = hp(f0 + (f1 - f0) * j / 3); tube([s * 0.57, 1.2, 0.72], [s * 0.58, y, z], 0.012, CH); }
        // painted hood sides: two fans of panels per side
        for (const s of [-1, 1]) {
          const sideGeo = new THREE.CircleGeometry(0.68, hi ? 14 : 8, s > 0 ? Math.PI - f1 : f0, f1 - f0); // fan in the y/z plane around the hinge
          sideGeo.rotateY(s > 0 ? Math.PI / 2 : -Math.PI / 2); sideGeo.translate(s * 0.575, 1.12, 0.62);
          const uv = sideGeo.attributes.uv, P = sideGeo.attributes.position;
          for (let i = 0; i < uv.count; i++) { const z = P.getZ(i), y = P.getY(i); uv.setXY(i, (4 + clamp((0.62 + 0.7 - z) / 1.4, 0, 1) * 4) / 8, 1 - (s > 0 ? 0 : 1) / 4 - (1 - clamp((y - 1.12) / 0.7, 0, 1)) / 4); }
          scAdd(D, sideGeo, [1, 1, 1]);
        }
        const [fy, fz] = hp(f1);
        scDecal(D, 0, fy - 0.08, fz - 0.03, 1.14, 0.16, '-z', [0, 2, 8, 1]); // plastic fringe
        for (let i = 0; i < 9; i++) { lcBall(B, 0.035, -0.5 + i * 0.125, fy - 0.2, fz - 0.03, c3([0xf2d230, 0x2fb5d6, 0xe8402f, 0xe85aa8][i % 4]), 0.8, 1.6, 0.8, 6); }
        scBox(B, 0.12, 0.06, 0.02, 0, 0.6, 1.02, c3(0xc8101a)); // reflector
      } else {
        // flat wooden bed with sacks and crates
        for (let i = 0; i < 6; i++) scBox(B, 0.2, 0.05, 1.6, -0.52 + i * 0.208, 0.68, 0.45, i % 2 ? WOOD : WOOD2);
        for (const s of [-1, 1]) scBox(B, 0.04, 0.08, 1.6, s * 0.63, 0.74, 0.45, WOOD2);
        scBox(B, 1.3, 0.1, 0.04, 0, 0.74, -0.35, WOOD2);
        const r2 = I.rng ? I.rng(seed + 9) : Math.random;
        for (let i = 0; i < 4; i++) { const x = (i % 2 ? 0.27 : -0.27), z = 0.05 + Math.floor(i / 2) * 0.42; lcBall(B, 0.26, x, 0.86 + (r2() * 0.03), z, c3(0xc9b48a), 1, 0.55, 1.3, hi ? 10 : 6); scDecal(D, x, 0.99, z, 0.3, 0.18, 'up', [5, 3, 2, 1]); }
        lcBall(B, 0.24, 0, 1.12, 0.25, c3(0xbfa878), 1.1, 0.5, 1.2, hi ? 10 : 6);
        for (const [x, z] of [[-0.3, 0.98], [0.3, 0.98]]) { scBox(B, 0.42, 0.3, 0.36, x, 0.86, z, c3(0xb07a42)); scDecal(D, x, 0.86, z + 0.185, 0.3, 0.26, '+z', [7, 3]); }
      }
    } else if (kind === 'cng') {
      const zf = -1.0, zr = 0.75, xr = 0.63, r = 0.24;
      W(0, zf, r, true); W(-xr, zr, r, false); W(xr, zr, r, false);
      const body = [[-1.36, 0.16, 0.56, 0.86, 2.5, 0.9], [-1.25, 0.38, 0.52, 0.98, 3, 0.95], [-0.95, 0.55, 0.5, 1.0, 3.5, 0.95], [-0.5, 0.64, 0.3, 0.86, 4, 0.95], [1.1, 0.66, 0.3, 0.84, 4, 0.95], [1.32, 0.62, 0.32, 0.88, 3.5, 0.95]];
      const roof = [[-1.06, 0.6, 1.1, 1.86, 3, 0.9], [-0.7, 0.68, 1.1, 1.92, 3.5, 0.92], [1.0, 0.68, 1.1, 1.92, 3.5, 0.92], [1.34, 0.64, 1.1, 1.86, 3, 0.92]];
      const arch = { x: xr - 0.12, list: [[zr, r, r + 0.07]] };
      scAdd(B, scLoft(body, { rings: hi ? 36 : 16, seg: hi ? 28 : 14, caps: true, arch, color: (x, y, z, well) => well ? K : y > 0.8 && z > -0.8 ? c3(0x2a2a2a) : y < 0.42 ? K : main }));
      scAdd(B, scLoft(roof, { rings: hi ? 20 : 10, seg: hi ? 16 : 8, arc: [0.55, Math.PI - 0.55], color: (x, y) => y > 1.86 ? c3(0x2a2c2a) : main }));
      scAdd(B, scLoft(roof, { rings: hi ? 20 : 10, seg: hi ? 16 : 8, arc: [0.55, Math.PI - 0.55], dy: -0.004, sx: 0.99, color: () => c3(0x6a6a62) })); // tin underside
      for (let i = 0; i < 5; i++) scBox(B, 1.2, 0.012, 0.04, 0, 1.935, -0.6 + i * 0.4, c3(0x3a3c3a)); // roof ribs
      scBox(B, 1.24, 1.0, 0.05, 0, 1.3, 1.3, main); scBox(B, 1.26, 0.1, 0.06, 0, 0.95, 1.33, c3(0xd8d2bf));
      for (const s of [-1, 1]) {
        tube([s * 0.5, 1.0, -0.95], [s * 0.58, 1.86, -0.78], 0.025, main); // A pillar
        tube([s * 0.64, 0.86, 0.1], [s * 0.66, 1.9, 0.1], 0.02, main);
        tube([s * 0.64, 0.86, 1.12], [s * 0.66, 1.9, 1.12], 0.025, main);
        // steel mesh side doors: a frame and the mesh
        tube([s * 0.67, 0.9, -0.62], [s * 0.67, 0.9, 0.5], 0.016, CH); tube([s * 0.67, 1.6, -0.62], [s * 0.67, 1.6, 0.5], 0.016, CH); tube([s * 0.67, 0.9, -0.62], [s * 0.67, 1.6, -0.62], 0.016, CH); tube([s * 0.67, 0.9, 0.5], [s * 0.67, 1.6, 0.5], 0.016, CH);
        scDecal(D, s * 0.672, 1.25, -0.06, 1.1, 0.7, s > 0 ? '+x' : '-x', [0, 3, 2, 1]);
        scBox(L, 0.09, 0.05, 0.04, s * 0.3, 0.86, -1.22, c3(0xff7a10), 0, s * 0.5); // indicators
        scBox(L, 0.1, 0.07, 0.03, s * 0.5, 0.62, 1.34, [1, 0.05, 0.04]);
      }
      scDecal(D, 0, 1.33, -0.92, 1.0, 0.62, '-z', [2, 3], 0.2); // windscreen
      for (let i = 0; i < 6; i++) tube([-0.48 + i * 0.19, 1.0, -0.98], [-0.46 + i * 0.185, 1.32, -0.92], 0.008, CH); // front cage grille
      tube([-0.5, 1.02, -0.98], [0.5, 1.02, -0.98], 0.012, CH); tube([-0.5, 1.32, -0.92], [0.5, 1.32, -0.92], 0.012, CH);
      scCyl(L, 0.08, 0.08, 0.04, 0, 0.98, -1.3, [1, 0.95, 0.85], 'z', hi ? 14 : 8);
      const guard = new THREE.TorusGeometry(0.1, 0.012, 4, hi ? 16 : 8); guard.translate(0, 0.98, -1.33); scAdd(B, guard, CH);
      tube([0.55, 1.3, -0.9], [0.72, 1.4, -0.98], 0.01, CH); lcBall(B, 0.05, 0.74, 1.42, -0.99, K, 1, 0.8, 0.3, 8); // mirror
      scBox(B, 1.1, 0.14, 0.42, 0, 0.88, 0.78, c3(0x2a2420)); scBox(B, 1.1, 0.42, 0.1, 0, 1.12, 1.18, c3(0x2a2420)); // passenger bench
      scBox(B, 0.3, 0.1, 0.32, 0, 0.92, -0.42, K); // driver's seat
      tube([-0.25, 1.15, -0.82], [0.25, 1.15, -0.82], 0.014, K); tube([0, 0.95, -0.95], [0, 1.15, -0.82], 0.02, K);
      scDecal(D, 0, 0.56, 1.335, 0.32, 0.12, '+z', [3, 3, 2, 1]);
      Object.assign(ride, { hip: [0.98, -0.42], lean: 0.05, hands: [1.15, -0.8, 0.24], crank: [0.42, -0.85], cr: 0, still: true, outfit: 'puller' });
    } else { // road bicycle
      const zf = -0.52, zr = 0.5, r = 0.34, C = main, A = acc;
      W(0, zf, r, true); W(0, zr, r, false);
      const BB = [0, 0.3, 0], ST = [0, 0.86, 0.1], HT = [0, 0.84, -0.42], HB = [0, 0.62, -0.44];
      tube(HB, HT, 0.03, C); tube(ST, HT, 0.024, C); tube(HB, BB, 0.034, C); tube(BB, ST, 0.03, C);
      tube([0, 0.62, -0.32], [0, 0.46, -0.18], 0.035, A);
      for (const s of [-1, 1]) { tube([s * 0.05, 0.3, 0.02], [s * 0.06, r, zr], 0.014, C); tube([s * 0.04, 0.84, 0.1], [s * 0.06, r, zr], 0.012, C); tube([s * 0.04, 0.63, -0.45], [s * 0.05, r, zf], 0.016, C); }
      tube([0, 0.86, 0.1], [0, 0.95, 0.12], 0.014, K); scBox(B, 0.1, 0.04, 0.26, 0, 0.97, 0.13, K);
      tube(HT, [0, 0.9, -0.52], 0.016, K);
      tube([-0.2, 0.9, -0.52], [0.2, 0.9, -0.52], 0.012, K);
      for (const s of [-1, 1]) { const dg = new THREE.TorusGeometry(0.08, 0.011, 4, hi ? 10 : 6, Math.PI); dg.rotateY(Math.PI / 2); dg.rotateX(Math.PI / 2); dg.translate(s * 0.2, 0.83, -0.56); scAdd(B, dg, K); scBox(B, 0.03, 0.06, 0.04, s * 0.2, 0.92, -0.57, K); }
      const ring = new THREE.TorusGeometry(0.1, 0.01, 4, hi ? 16 : 8); ring.rotateY(Math.PI / 2); ring.translate(0.06, 0.3, 0); scAdd(B, ring, CH);
      for (const s of [-1, 1]) scBox(B, 0.09, 0.02, 0.05, s * 0.15, 0.3, 0, K);
      tube([0.06, 0.32, 0.0], [0.06, 0.32, zr], 0.005, c3(0x555555));
      Object.assign(ride, { hip: [1.0, 0.11], lean: 1.0, hands: [0.92, -0.56, 0.2], crank: [0.3, 0], cr: 0.17, outfit: 'cyclist' });
    }
    return { body: scGeo(B), glass: null, lights: L.p.length ? scGeo(L) : null, decal: D.p.length ? scGeo(D) : null, decalMat: 'art', rider: lcRiderGeo(ride, hi), wheels, mat: SC_CFG[kind].mat, morph: false };
  }
  const scCache = {};
  // Every supercar palette's design, built at the start (behind the loading banner): traffic spawns them in any
  // palette, and a design is 5-15 ms of geometry in node (several times that on a phone) in the frame the car
  // first appears.
  function warmDesigns(gfx) {
    for (const kind in SC_PAL) {
      if (!KINDS[kind] || !KINDS[kind].supercar) continue;
      for (let i = 0; i < SC_PAL[kind].length; i++) {
        const key = kind + ':' + i + ':' + (gfx >= 1 ? 1 : 0);
        if (!scCache[key]) scCache[key] = scDesign(kind, i, gfx);
      }
    }
  }
  function scBuild(kind, seed) {
    const gfx = world && world.gfx != null ? world.gfx : 2, n = SC_PAL[kind].length;
    const key = kind + ':' + (seed % n) + ':' + (gfx >= 1 ? 1 : 0);
    const d = scCache[key] || (scCache[key] = (KINDS[kind].craft ? lcDesign : scDesign)(kind, seed % n, gfx));
    const M = scMats(gfx), cfg = SC_CFG[kind], wg = scWheel(cfg.wheel.r, cfg.wheel.wd, cfg.wheel.style, gfx);
    const group = new THREE.Group(); group.name = 'isVehicle-' + kind;
    const body = new THREE.Mesh(d.body, M[d.mat]); body.name = 'isVehicleBody'; body.castShadow = true; body.receiveShadow = true;
    const glass = d.glass && new THREE.Mesh(d.glass, M.glass), lights = d.lights && new THREE.Mesh(d.lights, M.lights);
    const decal = d.decal && new THREE.Mesh(d.decal, M[d.decalMat || 'decal']), rider = d.rider && new THREE.Mesh(d.rider, M.rider);
    if (glass) { glass.name = 'isVehicleGlass'; glass.renderOrder = 2; }
    if (lights) lights.name = 'isVehicleLights';
    if (decal) { decal.name = 'isVehicleDecal'; decal.renderOrder = 1; }
    if (rider) { rider.name = 'isVehicleRider'; rider.castShadow = true; rider.visible = false; }
    const tyre = new THREE.InstancedMesh(wg.tyre, M.tyre, d.wheels.length), rim = new THREE.InstancedMesh(wg.rim, M.rim, d.wheels.length);
    tyre.name = 'isWheelTyres'; rim.name = 'isWheelRims'; tyre.castShadow = true; tyre.frustumCulled = rim.frustumCulled = false;
    for (const m of [body, glass, lights, decal, tyre, rim, rider]) if (m) group.add(m);
    const wheels = [], fx = { body, glass, tyre, rim, rider, morph: d.morph, frame: -2 };
    for (const w of d.wheels) {
      const pivot = new THREE.Object3D(); pivot.position.set(w.x, w.y, w.z);
      const mesh = new THREE.Object3D(); if (w.left) mesh.rotation.y = Math.PI;
      pivot.add(mesh); group.add(pivot);
      wheels.push({ pivot, mesh, front: w.front, r: w.r });
    }
    tyre.onBeforeRender = rim.onBeforeRender = (r) => { fx.renderer = r; if (fx.v) scSyncWheels(fx); };
    return { group, wheels, fx };
  }
  // doors (0 shut .. 1 open) and the active wing follow their targets
  function scAnim(v) {
    const fx = v.fx, now = performance.now() / 1000, dt = clamp(now - (fx.t || now), 0, 0.1);
    fx.t = now;
    if (fx.rider) {
      const on = !!(v.driver || v.lifeAI); fx.rider.visible = on;
      const t = fx.rider.morphTargetInfluences;
      if (on && t) { // pedals turn with the rear wheel (a low gear)
        const a = ((v.spin / v.spec.wheelR * 0.55) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2), q = a / (Math.PI / 2), k = Math.floor(q) % 4, f = q - Math.floor(q);
        t[0] = t[1] = t[2] = t[3] = 0; t[k] = 1 - f; t[(k + 1) % 4] = f;
      }
    }
    if (!fx.morph) return;
    if (v.doorHold > 0) { v.doorHold -= dt; if (v.doorHold <= 0) v.doorWant = 0; }
    const dw = v.doorWant || 0, ww = clamp((Math.abs(v.speed) - 22) / 14, 0, 1);
    v.doorT = (v.doorT || 0) + clamp(dw - (v.doorT || 0), -dt * 1.4, dt * 1.4);
    v.wingT = (v.wingT || 0) + clamp(ww - (v.wingT || 0), -dt * 0.8, dt * 0.8);
    const s = v.doorT * 3, inf = [0, 0, 0, v.wingT];
    for (let k = 1; k <= 3; k++) inf[k - 1] = Math.max(0, 1 - Math.abs(s - k));
    for (const m of [fx.body, fx.glass]) { const t = m.morphTargetInfluences; for (let i = 0; i < 4; i++) t[i] = inf[i]; }
  }
  V.setDoors = function (v, open, hold) { if (!v || !v.fx || !v.fx.morph) return false; v.doorWant = open ? 1 : 0; v.doorHold = open ? (hold == null ? 1.1 : hold) : 0; return true; };
  let scNight = null;
  V._sc = { design: scDesign, wheel: scWheel, cfg: SC_CFG }; // tools: budgets per preset
  V.supercarKinds = ['hypercar', 'racecar', 'offroader', 'luxsuv'];
  V.scLights = function (night) { for (const k in SCM) SCM[k].lights.color.setScalar(night ? 3.2 : 0.95); };

  // ---------- the vehicle object ----------
  function spawn(kind, x, y, z, yaw, opts) {
    if (!world && I.world && I.world.scene) world = I.world; // another module's start hook may run before ours
    if (!KINDS[kind] || !world) return null;
    opts = opts || {};
    const v = makeState(kind, x, y, z, yaw);
    const m = buildModel(kind, opts.seed || V.list.length + 1);
    v.group = m.group; v.wheels = m.wheels; if (m.fx) { v.fx = m.fx; m.fx.v = v; } v.quat = m.group.quaternion; v.vel = { get x() { return v.vx; }, get z() { return v.vz; } };
    v.driver = null; v.seats = KINDS[kind].ship ? 8 : kind === 'trawler' ? 4 : kind === 'microbus' ? 8 : kind === 'rickshaw' ? 2 : kind === 'bicycle' || kind === 'van' ? 1 : 4;
    v.spin = 0; v.park = null; v.id = 'veh' + (++V.seq);
    world.scene.add(v.group);
    v.update = (dt, inp) => update(v, dt, inp);
    v.enter = (actor) => enter(v, actor);
    v.exit = () => exit(v);
    const sk = KINDS[kind];
    v.removeUse = I.use({ r: Math.max(2.6, sk.len * 0.45 + 1, sk.boat ? sk.wid / 2 + 3.2 : 0), h: sk.boat ? 3.5 + sk.draft * 1.5 : 2.4,
      label: sk.boat ? `Boat · নৌকা: take the ${sk.name} · ${sk.bn}` : `Drive ${sk.name} · ${sk.bn}`, at: () => [v.pos.x, v.pos.y + 0.8, v.pos.z], ok: () => !v.driver && !v.removed && v.health > 0, fn: (p) => enter(v, p) });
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
    if (v.fx) scAnim(v);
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
    if (v.boatAI) releaseBoat(v);
    G.vmRoot.visible = false;
    p.reload = null; p.ads = 0;
    p.yaw = v.yaw; p.pitch = -0.12;
    v.lookT = 0;
    document.body.classList.add('driving');
    const keys = v.spec.oar ? 'W/S ROW · A/D STEER' : v.spec.boat ? 'W/S THROTTLE · A/D RUDDER · H HORN' : v.spec.pedal ? 'W PEDAL · S BRAKE · A/D STEER · R BELL' : 'W/S THROTTLE · A/D STEER · SPACE HANDBRAKE · R HORN';
    I.setDriveHint(`[{use}] EXIT · ${G.touch ? 'STICK DRIVES · DRAG TO LOOK' : keys}`);
    if (VG.Audio) VG.Audio.init();
    startEngine(v);
    V.setDoors(v, true, 0.9);
    if (I.onEnter) VG.safe('enter', () => I.onEnter(v));
  }
  V.enter = enter;
  function exit(v, force) {
    const G = VG.Game, p = v.driver, P = VG.Phys;
    if (!p) return;
    const s = v.spec, rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw), fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
    // first free spot: driver's door (right-hand drive), the other side, behind, in front, further out, on top
    const tries = [[rx, rz, s.wid / 2 + 0.7], [-rx, -rz, s.wid / 2 + 0.7], [-fx, -fz, s.len / 2 + 0.8], [fx, fz, s.len / 2 + 0.8], [rx, rz, s.wid / 2 + 2], [-rx, -rz, s.wid / 2 + 2]];
    if (s.boat) tries.unshift([rx, rz, s.wid / 2 + 1.6], [-rx, -rz, s.wid / 2 + 1.6], [rx, rz, s.wid / 2 + 2.4], [-rx, -rz, s.wid / 2 + 2.4]); // onto the jetty
    let spot = null;
    for (const [dx, dz, d] of tries) {
      const x = v.pos.x + dx * d, z = v.pos.z + dz * d, y = Math.max(I.groundAt(x, z, v.pos.y + 1), -1.35);
      if (Math.abs(y - v.pos.y) < (s.boat ? 3 + s.draft * 2 : 2.5) && P.fits(x, y + 0.02, z, p.radius, p.height)) { spot = [x, y, z]; break; }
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
    V.setDoors(v, true, 1.4);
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
    let pedal = v.spec.pedal ? 0.6 + 0.4 * Math.abs(Math.sin(G.now * 3)) : 1; // rickshaw: pedalling surges
    if (v.spec.sandSlow && v.speed > 4) { const isl = I.islandAt && I.islandAt(v.pos.x, v.pos.z); if ((isl && isl.id === 'beach') || I.heightAt(v.pos.x, v.pos.z) < 1.6) pedal *= 0.35; } // thin tyres sink in sand
    v.update(dt, { throttle: thr * pedal, steer: st, handbrake: !!inp.down.Space });
    if (inp.pressed.KeyR || (v.spec.boat && inp.pressed.KeyH)) { inp.pressed.KeyH = false; horn(v); }
    if (v.spec.boat) wakeFrom(v, dt);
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
    if (h && (!h.box || !h.box.vehicle) && !s.ship) d = Math.max(1.5, h.t - 0.3); // a ship's camera rides high, clear of the clutter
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
    const sn = s.snd;
    o1.type = sn ? sn.w1 : v.kind === 'cng' ? 'square' : 'sawtooth'; o2.type = sn ? sn.w2 : 'sawtooth';
    o1.connect(lp); o2.connect(lp);
    // two-stroke putter (CNG) / pedal clicks (rickshaw) / boat rumble: an amplitude wobble
    const trem = ctx.createGain(); trem.gain.value = 0;
    const lfo = ctx.createOscillator(); lfo.frequency.value = sn ? sn.lfo : v.kind === 'cng' ? 22 : s.ship ? 4 : 9;
    lfo.connect(trem); trem.connect(out.gain);
    o1.start(); o2.start(); lfo.start();
    engine = { out, lp, o1, o2, lfo, trem, kind: v.kind, sn, pedal: !!(s.pedal || s.oar), base: sn ? sn.base : s.ship ? 16 + 30 / Math.sqrt(s.len) : s.boat ? 38 : v.kind === 'cng' ? 70 : v.kind === 'rickshaw' ? 0 : 45 };
  }
  function engineTick(v, dt) {
    if (!engine) return;
    const ctx = VG.Audio.ctx(), t = ctx.currentTime, k = clamp(Math.abs(v.speed) / v.spec.max, 0, 1);
    if (engine.pedal) { engine.out.gain.setTargetAtTime(0, t, 0.1); return; }
    const dead = v.health <= 0 || v.sunk;
    // three gears on land, one long pull on water
    const sn = engine.sn, G = sn ? sn.gears : 3;
    const gear = v.spec.boat ? k : (k * G) % 1 * 0.7 + k * 0.3;
    const f = engine.base * (1 + gear * (sn ? sn.range : 2.2));
    engine.o1.frequency.setTargetAtTime(f, t, 0.05); engine.o2.frequency.setTargetAtTime(f * (sn ? sn.r2 : 0.5) * 1.01, t, 0.05);
    engine.lp.frequency.setTargetAtTime((sn ? sn.lp : 300) + gear * (sn ? sn.lpK : 1400), t, 0.08);
    engine.out.gain.setTargetAtTime(dead ? 0 : (sn ? sn.vol : v.spec.ship ? 0.08 : 0.05) + 0.06 * k, t, 0.1);
    engine.trem.gain.setTargetAtTime(dead ? 0 : sn ? sn.trem : 0.03, t, 0.1);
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
    if (v.spec.pedal) { // bicycle bell: two bright rings
      for (const d of [0, 0.16]) { const o = ctx.createOscillator(), e = ctx.createGain(); o.type = 'sine'; o.frequency.value = 2400; o.connect(e); e.connect(g); e.gain.setValueAtTime(0.18, t + d); e.gain.exponentialRampToValueAtTime(0.001, t + d + 0.35); o.start(t + d); o.stop(t + d + 0.4); }
      return;
    }
    if (v.spec.horn === 0) return; // a rowed boat has no horn
    if (v.spec.ship) { // a ship's whistle: a long, deep, slightly rough blast
      const out = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; out.connect(lp); lp.connect(A.bus());
      for (const m of [1, 1.5, 2.01]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = v.spec.horn * m; o.connect(out); o.start(t); o.stop(t + 2.2); }
      out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(0.07, t + 0.15); out.gain.setValueAtTime(0.07, t + 1.7); out.gain.linearRampToValueAtTime(0, t + 2.1);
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
  // [kind, count] per island, parked on the side of the island's roads (boats are moored at the ghats, below)
  const FLEET = {
    city: [['car', 9], ['cng', 8], ['rickshaw', 7], ['van', 2], ['bicycle', 3], ['microbus', 2], ['pickup', 2], ['jeep', 1], ['luxsuv', 2], ['offroader', 2], ['hypercar', 1], ['racecar', 1]],
    port: [['pickup', 3], ['microbus', 1], ['car', 1], ['cng', 2], ['rickshaw', 2], ['van', 3], ['bicycle', 1]],
    airport: [['jeep', 2], ['car', 2], ['microbus', 1], ['luxsuv', 2], ['hypercar', 1], ['racecar', 1], ['offroader', 1]],
    beach: [['rickshaw', 3], ['cng', 2], ['car', 1], ['bicycle', 2], ['offroader', 2], ['luxsuv', 1], ['hypercar', 1], ['racecar', 1]],
    jungle: [['jeep', 2], ['pickup', 1]],
    village: [['rickshaw', 5], ['cng', 3], ['van', 2], ['bicycle', 2]],
    army: [['jeep', 4], ['pickup', 1]],
  };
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
    return out;
  }
  V.parkPlan = parkPlan;

  // ---------- ghats: jetties (one merged mesh, one walkway box each) and the boats moored along them ----------
  let jettyMesh = null, jettyBoxes = [];
  V.liveGhats = [];
  function buildGhats(scene) {
    const P = VG.Phys, parts = [], gfx = +VG.Game.settings.gfx || 0;
    V.liveGhats = [];
    for (const g of ghats()) {
      const lo = [Math.min(g.x0, g.x1), Math.min(g.z0, g.z1)], hi = [Math.max(g.x0, g.x1), Math.max(g.z0, g.z1)];
      const hw = g.w / 2, ax = g.dx !== 0;
      const bx = { x0: lo[0] - (ax ? 0 : hw), x1: hi[0] + (ax ? 0 : hw), z0: lo[1] - (ax ? hw : 0), z1: hi[1] + (ax ? hw : 0) };
      // something already built there (a sea wall, a shed): skip this ghat
      if (P.query(bx.x0, bx.z0, bx.x1, bx.z1).some(b => b.y1 > 0.3 && b.y0 < g.y + 2)) continue;
      V.liveGhats.push(g);
      jettyBoxes.push(P.add(Object.assign(bx, { y0: -4, y1: g.y, mat: 'wood' })));
      const cx = (g.x0 + g.x1) / 2, cz = (g.z0 + g.z1) / 2, L = g.len, ry = ax ? Math.PI / 2 : 0;
      const plank = g.kind === 'ghat' ? 0x7a5a3a : 0x8a8a84; // ferry terminals are concrete pontoons
      const B = (w, h, d, x, y, z, c) => parts.push(box(w, h, d, x, y, z, c, 0, ry));
      B(g.w, 0.25, L, cx, g.y - 0.125, cz, plank);
      for (const sd of [-1, 1]) B(0.12, 0.12, L, cx - g.dz * sd * hw, g.y + 0.06, cz + g.dx * sd * hw, 0x4a3828); // edge beams
      // piles down to the bed every 4 m, bollards and lamps along the edge
      for (let d = 2; d < L; d += gfx ? 4 : 8) for (const sd of [-1, 1]) {
        const x = g.x0 + g.dx * d - g.dz * sd * (hw - 0.15), z = g.z0 + g.dz * d + g.dx * sd * (hw - 0.15), bed = Math.max(I.heightAt(x, z), -6);
        parts.push(cyl(0.16, 0.16, g.y - bed, x, (g.y + bed) / 2, z, 0x4a3a2a, null, 6));
        if (d % 12 < 4) parts.push(cyl(0.18, 0.22, 0.5, x, g.y + 0.25, z, 0x2a2a2a, null, 6));
      }
      // a tall blue ghat sign at the land end and a lamp at the sea end (easy to spot from the road)
      const sx = g.x0 + g.dz * (hw + 0.4), sz = g.z0 - g.dx * (hw + 0.4);
      parts.push(cyl(0.08, 0.08, 4.2, sx, g.y + 2.1, sz, 0xcccccc, null, 6));
      parts.push(box(2.4, 1.0, 0.12, sx, g.y + 4.1, sz, 0x1f6fb5, 0, ry + Math.PI / 2), box(2.0, 0.18, 0.14, sx, g.y + 4.1, sz, 0xf2f2f2, 0, ry + Math.PI / 2));
      const ex = g.x1 - g.dx * 0.6, ez = g.z1 - g.dz * 0.6;
      parts.push(cyl(0.07, 0.07, 3.2, ex, g.y + 1.6, ez, 0xdddddd, null, 6), box(0.4, 0.3, 0.4, ex, g.y + 3.3, ez, 0xffe9a0));
      if (g.kind !== 'ghat') { // terminal: a waiting shed with a tin roof
        const tx = g.x0 + g.dx * 7, tz = g.z0 + g.dz * 7;
        B(g.w - 0.3, 0.12, 8, tx, g.y + 2.8, tz, 0x9a3a2a);
        for (const sd of [-1, 1]) for (const e of [-1, 1]) parts.push(cyl(0.07, 0.07, 2.8, tx - g.dz * sd * (hw - 0.3) + g.dx * e * 3.6, g.y + 1.4, tz + g.dx * sd * (hw - 0.3) + g.dz * e * 3.6, 0x777777, null, 6));
      }
      // the boats
      for (const b of g.boats) {
        const v = spawn(b.kind, b.x, 0, b.z, b.yaw, { seed: Math.floor(Math.abs(b.x * 7 + b.z * 13)) % 1000 });
        if (v) { v.ghat = g; v.asleep = true; }
      }
      // the map: a ghat icon and its jetty line
      const M = I.Map;
      if (M && M.addLandmark) {
        M.addLandmark({ id: g.id, kind: 'pier', x: Math.round(cx), z: Math.round(cz), r: 60, name: g.name, bn: g.bn, island: g.island });
        if (M.piers) M.piers.push([g.x0, g.z0, g.x1, g.z1]);
      }
    }
    if (parts.length) {
      jettyMesh = new THREE.Mesh(I.mergeColored(parts), bodyMat());
      jettyMesh.name = 'isJetties'; jettyMesh.receiveShadow = true; jettyMesh.castShadow = gfx >= 2;
      scene.add(jettyMesh);
    }
  }
  function clearGhats() {
    if (jettyMesh) { if (jettyMesh.parent) jettyMesh.parent.remove(jettyMesh); jettyMesh.geometry.dispose(); jettyMesh = null; }
    for (const b of jettyBoxes) VG.Phys.remove(b);
    jettyBoxes = []; V.liveGhats = [];
  }

  // ---------- wakes: foam puffs behind moving boats (one instanced mesh, additive) ----------
  let wake = null;
  function wakeInit(scene) {
    const gfx = +VG.Game.settings.gfx || 0, N = [32, 64, 96, 128][Math.max(0, Math.min(3, gfx))];
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const c = cv.getContext('2d'), gr = c.createRadialGradient(32, 32, 4, 32, 32, 31);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gr; c.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.arc(8 + Math.random() * 48, 8 + Math.random() * 48, 2 + Math.random() * 4, 0, 7); c.fill(); }
    const tex = new THREE.CanvasTexture(cv);
    const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
    const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true });
    const im = new THREE.InstancedMesh(g, m, N); im.name = 'isBoatWake'; im.frustumCulled = false; im.count = 0;
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    im.setColorAt(0, new THREE.Color(0, 0, 0));
    scene.add(im);
    wake = { im, N, puffs: [], next: 0, m4: new THREE.Matrix4(), q: new THREE.Quaternion(), p: new THREE.Vector3(), sc: new THREE.Vector3(), col: new THREE.Color(), up: new THREE.Vector3(0, 1, 0) };
  }
  function wakeFrom(v, dt) {
    if (!wake) return;
    const sp = Math.abs(v.speed), s = v.spec;
    if (sp < 1.2 || !v.afloat) return;
    v.wakeT = (v.wakeT || 0) - dt;
    if (v.wakeT > 0) return;
    v.wakeT = Math.max(0.05, 0.5 - sp * 0.03) * (s.ship ? 1.6 : 1);
    const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw), back = v.speed > 0 ? -1 : 1;
    for (const side of [-1, 0, 1]) { // two quarter puffs and a stern one; bow spray for fast boats
      if (wake.puffs.length >= wake.N) wake.puffs.shift();
      const along = side ? s.len * 0.35 * back : s.len * 0.5 * back;
      wake.puffs.push({ x: v.pos.x + fx * along + rx * side * s.wid * 0.45, z: v.pos.z + fz * along + rz * side * s.wid * 0.45, vx: rx * side * 0.6 + v.vx * 0.1, vz: rz * side * 0.6 + v.vz * 0.1,
        r0: s.wid * (side ? 0.5 : 0.8), r1: s.wid * (side ? 2.2 : 1.8) + sp * 0.2, t: 0, life: s.ship ? 9 : 4 + sp * 0.12, a: Math.min(0.85, 0.35 + sp * 0.05) });
    }
  }
  function wakeTick(dt) {
    if (!wake) return;
    const W = wake, wave = world && world.sea ? world.sea.heightAt : () => 0;
    let n = 0;
    for (let i = W.puffs.length - 1; i >= 0; i--) { const p = W.puffs[i]; p.t += dt; if (p.t > p.life) W.puffs.splice(i, 1); }
    for (const p of W.puffs) {
      const k = p.t / p.life, r = p.r0 + (p.r1 - p.r0) * Math.sqrt(k);
      p.x += p.vx * dt; p.z += p.vz * dt;
      W.p.set(p.x, wave(p.x, p.z) + 0.06, p.z); W.q.setFromAxisAngle(W.up, p.r0 * 3.1 + p.t * 0.15); W.sc.set(r, 1, r);
      W.im.setMatrixAt(n, W.m4.compose(W.p, W.q, W.sc));
      const a = p.a * (1 - k) * Math.min(1, p.t * 4);
      W.im.setColorAt(n, W.col.setRGB(a, a, a));
      n++;
    }
    W.im.count = n;
    if (n) { W.im.instanceMatrix.needsUpdate = true; if (W.im.instanceColor) W.im.instanceColor.needsUpdate = true; }
  }

  // ---------- boat traffic: a few boats sailing between the ghats over open water ----------
  // routes: a graph of sea points (off every ghat and in a ring round every island), edges only over deep water
  const BOAT_CAP = [2, 3, 6, 6];
  let seaNet = null;
  const traffic = [];
  function seaGraph() {
    if (seaNet) return seaNet;
    const nodes = [], gh = V.liveGhats.length ? V.liveGhats : ghats();
    for (const g of gh) nodes.push({ x: g.x1 + g.dx * 40, z: g.z1 + g.dz * 40, ghat: g });
    for (const isl of I.ISLANDS) for (const c of I.coast(isl, 12)) {
      const dx = c[0] - isl.x, dz = c[1] - isl.z, d = Math.hypot(dx, dz) || 1, x = c[0] + dx / d * 130, z = c[1] + dz / d * 130;
      if (-I.heightAt(x, z) > 4 && !nearBridge(I, x, z, 25)) nodes.push({ x, z });
    }
    const wet = (a, b) => {
      const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(L / 12);
      for (let i = 1; i < n; i++) { const t = i / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; if (-I.heightAt(x, z) < 3) return false; }
      return true;
    };
    for (const a of nodes) a.edges = [];
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[j], L = Math.hypot(a.x - b.x, a.z - b.z);
      if (L < 600 && wet(a, b)) { a.edges.push([b, L]); b.edges.push([a, L]); }
    }
    return (seaNet = nodes);
  }
  V.seaGraph = seaGraph;
  function seaRoute(from, to) { // Dijkstra over the sea graph -> [node...]
    const N = seaGraph(), dist = new Map([[from, 0]]), prev = new Map(), open = [from];
    while (open.length) {
      let bi = 0; for (let i = 1; i < open.length; i++) if (dist.get(open[i]) < dist.get(open[bi])) bi = i;
      const a = open.splice(bi, 1)[0];
      if (a === to) break;
      for (const [b, L] of a.edges) { const d = dist.get(a) + L; if (!dist.has(b) || d < dist.get(b)) { if (!dist.has(b)) open.push(b); dist.set(b, d); prev.set(b, a); } }
    }
    if (!prev.has(to)) return null;
    const out = [to]; let c = to; while (prev.has(c)) { c = prev.get(c); out.unshift(c); }
    return N && out;
  }
  V.seaRoute = seaRoute;
  function pickDest(from) {
    const ends = seaGraph().filter(n => n.ghat && n !== from && n.edges.length);
    for (let t = 0; t < 8 && ends.length; t++) { const to = ends[Math.floor(Math.random() * ends.length)]; const r = seaRoute(from, to); if (r && r.length > 1) return r; }
    return null;
  }
  function spawnBoatTraffic(initial) {
    const G = VG.Game, cam = G.camera.position, ends = seaGraph().filter(n => n.ghat && n.edges.length);
    if (!ends.length) return null;
    // start off a ghat: anywhere at the start, out of sight later
    const ok = ends.filter(n => initial || Math.hypot(n.x - cam.x, n.z - cam.z) > 350);
    const from = (ok.length ? ok : ends)[Math.floor(Math.random() * (ok.length || ends.length))];
    const route = pickDest(from); if (!route) return null;
    const kinds = ['speedboat', 'trawler', 'speedboat', 'nouka', 'trawler', 'ferry'], kind = kinds[traffic.length % kinds.length];
    const nx = route[1].x - from.x, nz = route[1].z - from.z;
    const v = spawn(kind, from.x, 0, from.z, Math.atan2(-nx, -nz), { seed: (Math.random() * 1000) | 0 });
    if (!v) return null;
    v.boatAI = { route, i: 1, wait: 0, stuck: 0, back: 0, cruise: kind === 'speedboat' ? 0.55 : 0.85 };
    traffic.push(v);
    return v;
  }
  function releaseBoat(v) {
    v.boatAI = null;
    const i = traffic.indexOf(v); if (i >= 0) traffic.splice(i, 1);
  }
  const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  function boatAITick(v, dt, near, envo) {
    const ai = v.boatAI, s = v.spec;
    if (ai.wait > 0) { // tied up off a ghat: wait, then sail on
      ai.wait -= dt;
      if (ai.wait <= 0) { const r = pickDest(ai.route[ai.route.length - 1]); if (r) { ai.route = r; ai.i = 1; } else ai.wait = 10; }
      if (near < 700) { v.update(dt, { throttle: 0 }); } return;
    }
    const tgt = ai.route[ai.i], dx = tgt.x - v.pos.x, dz = tgt.z - v.pos.z, d = Math.hypot(dx, dz);
    if (d < Math.max(25, s.len)) {
      if (++ai.i >= ai.route.length) { ai.i = ai.route.length - 1; ai.wait = 15 + Math.random() * 25; }
      return;
    }
    const want = Math.atan2(-dx, -dz), diff = wrapA(want - v.yaw);
    if (near > 650) { // far away: glide along the route without the full simulation
      const sp = s.max * ai.cruise * 0.8;
      v.yaw += clamp(diff, -s.turn * dt, s.turn * dt);
      v.vx = -Math.sin(v.yaw) * sp; v.vz = -Math.cos(v.yaw) * sp; v.speed = sp;
      v.pos.x += v.vx * dt; v.pos.z += v.vz * dt; v.pos.y = -s.draft;
      if (near < 1600) place(v);
      return;
    }
    let thr = ai.cruise * (1 - Math.min(0.6, Math.abs(diff) / 2)), st = clamp(-diff * 2.5, -1, 1);
    if (ai.back > 0) { ai.back -= dt; thr = -0.8; st = -st; }
    else if (Math.abs(v.speed) < 0.6) { ai.stuck += dt; if (ai.stuck > 5) { ai.stuck = 0; ai.back = 3; ai.knocks = (ai.knocks || 0) + 1; } }
    else ai.stuck = Math.max(0, ai.stuck - dt);
    // keep clear of other boats ahead (moored ones included): ease off, sheer away, back off if very close
    const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), rx = -fz, rz = fx;
    for (let j = 0; j < V.list.length; j++) {
      const o = V.list[j]; if (o === v || !o.spec.boat || o.removed) continue;
      const ox = o.pos.x - v.pos.x, oz = o.pos.z - v.pos.z, ahead = ox * fx + oz * fz;
      if (ahead <= 0 || ahead > s.len / 2 + o.spec.len / 2 + 10 + Math.abs(v.speed) * 4) continue;
      const side = ox * rx + oz * rz;
      if (Math.abs(side) > (s.wid + o.spec.wid) / 2 + 4) continue;
      thr = Math.min(thr, ahead < s.len / 2 + o.spec.len / 2 + 4 ? -0.6 : 0.15); st = side > 0 ? -1 : 1;
    }
    if (ai.knocks > 3 && near > 200) { v.pos.x = tgt.x; v.pos.z = tgt.z; ai.knocks = 0; } // hopelessly stuck: skip ahead out of sight
    v.update(dt, { throttle: thr, steer: st });
    if (near < 300) wakeFrom(v, dt);
  }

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
      buildGhats(w.scene);
      wakeInit(w.scene);
      VG.safe('vehicle-designs', () => warmDesigns(w.gfx != null ? w.gfx : 2));
      seaNet = null; traffic.length = 0;
      const cap = BOAT_CAP[Math.max(0, Math.min(3, +VG.Game.settings.gfx || 0))];
      for (let i = 0; i < cap; i++) VG.safe('boat-traffic', () => spawnBoatTraffic(true));
      // show vehicles on the radar
      I.radarExtra = (I.radarExtra || []).filter(f => !f.vehicles);
      const dots = (c, G, k) => {
        const p = G.driving ? G.driving.pos : G.player.pos, reach = 150 / k; // the minimap shows 100 / k metres to the rim
        for (const v of V.list) {
          if (v === G.driving) continue;
          const x = v.pos.x, z = v.pos.z;
          if (Math.abs(x - p.x) > reach || Math.abs(z - p.z) > reach) continue;
          if (v.spec.boat) { // a little hull pointing the way it faces
            const sz = (v.spec.ship ? 7 : 5) / k, fx = -Math.sin(v.yaw) * sz, fz = -Math.cos(v.yaw) * sz, rx = -fz * 0.45, rz = fx * 0.45;
            c.fillStyle = '#7fd0ff'; c.beginPath(); c.moveTo(x + fx, z + fz); c.lineTo(x - fx + rx, z - fz + rz); c.lineTo(x - fx - rx, z - fz - rz); c.closePath(); c.fill();
            continue;
          }
          c.fillStyle = '#e6e6e6';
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
      V.list = []; stopEngine();
      clearGhats(); traffic.length = 0; seaNet = null;
      if (wake) { wake.im.parent && wake.im.parent.remove(wake.im); wake.im.geometry.dispose(); wake.im.material.map.dispose(); wake.im.material.dispose(); wake = null; }
      world = null;
      document.body.classList.remove('driving');
    },
    tick(dt, real, G) {
      const cam = G.camera.position;
      const night = /night|dusk|dawn/i.test(G.wx || '');
      if (night !== scNight) { scNight = night; V.scLights(night); }
      wakeTick(dt);
      // boat traffic: top up to the cap now and then (stolen or sunk boats are replaced out of sight)
      const cap = BOAT_CAP[Math.max(0, Math.min(3, +G.settings.gfx || 0))];
      for (let i = traffic.length - 1; i >= 0; i--) if (traffic[i].removed || traffic[i].health <= 0) traffic.splice(i, 1);
      bTop = (bTop || 0) - dt;
      if (bTop <= 0) { bTop = 20; if (traffic.length < cap) VG.safe('boat-traffic', () => spawnBoatTraffic(false)); else if (traffic.length > cap) { const v = traffic.pop(); if (!v.driver) V.remove(v); } }
      let envo = null;
      for (let li = 0; li < V.list.length; li++) {
        const v = V.list[li];
        // simulate vehicles that are moving or afloat; parked cars sleep
        const ndx = v.pos.x - cam.x, ndz = v.pos.z - cam.z, near = Math.sqrt(ndx * ndx + ndz * ndz); // (Math.hypot is a slow call)
        v.group.visible = near < (v.spec.ship ? 1800 : v.spec.boat ? 800 : 600);
        if (v.boatAI && v !== G.driving) { VG.safe('boat-ai', () => boatAITick(v, dt, near)); continue; }
        // a moored boat that nobody touched only bobs on the swell (close by), no full step
        if (v.spec.boat && v !== G.driving && !v.driver && v.vx * v.vx + v.vz * v.vz < 0.0025 && !v.knock) {
          if (near < 260 && v.group.visible) { envo = envo || env(); floatOn(v, dt, envo); place(v); }
          continue;
        }
        const wv = near < 160 || v === G.driving; // wheels are separate meshes: only close up
        if (v.wheelsShown !== wv) { v.wheelsShown = wv; for (const w of v.wheels) w.pivot.visible = wv; }
        if (v.fx) { v.fx.tyre.visible = v.fx.rim.visible = wv; if (v !== G.driving && ((v.fx.morph && (v.doorT || v.doorWant || v.wingT)) || (v.fx.rider && v.fx.rider.visible !== !!(v.driver || v.lifeAI)))) scAnim(v); }
        if (v === G.driving) continue;
        if (v.spec.push && !v.driver && !v.lifeAI && G.player && !G.driving) { // walk into a van rickshaw to push it
          const pl = G.player, dx = v.pos.x - pl.pos.x, dz = v.pos.z - pl.pos.z, d = Math.hypot(dx, dz), ps = Math.hypot(pl.vel.x, pl.vel.z);
          if (d < v.spec.len / 2 + 0.7 && ps > 0.8 && (pl.vel.x * dx + pl.vel.z * dz) / (d * ps || 1) > 0.5) {
            const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), along = pl.vel.x * fx + pl.vel.z * fz, k = Math.min(1, dt * 3);
            v.vx += (fx * along * 0.85 - v.vx) * k; v.vz += (fz * along * 0.85 - v.vz) * k; v.asleep = false;
          }
        }
        const moving = v.vx * v.vx + v.vz * v.vz > 0.0025 || !v.onGround || (v.spec.boat && near < 400);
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
      const ws = waterSpotNear(x, z, Math.max(1.5, KINDS[kind].draft + 1));
      return ws ? spawn(kind, ws[0], 0, ws[1], ws[2]) : null;
    }
    for (let r = 0; r < 30; r += 3) for (let a = 0; a < 6.28; a += 0.8) {
      const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, y = I.groundAt(px, pz);
      if (I.heightAt(px, pz) > 0.5 && VG.Phys.fits(px, y + 0.3, pz, 1.3, 1.6)) return spawn(kind, px, y, pz, yaw || 0);
    }
    return null;
  };
})(typeof window !== 'undefined' ? window : globalThis);
