// Arsenal in Islands (dev only): an RPG fired at a parked car (health before/after, wreck), the arms counter
// menu with the new stock, and a grant. Real time (Islands ticks run per frame). Usage: node tools/arsenal-islands-shots.js <label> [gfx]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const label = process.argv[2] || 'arsi', gfx = +(process.argv[3] || 1);
const root = path.join(__dirname, '..'), out = path.join(__dirname, 'shots'); fs.mkdirSync(out, { recursive: true });
(async () => {
  const PORT = await new Promise(r => { const s = require('net').createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', root], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 800));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errs = [];
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  await p.addInitScript((g) => { localStorage.setItem('fsg.vanguard.settings', JSON.stringify({ gfx: g, wx: 'noon', fov: 80, sens: 1 })); localStorage.removeItem('fsg.vanguard.arsenal'); }, gfx);
  await p.goto(`http://127.0.0.1:${PORT}/games/vanguard/index.html`); await p.waitForTimeout(800);
  await p.evaluate(() => { VG.Game.noLock = true; if (VG.Perf) VG.Perf.auto = false; });
  const shot = async (n) => { await p.screenshot({ path: path.join(out, `${label}-${n}.png`) }); console.log('saved', `${label}-${n}.png`); };
  try {
    await p.click('#islandsBtn');
    await p.waitForFunction(() => VG.Game.running, null, { timeout: 240000 });
    await p.waitForTimeout(10000);
    const car = await p.evaluate(() => {
      const G = VG.Game, pl = G.player, V = VG.Vehicles;
      // open flat ground: try a few headings for a clear 16 m
      let yaw = pl.yaw;
      for (let i = 0; i < 24; i++) { const y = i / 24 * Math.PI * 2, h = VG.Phys.raycast(pl.pos.x, pl.pos.y + 1.2, pl.pos.z, -Math.sin(y), 0, -Math.cos(y), 22); if (!h) { yaw = y; break; } }
      pl.yaw = yaw;
      const x = pl.pos.x - Math.sin(yaw) * 15, z = pl.pos.z - Math.cos(yaw) * 15;
      const v = V.spawnNear('car', x, z, yaw + Math.PI / 2); G._rpgCar = v;
      pl.giveWeapon('rpg', true);
      return v ? { hp: v.health, x: v.pos.x.toFixed(1), z: v.pos.z.toFixed(1), d: Math.hypot(v.pos.x - pl.pos.x, v.pos.z - pl.pos.z).toFixed(1) } : null;
    });
    console.log('car', JSON.stringify(car));
    await p.waitForTimeout(1500);
    await p.evaluate(() => { const G = VG.Game, pl = G.player, v = G._rpgCar; const dx = v.pos.x - pl.pos.x, dz = v.pos.z - pl.pos.z, dy = v.pos.y + 0.7 - (pl.pos.y + pl.eye); pl.yaw = Math.atan2(-dx, -dz); pl.pitch = Math.atan2(dy, Math.hypot(dx, dz)); G.input.mouse[2] = true; });
    await p.waitForTimeout(900);
    await shot('rpg-aim');
    await p.evaluate(() => { const G = VG.Game; G.input.mouse[0] = true; setTimeout(() => { G.input.mouse[0] = false; G.input.mouse[2] = false; }, 120); });
    await p.waitForTimeout(260); await shot('rpg-car-hit');
    await p.waitForTimeout(1600); await shot('rpg-car-after');
    console.log('after', JSON.stringify(await p.evaluate(() => { const v = VG.Game._rpgCar; return { hp: v.health, removed: !!v.removed, rockets: VG.Arsenal.liveRockets() }; })));
    // frag next to the wreck
    await p.evaluate(() => { const G = VG.Game; G.input.pressed.KeyG = true; G.input.down.KeyG = true; setTimeout(() => { G.input.down.KeyG = false; }, 500); });
    await p.waitForTimeout(450); await shot('frag-cook');
    await p.waitForTimeout(3600); await shot('frag-blast');
    // arms counter
    const shop = await p.evaluate(() => {
      const E = VG.Islands.Econ, items = E.CATALOG.arms.items.map(i => i.id + ':' + i.price), pl = VG.Game.player;
      E.add(20000, 'test'); const lmg = E.CATALOG.arms.items.find(i => i.id === 'wpn-lmg');
      const msg = VG.Arsenal.grant(pl, lmg); E.open('arms');
      return { items, msg, prims: pl.prims, saved: localStorage.getItem('fsg.vanguard.arsenal') };
    });
    console.log('shop', JSON.stringify(shop));
    await p.waitForTimeout(800); await shot('armory');
  } catch (e) { console.log('ERROR', e.message); }
  console.log('errors:', errs.length ? [...new Set(errs)].slice(0, 12).join('\n  ') : 'none');
  await b.close(); srv.kill();
})();
