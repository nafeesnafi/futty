// Islands boats and ships screenshots (dev only): node tools/islands-boats-shots.js <label> [gfx 0-3] [repo root]
// Views: <label>-ghat (boats moored at a jetty), -launch (driving the river launch), -cargo (the container ship
// under way), -nouka (country boat with its boatman), -traffic (an AI boat), -map (boat icons on the big map).
// Prints per-ship draw calls / triangles, ghat and boat counts, and the frame's renderer stats.
const { chromium } = require('playwright'); const { spawn } = require('child_process');
const path = require('path'); const label = process.argv[2] || 'boats', gfx = +(process.argv[3] || 2), root = path.resolve(process.argv[4] || path.join(__dirname, '..')), out = path.join(__dirname, 'shots') + '/';
(async () => {
  const PORT = 8900 + Math.floor(Math.random() * 90);
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', root], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 800));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errs = [];
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  await p.addInitScript(([g]) => localStorage.setItem('fsg.vanguard.settings', JSON.stringify({ gfx: g, wx: 'noon', fov: 80, sens: 1 })), [gfx]);
  await p.goto('http://127.0.0.1:' + PORT + '/games/vanguard/index.html'); await p.waitForTimeout(800);
  await p.evaluate(() => { VG.Game.noLock = true; if (VG.Perf) VG.Perf.auto = false; });
  await p.click('#islandsBtn');
  await p.waitForFunction(() => VG.Game.running, null, { timeout: 240000 });
  await p.waitForTimeout(6000);
  const info = await p.evaluate(() => {
    const V = VG.Vehicles, o = { ghats: V.liveGhats.length, planned: V.ghats().length, boats: V.list.filter(v => v.spec.boat).length, traffic: V.list.filter(v => v.boatAI).length, seaNodes: V.seaGraph().length, ships: {} };
    for (const k of ['launch', 'container', 'ferry', 'nouka', 'speedboat', 'trawler']) {
      const v = V.list.find(q => q.kind === k); if (!v) { o.ships[k] = 'missing'; continue; }
      let calls = 0, tris = 0; v.group.traverse(m => { if (m.isMesh) { calls++; const g = m.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
      o.ships[k] = { calls, tris: tris | 0, at: [v.pos.x | 0, v.pos.z | 0] };
    }
    return o;
  });
  console.log(JSON.stringify(info));
  const shot = async (n, wait) => { await p.waitForTimeout(wait || 5000); await p.screenshot({ path: out + label + '-' + n + '.png', timeout: 120000 }); };
  const frame = () => p.evaluate(async () => { const r = VG.Game.renderer; r.info.autoReset = false; r.info.reset(); await new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res))); const o = { calls: r.info.render.calls / 2 | 0, tris: r.info.render.triangles / 2 | 0 }; r.info.autoReset = true; return o; });
  // 1. a ghat: stand at the land end of a jetty with a speedboat or trawler, look out along it
  const prompt = await p.evaluate(() => {
    const V = VG.Vehicles, g = V.liveGhats.find(q => q.kind === 'ghat' && q.island === 'village') || V.liveGhats.find(q => q.kind === 'ghat');
    const pl = VG.Game.player; pl.pos.set(g.x0 - g.dx * 6 + g.dz * 5, VG.Islands.groundAt(g.x0 - g.dx * 6, g.z0 - g.dz * 6) + 0.1, g.z0 - g.dz * 6 - g.dx * 5);
    pl.yaw = Math.atan2(-(g.dx), -(g.dz)) - 0.25; pl.pitch = -0.12;
    return g.id;
  });
  await shot('ghat', 8000);
  // walk out on the jetty: the boat prompt shows
  const hint = await p.evaluate(async () => {
    const V = VG.Vehicles, g = V.liveGhats.find(q => q.kind === 'ghat' && q.island === 'village') || V.liveGhats.find(q => q.kind === 'ghat'), pl = VG.Game.player;
    pl.pos.set(g.x0 + g.dx * (g.len - 6), g.y + 0.05, g.z0 + g.dz * (g.len - 6)); pl.yaw = Math.atan2(g.dz, -g.dx); // face the starboard boat
    await new Promise(r => setTimeout(r, 1500));
    return document.getElementById('useHint').textContent + ' | onJetty y=' + pl.pos.y.toFixed(2);
  });
  console.log('ghat', prompt, 'hint:', hint);
  // 2. the launch: board it and steam ahead
  const drive = async (kind, secs, n, steer) => {
    await p.evaluate((k) => { const V = VG.Vehicles, v = V.list.find(q => q.kind === k && !q.boatAI); const pl = VG.Game.player; pl.pos.set(v.pos.x, v.pos.y + 2, v.pos.z); V.enter(v, pl); }, kind);
    await p.keyboard.down('KeyW'); if (steer) await p.keyboard.down(steer);
    await p.waitForTimeout(secs * 1000);
    await p.keyboard.up('KeyW'); if (steer) await p.keyboard.up(steer);
    const st = await p.evaluate(() => { const v = VG.Game.driving; return v ? { kind: v.kind, speed: +v.speed.toFixed(2), afloat: v.afloat, health: v.health, y: +v.pos.y.toFixed(2) } : null; });
    await p.evaluate(() => { const v = VG.Game.driving; v.lookT = 2; VG.Game.player.yaw = v.yaw + 0.6; VG.Game.player.pitch = -0.18; });
    await shot(n, 2500);
    console.log(n, JSON.stringify(st), JSON.stringify(await frame()));
    await p.evaluate(() => { const v = VG.Game.driving; if (v) VG.Vehicles.exit(v, true); });
  };
  await drive('launch', 15, 'launch');
  await drive('container', 15, 'container', 'KeyA');
  await drive('nouka', 8, 'nouka');
  // 3. an AI boat under way, seen from close by
  const ai = await p.evaluate(() => { const v = VG.Vehicles.list.find(q => q.boatAI && !q.boatAI.wait); if (!v) return null; const pl = VG.Game.player; pl.pos.set(v.pos.x + 25, 3, v.pos.z + 25); pl.yaw = Math.atan2(25, 25); pl.pitch = -0.15; pl.vel.set(0, 0, 0); return v.kind; });
  if (ai) { await shot('traffic', 2500); console.log('traffic boat', ai); }
  // 4. the map: zoomed in on the village ghats
  await p.evaluate(() => { const pl = VG.Game.player, I = VG.Islands, v = I.byId.village; pl.pos.set(v.x, I.groundAt(v.x, v.z) + 0.1, v.z); });
  await p.waitForTimeout(1000);
  await p.evaluate(() => VG.Islands.Map.open());
  await p.waitForTimeout(600);
  await p.evaluate(() => { const b = [...document.querySelectorAll('button, [data-a]')].find(e => e.dataset && e.dataset.a === 'me'); if (b) b.click(); });
  await shot('map', 1500);
  console.log('errors:', errs.slice(0, 8));
  await b.close(); srv.kill();
})();
