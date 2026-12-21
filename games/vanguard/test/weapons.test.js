// node --test games/vanguard/test : view model / bot gun contracts that player.js and bots.js rely on.
const test = require('node:test'), assert = require('node:assert');
const { load } = require('./weapons-helper.js');
const ctx = load(['weapons.js']), THREE = ctx.THREE, VG = ctx.VG;
const ids = ['ar', 'smg', 'sniper'];
const vms = {}; for (const id of ids) vms[id] = VG.buildViewModel(id);
function stats(root) { let tris = 0, calls = 0; root.traverse(o => { if (o.isMesh) { calls++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); return { tris, calls }; }

test('buildViewModel keeps the return shape player.js uses', () => {
  for (const id of ids) {
    const v = vms[id];
    for (const k of ['rig', 'muzzle', 'port', 'mag', 'magY', 'sightY', 'flash', 'prongs']) assert.ok(v[k] != null, id + ' ' + k);
    assert.ok(v.mag.isObject3D && v.port.isObject3D && v.muzzle.isObject3D);
    assert.strictEqual(v.mag.position.y, v.magY, id + ' mag at rest');
    assert.strictEqual(!!v.dotFar, id === 'ar'); assert.strictEqual(!!v.hood, id === 'ar');
    assert.strictEqual(v.rig.children[0].children[0].position.length(), 0, 'gun group stays at identity');
  }
});

test('ADS: sight line sits on the camera axis and the holo gate passes', () => {
  const v = vms.ar, p = new THREE.Vector3();
  v.rig.userData.ads = 1; // what player.js's ads=1 produces: no hip cant
  v.rig.position.set(0, -v.sightY, -0.4); v.rig.rotation.set(0, 0, 0); v.rig.updateMatrixWorld(true);
  v.hood.getWorldPosition(p);
  const dz = -p.z;
  assert.ok(Math.hypot(p.x, p.y) < 0.0171, 'hood centre within the red-dot gate: ' + p.toArray());
  assert.ok(dz > 0.3 && dz < 0.6);
  for (const id of ids) assert.strictEqual(vms[id].sightY, VG.SIGHT_Y[id]);
});

test('muzzle sits at the front of the gun geometry, port on the right of the receiver', () => {
  for (const id of ids) {
    const v = vms[id]; v.rig.userData.ads = 1; v.rig.position.set(0, 0, 0); v.rig.updateMatrixWorld(true);
    const gun = v.rig.children[0].children[0], box = new THREE.Box3();
    gun.traverse(o => { if (o.isMesh && o.parent === gun) box.expandByObject(o); });
    assert.ok(Math.abs(v.muzzle.position.z - box.min.z) < 0.02, id + ' muzzle ' + v.muzzle.position.z + ' vs ' + box.min.z);
    assert.ok(v.muzzle.position.y > box.min.y && v.muzzle.position.y < v.sightY);
    assert.ok(v.port.position.x > 0.02);
  }
});

test('hip cant blends to zero at ADS', () => {
  const v = vms.smg, pose = v.rig.children[0];
  v.rig.userData.ads = 0; v.rig.updateMatrixWorld(true); assert.ok(Math.abs(pose.rotation.y) > 0.1);
  v.rig.userData.ads = 1; v.rig.updateMatrixWorld(true); assert.strictEqual(pose.rotation.y, 0); assert.strictEqual(pose.position.length(), 0);
});

test('budgets: view models <= 45k tris / 35 draws, bot guns tiny', () => {
  for (const id of ids) {
    const s = stats(vms[id].rig);
    assert.ok(s.tris < 45000 && s.calls <= 35, id + ' ' + JSON.stringify(s));
    const b = stats(VG.buildBotGun(id).group), lo = stats(VG.buildBotGun(id, true).group);
    assert.ok(b.tris <= 1500 && b.calls <= 2, 'bot ' + id + ' ' + JSON.stringify(b));
    assert.ok(lo.tris <= 400 && lo.calls <= 2, 'bot lo ' + id + ' ' + JSON.stringify(lo));
  }
  const a = VG.buildBotGun('ar'), b = VG.buildBotGun('ar');
  assert.strictEqual(a.group.children[0].geometry, b.group.children[0].geometry, 'bot guns share geometry');
});

test('reload hook: mag follows what player.js writes and returns to rest', () => {
  const v = vms.smg;
  v.mag.position.y = v.magY - 0.25;
  for (let i = 0; i < 60; i++) { ctx.__t += 16; v.mag.position.y = v.magY - 0.25; v.rig.updateMatrixWorld(); }
  assert.ok(v.mag.position.y < v.magY - 0.2);
  assert.ok(v.hand.position.y < -0.05, 'support hand went to the magazine');
  for (let i = 0; i < 120; i++) { ctx.__t += 16; v.mag.position.y = v.magY; v.rig.updateMatrixWorld(); }
  assert.ok(Math.abs(v.mag.position.y - v.magY) < 1e-3);
});
