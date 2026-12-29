// Stunt park physics (run: node --test games/vanguard/test/islands-fun-stunt.test.js)
// A 4x4 at full throttle (VG.Vehicles.step, the game's own car physics) over the ramps: the table-top and the big
// kicker give real airtime, and the big kicker's flight goes through the hoop.
const test = require('node:test');
const assert = require('node:assert');

globalThis.window = globalThis;
require('../js/islands/world.js');
require('../js/physics.js');
require('../js/islands/vehicles.js');
require('../js/islands/fun.js');
const I = globalThis.VG.Islands, V = globalThis.VG.Vehicles, F = globalThis.VG.Fun;

function run(lx) {
  const s = F.site('stunt'), q = F.local(s, lx, 52);
  const g = (x, z, y) => { const h = I.groundAt(x, z, y), r = F.rampAt(x, z); return r > h && (y === undefined || y > r - 2.5) ? r : h; };
  const v = V.makeState('offroader', q[0], g(q[0], q[1]) + 0.5, q[1], s.yaw);
  const env = { ground: g, water: (x, z) => -I.heightAt(x, z), waveAt: () => 0, boxes: () => [], vehicles: [] };
  let air = 0, best = 0, hoop = false;
  for (let i = 0; i < 6 * 60; i++) {
    V.step(v, { throttle: 1, steer: 0 }, 1 / 60, env);
    const H = F.HOOP;
    if (!v.onGround) { air += 1 / 60; if (Math.hypot(v.pos.x - H.x, v.pos.y + 0.8 - H.y, v.pos.z - H.z) < H.r) hoop = true; } else { best = Math.max(best, air); air = 0; }
  }
  return { best, hoop };
}

test('table-top and kickers launch the car', () => {
  assert.ok(run(0).best > 0.5, 'table');
  const k = run(30);
  assert.ok(k.best > 0.6, 'big kicker');
  assert.ok(k.hoop, 'through the hoop');
  assert.ok(run(-30).best > 0.6, 'small kicker');
});
