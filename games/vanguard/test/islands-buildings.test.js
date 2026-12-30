// Islands buildings (run: node --test games/vanguard/test/islands-buildings.test.js)
// The layout, colliders and lifts are pure data; the walks below drive the real player controller (VG.Phys.move)
// through the colliders: in at the front door, up every flight of stairs to the roof, and up and down in the lift.
const test = require('node:test');
const assert = require('node:assert');

globalThis.window = globalThis;
require('../js/islands/world.js');
require('../js/physics.js');
require('../js/islands/buildings.js');
const I = globalThis.VG.Islands, P = globalThis.VG.Phys, B = globalThis.VG.Buildings;
const T = B._test;

const PLAN = B.plan();
const towers = PLAN.buildings.filter(b => b.kind === 'tower');
const tall = towers.filter(b => b.N >= 8);

function sig(pl) {
  return JSON.stringify(pl.buildings.map(b => [b.id, b.kind, b.N, b.rect, b.cols.length, b.parts.length]));
}
// physics world with every collider of the plan (interiors switched on)
function physics() {
  P.reset();
  P.groundAt = (x, z, y) => Math.max(I.groundAt(x, z, y), -1.35);
  for (const b of PLAN.buildings) for (const k of b.cols) { k.dead = false; P.add(k); }
}
const v3 = (x, y, z) => ({ x, y, z });
function body(x, y, z) { return { pos: v3(x, y, z), vel: v3(0, 0, 0), radius: 0.35, height: 1.8, onGround: true, stepUp: 0 }; }
// walk through waypoints [[x, z]] like the player (4.5 m/s, gravity, step-up); returns the body or throws when stuck
function walk(e, pts, extra) {
  const dt = 1 / 60;
  for (const [tx, tz] of pts) {
    let t = 0, best = 1e9, since = 0;
    for (;;) {
      const dx = tx - e.pos.x, dz = tz - e.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.12) break;
      const sp = Math.min(4.5, d / dt);
      e.vel.x = dx / d * sp; e.vel.z = dz / d * sp;
      e.vel.y -= P.GRAVITY * dt;
      if (extra) extra(dt);
      P.move(e, dt);
      t += dt; since += dt;
      if (d < best - 0.05) { best = d; since = 0; }
      if (since > 3) throw new Error(`stuck at ${e.pos.x.toFixed(2)},${e.pos.y.toFixed(2)},${e.pos.z.toFixed(2)} heading ${tx.toFixed(2)},${tz.toFixed(2)}`);
      if (e.pos.y < -5) throw new Error('fell out of the world');
    }
  }
  // settle
  for (let i = 0; i < 30; i++) { e.vel.x = e.vel.z = 0; e.vel.y -= P.GRAVITY / 60; P.move(e, 1 / 60); }
  return e;
}
const W = (b, x, z) => T.xf(b, x, z);

test('plan is deterministic and seed-dependent', () => {
  const a = sig(PLAN), b = sig(B.plan());
  assert.strictEqual(a, b);
  assert.notStrictEqual(a, sig(B.plan(7)));
});

test('downtown has high-rises of 8-20 floors, a dozen of them enterable, and every functional building', () => {
  const shells = PLAN.buildings.filter(b => b.kind === 'shell');
  assert.ok(shells.length >= 60, 'shells ' + shells.length);
  assert.ok(tall.length >= 8, 'enterable high-rises ' + tall.length);
  for (const b of tall) { assert.ok(b.N >= 8 && b.N <= 20, b.name + ' floors ' + b.N); assert.strictEqual(b.lifts.length, 1, b.name + ' lift'); }
  assert.ok(Math.max(...PLAN.buildings.map(b => b.N)) === 20, 'a 20-floor tower');
  const fn = (f, island) => PLAN.buildings.filter(b => b.func === f && (!island || I.islandAt(b.rect.x0, b.rect.z0).id === island));
  for (const f of ['hospital', 'armory', 'garage', 'safehouse']) assert.ok(fn(f, 'city').length === 1, 'city ' + f);
  for (const f of ['hospital', 'armory']) assert.ok(fn(f, 'army').length === 1, 'army ' + f);
  assert.ok(fn('safehouse', 'beach').length === 1, 'beach safehouse');
  const boats = PLAN.buildings.filter(b => b.func === 'garage' && b.vehicle === 'speedboat');
  assert.strictEqual(boats.length, 2, 'boatyard and village ghat');
  for (const b of PLAN.buildings.filter(b => b.func)) assert.ok(b.uses.length >= 1 && b.uses[0].label, b.id + ' has a prompt');
  // the city helipad zone and the hospital have rooftop pads
  assert.ok(PLAN.helipads.some(h => h.zone === 'city-helipad-5' && h.y > 60), 'tower helipad');
  assert.ok(PLAN.helipads.some(h => h.zone === 'city-hospital-1'), 'hospital helipad');
  // character of the other islands
  const kinds = new Set(PLAN.buildings.map(b => b.kind));
  for (const k of ['warehouse', 'crane', 'containers', 'terminal', 'atc', 'hangar', 'barracks', 'wall', 'hut', 'hotel', 'assembly', 'launchtower']) assert.ok(kinds.has(k), k);
});

