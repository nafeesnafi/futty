// Islands missions, progression and collectibles, pure part (run: node --test games/vanguard/test/islands-missions.test.js)
const test = require('node:test');
const assert = require('node:assert');

globalThis.window = globalThis;
require('../js/islands/world.js');
require('../js/islands/map.js');
require('../js/physics.js');
require('../js/islands/buildings.js');
require('../js/islands/missions.js');
const I = globalThis.VG.Islands, M = I.Missions, B = globalThis.VG.Buildings;
const PLAN = B.plan();
const solid = PLAN.buildings.filter(M._geo.solidRect);
const inBuilding = (x, z) => solid.find(b => x > b.rect.x0 && x < b.rect.x1 && z > b.rect.z0 && z < b.rect.z1);

test('XP curve: strictly increasing, 100 XP to level 2, capped at level 20', () => {
  assert.strictEqual(M.xpToNext(1), 100);
  let prev = -1;
  for (let L = 1; L <= M.MAX_LEVEL; L++) {
    const x = M.xpForLevel(L);
    assert.ok(x > prev, 'level ' + L);
    prev = x;
    if (L < M.MAX_LEVEL) assert.ok(M.xpToNext(L + 1) > M.xpToNext(L), 'steps grow at ' + L);
    assert.strictEqual(M.levelFor(x).level, L);
    if (L > 1) assert.strictEqual(M.levelFor(x - 1).level, L - 1);
  }
  assert.strictEqual(M.xpToNext(20), Infinity);
  const top = M.levelFor(1e9);
  assert.deepStrictEqual([top.level, top.max, top.frac], [20, true, 1]);
  assert.strictEqual(M.levelFor(-50).level, 1);
  assert.strictEqual(M.levelFor(NaN).level, 1);
  const mid = M.levelFor(M.xpForLevel(5) + M.xpToNext(5) / 2);
  assert.ok(Math.abs(mid.frac - 0.5) < 0.01 && mid.level === 5);
  assert.ok(M.xpForLevel(20) > 15000 && M.xpForLevel(20) < 30000, 'total ' + M.xpForLevel(20));
});

test('addXP: levels, unlocks once each, taka bonus', () => {
  const p = M.newProgress();
  let r = M.addXP(p, 50);
  assert.deepStrictEqual([r.from, r.to, r.unlocks.length, r.money], [1, 1, 0, 0]);
  r = M.addXP(p, M.xpForLevel(5) - 50); // straight to level 5
  assert.deepStrictEqual([r.from, r.to], [1, 5]);
  assert.deepStrictEqual(r.unlocks.map(u => u.id), ['paint-shapla', 'boat-license', 'cng-deluxe', 'heli-license']);
  assert.strictEqual(r.money, 250 * (2 + 3 + 4 + 5));
  r = M.addXP(p, 1e7);
  assert.strictEqual(r.to, 20);
  assert.ok(p.unlocked.includes('title-legend') && new Set(p.unlocked).size === p.unlocked.length);
  assert.strictEqual(M.addXP(p, 5000).unlocks.length, 0);
  assert.strictEqual(M.addXP(p, -100).to, 20, 'negative XP is ignored');
});

test('save / load round trip and sanitising', () => {
  const p = M.newProgress();
  M.addXP(p, 1234); p.done.fish = 2; p.best.rally = 101.5; M.awardCollectible(p, 7); M.awardCollectible(p, 3);
  const json = JSON.parse(JSON.stringify(M.saveData(p)));
  const q = M.loadData(json);
  assert.deepStrictEqual(M.saveData(q), M.saveData(p));
  assert.deepStrictEqual(q.found, [3, 7]);
  const bad = M.loadData({ xp: -5, done: { a: 'x', b: 3 }, found: [1, 1, 'z', -2, 2.5, 4], unlocked: [1, 'ok'] });
  assert.deepStrictEqual([bad.xp, bad.done, bad.found, bad.unlocked], [0, { b: 3 }, [1, 4], ['ok']]);
  assert.deepStrictEqual(M.saveData(M.loadData(null)), M.saveData(M.newProgress()));
});

// a context that follows the mission: the player stands on each target in the right vehicle
const ctx = (o) => Object.assign({ x: 0, y: 5, z: 0, alive: true, grounded: true, veh: null, trouble: 0, used: {}, count: () => 0 }, o);

