// Builds the Islands free-roam scene in node with the real three.js and the real game modules (no WebGL, no
// browser): a small fake DOM (elements, 2D canvas contexts that draw nothing, localStorage) stands in for the page.
// Used by tools/islands-draw-budget.js and test/islands-draw-budget.test.js to count what each graphics setting
// would draw. GLTF assets and image files do not load here (procedural fallbacks are what gets counted).
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const THREE_SRC = path.join(ROOT, '..', 'shared', 'lib', 'three.min.js');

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

// a DOM-ish object: real storage for what is set, sensible defaults, the universal stub for the rest
function makeEl(tag, stub) {
  const store = { tagName: String(tag || 'div').toUpperCase(), style: {}, dataset: {}, children: [], width: 300, height: 150, textContent: '', innerHTML: '', value: '' };
  const cls = new Set();
  store.classList = { add: (...a) => a.forEach(c => cls.add(c)), remove: (...a) => a.forEach(c => cls.delete(c)), toggle: (c, on) => { const v = on === undefined ? !cls.has(c) : !!on; if (v) cls.add(c); else cls.delete(c); return v; }, contains: (c) => cls.has(c) };
  store.children = new Proxy([], { get(t, k) { if (typeof k === 'string' && /^\d+$/.test(k) && !(k in t)) t[k] = makeEl('div', stub); return t[k]; } });
  store.appendChild = (c) => { store.children.push(c); return c; };
  store.removeChild = (c) => c; store.remove = () => {}; store.insertBefore = (c) => c; store.append = () => {};
  store.addEventListener = () => {}; store.removeEventListener = () => {}; store.setAttribute = () => {}; store.getAttribute = () => null;
  store.querySelector = () => makeEl('div', stub); store.querySelectorAll = () => [];
  store.getBoundingClientRect = () => ({ left: 0, top: 0, width: 960, height: 540, right: 960, bottom: 540 });
  store.focus = () => {}; store.blur = () => {}; store.click = () => {};
  let ctx = null;
  store.getContext = (kind) => {
    if (kind !== '2d') return null;
    if (!ctx) ctx = makeCtx(proxy, stub);
    return ctx;
  };
  store.toDataURL = () => 'data:,';
  const proxy = new Proxy(store, {
    get(t, k) { if (k in t) return t[k]; if (typeof k === 'symbol') return undefined; return stub; },
    set(t, k, v) { t[k] = v; return true; },
  });
  return proxy;
}
function makeCtx(canvas, stub) {
  const data = (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(Math.max(1, (w | 0) * (h | 0) * 4)) });
  const store = {
    canvas, fillStyle: '#000', strokeStyle: '#000', font: '10px sans-serif', globalAlpha: 1, lineWidth: 1, textAlign: 'start', textBaseline: 'alphabetic',
    globalCompositeOperation: 'source-over', filter: 'none', imageSmoothingEnabled: true, shadowBlur: 0, shadowColor: '', lineCap: 'butt', lineJoin: 'miter',
    measureText: (s) => ({ width: String(s).length * 6, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }),
    getImageData: (x, y, w, h) => data(w, h), createImageData: (w, h) => (typeof w === 'object' ? data(w.width, w.height) : data(w, h)),
    createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }), createPattern: () => ({ setTransform() {} }),
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
  };
  return new Proxy(store, {
    get(t, k) { if (k in t) return t[k]; if (typeof k === 'symbol') return undefined; return () => {}; },
    set(t, k, v) { t[k] = v; return true; },
  });
}

function loadScripts(sandbox, files) {
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sandbox, { filename: f });
}

// the Islands script list from index.html (order kept), without networking/voice/audio that need a real browser
function islandScripts() {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const all = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]).filter(s => !s.startsWith('..'));
  const skip = /lib\/|player\.js|bots\.js|net\.js|voice\.js|touch\.js|islands\/online\.js|game\.js|hud\.js|campaign\.js/;
  return all.filter(s => !skip.test(s));
}

