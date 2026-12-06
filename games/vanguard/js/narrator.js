// Narrator: reads every written line of the story aloud (title cards and subtitles).
// Uses the browser's built-in speech voices, so it needs no files or servers. Choose a deep man's
// voice or a sweet woman's voice, or turn the narrator off. The choice is saved in the browser.
(function () {
  const VG = window.VG;
  const KEY = 'fsg.vanguard.narrator';
  const MALE = /david|mark|daniel|george|alex|fred|guy|james|ryan|liam|thomas|male/i;
  const FEMALE = /samantha|victoria|karen|zira|susan|hazel|aria|jenny|female|woman|serena|moira/i;

  const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } })();
  const N = VG.Narrator = {
    on: saved.on !== false,
    voice: saved.voice === 'woman' ? 'woman' : 'man', // 'man' (deep) or 'woman' (sweet)
    picked: null,
  };
  // profiles: pitch and rate shape the voice on top of the chosen system voice
  const PROFILE = {
    man: { pitch: 0.72, rate: 0.9, volume: 0.95, match: MALE },
    woman: { pitch: 1.12, rate: 0.94, volume: 0.95, match: FEMALE },
  };

  function save() { try { localStorage.setItem(KEY, JSON.stringify({ on: N.on, voice: N.voice })); } catch (_) { /* private mode */ } }

  function pickVoice() {
    if (!window.speechSynthesis) return null;
    const all = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
    const want = PROFILE[N.voice].match;
    return all.find(v => want.test(v.name)) || all.find(v => /en-(GB|US)/i.test(v.lang)) || all[0] || null;
  }
  function refresh() { N.picked = pickVoice(); }
  if (window.speechSynthesis) { refresh(); speechSynthesis.addEventListener('voiceschanged', refresh); }

  // Speak one piece of written text. Lines are queued in order by the browser.
  N.speak = function (text) {
    if (!N.on || !text || !window.speechSynthesis) return;
    try {
      const p = PROFILE[N.voice];
      const u = new SpeechSynthesisUtterance(String(text).replace(/\s+/g, ' ').trim());
      if (!N.picked) refresh();
      if (N.picked) u.voice = N.picked;
      u.pitch = p.pitch; u.rate = p.rate; u.volume = p.volume;
      speechSynthesis.speak(u);
    } catch (_) { /* speech is optional */ }
  };
  N.stop = function () { if (window.speechSynthesis) speechSynthesis.cancel(); };

  N.setOn = function (on) { N.on = !!on; if (!N.on) N.stop(); save(); };
  N.setVoice = function (v) { N.voice = v === 'woman' ? 'woman' : 'man'; refresh(); N.stop(); save(); };

  // Hook the story's text: title cards read their lines, subtitles read each line as it appears.
  function hook() {
    const S = VG.Story;
    if (!S || S._narrated) return false;
    S._narrated = true;
    const card = S.card;
    S.card = async function (lines, hold) {
      for (const l of lines || []) N.speak(l[1]);
      return card.apply(this, arguments);
    };
    const say = S.say;
    S.say = function (lines) {
      for (const l of lines || []) N.speak(l.text);
      return say.apply(this, arguments);
    };
    return true;
  }
  // The story layer is defined after this file in some builds, so retry until it exists.
  if (!hook()) { const t = setInterval(() => { if (hook()) clearInterval(t); }, 200); }

  // Keys: M toggles the narrator on or off; Shift+M switches between the man and the woman.
  document.addEventListener('keydown', function (e) {
    if (e.target && /input|select|textarea/i.test(e.target.tagName)) return;
    if (e.code !== 'KeyM') return;
    if (e.shiftKey) N.setVoice(N.voice === 'man' ? 'woman' : 'man');
    else N.setOn(!N.on);
  });
})();