test('state machine: goto / enter / use / checkpoints / complete', () => {
  const m = M.byId.medicine, run = M.newRun(m);
  const s0 = m.steps[0];
  assert.strictEqual(M.runTick(run, m, ctx({ x: s0.at[0], z: s0.at[1] }), 0.1), '', 'on foot does not count for a drive');
  const car = { cls: 'land', kind: 'car', speed: 10 };
  assert.strictEqual(M.runTick(run, m, ctx({ x: s0.at[0] + 5, z: s0.at[1], veh: car }), 0.1), 'step');
  assert.strictEqual(M.runTick(run, m, ctx({}), 0.1), '');
  assert.strictEqual(M.runTick(run, m, ctx({ used: { 'medicine:1': true } }), 0.1), 'step');
  const s2 = m.steps[2];
  assert.strictEqual(M.runTick(run, m, ctx({ x: s2.at[0], z: s2.at[1], veh: car }), 0.1), 'done');
  assert.strictEqual(run.state, 'done');
  assert.strictEqual(M.runTick(run, m, ctx({}), 0.1), '', 'finished runs stay finished');

  const r = M.byId.rally, rr = M.newRun(r);
  assert.strictEqual(M.runTick(rr, r, ctx({ veh: car }), 0.1), 'step');
  const pts = r.steps[1].pts;
  assert.strictEqual(M.runTick(rr, r, ctx({ x: pts[1][0], z: pts[1][1], veh: car }), 0.1), '', 'checkpoints in order only');
  for (let i = 0; i < pts.length - 1; i++) {
    assert.strictEqual(M.runTick(rr, r, ctx({ x: pts[i][0], z: pts[i][1], veh: car }), 0.1), 'cp');
    assert.deepStrictEqual([M.target(rr, r).x, M.target(rr, r).z], pts[i + 1].slice(0, 2));
  }
  assert.strictEqual(M.runTick(rr, r, ctx({ x: pts[pts.length - 1][0], z: pts[pts.length - 1][1], veh: car }), 0.1), 'done');
});

test('state machine: fail on time, death, leaving the vehicle; retry starts over', () => {
  const m = M.byId.rally, run = M.newRun(m), car = { cls: 'land', speed: 10 };
  M.runTick(run, m, ctx({ veh: car }), 0.1);
  M.runTick(run, m, ctx({ veh: car }), 1);
  for (let i = 0; i < 7; i++) assert.strictEqual(M.runTick(run, m, ctx({}), 1), '', 'grace out of the car');
  assert.strictEqual(M.runTick(run, m, ctx({}), 1.5), 'fail:vehicle');
  assert.strictEqual(run.state, 'failed');
  M.retry(run);
  assert.deepStrictEqual([run.state, run.step, run.fails, run.t], ['active', 0, 1, 0]);
  M.runTick(run, m, ctx({ veh: car }), 0.1);
  assert.strictEqual(M.runTick(run, m, ctx({ veh: car }), m.steps[1].time + 1), 'fail:time');
  M.retry(run);
  assert.strictEqual(M.runTick(run, m, ctx({ alive: false }), 0.1), 'fail:dead');
  assert.strictEqual(run.fails, 2);
});

test('state machine: escape, hold, destroy, rooftop landing, rocket', () => {
  const h = M.byId.horn, hr = M.newRun(h);
  assert.strictEqual(M.runTick(hr, h, ctx({ trouble: 2 }), 1), '');
  assert.strictEqual(M.runTick(hr, h, ctx({ trouble: 0 }), 0.2), '', 'a moment before the stars count');
  assert.strictEqual(M.runTick(hr, h, ctx({ trouble: 0 }), 1), 'done');

  const g = M.byId.ghat, gr = M.newRun(g), at = g.steps[1].at;
  assert.strictEqual(M.runTick(gr, g, ctx({ x: at[0], z: at[1] }), 0.1), 'step');
  for (let i = 0; i < 44; i++) assert.strictEqual(M.runTick(gr, g, ctx({ x: at[0] + 3, z: at[1] }), 1), '');
  assert.strictEqual(M.runTick(gr, g, ctx({ x: at[0] + 500, z: at[1] }), 5), '', 'outside does not count');
  assert.strictEqual(M.runTick(gr, g, ctx({ x: at[0], z: at[1] }), 1.1), 'done');

  const d = M.byId.drums, dr = M.newRun(d);
  let down = 2; const count = () => down;
  M.runTick(dr, d, ctx({ count }), 0.1); // baseline: 2 already broken
  down = 4; M.runTick(dr, d, ctx({ count }), 0.1);
  down = 0; M.runTick(dr, d, ctx({ count }), 0.1); // props respawned: nothing is lost
  down = 1; assert.strictEqual(M.runTick(dr, d, ctx({ count }), 0.1), '');
  down = 2; assert.strictEqual(M.runTick(dr, d, ctx({ count }), 0.1), 'done');
  const d2 = M.newRun(d); d2.data.need = 0;
  assert.strictEqual(M.runTick(d2, d, ctx({}), 0.1), 'done', 'nothing to destroy: done');

  const rt = M.byId.rooftop, rr = M.newRun(rt), heli = { cls: 'heli', speed: 0, onGround: true }, pad = rt.steps[1];
  assert.strictEqual(M.runTick(rr, rt, ctx({ veh: { cls: 'plane' } }), 0.1), '', 'a plane is not a helicopter');
  assert.strictEqual(M.runTick(rr, rt, ctx({ veh: heli }), 0.1), 'step');
  assert.strictEqual(M.runTick(rr, rt, ctx({ x: pad.at[0], z: pad.at[1], y: 5, veh: heli }), 0.1), '', 'street below the roof');
  assert.strictEqual(M.runTick(rr, rt, ctx({ x: pad.at[0], z: pad.at[1], y: pad.y + 1, veh: Object.assign({}, heli, { speed: 9, onGround: false }) }), 0.1), '', 'still flying');
  assert.strictEqual(M.runTick(rr, rt, ctx({ x: pad.at[0], z: pad.at[1], y: pad.y + 1, veh: heli }), 0.1), 'done');

  const k = M.byId.rocket, kr = M.newRun(k), pad2 = k.steps[0].at;
  assert.strictEqual(M.runTick(kr, k, ctx({ x: pad2[0], z: pad2[1] }), 0.1), 'step');
  assert.strictEqual(M.runTick(kr, k, ctx({ veh: { cls: 'rocket', phase: 'count' } }), 1), '');
  assert.strictEqual(M.runTick(kr, k, ctx({ veh: { cls: 'rocket', phase: 'climb' } }), 1), 'step');
  assert.strictEqual(M.runTick(kr, k, ctx({ veh: { cls: 'chute' }, grounded: false }), 3), '');
  assert.strictEqual(M.runTick(kr, k, ctx({ grounded: true }), 0.1), 'done');
});

