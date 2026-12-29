// Islands space flight, pure model (run: node --test games/vanguard/test/islands-space.test.js)
// Padma-1 staging, the autopilot's gravity turn to orbit, a stable orbit under time warp, rendezvous and docking,
// the deorbit burn, re-entry heating, parachutes and a splashdown placed in the sea by the islands.
const test = require('node:test');
const assert = require('node:assert');

require('../js/islands/world.js');
require('../js/islands/space.js');
const S = globalThis.VG.Space, I = globalThis.VG.Islands, PL = S.PL;
const DT = 1 / 60;

function run(f, secs, inp, st, until) {
  const seen = [];
  for (let i = 0; i < Math.round(secs / DT); i++) {
    S.step(f, typeof inp === 'function' ? inp(f) : inp || {}, DT, st);
    for (const e of f.ev) seen.push(e);
    f.ev.length = 0;
    if (until && until(f)) break;
  }
  return seen;
}
function toOrbit() {
  const f = S.newFlight(24); f.phase = 'count'; f.t = 0;
  const ev = run(f, 600, {}, null, (q) => q.mode === 'idle' && q.phase === 'orbit');
  return { f, ev };
}

test('liftoff mass, thrust to weight and staging order', () => {
  const f = S.newFlight(0);
  const m = S.mass(f);
  assert.ok(m > 80000 && m < 110000, 'liftoff mass ' + m);
  f.phase = 'climb';
  const e = S.engines(f);
  const twr = (e.F0) / (m * PL.G0);
  assert.ok(twr > 1.6 && twr < 2.8, 'sea-level thrust to weight ' + twr.toFixed(2));
  assert.strictEqual(S.stage(f), 'boosters');
  assert.strictEqual(S.stage(f), 'stage1');
  assert.strictEqual(S.stage(f), 'fairing');
  assert.strictEqual(S.stage(f), 'capsule');
  assert.strictEqual(f.stage, 3);
  assert.strictEqual(S.mass(f), S.STG.capsule);
});

test('countdown, ignition hold, liftoff', () => {
  const f = S.newFlight(24); f.phase = 'count'; f.t = 0;
  const ev = run(f, 12, {});
  assert.deepStrictEqual(ev.filter(e => e === 'ignite' || e === 'liftoff'), ['ignite']);
  assert.ok(Math.abs(f.alt - 24) < 0.01, 'held on the pad while igniting');
  run(f, 4, {});
  assert.strictEqual(f.phase, 'climb');
  assert.ok(f.alt > 30, 'climbing');
});

test('the autopilot flies a gravity turn past the Karman line into orbit', () => {
  const { f, ev } = toOrbit();
  for (const e of ['ignite', 'liftoff', 'maxq', 'boosters', 'meco', 'fairing', 'karman', 'stage1', 'orbit']) assert.ok(ev.includes(e), 'event ' + e + ' in ' + ev.join(','));
  assert.ok(ev.indexOf('boosters') < ev.indexOf('karman'), 'boosters drop before space');
  assert.strictEqual(f.phase, 'orbit');
  assert.ok(f.peri > 90e3 && f.apo < 200e3, 'orbit ' + (f.peri / 1000).toFixed(0) + ' x ' + (f.apo / 1000).toFixed(0) + ' km');
  assert.ok(f.maxQ > 15000 && f.maxQ < 80000, 'max Q ' + f.maxQ);
  assert.ok(f.up > 2500, 'upper stage keeps propellant for the station and the way home: ' + f.up);
  assert.ok(f.met < 420, 'orbit within 7 minutes of flight: ' + f.met);
});

