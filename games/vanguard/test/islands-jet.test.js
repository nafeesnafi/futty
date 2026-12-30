// Islands fighter jet (Baaz), pure parts: flight model, AI pilot, lock-on, missiles, bombs, stores, the take-off run.
// run: node --test games/vanguard/test/islands-jet.test.js
const test = require('node:test');
const assert = require('node:assert');

require('../js/islands/vehicles.js');
require('../js/islands/air.js');
require('../js/islands/jet.js');
const A = globalThis.VG.Air, V = globalThis.VG.Vehicles, J = A.Jet;
const DT = 1 / 60;
const KMH = 3.6;

function env(o) {
  o = o || {};
  const boxes = o.boxes || [];
  return {
    ground: o.ground || (() => 5),
    water: o.water || (() => -5),
    boxes: (x0, z0, x1, z1) => boxes.filter(b => b.x1 >= x0 && b.x0 <= x1 && b.z1 >= z0 && b.z0 <= z1),
    bounds: { x0: -2600, x1: 2600, z0: -2600, z1: 2600 },
  };
}
// a jet in the air at (x, y, z) heading yaw at speed sp, gear up
function airborne(x, y, z, yaw, sp) {
  const v = J.makeJet(x, y, z, yaw);
  v.onGround = false; v.gearUp = true; v.gear = 0; v.speed = sp;
  v.vx = v.F[0] * sp; v.vy = v.F[1] * sp; v.vz = v.F[2] * sp;
  return v;
}
function fly(v, inp, secs, e, each) {
  let worst = 0;
  for (let i = 0; i < Math.round(secs / DT); i++) {
    const p = typeof inp === 'function' ? inp(v, i * DT) : inp;
    worst = Math.max(worst, J.jetStep(v, p, DT, e));
    if (each) each(v, i * DT);
    if (v.crashed) break;
  }
  return worst;
}
// what the cockpit sends on the take-off roll: throttle up, nose up past the rotation speed, hands off once airborne
const roll = (ab) => (v) => (v.onGround ? { throttle: 1, ab, pitch: v.speed > v.spec.vRot ? 0.8 : 0 } : { throttle: 1, ab, pitch: 0 });

test('the Baaz is a plane-type vehicle kind and an air.js aircraft', () => {
  const s = V.KINDS.fighter;
  assert.ok(s && s.air === 'plane' && s.fighter && s.jet, 'fighter kind');
  assert.strictEqual(A.SPECS.fighter, J.SPEC);
  for (const f of ['len', 'wid', 'hgt', 'span', 'mass', 'hp', 'cam', 'max', 'seatY']) assert.ok(s[f] > 0, f);
  assert.ok(!/heli|chopper/i.test('fighter') && !s.rotor, 'life.js does not take it for the attack helicopter');
});

test('quaternion helpers agree with the Euler angles the game reads', () => {
  const v = J.makeJet(0, 100, 0, 0.7);
  J.Q.ypr(v.q, 0.7, 0.3, -0.5); J.axes(v);
  assert.ok(Math.abs(v.yaw - 0.7) < 1e-9 && Math.abs(v.pitch - 0.3) < 1e-9 && Math.abs(v.bank + 0.5) < 1e-9, `${v.yaw} ${v.pitch} ${v.bank}`);
  // forward of yaw 0 is -z, banked right the right wing is down
  J.Q.ypr(v.q, 0, 0, 0.4); J.axes(v);
  assert.ok(v.F[2] < -0.99 && v.R[1] < 0);
});

test('take-off: lifts off just past the rotation speed, inside the 800 m runway (shorter with the afterburner)', () => {
  for (const ab of [false, true]) {
    const v = J.makeJet(-1000, 5, 0, -Math.PI / 2), s = v.spec;
    let lift = 0, dist = 0;
    fly(v, roll(ab), 14, env(), (pl) => { if (!pl.onGround && !lift) { lift = pl.speed; dist = pl.pos.x + 1000; } });
    assert.ok(lift > s.vRot && lift < s.vRot + 10, `lift-off at ${(lift * KMH).toFixed(0)} km/h`);
    assert.ok(dist > 60 && dist < (ab ? 200 : 400), `${ab ? 'afterburner' : 'military'} take-off run ${dist.toFixed(0)} m`);
    assert.ok(!v.crashed && !v.onGround && v.pos.y > 30, 'climbing away: ' + v.pos.y.toFixed(0));
    assert.ok(Math.abs(v.pos.z) < 1, 'straight down the runway');
  }
});

