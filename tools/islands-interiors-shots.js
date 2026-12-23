// Islands interiors screenshots (dev only): node tools/islands-interiors-shots.js <label> [gfx 0-3] [repo root]
// Teleports the player into each kind of interior (VG.Interiors.spots) and saves tools/shots/<label>-<kind>.png;
// prints draw calls and triangles with the interiors shown and hidden.
const { chromium } = require('playwright'); const { spawn } = require('child_process');
const path = require('path'); const label = process.argv[2] || 'int', gfx = +(process.argv[3] || 2), root = path.resolve(process.argv[4] || path.join(__dirname, '..')), out = path.join(__dirname, 'shots') + '/';
const KINDS = (process.argv[5] || 'school,hospital,hospitalLobby,bank,apartment,home,village,townhouse').split(',');
(async () => {
  require('fs').mkdirSync(out, { recursive: true });
  const PORT = 8900 + Math.floor(Math.random() * 90);
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', root], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 800));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(g => localStorage.setItem('fsg.vanguard.settings', JSON.stringify({ gfx: g, wx: 'golden', fov: 80, sens: 1 })), gfx);
  await p.goto('http://127.0.0.1:' + PORT + '/games/vanguard/index.html'); await p.waitForTimeout(800);
  await p.evaluate(() => { VG.Game.noLock = true; });
  await p.click('#islandsBtn');
  await p.waitForFunction(() => VG.Game.running, null, { timeout: 180000 });
  await p.waitForTimeout(6000);
  const spots = await p.evaluate(() => VG.Interiors.spots());
  for (const k of KINDS) {
    const s = spots[k]; if (!s) { console.log('no spot', k); continue; }
    await p.evaluate(s => { const pl = VG.Game.player; pl.pos.x = s.x; pl.pos.z = s.z; pl.pos.y = s.y; pl.vel && (pl.vel.x = pl.vel.y = pl.vel.z = 0); pl.yaw = s.yaw; pl.pitch = -0.08; }, s);
    await p.waitForTimeout(5000);
    await p.evaluate(s => { const pl = VG.Game.player; pl.yaw = s.yaw; pl.pitch = -0.08; }, s);
    await p.waitForTimeout(1500);
    await p.screenshot({ path: out + label + '-' + k + '.png', timeout: 120000 });
    const info = await p.evaluate(() => {
      const r = VG.Game.renderer, st = VG.Interiors.state(), grp = st && st.root;
      const frame = () => new Promise(res => { r.info.autoReset = false; r.info.reset(); requestAnimationFrame(() => requestAnimationFrame(() => { const i = r.info.render, o = { calls: i.calls, tris: i.triangles }; r.info.reset(); r.info.autoReset = true; res(o); })); });
      return frame().then(on => { if (grp) grp.visible = false; return frame().then(off => { if (grp) grp.visible = true; return { on, off, key: st && st.key }; }); });
    });
    console.log(k, JSON.stringify(info));
  }
  console.log('errors:', errs.slice(0, 5));
  await b.close(); srv.kill();
})();
