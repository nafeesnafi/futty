// perf.js with "Phone (lightest)" (gfx 0 + settings.lite), run in a small fake browser (no WebGL):
// first-run / phone caps keep the select in step, auto quality steps Low -> Phone and then stops,
// Islands view distance and texture size follow lite.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const R = require('../js/render.js');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'js', 'perf.js'), 'utf8');

function load(settings, o) {
  o = o || {};
  const store = { 'fsg.vanguard.settings': JSON.stringify(settings) };
  const sel = { value: '' };
  const el = () => ({ style: {}, textContent: '' });
  const G = { settings: Object.assign({}, settings), touch: !!o.touch, running: true, paused: false, fps: 60, camera: null, setups: 0 };
  G.setupRenderer = () => { G.setups++; };
  const window = { VG: { Game: G, Render: R, ticks: [], safe: (l, f) => f() } };
  const sandbox = {
    window, console, Math, JSON, Set, Map, WeakMap, WeakSet, Promise, Int32Array, Uint16Array, Uint32Array,
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
    navigator: { deviceMemory: o.mem, webdriver: false },
    location: { search: '' },
    document: { getElementById: (id) => (id === 'optGfx' ? sel : null), createElement: el, body: { appendChild() {} }, hidden: false },
    setTimeout: () => 0, clearTimeout: () => {},
  };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(SRC, sandbox, { filename: 'perf.js' });
  return { G, PF: window.VG.Perf, sel, store, VG: window.VG };
}

test('saved Phone setting: kept on a phone, select shows -1', () => {
  const { G, sel } = load({ gfx: 0, lite: true }, { touch: true, mem: 3 });
  assert.equal(G.settings.gfx, 0); assert.equal(G.settings.lite, true); assert.equal(sel.value, '-1');
});

test('lite never survives on top of another preset; old saves show their preset', () => {
  const a = load({ gfx: 2, lite: true });
  assert.equal(a.G.settings.lite, false); assert.equal(a.sel.value, '2');
  const b = load({ gfx: 0 });
  assert.equal(b.G.settings.lite, false); assert.equal(b.sel.value, '0');
});

test('view distance and texture size: Phone 380 m / 256 px, Low unchanged at 600 m / 512 px', () => {
  const low = load({ gfx: 0, lite: false });
  assert.equal(low.PF.far(), 600); assert.equal(low.PF.texMax(), 512);
  const ph = load({ gfx: 0, lite: true });
  assert.equal(ph.PF.far(), 380); assert.equal(ph.PF.texMax(), 256);
  assert.equal(load({ gfx: 3 }).PF.far(), 2600);
});

test('auto quality: Medium -> Low -> Phone, then stops; saved and shown each time', () => {
  const { G, PF, sel, store } = load({ gfx: 1, lite: false });
  assert.equal(PF.lower(), true);
  assert.deepEqual([G.settings.gfx, G.settings.lite, sel.value], [0, false, '0']);
  assert.equal(PF.lower(), true);
  assert.deepEqual([G.settings.gfx, G.settings.lite, sel.value], [0, true, '-1']);
  const saved = JSON.parse(store['fsg.vanguard.settings']);
  assert.deepEqual([saved.gfx, saved.lite], [0, true]);
  assert.equal(PF.lower(), false, 'nothing below Phone');
  assert.equal(G.settings.gfx, 0, 'gfx never goes to -1');
  assert.equal(G.setups, 2);
});
