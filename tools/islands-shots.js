// Islands screenshots (dev only): node tools/islands-shots.js <label> [gfx 0-3] [repo root] [weather, default golden]
// Saves tools/shots/<label>-0-spawn (city street), -1-beach, -2-port, -3-airport at golden hour.
const { chromium } = require('playwright'); const { spawn } = require('child_process');
const path = require('path'); const label = process.argv[2] || 'isl', gfx = +(process.argv[3] || 2), root = path.resolve(process.argv[4] || path.join(__dirname, '..')), out = path.join(__dirname, 'shots') + '/';
(async () => {
  const PORT = 8900 + Math.floor(Math.random() * 90);
  const srv = spawn('python3', ['-m','http.server',String(PORT),'--bind','127.0.0.1','--directory',root], {stdio:'ignore'});
  await new Promise(r=>setTimeout(r,800));
  if (srv.exitCode !== null) { console.error('http server on port ' + PORT + ' failed (port in use?)'); process.exit(1); }
  srv.on('exit', () => { console.error('http server exited: shots may show another tree'); process.exit(1); });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(g => localStorage.setItem('fsg.vanguard.settings', JSON.stringify({ gfx: g[0], wx: g[1], fov: 80, sens: 1 })), [gfx, process.argv[5] || 'golden']);
  await p.goto('http://127.0.0.1:' + PORT + '/games/vanguard/index.html'); await p.waitForTimeout(800);
  await p.evaluate(() => { VG.Game.noLock = true; });
  await p.click('#islandsBtn');
  await p.waitForFunction(() => VG.Game.running, null, { timeout: 180000 });
  await p.waitForTimeout(12000);
  await p.screenshot({ path: out + label + '-0-spawn.png', timeout: 120000 });
  console.log('spawn frame:', await p.evaluate(() => { const i = VG.Game.renderer.info.render; return { calls: i.calls, tris: i.triangles }; }));
  const z = await p.evaluate(() => (VG.Islands.zones || []).map(z => ({ k: z.kind, i: z.island, x: z.x, z: z.z })));
  const pick = (k) => z.find(q => q.k === k);
  const views = [['1-beach', pick('beach')], ['2-port', pick('port')], ['3-airport', pick('runway') || pick('airport')]];
  for (const [n, q] of (process.env.ONLY_HQ ? [] : views)) {
    if (!q) continue;
    await p.evaluate(q => { const pl = VG.Game.player; pl.pos.x = q.x; pl.pos.z = q.z; pl.pos.y = VG.Islands.heightAt(q.x, q.z) + 0.1; }, q);
    await p.waitForTimeout(9000);
    await p.screenshot({ path: out + label + '-' + n + '.png', timeout: 120000 });
  }
  // a street-level view of a city shopfront (front side, 15 m out, facing it)
  const ok = await p.evaluate(() => {
    const b = (VG.Buildings.list || []).filter(b => b.kind === 'shell' && b.shops && b.N >= 6).sort((a, c) => Math.hypot(a.cx, a.cz) - Math.hypot(c.cx, c.cz))[0];
    if (!b) return false;
    const n = [[0, 1], [1, 0], [0, -1], [-1, 0]][b.q], r = b.rect, hx = (r.x1 - r.x0) / 2, hz = (r.z1 - r.z0) / 2;
    const pl = VG.Game.player, x = (r.x0 + r.x1) / 2 + n[0] * (Math.abs(n[0]) * hx + 15), z = (r.z0 + r.z1) / 2 + n[1] * (Math.abs(n[1]) * hz + 15);
    pl.pos.x = x; pl.pos.z = z; pl.pos.y = VG.Islands.heightAt(x, z) + 0.1; pl.yaw = Math.atan2(n[0], n[1]); if ('pitch' in pl) pl.pitch = 0.12;
    return true;
  });
  if (ok) { await p.waitForTimeout(9000); await p.screenshot({ path: out + label + '-4-street.png', timeout: 120000 }); }
  // the Mustafa Group of Industries HQ from up the avenue
  const hq = await p.evaluate(() => {
    const l = (VG.Buildings.landmarks || [])[0]; if (!l) return false;
    const pl = VG.Game.player, x = 2, z = 8; // the central crossing, looking up at the tower
    pl.pos.x = x; pl.pos.z = z; pl.pos.y = VG.Islands.heightAt(x, z) + 0.1; pl.yaw = Math.atan2(x - l.x, z - l.z); if ("pitch" in pl) pl.pitch = 0.6;
    return true;
  });
  if (hq) { await p.waitForTimeout(9000); await p.screenshot({ path: out + label + '-5-hq.png', timeout: 120000 }); }
  console.log('errors:', errs.slice(0, 3));
  await b.close(); srv.removeAllListeners('exit'); srv.kill();
})();
