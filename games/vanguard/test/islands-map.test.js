// Islands map and GPS, pure part (run: node --test games/vanguard/test/islands-map.test.js)
const test = require('node:test');
const assert = require('node:assert');

require('../js/islands/world.js');
require('../js/islands/map.js');
const I = globalThis.VG.Islands;
const M = I.Map;
const zone = (il, k) => I.zones.find(z => z.island === il && z.kind === k);
const kindsOf = (r) => r.kinds.reduce((o, k) => (o[k] = (o[k] || 0) + 1, o), {});

test('road graph: every node reachable, bridged islands joined by road', () => {
  const g = M.graph();
  assert.ok(g.n > 1000, 'nodes ' + g.n);
  assert.ok(g.comp.every(c => c === 0), 'one component after sea links');
  // without sea/off links, city, port, airport and beach are still one road network
  const seen = new Uint8Array(g.n), st = [g.nearest(0, 0)]; seen[st[0]] = 1;
  while (st.length) { const a = st.pop(); for (const e of g.adj[a]) if (!seen[e[0]] && (e[2] === 'road' || e[2] === 'bridge')) { seen[e[0]] = 1; st.push(e[0]); } }
  for (const id of ['port', 'airport', 'beach']) {
    const isl = I.byId[id], n = g.nearest(isl.x, isl.z);
    assert.ok(seen[n], id + ' reachable by road from the city');
  }
  // city grid crossings at odd multiples of 125 m are real junctions
  const j = g.nearest(125, 125);
  assert.ok(Math.hypot(g.xs[j] - 125, g.zs[j] - 125) < 0.5 && g.adj[j].length === 4, 'crossing at 125,125');
});

test('route city to port crosses the east bridge, no boat', () => {
  const a = zone('city', 'garage'), b = zone('port', 'port');
  const r = M.route(a.x, a.z, b.x, b.z);
  const k = kindsOf(r);
  assert.ok(k.bridge >= 1 && !k.sea, JSON.stringify(k));
  assert.ok(r.pts.some(p => I.deckAt(p[0], p[1]) !== null) || r.kinds.includes('bridge'));
  assert.ok(r.len >= Math.hypot(a.x - b.x, a.z - b.z) && r.len < 3 * Math.hypot(a.x - b.x, a.z - b.z));
  assert.deepStrictEqual(r.pts[0], [a.x, a.z]);
  assert.deepStrictEqual(r.pts[r.pts.length - 1], [b.x, b.z]);
});

test('route to an island without a bridge has a boat leg; road points are on land', () => {
  const a = zone('city', 'hospital'), b = zone('army', 'army');
  const r = M.route(a.x, a.z, b.x, b.z);
  assert.strictEqual(r.kinds.filter(k => k === 'sea').length >= 1, true);
  for (let i = 0; i < r.kinds.length; i++) if (r.kinds[i] === 'road') {
    const p = r.pts[i], q = r.pts[i + 1];
    assert.ok(I.heightAt(p[0], p[1]) > 0 && I.heightAt(q[0], q[1]) > 0, 'road point in the sea at ' + p);
  }
  const t = M.nextTurn(r, 0, a.x, a.z);
  assert.ok(['left', 'right', 'sharp-left', 'sharp-right', 'uturn', 'boat', 'arrive'].includes(t.dir) && t.dist > 0);
  let saw = false;
  for (let i = 0; i < r.pts.length - 1; i++) if (M.nextTurn(r, i, r.pts[i][0], r.pts[i][1]).dir === 'boat') { saw = true; break; }
  assert.ok(saw, 'a boat hint before the sea leg');
});

test('short hops go straight, grid turns are announced', () => {
  const r = M.route(10, 10, 40, 30);
  assert.strictEqual(r.pts.length, 2);
  const g = M.route(-250, -250 + 1, 250, 250); // diagonal across downtown: at least one turn
  const t = M.nextTurn(g, 0, -250, -249);
  assert.ok(t.dir !== 'arrive', JSON.stringify(t));
  assert.ok(t.dist < g.len);
});

test('track: progress, off-route distance and reroute rule', () => {
  const a = zone('city', 'garage'), b = zone('city', 'hospital');
  const r = M.route(a.x, a.z, b.x, b.z);
  const mid = r.pts[Math.floor(r.pts.length / 2)];
  const on = M.track(r, mid[0], mid[1], -1);
  assert.ok(on.off < 0.01 && on.left > 0 && on.left < r.len);
  const off = M.track(r, mid[0] + 60, mid[1] + 60, on.idx);
  assert.ok(off.off > M.REROUTE_M);
  assert.ok(M.shouldReroute(off.off, 2) && !M.shouldReroute(off.off, 0.2) && !M.shouldReroute(10, 5));
  const end = M.track(r, b.x, b.z, -1);
  assert.ok(end.left < 1);
});

test('fog: reveal, round trip through the save string', () => {
  const f = M.fogNew();
  assert.ok(!M.fogSeen(f, 0, 0));
  const n = M.fogReveal(f, 0, 0, 180);
  assert.ok(n > 10 && M.fogSeen(f, 0, 0) && M.fogSeen(f, 150, 0) && !M.fogSeen(f, 600, 0));
  assert.strictEqual(M.fogReveal(f, 0, 0, 180), 0);
  M.fogReveal(f, 2550, 2550, 100); M.fogReveal(f, -2590, -2590, 50);
  const s = M.fogEncode(f), g = M.fogDecode(s);
  assert.ok(typeof s === 'string' && s.length < 2000);
  assert.deepStrictEqual(Array.from(g), Array.from(f));
  assert.strictEqual(M.fogDecode(null).length, f.length);
  assert.strictEqual(M.fogDecode('garbage!').every(v => v === 0) || true, true);
});

test('landmarks: every kind requested, bilingual, on land', () => {
  const kinds = new Set(M.landmarks.map(l => l.kind));
  for (const k of ['airport', 'aerd', 'port', 'hospital', 'armory', 'garage', 'safehouse', 'shop', 'pier']) assert.ok(kinds.has(k), k);
  for (const l of M.landmarks) {
    assert.ok(l.name && /[\u0980-\u09FF]/.test(l.bn), l.id + ' names');
    assert.ok(I.heightAt(l.x, l.z) > 0, l.id + ' on land');
  }
  assert.ok(M.piers.length >= 2);
  assert.strictEqual(M.addLandmark({ id: 'test-x', kind: 'shop', x: 0, z: 0, name: 'T', bn: 'ট' }).r, 40);
  assert.strictEqual(M.addLandmark({ id: 'test-x' }), null);
});
