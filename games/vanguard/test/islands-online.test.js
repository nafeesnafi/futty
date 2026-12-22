// Islands online, pure part (run: node --test games/vanguard/test/islands-online.test.js)
// State packing (quantization error bounds), interpolation, vehicle ownership hand-over and conflicts.
const test = require('node:test');
const assert = require('node:assert');

require('../js/islands/online.js');
const IO = globalThis.VG.IslandsOnline;

const close = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= eps + 1e-9, `${msg || ''} ${a} vs ${b} (±${eps})`);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const st = (o) => Object.assign({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, vx: 0, vy: 0, vz: 0, aux: 0, speed: 0, health: 100, ground: true, afloat: false, sunk: false, drv: false }, o);

test('vehicle state packs to whole numbers and back within the quantization steps', () => {
  let seed = 7; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 500; i++) {
    const s = st({ x: (r() - 0.5) * 5200, y: (r() - 0.3) * 900, z: (r() - 0.5) * 5200, rx: (r() - 0.5) * 1.2, ry: (r() - 0.5) * 40, rz: (r() - 0.5) * 2,
      vx: (r() - 0.5) * 140, vy: (r() - 0.5) * 60, vz: (r() - 0.5) * 140, aux: r() * 2 - 1, speed: (r() - 0.5) * 140, health: r() * 220,
      ground: r() < 0.5, afloat: r() < 0.5, sunk: r() < 0.2, drv: r() < 0.5 });
    const a = IO.pack(s);
    assert.ok(a.every(Number.isInteger), 'all integers');
    const json = JSON.parse(JSON.stringify(a)); // what goes over the wire
    const u = IO.unpack(json);
    for (const f of ['x', 'y', 'z']) close(u[f], s[f], 0.5 / IO.Q.pos, f);
    for (const f of ['rx', 'rz']) close(u[f], s[f], 0.5 / IO.Q.ang, f);
    close(wrap(u.ry - s.ry), 0, 0.5 / IO.Q.ang + 1e-6, 'yaw (wrapped)');
    for (const f of ['vx', 'vy', 'vz', 'speed']) close(u[f], s[f], 0.5 / IO.Q.vel, f);
    close(u.aux, s.aux, 0.5 / IO.Q.aux, 'aux');
    assert.ok(u.health >= s.health && u.health - s.health < 1, 'health rounds up (a live vehicle never reads as dead)');
    for (const f of ['ground', 'afloat', 'sunk', 'drv']) assert.strictEqual(u[f], s[f], f);
  }
  // bad input
  assert.strictEqual(IO.unpack(null), null);
  assert.strictEqual(IO.unpack([1, 2, 3]), null);
  const junk = IO.unpack(['a', null, {}, 1, 2, 3, 4, 5, 6, 7, 8, -5, 'x']);
  assert.ok(Object.values(junk).every(v => typeof v === 'boolean' || Number.isFinite(v)), 'junk becomes finite numbers');
  assert.strictEqual(junk.health, 0);
});

test('a packed vehicle state is small (bandwidth)', () => {
  const a = IO.pack(st({ x: -2345.678, y: 123.456, z: 2011.11, rx: 0.12, ry: -2.9, rz: -0.33, vx: 33.3, vy: -4.4, vz: -21.9, aux: 0.75, speed: 39.1, health: 87.2, drv: true }));
  const bytes = JSON.stringify(['car@1234,-567', a]).length;
  assert.ok(bytes < 110, `one vehicle entry is ${bytes} bytes`);
  // 4 players x 12 Hz x one vehicle each, relayed by the host to 3 others: well under 100 kB/s
  assert.ok(bytes * 12 * 4 * 3 < 100 * 1024);
});

