// Islands vehicles, pure physics step (run: node --test games/vanguard/test/islands-vehicles.test.js)
// V.step(v, input, dt, env) moves one vehicle; env gives the ground, the water depth, the sea surface and boxes.
const test = require('node:test');
const assert = require('node:assert');

require('../js/islands/vehicles.js');
const V = globalThis.VG.Vehicles;
const DT = 1 / 60;

// a flat world by default; options override any part
function env(o) {
  o = o || {};
  const boxes = o.boxes || [];
  return {
    ground: o.ground || (() => 0),
    water: o.water || (() => -1),
    waveAt: o.waveAt || (() => 0),
    boxes: (x0, z0, x1, z1) => boxes.filter(b => b.x1 >= x0 && b.x0 <= x1 && b.z1 >= z0 && b.z0 <= z1),
    vehicles: o.vehicles || [],
  };
}
function run(v, inp, secs, e) {
  let worst = 0;
  for (let i = 0; i < secs / DT; i++) worst = Math.max(worst, V.step(v, inp, DT, e));
  return worst;
}
const car = (x, y, z, yaw) => V.makeState('car', x || 0, y || 0, z || 0, yaw || 0);

test('every kind has a full spec; boats float, the rest drive', () => {
  for (const k of ['car', 'jeep', 'pickup', 'microbus', 'cng', 'rickshaw', 'speedboat', 'trawler']) {
    const s = V.KINDS[k];
    assert.ok(s, k);
    for (const f of ['max', 'acc', 'brake', 'rev', 'turn', 'grip', 'len', 'wid', 'hgt', 'wb', 'track', 'cam', 'mass', 'hp']) assert.ok(s[f] > 0, k + '.' + f);
    assert.strictEqual(!!s.boat, k === 'speedboat' || k === 'trawler', k + ' boat flag');
  }
});

test('a car accelerates to near its top speed, never past it, and quickly at first', () => {
  const v = car(), e = env(), s = v.spec;
  run(v, { throttle: 1 }, 4, e);
  assert.ok(v.speed > 22, '0 to 80 km/h in about 4 s: ' + v.speed.toFixed(1));
  run(v, { throttle: 1 }, 26, e);
  assert.ok(v.speed > s.max * 0.9 && v.speed <= s.max + 1e-6, 'top speed ' + v.speed.toFixed(1));
  assert.ok(v.pos.z < -500, 'moved forward (-z at yaw 0)');
  assert.ok(Math.abs(v.pos.x) < 1e-6, 'straight line');
  assert.ok(v.onGround && Math.abs(v.pos.y) < 1e-6, 'stays on the ground');
});

test('every land vehicle reaches at least 85% of its top speed on the flat', () => {
  for (const k of ['jeep', 'pickup', 'microbus', 'cng', 'rickshaw']) {
    const v = V.makeState(k, 0, 0, 0, 0);
    run(v, { throttle: 1 }, 40, env());
    assert.ok(v.speed > v.spec.max * 0.85 && v.speed <= v.spec.max + 1e-6, k + ' ' + v.speed.toFixed(1) + ' of ' + v.spec.max);
  }
});

test('brakes stop a fast car, then it reverses slowly; coasting slows it down', () => {
  const v = car(), e = env();
  run(v, { throttle: 1 }, 10, e);
  const z0 = v.pos.z, v0 = v.speed;
  let t = 0;
  while (v.speed > 0.05 && t < 10) { V.step(v, { throttle: -1 }, DT, e); t += DT; }
  assert.ok(t < v0 / v.spec.brake + 0.6, 'stopped in ' + t.toFixed(2) + ' s');
  assert.ok(z0 - v.pos.z < 60, 'stopping distance ' + (z0 - v.pos.z).toFixed(1));
  run(v, { throttle: -1 }, 6, e);
  assert.ok(v.speed < 0 && v.speed >= -v.spec.rev - 1e-6, 'reverse capped ' + v.speed.toFixed(2));
  const c = car(); run(c, { throttle: 1 }, 6, e); const s0 = c.speed;
  run(c, {}, 3, e);
  assert.ok(c.speed < s0 * 0.85 && c.speed > 0, 'coasting loses speed ' + s0.toFixed(1) + ' -> ' + c.speed.toFixed(1));
});

