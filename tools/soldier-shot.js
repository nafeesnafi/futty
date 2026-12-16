// Soldier close-ups for Gorilla Bahini (dev only).
// Usage: node tools/soldier-shot.js <label> [gfx 0-3] [repo root] [wx preset]
// Starts a Compound match, pauses it, lines bots up in front of the camera in several poses
// (idle, jog, aim, crouch, sprint, strafe, lean left/right, civilian, insurgent, dead), saves
// tools/shots/<label>-soldier-*.png and prints per-soldier draw calls / triangles measured with renderer.info.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const label = process.argv[2] || 'soldier';
const gfx = process.argv[3] || '2';
const root = path.resolve(process.argv[4] || path.join(__dirname, '..'));
const wx = process.argv[5] || 'noon';
const outDir = path.join(__dirname, 'shots');
fs.mkdirSync(outDir, { recursive: true });

(async () => {
  const PORT = await new Promise(r => { const s = require('net').createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', root], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 800));
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [];
  const t0 = Date.now();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300)); });
    await page.addInitScript((g) => {
      localStorage.setItem('fsg.vanguard.settings', JSON.stringify({ mode: 'tdm', bots: 7, diff: 1, sens: 1, fov: 80, gfx: +g[0], wx: g[1] }));
    }, [gfx, wx]);
    await page.goto(`http://localhost:${PORT}/games/vanguard/index.html`);
    await page.waitForTimeout(500);
    await page.evaluate(() => { VG.Game.noLock = true; });
    await page.click('#playBtn');
    await page.waitForFunction(() => VG.Game.running === true, null, { timeout: 60000 });
    await page.waitForTimeout(5000);

    // freeze the match, measure one soldier on its own
    const info = await page.evaluate(() => {
      const G = VG.Game; G.paused = true; G.freezeAI = true;
      document.getElementById('pause').classList.add('hidden');
      document.getElementById('hud').classList.add('hidden');
      G.vmRoot.visible = false;
      const b = G.bots[0], r = G.renderer, m = b.model;
      b.alive = true; m.visible = true; m.rotation.set(0, 0, 0); m.position.set(0, 0, 0); m.scale.set(1, 1, 1);
      const cam = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100); cam.position.set(0, 1.2, 4); cam.lookAt(0, 1, 0);
      const s = new THREE.Scene(), parent = m.parent; s.add(m);
      const meas = () => { r.info.autoReset = false; r.info.reset(); r.render(s, cam); const o = { calls: r.info.render.calls, tris: r.info.render.triangles }; r.info.autoReset = true; return o; };
      const vis = {}; for (const k in b.guns) vis[k] = b.guns[k].group.visible;
      for (const k in b.guns) b.guns[k].group.visible = k === 'ar';
      const withGun = meas();
      for (const k in b.guns) b.guns[k].group.visible = false;
      const body = meas();
      for (const k in b.guns) b.guns[k].group.visible = vis[k];
      parent.add(m);
      let meshes = 0; m.traverse(o => { if (o.isMesh && o.visible) meshes++; });
      return { body, withAR: withGun, arOnly: { calls: withGun.calls - body.calls, tris: withGun.tris - body.tris } };
    });
    console.log('per soldier (main pass, renderer.info):', JSON.stringify(info));

    // line bots up in front of the camera
    async function lineup(name, poses, cam, opts) {
      await page.evaluate(([poses, cam, opts]) => {
        const G = VG.Game, P = VG.Phys;
        const bots = G.bots.slice(opts.start || 0, (opts.start || 0) + poses.length);
        const cz = cam[2] - (opts.dist || 3.2), spacing = opts.spacing || 1.1;
        let ground = 0;
        const hit = P.raycast(cam[0], 5, cz, 0, -1, 0, 10); if (hit) ground = 5 - hit.t;
        for (const a of G.actors) if (a.model && !bots.includes(a)) a.model.visible = false;
        bots.forEach((b, i) => {
          const ps = poses[i];
          b.alive = true; b.model.visible = true; b.dieT = 0; b.health = 100;
          b.model.rotation.set(0, 0, 0);
          b.pos.set(cam[0] + (i - (poses.length - 1) / 2) * spacing, ground, cz);
          b.yaw = b.aimYaw = ps.yaw !== undefined ? ps.yaw : Math.PI; b.aimPitch = ps.pitch || 0;
          b.vel.set(0, 0, 0); b.height = ps.h || 1.8; b.crouched = (ps.h || 1.8) < 1.5;
          b.state = ps.state || 'patrol'; b.visible = !!ps.visible; b.target = ps.visible ? G.player : null;
          b.lean = ps.lean || 0; b.lastFired = -99; b.walk = 0;
          if (ps.speed) { const f = ps.side ? [Math.cos(b.yaw), -Math.sin(b.yaw)] : [-Math.sin(b.yaw), -Math.cos(b.yaw)]; b.vel.set(f[0] * ps.speed, 0, f[1] * ps.speed); }
          if (ps.wpn) { b.wpn = ps.wpn; for (const k in b.guns) b.guns[k].group.visible = k === ps.wpn; }
          if (ps.civ) {
            const m = b.mats; m.pants.color.setHex(0x3d3a52); m.vest.color.setHex(0x8a7a5a); m.band.color.copy(m.vest.color); m.band.emissive.setHex(0);
            b.helmet.visible = false; for (const o of b.kit || []) o.visible = false; for (const k in b.guns) b.guns[k].group.visible = false; b.civ = true;
          }
          if (ps.insurgent) { const m = b.mats; m.pants.color.setHex(0x3a3127); m.vest.color.setHex(0x4a4036); m.band.color.setHex(0x222222); m.band.emissive.setHex(0); b.helmet.visible = false; }
          const now = G.now;
          for (let k = 0; k < (ps.frames || 50); k++) { b.vel.y = 0; b.animate(1 / 60, now + k / 60); }
          if (ps.dead) { b.alive = false; b.die({ x: Math.sin(b.yaw), z: Math.cos(b.yaw) }); for (let k = 0; k < 50; k++) b.updateDeath(1 / 60); }
        });
        G.camera.position.set(cam[0], cam[1], cam[2]); G.camera.rotation.set(cam[4] || 0, cam[3] || 0, 0, 'YXZ');
        G.camera.fov = opts.fov || 50; G.camera.updateProjectionMatrix();
      }, [poses, cam, opts || {}]);
      await page.waitForTimeout(1800);
      await page.screenshot({ path: path.join(outDir, `${label}-soldier-${name}.png`), timeout: 300000 });
      console.log('saved', `${label}-soldier-${name}.png`);
    }
    const C = [0, 1.25, 40, 0, -0.08];
    await lineup('a-poses', [
      { state: 'patrol' },
      { state: 'patrol', speed: 3.8, frames: 47 },
      { state: 'engage', visible: true },
      { state: 'engage', visible: true, h: 1.25 },
      { state: 'cover', speed: 6.2, frames: 41 },
    ], C, { dist: 3.6, spacing: 1.15 });
    if (process.env.ALL) await lineup('b-side', [
      { state: 'patrol', yaw: Math.PI / 2 },
      { state: 'patrol', speed: 3.8, frames: 47, yaw: Math.PI / 2 },
      { state: 'engage', visible: true, yaw: Math.PI / 2 },
      { state: 'engage', visible: true, h: 1.25, yaw: Math.PI / 2 },
      { state: 'cover', speed: 6.2, frames: 41, yaw: Math.PI / 2 },
    ], C, { dist: 3.6, spacing: 1.15 });
    await lineup('c-lean-strafe', [
      { state: 'engage', visible: true, lean: -1, yaw: 0 },
      { state: 'engage', visible: true, lean: 1, yaw: 0 },
      { state: 'engage', visible: true, lean: 1 },
      { state: 'engage', visible: true, speed: 2.4, side: true, frames: 40 },
      { state: 'engage', visible: true, pitch: 0.4, wpn: 'sniper' },
    ], C, { dist: 3.6, spacing: 1.15 });
    if (process.env.ALL || process.env.CIV) await lineup('d-civ-dead', [
      { civ: true },
      { civ: true, speed: 1.6, frames: 45 },
      { insurgent: true, state: 'engage', visible: true, wpn: 'smg' },
      { dead: true },
      { state: 'patrol', wpn: 'smg', yaw: Math.PI * 0.75 },
    ], C, { dist: 3.6, spacing: 1.15 });
    await lineup('e-closeup', [{ state: 'engage', visible: true, yaw: Math.PI * 0.8, wpn: 'ar' }], [0, 1.5, 40, 0, -0.12], { dist: 1.7, fov: 45, start: 5 });
    if (process.env.ALL) await lineup('f-closeup-back', [{ state: 'patrol', yaw: 0.6 }], [0, 1.45, 40, 0, -0.12], { dist: 1.9, fov: 45, start: 6 });
    await page.close();
  } catch (e) {
    console.log('ERROR', e.message);
  }
  console.log('seconds:', ((Date.now() - t0) / 1000).toFixed(0));
  const uniq = [...new Set(errors)];
  console.log('page errors/warnings:', uniq.length ? '\n  ' + uniq.slice(0, 15).join('\n  ') : 'none');
  await browser.close();
  srv.kill();
})();
