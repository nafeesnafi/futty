// Islands interiors (run: node --test games/vanguard/test/islands-interiors.test.js)
// Types and furniture are pure data on top of the buildings plan; the walks drive the real player controller
// (VG.Phys.move) through every collider, furniture included: in at the door, to the counter, up the stairs, into a room.
const test = require('node:test');
const assert = require('node:assert');

globalThis.window = globalThis;
require('../js/islands/world.js');
require('../js/physics.js');
require('../js/islands/buildings.js');
require('../js/islands/interiors.js');
const I = globalThis.VG.Islands, P = globalThis.VG.Phys, B = globalThis.VG.Buildings, IN = globalThis.VG.Interiors;
const T = B._test;

const PLAN = B.plan();
const typed = PLAN.buildings.filter(b => b.itype);
const W = (b, x, z) => T.xf(b, x, z);
const sig = (pl) => JSON.stringify(pl.buildings.map(b => [b.id, b.kind, b.itype || '', b.N, b.rect, b.cols.length, b.parts.length]));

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

test('plan with interiors is deterministic; every kind is there', () => {
  assert.strictEqual(sig(PLAN), sig(B.plan()));
  const kinds = new Set(typed.map(b => b.itype));
  for (const k of ['school', 'hospital', 'bank', 'apartments', 'village', 'townhouse']) assert.ok(kinds.has(k), k);
  assert.strictEqual(typed.filter(b => b.itype === 'bank').length, 1);
  assert.ok(typed.filter(b => b.itype === 'apartments').length >= 5);
  assert.ok(typed.some(b => b.ihome && b.func === 'safehouse'), 'the safehouse is the player\'s flat');
  assert.ok(typed.filter(b => b.itype === 'village').length >= 6, 'village and beach homes');
  // office desks of typed towers are gone, the bank keeps its offices upstairs
  for (const b of typed) if (b.kind === 'tower' && b.itype !== 'bank') assert.ok(!b.fur, b.id + ' still has office desks');
});

test('the layout of other buildings is the same with or without interiors', () => {
  const keep = IN.onPlan; IN.onPlan = null;
  const bare = B.plan();
  IN.onPlan = keep;
  const a = PLAN.buildings.filter(b => b.kind !== 'home' && b.group !== 'school').map(b => [b.id, b.kind, b.N, b.rect]);
  const c = bare.buildings.map(b => [b.id, b.kind, b.N, b.rect]);
  assert.deepStrictEqual(a, c);
});

test('furniture never blocks the stairs, the lift, the doors or a prompt', () => {
  for (const b of typed) {
    const fur = b.cols.filter(k => k.ifur);
    assert.ok(fur.length > 0, b.id + ' has furniture');
    const hit = (x, y, z, r) => fur.find(k => x + r > k.x0 && x - r < k.x1 && z + r > k.z0 && z - r < k.z1 && y + 1.6 > k.y0 && y + 0.3 < k.y1);
    for (const k of fur) assert.ok(k.y0 >= b.y0 - 0.01 && k.y1 <= (b.top || b.y0 + 4) + 0.01, b.id + ' collider inside the building');
    if (b.kind === 'tower') {
      for (let f = 0; f <= b.N; f++) {
        const y = b.y0 + f * B.FH;
        // stairwell, landing and the way out of it
        for (let x = 0.4; x < B.WELL_W + 0.6; x += 0.4) for (let z = 0.4; z < B.LAND + B.RUN + 1.6; z += 0.4) {
          const [wx, wz] = W(b, x, z), k = hit(wx, y, wz, 0.05);
          assert.ok(!k, `${b.id} floor ${f}: furniture in the stairwell at ${x.toFixed(1)},${z.toFixed(1)}`);
        }
      }
      for (const L of b.lifts) {
        for (const c of L.callAt) assert.ok(!hit(c[0], c[1] - 1, c[2], 0.5), b.id + ' lift call point blocked');
        const z = L.doorZone;
        for (let f = 0; f < L.ys.length; f++) assert.ok(!hit((z.x0 + z.x1) / 2, L.ys[f], (z.z0 + z.z1) / 2 + 0.6, 0.4), b.id + ' lift door blocked');
      }
      // the front doors and a strip behind them
      const doors = b.W >= 22 ? [b.W * 0.5 - 3, b.W * 0.5 + 3] : [b.W / 2];
      for (const d of doors) for (let z = b.D - 2; z < b.D + 0.2; z += 0.3) { const [wx, wz] = W(b, d, z); assert.ok(!hit(wx, b.y0, wz, 0.4), b.id + ' front door blocked'); }
    } else {
      const [wx, wz] = W(b, b.W / 2, b.D - 0.4); assert.ok(!hit(wx, b.y0, wz, 0.4), b.id + ' door blocked');
    }
    for (const u of b.uses) assert.ok(!hit(u.x, u.y - 1, u.z, 0.2), b.id + ' prompt ' + u.label + ' inside furniture');
  }
});

