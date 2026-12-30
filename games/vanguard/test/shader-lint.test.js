// GLSL sanity without a GPU (tools/shader-lint.js): for Low, Medium, High and Ultra, every shader the Islands scene
// and the post pipeline would compile (built-in shaders with the game's onBeforeCompile patches and chunk patches,
// and every post pass) has balanced brackets and calls only functions it defines, and the graphics-pass-2 patches
// (water marker, shadow edge fade, alpha to coverage, window interiors, water reflections) are present where expected.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { execFile } = require('child_process');

const TOOL = path.join(__dirname, '..', 'tools', 'shader-lint.js');
for (const g of [0, 1, 2, 3]) {
  test(`shaders lint clean on gfx ${g}`, { timeout: 240000 }, () => new Promise((res, rej) => {
    execFile(process.execPath, [TOOL, String(g)], { maxBuffer: 1 << 22, timeout: 220000 }, (e, out) => {
      try {
        assert.ok(/0 problems/.test(out), out);
        assert.ok(!e, String(e));
        res();
      } catch (err) { rej(err); }
    });
  }));
}
