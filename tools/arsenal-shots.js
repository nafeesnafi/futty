// Arsenal captures (dev only): every weapon at the hip and aimed, the weapon wheel, a cooked frag with its arc,
// the blast, a smoke screen and an RPG shot, in a Compound match with the clock frozen and stepped by G._sim.
// Usage: node tools/arsenal-shots.js <label> [gfx] [repo root]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const label = process.argv[2] || 'ars', gfx = process.argv[3] || '2';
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
  const shot = async (name) => { await page.waitForTimeout(600); await page.screenshot({ path: path.join(outDir, `${label}-${name}.png`) }); console.log('saved', `${label}-${name}.png`); };
  const sim = (code, arg) => page.evaluate(code, arg);
  try {
    await page.click('#playBtn');
    await page.waitForFunction(() => VG.Game.running === true, null, { timeout: 60000 });
    await page.waitForTimeout(5000);
    const aim = await sim(() => {
      const G = VG.Game, p = G.player; G.timeScale = 0; G.freezeAI = true;
      for (const b of G.bots) b.pos.y = -50;
      let best = null, open = null;
      for (let i = 0; i < 48; i++) {
        const yaw = i / 48 * Math.PI * 2, dx = -Math.sin(yaw), dz = -Math.cos(yaw);
        const h = VG.Phys.raycast(p.pos.x, p.pos.y + 1.4, p.pos.z, dx, 0, dz, 40);
        if (!h || h.t > 25) open = yaw;
        if (h && h.t > 6 && h.t < 16 && Math.abs(h.nx * dx + h.nz * dz) > 0.8 && (!best || Math.abs(h.t - 10) < Math.abs(best.t - 10))) best = { yaw, t: h.t };
      }
      if (best) p.yaw = best.yaw; p.pitch = -0.04; G.openYaw = open; G._sim(0.2);
      return { best, open, prims: p.prims, nades: p.nades, binds: { melee: G.binds.melee, frag: G.binds.frag, smoke: G.binds.smoke, wheel: G.binds.wheel, pistol: G.binds.pistol, talk: G.binds.talk } };
    });
    console.log('aim', JSON.stringify(aim));
    for (const id of ['pistol', 'shotgun', 'lmg', 'rpg', 'knife']) {
      await sim((id) => { const G = VG.Game, p = G.player; if (id !== 'pistol' && id !== 'knife') p.giveWeapon(id, false); p.switchTo(id); G._sim(0.9); p.health = 100; }, id);
      await shot(`${id}-hip`);
      if (id === 'knife') { await sim(() => { const G = VG.Game; G.input.mouse[0] = true; G._sim(0.2); G.input.mouse[0] = false; }); await shot('knife-slash'); await sim(() => VG.Game._sim(0.6)); continue; }
      await sim(() => { const G = VG.Game; G.input.mouse[2] = true; G._sim(0.6); });
      await shot(`${id}-ads`);
      if (id === 'shotgun' || id === 'lmg') {
        await sim(() => { const G = VG.Game; for (let i = 0; i < 3; i++) { G.input.mouse[0] = true; G._sim(0.1); G.input.mouse[0] = false; G._sim(0.05); } });
        await shot(`${id}-fire`);
      }
      await sim(() => { const G = VG.Game; G.input.mouse[2] = false; G._sim(0.6); });
    }
    // RPG at the wall: rocket in flight, then the blast
    console.log('rpg', JSON.stringify(await sim(() => { const G = VG.Game, p = G.player; p.switchTo('rpg'); G._sim(0.8); G.input.mouse[0] = true; G._sim(0.07); G.input.mouse[0] = false; return { live: VG.Arsenal.liveRockets(), mag: p.ammo.rpg.mag }; })));
    await shot('rpg-flight');
    await sim(() => VG.Game._sim(0.3)); await shot('rpg-blast');
    await sim(() => VG.Game._sim(3));
    // weapon wheel
    await sim(() => { const G = VG.Game, p = G.player; G.input.down.WheelKey = true; G._sim(0.05); p.look(70, 20); G._sim(0.05); });
    await shot('wheel');
    console.log('wheel pick', await sim(() => { const G = VG.Game, p = G.player; const sel = p.wheel && p.wheelItems()[p.wheel.sel]; G.input.down.WheelKey = false; G._sim(0.8); return sel + ' -> ' + p.cur; }));
    // frag: cook with the arc showing, throw toward open ground, blast
    await sim(() => { const G = VG.Game, p = G.player; if (G.openYaw != null) p.yaw = G.openYaw; p.pitch = -0.1; p.switchTo('ar'); G._sim(0.8); G.input.pressed.KeyG = true; G.input.down.KeyG = true; G._sim(0.6); });
    await shot('frag-cook');
    console.log('frag', JSON.stringify(await sim(() => { const G = VG.Game, p = G.player; G.input.down.KeyG = false; G._sim(0.5); return { nades: p.nades, live: VG.Arsenal.liveNades(), cur: p.cur }; })));
    await shot('frag-thrown');
    await sim(() => VG.Game._sim(2.0)); await shot('frag-blast');
    await sim(() => VG.Game._sim(2.5));
    // smoke
    await sim(() => { const G = VG.Game; G.input.pressed.Smoke = true; G.input.down.Smoke = true; G._sim(0.3); G.input.down.Smoke = false; G._sim(5); });
    await shot('smoke');
    const info = await sim(() => { const r = VG.Game.renderer.info; return { calls: r.render.calls, tris: r.render.triangles, fx: VG.FX.stats(), smokes: VG.Arsenal.activeSmokes(), picks: VG.Arsenal.picks().map(p => p.id) }; });
    console.log('info', JSON.stringify(info));
  } catch (e) { console.log('ERROR', e.message); }
  const uniq = [...new Set(errors)];
  console.log('page errors/warnings:', uniq.length ? '\n  ' + uniq.slice(0, 15).join('\n  ') : 'none');
  await browser.close(); srv.kill();
})();
