// Islands space flight (dev only): node tools/islands-space-shots.js <label> [gfx 0-3] [out dir]
// Boards the AERD Padma-1 through VG.Space and flies a whole mission, fast-forwarding the flight model between shots
// (the autopilot flies; the frames in between run the real game loop, staging debris, effects and the scene swap).
// Shots: pad, liftoff, booster separation, 30 km sky, orbit with the planet and the station, re-entry, parachutes,
// splashdown. Prints timings, errors and the frame rate on the ground and in space.
const { chromium } = require('playwright'); const { spawn } = require('child_process');
const path = require('path');
const label = process.argv[2] || 'space', gfx = +(process.argv[3] || 1), out = path.resolve(process.argv[4] || path.join(__dirname, 'shots')) + '/';
const root = path.resolve(__dirname, '../../..');
(async () => {
  let b = null, srv = null; const errs = [];
  try {
  require('fs').mkdirSync(out, { recursive: true });
  const PORT = 8900 + Math.floor(Math.random() * 90);
  srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', root], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 2000));
  b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  const t0 = Date.now(), log = (s) => console.log(((Date.now() - t0) / 1000).toFixed(0) + 's ' + s);
  const shot = async (n) => { for (let i = 0; i < 3; i++) { try { await p.screenshot({ path: out + label + '-' + n + '.png', timeout: 120000 }); log('shot ' + n); return; } catch (e) { log('shot ' + n + ' failed'); } } };
  await p.addInitScript(([g, wx]) => localStorage.setItem('fsg.vanguard.settings', JSON.stringify({ gfx: g, wx, fov: 70, sens: 1 })), [gfx, process.env.WX || 'golden']);
  await p.goto('http://127.0.0.1:' + PORT + '/games/vanguard/index.html'); await p.waitForTimeout(800);
  await p.evaluate(() => { VG.Game.noLock = true; });
  await p.click('#islandsBtn');
  await p.waitForFunction(() => VG.Game.running && VG.Space && VG.Space.state().pad && VG.Space._s.craft, null, { timeout: 240000 });
  await p.waitForTimeout(3000);
  // helpers in the page
  await p.evaluate(() => {
    window.ff = (cond, max, warp) => { // run the flight model ahead (the game loop handles the events on its next frame)
      const S = VG.Space._s, f = S.flight;
      for (let i = 0; i < (max || 1e5); i++) {
        f.warp = warp ? warp(f) : (f.alt > 70e3 && !(f.thr > 0) ? 25 : 4);
        if (f.phase === 'orbit' && !S.st) S.st = VG.Space.station(Math.max(VG.Space.PL.R + 100e3, Math.hypot(f.x, f.y)), Math.atan2(f.x, f.y) + 7000 / Math.hypot(f.x, f.y));
        VG.Space.step(f, {}, 1 / 60, S.st);
        if (cond(f)) return i;
      }
      return -1;
    };
    window.st = () => { const s = VG.Space.state(); const f = s.flight; return f ? `${f.phase} alt ${(f.alt / 1000).toFixed(1)} km v ${f.speed.toFixed(0)} apo ${(f.apo / 1000).toFixed(0)} peri ${(f.peri / 1000).toFixed(0)} stage ${f.stage} mode ${f.mode} heat ${f.heat.toFixed(2)} chute ${f.chute} space ${s.inSpace} stn ${s.station | 0} fps ${VG.Game.fps.toFixed(1)}` : 'no flight'; };
  });
  const fps = async (n) => { await p.evaluate(() => { VG.Game.fps = 0; }); await p.waitForTimeout(6000); log(n + ' fps ' + (await p.evaluate(() => VG.Game.fps)).toFixed(1)); };
  // 1. on the pad (walk the player to the tower, look up at the rocket)
  await p.evaluate(() => {
    const s = VG.Space.state().pad, G = VG.Game;
    G.player.pos.set(s.x + 4, s.y + 0.1, s.z + 6); G.paused = false;
  });
  await p.waitForTimeout(4000);
  await p.evaluate(() => { VG.Game.paused = false; VG.Space.board(); });
  for (let i = 0; i < 4; i++) { await p.waitForTimeout(700); log('probe ' + await p.evaluate(() => { const G = VG.Game, f = VG.Space.flight; return 'paused ' + G.paused + ' running ' + G.running + ' driving ' + (G.driving === VG.Space._s.craft) + ' hook ' + (G.driveHook && G.driveHook.name) + ' t ' + (f && f.t.toFixed(2)) + ' phase ' + (f && f.phase) + ' alive ' + G.player.alive + ' ts ' + G.timeScale; })); }
  log(await p.evaluate(() => st()));
  if (errs.filter(e => !/404|Pointer Lock/.test(e)).length) throw new Error('errors after boarding');
  await p.waitForTimeout(3000); await shot('pad');
  // 2. liftoff
  await p.evaluate(() => { VG.Space.flight.t = 9.9; });
  await p.waitForFunction(() => VG.Space.flight.phase === 'ignite', null, { timeout: 60000 });
  await p.evaluate(() => { VG.Space.flight.t = 1.8; });
  await p.waitForFunction(() => VG.Space.flight.phase === 'climb', null, { timeout: 60000 });
  await p.waitForTimeout(9000);
  log(await p.evaluate(() => st())); await shot('liftoff');
  await fps('ground');
  await p.evaluate(() => ff(f => f.alt > 3500, 1e5, () => 1));
  await p.waitForTimeout(4000); log(await p.evaluate(() => st())); await shot('climb');
  // 3. booster separation
  await p.evaluate(() => ff(f => f.stage >= 1, 1e5, () => 1));
  await p.waitForTimeout(1000); log(await p.evaluate(() => st())); await shot('boosters');
  // 4. 30 km sky
  await p.evaluate(() => ff(f => f.alt > 30000, 1e5, () => 1));
  await p.evaluate(() => { const G = VG.Game; G.player.pitch = -0.35; VG.Space._s.cam.lookT = 0; });
  await p.waitForTimeout(3000); log(await p.evaluate(() => st())); await shot('30km');
  // 5. orbit, the station
  await p.evaluate(() => ff(f => f.phase === 'orbit' && f.mode === 'idle', 1e6));
  await p.waitForTimeout(3000); log(await p.evaluate(() => st()));
  await p.evaluate(() => { VG.Game.player.pitch = -0.3; VG.Game.player.yaw = 0.9; VG.Space._s.cam.lookT = 0; });
  await p.waitForTimeout(3000); await shot('orbit');
  await fps('space');
  await p.evaluate(() => { const f = VG.Space.flight; f.mode = 'rdv'; ff(q => Math.hypot(VG.Space.stationPos(VG.Space._s.st).x - q.x, VG.Space.stationPos(VG.Space._s.st).y - q.y) < 160, 1e6, () => 1); });
  await p.evaluate(() => { VG.Game.player.pitch = -0.15; VG.Game.player.yaw = -0.6; VG.Space._s.cam.dist = 90; VG.Space._s.cam.lookT = 0; });
  await p.waitForTimeout(3000); log(await p.evaluate(() => st())); await shot('station');
  await p.evaluate(() => ff(q => q.mode === 'idle', 1e6, () => 1));
  await p.waitForTimeout(3000); log(await p.evaluate(() => st())); await shot('docked');
  // 6. home: deorbit, re-entry
  await p.evaluate(() => { const f = VG.Space.flight; f.docked = false; f.mode = 'deorbit'; });
  await p.evaluate(() => ff(f => f.heat > 0.9 && f.stage === 3, 1e6));
  await p.evaluate(() => { VG.Game.player.pitch = 0.1; VG.Game.player.yaw = 1.2; VG.Space._s.cam.dist = 40; VG.Space._s.cam.lookT = 0; });
  await p.waitForTimeout(3000); log(await p.evaluate(() => st())); await shot('reentry');
  // 7. parachutes, splashdown
  await p.evaluate(() => ff(f => f.chute === 2 && f.alt < 700, 1e6, () => 4));
  await p.waitForTimeout(5000); log(await p.evaluate(() => st())); await shot('chutes');
  await p.evaluate(() => ff(f => f.phase === 'splash', 1e6, () => 4));
  await p.waitForTimeout(5000); log(await p.evaluate(() => st() + ' craft ' + JSON.stringify(VG.Space.state().craft)));
  await p.evaluate(() => { VG.Game.player.pitch = -0.3; VG.Space._s.cam.dist = 30; VG.Space._s.cam.lookT = 0; });
  await p.waitForTimeout(2500); await shot('splash');
  // out of the hatch
  await p.keyboard.press('KeyF'); await p.waitForTimeout(2500);
  log('after exit: driving ' + (await p.evaluate(() => !!VG.Game.driving)) + ' player ' + (await p.evaluate(() => { const q = VG.Game.player.pos; return q.x.toFixed(0) + ',' + q.y.toFixed(1) + ',' + q.z.toFixed(0); })));
  } catch (e) { console.log('FAILED', e.message.split('\n')[0]); }
  console.log('ERRORS', errs.length ? [...new Set(errs)].slice(0, 12).join('\n') : 'none');
  if (b) await b.close(); if (srv) srv.kill();
})();
