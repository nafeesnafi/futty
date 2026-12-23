// Mustafa sites screenshots (dev only): node tools/mustafa-shots.js <label> [gfx 0-3] [repo root]
// Saves tools/shots/<label>-cement, -shipyard, -garments, -farm, -barn and -shipyard-night (golden hour, then night).
const { chromium } = require('playwright'); const { spawn } = require('child_process');
const path = require('path'); const label = process.argv[2] || 'mus', gfx = +(process.argv[3] || 2), root = path.resolve(process.argv[4] || path.join(__dirname, '..')), out = path.join(__dirname, 'shots') + '/';
const VIEWS = [
  ['cement', [1300, -262], [1262, -345], 0.18], ['shipyard', [1226, 318], [1272, 380], 0.16], ['garments', [-118, 612], [-200, 588], 0.22],
  ['farm', [672, -1505], [650, -1540], -0.12], ['barn', [700, -1735], [640, -1688], 0.02],
];
(async () => {
  const PORT = 8900 + Math.floor(Math.random() * 90);
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', root], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 800));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(g => localStorage.setItem('fsg.vanguard.settings', JSON.stringify({ gfx: g, wx: 'golden', fov: 80, sens: 1 })), gfx);
  await p.goto('http://127.0.0.1:' + PORT + '/games/vanguard/index.html'); await p.waitForTimeout(800);
  await p.evaluate(() => { VG.Game.noLock = true; });
  await p.click('#islandsBtn');
  await p.waitForFunction(() => VG.Game.running, null, { timeout: 180000 });
  await p.waitForTimeout(8000);
  const go = (v) => p.evaluate(([vp, tg, pitch]) => {
    const pl = VG.Game.player; pl.pos.x = vp[0]; pl.pos.z = vp[1]; pl.pos.y = VG.Islands.groundAt(vp[0], vp[1], 99) + 0.1;
    pl.yaw = Math.atan2(-(tg[0] - vp[0]), -(tg[1] - vp[1])); pl.pitch = pitch;
  }, [v[1], v[2], v[3]]);
  for (const v of VIEWS) { await go(v); await p.waitForTimeout(7000); await p.screenshot({ path: out + label + '-' + v[0] + '.png', timeout: 120000 }); }
  await p.evaluate(() => { const G = VG.Game; if (VG.Sky && VG.Sky.applyWeather) VG.Sky.applyWeather(G.scene, G, 'night'); });
  await go(['x', [1240, 345], [1262, 362], 0.3]); await p.waitForTimeout(6000); await p.screenshot({ path: out + label + '-shipyard-night.png', timeout: 120000 });
  console.log('errors:', errs.slice(0, 3), await p.evaluate(() => JSON.stringify(VG.Dress && VG.Dress.stats)));
  await b.close(); srv.kill();
})();
