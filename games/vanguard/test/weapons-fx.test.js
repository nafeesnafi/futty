// node --test games/vanguard/test : effect pools stay bounded and finite under sustained fire.
const test = require('node:test'), assert = require('node:assert');
const { load } = require('./weapons-helper.js');
const ctx = load(['fx.js'], (c) => {
  c.VG.Game = { settings: { gfx: 2 }, camera: null };
  c.VG.Phys = { raycast: () => null };
});
const THREE = ctx.THREE, FX = ctx.VG.FX;

test('pools are bounded after thousands of impacts, explosions and casings', () => {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 1)); const sun = new THREE.DirectionalLight(0xffffff, 2); sun.position.set(1, 2, 1); scene.add(sun);
  ctx.VG.Game.camera = new THREE.PerspectiveCamera(); scene.fog = new THREE.FogExp2(0xccbbaa, 0.005);
  FX.init(scene);
  const n0 = scene.children.length;
  const mats = ['concrete', 'metal', 'wood', 'brick', 'asphalt', ''];
  for (let i = 0; i < 2000; i++) {
    FX.impact(Math.random() * 10, 1, Math.random() * 10, 0, 0, 1, mats[i % mats.length]);
    FX.muzzleSmoke(0, 1.5, 0); FX.brass(0, 1.5, 0, 2, 1, 0, 1); FX.tracer(0, 1.5, 0, 0, 1.5, -50);
    if (i % 40 === 0) FX.explosion(5, 0, 5);
    if (i % 7 === 0) FX.muzzle(1, 1.5, 1, true);
    FX.update(1 / 60);
  }
  assert.strictEqual(scene.children.length, n0, 'no meshes added after init');
  const s = FX.stats();
  assert.ok(s.smoke <= s.smokeMax && s.smoke > 0, JSON.stringify(s));
  assert.ok(s.sprites <= s.spriteMax && s.bodies <= s.bodyMax);
  const smoke = scene.children.find(o => o.geometry && o.geometry.isInstancedBufferGeometry);
  assert.ok(smoke && smoke.geometry.instanceCount === s.smoke);
  const a = smoke.geometry.attributes.iPos.array, b = smoke.geometry.attributes.iA.array;
  for (let i = 0; i < s.smoke * 3; i++) assert.ok(Number.isFinite(a[i]));
  for (let i = 0; i < s.smoke; i++) assert.ok(b[i * 4] > 0 && b[i * 4 + 2] >= 0, 'size/alpha');
  for (let i = 0; i < 1200; i++) FX.update(1 / 60);
  assert.strictEqual(FX.stats().smoke, 0, 'all smoke expires');
});

test('gfx 0 uses a smaller smoke pool', () => {
  ctx.VG.Game.settings.gfx = 0;
  FX.init(new THREE.Scene());
  assert.ok(FX.stats().smokeMax <= 80);
  ctx.VG.Game.settings.gfx = 2;
});
