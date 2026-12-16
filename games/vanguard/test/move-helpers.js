// Loads the game's classic scripts into a vm context for node tests (tiny fake THREE / window).
const vm = require('vm');
const fs = require('fs');
const path = require('path');

class Vector3 {
  constructor(x, y, z) { this.x = x || 0; this.y = y || 0; this.z = z || 0; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
}

function load(files) {
  const window = {};
  const ctx = vm.createContext({ window, THREE: { Vector3 }, Math, console });
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), ctx, { filename: f });
  return window.VG;
}

module.exports = { load };
