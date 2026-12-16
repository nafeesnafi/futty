// Renders the view models standalone via tools/vm-preview.html. Usage: node tools/vm-preview.js <label> [views]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const label = process.argv[2] || 'vm', views = (process.argv[3] || 'hip,ads,left,hands').split(',');
const root = path.join(__dirname, '..'), out = path.join(__dirname, 'shots'); fs.mkdirSync(out, { recursive: true });
(async () => {
  const PORT = 8000 + Math.floor(Math.random() * 900);
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', root], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 800));
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  await page.goto(`http://127.0.0.1:${PORT}/tools/vm-preview.html`); await page.waitForFunction(() => window.render);
  for (const id of ['ar', 'smg', 'sniper']) for (const v of views) {
    await page.evaluate(([i, w]) => render(i, w.replace('reload', 'hip'), w === 'reload' ? -0.25 : 0), [id, v]);
    await page.screenshot({ path: path.join(out, `${label}-${id}-${v}.png`) }); console.log('saved', `${label}-${id}-${v}.png`);
  }
  console.log('errors:', errs.length ? errs.join('\n') : 'none');
  await browser.close(); srv.kill();
})();
