// Islands fun activities (run: node --test games/vanguard/test/islands-fun.test.js)
// Every site, sign, plate, target and mango stands on dry land clear of roads, buildings, set dressing, the Mustafa
// sites, economy stalls, mission givers, painted pads, bridges and the runway; the table is deterministic; the
// rules (penalty, stunt score, fishing, rewards, bests) behave.
const test = require('node:test');
const assert = require('node:assert');

globalThis.window = globalThis;
require('../js/islands/world.js');
require('../js/physics.js');
require('../js/islands/map.js');
require('../js/islands/buildings.js');
require('../js/islands/dress.js');
require('../js/islands/fun.js');
require('../js/islands/economy.js');
require('../js/islands/missions.js');
const I = globalThis.VG.Islands, F = globalThis.VG.Fun;

test('every footprint is clear (land, no roads, buildings, dressing, sites, stalls, pads, bridges, runway)', () => {
  const probs = F.check();
  assert.deepStrictEqual(probs, [], probs.map(p => `${p.id} ${p.x},${p.z}: ${p.why}`).join('\n'));
});

test('every island gets activities', () => {
  const by = {};
  for (const s of F.SITES) by[s.island] = (by[s.island] || 0) + 1;
  for (const isl of I.ISLANDS) assert.ok(by[isl.id] >= 1, isl.id);
  for (const isl of I.ISLANDS) assert.ok(F.MANGOES.some(m => I.islandAt(m[0], m[1]) === isl), 'mango on ' + isl.id);
  assert.ok(F.ACTS.length >= 15);
});

test('signs stand on land near their site, the table is deterministic', () => {
  for (const a of F.ACTS) {
    const s = F.site(a.site);
    assert.ok(Math.hypot(a.x - s.x, a.z - s.z) <= s.r + 1, a.id);
    if (a.kind !== 'fish') assert.ok(I.heightAt(a.x, a.z) > 0.8, a.id + ' in water');
  }
  const snap = JSON.stringify([F.SITES, F.ACTS, F.MANGOES, F.KART.pts, F.PLATES, F.RINGS || null, F.ZIP]);
  delete require.cache[require.resolve('../js/islands/fun.js')];
  require('../js/islands/fun.js');
  const G = globalThis.VG.Fun;
  assert.strictEqual(JSON.stringify([G.SITES, G.ACTS, G.MANGOES, G.KART.pts, G.PLATES, G.RINGS || null, G.ZIP]), snap);
});

test('ramps rise only inside the stunt park; the zipline drops', () => {
  const s = F.site('stunt');
  assert.strictEqual(F.rampAt(0, 0), -Infinity);
  const r = F.RAMPS[1], base = I.heightAt(s.x, s.z);
  assert.ok(F.rampAt(r.x, r.z) > base + 3, 'table top');
  assert.ok(F.ZIP.ya - F.ZIP.yb > 60);
  for (let t = 0.05; t < 0.95; t += 0.05) { const c = F.cableAt(t); assert.ok(c[1] - I.heightAt(c[0], c[2]) > 2.6, 'cable clear at ' + t.toFixed(2)); }
});

test('kart lap maths: project round trip', () => {
  for (const s0 of [0, 50, 200, F.KART.len - 5]) {
    const p = F.kartPoint(s0), q = F.kartProject(p[0], p[1]);
    const L = F.KART.len, d = ((q.s - s0) % L + L) % L; assert.ok(Math.min(d, L - d) < 1, s0 + ' -> ' + q.s);
    assert.ok(q.off < 0.5);
  }
});

test('penalty rules', () => {
  assert.strictEqual(F.penalty(3.2, 2.0, 0.6, -2.2, 0).res, 'goal');       // top corner, keeper the other way
  assert.strictEqual(F.penalty(0, 0.5, 0.5, 0, 0.3).res, 'save');          // down the middle
  assert.strictEqual(F.penalty(5, 1, 0.6, 0).res, 'miss');                  // wide
  assert.strictEqual(F.penalty(1, 2.3, 1, 0).res, 'miss');                  // over the bar at full power
  assert.ok(F.stuntScore(2, 6, true, 5) > F.stuntScore(2, 6, false, 5));
  assert.strictEqual(F.stuntScore(0.2, 1, false, 3), 0);
  const r = I.rng(4); for (let i = 0; i < 50; i++) { const f = F.fishOf(r, 0.5); assert.ok(f.kg > 0 && f.kg <= 14, f.en); }
});

test('rewards and bests', () => {
  for (const a of F.ACTS) { const [t, x] = F.reward(a.kind, 3); assert.ok(t >= 0 && x > 0, a.id); }
  const s = F.newSave();
  assert.ok(F.record(s, 'wheel', 4)); assert.ok(!F.record(s, 'wheel', 3)); assert.ok(F.record(s, 'wheel', 7));
  assert.ok(F.record(s, 'light', 40)); assert.ok(F.record(s, 'light', 30)); assert.ok(!F.record(s, 'light', 35)); // times: lower is better
  const back = F.loadSave(JSON.parse(JSON.stringify(s)));
  assert.deepStrictEqual(back.best, s.best);
  assert.deepStrictEqual(F.loadSave({ found: [1, 1, 99, -1, 'x'] }).found, [1]);
});

test('map landmarks for every site', () => {
  assert.strictEqual(F.landmarks.length, F.SITES.length);
  assert.ok(I.Map.landmarks.some(l => l.id === 'fun-mela'));
  assert.ok(I.Map.ICON.fun);
});
