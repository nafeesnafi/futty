// node --test games/vanguard/test/move*.test.js
const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./move-helpers');

function world(boxes) {
  const VG = load(['physics.js']);
  const P = VG.Phys;
  P.reset();
  for (const b of boxes) P.add(Object.assign({ mat: 'concrete' }, b));
  return P;
}
// a wall-like box across the X axis, its near face at z = -1 (player at the origin looks down -Z)
const across = (h, thick, y0) => ({ x0: -3, x1: 3, y0: y0 || 0, y1: h, z0: -1 - thick, z1: -1 });

test('barrier 1.0 m, thin: low ledge (vault)', () => {
  const P = world([across(1.0, 0.3)]);
  const L = P.ledgeAt(0, 0, 0, 0, -1, 2.7);
  assert.ok(L);
  assert.ok(Math.abs(L.top - 1.0) < 1e-6, 'top ' + L.top);
  assert.ok(Math.abs(L.thick - 0.3) <= 0.06, 'thick ' + L.thick);
  assert.ok(Math.abs(L.dist - 1) < 0.01, 'dist ' + L.dist);
  assert.strictEqual(L.beyond, 0);
});

test('jersey barrier (two stacked boxes) is measured at its top part', () => {
  const P = world([
    { x0: -3, x1: 3, y0: 0, y1: 0.35, z0: -1.64, z1: -1 },
    { x0: -3, x1: 3, y0: 0.35, y1: 1.1, z0: -1.48, z1: -1.16 },
  ]);
  const L = P.ledgeAt(0, 0, -0.62, 0, -1, 2.7); // blocked by the wide base, 0.35 m from its face
  assert.ok(L);
  assert.ok(Math.abs(L.top - 1.1) < 1e-6);
  assert.ok(L.thick <= 0.4 && L.thick >= 0.25, 'thick ' + L.thick);
});

test('container 2.6 m: high ledge (mantle) with full depth', () => {
  const P = world([across(2.6, 2.44)]);
  const L = P.ledgeAt(0, 0, 0, 0, -1, 2.7);
  assert.ok(L);
  assert.ok(Math.abs(L.top - 2.6) < 1e-6);
  assert.ok(Math.abs(L.thick - 2.44) <= 0.06, 'thick ' + L.thick);
  assert.ok(P.fits(0, 2.6, -1 - 0.45, 0.35, 1.8), 'room on top');
});

test('perimeter wall 6 m and building 7 m: null', () => {
  assert.strictEqual(world([across(6, 1)]).ledgeAt(0, 0, 0, 0, -1, 2.7), null);
  assert.strictEqual(world([across(7, 4)]).ledgeAt(0, 0, 0, 0, -1, 2.7), null);
});

test('a wall standing just behind a ledge: only a thin lip, flagged', () => {
  // 2 m step with a 6 m wall 0.1 m behind its front edge
  const P = world([across(2, 3), { x0: -3, x1: 3, y0: 0, y1: 6, z0: -1.3, z1: -1.1 }]);
  const L = P.ledgeAt(0, 0, 0, 0, -1, 2.7);
  assert.ok(L && L.rises);
  assert.ok(L.thick < 0.2, 'thick ' + L.thick);
  assert.ok(!P.fits(0, 2, -1 - 0.45, 0.35, 1.8), 'no room to stand');
});

test('nothing in reach, step-height and out-of-reach obstacles: null', () => {
  assert.strictEqual(world([]).ledgeAt(0, 0, 0, 0, -1, 2.7), null);
  assert.strictEqual(world([across(0.4, 1)]).ledgeAt(0, 0, 0, 0, -1, 2.7), null);
  const far = world([{ x0: -3, x1: 3, y0: 0, y1: 1, z0: -4, z1: -3 }]);
  assert.strictEqual(far.ledgeAt(0, 0, 0, 0, -1, 2.7), null);
});

test('maxH limits the reach (from mid-air or a lower budget)', () => {
  const P = world([across(2.6, 2.44)]);
  assert.strictEqual(P.ledgeAt(0, 0, 0, 0, -1, 2.0), null);
  // standing on a 1 m box, the container is only 1.6 m up
  const L = P.ledgeAt(0, 1, 0, 0, -1, 2.7);
  assert.ok(L && Math.abs(L.top - 2.6) < 1e-6);
});

test('ledges above the absolute cap are refused (stacked container, warehouse roof)', () => {
  const P = world([across(5.2, 2.44, 2.6)]);
  assert.strictEqual(P.ledgeAt(0, 3, 0, 0, -1, 2.7), null);
});

test('approach at an angle snaps to the face normal; facing away does not count', () => {
  const P = world([across(1.0, 0.3)]);
  const L = P.ledgeAt(0, 0, -0.3, 0.5, -1, 2.7);
  assert.ok(L);
  assert.ok(Math.abs(L.dz + 1) < 1e-9 && Math.abs(L.dx) < 1e-9);
  assert.strictEqual(P.ledgeAt(0, 0, 0, 1, -0.2, 2.7), null); // grazing: not facing the face
  assert.strictEqual(P.ledgeAt(0, 0, 0, 0, 1, 2.7), null);
});

test('surface beyond a vault is reported', () => {
  const P = world([across(1.0, 0.3), { x0: -3, x1: 3, y0: 0, y1: 0.5, z0: -4, z1: -1.3 }]);
  const L = P.ledgeAt(0, 0, 0, 0, -1, 2.7);
  assert.ok(L);
  assert.ok(Math.abs(L.beyond - 0.5) < 1e-6, 'beyond ' + L.beyond);
});

test('rayActor follows lean: head moves to the right of the yaw', () => {
  const P = world([]);
  const a = { pos: { x: 0, y: 0, z: 0 }, height: 1.8, yaw: 0, lean: 0 };
  // shoot along -Z at head height, 0.35 m to the right (+X at yaw 0)
  const shot = () => P.rayActor(0.42, 1.6, 10, 0, 0, -1, a, 50);
  assert.strictEqual(shot(), null);
  a.lean = 1;
  const r = shot();
  assert.ok(r && r.zone === 'head');
  a.lean = -1;
  assert.strictEqual(shot(), null);
  // legs stay put
  a.lean = 1;
  const legs = P.rayActor(0, 0.4, 10, 0, 0, -1, a, 50);
  assert.ok(legs && legs.zone === 'lower');
});
