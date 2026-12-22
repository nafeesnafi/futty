// Islands economy, pure part (run: node --test games/vanguard/test/islands-economy.test.js)
const test = require('node:test');
const assert = require('node:assert');

require('../js/islands/world.js');
require('../js/islands/economy.js');
const I = globalThis.VG.Islands;
const E = I.Econ;

test('wallet: purchases never go negative, bad amounts are ignored', () => {
  const st = E.newState();
  assert.strictEqual(st.cash, E.START_CASH);
  assert.ok(E.spendMoney(st, 500));
  assert.strictEqual(st.cash, E.START_CASH - 500);
  assert.ok(!E.spendMoney(st, st.cash + 1), 'cannot spend more than you have');
  assert.ok(!E.spendMoney(st, -50), 'negative spend refused');
  assert.ok(!E.spendMoney(st, NaN));
  assert.strictEqual(E.addMoney(st, -100), st.cash, 'negative add ignored');
  assert.strictEqual(E.addMoney(st, Infinity), st.cash);
  assert.ok(E.spendMoney(st, st.cash), 'can spend exactly everything');
  assert.strictEqual(st.cash, 0);
  assert.ok(!E.spendMoney(st, 1));
  assert.ok(st.cash >= 0);
  E.addMoney(st, 1e12);
  assert.ok(st.cash <= 99999999, 'capped');
});

test('bank: deposit and withdraw move money without creating any', () => {
  const st = E.newState();
  assert.strictEqual(E.deposit(st, 1000), 1000);
  assert.strictEqual(st.cash + st.bank, E.START_CASH);
  assert.strictEqual(E.deposit(st, 1e9), E.START_CASH - 1000, 'only what you carry');
  assert.strictEqual(st.cash, 0);
  assert.strictEqual(E.withdraw(st, 5e9), E.START_CASH, 'only what is in the bank');
  assert.strictEqual(E.withdraw(st, 10), 0);
  assert.strictEqual(E.deposit(st, -5), 0);
  assert.strictEqual(E.deathLoss(1000), 100);
  assert.strictEqual(E.deathLoss(1e7), 2000);
  assert.strictEqual(E.deathLoss(-5), 0);
});

test('property: income accrues per full interval and stops at the cap', () => {
  const st = E.newState();
  st.cash = 100000;
  const def = E.PROP['tea-stall'];
  assert.ok(E.buyProp(st, def));
  assert.ok(!E.buyProp(st, def), 'cannot buy twice');
  assert.strictEqual(st.cash, 100000 - def.price);
  E.accrue(st, def.interval - 1);
  assert.strictEqual(st.props[def.id].pending, 0, 'nothing before a full interval');
  E.accrue(st, 1);
  assert.strictEqual(st.props[def.id].pending, def.income);
  E.accrue(st, def.interval * 2.5);
  assert.strictEqual(st.props[def.id].pending, def.income * 3);
  E.accrue(st, def.interval * 1000);
  assert.strictEqual(st.props[def.id].pending, def.cap, 'capped');
  const before = st.cash;
  assert.strictEqual(E.collect(st, def.id), def.cap);
  assert.strictEqual(st.cash, before + def.cap);
  assert.strictEqual(E.collect(st, def.id), 0, 'nothing left');
  // small steps add up the same as one big step
  const a = E.newState(); a.cash = 1e6; E.buyProp(a, E.PROP['cng-garage']);
  for (let i = 0; i < 2000; i++) E.accrue(a, 1 / 60 * 3);
  assert.strictEqual(a.props['cng-garage'].pending, Math.floor(100 / 90) * 400);
  // too poor to buy
  const poor = E.newState(); poor.cash = 10;
  assert.ok(!E.buyProp(poor, def));
  assert.strictEqual(poor.cash, 10);
  // selling returns 60% plus what is waiting
  st.props[def.id].pending = 200;
  const c0 = st.cash;
  assert.strictEqual(E.sellProp(st, def), Math.round(def.price * 0.6) + 200);
  assert.strictEqual(st.cash, c0 + Math.round(def.price * 0.6) + 200);
  assert.ok(!st.props[def.id]);
});

