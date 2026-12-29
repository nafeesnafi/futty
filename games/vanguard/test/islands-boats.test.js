// Islands boats and ships: ghat placement and ship handling (run: node --test games/vanguard/test/islands-boats.test.js)
const test = require('node:test');
const assert = require('node:assert');

require('../js/islands/world.js');
require('../js/islands/vehicles.js');
const I = globalThis.VG.Islands, V = globalThis.VG.Vehicles, K = V.KINDS;
const DT = 1 / 60;
const run = (v, inp, secs, e) => { for (let i = 0; i < secs / DT; i++) V.step(v, inp, DT, e); };
const realEnv = { ground: (x, z) => I.heightAt(x, z), water: (x, z) => -I.heightAt(x, z), waveAt: () => 0, boxes: () => [], vehicles: [] };

test('ships are boats with sane specs', () => {
  for (const k of ['nouka', 'ferry', 'launch', 'container']) {
    const s = K[k];
    assert.ok(s && s.boat && s.draft > 0 && s.len > s.wid && s.max > 0 && s.hp > 0 && s.cam >= s.len * 0.3, k);
  }
  assert.ok(K.container.acc < K.launch.acc && K.launch.acc < K.ferry.acc && K.ferry.acc < K.trawler.acc, 'bigger hulls pick up speed slower');
  assert.ok(K.container.turn < K.launch.turn && K.launch.turn < K.ferry.turn && K.ferry.turn < K.trawler.turn, 'and turn slower');
});

test('every island has ghats; every mooring is on water next to land, clear of the bridges', () => {
  const G = V.ghats();
  for (const isl of I.ISLANDS) assert.ok(G.filter(g => g.island === isl.id).length >= 2, isl.id + ' has ghats');
  const kinds = new Set(G.flatMap(g => g.boats.map(b => b.kind)));
  for (const k of ['speedboat', 'trawler', 'nouka', 'ferry', 'launch', 'container']) assert.ok(kinds.has(k), 'a ' + k + ' is moored somewhere');
  for (const g of G) {
    assert.ok(I.heightAt(g.x0, g.z0) > 0.6, g.id + ' walkway starts on land');
    assert.ok(Math.abs(g.y - I.heightAt(g.x0, g.z0)) < 0.52, g.id + ' walkway can be stepped onto from the shore');
    assert.ok(-I.heightAt(g.x1, g.z1) > 1, g.id + ' walkway ends over water');
    assert.ok(Math.abs(g.dx) + Math.abs(g.dz) === 1, g.id + ' runs along an axis (one collision box)');
    for (let d = 0; d <= g.len; d += 2) assert.strictEqual(I.deckAt(g.x0 + g.dx * d, g.z0 + g.dz * d), null, g.id + ' not under a bridge');
    for (const b of g.boats) {
      const s = K[b.kind], st = V.makeState(b.kind, b.x, 0, b.z, b.yaw), hl = s.len * 0.5, fx = -Math.sin(b.yaw), fz = -Math.cos(b.yaw);
      for (const t of [-1, -0.5, 0, 0.5, 1]) {
        const x = b.x + fx * hl * t, z = b.z + fz * hl * t;
        assert.ok(-I.heightAt(x, z) > s.draft + 0.3, g.id + ' ' + b.kind + ' afloat along its keel (' + (-I.heightAt(x, z)).toFixed(2) + ')');
        for (const ox of [-1, 1]) for (const oz of [-1, 1]) assert.strictEqual(I.deckAt(x + ox * 20, z + oz * 20), null, g.id + ' ' + b.kind + ' clear of bridge decks');
      }
      // alongside, not inside, the walkway box; within boarding reach of someone standing on it
      const lat = Math.abs((b.x - g.x0) * -g.dz + (b.z - g.z0) * g.dx);
      assert.ok(lat - s.wid / 2 >= g.w / 2 + 0.5 && lat - s.wid / 2 < g.w / 2 + 1.5, g.id + ' ' + b.kind + ' moored alongside');
      run(st, {}, 2, realEnv);
      assert.ok(st.afloat && Math.hypot(st.pos.x - b.x, st.pos.z - b.z) < 0.5, g.id + ' ' + b.kind + ' stays put on its mooring');
    }
  }
  // ghats are spread out
  for (const a of G) for (const b of G) if (a !== b) assert.ok(Math.hypot(a.x1 - b.x1, a.z1 - b.z1) > 100, a.id + ' / ' + b.id + ' apart');
});

test('a container ship is slow to pick up speed, slow to turn and glides a long way', () => {
  const deep = { ground: () => -30, water: () => 30, waveAt: () => 0, boxes: () => [], vehicles: [] };
  const c = V.makeState('container', 0, 0, 0, 0);
  run(c, { throttle: 1 }, 10, deep);
  assert.ok(c.speed > 1 && c.speed < 3.5, 'gathers way slowly ' + c.speed.toFixed(2));
  run(c, { throttle: 1 }, 110, deep);
  assert.ok(c.speed > c.spec.max * 0.8 && c.speed <= c.spec.max + 1e-6, 'reaches its service speed ' + c.speed.toFixed(2));
  const y0 = c.yaw; run(c, { throttle: 1, steer: -1 }, 10, deep);
  assert.ok(c.yaw - y0 > 0.2 && c.yaw - y0 < 1.0, 'turns slowly ' + (c.yaw - y0).toFixed(2));
  run(c, { throttle: 0 }, 20, deep);
  assert.ok(c.speed > 1.5, 'still under way after 20 s coasting ' + c.speed.toFixed(2));
  const b = V.makeState('speedboat', 0, 0, 0, 0); run(b, { throttle: 1 }, 10, deep); run(b, { throttle: 0 }, 20, deep);
  assert.ok(b.speed < 0.6, 'a speedboat stops quickly ' + b.speed.toFixed(2));
});

test('ships beach softly: full ahead at a beach never puts the keel on land, and they can back off', () => {
  for (const k of ['launch', 'container', 'ferry', 'nouka', 'trawler']) {
    const bed = (x, z) => -12 + Math.max(0, -z - 100) * 0.1; // the shore is at z = -220
    const e = { ground: bed, water: (x, z) => -bed(x, z), waveAt: () => 0, boxes: () => [], vehicles: [] };
    const v = V.makeState(k, 0, 0, 0, 0);
    for (let i = 0; i < 200 / DT; i++) {
      V.step(v, { throttle: 1 }, DT, e);
      const bow = -bed(v.pos.x - Math.sin(v.yaw) * v.spec.len * 0.45, v.pos.z - Math.cos(v.yaw) * v.spec.len * 0.45);
      assert.ok(bow > 0, k + ' bow stays in the water (' + bow.toFixed(2) + ')');
    }
    assert.ok(Math.abs(v.speed) < 0.6, k + ' stopped at the beach ' + v.speed.toFixed(2));
    assert.ok(v.health === v.spec.hp, k + ' no damage from beaching');
    const z0 = v.pos.z; run(v, { throttle: -1 }, 20, e);
    assert.ok(v.pos.z > z0 + 1, k + ' backs off');
  }
});
