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
  if (o.firstRun != null) G.firstRun = o.firstRun;
  G.setupRenderer = () => { G.setups++; };
  const window = { VG: { Game: G, Render: Object.assign({}, R, o.render || {}), ticks: [], safe: (l, f) => f() } };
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

test('first visit (game.js already saved its defaults): PCs start on Medium, phones on Low, saved and shown', () => {
  // game.js defaults to gfx 2 and saves straight away, so localStorage is never empty when perf.js runs
  const pc = load({ gfx: 2, lite: false }, { firstRun: true });
  assert.deepEqual([pc.G.settings.gfx, pc.G.settings.lite, pc.sel.value], [1, false, '1']);
  assert.equal(JSON.parse(pc.store['fsg.vanguard.settings']).gfx, 1);
  const lowMem = load({ gfx: 2 }, { firstRun: true, mem: 4 });
  assert.equal(lowMem.G.settings.gfx, 0);
  const phone = load({ gfx: 0, lite: true }, { firstRun: true, touch: true, mem: 3 }); // game.js picked Phone (lightest)
  assert.deepEqual([phone.G.settings.gfx, phone.G.settings.lite, phone.sel.value], [0, true, '-1']);
  const back = load({ gfx: 3, lite: false }, { firstRun: false });
  assert.equal(back.G.settings.gfx, 3, 'a returning player keeps their choice');
});

test('auto quality: steps down only once dynamic resolution is at its floor, then waits; never below Phone', () => {
  let floor = false;
  const { G, PF, VG } = load({ gfx: 3, lite: false }, { render: { dynAtFloor: () => floor } });
  const tick = VG.ticks[VG.ticks.length - 1];
  const run = (secs, fps) => { for (let t = 0; t < secs; t += 1 / 30) { G.fps = fps; tick(1 / 30, 1 / 30); } };
  run(6.1, 60); // warm-up
  run(10, 45);
  assert.equal(G.settings.gfx, 3, 'resolution still has room: no step');
  floor = true;
  run(4.5, 45);
  assert.equal(G.settings.gfx, 2, 'one step after ~4 s at the floor under 48 fps');
  run(8, 45);
  assert.equal(G.settings.gfx, 2, 'cool-down: no second step straight away');
  run(8, 45);
  assert.equal(G.settings.gfx, 1);
  run(30, 55);
  assert.equal(G.settings.gfx, 1, 'steady above 48 fps: stays');
  floor = false;
  run(30, 20);
  assert.ok(G.settings.gfx === 0, 'under 30 fps it steps down whatever the resolution');
  run(60, 10);
  assert.deepEqual([G.settings.gfx, G.settings.lite], [0, true], 'stops at Phone (lightest)');
  assert.ok(!PF.lower());
});
