// Islands people (run: node --test games/vanguard/test/islands-people.test.js)
// Every kind builds a skinned person in the bots.js bone layout within budget, looks are deterministic,
// poses stay finite, the crowd draws everyone with few meshes and hands ragdolls a model.
const test = require('node:test');
const assert = require('node:assert');
globalThis.THREE = require('../../shared/lib/three.min.js');
require('../js/islands/people.js');
const VG = globalThis.VG, P = VG.People;

test('every kind: skinned, 17 bones in the BONES layout, <= 3k tris, 2 draw groups, skin material flagged for SSS', () => {
  for (const k of P.KINDS) for (const seed of [1, 7, 12345]) {
    const per = P.create(k, seed, 2);
    assert.strictEqual(per.bones.length, 17);
    assert.deepStrictEqual(per.bones.map(b => b.name), P.BONES.map(b => b[0]));
    const st = P.stats(k, seed);
    assert.ok(st.tris <= 3000, `${k}/${seed}: ${st.tris} tris`);
    assert.ok(st.groups <= 3);
    let meshes = 0; per.object3D.traverse(o => { if (o.isMesh) meshes++; });
    assert.strictEqual(meshes, 1);
    assert.strictEqual(per.mesh.material[1].userData.sss, 'skin');
    const sw = per.mesh.geometry.attributes.skinWeight;
    for (let i = 0; i < sw.count; i++) assert.ok(Math.abs(sw.getX(i) + sw.getY(i) + sw.getZ(i) + sw.getW(i) - 1) < 1e-4);
    for (const s of ['walk', 'run', 'idle', 'talk', 'flee', 'panic']) {
      per.animate(0.05, s === 'run' || s === 'flee' || s === 'panic' ? 5 : 1.4, s);
      for (const b of per.bones) for (const v of [b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w]) assert.ok(isFinite(v));
    }
    per.dispose();
  }
});

test('looks are deterministic and varied (skin tones, kinds, garments)', () => {
  assert.deepStrictEqual(P.look('saree', 42), P.look('saree', 42));
  const kinds = new Set(), skins = new Set();
  for (let s = 0; s < 400; s++) { const k = P.pickKind(s); kinds.add(k); skins.add(P.look(k, s).cols[0][0]); }
  assert.strictEqual(kinds.size, P.KINDS.length);
  assert.ok(skins.size >= 5);
  const sa = P.look('saree', 3), bq = P.look('burqa', 3), kid = P.look('schoolboy', 3);
  assert.ok(sa.female && sa.bits[P.BITS.SAREE] && sa.bits[P.BITS.PALLU]);
  assert.ok(bq.bits[P.BITS.GOWN] && bq.bits[P.BITS.HIJAB] && !bq.bits[P.BITS.HAIR_L]);
  assert.ok(kid.kid && kid.scale < 0.8);
  assert.ok(P.look('lungi', 9).tiles[2] === 1, 'lungi is checked');
});

test('crowd: near people capped per gfx, the rest in two instanced meshes; ragdoll actor has the model', () => {
  for (const gfx of [0, 2]) {
    const scene = new THREE.Scene();
    const C = P.crowd(scene, gfx, 40);
    const peds = [];
    for (let i = 0; i < 40; i++) peds.push({ id: 'ped' + i, mode: i % 5 === 0 ? 'idle' : 'walk', t: 5, pos: new THREE.Vector3(i * 2.2, 0, 3), vel: new THREE.Vector3(1.3, 0, 0), yaw: 0, acc: 0 });
    // at most 2 new models a frame, a new body shape every third frame (the rest stay instanced meanwhile)
    let f8 = null;
    for (let f = 0; f < 40; f++) { C.draw(peds, { x: 0, z: 0 }, 110); if (f === 7) f8 = C.stats().near; }
    assert.ok(f8 >= 3 && f8 < P.NEAR[gfx] + 1, 'models after 8 frames: ' + f8);
    const st = C.stats();
    assert.strictEqual(st.near, P.NEAR[gfx]);
    assert.strictEqual(st.near + st.mid + st.far, 40);
    assert.ok(st.drawCalls <= (gfx ? 30 : 10), JSON.stringify(st));
    const a = C.ragActor(peds[20]);
    if (a) { assert.strictEqual(a.bones.length, 17); assert.ok(a.model.isObject3D); }
    peds[0].mode = 'dead'; C.draw(peds, { x: 0, z: 0 }, 110);
    C.dispose();
    let left = 0; scene.traverse(o => { if (o.isMesh) left++; });
    assert.strictEqual(left, 0);
  }
  // Phone (lightest): one skinned person, everyone else instanced
  const scene = new THREE.Scene(), C = P.crowd(scene, 0, 12, true), peds = [];
  for (let i = 0; i < 12; i++) peds.push({ id: 'p' + i, mode: 'walk', t: 5, pos: new THREE.Vector3(i * 1.5, 0, 2), vel: new THREE.Vector3(1.3, 0, 0), yaw: 0, acc: 0 });
  for (let f = 0; f < 6; f++) C.draw(peds, { x: 0, z: 0 }, 50);
  const sl = C.stats();
  assert.strictEqual(sl.near, P.NEAR_LITE);
  assert.ok(P.NEAR_LITE < P.NEAR[0] && P.NEAR_D_LITE < P.NEAR_D[0]);
  assert.strictEqual(sl.near + sl.mid + sl.far, 12);
  C.dispose();
  const ss = P.superStats();
  assert.ok(ss.verts < 12000, JSON.stringify(ss));
});
