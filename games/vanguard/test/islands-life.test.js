// Islands life, pure decision logic (run: node --test games/vanguard/test/islands-life.test.js)
// Lanes (drive on the left), following distance, the trouble level, the response table, the spawn ring, caps.
const test = require('node:test');
const assert = require('node:assert');

require('../js/islands/world.js');
require('../js/islands/vehicles.js');
require('../js/islands/life.js');
const VG = globalThis.VG, I = VG.Islands, L = VG.Life, V = VG.Vehicles;

test('module loads in node and registers no runtime hook there', () => {
  assert.ok(L && typeof L.buildNet === 'function' && typeof L.troubleEvent === 'function');
  assert.ok(!I.hooks.find(h => h.name === 'life'), 'the hook is browser only');
});

test('lane target is on the LEFT half of the road, whichever way you drive', () => {
  const lane = L.makeLane([[0, 0], [50, 0], [100, 0]], { width: 10 });
  for (const dir of [1, -1]) for (const s of [10, 40, 75]) {
    const t = L.laneTarget(lane, s, dir, 8);
    const p = L.pointAt(lane, s + dir * 8);
    const left = L.lateral(t[0], t[1], p[0], p[1], p[2] * dir, p[3] * dir);
    assert.ok(left > 0 && left <= lane.width / 2, `dir ${dir} s ${s}: left offset ${left}`);
    assert.ok(Math.abs(left - lane.width / 4) < 1e-6);
  }
  // facing +x the left hand is -z (three.js: facing -z the right hand is +x)
  const t = L.laneTarget(lane, 20, 1, 5);
  assert.ok(t[1] < 0, 'going +x, the left lane is at -z');
  // a bent road: the target stays left of the local direction
  const bent = L.makeLane([[0, 0], [0, -40], [40, -40]], { width: 8 });
  for (let s = 2; s < bent.len - 2; s += 7) {
    const tt = L.laneTarget(bent, s, 1, 0), p = L.pointAt(bent, s);
    assert.ok(L.lateral(tt[0], tt[1], p[0], p[1], p[2], p[3]) > 0);
  }
});

test('a car steered by the lane follower stays in the left lane of a straight road', () => {
  const lane = L.makeLane([[0, 0], [400, 0]], { width: 10 });
  const v = V.makeState('car', 5, 0, 0, -Math.PI / 2); // facing +x
  const env = { ground: () => 0, water: () => -1, waveAt: () => 0, boxes: () => [], vehicles: [] };
  for (let i = 0; i < 60 * 15; i++) {
    const s = L.project(lane, v.pos.x, v.pos.z).s, tg = L.laneTarget(lane, s, 1, 10);
    const inp = L.throttleFor(v.speed, 12);
    inp.steer = L.steerTo(v.yaw, v.pos.x, v.pos.z, tg[0], tg[1]);
    V.step(v, inp, 1 / 60, env);
    if (i > 60 * 4) assert.ok(v.pos.z < -0.8 && v.pos.z > -4.2, 'left half, z ' + v.pos.z.toFixed(2));
  }
  assert.ok(v.pos.x > 120, 'made progress');
  assert.ok(Math.abs(v.speed - 12) < 1.5, 'cruise ' + v.speed.toFixed(1));
});

test('following distance: a faster car closes up behind a slower one and keeps a gap', () => {
  const env0 = { ground: () => 0, water: () => -1, waveAt: () => 0, boxes: () => [] };
  const lead = V.makeState('car', 0, 0, -40, 0), me = V.makeState('car', 0, 0, 0, 0); // both face -z
  const env = Object.assign({ vehicles: [lead, me] }, env0);
  let minGap = 1e9;
  for (let i = 0; i < 60 * 30; i++) {
    const t = i / 60;
    V.step(lead, L.throttleFor(lead.speed, t > 15 ? 0 : 8), 1 / 60, env); // the leader stops after 15 s
    const gap = L.gapAhead(me.pos.x, me.pos.z, me.yaw, 1.15, me.spec.len, [{ x: lead.pos.x, z: lead.pos.z, r: (lead.spec.len + lead.spec.wid) / 4 + 0.3 }], 40);
    const inp = L.throttleFor(me.speed, L.followSpeed(15, gap));
    inp.steer = 0;
    V.step(me, inp, 1 / 60, env);
    const real = Math.abs(lead.pos.z - me.pos.z) - me.spec.len;
    if (t > 1) minGap = Math.min(minGap, real);
  }
  assert.ok(minGap > 2, 'never closer than 2 m bumper to bumper, got ' + minGap.toFixed(2));
  assert.ok(Math.abs(me.speed) < 0.5, 'stopped behind the stopped leader');
  const final = Math.abs(lead.pos.z - me.pos.z) - me.spec.len;
  assert.ok(final < 12, 'queued up close, gap ' + final.toFixed(1));
  // nothing ahead: full cruise; something right ahead: stop
  assert.strictEqual(L.followSpeed(14, 40), 14);
  assert.strictEqual(L.followSpeed(14, 3), 0);
  assert.ok(L.followSpeed(14, 10) < L.followSpeed(14, 20));
});

