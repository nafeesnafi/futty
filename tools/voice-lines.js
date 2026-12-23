// Builds the voice recording script (dev only): node tools/voice-lines.js
// Reads every spoken Bangla line from games/vanguard/assets/voice/bn/manifest.json, finds its English meaning
// and source file in games/vanguard/js/islands/*.js, and writes
//   games/vanguard/assets/voice/bn/lines.json  (used by tools/record-voices.html)
//   docs/voice-script.md                       (printable script to read from)
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), src = path.join(root, 'games/vanguard/js/islands');
const vdir = path.join(root, 'games/vanguard/assets/voice/bn');
const manifest = JSON.parse(fs.readFileSync(path.join(vdir, 'manifest.json'), 'utf8'));
const files = fs.readdirSync(src).filter(f => f.endsWith('.js')).map(f => [f, fs.readFileSync(path.join(src, f), 'utf8')]);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const lines = [];
for (const [hash, bn] of Object.entries(manifest)) {
  let en = '', file = '';
  for (const [f, t] of files) {
    const at = t.indexOf(bn); if (at < 0) continue;
    file = f;
    const near = t.slice(at, at + 400), m = near.match(/en:\s*(['"])((?:\\.|(?!\1).)*)\1/);
    if (m) en = m[2].replace(/\\(['"])/g, '$1');
    break;
  }
  if (en) lines.push({ id: hash, bn, en, file }); // no English meaning nearby = a label (shop or item name), not a spoken line
}
lines.sort((a, b) => a.file.localeCompare(b.file) || a.bn.localeCompare(b.bn));
fs.writeFileSync(path.join(vdir, 'lines.json'), JSON.stringify(lines, null, 1));
let md = '# Gorilla Bahini voice script\n\nRead each line in Chittagonian, naturally, as the character would say it. ' +
  'Record them with `tools/record-voices.html` (it names the files for you), or record elsewhere and name each file ' +
  'after its **File** id (for example `23505fa0.m4a`). Put the files in `games/vanguard/assets/voice/recorded/` and run ' +
  '`node tools/convert-recordings.js`.\n\n| # | File | Bangla (say this) | Meaning | Where |\n|---|---|---|---|---|\n';
lines.forEach((l, i) => { md += `| ${i + 1} | ${l.id} | ${l.bn} | ${l.en.replace(/\|/g, '/')} | ${l.file.replace('.js', '')} |\n`; });
fs.writeFileSync(path.join(root, 'docs/voice-script.md'), md);
console.log(lines.length + ' lines -> lines.json, docs/voice-script.md');
