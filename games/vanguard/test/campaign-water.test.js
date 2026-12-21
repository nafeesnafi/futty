// Pure helpers behind the campaign's look and water (run: node --test games/vanguard/test/campaign*.test.js)
const test = require('node:test');
const assert = require('node:assert');

require('../js/sky.js');   // node: preset table only
require('../js/water.js'); // node: helpers only (no THREE / document)
const W = globalThis.VG.Water._test;
const SKY = globalThis.VG.Sky;

test('swell height is bounded by the amplitude and smooth', () => {
  const sum = W.WAVES.reduce((a, w) => a + w.a, 0);
  assert.ok(Math.abs(sum - 1) < 1e-9, 'relative amplitudes sum to 1');
  const R = W.rng(5);
  for (let i = 0; i < 20000; i++) {
    const x = (R() - 0.5) * 800, z = (R() - 0.5) * 800, t = R() * 500, amp = R() * 0.5;
    const h = W.waveHeight(x, z, t, amp);
    assert.ok(Number.isFinite(h) && Math.abs(h) <= amp + 1e-9, `|h| <= amp at ${x},${z}`);
    // slope matches a finite difference of the height
    const e = 1e-4, s = W.waveSlope(x, z, t, amp);
    assert.ok(Math.abs(s[0] - (W.waveHeight(x + e, z, t, amp) - W.waveHeight(x - e, z, t, amp)) / (2 * e)) < 1e-4);
    assert.ok(Math.abs(s[1] - (W.waveHeight(x, z + e, t, amp) - W.waveHeight(x, z - e, t, amp)) / (2 * e)) < 1e-4);
  }
});

test('a calm river (amp 0) is flat, and the swell moves over time', () => {
  assert.strictEqual(W.waveHeight(3, 4, 10, 0), 0);
  assert.deepStrictEqual(W.waveSlope(3, 4, 10, 0), [0, 0]);
  assert.notStrictEqual(W.waveHeight(3, 4, 0, 0.3), W.waveHeight(3, 4, 1.3, 0.3));
  // waves are gentle enough not to fold over (max slope < 1)
  const maxSlope = W.WAVES.reduce((a, w) => a + w.a * w.k, 0) * 0.34;
  assert.ok(maxSlope < 0.6, 'steepness ' + maxSlope.toFixed(3));
});

test('shore distance: positive over the water, shifts with the surge', () => {
  const shore = { at: [0, 26], normal: [0, 2] };
  assert.ok(Math.abs(W.shoreDist(5, 30, shore) - 4) < 1e-9);
  assert.ok(W.shoreDist(5, 20, shore) < 0);
  assert.ok(Math.abs(W.shoreDist(5, 20, shore, 10) - 4) < 1e-9);
  assert.ok(W.shoreDist(0, 0, null) > 1000);
});

test('seeded placement RNG is deterministic and in [0, 1)', () => {
  const a = W.rng(42), b = W.rng(42), c = W.rng(43);
  const xa = Array.from({ length: 50 }, a), xb = Array.from({ length: 50 }, b), xc = Array.from({ length: 50 }, c);
  assert.deepStrictEqual(xa, xb);
  assert.notDeepStrictEqual(xa, xc);
  for (const v of xa) assert.ok(v >= 0 && v < 1);
});

test('every mission has a valid look: sky preset, wetness, ground, water', () => {
  assert.strictEqual(W.MISSIONS.length, 4);
  const presets = SKY.WX;
  W.MISSIONS.forEach((m, i) => {
    assert.strictEqual(m.id, 'm' + (i + 1));
    assert.ok(presets.includes(m.preset), m.id + ' preset ' + m.preset);
    if (m.finale) assert.ok(presets.includes(m.finale), m.id + ' finale');
    assert.ok(m.wet >= 0 && m.wet <= 1, m.id + ' wet');
    assert.ok(typeof m.ground === 'string' && m.ground.length, m.id + ' ground');
    if (m.water) assert.ok(W.KINDS[m.water.kind], m.id + ' water kind');
  });
  // the story's settings: two night missions, an overcast river, dusk to a grey dawn on the sea wall
  assert.deepStrictEqual(W.MISSIONS.map(m => m.preset), ['night', 'night', 'overcast', 'golden']);
  assert.strictEqual(W.MISSIONS[3].finale, 'overcast');
  assert.strictEqual(W.MISSIONS[0].water.kind, 'sea');
  assert.strictEqual(W.MISSIONS[2].water.kind, 'river');
  assert.strictEqual(W.MISSIONS[2].water.amp, 0, 'the river has no swell');
});

test('mission ground PBR sets exist on disk', () => {
  const fs = require('fs'), path = require('path');
  for (const m of W.MISSIONS) assert.ok(fs.existsSync(path.join(__dirname, '../assets/pbr', m.ground, 'diff.jpg')), m.ground);
  for (const s of ['damp_beach_sand', 'dirty_concrete', 'weathered_planks']) assert.ok(fs.existsSync(path.join(__dirname, '../assets/pbr', s, 'diff.jpg')), s);
});
