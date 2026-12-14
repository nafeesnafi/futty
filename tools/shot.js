// Screenshot harness for Gorilla Bahini (dev only).
// Usage: node tools/shot.js <label> [gfx 0-3] [compound|m1|m2|m3|m4] [repo root] [wx preset]
// Serves the repo over http, starts a match / campaign chapter, saves views to tools/shots/<label>-*.png,
// prints page errors and renderer.info. Uses headless Chromium (software WebGL): FPS is not meaningful.
// Serves the repo over http, starts a match / campaign chapter, and saves views to shots/<label>-*.png
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const label = process.argv[2] || 'before';
const gfx = process.argv[3] || '2';
const only = process.argv[4] || '';
const root = path.resolve(process.argv[5] || path.join(__dirname, '..'));
const wx = process.argv[6] || 'noon';
const outDir = path.join(__dirname, 'shots');
fs.mkdirSync(outDir, { recursive: true });


(async () => {
  const PORT = await new Promise(r => { const s = require('net').createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', root], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 800));
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [];
  async function open() {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300)); });
    await page.addInitScript((g) => {
      localStorage.setItem('fsg.vanguard.settings', JSON.stringify({ mode: 'ffa', bots: 6, diff: 1, sens: 1, fov: 80, gfx: +g[0], wx: g[1] }));
    }, [gfx, wx]);
    await page.goto(`http://localhost:${PORT}/games/vanguard/index.html`);
    await page.waitForTimeout(500);
    await page.evaluate(() => { VG.Game.noLock = true; });
    return page;
  }
  async function view(page, name, cam) {
    await page.evaluate((c) => {
      const G = VG.Game; G.paused = true;
      document.getElementById('pause').classList.add('hidden');
      if (c) {
        document.getElementById('hud').classList.add('hidden');
        G.vmRoot.visible = false;
        G.camera.position.set(c[0], c[1], c[2]); G.camera.rotation.set(c[4] || 0, c[3], 0, 'YXZ');
        G.camera.fov = 62; G.camera.updateProjectionMatrix();
      }
    }, cam);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: path.join(outDir, `${label}-${name}.png`) });
    console.log('saved', `${label}-${name}.png`);
  }
  const t0 = Date.now();
  try {
    if (!only || only === 'compound') {
      const page = await open();
      await page.click('#playBtn');
      await page.waitForFunction(() => VG.Game.running === true, null, { timeout: 60000 });
      await page.waitForTimeout(6000); // textures stream in
      await view(page, 'c0-spawn', null);
      await view(page, 'c1-courtyard', [0, 1.7, 40, 0, -0.03]);
      await view(page, 'c2-alley', [30, 1.7, 34, 0.1, -0.02]);
      await view(page, 'c3-warehouse', [-30, 1.7, 26, 0.15, 0.02]);
      await view(page, 'c4-overview', [-50, 22, 64, -0.6, -0.38]);
      // renderer.info resets on every render() call (post passes included): sum one whole frame instead
      const info = await page.evaluate(() => new Promise(res => {
        const r = VG.Game.renderer.info; r.autoReset = false; r.reset();
        requestAnimationFrame(() => requestAnimationFrame(() => {
          const o = { calls: r.render.calls, tris: r.render.triangles, geos: r.memory.geometries, texs: r.memory.textures, wx: VG.Game.wx };
          r.autoReset = true; res(o);
        }));
      }));
      console.log('renderer.info (whole frame):', JSON.stringify(info));
      await page.close();
    }
    for (const ch of [0, 1, 2, 3]) {
      if (only && only !== 'm' + (ch + 1)) continue;
      const page = await open();
      await page.evaluate((c) => { localStorage.setItem('fsg.vanguard.lastsignal1', JSON.stringify({ chapter: c })); VG.Campaign.begin(true); }, ch);
      await page.waitForFunction(() => VG.Game.running === true && document.getElementById('loading').classList.contains('hidden'), null, { timeout: 60000 });
      await page.waitForTimeout(9000);
      await view(page, `m${ch + 1}-story`, null);
      const p = await page.evaluate(() => { const pl = VG.Game.player; return [pl.pos.x, pl.pos.y + 1.6, pl.pos.z, pl.yaw, -0.02]; });
      await view(page, `m${ch + 1}-view`, p);
      await page.close();
    }
  } catch (e) {
    console.log('ERROR', e.message);
  }
  console.log('seconds:', ((Date.now() - t0) / 1000).toFixed(0));
  const uniq = [...new Set(errors)];
  console.log('page errors/warnings:', uniq.length ? '\n  ' + uniq.slice(0, 15).join('\n  ') : 'none');
  await browser.close();
  srv.kill();
})();