test('take-off: a slow taxi with the stick back stays on the wheels', () => {
  const v = J.makeJet(0, 5, 0, 0), e = env();
  fly(v, { throttle: 0.2, pitch: 1 }, 30, e);
  assert.ok(v.onGround && v.speed < v.spec.vRot, 'taxiing at ' + (v.speed * KMH).toFixed(0) + ' km/h');
});

test('speed: over 900 km/h on military power, supersonic with the afterburner, never past the top speeds', () => {
  const v = airborne(0, 800, 0, 0, 200), e = env();
  let top = 0;
  fly(v, { throttle: 1 }, 70, e, (pl) => { top = Math.max(top, pl.speed); });
  assert.ok(top * KMH > 900 && top <= v.spec.vmax + 1, 'military top speed ' + (top * KMH).toFixed(0) + ' km/h');
  assert.ok(Math.abs(v.pos.y - 800) < 5, 'hands off it holds its height: ' + v.pos.y.toFixed(1));
  let ab = 0, boom = 0;
  fly(v, { throttle: 1, ab: true }, 60, e, (pl, t) => { ab = Math.max(ab, pl.speed); if (!boom && pl.speed > pl.spec.boom) boom = t; });
  assert.ok(ab > v.spec.boom && ab <= v.spec.vAB + 1, 'afterburner top speed ' + (ab * KMH).toFixed(0) + ' km/h');
  assert.ok(boom > 0 && boom < 30, 'through the sound barrier (sonic boom) after ' + boom.toFixed(1) + ' s');
  assert.ok(v.ab > 0.99, 'afterburner lit');
  // the afterburner only lights at full throttle
  const w = airborne(0, 800, 0, 0, 200);
  fly(w, { throttle: 0.8, ab: true }, 2, e);
  assert.strictEqual(w.ab, 0);
});

test('G limit: a full pull at speed loads up to the limit and no further, a push to the negative limit', () => {
  const v = airborne(0, 1500, 0, 0, 250), e = env();
  let gmax = 0;
  fly(v, { throttle: 1, pitch: 1 }, 4, e, (pl) => { gmax = Math.max(gmax, pl.g); });
  assert.ok(gmax > 8 && gmax <= v.spec.gMax + 0.3, 'max load ' + gmax.toFixed(2) + ' g');
  const w = airborne(0, 1500, 0, 0, 250);
  let gmin = 9;
  fly(w, { throttle: 1, pitch: -1 }, 2, e, (pl) => { gmin = Math.min(gmin, pl.g); });
  assert.ok(gmin < -2 && gmin >= w.spec.gMin - 0.3, 'min load ' + gmin.toFixed(2) + ' g');
});

test('loop: a full pull with the afterburner goes over the top and comes round', () => {
  const v = airborne(0, 1000, 0, 0, 250), e = env();
  let inverted = false, top = 0;
  fly(v, { throttle: 1, ab: true, pitch: 1 }, 16.5, e, (pl) => { if (pl.U[1] < -0.9) inverted = true; top = Math.max(top, pl.pos.y); });
  assert.ok(inverted, 'upside down over the top');
  assert.ok(top > 2000, 'top of the loop ' + top.toFixed(0) + ' m');
  assert.ok(!v.crashed, 'no crash');
  // rolls: full aileron rolls it right round
  const w = airborne(0, 1000, 0, 0, 200);
  let worst = 0;
  fly(w, { throttle: 1, roll: 1 }, 1.6, e, (pl) => { worst = Math.max(worst, -pl.U[1]); });
  assert.ok(worst > 0.9, 'rolled through inverted');
});

test('stall: too slow and pulling it stalls and sinks; nose down and power it flies again', () => {
  const v = airborne(0, 1500, 0, 0, 45), e = env();
  fly(v, { throttle: 0, pitch: 1 }, 1, e);
  assert.ok(v.stall, 'stalled');
  const y0 = v.pos.y;
  fly(v, { throttle: 0, pitch: 1 }, 4, e);
  assert.ok(v.pos.y < y0 - 20, 'sinking: ' + (y0 - v.pos.y).toFixed(1) + ' m');
  fly(v, { throttle: 1, pitch: -0.3 }, 3, e);
  fly(v, { throttle: 1, pitch: 0.4 }, 4, e);
  assert.ok(!v.stall && v.speed > v.spec.vStall, 'flying again at ' + (v.speed * KMH).toFixed(0) + ' km/h');
  assert.ok(!v.crashed && v.pos.y > 600, 'well above the ground: ' + v.pos.y.toFixed(0));
});

