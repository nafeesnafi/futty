// Islands big planes (airliner, cargo) and the plane specs: take-off within the runway, climb-out, rough ground.
// run: node --test games/vanguard/test/islands-air-big.test.js
const test = require('node:test');
const assert = require('node:assert');

require('../js/islands/vehicles.js');
require('../js/islands/air.js');
const A = globalThis.VG.Air, V = globalThis.VG.Vehicles;
const DT = 1 / 60;
const RUNWAY = 800; // world.js: RUNWAY.x1 - RUNWAY.x0

function env(paved) {
  return { ground: () => 5, water: () => -5, boxes: () => [], bounds: { x0: -2600, x1: 2600, z0: -2600, z1: 2600 }, paved: paved || (() => true) };
}
// what driveAir sends with W held on the ground (throttle up, nose up past vRot), W released once airborne
function takeoff(kind, e, secs) {
  const v = A.makeAir(kind, -1000, 5, 0, -Math.PI / 2), s = v.spec;
  let dist = 0, liftV = 0;
  for (let i = 0; i < Math.round((secs || 40) / DT); i++) {
    const inp = v.onGround ? { thr: 1, pitch: v.speed > s.vRot ? 0.8 : 0 } : { thr: 1, pitch: 0 };
    A.planeStep(v, inp, DT, e);
    if (!v.onGround && !dist) { dist = v.pos.x + 1000; liftV = v.speed; }
    if (v.crashed) break;
  }
  return { v, dist, liftV };
}

test('big planes are plane-type vehicle kinds', () => {
  for (const k of ['plane', 'airliner', 'cargo']) {
    const s = V.KINDS[k];
    assert.ok(s && s.air === 'plane', k);
    for (const f of ['len', 'wid', 'hgt', 'span', 'mass', 'hp', 'cam', 'thrust', 'vmax', 'vLift', 'vRot', 'vStall']) assert.ok(s[f] > 0, k + '.' + f);
    assert.ok(A.isPlane({ spec: s }));
  }
  const L = A.SPECS.airliner, C = A.SPECS.cargo, S = A.SPECS.plane;
  assert.ok(L.vRot >= 65 && L.vRot <= 80, 'airliner rotation speed ' + L.vRot);
  assert.ok(L.vmax > S.vmax && L.vmax > C.vmax, 'the jet is the fastest');
  for (const B of [L, C]) {
    assert.ok(B.thrust < S.thrust && B.pitchRate < S.pitchRate && B.rollRate < S.rollRate, 'heavier and slower to manoeuvre');
    assert.ok(B.cam > S.cam * 2, 'chase camera scaled to size');
    // it can unstick at the rotation speed with the nose at the ground pitch cap
    assert.ok(B.vLift <= B.vRot * Math.sqrt(1 + 1.6 * B.pitchCap) + 0.5, 'vLift reachable on the roll');
  }
});

for (const k of ['plane', 'airliner', 'cargo']) {
  test(k + ': takes off within the runway (W held) and keeps climbing', () => {
    const { v, dist, liftV } = takeoff(k, env());
    console.log(`  ${k}: lift-off after ${dist.toFixed(0)} m at ${(liftV * 3.6).toFixed(0)} km/h (runway ${RUNWAY} m), alt ${v.pos.y.toFixed(0)} m`);
    assert.ok(dist > 0, 'left the ground');
    assert.ok(dist < RUNWAY * 0.8, 'roll ' + dist.toFixed(0) + ' m within 80% of the runway');
    assert.ok(liftV >= v.spec.vRot - 0.5, 'not before rotation speed');
    assert.ok(!v.crashed && !v.onGround && v.pos.y > 60, 'climbing: ' + v.pos.y.toFixed(1));
  });
}

test('big planes: off the paved surfaces the roll bogs down (no take-off from grass in a runway length)', () => {
  for (const k of ['airliner', 'cargo']) {
    const { dist } = takeoff(k, env(() => false), 30);
    assert.ok(!dist || dist > RUNWAY * 1.2, k + ' grass roll ' + dist.toFixed(0));
  }
  const { dist } = takeoff('plane', env(() => false), 30); // the small plane does not care
  assert.ok(dist > 0 && dist < RUNWAY * 0.5);
});

test('airliner: level flight is fast, and a gentle landing does not crash', () => {
  const v = A.makeAir('airliner', 0, 400, 0, 0), e = env();
  v.onGround = false; v.speed = 120; v.thr = 1;
  for (let i = 0; i < 60 * 40; i++) A.planeStep(v, { thr: 1, pitch: v.pitch > 0.02 ? -0.3 : v.pitch < -0.02 ? 0.3 : 0 }, DT, e);
  assert.ok(v.speed > 135, 'top speed ' + v.speed.toFixed(1));
  // approach: idle-ish power, nose slightly up, sink onto the ground
  const w = A.makeAir('airliner', 0, 30, 0, 0);
  w.onGround = false; w.speed = 75; w.thr = 0.35; w.pitch = -0.03;
  let t = 0;
  while (!w.onGround && t < 60) { A.planeStep(w, { thr: 0, pitch: w.pitch < -0.04 ? 0.4 : w.pitch > 0.02 ? -0.3 : 0 }, DT, e); t += DT; }
  assert.ok(w.onGround && !w.crashed, 'landed: ' + w.crashed);
});
