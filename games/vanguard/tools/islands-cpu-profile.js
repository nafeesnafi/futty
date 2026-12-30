// Islands CPU profile (dev only, node, no browser): node --expose-gc tools/islands-cpu-profile.js [options]
// Loads every script of index.html into a fake browser (tools/fake-browser.js), starts Islands, puts the player in
// Chattogram city centre and runs the real per-frame update (game step, VG.ticks, every Islands hook) at 1/60 s.
// Records per-module mean / p95 / max ms per frame, GC pauses, heap allocated per frame, DOM writes, 2D canvas
// calls and WebAudio nodes per frame, and an estimate of three.js's own CPU work in render() (matrix updates,
// frustum culling, sorting keys, the shadow pass's culling) - the WebGL calls themselves can't be measured here.
//
// Options: --gfx 0..3  --lite  --scenario stand|drive|still (stand looks around, still doesn't move)  --frames 600  --warm 180  --json  --all (every setting, each in
// its own process)  --alloc (a second pass that measures allocations per module; slower)
// Not simulated in node: GPU time, WebGL driver calls and shader compiles, texture uploads, DOM layout/style recalc,
// real audio rendering, pointer/touch input, fonts. Fetches (asset manifest, recorded voices, glTF models) fail, so
// models that load from files in the browser are missing here.
'use strict';
const path = require('path');
const { spawnSync } = require('child_process');
const nodeTimers = require('timers'); // the fake page's timers are unref'd; the profiler waits on node's own
const sleep = (ms) => new Promise(r => nodeTimers.setTimeout(r, ms));

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
const flag = (k) => args.includes('--' + k);

const SETTINGS = [
  { label: 'Phone (gfx 0 + lite)', gfx: 0, lite: true },
  { label: 'Low (gfx 0)', gfx: 0, lite: false },
  { label: 'Medium (gfx 1)', gfx: 1, lite: false },
  { label: 'High (gfx 2)', gfx: 2, lite: false },
  { label: 'Ultra (gfx 3)', gfx: 3, lite: false },
];

function stats(a) {
  if (!a.length) return { mean: 0, p95: 0, max: 0 };
  const s = a.slice().sort((x, y) => x - y);
  return { mean: a.reduce((x, y) => x + y, 0) / a.length, p95: s[Math.min(s.length - 1, Math.floor(s.length * 0.95))], max: s[s.length - 1] };
}

