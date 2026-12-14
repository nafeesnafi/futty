// Bangla shop signboards drawn on a canvas: flex-print look (bright background, big Bangla name, small English or
// phone line, a logo disc, wear and grime). Font: Noto Sans Bengali (SIL OFL 1.1, assets/fonts/OFL.txt).
//
//   VG.Signs.texture({bn, en, bg, fg, style, w, h, seed}) -> THREE.CanvasTexture  (redrawn once the font arrives)
//     style: 'flex' (default), 'lit' (backlit, use as emissiveMap too), 'painted' (hand-painted tin), 'faded'
//   VG.Signs.names  -> [{bn, en, kind, phone}]   invented shop names (no real brands)
//   VG.Signs.random(seed) -> one name entry with a palette {bg, fg}
//   VG.Signs.ready  -> Promise resolved when the Bengali font is usable (or failed)
(function () {
  const VG = (window.VG = window.VG || {});
  if (typeof THREE === 'undefined') return;

  let BASE = '';
  try { const src = document.currentScript && document.currentScript.src; if (src) BASE = new URL('../', src).href; } catch (e) { /* */ }

  const FAMILY = '"Noto Sans Bengali", "Noto Sans Bengali UI", "Vrinda", "Shonar Bangla", "Kohinoor Bangla", "Lohit Bengali", sans-serif';
  const LATIN = '"Arial Narrow", "Roboto Condensed", Arial, sans-serif';

  const ready = (function () {
    if (typeof FontFace === 'undefined' || !document.fonts) return Promise.resolve(false);
    const faces = [['400', 'noto-sans-bengali-bengali-400-normal.woff2'], ['700', 'noto-sans-bengali-bengali-700-normal.woff2']].map(([w, f]) => {
      const ff = new FontFace('Noto Sans Bengali', 'url(' + BASE + 'assets/fonts/' + f + ')', { weight: w, unicodeRange: 'U+0951-0952, U+0964-0965, U+0980-09FE, U+1CD0, U+1CD2, U+1CD5-1CD6, U+1CD8, U+1CE1, U+1CEA, U+1CED, U+1CF2, U+1CF5-1CF7, U+200C-200D, U+20B9, U+25CC, U+A8F1' });
      return ff.load().then((x) => { document.fonts.add(x); return true; });
    });
    return Promise.all(faces).then(() => true).catch((e) => { console.warn('[signs] Bengali font failed, using system fonts', e); return false; });
  })();

  // Deterministic randomness per sign.
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  const PALETTES = [
    ['#d81e1e', '#ffffff'], ['#0a6e3c', '#ffffff'], ['#0b4fa8', '#ffe600'], ['#ffd400', '#b00000'], ['#ffffff', '#c8102e'],
    ['#123f8c', '#ffffff'], ['#e8650d', '#ffffff'], ['#00875a', '#fff36b'], ['#7a1fa2', '#ffffff'], ['#f4f0e6', '#0a4a9c'],
    ['#b3001b', '#ffef5a'], ['#1d1d1d', '#ffcc00'],
  ];

  function fitFont(ctx, text, weight, family, maxW, maxH) {
    let size = maxH;
    ctx.font = weight + ' ' + size + 'px ' + family;
    const w = ctx.measureText(text).width;
    if (w > maxW) size = Math.max(10, Math.floor(size * maxW / w));
    ctx.font = weight + ' ' + size + 'px ' + family;
    return size;
  }

  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const f = (c) => Math.max(0, Math.min(255, Math.round(c * k)));
    return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')';
  }

  function draw(canvas, o) {
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const R = rng(o.seed != null ? o.seed : hash((o.bn || '') + (o.en || '')));
    const style = o.style || 'flex';
    const pal = PALETTES[Math.floor(R() * PALETTES.length)];
    const bg = o.bg || pal[0], fg = o.fg || pal[1];
    const lit = style === 'lit';

    // background: flex print with soft vertical gradient (backlit = bright centre)
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, shade(bg, lit ? 1.15 : 1.05)); g.addColorStop(0.55, bg); g.addColorStop(1, shade(bg, lit ? 0.95 : 0.82));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (lit) { const rg = ctx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W * 0.6); rg.addColorStop(0, 'rgba(255,255,255,0.22)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H); }

    // print decoration: a contrasting band at the bottom for the second line, thin border
    const bandH = Math.round(H * 0.27);
    ctx.fillStyle = shade(fg, 0.98); ctx.globalAlpha = 0.95; ctx.fillRect(0, H - bandH, W, bandH); ctx.globalAlpha = 1;
    ctx.fillStyle = bg; ctx.fillRect(0, H - bandH, W, Math.max(2, H * 0.015));
    ctx.strokeStyle = shade(fg, 0.9); ctx.lineWidth = Math.max(3, H * 0.02); ctx.strokeRect(ctx.lineWidth, ctx.lineWidth, W - 2 * ctx.lineWidth, H - 2 * ctx.lineWidth);

    // logo disc on the left
    const disc = Math.round((H - bandH) * 0.72);
    const dx = Math.round(H * 0.08) + disc / 2, dy = (H - bandH) / 2;
    ctx.beginPath(); ctx.arc(dx, dy, disc / 2, 0, Math.PI * 2); ctx.fillStyle = fg; ctx.fill();
    ctx.beginPath(); ctx.arc(dx, dy, disc / 2 - Math.max(3, disc * 0.06), 0, Math.PI * 2); ctx.fillStyle = bg; ctx.fill();
    const kindGlyph = { pharmacy: '+', tea: 'চা', hardware: 'হা', mobile: '☎', tailor: 'দ', sweets: 'মি', rice: 'চা', electronics: 'ই', hotel: 'হো' }[o.kind] || (o.bn || 'অ').trim().charAt(0);
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    fitFont(ctx, kindGlyph, '700', FAMILY, disc * 0.62, disc * 0.6);
    ctx.fillText(kindGlyph, dx, dy + disc * 0.04);

    // Bangla name: big, bold, with a dark outline/shadow like vinyl print
    const tx0 = dx + disc / 2 + H * 0.06, tx1 = W - H * 0.08;
    const cx = (tx0 + tx1) / 2;
    const bnSize = fitFont(ctx, o.bn || '', '700', FAMILY, tx1 - tx0, (H - bandH) * 0.62);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = Math.max(2, bnSize * 0.08);
    ctx.strokeText(o.bn || '', cx + bnSize * 0.03, dy + bnSize * 0.05);
    ctx.fillStyle = fg; ctx.fillText(o.bn || '', cx, dy + bnSize * 0.02);

    // second line: English name / phone, in the band
    const line2 = o.en || '';
    if (line2) {
      const isBn = /[ঀ-৿]/.test(line2);
      fitFont(ctx, line2, '700', isBn ? FAMILY : LATIN, W * 0.9, bandH * 0.62);
      ctx.fillStyle = bg; ctx.fillText(line2, W / 2, H - bandH / 2 + 1);
    }

    // wear: grime gradient, speckles, streaks, scratches, faded corners
    const wear = style === 'faded' ? 1.6 : style === 'painted' ? 1.2 : lit ? 0.35 : 0.8;
    const dirt = ctx.createLinearGradient(0, 0, 0, H);
    dirt.addColorStop(0, 'rgba(40,30,20,' + (0.18 * wear) + ')'); dirt.addColorStop(0.3, 'rgba(40,30,20,0)');
    dirt.addColorStop(0.75, 'rgba(40,30,20,0)'); dirt.addColorStop(1, 'rgba(40,30,20,' + (0.3 * wear) + ')');
    ctx.fillStyle = dirt; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 14 * wear; i++) { // rain streaks from the top edge
      const x = R() * W, len = H * (0.2 + R() * 0.7), w = 2 + R() * 6;
      const sg = ctx.createLinearGradient(0, 0, 0, len); sg.addColorStop(0, 'rgba(50,38,25,' + (0.25 * wear) + ')'); sg.addColorStop(1, 'rgba(50,38,25,0)');
      ctx.fillStyle = sg; ctx.fillRect(x, 0, w, len);
    }
    for (let i = 0; i < 900 * wear; i++) { // specks
      const a = R() * 0.25 * wear;
      ctx.fillStyle = R() < 0.6 ? 'rgba(30,25,20,' + a + ')' : 'rgba(255,255,255,' + a * 0.6 + ')';
      ctx.fillRect(R() * W, R() * H, 1 + R() * 2.5, 1 + R() * 2.5);
    }
    ctx.strokeStyle = 'rgba(255,255,255,' + 0.18 * wear + ')'; ctx.lineWidth = 1;
    for (let i = 0; i < 10 * wear; i++) { const x = R() * W, y = R() * H; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (R() - 0.5) * 120, y + (R() - 0.5) * 30); ctx.stroke(); }
    if (style === 'faded' || style === 'painted') { // sun-bleached wash
      ctx.fillStyle = 'rgba(235,225,200,' + (style === 'faded' ? 0.22 : 0.08) + ')'; ctx.fillRect(0, 0, W, H);
    }
    // creased flex corners / torn edge
    if (R() < 0.5 * wear) {
      ctx.fillStyle = 'rgba(20,18,15,0.55)';
      const cxr = R() < 0.5 ? 0 : W; ctx.beginPath(); ctx.moveTo(cxr, 0); ctx.lineTo(cxr + (cxr ? -1 : 1) * H * 0.18, 0); ctx.lineTo(cxr, H * 0.14); ctx.fill();
    }
  }

  const live = [];
  function texture(o) {
    o = o || {};
    const canvas = document.createElement('canvas');
    canvas.width = o.w || 1024; canvas.height = o.h || 256;
    try { draw(canvas, o); } catch (e) { console.warn('[signs] draw failed', e); }
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.userData.sign = o;
    live.push(t);
    return t;
  }
  ready.then(() => { for (const t of live) { try { draw(t.image, t.userData.sign); t.needsUpdate = true; } catch (e) { /* */ } } });

  const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
  function phone(i, bn) {
    const R = rng(i * 7919 + 13);
    const pre = ['017', '018', '019', '015', '016', '013'][Math.floor(R() * 6)];
    let s = pre; while (s.length < 11) s += Math.floor(R() * 10);
    s = s.slice(0, 5) + '-' + s.slice(5);
    return bn ? s.replace(/\d/g, (d) => BN_DIGITS[+d]) : s;
  }

  // Invented, plausible Chattogram shop names (Bangla, transliteration, kind).
  const RAW = [
    ['নিউ মদিনা ফার্মেসী', 'New Madina Pharmacy', 'pharmacy'],
    ['সেবা ফার্মেসী', 'Seba Pharmacy', 'pharmacy'],
    ['মায়ের দোয়া মেডিকেল হল', 'Mayer Doa Medical Hall', 'pharmacy'],
    ['হালিশহর ঔষধালয়', 'Halishahar Oushodhaloy', 'pharmacy'],
    ['রহমানিয়া টি স্টল', 'Rahmania Tea Stall', 'tea'],
    ['বন্ধু চা ঘর', 'Bondhu Cha Ghor', 'tea'],
    ['মামা হোটেল', 'Mama Hotel', 'tea'],
    ['আল-আমিন হার্ডওয়্যার', 'Al-Amin Hardware', 'hardware'],
    ['কর্ণফুলী হার্ডওয়্যার এন্ড স্যানিটারি', 'Karnaphuli Hardware & Sanitary', 'hardware'],
    ['পোর্ট সিটি স্টিল', 'Port City Steel', 'hardware'],
    ['বিসমিল্লাহ মোবাইল সেন্টার', 'Bismillah Mobile Centre', 'mobile'],
    ['মোবাইল রিচার্জ পয়েন্ট', 'Mobile Recharge Point', 'mobile'],
    ['স্মার্ট টেলিকম', 'Smart Telecom', 'mobile'],
    ['সাথী টেলিকম', 'Sathi Telecom', 'mobile'],
    ['নিউ ফ্যাশন টেইলার্স', 'New Fashion Tailors', 'tailor'],
    ['রুপালী টেইলার্স', 'Rupali Tailors', 'tailor'],
    ['দ্বীন দুনিয়া ক্লথ স্টোর', 'Deen Duniya Cloth Store', 'tailor'],
    ['চাটগাঁ মিষ্টি ঘর', 'Chatga Mishti Ghor', 'sweets'],
    ['মধুবন মিষ্টান্ন ভান্ডার', 'Modhuban Mishtanno Bhandar', 'sweets'],
    ['ভাই ভাই রাইস স্টোর', 'Bhai Bhai Rice Store', 'rice'],
    ['মেসার্স হক রাইস এজেন্সি', 'M/S Haque Rice Agency', 'rice'],
    ['মা জেনারেল স্টোর', 'Maa General Store', 'rice'],
    ['সাগরিকা জেনারেল স্টোর', 'Sagorika General Store', 'rice'],
    ['নয়ন ভ্যারাইটিজ স্টোর', 'Nayan Varieties Store', 'rice'],
    ['আলো ইলেকট্রনিক্স', 'Alo Electronics', 'electronics'],
    ['সততা ইলেকট্রিক হাউজ', 'Shototha Electric House', 'electronics'],
    ['চট্টলা ফটোকপি এন্ড কম্পিউটার', 'Chattala Photocopy & Computer', 'electronics'],
    ['হোটেল সী ভিউ এন্ড রেস্টুরেন্ট', 'Hotel Sea View & Restaurant', 'hotel'],
    ['হোটেল জামান এন্ড রেস্টুরেন্ট', 'Hotel Zaman & Restaurant', 'hotel'],
    ['চাটগাঁইয়া মেজবানি হোটেল', 'Chatgaiya Mezbani Hotel', 'hotel'],
    ['দিলখুশ বিরিয়ানি হাউস', 'Dilkhush Biriyani House', 'hotel'],
    ['পতেঙ্গা ফাস্ট ফুড', 'Patenga Fast Food', 'hotel'],
    ['গাউসিয়া ভাত ঘর', 'Gausia Bhat Ghor', 'hotel'],
    ['ঠান্ডা ঘর কোল্ড ড্রিংকস', 'Thanda Ghor Cold Drinks', 'tea'],
    ['শাহ আমানত ট্রেডার্স', 'Shah Amanat Traders', 'hardware'],
    ['নোঙর শিপিং এন্ড লজিস্টিকস', 'Nongor Shipping & Logistics', 'office'],
    ['রহিম এলপি গ্যাস ঘর', 'Rahim LP Gas Ghor', 'hardware'],
    ['জননী অটো পার্টস', 'Jononi Auto Parts', 'hardware'],
    ['রাজ্জাক মটরস', 'Razzak Motors', 'hardware'],
    ['আনোয়ারা ফার্নিচার', 'Anowara Furniture', 'hardware'],
    ['বাংলা ফিশিং নেট হাউস', 'Bangla Fishing Net House', 'hardware'],
    ['নূর লাইব্রেরি', 'Noor Library', 'office'],
    ['প্রিন্স সেলুন', 'Prince Salon', 'tailor'],
    ['ঝুমুর বিউটি পার্লার', 'Jhumur Beauty Parlour', 'tailor'],
    ['আমানত ক্লিনিক এন্ড ডায়াগনস্টিক', 'Amanat Clinic & Diagnostic', 'pharmacy'],
    ['স্বর্ণালী জুয়েলার্স', 'Swarnali Jewellers', 'electronics'],
  ];
  const names = RAW.map((r, i) => ({ bn: r[0], en: r[1], kind: r[2], phone: phone(i, false), phoneBn: 'মোবাইল: ' + phone(i, true) }));

  function random(seed) {
    const R = rng(seed == null ? (Math.random() * 1e9) | 0 : seed);
    const n = names[Math.floor(R() * names.length)];
    const p = PALETTES[Math.floor(R() * PALETTES.length)];
    return { bn: n.bn, en: R() < 0.6 ? n.en : n.phoneBn, kind: n.kind, bg: p[0], fg: p[1], seed: (R() * 1e9) | 0 };
  }

  VG.Signs = { texture, names, random, ready, palettes: PALETTES };
})();
