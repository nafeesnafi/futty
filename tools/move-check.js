// Movement check for Gorilla Bahini (dev only): vault, mantle, walls, lean, tactical sprint, key binds.
// Usage: node tools/move-check.js [gfx 0-3] [repo root]
// Starts a Compound match in headless Chromium, teleports the player to known cover, drives G.input and
// G._sim, prints PASS/FAIL per check and saves tools/shots/move-*.png (mid-vault, mid-mantle, mid-lean).
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const gfx = process.argv[2] || '1';
const root = path.resolve(process.argv[3] || path.join(__dirname, '..'));
const outDir = path.join(__dirname, 'shots');
fs.mkdirSync(outDir, { recursive: true });

(async () => {
  const PORT = await new Promise(r => { const s = require('net').createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', root], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 800));
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [];
  let fails = 0;
  const check = (name, ok, info) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? '  ' + info : ''}`); };
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push('error: ' + m.text().slice(0, 300)); });
    await page.addInitScript((g) => {
      localStorage.setItem('fsg.vanguard.settings', JSON.stringify({ mode: 'ffa', bots: 2, diff: 0, sens: 1, fov: 80, gfx: +g, wx: 'noon' }));
      // a save from the previous build: examine on E, FPS counter on F, reload moved to Q by the user
      localStorage.setItem('fsg.vanguard.keys', JSON.stringify({ forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', sprint: 'ShiftLeft', crouch: 'KeyC',
        crouchHold: 'ControlLeft', jump: 'Space', fire: 'Mouse0', ads: 'Mouse2', reload: 'KeyQ', w1: 'Digit1', w2: 'Digit2', w3: 'Digit3', uav: 'Digit4',
        air: 'Digit5', board: 'Tab', fps: 'KeyF', talk: 'KeyV', light: 'KeyL', nv: 'KeyN', use: 'KeyE' }));
    }, gfx);
    await page.goto(`http://localhost:${PORT}/games/vanguard/index.html`);
    await page.waitForTimeout(500);
    const binds = await page.evaluate(() => Object.assign({}, VG.Game.binds));
    check('binds migrated (reload stays Q, leanL spare, leanR E, use F, fps `)',
      binds.reload === 'KeyQ' && binds.leanL === 'KeyZ' && binds.leanR === 'KeyE' && binds.use === 'KeyF' && binds.fps === 'Backquote', JSON.stringify({ reload: binds.reload, leanL: binds.leanL, leanR: binds.leanR, use: binds.use, fps: binds.fps }));
    const help = await page.evaluate(() => document.getElementById('helpRows').textContent);
    check('help rows list lean and tactical sprint', /Lean left \/ right/.test(help) && /Tactical sprint/.test(help));

    await page.evaluate(() => { VG.Game.noLock = true; });
    await page.click('#playBtn');
    await page.waitForFunction(() => VG.Game.running === true, null, { timeout: 60000 });
    await page.waitForTimeout(3000);
    // keyboard path: physical E -> lean right, physical F -> examine (internal KeyE), backquote -> FPS counter
    await page.evaluate(() => { VG.Game.paused = false; });
    await page.keyboard.down('KeyE');
    const keyState = await page.evaluate(() => ({ leanR: !!VG.Game.input.down.LeanR, use: !!VG.Game.input.down.KeyE }));
    await page.keyboard.up('KeyE');
    await page.keyboard.down('KeyF');
    const keyState2 = await page.evaluate(() => ({ use: !!VG.Game.input.down.KeyE, fpsKey: !!VG.Game.input.down.KeyF }));
    await page.keyboard.up('KeyF');
    const fps0 = await page.evaluate(() => VG.Game.showFps);
    await page.keyboard.press('Backquote');
    const fps1 = await page.evaluate(() => VG.Game.showFps);
    check('E leans, F examines, ` toggles FPS', keyState.leanR && !keyState.use && keyState2.use && !keyState2.fpsKey && fps0 !== fps1, JSON.stringify([keyState, keyState2, fps0, fps1]));
    await page.evaluate(() => { const G = VG.Game; G.paused = true; G.showFps = false; G.input.down = {}; G.input.pressed = {}; });

    // helper inside the page: teleport, then simulate with the given keys
    await page.evaluate(() => {
      const G = VG.Game;
      G.freezeAI = true;
      window.__mv = {
        place(x, y, z, yaw) {
          const p = G.player; p.alive = true; p.health = 100; p.trav = null; p.crouch = false; p.sliding = false; p.lean = 0;
          p.pos.set(x, y, z); p.vel.set(0, 0, 0); p.yaw = yaw; p.pitch = -0.05; p.onGround = true; p.groundY = y; p.height = 1.8; p.jumpCd = 0;
          p.tac = VG.Move.tacNew();
          G.input.down = {}; G.input.pressed = {}; G.input.mouse = [false, false, false];
        },
        sim(secs, down, pressed) {
          G.paused = false;
          G.input.down = Object.assign({}, down || {});
          if (pressed) G.input.pressed = Object.assign({}, pressed);
          G._sim(secs);
          G.paused = true;
          const p = G.player;
          return { x: p.pos.x, y: p.pos.y, z: p.pos.z, trav: p.trav && p.trav.kind, travK: p.trav ? p.trav.t / p.trav.dur : -1, lean: p.lean, onGround: p.onGround,
            cam: [G.camera.position.x, G.camera.position.y, G.camera.position.z], roll: G.camera.rotation.z, tac: p.tac.on, sprint: p.sprint,
            hs: Math.hypot(p.vel.x, p.vel.z), fov: p.fovCur, crouch: p.crouch };
        },
        until(cond, max) { // step 1/60 until cond(player) or max seconds
          G.paused = false;
          for (let i = 0; i < max * 60; i++) { G._sim(1 / 60); if (cond(G.player)) break; }
          G.paused = true;
          return this.sim(0, G.input.down);
        },
        fits() { const p = G.player; return VG.Phys.fits(p.pos.x, p.pos.y, p.pos.z, p.radius, p.height); },
      };
    });
    const shot = async (name) => {
      await page.evaluate(() => { document.getElementById('hud').classList.remove('hidden'); });
      await page.waitForTimeout(1200);
      await page.screenshot({ path: path.join(outDir, `move-${name}.png`), timeout: 120000 });
      console.log('saved', `move-${name}.png`);
    };
    const W = { KeyW: true };

    // 1. vault: jersey barrier at x = -18 (along Z), run at it from +X facing -X
    await page.evaluate(() => { __mv.place(-16.2, 0, -4, Math.PI / 2); __mv.sim(0.6, { KeyW: true }); });
    let r = await page.evaluate(() => __mv.sim(1 / 60, { KeyW: true }, { Space: true }));
    check('vault starts at the barrier', r.trav === 'vault', JSON.stringify(r));
    r = await page.evaluate(() => __mv.until(p => p.trav && p.trav.t / p.trav.dur > 0.5, 1));
    await shot('vault-mid');
    r = await page.evaluate(() => __mv.until(p => !p.trav, 2));
    r = await page.evaluate(() => __mv.sim(0.15, { KeyW: true }));
    const fitV = await page.evaluate(() => __mv.fits());
    check('vault lands beyond, on the ground, keeps speed', r.x < -18.6 && Math.abs(r.y) < 0.05 && r.hs > 3 && fitV, JSON.stringify(r));

    // 2. mantle: container at x -5.22..-2.78, z -6..6, 2.6 m (z = 4: no stacked box on top); standing still
    await page.evaluate(() => { __mv.place(-2.42, 0, 4, Math.PI / 2); __mv.sim(0.1, {}); });
    r = await page.evaluate(() => __mv.sim(1 / 60, {}, { Space: true }));
    check('mantle starts at the container', r.trav === 'mantle', JSON.stringify(r));
    r = await page.evaluate(() => __mv.until(p => p.trav && p.trav.t / p.trav.dur > 0.55, 1));
    await shot('mantle-mid');
    r = await page.evaluate(() => __mv.until(p => !p.trav, 2));
    r = await page.evaluate(() => __mv.sim(0.4, {}));
    const fitM = await page.evaluate(() => __mv.fits());
    check('mantle ends on top of the container (y 2.6), not inside it', Math.abs(r.y - 2.6) < 0.02 && r.x < -2.9 && fitM && r.onGround, JSON.stringify(r));

    // 2b. crate 1.2 m (crate at 16, 6): running -> vault over it; mid-air grab of the container from a jump
    await page.evaluate(() => { __mv.place(-1.98, 0, 3.5, Math.PI / 2); __mv.sim(0.05, {}); });
    r = await page.evaluate(() => { __mv.sim(1 / 60, {}, { Space: true }); return __mv.sim(0.05, { Space: true }); });
    check('jump at a container from 0.8 m away climbs it (forward not held)', r.trav === 'mantle' || r.y > 2.5, JSON.stringify(r));
    await page.evaluate(() => __mv.until(p => !p.trav, 2));

    // 3. walls: building block x 20..24 (7 m) and the perimeter (6 m): a jump, no climb
    await page.evaluate(() => { __mv.place(19.6, 0, -10, -Math.PI / 2); __mv.sim(0.1, { KeyW: true }); });
    r = await page.evaluate(() => { const a = __mv.sim(1 / 60, { KeyW: true }, { Space: true }); let maxY = 0; for (let i = 0; i < 90; i++) { const s = __mv.sim(1 / 60, { KeyW: true, Space: true }); maxY = Math.max(maxY, s.y); if (s.trav) a.trav = s.trav; } a.maxY = maxY; return Object.assign(a, { end: __mv.sim(0.1, {}) }); });
    check('building (7 m) cannot be climbed', !r.trav && r.maxY < 1.5 && Math.abs(r.end.y) < 0.01 && r.end.x < 20, JSON.stringify({ trav: r.trav, maxY: r.maxY, end: [r.end.x, r.end.y] }));
    const wall = await page.evaluate(() => { const b = VG.Phys.boxes.find(b => b.y1 === 6 && b.x1 - b.x0 <= 1.01 && b.x0 < 0); return b && [b.x1, (b.z0 + b.z1) / 2 + 3]; });
    await page.evaluate((w) => { __mv.place(w[0] + 0.4, 0, w[1], Math.PI / 2); __mv.sim(0.1, { KeyW: true }); }, wall);
    r = await page.evaluate(() => { const a = __mv.sim(1 / 60, { KeyW: true }, { Space: true }); let maxY = 0; for (let i = 0; i < 90; i++) { const s = __mv.sim(1 / 60, { KeyW: true, Space: true }); maxY = Math.max(maxY, s.y); if (s.trav) a.trav = s.trav; } a.maxY = maxY; return a; });
    check('perimeter wall (6 m) cannot be climbed', !r.trav && r.maxY < 1.5, JSON.stringify({ trav: r.trav, maxY: r.maxY, wall }));
    // stacked container (5.2 m) from the top of the lower one: refused by the ledge cap
    await page.evaluate(() => { __mv.place(-4.3, 2.6, 2.0, 0); __mv.sim(0.1, {}); });
    r = await page.evaluate(() => { __mv.sim(1 / 60, {}, { Space: true }); return __mv.sim(0.05, { Space: true }); });
    check('stacked container top (5.2 m) is out of bounds for climbing', r.trav === null || r.trav === undefined, JSON.stringify(r));

    // 4. lean: open ground, hold E (LeanR); then right side against the container wall
    await page.evaluate(() => { __mv.place(0, 0, 14, 0); __mv.sim(0.1, {}); });
    r = await page.evaluate(() => __mv.sim(0.6, { LeanR: true }));
    const dxR = r.cam[0] - r.x;
    check('lean right moves the camera ~0.35 m right and rolls ~10 deg', r.lean > 0.95 && dxR > 0.3 && dxR < 0.4 && r.roll < -0.15, JSON.stringify({ lean: r.lean, dx: dxR, roll: r.roll }));
    r = await page.evaluate(() => __mv.sim(0.6, { LeanL: true }));
    check('lean left', r.lean < -0.95 && r.cam[0] - r.x < -0.3, JSON.stringify({ lean: r.lean, dx: r.cam[0] - r.x }));
    r = await page.evaluate(() => { VG.Game.input.mouse[2] = true; const s = __mv.sim(0.6, { LeanR: true }); VG.Game.input.mouse = [false, false, false]; return Object.assign(s, { ads: VG.Game.player.ads }); });
    check('lean works while aiming', r.lean > 0.95, JSON.stringify({ lean: r.lean }));
    r = await page.evaluate(() => __mv.sim(0.6, { LeanR: true, KeyW: true, ShiftLeft: true }));
    check('no lean while sprinting', Math.abs(r.lean) < 0.05 && r.sprint, JSON.stringify({ lean: r.lean, sprint: r.sprint }));
    // container (-4, 0) x -5.22..-2.78: stand at x -2.42 facing +Z (yaw PI): right = -X, into the container
    await page.evaluate(() => { __mv.place(-2.42, 0, 3, Math.PI); __mv.sim(0.1, {}); });
    r = await page.evaluate(() => __mv.sim(0.6, { LeanR: true }));
    check('lean is blocked by a wall', Math.abs(r.lean) < 0.25, JSON.stringify({ lean: r.lean }));
    // peek around the container corner (north end z = 6) for the screenshot
    await page.evaluate(() => { __mv.place(-2.2, 0, 6.6, Math.PI); __mv.sim(0.1, {}); });
    r = await page.evaluate(() => __mv.sim(0.5, { LeanL: true }));
    await shot('lean-mid');
    // lean reaches the hitbox: a ray through the leaned head hits it
    const hb = await page.evaluate(() => {
      const p = VG.Game.player, c = VG.Game.camera.position;
      const z = VG.Phys.rayActor(c.x, c.y + 0.0, c.z - 10, 0, 0, 1, p, 30);
      const z0 = VG.Phys.rayActor(p.pos.x, c.y, c.z - 10, 0, 0, 1, Object.assign({}, p, { lean: 0, pos: p.pos, height: p.height, yaw: p.yaw }), 30);
      return { leaned: z && z.zone, upright: z0 && z0.zone };
    });
    check('hitbox follows the lean', hb.leaned === 'head', JSON.stringify(hb));

    // 5. tactical sprint: double-tap shift while running; ends on fire
    await page.evaluate(() => { __mv.place(0, 0, 14, 0); __mv.sim(0.1, {}); });
    r = await page.evaluate(() => {
      __mv.sim(1 / 60, { KeyW: true, ShiftLeft: true }, { ShiftLeft: true });
      __mv.sim(0.08, { KeyW: true, ShiftLeft: true });
      __mv.sim(0.05, { KeyW: true });
      __mv.sim(1 / 60, { KeyW: true, ShiftLeft: true }, { ShiftLeft: true });
      return __mv.sim(0.8, { KeyW: true, ShiftLeft: true });
    });
    check('double-tap starts tactical sprint (+25% speed, wider FOV)', r.tac && r.hs > 8.3 && r.hs < 9.2 && r.fov > 92, JSON.stringify({ tac: r.tac, hs: r.hs, fov: r.fov }));
    r = await page.evaluate(() => { VG.Game.input.mouse[0] = true; const s = __mv.sim(0.1, { KeyW: true, ShiftLeft: true }); VG.Game.input.mouse = [false, false, false]; return s; });
    check('firing ends it', !r.tac, JSON.stringify({ tac: r.tac }));
    await page.evaluate(() => { __mv.place(0, 0, 14, 0); __mv.sim(0.1, {}); });
    r = await page.evaluate(() => {
      __mv.sim(1 / 60, { KeyW: true, ShiftLeft: true }, { ShiftLeft: true });
      __mv.sim(0.08, { KeyW: true, ShiftLeft: true }); __mv.sim(0.05, { KeyW: true });
      __mv.sim(1 / 60, { KeyW: true, ShiftLeft: true }, { ShiftLeft: true });
      const a = __mv.sim(2.0, { KeyW: true, ShiftLeft: true });
      const b = __mv.sim(1.3, { KeyW: true, ShiftLeft: true });
      return { a: a.tac, b: b.tac, hs: b.hs };
    });
    check('tactical sprint runs out after ~3 s', r.a && !r.b && r.hs < 7.3, JSON.stringify(r));
    await page.evaluate(() => { __mv.place(0, 0, 14, 0); __mv.sim(0.1, {}); });
    r = await page.evaluate(() => {
      __mv.sim(1 / 60, { KeyW: true, ShiftLeft: true }, { ShiftLeft: true });
      __mv.sim(0.08, { KeyW: true, ShiftLeft: true }); __mv.sim(0.05, { KeyW: true });
      __mv.sim(1 / 60, { KeyW: true, ShiftLeft: true }, { ShiftLeft: true });
      return __mv.sim(0.4, { KeyW: true, ShiftLeft: true });
    });
    await shot('tac-sprint');

    await page.close();
  } catch (e) {
    fails++;
    console.log('ERROR', e.stack || e.message);
  }
  const uniq = [...new Set(errors)].filter(e => !/favicon/.test(e));
  console.log('page errors:', uniq.length ? '\n  ' + uniq.slice(0, 15).join('\n  ') : 'none');
  console.log(fails ? `${fails} check(s) failed` : 'all checks passed');
  await browser.close();
  srv.kill();
  process.exit(fails ? 1 : 0);
})();
