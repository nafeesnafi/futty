// Islands audio, pure part (run: node --test games/vanguard/test/islands-sound.test.js)
// Stations, the music composer, Karplus-Strong plucks, the Chittagonian line library and the place mix
// run in node without THREE, window or an AudioContext.
const test = require('node:test');
const assert = require('node:assert');

require('../js/islands/world.js');
require('../js/islands/sound.js');
const VG = globalThis.VG, I = VG.Islands, S = VG.IslandSound;

test('module loads in node and registers its hook', () => {
  assert.ok(S && typeof S.say === 'function' && S.radio && typeof S.radio.next === 'function');
  const h = I.hooks.find(x => x.name === 'sound');
  assert.ok(h && typeof h.start === 'function' && typeof h.stop === 'function' && typeof h.tick === 'function');
  assert.strictEqual(typeof globalThis.AudioContext, 'undefined');
  assert.strictEqual(S.KEY, 'KeyN');
  // radio controls are safe without audio
  assert.doesNotThrow(() => { S.radio.next(); S.radio.set(0); S.radio.off(); S.radio.set(0); });
  assert.strictEqual(S.radio.current, null, 'radio is off outside a vehicle');
});

test('3-4 stations with Bangla names, known scales and sane tempos', () => {
  assert.ok(S.STATIONS.length >= 3 && S.STATIONS.length <= 5);
  const ids = new Set();
  for (const st of S.STATIONS) {
    assert.ok(!ids.has(st.id)); ids.add(st.id);
    assert.ok(/[\u0980-\u09FF]/.test(st.bn), st.id + ' has a Bangla name');
    assert.ok(st.name && /^\d+\.\d$/.test(st.freq));
    for (const sc of st.scales) assert.ok(S.SCALES[sc], st.id + ' scale ' + sc);
    assert.ok(st.bpm[0] >= 40 && st.bpm[1] <= 180 && st.bpm[0] <= st.bpm[1]);
  }
  assert.deepStrictEqual(S.STATIONS.map(s => s.style).sort(), ['band', 'folk', 'raga', 'talk']);
});

const bars = (st, seed, n) => { const c = S.composer(st, seed); return Array.from({ length: n }, () => c.bar()); };

test('composer is deterministic per seed and differs between seeds', () => {
  for (const st of S.STATIONS) {
    const a = JSON.stringify(bars(st, 1234, 40)), b = JSON.stringify(bars(st, 1234, 40)), c = JSON.stringify(bars(st, 99, 40));
    assert.strictEqual(a, b, st.id + ' same seed, same music');
    assert.notStrictEqual(a, c, st.id + ' other seed, other music');
  }
});

test('every pitched note stays in the bar\'s key and scale; beats inside the bar', () => {
  const voices = new Set();
  for (const st of S.STATIONS) {
    for (const seed of [1, 7, 42, 2026, 99999]) {
      let pitched = 0;
      for (const bar of bars(st, seed, 90)) {
        assert.strictEqual(bar.root, st.root);
        assert.ok(st.scales.includes(bar.scaleName));
        assert.ok(bar.bpm >= st.bpm[0] && bar.bpm <= st.bpm[1], `${st.id} bpm ${bar.bpm}`);
        assert.ok(bar.events.length > 0, `${st.id} bar ${bar.i} is not empty`);
        for (const ev of bar.events) {
          voices.add(ev.v);
          assert.ok(ev.b >= 0 && ev.b < bar.beats, `${st.id} beat ${ev.b}`);
          assert.ok(ev.d > 0 && ev.d <= 4.1 && ev.g > 0 && ev.g <= 1.2, `${st.id} ${ev.v} dur/gain`);
          if (ev.m === undefined) continue;
          pitched++;
          for (const m of [ev.m].concat(ev.from ? [ev.from] : [])) {
            const pc = ((m - bar.root) % 12 + 12) % 12;
            assert.ok(bar.scale.includes(pc), `${st.id} seed ${seed}: ${ev.v} ${m} not in ${bar.scaleName}`);
            assert.ok(m >= 24 && m <= 96, `${st.id} ${ev.v} midi ${m} in range`);
          }
        }
      }
      assert.ok(pitched > 50, st.id + ' has melody');
    }
  }
  for (const v of ['pluck', 'flute', 'ektara', 'tanpura', 'dhum', 'tak', 'ge', 'na', 'kick', 'snare', 'hat', 'bass', 'harmonium', 'lead', 'voice', 'pip']) assert.ok(voices.has(v), 'uses ' + v);
});

test('folk songs speed up; raga starts slow (alap) before the tabla', () => {
  const folk = bars(S.STATIONS.find(s => s.style === 'folk'), 5, 16).map(b => b.bpm);
  assert.ok(folk[15] > folk[0] + 20 && folk.every((v, i) => i === 0 || v >= folk[i - 1]));
  const raga = bars(S.STATIONS.find(s => s.style === 'raga'), 5, 24);
  assert.ok(raga.slice(0, 10).every(b => !b.events.some(e => e.v === 'ge')), 'no tabla in the alap');
  assert.ok(raga.slice(10).some(b => b.events.some(e => e.v === 'ge')), 'tabla in the gat');
  assert.ok(raga[23].bpm > raga[0].bpm);
});

