// Islands planes (dev only): node tools/islands-air-shots.js <label> [gfx 0-3] [repo root]
// Prints draw calls / triangles per plane, takes close-up beauty shots of the parked Shalik, jetliner and cargo plane,
// then flies the jetliner and the cargo plane off Runway 09 (W held, released at lift-off) and prints the take-off roll
// against the runway length. Saves tools/shots/<label>-*.png. SHOTS=0 skips the beauty shots, FLY=0 the take-offs.
const { chromium } = require('playwright'); const { spawn } = require('child_process');
const path = require('path'); const label = process.argv[2] || 'air', gfx = +(process.argv[3] || 2), root = path.resolve(process.argv[4] || path.join(__dirname, '..')), out = path.join(__dirname, 'shots') + '/';
(async () => {
  const PORT = 8900 + Math.floor(Math.random() * 90);
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', root], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 800));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  const shot = async (n) => { for (let i = 0; i < 3; i++) { try { await p.screenshot({ path: out + label + '-' + n + '.png', timeout: 120000 }); return; } catch (e) { console.log('shot ' + n + ' failed'); } } };
  await p.addInitScript(([g, wx]) => localStorage.setItem('fsg.vanguard.settings', JSON.stringify({ gfx: g, wx, fov: 70, sens: 1 })), [gfx, process.env.WX || 'golden']);
  await p.goto('http://127.0.0.1:' + PORT + '/games/vanguard/index.html'); await p.waitForTimeout(800);
  await p.evaluate(() => { VG.Game.noLock = true; });
  await p.click('#islandsBtn');
  await p.waitForFunction(() => VG.Game.running && VG.Air && VG.Air.list.length > 3, null, { timeout: 240000 });
  await p.waitForTimeout(4000);
  console.log(await p.evaluate(() => {
    const A = VG.Air, o = [];
    for (const k of ['plane', 'airliner', 'cargo']) {
      const v = A.list.find(q => q.kind === k);
      if (!v) { o.push(k + ': NOT SPAWNED'); continue; }
      let calls = 0, tris = 0;
      v.group.traverse(m => { if (!m.isMesh) return; calls++; tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3 * (m.isInstancedMesh ? m.count : 1); });
      o.push(`${k} at ${v.pos.x.toFixed(0)},${v.pos.z.toFixed(0)}: ${calls} meshes (cabin night-only), ${Math.round(tris)} tris`);
    }
    return o.join('\n');
  }));
  const look = (k, i, ang, dist, h, aimY) => p.evaluate(([k, i, ang, dist, h, aimY]) => {
    const G = VG.Game, v = VG.Air.list.filter(q => q.kind === k)[i];
    G.paused = false;
    const a = v.yaw + ang, ex = v.pos.x - Math.sin(a) * dist, ez = v.pos.z - Math.cos(a) * dist;
    G.player.pos.set(ex, VG.Islands.groundAt(ex, ez) + 0.1, ez);
    return [ex, v.pos.y + h, ez, v.pos.x, v.pos.y + aimY, v.pos.z];
  }, [k, i, ang, dist, h, aimY]);
  const hideUi = (on) => p.evaluate((on) => { const c = VG.Game.renderer.domElement; for (const e of document.body.children) if (!e.contains(c)) e.style.visibility = on ? 'hidden' : ''; VG.Game.vmScene.visible = !on; }, on);
  const frame = async (cam, n) => {
    await p.waitForTimeout(5000);
    await hideUi(true);
    await p.evaluate((c) => { const G = VG.Game; G.paused = true; G.camera.position.set(c[0], c[1], c[2]); G.camera.lookAt(c[3], c[4], c[5]); G.camera.fov = 50; G.camera.updateProjectionMatrix(); }, cam);
    await p.waitForTimeout(1500); await shot(n);
    await hideUi(false);
    await p.evaluate(() => { VG.Game.paused = false; });
  };
  if (process.env.SHOTS !== '0') {
    if (process.env.SMALL !== '0') {
      await frame(await look('plane', 0, -0.75, 11, 2.6, 1.4), 'shalik');
      await frame(await look('plane', 0, 2.2, 10, 3.2, 1.6), 'shalik-rear');
    }
    await frame(await look('airliner', 0, -0.6, 46, 6, 3.5), 'airliner');
    await frame(await look('airliner', 0, -1.5708, 30, 3.5, 3.8), 'airliner-side');
    await frame(await look('airliner', 0, -0.25, 15, 2.2, 2.2), 'airliner-engine');
    await frame(await look('cargo', 0, -0.7, 42, 7, 4), 'cargo');
  }
  if (process.env.FLY !== '0') {
    await p.setViewportSize({ width: 800, height: 450 });
    for (const k of ['airliner', 'cargo']) {
      const start = await p.evaluate((k) => {
        const G = VG.Game, A = VG.Air, I = VG.Islands, rw = I.RUNWAY, v = A.list.find(q => q.kind === k);
        if (G.driving) A.exit(G.driving, true);
        v.pos.x = rw.x0 + 70; v.pos.z = (rw.z0 + rw.z1) / 2; v.pos.y = A.groundTop(v.pos.x, v.pos.z, rw.y + 1, 1); v.yaw = -Math.PI / 2; v.speed = 0; v.thr = 0; v.pitch = 0;
        A.enter(v, G.player); G.input.down.KeyW = true;
        window.__air = { x0: v.pos.x, len: rw.x1 - rw.x0, end: rw.x1, lift: null };
        // SwiftShader draws ~1 frame a second: run the real drive hook SUB times per frame (same dt per step), and
        // note the exact lift-off point (W is released there, as a player would)
        const h = G.driveHook, SUB = 6;
        G.driveHook = (dt, inp, now) => {
          let r = false;
          for (let i = 0; i < SUB && G.driving === v; i++) {
            r = h(dt, inp, now);
            if (!v.onGround && !window.__air.lift) { window.__air.lift = { x: v.pos.x, v: v.speed }; inp.down.KeyW = false; }
          }
          return r;
        };
        return window.__air;
      }, k);
      const poll = async (done, n) => {
        for (let i = 0; i < n; i++) {
          const st = await p.evaluate(() => { const G = VG.Game, v = G.driving; if (!window.__air.lift) G.input.down.KeyW = true; return v ? { k: v.kind, spd: +v.speed.toFixed(1), thr: +v.thr.toFixed(2), x: Math.round(v.pos.x), y: Math.round(v.pos.y), g: v.onGround, fps: Math.round(G.fps), dead: v.health <= 0 } : { none: true, alive: G.player.alive }; });
          if (i % 10 === 0) console.log('  ', JSON.stringify(st));
          if (done(st)) return st;
          await p.waitForTimeout(2000);
        }
        return null;
      };
      await poll(st => st.none || st.dead || st.spd > 45, 200);
      await shot(k + '-roll');
      await poll(st => st.none || st.dead || !st.g || st.x > start.end, 200);
      const lift = await p.evaluate(() => { VG.Game.input.down.KeyW = false; return window.__air.lift; });
      await p.waitForTimeout(12000);
      const after = await p.evaluate(() => { const v = VG.Game.driving; return v ? { y: v.pos.y, crashed: v.health <= 0, gear: v.gear } : null; });
      await shot(k + '-climb');
      console.log(`${k}: take-off roll ${lift ? (lift.x - start.x0).toFixed(0) : '?'} m (runway ${start.len} m, ${(start.end - start.x0).toFixed(0)} m ahead of the start), lift-off ${lift ? (lift.v * 3.6).toFixed(0) : '?'} km/h, then alt ${after ? after.y.toFixed(0) : '?'} m, gear ${after ? after.gear.toFixed(2) : '?'}, crashed ${after ? after.crashed : 'n/a'}`);
    }
  }
  console.log('errors:', errs.filter(e => !/Failed to load resource/.test(e)).slice(0, 8));
  await b.close(); srv.kill();
})();
