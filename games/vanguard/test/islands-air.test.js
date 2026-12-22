// Islands air, pure flight physics (run: node --test games/vanguard/test/islands-air.test.js)
// Plane take-off / stall / landing, helicopter hover and collective, rocket launch timing, parachute and falls.
const test = require('node:test');
const assert = require('node:assert');

require('../js/islands/vehicles.js');
require('../js/islands/air.js');
const A = globalThis.VG.Air, V = globalThis.VG.Vehicles;
const DT = 1 / 60;

// flat ground at y = 5 (the runway), optional boxes and sea
function env(o) {
  o = o || {};
  const boxes = o.boxes || [];
  return {
    ground: o.ground || (() => 5),
    water: o.water || (() => -5),
    boxes: (x0, z0, x1, z1) => boxes.filter(b => b.x1 >= x0 && b.x0 <= x1 && b.z1 >= z0 && b.z0 <= z1),
    bounds: { x0: -2600, x1: 2600, z0: -2600, z1: 2600 },
  };
}
function fly(v, inp, secs, e, stepFn) {
  const f = stepFn || (v.kind === 'heli' ? A.heliStep : A.planeStep);
  let worst = 0;
  for (let i = 0; i < Math.round(secs / DT); i++) {
    const p = typeof inp === 'function' ? inp(v, i * DT) : inp;
    worst = Math.max(worst, f(v, p, DT, e));
    if (v.crashed) break;
  }
  return worst;
}

test('aircraft are vehicle kinds with full specs', () => {
  for (const k of ['plane', 'heli', 'rocket']) {
    const s = V.KINDS[k];
    assert.ok(s && s.air === k, k);
    for (const f of ['len', 'wid', 'hgt', 'mass', 'hp', 'cam', 'max']) assert.ok(s[f] > 0, k + '.' + f);
  }
});

test('plane: accelerates down the runway and lifts off only above the rotation speed', () => {
  const v = A.makeAir('plane', -1800, 5, -170, -Math.PI / 2), e = env(), s = v.spec;
  // full throttle, stick held back from the start: stays on the wheels until fast enough
  let liftSpeed = 0;
  fly(v, (pl) => { if (!pl.onGround && !liftSpeed) liftSpeed = pl.speed; return { throttle: 1, pitch: 1 }; }, 25, e);
  assert.ok(liftSpeed > s.vRot, 'lift-off at ' + liftSpeed.toFixed(1) + ' m/s (rotation ' + s.vRot + ')');
  assert.ok(liftSpeed < s.vRot + 8, 'not much later than the rotation speed: ' + liftSpeed.toFixed(1));
  assert.ok(!v.onGround && v.pos.y > 40, 'climbing: ' + v.pos.y.toFixed(1));
  assert.ok(v.pos.x > -1800 + 300, 'rolled east along the runway (yaw -pi/2 faces +x): ' + v.pos.x.toFixed(0));
  assert.ok(Math.abs(v.pos.z + 170) < 1, 'straight');
  assert.ok(!v.crashed);
});

test('plane: slow taxi never leaves the ground, even with the stick back', () => {
  const v = A.makeAir('plane', 0, 5, 0, 0), e = env();
  fly(v, { throttle: 0.25, pitch: 1 }, 30, e);
  assert.ok(v.onGround && Math.abs(v.pos.y - 5) < 1e-6, 'on the wheels');
  assert.ok(v.speed < v.spec.vRot, 'below rotation speed: ' + v.speed.toFixed(1));
});

test('plane: holds level flight at cruise and reaches its top speed, not more', () => {
  const v = A.makeAir('plane', 0, 300, 0, 0), e = env();
  v.onGround = false; v.speed = 45;
  fly(v, { throttle: 1 }, 60, e);
  assert.ok(v.speed > v.spec.vmax * 0.9 && v.speed <= v.spec.vmax + 0.5, 'top speed ' + v.speed.toFixed(1));
  assert.ok(Math.abs(v.pos.y - 300) < 25, 'about level: ' + v.pos.y.toFixed(1));
  assert.ok(!v.stall);
});

test('plane: too slow in the air it stalls, the nose drops and it loses height', () => {
  const v = A.makeAir('plane', 0, 400, 0, 0), e = env();
  v.onGround = false; v.speed = 18; v.pitch = 0.3;
  fly(v, { throttle: 0, pitch: 1 }, 1, e); // pulling back does not save it
  assert.ok(v.stall, 'stalled');
  const y0 = v.pos.y;
  fly(v, { throttle: 0, pitch: 1 }, 3, e);
  assert.ok(v.pitch < 0, 'nose dropped: ' + v.pitch.toFixed(2));
  assert.ok(v.pos.y < y0 - 15, 'sinking: ' + (y0 - v.pos.y).toFixed(1) + ' m');
  // nose down, throttle up: speed builds and it flies again
  fly(v, { throttle: 1, pitch: 0 }, 6, e);
  assert.ok(!v.stall && v.speed > v.spec.vStall, 'recovered at ' + v.speed.toFixed(1));
  assert.ok(!v.crashed && v.pos.y > 100, 'still well above the ground: ' + v.pos.y.toFixed(0));
});

