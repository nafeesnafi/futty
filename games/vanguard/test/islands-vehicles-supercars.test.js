// Islands supercars: specs and handling of the four high-end kinds (run: node --test games/vanguard/test/islands-vehicles-supercars.test.js)
const test = require('node:test');
const assert = require('node:assert');

require('../js/islands/vehicles.js');
const V = globalThis.VG.Vehicles;
const DT = 1 / 60;
const flat = { ground: () => 0, water: () => -1, waveAt: () => 0, boxes: () => [], vehicles: [] };
const KINDS = ['hypercar', 'racecar', 'offroader', 'luxsuv'];
const drive = (k, secs, inp) => { const v = V.makeState(k, 0, 0, 0, 0); for (let i = 0; i < secs / DT; i++) V.step(v, inp || { throttle: 1 }, DT, flat); return v; };

test('the four supercars have full specs, names and engine voices', () => {
  for (const k of KINDS) {
    const s = V.KINDS[k];
    assert.ok(s && s.supercar && !s.boat, k);
    for (const f of ['max', 'acc', 'brake', 'rev', 'turn', 'grip', 'len', 'wid', 'hgt', 'wb', 'track', 'cam', 'mass', 'hp', 'wheelR']) assert.ok(s[f] > 0, k + '.' + f);
    assert.ok(s.name && s.bn, k + ' names');
    for (const f of ['base', 'gears', 'lfo', 'vol', 'range']) assert.ok(s.snd[f] > 0, k + '.snd.' + f);
  }
  // engines sound different
  assert.strictEqual(new Set(KINDS.map(k => V.KINDS[k].snd.base)).size, 4);
});

test('top speeds: hypercar about 400 km/h, racer about 330, both far above the saloon', () => {
  assert.ok(Math.abs(V.KINDS.hypercar.max * 3.6 - 400) < 5);
  assert.ok(Math.abs(V.KINDS.racecar.max * 3.6 - 330) < 5);
  const h = drive('hypercar', 60), r = drive('racecar', 60);
  assert.ok(h.speed > h.spec.max * 0.85 && h.speed <= h.spec.max + 1e-6, 'hypercar ' + (h.speed * 3.6).toFixed(0));
  assert.ok(r.speed > r.spec.max * 0.85, 'racer ' + (r.speed * 3.6).toFixed(0));
  for (const k of ['offroader', 'luxsuv']) { const v = drive(k, 40); assert.ok(v.speed > v.spec.max * 0.85, k); }
});

test('the hypercar out-accelerates the saloon car and the 4x4s', () => {
  const t100 = (k) => { const v = V.makeState(k, 0, 0, 0, 0); for (let i = 1; i < 2000; i++) { V.step(v, { throttle: 1 }, DT, flat); if (v.speed >= 27.8) return i * DT; } return 99; };
  const h = t100('hypercar'), c = t100('car'), o = t100('offroader');
  assert.ok(h < 2.6, '0-100 ' + h.toFixed(2));
  assert.ok(h < c && h < o && t100('racecar') < c);
});

test('the racer grips harder than the SUV: a sideways slide dies out faster', () => {
  const slide = (k) => { const v = V.makeState(k, 0, 0, 0, 0); v.vz = -20; v.vx = 8; for (let i = 0; i < 12; i++) V.step(v, { throttle: 0.3 }, DT, flat); return Math.abs(v.vx); };
  assert.ok(slide('racecar') < slide('luxsuv') * 0.8, slide('racecar') + ' vs ' + slide('luxsuv'));
});

test('the 4x4s are heavy and tough; brakes stop the hypercar from top speed', () => {
  for (const k of ['offroader', 'luxsuv']) { assert.ok(V.KINDS[k].mass > V.KINDS.car.mass * 1.8 && V.KINDS[k].hp > V.KINDS.car.hp && V.KINDS[k].rough, k); }
  const v = drive('hypercar', 40);
  let t = 0; while (v.speed > 0.5 && t < 10) { V.step(v, { throttle: -1 }, DT, flat); t += DT; }
  assert.ok(t < 6, 'stops in ' + t.toFixed(1) + ' s');
});

test('street craft: van rickshaw and road bicycle are pedal-powered, the bicycle is quicker than the rickshaw', () => {
  for (const k of ['van', 'bicycle', 'rickshaw', 'cng']) assert.ok(V.KINDS[k].craft, k + ' uses the detailed model');
  for (const k of ['van', 'bicycle']) {
    const s = V.KINDS[k];
    for (const f of ['max', 'acc', 'brake', 'turn', 'grip', 'len', 'wid', 'hgt', 'wb', 'track', 'cam', 'mass', 'hp', 'wheelR']) assert.ok(s[f] > 0, k + '.' + f);
    assert.ok(s.pedal && s.name && s.bn, k);
    const v = drive(k, 40); assert.ok(v.speed > s.max * 0.85 && v.speed <= s.max + 1e-6, k + ' ' + v.speed.toFixed(1));
  }
  assert.ok(V.KINDS.van.push && V.KINDS.bicycle.sandSlow);
  assert.ok(V.KINDS.bicycle.max > V.KINDS.rickshaw.max * 1.5 && V.KINDS.van.max < V.KINDS.rickshaw.max);
});