test('the controller walks in to the hospital counter, the bank hall, up the stairs and into a room on every floor', () => {
  physics();
  for (const b of typed.filter(t => t.kind === 'tower')) {
    const d = b.W >= 22 ? b.W * 0.5 - 3 : b.W / 2;
    const out = W(b, d, b.D + 2.5);
    const e = body(out[0], I.groundAt(out[0], out[1]) + 0.01, out[1]);
    walk(e, [W(b, d, b.D - 1)]);
    if (b.uses.length) { const u = b.uses[0]; walk(e, [[u.x, u.z]]); walk(e, [W(b, d, b.D - 1)]); }
    const ax = B.FLW / 2, bx = B.FLW + B.DIV + B.FLW / 2, front = B.LAND + B.RUN + 0.8, back = B.LAND / 2;
    walk(e, [W(b, ax + 0.5, b.D - 1.2), W(b, ax, front)]);
    assert.ok(Math.abs(e.pos.y - b.y0) < 0.05, b.id + ' lobby');
    const bd = IN.bands(b);
    for (let f = 1; f < b.N; f++) {
      walk(e, [W(b, ax, back), W(b, bx, back), W(b, bx, front), W(b, ax, front)]);
      assert.ok(Math.abs(e.pos.y - (b.y0 + f * B.FH)) < 0.05, `${b.id}: floor ${f}`);
      if (f > 2 && f < b.N - 2) continue; // rooms on the first two floors and the top ones
      if (b.itype === 'bank') continue;   // offices as buildings.js made them
      // along corridor A to the room corridor, through the first door, a step in, and back
      const band = bd.list[0], cz = band.side === 'z1' ? band.cz + 1.0 : band.cz - 1.0, door = bd.xr + 1.3;
      const inz = band.side === 'z1' ? band.cz - 1.0 : band.cz + 1.0;
      walk(e, [W(b, ax + 1.5, front + 0.5), W(b, ax + 1.5, cz), W(b, door, cz), W(b, door, inz)]);
      walk(e, [W(b, door, cz), W(b, ax + 1.5, cz), W(b, ax + 1.5, front + 0.5), W(b, ax, front)]);
    }
  }
});

test('homes: in at the door to the middle of the room', () => {
  physics();
  for (const b of typed.filter(t => t.kind === 'home')) {
    const out = W(b, b.W / 2, b.D + 2.0);
    const e = body(out[0], I.groundAt(out[0], out[1]) + 0.01, out[1]);
    walk(e, [W(b, b.W / 2, b.D - 0.6), W(b, b.W / 2, b.D * 0.5)]);
    assert.ok(Math.abs(e.pos.y - b.y0) < 0.1, b.id + ' inside ' + e.pos.y.toFixed(2) + ' vs ' + b.y0.toFixed(2));
  }
});

