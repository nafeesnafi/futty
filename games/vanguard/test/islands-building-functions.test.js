// Islands: what buildings do for the player (run: node --test games/vanguard/test/islands-building-functions.test.js)
// Street counters in the city's shopfronts, flats to rent or buy (caretaker, bed, wardrobe), the garage's repair bay.
// The walks drive the real player controller (VG.Phys.move) through every collider of the plan.
const test = require('node:test');
const assert = require('node:assert');

globalThis.window = globalThis;
require('../js/islands/world.js');
require('../js/physics.js');
require('../js/islands/buildings.js');
require('../js/islands/interiors.js');
require('../js/islands/economy.js');
const I = globalThis.VG.Islands, P = globalThis.VG.Phys, B = globalThis.VG.Buildings, E = I.Econ;
const T = B._test;

const PLAN = B.plan();
function physics() {
  P.reset();
  P.groundAt = (x, z, y) => Math.max(I.groundAt(x, z, y), -1.35);
  for (const b of PLAN.buildings) for (const k of b.cols) { k.dead = false; P.add(k); }
}
const v3 = (x, y, z) => ({ x, y, z });
function body(x, y, z) { return { pos: v3(x, y, z), vel: v3(0, 0, 0), radius: 0.35, height: 1.8, onGround: true, stepUp: 0 }; }
function walk(e, pts) {
  const dt = 1 / 60;
  for (const [tx, tz] of pts) {
    let best = 1e9, since = 0;
    for (;;) {
      const dx = tx - e.pos.x, dz = tz - e.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.12) break;
      const sp = Math.min(4.5, d / dt);
      e.vel.x = dx / d * sp; e.vel.z = dz / d * sp; e.vel.y -= P.GRAVITY * dt;
      P.move(e, dt);
      since += dt;
      if (d < best - 0.05) { best = d; since = 0; }
      if (since > 3) throw new Error(`stuck at ${e.pos.x.toFixed(2)},${e.pos.y.toFixed(2)},${e.pos.z.toFixed(2)} heading ${tx.toFixed(2)},${tz.toFixed(2)}`);
      if (e.pos.y < -5) throw new Error('fell out of the world');
    }
  }
  for (let i = 0; i < 30; i++) { e.vel.x = e.vel.z = 0; e.vel.y -= P.GRAVITY / 60; P.move(e, 1 / 60); }
  return e;
}
const counters = () => {
  const out = [];
  for (const g of Object.values(PLAN.groups)) {
    if (g.id.indexOf('city') !== 0) continue;
    T.markShut(g, T.groupBufs(g, 2).bs.h);
    for (const b of g.list) for (const c of (b.counters || [])) out.push([b, c]);
  }
  return out;
};

test('street counters: dozens of open shopfronts across downtown, every kind, real shops, names in both languages', () => {
  const all = counters(), open = all.filter(([, c]) => !c.shut);
  assert.ok(open.length >= 80, 'open counters ' + open.length);
  assert.ok(all.length - open.length >= 1, 'some bays are shuttered and get no counter');
  const kinds = new Set(open.map(([, c]) => c.shop));
  for (const [k] of T.COUNTER_SHOPS) { assert.ok(kinds.has(k), 'kind ' + k); assert.ok(E.CATALOG[k] && E.CATALOG[k].items.length >= 3, 'catalog ' + k); }
  for (const [b, c] of open) {
    assert.ok(b.kind === 'shell' && !b.brand, b.id);
    assert.ok(c.title[0] && c.title[1] && /[\u0980-\u09FF]/.test(c.title[0]), 'Bangla and English name');
    assert.ok(Math.abs(Math.hypot(c.fx, c.fz) - 1) < 1e-9);
  }
  // the same plan gives the same counters
  const again = B.plan(), ids = (pl) => JSON.stringify(pl.buildings.map(b => (b.counters || []).map(c => [c.shop, c.bay, c.x.toFixed(2), c.z.toFixed(2)])));
  assert.strictEqual(ids(again), ids(PLAN));
});