test('the orbit is stable for a full revolution at x50 warp', () => {
  const { f } = toOrbit();
  S.elements(f);
  const a0 = f.apo, p0 = f.peri, T = f.period;
  assert.ok(T > 1500 && T < 4000, 'period ' + T);
  f.warp = 50;
  run(f, T / 50 + 2, {});
  S.elements(f);
  assert.strictEqual(f.phase, 'orbit');
  assert.ok(Math.abs(f.apo - a0) < 3000 && Math.abs(f.peri - p0) < 3000, 'apo/peri drift ' + (f.apo - a0).toFixed(0) + ' / ' + (f.peri - p0).toFixed(0));
  assert.ok(Math.abs(f.alt - S.elements(f).alt) < 1 && isFinite(f.x) && isFinite(f.vx));
});

test('rendezvous autopilot docks with the station', () => {
  const { f } = toOrbit();
  S.elements(f);
  const st = S.station(f.r, f.theta + 6000 / f.r);
  f.mode = 'rdv';
  run(f, 400, {}, st, (q) => q.mode === 'idle');
  const r = S.rendezvous(f, st);
  assert.ok(r.docked, 'close and slow: ' + r.d.toFixed(1) + ' m, ' + r.rel.toFixed(2) + ' m/s');
});

test('deorbit, re-entry heating, parachutes, splashdown at a gentle speed', () => {
  const { f } = toOrbit();
  f.mode = 'deorbit';
  let hot = 0, ev = [];
  for (let i = 0; i < 60 * 4000 && f.phase !== 'splash' && f.phase !== 'crash'; i++) {
    f.warp = f.alt > 70e3 && f.thr === 0 ? 25 : 4;
    S.step(f, {}, DT); hot = Math.max(hot, f.heat); ev.push(...f.ev); f.ev.length = 0;
  }
  for (const e of ['deorbited', 'capsule', 'entry', 'drogue', 'main', 'splash']) assert.ok(ev.includes(e), 'event ' + e);
  assert.strictEqual(f.phase, 'splash');
  assert.ok(f.landV < 12, 'landing speed ' + f.landV);
  assert.ok(hot > 0.5, 're-entry heats the shield: ' + hot);
});

test('launch escape: the capsule leaves the rocket and lands under its chutes', () => {
  const f = S.newFlight(24); f.phase = 'count'; f.t = 0;
  run(f, 30, {});
  assert.ok(f.alt > 1500 && f.stage === 0);
  S.step(f, { abort: true }, DT); assert.strictEqual(f.stage, 3); assert.ok(f.ev.includes('abort')); f.ev.length = 0;
  run(f, 900, {}, null, (q) => q.phase === 'splash' || q.phase === 'crash');
  assert.strictEqual(f.phase, 'splash'); assert.ok(f.landV < 12);
});

test('the splashdown point is open sea inside the map, and the return mapping lands there', () => {
  const t = S.splashTarget(I);
  assert.ok(I.heightAt(t.x, t.z) < -3, 'deep water');
  assert.ok(t.x < I.BOUNDS.x1 - 200 && t.x > I.BOUNDS.x0 + 200 && t.z < I.BOUNDS.z1 - 200 && t.z > I.BOUNDS.z0 + 200);
  // a capsule falling through 32 km: the runtime puts it D (predicted) short of the target
  const { f } = toOrbit();
  f.mode = 'deorbit';
  for (let i = 0; i < 60 * 3000 && !(f.stage === 3 && f.alt < PL.SWAP && f.vr < 0); i++) { f.warp = f.alt > 70e3 && f.thr === 0 ? 25 : 4; S.step(f, {}, DT); f.ev.length = 0; }
  S.elements(f);
  const D = S.predictDown(f), s0 = f.down;
  for (let i = 0; i < 60 * 3000 && f.phase !== 'splash'; i++) { f.warp = 4; S.step(f, {}, DT); f.ev.length = 0; }
  const x = t.x - (D - (f.down - s0)) * 0.25;
  assert.ok(Math.abs(x - t.x) < 150, 'lands ' + (x - t.x).toFixed(0) + ' m from the target');
  assert.ok(I.heightAt(x, t.z) < -1.2, 'in the sea');
});
