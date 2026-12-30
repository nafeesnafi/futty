// Islands buildings in the running game (run: node --test games/vanguard/test/islands-building-use.test.js)
// Starts the whole game in the fake browser (tools/fake-browser.js) and plays it with the use key: rides a tower's
// lift to the roof and from a middle floor up and down with the floor panel's keys, buys at a street counter,
// rents a flat from the caretaker and sleeps in its bed, and has the garage repair a damaged car.
const test = require('node:test');
const assert = require('node:assert/strict');
const nodeTimers = require('timers');
const FB = require('../tools/fake-browser.js');

const sleep = (ms) => new Promise(r => nodeTimers.setTimeout(r, ms));
const DT = 1 / 60;

test('the use key in buildings: lift panel, street counter, caretaker and bed, garage repair', { timeout: 240000 }, async () => {
  FB.install({ settings: { gfx: 0, lite: true, wx: 'noon', fov: 80, sens: 1 } });
  const errors = [], cerr = console.error, cwarn = console.warn, clog = console.log;
  console.error = (...a) => errors.push(a.map(String).join(' ').slice(0, 300)); console.warn = () => {}; console.log = () => {};
  let VG;
  try {
    VG = FB.loadGame();
    const G = VG.Game, I = VG.Islands, B = VG.Buildings, E = I.Econ, IN = VG.Interiors;
    G.noLock = true;
    if (VG.Audio && VG.Audio.init) VG.Audio.init();
    I.start();
    await sleep(60);
    assert.equal(G.built, 'islands');
    G.setPaused(false);
    const p = G.player, ticks = VG.ticks;
    const frame = (n) => {
      for (let i = 0; i < (n || 1); i++) {
        G.now += DT; G.step(DT, DT);
        for (const t of ticks) t(DT, DT, G);
        G.input.pressed = {};
      }
    };
    const put = (x, y, z, yaw) => { p.pos.set(x, y + 0.05, z); p.vel.set(0, 0, 0); p.yaw = yaw || 0; p.pitch = 0; p.alive = true; };
    const hint = () => (FB.document.getElementById('useHint') || {}).textContent || '';
    const use = () => { G.input.pressed.KeyE = true; frame(); };

    // ---------- the lift ----------
    const S = B.state(), L = S.lifts.find(l => l.ys.length >= 8), b = L.b, N = L.ys.length - 1;
    const cx = (L.shaft.x0 + L.shaft.x1) / 2, cz = (L.shaft.z0 + L.shaft.z1) / 2;
    put(cx, L.y, cz); frame(10);
    assert.match(hint(), /choose floor/, 'in-car prompt: ' + hint());
    use();
    let m = E._menu();
    assert.equal(m.id, 'choose', 'the floor panel opened');
    assert.equal(m.rows.length, N + 2, 'a button per stop and Close');
    assert.deepEqual([m.rows[0].key, m.rows[N].key], ['G', 'R']);
    assert.ok(!m.rows[0].ok, 'the floor you are on is not a choice');
    const ride = (k, label) => {
      for (let i = 0; i < 60 * 20 && !(L.state === 'open' && L.floor === k); i++) frame();
      frame(5);
      assert.equal(L.floor, k, label + ': the car stopped at ' + k);
      assert.ok(Math.abs(p.pos.y - L.ys[k]) < 0.1, `${label}: the player rode along (${p.pos.y.toFixed(2)} / ${L.ys[k].toFixed(2)})`);
    };
    E._key('KeyR'); assert.equal(E._menu().id, null, 'panel closed');
    ride(N, 'to the roof');
    use(); E._key('Digit3'); ride(3, 'roof to floor 3');
    use(); E._key('Digit6'); ride(6, 'floor 3 up to floor 6 (the old panel only went down)');
    use(); E._tap(E._menu().rows.findIndex(r => r.key === 'G')); ride(0, 'tap: down to the ground');

    // ---------- a street counter ----------
    const pl = B.lastPlan, counters = [];
    for (const bb of pl.buildings) for (const c of (bb.counters || [])) if (!c.shut) counters.push(c);
    assert.ok(counters.length > 50);
    let bought = 0;
    for (const c of counters.slice(0, 8)) {
      put(c.x, I.groundAt(c.x, c.z), c.z, Math.atan2(c.fx, c.fz)); frame(6);
      if (hint().indexOf(c.title[1]) < 0) continue; // something else in the way here (a parked car's prompt)
      use();
      m = E._menu();
      assert.deepEqual(m.title, c.title, 'the counter\'s own name');
      E.add(500, 'test'); p.health = 40;
      const cash = E.balance(); E._key('Digit1');
      assert.ok(E.balance() < cash && p.health > 40, 'bought the first item and it healed');
      E._key('Escape'); assert.equal(E._menu().id, null);
      bought++;
      break;
    }
    assert.equal(bought, 1, 'used a street counter');

    // ---------- a flat: the caretaker, then the bed ----------
    const apt = pl.buildings.find(x => x.itype === 'apartments' && !x.ihome && x.lifts.length);
    const desk = IN.floor(apt, 0, 'vis').uses.find(u => /Caretaker/.test(u.label));
    put(desk.x, apt.y0, desk.z); frame(30);
    assert.match(hint(), /Caretaker/);
    use();
    assert.match(E._menu().title[1], /Caretaker/);
    E.add(5000, 'test');
    E._key('Digit1'); // rent
    assert.ok(E.flat(apt.id) && E.flat(apt.id).rent > 0, 'rented');
    E._key('Escape');
    assert.match(B.floorNote(apt, 1), /Your flat/);
    const bed = IN.floor(apt, 1, 'vis').uses.find(u => /^Bed/.test(u.label));
    assert.ok(bed, 'the rented flat has a bed panel');
    put(bed.x, apt.y0 + B.FH, bed.z); frame(30);
    assert.match(hint(), /Bed/);
    p.health = 30; use();
    assert.match(E._menu().title[1], /Home/);
    assert.ok(E._menu().rows.some(r => /^Wear/.test(r.name)), 'the wardrobe');
    E._key('Digit1');
    assert.equal(p.health, 100, 'slept');
    const sv = G.store.get(I.saveKey, null);
    assert.ok(sv && sv.safe && Math.hypot(sv.safe.x - bed.x, sv.safe.z - bed.z) < 2, 'the respawn point is the flat');

    // ---------- the garage's repair bay ----------
    const gar = pl.buildings.find(x => x.func === 'garage' && x.vehicle === 'car'), ru = gar.uses.find(u => u.fn === 'repair');
    const car = VG.Vehicles.spawn('car', gar.spawnAt.x, I.groundAt(gar.spawnAt.x, gar.spawnAt.z) + 0.3, gar.spawnAt.z, 0);
    frame(30);
    VG.Vehicles.damage(car, 60, 'test');
    put(ru.x, I.groundAt(ru.x, ru.z), ru.z, Math.atan2(-(gar.spawnAt.x - ru.x), -(gar.spawnAt.z - ru.z))); frame(8);
    assert.match(hint(), /Repair the car/, 'repair prompt: ' + hint());
    E.add(2000, 'test'); const before = E.balance();
    use();
    assert.equal(car.health, car.spec.hp, 'repaired');
    assert.equal(before - E.balance(), E.repairCost(car.spec.hp - 60, car.spec.hp));
  } finally {
    console.error = cerr; console.warn = cwarn; console.log = clog;
  }
  assert.deepEqual(errors.filter(e => !/fetch|network|manifest|glb|gltf|voice/i.test(e)), [], 'no errors');
});
