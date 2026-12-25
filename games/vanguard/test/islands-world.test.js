// Islands world, pure part (run: node --test games/vanguard/test/islands-world.test.js)
// The terrain, bridges, zones and roads are generated from seeds in node exactly as in the browser.
const test = require('node:test');
const assert = require('node:assert');

require('../js/islands/world.js');
const I = globalThis.VG.Islands;

test('seven islands, inside the bounds, none overlapping', () => {
  assert.strictEqual(I.ISLANDS.length, 7);
  for (const a of I.ISLANDS) {
    assert.ok(a.R * 2 >= 600 && a.R * 2 <= 1600, a.id + ' size');
    assert.ok(Math.abs(a.x) + a.R * 1.2 < I.BOUNDS.x1 && Math.abs(a.z) + a.R * 1.2 < I.BOUNDS.z1, a.id + ' inside');
    for (const b of I.ISLANDS) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > (a.R + b.R) * 1.08, a.id + '/' + b.id + ' apart');
  }
});

test('heightAt is deterministic, land in the middle, sea between islands', () => {
  const pts = [[0, 0], [123.4, -567.8], [1350, -1550], [-1250, -1400], [700, 900], [2400, 2400]];
  const a = pts.map(([x, z]) => I.heightAt(x, z)), b = pts.map(([x, z]) => I.heightAt(x, z));
  assert.deepStrictEqual(a, b);
  for (const isl of I.ISLANDS) assert.ok(I.heightAt(isl.x, isl.z) > 1, isl.id + ' centre is land');
  assert.ok(I.isWater(700, 900), 'open sea between the city and the beach');
  assert.ok(I.heightAt(2400, 2400) < -20, 'deep water far out');
  // no holes: the whole world is finite and above the seabed
  for (let x = -2550; x <= 2550; x += 97) for (let z = -2550; z <= 2550; z += 97) {
    const h = I.heightAt(x, z);
    assert.ok(Number.isFinite(h) && h >= I._test.SEABED - 2 && h < 140, `${x},${z}: ${h}`);
  }
});

test('the terrain never steps more than a car can climb on roads', () => {
  for (const r of I.roads) {
    const pts = I.densify ? I.densify(r.pts, 2) : r.pts;
    for (let i = 1; i < r.pts.length; i++) {
      const [x0, z0] = r.pts[i - 1], [x1, z1] = r.pts[i];
      const d = Math.hypot(x1 - x0, z1 - z0) || 1, dh = Math.abs(I.groundAt(x1, z1) - I.groundAt(x0, z0));
      assert.ok(dh / d < 0.45, `${r.island} ${r.kind} slope ${(dh / d).toFixed(2)} at ${x0},${z0}`);
    }
    for (const [x, z] of r.pts) assert.ok(I.heightAt(x, z) > 0.3 || I.deckAt(x, z) !== null, `${r.island} road in the sea at ${x},${z}`);
    void pts;
  }
  assert.ok(I.roads.length >= 20, 'roads: ' + I.roads.length);
});

test('bridges join City to Port, Airport and Beach without gaps', () => {
  assert.strictEqual(I.BRIDGES.length, 6);
  for (const br of I.BRIDGES) {
    // both ends on land and the deck meets the ground there (no step)
    for (const t of [0, 1]) {
      const along = br.a + (br.b - br.a) * t, [x, z] = br.axis === 'x' ? [along, br.c] : [br.c, along];
      assert.ok(I.heightAt(x, z) > 1, br.id + ' end on land');
      assert.ok(Math.abs(I._test.deckY(br, t) - I.heightAt(x, z)) < 0.05, br.id + ' deck meets the ground');
    }
    // the middle is over water and high enough for boats
    const mid = (br.a + br.b) / 2, [mx, mz] = br.axis === 'x' ? [mid, br.c] : [br.c, mid];
    assert.ok(I.isWater(mx, mz), br.id + ' crosses water');
    assert.ok(I.groundAt(mx, mz) > 12, br.id + ' clearance');
    // a body under the deck is not lifted onto it; on the deck it stays there
    assert.ok(I.groundAt(mx, mz, -1) < 0, 'under the bridge');
    assert.ok(Math.abs(I.groundAt(mx, mz, I.deckAt(mx, mz)) - I.deckAt(mx, mz)) < 1e-9, 'on the bridge');
    // walkable: no step taller than 0.5 m along the deck every metre
    let prev = null;
    for (let s = 0; s <= br.len; s += 1) {
      const along = br.a + (br.b - br.a) * s / br.len, [x, z] = br.axis === 'x' ? [along, br.c] : [br.c, along];
      const g = I.groundAt(x, z, 50);
      if (prev !== null) assert.ok(Math.abs(g - prev) < 0.5, br.id + ' smooth at ' + s);
      prev = g;
    }
  }
});

