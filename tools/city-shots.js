// City views for Gorilla Bahini (dev only), based on tools/shot.js.
// Usage: node tools/city-shots.js <label> <repo root> <gfx:wx[:views]> [<gfx:wx[:views]> ...]
//   views: comma list of names below (default: all). One browser, one page per config, run sequentially.
// Saves tools/shots/<label>-g<gfx>-<wx>-<view>.png and prints renderer.info for a whole frame with the city
// hidden and shown (before/after budget).
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const label = process.argv[2] || 'city';
const root = path.resolve(process.argv[3] || path.join(__dirname, '..'));
const configs = process.argv.slice(4).length ? process.argv.slice(4) : ['2:noon'];
const outDir = path.join(__dirname, 'shots');
fs.mkdirSync(outDir, { recursive: true });

// [x, y, z, yaw, pitch]; yaw 0 looks toward -z, PI/2 toward -x
const VIEWS = {
  balconyW: [42, 5.3, 2, Math.PI / 2 + 0.25, 0.06],     // sniper balcony looking west over the yard
  balconyN: [42.5, 5.3, 10, 0.35, 0.1],                 // balcony looking north along the alley
  balconyS: [42.5, 5.3, -10, Math.PI - 0.35, 0.12],     // balcony looking south
  yardUpS: [4, 1.7, 30, Math.PI + 0.15, 0.32],          // courtyard looking up at the south row
  yardUpN: [-6, 1.7, -36, -0.2, 0.3],                   // north end looking up at the north row
  alleyE: [36, 1.7, 0, -Math.PI / 2 + 0.5, 0.35],       // alley looking up at the east row
  overview: [-50, 22, 64, -0.6, -0.38],                 // the standard c4 overview
  port: [-30, 45, -20, Math.PI / 2 + 0.2, -0.12],       // high view west toward the port
};

(async () => {
  const PORT = await new Promise(r => { const s = require('net').createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', root], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 800));
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [];
  const t0 = Date.now();
  for (const cfg of configs) {
    const [gfx, wx, vs] = cfg.split(':');
    const views = vs ? vs.split(',') : Object.keys(VIEWS);
    try {
      const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
      page.on('pageerror', e => errors.push('pageerror: ' + e.message));
      page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300)); });
      await page.addInitScript((g) => {
        localStorage.setItem('fsg.vanguard.settings', JSON.stringify({ mode: 'ffa', bots: 0, diff: 1, sens: 1, fov: 80, gfx: +g[0], wx: g[1] }));
      }, [gfx, wx]);
      await page.goto(`http://localhost:${PORT}/games/vanguard/index.html`);
      await page.waitForTimeout(500);
      await page.evaluate(() => { VG.Game.noLock = true; });
      await page.click('#playBtn');
      await page.waitForFunction(() => VG.Game.running === true, null, { timeout: 90000 });
      await page.waitForTimeout(7000);
      const frameInfo = () => page.evaluate(() => new Promise(res => {
        const r = VG.Game.renderer.info; r.autoReset = false; r.reset();
        requestAnimationFrame(() => requestAnimationFrame(() => {
          const o = { calls: r.render.calls, tris: r.render.triangles }; r.autoReset = true; res(o);
        }));
      }));
      for (const v of views) {
        const c = VIEWS[v];
        await page.evaluate((c) => {
          const G = VG.Game; G.paused = true;
          document.getElementById('pause').classList.add('hidden');
          document.getElementById('hud').classList.add('hidden');
          G.vmRoot.visible = false;
          G.camera.position.set(c[0], c[1], c[2]); G.camera.rotation.set(c[4] || 0, c[3], 0, 'YXZ');
          G.camera.fov = 62; G.camera.updateProjectionMatrix();
        }, c);
        await page.waitForTimeout(2500);
        const file = `${label}-g${gfx}-${wx}-${v}.png`;
        await page.screenshot({ path: path.join(outDir, file), timeout: 120000 });
        console.log('saved', file);
      }
      // budget from the default spawn-ish courtyard camera
      await page.evaluate(() => { const G = VG.Game; G.camera.position.set(0, 1.7, 40); G.camera.rotation.set(-0.03, 0, 0, 'YXZ'); });
      await page.evaluate(() => { if (VG.City && VG.City.root) VG.City.root.visible = false; });
      const off = await frameInfo();
      await page.evaluate(() => { if (VG.City && VG.City.root) VG.City.root.visible = true; });
      const on = await frameInfo();
      console.log(`gfx ${gfx} ${wx}: without city ${JSON.stringify(off)}  with city ${JSON.stringify(on)}  delta calls ${on.calls - off.calls} tris ${on.tris - off.tris}`);
      await page.close();
    } catch (e) { console.log('ERROR', cfg, e.message); }
  }
  console.log('seconds:', ((Date.now() - t0) / 1000).toFixed(0));
  const uniq = [...new Set(errors)];
  console.log('page errors/warnings:', uniq.length ? '\n  ' + uniq.slice(0, 20).join('\n  ') : 'none');
  await browser.close();
  srv.kill();
})();
