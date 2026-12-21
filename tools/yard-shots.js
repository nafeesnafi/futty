// Compound dressing screenshots + draw-call budget (dev only). One browser launch, configurations run one after another.
// Usage: node tools/yard-shots.js <label> <repo root> [cfg ...]   cfg = <gfx>:<wx>[:views]  e.g. 2:noon 2:rain:few 0:noon:few
// Saves tools/shots/<label>-g<gfx>-<wx>-<view>.png; prints renderer.info for one whole frame from the overview camera
// with the detail group hidden and visible (the difference is the dressing's cost).
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const label = process.argv[2] || 'yard';
const root = path.resolve(process.argv[3] || path.join(__dirname, '..'));
const cfgs = (process.argv.slice(4).length ? process.argv.slice(4) : ['2:noon']).map(s => s.split(':'));
const outDir = path.join(__dirname, 'shots');
fs.mkdirSync(outDir, { recursive: true });

const VIEWS = {
  courtyard: [0, 1.7, 40, 0, -0.03],
  alley: [35, 1.7, -38, Math.PI - 0.12, -0.02],
  shops: [33, 1.7, -1.5, 0.74, 0.07],
  shops2: [27.5, 1.7, 6, 2.2, 0.06],
  warehouse: [-30, 1.7, 26, 0.15, 0.02],
  yard: [2, 1.7, -1, 0.35, 0.0],
  crane: [-18, 1.7, -30, 0.75, 0.22],
  south: [-20, 1.7, 34, 2.1, -0.02],
  overview: [-50, 22, 64, -0.6, -0.38],
};
const FEW = ['alley', 'shops', 'yard', 'overview'];

(async () => {
  const PORT = await new Promise(r => { const s = require('net').createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', root], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 800));
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const t0 = Date.now();
  for (const [gfx, wx, which] of cfgs) {
    const errors = [];
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error' || /\[detail\]|\[assets\]/.test(m.text())) errors.push(m.type() + ': ' + m.text().slice(0, 300)); });
    try {
      await page.addInitScript((g) => {
        localStorage.setItem('fsg.vanguard.settings', JSON.stringify({ mode: 'ffa', bots: 0, diff: 1, sens: 1, fov: 80, gfx: +g[0], wx: g[1] }));
      }, [gfx, wx]);
      await page.goto(`http://localhost:${PORT}/games/vanguard/index.html`);
      await page.waitForTimeout(500);
      await page.evaluate(() => { VG.Game.noLock = true; });
      await page.click('#playBtn');
      await page.waitForFunction(() => VG.Game.running === true, null, { timeout: 90000 });
      await page.waitForTimeout(9000); // textures and models stream in
      const names = which === 'few' ? FEW : which === 'info' ? [] : Object.keys(VIEWS);
      // wait for the dressing's models to finish streaming in (at most 90 s)
      const tl = Date.now();
      while (Date.now() - tl < 90000 && await page.evaluate(() => !VG.Detail || VG.Detail.loading > 0)) await page.waitForTimeout(1000);
      console.log('  models loaded after', ((Date.now() - tl) / 1000).toFixed(0), 's');
      await page.waitForTimeout(2000);
      const cam = async (c) => page.evaluate((c) => {
        const G = VG.Game; G.paused = true;
        document.getElementById('pause').classList.add('hidden');
        document.getElementById('hud').classList.add('hidden');
        if (G.vmRoot) G.vmRoot.visible = false;
        G.camera.position.set(c[0], c[1], c[2]); G.camera.rotation.set(c[4] || 0, c[3], 0, 'YXZ');
        G.camera.fov = 62; G.camera.updateProjectionMatrix();
      }, c);
      for (const n of names) {
        await cam(VIEWS[n]);
        await page.waitForTimeout(2200);
        const f = `${label}-g${gfx}-${wx}-${n}.png`;
        await page.screenshot({ path: path.join(outDir, f), timeout: 120000 });
        console.log('saved', f);
      }
      await cam(VIEWS.overview);
      await page.waitForTimeout(1200);
      const info = await page.evaluate(async () => {
        // exactly one frame, drawn here the way the game loop draws it (shadow map included)
        const G = VG.Game, R = G.renderer, r = R.info, frame = () => {
          r.autoReset = false; r.reset(); R.shadowMap.needsUpdate = true;
          if (VG.Post.active) VG.Post.render(G.scene, G.camera, G.vmScene, G.vmCamera, false, { ads: 0, ao: +G.settings.gfx >= 1 });
          else { R.autoClear = true; R.render(G.scene, G.camera); }
          const o = { calls: r.render.calls, tris: r.render.triangles }; r.autoReset = true; return o;
        };
        const d = VG.Detail && VG.Detail.root;
        const on = await frame();
        if (d) d.visible = false;
        await new Promise(res => setTimeout(res, 300));
        const off = await frame();
        if (d) d.visible = true;
        // cost of each child of the detail group on its own (calls, tris above the bare map)
        const each = [];
        if (d) {
          const kids = d.children.slice();
          for (const k of kids) {
            for (const o of kids) o.visible = o === k;
            const f = frame();
            each.push([k.name || (k.material && k.material.type) || k.type, f.calls - off.calls, f.tris - off.tris]);
          }
          for (const o of kids) o.visible = true;
          each.sort((a, b) => b[1] - a[1]);
        }
        const parts = [];
        if (d) d.traverse(o => { if (!o.isMesh && !o.isPoints) return; const g = o.geometry, t = (g.index ? g.index.count : g.attributes.position.count) / 3;
          parts.push([o.parent && o.parent.name !== 'detail' ? o.parent.name : o.name || o.material.type, o.count || 1, Math.round(t * (o.count || 1)), o.castShadow ? 'S' : '', Array.isArray(o.material) ? o.material.length : (g.groups.length || 1)].join(' ')); });
        return { each: each.slice(0, 14), parts, on, off, delta: { calls: on.calls - off.calls, tris: on.tris - off.tris }, colliders: VG.Detail && VG.Detail.colliders ? VG.Detail.colliders.length : 0, geos: r.memory.geometries, texs: r.memory.textures };
      });
      console.log(`gfx ${gfx} ${wx}:`, JSON.stringify(info));
    } catch (e) { console.log('ERROR', gfx, wx, e.message); }
    const uniq = [...new Set(errors)];
    console.log('  errors:', uniq.length ? '\n    ' + uniq.slice(0, 12).join('\n    ') : 'none');
    await page.close();
  }
  console.log('seconds:', ((Date.now() - t0) / 1000).toFixed(0));
  await browser.close();
  srv.kill();
})();