test('street counters: you can walk up to every open counter from the street and the prompt is in reach', () => {
  physics();
  const open = counters().filter(([, c]) => !c.shut);
  let checked = 0;
  for (const [b, c] of open) {
    const g = I.groundAt(c.x, c.z);
    assert.ok(g > 0.5, b.id + ' on land');
    assert.ok(P.fits(c.x, g + 0.05, c.z, 0.35, 1.8), `${b.id} bay ${c.bay}: room to stand at the counter`);
    // in front of the shop's face, the shop floor about level with the street
    assert.ok(Math.abs(Math.hypot(c.x - c.face[0], c.z - c.face[2]) - 0.9) < 1e-6, b.id + ' 0.9 m out from the face');
    assert.ok(b.y0 - g <= 1.3 && g - b.y0 <= 0.4, b.id + ' shop floor near street level');
    const sx = c.x + c.fx * 3, sz = c.z + c.fz * 3, e = body(sx, Math.max(I.groundAt(sx, sz), g) + 0.3, sz);
    if (!P.fits(e.pos.x, e.pos.y, e.pos.z, 0.35, 1.8)) continue; // a lamp post or a neighbour right there: the plain stand-check above holds
    walk(e, [[c.x, c.z]]);
    assert.ok(Math.abs(e.pos.y + 1 - c.y) < 1.8, `${b.id}: prompt height (${e.pos.y.toFixed(2)} / ${c.y.toFixed(2)})`);
    checked++;
  }
  assert.ok(checked >= open.length * 0.8, 'walked to ' + checked + ' of ' + open.length);
});

// ---------- flats ----------
const IN = globalThis.VG.Interiors;
const apts = PLAN.buildings.filter(b => b.itype === 'apartments' && !b.ihome);
function reachable(b, k) { // flood fill on a 0.1 m grid from the stair landing; -> prompts out of reach
  const y = b.y0 + k * B.FH, r = b.rect, G = 0.1, nx = Math.ceil((r.x1 - r.x0) / G), nz = Math.ceil((r.z1 - r.z0) / G);
  const blocked = new Uint8Array(nx * nz);
  for (const c of b.cols.filter(c => c.y0 < y + 1.7 && c.y1 > y + 0.55)) {
    for (let i = Math.max(0, Math.floor((c.x0 - 0.3 - r.x0) / G)); i <= Math.min(nx - 1, Math.floor((c.x1 + 0.3 - r.x0) / G)); i++)
      for (let j = Math.max(0, Math.floor((c.z0 - 0.3 - r.z0) / G)); j <= Math.min(nz - 1, Math.floor((c.z1 + 0.3 - r.z0) / G)); j++) blocked[i * nz + j] = 1;
  }
  const start = T.xf(b, B.FLW / 2, B.LAND + B.RUN + 0.8), seen = new Uint8Array(nx * nz), q = [];
  const push = (i, j) => { if (i < 0 || j < 0 || i >= nx || j >= nz) return; const id = i * nz + j; if (seen[id] || blocked[id]) return; seen[id] = 1; q.push(id); };
  push(Math.floor((start[0] - r.x0) / G), Math.floor((start[1] - r.z0) / G));
  while (q.length) { const id = q.pop(), i = Math.floor(id / nz), j = id % nz; push(i + 1, j); push(i - 1, j); push(i, j + 1); push(i, j - 1); }
  const s = IN.floor(b, k, 'vis'), bad = [];
  for (const u of s.uses) {
    let ok = false;
    for (let i = Math.max(0, Math.floor((u.x - u.r - r.x0) / G)); i <= Math.min(nx - 1, Math.floor((u.x + u.r - r.x0) / G)) && !ok; i++)
      for (let j = Math.max(0, Math.floor((u.z - u.r - r.z0) / G)); j <= Math.min(nz - 1, Math.floor((u.z + u.r - r.z0) / G)); j++)
        if (seen[i * nz + j] && Math.hypot(r.x0 + (i + 0.5) * G - u.x, r.z0 + (j + 0.5) * G - u.z) < u.r) { ok = true; break; }
    if (!ok) bad.push(`${b.id} floor ${k}: "${u.label}"`);
  }
  return { uses: s.uses, bad, cols: s.cols };
}

