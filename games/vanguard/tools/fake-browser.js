// A small fake browser for node (dev only): enough DOM, canvas 2D, WebAudio and WebGLRenderer stubs to load
// index.html's scripts into one node global and run the real game loop logic without drawing.
// Used by tools/islands-cpu-profile.js and test/islands-cpu-budget.test.js.
//   const FB = require('./fake-browser.js'); FB.install({ settings, touch }); FB.loadGame(); ...
// Counters (reset with FB.counts.reset()): dom (DOM text/html/style/class writes), ctx2d (2D canvas calls),
// audio (WebAudio nodes created), canvases (canvas elements created).
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const counts = { dom: 0, ctx2d: 0, audio: 0, canvases: 0, reset() { this.dom = this.ctx2d = this.audio = this.canvases = 0; } };
const noop = () => {};

// ---------- canvas 2D ----------
function call2d() { counts.ctx2d++; }
function make2d(canvas) {
  const target = {
    canvas, fillStyle: '#000', strokeStyle: '#000', font: '10px sans-serif', globalAlpha: 1, lineWidth: 1,
    textAlign: 'start', textBaseline: 'alphabetic', globalCompositeOperation: 'source-over', filter: 'none',
    measureText: (s) => { counts.ctx2d++; const n = String(s).length * 6; return { width: n, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }; },
    getImageData: (x, y, w, h) => { counts.ctx2d++; return { width: w, height: h, data: new Uint8ClampedArray(Math.max(1, w * h * 4)) }; },
    createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(Math.max(1, w * h * 4)) }),
    createLinearGradient: () => ({ addColorStop: noop }), createRadialGradient: () => ({ addColorStop: noop }),
    createConicGradient: () => ({ addColorStop: noop }), createPattern: () => ({ setTransform: noop }),
    isPointInPath: () => false, getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }), getLineDash: () => [],
  };
  return new Proxy(target, {
    get(t, k) { if (k in t) return t[k]; return call2d; },
    set(t, k, v) { t[k] = v; return true; },
  });
}