test('rewards: full, half, quarter', () => {
  const m = M.byId.sky;
  assert.deepStrictEqual(M.rewardFor(m, 0), { xp: 700, money: 1800 });
  assert.deepStrictEqual(M.rewardFor(m, 1), { xp: 350, money: 900 });
  assert.deepStrictEqual(M.rewardFor(m, 5), { xp: 175, money: 450 });
});

test('missions: at least 8, unique ids, givers and points on land or water as required', () => {
  assert.ok(M.MISSIONS.length >= 8, 'count ' + M.MISSIONS.length);
  assert.strictEqual(new Set(M.MISSIONS.map(m => m.id)).size, M.MISSIONS.length);
  const types = new Set();
  for (const m of M.MISSIONS) {
    assert.ok(m.title && m.bn && m.giver.en && m.giver.bn && m.intro.bn && m.intro.en && m.outro.bn, m.id + ' texts');
    assert.ok(m.level >= 1 && m.level <= 20 && m.xp > 0 && m.money > 0, m.id + ' rewards');
    const g = M.clearOf(m.giver.at[0], m.giver.at[1], PLAN.buildings);
    assert.ok(I.heightAt(g[0], g[1]) > 0.4 && !inBuilding(g[0], g[1]), m.id + ' giver on open land ' + g);
    assert.ok(Math.hypot(g[0] - m.giver.at[0], g[1] - m.giver.at[1]) < 25, m.id + ' giver barely moved');
    m.steps.forEach((s, i) => {
      types.add(s.type);
      const lab = m.id + ' step ' + i + ' ' + s.type;
      assert.ok(s.en && s.bn, lab + ' text');
      if (s.at && !(s.type === 'enter' && s.by === 'boat')) {
        const h = I.heightAt(s.at[0], s.at[1]);
        if (s.by === 'boat') assert.ok(h < -1.5, lab + ' in open water: ' + h.toFixed(1));
        else assert.ok(h > 0.4, lab + ' on land: ' + h.toFixed(1));
        if (s.type === 'use') { const c = M.clearOf(s.at[0], s.at[1], PLAN.buildings); assert.ok(!inBuilding(c[0], c[1]) && I.heightAt(c[0], c[1]) > 0.4, lab + ' reachable'); }
      }
      if (s.type === 'enter' && s.by === 'boat' && s.at) assert.ok(I.heightAt(s.at[0], s.at[1]) < -1.5, lab + ' boat area in the water');
      if (s.pts) for (const p of s.pts) {
        if (s.by === 'plane' || s.by === 'heli') assert.ok(p[2] > I.heightAt(p[0], p[1]) + 40, lab + ' ring well above the ground');
        else assert.ok(I.heightAt(p[0], p[1]) > 0.4, lab + ' checkpoint on land');
      }
      if (s.face) assert.ok(Math.hypot(s.face[0] - s.at[0], s.face[1] - s.at[1]) > 40, lab + ' photo subject in the distance');
      if (s.time) assert.ok(s.time >= 60, lab + ' fair timer');
    });
  }
  for (const t of ['goto', 'enter', 'use', 'cps', 'escape', 'hold', 'destroy', 'launch', 'touchdown']) assert.ok(types.has(t), 'uses ' + t);
  // the race follows roads
  for (const p of M.byId.rally.steps[1].pts) assert.ok(I.roads.some(r => r.pts.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 12)), 'race point on a road ' + p);
  // the rooftop target is the real tower helipad of the buildings plan
  const pad = PLAN.helipads.find(h => h.zone === M.ROOF_PAD.zone);
  assert.ok(pad && Math.hypot(pad.x - M.ROOF_PAD.x, pad.z - M.ROOF_PAD.z) < 1 && Math.abs(pad.y - M.ROOF_PAD.y) < 0.5, 'roof pad ' + JSON.stringify(pad));
  // every mission island is covered, and a few need vehicles of each kind
  const bys = new Set(M.MISSIONS.flatMap(m => m.steps.map(s => s.by)));
  for (const b of ['boat', 'land', 'heli', 'plane']) assert.ok(bys.has(b), 'uses ' + b);
});

