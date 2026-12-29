// Fun activities screenshots (dev only): node tools/islands-fun-shots.js <label> <mode> [gfx 0-3] [repo root]
// mode 'aerial': one view from above per island (tools/shots/<label>-air-<island>.png).
// mode 'acts': every VG.Fun site from close by (<label>-<site>.png), then playthroughs through G.input
// (ferris wheel, penalty shootout, zipline), printing their state, draw calls near a site and errors.
const { chromium } = require('playwright'); const { spawn } = require('child_process');
const path = require('path'); const label = process.argv[2] || 'fun', mode = process.argv[3] || 'aerial', gfx = +(process.argv[4] || 1);
const root = path.resolve(process.argv[5] || path.join(__dirname, '..')), out = path.join(__dirname, 'shots') + '/';
(async () => {
  const PORT = 8900 + Math.floor(Math.random() * 90);
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', root], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 800));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  await p.addInitScript(g => localStorage.setItem('fsg.vanguard.settings', JSON.stringify({ gfx: g, wx: 'noon', fov: 80, sens: 1 })), gfx);
  await p.goto('http://127.0.0.1:' + PORT + '/games/vanguard/index.html'); await p.waitForTimeout(800);
  await p.evaluate(() => { VG.Game.noLock = true; if (VG.Perf) VG.Perf.auto = false; });
  await p.click('#islandsBtn');
  await p.waitForFunction(() => VG.Game.running, null, { timeout: 240000 });
  await p.waitForTimeout(6000);
  const shot = (n) => p.screenshot({ path: out + label + '-' + n + '.png', timeout: 120000 });
  const calls = () => p.evaluate(async () => {
    const r = VG.Game.renderer; r.info.autoReset = false; r.info.reset();
    await new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)));
    const o = { calls: r.info.render.calls / 2 | 0, tris: r.info.render.triangles / 2 | 0 }; r.info.autoReset = true; return o;
  });
  const hideHud = (h) => p.evaluate((h) => { const e = document.getElementById('hud'); if (e) e.style.visibility = h ? 'hidden' : ''; if (h) VG.Game.vmCamera.layers.disableAll(); else VG.Game.vmCamera.layers.enableAll(); }, h);
  await p.evaluate(() => { const G = VG.Game; const f = G.camHook; G._vmKeep = setInterval(() => { if (G.vmHide) G.vmRoot.visible = false; }, 50); });
  if (mode === 'aerial' || mode === 'all') {
    await hideHud(true);
    const isl = await p.evaluate(() => VG.Islands.ISLANDS.map(i => ({ id: i.id, x: i.x, z: i.z, R: i.R })));
    for (const q of isl) {
      await p.evaluate(q => {
        const G = VG.Game, cam = G.camera, pl = G.player;
        pl.pos.set(q.x, VG.Islands.groundAt(q.x, q.z) + 0.2, q.z + q.R * 0.2);
        G.camHook = () => { cam.far = 4000; cam.updateProjectionMatrix(); cam.position.set(q.x, q.R * 1.05 + 120, q.z + q.R * 0.75); cam.lookAt(q.x, 0, q.z - q.R * 0.05); if (G.scene.fog) G.scene.fog.density = 0.00012; };
      }, q);
      await p.waitForTimeout(9000);
      await shot('air-' + q.id);
    }
  }
  if (mode === 'acts' || mode === 'all') {
    await hideHud(true);
    const sites = await p.evaluate(() => (VG.Fun && VG.Fun.sites ? VG.Fun.sites.map(s => ({ id: s.id, x: s.x, z: s.z, yaw: s.yaw, r: s.r })) : []));
    console.log('sites', sites.length);
    for (const s of sites) {
      await p.evaluate(s => {
        const G = VG.Game, cam = G.camera, d = Math.max(28, s.r * 1.3), a = s.yaw + 0.6;
        G.camHook = () => { const y = VG.Islands.heightAt(s.x, s.z); cam.position.set(s.x + Math.sin(a) * d, y + d * 0.55, s.z + Math.cos(a) * d); cam.lookAt(s.x, y + 3, s.z); };
        const pl = G.player; pl.pos.set(s.x + Math.sin(a) * d * 0.6, VG.Islands.groundAt(s.x, s.z) + 0.2, s.z + Math.cos(a) * d * 0.6);
      }, s);
      await p.waitForTimeout(5000);
      await shot(s.id);
      const st = await p.evaluate((id) => VG.Fun.stats().sites[id], s.id); console.log('site', s.id, 'meshes', st, st > 8 ? 'OVER BUDGET' : '');
      if (s === sites[0]) console.log('near site draw calls', JSON.stringify(await calls()), JSON.stringify(await p.evaluate(() => VG.Fun.stats && VG.Fun.stats())));
    }
    await p.evaluate(() => { VG.Game.camHook = null; }); await hideHud(false);
    console.log('far stats', JSON.stringify(await p.evaluate(() => { const pl = VG.Game.player; pl.pos.set(0, VG.Islands.groundAt(0, 0) + 0.2, 0); VG.Game.camera.position.set(0, 60, 0); return VG.Fun.stats(); })));
    // playthroughs (VG.Fun.debug helpers walk the player to the sign and press the use key through G.input)
    for (const act of (process.argv[6] || 'stunt').split(',')) {
      const r = await p.evaluate(async (act) => VG.Fun.playtest(act), act);
      await p.waitForTimeout(2500);
      await shot('play-' + act);
      const r2 = await p.evaluate(async (act) => VG.Fun.playtest(act, 'finish'), act);
      console.log('play', act, JSON.stringify(r), JSON.stringify(r2));
    }
  }
  console.log('errors:', errs.filter(e => !/Failed to load resource/.test(e)).slice(0, 8));
  await b.close(); srv.kill();
})();
