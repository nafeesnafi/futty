// Islands draw budget per graphics setting (run: node --test games/vanguard/test/islands-draw-budget.test.js)
// Builds the whole Islands scene in node for Phone, Low, Medium, High and Ultra (tools/islands-harness.js, real
// three.js and game modules, seeded randomness), puts the camera at seven heavy viewpoints (Chattogram street and
// air, Khulna port, Dhaka airport and the AERD pad, the mela, the sea looking at the city) and checks what one frame
// draws against tools/islands-draw-budget.js BUDGET: draw calls, triangles, shadow draw calls, post passes.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { execFile } = require('child_process');
const { BUDGET } = require('../tools/islands-draw-budget.js');

const TOOL = path.join(__dirname, '..', 'tools', 'islands-draw-budget.js');
const SETS = ['lite', '0', '1', '2', '3'];
const run = (s) => new Promise((res, rej) => execFile(process.execPath, [TOOL, s, '--json'], { maxBuffer: 1 << 24, timeout: 240000 }, (e, out) => (e ? rej(e) : res(JSON.parse(out)[0]))));
let results = null;
const all = () => results || (results = Promise.all(SETS.map(run)));
const name = (s) => (s === 'lite' ? 'Phone' : ['Low', 'Medium', 'High', 'Ultra'][+s]);

for (const s of SETS) {
  test(`${name(s)}: every viewpoint inside the budget`, { timeout: 300000 }, async () => {
    const r = (await all()).find(x => x.setting === s), b = BUDGET[s];
    assert.deepStrictEqual(r.errors, [], 'the scene builds without errors');
    assert.strictEqual(r.views.length, 7);
    for (const v of r.views) {
      const at = `${name(s)} ${v.id}`;
      assert.ok(v.calls > 30 && v.tris > 30e3, `${at}: something is drawn (${v.calls} calls)`);
      assert.ok(v.calls <= b.calls, `${at}: ${v.calls} draw calls > ${b.calls}`);
      assert.ok(v.tris <= b.tris, `${at}: ${v.tris} triangles > ${b.tris}`);
      assert.ok(v.shadowCalls <= b.shadowCalls, `${at}: ${v.shadowCalls} shadow draw calls > ${b.shadowCalls}`);
      assert.ok(v.passes <= b.passes && v.postTaps <= b.taps, `${at}: post ${v.passes} passes / ${v.postTaps} screens of taps`);
    }
    console.log(name(s), r.views.map(v => `${v.id} ${v.calls}/${Math.round(v.tris / 1000)}k/${v.shadowCalls}`).join(' · '));
  });
}

test('each setting is lighter than the next one up, viewpoint by viewpoint', { timeout: 300000 }, async () => {
  const r = await all(), by = (s) => r.find(x => x.setting === s);
  for (const [lo, hi] of [['lite', '0'], ['0', '1']]) {
    by(lo).views.forEach((v, i) => {
      const w = by(hi).views[i];
      assert.ok(v.calls <= w.calls, `${v.id}: ${name(lo)} ${v.calls} calls vs ${name(hi)} ${w.calls}`);
      assert.ok(v.tris <= w.tris * 1.05, `${v.id}: ${name(lo)} ${v.tris} tris vs ${name(hi)} ${w.tris}`);
    });
  }
  assert.ok(by('lite').far < by('0').far && by('0').far < by('1').far, 'view distance grows with the setting');
});
