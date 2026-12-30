// Graphics pass 2 (pure parts of js/render.js): tone curve, split toning, per-weather grades, new preset flags.
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../js/render.js');

const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
const WX = ['morning', 'noon', 'golden', 'overcast', 'rain', 'night'];

test('tone curve: grey is exactly the old ACES curve, every output in [0, 1], brighter in = brighter out', () => {
  for (const x of [0, 0.01, 0.05, 0.18, 0.5, 1, 2, 5, 20]) {
    const g = R.toneMap([x, x, x], 0.6);
    for (const v of g) assert.ok(near(v, R.acesCurve(x), 1e-9), `grey ${x}`);
  }
  let prev = -1;
  for (let e = 0; e <= 40; e += 0.25) {
    const c = R.toneMap([e * 1.0, e * 0.45, e * 0.12], 0.6), l = R.LUMA[0] * c[0] + R.LUMA[1] * c[1] + R.LUMA[2] * c[2];
    for (const v of c) assert.ok(v >= 0 && v <= 1, 'in range');
    assert.ok(l >= prev - 1e-9, `luminance rises with exposure (${e})`);
    prev = l;
  }
});

test('tone curve: hue kept on bright saturated colours, highlights roll off to white', () => {
  // a bright sunset orange: per-channel ACES clips red and drags green up (orange -> yellow)
  const inp = [6, 2.2, 0.5], per = R.toneMap(inp, 0), keep = R.toneMap(inp, 1);
  const ratio = (c) => c[1] / c[0];
  assert.ok(Math.abs(ratio(keep) - inp[1] / inp[0]) < Math.abs(ratio(per) - inp[1] / inp[0]), 'hue-kept green/red ratio is nearer the input');
  // very bright light turns white, not a clipped saturated colour
  const hot = R.toneMap([200, 60, 10], 1);
  assert.ok(Math.min(...hot) > 0.9, 'a hot light desaturates toward white: ' + hot.map(v => v.toFixed(3)));
  // dark colours are untouched by the shoulder: same chroma as a plain luminance scale
  const dark = R.toneMap([0.06, 0.03, 0.01], 1);
  assert.ok(near(dark[1] / dark[0], 0.5, 1e-6));
});

test('split toning: tints keep luminance, shadows and highlights shift the right way per time of day', () => {
  const lum = (c) => R.LUMA[0] * c[0] + R.LUMA[1] * c[1] + R.LUMA[2] * c[2];
  for (const w of WX) {
    const g = R.gradeFor(w);
    assert.ok(g && g.shadows && g.highlights && g.hue >= 0 && g.hue <= 1, w + ' has a full grade');
    for (const k of ['shadows', 'highlights']) assert.ok(near(lum(R.gradeTint(g[k])), 1, 1e-9), `${w} ${k} normalised`);
  }
  const warmth = (w) => { const h = R.gradeTint(R.gradeFor(w).highlights); return h[0] / h[2]; };
  const blue = (w) => { const s = R.gradeTint(R.gradeFor(w).shadows); return s[2] / s[0]; };
  assert.ok(warmth('golden') > warmth('morning') && warmth('morning') > warmth('noon') && warmth('noon') >= warmth('overcast'), 'golden hour has the warmest highlights');
  assert.ok(blue('night') > blue('golden') && blue('night') > blue('noon'), 'night has the bluest shadows');
  assert.ok(R.gradeFor('night').temperature < 0 && R.gradeFor('golden').temperature > 0);
  // a mid grey under golden light: shadows lean cool, highlights warm
  const g = R.gradeFor('golden');
  const lo = R.splitTone([0.03, 0.03, 0.03], g.shadows, g.highlights), hi = R.splitTone([0.85, 0.85, 0.85], g.shadows, g.highlights);
  assert.ok(lo[2] > lo[0] && hi[0] > hi[2]);
  assert.deepEqual(R.splitTone([0.4, 0.4, 0.4], [1, 1, 1], [1, 1, 1]), [0.4, 0.4, 0.4], 'neutral tints change nothing');
  assert.equal(R.gradeFor('unknown'), R.GRADES.golden);
});

test('graphics pass 2 flags: water reflections on High/Ultra only, aerial perspective on Medium+, Low untouched', () => {
  const [lo, med, hi, ul] = R.PRESETS;
  assert.equal(lo.ssr, 0); assert.equal(lo.aerial, false);
  assert.equal(med.ssr, 0); assert.equal(med.aerial, true);
  assert.ok(hi.ssr > 0 && ul.ssr >= hi.ssr && hi.ssrDiv >= 2 && ul.ssrDiv >= 2, 'half resolution or less');
  assert.ok(hi.aerial && ul.aerial);
});

test('lens ghosts only on High/Ultra (final-pass ALU, no extra pass)', () => {
  assert.deepEqual(R.PRESETS.map(p => !!p.flare), [false, false, true, true]);
});