test('steering turns the car (right = yaw down), needs speed, and the handbrake makes it slide', () => {
  const e = env();
  const still = car(); run(still, { steer: 1 }, 1, e);
  assert.ok(Math.abs(still.yaw) < 1e-6, 'no turning on the spot');
  const v = car(); run(v, { throttle: 1 }, 3, e);
  const y0 = v.yaw; run(v, { throttle: 0.6, steer: 1 }, 1.5, e);
  assert.ok(y0 - v.yaw > 1, 'turned right by ' + (y0 - v.yaw).toFixed(2) + ' rad');
  const l = run(car(), {}, 0, e); // eslint helper no-op
  assert.strictEqual(l, 0);
  const slide = (hb) => {
    const c = car(); run(c, { throttle: 1 }, 4, e);
    let lat = 0;
    for (let i = 0; i < 60; i++) {
      V.step(c, { throttle: 0.5, steer: 1, handbrake: hb }, DT, e);
      lat = Math.max(lat, Math.abs(c.vx * Math.cos(c.yaw) - c.vz * Math.sin(c.yaw)));
    }
    return lat;
  };
  assert.ok(slide(true) > slide(false) * 1.5, 'drift: sideways speed with the handbrake ' + slide(true).toFixed(2) + ' vs ' + slide(false).toFixed(2));
});

test('climbs a slope slower than the flat, pitches nose up, and stays on the surface', () => {
  const ramp = (x, z) => Math.max(0, -z - 20) * 0.15; // rises toward -z (straight ahead at yaw 0)
  const up = car(), e = env({ ground: ramp });
  let under = 0, maxPitch = 0;
  for (let i = 0; i < 7 / DT; i++) {
    V.step(up, { throttle: 1 }, DT, e);
    if (up.pos.y < ramp(up.pos.x, up.pos.z) - 0.01) under++;
    maxPitch = Math.max(maxPitch, up.pitch);
  }
  const flat = car(); run(flat, { throttle: 1 }, 7, env());
  assert.strictEqual(under, 0, 'never below the ground');
  assert.ok(up.pos.y > 8, 'climbed to ' + up.pos.y.toFixed(1));
  assert.ok(up.speed < flat.speed - 2, 'slower uphill ' + up.speed.toFixed(1) + ' vs ' + flat.speed.toFixed(1));
  assert.ok(Math.abs(maxPitch - Math.atan(0.15)) < 0.05, 'nose up ' + maxPitch.toFixed(3));
  // downhill: rolls away with no throttle
  const down = car(0, ramp(0, -100), -100, Math.PI); // facing +z = downhill
  run(down, {}, 3, e);
  assert.ok(down.speed > 2 && down.pitch < -0.1, 'rolls downhill ' + down.speed.toFixed(2));
});

test('a bridge deck is driven on through groundAt(x, z, y) (deck only from just below it)', () => {
  const deck = (x, z, y) => (Math.abs(x) < 8 && z < -10 && z > -200 && (y === undefined || y >= 6 - 2.2) ? 6 : -4);
  const v = car(0, 6, -12, 0), e = env({ ground: deck });
  run(v, { throttle: 1 }, 4, e);
  assert.ok(v.pos.z < -60 && Math.abs(v.pos.y - 6) < 0.05, 'on the deck at ' + v.pos.y.toFixed(2));
});