test('landing: gear down and gentle it lands and brakes to a stop; wheels up it scrapes; steep it crashes', () => {
  const e = env();
  const v = airborne(0, 25, 0, 0, 78);
  v.gearUp = false; v.gear = 1; v.flapsOn = true; v.flaps = 1;
  let touch = null;
  fly(v, (pl) => (pl.onGround ? { throttle: 0, brake: true } : { throttle: 0.3, pitch: pl.vy < -4 ? 0.3 : pl.vy > -2 ? -0.1 : 0 }), 60, e, (pl) => { if (pl.onGround && !touch) touch = pl.pos.z; });
  assert.ok(v.onGround && !v.crashed && !v.belly, 'landed');
  assert.ok(v.speed < 0.5, 'stopped');
  assert.ok(Math.abs(v.pos.z - touch) < 700, 'rolled out in ' + Math.abs(v.pos.z - touch).toFixed(0) + ' m');
  let hit = 0;
  const c = airborne(0, 10, 0, 0, 75);
  hit = fly(c, (pl) => ({ throttle: 0.3, pitch: pl.vy < -3 ? 0.2 : -0.08 }), 20, e);
  assert.ok(c.belly && c.onGround && !c.crashed && hit > 6, 'belly landing hurts: ' + hit.toFixed(1));
  const d = airborne(0, 300, 0, 0, 200);
  J.Q.ypr(d.q, 0, -0.6, 0); J.axes(d); d.vx = d.F[0] * 200; d.vy = d.F[1] * 200; d.vz = d.F[2] * 200;
  hit = fly(d, { throttle: 1 }, 10, e);
  assert.strictEqual(d.crashed, 'ground'); assert.ok(hit > 20);
  const w = airborne(0, 300, 0, 0, 200);
  J.Q.ypr(w.q, 0, -0.6, 0); J.axes(w); w.vx = w.F[0] * 200; w.vy = w.F[1] * 200; w.vz = w.F[2] * 200;
  fly(w, { throttle: 1 }, 10, env({ ground: () => -8, water: () => 8 }));
  assert.strictEqual(w.crashed, 'water');
});

test('walls: flying low into a building is a crash; taxiing into one just stops', () => {
  const box = { x0: -30, x1: 30, z0: -400, z1: -380, y0: 0, y1: 60 };
  const v = airborne(0, 20, 0, 0, 150);
  const hit = fly(v, { throttle: 1 }, 5, env({ boxes: [box] }));
  assert.strictEqual(v.crashed, 'wall'); assert.ok(hit > 100);
  const t = J.makeJet(0, 5, -360, 0);
  fly(t, { throttle: 0.15 }, 30, env({ boxes: [box] }));
  assert.ok(!t.crashed && t.speed < 1 && t.pos.z > -380, 'stopped at the wall');
});

test('the edge of the map turns the jet back; it never leaves the map', () => {
  const v = airborne(0, 800, 0, Math.PI / 2, 380), e = env(); // heading west (-x) at full speed
  let far = 0;
  fly(v, { throttle: 1, ab: true }, 60, e, (pl) => { far = Math.max(far, Math.abs(pl.pos.x), Math.abs(pl.pos.z)); });
  assert.ok(far < 2600, 'stayed inside: ' + far.toFixed(0));
  assert.ok(Math.hypot(v.pos.x, v.pos.z) < 2600, 'heading back in');
  assert.ok(!v.crashed);
});

test('damage: a badly hit jet wanders off its heading; a dead one goes down', () => {
  const e = env();
  const v = airborne(0, 1200, 0, 0, 220);
  v.health = v.spec.hp * 0.1;
  fly(v, { throttle: 1 }, 10, e);
  assert.ok(Math.abs(v.bank) > 0.05 || Math.abs(v.pitch) > 0.05, 'not straight and level');
  const w = airborne(0, 600, 0, 0, 220);
  w.health = 0;
  fly(w, { throttle: 1, pitch: 1 }, 60, e);
  assert.ok(w.crashed, 'came down: ' + w.crashed);
});