test('no building stands on a road, a bridge approach, the runway, the launch pad or the spawn point', () => {
  const keep = T.keepOut();
  for (const b of PLAN.buildings) {
    const rects = b.noBlock ? b.cols.filter(k => !k.far) : [b.rect];
    for (const r of rects) {
      assert.ok(T.roadClear(r) > 0.5, `${b.id} ${b.name || ''} on a road (${T.roadClear(r).toFixed(2)})`);
      assert.ok(T.bridgeClear(r), b.id + ' on a bridge approach');
      for (const k of keep) assert.ok(!(r.x0 < k.x1 && r.x1 > k.x0 && r.z0 < k.z1 && r.z1 > k.z0), b.id + ' in a keep-out area');
    }
  }
  // and not on each other, and on land
  const list = PLAN.buildings.filter(b => !b.noBlock);
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i].rect, c = list[j].rect;
    assert.ok(!(a.x0 < c.x1 && a.x1 > c.x0 && a.z0 < c.z1 && a.z1 > c.z0), list[i].id + ' overlaps ' + list[j].id);
  }
  for (const b of list) assert.ok(T.groundRange(b.rect.x0, b.rect.z0, b.rect.x1, b.rect.z1)[0] > 0.5, b.id + ' on land');
});

test('stairs: every rise is a step the controller can climb and the flights meet the slabs', () => {
  for (const b of towers) {
    const solids = b.cols.filter(k => !k.far);
    // the column of boxes under a local point, as tops
    const topAt = (lx, lz, yMin, yMax) => {
      const [x, z] = W(b, lx, lz);
      let t = -1e9;
      for (const k of solids) if (x > k.x0 && x < k.x1 && z > k.z0 && z < k.z1 && k.y1 > yMin && k.y1 <= yMax && k.y1 > t) t = k.y1;
      return t;
    };
    for (let f = 0; f < b.N; f++) {
      const y = b.y0 + f * B.FH, seq = [];
      seq.push(topAt(B.FLW / 2, B.LAND + B.RUN + 0.5, y - 0.1, y + 0.1));                       // floor landing
      for (let j = 0; j < B.NST; j++) seq.push(topAt(B.FLW / 2, B.LAND + B.RUN - (j + 0.5) * B.TREAD, y, y + 1.6)); // flight A
      seq.push(topAt(B.WELL_W / 2, B.LAND / 2, y + 1.6, y + 1.8));                               // mid landing
      for (let j = 0; j < B.NST; j++) seq.push(topAt(B.FLW + B.DIV + B.FLW / 2, B.LAND + (j + 0.5) * B.TREAD, y + 1.8, y + 3.4)); // flight B
      seq.push(topAt(B.FLW / 2, B.LAND + B.RUN + 0.5, y + 3.4, y + B.FH + 0.1));                 // next landing
      for (let i = 1; i < seq.length; i++) {
        const r = seq[i] - seq[i - 1];
        assert.ok(r > 0.05 && r <= 0.52, `${b.name} floor ${f} step ${i}: rise ${r.toFixed(3)} (${seq.map(v => v.toFixed(2)).join(' ')})`);
      }
      assert.ok(Math.abs(seq[seq.length - 1] - (y + B.FH)) < 1e-6, b.name + ' arrives at the next floor');
    }
  }
});