test('plane: banks and turns, then levels its wings by itself', () => {
  const v = A.makeAir('plane', 0, 300, 0, 0), e = env();
  v.onGround = false; v.speed = 50; v.thr = 0.8;
  const yaw0 = v.yaw;
  fly(v, { throttle: 0.8, roll: 1 }, 1.5, e);
  assert.ok(v.bank > 0.5, 'banked right: ' + v.bank.toFixed(2));
  fly(v, { throttle: 0.8, roll: 0 }, 4, e);
  assert.ok(v.yaw < yaw0 - 0.2, 'turned right (yaw decreases): ' + (yaw0 - v.yaw).toFixed(2));
  assert.ok(Math.abs(v.bank) < 0.1, 'wings level again: ' + v.bank.toFixed(2));
});

test('plane: a gentle approach lands on the runway; a dive crashes', () => {
  const v = A.makeAir('plane', 0, 45, 0, 0), e = env();
  v.onGround = false; v.speed = 34;
  // shallow descent on low throttle: the nose set for about 2.5 m/s down, 0.8 m/s over the last metres; then brakes
  let landed = 0;
  const cl = (x, a, b) => Math.max(a, Math.min(b, x));
  fly(v, (pl) => {
    if (pl.landed) landed = pl.landed;
    if (pl.onGround) return { throttle: 0, brake: true };
    const want = cl(((pl.pos.y - 5 > 4 ? -2.5 : -0.8) - pl.vy) * 0.04, -0.1, 0.2);
    return { throttle: 0.2, pitch: cl((want - pl.pitch) * 6, -1, 1) };
  }, 60, e);
  assert.ok(!v.crashed, 'no crash (' + v.crashed + ')');
  assert.ok(landed > 0 && landed < 7, 'touched down at ' + landed.toFixed(2) + ' m/s sink');
  assert.ok(v.onGround && v.speed < 0.5, 'stopped on the wheels: ' + v.speed.toFixed(2));
  assert.ok(Math.abs(v.pos.y - 5) < 1e-6);
  // dive into the ground
  const d = A.makeAir('plane', 0, 80, 0, 0);
  d.onGround = false; d.speed = 50; d.pitch = -0.7;
  const imp = fly(d, { throttle: 1 }, 10, e);
  assert.strictEqual(d.crashed, 'ground');
  assert.ok(imp > 20, 'hard impact ' + imp.toFixed(1));
  assert.ok(d.pos.y >= 5 - 1e-6, 'never under the ground');
});

test('plane: flying into a building is a crash; taxiing into it just stops', () => {
  const wall = { x0: -20, x1: 20, z0: -60, z1: -40, y0: 0, y1: 60 };
  const v = A.makeAir('plane', 0, 30, 0, 0), e = env({ boxes: [wall] });
  v.onGround = false; v.speed = 50; v.thr = 1;
  fly(v, { throttle: 1 }, 3, e);
  assert.strictEqual(v.crashed, 'wall');
  assert.ok(v.pos.z > -40 - 0.01 - 5, 'did not pass through: ' + v.pos.z.toFixed(1));
  const t = A.makeAir('plane', 0, 5, -25, 0);
  fly(t, { throttle: 0.1 }, 20, e);
  assert.ok(!t.crashed, 'slow bump is not a crash');
  assert.ok(t.pos.z > -40, 'stopped at the wall: ' + t.pos.z.toFixed(1));
});

test('plane: the world edge turns it back', () => {
  const v = A.makeAir('plane', 0, 300, 2300, Math.PI); // heading +z, toward the south edge
  const e = env();
  v.onGround = false; v.speed = 60; v.thr = 1;
  fly(v, { throttle: 1 }, 60, e);
  assert.ok(v.pos.z < 2600 - 30 + 1e-6, 'inside the bounds: ' + v.pos.z.toFixed(0));
  assert.ok(v.pos.z < 2400, 'turned back: ' + v.pos.z.toFixed(0));
});

