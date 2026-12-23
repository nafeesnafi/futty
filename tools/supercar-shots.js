// Islands supercars (dev only): node tools/supercar-shots.js <label> [gfx 0-3] [repo root]
// Spawns each supercar next to the player for a close-up, opens the Padma's doors, then drives it.
// Saves tools/shots/<label>-<kind>.png, -doors.png, -drive.png and prints draw calls / triangles per car.
const { chromium } = require('playwright'); const { spawn } = require('child_process');
const path = require('path'); const label = process.argv[2] || 'sc', gfx = +(process.argv[3] || 2), root = path.resolve(process.argv[4] || path.join(__dirname, '..')), out = path.join(__dirname, 'shots') + '/';
(async () => {
  const PORT = 8900 + Math.floor(Math.random() * 90);
  const srv = spawn('python3', ['-m','http.server',String(PORT),'--bind','127.0.0.1','--directory',root], {stdio:'ignore'});
  await new Promise(r=>setTimeout(r,800));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const shot = async (n) => { for (let i = 0; i < 3; i++) { try { await p.screenshot({ path: out + label + '-' + n + '.png', timeout: 120000 }); return; } catch (e) { console.log('shot ' + n + ' failed: ' + e.message.split('\n')[0]); await p.waitForTimeout(3000); } } };
  await p.addInitScript(g => localStorage.setItem('fsg.vanguard.settings', JSON.stringify({ gfx: g, wx: 'golden', fov: 70, sens: 1 })), gfx);
  await p.goto('http://127.0.0.1:' + PORT + '/games/vanguard/index.html'); await p.waitForTimeout(800);
  await p.evaluate(() => { VG.Game.noLock = true; });
  await p.click('#islandsBtn');
  await p.waitForFunction(() => VG.Game.running, null, { timeout: 180000 });
  await p.waitForTimeout(6000);
  await shot('start');
  // budgets (both presets, from the design functions)
  console.log(await p.evaluate(() => {
    const V = VG.Vehicles, o = [];
    for (const k of V.supercarKinds) for (const g of [0, 2]) {
      const d = V._sc.design(k, 0, g), c = V._sc.cfg[k], w = V._sc.wheel(c.wheel.r, c.wheel.wd, c.wheel.style, g);
      const t = (geo) => (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
      o.push(`${k} gfx${g}: ${Math.round(t(d.body) + t(d.glass) + t(d.lights) + t(d.decal) + 4 * (t(w.tyre) + t(w.rim)))} tris`);
    }
    return o.join('\n');
  }));
  const kinds = (process.env.KINDS || 'hypercar,racecar,offroader,luxsuv').split(',');
  // find a clear patch near the spawn, park the car, stand the player at a 3/4 front view
  const show = async (kind, ang, dist, h) => p.evaluate(([kind, ang, dist, h]) => {
    const V = VG.Vehicles, G = VG.Game, pl = G.player, I = VG.Islands;
    for (const v of V.list.slice()) if (v.showcase) V.remove(v);
    const x0 = pl.pos.x, z0 = pl.pos.z;
    const v = V.spawnNear(kind, x0 + 2, z0 - 9, 0.6);
    if (!v) return 'no spot';
    v.showcase = true;
    // calls / tris as drawn
    let calls = 0, tris = 0;
    v.group.traverse(m => { if (m.isMesh && m.visible) { calls++; tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3 * (m.isInstancedMesh ? m.count : 1); } });
    const a = v.yaw + ang, cx = v.pos.x - Math.sin(a) * dist, cz = v.pos.z - Math.cos(a) * dist;
    pl.pos.x = cx; pl.pos.z = cz; pl.pos.y = I.groundAt(cx, cz, v.pos.y + 2) + 0.05;
    pl.yaw = Math.atan2(cx - v.pos.x, cz - v.pos.z); pl.pitch = h;
    if (v.fx && v.fx.rider) { v.lifeAI = v.lifeAI || { show: true }; v.spin = 0.4; VG.Vehicles.setDoors(v, false); }
    window.__v = v; G.vmRoot.scale.set(1e-4, 1e-4, 1e-4); const hud = document.getElementById('hud'); if (hud) hud.style.opacity = 0;
    return kind + ': ' + calls + ' draw calls, ' + Math.round(tris) + ' tris';
  }, [kind, ang, dist, h]);
  for (const k of kinds) {
    const small = /rickshaw|cng|van|bicycle/.test(k);
    console.log(await show(k, small ? -1.05 : -0.75, small ? 4.2 : 6.2, small ? -0.12 : -0.2));
    await p.waitForTimeout(3500);
    await shot(k); console.log('errors so far:', errs.slice(0, 3));
  }
  if (process.env.NODRIVE) { console.log('errors:', errs.slice(0, 5)); await b.close(); srv.kill(); return; }
  // Padma: doors up, rear 3/4
  console.log(await show('hypercar', -2.3, 6, -0.22));
  await p.evaluate(() => VG.Vehicles.setDoors(window.__v, true, 1e9));
  await p.waitForTimeout(4000);
  await shot('doors');
  // drive it
  await p.evaluate(() => { const v = window.__v; VG.Vehicles.setDoors(v, false); v.enter(VG.Game.player); });
  await p.waitForTimeout(1500);
  await p.evaluate(() => { const v = window.__v; v.vx = -Math.sin(v.yaw) * 70; v.vz = -Math.cos(v.yaw) * 70; v.speed = 70; });
  await p.keyboard.down('KeyW'); await p.waitForTimeout(2500);
  await shot('drive');
  console.log(await p.evaluate(() => 'speed ' + Math.round(window.__v.speed * 3.6) + ' km/h, wing ' + (window.__v.wingT || 0).toFixed(2)));
  await p.keyboard.up('KeyW');
  console.log('errors:', errs.slice(0, 5));
  await b.close(); srv.kill();
})();
