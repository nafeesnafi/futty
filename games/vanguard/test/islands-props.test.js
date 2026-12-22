// Islands physics, pure part (run: node --test games/vanguard/test/islands-props.test.js)
// Ragdolls, prop rigid bodies, explosions and chain reactions run in node exactly as in the browser.
const test = require('node:test');
const assert = require('node:assert');

require('../js/islands/world.js');
require('../js/islands/props.js');
const I = globalThis.VG.Islands, X = globalThis.VG.IslandPhys, R = X.Rag;

// a bumpy test ground and a crate-sized box to fall on
const bumpy = (x, z) => 0.4 * Math.sin(x * 0.7) * Math.cos(z * 0.5) + 0.05 * x;
const box = { x0: 1.2, x1: 2.2, z0: -0.5, z1: 0.5, y0: -5, y1: 1.6 };
const envRag = { ground: (x, z) => bumpy(x, z), boxes: () => [box] };

function limbErr(rd) {
  let worst = 0;
  for (const [a, b, len] of R.LIMBS) {
    const d = Math.hypot(rd.p[a * 3] - rd.p[b * 3], rd.p[a * 3 + 1] - rd.p[b * 3 + 1], rd.p[a * 3 + 2] - rd.p[b * 3 + 2]);
    worst = Math.max(worst, Math.abs(d - len) / len);
  }
  return worst;
}
function belowGround(rd, ground) {
  let worst = 0;
  for (let i = 0; i < R.NP; i++) {
    const x = rd.p[i * 3], y = rd.p[i * 3 + 1], z = rd.p[i * 3 + 2];
    worst = Math.max(worst, ground(x, z) + R.RP[i][5] - y);
  }
  return worst;
}

test('ragdoll limbs keep their length while tumbling', () => {
  for (const [vx, vy, vz] of [[6, 4, 0], [-3, 8, 5], [0, -7, 2], [14, 2, -9]]) {
    const rd = R.ragNew(R.ragStand(0, bumpy(0, 0), 0, 0.7), [vx, vy, vz]);
    R.ragPush(rd, 0, 1.6, 0, vx * 2, 2, vz * 2, 0.6); // a shot to the head on top
    let worst = 0;
    for (let f = 0; f < 240; f++) { R.ragStep(rd, 1 / 60, envRag); worst = Math.max(worst, limbErr(rd)); }
    assert.ok(worst < 0.05, `limb length error ${(worst * 100).toFixed(1)}%`);
  }
});

test('ragdoll settles on the terrain, asleep, never below the ground', () => {
  const rd = R.ragNew(R.ragStand(-1, bumpy(-1, 0) + 0.5, 0, 2.1), [3, 5, 1]);
  let worst = -1;
  for (let f = 0; f < 60 * 8 && !rd.sleep; f++) { R.ragStep(rd, 1 / 60, envRag); worst = Math.max(worst, belowGround(rd, bumpy)); }
  assert.ok(rd.sleep, 'came to rest');
  assert.ok(worst < 0.03, 'below ground by ' + worst.toFixed(3));
  // lying, not standing: the head is low
  const hy = rd.p[R.PI.head * 3 + 1] - bumpy(rd.p[R.PI.head * 3], rd.p[R.PI.head * 3 + 2]);
  assert.ok(hy < 1.0, 'head height ' + hy.toFixed(2));
  for (const v of rd.p) assert.ok(Number.isFinite(v));
});

test('ragdoll on real island terrain stays above the ground', () => {
  const ar = I.zones.find(z => z.kind === 'army');
  const g = (x, z, y) => I.groundAt(x, z, y);
  const rd = R.ragNew(R.ragStand(ar.x, g(ar.x, ar.z), ar.z, 0), [0, 6, -9]);
  for (let f = 0; f < 600 && !rd.sleep; f++) R.ragStep(rd, 1 / 60, { ground: g });
  assert.ok(rd.sleep);
  assert.ok(belowGround(rd, (x, z) => g(x, z)) < 0.03);
});

test('explosion damage falls off with distance and is zero outside the radius', () => {
  let last = Infinity;
  for (let d = 0; d <= 10; d += 0.5) {
    const k = X.falloff(d, 8);
    assert.ok(k <= last + 1e-12 && k >= 0, 'monotonic at ' + d);
    last = k;
  }
  assert.strictEqual(X.falloff(0, 8), 1);
  assert.strictEqual(X.falloff(8, 8), 0);
  assert.strictEqual(X.falloff(12, 8), 0);
  // the same through the sim: closer barrels take more damage
  const sim = X.makeSim({ floor: () => 0 });
  const near = sim.add('barrel', 2, 0, 0, 0), mid = sim.add('barrel', 5, 0, 0, 0), far = sim.add('barrel', 30, 0, 0, 0);
  near.hp = mid.hp = far.hp = 1000;
  sim.explode(0, 0.5, 0, { radius: 8, power: 10, dmg: 100 });
  assert.ok(1000 - near.hp > 1000 - mid.hp && 1000 - mid.hp > 0, 'falloff in the sim');
  assert.strictEqual(far.hp, 1000, 'out of range');
  assert.ok(near.vx > mid.vx && mid.vx > 0 && near.vy > 0, 'thrown away and up');
});