test('zones are on land, named, and include every kind the other modules need', () => {
  const kinds = new Set(I.zones.map(z => z.kind));
  for (const k of ['city', 'port', 'airport', 'beach', 'jungle', 'village', 'army', 'launchpad', 'runway', 'helipad', 'garage', 'hospital', 'armory', 'safehouse'])
    assert.ok(kinds.has(k), 'zone kind ' + k);
  for (const z of I.zones) {
    assert.ok(I.heightAt(z.x, z.z) > 0.5, z.id + ' on land');
    assert.ok(z.name && z.bn, z.id + ' named');
  }
  assert.strictEqual(new Set(I.zones.map(z => z.id)).size, I.zones.length, 'unique ids');
});

test('flattened pads: runway and launch pad are level', () => {
  const rw = I.RUNWAY;
  for (let x = rw.x0; x <= rw.x1; x += 20) for (const z of [rw.z0, (rw.z0 + rw.z1) / 2, rw.z1])
    assert.ok(Math.abs(I.heightAt(x, z) - rw.y) < 0.05, `runway ${x},${z}`);
  const L = I.LAUNCH;
  for (let a = 0; a < 6.28; a += 0.5) assert.ok(Math.abs(I.heightAt(L.x + Math.cos(a) * 50, L.z + Math.sin(a) * 50) - L.y) < 0.05, 'launch pad level');
});

test('spawn point is on dry land in the city', () => {
  const s = I.spawn;
  assert.ok(I.heightAt(s.x, s.z) > 1);
  assert.strictEqual(I.islandAt(s.x, s.z).id, 'city');
  assert.ok(Math.abs(s.y - I.groundAt(s.x, s.z)) < 1e-9);
});

test('coastlines close around each island and sit at sea level', () => {
  for (const isl of I.ISLANDS) {
    const c = I.coast(isl, 64);
    assert.strictEqual(c.length, 64);
    for (const [x, z] of c) assert.ok(Math.abs(I._test.islandHeight(isl, x, z)) < 0.5, isl.id + ' coast at sea level');
  }
});

test('ground layers: city is paved or bare earth, the beach is sand, the jungle is lush, the sea has none', () => {
  const L = (x, z) => I.groundLayers(x, z, I.heightAt(x, z));
  const city = L(I.byId.city.x + 40, I.byId.city.z + 40);
  assert.ok(city.pave + city.mud > 0.8, 'city ground ' + JSON.stringify(city));
  let sand = 0, n = 0;
  for (let i = 0; i < 40; i++) { const b = I.byId.beach, a = i / 40 * 6.283, p = L(b.x + Math.cos(a) * b.R * 0.4, b.z + Math.sin(a) * b.R * 0.4); sand += p.sand; n++; }
  assert.ok(sand / n > 0.5, 'beach mostly sand ' + (sand / n).toFixed(2));
  assert.strictEqual(L(I.byId.jungle.x, I.byId.jungle.z).lush, 1);
  const sea = L(700, 900);
  assert.ok(sea.pave === 0 && sea.sand === 0 && sea.mud === 0);
  for (const k of ['pave', 'mud', 'sand', 'lush']) assert.ok(city[k] >= 0 && city[k] <= 1);
});
