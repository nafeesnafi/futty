// Recorded voice lines (run: node --test games/vanguard/test/islands-voice-recorded.test.js)
// Every line a person recorded has a game voice file, is a known line, and the game knows to play it at its own pitch.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');

const dir = path.join(__dirname, '..', 'assets', 'voice');
const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'bn', 'manifest.json'), 'utf8'));
const lines = JSON.parse(fs.readFileSync(path.join(dir, 'bn', 'lines.json'), 'utf8'));
const recorded = JSON.parse(fs.readFileSync(path.join(dir, 'bn', 'recorded.json'), 'utf8'));
const clips = fs.readdirSync(path.join(dir, 'recorded')).filter(f => /^[0-9a-f]{8}\.m4a$/.test(f)).map(f => f.slice(0, 8));

test('each recorded clip is a known line with a game voice file', () => {
  assert.deepStrictEqual([...clips].sort(), [...recorded].sort(), 'recorded.json matches the clips');
  for (const id of recorded) {
    assert.ok(manifest[id], id + ' is in the voice manifest');
    const mp3 = path.join(dir, 'bn', id + '.mp3');
    assert.ok(fs.statSync(mp3).size > 4000, id + '.mp3 exists');
  }
});

test("Montasir's lines 1-9 and 32-56 of the voice script are recorded", () => {
  const want = lines.filter((l, i) => i < 9 || (i >= 31 && i < 56)).map(l => l.id);
  assert.strictEqual(want.length, 34);
  for (const id of want) assert.ok(recorded.includes(id), id + ' recorded');
  assert.ok(fs.existsSync(path.join(dir, 'recorded', 'full', 'lines-1-9.m4a')));
  assert.ok(fs.existsSync(path.join(dir, 'recorded', 'full', 'lines-32-56.m4a')));
});

test('sound module looks up recorded lines by their text', () => {
  require('../js/islands/world.js');
  require('../js/islands/sound.js');
  const S = globalThis.VG.IslandSound;
  assert.strictEqual(typeof S.isRecordedVoice, 'function');
  const l = lines.find(x => x.id === recorded[0]);
  assert.strictEqual(S.voiceKey(l.bn), l.id, 'voice key of the text is the file id');
  assert.strictEqual(S.isRecordedVoice(l.bn), false, 'nothing counts as recorded before recorded.json loads');
});