test('visual floors: rooms, pictures, lamps and prompts for every kind; the atlas fits', () => {
  for (const b of typed) {
    let boxes = 0, decals = 0, rooms = 0, glow = 0, uses = 0;
    for (let k = 0; k < (b.N || 1); k++) {
      const s = IN.floor(b, k, 'vis');
      boxes += s.boxes.length; decals += s.decals.length; rooms += s.rooms.length; glow += s.glow.length; uses += s.uses.length;
      for (const d of s.decals) assert.ok(!d.tile || IN._test.UV[d.tile], b.id + ' unknown tile ' + d.tile);
      for (const p of s.boxes) assert.ok(isFinite(p.x0 + p.y0 + p.z0 + p.x1 + p.y1 + p.z1) && p.x1 >= p.x0 && p.y1 > p.y0, b.id + ' bad box');
    }
    assert.ok(boxes > 15 && rooms > 0 && glow > 0 && uses > 0, `${b.id} ${b.itype}: boxes ${boxes} decals ${decals} rooms ${rooms} lamps ${glow} prompts ${uses}`);
    if (b.itype !== 'village' || b.kind !== 'home') assert.ok(decals > 0, b.id + ' pictures');
  }
  assert.ok(IN.atlasUsed() <= IN._test.AH, 'atlas ' + IN.atlasUsed());
  const sp = IN.spots(PLAN.buildings);
  for (const k of ['school', 'hospital', 'bank', 'apartment', 'home', 'village']) assert.ok(sp[k] && isFinite(sp[k].x + sp[k].y + sp[k].z + sp[k].yaw), 'spot ' + k);
  // the vault of the bank (a later heist)
  const bank = typed.find(b => b.itype === 'bank'), s = IN.floor(bank, 0, 'vis');
  assert.ok(s.vault && s.bankInfo.guards.length >= 2 && s.bankInfo.tellers.length >= 3);
});

test('every prompt inside is reachable: flood fill from the stairs (or the door) on a 0.2 m grid', () => {
  const bad = [];
  for (const b of typed) {
    const floors = b.kind === 'tower' ? [0, 1, Math.min(2, b.N - 1)] : [0];
    for (const k of new Set(floors)) {
      const y = b.y0 + k * B.FH, r = b.rect, G = 0.1, nx = Math.ceil((r.x1 - r.x0) / G), nz = Math.ceil((r.z1 - r.z0) / G);
      const cols = b.cols.filter(c => !c.dead && c.y0 < y + 1.7 && c.y1 > y + 0.55);
      const blocked = new Uint8Array(nx * nz);
      for (const c of cols) {
        for (let i = Math.max(0, Math.floor((c.x0 - 0.3 - r.x0) / G)); i <= Math.min(nx - 1, Math.floor((c.x1 + 0.3 - r.x0) / G)); i++)
          for (let j = Math.max(0, Math.floor((c.z0 - 0.3 - r.z0) / G)); j <= Math.min(nz - 1, Math.floor((c.z1 + 0.3 - r.z0) / G)); j++) blocked[i * nz + j] = 1;
      }
      const start = b.kind === 'tower' ? W(b, B.FLW / 2, B.LAND + B.RUN + 0.8) : W(b, b.W / 2, b.D - 0.5);
      const seen = new Uint8Array(nx * nz), q = [];
      const push = (i, j) => { if (i < 0 || j < 0 || i >= nx || j >= nz) return; const id = i * nz + j; if (seen[id] || blocked[id]) return; seen[id] = 1; q.push(id); };
      push(Math.floor((start[0] - r.x0) / G), Math.floor((start[1] - r.z0) / G));
      assert.ok(q.length, `${b.id} floor ${k}: start blocked`);
      while (q.length) { const id = q.pop(), i = Math.floor(id / nz), j = id % nz; push(i + 1, j); push(i - 1, j); push(i, j + 1); push(i, j - 1); }
      for (const u of IN.floor(b, k, 'vis').uses) {
        let ok = false;
        for (let i = Math.max(0, Math.floor((u.x - u.r - r.x0) / G)); i <= Math.min(nx - 1, Math.floor((u.x + u.r - r.x0) / G)) && !ok; i++)
          for (let j = Math.max(0, Math.floor((u.z - u.r - r.z0) / G)); j <= Math.min(nz - 1, Math.floor((u.z + u.r - r.z0) / G)); j++)
            if (seen[i * nz + j] && Math.hypot(r.x0 + (i + 0.5) * G - u.x, r.z0 + (j + 0.5) * G - u.z) < u.r) { ok = true; break; }
        if (!ok) bad.push(`${b.id} (${b.itype}) floor ${k}: "${u.label}" at ${u.x.toFixed(1)},${u.z.toFixed(1)}`);
      }
      const cA = IN.floor(b, k, 'cols').cols.length, cV = IN.floor(b, k, 'vis').cols.length;
      assert.strictEqual(cA, cV, b.id + ' cols and vis disagree');
    }
  }
  assert.deepStrictEqual(bad, []);
});
