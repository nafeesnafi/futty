// Pure logic of js/render.js: preset table, dynamic-resolution controller, shadow texel snapping.
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../js/render.js');

test('preset table: four presets, Low has no post, costs rise with quality', () => {
  assert.equal(R.PRESETS.length, 4);
  assert.deepEqual(R.PRESETS.map(p => p.name), ['Low', 'Medium', 'High', 'Ultra']);
  assert.equal(R.PRESETS[0].post, false);
  for (let i = 1; i < 4; i++) {
    const p = R.PRESETS[i], q = R.PRESETS[i - 1];
    assert.ok(p.post && p.fog && p.ae && p.shafts, 'Medium+ has fog, exposure and shafts');
    assert.ok(p.aoSamples >= q.aoSamples && p.shadowSize >= q.shadowSize && p.mb >= q.mb);
  }
  assert.equal(R.PRESETS[1].mb, 0, 'Medium: no motion blur');
  assert.ok(R.PRESETS[2].mb > 0 && R.PRESETS[2].reflect);
  assert.ok(R.PRESETS[3].pcss && R.PRESETS[3].bloomHalf && R.PRESETS[3].shadowSize === 4096);
  assert.ok(!R.PRESETS[2].pcss, 'PCSS only on Ultra');
  assert.ok(!R.PRESETS[1].shadowFollow && R.PRESETS[1].shadowExtent >= 60, 'Medium keeps the whole Compound in its shadow map');
  assert.equal(R.preset(7).name, 'Ultra'); assert.equal(R.preset(-1).name, 'Low'); assert.equal(R.preset('2').name, 'High');
});

test('dynamic resolution range: preset max capped by the display, min = 75%', () => {
  assert.deepEqual(R.dynResRange(2, 3), { min: 1.5, max: 2 });
  assert.deepEqual(R.dynResRange(2, 1), { min: 0.75, max: 1 });
  assert.deepEqual(R.dynResRange(1, 2), { min: 0.938, max: 1.25 });
  assert.equal(R.dynResRange(0, 1).max, 1);
});

function state(o) { return Object.assign({ ratio: 2, min: 1.5, max: 2, fps: 60, sinceChange: 0, goodFor: 0 }, o); }
// returns the list of ratio changes
function run(st, secs, fps, dt = 1 / 30) { const out = []; let last = st.ratio; for (let t = 0; t < secs; t += dt) { st.fps = fps; const r = R.dynResStep(st, dt); if (r !== last) out.push(last = r); } return out; }

test('dynamic resolution: drops when slow, never faster than every 2 s, never below min', () => {
  const st = state();
  run(st, 1.9, 30);
  assert.equal(st.ratio, 2, 'waits 2 s before the first change');
  run(st, 0.2, 30);
  assert.ok(st.ratio < 2 && st.ratio >= 1.7);
  const steps = run(st, 3.9, 30);
  assert.ok(steps.length <= 2, 'at most one change per 2 s');
  run(st, 30, 20);
  assert.equal(st.ratio, st.min);
});

test('dynamic resolution: hysteresis dead band and slow recovery', () => {
  const st = state({ ratio: 1.6, sinceChange: 10 });
  run(st, 20, 55); // between thresholds: no change either way
  assert.equal(st.ratio, 1.6);
  const s2 = state({ ratio: 1.6, sinceChange: 10 });
  run(s2, 2.9, 60);
  assert.equal(s2.ratio, 1.6, 'needs 3 s of headroom before going up');
  run(s2, 0.3, 60);
  assert.ok(s2.ratio > 1.6);
  run(s2, 60, 60);
  assert.equal(s2.ratio, s2.max, 'climbs back to the preset, not beyond');
  // a single slow frame resets the "good" timer
  const s3 = state({ ratio: 1.6, sinceChange: 10 });
  run(s3, 2.5, 60); run(s3, 0.05, 56); run(s3, 2.5, 60); // a dip into the dead band
  assert.equal(s3.ratio, 1.6);
});

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
test('light basis is orthonormal and matches lookAt(up=+Y), also with the sun overhead', () => {
  for (const d of [[0.4, 0.8, 0.3], [0, 1, 0], [-0.9, 0.2, 0.1]]) {
    const b = R.lightBasis(d);
    for (const v of [b.x, b.y, b.z]) assert.ok(Math.abs(dot(v, v) - 1) < 1e-9);
    assert.ok(Math.abs(dot(b.x, b.y)) < 1e-9 && Math.abs(dot(b.x, b.z)) < 1e-9 && Math.abs(dot(b.y, b.z)) < 1e-9);
    assert.ok(Math.abs(b.x[1]) < 1e-9 || d[1] === 1, 'x axis horizontal (camera up = +Y)');
  }
});

test('shadow centre snaps to whole texels in light space and is stable for small moves', () => {
  const sun = [0.45, 0.8, 0.25], ext = 44, size = 4096, t = 2 * ext / size, b = R.lightBasis(sun);
  const a = R.snapShadowCenter([10.3, 0, -7.7], sun, ext, size);
  for (const ax of [b.x, b.y]) {
    const k = dot(a, ax) / t;
    assert.ok(Math.abs(k - Math.round(k)) < 1e-6, 'on the texel grid');
  }
  assert.ok(Math.abs(dot(a, b.z) - dot([10.3, 0, -7.7], b.z)) < 1e-9, 'depth along the sun untouched');
  const off = [a[0] - 10.3, a[1], a[2] + 7.7];
  assert.ok(Math.abs(dot(off, b.x)) <= t / 2 + 1e-9 && Math.abs(dot(off, b.y)) <= t / 2 + 1e-9, 'moves less than half a texel');
  const again = R.snapShadowCenter(a, sun, ext, size);
  assert.ok(Math.hypot(again[0] - a[0], again[1] - a[1], again[2] - a[2]) < 1e-9, 'idempotent');
  // tiny camera motion inside a texel gives the same frustum, crossing it moves exactly one texel
  const c1 = R.snapShadowCenter(a.map((v, i) => v + b.x[i] * t * 0.2), sun, ext, size);
  assert.ok(Math.hypot(c1[0] - a[0], c1[1] - a[1], c1[2] - a[2]) < 1e-9);
  const c2 = R.snapShadowCenter(a.map((v, i) => v + b.x[i] * t * 0.8), sun, ext, size);
  assert.ok(Math.abs(Math.hypot(c2[0] - a[0], c2[1] - a[1], c2[2] - a[2]) - t) < 1e-9);
});

test('follow centre sits on the ground ahead of the camera', () => {
  const c = R.followCenter([5, 1.7, 5], [0, -0.2, -1], 40);
  assert.equal(c[1], 0); assert.equal(c[0], 5); assert.ok(Math.abs(c[2] - (5 - 18)) < 1e-9);
  const up = R.followCenter([1, 30, 2], [0, -1, 0], 40); // looking straight down: stays put
  assert.ok(Number.isFinite(up[0]) && Number.isFinite(up[2]));
});