test('flats: rent, extend, buy, sell back, the rent runs out while you play, saves and loads', () => {
  const s = E.newState(); s.cash = 50000;
  const id = apts[0].id;
  assert.strictEqual(E.homeOf(s, id), null);
  assert.ok(E.rentHome(s, id)); assert.strictEqual(s.cash, 50000 - E.HOME.rent);
  assert.strictEqual(E.homeOf(s, id).rent, E.HOME.rentSecs);
  assert.ok(E.rentHome(s, id)); assert.strictEqual(E.homeOf(s, id).rent, 2 * E.HOME.rentSecs, 'extended');
  assert.deepStrictEqual(E.homeTick(s, E.HOME.rentSecs), []);
  assert.deepStrictEqual(E.homeTick(s, E.HOME.rentSecs + 1), [id], 'ran out');
  assert.strictEqual(E.homeOf(s, id), null);
  assert.ok(!E.rentHome(s, 'not an id')); assert.ok(!E.buyHome(s, '../x'));
  const poor = E.newState(); poor.cash = 10;
  assert.ok(!E.rentHome(poor, id) && poor.cash === 10, 'no cash, no flat');
  s.cash = E.HOME.buy;
  assert.ok(E.buyHome(s, id)); assert.strictEqual(s.cash, 0);
  assert.ok(!E.rentHome(s, id), 'nothing to rent: you own it');
  assert.deepStrictEqual(E.homeTick(s, 1e6), [], 'owned flats never run out');
  const back = E.deserialize(E.serialize(s, 1), 1);
  assert.deepStrictEqual(back.homes, { [id]: { own: 1 } });
  assert.strictEqual(E.sellHome(s, id), Math.round(E.HOME.buy * E.HOME.sellK));
  assert.strictEqual(E.homeOf(s, id), null);
  const odd = E.deserialize({ v: 1, homes: { [id]: { rent: 1e12 }, 'tower-1': { rent: -5 }, 'x y': { own: 1 }, 'tower-2': 'own' } }, 1);
  assert.deepStrictEqual(Object.keys(odd.homes), [id]);
  assert.ok(odd.homes[id].rent <= E.HOME.rentSecs * 4);
});

test('flats: apartment towers have a caretaker, a rented flat gets the bed panel, the furniture does not move', () => {
  assert.ok(apts.length >= 3, 'apartment towers ' + apts.length);
  const bad = [];
  for (const b of apts) {
    E._reset(E.newState());
    const lobby = reachable(b, 0);
    assert.ok(lobby.uses.some(u => /Caretaker/.test(u.label)), b.id + ' caretaker');
    const off = reachable(b, 1);
    assert.ok(!off.uses.some(u => /^Bed/.test(u.label)), b.id + ' no bed panel before renting');
    const st = E.newState(); st.homes[b.id] = { rent: 60 }; E._reset(st);
    assert.ok(/flat/.test(B.floorNote(b, 1)), 'lift note');
    const on = reachable(b, 1);
    assert.strictEqual(on.uses.filter(u => /^Bed/.test(u.label)).length, 1, b.id + ' bed panel');
    assert.deepStrictEqual(on.cols, off.cols, b.id + ' the same colliders with a tenant');
    assert.deepStrictEqual(IN.floor(b, 1, 'cols').cols, off.cols, b.id + ' plan colliders');
    bad.push(...lobby.bad, ...on.bad);
  }
  assert.deepStrictEqual(bad, []);
  // the safehouse is your flat already: no caretaker, its bed has the panel
  const safe = PLAN.buildings.find(b => b.ihome);
  E._reset(E.newState());
  assert.ok(!reachable(safe, 0).uses.some(u => /Caretaker/.test(u.label)));
  assert.ok(reachable(safe, 1).uses.some(u => /^Bed/.test(u.label)));
  E._reset(E.newState());
});

