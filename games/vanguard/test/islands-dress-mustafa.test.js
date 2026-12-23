// Mustafa Group sites (run: node --test games/vanguard/test/islands-dress-mustafa.test.js)
// Names used verbatim, sites on free land (no buildings or roads inside), the herd stays in its pasture and moos.
const test = require('node:test');
const assert = require('node:assert');

globalThis.window = globalThis;
require('../js/islands/world.js');
require('../js/physics.js');
require('../js/islands/buildings.js');
require('../js/islands/dress.js');
const I = globalThis.VG.Islands, B = globalThis.VG.Buildings, D = globalThis.VG.Dress;

test('landmarks carry the owner names exactly', () => {
  const names = D.landmarks.map(l => l.name);
  for (const n of ['Mustafa Cement Mill', 'Mustafa Ship Yard', 'Mustafa Garments', 'Mustafa Agro Farm']) assert.ok(names.includes(n), n);
  for (const l of D.landmarks) { assert.ok(l.bn && l.bn.indexOf('মোস্তফা') === 0, l.bn); assert.ok(isFinite(l.x) && isFinite(l.z) && l.r > 20); assert.ok(I.byId[l.island]); }
});

test('sites stand on land, clear of buildings and roads', () => {
  const rects = B.plan().buildings.map(b => b.rect).filter(r => r && (r.x1 - r.x0) * (r.z1 - r.z0) < 40000);
  for (const s of Object.values(D.SITES)) {
    for (const r of rects) assert.ok(r.x1 < s.x0 || r.x0 > s.x1 || r.z1 < s.z0 || r.z0 > s.z1, `${s.name} overlaps a building at ${r.x0},${r.z0}`);
    for (const rd of I.roads) for (const [x, z] of rd.pts) assert.ok(!(x > s.x0 + 2 && x < s.x1 - 2 && z > s.z0 + 2 && z < s.z1 - 2), `${s.name}: road point inside at ${x},${z}`);
    let land = 0, n = 0;
    for (let x = s.x0; x <= s.x1; x += 10) for (let z = s.z0; z <= s.z1; z += 10) { n++; if (I.heightAt(x, z) > 0) land++; }
    assert.ok(land / n > 0.95, `${s.name} on land (${land}/${n})`);
  }
  const P = D.PASTURE, F = D.SITES.farm;
  assert.ok(P.x0 >= F.x0 && P.x1 <= F.x1 && P.z0 >= F.z0 && P.z1 <= F.z1);
  for (let x = P.x0; x <= P.x1; x += 4) for (let z = P.z0; z <= P.z1; z += 4) assert.ok(I.heightAt(x, z) > 0.2, 'pasture is dry land');
});

test('herd: coats, bulls and calves; grazes, walks and stays inside the fences', () => {
  const H = D.Herd(22, D.PASTURE, 4242);
  assert.ok(new Set(H.cows.map(c => c.coat)).size >= 4);
  assert.ok(H.cows.some(c => c.bull) && H.cows.some(c => c.calf));
  let moos = 0, walked = 0;
  const start = H.cows.map(c => [c.x, c.z]);
  const states = new Set();
  for (let i = 0; i < 20 * 600; i++) {
    H.step(1 / 20, () => moos++);
    for (const c of H.cows) { states.add(c.st); assert.ok(H.ok(c.x, c.z) || i === 0, 'cow left the pasture'); }
  }
  H.cows.forEach((c, i) => { if (Math.hypot(c.x - start[i][0], c.z - start[i][1]) > 3) walked++; });
  assert.ok(states.has('walk') && states.has('graze') && states.has('idle'));
  assert.ok(walked > 10, 'most cows wander');
  assert.ok(moos > 50, 'they moo: ' + moos);
  for (const c of H.cows) for (const o of H.cows) if (o !== c) assert.ok(Math.hypot(c.x - o.x, c.z - o.z) > 1.2, 'cows do not overlap');
});

test('sites geometry within budget', () => {
  const G = D.geometry(D.plan({}), 2);
  for (const z of ['cement', 'shipyard', 'garments', 'farm']) {
    const t = Object.values(G[z]).reduce((a, b) => a + b.tris, 0);
    assert.ok(t > 2000 && t < 400000, z + ' ' + t);
    assert.ok(G[z].sg.tris > 0, z + ' has signs');
  }
});