test('the player controller walks in at the front door and up every floor to the roof', () => {
  physics();
  for (const b of tall.concat(towers.filter(t => t.func))) {
    const d = b.W >= 22 ? b.W * 0.5 - 3 : b.W / 2;
    const out = W(b, d, b.D + 2.5);
    const e = body(out[0], I.groundAt(out[0], out[1]) + 0.01, out[1]);
    const ax = B.FLW / 2, bx = B.FLW + B.DIV + B.FLW / 2, front = B.LAND + B.RUN + 0.8, back = B.LAND / 2;
    const path = [W(b, d, b.D - 1), W(b, ax + 0.5, b.D - 1.2), W(b, ax, front)];
    walk(e, path);
    assert.ok(Math.abs(e.pos.y - b.y0) < 0.05, `${b.name}: in the lobby (${e.pos.y.toFixed(2)} vs ${b.y0.toFixed(2)})`);
    for (let f = 0; f < b.N; f++) {
      walk(e, [W(b, ax, back), W(b, bx, back), W(b, bx, front), W(b, ax, front)]);
      const want = b.y0 + (f + 1) * B.FH;
      assert.ok(Math.abs(e.pos.y - want) < 0.05, `${b.name}: floor ${f + 1} at ${e.pos.y.toFixed(2)}, want ${want.toFixed(2)}`);
    }
    // out onto the roof in front of the stair housing
    walk(e, [W(b, ax, front + 2.5)]);
    assert.ok(Math.abs(e.pos.y - b.top) < 0.05, b.name + ' stands on the roof');
    // and back down one flight
    walk(e, [W(b, ax, front), W(b, bx, front), W(b, bx, back), W(b, ax, back), W(b, ax, front)]);
    assert.ok(Math.abs(e.pos.y - (b.top - B.FH)) < 0.05, b.name + ' walked down to the top floor');
  }
});

test('with the interior switched off (player far away) the shell still holds: lobby floor, walls and roof', () => {
  physics();
  for (const b of tall) {
    for (const k of b.cols) if (k.inner) k.dead = true;
    const [lx, lz] = W(b, b.W - 3, b.D - 3), e = body(lx, b.y0 + 0.01, lz); // a respawn or teleport into the lobby
    for (let i = 0; i < 30; i++) { e.vel.y -= P.GRAVITY / 60; P.move(e, 1 / 60); }
    assert.ok(Math.abs(e.pos.y - b.y0) < 0.02, b.name + ' stays on the lobby floor');
    const r = body(lx, b.top + 3, lz); // dropped on the roof by a helicopter
    for (let i = 0; i < 90; i++) { r.vel.y -= P.GRAVITY / 60; P.move(r, 1 / 60); }
    assert.ok(Math.abs(r.pos.y - b.top) < 0.02, b.name + ' roof holds');
    for (const k of b.cols) if (k.inner) k.dead = false;
  }
});

test('walls hold: no walking out through a facade', () => {
  physics();
  const b = tall[0], [cx, cz] = W(b, b.W - 3, b.D / 2);
  const e = body(cx, b.y0 + 0.01, cz);
  assert.throws(() => walk(e, [W(b, b.W + 3, b.D / 2)]), /stuck/);
  assert.ok(e.pos.y < b.y0 + 0.1, 'still inside');
  const [ix, iz] = W(b, b.W + 0.5, b.D / 2);
  assert.ok(!P.fits(ix, b.y0 + 5, iz, 0.35, 1.8), 'wall at the facade');
});