// ---------- elements ----------
const IDS = new Map(); // id -> element (index.html's elements and any element given an id)
const VOID = new Set(['br', 'img', 'input', 'hr', 'meta', 'link', 'source', 'wbr', 'col', 'area', 'base', 'embed', 'track']);
// just enough HTML parsing for code that builds markup and then reads el.children[i] / querySelector by tag
function parseInto(el, html) {
  const stack = [el], re = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)([^>]*?)(\/?)>/g;
  let m;
  while ((m = re.exec(html))) {
    const [, close, tag, attrs, self] = m, top = stack[stack.length - 1];
    if (close) { if (stack.length > 1) stack.pop(); continue; }
    const c = new El(tag); c.parentNode = top; top.children.push(c);
    const id = /\bid="([^"]*)"/.exec(attrs); if (id) c.id = id[1];
    const cl = /\bclass="([^"]*)"/.exec(attrs); if (cl) { c.className = cl[1]; for (const x of cl[1].split(/\s+/)) if (x) c.classList.s.add(x); }
    if (!self && !VOID.has(tag.toLowerCase())) stack.push(c);
  }
}
class ClassList {
  constructor(el) { this.el = el; this.s = new Set(); }
  // counted only when the class list really changes (browsers skip the style work otherwise)
  add(...c) { for (const x of c) if (!this.s.has(x)) { counts.dom++; this.s.add(x); } }
  remove(...c) { for (const x of c) if (this.s.has(x)) { counts.dom++; this.s.delete(x); } }
  toggle(c, f) { const on = f === undefined ? !this.s.has(c) : !!f; if (on !== this.s.has(c)) counts.dom++; if (on) this.s.add(c); else this.s.delete(c); return on; }
  contains(c) { return this.s.has(c); }
}
function styleProxy() {
  const t = { setProperty(k, v) { counts.dom++; t[k] = v; }, removeProperty(k) { delete t[k]; }, getPropertyValue(k) { return t[k] || ''; } };
  return new Proxy(t, { set(o, k, v) { if (o[k] !== v) counts.dom++; o[k] = v; return true; } });
}
class El {
  constructor(tag, id) {
    this.tagName = String(tag || 'div').toUpperCase(); this.nodeName = this.tagName; this.id = id || '';
    this.style = styleProxy(); this.classList = new ClassList(this); this.dataset = {}; this.children = []; this.childNodes = this.children;
    this._text = ''; this._html = ''; this.value = ''; this.parentNode = null; this.attrs = {}; this.listeners = {};
    this.width = 300; this.height = 150; this.offsetWidth = 100; this.offsetHeight = 20; this.clientWidth = 100; this.clientHeight = 20;
    this.checked = false; this.disabled = false; this.hidden = false; this.title = ''; this.src = ''; this.href = '';
    this.scrollTop = 0; this.scrollHeight = 0; this.options = []; this.selectedIndex = 0; this.files = [];
    if (this.tagName === 'CANVAS') counts.canvases++;
  }
  get textContent() { return this._text; }
  set textContent(v) { v = String(v); if (v !== this._text) counts.dom++; this._text = v; }
  get innerText() { return this._text; }
  set innerText(v) { this.textContent = v; }
  get innerHTML() { return this._html; }
  set innerHTML(v) { v = String(v); if (v === this._html) return; counts.dom++; this._html = v; this.children.length = 0; parseInto(this, v); }
  get className() { return [...this.classList.s].join(' '); }
  set className(v) { v = String(v); if (v !== this.className) counts.dom++; this.classList.s = new Set(v.split(/\s+/).filter(Boolean)); }
  get id() { return this._id; }
  set id(v) { this._id = String(v); if (v) IDS.set(String(v), this); }
  get firstChild() { return this.children[0] || null; }
  get lastChild() { return this.children[this.children.length - 1] || null; }
  get firstElementChild() { return this.firstChild; }
  get childElementCount() { return this.children.length; }
  get parentElement() { return this.parentNode; }
  get nextSibling() { return null; }
  getContext(kind) { if (kind === '2d') return this._ctx || (this._ctx = make2d(this)); return null; }
  toDataURL() { return 'data:image/png;base64,'; }
  toBlob(cb) { cb && cb(null); }
  addEventListener(k, f) { (this.listeners[k] = this.listeners[k] || []).push(f); }
  removeEventListener(k, f) { const a = this.listeners[k]; if (a) { const i = a.indexOf(f); if (i >= 0) a.splice(i, 1); } }
  dispatchEvent(e) { for (const f of this.listeners[e.type] || []) f(e); return true; }
  appendChild(c) { if (c) { counts.dom++; this.children.push(c); c.parentNode = this; } return c; }
  append(...c) { for (const x of c) if (typeof x === 'object') this.appendChild(x); }
  prepend(...c) { for (const x of c) if (typeof x === 'object') { this.children.unshift(x); x.parentNode = this; } }
  insertBefore(c) { return this.appendChild(c); }
  insertAdjacentHTML() { counts.dom++; }
  insertAdjacentElement(p, c) { return this.appendChild(c); }
  removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); if (c) c.parentNode = null; return c; }
  replaceChildren(...c) { this.children.length = 0; this.append(...c); }
  replaceWith() {}
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  cloneNode() { return new El(this.tagName); }
  contains(c) { return c === this || this.children.includes(c); }
  // simple selectors only: tag, #id, .class, tag.class (the last part of a descendant selector is used)
  querySelectorAll(sel) {
    const out = [], parts = String(sel).split(',').map(x => x.trim().split(/\s+/).pop());
    const test = (e) => parts.some(p => {
      const m = /^([a-zA-Z0-9-]*)((?:[#.][\w-]+)*)/.exec(p) || [];
      if (m[1] && e.tagName !== m[1].toUpperCase()) return false;
      for (const q of (m[2] || '').match(/[#.][\w-]+/g) || []) { if (q[0] === '#' ? e.id !== q.slice(1) : !e.classList.contains(q.slice(1))) return false; }
      return !!(m[1] || m[2]);
    });
    const walk = (e) => { for (const c of e.children) { if (test(c)) out.push(c); walk(c); } };
    walk(this);
    return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  getElementsByTagName() { return []; }
  getElementsByClassName() { return []; }
  closest() { return null; }
  matches() { return false; }
  setAttribute(k, v) { counts.dom++; this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  hasAttribute(k) { return k in this.attrs; }
  getBoundingClientRect() { return { left: 0, top: 0, right: this.width, bottom: this.height, width: this.width, height: this.height, x: 0, y: 0 }; }
  focus() {} blur() {} click() { this.dispatchEvent({ type: 'click', target: this, preventDefault: noop, stopPropagation: noop }); }
  requestPointerLock() {} requestFullscreen() { return Promise.resolve(); }
  play() { return Promise.resolve(); } pause() {} load() {}
  scrollIntoView() {} select() {}
}

// ---------- WebAudio ----------
function param(v) {
  return { value: v || 0, defaultValue: v || 0, setValueAtTime(x) { this.value = x; return this; }, linearRampToValueAtTime(x) { this.value = x; return this; },
    exponentialRampToValueAtTime(x) { this.value = x; return this; }, setTargetAtTime(x) { this.value = x; return this; },
    cancelScheduledValues() { return this; }, cancelAndHoldAtTime() { return this; }, setValueCurveAtTime() { return this; } };
}
function node(ctx, extra) {
  counts.audio++;
  return Object.assign({
    context: ctx, connect(n) { return n; }, disconnect: noop, start: noop, stop: noop, addEventListener: noop, removeEventListener: noop,
    gain: param(1), frequency: param(440), detune: param(0), Q: param(1), pan: param(0), playbackRate: param(1), delayTime: param(0),
    threshold: param(-24), knee: param(30), ratio: param(12), attack: param(0.003), release: param(0.25), offset: param(0),
    positionX: param(0), positionY: param(0), positionZ: param(0), orientationX: param(0), orientationY: param(0), orientationZ: param(0),
    forwardX: param(0), forwardY: param(0), forwardZ: param(-1), upX: param(0), upY: param(1), upZ: param(0),
    type: '', buffer: null, loop: false, loopStart: 0, loopEnd: 0, onended: null, curve: null, normalize: true, channelCount: 2,
    setPosition: noop, setOrientation: noop, setPeriodicWave: noop, getByteFrequencyData: noop, getFloatTimeDomainData: noop, fftSize: 256, frequencyBinCount: 128,
  }, extra || {});
}
class FakeAudioContext {
  constructor() { this.sampleRate = 44100; this.state = 'running'; this.t0 = 0; this.destination = node(this); this.listener = node(this); }
  get currentTime() { return FB.audioTime; }
  resume() { return Promise.resolve(); } suspend() { return Promise.resolve(); } close() { return Promise.resolve(); }
  createBuffer(ch, len, sr) { const d = []; for (let i = 0; i < ch; i++) d.push(new Float32Array(len)); return { numberOfChannels: ch, length: len, sampleRate: sr, duration: len / sr, getChannelData: (i) => d[i] }; }
  decodeAudioData(b, ok) { const r = this.createBuffer(1, 10, this.sampleRate); if (ok) ok(r); return Promise.resolve(r); }
  createPeriodicWave() { return {}; }
  addEventListener() {} removeEventListener() {}
}
for (const k of ['Gain', 'Oscillator', 'BiquadFilter', 'BufferSource', 'DynamicsCompressor', 'Convolver', 'StereoPanner', 'Panner', 'Delay', 'WaveShaper',
  'Analyser', 'ChannelMerger', 'ChannelSplitter', 'MediaStreamSource', 'MediaElementSource', 'ConstantSource', 'IIRFilter', 'MediaStreamDestination']) {
  FakeAudioContext.prototype['create' + k] = function () { return node(this); };
}

// ---------- WebGLRenderer stand-in (no drawing; the CPU part of render() is approximated in the profiler) ----------
function fakeRenderer(THREE) {
  return class FakeWebGLRenderer {
    constructor(o) {
      this.domElement = (o && o.canvas) || new El('canvas');
      this.shadowMap = { enabled: false, type: THREE.PCFSoftShadowMap, autoUpdate: true, needsUpdate: false };
      this.info = { render: { calls: 0, triangles: 0, points: 0, lines: 0, frame: 0 }, memory: { geometries: 0, textures: 0 }, programs: [], autoReset: true, reset: noop };
      this.capabilities = { isWebGL2: true, maxTextures: 16, maxAnisotropy: 8, getMaxAnisotropy: () => 8, precision: 'highp', maxTextureSize: 4096, maxSamples: 4, logarithmicDepthBuffer: false };
      this.extensions = { get: () => null, has: () => false };
      this.properties = { get: () => ({}) };
      this.outputColorSpace = THREE.SRGBColorSpace; this.toneMapping = 0; this.toneMappingExposure = 1;
      this.autoClear = true; this.autoClearColor = true; this.autoClearDepth = true; this.sortObjects = true; this.localClippingEnabled = false; this.clippingPlanes = [];
      this._pr = 1; this._w = 960; this._h = 540; this._rt = null;
      this.xr = { enabled: false, isPresenting: false, addEventListener: noop };
    }
    getContext() { return { getExtension: () => null, getParameter: () => 0, drawingBufferWidth: this._w, drawingBufferHeight: this._h, isContextLost: () => false }; }
    setPixelRatio(p) { this._pr = p; } getPixelRatio() { return this._pr; }
    setSize(w, h) { this._w = w; this._h = h; } getSize(v) { return v.set(this._w, this._h); }
    getDrawingBufferSize(v) { return v.set(this._w * this._pr, this._h * this._pr); }
    setDrawingBufferSize() {} setViewport() {} getViewport(v) { return v; } setScissor() {} setScissorTest() {}
    setClearColor() {} getClearColor(c) { return c; } setClearAlpha() {} getClearAlpha() { return 1; }
    setRenderTarget(t) { this._rt = t; } getRenderTarget() { return this._rt; } getActiveCubeFace() { return 0; } getActiveMipmapLevel() { return 0; }
    clear() {} clearColor() {} clearDepth() {} clearStencil() {}
    render() { this.info.render.frame++; } compile() {} compileAsync() { return Promise.resolve(); }
    dispose() {} forceContextLoss() {} resetState() {} setAnimationLoop() {}
    readRenderTargetPixels() {} copyFramebufferToTexture() {} copyTextureToTexture() {} initTexture() {} initRenderTarget() {}
    setRenderTargetTextures() {}
  };
}

// ---------- install the globals ----------
const FB = {
  ROOT, counts, El, audioTime: 0, now: 0, rafs: [], timers: [],
  install(o) {
    o = o || {};
    const g = globalThis;
    const store = { 'fsg.vanguard.settings': JSON.stringify(o.settings || { gfx: 0 }) };
    const body = new El('body'), head = new El('head'), html = new El('html');
    IDS.clear(); html.appendChild(head); html.appendChild(body); counts.reset();
    // every element of index.html with an id, nested as in the page
    const page = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const b0 = page.indexOf('<body'), b1 = page.lastIndexOf('</body>');
    parseInto(body, page.slice(page.indexOf('>', b0) + 1, b1 > 0 ? b1 : page.length).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<!--[\s\S]*?-->/g, ''));
    const document = {
      body, head, documentElement: html, hidden: false, visibilityState: 'visible', pointerLockElement: null, activeElement: body, currentScript: null,
      fonts: { load: () => Promise.resolve([]), ready: Promise.resolve(), add: noop, check: () => true },
      getElementById(id) { return IDS.get(id) || null; },
      createElement(t) { return new El(t); }, createElementNS(ns, t) { return new El(t); }, createTextNode(t) { const e = new El('#text'); e._text = String(t); return e; },
      createDocumentFragment() { return new El('fragment'); },
      querySelector: (q) => html.querySelector(q), querySelectorAll: (q) => html.querySelectorAll(q), getElementsByTagName() { return []; },
      addEventListener: noop, removeEventListener: noop, exitPointerLock: noop, exitFullscreen: () => Promise.resolve(), hasFocus: () => true,
    };
    const win = {
      document, innerWidth: 960, innerHeight: 540, devicePixelRatio: o.dpr || 1, outerWidth: 960, outerHeight: 540,
      screen: { width: o.touch ? 400 : 1920, height: o.touch ? 860 : 1080, orientation: { type: 'landscape-primary', angle: 0, addEventListener: noop, lock: () => Promise.resolve() } },
      navigator: { userAgent: 'node', deviceMemory: o.mem, webdriver: false, hardwareConcurrency: 4, maxTouchPoints: o.touch ? 5 : 0, language: 'en',
        mediaDevices: { getUserMedia: () => Promise.reject(new Error('no media')) }, clipboard: { writeText: () => Promise.resolve() }, getGamepads: () => [] },
      location: { search: '', href: 'http://localhost/games/vanguard/index.html', hash: '', pathname: '/games/vanguard/index.html', origin: 'http://localhost', host: 'localhost', hostname: 'localhost', protocol: 'http:' },
      localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; }, clear: () => {} },
      sessionStorage: { getItem: () => null, setItem: noop, removeItem: noop },
      matchMedia: (q) => ({ matches: o.touch ? /coarse/.test(q) : /fine/.test(q), addEventListener: noop, addListener: noop, removeEventListener: noop }),
      addEventListener: noop, removeEventListener: noop, dispatchEvent: () => true,
      requestAnimationFrame: (f) => { FB.rafs.push(f); return FB.rafs.length; }, cancelAnimationFrame: noop,
      requestIdleCallback: (f) => setTimeout(() => f({ timeRemaining: () => 10, didTimeout: false }), 0), cancelIdleCallback: noop,
      AudioContext: FakeAudioContext, webkitAudioContext: FakeAudioContext,
      HTMLCanvasElement: El, HTMLImageElement: class HTMLImageElement extends El { constructor() { super('img'); } }, HTMLVideoElement: class extends El {},
      Image: class Image extends El { constructor() { super('img'); this.complete = false; } set src(v) { this._src = v; } get src() { return this._src || ''; } },
      Audio: class Audio extends El { constructor() { super('audio'); } },
      FontFace: class FontFace { constructor() {} load() { return Promise.resolve(this); } },
      SpeechSynthesisUtterance: class { constructor(t) { this.text = t; } },
      speechSynthesis: { speak: noop, cancel: noop, getVoices: () => [], speaking: false, pending: false, addEventListener: noop, onvoiceschanged: null },
      fetch: () => Promise.reject(new Error('no network in node')),
      Request: class Request { constructor(url, o) { this.url = String(url); Object.assign(this, o || {}); } },
      Headers: class Headers { constructor() { this.h = {}; } set(k, v) { this.h[k] = v; } get(k) { return this.h[k] || null; } },
      Event: class Event { constructor(t) { this.type = t; } }, CustomEvent: class CustomEvent { constructor(t, d) { this.type = t; this.detail = d && d.detail; } },
      ImageBitmap: undefined, createImageBitmap: undefined,
      getComputedStyle: () => ({ getPropertyValue: () => '' }), alert: noop, confirm: () => false, prompt: () => null, open: noop, scrollTo: noop,
    };
    win.HTMLCanvasElement = El; win.HTMLElement = El; win.Element = El; win.Node = El;
    // the page's own timers never keep node alive (a browser page has no "exit"); the tools wait on node's timers
    const T = require('timers');
    win.setTimeout = (f, ms, ...a) => { const h = T.setTimeout(f, ms, ...a); if (h.unref) h.unref(); return h; };
    win.setInterval = (f, ms, ...a) => { const h = T.setInterval(f, ms, ...a); if (h.unref) h.unref(); return h; };
    win.clearTimeout = T.clearTimeout; win.clearInterval = T.clearInterval;
    for (const k of Object.keys(win)) { try { g[k] = win[k]; } catch (_) { Object.defineProperty(g, k, { value: win[k], configurable: true, writable: true }); } }
    g.window = g; g.self = g; g.top = g; g.parent = g;
    FB.document = document;
    return FB;
  },
  run(rel) {
    const file = path.isAbsolute(rel) ? rel : path.join(ROOT, rel);
    vm.runInThisContext(fs.readFileSync(file, 'utf8'), { filename: file });
  },
  // every script index.html loads, in order (three.js, the libraries, js/*.js and js/islands/*.js)
  scripts() {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    return [...html.matchAll(/<script\s+src="([^"]+)"/g)].map(m => path.join(ROOT, m[1]));
  },
  loadGame(o) {
    o = o || {};
    const skip = o.skip || /peerjs|\/ice\.js|relay\.js/;
    for (const f of FB.scripts()) {
      if (skip.test(f)) continue;
      FB.run(f);
      if (/three\.min\.js$/.test(f)) globalThis.THREE.WebGLRenderer = fakeRenderer(globalThis.THREE);
    }
    return globalThis.VG;
  },
};
FB._renderer = fakeRenderer;
module.exports = FB;
