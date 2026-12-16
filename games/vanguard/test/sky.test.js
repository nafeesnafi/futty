// Pure helpers of js/sky.js (run: node --test games/vanguard/test/sky*.test.js)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

require('../js/sky.js'); // without THREE / document only the helpers are defined
const T = globalThis.VG.Sky._test;
const SKY = path.join(__dirname, '../assets/sky');

// tiny flat (uncompressed) RGBE file: every pixel dim blue-grey, one hot pixel at (hx, hy)
function synthRGBE(w, h, hx, hy) {
  const head = Buffer.from(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${h} +X ${w}\n`, 'latin1');
  const px = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) px.set([100, 110, 128, 128], i * 4); // ~0.4, 0.43, 0.5
  px.set([128, 120, 100, 132], (hy * w + hx) * 4);                    // 128 * 2^(132-136) = 8 (warm)
  return new Uint8Array(Buffer.concat([head, px]));
}

test('preset table covers every weather choice and is complete', () => {
  assert.deepStrictEqual(T.WX, ['morning', 'noon', 'golden', 'overcast', 'rain', 'night']);
  for (const w of T.WX) {
    const p = T.PRESETS[w];
    assert.ok(p, w);
    for (const k of ['hdri', 'sun', 'sunColor', 'skyMean', 'encK', 'horizon', 'zenith', 'sky', 'sunI', 'sunTint', 'hemi', 'fog', 'exposure', 'ground'])
      assert.ok(p[k] !== undefined, w + '.' + k);
    const d = T.derive(w);
    assert.ok(d.sunDir[1] >= Math.sin(p.minEl) - 1e-9, w + ' sun high enough for shadows');
    assert.ok(Math.abs(Math.hypot(...d.sunDir) - 1) < 1e-6, w + ' sun normalised');
    assert.ok(Math.max(...d.sunColor) === 1, w + ' sun colour normalised');
  }
  assert.ok(T.PRESETS.night.night && T.PRESETS.rain.rain && T.PRESETS.rain.wet === 1);
});

test('preset measurements match the committed assets (sky.json from tools/fetch-sky.js)', () => {
  for (const w of T.WX) {
    const dir = path.join(SKY, w);
    if (!fs.existsSync(path.join(dir, 'sky.json'))) continue; // assets not fetched in this checkout
    const j = JSON.parse(fs.readFileSync(path.join(dir, 'sky.json'), 'utf8'));
    const p = T.PRESETS[w];
    assert.strictEqual(j.hdri, p.hdri, w);
    assert.deepStrictEqual(j.sunDir, p.sun, w + ' sun');
    assert.strictEqual(j.skyMean, p.skyMean, w + ' skyMean');
    assert.strictEqual(j.encK, p.encK, w + ' encK');
    for (const f of ['sky_1k.hdr', 'bg_4k.jpg', 'bg_2k.jpg', 'LICENSE.txt']) assert.ok(fs.existsSync(path.join(dir, f)), w + '/' + f);
    assert.match(fs.readFileSync(path.join(dir, 'LICENSE.txt'), 'utf8'), /CC0/);
  }
});

test('decodeRGBE reads a flat file', () => {
  const img = T.decodeRGBE(synthRGBE(16, 8, 3, 2));
  assert.strictEqual(img.width, 16); assert.strictEqual(img.height, 8);
  assert.ok(Math.abs(img.data[0] - 100 / 256) < 1e-6);
  const o = (2 * 16 + 3) * 3;
  assert.ok(Math.abs(img.data[o] - 8) < 1e-6 && img.data[o + 2] < img.data[o]);
});

test('decodeRGBE reads new-style RLE scanlines', () => {
  const w = 8, h = 1;
  const head = Buffer.from(`#?RADIANCE\n\n-Y ${h} +X ${w}\n`, 'latin1');
  // planes: R run of 8 x 64, G literal 8 values, B run 128, E run 129
  const line = Buffer.from([2, 2, 0, w, 128 + 8, 64, 8, 1, 2, 3, 4, 5, 6, 7, 8, 128 + 8, 128, 128 + 8, 129]);
  const img = T.decodeRGBE(new Uint8Array(Buffer.concat([head, line])));
  assert.ok(Math.abs(img.data[0] - 0.5) < 1e-6);         // 64 * 2^(129-136)
  assert.ok(Math.abs(img.data[3 * 7 + 1] - 8 / 128) < 1e-6);
  assert.ok(Math.abs(img.data[2] - 1) < 1e-6);
});

test('sun direction from the brightest pixel follows three.js equirect mapping', () => {
  const w = 64, h = 32, hx = 40, hy = 8;
  const a = T.analyseSky(T.decodeRGBE(synthRGBE(w, h, hx, hy)));
  const phi = ((hx + 0.5) / w - 0.5) * 2 * Math.PI, el = (0.5 - (hy + 0.5) / h) * Math.PI;
  const want = [Math.cos(phi) * Math.cos(el), Math.sin(el), Math.sin(phi) * Math.cos(el)];
  for (let i = 0; i < 3; i++) assert.ok(Math.abs(a.sunDir[i] - want[i]) < 1e-3, 'axis ' + i);
  // three.js: u = atan(z, x) / 2pi + 0.5, v = asin(y) / pi + 0.5 (v = 1 at the top row)
  const u = Math.atan2(want[2], want[0]) / (2 * Math.PI) + 0.5, v = Math.asin(want[1]) / Math.PI + 0.5;
  assert.ok(Math.abs(u - (hx + 0.5) / w) < 1e-6 && Math.abs(v - (1 - (hy + 0.5) / h)) < 1e-6);
  assert.ok(a.sunColor[0] === 1 && a.sunColor[2] < 1, 'warm sun colour');
  assert.ok(a.skyMean > 0.3 && a.skyMean < 0.6, 'sky mean without the sun');
});

test('sun extraction is safe across the panorama seam', () => {
  const w = 64, h = 32;
  const bytes = synthRGBE(w, h, 0, 6);
  const off = bytes.length - w * h * 4;
  bytes.set([128, 120, 100, 132], off + (6 * w + (w - 1)) * 4); // second hot pixel on the other side of the seam
  const a = T.analyseSky(T.decodeRGBE(bytes));
  assert.ok(a.sunDir[0] < -0.5 && Math.abs(a.sunDir[2]) < 0.05, JSON.stringify(a.sunDir)); // u = 0 / 1 is -x
});

test('yaw rotation and sun lift', () => {
  const d = T.yawDir([1, 0, 0], Math.PI / 2);
  assert.ok(Math.abs(d[0]) < 1e-9 && Math.abs(d[2] - 1) < 1e-9);
  const l = T.liftSun([1, 0.05, 0], 0.3);
  assert.ok(Math.abs(Math.asin(l[1]) - 0.3) < 1e-9 && Math.abs(Math.hypot(...l) - 1) < 1e-9);
  assert.deepStrictEqual(T.liftSun([0, 1, 0], 0.3), [0, 1, 0]);
});

test('wx resolution: presets pass through, anything else picks a preset', () => {
  for (const w of T.WX) assert.strictEqual(T.resolveWx(w), w);
  assert.strictEqual(T.resolveWx('random', () => 0), 'morning');
  assert.strictEqual(T.resolveWx('random', () => 0.999), 'night');
  assert.ok(T.WX.includes(T.resolveWx(undefined)));
});
