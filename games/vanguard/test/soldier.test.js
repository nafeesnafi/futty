// Pure soldier animation maths from js/bots.js (no THREE / DOM needed). Run: node --test games/vanguard/test/soldier.test.js
const test = require('node:test');
const assert = require('node:assert');
const P = require('../js/bots.js');

const NUMS = ['hipX', 'hipY', 'hipZ', 'hipRx', 'hipRy', 'hipRz', 'spineRx', 'spineRy', 'spineRz', 'chestRx', 'chestRy', 'chestRz',
  'headRx', 'headRy', 'headRz', 'gunRx', 'gunRy', 'gunRz', 'gunX', 'gunY', 'gunZ'];
function allFinite(o) {
  for (const k of NUMS) assert.ok(Number.isFinite(o[k]), k + ' finite: ' + o[k]);
  for (const k of ['footL', 'footR', 'handL', 'handR']) for (const v of o[k]) assert.ok(Number.isFinite(v), k);
  for (const v of o.footPitch) assert.ok(Number.isFinite(v));
}
const rand = (a, b) => a + Math.random() * (b - a);

test('pose is finite and bounded for random and garbage states', () => {
  for (let i = 0; i < 3000; i++) {
    const st = { phase: rand(-50, 50), speed: rand(-2, 15), fwd: rand(-1.5, 1.5), side: rand(-1.5, 1.5), crouch: rand(-0.5, 1.5), aim: rand(0, 1),
      sprint: rand(0, 1), lean: i % 7 ? rand(-2, 2) : undefined, pitch: rand(-3, 3), flinch: rand(0, 1), dead: rand(0, 1), armed: i % 3 > 0,
      surrender: i % 11 ? 0 : 1, time: rand(0, 1e5) };
    const o = P.pose(st);
    allFinite(o);
    for (const k of ['hipRx', 'hipRy', 'hipRz', 'spineRx', 'spineRy', 'spineRz', 'chestRx', 'chestRy', 'chestRz', 'headRx', 'headRy', 'headRz', 'gunRx', 'gunRy', 'gunRz'])
      assert.ok(Math.abs(o[k]) < 2.2, k + ' bounded: ' + o[k]);
    for (const f of [o.footL, o.footR]) { assert.ok(f[1] >= 0.07 && f[1] < 0.5, 'ankle height ' + f[1]); assert.ok(Math.abs(f[2]) < 0.7); }
    assert.ok(o.hipY <= 0.05 && o.hipY > -0.8, 'hip drop ' + o.hipY);
  }
  allFinite(P.pose({ phase: NaN, speed: Infinity, lean: NaN, pitch: undefined, crouch: null }));
  allFinite(P.pose({}));
  allFinite(P.pose());
});

test('lean: undefined is upright, right lean rolls the upper body to the right (negative z roll)', () => {
  const up = P.pose({ lean: undefined }), r = P.pose({ lean: 1 }), l = P.pose({ lean: -1 });
  assert.strictEqual(up.spineRz + up.chestRz, P.pose({ lean: 0 }).spineRz + P.pose({ lean: 0 }).chestRz);
  assert.ok(r.spineRz + r.chestRz < -0.3);
  assert.ok(l.spineRz + l.chestRz > 0.3);
});

test('crouch lowers the hips far enough for the 1.25 m hitbox', () => {
  const stand = P.pose({ crouch: 0 }), low = P.pose({ crouch: 1 });
  assert.ok(stand.hipY > -0.05);
  assert.ok(low.hipY < -0.45 && low.hipY > -0.6, 'crouch hip ' + low.hipY);
});

test('walking moves feet in opposite directions and lifts the swing foot', () => {
  let lifted = false;
  for (let ph = 0; ph < Math.PI * 2; ph += 0.2) {
    const o = P.pose({ phase: ph, speed: 3.8, fwd: 1 });
    assert.ok(o.footL[2] * o.footR[2] <= 1e-9 || Math.abs(o.footL[2] - o.footR[2]) > 0.05);
    if (o.footL[1] > 0.12 || o.footR[1] > 0.12) lifted = true;
  }
  assert.ok(lifted);
  const still = P.pose({ phase: 1.3, speed: 0 });
  assert.ok(Math.abs(still.footL[1] - 0.08) < 1e-9 && Math.abs(still.footL[2]) < 1e-9);
});

test('aim shoulders the gun level with the aim pitch; sprint lowers it', () => {
  assert.ok(Math.abs(P.pose({ aim: 1, pitch: 0.3 }).gunRx - 0.3) < 1e-9);
  assert.ok(P.pose({ sprint: 1, speed: 6.2 }).gunRx < -0.45);
});

test('ik2 keeps bone lengths and bends toward the pole', () => {
  const a = { x: 0, y: 0.92, z: 0 };
  for (let i = 0; i < 500; i++) {
    const t = { x: rand(-0.5, 0.5), y: rand(0, 0.9), z: rand(-0.5, 0.5) }, pole = { x: 0, y: 0, z: -1 };
    const j = P.ik2(a, t, 0.44, 0.4, pole);
    const l1 = Math.hypot(j.x - a.x, j.y - a.y, j.z - a.z);
    assert.ok(Math.abs(l1 - 0.44) < 1e-6, 'upper length ' + l1);
    const d = Math.hypot(t.x - a.x, t.y - a.y, t.z - a.z);
    if (d < 0.83 && d > 0.05) assert.ok(Math.abs(Math.hypot(t.x - j.x, t.y - j.y, t.z - j.z) - 0.4) < 1e-6);
  }
  const k = P.ik2(a, { x: 0, y: 0.3, z: 0 }, 0.44, 0.4, { x: 0, y: 0, z: -1 });
  assert.ok(k.z < -0.1, 'knee forward');
  const deg = P.ik2(a, a, 0.44, 0.4, { x: 0, y: 0, z: 0 });
  for (const v of [deg.x, deg.y, deg.z]) assert.ok(Number.isFinite(v));
});
