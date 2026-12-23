// Islands screenshots (dev only): node tools/islands-shots.js <label> [gfx 0-3] [repo root]
// Saves tools/shots/<label>-0-spawn (city street), -1-beach, -2-port, -3-airport at golden hour.
const { chromium } = require('playwright'); const { spawn } = require('child_process');
const path = require('path'); const label = process.argv[2] || 'isl', gfx = +(process.argv[3] || 2), root = path.resolve(process.argv[4] || path.join(__dirname, '..')), out = path.join(__dirname, 'shots') + '/';
(async () => {
  const PORT = 8900 + Math.floor(Math.random() * 90);
  const srv = spawn('python3', ['-m','http.server',String(PORT),'--bind','127.0.0.1','--directory',root], {stdio:'ignore'});
  await new Promise(r=>setTimeout(r,800));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(g => localStorage.setItem('fsg.vanguard.settings', JSON.stringify({ gfx: g, wx: 'golden', fov: 80, sens: 1 })), gfx);
  await p.goto('http://127.0.0.1:' + PORT + '/games/vanguard/index.html'); await p.waitForTimeout(800);
  await p.evaluate(() => { VG.Game.noLock = true; });
  await p.click('#islandsBtn');
  await p.waitForFunction(() => VG.Game.running, null, { timeout: 180000 });
  await p.waitForTimeout(12000);
  await p.screenshot({ path: out + label + '-0-spawn.png', timeout: 120000 });
  const z = await p.evaluate(() => (VG.Islands.zones || []).map(z => ({ k: z.kind, i: z.island, x: z.x, z: z.z })));
  const pick = (k) => z.find(q => q.k === k);
  const views = [['1-beach', pick('beach')], ['2-port', pick('port')], ['3-airport', pick('runway') || pick('airport')]];
  for (const [n, q] of views) {
    if (!q) continue;
    await p.evaluate(q => { const pl = VG.Game.player; pl.pos.x = q.x; pl.pos.z = q.z; pl.pos.y = VG.Islands.heightAt(q.x, q.z) + 0.1; }, q);
    await p.waitForTimeout(9000);
    await p.screenshot({ path: out + label + '-' + n + '.png', timeout: 120000 });
  }
  console.log('errors:', errs.slice(0, 3));
  await b.close(); srv.kill();
})();