// ---------- one run (in this process) ----------
async function runOne(o) {
  const FB = require('./fake-browser.js');
  FB.install({ settings: { gfx: o.gfx, lite: !!o.lite, wx: o.wx || 'noon', fov: 80, sens: 1 }, touch: !!o.touch });
  const quiet = !o.verbose;
  const errors = [];
  const cerr = console.error, cwarn = console.warn, clog = console.log;
  console.error = (...a) => { errors.push(a.map(String).join(' ').slice(0, 300)); if (!quiet) cerr(...a); };
  console.warn = (...a) => { if (!quiet) cwarn(...a); };
  console.log = (...a) => { if (!quiet) clog(...a); };
  // which script pushed which VG.ticks entry
  const tickSrc = new Map();
  const VG0 = globalThis.VG = globalThis.VG || {};
  VG0.ticks = VG0.ticks || [];
  const files = FB.scripts().filter(f => !/peerjs|\/ice\.js|relay\.js/.test(f));
  for (const f of files) {
    const n = (globalThis.VG && globalThis.VG.ticks) ? globalThis.VG.ticks.length : 0;
    FB.run(f);
    if (/three\.min\.js$/.test(f)) globalThis.THREE.WebGLRenderer = require('./fake-browser.js')._renderer(globalThis.THREE);
    const t = globalThis.VG.ticks;
    for (let i = n; i < t.length; i++) if (!tickSrc.has(t[i])) tickSrc.set(t[i], 'tick:' + path.basename(f, '.js'));
  }
  const VG = globalThis.VG, G = VG.Game, I = VG.Islands, THREE = globalThis.THREE;
  G.noLock = true;
  if (VG.Audio && VG.Audio.init) VG.Audio.init(); // the Islands button's click does this in the browser
  const tb = performance.now();
  I.start();
  await sleep(60);
  const buildMs = performance.now() - tb;
  if (G.built !== 'islands') throw new Error('Islands did not build: ' + errors.slice(0, 3).join(' | '));
  // the minimap's base image is drawn in 10 ms slices on timers after the start: let it finish (as a browser would
  // while the player is still on the loading banner)
  for (let i = 0; i < 400 && I.Map && I.Map.state && !I.Map.state.baseReady; i++) await sleep(20);
  G.setPaused(false);
  if (o.baseMatrices && I._baseMatrices) G.scene.updateMatrixWorld = I._baseMatrices; // A/B: three.js's own update

  // ---------- timing wrappers ----------
  const acc = new Map(); // label -> ms this frame (alloc pass: bytes)
  let allocMode = false;
  const meas = () => (allocMode ? process.memoryUsage().heapUsed : performance.now());
  const add = (k, d) => { if (allocMode && d < 0) d = 0; acc.set(k, (acc.get(k) || 0) + d); };
  const cnt = new Map(); // label -> [dom writes, 2d calls] over the measured frames
  const C = FB.counts;
  const cstart = () => C.dom * 1e7 + C.ctx2d;
  const cend = (k, c0) => { const d = C.dom * 1e7 + C.ctx2d - c0; if (d) { const r = cnt.get(k) || [0, 0]; r[0] += Math.floor(d / 1e7); r[1] += d % 1e7; cnt.set(k, r); } };
  const wrap = (obj, key, label) => {
    const f = obj[key]; if (typeof f !== 'function' || f._prof) return;
    const w = function () { const t = meas(), c0 = cstart(); try { return f.apply(this, arguments); } finally { add(label, meas() - t); cend(label, c0); } };
    w._prof = true; w._orig = f; obj[key] = w;
  };
  for (const h of I.hooks) if (h.tick) wrap(h, 'tick', 'hook:' + h.name);
  // the Islands world tick includes the hooks; its own share is computed below
  const ticks = VG.ticks;
  for (let i = 0; i < ticks.length; i++) {
    const f = ticks[i], label = tickSrc.get(f) || 'tick:?' + i;
    const w = function (dt, real, g) { const t = meas(), c0 = cstart(); try { return f(dt, real, g); } finally { add(label, meas() - t); cend(label, c0); } };
    w._label = label; ticks[i] = w;
  }
  wrap(VG.HUD, 'update', 'game:hud');
  if (VG.FX) wrap(VG.FX, 'update', 'game:fx');
  if (VG.Bot) wrap(VG.Bot.prototype, 'update', 'game:bots');
  if (VG.Arsenal) wrap(VG.Arsenal, 'update', 'game:arsenal');
  if (VG.Audio) wrap(VG.Audio, 'setListener', 'game:audio-listener');
  wrap(G.player, 'update', 'game:player');

  // ---------- render CPU estimate (what three.js does on the CPU in render() before the GL calls) ----------
  const frustum = new THREE.Frustum(), m4 = new THREE.Matrix4(), m4s = new THREE.Matrix4(), v3 = new THREE.Vector3();
  let draws = 0, shadowDraws = 0, objects = 0;
  function project(o, cam, shadow) {
    if (!o.visible) return;
    objects++;
    if (o.layers.test(cam.layers)) {
      if (o.isMesh || o.isLine || o.isPoints || o.isSprite) {
        if (shadow && !o.castShadow) { /* skipped */ } else if (!o.frustumCulled || frustum.intersectsObject(o)) {
          if (!shadow) v3.setFromMatrixPosition(o.matrixWorld).applyMatrix4(m4);
          const n = Array.isArray(o.material) ? (o.geometry && o.geometry.groups.length) || o.material.length : 1;
          if (shadow) shadowDraws += n; else draws += n;
        }
      }
    }
    const c = o.children; for (let i = 0, n = c.length; i < n; i++) project(c[i], cam, shadow);
  }
  function renderPrep() {
    const scene = G.scene, cam = G.camera;
    draws = shadowDraws = objects = 0;
    const tm = meas();
    if (scene.matrixWorldAutoUpdate !== false) scene.updateMatrixWorld();
    if (cam.parent === null && cam.matrixWorldAutoUpdate !== false) cam.updateMatrixWorld();
    add('render: matrices', meas() - tm);
    m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frustum.setFromProjectionMatrix(m4);
    project(scene, cam, false);
    const sun = G.sun, r = G.renderer;
    if (r && r.shadowMap.enabled && sun && sun.castShadow) {
      const sc = sun.shadow.camera;
      sun.shadow.updateMatrices(sun);
      frustum.setFromProjectionMatrix(m4s.multiplyMatrices(sc.projectionMatrix, sc.matrixWorldInverse));
      project(scene, sc, true);
    }
    if (G.vmScene) G.vmScene.updateMatrixWorld();
  }

  // ---------- scenario ----------
  const city = I.ISLANDS.find(x => x.id === 'city');
  const p = G.player;
  // busiest spot: the downtown crossing nearest the centre of Chattogram
  let cx = city.x, cz = city.z;
  const near = I.roads.filter(r => r.island === 'city').flatMap(r => r.pts).sort((a, b) => Math.hypot(a[0] - city.x, a[1] - city.z) - Math.hypot(b[0] - city.x, b[1] - city.z))[0];
  if (near) { cx = near[0]; cz = near[1]; }
  const place = (x, z, yaw) => { p.pos.set(x, I.groundAt(x, z, 50) + 0.05, z); p.vel.set(0, 0, 0); p.yaw = yaw || 0; p.pitch = 0; p.alive = true; p.health = 100; };
  place(cx + 3, cz + 3, 0.6);
  let car = null, lane = null, laneS = 0;
  const L = VG.Life, V = VG.Vehicles;
  if (o.scenario === 'drive' && V && L) {
    // a long city road through the centre, driven by the real vehicle code with a stick input
    const net = L._s && L._s() ? L._s().net : L.buildNet(I.roads, I.BRIDGES);
    lane = net.filter(l => l.island === 'city' && l.kind !== 'bridge' && l.len > 300)
      .sort((a, b) => L.project(a, city.x, city.z).d - L.project(b, city.x, city.z).d || b.len - a.len)[0] || net.find(l => l.island === 'city');
    if (lane) {
      const pr = L.project(lane, city.x, city.z); laneS = Math.max(20, pr.s - 150);
      const pt = L.pointAt(lane, laneS);
      car = V.spawn('car', pt[0], I.groundAt(pt[0], pt[1]) + 0.3, pt[1], Math.atan2(-pt[2], -pt[3]));
      if (car) V.enter(car, p);
    }
  }
  let dir = 1, driven = 0, lastX = car ? car.pos.x : 0, lastZ = car ? car.pos.z : 0;
  const input = G.input;
  function drive() {
    if (!car || !lane || car.removed) return;
    driven += Math.hypot(car.pos.x - lastX, car.pos.z - lastZ); lastX = car.pos.x; lastZ = car.pos.z;
    const pr = L.project(lane, car.pos.x, car.pos.z);
    if (!lane.closed && (pr.s > lane.len - 40 || pr.s < 10)) dir = pr.s > lane.len / 2 ? -1 : 1;
    const tg = L.laneTarget(lane, pr.s, dir, 12);
    const st = L.steerTo(car.yaw, car.pos.x, car.pos.z, tg[0], tg[1]);
    const want = 16, sp = Math.abs(car.speed || 0);
    // turn round at the ends: reverse direction slowly
    input.stick = { x: Math.max(-1, Math.min(1, st)), y: sp < want ? -1 : 0 };
  }
  function standLook(i) { p.yaw = 0.6 + Math.sin(i / 90) * 1.2; } // look around: what's in view changes

  // ---------- the frame (game.js frame() without the WebGL draw) ----------
  const DT = 1 / 60;
  let frameNo = 0;
  function frame() {
    frameNo++;
    FB.audioTime += DT;
    if (o.scenario === 'drive') drive(); else if (o.scenario !== 'still') standLook(frameNo);
    acc.clear();
    const t0 = performance.now();
    G.now += DT;
    const ts = meas();
    G.step(DT, DT);
    add('game:step', meas() - ts);
    for (let i = 0; i < ticks.length; i++) { try { ticks[i](DT, DT, G); } catch (e) { errors.push(String(e && e.stack || e).slice(0, 300)); ticks.splice(i--, 1); } }
    input.pressed = {}; input.wheel = 0;
    const tr = meas();
    renderPrep();
    add('render-cpu (est.)', meas() - tr);
    const total = performance.now() - t0;
    if (o.onFrame) o.onFrame(G, frameNo, VG);
    // own shares: the step minus what's measured inside it, the world tick minus its hooks
    let inStep = 0, hooks = 0;
    for (const [k, v] of acc) { if (k.startsWith('game:') && k !== 'game:step') inStep += v; if (k.startsWith('hook:')) hooks += v; }
    acc.set('game:step', Math.max(0, (acc.get('game:step') || 0) - inStep));
    if (acc.has('tick:world')) acc.set('tick:world', Math.max(0, acc.get('tick:world') - hooks));
    return total;
  }
  // GC pauses
  const { PerformanceObserver } = require('perf_hooks');
  const gcs = []; let gcOn = false;
  const gcKinds = {};
  const KIND = { 1: 'minor', 2: 'major', 4: 'incremental', 8: 'weakcb' };
  const obs = new PerformanceObserver((l) => { if (gcOn) for (const e of l.getEntries()) { gcs.push(e.duration); const k = KIND[(e.detail && e.detail.kind) || e.kind] || 'other'; const r = gcKinds[k] || (gcKinds[k] = [0, 0, 0]); r[0]++; r[1] += e.duration; r[2] = Math.max(r[2], e.duration); } });
  obs.observe({ entryTypes: ['gc'] });

  const warm = +o.warm || 180, N = +o.frames || 600;
  if (o.freezeAll) for (let i = 0; i < warm; i++) frame(), G.scene.traverse((x) => { x.updateMatrix(); x.matrixAutoUpdate = false; });
  if (o.census) {
    // time each top-level child's matrix update, by name, over 200 frames
    const tm = new Map();
    for (let f = 0; f < 200; f++) {
      frame();
      for (const c of G.scene.children) { const t = performance.now(); c.updateMatrixWorld(); const k = c.name || c.type; tm.set(k, (tm.get(k) || 0) + performance.now() - t); }
    }
    console.log = clog;
    console.log('matrix update ms per frame by top-level name:');
    for (const [k, v] of [...tm].sort((a, b) => b[1] - a[1]).slice(0, 25)) console.log('  ' + (v / 200).toFixed(3).padStart(7) + '  ' + k);
  }
  if (o.census) { // what the scene holds: objects by top-level group, matrixAutoUpdate on/off
    const rows = new Map();
    let all = 0, auto = 0;
    for (const top of G.scene.children) {
      let n = 0, a = 0, vis = 0;
      top.traverse((x) => { n++; if (x.matrixAutoUpdate) a++; if (x.visible) vis++; });
      all += n; auto += a;
      const k = (top.name || top.type);
      const r = rows.get(k) || [0, 0, 0, 0]; r[0]++; r[1] += n; r[2] += a; r[3] += vis; rows.set(k, r);
    }
    const lines = ['scene objects ' + all + ', matrixAutoUpdate on ' + auto, 'name: groups objects auto visible'];
    for (const [k, r] of [...rows].sort((a, b) => b[1][1] - a[1][1]).slice(0, 40)) lines.push('  ' + k.padEnd(28) + r.join('  '));
    console.log = clog; return { text: lines.join('\n') };
  }
  const tick = () => new Promise(r => nodeTimers.setImmediate(r)); // timers and promises run between frames, as in a browser
  for (let i = 0; i < warm; i++) { frame(); await tick(); }
  // --sites: V8's sampling heap profiler and CPU profiler over N frames -> top allocation sites and hot functions
  if (o.sites) { const r = await sites(N, frame, o); console.error = cerr; console.warn = cwarn; console.log = clog; return r; }
  if (globalThis.gc) globalThis.gc();
  const heapStart = process.memoryUsage().heapUsed;
  const per = new Map(), totals = [], dom = [], c2d = [], aud = [], cvs = [];
  let heapPos = 0, heapN = 0;
  gcOn = true; cnt.clear();
  const rebuilds0 = G.scene._mx ? G.scene._mx.rebuilds || 0 : 0;
  const between = []; let tEnd = performance.now(); const slowF = [];
  for (let i = 0; i < N; i++) {
    await tick(); between.push(performance.now() - tEnd);
    FB.counts.reset();
    const h0 = process.memoryUsage().heapUsed;
    const t = frame();
    const h1 = process.memoryUsage().heapUsed;
    if (h1 >= h0) { heapPos += h1 - h0; heapN++; }
    totals.push(t);
    if (t > 4) slowF.push([t, i, [...acc].filter(([k, v]) => v > 0.3).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => k + ' ' + v.toFixed(1)).join(', ')]);
    dom.push(FB.counts.dom); c2d.push(FB.counts.ctx2d); aud.push(FB.counts.audio); cvs.push(FB.counts.canvases);
    for (const [k, v] of acc) { if (!per.has(k)) per.set(k, new Array(i).fill(0)); }
    for (const [k, a] of per) a.push(acc.get(k) || 0);
    tEnd = performance.now();
  }
  await sleep(20);
  gcOn = false; obs.disconnect();
  if (globalThis.gc) globalThis.gc();
  const heapGrowMB = (process.memoryUsage().heapUsed - heapStart) / 1048576;

  // allocations per module (optional second pass: heap delta around each module call)
  let allocPer = null;
  if (o.alloc) {
    allocPer = new Map();
    allocMode = true;
    const M = 240;
    for (let i = 0; i < M; i++) { frame(); for (const [k, v] of acc) allocPer.set(k, (allocPer.get(k) || 0) + v / M); }
    allocMode = false;
  }

  const mod = [...per.entries()].map(([k, a]) => Object.assign({ name: k }, stats(a))).sort((a, b) => b.mean - a.mean);
  const res = {
    setting: o.label || ('gfx ' + o.gfx + (o.lite ? ' lite' : '')), scenario: o.scenario || 'stand', frames: N, buildMs: Math.round(buildMs),
    total: stats(totals), modules: mod, gc: { count: gcs.length, ms: gcs.reduce((a, b) => a + b, 0), max: gcs.length ? Math.max(...gcs) : 0, kinds: gcKinds }, heapGrowMB: +heapGrowMB.toFixed(2),
    heapMB: +(process.memoryUsage().heapUsed / 1048576).toFixed(0),
    slowFrames: slowF.sort((a, b) => b[0] - a[0]).slice(0, 6).map(([t, i, w]) => i + ': ' + t.toFixed(1) + ' ms (' + w + ')'),
    matrixRebuilds: G.scene._mx ? (G.scene._mx.rebuilds || 0) - rebuilds0 : null,
    between: stats(between), heapPerFrameKB: heapN ? heapPos / heapN / 1024 : 0,
    domWrites: stats(dom).mean, ctx2dCalls: stats(c2d).mean, audioNodes: stats(aud).mean, canvasesMade: cvs.reduce((a, b) => a + b, 0),
    draws, shadowDraws, objects, perModule: Object.fromEntries([...cnt].map(([k, r]) => [k, { dom: +(r[0] / N).toFixed(1), ctx2d: +(r[1] / N).toFixed(0) }])), errors: [...new Set(errors)].slice(0, 8),
    state: VG.Life && VG.Life.state ? VG.Life.state() : null, driving: !!G.driving, drivenM: Math.round(driven),
    allocKB: allocPer ? Object.fromEntries([...allocPer].sort((a, b) => b[1] - a[1]).filter(([, v]) => v > 512).map(([k, v]) => [k, +(v / 1024).toFixed(1)])) : undefined,
  };
  console.error = cerr; console.warn = cwarn; console.log = clog;
  return res;
}