test('helicopter: spools up, lifts off, hovers steadily with hover assist', () => {
  const v = A.makeAir('heli', 0, 5, 0, 0), e = env();
  fly(v, { crew: true }, 2, e);
  assert.ok(v.onGround, 'no lift without collective / spool');
  fly(v, { crew: true, lift: 1 }, 6, e);
  assert.ok(!v.onGround && v.pos.y > 5 + 20, 'climbed: ' + (v.pos.y - 5).toFixed(1));
  // release everything: holds the height
  fly(v, { crew: true }, 2, e);
  const y0 = v.pos.y, x0 = v.pos.x, z0 = v.pos.z;
  let maxDev = 0;
  fly(v, (h) => { maxDev = Math.max(maxDev, Math.abs(h.pos.y - y0)); return { crew: true }; }, 10, e);
  assert.ok(maxDev < 1, 'height held within 1 m: ' + maxDev.toFixed(2));
  assert.ok(Math.hypot(v.pos.x - x0, v.pos.z - z0) < 1, 'stays put');
  assert.ok(Math.abs(v.vy) < 0.2);
});

test('helicopter: collective climbs and descends at about the asked rate; cyclic flies it forward', () => {
  const v = A.makeAir('heli', 0, 100, 0, 0), e = env();
  v.onGround = false; v.spool = 1;
  fly(v, { crew: true, lift: 1 }, 4, e);
  assert.ok(Math.abs(v.vy - v.spec.climb) < 1, 'climb rate ' + v.vy.toFixed(1));
  fly(v, { crew: true, lift: -1 }, 4, e);
  assert.ok(v.vy < -v.spec.climb * 0.6, 'descent rate ' + v.vy.toFixed(1));
  fly(v, { crew: true }, 3, e);
  const z0 = v.pos.z;
  fly(v, { crew: true, fwd: 1 }, 10, e);
  assert.ok(v.pos.z < z0 - 100, 'flew forward (-z): ' + (z0 - v.pos.z).toFixed(0));
  assert.ok(v.speed > 20 && v.speed < v.spec.max + 1, 'speed ' + v.speed.toFixed(1));
  fly(v, { crew: true }, 6, e);
  assert.ok(Math.hypot(v.vx, v.vz) < 2, 'hover assist braked: ' + Math.hypot(v.vx, v.vz).toFixed(2));
});

test('helicopter: lands softly on a roof top and rests there; drops when nobody flies it', () => {
  const roof = { x0: -15, x1: 15, z0: -15, z1: 15, y0: 0, y1: 40 };
  const ground = (x, z, y) => (x > roof.x0 && x < roof.x1 && z > roof.z0 && z < roof.z1 && y >= roof.y1 - 1 ? roof.y1 : 5);
  const e = env({ ground });
  const v = A.makeAir('heli', 0, 60, 0, 0);
  v.onGround = false; v.spool = 1;
  let land = 0;
  fly(v, (h) => { if (h.landed) land = h.landed; return { crew: true, lift: -0.6 }; }, 10, e);
  assert.ok(v.onGround && Math.abs(v.pos.y - 40) < 1e-6, 'on the roof at ' + v.pos.y.toFixed(2));
  assert.ok(land > 0 && land < 6 && !v.crashed, 'soft landing ' + land.toFixed(2));
  fly(v, { crew: true }, 3, e);
  assert.ok(v.onGround && Math.abs(v.pos.y - 40) < 1e-6, 'rests');
  // full 'down' all the way to the ground: the landing assist flares it
  const g = A.makeAir('heli', 50, 80, 50, 0);
  g.onGround = false; g.spool = 1;
  let gl = 0;
  fly(g, (h) => { if (h.landed) gl = h.landed; return { crew: true, lift: -1 }; }, 30, e);
  assert.ok(g.onGround && !g.crashed && gl > 0 && gl < 3, 'assisted touchdown ' + gl.toFixed(2));
  // nobody at the controls in the air: it falls and crashes
  const f = A.makeAir('heli', 0, 120, 100, 0);
  f.onGround = false; f.spool = 1;
  fly(f, {}, 20, e);
  assert.strictEqual(f.crashed, 'ground');
  assert.ok(f.pos.y >= 5 - 1e-6);
});