test('save / load round trip, offline income, bad data', () => {
  const st = E.newState();
  st.cash = 12345; st.bank = 999;
  st.cash += 50000; E.buyProp(st, E.PROP['fish-boat']);
  st.vehicles.car = 1; st.outfits.panjabi = 1; st.outfit = 'panjabi'; st.unlocked.feast = 1;
  st.props['fish-boat'].pending = 650;
  const t0 = 1_700_000_000_000;
  const json = JSON.stringify(E.serialize(st, t0));
  const back = E.deserialize(JSON.parse(json), t0);
  assert.strictEqual(back.cash, st.cash);
  assert.strictEqual(back.bank, 999);
  assert.deepStrictEqual(back.props, st.props);
  assert.ok(back.vehicles.car && back.outfits.panjabi && back.unlocked.feast);
  assert.strictEqual(back.outfit, 'panjabi');
  // an hour away: half rate, 1800 game seconds -> 15 intervals of 120 s for the boat, capped at 5000
  const later = E.deserialize(JSON.parse(json), t0 + 3600 * 1000);
  assert.strictEqual(later.props['fish-boat'].pending, Math.min(5000, 650 + 15 * 650));
  // garbage
  const bad = E.deserialize({ v: 1, cash: -5, bank: 'x', props: { nope: {}, 'tea-stall': { acc: 1e9, pending: -3 } }, outfit: 'leather', outfits: { leather: 0 } }, t0);
  assert.strictEqual(bad.cash, 0);
  assert.strictEqual(bad.bank, 0);
  assert.ok(!bad.props.nope);
  assert.strictEqual(bad.props['tea-stall'].pending, 0);
  assert.ok(bad.props['tea-stall'].acc <= E.PROP['tea-stall'].interval);
  assert.strictEqual(bad.outfit, 'camo', 'an outfit you do not own falls back');
  assert.strictEqual(E.deserialize(null, t0).cash, E.START_CASH);
  assert.strictEqual(E.deserialize({ v: 99, cash: 5 }, t0).cash, E.START_CASH);
});

test('price table sanity', () => {
  const ids = new Set();
  for (const sid in E.CATALOG) {
    const shop = E.CATALOG[sid];
    assert.ok(shop.name && shop.bn && shop.kind, sid);
    for (const it of shop.items) {
      assert.ok(!ids.has(it.id), 'unique item id ' + it.id); ids.add(it.id);
      assert.ok(Number.isInteger(it.price) && it.price >= 0 && it.price < 100000, it.id + ' price');
      assert.ok(it.name && it.bn, it.id + ' names');
      if (shop.kind === 'food' || shop.kind === 'restaurant') assert.ok(it.heal > 0 && it.price > 0, it.id + ' heals');
      if (it.heal) assert.ok(it.heal / Math.max(1, it.price) < 1, it.id + ' not too cheap');
      if (shop.kind === 'dealer') assert.ok((it.vehicle && it.price >= 1000) || (it.rent && it.price > 0), it.id);
      if (shop.kind === 'clothes' && it.outfit) assert.ok(it.price >= 0);
    }
  }
  // restaurant meals heal more than street snacks on average
  const avg = (k) => { const a = []; for (const s in E.CATALOG) if (E.CATALOG[s].kind === k) for (const it of E.CATALOG[s].items) a.push(it.heal); return a.reduce((x, y) => x + y, 0) / a.length; };
  assert.ok(avg('restaurant') > avg('food'));
  for (const p of E.PROPS) {
    const payback = p.price / p.income; // intervals to earn the price back
    assert.ok(payback >= 20 && payback <= 60, p.id + ' payback ' + payback);
    assert.ok(p.cap >= p.income * 5, p.id + ' cap');
    assert.ok(p.interval >= 30, p.id);
  }
  // pricier properties earn more per minute
  const rate = E.PROPS.map(p => p.income / p.interval);
  for (let i = 1; i < rate.length; i++) assert.ok(rate[i] >= rate[i - 1], 'rate grows with price');
  // every site points at something real; a few items are kept for mission unlocks
  for (const s of E.SITES) {
    assert.ok(I.byId[s.island], s.id);
    if (s.kind === 'shop') assert.ok(E.CATALOG[s.shop], s.id);
    if (s.kind === 'prop') assert.ok(E.PROP[s.prop], s.id);
  }
  assert.ok(Object.values(E.ITEMS).filter(i => i.lock).length >= 3);
});

test('sites find a free spot beside a road, the race start in open water', () => {
  for (const s of E.SITES) {
    const sp = E.findSpot(s, null);
    assert.ok(sp, 'spot for ' + s.id);
    if (s.kind === 'race') { assert.ok(I.heightAt(sp.x, sp.z) < -3, s.id + ' in water'); continue; }
    assert.ok(I.heightAt(sp.x, sp.z) > 0.8, s.id + ' on land');
    const rn = E.roadNear(sp.x, sp.z, s.island);
    assert.ok(rn.d >= 2.4 && rn.d <= 16, s.id + ' beside a road ' + rn.d.toFixed(1));
  }
  // a blocked area pushes the spot elsewhere
  const s = E.SITES[0], a = E.findSpot(s, null);
  const b = E.findSpot(s, (x, z, r) => Math.hypot(x - a.x, z - a.z) < 12 + r);
  assert.ok(b && Math.hypot(b.x - a.x, b.z - a.z) >= 12);
});

