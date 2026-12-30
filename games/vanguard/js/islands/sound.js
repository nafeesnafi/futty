// Islands audio (task 4): vehicle radio with original Bangla-flavoured music, place sounds that follow
// the player, and short Chittagonian street lines shown as subtitles. Everything is synthesized live
// with the Web Audio API (no files): Karplus-Strong plucks for dotara / ektara / sitar / tanpura,
// a breathy sine for the bansuri, tabla / dhol / band drums from shaped noise and sine drops.
// All melodies are generated from seeds over note sets borrowed from Bhairav, Yaman, Bhupali, Kafi and
// Khamaj; nothing is copied from real songs and there are no lyrics.
//
// Public:
//   VG.IslandSound.say(lineId | {bn, en, who}) -> queues a subtitle line (spoken too if a Bangla voice exists)
//   VG.IslandSound.radio = {next(), off(), set(i), stations, current, on}   key: N while driving (S.KEY)
//   VG.IslandSound.LINES, STATIONS, SCALES, composer(station, seed), ksPluck(...), placeMix(x, z, opts)
//   VG.IslandSound._debug() -> {built, sources, radio, weights, ...}
// Pure parts (stations, composer, lines, place mix, Karplus-Strong) also run in node for the tests.
(function (root) {
  const VG = root.VG = root.VG || {};
  const I = VG.Islands = VG.Islands || {};
  I.hooks = I.hooks || [];
  const S = VG.IslandSound = {};
  // radio: next station. N is the campaign's night-vision key (action 'nv', internal code KeyN), unused in Islands.
  const KEY = 'KeyN';

  // =====================================================================
  // pure: random, scales, stations, composer
  // =====================================================================
  function rng(seed) { // mulberry32, same as world.js
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  // semitones above Sa (only the note sets are borrowed)
  const SCALES = {
    bhairav: [0, 1, 4, 5, 7, 8, 11],
    yaman: [0, 2, 4, 6, 7, 9, 11],
    bhupali: [0, 2, 4, 7, 9],
    kafi: [0, 2, 3, 5, 7, 9, 10],
    khamaj: [0, 2, 4, 5, 7, 9, 10],
  };
  // invented stations (Bangla names); root = MIDI note of Sa
  const STATIONS = [
    { id: 'folk', freq: '88.4', name: 'Nil Sagar FM', bn: 'নীল সাগর এফএম', style: 'folk', root: 62, scales: ['bhupali', 'khamaj', 'kafi'], bpm: [80, 128], desc: 'folk: dotara, ektara, bansuri, dhol; speeds up through each song' },
    { id: 'band', freq: '94.2', name: 'Radio Dheu', bn: 'রেডিও ঢেউ', style: 'band', root: 57, scales: ['kafi', 'khamaj', 'bhupali'], bpm: [96, 116], desc: 'modern band / pop with harmonium and dotara' },
    { id: 'raga', freq: '101.6', name: 'Raag Bela', bn: 'রাগ বেলা', style: 'raga', root: 61, scales: ['yaman', 'bhairav', 'bhupali'], bpm: [56, 100], desc: 'calm classical: tanpura, sitar or bansuri alap, then tabla' },
    { id: 'news', freq: '106.0', name: 'Bandar Barta', bn: 'বন্দর বার্তা', style: 'talk', root: 64, scales: ['bhupali'], bpm: [96, 96], desc: 'news & talk: jingle, time pips, two presenters, static' },
  ];
  const RHYTHMS = [[1, 1, 1, 1], [0.5, 0.5, 1, 1, 1], [1.5, 0.5, 1, 1], [0.5, 0.5, 0.5, 0.5, 1, 1], [1, 0.5, 0.5, 2], [0.75, 0.25, 1, 0.5, 0.5, 1], [2, 1, 1], [1, 1, 2]];
  const FAST = [[0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 1], [0.5, 0.5, 1, 0.5, 0.5, 1], [0.25, 0.25, 0.5, 0.5, 0.5, 1, 1], [0.5, 0.5, 0.5, 0.5, 1, 1]];
  const PROGS = [[0, 5, 2, 6], [0, 3, 4, 0], [0, 6, 5, 4], [5, 3, 0, 4], [0, 4, 5, 3]];
  const TEENTAL = ['dha', 'dhin', 'dhin', 'dha', 'dha', 'dhin', 'dhin', 'dha', 'dha', 'tin', 'tin', 'ta', 'ta', 'dhin', 'dhin', 'dha'];

  // scale degree (any integer; octaves wrap) -> MIDI note
  function degMidi(rootM, scale, d) { const n = scale.length, o = Math.floor(d / n); return rootM + 12 * o + scale[d - o * n]; }
  function motif(r, fast) { const rh = pick(r, fast ? FAST : RHYTHMS); return { rh, steps: rh.map((_, i) => (i === 0 ? 0 : pick(r, [-1, -1, 1, 1, 1, 2, -2, 0, -1]))) }; }
  // play a motif from a start degree, reflecting back inside [lo, hi]
  function realize(mo, start, lo, hi) {
    let d = start, b = 0; const out = [];
    mo.rh.forEach((len, i) => { d += mo.steps[i]; if (d < lo) d = 2 * lo - d; if (d > hi) d = 2 * hi - d; d = clamp(d, lo, hi); out.push({ b, d: len, deg: d }); b += len; });
    return out;
  }
  function cadence(from, target) { // three notes walking home
    const s = from > target ? 1 : -1;
    return [{ b: 0, d: 1, deg: target + 2 * s }, { b: 1, d: 1, deg: target + s }, { b: 2, d: 2, deg: target }];
  }

  // composer(station, seed).bar() -> {bpm, beats, root, scale, scaleName, song, i, events:[{b, d, v, g, m?, from?, hz?, vow?}]}
  // b/d in beats; m = MIDI note of pitched voices (always inside the bar's scale); v = voice name
  function composer(st, seed) {
    const r = rng((seed >>> 0) || 1);
    let song = null, songN = 0;
    function newSong() {
      const scaleName = songN < st.scales.length ? st.scales[songN] : pick(r, st.scales);
      const scale = SCALES[scaleName], n = scale.length;
      song = {
        scaleName, scale, n, len: { folk: 16, band: 16, raga: 24, talk: 20 }[st.style], i: 0,
        a: motif(r, st.style === 'raga'), b: motif(r, st.style === 'raga'), c: motif(r), last: 0, lastDeg: 0,
        bpm: Math.round(st.bpm[0] + r() * (st.bpm[1] - st.bpm[0])), prog: pick(r, PROGS), lead: pick(r, ['sitar', 'flute']),
        start: pick(r, [0, 2, Math.min(4, n - 1)]), speaker: 0,
      };
      songN++;
    }
    function bar() {
      if (!song || song.i >= song.len) newSong();
      const s = song, i = s.i++, ev = [], root = st.root;
      const m = (deg, oct) => degMidi(root + 12 * (oct || 0), s.scale, deg);
      const add = (b, d, v, g, o) => ev.push(Object.assign({ b, d, v, g }, o || {}));
      const mel = (notes, v, g, oct, glide) => {
        for (const nt of notes) {
          const mm = m(nt.deg, oct);
          add(nt.b, nt.d, v, Math.round(g * (0.8 + r() * 0.3) * 1000) / 1000, glide && r() < glide && s.last ? { m: mm, from: s.last } : { m: mm });
          s.last = mm;
        }
      };
      const lo = -2, hi = s.n + 4;
      // a 4-bar phrase: A, A a step or two higher (sequence), B, cadence home
      const phrase = (k, base) => {
        const p = k % 4;
        if (p === 0) return realize(s.a, base, lo, hi);
        if (p === 1) return realize(s.a, base + (s.n > 5 ? 2 : 1), lo, hi);
        if (p === 2) return realize(s.b, base + 1, lo, hi);
        return cadence(s.lastDeg, pick(r, [0, 0, s.n]));
      };
      let bpm = s.bpm;
      if (st.style === 'folk') {
        bpm = Math.round(st.bpm[0] + (st.bpm[1] - st.bpm[0]) * Math.pow(i / (s.len - 1), 1.5)); // the song speeds up as it goes
        const ek = m(0, -1);
        if (i < 2) { // intro: free bansuri over the ektara
          for (let k = 0; k < 4; k++) add(k, 1, 'ektara', 0.35, { m: ek });
          const degs = i === 0 ? [s.start + 2, s.start + 1] : [s.start, 0];
          mel([{ b: 0, d: 2, deg: degs[0] }, { b: 2, d: 2, deg: degs[1] }], 'flute', 0.5, 1, 0.7);
        } else if (i < s.len - 2) {
          const k = i - 2, notes = phrase(k, k >= 8 ? s.start + 2 : s.start);
          s.lastDeg = notes[notes.length - 1].deg;
          mel(notes, 'pluck', 0.7, 0, 0);
          if (k >= 8 && r() < 0.8) mel(notes, 'flute', 0.32, 1, 0.3); // bansuri doubles the climax
          add(0, 1, 'ektara', 0.3, { m: ek }); add(2, 1, 'ektara', 0.25, { m: ek });
          // dhol: dhum (bass head) and tak (treble)
          add(0, 0.5, 'dhum', 0.8); add(1.5, 0.5, 'dhum', 0.55); add(1, 0.5, 'tak', 0.5); add(2.5, 0.5, 'tak', 0.45); add(3, 0.5, 'tak', 0.55);
          if (r() < 0.5) add(3.5, 0.5, 'tak', 0.35);
          if (k % 4 === 3) for (let q = 2.25; q < 4; q += 0.25) add(q, 0.25, 'tak', 0.25 + (q - 2) * 0.18);
        } else if (i === s.len - 2) {
          mel(cadence(s.lastDeg, 0), 'pluck', 0.7, 0, 0);
          for (let q = 0; q < 4; q += 0.5) add(q, 0.5, 'tak', 0.3 + q * 0.1);
          add(0, 1, 'ektara', 0.3, { m: ek });
        } else {
          add(0, 1, 'dhum', 0.9); add(0, 4, 'pluck', 0.7, { m: m(0) }); add(0, 4, 'pluck', 0.45, { m: m(0, -1) }); add(0, 1, 'ektara', 0.35, { m: ek });
        }
      } else if (st.style === 'raga') {
        const alap = 10;
        bpm = i < alap ? st.bpm[0] : Math.round(72 + (st.bpm[1] - 72) * ((i - alap) / (s.len - 1 - alap)));
        // tanpura: Pa (below), Sa, Sa, Sa (low) every bar
        [m(s.n > 5 ? 4 : 3, -1), m(0), m(0), m(0, -1)].forEach((mm, k) => add(k, 1.5, 'tanpura', 0.22, { m: mm }));
        if (i < alap) { // alap: slow notes, the range opening upward bar by bar
          const top = 1 + Math.floor(i * 0.9);
          let b = r() < 0.4 ? 1 : 0, deg = s.lastDeg;
          while (b < 4) {
            const d = Math.min(pick(r, [1, 1.5, 2, 2.5]), 4 - b);
            deg = clamp(deg + pick(r, [-1, 1, 1, 0, -2, 2]), -2, top);
            if (i === alap - 1 && b + d >= 4) deg = 0;
            mel([{ b, d, deg }], s.lead, 0.55, 0, 0.5);
            b += d + (r() < 0.25 ? 0.5 : 0);
          }
          s.lastDeg = deg;
        } else { // gat: tabla teental (16 beats over 4 bars) under a quicker melody
          const k = i - alap, cyc = k % 4, sa = m(0, 1);
          for (let q = 0; q < 4; q++) {
            const bol = TEENTAL[cyc * 4 + q], acc = cyc === 0 && q === 0 ? 1 : 0.7;
            if (bol === 'dha' || bol === 'dhin') add(q, 1, 'ge', 0.6 * acc);
            add(q, 1, bol === 'dhin' || bol === 'tin' ? 'tin' : 'na', 0.5 * acc, { m: sa });
            if (k > 3 && r() < 0.45) add(q + 0.5, 0.5, 'na', 0.25, { m: sa });
          }
          const notes = i === s.len - 1 ? cadence(s.lastDeg, 0) : phrase(k, s.start);
          s.lastDeg = notes[notes.length - 1].deg;
          mel(notes, s.lead, 0.5, 0, 0.25);
        }
      } else if (st.style === 'band') {
        const ch = s.prog[i % 4] % s.n;
        if (i >= 2) for (const d of [ch, ch + 2, ch + 4]) add(0, 4, 'harmonium', 0.13, { m: m(d) });
        for (let q = 0; q < 4; q += 0.5) add(q, 0.25, 'hat', q % 1 ? 0.18 : 0.28);
        if (i >= 2) {
          add(0, 0.5, 'kick', 0.9); add(1.5, 0.5, 'kick', 0.6); add(2, 0.5, 'kick', 0.8);
          add(1, 0.5, 'snare', 0.7); add(3, 0.5, 'snare', 0.75);
          if (i % 8 === 7) for (let q = 3.25; q < 4; q += 0.25) add(q, 0.25, 'snare', 0.35 + (q - 3) * 0.3);
          for (const q of [0, 0.75, 1.5, 2, 2.5, 3, 3.5]) add(q, 0.4, 'bass', q === 0 ? 0.8 : 0.55, { m: m(q === 2.5 ? ch + 4 : ch, -2) });
        }
        if (i < 4 || (i >= 8 && i < 12)) mel(realize(s.c, ch + 2, 0, s.n + 3), 'pluck', i < 4 ? 0.55 : 0.32, 0, 0); // dotara riff
        if (i >= 4) {
          const notes = phrase(i - 4, s.start + 2); s.lastDeg = notes[notes.length - 1].deg;
          mel(notes, 'lead', 0.32, i >= 12 ? 1 : 0, 0.15); // the last chorus an octave up
        }
      } else { // talk / news
        bpm = st.bpm[0];
        if (i < 2) { // station jingle and time pips
          if (i === 0) [0, 1, 2, 3, 4, 3, 4, 5].forEach((d, k) => add(k * 0.5, 0.5, 'pluck', 0.6, { m: m(d) }));
          else {
            for (const d of [0, 2, 4]) add(0, 2, 'harmonium', 0.16, { m: m(d) });
            add(0, 2, 'pluck', 0.6, { m: m(s.n) });
            for (const q of [2, 2.5, 3]) add(q, 0.12, 'pip', 0.25, { hz: 1000 });
            add(3.5, 0.4, 'pip', 0.3, { hz: 1000 });
          }
        } else if (i < s.len - 2) { // two presenters taking turns: syllables through formant filters (no words)
          if (i % 4 === 2) s.speaker = 1 - s.speaker;
          add(0, 4.05, 'hiss', 0.06);
          if (r() > 0.12) {
            const base = s.speaker ? 205 : 118, end = r() < 0.3 ? 3 : 4;
            let b = Math.round(r() * 30) / 100;
            while (b < end - 0.2) {
              const d = Math.round((0.18 + r() * 0.3) * 100) / 100;
              add(b, d, 'voice', 0.5, { hz: Math.round(base * (1.12 - 0.22 * (b / 4)) * (0.95 + r() * 0.1)), vow: Math.floor(r() * 5) });
              b = Math.round((b + d + (r() < 0.15 ? 0.25 : 0.03)) * 100) / 100;
            }
          }
          if (r() < 0.2) add(Math.round(r() * 300) / 100, 0.2, 'crackle', 0.12);
        } else { // closing sting
          mel(realize(s.a, 2, 0, s.n + 2), 'pluck', 0.5, 0, 0);
          if (i === s.len - 1) for (const d of [0, 2, 4]) add(0, 4, 'harmonium', 0.12, { m: m(d) });
        }
      }
      ev.sort((x, y) => x.b - y.b);
      return { bpm, beats: 4, root, scale: s.scale, scaleName: s.scaleName, song: songN, i, events: ev };
    }
    return { bar, station: st };
  }

  // Karplus-Strong plucked string: a noise burst circulating in a delay line through an averaging filter.
  // t60 = seconds to fade by 60 dB; bright 0..1 colours the pick. Returns a Float32Array.
  function ksPluck(freq, sr, dur, bright, t60, seed) {
    const n = Math.max(2, Math.round(sr / freq - 0.5)), len = Math.max(n + 1, Math.floor(sr * dur));
    const out = new Float32Array(len), r = rng(seed || 7), loss = Math.pow(0.001, 1 / (freq * (t60 || 1.5)));
    let lp = 0, mean = 0;
    for (let i = 0; i < n; i++) { lp += ((r() * 2 - 1) - lp) * (bright || 0.6); out[i] = lp; mean += lp; }
    mean /= n; for (let i = 0; i < n; i++) out[i] -= mean;
    for (let i = n; i < len; i++) out[i] = loss * 0.5 * (out[i - n] + (i - n - 1 >= 0 ? out[i - n - 1] : out[i - n]));
    let peak = 0; for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(out[i]));
    const k = peak > 0 ? 0.8 / peak : 1, fade = Math.floor(len * 0.06);
    for (let i = 0; i < len; i++) out[i] *= k * (i > len - fade ? (len - i) / fade : 1);
    return out;
  }

  // the same samples as ksPluck(), made a slice at a time: ksJob() sets it up, ksStep(job, n) does about n more
  // samples' work and returns true when the note is ready (job.out)
  function ksJob(freq, sr, dur, bright, t60, seed) {
    const n = Math.max(2, Math.round(sr / freq - 0.5)), len = Math.max(n + 1, Math.floor(sr * dur));
    const out = new Float32Array(len), r = rng(seed || 7), loss = Math.pow(0.001, 1 / (freq * (t60 || 1.5)));
    let lp = 0, mean = 0;
    for (let i = 0; i < n; i++) { lp += ((r() * 2 - 1) - lp) * (bright || 0.6); out[i] = lp; mean += lp; }
    mean /= n; for (let i = 0; i < n; i++) out[i] -= mean;
    return { out, n, len, loss, phase: 0, i: n, peak: 0, k: 1, fade: Math.floor(len * 0.06) };
  }
  function ksStep(J, budget) {
    const out = J.out, n = J.n, len = J.len;
    while (budget > 0 && J.phase < 3) {
      const end = Math.min(len, J.i + budget);
      budget -= end - J.i;
      if (J.phase === 0) { const loss = J.loss; for (let i = J.i; i < end; i++) out[i] = loss * 0.5 * (out[i - n] + (i - n - 1 >= 0 ? out[i - n - 1] : out[i - n])); }
      else if (J.phase === 1) { let peak = J.peak; for (let i = J.i; i < end; i++) peak = Math.max(peak, Math.abs(out[i])); J.peak = peak; }
      else { const k = J.k, fade = J.fade; for (let i = J.i; i < end; i++) out[i] *= k * (i > len - fade ? (len - i) / fade : 1); }
      J.i = end;
      if (J.i >= len) { J.phase++; J.i = 0; if (J.phase === 2) J.k = J.peak > 0 ? 0.8 / J.peak : 1; }
    }
    return J.phase >= 3;
  }

  // =====================================================================
  // pure: Chittagonian lines
  // =====================================================================
  // NATIVE SPEAKERS: these lines were written from general knowledge of Chittagonian (চাটগাঁইয়া) and need
  // checking or replacing by someone who speaks it. Speech synthesis has no Chittagonian voice, so lines are
  // read in a standard Bangla voice (if the system has one) or shown as text only. Recordings replace speech:
  // drop assets/voice/ctg-<id>.mp3 (e.g. ctg-greet_how.mp3) and add the id to RECORDED below. voice.js is
  // the online WebRTC chat and has no file playback, so this is the first file mechanism.
  const WHO = {
    passer: { bn: 'পথচারী', en: 'Passer-by', pitch: 1.0 },
    shop: { bn: 'দোকানদার', en: 'Shopkeeper', pitch: 0.9 },
    mech: { bn: 'মিস্ত্রি', en: 'Mechanic', pitch: 0.85 },
    nurse: { bn: 'নার্স', en: 'Nurse', pitch: 1.3 },
    fisher: { bn: 'জেলে', en: 'Fisherman', pitch: 0.8 },
    boat: { bn: 'মাঝি', en: 'Boatman', pitch: 0.85 },
    dab: { bn: 'ডাবওয়ালা', en: 'Coconut seller', pitch: 1.1 },
    staff: { bn: 'কর্মী', en: 'Airport staff', pitch: 1.2 },
    sentry: { bn: 'সেন্ট্রি', en: 'Sentry', pitch: 0.75 },
    wood: { bn: 'কাঠুরে', en: 'Woodcutter', pitch: 0.8 },
  };
  const LINES = {
    greet_how: { who: 'passer', bn: 'ক্যান আছন?', en: 'How are you?' },
    greet_fine: { who: 'passer', bn: 'গম আছি, অনে ক্যান আছন?', en: "I'm well. And how are you?" },
    greet_eat: { who: 'passer', bn: 'ভাত খাইয়ন্নি?', en: 'Have you eaten?' },
    greet_where: { who: 'passer', bn: 'বদ্দা, কডে যাইবা?', en: 'Brother, where are you off to?' },
    greet_live: { who: 'passer', bn: 'অনে কন্ডে থাকন?', en: 'Where do you live?' },
    greet_come: { who: 'passer', bn: 'বদ্দা, এডে আইয়ো!', en: 'Brother, come over here!' },
    city_tea: { who: 'passer', bn: 'চা খাইবান না? আইয়ো, বইয়ো।', en: "Won't you have some tea? Come, sit." },
    city_jam: { who: 'passer', bn: 'জ্যাম লাগি গেইয়ে, আজিয়া আর ন যাইত পারিবা।', en: "There's a jam, you won't get through today." },
    city_mezban: { who: 'passer', bn: 'মেজ্জানত আইবান কিন্তু!', en: 'Do come to the mezban feast!' },
    arms_need: { who: 'shop', bn: 'বদ্দা, কী লাগিবো? মাল এক্কেরে নয়া।', en: 'What do you need, brother? The stock is brand new.' },
    arms_cash: { who: 'shop', bn: 'টেঁয়া আগে, মাল পরে।', en: 'Money first, goods after.' },
    garage_engine: { who: 'mech', bn: 'ইঞ্জিন এক্কেরে গম, চালাই চঅন।', en: 'The engine is in great shape, take it for a spin.' },
    garage_slow: { who: 'mech', bn: 'আস্তে চালাইয়ো বদ্দা, রাস্তাত গাড্ডা আছে।', en: 'Drive slowly, brother, the road has potholes.' },
    hosp_fear: { who: 'nurse', bn: 'ন ডরাইয়ো, ডাক্তর আইয়ের।', en: "Don't be afraid, the doctor is coming." },
    hosp_pain: { who: 'nurse', bn: 'কডে বিষ গরের?', en: 'Where does it hurt?' },
    vil_fish: { who: 'fisher', bn: 'আজিয়া দইজ্জাত মাছ কম।', en: 'Not many fish in the sea today.' },
    vil_net: { who: 'fisher', bn: 'জাল টানন লাগিবো, আইয়ো হাত লাগাও।', en: 'The net needs hauling, come lend a hand.' },
    vil_storm: { who: 'fisher', bn: 'দইজ্জাত তুয়ান আইয়ের, নৌকা ঘাটত বাঁধো।', en: 'A storm is coming off the sea, tie the boat at the ghat.' },
    port_board: { who: 'boat', bn: 'নৌকাত উডন, বন্দর চর যাইবান না?', en: 'Climb aboard, going to Bandar Char?' },
    port_fare: { who: 'boat', bn: 'ভাড়া বিশ টেঁয়া, বেশি ন লাগিবো।', en: "Fare's twenty taka, not a paisa more." },
    port_ship: { who: 'boat', bn: 'জাহাজ আইয়ের, সরি যাও!', en: 'Ship coming in, move aside!' },
    beach_dab: { who: 'dab', bn: 'ডাব খাইবান? ঠান্ডা ডাব!', en: 'Green coconut? Nice and cold!' },
    air_late: { who: 'staff', bn: 'ফেলাইট দেরি গরিবো, বইয়ো।', en: 'The flight will be late, take a seat.' },
    army_halt: { who: 'sentry', bn: 'থামো! এডে ঢুকন মানা।', en: 'Halt! No entry here.' },
    jungle_alone: { who: 'wood', bn: 'পাহাড়ত একলা ন যাইয়ো, আতি আছে।', en: "Don't go up the hills alone, there are elephants." },
  };
  const RECORDED = new Set(); // ids that have assets/voice/ctg-<id>.mp3 (none yet)
  // who talks where: key "island:kind" first, then "kind"
  const ZONE_TALK = {
    'city:city': ['greet_how', 'greet_eat', 'city_tea'],
    hospital: ['hosp_fear', 'hosp_pain'],
    armory: ['arms_need', 'arms_cash'],
    'army:armory': ['army_halt'],
    'city:garage': ['garage_engine', 'garage_slow'],
    'port:port': ['port_board', 'port_ship'],
    'port:garage': ['port_fare', 'port_board'],
    'village:village': ['vil_fish', 'vil_net', 'vil_storm'],
    'village:garage': ['port_board', 'port_fare'],
    'beach:beach': ['beach_dab'],
    'airport:airport': ['air_late'],
    'army:army': ['army_halt'],
    'jungle:jungle': ['jungle_alone'],
  };
  const CHATTER = ['greet_how', 'greet_fine', 'greet_eat', 'greet_where', 'greet_live', 'greet_come', 'city_jam', 'city_mezban', 'city_tea'];
  const talkFor = (z) => ZONE_TALK[z.island + ':' + z.kind] || ZONE_TALK[z.kind] || null;

  // =====================================================================
  // pure: which place sounds play where (weights 0..1)
  // =====================================================================
  const PLACE_KINDS = ['city', 'port', 'airport', 'jungle', 'village', 'army', 'beach'];
  function placeMix(x, z, o) {
    o = o || {};
    const wat = I.isWater || (() => false), zones = I.zones || [];
    const w = { sea: 0, wind: 0, city: 0, port: 0, airport: 0, jungle: 0, village: 0, army: 0, beach: 0, insects: 0, machine: 0 };
    for (const zn of zones) {
      if (PLACE_KINDS.indexOf(zn.kind) < 0 || zn.kind !== zn.island) continue;
      const d = Math.hypot(zn.x - x, zn.z - z), a = zn.r * 0.55, b = zn.r * 1.15 + 80;
      const t = d <= a ? 1 : d >= b ? 0 : 1 - (d - a) / (b - a);
      w[zn.kind] = Math.max(w[zn.kind], t * t * (3 - 2 * t));
    }
    let wet = 0, n = 0; // how much water is around (two rings of 8 samples)
    for (const rad of [45, 140]) for (let k = 0; k < 8; k++) { const an = k * Math.PI / 4 + rad; n++; if (wat(x + Math.cos(an) * rad, z + Math.sin(an) * rad)) wet++; }
    let sea = clamp((wet / n) * 1.4, 0, 1);
    if (wat(x, z) || o.boat || o.swim) sea = 1;
    w.sea = Math.max(sea, w.beach * 0.8);
    w.insects = clamp(w.jungle * (o.night ? 1 : 0.7) + w.village * (o.night ? 0.6 : 0.25), 0, 1);
    w.machine = clamp(w.port * 0.8 + w.army * 0.5 + w.airport * 0.3, 0, 1);
    w.wind = clamp(0.2 + w.sea * 0.45 + w.jungle * 0.3 + w.village * 0.2 - w.city * 0.15 + (o.height || 0) / 200, 0, 1);
    return w;
  }

  Object.assign(S, { KEY, SCALES, STATIONS, LINES, WHO, ZONE_TALK, CHATTER, RECORDED, composer, ksPluck, ksJob, ksStep, placeMix, degMidi, rng, talkFor });

  // =====================================================================
  // runtime (browser only): graph, radio, ambience, dialogue
  // =====================================================================
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  let ctx = null, AU = null, live = 0, built = false, active = false, watch = 0;
  const RADIO_KINDS = { car: 1, jeep: 1, pickup: 1, microbus: 1, cng: 1 };
  const CLOSED = { car: 1, jeep: 1, pickup: 1, microbus: 1 }; // windows up: the outside goes dull
  const R = { on: false, idx: 0, comp: null, nextT: 0, gain: null, bars: 0, seed: 1 };
  let weights = placeMix(1e6, 1e6), placeT = 0, swim = false, lastVeh = null;

  function track(src) { live++; let done = false; src.onended = () => { if (!done) { done = true; live--; } }; return src; }
  function safe(label, fn) { try { return fn(); } catch (e) { if (root.console) console.error('[sound ' + label + ']', e); return undefined; } }

  function build() {
    const A = VG.Audio;
    if (built) return true;
    if (!A || !A.ctx || !A.ctx() || !A.bus || !A.bus()) return false;
    ctx = A.ctx();
    const g = (v) => { const k = ctx.createGain(); k.gain.value = v; return k; };
    const f = (type, fr, q) => { const k = ctx.createBiquadFilter(); k.type = type; k.frequency.value = fr; if (q) k.Q.value = q; return k; };
    AU = { g, f, ks: new Map() };
    AU.mix = g(0); AU.mix.connect(A.bus()); // everything of this module; fades on pause and mode stop
    AU.mix.gain.setTargetAtTime(1, ctx.currentTime, 0.5);
    // radio: small speakers (band-limited); ducks while someone talks
    AU.radioHP = f('highpass', 150, 0.7); AU.radioLP = f('lowpass', 5200, 0.7); AU.radioDuck = g(1); AU.radioVol = g(0.5);
    AU.radioHP.connect(AU.radioLP); AU.radioLP.connect(AU.radioDuck); AU.radioDuck.connect(AU.radioVol); AU.radioVol.connect(AU.mix);
    // ambience: a low-pass for closed windows, and a level
    AU.ambLP = f('lowpass', 18000, 0.5); AU.ambVol = g(0.75); AU.ambLP.connect(AU.ambVol); AU.ambVol.connect(AU.mix);
    const sr = ctx.sampleRate, nb = ctx.createBuffer(1, sr * 2, sr), d = nb.getChannelData(0), r = rng(99);
    for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
    AU.noise = nb;
    buildLayers();
    built = true;
    return true;
  }

  // ---------- ambience layers: always running, crossfaded by place ----------
  function buildLayers() {
    const { g, f } = AU, t = ctx.currentTime, nodes = [], L = {};
    const src = (off) => { const s = ctx.createBufferSource(); s.buffer = AU.noise; s.loop = true; s.start(t, off); nodes.push(track(s)); return s; };
    const osc = (type, fr) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = fr; o.start(t); nodes.push(track(o)); return o; };
    const lfo = (fr, depth, param) => { const o = osc('sine', fr), k = g(depth); o.connect(k); k.connect(param); };
    const layer = (name) => { const k = g(0); k.connect(AU.ambLP); L[name] = k; return k; };
    const n1 = src(0), n2 = src(0.9);
    { // sea: low rumble and surf wash, each swelling on its own slow LFO
      const lp = f('lowpass', 600, 0.6), sw = g(0.55); lfo(0.13, 0.4, sw.gain); n1.connect(lp); lp.connect(sw); sw.connect(layer('sea'));
      const bp = f('bandpass', 1900, 0.5), sw2 = g(0.3); lfo(0.097, 0.28, sw2.gain); n2.connect(bp); bp.connect(sw2); sw2.connect(L.sea);
    }
    { const bp = f('bandpass', 420, 0.9), k = g(0.7); lfo(0.07, 180, bp.frequency); n2.connect(bp); bp.connect(k); k.connect(layer('wind')); }
    { // city: traffic rumble and mains hum
      const lp = f('lowpass', 210, 0.7), k = g(0.9); n1.connect(lp); lp.connect(k); k.connect(layer('city'));
      const o = osc('sine', 61), og = g(0.12); o.connect(og); og.connect(L.city);
    }
    { // insects: high band of noise chopped by a fast square
      const bp = f('bandpass', 5400, 5), am = g(0.5), sq = osc('square', 27), sg = g(0.5); sq.connect(sg); sg.connect(am.gain);
      lfo(0.05, 400, bp.frequency); n2.connect(bp); bp.connect(am); am.connect(layer('insects'));
    }
    { const o = osc('sawtooth', 47), lp = f('lowpass', 140, 1), k = g(0.35); o.connect(lp); lp.connect(k); k.connect(layer('machine')); } // engines, generators
    { // airport: distant turbines and APU whine
      const bp = f('bandpass', 1300, 3), k = g(0.35), o = osc('sine', 3100), og = g(0.025);
      n1.connect(bp); bp.connect(k); k.connect(layer('airport')); o.connect(og); og.connect(L.airport);
    }
    AU.layers = L; AU.layerNodes = nodes;
  }
  const LAYER_LEVEL = { sea: 0.16, wind: 0.07, city: 0.22, insects: 0.035, machine: 0.12, airport: 0.06 };
  function applyWeights(inside) {
    if (!AU || !AU.layers) return;
    const t = ctx.currentTime;
    for (const k in AU.layers) AU.layers[k].gain.setTargetAtTime((weights[k] || 0) * LAYER_LEVEL[k], t, 0.7); // ~1 s crossfade
    AU.ambLP.frequency.setTargetAtTime(inside ? 1600 : 18000, t, 0.3);
    AU.ambVol.gain.setTargetAtTime(inside ? 0.45 : 0.75, t, 0.3);
  }

  // ---------- small synth helpers ----------
  function outAt(dest, gain, pan) {
    const k = ctx.createGain(); k.gain.value = gain;
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); k.connect(p); p.connect(dest); } else k.connect(dest);
    return k;
  }
  function envGain(t, peak, a, d, dest) {
    const k = ctx.createGain(); k.gain.setValueAtTime(0.0001, t);
    k.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); k.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    k.connect(dest); return k;
  }
  function noiseBurst(dest, t, type, fr, q, peak, a, d) {
    const s = ctx.createBufferSource(); s.buffer = AU.noise; const fl = AU.f(type, fr, q), e = envGain(t, peak, a, d, dest);
    s.connect(fl); fl.connect(e); s.start(t, Math.random() * 1.5); s.stop(t + a + d + 0.05); track(s); return fl;
  }
  function tone(dest, t, type, f0, f1, peak, a, d) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + a + d);
    o.connect(envGain(t, peak, a, d, dest)); o.start(t); o.stop(t + a + d + 0.05); track(o); return o;
  }
  const KS_SPEC = { pluck: [0.62, 1.2, 1.3], ektara: [0.45, 1.5, 1.6], sitar: [0.85, 2.4, 2.4], tanpura: [0.5, 3.2, 2.6] }; // bright, t60, seconds
  function ksBuf(m, kind) { // plucked notes are rendered once (22 kHz, ~100 KB each) and cached
    const key = m + '|' + kind;
    let b = AU.ks.get(key);
    if (b) return b;
    const [bright, t60, dur] = KS_SPEC[kind] || KS_SPEC.pluck, sr = 22050;
    const data = ksPluck(mtof(m), sr, dur, bright, t60, m * 31 + kind.length);
    b = ctx.createBuffer(1, data.length, sr); b.getChannelData(0).set(data);
    if (AU.ks.size >= 64) AU.ks.delete(AU.ks.keys().next().value);
    AU.ks.set(key, b);
    return b;
  }

  // ---------- one note or hit on the radio ----------
  const VOWELS = [[730, 1090], [530, 1840], [300, 2300], [570, 840], [440, 1020]];
  // A plucked note not rendered yet (~50k samples in JS) waits in ksQ while it is rendered in slices of ~12k
  // samples a frame (ksJob / ksStep, the same samples as ksPluck); its notes are scheduled when it is ready, if
  // still ahead (the radio schedules up to a bar ahead, so they nearly always are).
  const ksQ = [];
  let ksCur = null;
  function ksPending() {
    if (!ksQ.length || !ctx) return;
    if (!ksCur) {
      const e = ksQ[0], key = e.ev.m + '|' + e.ev.v;
      if (!AU.ks.has(key)) { const [bright, t60, dur] = KS_SPEC[e.ev.v] || KS_SPEC.pluck; ksCur = { key, J: ksJob(mtof(e.ev.m), 22050, dur, bright, t60, e.ev.m * 31 + e.ev.v.length) }; }
    }
    if (ksCur && ksStep(ksCur.J, 12000)) {
      const d = ksCur.J.out, b = ctx.createBuffer(1, d.length, 22050); b.getChannelData(0).set(d);
      if (AU.ks.size >= 64) AU.ks.delete(AU.ks.keys().next().value);
      AU.ks.set(ksCur.key, b); ksCur = null;
    }
    const now = ctx.currentTime;
    for (let i = 0; i < ksQ.length; i++) {
      const q = ksQ[i];
      if (!AU.ks.has(q.ev.m + '|' + q.ev.v)) continue;
      ksQ.splice(i--, 1);
      if (q.t > now + 0.02 && R.on && q.dest === R.gain) safe('radio', () => play(q.ev, q.t, q.spb, q.dest));
    }
  }
  function play(ev, t, spb, dest) {
    const v = ev.v, dur = ev.d * spb, g = ev.g;
    if (v === 'pluck' || v === 'ektara' || v === 'sitar' || v === 'tanpura') {
      if (!AU.ks.has(ev.m + '|' + v)) { if (ksQ.length < 64) ksQ.push({ ev, t, spb, dest }); return; }
      const b = ksBuf(ev.m, v), s = ctx.createBufferSource(); s.buffer = b;
      const len = Math.min(b.duration, v === 'tanpura' ? b.duration : dur + 0.9);
      if (ev.from) { s.playbackRate.setValueAtTime(mtof(ev.from) / mtof(ev.m), t); s.playbackRate.exponentialRampToValueAtTime(1, t + Math.min(0.3, dur * 0.5)); } // meend
      if (v === 'ektara') { s.playbackRate.setValueAtTime(1, t + 0.05); s.playbackRate.linearRampToValueAtTime(1.05, t + 0.18); s.playbackRate.linearRampToValueAtTime(1, t + 0.4); } // squeezed neck
      const k = ctx.createGain(); k.gain.setValueAtTime(g, t); k.gain.setValueAtTime(g, t + len - 0.06); k.gain.linearRampToValueAtTime(0, t + len);
      s.connect(k); k.connect(dest); s.start(t); s.stop(t + len + 0.02); track(s);
    } else if (v === 'flute') { // bansuri: sine, delayed vibrato, breath
      const fr = mtof(ev.m), o = ctx.createOscillator(); o.type = 'sine';
      if (ev.from) { o.frequency.setValueAtTime(mtof(ev.from), t); o.frequency.exponentialRampToValueAtTime(fr, t + 0.14); } else o.frequency.setValueAtTime(fr, t);
      const vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = 5.3;
      vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(fr * 0.009, t + Math.min(0.5, dur)); vib.connect(vg); vg.connect(o.frequency);
      const k = ctx.createGain(); k.gain.setValueAtTime(0.0001, t); k.gain.exponentialRampToValueAtTime(g * 0.5, t + 0.09);
      k.gain.setValueAtTime(g * 0.5, t + Math.max(0.1, dur - 0.08)); k.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.18);
      o.connect(k); k.connect(dest);
      noiseBurst(dest, t, 'bandpass', fr * 1.6, 2, g * 0.06, 0.06, dur + 0.1);
      o.start(t); vib.start(t); o.stop(t + dur + 0.25); vib.stop(t + dur + 0.25); track(o); track(vib);
    } else if (v === 'harmonium' || v === 'lead') {
      const fr = mtof(ev.m), lp = AU.f('lowpass', v === 'lead' ? 2200 : 1300, 0.8), k = ctx.createGain();
      k.gain.setValueAtTime(0.0001, t); k.gain.exponentialRampToValueAtTime(g * 0.35, t + (v === 'lead' ? 0.02 : 0.08));
      k.gain.setValueAtTime(g * 0.35, t + Math.max(0.1, dur - 0.05)); k.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12);
      lp.connect(k); k.connect(dest);
      for (const det of [-4, 4]) {
        const o = ctx.createOscillator(); o.type = v === 'lead' ? 'sawtooth' : 'square'; o.detune.value = det;
        if (ev.from && v === 'lead') { o.frequency.setValueAtTime(mtof(ev.from), t); o.frequency.exponentialRampToValueAtTime(fr, t + 0.08); } else o.frequency.value = fr;
        o.connect(lp); o.start(t); o.stop(t + dur + 0.15); track(o);
      }
    } else if (v === 'bass') {
      const fr = mtof(ev.m), lp = AU.f('lowpass', 420, 1); lp.connect(envGain(t, g * 0.5, 0.01, dur, dest));
      const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = fr; o.connect(lp); o.start(t); o.stop(t + dur + 0.05); track(o);
      tone(dest, t, 'sine', fr, fr, g * 0.4, 0.01, dur);
    } else if (v === 'kick') { tone(dest, t, 'sine', 140, 45, g * 0.9, 0.003, 0.28); noiseBurst(dest, t, 'lowpass', 900, 0.7, g * 0.2, 0.001, 0.03); }
    else if (v === 'snare') { noiseBurst(dest, t, 'bandpass', 2300, 0.6, g * 0.45, 0.002, 0.16); tone(dest, t, 'triangle', 220, 170, g * 0.3, 0.002, 0.09); }
    else if (v === 'hat') noiseBurst(dest, t, 'highpass', 7500, 0.7, g * 0.22, 0.001, 0.045);
    else if (v === 'dhum') { tone(dest, t, 'sine', 95, 52, g * 0.9, 0.004, 0.35); noiseBurst(dest, t, 'lowpass', 600, 0.7, g * 0.25, 0.002, 0.06); }
    else if (v === 'tak') { noiseBurst(dest, t, 'bandpass', 3200, 1.2, g * 0.4, 0.001, 0.06); tone(dest, t, 'triangle', 620, 560, g * 0.2, 0.001, 0.05); }
    else if (v === 'ge') tone(dest, t, 'sine', 78, 118, g * 0.8, 0.005, 0.45); // bayan: the palm pushes the pitch up
    else if (v === 'na') { const fr = mtof(ev.m); tone(dest, t, 'sine', fr, fr, g * 0.45, 0.002, 0.22); noiseBurst(dest, t, 'bandpass', 4200, 2, g * 0.25, 0.001, 0.03); }
    else if (v === 'tin') { const fr = mtof(ev.m); tone(dest, t, 'sine', fr, fr, g * 0.3, 0.002, 0.5); }
    else if (v === 'pip') tone(dest, t, 'sine', ev.hz, ev.hz, g, 0.003, dur);
    else if (v === 'hiss') noiseBurst(dest, t, 'bandpass', 2600, 0.4, g, 0.05, dur);
    else if (v === 'crackle') for (let k = 0; k < 4; k++) noiseBurst(dest, t + k * 0.03 * Math.random(), 'highpass', 3000, 0.7, g, 0.001, 0.01);
    else if (v === 'voice') { // indistinct presenter: a buzz through two vowel formants, one syllable
      const [f1, f2] = VOWELS[ev.vow || 0], o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(ev.hz * 1.06, t); o.frequency.exponentialRampToValueAtTime(ev.hz * 0.94, t + dur);
      const e = envGain(t, g * 0.5, 0.025, dur, dest), b1 = AU.f('bandpass', f1, 6), b2 = AU.f('bandpass', f2, 8), g2 = ctx.createGain(); g2.gain.value = 0.6;
      o.connect(b1); o.connect(b2); b2.connect(g2); b1.connect(e); g2.connect(e); o.start(t); o.stop(t + dur + 0.05); track(o);
      noiseBurst(dest, t, 'highpass', 4500, 0.7, g * 0.05, 0.005, 0.04); // consonant
    }
  }

  // ---------- radio ----------
  function keyLabel() { const G = VG.Game; return G && G.keyLabel && G.binds && G.binds.nv ? G.keyLabel('nv') : 'N'; }
  function stationText() {
    if (!R.on) return '';
    const st = STATIONS[R.idx];
    return st ? `📻 ${st.bn} ${st.freq} · ${st.name.toUpperCase()}  [${keyLabel()}]` : `📻 বন্ধ · RADIO OFF  [${keyLabel()}]`;
  }
  function setPanel() { if (I.panel) I.panel.radio = stationText(); }
  function stopStationSound() {
    if (R.gain && ctx) {
      const k = R.gain, t = ctx.currentTime;
      k.gain.cancelScheduledValues(t); k.gain.setValueAtTime(k.gain.value, t); k.gain.linearRampToValueAtTime(0, t + 0.25);
      root.setTimeout(() => { try { k.disconnect(); } catch (_) { /* gone */ } }, 400); // notes already scheduled play into nothing
    }
    R.gain = null; R.comp = null; ksQ.length = 0; ksCur = null;
  }
  function startStation(idx) {
    stopStationSound();
    R.idx = idx;
    setPanel();
    if (idx < 0 || !build()) return;
    const t = ctx.currentTime;
    R.gain = AU.g(0); R.gain.connect(AU.radioHP);
    R.gain.gain.setValueAtTime(0, t); R.gain.gain.linearRampToValueAtTime(1, t + 0.5);
    const fl = noiseBurst(AU.radioHP, t, 'bandpass', 2600, 0.8, 0.35, 0.01, 0.35); fl.frequency.exponentialRampToValueAtTime(900, t + 0.35); // tuning static
    R.seed = (Math.imul(R.seed, 1664525) + 1013904223 + idx) >>> 0;
    R.comp = composer(STATIONS[idx], R.seed);
    R.nextT = t + 0.3; R.bars = 0;
  }
  function radioOn() { R.on = true; startStation(R.idx); }
  function radioOff() { stopStationSound(); R.on = false; if (I.panel) I.panel.radio = ''; }
  const LOOK = 0.6; // seconds scheduled ahead
  function schedule() {
    if (!R.on || !R.comp || !R.gain || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (R.nextT < now - 0.05) R.nextT = now + 0.08; // after a pause or a hitch: carry on from here
    ksPending();
    let n = 4;
    while (R.nextT < now + LOOK && n--) {
      const bar = R.comp.bar(), spb = 60 / bar.bpm;
      for (const ev of bar.events) safe('radio', () => play(ev, R.nextT + ev.b * spb, spb, R.gain));
      R.nextT += bar.beats * spb; R.bars++;
    }
  }
  S.radio = {
    stations: STATIONS,
    get current() { return R.on && R.idx >= 0 ? STATIONS[R.idx] : null; },
    get on() { return R.on; },
    // order: stations, then off, then the first station again
    next() { const n = R.idx + 1 >= STATIONS.length ? -1 : R.idx + 1; if (R.on) startStation(n); else R.idx = n; return n; },
    set(i) { i = i < 0 ? -1 : i % STATIONS.length; if (R.on) startStation(i); else R.idx = i; return i; },
    off() { return S.radio.set(-1); },
  };

  function vehicleChanged(v) {
    if (v === lastVeh) return;
    lastVeh = v;
    if (v && RADIO_KINDS[v.kind]) radioOn(); else if (R.on) radioOff();
    applyWeights(!!(v && CLOSED[v.kind]));
  }
  const prevEnter = I.onEnter, prevExit = I.onExit, prevSwim = I.onSwim;
  I.onEnter = (v) => { if (prevEnter) prevEnter(v); if (active) safe('enter', () => vehicleChanged(v)); };
  I.onExit = (v) => { if (prevExit) prevExit(v); if (active) safe('exit', () => vehicleChanged(null)); };
  I.onSwim = (on) => { if (prevSwim) prevSwim(on); swim = !!on; };

  // ---------- place one-shots (subtle, random side and distance) ----------
  function spot(gain) { return outAt(AU.ambLP, gain * (0.5 + Math.random() * 0.5), (Math.random() * 2 - 1) * 0.9); }
  const rnd = (n) => Math.floor(Math.random() * n);
  const SHOTS = {
    horn() { const t = ctx.currentTime, o = spot(0.05), fr = 380 + Math.random() * 160, bp = AU.f('bandpass', 1200, 0.8); bp.connect(o);
      for (let k = 0; k < 1 + rnd(2); k++) { const d = 0.16 + Math.random() * 0.2; tone(bp, t + k * 0.22, 'square', fr, fr, 0.6, 0.01, d); tone(bp, t + k * 0.22, 'square', fr * 1.26, fr * 1.26, 0.4, 0.01, d); } },
    cng() { const t = ctx.currentTime, o = spot(0.04), bp = AU.f('bandpass', 1800, 1.2); bp.connect(o); for (let k = 0; k < 3; k++) tone(bp, t + k * 0.13, 'square', 720, 700, 0.6, 0.005, 0.08); },
    bell() { const t = ctx.currentTime, o = spot(0.04); for (let k = 0; k < 2 + rnd(3); k++) { tone(o, t + k * 0.11, 'triangle', 2350, 2330, 0.5, 0.001, 0.4); tone(o, t + k * 0.11, 'sine', 3720, 3700, 0.2, 0.001, 0.25); } },
    murmur() { const t = ctx.currentTime, o = spot(0.035), n = 6 + rnd(8);
      for (let k = 0; k < n; k++) { const tt = t + k / 4 + Math.random() * 0.08, v = ctx.createOscillator(), f0 = 140 + Math.random() * 120; v.type = 'sawtooth';
        v.frequency.setValueAtTime(f0, tt); v.frequency.linearRampToValueAtTime(f0 * 0.9, tt + 0.2);
        const b = AU.f('bandpass', VOWELS[k % 5][0], 4); v.connect(b); b.connect(envGain(tt, 0.3, 0.03, 0.15, o)); v.start(tt); v.stop(tt + 0.25); track(v); } },
    clank() { const t = ctx.currentTime, o = spot(0.06);
      for (let k = 0; k < 1 + rnd(3); k++) { const fr = 300 + Math.random() * 500, tt = t + k * (0.15 + Math.random() * 0.3);
        tone(o, tt, 'triangle', fr, fr * 0.97, 0.6, 0.002, 0.5); tone(o, tt, 'sine', fr * 2.76, fr * 2.7, 0.25, 0.002, 0.3); noiseBurst(o, tt, 'bandpass', 1500, 1, 0.4, 0.001, 0.05); } },
    shipHorn() { const t = ctx.currentTime, o = spot(1), lp = AU.f('lowpass', 500, 1); lp.connect(o);
      for (const fr of [69, 103.5]) { const v = ctx.createOscillator(); v.type = 'sawtooth'; v.frequency.value = fr; v.connect(lp); v.start(t); v.stop(t + 3.2); track(v); }
      o.gain.setValueAtTime(0.0001, t); o.gain.exponentialRampToValueAtTime(0.08, t + 0.3); o.gain.setValueAtTime(0.08, t + 2.6); o.gain.exponentialRampToValueAtTime(0.0001, t + 3.1); },
    gull() { const t = ctx.currentTime, o = spot(0.03); for (let k = 0; k < 2 + rnd(3); k++) tone(o, t + k * 0.28, 'sawtooth', 1500, 2100, 0.4, 0.04, 0.16); },
    jet() { const t = ctx.currentTime, o = spot(0.07), d = 6, fl = noiseBurst(o, t, 'bandpass', 1800, 0.8, 0.7, d * 0.45, d * 0.55); fl.frequency.exponentialRampToValueAtTime(380, t + d); },
    bird() { const t = ctx.currentTime, o = spot(0.025), fr = 2500 + Math.random() * 2000; for (let k = 0; k < 2 + rnd(5); k++) tone(o, t + k * 0.09, 'sine', fr, fr * (1.2 + Math.random() * 0.4), 0.5, 0.005, 0.06); },
    koel() { const t = ctx.currentTime, o = spot(0.03); for (let k = 0; k < 3; k++) { const tt = t + k * 0.9, fr = 900 + k * 120; tone(o, tt, 'sine', fr, fr * 1.35, 0.5, 0.04, 0.25); tone(o, tt + 0.32, 'sine', fr * 1.35, fr * 1.5, 0.6, 0.03, 0.3); } },
    cow() { const t = ctx.currentTime, o = spot(0.05), v = ctx.createOscillator(); v.type = 'sawtooth';
      v.frequency.setValueAtTime(120, t); v.frequency.linearRampToValueAtTime(150, t + 0.4); v.frequency.linearRampToValueAtTime(105, t + 1.4);
      const b = AU.f('bandpass', 600, 3); v.connect(b); b.connect(envGain(t, 0.6, 0.2, 1.2, o)); v.start(t); v.stop(t + 1.5); track(v); },
    range() { const t = ctx.currentTime, o = spot(0.06); for (let k = 0; k < 1 + rnd(4); k++) noiseBurst(o, t + k * 0.35, 'lowpass', 900, 0.7, 0.8, 0.002, 0.25); },
  };
  // [sound, weight, chance per second at full weight]
  const SHOT_TABLE = [['horn', 'city', 0.22], ['cng', 'city', 0.1], ['bell', 'city', 0.08], ['bell', 'village', 0.03], ['murmur', 'city', 0.05], ['murmur', 'village', 0.04],
    ['clank', 'port', 0.15], ['shipHorn', 'port', 0.015], ['gull', 'sea', 0.05], ['gull', 'beach', 0.06], ['jet', 'airport', 0.02],
    ['bird', 'jungle', 0.25], ['bird', 'village', 0.1], ['koel', 'jungle', 0.02], ['koel', 'village', 0.015], ['cow', 'village', 0.02], ['range', 'army', 0.04]];
  function placeTick(G) {
    const v = G.driving, at = v ? v.pos : G.player && G.player.pos;
    if (!at) return;
    const night = /night|dusk/i.test(G.wx || '');
    weights = placeMix(at.x, at.z, { boat: !!(v && v.spec && v.spec.boat), swim, night, height: at.y || 0 });
    applyWeights(!!(v && CLOSED[v.kind]));
    if (ctx.state !== 'running') return; // a suspended context would pile the hits up
    for (const [name, k, ch] of SHOT_TABLE) if (Math.random() < ch * (weights[k] || 0) * (name === 'bird' && night ? 0.2 : 1)) safe(name, () => SHOTS[name]());
  }

  // ---------- dialogue ----------
  const Q = []; let cur = null, curT = 0, checkT = 0, chatT = 60, startT = 0, ttsVoice = null, heard = new Set();
  const said = new Set();
  function subEl() {
    if (typeof document === 'undefined' || !document.body) return null;
    let el = document.getElementById('isSub');
    if (!el) { el = document.createElement('div'); el.id = 'isSub'; document.body.appendChild(el); }
    return el;
  }
  function pickTts() {
    if (ttsVoice) return ttsVoice;
    const ss = root.speechSynthesis; if (!ss || !ss.getVoices) return null;
    const vs = ss.getVoices().filter(v => /^bn/i.test(v.lang));
    ttsVoice = vs.find(v => /BD/i.test(v.lang)) || vs[0] || null;
    return ttsVoice;
  }
  function normLine(x) {
    if (typeof x === 'string') { const l = LINES[x]; return l ? Object.assign({ id: x }, l) : null; }
    if (x && x.bn) return Object.assign({ who: 'passer', en: '' }, x);
    return null;
  }
  S.say = function (x, pos) {
    const l = normLine(x);
    if (!l) return null;
    if (pos && isFinite(pos.x)) l.pos = { x: pos.x, y: (pos.y || 0) + 1.6, z: pos.z }; // speaker's mouth height
    if (Q.length < 4) Q.push(l);
    return l;
  };
  function showLine(l) {
    const who = typeof l.who === 'string' ? (WHO[l.who] || { bn: l.who, en: '' }) : (l.who || WHO.passer);
    cur = l; curT = Math.max(2.8, 1.4 + l.bn.length * 0.09 + (l.en || '').length * 0.03);
    const el = subEl();
    if (el) {
      el.textContent = '';
      const b = document.createElement('b'); b.textContent = who.bn; el.appendChild(b);
      el.appendChild(document.createTextNode(l.bn));
      const sm = document.createElement('small'); sm.textContent = (who.en ? who.en + ': ' : '') + (l.en || ''); el.appendChild(sm);
      el.classList.add('on');
    }
    if (AU && ctx) AU.radioDuck.gain.setTargetAtTime(0.35, ctx.currentTime, 0.15);
    // spoken Bangla file (assets/voice/bn, generated by tools/gen-voices.js or a recording with the same name)
    if (playVoice(l, who)) return;
    // a recorded file if there is one, else a Bangla system voice (standard accent), else text only
    if (l.id && RECORDED.has(l.id) && root.Audio) { safe('rec', () => { const a = new root.Audio('assets/voice/ctg-' + l.id + '.mp3'); a.volume = 0.9; a.play().catch(() => {}); }); return; }
    const ss = root.speechSynthesis, vo = pickTts();
    if (ss && vo && root.SpeechSynthesisUtterance) safe('tts', () => {
      ss.cancel();
      const u = new root.SpeechSynthesisUtterance(l.bn); u.voice = vo; u.lang = vo.lang; u.rate = 0.95; u.pitch = who.pitch || 1; u.volume = 0.9;
      ss.speak(u);
    });
  }
  // ---------- spoken voice files, positioned in 3D at the speaker ----------
  const VOICE_DIR = 'assets/voice/bn/';
  let vman = null, vmanLoading = false, vSrc = null, vrec = new Set(); // vrec: lines a person recorded (play at their own pitch)
  const vbuf = new Map();
  function voiceKey(str) { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); }
  S.voiceKey = voiceKey;
  S.isRecordedVoice = (bn) => vrec.has(voiceKey(bn));
  function loadManifest() {
    if (vman || vmanLoading || !root.fetch) return;
    vmanLoading = true;
    root.fetch(VOICE_DIR + 'manifest.json').then(r => r.ok ? r.json() : {}).then(m => { vman = m || {}; }).catch(() => { vman = {}; });
    root.fetch(VOICE_DIR + 'recorded.json').then(r => r.ok ? r.json() : []).then(a => { vrec = new Set(Array.isArray(a) ? a : []); }).catch(() => {});
  }
  function playVoice(l, who) {
    loadManifest();
    if (!vman || !ctx) return false;
    const k = voiceKey(l.bn);
    if (!vman[k]) return false;
    const go = (buf) => safe('voice', () => {
      if (cur !== l) return; // the line already ended
      if (vSrc) { try { vSrc.stop(); } catch (_) { /* done */ } }
      const src = ctx.createBufferSource(); src.buffer = buf;
      src.playbackRate.value = vrec.has(k) ? 1 : Math.max(0.8, Math.min(1.25, who.pitch || 1)); // computer voice: speakers sound different; a real recording keeps its own voice
      const g = ctx.createGain(); g.gain.value = 1.6 * (S.voiceVolume == null ? 1 : S.voiceVolume);
      let tail = g;
      if (l.pos && ctx.createPanner) {
        const pn = ctx.createPanner(); pn.panningModel = 'HRTF'; pn.distanceModel = 'inverse'; pn.refDistance = 2.5; pn.rolloffFactor = 1.1; pn.maxDistance = 120;
        if (pn.positionX) { pn.positionX.value = l.pos.x; pn.positionY.value = l.pos.y; pn.positionZ.value = l.pos.z; } else pn.setPosition(l.pos.x, l.pos.y, l.pos.z);
        g.connect(pn); tail = pn;
      }
      src.connect(g); tail.connect(ctx.destination);
      src.start(); vSrc = src;
      curT = Math.max(curT, buf.duration / src.playbackRate.value + 0.6); // keep the subtitle up while speaking
    });
    const b = vbuf.get(k);
    if (b) { go(b); return true; }
    root.fetch(VOICE_DIR + k + '.mp3').then(r => r.arrayBuffer()).then(a => ctx.decodeAudioData(a)).then(buf => { vbuf.set(k, buf); go(buf); }).catch(() => {});
    return true;
  }
  // the listener follows the camera so voices come from the right side
  function updateListener(G) {
    if (!ctx || !G || !G.camera) return;
    const L = ctx.listener, c = G.camera, p = c.position, f = new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion), u = new THREE.Vector3(0, 1, 0).applyQuaternion(c.quaternion);
    if (L.positionX) { L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z; L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z; L.upX.value = u.x; L.upY.value = u.y; L.upZ.value = u.z; }
    else if (L.setPosition) { L.setPosition(p.x, p.y, p.z); L.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z); }
  }
  function hideLine() {
    if (vSrc) { try { vSrc.stop(); } catch (_) { /* done */ } vSrc = null; }
    cur = null;
    const el = subEl(); if (el) el.classList.remove('on');
    if (AU && ctx) AU.radioDuck.gain.setTargetAtTime(1, ctx.currentTime, 0.4);
  }
  function talkTick(dt, G) {
    loadManifest(); updateListener(G);
    if (cur) { curT -= dt; if (curT <= 0) hideLine(); }
    if (!cur && Q.length) showLine(Q.shift());
    startT += dt; checkT -= dt;
    if (checkT > 0 || startT < 3) return;
    checkT = 0.5;
    const v = G.driving, at = v ? v.pos : G.player && G.player.pos;
    if (!at || (v && Math.abs(v.speed || 0) > 8)) return; // nobody chats with a speeding car
    const zones = I.zones || [];
    for (let i = 0; i < zones.length; i++) { // first visit near a zone: its local says something
      const z = zones[i]; if (heard.has(i)) continue;
      const ids = talkFor(z); if (!ids) continue;
      const reach = z.kind === z.island ? Math.min(z.r * 0.5, 140) : z.r + 6;
      if (Math.hypot(z.x - at.x, z.z - at.z) > reach) continue;
      heard.add(i);
      const id = ids.find(k => !said.has(k)) || ids[rnd(ids.length)];
      said.add(id); S.say(id);
      return;
    }
    chatT -= 0.5; // now and then, street talk where people are
    if (chatT <= 0) {
      chatT = 75 + Math.random() * 75;
      if (!v && Math.max(weights.city, weights.village, weights.port, weights.beach) > 0.5 && !Q.length && !cur) S.say(CHATTER[rnd(CHATTER.length)]);
    }
  }

  // ---------- lifecycle ----------
  let wasPaused = false;
  function setMix(on) { if (AU && ctx) AU.mix.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.25); }
  function start() {
    active = true; lastVeh = null; heard = new Set(); startT = 0; checkT = 0; chatT = 60 + Math.random() * 40; Q.length = 0; placeT = 0; wasPaused = false;
    if (root.setInterval && !watch) watch = root.setInterval(() => { // frame ticks stop while paused, so the fade is driven from here
      const G = VG.Game, p = !G || !G.running || !!G.paused;
      if (p === wasPaused) return;
      wasPaused = p; setMix(!p);
      if (p && root.speechSynthesis) safe('tts', () => root.speechSynthesis.cancel());
    }, 250);
  }
  function stop() {
    active = false;
    if (watch && root.clearInterval) root.clearInterval(watch);
    watch = 0; wasPaused = false;
    radioOff(); if (R.idx < 0) R.idx = 0;
    Q.length = 0; if (cur) hideLine();
    if (root.speechSynthesis) safe('tts', () => root.speechSynthesis.cancel());
    if (built && ctx) { // fade, then stop every persistent node and drop the graph
      const t = ctx.currentTime, a = AU;
      a.mix.gain.cancelScheduledValues(t); a.mix.gain.setValueAtTime(a.mix.gain.value, t); a.mix.gain.linearRampToValueAtTime(0, t + 0.4);
      root.setTimeout(() => { for (const n of a.layerNodes) { try { n.stop(); } catch (_) { /* stopped */ } } try { a.mix.disconnect(); } catch (_) { /* gone */ } }, 500);
    }
    built = false; AU = null; lastVeh = null;
  }
  function tick(dt, real, G) {
    if (!active || !I.active || G.mode !== 'islands') return;
    if (!build()) { talkTick(real, G); return; } // no audio yet (no click so far): subtitles still work
    vehicleChanged(G.driving || null); // also catches a vehicle destroyed under the player
    if (R.on && G.input && G.input.pressed && G.input.pressed[KEY]) { G.input.pressed[KEY] = false; S.radio.next(); }
    if (R.on && !R.comp && R.idx >= 0) startStation(R.idx); // turned on before audio existed
    schedule();
    placeT -= real;
    if (placeT <= 0) { placeT = 1; safe('place', () => placeTick(G)); }
    talkTick(real, G);
  }
  I.hooks.push({ name: 'sound', start, stop, tick });

  S._debug = () => ({
    built, active, sources: live, state: ctx ? ctx.state : 'none', mix: AU ? Math.round(AU.mix.gain.value * 100) / 100 : 0,
    radio: { on: R.on, idx: R.idx, bars: R.bars, station: R.on && R.idx >= 0 ? STATIONS[R.idx].id : null, text: I.panel ? I.panel.radio : '' },
    weights: Object.assign({}, weights), line: cur ? cur.bn : null, queued: Q.length, said: Array.from(said), talkT: Math.round(startT * 10) / 10, tts: ttsVoice ? ttsVoice.lang : null, ksCache: AU ? AU.ks.size : 0,
  });
})(typeof window !== 'undefined' ? window : globalThis);