test('rocket: countdown, engines on the pad, liftoff, eject height, gone', () => {
  const r = A.makeAir('rocket', 0, 18, 0, 0);
  assert.ok(A.rocketBoard(r) && r.phase === 'count');
  assert.ok(!A.rocketBoard(r), 'cannot board twice');
  const events = [];
  let t = 0;
  for (let i = 0; i < 120 * 60 && r.phase !== 'gone'; i++) {
    t += DT;
    const ev = A.rocketStep(r, DT);
    if (ev) events.push([ev, +t.toFixed(2), Math.round(r.h)]);
  }
  const at = (n) => events.find(e => e[0] === n);
  assert.deepStrictEqual(events.map(e => e[0]), ['ignite', 'liftoff', 'eject', 'gone']);
  assert.ok(Math.abs(at('ignite')[1] - A.ROCKET.COUNT) < 0.05, 'ignition at T-0 (10 s)');
  assert.ok(Math.abs(at('liftoff')[1] - A.ROCKET.COUNT - A.ROCKET.HOLD) < 0.05, 'liftoff 2.5 s later');
  assert.ok(at('eject')[1] > 20 && at('eject')[1] < 32, 'at the eject height ' + at('eject')[1] + ' s');
  assert.ok(at('gone')[1] < 60, 'out of sight within a minute: ' + at('gone')[1]);
  assert.ok(r.drift > 50, 'leaned over toward the sea: ' + r.drift.toFixed(0) + ' m');
  // abort only during the countdown; eject only once climbing
  const b = A.makeAir('rocket', 0, 18, 0, 0);
  A.rocketBoard(b); A.rocketStep(b, 3);
  assert.ok(!A.canEject(b) && A.rocketAbort(b) && b.phase === 'idle');
  A.rocketBoard(b); A.rocketStep(b, 10.01); A.rocketStep(b, 2.6);
  assert.strictEqual(b.phase, 'climb');
  assert.ok(!A.canEject(b) && !A.rocketAbort(b));
  A.rocketStep(b, 2.1);
  assert.ok(A.canEject(b));
});

test('parachute: descent rate stays bounded under the canopy and it lands upright and softly', () => {
  const c = A.makeChute(0, 300, 0, 10, -20, 0, 0), ground = () => 5;
  let landed = 0, maxSink = 0;
  for (let i = 0; i < 300 * 60 && !landed; i++) {
    landed = A.chuteStep(c, { open: i === 30 }, DT, ground);
    if (c.openT >= 1) maxSink = Math.max(maxSink, -c.vy);
  }
  assert.ok(c.open && c.landed && c.upright, 'landed upright');
  assert.ok(maxSink < A.CHUTE.SINK + 0.5, 'steady sink under the canopy ' + maxSink.toFixed(2));
  assert.ok(landed < 7 && A.fallDamage(landed, false) === 0, 'soft landing ' + landed.toFixed(2));
  assert.ok(Math.abs(c.pos.y - 5) < 1e-6);
  // flare slows the sink, W speeds up the glide; A/D turn
  const d = A.makeChute(0, 300, 0, 0, -5, 0, 0);
  for (let i = 0; i < 120; i++) A.chuteStep(d, { open: true }, DT, ground);
  for (let i = 0; i < 180; i++) A.chuteStep(d, { fwd: -1 }, DT, ground);
  assert.ok(-d.vy < A.CHUTE.SINK - 1, 'flare sink ' + (-d.vy).toFixed(2));
  for (let i = 0; i < 180; i++) A.chuteStep(d, { fwd: 1, turn: 1 }, DT, ground);
  assert.ok(Math.hypot(d.vx, d.vz) > A.CHUTE.GLIDE, 'faster glide');
  assert.ok(d.yaw < -1, 'turned right: ' + d.yaw.toFixed(2));
});

test('a fall from 100 m kills without a parachute and is safe with one', () => {
  const ground = () => 0;
  // game gravity (17 m/s², no drag) for a jump off a roof: impact speed
  const vGame = Math.sqrt(2 * 17 * 100);
  assert.ok(A.fallDamage(vGame, false) >= 100, 'player physics fall: ' + A.fallDamage(vGame, false).toFixed(0));
  // free fall (with drag) from 100 m, never opened
  const c = A.makeChute(0, 100, 0, 0, 0, 0, 0);
  let imp = 0;
  for (let i = 0; i < 60 * 60 && !imp; i++) imp = A.chuteStep(c, {}, DT, ground);
  assert.ok(A.fallDamage(imp, false) >= 100, 'free fall impact ' + imp.toFixed(1) + ' m/s');
  // opened at once from 100 m
  const o = A.makeChute(0, 100, 0, 0, -8, 0, 0);
  imp = 0;
  for (let i = 0; i < 120 * 60 && !imp; i++) imp = A.chuteStep(o, { open: true }, DT, ground);
  assert.strictEqual(A.fallDamage(imp, false), 0, 'canopy landing ' + imp.toFixed(1) + ' m/s');
  // opened late (from 30 m at 20 m/s) still slows enough to survive
  const l = A.makeChute(0, 30, 0, 0, -20, 0, 0);
  imp = 0;
  for (let i = 0; i < 120 * 60 && !imp; i++) imp = A.chuteStep(l, { open: true }, DT, ground);
  assert.ok(A.fallDamage(imp, false) < 100, 'late opening survivable: ' + imp.toFixed(1) + ' m/s');
  // small drops and deep water are fine
  assert.strictEqual(A.fallDamage(Math.sqrt(2 * 17 * 3), false), 0, 'a 3 m drop');
  assert.strictEqual(A.fallDamage(Math.sqrt(2 * 17 * 25), true), 0, '25 m into deep water');
});
