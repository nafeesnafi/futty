// Islands map / GPS check (dev only). Usage: node tools/islands-map-shots.js [label] [gfx]
// Enters Islands, opens the map with M, clicks a waypoint, closes it, moves the player along the route,
// then off it (reroute). Saves tools/shots/<label>-{map,mapzoom,walk1,walk2,reroute}.png and prints route stats.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const label = process.argv[2] || 'ismap';
const gfx = +(process.argv[3] || 0);
const root = path.resolve(path.join(__dirname, '..'));
const outDir = path.join(__dirname, 'shots');
fs.mkdirSync(outDir, { recursive: true });

(async () => {
  const PORT = await new Promise(r => { const s = require('net').createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', root], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 800));
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [];
  const t0 = Date.now();
  const shot = async (page, name) => { await page.screenshot({ path: path.join(outDir, `${label}-${name}.png`), timeout: 120000 }); console.log('saved', `${label}-${name}.png`); };
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push('error: ' + m.text().slice(0, 300)); });
    await page.addInitScript((g) => {
      localStorage.setItem('fsg.vanguard.settings', JSON.stringify({ mode: 'ffa', bots: 0, diff: 1, sens: 1, fov: 80, gfx: g, wx: 'noon' }));
    }, gfx);
    await page.goto(`http://localhost:${PORT}/games/vanguard/index.html`);
    await page.waitForTimeout(500);
    await page.evaluate(() => { VG.Game.noLock = true; });
    await page.click('#islandsBtn');
    await page.waitForFunction(() => VG.Game.running && VG.Islands.active && VG.Islands.Map.state.baseReady, null, { timeout: 120000 });
    await page.waitForTimeout(4000);
    // open the map with a real key press and click the port
    await page.keyboard.press('KeyM');
    await page.waitForTimeout(400);
    const tgt = await page.evaluate(() => { const z = VG.Islands.zones.find(q => q.kind === 'port'); return VG.Islands.Map.worldToScreen(z.x, z.z); });
    await page.mouse.click(tgt[0], tgt[1]);
    await page.waitForTimeout(300);
    const info = await page.evaluate(() => { const S = VG.Islands.Map.state; return { open: S.open, paused: VG.Game.paused, len: S.route && Math.round(S.route.len), pts: S.route && S.route.pts.length, kinds: S.route && [...new Set(S.route.kinds)], nodes: VG.Islands.Map.graph().n }; });
    console.log('after click', JSON.stringify(info));
    await shot(page, 'map');
    // zoom in on downtown with the wheel
    await page.mouse.move(640, 360);
    for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, -300); await page.waitForTimeout(80); }
    await shot(page, 'mapzoom');
    await page.keyboard.press('KeyM');
    await page.waitForTimeout(300);
    console.log('closed', JSON.stringify(await page.evaluate(() => ({ open: VG.Islands.Map.state.open, paused: VG.Game.paused }))));
    // walk along the route
    const walk = async (frac, name) => {
      await page.evaluate((f) => {
        const G = VG.Game, S = VG.Islands.Map.state, P = S.route.pts;
        const i = Math.min(P.length - 3, Math.floor(P.length * f)), a = P[i], b = P[i + 4] || P[P.length - 1];
        const p = G.player, y = VG.Islands.groundAt(a[0], a[1]);
        p.pos.set(a[0], y + 0.05, a[1]); p.vel.set(0, 0, 0);
        p.yaw = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])); p.pitch = -0.22;
      }, frac);
      await page.waitForTimeout(2500);
      const st = await page.evaluate(() => { const S = VG.Islands.Map.state; return { idx: S.idx, hint: document.getElementById('isGps') && document.getElementById('isGps').textContent, mesh: S.mesh && S.mesh.visible, fps: Math.round(VG.Game.fps) }; });
      console.log(name, JSON.stringify(st));
      await shot(page, name);
    };
    await walk(0.12, 'walk1');
    await walk(0.55, 'walk2');
    // step 80 m off the route: expect a new route from here
    const before = await page.evaluate(() => VG.Islands.Map.state.route.pts.length);
    await page.evaluate(() => { const p = VG.Game.player; p.pos.x += 70; p.pos.z += 55; p.pos.y = VG.Islands.groundAt(p.pos.x, p.pos.z) + 0.05; });
    await page.waitForFunction(() => VG.Islands.Map.state.rerouted > 0, null, { timeout: 90000 }).catch(() => console.log('no reroute in time'));
    await page.waitForTimeout(1500);
    const after = await page.evaluate(() => { const S = VG.Islands.Map.state, p = VG.Game.player; return { dbg: S.dbg, rr: S.rerouted, paused: VG.Game.paused, pts: S.route && S.route.pts.length, start: S.route && S.route.pts[0].map(Math.round), me: [Math.round(p.pos.x), Math.round(p.pos.z)] }; });
    console.log('reroute', before, JSON.stringify(after));
    await shot(page, 'reroute');
    await page.keyboard.press('KeyM');
    await page.waitForTimeout(400);
    await shot(page, 'map2');
    await page.keyboard.press('KeyM');
    const saved = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('fsg.vanguard.islands.map') || 'null'); return s && { fog: s.fog.length, seen: Object.keys(s.seen).length, wp: s.wp }; });
    console.log('saved state', JSON.stringify(saved));
  } catch (e) { console.log('ERROR', e.message); }
  console.log('seconds:', ((Date.now() - t0) / 1000).toFixed(0));
  const uniq = [...new Set(errors)];
  console.log('page errors:', uniq.length ? '\n  ' + uniq.slice(0, 20).join('\n  ') : 'none');
  await browser.close();
  srv.kill();
})();