test('gapAhead only sees things in the corridor in front', () => {
  const others = [{ x: 0, z: -20, r: 1 }, { x: 6, z: -10, r: 1 }, { x: 0, z: 10, r: 1 }];
  const g = L.gapAhead(0, 0, 0, 1.2, 4, others, 40); // facing -z
  assert.ok(Math.abs(g - (20 - 2 - 1)) < 1e-6, 'the one straight ahead: ' + g);
  assert.strictEqual(L.gapAhead(0, 0, Math.PI, 1.2, 4, [others[0]], 40), 40, 'behind does not count');
  // oncoming traffic in the other (right-hand) lane of a 10 m road is not in the way
  assert.strictEqual(L.gapAhead(0, 0, 0, 1.15, 4.4, [{ x: 5, z: -15, r: 1.85 }], 40), 40);
});

test('the island road network: crossings in the city grid, links over the bridges', () => {
  const net = L.buildNet(I.roads, I.BRIDGES);
  assert.strictEqual(net.length, I.roads.length + I.BRIDGES.length);
  const city = net.filter(l => l.island === 'city' && l.kind !== 'bridge');
  const crossings = city.reduce((n, l) => n + l.junc.length, 0);
  assert.ok(crossings > 60, 'city grid crossings: ' + crossings);
  for (const l of net) for (const j of l.junc) { assert.ok(j.s >= 0 && j.s <= l.len + 1e-6); assert.ok(net[j.to] && j.ts >= 0 && j.ts <= net[j.to].len + 1e-6); }
  // every bridge connects to roads at both ends
  for (const b of net.filter(l => l.kind === 'bridge')) assert.ok(b.links[0].length && b.links[1].length, 'bridge ' + b.bridge + ' linked at both ends');
  // ring roads are closed loops
  assert.ok(net.filter(l => l.kind === 'ring').every(l => l.closed));
});

test('trouble rises per the rules, caps at 5 and shots alone stay low', () => {
  const t = L.newTrouble();
  assert.strictEqual(L.troubleLevel(t), 0);
  for (let i = 0; i < 40; i++) L.troubleEvent(t, 'shot', i * 5);
  assert.strictEqual(L.troubleLevel(t), 1, 'shooting in the air: at most 1 star');
  for (let i = 0; i < 40; i++) L.troubleEvent(t, 'shotNear', 300 + i * 5);
  assert.strictEqual(L.troubleLevel(t), 2, 'shooting near people: at most 2 stars');
  L.troubleEvent(t, 'killCiv', 600);
  assert.strictEqual(L.troubleLevel(t), 4);
  for (let i = 0; i < 20; i++) L.troubleEvent(t, 'killLaw', 610 + i);
  assert.strictEqual(L.troubleLevel(t), 5, 'caps at 5');
  assert.ok(t.heat < 6);
  // rapid fire counts much less than separate shots
  const a = L.newTrouble(), b = L.newTrouble();
  for (let i = 0; i < 10; i++) L.troubleEvent(a, 'shotNear', i * 0.1);
  L.troubleEvent(b, 'shotNear', 0); L.troubleEvent(b, 'shotNear', 10);
  assert.ok(a.heat < b.heat + 1e-9, 'a burst is not ten crimes');
  // a killed civilian is one star at once
  const c = L.newTrouble(); L.troubleEvent(c, 'killCiv', 0);
  assert.strictEqual(L.troubleLevel(c), 1);
});

test('trouble holds while seen and decays out of sight, one star at a time, to zero', () => {
  const t = L.newTrouble();
  for (let i = 0; i < 5; i++) L.troubleEvent(t, 'killLaw', 0);
  for (let i = 0; i < 3; i++) L.troubleEvent(t, 'killCiv', 0);
  assert.strictEqual(L.troubleLevel(t), 5);
  let now = 0;
  const dt = 0.1;
  for (; now < 60; now += dt) L.troubleTick(t, dt, now, true); // seen the whole time
  assert.strictEqual(L.troubleLevel(t), 5, 'no decay while the law can see you');
  const hidden = now;
  let prev = 5, drops = 0;
  for (; now < hidden + 200; now += dt) {
    const lv = L.troubleTick(t, dt, now, false);
    if (now - hidden < L.troubleGrace(5) - 0.2) assert.strictEqual(lv, 5, 'grace period');
    assert.ok(lv <= prev && prev - lv <= 1, 'one star at a time');
    if (lv < prev) drops++;
    prev = lv;
  }
  assert.strictEqual(L.troubleLevel(t), 0);
  assert.strictEqual(drops, 5);
  assert.ok(t.heat === 0);
  // being seen again stops the fade
  L.troubleEvent(t, 'killCiv', now); L.troubleEvent(t, 'killCiv', now);
  const lv = L.troubleLevel(t);
  for (let i = 0; i < 100; i++) L.troubleTick(t, 0.1, now + i * 0.1, true);
  assert.strictEqual(L.troubleLevel(t), lv);
  L.troubleReset(t);
  assert.strictEqual(L.troubleLevel(t), 0);
});