test('AI pilot: chases a circling target into gun range and keeps clear of the ground', () => {
  const e = env({ ground: (x, z) => (Math.hypot(x, z) < 600 ? 60 : 5) });
  const v = airborne(0, 400, 1500, Math.PI, 200);
  const T = { x: 0, y: 700, z: 0, vx: 0, vz: 0 }, out = {};
  let good = 0, first = -1, low = 1e9;
  for (let i = 0; i < 60 * 60; i++) {
    const t = i * DT, a = t * 180 / 1200;
    T.x = Math.cos(a) * 1200; T.z = Math.sin(a) * 1200; T.vx = -Math.sin(a) * 180; T.vz = Math.cos(a) * 180; T.y = 700 + Math.sin(t * 0.3) * 200;
    J.autopilot(v, T.x, T.y, T.z, T.vx, 0, T.vz, e, out);
    J.jetStep(v, out, DT, e);
    low = Math.min(low, v.pos.y - e.ground(v.pos.x, v.pos.z));
    if (out.off < 0.17 && out.dist < 900) { good++; if (first < 0) first = t; }
    assert.ok(!v.crashed, 'no crash at ' + t.toFixed(1));
  }
  assert.ok(first >= 0 && first < 25, 'first gun solution after ' + first.toFixed(1) + ' s');
  assert.ok(good > 300, 'on the target for ' + (good / 60).toFixed(1) + ' s');
  assert.ok(low > 60, 'lowest ' + low.toFixed(0) + ' m above the ground');
  // a target on the ground far away: it dives at it but pulls out
  const w = airborne(0, 300, 0, 0, 250);
  let wl = 1e9;
  for (let i = 0; i < 60 * 30; i++) { J.autopilot(w, 0, 0, -3000, 0, 0, 0, e, out); J.jetStep(w, out, DT, e); wl = Math.min(wl, w.pos.y - e.ground(w.pos.x, w.pos.z)); }
  assert.ok(!w.crashed && wl > 40, 'pulled out ' + wl.toFixed(0) + ' m up');
});

test('lock-on: a target held in the seeker cone locks after the lock time; lost out of the cone or range', () => {
  const sh = { pos: { x: 0, y: 500, z: 0 }, F: [0, 0, -1] };
  const tg = { pos: { x: 30, y: 520, z: -1200 }, alive: true }, side = { pos: { x: 900, y: 500, z: -900 }, alive: true };
  const L = J.newLock();
  let t = 0;
  while (t < J.LOCK.TIME - 0.2) { J.lockStep(L, sh, [side, tg], DT); t += DT; }
  assert.strictEqual(L.target, tg); assert.strictEqual(L.state, 'tracking');
  for (let i = 0; i < 20; i++) J.lockStep(L, sh, [side, tg], DT);
  assert.strictEqual(L.state, 'locked');
  // a short look away keeps it (grace), a long one loses it
  sh.F = [1, 0, 0];
  for (let i = 0; i < 10; i++) J.lockStep(L, sh, [tg], DT);
  assert.strictEqual(L.target, tg);
  for (let i = 0; i < 60; i++) J.lockStep(L, sh, [tg], DT);
  assert.strictEqual(L.state, 'none');
  // out of range, dead, or behind a hill: nothing
  sh.F = [0, 0, -1];
  const far = { pos: { x: 0, y: 500, z: -(J.LOCK.RANGE + 100) }, alive: true }, dead = { pos: { x: 0, y: 500, z: -800 }, alive: false };
  for (let i = 0; i < 120; i++) J.lockStep(L, sh, [far, dead], DT);
  assert.strictEqual(L.state, 'none');
  for (let i = 0; i < 120; i++) J.lockStep(L, sh, [tg], DT, () => false);
  assert.strictEqual(L.state, 'none');
});

test('missiles: a locked heat-seeker runs down a target and fuses; flares can decoy it; unguided it falls', () => {
  const tg = { pos: { x: 0, y: 800, z: -1500 }, vel: { x: 120, y: 0, z: -180 }, alive: true };
  const m = J.makeMissile(0, 790, 0, 0, 0, -230, tg, 7);
  let ev = '', t = 0;
  while (!ev && t < 15) {
    tg.pos.x += tg.vel.x * DT; tg.pos.z += tg.vel.z * DT;
    ev = J.missileStep(m, DT, [], () => 5); t += DT;
  }
  assert.strictEqual(ev, 'hit', 'event ' + ev);
  assert.ok(t < J.MSL.LIFE && t > 1, 'hit after ' + t.toFixed(2) + ' s');
  assert.ok(Math.hypot(m.pos.x - tg.pos.x, m.pos.y - tg.pos.y, m.pos.z - tg.pos.z) < J.MSL.PROX + 1, 'fused close by');
  // a hot flare in front of the seeker takes it
  const tg2 = { pos: { x: 0, y: 800, z: -1500 }, vel: { x: 0, y: 0, z: -150 }, alive: true };
  const flare = { pos: { x: 10, y: 790, z: -1400 }, vel: { x: 0, y: -10, z: -60 }, alive: true, heat: 1 };
  const m2 = J.makeMissile(0, 790, 0, 0, 0, -230, tg2, 3);
  let ev2 = '';
  for (let i = 0; i < 60 * 12 && !ev2; i++) {
    tg2.pos.z += tg2.vel.z * DT; flare.pos.y += flare.vel.y * DT; flare.pos.z += flare.vel.z * DT;
    ev2 = J.missileStep(m2, DT, [flare], () => 5);
  }
  assert.strictEqual(ev2, 'decoy');
  // fired at something behind: the seeker never sees it, the missile flies on and comes down or runs out
  const m3 = J.makeMissile(0, 300, 0, 0, 0, -230, { pos: { x: 0, y: 300, z: 800 }, alive: true }, 1);
  let ev3 = '';
  for (let i = 0; i < 60 * 20 && !ev3; i++) ev3 = J.missileStep(m3, DT, [], () => 5);
  assert.ok(ev3 === 'ground' || ev3 === 'expire', ev3);
  assert.strictEqual(m3.target, null);
});