test('lift: called from the ground it rides to the roof and back, doors only open where the car stands', () => {
  physics();
  for (const b of tall) {
    const spec = b.lifts[0], L = B.Lift(spec), N = spec.ys.length - 1;
    const doorsOpen = () => spec.doors.map(d => !d.dead);
    assert.deepStrictEqual(doorsOpen(), spec.ys.map((_, k) => k !== 0), 'only the ground door open at the start');
    // the player waits in front of the ground door, walks in, presses the button
    const c0 = spec.callAt[0], e = body(c0[0], spec.ys[0] + 0.01, c0[2]);
    const sx = (L.shaft.x0 + L.shaft.x1) / 2, sz = (L.shaft.z0 + L.shaft.z1) / 2;
    walk(e, [[sx, sz]]);
    assert.ok(L.onCar(e), b.name + ' rider on the car');
    assert.strictEqual(L.call(N), 'coming');
    let t = 0;
    while (!(L.state === 'open' && L.floor === N) && t < 60) {
      const dt = 1 / 60;
      L.update(dt, [e]);
      e.vel.x = e.vel.z = 0; e.vel.y -= P.GRAVITY * dt; P.move(e, dt);
      t += dt;
    }
    assert.strictEqual(L.floor, N, b.name + ' arrived');
    assert.ok(Math.abs(L.car.y1 - b.top) < 1e-9 && Math.abs(e.pos.y - b.top) < 0.05, `${b.name}: rider on the roof (${e.pos.y.toFixed(2)} / ${b.top.toFixed(2)})`);
    assert.ok(t < (b.top - b.y0) / L.speed + 2, 'quick ride');
    assert.deepStrictEqual(doorsOpen(), spec.ys.map((_, k) => k !== N), 'only the roof door open');
    // out of the lift onto the roof
    const cN = spec.callAt[N];
    walk(e, [[cN[0], cN[2]]]);
    assert.ok(Math.abs(e.pos.y - b.top) < 0.05, b.name + ' stepped out on the roof');
    // a call from the ground floor brings it back down (the doorway is clear)
    L.call(0);
    for (let i = 0; i < 60 * 30 && !(L.state === 'open' && L.floor === 0); i++) L.update(1 / 60, [e]);
    assert.strictEqual(L.floor, 0);
    assert.ok(Math.abs(L.car.y1 - b.y0) < 1e-9);
  }
});

test('lift waits while someone stands in its doorway', () => {
  const b = tall[0], spec = JSON.parse(JSON.stringify(b.lifts[0]));
  const L = B.Lift(spec), c = spec.callAt[0];
  const z = spec.doorZone, e = body((z.x0 + z.x1) / 2, spec.ys[0], (z.z0 + z.z1) / 2);
  L.call(3);
  for (let i = 0; i < 120; i++) L.update(1 / 60, [e]);
  assert.strictEqual(L.state, 'open', 'held open');
  e.pos.x = c[0] + 3; e.pos.z = c[2] + 3;
  for (let i = 0; i < 10; i++) L.update(1 / 60, [e]);
  assert.strictEqual(L.state, 'moving', 'leaves once clear');
});

test('lift from a middle floor: up or down to any floor, with a rider', () => {
  physics();
  const ride = (L, e, k) => {
    assert.strictEqual(L.call(k), 'coming');
    let t = 0;
    while (!(L.state === 'open' && L.floor === k) && t < 60) {
      const dt = 1 / 60;
      L.update(dt, [e]);
      e.vel.x = e.vel.z = 0; e.vel.y -= P.GRAVITY * dt; P.move(e, dt);
      t += dt;
    }
    assert.strictEqual(L.floor, k, 'arrived at ' + k);
    assert.ok(Math.abs(e.pos.y - L.ys[k]) < 0.05, `rider at floor ${k} (${e.pos.y.toFixed(2)} / ${L.ys[k].toFixed(2)})`);
  };
  for (const b of tall.slice(0, 4)) {
    const spec = b.lifts[0], L = B.Lift(spec), N = spec.ys.length - 1, mid = Math.floor(N / 2);
    const sx = (L.shaft.x0 + L.shaft.x1) / 2, sz = (L.shaft.z0 + L.shaft.z1) / 2, e = body(sx, spec.ys[0] + 0.01, sz);
    ride(L, e, mid);          // ground -> middle
    ride(L, e, N - 1);        // middle -> up (the old panel only went down from here)
    ride(L, e, 2);            // down to a low floor
    ride(L, e, N);            // the roof
    assert.deepStrictEqual(spec.doors.map(d => !d.dead), spec.ys.map((_, k) => k !== N), b.name + ' only the roof door open');
    // the rider walks out onto the floor in front of the doors at a middle floor
    ride(L, e, mid);
    const c = spec.callAt[mid];
    walk(e, [[c[0], c[2]]]);
    assert.ok(Math.abs(e.pos.y - spec.ys[mid]) < 0.05, b.name + ' stepped out at floor ' + mid);
  }
});