test('boat race: course in open water, checkpoints in order, prize by time', () => {
  const cps = E.raceCourse('village', { start: 0.6, arc: Math.PI * 1.1 });
  assert.ok(cps.length >= 6, 'checkpoints ' + cps.length);
  for (const c of cps) assert.ok(I.heightAt(c[0], c[1]) < -4, 'deep water');
  for (let i = 1; i < cps.length; i++) {
    const d = Math.hypot(cps[i][0] - cps[i - 1][0], cps[i][1] - cps[i - 1][1]);
    assert.ok(d > 60 && d < 600, 'spacing ' + d.toFixed(0));
  }
  const r = E.raceNew(cps);
  assert.ok(r.par > 10 && r.limit > r.par);
  // passing the wrong checkpoint does nothing
  assert.strictEqual(E.raceStep(r, cps[2][0], cps[2][1], 1), null);
  assert.strictEqual(r.idx, 0);
  assert.strictEqual(E.raceStep(r, cps[0][0] + 5, cps[0][1], 1), 'cp');
  assert.strictEqual(r.idx, 1);
  for (let i = 1; i < cps.length - 1; i++) assert.strictEqual(E.raceStep(r, cps[i][0], cps[i][1], 1), 'cp');
  assert.strictEqual(E.raceStep(r, cps[cps.length - 1][0], cps[cps.length - 1][1], 1), 'finish');
  assert.strictEqual(E.raceStep(r, 0, 0, 1), null, 'over');
  assert.strictEqual(E.racePrize(r).medal, 'gold');
  const slow = E.raceNew(cps); slow.state = 'finish'; slow.t = slow.par * 1.2;
  assert.strictEqual(E.racePrize(slow).medal, 'silver');
  slow.t = slow.par * 1.5; assert.strictEqual(E.racePrize(slow).medal, 'bronze');
  slow.t = slow.par * 3; assert.strictEqual(E.racePrize(slow).medal, null);
  assert.ok(E.racePrize(slow).prize > 0);
  const late = E.raceNew(cps);
  assert.strictEqual(E.raceStep(late, 0, 0, late.limit + 1), 'timeout');
  assert.strictEqual(E.racePrize(late).prize, 0);
});

test('street cricket: timing decides the runs', () => {
  assert.strictEqual(E.cricketShot(0), 6);
  assert.strictEqual(E.cricketShot(-0.05), 4);
  assert.strictEqual(E.cricketShot(0.1), 2);
  assert.strictEqual(E.cricketShot(0.15), 1);
  assert.strictEqual(E.cricketShot(0.2), 0);
  assert.strictEqual(E.cricketShot(0.5), -1);
  assert.strictEqual(E.cricketShot(null), -1);
  assert.strictEqual(E.cricketPrize(36, 0), 36 * 25 + 250);
  assert.strictEqual(E.cricketPrize(10, 2), 250);
  assert.strictEqual(E.cricketPrize(0, 6), 0);
});

test('live wallet API: add, spend, listeners, unlocks', () => {
  E._reset();
  const seen = [];
  const off = E.onChange((b, d, why) => seen.push([b, d, why]));
  assert.strictEqual(E.balance(), E.START_CASH);
  assert.strictEqual(E.add(500, 'mission'), E.START_CASH + 500);
  assert.ok(E.canAfford(E.START_CASH + 500) && !E.canAfford(E.START_CASH + 501));
  assert.ok(!E.spend(1e9, 'x'));
  assert.ok(E.spend(100, 'food'));
  assert.deepStrictEqual(seen, [[E.START_CASH + 500, 500, 'mission'], [E.START_CASH + 400, -100, 'food']]);
  off(); E.add(1, 'x'); assert.strictEqual(seen.length, 2);
  assert.ok(!E.isUnlocked('veh-jeep'));
  assert.ok(E.unlock('jeep-army'), 'mission unlock id opens the jeep');
  assert.ok(E.isUnlocked('veh-jeep'));
  assert.ok(!E.isUnlocked('feast') && E.isUnlocked('kacchi') && E.isUnlocked('unknown-item'));
  assert.ok(E.unlock('feast')); assert.ok(E.isUnlocked('feast')); assert.ok(!E.unlock('feast'));
  assert.ok(!E.owned('tea-stall') && !E.owned('veh-car') && E.owned('outfit-camo') && !E.owned(null));
  E._reset();
});

test('mission unlocks and discounts', () => {
  const st = E.newState();
  for (const id in E.UNLOCK_MAP) for (const it of E.UNLOCK_MAP[id]) assert.ok(E.ITEMS[it] && E.ITEMS[it].lock, id + ' -> ' + it);
  const ammo = E.ITEMS['ammo-all'], meal = E.ITEMS.kacchi, def = E.PROP['beach-hut'];
  assert.strictEqual(E.itemPrice(st, ammo), ammo.price);
  assert.ok(E.unlockIn(st, 'armory-discount'));
  assert.ok(!E.unlockIn(st, 'armory-discount'), 'only once');
  assert.ok(st.unlocked['ammo-extra'], 'alias unlocked too');
  assert.strictEqual(E.itemPrice(st, ammo), Math.round(ammo.price * 0.9));
  assert.strictEqual(E.itemPrice(st, meal), meal.price, 'discount only at the arms counter');
  E.unlockIn(st, 'property-discount');
  assert.strictEqual(E.propPrice(st, def), Math.round(def.price * 0.85));
  st.cash = E.propPrice(st, def);
  assert.ok(E.buyProp(st, def), 'discounted price is enough');
  assert.strictEqual(st.cash, 0);
  assert.ok(!E.unlockIn(st, null));
});
