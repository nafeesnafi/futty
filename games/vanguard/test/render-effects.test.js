// Render-quality preset fields (js/render.js): Low gets nothing new, Medium no raymarch / extra passes,
// High and Ultra the volumetric fog, mip bloom and detail normals; costs only rise with the preset.
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../js/render.js');

test('Low: every new effect is off (no new passes, no new shader code)', () => {
  const p = R.PRESETS[0];
  for (const k of ['sss', 'caustics', 'detail', 'aoBilateral', 'vol', 'lensDirt']) assert.equal(p[k], false, k);
  assert.equal(p.volSteps, 0); assert.equal(p.bloomMips, 0);
});

test('Medium: material-only effects, no raymarch, no mip bloom', () => {
  const p = R.PRESETS[1];
  assert.ok(p.sss && p.caustics);
  assert.ok(!p.vol && !p.volSteps && !p.bloomMips && !p.detail && !p.aoBilateral && !p.lensDirt);
});

test('High / Ultra: volumetric fog (8 steps 1/4 res, 16 steps 1/2 res), mip bloom, lens dirt on Ultra only', () => {
  const h = R.PRESETS[2], u = R.PRESETS[3];
  assert.ok(h.vol && h.volSteps === 8 && h.volDiv === 4 && h.bloomMips >= 4 && h.detail && h.aoBilateral && !h.lensDirt);
  assert.ok(u.vol && u.volSteps === 16 && u.volDiv === 2 && u.bloomMips >= h.bloomMips && u.lensDirt);
  for (let i = 1; i < 4; i++) {
    const a = R.PRESETS[i - 1], b = R.PRESETS[i];
    assert.ok(b.volSteps >= a.volSteps && b.bloomMips >= a.bloomMips, 'costs rise with the preset');
  }
});
