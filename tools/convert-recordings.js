// Turns voice recordings into game voice files (dev only): node tools/convert-recordings.js
// Put recordings named <id>.<ext> (webm, ogg, m4a, mp3, wav; ids from docs/voice-script.md) in
// games/vanguard/assets/voice/recorded/. Each is trimmed of silence, loudness-normalised and written to
// games/vanguard/assets/voice/bn/<id>.mp3, replacing the computer voice for that line. Needs ffmpeg.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), rec = path.join(root, 'games/vanguard/assets/voice/recorded');
const out = path.join(root, 'games/vanguard/assets/voice/bn');
const manifest = JSON.parse(fs.readFileSync(path.join(out, 'manifest.json'), 'utf8'));
if (!fs.existsSync(rec)) { console.log('no folder ' + path.relative(root, rec)); process.exit(0); }
let n = 0, unknown = [];
for (const f of fs.readdirSync(rec)) {
  const m = f.match(/^([0-9a-f]{8})\.(webm|ogg|m4a|mp3|wav|aac)$/i);
  if (!m) continue;
  if (!manifest[m[1]]) { unknown.push(f); continue; }
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(rec, f),
    '-af', 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.15,areverse,highpass=f=80,loudnorm=I=-18',
    '-ac', '1', '-ar', '44100', '-b:a', '64k', path.join(out, m[1] + '.mp3')]);
  n++;
}
// recorded.json lists every line that now has a real voice, so the game plays it at its own pitch
const done = fs.readdirSync(rec).map(f => (f.match(/^([0-9a-f]{8})\.(webm|ogg|m4a|mp3|wav|aac)$/i) || [])[1]).filter(id => id && manifest[id]).sort();
fs.writeFileSync(path.join(out, 'recorded.json'), JSON.stringify(done) + '\n');
console.log(n + ' recordings converted' + (unknown.length ? '; unknown ids: ' + unknown.join(', ') : ''));
