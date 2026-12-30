// Division dressing (run: node --test games/vanguard/test/islands-divisions.test.js)
// Each island shows its division: a welcome sign (English + Bangla) at every bridge end, and its own places:
// Chattogram container terminal, Sylhet tea gardens, Rajshahi paddies and mango orchard, Khulna mangroves,
// Barishal floating market, Rangpur town bazaar and rail yard. Pure layout and geometry, checked here.
const test = require('node:test');
const assert = require('node:assert');

globalThis.window = globalThis;
require('../js/islands/world.js');
require('../js/physics.js');
require('../js/islands/vehicles.js');
require('../js/islands/buildings.js');
require('../js/islands/dress.js');
const I = globalThis.VG.Islands, B = globalThis.VG.Buildings, D = globalThis.VG.IslandDress, V = globalThis.VG.Vehicles;

const rects = B.plan().buildings.map(b => b.rect).filter(Boolean);
const PL = D.plan({ rects });
const DIV = Object.keys(PL.zones).filter(k => k.indexOf('div-') === 0);
const ALL = [].concat(...DIV.map(k => PL.zones[k]));
const of = (t) => ALL.filter(i => i.t === t);
const on = (it) => (I.islandAt(it.x, it.z) || {}).id;

test('a welcome sign at both ends of every bridge, for the island it leads onto', () => {
  const rows = D.signRows();
  assert.ok(rows.length <= 16, 'atlas rows');
  I.ISLANDS.forEach((isl, i) => {
    assert.ok(rows[i].en.indexOf(isl.name.toUpperCase()) >= 0 && rows[i].bn.indexOf(isl.bn) === 0, isl.id + ' sign text');
    assert.ok(/স্বাগতম/.test(rows[i].bn));
  });
  const signs = of('isign').filter(s => s.row < 7);
  for (const br of I.BRIDGES) for (const id of [br.from, br.to]) {
    const s = signs.find(q => q.bridge === br.id && q.island === id);
    assert.ok(s, `${br.id} bridge: sign for ${id}`);
    assert.strictEqual(on(s), id, `${br.id}: the ${id} sign stands on ${id}`);
    assert.strictEqual(I.ISLANDS[s.row].id, id);
  }
  for (const isl of I.ISLANDS) assert.ok(signs.some(s => s.island === isl.id), isl.id + ' welcomes');
});

test('every division place is there, on its island, with its sign', () => {
  const want = { ctg: 'city', tea: 'jungle', mango: 'beach', paddy: 'beach', mangrove: 'port', market: 'village', bazaar: 'army', rail: 'army' };
  const lm = D.placeLandmarks(PL);
  for (const k in want) {
    const s = of('isign').find(q => q.row === D.PLACE_ROW[k]);
    assert.ok(s, k + ' sign');
    assert.strictEqual(on(s), want[k], k + ' sign on ' + want[k]);
    assert.ok(lm.some(l => l.id === 'div-' + k && l.island === want[k] && l.name === D.PLACES[k][0] && l.bn === D.PLACES[k][1]), k + ' on the map');
  }
  const count = (t, isl, n) => { const c = of(t).filter(i => on(i) === isl).length; assert.ok(c >= n, `${t} on ${isl}: ${c}`); };
  count('block', 'city', 4); count('teapatch', 'jungle', 4); count('paddy', 'beach', 8); count('mango', 'beach', 60);
  count('mangrove', 'port', 20); count('mboat', 'village', 8); count('stall', 'army', 6); count('track', 'army', 20); count('wagon', 'army', 3);
  for (const p of of('teapatch')) assert.ok(p.segs.length >= 60 && p.segs.every(s => I.heightAt(s[0], s[1]) > 4), 'tea rows on the slopes');
  for (const b of of('mboat')) assert.ok(I.heightAt(b.x, b.z) < -0.5, 'market boats float');
});

test('clear of roads, buildings, bridges, the boat ghats and each other', () => {
  const segD = (px, pz, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1; let t = ((px - a[0]) * dx + (pz - a[1]) * dz) / L; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t); };
  const ghats = V.ghats();
  for (const it of ALL) {
    if (it.t === 'track' || it.t === 'wagon' || it.t === 'station') continue; // the rail yard has its own lane
    for (const r of I.roads) for (let i = 0; i + 1 < r.pts.length; i++) assert.ok(segD(it.x, it.z, r.pts[i], r.pts[i + 1]) > r.width / 2 + 1, `${it.t} on a road at ${Math.round(it.x)},${Math.round(it.z)}`);
    assert.strictEqual(I.deckAt(it.x, it.z), null, it.t + ' on a bridge');
    for (const q of rects) if ((q.x1 - q.x0) * (q.z1 - q.z0) < 40000) assert.ok(!(it.x > q.x0 && it.x < q.x1 && it.z > q.z0 && it.z < q.z1), `${it.t} inside a building`);
    if (it.t === 'mangrove' || it.t === 'mboat') for (const g of ghats) assert.ok(segD(it.x, it.z, [g.x0, g.z0], [g.x1, g.z1]) > 8, `${it.t} on the ${g.name} jetty`);
  }
  const rs = D.divisionRects();
  assert.ok(rs.length >= 5, 'the islands\' own trees give way to the estate, orchard, paddies, yards');
});

test('geometry is light: few draw calls, a modest triangle count, thinner on Low', () => {
  const tris = (gfx) => { const G = D.geometry(PL, gfx); let t = 0, calls = 0; for (const k of DIV) for (const m in G[k]) if (G[k][m].tris) { t += G[k][m].tris; calls++; } return [t, calls, G]; };
  const [hi, callsHi, G] = tris(1), [lo] = tris(0);
  assert.ok(hi < 70000, 'division tris ' + hi);
  assert.ok(lo < hi * 0.85, `Low is lighter (${lo} of ${hi})`);
  assert.ok(callsHi <= 20, 'draw calls ' + callsHi);
  assert.ok(G['div-signs'].isg.tris >= 20 * 2, 'sign boards textured');
  for (const k of DIV) for (const m in G[k]) { const b = G[k][m]; assert.strictEqual(b.p.length, b.tris * 9, k + m); if (m === 'isg') assert.strictEqual(b.u.length, b.tris * 6); }
  console.log('division tris', hi, 'low', lo, 'calls', callsHi);
});