test('map shows the givers', () => {
  for (const m of M.MISSIONS) assert.ok(I.Map.landmarks.some(l => l.id === 'mission-' + m.id && l.kind === 'mission'));
  assert.ok(I.Map.ICON.mission);
});

test('facing: ahead is 0, behind is pi', () => {
  assert.ok(M.facing(0, 0, 0, 0, -10) < 1e-9); // yaw 0 looks toward -z
  assert.ok(Math.abs(M.facing(0, 0, 0, 0, 10) - Math.PI) < 1e-9);
  assert.ok(Math.abs(M.facing(Math.PI / 2, 0, 0, -10, 0)) < 1e-9);
});

test('collectibles: 50, deterministic, spread over every island, on land, clear of buildings, roofs on roof slabs', () => {
  const a = M.placeCollectibles(PLAN.buildings), b = M.placeCollectibles(B.plan().buildings);
  assert.strictEqual(a.length, 50);
  assert.deepStrictEqual(a, b, 'same plan, same badges');
  assert.deepStrictEqual(M.placeCollectibles(), M.placeCollectibles(), 'deterministic without buildings too');
  const islands = new Set(a.map(c => c.island));
  for (const il of I.ISLANDS) assert.ok(islands.has(il.id), 'badges on ' + il.id);
  const roofs = a.filter(c => c.roof);
  assert.ok(roofs.length >= 4, 'roof badges ' + roofs.length);
  for (const c of a) {
    assert.strictEqual(I.islandAt(c.x, c.z).id, c.island);
    if (c.roof) {
      const tower = PLAN.buildings.find(bd => bd.enter && bd.rect && c.x > bd.rect.x0 && c.x < bd.rect.x1 && c.z > bd.rect.z0 && c.z < bd.rect.z1);
      assert.ok(tower && Math.abs(tower.top + 0.9 - c.y) < 0.01, 'roof badge sits on an enterable roof');
      assert.ok(!tower.cols.some(k => c.x > k.x0 && c.x < k.x1 && c.z > k.z0 && c.z < k.z1 && k.y0 < c.y + 1 && k.y1 > c.y - 0.5), 'not inside a rooftop housing');
    } else {
      const h = I.heightAt(c.x, c.z);
      assert.ok(h > 0.4 && Math.abs(c.y - h - 0.9) < 0.02, 'on the ground ' + c.i);
      assert.ok(!inBuilding(c.x, c.z), 'not in a building ' + c.i);
      assert.ok(I.deckAt(c.x, c.z) === null);
    }
  }
  for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) assert.ok(Math.hypot(a[i].x - a[j].x, a[i].z - a[j].z) > 10, 'spread ' + i + ' ' + j);
  assert.ok(a.filter(c => !c.roof && I.heightAt(c.x, c.z) < 4).length >= 8, 'some on beaches');
});

test('collectible rewards: 25 XP each, a bonus every 10, no double pickup', () => {
  const p = M.newProgress();
  for (let i = 0; i < 9; i++) assert.deepStrictEqual(M.awardCollectible(p, i).bonus, false);
  assert.strictEqual(M.awardCollectible(p, 3), null);
  const r = M.awardCollectible(p, 20);
  assert.deepStrictEqual([r.n, r.bonus, r.xp, r.money], [10, true, 275, 1000]);
  for (let i = 30; i < 70 && p.found.length < 50; i++) M.awardCollectible(p, i);
  assert.strictEqual(p.found.length, 50);
});
