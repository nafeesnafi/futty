// In-game weapon captures (dev only): hip, ADS, firing at a wall, impact smoke and mid-reload for each weapon,
// plus an explosion. Usage: node tools/weapons-shots.js <label> [gfx] [repo root]
// Time is frozen (timeScale 0) and stepped with G._sim so captures are deterministic under software WebGL.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const label = process.argv[2] || 'wpn', gfx = process.argv[3] || '2';
const root = path.resolve(process.argv[4] || path.join(__dirname, '..'));
const outDir = path.join(__dirname, 'shots'); fs.mkdirSync(outDir, { recursive: true });
(async () => {
  const PORT = await new Promise(r => { const s = require('net').createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', root], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 800));
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300)); });
  await page.addInitScript((g) => { localStorage.setItem('fsg.vanguard.settings', JSON.stringify({ mode: 'ffa', bots: 2, diff: 0, sens: 1, fov: 80, gfx: +g, wx: 'noon' })); }, gfx);
  await page.goto(`http://localhost:${PORT}/games/vanguard/index.html`);
  await page.waitForTimeout(500);
  await page.evaluate(() => { VG.Game.noLock = true; });
  const shot = async (name) => { await page.waitForTimeout(700); await page.screenshot({ path: path.join(outDir, `${label}-${name}.png`) }); console.log('saved', `${label}-${name}.png`); };
  const sim = (code, arg) => page.evaluate(code, arg);
  try {
    await page.click('#playBtn');
    await page.waitForFunction(() => VG.Game.running === true, null, { timeout: 60000 });
    await page.waitForTimeout(6000);
    // freeze the clock, keep bots still, face the nearest wall 4-14 m away
    const aim = await sim(() => {
      const G = VG.Game, p = G.player; G.timeScale = 0; G.freezeAI = true;
      for (const b of G.bots) { b.pos.y = -50; }
      let best = null, open = null;
      for (let i = 0; i < 48; i++) {
        const yaw = i / 48 * Math.PI * 2, dx = -Math.sin(yaw), dz = -Math.cos(yaw);
        const h = VG.Phys.raycast(p.pos.x, p.pos.y + 1.4, p.pos.z, dx, 0, dz, 30);
        if (!h || h.t > 28) open = yaw;
        if (h && h.t > 4 && h.t < 14 && Math.abs(h.nx * dx + h.nz * dz) > 0.8 && (!best || Math.abs(h.t - 8) < Math.abs(best.t - 8))) best = { yaw, t: h.t };
      }
      if (best) p.yaw = best.yaw; p.pitch = -0.04;
      G._sim(0.2); G.openYaw = open;
      return best;
    });
    console.log('aim', JSON.stringify(aim));
    for (const [id, key] of [['ar', 'Digit1'], ['smg', 'Digit2'], ['sniper', 'Digit3']]) {
      await sim((k) => { const G = VG.Game; G.input.pressed[k] = true; G._sim(0.9); G.player.health = 100; }, key);
      await shot(`${id}-hip`);
      await sim(() => { const G = VG.Game; G.input.mouse[2] = true; G._sim(0.5); });
      if (id === 'ar') console.log('hood at ADS (vm camera space):', await sim(() => { const v = VG.Game.player.vms.ar, t = new THREE.Vector3(); v.hood.getWorldPosition(t); return t.toArray().map(x => +x.toFixed(4)).join(',') + ' dotFar.visible=' + v.dotFar.visible; }));
      await shot(`${id}-ads`);
      await sim((sn) => { const G = VG.Game; for (let i = 0; i < (sn ? 1 : 6); i++) { G.input.mouse[0] = true; G._sim(sn ? 0.05 : 0.08); G.input.mouse[0] = false; G._sim(0.04); } G._sim(0.1); G.player.health = 100; }, id === 'sniper');
      await shot(`${id}-fire`);
      await sim(() => { const G = VG.Game; G.input.mouse[2] = false; G._sim(0.7); });
      await shot(`${id}-smoke`);
      await sim(() => { const G = VG.Game, p = G.player; p.ammo[p.cur].mag = 2; p.startReload(); G._sim(p.reload.dur * 0.05); });
      await shot(`${id}-reload1`);
      await sim(() => { const G = VG.Game, p = G.player; G._sim(p.reload.dur * 0.86); });
      await shot(`${id}-reload2`);
      await sim(() => { const G = VG.Game, p = G.player; G._sim(p.reload ? p.reload.dur : 0.1); });
    }
    await sim(() => { const G = VG.Game, p = G.player, d = 18; if (G.openYaw != null) p.yaw = G.openYaw; p.pitch = 0.08; G.input.pressed.Digit1 = true; G._sim(0.6); VG.FX.explosion(p.pos.x - Math.sin(p.yaw) * d, 0, p.pos.z - Math.cos(p.yaw) * d); G._sim(1.2); });
    await shot('explosion');
    await sim(() => VG.Game._sim(2.5));
    await shot('explosion-late');
    const info = await sim(() => { const r = VG.Game.renderer.info; return { calls: r.render.calls, tris: r.render.triangles, fx: VG.FX.stats ? VG.FX.stats() : null }; });
    console.log('info', JSON.stringify(info));
  } catch (e) { console.log('ERROR', e.message); }
  const uniq = [...new Set(errors)];
  console.log('page errors/warnings:', uniq.length ? '\n  ' + uniq.slice(0, 15).join('\n  ') : 'none');
  await browser.close(); srv.kill();
})();
