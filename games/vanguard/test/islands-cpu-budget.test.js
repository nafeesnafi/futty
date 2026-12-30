// Islands CPU per frame (run: node --test games/vanguard/test/islands-cpu-budget.test.js)
// Starts the whole game in a small fake browser (tools/fake-browser.js) and runs the real frame update in
// Chattogram's centre (tools/islands-cpu-profile.js). Guards:
//   - the dirty-checked matrix update (world.js) gives exactly three.js's matrices, every frame, standing and driving
//   - the minimap and compass stay cheap (2D canvas calls per frame) and the HUD writes no DOM when nothing changes
//   - a generous CPU budget per frame in node (the profiler's numbers are the real measure; see the tool)
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { spawnSync } = require('child_process');
const { runOne } = require('../tools/islands-cpu-profile.js');

test('Islands frame: same matrices as three.js, cheap minimap, CPU budget (Phone setting, driving through the centre)', { timeout: 240000 }, async () => {
  let checked = 0, bad = 0, first = '';
  const r = await runOne({
    gfx: 0, lite: true, scenario: 'drive', frames: 240, warm: 90,
    onFrame(G, n, VG) {
      if (n % 3) return; // every third frame: the dirty update (already run) against three.js's full update
      const snap = [];
      G.scene.traverse((o) => snap.push(o.matrixWorld.elements.slice()));
      VG.Islands._baseMatrices.call(G.scene, true);
      let j = 0;
      G.scene.traverse((o) => {
        const a = snap[j++], b = o.matrixWorld.elements;
        checked++;
        for (let k = 0; k < 16; k++) if (a[k] !== b[k]) { bad++; if (!first) first = (o.name || o.type) + ' in ' + (o.parent && (o.parent.name || o.parent.type)); break; }
      });
    },
  });
  assert.ok(r.driving, 'the player drives a car through the city');
  assert.ok(checked > 100000, 'matrices checked: ' + checked);
  assert.equal(bad, 0, 'matrices that differ from three.js: ' + bad + ' (first: ' + first + ')');
  assert.deepEqual(r.errors, [], 'no errors in the frame loop');
  // the minimap redraws its ground / roads / buildings layer only now and then (it was ~7000 calls a frame)
  assert.ok(r.ctx2dCalls < 900, '2D canvas calls per frame: ' + r.ctx2dCalls.toFixed(0));
  // generous: node on a dev machine runs this at ~1.5-3 ms; a phone is several times slower
  assert.ok(r.total.mean < 12, 'mean frame CPU ' + r.total.mean.toFixed(2) + ' ms');
});

test('Islands frame standing still: no DOM writes, minimap and compass not redrawn from scratch', { timeout: 240000 }, () => {
  // its own process: the game loads once per process
  const out = spawnSync(process.execPath, [path.join(__dirname, '..', 'tools', 'islands-cpu-profile.js'), '--gfx', '1', '--scenario', 'still', '--frames', '180', '--warm', '90', '--json'], { encoding: 'utf8', maxBuffer: 1 << 26 });
  const line = (out.stdout || '').split('\n').find(l => l.startsWith('{'));
  assert.ok(line, 'profiler output: ' + (out.stderr || '').slice(-500));
  const r = JSON.parse(line);
  assert.deepEqual(r.errors, []);
  assert.ok(r.domWrites < 1, 'DOM writes per frame: ' + r.domWrites.toFixed(2));
  assert.ok(r.ctx2dCalls < 400, '2D canvas calls per frame: ' + r.ctx2dCalls.toFixed(0));
  assert.ok(r.total.mean < 12, 'mean frame CPU ' + r.total.mean.toFixed(2) + ' ms');
});
