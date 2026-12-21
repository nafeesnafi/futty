// Campaign screenshot harness (dev only): several views per mission in one browser run.
// Usage: node tools/campaign-shots.js <label> [gfx 0-3] [m1,m2,m3,m4] [repo root]
// Saves tools/shots/<label>-mN-<view>.png, prints page errors. Software WebGL: FPS means nothing.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const label = process.argv[2] || 'camp';
const gfx = process.argv[3] || '2';
const which = (process.argv[4] || 'm1,m2,m3,m4').split(',');
const root = path.resolve(process.argv[5] || path.join(__dirname, '..'));
const outDir = path.join(__dirname, 'shots');
fs.mkdirSync(outDir, { recursive: true });

// camera: [x, y, z, yaw, pitch]; nv: night vision on/off; before: page function run first
const VIEWS = {
  m1: [
    { name: 'story', cam: null },
    { name: 'sea', cam: [2, 1.75, 26.5, Math.PI + 0.25, -0.06], nv: false },
    { name: 'post', cam: [9, 1.7, 15, 0.62, -0.08], nv: false },
    { name: 'post-nv', cam: [9, 1.7, 15, 0.62, -0.08], nv: true },
  ],
  m2: [
    { name: 'story', cam: null },
    { name: 'street', cam: [0.5, 1.7, 3, Math.PI, 0.02], nv: false },
    { name: 'street2', cam: [-3, 1.7, 60, Math.PI - 0.12, 0.03], nv: false },
    { name: 'street-nv', cam: [0.5, 1.7, 3, Math.PI, 0.02], nv: true },
  ],
  m3: [
    { name: 'story', cam: null },
    { name: 'river', cam: [-8.5, 1.7, -2, 2.2, -0.08] },
    { name: 'reeds', cam: [-2, 1.7, 8, 1.75, -0.05] },
  ],
  m4: [
    { name: 'story', cam: null },
    { name: 'dusk', cam: [-1, 1.7, 10.4, Math.PI + 0.3, -0.05] },
    { name: 'promenade', cam: [-24, 1.7, 7, -1.45, -0.02] },
    { name: 'dawn', cam: [-1, 1.7, 10.4, Math.PI + 0.3, -0.05], before: () => VG.Campaign._dev.m4Dawn() },
    { name: 'surge', cam: [-1, 2.1, 10.4, Math.PI + 0.3, -0.05], before: () => { VG.Campaign._dev.m4.sea.position.y += 1.1; } },
  ],
};

(async () => {
  const PORT = await new Promise(r => { const s = require('net').createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', root], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 800));
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [];
  const t0 = Date.now();
  try {
    for (const m of which) {
      const ch = +m.slice(1) - 1;
      const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
      page.on('response', r => { if (r.status() >= 400) errors.push(m + ' ' + r.status() + ' ' + r.url().replace(/^https?:\/\/[^/]+/, '')); });
      page.on('pageerror', e => errors.push(m + ' pageerror: ' + e.message));
      page.on('console', x => { if (x.type() === 'error' || x.type() === 'warning') errors.push(m + ' ' + x.type() + ': ' + x.text().slice(0, 300)); });
      await page.addInitScript((g) => {
        localStorage.setItem('fsg.vanguard.settings', JSON.stringify({ mode: 'ffa', bots: 6, diff: 1, sens: 1, fov: 80, gfx: +g, wx: 'noon' }));
      }, gfx);
      await page.goto(`http://localhost:${PORT}/games/vanguard/index.html`);
      await page.waitForTimeout(500);
      await page.evaluate((c) => { VG.Game.noLock = true; localStorage.setItem('fsg.vanguard.lastsignal1', JSON.stringify({ chapter: c })); VG.Campaign.begin(true); }, ch);
      await page.waitForFunction(() => VG.Game.running === true && document.getElementById('loading').classList.contains('hidden'), null, { timeout: 90000 });
      await page.waitForTimeout(10000); // models, textures and the sky photographs stream in
      for (const v of VIEWS[m]) {
        if (v.before) await page.evaluate(v.before);
        if (v.nv !== undefined || v.before) {
          // C.update applies NV / sky changes only while running: unpause for a moment
          await page.evaluate((nv) => { if (nv !== null) VG.Trauma.setNV(nv); VG.Game.paused = false; }, v.nv === undefined ? null : v.nv);
          await page.waitForTimeout(700);
        }
        await page.evaluate((c) => {
          const G = VG.Game; G.paused = true;
          for (const id of ['pause', 'card', 'fade', 'dlg', 'decision']) { const e = document.getElementById(id); if (e) e.classList.add('hidden'); }
          if (c) {
            for (const id of ['hud', 'lbTop', 'lbBot', 'objective']) { const e = document.getElementById(id); if (e) e.style.visibility = 'hidden'; }
            G.vmRoot.visible = false; G.camHook = null;
            G.camera.position.set(c[0], c[1], c[2]); G.camera.rotation.set(c[4] || 0, c[3], 0, 'YXZ');
            G.camera.fov = 62; G.camera.updateProjectionMatrix();
          }
        }, v.cam);
        await page.waitForTimeout(2500);
        const f = `${label}-${m}-${v.name}.png`;
        await page.screenshot({ path: path.join(outDir, f), timeout: 120000 });
        console.log('saved', f);
      }
      const info = await page.evaluate(() => new Promise(res => {
        const r = VG.Game.renderer.info; r.autoReset = false; r.reset(); VG.Game.paused = false;
        requestAnimationFrame(() => requestAnimationFrame(() => { const o = { calls: r.render.calls, tris: r.render.triangles, texs: r.memory.textures }; r.autoReset = true; res(o); }));
      }));
      console.log(m, 'renderer.info (whole frame):', JSON.stringify(info));
      await page.close();
    }
  } catch (e) { console.log('ERROR', e.message); }
  console.log('seconds:', ((Date.now() - t0) / 1000).toFixed(0));
  const uniq = [...new Set(errors)];
  console.log('page errors/warnings:', uniq.length ? '\n  ' + uniq.slice(0, 25).join('\n  ') : 'none');
  await browser.close();
  srv.kill();
})();