// build(gfx, lite, opts) -> { THREE, VG, G, scene, errors }
function build(gfx, lite, opts) {
  opts = opts || {};
  const stub = makeStub();
  const errors = [];
  const els = new Map();
  const store = {};
  const document = {
    currentScript: null, hidden: false, body: makeEl('body', stub), documentElement: makeEl('html', stub), head: makeEl('head', stub),
    createElement: (t) => makeEl(t, stub), createElementNS: (ns, t) => makeEl(t, stub),
    getElementById: (id) => { if (!els.has(id)) els.set(id, makeEl('div', stub)); return els.get(id); },
    querySelector: () => makeEl('div', stub), querySelectorAll: () => [], addEventListener() {}, removeEventListener() {},
    fonts: { load: () => Promise.resolve([]), ready: Promise.resolve(), add() {} },
  };
  store['fsg.vanguard.settings'] = JSON.stringify({ gfx, lite: !!lite, wx: opts.wx || 'noon', fov: 70, sens: 1 });
  let now = 0;
  // an ordinary global object (DONT_CONTEXTIFY): a contextified sandbox makes every global lookup ~30x slower
  const sandbox = vm.createContext(vm.constants.DONT_CONTEXTIFY);
  Object.assign(sandbox, {
    console: { log: opts.verbose ? console.log : () => {}, info() {}, warn: opts.verbose ? console.warn : () => {}, error: (...a) => errors.push(a.map(x => (x && x.stack) || String(x)).join(' ')) },
    document, navigator: { webdriver: true, deviceMemory: 8, userAgent: 'node', hardwareConcurrency: 8, maxTouchPoints: 0 },
    location: { search: '?noautoperf', hash: '', href: 'http://localhost/games/vanguard/index.html', protocol: 'http:', hostname: 'localhost' },
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, screen: { width: 1920, height: 1080 },
    matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    addEventListener() {}, removeEventListener() {}, dispatchEvent() {},
    setTimeout: (f) => { if (typeof f === 'function') sandbox.__timeouts.push(f); return 1; }, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
    requestAnimationFrame: () => 1, cancelAnimationFrame() {},
    performance: { now: () => now },
    fetch: () => Promise.reject(new Error('no fetch in node')),
    Image: function () { return makeEl('img', stub); }, HTMLImageElement: function () {}, HTMLCanvasElement: function () {}, ImageBitmap: undefined,
    AudioContext: undefined, webkitAudioContext: undefined, speechSynthesis: undefined,
    URL, Blob: function () {}, TextDecoder, TextEncoder, atob: (s) => Buffer.from(s, 'base64').toString('binary'), btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
    __timeouts: [],
  });
  sandbox.window = sandbox; sandbox.self = sandbox;
  // deterministic runs (traffic, people, weather picks): a seeded Math.random in the sandbox
  vm.runInContext(`(function () { let a = ${(opts.seed >>> 0) || 12345}; Math.random = function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();`, sandbox);
  vm.runInContext(fs.readFileSync(THREE_SRC, 'utf8'), sandbox, { filename: 'three.min.js' });
  const THREE = sandbox.THREE;
  const VG = sandbox.VG = {};
  VG.ticks = [];
  VG.safe = (label, fn) => { try { return fn(); } catch (e) { errors.push(label + ': ' + ((e && e.stack) || e)); return undefined; } };

  // a minimal game object (game.js needs a real canvas / WebGL)
  const settings = Object.assign({ mode: 'ffa', bots: 6, diff: 1, sens: 1, fov: 70, gfx, wx: opts.wx || 'noon', lite: !!lite }, {});
  const G = VG.Game = {
    settings, running: false, paused: false, ended: false, built: false, fps: 60, timeScale: 1, now: 0, touch: false, firstRun: false,
    input: { down: {}, pressed: {}, mouse: [false, false, false], wheel: 0, stick: null },
    keyLabel: () => 'F', requestLock() {}, setPaused(p) { G.paused = !!p; }, quitToMenu() {}, resetModeState() {}, onMatchStart: null,
    resolveWx: (c) => c || 'noon', envFor: () => null, store: { get: (k, d) => d, set() {} }, setupRenderer() {}, addKillfeed() {}, toast() {},
  };
  G.buildCore = () => {
    if (G.camera) return;
    G.camera = new THREE.PerspectiveCamera(70, 1280 / 720, 0.1, 900);
    G.vmScene = new THREE.Scene(); G.vmCamera = new THREE.PerspectiveCamera(54, 1280 / 720, 0.01, 100); G.vmRoot = new THREE.Group(); G.vmScene.add(G.vmRoot);
  };
  // modules that need the page/WebGL become stubs; the rest is the real code
  VG.HUD = stub; VG.Audio = stub; VG.Net = null; VG.Voice = stub; VG.Touch = stub;
  VG.Player = function (g) { return { pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, pitch: 0, alive: true, health: 100, team: 0, reset() {}, eye: () => new THREE.Vector3(), weapons: {}, cur: 'ar' }; };
  const files = islandScripts();
  try { loadScripts(sandbox, files); } catch (e) { errors.push('load: ' + (e && e.stack || e)); }
  VG.HUD = stub; VG.Audio = stub;
  G.buildCore();
  G.player = new VG.Player(G);
  if (!VG.FX || !VG.FX.init) VG.FX = stub;
  const I = VG.Islands;
  I.start();
  const flush = () => { let n = 0; while (sandbox.__timeouts.length && n++ < 1000) { const f = sandbox.__timeouts.shift(); try { f(); } catch (e) { errors.push('timeout: ' + (e && e.stack || e)); } } };
  flush();
  const scene = G.scene;
  // run the game's ticks once so per-frame visibility (distance culling, LOD swaps) settles for a viewpoint
  function settle(frames, dt) {
    for (let i = 0; i < (frames || 3); i++) {
      now += (dt || 1 / 60) * 1000;
      for (const t of VG.ticks) { try { t(dt || 1 / 60, dt || 1 / 60, G); } catch (e) { errors.push('tick: ' + (e && e.message)); } }
      flush();
    }
    scene.updateMatrixWorld(true);
  }
  return { THREE, VG, G, I, scene, errors, settle, sandbox };
}

module.exports = { build, makeStub };
