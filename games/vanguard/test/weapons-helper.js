// Test helper: runs three.js and game scripts in a vm context (no DOM needed for the weapon/fx builders).
const vm = require('vm'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..');
function load(files, extra) {
  const ctx = { console, performance: { now: () => ctx.__t }, __t: 0, Date };
  ctx.window = ctx; ctx.self = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'games/shared/lib/three.min.js'), 'utf8'), ctx);
  const THREE = ctx.THREE, tex = () => new THREE.Texture();
  ctx.VG = { Tex: { flash: tex, prong: tex, soft: tex, streak: tex, bulletHole: tex, splat: tex, blood: tex, microNormal: tex } };
  if (extra) extra(ctx);
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(ROOT, 'games/vanguard/js', f), 'utf8'), ctx, { filename: f });
  return ctx;
}
module.exports = { load };