test('wardrobe lists the outfits you own and wears one', () => {
  const st = E.newState(); st.outfits.panjabi = 1; E._reset(st);
  const list = E.outfitList();
  assert.deepStrictEqual(list.map(o => o.id).sort(), ['camo', 'panjabi']);
  assert.ok(list.find(o => o.id === 'camo').wearing);
  for (const o of list) assert.ok(o.name && /[\u0980-\u09FF]/.test(o.bn));
  assert.ok(E.wear('panjabi')); assert.strictEqual(E.outfit(), 'panjabi');
  assert.ok(!E.wear('leather'), 'not owned');
  E._reset(E.newState());
});

test('repair bay: price by damage, nothing for a whole vehicle', () => {
  assert.strictEqual(E.repairCost(100, 100), 0);
  assert.strictEqual(E.repairCost(120, 100), 0);
  assert.strictEqual(E.repairCost(99, 100), 50, 'a scratch costs the minimum');
  assert.strictEqual(E.repairCost(50, 100), 400);
  assert.strictEqual(E.repairCost(0, 100), 800);
  assert.ok(E.repairCost(10, 140) > E.repairCost(70, 140));
  for (const bad of [NaN, undefined, 'x']) assert.strictEqual(E.repairCost(bad, 100), 0);
});

test('garages: a repair bay you can stand at; it fixes a damaged vehicle for the price, not a whole or driven one', () => {
  physics();
  const garages = PLAN.buildings.filter(b => b.func === 'garage');
  assert.strictEqual(garages.length, 3, 'city garage, boatyard, village ghat');
  const VG = globalThis.VG, oldV = VG.Vehicles;
  try {
    for (const b of garages) {
      const u = b.uses.find(x => x.fn === 'repair');
      assert.ok(u, b.id + ' has a repair bay');
      const g = I.groundAt(u.x, u.z);
      assert.ok(g > 0.3 && P.fits(u.x, Math.max(g, u.y - 1) + 0.05, u.z, 0.35, 1.8), b.id + ' room to stand at the bay');
      assert.ok(Math.abs(Math.max(g, u.y - 1) + 1 - u.y) < 1.8, b.id + ' prompt height');
      const sp = b.spawnAt, get = b.uses.find(x => x.fn === 'garage');
      assert.ok(Math.hypot(u.x - sp.x, u.z - sp.z) > 4.5, b.id + ' away from where the vehicle stands (its own Drive prompt)');
      assert.ok(Math.hypot(u.x - get.x, u.z - get.z) >= u.r + 2, b.id + ' apart from the garage desk');
      const at = b.spawnAt || u, spec = { name: 'Car', hp: 100 };
      const v = { pos: { x: at.x + 1, y: 0, z: at.z }, spec, health: 40, driver: null, sunk: false, removed: false };
      VG.Vehicles = { list: [v], nearest(x, z, r, f) { // as vehicles.js
        let best = null, bd = r;
        for (const w of this.list) { if (w.removed || (f && !f(w))) continue; const d = Math.hypot(w.pos.x - x, w.pos.z - z); if (d < bd) { bd = d; best = w; } }
        return best;
      } };
      const use = B.repairUse(b, u), st = E.newState(); st.cash = 1000; E._reset(st);
      assert.ok(use.ok(), b.id + ' damaged vehicle seen');
      assert.match(use.label, /Repair the car, ৳480/);
      use.fn();
      assert.strictEqual(v.health, 100, 'repaired'); assert.strictEqual(E.balance(), 520, 'paid');
      assert.ok(!use.ok(), 'whole now: no prompt');
      v.health = 10; st.cash = 100;
      use.fn(); assert.strictEqual(v.health, 10, 'not enough cash: not repaired'); assert.strictEqual(E.balance(), 100);
      v.driver = {}; assert.ok(!use.ok(), 'not while someone drives it'); v.driver = null;
      v.health = 0; assert.ok(!use.ok(), 'a wreck is past repair');
      v.health = 50; v.pos.x = at.x + (u.reach || 8) + 2; assert.ok(!use.ok(), 'too far from the bay');
    }
  } finally { VG.Vehicles = oldV; E._reset(E.newState()); }
});
