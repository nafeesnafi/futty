// Builds the Compound collision world in node (no WebGL): physics.js, map.js, detail.js and nav.js run for real,
// THREE and the canvas texture helpers are a universal do-nothing stub. Used by yard*.test.js.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const JS = path.join(__dirname, '..', 'js');

// Anything: callable, constructible, every property is itself, numbers coerce to 0, not a thenable.
function makeStub() {
  const fn = function () { return stub; };
  const stub = new Proxy(fn, {
    get(t, k) {
      if (k === Symbol.toPrimitive) return () => 0;
      if (k === Symbol.iterator) return function* () { /* empty */ };
      if (k === 'then') return undefined;
      if (k === 'length') return 0;
      return stub;
    },
    set() { return true; },
    apply() { return stub; },
    construct() { return stub; },
    has() { return true; },
  });
  return stub;
}

function build(gfx, opts) {
  opts = opts || {};
  const stub = makeStub();
  const window = {};
  const sandbox = {
    window, THREE: stub, console: { log() {}, warn() {}, error: (...a) => { if (opts.errors) opts.errors.push(a.join(' ')); } },
    document: { currentScript: null, createElement: () => stub }, Math, Promise, Map, Set, JSON, Array, Object, Float32Array,
    Uint8Array, Uint16Array, Uint32Array, Int32Array, Number, String, Symbol, Proxy, Error, isFinite, parseInt,
  };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  const VG = window.VG = {};
  VG.safe = (label, fn) => { try { return fn(); } catch (e) { if (opts.errors) opts.errors.push(label + ': ' + (e && e.stack || e)); return undefined; } };
  VG.ticks = [];
  VG.Tex = stub; VG.PBR = stub;
  for (const f of ['physics.js', 'map.js', 'detail.js', 'nav.js']) vm.runInContext(fs.readFileSync(path.join(JS, f), 'utf8'), sandbox, { filename: f });
  if (VG.Detail) VG.Detail.noVisual = true; // colliders only
  const info = VG.Map.build(stub, gfx);
  if (opts.nav) VG.Nav.build(info.bounds);
  return { VG, P: VG.Phys, info };
}

// Box list without runtime bookkeeping, for comparisons.
function boxes(P) {
  return JSON.parse(JSON.stringify(P.boxes.map((b) => [b.x0, b.y0, b.z0, b.x1, b.y1, b.z1, b.mat, !!b.pen, !!b.walk, b.cover !== false].map((v) => (typeof v === 'number' ? +v.toFixed(4) : v)))));
}

module.exports = { build, boxes };
