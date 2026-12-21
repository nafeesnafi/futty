// Compound dressing (js/detail.js) keeps the map playable. Run: node --test games/vanguard/test/yard*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const W = require('./yard-world.js');

const SPAWNS = [
  [-40, -52], [-20, -52], [0, -52], [20, -52], [40, -50],
  [-40, 52], [-20, 52], [0, 52], [20, 52], [40, 52],
  [-40, -2], [-30, -20], [-30, 22], [34, 0], [30, -40], [-10, -38], [8, 38], [12, -4], [-16, 10],
];
// areas that must stay free of new colliders: doorways, the passage through the building, ladder, stairs, balcony
const KEEP_OUT = [
  ...[-16, 0, 16].map(c => ['warehouse door ' + c, -26.5, c - 2, -22, c + 2]),
  ...[-40, -30].map(c => ['warehouse N door ' + c, c - 2, -32.5, c + 2, -28]),
  ...[-40, -30].map(c => ['warehouse S door ' + c, c - 2, 28, c + 2, 32.5]),
  ['inner door -40', -41.7, -12, -38.3, -8], ['inner door -28', -29.7, -12, -26.3, -8],
  ['inner door -34', -35.7, 8, -32.3, 12], ['inner door -26.4', -28.1, 8, -24.6, 12],
  ['building passage', 18, -3, 26.5, 3],
  ['ladder', 36.5, -15, 39, -11],
  ['stairs', 39.5, 13, 45, 27.8],
  ['under balcony', 38.5, -15, 45, 15],
];

function detailBoxes(r) { return r.VG.Detail.colliders; }

test('detail adds colliders and every spawn still fits', () => {
  const r = W.build(2);
  assert.ok(detailBoxes(r).length >= 30, 'detail colliders: ' + detailBoxes(r).length);
  assert.strictEqual(r.info.spawns.length, SPAWNS.length, 'all spawns kept');
  for (const [x, z] of SPAWNS) assert.ok(r.P.fits(x, 0, z, 0.4, 1.8), 'spawn fits ' + x + ',' + z);
});

test('colliders are deterministic and identical for gfx 0 and gfx 3', () => {
  const a = W.boxes(W.build(0).P), b = W.boxes(W.build(3).P), c = W.boxes(W.build(3).P);
  assert.deepStrictEqual(a, b);
  assert.deepStrictEqual(b, c);
});

test('existing map colliders are unchanged by the dressing', () => {
  const r = W.build(2);
  const before = r.P.boxes.length - detailBoxes(r).length;
  const mapOnly = W.boxes(r.P).slice(0, before);
  // the map's own boxes come first and the detail ones after; none of the map's boxes moved
  const again = W.build(1);
  assert.deepStrictEqual(W.boxes(again.P).slice(0, before), mapOnly);
  assert.strictEqual(r.P.boxes[before], detailBoxes(r)[0]);
});

test('nothing new in doorways, the building passage, ladder, stairs or under the balcony', () => {
  const r = W.build(2);
  for (const b of detailBoxes(r)) {
    for (const [name, x0, z0, x1, z1] of KEEP_OUT) {
      const hit = b.x1 > x0 && b.x0 < x1 && b.z1 > z0 && b.z0 < z1;
      assert.ok(!hit, 'collider ' + JSON.stringify([b.x0, b.z0, b.x1, b.z1]) + ' in ' + name);
    }
  }
});

test('new colliders do not overlap the map or each other', () => {
  const r = W.build(2);
  const det = new Set(detailBoxes(r));
  const all = r.P.boxes;
  for (const b of det) for (const o of all) {
    if (o === b) continue;
    const ov = b.x1 > o.x0 + 1e-3 && b.x0 < o.x1 - 1e-3 && b.z1 > o.z0 + 1e-3 && b.z0 < o.z1 - 1e-3 && b.y1 > o.y0 + 1e-3 && b.y0 < o.y1 - 1e-3;
    if (!ov) continue;
    // stacked parts of the same vehicle touch only along y
    assert.fail('overlap ' + JSON.stringify([b.x0, b.y0, b.z0, b.x1, b.y1, b.z1]) + ' with ' + JSON.stringify([o.x0, o.y0, o.z0, o.x1, o.y1, o.z1]));
  }
});

test('cars are vaultable/climbable and not penetrable; rickshaws and CNGs are', () => {
  const D = W.build(2).VG.Detail;
  for (const v of D.VEHICLES) {
    const boxes = D.layout().filter(b => b.tag === v.t);
    assert.ok(boxes.length >= 1);
    if (v.t === 'sedan' || v.t === 'pickup' || v.t === 'covered') {
      assert.ok(boxes.every(b => !b.pen), v.t + ' blocks bullets');
      assert.ok(Math.min(...boxes.map(b => b.y1)) <= 1.3, v.t + ' hood vaultable');
      assert.ok(Math.max(...boxes.map(b => b.y1)) <= 1.6, v.t + ' roof <= 1.6');
    }
    if (v.t === 'micro') assert.ok(Math.max(...boxes.map(b => b.y1)) <= 2.7 && boxes.every(b => !b.pen), 'microbus climbable, solid');
    if (v.t === 'cng' || v.t === 'rick') assert.ok(boxes.every(b => b.pen), v.t + ' penetrable');
  }
});

test('all spawns stay connected on the bot navigation graph', () => {
  const r = W.build(2, { nav: true });
  const N = r.VG.Nav.nodes;
  const near = ([x, z]) => N.reduce((best, n) => (n.y === 0 && (!best || Math.hypot(n.x - x, n.z - z) < Math.hypot(best.x - x, best.z - z)) ? n : best), null);
  const start = near(SPAWNS[0]);
  const seen = new Set([start.i]), q = [start.i];
  while (q.length) { const i = q.pop(); for (const j of N[i].n) if (!seen.has(j)) { seen.add(j); q.push(j); } }
  for (const s of SPAWNS) assert.ok(seen.has(near(s).i), 'spawn reachable ' + s);
  // the dressing must not cut off big parts of the map: compare with the bare map
  const ground = N.filter(n => n.y === 0).length;
  assert.ok(seen.size > ground * 0.95, 'connected ' + seen.size + ' of ' + ground);
});
