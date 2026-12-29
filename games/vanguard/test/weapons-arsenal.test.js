// node --test games/vanguard/test : the expanded arsenal (pistol, shotgun, LMG, RPG, knife, grenades):
// view-model contracts, bot gun budgets, damage tables and projectile physics bounds.
const test = require('node:test'), assert = require('node:assert');
const { load } = require('./weapons-helper.js');
const ctx = load(['weapons.js', 'arsenal.js']), THREE = ctx.THREE, VG = ctx.VG, R = VG.Arsenal;
function stats(root) { let tris = 0, calls = 0; root.traverse(o => { if (o.isMesh) { calls++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); return { tris, calls }; }

test('every weapon id has a def, a view model with the player.js shape, and stays in budget', () => {
  for (const id of VG.VM_IDS) {
    const d = VG.WEAPONS[id]; assert.ok(d && d.id === id && d.name && d.icon && d.kind, id + ' def');
    const v = VG.buildViewModel(id);
    for (const k of ['rig', 'muzzle', 'port', 'mag', 'flash', 'prongs']) assert.ok(v[k] != null, id + ' ' + k);
    assert.ok(Number.isFinite(v.sightY) && Number.isFinite(v.magY), id + ' sight/mag');
    v.rig.userData.ads = 1; v.rig.updateMatrixWorld(true);
    assert.ok(v.muzzle.position.toArray().every(Number.isFinite), id + ' muzzle');
    const s = stats(v.rig); assert.ok(s.tris < 45000 && s.calls <= 35, id + ' ' + JSON.stringify(s));
  }
  assert.ok(VG.buildViewModel('shotgun').pump && VG.buildViewModel('pistol').slide, 'pump and slide parts');
});

test('net weapon codes keep ar/smg/sniper at 0-2; every firearm has a bot gun within budget', () => {
  assert.strictEqual(VG.WEAPON_ORDER.slice(0, 3).join(), 'ar,smg,sniper');
  for (const id of VG.WEAPON_ORDER) {
    for (const lo of [false, true]) {
      const b = VG.buildBotGun(id, lo), s = stats(b.group);
      assert.ok(s.tris <= (lo ? 400 : 1500) && s.calls <= 3, id + (lo ? ' lo ' : ' ') + JSON.stringify(s));
      assert.ok(b.muzzle.position.toArray().every(Number.isFinite));
    }
  }
});

test('damage tables: class balance', () => {
  const W = VG.WEAPONS, dmg = (id, d, z) => VG.damageAt(W[id], d, z || 'upper');
  const ttk = (id, d) => Math.ceil(100 / dmg(id, d)) * 60 / W[id].rpm; // body shots, seconds
  // shotgun: all pellets one-shot up close, useless at range
  assert.ok(dmg('shotgun', 5) * W.shotgun.pellets >= 100, 'shotgun close kill');
  assert.ok(dmg('shotgun', 30) * W.shotgun.pellets < 60, 'shotgun falls off');
  // pistol: slower to kill than the rifles in their ranges, a headshot pair kills close
  assert.ok(ttk('pistol', 10) > ttk('smg', 10) && ttk('pistol', 30) > ttk('ar', 30));
  assert.ok(dmg('pistol', 8, 'head') * 2 >= 100);
  // LMG: kills in 4 at range, beats the AR's falloff at 60 m
  assert.ok(Math.ceil(100 / dmg('lmg', 20)) <= 4 && dmg('lmg', 60) > dmg('ar', 60));
  assert.ok(W.lmg.mag === 100 && W.lmg.moveMul < 1 && W.lmg.adsTime > W.ar.adsTime);
  // RPG direct hit kills, blast kills near, wounds farther, nothing past its radius
  assert.ok(W.rpg.dmg >= 100 && R.blastDamage(W.rpg, 2, true) >= 100 && R.blastDamage(W.rpg, 6, true) < 60 && R.blastDamage(W.rpg, 8, true) === 0);
  // frag: lethal at 3 m, softened through cover, falls off monotonically
  assert.ok(R.blastDamage(W.frag, 3, true) >= 100 && R.blastDamage(W.frag, 3, false) < 50);
  let prev = Infinity; for (let d = 0; d <= 9; d += 0.5) { const v = R.blastDamage(W.frag, d, true); assert.ok(v <= prev && v >= 0); prev = v; }
  // knife: a front slash needs two, a back stab one
  assert.ok(W.knife.dmg < 100 && W.knife.dmg * 2 >= 100 && W.knife.backstab >= 100);
  for (const id of ['frag', 'smoke']) assert.ok(VG.THROWABLES.includes(id) && W[id].fuse > 0 && W[id].carry <= W[id].max);
});

// flat floor at y=0 plus a wall at x=5
function ray(ox, oy, oz, dx, dy, dz, max) {
  let best = null;
  if (dy < 0) { const t = -oy / dy; if (t <= max) best = { t, nx: 0, ny: 1, nz: 0 }; }
  if (dx > 0 && ox < 5) { const t = (5 - ox) / dx; if (t <= max && (!best || t < best.t)) best = { t, nx: -1, ny: 0, nz: 0 }; }
  return best;
}

test('grenade bodies bounce, never sink through the floor or pass the wall, and come to rest', () => {
  for (const [vx, vy] of [[3, 2], [14, 6], [0, -30], [25, 0]]) {
    const b = { x: 0, y: 1.5, z: 0, vx, vy, vz: 0.7, r: 0.06 };
    let bounced = 0;
    for (let i = 0; i < 60 * 8; i++) {
      if (R.stepBody(b, 1 / 60, ray) > 0) bounced++;
      assert.ok(b.y > 0.02 && b.x < 4.98, 'in bounds ' + JSON.stringify(b));
    }
    assert.ok(b.rest, 'settles ' + vx + ',' + vy); assert.ok(bounced >= 1);
  }
});

test('arc preview fills a fixed buffer and ends on the floor', () => {
  const out = new Float32Array(64 * 3), n = R.simulateArc(0, 1.6, 0, 1, 6, 2, ray, out, 0.05, 3);
  assert.ok(n > 5 && n <= 64);
  assert.ok(out[(n - 1) * 3 + 1] < 0.2 && out[(n - 1) * 3] < 5);
});

test('rockets accelerate to a cap, sag slightly and burn out', () => {
  const rk = { x: 0, y: 2, z: 0, vx: 0, vy: 0, vz: -R.ROCKET.v0, t: 0 };
  let steps = 0; while (R.rocketStep(rk, 1 / 60) && steps < 1000) steps++;
  const sp = Math.hypot(rk.vx, rk.vy, rk.vz);
  assert.ok(sp <= R.ROCKET.vmax + R.ROCKET.grav * R.ROCKET.life && sp > R.ROCKET.v0);
  assert.ok(Math.abs(steps / 60 - R.ROCKET.life) < 0.05 && rk.y > -20 && rk.z < -400);
  assert.strictEqual(R.segSphere(0, 0, 0, 0, 0, -10, 0, 0, -5, 1).toFixed(2), '0.40');
  assert.strictEqual(R.segSphere(0, 0, 0, 0, 0, -10, 3, 0, -5, 1), -1);
});