test('stops at a wall and reports the impact speed; no tunnelling at full speed', () => {
  const wall = { x0: -10, x1: 10, z0: -61, z1: -60, y0: -1, y1: 3 };
  const v = car(), e = env({ boxes: [wall] });
  let worst = 0;
  for (let i = 0; i < 8 / DT; i++) worst = Math.max(worst, V.step(v, { throttle: 1 }, DT, e));
  assert.ok(worst > 15, 'impact ' + worst.toFixed(1));
  assert.ok(v.pos.z > -60 + v.spec.wid * 0.5 - 0.05, 'front stays out of the wall: ' + v.pos.z.toFixed(2));
  assert.ok(Math.abs(v.speed) < 3, 'stopped ' + v.speed.toFixed(2));
  assert.ok(V.crashDamage(v.spec, worst) > 0 && V.crashDamage(v.spec, 30) < v.spec.hp * 2, 'damage scale');
  // a thin railing at top speed
  const rail = { x0: -10, x1: 10, z0: -400.1, z1: -400, y0: -1, y1: 2 };
  const f = car(); f.vz = -38; f.speed = 38;
  run(f, { throttle: 1 }, 15, env({ boxes: [rail] }));
  assert.ok(f.pos.z > -400, 'no tunnelling ' + f.pos.z.toFixed(1));
  // curbs (low boxes) are driven over, and things above the roof passed under
  const curb = { x0: -10, x1: 10, z0: -31, z1: -30, y0: 0, y1: 0.2 }, sign = { x0: -10, x1: 10, z0: -41, z1: -40, y0: 3, y1: 4 };
  const c = car(); run(c, { throttle: 1 }, 6, env({ boxes: [curb, sign] }));
  assert.ok(c.pos.z < -60, 'over the curb and under the sign');
});

test('hits another vehicle: pushes it, shares the knock by mass', () => {
  const parked = V.makeState('rickshaw', 0, 0, -40, 0);
  const v = car(), e = env({ vehicles: [parked] });
  e.vehicles.push(v);
  let worst = 0;
  for (let i = 0; i < 6 / DT && !parked.knock; i++) worst = Math.max(worst, V.step(v, { throttle: 1 }, DT, e));
  assert.ok(parked.knock > 0, 'the rickshaw felt it');
  assert.ok(Math.hypot(parked.vx, parked.vz) > 3, 'and was pushed');
  assert.ok(parked.knock > worst, 'the light one takes the bigger jolt ' + parked.knock.toFixed(1) + ' vs ' + worst.toFixed(1));
  const d = Math.hypot(v.pos.x - parked.pos.x, v.pos.z - parked.pos.z);
  assert.ok(d > 1.2, 'not inside each other ' + d.toFixed(2));
});

test('falls when the ground drops away and lands without sinking in', () => {
  const cliff = (x, z) => (z > -50 ? 10 : 0);
  const v = car(0, 10, 0, 0), e = env({ ground: cliff });
  run(v, { throttle: 1 }, 2.5, e);
  let air = false, landed = 0;
  for (let i = 0; i < 4 / DT; i++) {
    V.step(v, { throttle: 1 }, DT, e);
    if (!v.onGround) air = true;
    if (v.land) landed = v.land;
    assert.ok(v.pos.y >= cliff(v.pos.x, v.pos.z) - 1e-6, 'never under the ground');
  }
  assert.ok(air, 'went airborne off the edge');
  assert.ok(landed > 5 && v.onGround && Math.abs(v.pos.y) < 1e-6, 'landed hard ' + landed.toFixed(1));
});

test('a car driven into deep water floods and stops on the bottom', () => {
  const shore = (x, z) => (z > -40 ? 1 : -3); // 3 m deep past z = -40
  const v = car(0, 1, 0, 0), e = env({ ground: shore, water: (x, z) => -shore(x, z) });
  run(v, { throttle: 1 }, 10, e);
  assert.ok(v.sunk, 'engine flooded');
  assert.ok(Math.abs(v.pos.y + 3) < 0.05, 'on the sea floor ' + v.pos.y.toFixed(2));
  const z = v.pos.z;
  run(v, { throttle: 1 }, 5, e);
  assert.ok(Math.abs(v.pos.z - z) < 3 && Math.abs(v.speed) < 0.5, 'a flooded engine does nothing');
  // shallow water only slows it
  const wade = (x, z) => (z > -40 ? 0 : -0.5);
  const w = car(0, 0, 0, 0), dry = car();
  run(w, { throttle: 1 }, 10, env({ ground: wade, water: (x, z) => -wade(x, z) }));
  run(dry, { throttle: 1 }, 10, env());
  assert.ok(!w.sunk && w.speed < dry.speed * 0.8, 'wading is slow ' + w.speed.toFixed(1));
});

