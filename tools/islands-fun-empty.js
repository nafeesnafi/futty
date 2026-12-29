// Empty-land finder (dev only): node tools/islands-fun-empty.js
// Grid over every island (20 m cells): dry, fairly flat land clear of roads, buildings, set dressing, Mustafa sites,
// zones, economy sites and bridges. Prints the biggest empty clusters per island (centre, cells, mean height).
globalThis.window = globalThis;
require('../games/vanguard/js/islands/world.js');
require('../games/vanguard/js/physics.js');
require('../games/vanguard/js/islands/buildings.js');
require('../games/vanguard/js/islands/dress.js');
require('../games/vanguard/js/islands/economy.js');
require('../games/vanguard/js/islands/missions.js');
const I = VG.Islands, B = VG.Buildings, D = VG.IslandDress, E = I.Econ, M = I.Missions;
const ECO = E.SITES.map(d => E.findSpot(d, null)).filter(Boolean), GIV = M.MISSIONS.map(m => m.giver.at);
const rects = B.plan().buildings.map(b => b.rect).filter(Boolean);
const PL = D.plan({ rects });
const items = Object.values(PL.zones).flat();
const C = 20;
function segD(px, pz, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1; let t = ((px - a[0]) * dx + (pz - a[1]) * dz) / L; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t); }
function busy(x, z) {
  for (const r of I.roads) for (let i = 0; i + 1 < r.pts.length; i++) if (segD(x, z, r.pts[i], r.pts[i + 1]) < r.width / 2 + 12) return 'road';
  for (const q of rects.concat(Object.values(D.SITES))) if (x > q.x0 - 10 && x < q.x1 + 10 && z > q.z0 - 10 && z < q.z1 + 10) return 'bld';
  for (const it of items) if (Math.abs(it.x - x) < 14 && Math.abs(it.z - z) < 14) return 'dress';
  for (const zn of I.zones) if (zn.kind !== zn.island && zn.kind !== 'city' && Math.hypot(zn.x - x, zn.z - z) < zn.r + 10 && zn.r < 200) return 'zone';
  if (I.deckAt(x, z) !== null) return 'bridge';
  const isl = I.islandAt(x, z);
  if (isl) for (const pd of isl.pads) if (pd.paint && (pd.r ? Math.hypot(x - pd.x, z - pd.z) < pd.r + 15 : x > pd.x0 - 15 && x < pd.x1 + 15 && z > pd.z0 - 15 && z < pd.z1 + 15)) return 'pad';
  for (const q of ECO) if (Math.hypot(q.x - x, q.z - z) < 30) return 'eco';
  for (const q of GIV) if (Math.hypot(q[0] - x, q[1] - z) < 20) return 'giver';
  const RW = I.RUNWAY; if (x > RW.x0 - 40 && x < RW.x1 + 40 && z > RW.z0 - 40 && z < RW.z1 + 40) return 'runway';
  return null;
}
for (const isl of I.ISLANDS) {
  const free = new Map();
  for (let x = isl.x - isl.R * 1.2; x < isl.x + isl.R * 1.2; x += C) for (let z = isl.z - isl.R * 1.2; z < isl.z + isl.R * 1.2; z += C) {
    if (I.islandAt(x, z) !== isl) continue;
    const h = I.heightAt(x, z); if (h < 1.2) continue;
    const sl = Math.max(Math.abs(I.heightAt(x + 8, z) - I.heightAt(x - 8, z)), Math.abs(I.heightAt(x, z + 8) - I.heightAt(x, z - 8))) / 16;
    if (sl > 0.18) continue;
    if (busy(x, z)) continue;
    free.set(Math.round(x / C) + ',' + Math.round(z / C), [x, z, h, sl]);
  }
  // clusters (4-neighbour flood fill)
  const seen = new Set(), cl = [];
  for (const k of free.keys()) {
    if (seen.has(k)) continue;
    const st = [k], c = []; seen.add(k);
    while (st.length) { const q = st.pop(); c.push(free.get(q)); const [i, j] = q.split(',').map(Number); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (i + a) + ',' + (j + b); if (free.has(n) && !seen.has(n)) { seen.add(n); st.push(n); } } }
    cl.push(c);
  }
  cl.sort((a, b) => b.length - a.length);
  console.log(`${isl.id} (${isl.x},${isl.z}) R${isl.R}: free cells ${free.size}`);
  for (const c of cl.slice(0, 6)) {
    const mx = c.reduce((s, p) => s + p[0], 0) / c.length, mz = c.reduce((s, p) => s + p[1], 0) / c.length, mh = c.reduce((s, p) => s + p[2], 0) / c.length;
    const xs = c.map(p => p[0]), zs = c.map(p => p[1]);
    console.log(`  ${c.length} cells ~${c.length * C * C / 1e4 | 0} ha centre ${mx | 0},${mz | 0} h ${mh.toFixed(1)} box x ${Math.min(...xs) | 0}..${Math.max(...xs) | 0} z ${Math.min(...zs) | 0}..${Math.max(...zs) | 0}`);
  }
}
