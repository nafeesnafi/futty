// node --test games/vanguard/test/assets*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'manifest.json'), 'utf8'));
const BIG = new Set(['overhead_crane', 'modular_electricity_poles']);

test('manifest lists models within budget, with files and licences', () => {
  assert.ok(manifest.models.length >= 30, 'at least 30 models');
  let total = 0;
  const ids = new Set();
  for (const m of manifest.models) {
    assert.ok(!ids.has(m.id), 'unique id ' + m.id); ids.add(m.id);
    const file = path.join(ROOT, m.file);
    assert.ok(fs.existsSync(file), 'file exists: ' + m.file);
    const size = fs.statSync(file).size;
    assert.strictEqual(size, m.size, 'size matches for ' + m.id);
    assert.strictEqual(fs.readFileSync(file).toString('ascii', 0, 4), 'glTF', 'binary glTF ' + m.id);
    assert.ok(m.tris > 0 && m.tris <= (BIG.has(m.id) ? 40000 : 15000), 'tris budget ' + m.id + ' ' + m.tris);
    assert.ok(fs.existsSync(path.join(path.dirname(file), 'LICENSE.txt')), 'LICENSE ' + m.id);
    assert.ok(m.bbox && m.bbox.size.every((v) => v > 0 && v < 30), 'bbox in metres ' + m.id);
    for (const p of m.presets || []) assert.ok(typeof p === 'string' && p.length, 'preset ' + m.id);
    total += size;
  }
  assert.ok(total <= 35 * 1048576, 'models total ' + (total / 1048576).toFixed(1) + 'MB <= 35MB');
});

test('pbr sets exist with maps and licence', () => {
  assert.ok(manifest.pbr.length >= 12);
  let total = 0;
  for (const p of manifest.pbr) {
    const dir = path.join(ROOT, p.dir);
    for (const m of ['diff', 'nor_gl', 'rough']) assert.ok(p.maps.includes(m) && fs.existsSync(path.join(dir, m + '.jpg')), p.id + ' ' + m);
    for (const m of p.maps) total += fs.statSync(path.join(dir, m + '.jpg')).size;
    assert.ok(fs.existsSync(path.join(dir, 'LICENSE.txt')), 'LICENSE ' + p.id);
  }
  assert.ok(total <= 20 * 1048576, 'pbr total');
});

test('font files and OFL licence are present', () => {
  for (const f of ['noto-sans-bengali-bengali-400-normal.woff2', 'noto-sans-bengali-bengali-700-normal.woff2', 'OFL.txt']) {
    assert.ok(fs.existsSync(path.join(ROOT, 'assets', 'fonts', f)), f);
  }
});

test('sign names are plausible Bangla with transliteration', () => {
  const window = {};
  const sandbox = { window, THREE: {}, document: { currentScript: null }, console, Math, Promise, URL };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js', 'signs.js'), 'utf8'), sandbox);
  const S = window.VG.Signs;
  assert.ok(S && Array.isArray(S.names));
  assert.ok(S.names.length >= 40, '40+ names');
  const seen = new Set();
  for (const n of S.names) {
    assert.match(n.bn, /^[ঀ-৿\s\-]+$/, 'Bangla only: ' + n.bn);
    assert.match(n.en, /^[A-Za-z0-9 &\-\/']+$/, 'Latin: ' + n.en);
    assert.ok(n.kind && n.phone && /^01\d{3}-\d{6}$/.test(n.phone), 'phone ' + n.phone);
    assert.ok(!seen.has(n.bn), 'unique ' + n.bn); seen.add(n.bn);
  }
  const kinds = new Set(S.names.map((n) => n.kind));
  for (const k of ['pharmacy', 'tea', 'hardware', 'mobile', 'tailor', 'sweets', 'rice', 'electronics', 'hotel']) assert.ok(kinds.has(k), 'kind ' + k);
});

test('GLTFLoader is vendored as a global', () => {
  const src = fs.readFileSync(path.join(ROOT, 'js', 'lib', 'gltf-loader.js'), 'utf8');
  assert.ok(/THREE\.GLTFLoader = GLTFLoader/.test(src));
  assert.ok(!/^\s*(import|export)\s/m.test(src), 'no ES module syntax');
  assert.ok(/MIT License/.test(src));
});
