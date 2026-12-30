// Islands fighter jet in the running game (run: node --test games/vanguard/test/islands-jet-runtime.test.js)
// Starts the whole game in the fake browser (tools/fake-browser.js via tools/islands-cpu-profile.js) in a child process and
// flies a Baaz from the Dhaka apron with the real keys: take-off, gear, afterburner, cannon, a locked missile that hits,
// bombs, flares, the air guard at trouble 4, the cockpit view, the ejection seat. Also: where the jets spawn (on land,
// clear of buildings, a clear take-off run at Rangpur), draw calls per jet, rearming at a base, CPU per frame.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { spawnSync } = require('child_process');

if (process.argv.includes('--jet-child')) { child(); return; } // eslint-disable-line no-useless-return

let R = null;
function result() {
  if (R) return R;
  const out = spawnSync(process.execPath, [__filename, '--jet-child'], { encoding: 'utf8', maxBuffer: 1 << 26, timeout: 600000 });
  const line = (out.stdout || '').split('\n').find(l => l.startsWith('{'));
  if (!line) throw new Error('no result: ' + (out.stderr || '').slice(-1500));
  return (R = JSON.parse(line));
}

test('the jets spawn parked: two on the Dhaka apron, one in a shelter at Rangpur, on land and clear of buildings', { timeout: 600000 }, () => {
  const r = result();
  assert.deepEqual(r.errors, [], 'no errors');
  assert.equal(r.spawn.length, 3, 'three jets');
  for (const s of r.spawn) {
    assert.ok(s.land && s.clear && s.onGround, `${s.base} at ${s.x}, ${s.z}: land ${s.land} clear ${s.clear}`);
    assert.ok(s.island === (s.base === 'shelter' ? 'army' : 'airport'), s.base + ' on ' + s.island);
  }
  assert.ok(r.strip && r.strip.len >= 240, 'a take-off run at Rangpur: ' + (r.strip && r.strip.len));
  assert.deepEqual(r.stripBlocked, [], 'nothing on the run or under the shelter but the shelter');
  assert.ok(r.shelterInside, 'the Rangpur jet sits inside its shelter');
  assert.deepEqual(r.apronBlocked, [], 'the Dhaka jets can taxi straight out to the runway');
});

test('one jet draws at most 8 draw calls; effects are pooled', () => {
  const r = result();
  assert.ok(r.drawCalls <= 8, 'meshes in a jet: ' + r.drawCalls + ' (' + r.meshNames.join(', ') + ')');
  assert.ok(r.pools <= 4, 'jet particle / munition pools: ' + r.pools);
});

test('flying it: take-off with the keys, gear comes up, afterburner, supersonic', () => {
  const r = result(), f = r.flight;
  assert.ok(f.entered, 'got in with the use key');
  assert.ok(f.liftoffKmh > 200 && f.liftoffKmh < 300, 'lift-off at ' + f.liftoffKmh + ' km/h');
  assert.ok(f.liftoffRun > 50 && f.liftoffRun < 800, 'take-off run ' + f.liftoffRun + ' m');
  assert.ok(f.gearUp, 'gear up after the climb-out');
  assert.ok(f.ab, 'afterburner lit');
  assert.ok(f.topKmh > 1200, 'top speed ' + f.topKmh + ' km/h (sonic boom ' + f.boom + ')');
  assert.ok(f.boom, 'sonic boom');
  assert.ok(f.cockpit, 'the cockpit view');
  assert.ok(f.gunChase[2] && Math.abs(f.gunChase[0]) < 0.3 && Math.abs(f.gunChase[1]) < 0.4, 'chase view looks ahead of the jet: ' + f.gunChase);
  assert.ok(f.gunCockpit[2] && Math.abs(f.gunCockpit[0]) < 0.05 && Math.abs(f.gunCockpit[1]) < 0.12, 'cockpit view looks down the gun line: ' + f.gunCockpit);
  assert.ok(f.hud, 'HUD canvas shown while flying');
});

test('weapons: cannon, a locked missile that hits, bombs, flares; limited ammo', () => {
  const w = result().weapons;
  assert.ok(w.gunUsed > 20, 'cannon rounds fired: ' + w.gunUsed);
  assert.equal(w.lock, 'locked', 'seeker locked the target');
  assert.ok(w.mslHit, 'the missile hit: target health ' + w.targetHp);
  assert.ok(w.bombs >= 1 && w.bombBoom, 'bomb dropped and went off');
  assert.ok(w.flares >= 2, 'flares out: ' + w.flares);
  assert.ok(w.storesLeft.msl < 4 && w.storesLeft.bomb < 4, 'stores used: ' + JSON.stringify(w.storesLeft));
});

