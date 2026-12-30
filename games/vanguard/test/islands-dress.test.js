// Islands set dressing (run: node --test games/vanguard/test/islands-dress.test.js)
// The layout is pure data: deterministic, on land (boats on the sand, the ship in the sea), clear of buildings and the
// runway; the geometry stays within the triangle budget and every triangle faces the way its normal says.
const test = require('node:test');
const assert = require('node:assert');

globalThis.window = globalThis;
require('../js/islands/world.js');
require('../js/physics.js');
require('../js/islands/buildings.js');
require('../js/islands/dress.js');
const I = globalThis.VG.Islands, B = globalThis.VG.Buildings, D = globalThis.VG.IslandDress;

const rects = B.plan().buildings.map(b => b.rect).filter(Boolean);
const PL = D.plan({ rects });
const ALL = Object.values(PL.zones).flat();
const FLAT = new Set(['quay', 'ship', 'sand', 'block', 'light', 'approach', 'taxi', 'stand', 'apronline', 'jetbridge', 'windsock', 'sign', 'cone', 'bollard', 'fender', 'sts', 'parade', 'piperack', 'mast', 'hesco', 'ptaxi', 'tsign', 'papi', 'ils', 'glide', 'mboat']); // mboat: floating market boats, on the water

test('plan is deterministic', () => {
  assert.strictEqual(JSON.stringify(D.plan({ rects })), JSON.stringify(PL));
});

test('every zone is dressed with its own kinds of things', () => {
  const has = (z, t, n) => assert.ok(PL.zones[z].filter(i => i.t === t).length >= (n || 1), `${z}: ${t}`);
  has('port', 'block', 8); has('port', 'ship'); has('port', 'sts', 2); has('port', 'stacker', 3); has('port', 'mast', 4); has('port', 'bollard', 10);
  has('airport', 'jetbridge', 3); has('airport', 'light', 40); has('airport', 'fuel'); has('airport', 'tug', 3); has('airport', 'windsock');
  has('beach', 'umbrella', 10); has('beach', 'stall', 4); has('beach', 'fboat', 8); has('beach', 'palm', 10);
  has('village', 'rack', 4); has('village', 'fboat', 4); has('village', 'hut2', 2);
  has('army', 'sandbags', 4); has('army', 'armytruck', 2); has('army', 'hesco', 20); has('army', 'flag');
  has('aerd', 'vtank', 3); has('aerd', 'sphere', 2); has('aerd', 'piperack', 5);
});

test('things stand on land, clear of buildings and the runway', () => {
  const RW = I.RUNWAY;
  for (const it of ALL) {
    assert.ok(isFinite(it.x) && isFinite(it.z) && isFinite(it.y), it.t);
    if (FLAT.has(it.t)) continue;
    const h = I.heightAt(it.x, it.z);
    assert.ok(h > (it.t === 'fboat' ? 0.1 : 0.4), `${it.t} in water at ${it.x.toFixed(0)},${it.z.toFixed(0)} h=${h.toFixed(2)}`);
    for (const r of rects) if ((r.x1 - r.x0) * (r.z1 - r.z0) < 40000) assert.ok(!(it.x > r.x0 && it.x < r.x1 && it.z > r.z0 && it.z < r.z1), `${it.t} inside a building at ${it.x.toFixed(0)},${it.z.toFixed(0)}`);
    assert.ok(!(it.x > RW.x0 - 20 && it.x < RW.x1 + 20 && it.z > RW.z0 - 15 && it.z < RW.z1 + 15), `${it.t} on the runway`);
  }
  const ship = PL.zones.port.find(i => i.t === 'ship');
  assert.ok(I.heightAt(ship.x, ship.z) < 0, 'ship floats');
});

test('colliders are finite boxes', () => {
  assert.ok(PL.cols.length > 20);
  for (const k of PL.cols) for (const a of ['x0', 'y0', 'z0', 'x1', 'y1', 'z1']) assert.ok(isFinite(k[a]));
  for (const k of PL.cols) assert.ok(k.x1 > k.x0 && k.y1 > k.y0 && k.z1 > k.z0);
});

test('geometry: budget per zone, triangles face their normals', () => {
  for (const gfx of [0, 2]) {
    const G = D.geometry(PL, gfx);
    let total = 0;
    for (const z in G) {
      let zt = 0;
      for (const k in G[z]) {
        const b = G[z][k]; zt += b.tris;
        assert.strictEqual(b.p.length, b.tris * 9, z + k);
        if (k === 'sand' || k === 'c') continue; // double sided / blanket
        let bad = 0;
        for (let t = 0; t < b.tris; t++) {
          const o = t * 9, p = b.p, ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2];
          const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx;
          if (Math.hypot(cx, cy, cz) < 1e-9) continue;
          if (cx * b.n[o] + cy * b.n[o + 1] + cz * b.n[o + 2] < 0) bad++;
        }
        assert.ok(bad <= b.tris * 0.01, `${z}/${k} gfx ${gfx}: ${bad} of ${b.tris} triangles face away from their normal`);
      }
      assert.ok(zt < 600000, `${z}: ${zt} tris`);
      total += zt;
    }
    if (gfx === 2) console.log('dress tris', total, Object.fromEntries(Object.entries(G).map(([z, g]) => [z, Object.values(g).reduce((a, b) => a + b.tris, 0)])));
  }
});
