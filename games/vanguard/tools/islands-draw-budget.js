// Islands draw budget (dev tool, no browser): node tools/islands-draw-budget.js [settings] [--top N] [--json]
//   settings: comma list of lite,0,1,2,3 (default all). For each graphics setting it builds the Islands scene in node
//   (tools/islands-harness.js), puts the camera at heavy viewpoints and counts what one frame would draw:
//   draw calls, triangles, shadow-pass draw calls and triangles, lights, transparent draws, shader programs,
//   and the post-processing passes with their pixel work (render-target size x taps, from the real post.js run
//   against a counting stand-in renderer). --top N lists the N biggest draw-call contributors per viewpoint.
'use strict';
const H = require('./islands-harness.js');
const { makeCounter } = require('./draw-count.js');

// screen used for the post numbers: 1920x1080 CSS pixels at devicePixelRatio 1 (a common PC)
const SCREEN = { w: 1920, h: 1080, dpr: 1 };

// budgets for a steady 60 fps, per setting, at every viewpoint (what one frame draws in view at the view distance):
//   calls / tris: main camera; shadowCalls: sun shadow pass; passes / taps: post-processing passes and their shader
//   work in 1080p screens (render-target pixels x samples / 1920x1080). Phone and Low draw no shadows and no post.
//   Phone: weak phones (WebGL draw calls cost ~2-4x a PC's CPU time; ~120-150 calls is a safe 60 fps ceiling there).
//   Low: bigger phones and old PCs; the one view over the limit for phones is the whole capital seen from the air.
//   Medium: integrated GPUs (MSAA 2, 13 cheap passes). High / Ultra: discrete GPUs (MSAA 4, AO, volumetrics).
const BUDGET = {
  lite: { calls: 130, tris: 300e3, shadowCalls: 0, passes: 0, taps: 0 },
  0: { calls: 180, tris: 300e3, shadowCalls: 0, passes: 0, taps: 0 },
  1: { calls: 300, tris: 700e3, shadowCalls: 150, passes: 14, taps: 6 },
  2: { calls: 500, tris: 1.5e6, shadowCalls: 300, passes: 20, taps: 16 },
  3: { calls: 650, tris: 2.0e6, shadowCalls: 400, passes: 24, taps: 26 },
};

function viewpoints(r) {
  const { I, VG } = r;
  const h = (x, z) => Math.max(I.heightAt(x, z), I.SEA != null ? I.SEA : 0);
  // a city street near the centre of Chattogram, looking down the road
  let best = null;
  for (const rd of I.roads) for (let i = 0; i + 1 < rd.pts.length; i++) {
    const a = rd.pts[i], b = rd.pts[i + 1], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = Math.hypot(m[0] - 40, m[1] - 40);
    if (I.islandAt(m[0], m[1]) && I.islandAt(m[0], m[1]).id === 'city' && (!best || d < best.d)) best = { d, a, b, m };
  }
  const st = best.m, dir = [best.b[0] - best.a[0], best.b[1] - best.a[1]], L = Math.hypot(dir[0], dir[1]) || 1;
  const vps = [
    { id: 'ctg-street', eye: [st[0], h(st[0], st[1]) + 1.7, st[1]], at: [st[0] + dir[0] / L * 100, h(st[0], st[1]) + 3, st[1] + dir[1] / L * 100] },
    { id: 'ctg-air', eye: [260, 160, 260], at: [0, 0, 0] },
    { id: 'khulna-port', eye: [1120, h(1120, 80) + 12, 80], at: [1330, 4, -40] },
  ];
  const pad = VG.Space && VG.Space.state && VG.Space.state().pad;
  const px = pad ? pad.x : -1420, pz = pad ? pad.z : 0;
  vps.push({ id: 'dhaka-aerd', eye: [px + 70, h(px + 70, pz + 70) + 8, pz + 70], at: [px, h(px, pz) + 20, pz] });
  vps.push({ id: 'dhaka-airport', eye: [-1420 + 200, h(-1220, 120) + 30, 120], at: [-1420, 5, 0] });
  vps.push({ id: 'mela', eye: [-620, h(-620, 335) + 1.7, 335], at: [-662, h(-662, 300) + 2, 300] });
  vps.push({ id: 'sea-to-city', eye: [420, 6, 900], at: [0, 25, 0] });
  return vps;
}

