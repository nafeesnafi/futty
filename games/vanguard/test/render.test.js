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
  assert.deepEqual(R.dynResRange(2, 3), { min: 1, max: 2 }, 'high-DPI: down to one pixel per CSS pixel');
  assert.deepEqual(R.dynResRange(3, 1.5), { min: 1, max: 1.5 });
  assert.deepEqual(R.dynResRange(2, 1), { min: 0.75, max: 1 });
  assert.deepEqual(R.dynResRange(1, 2), { min: 0.938, max: 1.25 });
  assert.equal(R.dynResRange(0, 1).max, 1);
});

test('Phone (lightest): render scale capped at 0.75, down to 0.5, never above the display', () => {
  assert.deepEqual(R.dynResRange(0, 3, true), { min: 0.5, max: 0.75 });
  assert.deepEqual(R.dynResRange(0, 1, true), { min: 0.5, max: 0.75 });
  assert.deepEqual(R.dynResRange(3, 2, true), { min: 0.5, max: 0.75 }, 'lite wins over the preset');
  assert.deepEqual(R.dynResRange(0, 0.6, true), { min: 0.5, max: 0.6 });
  assert.deepEqual(R.dynResRange(0, 3, false), R.dynResRange(0, 3), 'without lite: unchanged');
  assert.ok(R.dynResRange(0, 2, true).max < R.dynResRange(0, 2).max);
});

test('graphics menu mapping: -1 = Low + lite, presets clear lite, gfx never -1 or NaN', () => {
  assert.deepEqual(R.gfxChoice('-1'), { gfx: 0, lite: true });
  assert.deepEqual(R.gfxChoice(-1), { gfx: 0, lite: true });
  for (const v of ['0', '1', '2', '3']) assert.deepEqual(R.gfxChoice(v), { gfx: +v, lite: false });
  assert.deepEqual(R.gfxChoice('junk'), { gfx: 1, lite: false });
  assert.deepEqual(R.gfxChoice(9), { gfx: 3, lite: false });
  assert.deepEqual(R.gfxSettings({ gfx: 0, lite: true }), { gfx: 0, lite: true });
  assert.deepEqual(R.gfxSettings({ gfx: 2, lite: true }), { gfx: 2, lite: false }, 'lite only on top of Low');
  assert.deepEqual(R.gfxSettings({ gfx: -1 }), { gfx: 0, lite: true }, 'a stray -1 becomes Phone');
  assert.deepEqual(R.gfxSettings({ gfx: 'x' }), { gfx: 1, lite: false });
  assert.deepEqual(R.gfxSettings({ gfx: 0 }), { gfx: 0, lite: false }, 'old saves: no lite');
  assert.equal(R.gfxSelectValue({ gfx: 0, lite: true }), '-1');
  assert.equal(R.gfxSelectValue({ gfx: 0, lite: false }), '0');
  assert.equal(R.gfxSelectValue({ gfx: 3, lite: true }), '3');
  for (const v of ['-1', '0', '1', '2', '3']) assert.equal(R.gfxSelectValue(R.gfxChoice(v)), v, 'round trip ' + v);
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

test('auto quality step: under 48 fps at the resolution floor for 4 s, or under 30 fps for 3 s; cool-down 10 s; no flip-flop', () => {
  const st = {}, run = (secs, fps, floor) => { let n = 0; for (let t = 0; t < secs; t += 0.1) if (R.aqStep(st, 0.1, fps, floor)) n++; return n; };
  assert.equal(run(20, 45, false), 0, 'dynamic resolution first');
  assert.equal(run(3.5, 45, true), 0);
  assert.equal(run(1, 45, true), 1);
  assert.equal(run(9, 20, true), 0, 'cool-down');
  assert.equal(run(4, 20, false), 1, 'panic: under 30 fps whatever the resolution');
  assert.equal(run(60, 55, true), 0, 'steady at 55 fps: nothing');
  assert.equal(run(60, 59, false), 0);
  // a dip that recovers does not count
  const st2 = {}; let n = 0;
  for (let i = 0; i < 20; i++) { for (let t = 0; t < 2; t += 0.1) n += R.aqStep(st2, 0.1, 40, true) ? 1 : 0; for (let t = 0; t < 2; t += 0.1) n += R.aqStep(st2, 0.1, 60, true) ? 1 : 0; }
  assert.equal(n, 0, 'short dips between good stretches never step down');
});