test('bombs fall ahead of the jet and the HUD pipper predicts where', () => {
  const p = J.bombImpact(0, 205, 0, 0, 0, -200, 5);
  assert.ok(p.z < -600 && p.z > -1500, 'lands ' + (-p.z).toFixed(0) + ' m ahead');
  const b = { pos: { x: 0, y: 205, z: 0 }, vel: { x: 0, y: 0, z: -200 } };
  let t = 0; while (!J.bombStep(b, DT, () => 5)) t += DT;
  assert.ok(Math.abs(b.pos.z - p.z) < 15 && Math.abs(b.pos.y - 5) < 1e-6, `fell at ${b.pos.z.toFixed(0)} vs ${p.z.toFixed(0)}`);
});

test('stores: limited ammo; rearming at a base refills them in a few seconds', () => {
  const st = J.makeStores();
  assert.deepStrictEqual([st.gun, st.msl, st.bomb, st.flare], [J.LOADOUT.gun, J.LOADOUT.msl, J.LOADOUT.bomb, J.LOADOUT.flare]);
  for (let i = 0; i < J.LOADOUT.msl; i++) assert.ok(J.useStore(st, 'msl'));
  assert.ok(!J.useStore(st, 'msl'), 'no missiles left');
  assert.ok(J.useStore(st, 'gun', 100) && st.gun === J.LOADOUT.gun - 100);
  st.flare = 0; st.bomb = 1;
  // away from a base nothing comes back
  for (let i = 0; i < 600; i++) J.rearmStep(st, DT, false);
  assert.strictEqual(st.msl, 0);
  // at a base: full after REARM seconds (not instantly)
  let t = 0, full = false;
  while (!full && t < 20) { full = J.rearmStep(st, DT, true); t += DT; }
  assert.ok(full && t > J.REARM * 0.8 && t < J.REARM + 0.2, 'rearmed in ' + t.toFixed(2) + ' s');
  assert.ok(J.storesFull(st) && st.msl === J.LOADOUT.msl && st.flare === J.LOADOUT.flare);
});

test('take-off run finder: the longest clear straight run with room behind it, on clear land only', () => {
  const cell = 8, nx = 80, nz = 80, free = new Uint8Array(nx * nz);
  // everything blocked but an L: a 300 m run along x at z ~ 100 (with 40 m behind it) and a short 120 m run along z
  const set = (x0, z0, x1, z1) => { for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = (i + 0.5) * cell, z = (j + 0.5) * cell; if (x >= x0 && x <= x1 && z >= z0 && z <= z1) free[j * nx + i] = 1; } };
  set(100, 80, 460, 124); set(40, 200, 80, 330);
  const grid = { x0: 0, z0: 0, cell, nx, nz, free };
  const r = J.findStrip(grid, { cx: 300, cz: 100, minLen: 240, maxLen: 400, back: 40, width: 16 });
  assert.ok(r, 'found one');
  assert.ok(r.len >= 240, 'long enough: ' + r.len);
  const fx = -Math.sin(r.yaw), fz = -Math.cos(r.yaw);
  assert.ok(Math.abs(fz) < 0.2, 'along x');
  for (let d = -40; d <= r.len; d += 4) {
    const x = r.x + fx * d, z = r.z + fz * d, i = Math.floor(x / cell), j = Math.floor(z / cell);
    assert.strictEqual(free[j * nx + i], 1, `clear at ${d} m`);
  }
  assert.strictEqual(J.findStrip(grid, { cx: 0, cz: 0, minLen: 380, maxLen: 420, back: 40 }), null, 'nothing that long');
});