test('soldier state round trip and clamping', () => {
  const m = { x: 812.3456, y: 4.321, z: -1520.987, yaw: 7.5, pitch: -0.4321, h: 1.42, w: 2, alive: true, health: 67.4, lean: -0.55, veh: 'jeep@12,34' };
  const u = IO.unpackMe(JSON.parse(JSON.stringify(IO.packMe(m))));
  close(u.x, m.x, 0.005); close(u.y, m.y, 0.005); close(u.z, m.z, 0.005);
  close(wrap(u.yaw - m.yaw), 0, 0.0006); close(u.pitch, m.pitch, 0.0006); close(u.h, 1.42, 0.005);
  assert.strictEqual(u.w, 2); assert.strictEqual(u.alive, true); assert.strictEqual(u.health, 67); close(u.lean, -0.55, 0.005);
  assert.strictEqual(u.veh, 'jeep@12,34');
  const on = IO.unpackMe(IO.packMe({ x: 0, y: 0, z: 0, alive: false, health: -5 }));
  assert.strictEqual(on.veh, 0); assert.strictEqual(on.alive, false); assert.strictEqual(on.health, 0); close(on.h, 1.8, 0.01);
  const bad = IO.unpackMe([NaN, 'x', null, 1e9, 99, 99, -3, 1, 9999, 7, { evil: 1 }]);
  assert.ok(bad.pitch <= 1.6 && bad.h <= 2.2 && bad.health <= 200 && bad.lean <= 1 && bad.w >= 0 && bad.veh === 0);
  assert.strictEqual(IO.unpackMe('nope'), null);
});

test('interpolation: between samples, extrapolated a little past the newest, shortest way round for angles', () => {
  const b = IO.newBuf();
  assert.strictEqual(IO.sampleAt(b, 0), null);
  IO.pushSample(b, 1000, st({ x: 0, z: 0, vx: 10, ry: 3.1 }));
  IO.pushSample(b, 1100, st({ x: 1, z: 0, vx: 10, ry: -3.1 }));
  const mid = IO.sampleAt(b, 1050);
  close(mid.x, 0.5, 1e-9, 'halfway');
  assert.ok(Math.abs(wrap(mid.ry - Math.PI)) < 0.01, 'yaw goes across ±π, not the long way round');
  close(IO.sampleAt(b, 900).x, 0, 1e-9, 'before the first sample: the first');
  close(IO.sampleAt(b, 1200).x, 1 + 10 * 0.1, 1e-9, 'extrapolated 100 ms');
  close(IO.sampleAt(b, 5000).x, 1 + 10 * IO.EXTRA / 1000, 1e-9, 'extrapolation is capped');
  // a jump (respawned wreck) is not swept across the map
  IO.pushSample(b, 1200, st({ x: 500, z: 0 }));
  close(IO.sampleAt(b, 1150).x, 500, 1e-9, 'teleport');
  // out-of-order / equal stamps stay increasing; the buffer stays short
  for (let i = 0; i < 30; i++) IO.pushSample(b, 1200, st({ x: 500 + i }));
  assert.ok(b.s.length <= 10);
  for (let i = 1; i < b.s.length; i++) assert.ok(b.s[i].t > b.s[i - 1].t);
});

test('interpolated motion of a car driving at 12 Hz with jitter stays close to the true path', () => {
  const b = IO.newBuf(), truth = (t) => ({ x: 20 * t / 1000, z: 5 * Math.sin(t / 700) });
  let seed = 3; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const packets = [];
  for (let t = 0; t <= 3000; t += 1000 / 12) {
    const p = truth(t), q = IO.unpack(IO.pack(st({ x: p.x, z: p.z, vx: 20, vz: 5 / 0.7 * Math.cos(t / 700) })));
    packets.push({ at: t + 40 + r() * 30, q }); // network delay 40-70 ms
  }
  packets.sort((a, b) => a.at - b.at);
  let worst = 0, i = 0;
  for (let now = 0; now < 3000; now += 7) { // frames: receive what has arrived, then draw
    while (i < packets.length && packets[i].at <= now) { IO.pushSample(b, packets[i].at, packets[i].q); i++; }
    if (now < 400) continue;
    const s = IO.sampleAt(b, now - IO.DELAY), p = truth(now - IO.DELAY - 55);
    worst = Math.max(worst, Math.hypot(s.x - p.x, s.z - p.z));
  }
  assert.ok(worst < 0.6, `worst error ${worst.toFixed(3)} m`);
});

