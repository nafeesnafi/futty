// Islands screenshots (dev only): node tools/islands-shots.js <label> [gfx 0-3] [repo root]
// Saves tools/shots/<label>-0-spawn (city street), -1-beach, -2-port, -3-airport at golden hour.
const { chromium } = require('playwright'); const { spawn } = require('child_process');
const path = require('path'); const label = process.argv[2] || 'isl', gfx = +(process.argv[3] || 2), root = path.resolve(process.argv[4] || path.join(__dirname, '..')), out = path.join(__dirname, 'shots') + '/';
(async () => {
  const PORT = 8900 + Math.floor(Math.random() * 90);
  const srv = spawn('python3', ['-m','http.server',String(PORT),'--bind','127.0.0.1','--directory',root], {stdio:'ignore'});
  await new Promise(r=>setTimeout(r,800));
  if (srv.exitCode !== null) { console.error('http server on port ' + PORT + ' failed (port in use?)'); process.exit(1); }
  const b = await chromium.launch({ args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('response', r => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); }); p.on('console', m => { if (m.type() === 'error' || /shader|WebGL/i.test(m.text())) errs.push(m.text().slice(0, 300)); });
  await p.addInitScript(g => localStorage.setItem('fsg.vanguard.settings', JSON.stringify({ gfx: g, wx: 'golden', fov: 80, sens: 1 })), gfx);
  await p.goto('http://127.0.0.1:' + PORT + '/games/vanguard/index.html'); await p.waitForTimeout(800);
  await p.evaluate(() => { VG.Game.noLock = true; });
  await p.click('#islandsBtn');
  await p.waitForFunction(() => VG.Game.running, null, { timeout: 180000 });
  await p.waitForTimeout(12000);
  await p.screenshot({ path: out + label + '-0-spawn.png', timeout: 120000 });
  const info = () => p.evaluate(async () => {
    const r = VG.Game.renderer, re = /^is(Sidewalks|Kerbs|Lamp|Poles|Cables|Trees|Grass|Weeds)/, objs = [];
    VG.Game.scene.traverse(o => { if (re.test(o.name || '')) objs.push(o); });
    const frame = async () => { r.info.autoReset = false; r.info.reset(); await new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res))); const o = { calls: r.info.render.calls / 2 | 0, tris: r.info.render.triangles / 2 | 0 }; r.info.autoReset = true; return o; };
    const all = await frame(); const vis = objs.map(o => o.visible); objs.forEach(o => { o.visible = false; });
    const base = await frame(); objs.forEach((o, i) => { o.visible = vis[i]; });
    const per = {};
    for (const k of ['Sidewalks', 'Kerbs', 'Lamp', 'Poles', 'Cables', 'Trees', 'Grass', 'Weeds']) {
      const os = objs.filter(o => o.name.indexOf('is' + k) === 0); os.forEach(o => { o.vv = o.visible; o.visible = false; });
      const f = await frame(); per[k] = [all.calls - f.calls, all.tris - f.tris]; os.forEach(o => { o.visible = o.vv; });
    }
    return { all, base, added: { calls: all.calls - base.calls, tris: all.tris - base.tris }, per };
  });
  console.log('spawn frame', JSON.stringify(await info()));
  const z = await p.evaluate(() => (VG.Islands.zones || []).map(z => ({ k: z.kind, i: z.island, x: z.x, z: z.z })));
  const pick = (k) => z.find(q => q.k === k);
  const shore = await p.evaluate(() => { const I = VG.Islands, b = I.byId.beach, c = I.coast('beach', 64)[40], dx = c[0] - b.x, dz = c[1] - b.z, d = Math.hypot(dx, dz); return { k: 'shore', x: c[0] - dx / d * 22, z: c[1] - dz / d * 22, yaw: Math.atan2(-dx, -dz) }; });
  const views = [['1-beach', pick('beach')], ['2-port', pick('port')], ['3-airport', pick('runway') || pick('airport')], ['4-shore', shore], ['5-village', pick('village')]];
  for (const [n, q] of views) {
    if (!q) continue;
    await p.evaluate(q => { const pl = VG.Game.player; pl.pos.x = q.x; pl.pos.z = q.z; pl.pos.y = VG.Islands.heightAt(q.x, q.z) + 0.1; if (q.yaw !== undefined) { pl.yaw = q.yaw; pl.pitch = -0.05; } }, q);
    await p.waitForTimeout(9000);
    await p.screenshot({ path: out + label + '-' + n + '.png', timeout: 120000 });
  }
  console.log('errors:', errs.filter(e => !/Failed to load resource/.test(e)).slice(0, 8));
  await b.close(); srv.kill();
})();