// top allocation sites (sampling heap profiler) and self-time hot spots (CPU profiler), by function and line
async function sites(N, frame, o) {
  const inspector = require('inspector');
  const ses = new inspector.Session(); ses.connect();
  const post = (m, p) => new Promise((ok, no) => ses.post(m, p || {}, (e, r) => (e ? no(e) : ok(r))));
  const short = (cf) => (cf.url ? path.basename(cf.url) : '?') + ':' + (cf.lineNumber + 1) + ' ' + (cf.functionName || '(anon)');
  // heap sampling slows allocating code a lot: --spikes-only leaves it out (true timings for the slow frames)
  const heapOn = !o.spikesOnly;
  if (heapOn) {
    await post('HeapProfiler.enable');
    await post('HeapProfiler.startSampling', { samplingInterval: 256, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
  }
  await post('Profiler.enable'); await post('Profiler.setSamplingInterval', { interval: 100 });
  const { PerformanceObserver } = require('perf_hooks');
  const gcs = []; const gob = new PerformanceObserver((l) => { for (const e of l.getEntries()) gcs.push([e.startTime, e.startTime + e.duration]); });
  gob.observe({ entryTypes: ['gc'] });
  await post('Profiler.start');
  const wins = [];
  for (let i = 0; i < N; i++) {
    const pa = performance.now(), a = Number(process.hrtime.bigint() / 1000n); const ms = frame(); const b = Number(process.hrtime.bigint() / 1000n), pb = performance.now();
    wins.push([a, b, ms, pa, pb]);
    await new Promise(r => nodeTimers.setImmediate(r));
  }
  const { profile: cpu } = await post('Profiler.stop');
  const heap = heapOn ? (await post('HeapProfiler.stopSampling')).profile : { head: { callFrame: { url: '' }, children: [] } };
  await new Promise(r => nodeTimers.setTimeout(r, 30)); gob.disconnect();
  // heap: self size per call frame (game code frames only; three.js frames are charged to the game frame that called them)
  const alloc = new Map();
  const walk = (n, owner) => {
    const own = /games\/vanguard\/js/.test(n.callFrame.url) ? short(n.callFrame) : owner;
    if (n.selfSize && own) alloc.set(own, (alloc.get(own) || 0) + n.selfSize);
    for (const c of n.children || []) walk(c, own);
  };
  walk(heap.head, null);
  // cpu: self time per function (all code), and time charged to the nearest game frame
  const byId = new Map(cpu.nodes.map(n => [n.id, n])), parent = new Map();
  for (const n of cpu.nodes) for (const c of n.children || []) parent.set(c, n.id);
  const hits = new Map(); for (const s of cpu.samples) hits.set(s, (hits.get(s) || 0) + 1);
  const dt = (cpu.endTime - cpu.startTime) / 1000 / cpu.samples.length; // ms per sample
  const self = new Map(), game = new Map();
  for (const [id, h] of hits) {
    const n = byId.get(id); const k = short(n.callFrame); self.set(k, (self.get(k) || 0) + h);
    let m = n; while (m && !/games\/vanguard\/js/.test(m.callFrame.url)) m = byId.get(parent.get(m.id));
    if (m) { const g = short(m.callFrame); game.set(g, (game.get(g) || 0) + h); }
  }
  // inclusive time per game function (each sample counted once per function on its stack)
  const incl = new Map();
  for (const [id, h] of hits) {
    const seen = new Set();
    for (let m = byId.get(id); m; m = byId.get(parent.get(m.id))) {
      if (!/games\/vanguard\/js/.test(m.callFrame.url)) continue;
      const k = short(m.callFrame); if (seen.has(k)) continue; seen.add(k); incl.set(k, (incl.get(k) || 0) + h);
    }
  }
  // the slowest frames: what ran in them (samples inside the frame's time window, by game function, inclusive)
  const ts = []; { let t = cpu.startTime; for (let i = 0; i < cpu.samples.length; i++) { t += cpu.timeDeltas[i]; ts.push(t); } }
  const slow = wins.map((w, i) => [i, w]).sort((a, b) => b[1][2] - a[1][2]).slice(0, o.spikes || 10);
  const spikeLines = [];
  for (const [fi, [a, b, ms, pa, pb]] of slow) {
    const gcMs = gcs.reduce((t, [g0, g1]) => t + Math.max(0, Math.min(g1, pb) - Math.max(g0, pa)), 0);
    const m = new Map();
    for (let i = 0; i < ts.length; i++) {
      if (ts[i] < a || ts[i] > b) continue;
      const seen = new Set();
      for (let nd = byId.get(cpu.samples[i]); nd; nd = byId.get(parent.get(nd.id))) {
        if (!/games\/vanguard\/js/.test(nd.callFrame.url)) continue;
        const k = short(nd.callFrame); if (seen.has(k)) continue; seen.add(k); m.set(k, (m.get(k) || 0) + 1);
      }
    }
    // the deepest functions that still hold most of the frame
    const rows = [...m].sort((x, y) => y[1] - x[1]).slice(0, 14).map(([k, v]) => k + ' ' + (v * dt).toFixed(1));
    spikeLines.push('  frame ' + fi + ' ' + ms.toFixed(1) + ' ms' + (gcMs > 0.2 ? ' (GC ' + gcMs.toFixed(1) + ' ms)' : '') + ': ' + rows.join(' | '));
  }
  const top = (mp, f, n) => [...mp].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => '  ' + f(v).padStart(9) + '  ' + k).join('\n');
  const out = ['allocation sites (KB per frame, sampled):', top(alloc, v => (v / N / 1024).toFixed(1), o.top || 30),
    'self time (ms per frame):', top(self, v => (v * dt / N).toFixed(3), o.top || 30),
    'time charged to the nearest game function (ms per frame):', top(game, v => (v * dt / N).toFixed(3), o.top || 30),
    'inclusive time per game function (ms per frame):', top(incl, v => (v * dt / N).toFixed(3), (o.top || 30) * 2),
    'slowest frames (inclusive ms per game function):', ...spikeLines].join('\n');
  return { text: out };
}

function fmt(r) {
  if (r.text) return r.text;
  const f = (x) => x.toFixed(2);
  const lines = [];
  lines.push(`${r.setting} · ${r.scenario} · ${r.frames} frames · build ${r.buildMs} ms`);
  lines.push(`  frame CPU  mean ${f(r.total.mean)}  p95 ${f(r.total.p95)}  max ${f(r.total.max)} ms   GC ${r.gc.count}x ${f(r.gc.ms)} ms (max ${f(r.gc.max)})   heap +${r.heapPerFrameKB.toFixed(0)} KB/frame, live ${r.heapMB} MB, kept +${r.heapGrowMB} MB`);
  lines.push(`  between frames (timers, promises): mean ${f(r.between.mean)} max ${f(r.between.max)} ms`);
  lines.push('  gc by kind [count, ms, max]: ' + JSON.stringify(r.gc.kinds));
  lines.push(`  per frame: DOM writes ${r.domWrites.toFixed(1)}  2D canvas calls ${r.ctx2dCalls.toFixed(0)}  audio nodes ${r.audioNodes.toFixed(2)}  canvases made ${r.canvasesMade}   objects ${r.objects} draws ~${r.draws} shadow ~${r.shadowDraws}  matrix list rebuilds ${r.matrixRebuilds}`);
  if (r.state) lines.push('  life: ' + JSON.stringify(r.state) + (r.scenario === 'drive' ? '  driven ' + r.drivenM + ' m' : ''));
  for (const m of r.modules.slice(0, 14)) lines.push(`    ${m.name.padEnd(24)} mean ${f(m.mean).padStart(6)}  p95 ${f(m.p95).padStart(6)}  max ${f(m.max).padStart(6)}`);
  if (r.slowFrames && r.slowFrames.length) lines.push('  slowest frames: ' + r.slowFrames.join(' | '));
  if (r.perModule) lines.push('  DOM writes / 2D calls per frame by module (incl. nested): ' + Object.entries(r.perModule).map(([k, v]) => k + ' ' + v.dom + '/' + v.ctx2d).join(', '));
  if (r.allocKB) lines.push('  alloc KB/frame: ' + JSON.stringify(r.allocKB));
  if (r.errors.length) lines.push('  errors: ' + r.errors.join(' || '));
  return lines.join('\n');
}

module.exports = { runOne, fmt, SETTINGS, stats };

if (require.main === module) {
  (async () => {
    if (flag('all')) {
      const out = [];
      for (const scenario of (opt('scenario', '') ? [opt('scenario')] : ['stand', 'drive'])) for (const s of SETTINGS) {
        const a = ['--expose-gc', __filename, '--gfx', String(s.gfx), '--scenario', scenario, '--frames', opt('frames', '600'), '--warm', opt('warm', '180'), '--json'];
        if (s.lite) a.push('--lite');
        if (flag('alloc')) a.push('--alloc');
        const r = spawnSync(process.execPath, a, { encoding: 'utf8', maxBuffer: 1 << 26 });
        const line = (r.stdout || '').split('\n').find(l => l.startsWith('{'));
        if (!line) { console.log('FAILED', s.label, scenario, (r.stderr || '').slice(-800)); continue; }
        const res = JSON.parse(line); res.setting = s.label; out.push(res);
        console.log(fmt(res)); console.log('');
      }
      if (opt('out', '')) require('fs').writeFileSync(opt('out'), JSON.stringify(out, null, 1));
      process.exit(0);
    }
    const gfx = +opt('gfx', '0'), lite = flag('lite');
    const r = await runOne({ gfx, lite, scenario: opt('scenario', 'stand'), frames: +opt('frames', '600'), warm: +opt('warm', '180'), alloc: flag('alloc'), verbose: flag('verbose'), sites: flag('sites') || flag('spikes-only'), census: flag('census'), spikesOnly: flag('spikes-only'), baseMatrices: flag('base-matrices'), freezeAll: flag('freeze-all'), top: +opt('top', '30') });
    if (flag('json')) process.stdout.write(JSON.stringify(r) + '\n'); else console.log(fmt(r));
    process.exit(0);
  })().catch((e) => { console.error(e); process.exit(1); });
}