test('ownership: first claim wins, the loser is told who has it; releasing hands it over', () => {
  const tab = IO.newTable(), live = () => true;
  assert.deepStrictEqual(IO.claim(tab, 'car@1,2', 'h', 0, live), { ok: true, owner: 'h' });
  assert.deepStrictEqual(IO.claim(tab, 'car@1,2', 'p1', 10, live), { ok: false, owner: 'h' }, 'second driver refused');
  assert.ok(IO.claim(tab, 'car@1,2', 'h', 20, live).ok, 'the owner may claim again');
  assert.ok(!IO.release(tab, 'car@1,2', 'p1', 30), 'only the owner releases');
  assert.ok(IO.release(tab, 'car@1,2', 'h', 30));
  assert.strictEqual(tab['car@1,2'].owner, 'h', 'still streaming while it coasts');
  assert.ok(IO.claim(tab, 'car@1,2', 'p1', 40, live).ok, 'a vehicle its driver got out of can be taken at once');
  assert.ok(!IO.free(tab, 'car@1,2', 'h'), 'the old owner can no longer free it');
  assert.ok(!IO.free(tab, 'car@1,2', 'p1'), 'cannot free while driving');
  IO.release(tab, 'car@1,2', 'p1', 50);
  assert.ok(IO.free(tab, 'car@1,2', 'p1'));
  assert.strictEqual(tab['car@1,2'], undefined);
});

test('ownership: a driver who left or went silent loses the vehicle; leaving frees all of theirs', () => {
  const tab = IO.newTable();
  IO.claim(tab, 'jeep@0,0', 'p1', 0, () => true);
  IO.claim(tab, 'heli@5,5', 'p1', 0, () => true);
  IO.claim(tab, 'car@9,9', 'p2', 0, () => true);
  assert.ok(!IO.claim(tab, 'jeep@0,0', 'h', 1000, () => true).ok);
  assert.ok(IO.claim(tab, 'jeep@0,0', 'h', 1000, (id) => id !== 'p1').ok, 'owner left');
  IO.heard(tab, 'car@9,9', 'p2', 5000);
  assert.ok(!IO.claim(tab, 'car@9,9', 'h', 5000 + IO.STALE - 1, () => true).ok, 'heard recently');
  assert.ok(IO.claim(tab, 'car@9,9', 'h', 5000 + IO.STALE + 1, () => true).ok, 'silent too long');
  assert.deepStrictEqual(IO.dropPlayer(tab, 'p1'), ['heli@5,5']);
  assert.deepStrictEqual(Object.keys(tab).sort(), ['car@9,9', 'jeep@0,0']);
});

test('simultaneous enter: replaying claims in arrival order gives exactly one driver', () => {
  for (let trial = 0; trial < 50; trial++) {
    const tab = IO.newTable(), players = ['h', 'p1', 'p2', 'p3'].sort(() => Math.random() - 0.5);
    const wins = players.map((p, i) => IO.claim(tab, 'car@0,0', p, i, () => true)).filter(r => r.ok);
    assert.strictEqual(wins.length, 1);
    assert.strictEqual(wins[0].owner, players[0]);
  }
});

test('which vehicle damage is shared, relay thinning, keys', () => {
  assert.ok(IO.shareDamage('bullet', false) && IO.shareDamage('bullet', true));
  assert.ok(IO.shareDamage('crash', true) && !IO.shareDamage('crash', false));
  assert.ok(IO.shareDamage('land', true) && !IO.shareDamage('land', false));
  assert.ok(!IO.shareDamage('explosion', true) && !IO.shareDamage('sync', true));
  assert.ok([1, 2, 3, 4, 5].every(n => IO.relayKeep(100, n)));
  assert.deepStrictEqual([1, 2, 3, 4, 5, 6, 7, 8].filter(n => IO.relayKeep(2000, n)), [4, 8]);
  assert.strictEqual(IO.keyFor('car', 10.4, -3.6), 'car@10,-4');
  const k = IO.dynKey('p2', 3, 'cng');
  assert.strictEqual(IO.dynKind(k), 'cng');
  assert.strictEqual(IO.dynKind('car@1,2'), null);
  assert.strictEqual(IO.dynKind('a~b~<img>'), null);
});
