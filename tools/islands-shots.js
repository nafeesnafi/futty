// Islands screenshots (dev only): node tools/islands-shots.js <label> [gfx 0-3] [repo root] [weather[,weather...]]
// Without a weather list: golden hour, views -0-spawn (city street), -1-beach, -2-port, -3-airport, -4-shore, -5-village.
// With a list (e.g. noon,rain,night): one page load per weather, views <label>-<wx>-spawn / -shore / -village, plus
// renderer.info (draw calls, triangles) and the post pipeline's pass count per frame (VG.Post.stats).
const { chromium } = require('playwright'); const { spawn } = require('child_process');
const path = require('path'); const label = process.argv[2] || 'isl', gfx = +(process.argv[3] || 2), root = path.resolve(process.argv[4] || path.join(__dirname, '..')), out = path.join(__dirname, 'shots') + '/';
const wxList = process.argv[5] ? process.argv[5].split(',') : null;
(async () => {
  const PORT = 8900 + Math.floor(Math.random() * 90);
  const srv = spawn('python3', ['-m','http.server',String(PORT),'--bind','127.0.0.1','--directory',root], {stdio:'ignore'});
  await new Promise(r=>setTimeout(r,800));
  if (srv.exitCode !== null) { console.error('http server on port ' + PORT + ' failed (port in use?)'); process.exit(1); }
  const b = await chromium.launch({ args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const errs = [];
  for (const wx of wxList || ['golden']) {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    p.on('pageerror', e => errs.push(e.message)); p.on('response', r => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); }); p.on('console', m => { if (m.type() === 'error' || /shader|WebGL/i.test(m.text())) errs.push(m.text().slice(0, 300)); });
    await p.addInitScript(([g, w]) => localStorage.setItem('fsg.vanguard.settings', JSON.stringify({ gfx: g, wx: w, fov: 80, sens: 1 })), [gfx, wx]);
    await p.goto('http://127.0.0.1:' + PORT + '/games/vanguard/index.html'); await p.waitForTimeout(800);
    await p.evaluate(() => { VG.Game.noLock = true; if (VG.Perf) VG.Perf.auto = false; });
    await p.click('#islandsBtn');
    await p.waitForFunction(() => VG.Game.running, null, { timeout: 240000 });
    await p.waitForTimeout(12000);
    const pre = wxList ? label + '-' + wx : label;
    await p.screenshot({ path: out + pre + (wxList ? '-spawn' : '-0-spawn') + '.png', timeout: 120000 });
    const stats = await p.evaluate(async () => {
      const r = VG.Game.renderer;
      r.info.autoReset = false; r.info.reset();
      await new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)));
      const o = { calls: r.info.render.calls / 2 | 0, tris: r.info.render.triangles / 2 | 0, gfx: VG.Game.settings.gfx, post: VG.Post && VG.Post.stats ? Object.assign({}, VG.Post.stats) : null, cones: VG.Render && VG.Render.cones ? VG.Render.cones.length : 0 };
      r.info.autoReset = true; return o;
    });
    console.log(wx, 'spawn frame', JSON.stringify(stats));
    const z = await p.evaluate(() => (VG.Islands.zones || []).map(z => ({ k: z.kind, i: z.island, x: z.x, z: z.z })));
    const pick = (k) => z.find(q => q.k === k);
    const shore = await p.evaluate(() => { const I = VG.Islands, b = I.byId.beach, c = I.coast('beach', 64)[40], dx = c[0] - b.x, dz = c[1] - b.z, d = Math.hypot(dx, dz); return { k: 'shore', x: c[0] - dx / d * 22, z: c[1] - dz / d * 22, yaw: Math.atan2(-dx, -dz) }; });
    const views = wxList ? [['shore', shore], ['village', pick('village')]]
      : [['1-beach', pick('beach')], ['2-port', pick('port')], ['3-airport', pick('runway') || pick('airport')], ['4-shore', shore], ['5-village', pick('village')]];
    for (const [n, q] of views) {
      if (!q) continue;
      await p.evaluate(q => { const pl = VG.Game.player; pl.pos.x = q.x; pl.pos.z = q.z; pl.pos.y = VG.Islands.heightAt(q.x, q.z) + 0.1; if (q.yaw !== undefined) { pl.yaw = q.yaw; pl.pitch = -0.05; } }, q);
      await p.waitForTimeout(9000);
      await p.screenshot({ path: out + pre + '-' + n + '.png', timeout: 120000 });
    }
    await p.close();
  }
  console.log('errors:', errs.filter(e => !/Failed to load resource/.test(e)).slice(0, 8));
  await b.close(); srv.kill();
})();