test('response table: police at 1-3, army at 4, helicopter at 5, within the caps', () => {
  for (let gfx = 0; gfx <= 3; gfx++) {
    const cap = L.capsFor(gfx).resp;
    let prevTotal = -1;
    for (let lv = 0; lv <= 5; lv++) {
      const r = L.response(lv, gfx), total = r.police + r.army;
      assert.ok(total <= cap, `gfx ${gfx} level ${lv}: ${total} <= ${cap}`);
      assert.ok(total >= prevTotal || total === cap, 'never fewer units at a higher level');
      prevTotal = total;
      if (lv === 0) assert.deepStrictEqual([r.police, r.army, r.heli], [0, 0, 0]);
      if (lv >= 1 && lv <= 3) { assert.ok(r.police > 0); assert.strictEqual(r.army, 0); assert.strictEqual(r.heli, 0); }
      if (lv >= 4) assert.ok(r.army >= 4, 'army squads at 4+');
      assert.strictEqual(r.heli, lv === 5 ? 1 : 0);
    }
    assert.ok(L.response(2, gfx).police + L.response(2, gfx).army > L.response(1, gfx).police);
    assert.ok(L.response(3, gfx).police >= L.response(2, gfx).police);
  }
});

test('caps per preset: gfx 2 at most 26 traffic, 34 pedestrians, 10 responders; lower presets less', () => {
  const c2 = L.capsFor(2);
  assert.ok(c2.traffic <= 26 && c2.peds <= 34 && c2.resp <= 10);
  for (let g = 1; g <= 3; g++) for (const k of ['traffic', 'peds', 'resp']) assert.ok(L.capsFor(g)[k] >= L.capsFor(g - 1)[k]);
  assert.ok(L.capsFor(0).traffic <= 10 && L.capsFor(0).peds <= 15 && L.capsFor(0).resp <= 6);
  assert.strictEqual(L.capsFor(9), L.capsFor(3));
  assert.strictEqual(L.capsFor(undefined), L.capsFor(0));
});

test('Phone (lightest) caps: below Low on every count, responses fit, lite ignored above gfx 0 by start()', () => {
  const lo = L.capsFor(0, true), low = L.capsFor(0);
  assert.strictEqual(lo, L.CAPS_LITE);
  for (const k of ['traffic', 'peds', 'resp', 'pedView']) assert.ok(lo[k] < low[k], k);
  assert.ok(lo.traffic <= 5 && lo.peds <= 8 && lo.resp <= 4 && lo.pedView <= 50);
  assert.strictEqual(L.capsFor(0, false), low);
  for (let lv = 0; lv <= 5; lv++) {
    const r = L.response(lv, 0, true);
    assert.ok(r.police + r.army <= lo.resp, `level ${lv}`);
    if (lv >= 1) assert.ok(r.police + r.army > 0, 'someone still answers');
    if (lv >= 4) assert.ok(r.army >= 4, 'one army squad at 4+');
    assert.strictEqual(r.heli, lv === 5 ? 1 : 0);
  }
});

test('spawn ring never picks a point in view or near the player', () => {
  const R = I.rng(77);
  const o = { minR: 110, maxR: 250, cosView: 0.25 };
  for (let k = 0; k < 300; k++) {
    const px = (R() - 0.5) * 1000, pz = (R() - 0.5) * 1000, a = R() * Math.PI * 2, fx = Math.cos(a), fz = Math.sin(a);
    const cands = [];
    for (let i = 0; i < 30; i++) { const r = R() * 300, b = R() * Math.PI * 2; cands.push([px + Math.cos(b) * r, pz + Math.sin(b) * r]); }
    const i = L.pickRing(cands, px, pz, fx, fz, o);
    if (i < 0) continue;
    const [x, z] = cands[i], d = Math.hypot(x - px, z - pz);
    assert.ok(d >= o.minR && d <= o.maxR, 'distance ' + d);
    const cosA = ((x - px) * fx + (z - pz) * fz) / d;
    assert.ok(cosA < 0.25, 'outside the view cone (about 75° either side), cos ' + cosA.toFixed(2));
  }
  // directly ahead is refused, behind is fine
  assert.ok(!L.ringOk(0, 0, 0, -1, 0, -150, o));
  assert.ok(L.ringOk(0, 0, 0, -1, 0, 150, o));
  assert.ok(!L.ringOk(0, 0, 0, -1, 0, 40, o), 'too close');
});