test('barrels chain-react with a short delay, one after another', () => {
  const sim = X.makeSim({ floor: () => 0 });
  const line = [0, 2.5, 5, 7.5, 10].map(x => sim.add('barrel', x, 0, 0, 0));
  const far = sim.add('barrel', 40, 0, 0, 0);
  const booms = [];
  sim.onBoom = (x) => booms.push({ x, t: sim.time });
  sim.hit(line[0], 100, 0, 0, 0, null);
  assert.strictEqual(booms.length, 0, 'not instantly');
  for (let f = 0; f < 240; f++) sim.step(1 / 60);
  assert.strictEqual(booms.length, 5, 'every barrel in the line went off');
  for (let i = 1; i < booms.length; i++) assert.ok(booms[i].t >= booms[i - 1].t, 'in order');
  assert.ok(booms[1].t - booms[0].t > 0.1 && booms[4].t - booms[0].t > 0.4, 'the chain takes a moment');
  assert.ok(!far.dead && far.hp === far.def.hp, 'far barrel untouched');
  assert.ok(line.every(b => b.dead));
});

test('crates break when shot enough; bullets push them', () => {
  const sim = X.makeSim({ floor: () => 0 });
  const c = sim.add('crate', 0, 0, 0, 0);
  let broke = 0; sim.onBreak = () => broke++;
  sim.hit(c, 10, 1.2, 0, 0);
  assert.ok(!c.dead && c.vx > 0 && !c.sleep, 'nudged and awake');
  sim.hit(c, 30, 1, 0, 0);
  assert.ok(c.dead && broke === 1, 'broken');
});

test('prop rigid bodies thrown by a blast come to rest on the ground, upright or on their side', () => {
  const ground = (x, z) => 0.03 * x + 0.02 * z;
  const boxes = [{ x0: 4, x1: 6, z0: -1, z1: 1, y0: -1, y1: 0.8 + 0.03 * 5 }];
  const q = (x0, z0, x1, z1) => boxes.filter(b => b.x1 >= x0 && b.x0 <= x1 && b.z1 >= z0 && b.z0 <= z1);
  const env = { floor: X.floorWith(ground, q), boxes: q };
  const sim = X.makeSim(env, 7);
  const types = ['barrel', 'drum', 'lpg', 'crate', 'jerrycan', 'crate', 'barrel', 'jerrycan'];
  const ps = types.map((t, i) => sim.add(t, Math.cos(i) * 2, ground(Math.cos(i) * 2, Math.sin(i) * 2), Math.sin(i) * 2, i));
  for (const p of ps) p.hp = 1e9; // no chain: this is about motion
  sim.explode(0, 0.2, 0, { radius: 8, power: 15, dmg: 10 });
  assert.ok(sim.awake() === ps.length, 'all thrown');
  let maxH = 0;
  for (let f = 0; f < 60 * 20 && sim.awake(); f++) { sim.step(1 / 60); for (const p of ps) maxH = Math.max(maxH, p.y); }
  assert.ok(maxH > 1.2, 'they flew (max ' + maxH.toFixed(2) + ' m)');
  assert.strictEqual(sim.awake(), 0, 'all asleep');
  const v = [0, 0, 0];
  for (const p of ps) {
    // resting: some contact sample touches its support and none sinks into it
    let touch = 1e9, sink = 0;
    for (const lp of p.def.pts) {
      X.qrot(p.q, lp[0], lp[1], lp[2], v);
      const x = p.x + v[0], y = p.y + v[1], z = p.z + v[2], f = env.floor(x, z, y + 0.3);
      touch = Math.min(touch, y - f); sink = Math.max(sink, f - y);
    }
    assert.ok(touch < 0.06, `${p.type} touches its support (gap ${touch.toFixed(3)})`);
    assert.ok(sink < 0.05, `${p.type} does not sink in (${sink.toFixed(3)})`);
    assert.ok([p.x, p.y, p.z, ...p.q].every(Number.isFinite));
  }
});

test('floating props bob at the sea surface instead of sinking', () => {
  const env = { floor: () => -6, water: () => 0 };
  const sim = X.makeSim(env, 3);
  const b = sim.add('barrel', 0, 2, 0, 0);
  let splashes = 0; sim.onSplash = () => splashes++;
  X.wake(b);
  for (let f = 0; f < 60 * 15; f++) sim.step(1 / 60);
  assert.ok(splashes >= 1, 'splashed in');
  assert.ok(b.y > -0.6 && b.y < 0.4, 'floating at ' + b.y.toFixed(2));
});

test('a blast shatters only crates right next to it; the rest are thrown', () => {
  const sim = X.makeSim({ floor: () => 0 }, 11);
  const close = sim.add('crate', 0.8, 0, 0, 0), mid = sim.add('crate', 4, 0, 0, 0);
  let broke = 0; sim.onBreak = () => broke++;
  sim.explode(0, 0.3, 0, X.TYPES.barrel.ex);
  assert.ok(close.dead && broke === 1, 'the close one shattered');
  assert.ok(!mid.dead && mid.vx > 1 && mid.vy > 0, 'the other one flies');
  for (let f = 0; f < 600 && sim.awake(); f++) sim.step(1 / 60);
  assert.ok(mid.sleep && mid.x > 5, 'and lands further away (' + mid.x.toFixed(1) + ' m)');
});