// stand-in renderer: counts the world render (and the mirror render on wet streets) and records every post pass
function fakeRenderer(THREE, r, counter, log) {
  let target = null, clearA = 1;
  const clearC = new THREE.Color();
  const R = {
    shadowMap: { enabled: true, autoUpdate: true, type: THREE.PCFSoftShadowMap },
    autoClear: true, toneMapping: 0, toneMappingExposure: 1, capabilities: { isWebGL2: true, maxSamples: 4 },
    getPixelRatio: () => R._pr, setPixelRatio: (p) => { R._pr = p; }, _pr: 1, setSize() {},
    getDrawingBufferSize: (v) => v.set(Math.round(SCREEN.w * R._pr), Math.round(SCREEN.h * R._pr)),
    getSize: (v) => v.set(SCREEN.w, SCREEN.h),
    setRenderTarget: (t) => { target = t; }, getRenderTarget: () => target,
    getClearColor: (c) => c.copy(clearC), getClearAlpha: () => clearA, setClearColor: (c, a) => { clearC.set(c); clearA = a == null ? 1 : a; }, clear() {},
    compile() {}, dispose() {},
    render(scene, cam) {
      if (scene === r.scene) { log.scenes.push({ target: target ? [target.width, target.height, target.samples || 0] : 'screen', f: counter.frame(scene, cam, R), shadowsDrawn: R.shadowMap.autoUpdate }); return; }
      if (scene.isMesh) { // post pass (full-screen quad)
        const w = target ? target.width : Math.round(SCREEN.w * R._pr), hh = target ? target.height : Math.round(SCREEN.h * R._pr);
        const m = scene.material, d = (m && m.defines) || {};
        const taps = d.SAMPLES || d.STEPS || d.MB_SAMPLES || 1;
        log.passes.push({ w, h: hh, taps, name: (m && m.name) || '' });
        return;
      }
      log.other.push(scene.type);
    },
  };
  return R;
}

function measure(setting, opts) {
  opts = opts || {};
  const lite = setting === 'lite', gfx = lite ? 0 : +setting;
  const t0 = Date.now();
  const r = H.build(gfx, lite, { wx: opts.wx || 'noon' });
  const { THREE, VG, G } = r;
  const counter = makeCounter(THREE);
  const log = { scenes: [], passes: [], other: [] };
  const fr = fakeRenderer(THREE, r, counter, log);
  // what game.js setupRenderer does
  const pre = VG.Render.preset(gfx);
  fr.setPixelRatio(Math.min(SCREEN.dpr, lite ? VG.Render.LITE_PR : pre.pr));
  fr.shadowMap.enabled = gfx > 0;
  VG.Post.init(fr, gfx);
  if (G.sun) G.sun.shadow.mapSize.set(pre.shadowSize, pre.shadowSize);
  VG.Render.init(fr, gfx, G);
  if (VG.Perf && VG.Perf.far) { G.camera.far = VG.Perf.far(); G.camera.updateProjectionMatrix(); }
  // perf.js splits whole-map meshes a moment after the start; run its scans now
  if (VG.Perf && VG.Perf.splitScene) VG.Perf.splitScene(r.scene);
  const out = { setting: String(setting), buildMs: Date.now() - t0, far: G.camera.far, errors: r.errors.slice(0, 5), views: [] };
  for (const vp of viewpoints(r)) {
    const cam = G.camera;
    cam.position.set(vp.eye[0], vp.eye[1], vp.eye[2]); cam.lookAt(vp.at[0], vp.at[1], vp.at[2]); cam.updateMatrixWorld(true);
    if (G.player && G.player.pos) G.player.pos.set(vp.eye[0], vp.eye[1] - 1.6, vp.eye[2]);
    r.settle(4, 1 / 30);
    cam.position.set(vp.eye[0], vp.eye[1], vp.eye[2]); cam.lookAt(vp.at[0], vp.at[1], vp.at[2]); cam.updateMatrixWorld(true);
    if (VG.Perf && VG.Perf.updateDetail) VG.Perf.updateDetail(cam.position);
    log.scenes = []; log.passes = []; log.other = [];
    let f;
    if (VG.Post.active) {
      VG.Post.render(r.scene, cam, G.vmScene, G.vmCamera, true, { ads: 0, ao: gfx >= 1 });
      const main = log.scenes.find(s => s.shadowsDrawn) || log.scenes[0];
      f = main.f;
      f.mirrorCalls = log.scenes.filter(s => s !== main).reduce((a, s) => a + s.f.calls, 0); // wet streets: planar reflection
    } else f = counter.frame(r.scene, cam, fr);
    const px = SCREEN.w * SCREEN.h;
    const postMP = log.passes.reduce((a, p) => a + p.w * p.h * p.taps, 0) / px; // full-screen-equivalents of shader taps
    const v = {
      id: vp.id, calls: f.calls, tris: f.tris, shadowCalls: f.shadowCalls, shadowTris: f.shadowTris, shadowLights: f.shadowLights,
      mirrorCalls: f.mirrorCalls || 0, lights: f.lights, transparent: f.transparent, programs: f.programs, instances: f.instances,
      sceneRenders: log.scenes.length, passes: log.passes.length, postTaps: +postMP.toFixed(1),
      scenePx: log.scenes.length && log.scenes[log.scenes.length - 1].target !== 'screen' ? log.scenes[log.scenes.length - 1].target : [Math.round(SCREEN.w * fr._pr), Math.round(SCREEN.h * fr._pr), 0],
    };
    if (opts.top) { v.top = counter.top(f.objects, opts.top); v.topShadow = counter.top(f.shadowObjects, opts.top); v.topTris = counter.top(f.objects, opts.top, 'tris'); v.cats = counter.top(f.objects, opts.top, 'calls', true); }
    out.views.push(v);
  }
  return out;
}