test('a boat floats on the swell, reaches its top speed and turns', () => {
  const wave = (x, z) => 0.4 * Math.sin(x * 0.05 + z * 0.03);
  const deep = { ground: () => -20, water: () => 20, waveAt: wave };
  const b = V.makeState('speedboat', 0, 0, 0, 0), e = env(deep);
  run(b, { throttle: 1 }, 20, e);
  assert.ok(b.afloat, 'afloat');
  assert.ok(b.speed > b.spec.max * 0.85, 'top speed ' + b.speed.toFixed(1));
  const hl = b.spec.len * 0.4;
  assert.ok(Math.abs(b.pos.y - (wave(b.pos.x, b.pos.z) - b.spec.draft)) < 0.6, 'rides the waves: y ' + b.pos.y.toFixed(2));
  const y0 = b.yaw; run(b, { throttle: 1, steer: -1 }, 3, e);
  assert.ok(b.yaw - y0 > 0.8, 'turns left ' + (b.yaw - y0).toFixed(2));
  assert.ok(hl > 0);
  const t = V.makeState('trawler', 0, 0, 0, 0);
  run(t, { throttle: 1 }, 30, e);
  assert.ok(t.afloat && t.speed > t.spec.max * 0.8 && t.speed <= t.spec.max + 1e-6, 'the trawler chugs along ' + t.speed.toFixed(1));
});

test('a boat runs aground in the shallows, stays above the bed and can back out', () => {
  const bed = (x, z) => Math.min(-6, 0) + Math.max(0, -z - 50) * 0.08; // rises toward -z, shallow past ~z -115
  const e = env({ ground: bed, water: (x, z) => -bed(x, z), waveAt: () => 0 });
  const b = V.makeState('speedboat', 0, 0, 0, 0);
  for (let i = 0; i < 25 / DT; i++) {
    V.step(b, { throttle: 1 }, DT, e);
    assert.ok(b.pos.y >= bed(b.pos.x, b.pos.z) - 0.2, 'not through the sea floor');
  }
  assert.ok(!b.afloat, 'aground');
  assert.ok(Math.abs(b.speed) < 0.5, 'stuck ' + b.speed.toFixed(2));
  assert.ok(b.pos.z > -200, 'did not sail up the beach ' + b.pos.z.toFixed(1));
  if (b.shallow) {
    const z0 = b.pos.z; run(b, { throttle: -1 }, 6, e);
    assert.ok(b.pos.z > z0 + 1, 'reverses out of the shallows');
  }
});

test('a destroyed vehicle has no power; NaN never escapes', () => {
  const v = car(); v.health = 0;
  run(v, { throttle: 1 }, 3, env());
  assert.strictEqual(v.speed, 0);
  const n = car(); run(n, { throttle: 1 }, 1, env());
  const bad = env({ ground: () => NaN });
  V.step(n, { throttle: 1 }, DT, bad);
  assert.ok(Number.isFinite(n.pos.x) && Number.isFinite(n.pos.y) && Number.isFinite(n.pos.z), 'position stays finite');
});

test('flies over a sharp crest at speed, not on a steady climb', () => {
  // a 4 m hump: up at 25% then straight down
  const hump = (x, z) => { const d = -z - 100; return d < 0 || d > 32 ? 0 : d < 16 ? d * 0.25 : (32 - d) * 0.25; };
  const v = car(), e = env({ ground: hump });
  let air = 0;
  for (let i = 0; i < 8 / DT; i++) { V.step(v, { throttle: 1 }, DT, e); if (!v.onGround) air++; }
  assert.ok(air > 6, 'airborne for ' + air + ' frames');
  const climb = car(); let air2 = 0;
  const ramp = (x, z) => Math.max(0, -z - 20) * 0.15;
  for (let i = 0; i < 12 / DT; i++) { V.step(climb, { throttle: 1 }, DT, env({ ground: ramp })); if (!climb.onGround) air2++; }
  assert.ok(air2 < 3, 'a steady climb keeps the wheels down (' + air2 + ')');
});
