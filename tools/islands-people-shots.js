// Islands people (dev only): node tools/islands-people-shots.js <label> [gfx 0-3] [repo root]
// One run: draw calls with pedestrians on / off, a street crowd, a line-up of 8 people (+ two close-ups) and a
// fleeing crowd. Saves tools/shots/<label>-*.png. WX=noon by default.
const { chromium } = require('playwright'); const { spawn } = require('child_process');
const path = require('path'); const label = process.argv[2] || 'people', gfx = +(process.argv[3] || 2), root = path.resolve(process.argv[4] || path.join(__dirname, '..')), out = path.join(__dirname, 'shots') + '/';
(async () => {
  const PORT = 8900 + Math.floor(Math.random() * 90);
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', root], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 800));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' || /shader|WebGL/i.test(m.text())) errs.push(m.text().slice(0, 400)); });
  const shot = async (n) => { for (let i = 0; i < 3; i++) { try { await p.screenshot({ path: out + label + '-' + n + '.png', timeout: 120000 }); return; } catch (e) { console.log('shot ' + n + ' failed'); } } };
  await p.addInitScript(([g, wx]) => localStorage.setItem('fsg.vanguard.settings', JSON.stringify({ gfx: g, wx, fov: 70, sens: 1 })), [gfx, process.env.WX || 'noon']);
  await p.goto('http://127.0.0.1:' + PORT + '/games/vanguard/index.html'); await p.waitForTimeout(800);
  await p.evaluate(() => { VG.Game.noLock = true; if (VG.Perf) VG.Perf.auto = false; });
  await p.click('#islandsBtn');
  await p.waitForFunction(() => VG.Game.running && VG.Life && VG.Life._s && VG.Life._s(), null, { timeout: 240000 });
  // a long city street: stand on its sidewalk and fill it with people
  const st = await p.evaluate(() => {
    const S = VG.Life._s(), G = VG.Game, I = VG.Islands;
    const lanes = S.net.filter(l => l.island === 'city' && l.kind !== 'bridge' && l.len > 120).sort((a, b) => b.len - a.len);
    const ln = lanes[Math.min(2, lanes.length - 1)], s = ln.len / 2;
    const q = VG.Life.pointAt(ln, s), off = ln.width / 2 + 1.75;
    const x = q[0] + q[3] * off, z = q[1] - q[2] * off;
    G.player.pos.set(x, I.groundAt(x, z) + 0.1, z);
    S.caps = Object.assign({}, S.caps, { peds: Math.max(S.caps.peds, 40) });
    G.player.yaw = Math.atan2(-q[2], -q[3]); if (G.camera) { G.camera.position.set(x - q[2] * 6, G.player.pos.y + 2, z - q[3] * 6); G.camera.lookAt(x + q[2] * 20, G.player.pos.y + 1, z + q[3] * 20); }
    VG.Life.refill(32);
    window.__st = { x, z, tx: q[2], tz: q[3], lane: ln.kind };
    return window.__st;
  });
  console.log('street', JSON.stringify(st));
  await p.waitForTimeout(9000);
  await p.evaluate(() => VG.Life.sim(2));
  await p.waitForTimeout(3000);
  const hideUi = (on) => p.evaluate((on) => { const c = VG.Game.renderer.domElement; for (const e of document.body.children) if (!e.contains(c)) e.style.visibility = on ? 'hidden' : ''; VG.Game.vmScene.visible = !on; }, on);
  // draw calls of one whole frame (post passes included), pedestrians shown / hidden
  const calls = async () => p.evaluate(async () => {
    const r = VG.Game.renderer;
    r.info.autoReset = false; r.info.reset();
    await new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)));
    const o = { calls: r.info.render.calls / 2 | 0, tris: r.info.render.triangles / 2 | 0 };
    r.info.autoReset = true; return o;
  });
  const showPeds = (on) => p.evaluate((on) => { VG.Game.scene.traverse(o => { if (o.name === 'vgPerson' || o.name === 'isLifePed' || o.name === 'isLifePedFar') o.visible = on && (o.name === 'vgPerson' || o.count > 0); }); }, on);
  const cam = (c) => p.evaluate((c) => { const G = VG.Game; G.paused = true; G.camera.position.set(c[0], c[1], c[2]); G.camera.lookAt(c[3], c[4], c[5]); G.camera.fov = c[6] || 55; G.camera.updateProjectionMatrix(); }, c);
  await hideUi(true);
  const along = await p.evaluate(() => { const s = window.__st, I = VG.Islands, y = I.groundAt(s.x, s.z); return [s.x - s.tx * 7, y + 2.1, s.z - s.tz * 7, s.x + s.tx * 20, y + 1.1, s.z + s.tz * 20, 60]; });
  await cam(along); await p.waitForTimeout(2500);
  const on = await calls(); const ped = await p.evaluate(() => Object.assign(VG.Life.state(), VG.Life._s().people ? VG.Life._s().people.stats() : {}));
  await showPeds(false); await p.waitForTimeout(600); const off = await calls(); await showPeds(true);
  console.log('gfx', gfx, 'peds', JSON.stringify({ peds: ped.peds, drawn: ped.pedsDrawn, near: ped.near, mid: ped.mid, far: ped.far }), 'calls on', on.calls, 'off', off.calls, '=> +' + (on.calls - off.calls), 'tris +' + (on.tris - off.tris));
  if (process.env.SHOTS === '0') { console.log(errs.length ? 'ERRORS:\n' + errs.slice(0, 12).join('\n') : 'no errors'); await b.close(); srv.kill(); return; }
  await p.waitForTimeout(1500); await shot('crowd');
  // line-up of 8 different people across the sidewalk
  const lu = await p.evaluate(() => {
    const s = window.__st, I = VG.Islands, G = VG.Game, P = VG.People;
    const kinds = ['lungi', 'saree', 'office', 'burqa', 'rickshaw', 'salwar', 'elder', 'vendor', 'hijab', 'schoolgirl', 'panjabi', 'schoolboy'];
    const states = ['idle', 'walk', 'talk', 'idle', 'walk', 'talk', 'walk', 'idle', 'talk', 'walk', 'idle', 'walk'];
    window.__lu = [];
    const ox = s.x + s.tx * 30, oz = s.z + s.tz * 30, sx = -s.tz, sz = s.tx; // across = sideways
    for (let i = 0; i < 8; i++) {
      const per = P.create(kinds[i], 101 + i * 37, G.settings.gfx);
      const x = ox + s.tx * (i - 3.5) * 1.05, z = oz + s.tz * (i - 3.5) * 1.05;
      per.object3D.position.set(x, I.groundAt(x, z), z);
      per.object3D.rotation.y = Math.atan2(-sx, -sz) + (i % 3 - 1) * 0.35; // face the camera (+side; models face -z)
      per.animate(0.4 + i * 0.13, states[i] === 'walk' ? 1.3 : 0, states[i]);
      G.scene.add(per.object3D); window.__lu.push(per);
    }
    VG.Life._s().people.mid.im.visible = false; VG.Life._s().people.far.im.visible = false;
    for (const per of VG.Life._s().people.near.values()) per.object3D.visible = false;
    const y = I.groundAt(ox, oz);
    const c = (d, k0, k1) => { const mx = ox + s.tx * (k0 + k1) / 2 * 1.05, mz = oz + s.tz * (k0 + k1) / 2 * 1.05; return [mx + sx * d, y + 1.35, mz + sz * d, mx, y + 1.0, mz]; };
    return { all: c(6.4, -3.5, 3.5), a: c(3.0, -3.5, -0.5), b: c(3.0, 0.5, 3.5) };
  });
  for (const [n, c] of [['lineup', lu.all], ['close-a', lu.a], ['close-b', lu.b]]) { await cam(c.concat([n === 'lineup' ? 62 : 50])); await p.waitForTimeout(2500); await shot(n); }
  // a fleeing crowd: everyone runs from a point behind the camera, half with hands over their heads
  await p.evaluate(() => {
    for (const per of window.__lu) per.dispose();
    const S = VG.Life._s(), s = window.__st;
    for (const per of S.people.near.values()) per.object3D.visible = true;
    S.people.mid.im.visible = true; S.people.far.im.visible = true;
    S.peds.forEach((pd, i) => { if (pd.mode === 'dead') return; pd.mode = 'flee'; pd.t = i % 2 ? 8 : 3.5; pd.fleeX = s.x - s.tx * 12; pd.fleeZ = s.z - s.tz * 12; pd.spd = 5; pd.jit = (i % 5 - 2) * 0.15; });
    VG.Game.paused = false;
    VG.Life.sim(0.7);
  });
  await p.waitForTimeout(1500);
  await cam(along); await p.waitForTimeout(2500); await shot('flee');
  // a ragdoll from a pedestrian's own clothed model
  console.log('ragdoll', await p.evaluate(() => {
    const S = VG.Life._s(), pd = S.peds.find(q => q.mode !== 'dead' && !q._pl.kid);
    const a = S.people.ragActor(pd), r = VG.IslandPhys.ragdoll(a, { x: 3, y: 1, z: 0 });
    return JSON.stringify({ kind: pd._pl.kind, vis: r && r.vis && r.vis.kind });
  }));
  console.log(errs.length ? 'ERRORS:\n' + errs.slice(0, 12).join('\n') : 'no errors');
  await b.close(); srv.kill();
})().catch(e => { console.error(e); process.exit(1); });
