// Generates spoken Bangla audio for every Islands voice line (dev only).
// Usage: node tools/gen-voices.js   (needs espeak-ng with the Bengali voice, and ffmpeg with libmp3lame)
// Scans games/vanguard/js/islands/*.js for `bn: '...'` strings that read as sentences, synthesizes each with
// espeak-ng (standard Bangla pronunciation: there is no Chittagonian voice) and writes
// games/vanguard/assets/voice/bn/<hash>.mp3 plus manifest.json. The game looks lines up by the same hash of
// the text (VG.IslandSound), so a recorded file with the same name replaces the synthetic one.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), src = path.join(root, 'games/vanguard/js/islands');
const out = path.join(root, 'games/vanguard/assets/voice/bn');
fs.mkdirSync(out, { recursive: true });

// FNV-1a 32-bit over UTF-16 code units; must match voiceKey() in islands/sound.js
function key(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); }

const lines = new Set();
for (const f of fs.readdirSync(src).filter(f => f.endsWith('.js'))) {
  const t = fs.readFileSync(path.join(src, f), 'utf8');
  for (const m of t.matchAll(/bn:\s*(['"])((?:\\.|(?!\1).)*)\1/g)) {
    const s = m[2].replace(/\\(['"])/g, '$1');
    // spoken lines: Bangla script, and a sentence (punctuation or several words), not a label
    if (/[\u0980-\u09FF]/.test(s) && (/[।?!,]/.test(s) || s.trim().split(/\s+/).length >= 3)) lines.add(s);
  }
}
const manifest = {};
let made = 0;
for (const s of lines) {
  const k = key(s), mp3 = path.join(out, k + '.mp3');
  if (!fs.existsSync(mp3)) {
    const wav = path.join(out, k + '.wav');
    execFileSync('espeak-ng', ['-v', 'bn', '-s', '138', '-p', '46', '-w', wav, s]);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', wav, '-af', 'highpass=f=90,lowpass=f=7000,loudnorm=I=-18', '-ac', '1', '-ar', '22050', '-b:a', '40k', mp3]);
    fs.unlinkSync(wav); made++;
  }
  manifest[k] = s;
}
fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(manifest));
fs.writeFileSync(path.join(out, 'LICENSE.txt'), 'Synthesized with espeak-ng (GPL-3.0 program; its output audio is not covered by the GPL). Replace any file with a recording of the same line to use a real voice.\n');
console.log(`${lines.size} lines, ${made} new files -> ${path.relative(root, out)}`);
