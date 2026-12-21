// City outside the Compound walls (run: node --test games/vanguard/test/city*.test.js)
// Builds the real merged geometry with three.js in node (no DOM: textures and async models are skipped) and checks
// determinism, that nothing reaches inside the walls, and the draw-call / triangle budgets per graphics preset.
const test = require('node:test');
const assert = require('node:assert');

globalThis.THREE = require('../../shared/lib/three.min.js');
require('../js/city.js');
const City = globalThis.VG.City;
const T = City._test;
const BOUNDS = { x0: -46, x1: 46, z0: -56, z1: 56 };
// budgets per frame over the city-less scene. Measured by tools/shot.js (whole frame incl. shadows; on wet
// High/Ultra also the street mirror pass, which redraws every non-shadow pass once more): the estimate counts the
// main + shadow passes and, for gfx >= 2, one more main pass for the mirror. Everything is merged (no async models).
const LIMIT = { 0: { calls: 40, tris: 250000 }, 1: { calls: 100, tris: 250000 }, 2: { calls: 150, tris: 250000 }, 3: { calls: 150, tris: 250000 } };

function build(gfx) {
  const scene = new THREE.Scene();
  const g = City.buildCompound(scene, gfx, BOUNDS);
  return { scene, g };
}
function cost(g, gfx) { // calls / triangles drawn by the city in one frame
  let calls = 0, tris = 0;
  g.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    const n = o.geometry.index ? o.geometry.index.count / 3 : o.geometry.attributes.position.count / 3;
    const inst = o.isInstancedMesh ? o.count : 1;
    const passes = 1 + (o.castShadow ? 1 : 0) + (gfx >= 2 ? 1 : 0);
    calls += passes; tris += n * inst * passes;
  });
  return { calls, tris };
}
function hashGeo(g) {
  let h = 0;
  g.traverse((o) => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position.array;
    for (let i = 0; i < p.length; i += 7) h = (Math.imul(h, 31) + Math.round(p[i] * 100)) | 0;
    h = (h + p.length) | 0;
  });
  return h;
}

test('plan is deterministic and seed-dependent', () => {
  const a = JSON.stringify(City.plan(BOUNDS)), b = JSON.stringify(City.plan(BOUNDS));
  assert.strictEqual(a, b);
  assert.notStrictEqual(a, JSON.stringify(City.plan(BOUNDS, 99)));
  const p = City.plan(BOUNDS);
  assert.ok(p.near.length >= 30, 'dense near ring: ' + p.near.length);
  assert.ok(p.mid.length >= 200, 'mid/far ring: ' + p.mid.length);
  assert.ok(p.cranes.length >= 3 && p.minarets.length >= 2);
  for (const b of p.near) assert.ok(b.floors >= 4 && b.floors <= 10, 'storeys ' + b.floors);
});

test('wall colours stay in a plausible albedo range (never near-black)', () => {
  for (const c of T.PALETTE) {
    const m = (c[0] + c[1] + c[2]) / 3;
    assert.ok(m >= 0.25 && m <= 0.5, 'tint mean ' + m);
  }
  // vertex colours times the normalised texture reproduce the target albedo (no clamping on the palette)
  for (const s of ['A', 'B', 'C']) for (const c of T.PALETTE) {
    const v = T.setCol(s, c);
    assert.ok(v.every((x) => x > 0.05 && x <= 1), s + ' ' + v);
  }
});

for (const gfx of [0, 1, 2, 3]) {
  test('gfx ' + gfx + ': deterministic geometry, nothing inside the walls, no colliders, within budget', () => {
    const { scene, g } = build(gfx);
    assert.strictEqual(hashGeo(g), hashGeo(build(gfx).g), 'same geometry on every build');
    assert.ok(scene.children.includes(g));
    // every vertex and triangle centroid is outside the walled area (walls are 1 m thick inside the bounds)
    const x0 = BOUNDS.x0 + 1, x1 = BOUNDS.x1 - 1, z0 = BOUNDS.z0 + 1, z1 = BOUNDS.z1 - 1;
    const inside = (x, z) => x > x0 && x < x1 && z > z0 && z < z1;
    g.traverse((o) => {
      if (!o.isMesh) return;
      const p = o.geometry.attributes.position.array, idx = o.geometry.index.array;
      for (let i = 0; i < p.length; i += 3) assert.ok(!inside(p[i], p[i + 2]), o.name + ' vertex inside the walls at ' + p[i] + ',' + p[i + 2]);
      for (let i = 0; i < idx.length; i += 3) {
        const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
        assert.ok(!inside((p[a] + p[b] + p[c]) / 3, (p[a + 2] + p[b + 2] + p[c + 2]) / 3), o.name + ' triangle inside the walls');
      }
      assert.ok(!o.userData.collider, 'visual only');
    });
    // far meshes do not cast shadows
    for (const o of g.children) if (/miscFar|facade|sea|streak|win/.test(o.name)) assert.ok(!o.castShadow, o.name + ' casts');
    const c = cost(g, gfx);
    console.log('gfx', gfx, 'meshes', g.children.length, 'calls', c.calls, 'tris', c.tris);
    assert.ok(c.calls <= LIMIT[gfx].calls, 'calls ' + c.calls);
    assert.ok(c.tris <= LIMIT[gfx].tris, 'tris ' + c.tris);
  });
}

test('night switches the lit-window mesh and sign glow, and back', () => {
  const { g } = build(2);
  const lit = g.children.find((o) => o.name === 'city-winLit');
  const day = lit.material;
  City.setNight(true);
  assert.notStrictEqual(lit.material, day);
  assert.ok(lit.material.emissiveIntensity > 0);
  City.setNight(false);
  assert.strictEqual(lit.material, day);
});