test('the air guard comes at trouble 4, and the ejection seat works', () => {
  const r = result();
  assert.ok(r.guard.spawned >= 1, 'AI jets: ' + r.guard.spawned);
  assert.ok(r.guard.hostile, 'marked hostile');
  assert.ok(r.guard.chased, 'it turned toward the player');
  assert.ok(r.eject.chute && r.eject.seat, 'ejected into the parachute');
  assert.ok(r.eject.up > 5, 'the seat fired up: ' + r.eject.up);
  assert.ok(r.eject.opened, 'the canopy opened');
  assert.ok(r.eject.jetDown, 'the empty jet went down');
});

test('the SAM site at Rangpur fires at a Baaz nearby at trouble 4', () => {
  const r = result();
  assert.ok(r.sam && r.sam.site, 'SAM site built');
  assert.ok(r.sam.fired, 'it fired at the jet');
});

test('rearm and repair at a base; CPU per frame while flying', () => {
  const r = result();
  assert.ok(r.rearm.full && r.rearm.repaired, 'rearmed and repaired on the apron: ' + JSON.stringify(r.rearm));
  assert.ok(r.cpu.mean < 12, 'mean frame CPU ' + r.cpu.mean.toFixed(2) + ' ms');
});

// ---------------------------------------------------------------------------------------------------------------
async function child() {
  const { runOne } = require(path.join(__dirname, '..', 'tools', 'islands-cpu-profile.js'));
  const res = { spawn: [], strip: null, stripBlocked: [], flight: {}, weapons: {}, guard: { spawned: 0 }, eject: {}, rearm: {} };
  let jet = null, t0 = 0, phase = 0, tgt = null, hp0 = 0, ej = null, startX = 0, guard = null;
  const r = await runOne({ gfx: 2, lite: false, scenario: 'still', frames: 60 * 75, warm: 2, onFrame(G, n, VG) {
    const A = VG.Air, J = A.Jet, I = VG.Islands, inp = G.input, p = G.player, S = J.state();
    if (n === 2) {
      // where they spawned
      for (const v of A.list.filter(o => o.kind === 'fighter')) {
        const isl = I.islandAt(v.pos.x, v.pos.z), y = v.pos.y;
        const list = VG.Phys.query(v.pos.x - 6, v.pos.z - 8, v.pos.x + 6, v.pos.z + 8).filter(b => !b.dead && !b.jetShelter && !(b.vehicle === v) && b.y1 > y + 0.6 && b.y0 < y + 4.5);
        res.spawn.push({ base: v.home.opts.base, x: Math.round(v.pos.x), z: Math.round(v.pos.z), island: isl && isl.id, land: I.heightAt(v.pos.x, v.pos.z) > 0.5, clear: list.length === 0, onGround: v.onGround });
        if (v.home.opts.base === 'shelter' && S.shelter) res.shelterInside = Math.hypot(v.pos.x - S.shelter.x, v.pos.z - S.shelter.z) < 4;
      }
      // the apron jets face the runway: nothing in the way for 100 m
      res.apronBlocked = [];
      for (const v of A.list.filter(o => o.kind === 'fighter' && o.home.opts.base === 'apron')) {
        for (let d = 8; d <= 100; d += 4) for (const o of [-5, 0, 5]) {
          const x = v.pos.x + v.F[0] * d + v.R[0] * o, z = v.pos.z + v.F[2] * d + v.R[2] * o, h = I.groundAt(x, z);
          const L = VG.Phys.query(x - 1, z - 1, x + 1, z + 1).filter(b => !b.dead && b.vehicle !== v && b.y1 > h + 0.6 && b.y0 < h + 5);
          if (L.length) res.apronBlocked.push([Math.round(v.pos.x), d, o, L.map(b => (b.vehicle ? b.vehicle.kind : b.mat) + ' ' + [b.x0, b.x1, b.z0, b.z1, b.y0, b.y1].map(Math.round).join(','))]);
        }
      }
      const st = S.strip; res.strip = st;
      if (st) {
        const fx = -Math.sin(st.yaw), fz = -Math.cos(st.yaw), rx = Math.cos(st.yaw), rz = -Math.sin(st.yaw);
        for (let d = -30; d <= Math.min(st.len, 320); d += 4) for (const o of [-6, 0, 6]) {
          const x = st.x + fx * d + rx * o, z = st.z + fz * d + rz * o, h = I.groundAt(x, z);
          const L = VG.Phys.query(x - 1, z - 1, x + 1, z + 1).filter(b => !b.dead && !b.jetShelter && !(b.vehicle && b.vehicle.kind === 'fighter') && b.y1 > h + 0.6 && b.y0 < h + 5);
          if (L.length) res.stripBlocked.push([d, o, L.length]);
        }
      }
      // draw calls of one jet (meshes in its group) and the pools the module adds to the scene
      jet = A.list.find(o => o.kind === 'fighter' && o.home.opts.base === 'apron');
      const names = []; jet.group.traverse(o => { if (o.isMesh || o.isPoints) names.push(o.name); });
      res.drawCalls = names.length; res.meshNames = names;
      res.pools = G.scene.children.filter(o => /^isJet(Missiles|Bombs)$/.test(o.name)).length + 2;
      // get in with the use key
      p.pos.set(jet.pos.x + 3, jet.pos.y + 0.05, jet.pos.z); p.vel.set(0, 0, 0);
      startX = jet.pos.z;
      t0 = n;
    }
    if (!jet) return;
    const t = (n - t0) / 60, k = (s) => Math.abs(t - s) < 0.009;
    inp.down = {}; inp.mouse = [false, false, false];
    const f = res.flight, w = res.weapons;
    if (k(0.1)) inp.pressed.KeyE = true;
    if (k(0.3)) f.entered = G.driving === jet;
    // take-off: W (go, lift off, climb out) and SHIFT (throttle, then the afterburner); then level off with W / S
    if (t > 0.5 && t < 9) inp.down.KeyW = true;
    if (t > 1 && t < 34) inp.down.ShiftLeft = true;
    if (t > 0.5 && !jet.onGround && !f.liftoffKmh) { f.liftoffKmh = Math.round(jet.speed * 3.6); f.liftoffRun = Math.round(Math.abs(jet.pos.z - startX)); }
    if (t > 9.1 && t < 50 && G.driving === jet) { if (jet.pitch > 0.03) inp.down.KeyW = true; else if (jet.pitch < -0.03) inp.down.KeyS = true; }
    if (jet.ab > 0.9) f.ab = true;
    if (!jet.onGround && jet.gear < 0.05) f.gearUp = true;
    f.topKmh = Math.max(f.topKmh || 0, Math.round(jet.speed * 3.6));
    if (jet.supersonic) f.boom = true;
    if (S.hudOn) f.hud = true;
    // where the cannon points, on screen: ahead of the jet in the chase view, dead centre in the cockpit
    const onScreen = () => { const q = new globalThis.THREE.Vector3(jet.pos.x + jet.F[0] * 600, jet.pos.y + 2.3 + jet.F[1] * 600, jet.pos.z + jet.F[2] * 600).project(G.camera); return [+q.x.toFixed(3), +q.y.toFixed(3), q.z < 1]; };
    if (k(13.9)) f.gunChase = onScreen();
    if (k(14)) inp.pressed.Melee = true;
    if (k(14.5)) { f.cockpit = S.view === 'cockpit'; f.gunCockpit = onScreen(); }
    if (k(15)) inp.pressed.Melee = true;
    // out over the open middle of the map, heading east at 900 m (room for the weapons runs before the edge turns it)
    if (k(15.5)) {
      const sp = jet.speed; jet.pos.x = -1900; jet.pos.y = 900; jet.pos.z = 300;
      J.Q.ypr(jet.q, -Math.PI / 2, 0, 0); J.axes(jet); jet.vx = jet.F[0] * sp; jet.vy = 0; jet.vz = jet.F[2] * sp;
    }
    // cannon for 2 s
    if (k(16)) w.gun0 = jet.stores.gun;
    if (t > 16 && t < 18) inp.mouse[0] = true;
    if (k(18.1)) w.gunUsed = w.gun0 - jet.stores.gun;
    // a target 1.1 km ahead, flying the same way (an air guard jet with its pilot switched off)
    if (k(19)) {
      tgt = J.spawnGuard();
      if (tgt) {
        tgt.ai = null; tgt.hostile = true;
        tgt.pos.x = jet.pos.x + jet.F[0] * 1100; tgt.pos.y = jet.pos.y + jet.F[1] * 1100 + 20; tgt.pos.z = jet.pos.z + jet.F[2] * 1100;
        J.Q.set(tgt.q, jet.q[0], jet.q[1], jet.q[2], jet.q[3]); J.axes(tgt);
        tgt.vx = jet.vx * 0.6; tgt.vy = jet.vy * 0.6; tgt.vz = jet.vz * 0.6; tgt.speed = jet.speed * 0.6; tgt.thr = 0.5;
        hp0 = tgt.health; res.guard.spawned++; res.guard.hostile = !!tgt.hostile;
      }
    }
    if (t > 19 && t < 24 && jet.lock.state === 'locked' && !w.lock) { w.lock = 'locked'; inp.mouse[2] = true; }
    if (tgt && t > 19 && t < 32) { w.targetHp = Math.round(tgt.health); if (tgt.health < hp0 - 100) w.mslHit = true; }
    // bombs and flares
    if (k(26)) { w.b0 = jet.stores.bomb; inp.pressed.KeyV = true; }
    if (k(29.5) && tgt && !tgt.removed) { A.despawn(tgt); S.guards.splice(S.guards.indexOf(tgt), 1); }
    if (k(26.2)) w.bombs = w.b0 - jet.stores.bomb;
    if (k(26.1)) w.bombLive = S.mun.bombs.filter(b => b.live).length;
    if (t > 26.2 && t < 49 && w.bombLive && S.mun.bombs.every(b => !b.live)) w.bombBoom = true;
    if (k(27)) { w.f0 = jet.stores.flare; inp.pressed.WheelKey = true; }
    if (k(28)) { w.flares = w.f0 - jet.stores.flare; w.storesLeft = Object.assign({}, jet.stores); }
    // the air guard at trouble 4
    if (k(30)) VG.Life.setTrouble(4.5);
    if (t > 30 && t < 50) {
      const gs = S.guards.filter(v => v !== tgt && v.ai);
      if (gs.length) {
        if (!guard) { guard = gs[0]; res.guard.spawned++; res.guard.hostile = !!guard.hostile; guard.d0 = Math.hypot(guard.pos.x - jet.pos.x, guard.pos.z - jet.pos.z); }
        const o = guard.ai.out; if (o && o.off !== undefined && o.off < 0.6) res.guard.chased = true;
      }
      jet.health = jet.spec.hp; // (keep flying for the test)
    }
    // the SAM site at Rangpur fires at a Baaz that flies near it at trouble 4
    if (k(44)) {
      res.sam = { site: !!S.sam };
      if (S.sam) {
        VG.Life.setTrouble(4.5);
        const sp = jet.speed; jet.pos.x = S.sam.x + 1300; jet.pos.y = S.sam.y + 500; jet.pos.z = S.sam.z;
        J.Q.ypr(jet.q, Math.PI / 2, 0, 0); J.axes(jet); jet.vx = jet.F[0] * sp; jet.vy = 0; jet.vz = jet.F[2] * sp;
      }
    }
    if (t > 44 && t < 50 && S.mun.msl.some(m => m.live && m.from === null && m.target && m.target.ref === jet)) res.sam.fired = true;
    // eject
    if (k(50)) { VG.Life.setTrouble(0); ej = { y: jet.pos.y }; inp.pressed.KeyE = true; }
    if (k(50.4) && A.chute) { res.eject.chute = G.driving === A.chute; res.eject.seat = !!A.chute.seat; res.eject.up = Math.round(A.chute.pos.y - ej.y); }
    if (t > 50.5 && A.chute && A.chute.open) res.eject.opened = true;
    if (t > 50.5 && (jet.health <= 0 || jet.pos.y < ej.y - 50 || jet.crashed)) res.eject.jetDown = true;
    if (t > 50.5 && !res.eject.opened && A.chute && !A.chute.open && A.chute.t > 2.5) inp.pressed.Space = true; // open it (or it opens by itself low down)
    // rearm: the second apron jet, emptied and damaged
    if (k(52)) {
      const v2 = A.list.find(o => o.kind === 'fighter' && o !== jet && o.home && o.home.opts.base === 'apron');
      res.rearm.at = J.atBase(v2);
      v2.stores.msl = 0; v2.stores.gun = 10; v2.stores.flare = 0; v2.health = 60; res.rearm.v = v2;
    }
    if (k(60) && res.rearm.v) { const v2 = res.rearm.v; res.rearm.full = J.storesFull(v2.stores); res.rearm.repaired = v2.health >= v2.spec.hp; res.rearm.v = undefined; }
  }});
  res.errors = r.errors;
  res.cpu = { mean: r.total.mean, p95: r.total.p95 };
  process.stdout.write(JSON.stringify(res) + '\n');
}