function fmtK(n) { return n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(0) + 'k' : String(n); }
function table(results) {
  const lines = ['setting | view | calls | tris | shadow calls | shadow tris | mirror calls | lights | transp | programs | post passes | post taps (x screen) | scene px'];
  for (const r of results) for (const v of r.views) {
    lines.push([r.setting === 'lite' ? 'Phone' : ['Low', 'Medium', 'High', 'Ultra'][+r.setting], v.id, v.calls, fmtK(v.tris), v.shadowCalls, fmtK(v.shadowTris), v.mirrorCalls, v.lights, v.transparent, v.programs, v.passes, v.postTaps, v.scenePx.join('x')].join(' | '));
  }
  return lines.join('\n');
}

module.exports = { measure, viewpoints, BUDGET, table, SCREEN };

if (require.main === module) {
  const args = process.argv.slice(2);
  const sets = (args.find(a => !a.startsWith('--')) || 'lite,0,1,2,3').split(',');
  const ti = args.indexOf('--top'), topN = ti >= 0 ? +args[ti + 1] : 0;
  const wi = args.indexOf('--wx'), wx = wi >= 0 ? args[wi + 1] : 'noon';
  const res = [];
  for (const s of sets) {
    const m = measure(s, { top: topN, wx });
    res.push(m);
    if (args.includes('--json')) continue;
    console.log(`# ${s}: built in ${m.buildMs} ms, view ${m.far} m${m.errors.length ? ', errors: ' + m.errors.map(e => e.split('\n')[0]).join(' / ') : ''}`);
    if (topN) for (const v of m.views) {
      console.log(`  ${v.id}: calls ${v.calls} tris ${fmtK(v.tris)} shadow ${v.shadowCalls}`);
      console.log('    cats : ' + v.cats.map(t => `${t.name} ${t.calls}`).join(', '));
      console.log('    calls: ' + v.top.map(t => `${t.name} ${t.calls}`).join(', '));
      console.log('    tris : ' + v.topTris.map(t => `${t.name} ${fmtK(t.tris)}`).join(', '));
      console.log('    shadow: ' + v.topShadow.map(t => `${t.name} ${t.calls}`).join(', '));
    }
  }
  if (args.includes('--json')) console.log(JSON.stringify(res, (k, v) => (k === 'objects' ? undefined : v), 1));
  else console.log(table(res));
}