test('lift panel: one button per stop, unique keys, the current floor marked', () => {
  for (const b of tall) {
    const at = Math.min(3, b.N), rows = B.liftPanel(b, at, (bb, k) => (k === 1 ? 'note' : ''));
    assert.strictEqual(rows.length, b.N + 1, b.name);
    assert.deepStrictEqual(rows.map(r => r.k), rows.map((_, i) => i));
    assert.strictEqual(rows[0].key, 'G'); assert.strictEqual(rows[b.N].key, 'R');
    assert.match(rows[b.N].bn, /ছাদ/);
    if (b.helipad) assert.match(rows[b.N].bn, /হেলিপ্যাড/);
    const keys = rows.map(r => r.key).filter(Boolean);
    assert.strictEqual(new Set(keys).size, keys.length, 'unique keys');
    for (const r of rows) if (r.k >= 1 && r.k <= 9 && r.k < b.N) assert.strictEqual(r.key, String(r.k));
    assert.deepStrictEqual(rows.filter(r => r.cur).map(r => r.k), [at]);
    assert.match(rows[at].note, /You are here/);
    if (at !== 1) assert.strictEqual(rows[1].note, 'note');
    for (const r of rows) assert.ok(r.name && r.bn, 'English and Bangla names');
  }
  assert.strictEqual(B.bnNum(17), '১৭');
});

test('draw calls and triangles stay inside the per-preset budget', () => {
  // gfx 2: the old frame (about 140 calls, 0.4M triangles) plus at most 500 calls and 1.5M triangles of facade dressing
  const NEAR = [120, 220, 320, 420], VIEW = [700, 950, 1300, 1700], DECO = [0, 120, 180, 240], LIM = { 0: [200, 250000], 2: [640, 1900000] };
  const ST = { 0: T.groupStats(PLAN, 0), 2: T.groupStats(PLAN, 2) };
  for (const [cx, cz] of [[0, 0], [I.spawn.x, I.spawn.z], [200, -170], [-60, 150], [1300, 0], [-1450, 50]]) for (const gfx of [0, 2]) {
    let calls = 0, tris = 0;
    for (const g of ST[gfx]) {
      const d = Math.max(0, Math.hypot(g.x - cx, g.z - cz) - g.r), near = g.city ? d < NEAR[gfx] : d < VIEW[gfx];
      if (near) for (const k of Object.keys(g.near)) {
        if (!g.near[k] || (g.deco[k] && d >= DECO[gfx])) continue;
        const pass = (k === 's' || k === 'q') && gfx >= 1 ? 2 : 1; calls += pass; tris += g.near[k] * pass;
      } else if (g.far && d < VIEW[gfx]) { calls += g.farN; tris += g.far; }
      if (near && d < 60) { calls += 2; tris += g.inside; } // an interior or two close by
    }
    assert.ok(calls < LIM[gfx][0] && tris < LIM[gfx][1], `gfx ${gfx} at ${cx},${cz}: ${calls} calls, ${tris} triangles`);
  }
});

test('the Mustafa group buildings are downtown, named exactly, and the HQ is the tallest', () => {
  const L = PLAN.landmarks, names = L.map(l => l.name);
  assert.deepStrictEqual(names, ['Mustafa Group of Industries', 'Mustafa Corporate House', 'Mustafa Family Foundation', 'Mustafa Trades']);
  const hq = L[0], others = PLAN.buildings.filter(b => b.id !== hq.id).map(b => b.top || 0);
  assert.ok(hq.top > Math.max(...others), 'HQ crown and mast top the skyline');
  for (const l of L) {
    assert.ok(Math.hypot(l.x, l.z) < 330, l.name + ' downtown');
    const b = PLAN.buildings.find(q => q.id === l.id);
    assert.strictEqual(b.name, l.name);
    const boards = T.brandBoards(b);
    assert.ok(boards.some(s => s.kind === 'roof') && boards.some(s => s.kind === 'door') && boards.some(s => s.kind === 'plaque'));
  }
});