test('Karplus-Strong pluck: right length, finite, decays', () => {
  const sr = 22050, buf = S.ksPluck(293.66, sr, 1.2, 0.6, 1.2, 3);
  assert.strictEqual(buf.length, Math.floor(sr * 1.2));
  let early = 0, late = 0;
  for (let i = 0; i < buf.length; i++) { assert.ok(Number.isFinite(buf[i]) && Math.abs(buf[i]) <= 0.81); if (i < 2000) early += buf[i] * buf[i]; else if (i > buf.length - 3000) late += buf[i] * buf[i]; }
  assert.ok(early > late * 50, 'it fades');
  assert.deepStrictEqual(Array.from(S.ksPluck(440, sr, 0.2, 0.6, 1, 9)), Array.from(S.ksPluck(440, sr, 0.2, 0.6, 1, 9)));
});

test('the radio renders a pluck in slices (ksJob / ksStep): exactly the samples ksPluck gives', () => {
  for (const [f, dur, br, t60, seed, slice] of [[293.66, 1.2, 0.6, 1.2, 3, 12000], [146.8, 2.4, 0.85, 2.4, 77, 5000], [880, 0.3, 0.45, 1.5, 9, 1]]) {
    const ref = S.ksPluck(f, 22050, dur, br, t60, seed), J = S.ksJob(f, 22050, dur, br, t60, seed);
    let steps = 0;
    while (!S.ksStep(J, slice)) steps++;
    assert.ok(slice > 1000 ? steps >= 2 : steps > 1000, 'took several slices: ' + steps);
    assert.deepStrictEqual(Array.from(J.out), Array.from(ref));
  }
});

test('every Chittagonian line has Bangla, English and a speaker; zone talk points at real lines', () => {
  const ids = Object.keys(S.LINES);
  assert.ok(ids.length >= 20);
  for (const id of ids) {
    const l = S.LINES[id];
    assert.ok(/[\u0980-\u09FF]/.test(l.bn), id + ' bn');
    assert.ok(/[a-z]/i.test(l.en) && !/[\u0980-\u09FF]/.test(l.en), id + ' en');
    assert.ok(S.WHO[l.who], id + ' who');
  }
  for (const k in S.WHO) assert.ok(/[\u0980-\u09FF]/.test(S.WHO[k].bn) && S.WHO[k].en, k);
  for (const k in S.ZONE_TALK) for (const id of S.ZONE_TALK[k]) assert.ok(S.LINES[id], k + ' -> ' + id);
  for (const id of S.CHATTER) assert.ok(S.LINES[id], id);
  for (const want of ['ক্যান আছন?', 'ভাত খাইয়ন্নি?', 'অনে কন্ডে থাকন?']) assert.ok(ids.some(id => S.LINES[id].bn === want), want);
  // shopkeeper, fisherman and boatman are wired to their places
  const z = (isl, kind) => I.zones.find(q => q.island === isl && q.kind === kind);
  assert.strictEqual(S.LINES[S.talkFor(z('city', 'armory'))[0]].who, 'shop');
  assert.strictEqual(S.LINES[S.talkFor(z('village', 'village'))[0]].who, 'fisher');
  assert.strictEqual(S.LINES[S.talkFor(z('port', 'port'))[0]].who, 'boat');
  assert.strictEqual(S.LINES[S.talkFor(z('city', 'hospital'))[0]].who, 'nurse');
  assert.strictEqual(S.LINES[S.talkFor(z('city', 'garage'))[0]].who, 'mech');
});

test('say() accepts an id or a custom line and works without a document', () => {
  assert.strictEqual(S.say('greet_how').bn, 'ক্যান আছন?');
  const l = S.say({ bn: 'এডে আইয়ো', en: 'Come here', who: 'boat' });
  assert.strictEqual(l.who, 'boat');
  assert.strictEqual(S.say('no_such_line'), null);
  assert.strictEqual(S.say({ en: 'missing bn' }), null);
});

test('place mix follows the map', () => {
  const at = (id) => I.zones.find(z => z.island === id && z.kind === id);
  const city = at('city'), port = at('port'), village = at('village'), jungle = at('jungle'), air = at('airport');
  const wc = S.placeMix(city.x, city.z);
  assert.ok(wc.city > 0.9 && wc.sea < 0.3 && wc.village === 0, JSON.stringify(wc));
  assert.ok(S.placeMix(port.x, port.z).port > 0.9 && S.placeMix(port.x, port.z).machine > 0.5);
  assert.ok(S.placeMix(village.x, village.z).village > 0.9);
  assert.ok(S.placeMix(jungle.x, jungle.z).insects > 0.5 && S.placeMix(jungle.x, jungle.z).city === 0);
  assert.ok(S.placeMix(air.x, air.z).airport > 0.9);
  const sea = S.placeMix(700, 900);
  assert.ok(sea.sea === 1 && sea.city < 0.2 && sea.wind > 0.5, JSON.stringify(sea));
  assert.strictEqual(S.placeMix(city.x, city.z, { boat: true }).sea, 1);
  for (const v of Object.values(S.placeMix(123, -456))) assert.ok(v >= 0 && v <= 1);
});
