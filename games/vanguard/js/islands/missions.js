// Islands gameplay (task 10): missions, XP and levels, unlocks and exploration collectibles. Every character,
// place and plot here is invented for the Nil Sagar islands (light tone, Bangla + English).
//
// Pure part (also runs in node, see test/islands-missions.test.js):
//   VG.Islands.Missions.MAX_LEVEL, xpToNext(level), xpForLevel(level), levelFor(xp) -> {level, into, need, frac, max}
//   UNLOCKS {level: [{id, en, bn}]}, newProgress(), addXP(prog, n) -> {from, to, unlocks, money}, saveData(prog), loadData(obj)
//   MISSIONS [{id, title, bn, giver: {en, bn, at}, level, needs, steps: [...], xp, money, intro, outro}]
//   rewardFor(mission, timesDone) -> {xp, money}
//   newRun(mission), runTick(run, mission, ctx, dt) -> '' | 'step' | 'cp' | 'done' | 'fail:<why>', retry(run), target(run, m)
//     ctx = {x, y, z, alive, grounded, veh: null | {cls, kind, speed, onGround, phase}, trouble, used: {}, count(what, x, z, r)}
//   placeCollectibles(buildings?) -> 50 badges [{i, x, y, z, island, roof}], awardCollectible(prog, i) -> reward
//   clearOf(x, z, buildings) -> [x, z] nudged out of building footprints; facing(yaw, px, pz, tx, tz) -> angle (rad)
// Runtime (browser, Islands hook 'missions'):
//   givers (3D figure, floating marker, name tag, map / radar icon) accepted with the shared use prompt,
//   objective marker (beam or ring), GPS waypoint (VG.Islands.Map), timers, fail and retry at the giver,
//   rewards (XP, and taka through VG.Islands.Econ when the economy is loaded), level-up banner and unlocks,
//   50 lost Shapla badges (one instanced draw call), HUD top-right (objective line, XP bar, badge count).
//   VG.Islands.Missions.addXP(n, reason) for other modules (economy activities), .state() for tests / screenshots.
//   Saved to localStorage 'fsg.vanguard.islands.progress'.
//   Dialogue lines are new; all of them need a native Chittagonian speaker's review.
(function (root) {
  const VG = root.VG = root.VG || {};
  const I = VG.Islands = VG.Islands || {};
  const M = I.Missions = I.Missions || {};
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const hyp = Math.hypot;
  const SAVE = 'fsg.vanguard.islands.progress';
  M.SAVE = SAVE;

  // =====================================================================================================
  // progression: XP, levels 1-20, unlocks
  // =====================================================================================================
  const MAX_LEVEL = 20;
  // XP from one level to the next: gentle at first, steeper later (level 1 -> 2: 100 XP, 19 -> 20: about 2700)
  function xpToNext(level) {
    if (level >= MAX_LEVEL) return Infinity;
    const k = Math.max(0, level - 1);
    return Math.round(100 + 40 * k + 6 * k * k);
  }
  const LEVEL_XP = [0, 0];
  for (let L = 2; L <= MAX_LEVEL; L++) LEVEL_XP[L] = LEVEL_XP[L - 1] + xpToNext(L - 1);
  const xpForLevel = (L) => LEVEL_XP[clamp(Math.floor(L) || 1, 1, MAX_LEVEL)];
  function levelFor(xp) {
    xp = Math.max(0, +xp || 0);
    let L = 1;
    while (L < MAX_LEVEL && xp >= LEVEL_XP[L + 1]) L++;
    if (L >= MAX_LEVEL) return { level: MAX_LEVEL, into: xp - LEVEL_XP[MAX_LEVEL], need: 0, frac: 1, max: true };
    const need = xpToNext(L), into = xp - LEVEL_XP[L];
    return { level: L, into, need, frac: into / need, max: false };
  }
  // ids are passed to VG.Islands.Econ.unlock (when the economy exists); the economy decides what each one opens
  const UNLOCKS = {
    2: [{ id: 'paint-shapla', en: 'Shapla green paint at the garage', bn: 'গ্যারেজে শাপলা সবুজ রং' }],
    3: [{ id: 'boat-license', en: 'Speedboat licence', bn: 'স্পিডবোট লাইসেন্স' }],
    4: [{ id: 'cng-deluxe', en: 'Deluxe CNG at the garage', bn: 'ডিলাক্স সিএনজি' }],
    5: [{ id: 'heli-license', en: 'Helicopter licence', bn: 'হেলিকপ্টার লাইসেন্স' }],
    6: [{ id: 'armory-discount', en: '10% off at the armory', bn: 'অস্ত্রাগারে ১০% ছাড়' }],
    7: [{ id: 'plane-license', en: 'Pilot licence', bn: 'পাইলট লাইসেন্স' }],
    8: [{ id: 'safehouse-beach', en: 'Char hut safehouse', bn: 'চরের কুটির নিরাপদ ঘর' }],
    10: [{ id: 'rocket-pass', en: 'AERD launch pass', bn: 'এআরডি উৎক্ষেপণ পাস' }],
    12: [{ id: 'jeep-army', en: 'Army jeep at the garage', bn: 'গ্যারেজে আর্মি জিপ' }],
    14: [{ id: 'property-discount', en: '15% off property', bn: 'সম্পত্তিতে ১৫% ছাড়' }],
    16: [{ id: 'heli-gold', en: 'Gold Chil helicopter', bn: 'সোনালি চিল হেলিকপ্টার' }],
    18: [{ id: 'trawler-own', en: 'Your own fishing trawler', bn: 'নিজের মাছ ধরার ট্রলার' }],
    20: [{ id: 'title-legend', en: 'Title: Legend of Nil Sagar', bn: 'উপাধি: নীল সাগরের কিংবদন্তি' }],
  };
  const levelMoney = (L) => 250 * L; // taka bonus on reaching level L
  function newProgress() { return { v: 1, xp: 0, done: {}, best: {}, found: [], unlocked: [] }; }
  function addXP(prog, n) {
    const from = levelFor(prog.xp).level;
    prog.xp = Math.max(0, Math.round(prog.xp + Math.max(0, +n || 0)));
    const to = levelFor(prog.xp).level, unlocks = [];
    let money = 0;
    for (let L = from + 1; L <= to; L++) {
      money += levelMoney(L);
      for (const u of UNLOCKS[L] || []) if (prog.unlocked.indexOf(u.id) < 0) { prog.unlocked.push(u.id); unlocks.push(Object.assign({ level: L }, u)); }
    }
    return { from, to, unlocks, money };
  }
  function saveData(prog) {
    return { v: 1, xp: prog.xp, done: Object.assign({}, prog.done), best: Object.assign({}, prog.best), found: prog.found.slice().sort((a, b) => a - b), unlocked: prog.unlocked.slice() };
  }
  function loadData(o) {
    const p = newProgress();
    if (!o || typeof o !== 'object') return p;
    if (isFinite(o.xp) && o.xp >= 0) p.xp = Math.min(Math.round(o.xp), xpForLevel(MAX_LEVEL) + 1e6);
    if (o.done && typeof o.done === 'object') for (const k in o.done) if (isFinite(o.done[k]) && o.done[k] > 0) p.done[k] = Math.floor(o.done[k]);
    if (o.best && typeof o.best === 'object') for (const k in o.best) if (isFinite(o.best[k]) && o.best[k] > 0) p.best[k] = +o.best[k];
    if (Array.isArray(o.found)) p.found = [...new Set(o.found.filter(i => Number.isInteger(i) && i >= 0 && i < 1000))].sort((a, b) => a - b);
    if (Array.isArray(o.unlocked)) p.unlocked = o.unlocked.filter(s => typeof s === 'string').slice(0, 100);
    return p;
  }

  // =====================================================================================================
  // geometry helpers (pure)
  // =====================================================================================================
  const zone = (il, kind) => I.zones.find(z => z.island === il && z.kind === kind);
  const onLand = (x, z) => I.heightAt(x, z) > 0.4;
  function snapToRoad(x, z, island, side) { // a sidewalk point beside the nearest road vertex on the island
    let best = null, bd = 1e9, road = null, bi = 0;
    for (const r of I.roads) {
      if (island && r.island !== island) continue;
      for (let i = 0; i < r.pts.length; i++) { const p = r.pts[i], d = hyp(p[0] - x, p[1] - z); if (d < bd) { bd = d; best = p; road = r; bi = i; } }
    }
    if (!best || bd > 160) return [x, z];
    const a = road.pts[Math.max(0, bi - 1)], b = road.pts[Math.min(road.pts.length - 1, bi + 1)];
    let dx = b[0] - a[0], dz = b[1] - a[1]; const l = hyp(dx, dz) || 1; dx /= l; dz /= l;
    const off = (road.width / 2 + 2.2) * (side || 1);
    return [Math.round((best[0] - dz * off) * 10) / 10, Math.round((best[1] + dx * off) * 10) / 10];
  }
  function waterNear(x, z, out) { // open water near a point: the nearest sea along 32 directions, a little further out
    out = out || 22;
    let best = null;
    for (let a = 0; a < 32; a++) {
      const dx = Math.cos(a / 32 * Math.PI * 2), dz = Math.sin(a / 32 * Math.PI * 2);
      for (let d = 5; d < 700; d += 5) {
        if (I.heightAt(x + dx * d, z + dz * d) < -1.5) {
          const e = d + out, wx = x + dx * e, wz = z + dz * e;
          if ((!best || d < best[0]) && I.heightAt(wx, wz) < -2.5 && I.deckAt(wx, wz) === null) best = [d, wx, wz];
          break;
        }
      }
    }
    return best ? [Math.round(best[1]), Math.round(best[2])] : [x, z];
  }
  // angle between where the player looks (yaw: forward is -sin, -cos) and a target
  function facing(yaw, px, pz, tx, tz) {
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), dx = tx - px, dz = tz - pz, l = hyp(dx, dz) || 1;
    return Math.acos(clamp((fx * dx + fz * dz) / l, -1, 1));
  }
  // nudge a ground point out of building footprints (to the nearest side + 2.5 m); a few rounds for neighbours.
  // Walls and cranes have hollow footprints (a base's perimeter wall, a gantry): they do not count.
  const HOLLOW = { wall: 1, crane: 1 };
  const solidRect = (b) => b.rect && !HOLLOW[b.kind];
  function clearOf(x, z, buildings) {
    if (!buildings || !buildings.length) return [x, z];
    for (let round = 0; round < 6; round++) {
      let hit = null;
      for (const b of buildings) { const r = b.rect; if (solidRect(b) && x > r.x0 - 1 && x < r.x1 + 1 && z > r.z0 - 1 && z < r.z1 + 1) { hit = r; break; } }
      if (!hit) return [x, z];
      const opts = [[hit.x0 - 2.5, z], [hit.x1 + 2.5, z], [x, hit.z0 - 2.5], [x, hit.z1 + 2.5]]
        .map(p => [p, hyp(p[0] - x, p[1] - z) + (onLand(p[0], p[1]) ? 0 : 1e4)]).sort((a, b) => a[1] - b[1]);
      x = opts[0][0][0]; z = opts[0][0][1];
    }
    return [x, z];
  }
  M._geo = { snapToRoad, waterNear, onLand, zone, solidRect };

  // =====================================================================================================
  // missions (data). Step types:
  //   enter {by}                         get into a vehicle of a class (land, boat, heli, plane, air, rocket)
  //   goto {at:[x, z], r, y?, dy?, by?, slow?, keep?}   reach a place (by a vehicle class; slow: stopped, on the ground)
  //   cps {pts:[[x, z, y?]], r, dy?, by, keep?}          checkpoints in order (race, sky rings)
  //   use {at:[x, z], label, face?:[x, z]}  press the use key there (pick up, hand over, photograph facing a target)
  //   escape {stars}                     the trouble level is raised to `stars`; lose it (0 stars)
  //   hold {at, r, secs, stars?}         stay in the area for `secs` seconds (defend)
  //   destroy {what: dummies | props, at, r, n}   knock down / blow up n of them
  //   launch {}                          ride the Tara-1 to liftoff;  touchdown {} land on your feet, alive
  // Every step: en / bn text, time (s, fail when it runs out), keep (fail after 8 s out of the right vehicle).
  // =====================================================================================================
  const Z = {
    villageGhat: zone('village', 'garage'), village: zone('village', 'village'), hospital: zone('city', 'hospital'),
    airportHeli: zone('airport', 'helipad'), aerd: zone('airport', 'aerd'), beachHut: zone('beach', 'safehouse'),
    beach: zone('beach', 'beach'), armyArmory: zone('army', 'armory'), army: zone('army', 'army'), port: zone('port', 'port'),
    cityHeli: zone('city', 'helipad'),
  };
  const isl = I.byId;
  const at = (il, fx, fz) => [Math.round(isl[il].x + fx * isl[il].R), Math.round(isl[il].z + fz * isl[il].R)];
  const br = {}; for (const b of I.BRIDGES) br[b.id] = b;
  const fishMarket = snapToRoad(...at('port', 0.3, -0.38), 'port');
  const dutyFree = snapToRoad(...at('airport', 0.12, 0.14), 'airport');
  const hospitalKerb = snapToRoad(Z.hospital.x, Z.hospital.z, 'city');
  const ghatKerb = snapToRoad(Z.villageGhat.x, Z.villageGhat.z, 'village');
  // the downtown tower's rooftop helipad (VG.Buildings plan); the runtime re-reads it from VG.Buildings.helipads
  const ROOF_PAD = { x: 27.54, y: 75.7, z: -34.2, zone: Z.cityHeli.id };
  M.ROOF_PAD = ROOF_PAD;

  const MISSIONS = [
    {
      id: 'fish', title: 'Morning Catch', bn: 'সকালের মাছ', level: 1, needs: [], xp: 300, money: 600,
      giver: { en: 'Jamal Chacha', bn: 'জামাল চাচা', role: 'fisherman', at: snapToRoad(Z.villageGhat.x + 30, Z.villageGhat.z - 20, 'village'), color: 0x3a6ea5 },
      intro: { bn: 'ভাইপো, মাছ গরম থাকতে বন্দরে পৌঁছাই দাও, দেরি অইলে বেপারী রাগ করব!', en: 'Nephew, get the catch to the port while it is fresh, the trader gets cross if we are late!' },
      outro: { bn: 'শাবাশ! এই মাছ দিয়া আজ সবার পেট ভরব।', en: 'Well done! This catch feeds the whole lane tonight.' },
      steps: [
        { type: 'enter', by: 'boat', at: waterNear(Z.villageGhat.x, Z.villageGhat.z, 10), en: 'Take a boat at the village ghat', bn: 'গ্রামের ঘাট থেকে নৌকা নিন' },
        { type: 'goto', by: 'boat', keep: true, time: 330, r: 45, at: waterNear(fishMarket[0], fishMarket[1]), en: 'Sail to the Khulna fish market jetty', bn: 'খুলনা মাছ বাজারের জেটিতে যান' },
        { type: 'use', at: fishMarket, label: 'Hand over the fish · মাছ দিন', time: 150, en: 'Hand the catch to the trader', bn: 'বেপারীকে মাছ দিন' },
      ],
    },
    {
      id: 'medicine', title: 'Cold Chain', bn: 'ঠান্ডা ওষুধ', level: 1, needs: [], xp: 400, money: 900,
      giver: { en: 'Dr. Nasrin', bn: 'ডা. নাসরিন', role: 'doctor', at: hospitalKerb, color: 0xeef3f5 },
      intro: { bn: 'ভ্যাকসিনর ঠান্ডা বাক্স এয়ারপোর্টে পইড়া আছে। গাড়ি লও, তাড়াতাড়ি!', en: 'The vaccine cold box is sitting at the airport. Grab a car, quickly!' },
      outro: { bn: 'ঠিক সময়ে আইছ। বাক্স এখনো ঠান্ডা!', en: 'Right on time. The box is still cold!' },
      steps: [
        { type: 'goto', by: 'land', time: 260, r: 12, at: dutyFree, en: 'Drive to the Dhaka airport duty free', bn: 'ঢাকা বিমানবন্দরের ডিউটি ফ্রি-তে যান' },
        { type: 'use', at: dutyFree, label: 'Collect the cold box · ঠান্ডা বাক্স নিন', time: 90, en: 'Collect the cold box', bn: 'ঠান্ডা বাক্স নিন' },
        { type: 'goto', by: 'land', keep: true, time: 200, r: 14, at: hospitalKerb, en: 'Rush it back to the hospital', bn: 'হাসপাতালে ফিরে যান' },
      ],
    },
    {
      id: 'rally', title: 'Rickshaw Rally', bn: 'রিকশা র‍্যালি', level: 1, needs: [], xp: 350, money: 700,
      giver: { en: 'Mintu', bn: 'মিন্টু', role: 'rickshaw puller', at: snapToRoad(...at('city', 0.36, 0.3), 'city'), color: 0xd8a23a },
      intro: { bn: 'আঁর রিকশা বেশি জোরে চলে না, তুমি যেকোনো গাড়ি লইয়া শহর চক্কর দাও দেখি!', en: 'My rickshaw is too slow, so take anything with wheels and do a lap of the city!' },
      outro: { bn: 'বাপরে! তুমি তো বাতাসের লাখান চালাও।', en: 'Wow! You drive like the wind.' },
      steps: [
        { type: 'enter', by: 'land', en: 'Get a car, CNG or anything on wheels', bn: 'গাড়ি, সিএনজি বা যেকোনো যান নিন' },
        { type: 'cps', by: 'land', keep: true, time: 190, r: 16, en: 'Race through the checkpoints', bn: 'চেকপয়েন্ট পার হন',
          pts: [[250, 250], [250, 0], [125, -250], [-125, -250], [-250, -125], [-250, 125], [-125, 375], [125, 375], [250, 250]] },
      ],
    },
    {
      id: 'horn', title: 'Too Much Horn', bn: 'বেশি হর্ন', level: 2, needs: ['life'], xp: 350, money: 800,
      giver: { en: 'Kalu Mama', bn: 'কালু মামা', role: 'tea seller', at: snapToRoad(Z.beachHut.x, Z.beachHut.z, 'beach'), color: 0x8c4a7a },
      intro: { bn: 'পুলিশ ভাবে সৈকতের সবচেয়ে জোরে হর্ন তুমি বাজাইছ! একটু লুকাই থাক।', en: 'The patrol thinks you blew the loudest horn on the beach! Lie low for a bit.' },
      outro: { bn: 'হাহা, পুলিশ এখন অন্য হর্ন খুঁজতেছে।', en: 'Ha, the patrol is chasing some other horn now.' },
      steps: [{ type: 'escape', stars: 2, time: 240, en: 'Lose the patrol (no stars)', bn: 'পুলিশকে ফাঁকি দিন (তারা শূন্য)' }],
    },
    {
      id: 'range', title: 'Range Day', bn: 'রেঞ্জ ডে', level: 2, needs: ['phys'], xp: 300, money: 500,
      giver: { en: 'Havildar Rokon', bn: 'হাবিলদার রকন', role: 'instructor', at: snapToRoad(Z.armyArmory.x, Z.armyArmory.z, 'army'), color: 0x55613a },
      intro: { bn: 'নিশানা দেখাও! নব্বই সেকেন্ডে ছয়টা টার্গেট ফেলবা।', en: 'Show me your aim! Six targets down in ninety seconds.' },
      outro: { bn: 'চলবে। আরেকটু প্র্যাকটিস করলে ওস্তাদ।', en: 'Not bad. A little more practice and you are a master.' },
      steps: [
        { type: 'goto', r: 14, time: 120, range: true, at: [Z.army.x - 40, Z.army.z + 60], en: 'Go to the firing range', bn: 'ফায়ারিং রেঞ্জে যান' },
        { type: 'destroy', what: 'dummies', n: 6, r: 80, range: true, time: 90, at: [Z.army.x - 40, Z.army.z + 60], en: 'Knock down the targets', bn: 'টার্গেট ফেলুন' },
      ],
    },
    {
      id: 'drums', title: 'Leaky Drums', bn: 'ফুটো ড্রাম', level: 3, needs: ['phys'], xp: 300, money: 700,
      giver: { en: 'Moni Begum', bn: 'মনি বেগম', role: 'port foreman', at: snapToRoad(Z.port.x - 60, Z.port.z + 40, 'port'), color: 0xc2462e },
      intro: { bn: 'পুরান ড্রামগুলা ফুটা, তেল পড়তেছে। দূর থাইকা ফাটাই দাও, কাছে যাইও না!', en: 'The old drums are leaking. Pop them from a distance, do not stand close!' },
      outro: { bn: 'ফটাফট! বন্দর এখন পরিষ্কার।', en: 'Boom boom! The port is clean again.' },
      steps: [{ type: 'destroy', what: 'props', n: 4, r: 300, time: 160, at: [Z.port.x, Z.port.z], en: 'Blow up the leaky drums and tanks', bn: 'ফুটো ড্রাম আর ট্যাংক ফাটান' }],
    },
    {
      id: 'rooftop', title: 'Rooftop Chai', bn: 'ছাদে চা', level: 3, needs: ['air'], xp: 500, money: 1200,
      giver: { en: 'Babul', bn: 'বাবুল', role: 'chai wala', at: snapToRoad(Z.airportHeli.x, Z.airportHeli.z, 'airport'), color: 0xb8742e },
      intro: { bn: 'টাওয়ারর মাথায় মিটিং চলে, চা ঠান্ডা অই যাইব! হেলিকপ্টারে উড়াই নিয়া যাও।', en: 'A meeting on top of the tower and the tea is going cold! Fly it up there.' },
      outro: { bn: 'এক ফোঁটাও পড়ে নাই! তুমি আসল পাইলট।', en: 'Not a drop spilled! A real pilot.' },
      steps: [
        { type: 'enter', by: 'heli', at: [Z.airportHeli.x, Z.airportHeli.z], en: 'Take the helicopter on the airport helipad', bn: 'এয়ারপোর্টের হেলিকপ্টার নিন' },
        { type: 'goto', by: 'heli', keep: true, slow: true, roof: true, time: 300, r: 10, dy: 4, at: [ROOF_PAD.x, ROOF_PAD.z], y: ROOF_PAD.y, en: 'Land on the downtown tower helipad', bn: 'টাওয়ারের ছাদের হেলিপ্যাডে নামুন' },
      ],
    },
    {
      id: 'ghat', title: 'Hold the Ghat', bn: 'ঘাট সামলাও', level: 4, needs: ['life'], xp: 600, money: 1500,
      giver: { en: 'Shefali Apa', bn: 'শেফালি আপা', role: 'net mender', at: snapToRoad(Z.village.x, Z.village.z, 'village'), color: 0x2f8f6a },
      intro: { bn: 'ভুল খবর পাই পুলিশ ঘাটে আইতেছে। পঁয়তাল্লিশ সেকেন্ড ঘাট ছাড়িও না, জাল শুকাক!', en: 'The patrol got a wrong tip and is coming to the ghat. Hold it for forty-five seconds, the nets must dry!' },
      outro: { bn: 'জাল শুকাইছে, তুমিও বাঁচি গেছ। চা খাই যাও।', en: 'The nets are dry and you are still standing. Stay for tea.' },
      steps: [
        { type: 'goto', r: 30, time: 120, at: ghatKerb, en: 'Go to the village ghat', bn: 'গ্রামের ঘাটে যান' },
        { type: 'hold', r: 40, secs: 45, stars: 3, at: ghatKerb, en: 'Hold the ghat', bn: 'ঘাট ধরে রাখুন' },
      ],
    },
    {
      id: 'postcard', title: 'Postcard Hunter', bn: 'পোস্টকার্ড শিকারি', level: 4, needs: [], xp: 450, money: 900,
      giver: { en: 'Rafi the vlogger', bn: 'রাফি ভ্লগার', role: 'vlogger', at: snapToRoad(Z.beach.x + 40, Z.beach.z - 60, 'beach'), color: 0xe04f8a },
      intro: { bn: 'আমার চ্যানেলের জন্য তিনটা সুন্দর ছবি লাগব। ভাই, একটু ঘুরি আস না!', en: 'My channel needs three pretty shots. Go on, take a little tour for me!' },
      outro: { bn: 'অসাধারণ! লাইক বৃষ্টি হইব।', en: 'Amazing! The likes are going to pour in.' },
      steps: [
        { type: 'use', at: snapToRoad(br.north.c + 30, br.north.b + 25, 'beach'), face: [br.north.c, (br.north.a + br.north.b) / 2], label: 'Photograph the bridge · সেতুর ছবি', en: 'Photograph the north bridge from the beach', bn: 'সৈকত থেকে উত্তর সেতুর ছবি তুলুন' },
        { type: 'use', at: snapToRoad(br.east.b + 25, br.east.c + 20, 'port'), face: [Z.port.x + 60, Z.port.z], label: 'Photograph the cranes · ক্রেনের ছবি', en: 'Photograph the port cranes', bn: 'বন্দরের ক্রেনের ছবি তুলুন' },
        { type: 'use', at: [Z.aerd.x + 40, Z.aerd.z - 45], face: [I.LAUNCH.x, I.LAUNCH.z], label: 'Photograph the rocket · রকেটের ছবি', en: 'Photograph the Tara-1 rocket at AERD', bn: 'এআরডি-তে তারা-১ রকেটের ছবি তুলুন' },
      ],
    },
    {
      id: 'sky', title: 'Sky Postman', bn: 'আকাশ ডাকপিয়ন', level: 5, needs: ['air'], xp: 700, money: 1800,
      giver: { en: 'Captain Tania', bn: 'ক্যাপ্টেন তানিয়া', role: 'pilot', at: [-1380, -112], color: 0x2a3f6e },
      intro: { bn: 'চিঠির বস্তা আকাশ থেকে ফেলতে হবে। চারটা রিং দিয়ে উড়ে আবার রানওয়েতে নামো।', en: 'The mail bags go out by air. Fly through the rings and land back on the runway.' },
      outro: { bn: 'নরম ল্যান্ডিং! ডাক বিভাগ তোমার কাছে ঋণী।', en: 'Butter landing! The post office owes you one.' },
      steps: [
        { type: 'enter', by: 'plane', en: 'Get into a Shalik plane at the airport', bn: 'এয়ারপোর্টে শালিক বিমানে উঠুন' },
        { type: 'cps', by: 'plane', keep: true, time: 420, r: 34, dy: 34, en: 'Fly through the sky rings', bn: 'আকাশের রিং পার হন',
          pts: [[(br.west.a + br.west.b) / 2, br.west.c, 70], [0, 60, 150], [0, 1300, 95], [1290, 40, 110], [(br.east.a + br.east.b) / 2, br.east.c, 70]] },
        { type: 'goto', by: 'plane', keep: true, slow: true, time: 300, r: 60, at: [(I.RUNWAY.x0 + I.RUNWAY.x1) / 2, (I.RUNWAY.z0 + I.RUNWAY.z1) / 2], en: 'Land on Runway 09 and stop', bn: 'রানওয়ে ০৯-এ নেমে থামুন' },
      ],
    },
    {
      id: 'rocket', title: 'Shy Star', bn: 'লাজুক তারা', level: 6, needs: ['air'], xp: 800, money: 2000,
      giver: { en: 'Engineer Farzana', bn: 'প্রকৌশলী ফারজানা', role: 'rocket engineer', at: [Z.aerd.x + 30, Z.aerd.z - 60], color: 0xf2f2f2 },
      intro: { bn: 'তারা-১ লজ্জা পায়, কেউ না চড়লে ওড়ে না! তুমি চড়ো, তারপর প্যারাশুটে নামি আসো।', en: 'Tara-1 is shy and will not fly without a rider! Ride it up, then come down by parachute.' },
      outro: { bn: 'তুমি নীল সাগরের প্রথম রকেট যাত্রী!', en: 'You are the first rocket rider of Nil Sagar!' },
      steps: [
        { type: 'goto', r: 16, time: 180, at: [I.LAUNCH.x, I.LAUNCH.z], en: 'Go to the Tara-1 on the launch pad', bn: 'উৎক্ষেপণ মঞ্চে তারা-১-এর কাছে যান' },
        { type: 'launch', time: 120, en: 'Board the rocket and lift off', bn: 'রকেটে চড়ে উড়ে যান' },
        { type: 'touchdown', time: 240, en: 'Eject, open the parachute and land safely', bn: 'বেরিয়ে প্যারাশুট খুলে নিরাপদে নামুন' },
      ],
    },
    { // [space] js/islands/space.js: the Padma-1 heavy rocket (step types 'orbit' and 'splash' read the craft's phase)
      id: 'orbit', title: 'Shapla to Orbit', bn: 'শাপলা কক্ষপথে', level: 1, needs: ['space'], xp: 2500, money: 5000,
      giver: { en: 'Flight Director Nusrat', bn: 'ফ্লাইট ডিরেক্টর নুসরাত', role: 'flight director', at: [Z.aerd.x + 52, Z.aerd.z - 30], color: 0xe8f0ff },
      intro: { bn: 'পদ্মা-১ তৈরি। শাপলা ক্যাপসুলে চড়ে কক্ষপথে যাও, তারপর সাগরে নেমে আসো!', en: 'Padma-1 is ready. Fly the Shapla capsule to orbit, then splash down in the sea!' },
      outro: { bn: 'নীল সাগরের প্রথম নভোচারী! পুরো দেশ তোমাকে নিয়ে গর্বিত।', en: 'The first astronaut of Nil Sagar! The whole country is proud of you.' },
      steps: [
        { type: 'goto', r: 18, time: 300, at: [I.LAUNCH.x + 27, I.LAUNCH.z - 47], en: 'Go to the Padma-1 service tower', bn: 'পদ্মা-১ সার্ভিস টাওয়ারে যান' },
        { type: 'launch', time: 180, en: 'Board Padma-1 and lift off', bn: 'পদ্মা-১-এ চড়ে উৎক্ষেপণ করুন' },
        { type: 'orbit', time: 1200, en: 'Reach orbit (periapsis above 70 km)', bn: 'কক্ষপথে পৌঁছান (পেরিয়াপসিস ৭০ কিমির উপরে)' },
        { type: 'splash', time: 2400, en: 'Come home: deorbit (B) and splash down', bn: 'ঘরে ফিরুন: ডিঅরবিট (B) করে সাগরে নামুন' },
      ],
    },
  ];
  M.MISSIONS = MISSIONS;
  M.byId = {}; for (const m of MISSIONS) M.byId[m.id] = m;
  // XP and taka for a mission: full the first time, half for a replay, a quarter after that
  function rewardFor(m, times) {
    const k = !times ? 1 : times === 1 ? 0.5 : 0.25;
    return { xp: Math.round(m.xp * k), money: Math.round(m.money * k / 10) * 10 };
  }

  // =====================================================================================================
  // objective state machine (pure)
  // =====================================================================================================
  const CLS_OK = {
    land: (c) => c === 'land', boat: (c) => c === 'boat', heli: (c) => c === 'heli', plane: (c) => c === 'plane',
    air: (c) => c === 'heli' || c === 'plane', rocket: (c) => c === 'rocket', foot: (c) => !c, any: () => true,
  };
  function byOk(by, veh) { if (!by) return true; const f = CLS_OK[by]; return f ? f(veh ? veh.cls : null) : true; }
  function newRun(m) { return { id: m.id, step: 0, state: 'active', t: 0, stepT: 0, data: {}, fails: 0, outT: 0, matched: false }; }
  function retry(run) { const f = run.fails + (run.state === 'failed' ? 1 : 0); Object.assign(run, { step: 0, state: 'active', t: 0, stepT: 0, data: {}, outT: 0, matched: false, fails: f, why: null }); return run; }
  function advance(run, m) {
    run.step++; run.stepT = 0; run.data = {}; run.outT = 0; run.matched = false;
    if (run.step >= m.steps.length) { run.state = 'done'; return 'done'; }
    return 'step';
  }
  function fail(run, why) { run.state = 'failed'; run.why = why; return 'fail:' + why; }
  const near = (ctx, a, r) => hyp(ctx.x - a[0], ctx.z - a[1]) <= r;
  function runTick(run, m, ctx, dt) {
    if (run.state !== 'active') return '';
    const s = m.steps[run.step];
    run.t += dt; run.stepT += dt;
    if (!ctx.alive) return fail(run, 'dead');
    if (s.time && run.stepT > s.time) return fail(run, 'time');
    if (s.keep) { // must stay in the right kind of vehicle once in it
      if (ctx.veh && byOk(s.by, ctx.veh)) { run.matched = true; run.outT = 0; } else if (run.matched) { run.outT += dt; if (run.outT > 8) return fail(run, 'vehicle'); }
    }
    switch (s.type) {
      case 'enter': return ctx.veh && byOk(s.by, ctx.veh) ? advance(run, m) : '';
      case 'goto': {
        if (!byOk(s.by, ctx.veh) || !near(ctx, s.at, s.r || 8)) return '';
        if (s.y !== undefined && Math.abs(ctx.y - s.y) > (s.dy || 4)) return '';
        if (s.slow && ctx.veh && (ctx.veh.speed > 4 || ctx.veh.onGround === false)) return '';
        return advance(run, m);
      }
      case 'cps': {
        const i = run.data.i || 0, p = s.pts[i];
        if (!byOk(s.by, ctx.veh) || !near(ctx, p, s.r || 12)) return '';
        if (p[2] !== undefined && Math.abs(ctx.y - p[2]) > (s.dy || 20)) return '';
        run.data.i = i + 1;
        return run.data.i >= s.pts.length ? advance(run, m) : 'cp';
      }
      case 'use': return ctx.used && ctx.used[run.id + ':' + run.step] ? advance(run, m) : '';
      case 'escape': return run.stepT > 1.5 && (ctx.trouble || 0) === 0 ? advance(run, m) : '';
      case 'hold': {
        if (near(ctx, s.at, s.r || 30)) run.data.held = (run.data.held || 0) + dt;
        return run.data.held >= s.secs ? advance(run, m) : '';
      }
      case 'destroy': { // counts new knock-downs (targets that reset neither count twice nor un-count)
        const c = ctx.count ? ctx.count(s.what, s.at[0], s.at[1], s.r) : 0;
        if (run.data.last === undefined) run.data.last = c;
        if (c > run.data.last) run.data.got = (run.data.got || 0) + c - run.data.last;
        run.data.last = c;
        const need = run.data.need !== undefined ? run.data.need : s.n;
        return (run.data.got || 0) >= need ? advance(run, m) : '';
      }
      case 'launch': return ctx.veh && ctx.veh.cls === 'rocket' && (ctx.veh.phase === 'climb' || ctx.veh.phase === 'gone') ? advance(run, m) : '';
      case 'touchdown': return run.stepT > 2 && !ctx.veh && ctx.grounded ? advance(run, m) : '';
      case 'orbit': return ctx.veh && ctx.veh.phase === 'orbit' ? advance(run, m) : ''; // [space]
      case 'splash': return ctx.veh && ctx.veh.kind === 'padma' && ctx.veh.phase === 'splash' ? advance(run, m) : ''; // [space]
    }
    return '';
  }
  // the point the GPS and the marker show for the current step
  function target(run, m) {
    const s = m.steps[run.step];
    if (!s) return null;
    if (s.type === 'cps') { const p = s.pts[Math.min(run.data.i || 0, s.pts.length - 1)]; return { x: p[0], z: p[1], y: p[2], r: s.r, ring: true }; }
    if (s.at) return { x: s.at[0], z: s.at[1], y: s.y, r: s.r || 3 };
    return null;
  }

  // =====================================================================================================
  // exploration collectibles: 50 lost Shapla badges
  // =====================================================================================================
  const BADGES = 50;
  const QUOTA = [['city', 11, 5], ['port', 6, 0], ['airport', 6, 0], ['beach', 8, 0], ['jungle', 8, 0], ['village', 6, 0], ['army', 5, 0]]; // [island, count, of them on roofs]
  // a free spot on an enterable tower's roof (on the roof slab, clear of the stair housing and the plant room)
  function roofSpot(b) {
    if (!b.enter || !b.cols || !(b.N >= 3) || !isFinite(b.top)) return null;
    const cand = [[0.62, 0.55], [0.45, 0.7], [0.75, 0.35], [0.5, 0.5], [0.3, 0.8]];
    for (const [fx, fz] of cand) {
      const lx = b.W * fx - b.W / 2, lz = b.D * fz - b.D / 2, q = b.q | 0;
      const x = q === 0 ? b.cx + lx : q === 1 ? b.cx + lz : q === 2 ? b.cx - lx : b.cx - lz;
      const z = q === 0 ? b.cz + lz : q === 1 ? b.cz - lx : q === 2 ? b.cz - lz : b.cz + lx;
      let slab = false, blocked = false;
      for (const k of b.cols) {
        if (x < k.x0 - 0.6 || x > k.x1 + 0.6 || z < k.z0 - 0.6 || z > k.z1 + 0.6) continue;
        if (x >= k.x0 && x <= k.x1 && z >= k.z0 && z <= k.z1 && Math.abs(k.y1 - b.top) < 0.6 && k.y0 < b.top) slab = true;
        if (k.y1 > b.top + 0.2 && k.y0 < b.top + 2) blocked = true;
      }
      if (slab && !blocked) return { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, y: b.top };
    }
    return null;
  }
  function slope(x, z) { const e = 2; return hyp(I.heightAt(x + e, z) - I.heightAt(x - e, z), I.heightAt(x, z + e) - I.heightAt(x, z - e)) / (2 * e); }
  function placeCollectibles(buildings) {
    const out = [], rects = (buildings || []).filter(solidRect).map(b => b.rect);
    const inRect = (x, z) => rects.some(r => x > r.x0 - 3 && x < r.x1 + 3 && z > r.z0 - 3 && z < r.z1 + 3);
    const roofs = (buildings || []).map(roofSpot).filter(Boolean);
    let ri = 0;
    QUOTA.forEach(([il, n, nRoof], qi) => {
      const S = isl[il], rnd = I.rng(9001 + qi * 131);
      let made = 0, tries = 0;
      for (; made < nRoof && ri < roofs.length; ri++, made++) { const r = roofs[ri]; out.push({ x: r.x, y: r.y + 0.9, z: r.z, island: il, roof: true }); }
      while (made < n && tries++ < 4000) {
        const a = rnd() * Math.PI * 2, f = Math.sqrt(rnd()), beach = made % 4 === 1; // every fourth badge on the beach band
        const R = I.shapeR(S, a), d = beach ? R * (0.9 + rnd() * 0.08) : f * R * 0.9;
        const x = S.x + Math.cos(a) * d, z = S.z + Math.sin(a) * d, h = I.heightAt(x, z);
        if (h < 0.5 || I.islandAt(x, z) !== S || I.deckAt(x, z) !== null) continue;
        if (beach && h > 4) continue;
        if (slope(x, z) > 0.9) continue; // no cliff faces
        if (inRect(x, z)) continue;
        if (out.some(o => hyp(o.x - x, o.z - z) < 45)) continue;
        out.push({ x: Math.round(x * 10) / 10, y: Math.round((h + 0.9) * 100) / 100, z: Math.round(z * 10) / 10, island: il, roof: false });
        made++;
      }
    });
    out.forEach((o, i) => { o.i = i; });
    return out.slice(0, BADGES);
  }
  function awardCollectible(prog, i) {
    if (prog.found.indexOf(i) >= 0) return null;
    prog.found.push(i);
    const n = prog.found.length, every10 = n % 10 === 0;
    return { n, xp: 25 + (every10 ? 250 : 0), money: every10 ? 1000 * (n / 10) : 0, bonus: every10, all: n >= BADGES };
  }

  Object.assign(M, {
    MAX_LEVEL, xpToNext, xpForLevel, levelFor, UNLOCKS, levelMoney, newProgress, addXP, saveData, loadData,
    rewardFor, newRun, runTick, retry, target, byOk, BADGES, placeCollectibles, roofSpot, awardCollectible, clearOf, facing,
  });
  // the map shows the givers (map.js is loaded first; harmless without it)
  if (I.Map && I.Map.addLandmark) {
    if (I.Map.ICON && !I.Map.ICON.mission) I.Map.ICON.mission = ['#ffb020', '!'];
    for (const m of MISSIONS) I.Map.addLandmark({ id: 'mission-' + m.id, kind: 'mission', x: m.giver.at[0], z: m.giver.at[1], r: 30, name: m.title + ' · ' + m.giver.en, bn: m.bn, island: (I.islandAt(m.giver.at[0], m.giver.at[1]) || {}).id });
  }

  if (typeof root.THREE === 'undefined' || !root.document) return; // node: data and maths only

  // =====================================================================================================
  // runtime (browser)
  // =====================================================================================================
  const THREE = root.THREE;
  const $ = (id) => document.getElementById(id);
  I.hooks = I.hooks || [];
  const FONT = "Rajdhani, 'Noto Sans Bengali', sans-serif";
  const BN = '০১২৩৪৫৬৭৮৯';
  const bn = (n) => String(n).replace(/\d/g, (d) => BN[d]);
  const safe = (l, f) => (VG.safe ? VG.safe(l, f) : (() => { try { return f(); } catch (e) { console.error('[' + l + ']', e); return undefined; } })());
  const HUD = () => VG.HUD || null;
  const banner = (a, b) => { const h = HUD(); if (h && h.banner) safe('mis-hud', () => h.banner(a, b)); };
  const popup = (t, pts, medal) => { const h = HUD(); if (h && h.popup) safe('mis-hud', () => h.popup(t, pts, medal)); };
  const say = (line, m) => { if (VG.IslandSound && VG.IslandSound.say && line) safe('mis-say', () => VG.IslandSound.say({ bn: line.bn, en: line.en, who: m ? { bn: m.giver.bn, en: m.giver.en } : undefined })); };
  const ding = () => { if (VG.Audio && VG.Audio.ui) safe('mis-ui', () => VG.Audio.ui()); };
  const Econ = () => { const e = I.Econ; return e && typeof e.add === 'function' ? e : null; };
  const e0 = () => !!Econ();
  const GPS = () => (I.Map && I.Map.setWaypoint ? I.Map : null);

  // ---------- progress (saved) ----------
  function readSave() { try { const r = root.localStorage.getItem(SAVE); return loadData(r ? JSON.parse(r) : null); } catch (_) { return newProgress(); } }
  function writeSave() { try { root.localStorage.setItem(SAVE, JSON.stringify(saveData(PROG))); } catch (_) { /* private mode */ } }
  let PROG = readSave();
  M.progress = () => PROG;
  M.resetProgress = () => { PROG = newProgress(); writeSave(); if (S) { S.hudKey = ''; S.badgeDirty = true; } };

  let S = null; // the running state

  // XP from anywhere (missions, badges, other modules): level-up banner, unlocks, taka bonus
  function award(xp, reason) {
    const r = addXP(PROG, xp);
    if (xp > 0 && reason !== 'silent') popup(reason ? reason + ' XP' : 'XP', Math.round(xp));
    if (r.to > r.from) {
      const u = r.unlocks.length ? 'UNLOCKED · ' + r.unlocks.map(x => x.en).join(', ') : 'নীল সাগর আপনাকে চেনে · NIL SAGAR KNOWS YOUR NAME';
      setTimeout(() => banner('LEVEL ' + r.to + ' · লেভেল ' + bn(r.to), u), S && S.bannerBusy ? 1800 : 0);
      note('LEVEL UP · লেভেল ' + bn(r.to), r.unlocks.length ? 'Unlocked: ' + r.unlocks.map(x => x.en).join(', ') : 'Level ' + r.to + (e0() ? ' · +৳' + r.money : ''), 6, 2);
      const e = Econ();
      if (e && r.money) safe('mis-econ', () => e.add(r.money, 'level ' + r.to));
      if (e && e.unlock) for (const x of r.unlocks) safe('mis-econ', () => e.unlock(x.id));
      ding();
      if (S) S.levelFlash = 2.5;
    }
    writeSave();
    if (S) S.hudKey = '';
    return r;
  }
  M.award = award;
  // a short line under the XP bar (level-ups, badges): plain DOM, shown for a few seconds
  function note(head, sub, secs, prio) {
    if (!S) return;
    if (S.noteT > 0 && (S.noteP || 0) > (prio || 0)) return;
    S.noteH = head; S.noteS = sub || ''; S.noteT = secs || 4; S.noteP = prio || 0; S.hudKey = '';
  }

  // ---------- HUD (top right: XP bar, badges, objective) ----------
  function hudEl() {
    let el = $('misHud');
    if (el) return el;
    if (!$('misCss')) {
      const st = document.createElement('style'); st.id = 'misCss';
      st.textContent = [
        '#misHud{position:absolute;right:22px;top:18px;width:340px;z-index:5;pointer-events:none;font-family:' + FONT + ';color:#eef3f6;text-shadow:0 1px 2px rgba(0,0,0,.8);display:none}',
        'body.islands #misHud{display:block} body.mapopen #misHud{display:none}',
        '#misHud .xp{display:flex;align-items:center;gap:8px;justify-content:flex-end}',
        '#misHud .lv{background:#ffb020;color:#1a1206;font:700 14px/1 ' + FONT + ';padding:4px 7px 3px;border-radius:4px;text-shadow:none;white-space:nowrap}',
        '#misHud .lv.up{animation:misUp .5s ease-in-out 4}',
        '@keyframes misUp{50%{background:#fff3c4;transform:scale(1.18)}}',
        '#misHud .bar{width:130px;height:6px;background:rgba(255,255,255,.18);border-radius:3px;overflow:hidden}',
        '#misHud .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffb020,#ffe08a);transition:width .5s}',
        '#misHud .bd{font:600 13px ' + FONT + ';color:#bfe38f;white-space:nowrap}',
        '#misHud .note{margin:7px 0 0 auto;width:max-content;max-width:340px;background:linear-gradient(90deg,rgba(60,40,0,.0),rgba(60,40,0,.78));border-right:3px solid #ffd36b;padding:5px 11px;text-align:right;display:none}',
        '#misHud .note.on{display:block} #misHud .note b{display:block;font-size:20px;color:#ffd36b;letter-spacing:1px} #misHud .note span{font-size:13px}',
        '#misHud .obj{margin-top:8px;background:rgba(8,20,28,.74);border-right:3px solid #ffb020;border-radius:6px;padding:7px 11px 8px;text-align:right;display:none}',
        '#misHud .obj.on{display:block} #misHud .obj.fail{border-right-color:#ff5a4a}',
        '#misHud .obj .t{font-size:12px;letter-spacing:2px;color:#ffcf6b}',
        '#misHud .obj .o{font-size:17px;font-weight:600;line-height:1.15;margin-top:2px}',
        '#misHud .obj .b{font-size:13px;opacity:.82}',
        '#misHud .obj .tm{font:700 19px ' + FONT + ';margin-top:2px}',
        '#misHud .obj .tm.low{color:#ff6b5a}',
        '#misFlash{position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:7;transition:opacity .45s}',
        'body.touch #misHud{top:52px;right:10px;transform:scale(.78);transform-origin:100% 0}',
      ].join('\n');
      document.head.appendChild(st);
    }
    el = document.createElement('div'); el.id = 'misHud';
    el.innerHTML = '<div class="xp"><span class="bd"></span><div class="bar"><i></i></div><b class="lv"></b></div><div class="note"><b></b><span></span></div>'
      + '<div class="obj"><div class="t"></div><div class="o"></div><div class="b"></div><div class="tm"></div></div>';
    ($('hud') || document.body).appendChild(el);
    return el;
  }
  const mmss = (t) => { t = Math.max(0, Math.ceil(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  function objectiveText() { // [title, English line, Bangla line, timer, low]
    const run = S.run, m = run && M.byId[run.id];
    if (!m) return null;
    if (run.state === 'failed') return ['MISSION FAILED · মিশন ব্যর্থ', 'Retry at ' + m.giver.en, m.giver.bn + '-এর কাছে আবার চেষ্টা করুন', '', false];
    const s = m.steps[run.step];
    let en = s.en, b = s.bn, tm = '', low = false;
    if (s.type === 'cps') { const n = s.pts.length, i = Math.min((run.data.i || 0) + 1, n); en += ' ' + i + '/' + n; b += ' ' + bn(i) + '/' + bn(n); }
    if (s.type === 'destroy') { const need = run.data.need !== undefined ? run.data.need : s.n, got = Math.min(need, run.data.got || 0); en += ' ' + got + '/' + need; b += ' ' + bn(got) + '/' + bn(need); }
    if (s.type === 'hold') { const left = Math.max(0, Math.ceil(s.secs - (run.data.held || 0))); en += ' · ' + left + ' s'; }
    if (s.time) { const left = s.time - run.stepT; tm = mmss(left); low = left < 20; }
    const d = target(run, m);
    if (d && s.type !== 'hold' && s.type !== 'destroy') {
      const p = posOf(), dist = Math.hypot(d.x - p.x, d.z - p.z);
      if (dist > 60) en += ' · ' + (dist >= 1000 ? (dist / 1000).toFixed(1) + ' km' : Math.round(dist / 10) * 10 + ' m');
    }
    return [m.title.toUpperCase() + ' · ' + m.bn + ' (' + (run.step + 1) + '/' + m.steps.length + ')', en, b, tm, low];
  }
  function hudTick(force) {
    const el = S.hud || (S.hud = hudEl());
    const lv = levelFor(PROG.xp), ob = objectiveText();
    const nt = S.noteT > 0 ? S.noteH + '|' + S.noteS : '';
    const key = lv.level + '|' + Math.round(lv.frac * 200) + '|' + PROG.found.length + '|' + (ob ? ob.join('|') : '') + '|' + (S.levelFlash > 0) + '|' + nt;
    if (!force && key === S.hudKey) return;
    S.hudKey = key;
    const lvEl = el.querySelector('.lv');
    lvEl.textContent = 'LV ' + lv.level + ' · ' + bn(lv.level);
    lvEl.classList.toggle('up', S.levelFlash > 0);
    el.querySelector('.bar i').style.width = (lv.frac * 100).toFixed(1) + '%';
    el.querySelector('.bd').textContent = '✿ ' + PROG.found.length + '/' + BADGES + (lv.max ? '' : ' · ' + lv.into + '/' + lv.need + ' XP');
    const n = el.querySelector('.note');
    n.classList.toggle('on', !!nt);
    if (nt) { n.children[0].textContent = S.noteH; n.children[1].textContent = S.noteS; }
    const o = el.querySelector('.obj');
    o.classList.toggle('on', !!ob);
    o.classList.toggle('fail', !!ob && S.run && S.run.state === 'failed');
    if (ob) {
      o.children[0].textContent = ob[0]; o.children[1].textContent = ob[1]; o.children[2].textContent = ob[2];
      o.children[3].textContent = ob[3]; o.children[3].classList.toggle('low', ob[4]);
    }
  }
  function flash() {
    let f = $('misFlash');
    if (!f) { f = document.createElement('div'); f.id = 'misFlash'; document.body.appendChild(f); }
    f.style.transition = 'none'; f.style.opacity = '0.85'; void f.offsetWidth;
    f.style.transition = 'opacity .45s'; f.style.opacity = '0';
  }

  // ---------- sensing ----------
  function posOf() { const G = S.G, v = G.driving; return v && v.pos ? v.pos : G.player.pos; }
  const ctx = { x: 0, y: 0, z: 0, alive: true, grounded: true, yaw: 0, veh: null, trouble: 0, used: {}, count: null };
  const vi = { cls: '', kind: '', speed: 0, onGround: true, phase: '' };
  function sense() {
    const G = S.G, p = G.player, v = G.driving, at = posOf();
    ctx.x = at.x; ctx.y = at.y; ctx.z = at.z; ctx.alive = !!p.alive; ctx.yaw = p.yaw;
    if (v) {
      const sp = v.spec || {};
      vi.cls = v.kind === 'parachute' ? 'chute' : sp.air || (sp.boat ? 'boat' : 'land');
      vi.kind = v.kind; vi.phase = v.phase || '';
      vi.speed = Math.max(Math.abs(v.speed || 0), Math.hypot(v.vx || 0, v.vy || 0, v.vz || 0));
      vi.onGround = v.onGround !== false;
      ctx.veh = vi;
    } else ctx.veh = null;
    ctx.grounded = !v && !!p.onGround;
    const L = VG.Life, ls = L && L._s ? L._s() : null;
    ctx.trouble = ls && L.troubleLevel ? L.troubleLevel(ls.trouble) : 0;
    ctx.used = S.used; ctx.count = count;
    return ctx;
  }
  // knocked-down dummies / blown-up props inside a circle
  function count(what, x, z, r) {
    const X = VG.IslandPhys;
    if (!X) return 0;
    let n = 0;
    if (what === 'dummies') { for (const d of X.dummies || []) if (d.state !== 'stand' && Math.hypot(d.x - x, d.z - z) < r) n++; }
    else for (const pr of X.props || []) if (pr.dead && Math.hypot(pr.x - x, pr.z - z) < r) n++;
    return n;
  }
  function avail(what, x, z, r) {
    const X = VG.IslandPhys;
    if (!X) return 0;
    let n = 0;
    if (what === 'dummies') { for (const d of X.dummies || []) if (d.state === 'stand' && Math.hypot(d.x - x, d.z - z) < r) n++; }
    else for (const pr of X.props || []) if (!pr.dead && pr.def && pr.def.ex && Math.hypot(pr.x - x, pr.z - z) < r) n++;
    return n;
  }
  function hasNeeds(m) {
    for (const n of m.needs || []) {
      if (n === 'life' && !(VG.Life && VG.Life._s && VG.Life._s() && VG.Life.setTrouble)) return false;
      if (n === 'phys' && !(VG.IslandPhys && VG.IslandPhys.active)) return false;
      if (n === 'air' && !(VG.Air && VG.Air.list && VG.Air.list.length)) return false;
      if (n === 'space' && !(VG.Space && VG.Space.board)) return false; // [space]
    }
    return true;
  }

  // ---------- runtime positions (buildings, the firing range, the roof pad) ----------
  function resolve() {
    const Bd = VG.Buildings, list = Bd && Bd.list && Bd.list.length ? Bd.list : null;
    const X = VG.IslandPhys, rs = X && X._state ? X._state() : null, range = rs && rs.range;
    const pad = Bd && Bd.helipads ? Bd.helipads.find(h => h.zone === ROOF_PAD.zone) : null;
    for (const m of MISSIONS) {
      if (!m.giver.at0) m.giver.at0 = m.giver.at.slice();
      m.giver.at = clearOf(m.giver.at0[0], m.giver.at0[1], list);
      for (const s of m.steps) {
        if (!s.at) continue;
        if (!s.at0) s.at0 = s.at.slice();
        if (s.range && range) s.at = [range.x, range.z + (s.type === 'goto' ? 8 : 0)];
        else if (s.roof && pad) { s.at = [pad.x, pad.z]; s.y = pad.y; }
        else if (s.type === 'use' || (s.type === 'goto' && !s.by)) s.at = clearOf(s.at0[0], s.at0[1], list);
      }
    }
  }

  // ---------- 3D: givers, objective marker, badges ----------
  function nameTag(m) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 150;
    const c = cv.getContext('2d');
    c.fillStyle = 'rgba(8,20,28,.72)'; c.beginPath();
    if (c.roundRect) c.roundRect(6, 6, 500, 138, 22); else c.rect(6, 6, 500, 138);
    c.fill();
    c.textAlign = 'center'; c.fillStyle = '#ffcf6b'; c.font = '700 46px ' + FONT; c.fillText(m.title.toUpperCase(), 256, 60);
    c.fillStyle = '#eef3f6'; c.font = '600 38px ' + FONT; c.fillText(m.giver.bn + ' · ' + m.giver.en, 256, 118);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, transparent: true }));
    sp.scale.set(2.9, 0.85, 1); sp.position.y = 3.45; sp.renderOrder = 3;
    return sp;
  }
  function buildGivers(scene) {
    const g = S.geo, mt = S.mat;
    g.lungi = new THREE.CylinderGeometry(0.27, 0.34, 0.82, 10); g.lungi.translate(0, 0.41, 0);
    g.body = new THREE.CylinderGeometry(0.22, 0.27, 0.68, 10); g.body.translate(0, 1.16, 0);
    g.head = new THREE.SphereGeometry(0.16, 14, 10); g.head.translate(0, 1.7, 0);
    g.arm = new THREE.CylinderGeometry(0.06, 0.055, 0.62, 6);
    g.hair = new THREE.SphereGeometry(0.168, 14, 6, 0, Math.PI * 2, 0, Math.PI * 0.42); g.hair.translate(0, 1.71, 0);
    g.feet = new THREE.BoxGeometry(0.42, 0.08, 0.26); g.feet.translate(0, 0.04, -0.04);
    g.mark = new THREE.OctahedronGeometry(0.3); g.mark.scale(1, 1.45, 1);
    g.ring = new THREE.RingGeometry(0.85, 1.1, 40); g.ring.rotateX(-Math.PI / 2);
    mt.fig = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
    const col = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; }; // linear, as vertex colours are read
    mt.markNew = new THREE.MeshBasicMaterial({ color: 0xffb020 });
    mt.markDone = new THREE.MeshBasicMaterial({ color: 0x7fb8d6 });
    mt.markLock = new THREE.MeshBasicMaterial({ color: 0x8a8a8a });
    mt.ring = new THREE.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
    S.givers = [];
    for (const m of MISSIONS) {
      const grp = new THREE.Group(); grp.name = 'misGiver-' + m.id;
      // [perf] the figure is one vertex-coloured mesh (one draw call instead of seven)
      const shirt = col(m.giver.color || 0x888888), arms = [-1, 1].map(sd => g.arm.clone().applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(sd * 0.29, 1.12, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, sd * 0.12)), new THREE.Vector3(1, 1, 1))));
      const fg = I.mergeColored([[g.lungi, col(0x24405e)], [g.body, shirt], [g.head, col(0x8d5a3b)], [g.hair, col(0x15110e)], [g.feet, col(0x15110e)], [arms[0], shirt], [arms[1], shirt]]);
      for (const a of arms) a.dispose();
      fg.computeBoundingSphere(); g['fig-' + m.id] = fg;
      const fig = new THREE.Mesh(fg, mt.fig); fig.name = 'misGiverFig'; fig.castShadow = true;
      const mark = new THREE.Mesh(g.mark, mt.markNew); mark.position.y = 2.55;
      const ring = new THREE.Mesh(g.ring, mt.ring); ring.position.y = 0.06;
      const tag = nameTag(m); S.mats.push(tag.material); S.texs.push(tag.material.map);
      grp.add(fig, mark, ring, tag);
      const [x, z] = m.giver.at, y = I.groundAt(x, z);
      grp.position.set(x, y, z);
      grp.visible = false;
      scene.add(grp);
      const gv = { m, grp, fig, mark, tag, x, y, z, item: null };
      gv.item = { x, y: y + 1, z, r: 3.4, h: 2.6, label: m.title, ok: () => giverOk(gv), fn: () => giverUse(gv) };
      S.removers.push(I.use(gv.item));
      S.givers.push(gv);
    }
  }
  function buildMarker(scene) {
    const g = S.geo, mt = S.mat;
    g.beam = new THREE.CylinderGeometry(1, 1, 1, 28, 1, true); g.beam.translate(0, 0.5, 0);
    g.torus = new THREE.TorusGeometry(1, 0.06, 8, 56);
    mt.beam = new THREE.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
    mt.torus = new THREE.MeshBasicMaterial({ color: 0xffc040, transparent: true, opacity: 0.85, fog: false });
    S.beam = new THREE.Mesh(g.beam, mt.beam); S.beam.name = 'misBeam'; S.beam.visible = false; S.beam.renderOrder = 2;
    S.ring = new THREE.Mesh(g.torus, mt.torus); S.ring.name = 'misRing'; S.ring.visible = false;
    scene.add(S.beam, S.ring);
  }
  function placeMarker() {
    const run = S.run, m = run && run.state === 'active' ? M.byId[run.id] : null;
    const d = m ? target(run, m) : null;
    S.beam.visible = S.ring.visible = false;
    if (!d) return;
    const gy = I.groundAt(d.x, d.z);
    if (d.ring) {
      const s = m.steps[run.step], i = Math.min(run.data.i || 0, s.pts.length - 1);
      const nx = s.pts[Math.min(i + 1, s.pts.length - 1)], pv = s.pts[Math.max(i - 1, 0)];
      const dx = (nx[0] - pv[0]) || 1, dz = nx[1] - pv[1];
      const air = d.y !== undefined, r = air ? d.r : d.r * 0.55;
      S.ring.scale.setScalar(r);
      S.ring.position.set(d.x, air ? d.y : Math.max(gy, 0) + r, d.z);
      S.ring.rotation.set(0, Math.atan2(dx, dz), 0);
      S.ring.visible = true;
      if (!air) { S.beam.scale.set(1.2, 40, 1.2); S.beam.position.set(d.x, gy, d.z); S.beam.visible = true; }
      return;
    }
    const r = clamp(d.r * 0.5, 1.2, 10);
    S.beam.scale.set(r, d.y !== undefined ? 30 : 60, r);
    S.beam.position.set(d.x, d.y !== undefined ? d.y : Math.max(gy, -0.5), d.z);
    S.beam.visible = true;
  }
  function buildBadges(scene) {
    const Bd = VG.Buildings;
    S.badges = placeCollectibles(Bd && Bd.list && Bd.list.length ? Bd.list : null);
    const g = new THREE.CylinderGeometry(0.3, 0.3, 0.07, 28); g.rotateX(Math.PI / 2);
    S.geo.badge = g;
    S.mat.badge = new THREE.MeshStandardMaterial({ color: 0xe2b23a, metalness: 0.85, roughness: 0.28, emissive: 0x6a4500, emissiveIntensity: 0.9 });
    // both faces: a shapla (water lily) on green, ringed in gold
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const c = cv.getContext('2d');
    c.fillStyle = '#d9a52a'; c.fillRect(0, 0, 128, 128);
    c.fillStyle = '#1f6b46'; c.beginPath(); c.arc(64, 64, 52, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#f7f1e6';
    for (let k = 0; k < 8; k++) { c.save(); c.translate(64, 64); c.rotate(k * Math.PI / 4); c.beginPath(); c.ellipse(0, -22, 8, 21, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
    c.fillStyle = '#f4b9cf';
    for (let k = 0; k < 8; k++) { c.save(); c.translate(64, 64); c.rotate(k * Math.PI / 4 + Math.PI / 8); c.beginPath(); c.ellipse(0, -15, 6, 14, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
    c.fillStyle = '#f2c12e'; c.beginPath(); c.arc(64, 64, 8, 0, Math.PI * 2); c.fill();
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; S.texs.push(tex);
    S.mat.badgeFace = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.3, roughness: 0.45, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35 });
    const im = S.badgeMesh = new THREE.InstancedMesh(g, [S.mat.badge, S.mat.badgeFace, S.mat.badgeFace], S.badges.length);
    im.name = 'misBadges'; im.frustumCulled = false;
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(im);
    S.badgeDirty = true;
  }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _zero = new THREE.Matrix4().makeScale(0, 0, 0);
  function badgesTick(dt) {
    const p = posOf(), drive = !!S.G.driving, t = S.t;
    let upd = S.badgeDirty;
    const found = S.foundSet;
    S.badgeNear = null;
    for (const b of S.badges) {
      if (found.has(b.i)) { if (S.badgeDirty) S.badgeMesh.setMatrixAt(b.i, _zero); continue; }
      const d = Math.hypot(b.x - p.x, b.z - p.z);
      if (d < 70 && (!S.badgeNear || d < S.badgeNear.d)) S.badgeNear = { b, d };
      if (d < (drive ? 3.2 : 1.7) && Math.abs(b.y - 0.9 - p.y) < 2.2 && S.G.player.alive) { pickBadge(b); upd = true; continue; }
      if (d < 140 || S.badgeDirty) {
        _e.set(0, t * 2.2 + b.i, 0); _q.setFromEuler(_e);
        _p.set(b.x, b.y + Math.sin(t * 2 + b.i) * 0.12, b.z); _s.setScalar(d < 140 ? 1 : 0.0001);
        S.badgeMesh.setMatrixAt(b.i, _m.compose(_p, _q, _s)); upd = true;
      }
    }
    S.badgeDirty = false;
    if (upd) S.badgeMesh.instanceMatrix.needsUpdate = true;
  }
  function pickBadge(b) {
    const r = awardCollectible(PROG, b.i);
    S.foundSet.add(b.i); S.badgeMesh.setMatrixAt(b.i, _zero);
    if (!r) return;
    ding();
    popup('SHAPLA BADGE ' + r.n + '/' + BADGES + ' · শাপলা ব্যাজ', null);
    note('SHAPLA BADGE ' + r.n + '/' + BADGES, 'শাপলা ব্যাজ পাওয়া গেছে · +' + r.xp + ' XP' + (r.money && Econ() ? ' · +৳' + r.money : ''), 4, 1);
    if (r.bonus) {
      banner(r.all ? 'ALL 50 SHAPLA BADGES! · সব শাপলা ব্যাজ!' : r.n + ' SHAPLA BADGES · ' + bn(r.n) + 'টি শাপলা ব্যাজ', '+' + r.xp + ' XP' + (Econ() ? ' · ৳' + r.money : ''));
      S.bannerBusy = true; setTimeout(() => { if (S) S.bannerBusy = false; }, 2500);
      const e = Econ(); if (e && r.money) safe('mis-econ', () => e.add(r.money, 'shapla badges'));
    }
    award(r.xp, 'BADGE');
  }

  // ---------- givers and the mission flow ----------
  function giverOk(gv) {
    const run = S && S.run;
    if (run && run.id !== gv.m.id && run.state === 'active') return false; // busy with another mission
    if (run && run.id === gv.m.id && run.state === 'active' && run.step > 0) return false; // underway: not at the giver any more
    gv.item.label = giverLabel(gv);
    return true;
  }
  function giverLabel(gv) {
    const m = gv.m, run = S.run;
    if (run && run.id === m.id && run.state === 'active') return 'Abandon · ' + m.title + ' · বাতিল';
    if (run && run.id === m.id && run.state === 'failed') return 'Retry · ' + m.title + ' · আবার চেষ্টা';
    if (levelFor(PROG.xp).level < m.level) return m.title + ' · needs level ' + m.level + ' · লেভেল ' + bn(m.level) + ' দরকার';
    if (!hasNeeds(m)) return m.title + ' · not available now';
    return (PROG.done[m.id] ? 'Replay' : 'Start') + ' · ' + m.title + ' · ' + m.bn;
  }
  function giverUse(gv) {
    const m = gv.m, run = S.run;
    if (run && run.id === m.id && run.state === 'active') { endRun('abandon'); return; }
    if (levelFor(PROG.xp).level < m.level) { popup('REACH LEVEL ' + m.level + ' · লেভেল ' + bn(m.level), null); return; }
    if (!hasNeeds(m)) { popup('NOT AVAILABLE RIGHT NOW', null); return; }
    startRun(m);
  }
  function startRun(m) {
    if (S.run && S.run.state === 'failed' && S.run.id === m.id) retry(S.run);
    else S.run = newRun(m);
    S.used = {};
    S.stepKey = '';
    say(m.intro, m);
    banner(m.title.toUpperCase() + ' · ' + m.bn, m.giver.en + ' · ' + m.giver.bn);
    ding();
    onStep();
  }
  function onStep() {
    const run = S.run, m = M.byId[run.id], s = m.steps[run.step];
    if (S.useRm) { S.useRm(); S.useRm = null; }
    if (s.stars && VG.Life && VG.Life.setTrouble) safe('mis-life', () => VG.Life.setTrouble(s.stars));
    if (s.type === 'destroy') { const a = avail(s.what, s.at[0], s.at[1], s.r); run.data.need = Math.min(s.n, a); }
    if (s.type === 'use') {
      const key = run.id + ':' + run.step, [x, z] = s.at, y = I.groundAt(x, z);
      S.useRm = I.use({ x, y: y + 1, z, r: 3, h: 2.6, label: s.label, ok: () => S.run && S.run.state === 'active' && S.run.id === m.id, fn: (p) => {
        if (s.face && facing(p.yaw, p.pos.x, p.pos.z, s.face[0], s.face[1]) > 0.6) { popup('FACE THE SUBJECT · দিকে ফিরুন', null); return; }
        if (s.face) flash();
        S.used[key] = true; ding();
      } });
    }
    waypoint();
    placeMarker();
    hudTick(true);
  }
  function waypoint() {
    const Mp = GPS(); if (!Mp) return;
    const run = S.run, m = run && M.byId[run.id], d = m && run.state === 'active' ? target(run, m) : null;
    safe('mis-gps', () => { if (d) Mp.setWaypoint(d.x, d.z); else Mp.clearWaypoint(); });
  }
  const WHY = { time: ['Out of time', 'সময় শেষ'], dead: ['You went down', 'আপনি পড়ে গেছেন'], vehicle: ['You left the vehicle', 'যান ছেড়ে দিয়েছেন'], abandon: ['Abandoned', 'বাতিল'] };
  function endRun(why) {
    const run = S.run, m = M.byId[run.id];
    if (S.useRm) { S.useRm(); S.useRm = null; }
    if (why === 'done') {
      const rw = rewardFor(m, PROG.done[m.id] || 0);
      PROG.done[m.id] = (PROG.done[m.id] || 0) + 1;
      if (!PROG.best[m.id] || run.t < PROG.best[m.id]) PROG.best[m.id] = Math.round(run.t * 10) / 10;
      const e = Econ();
      if (e && rw.money) safe('mis-econ', () => e.add(rw.money, 'mission ' + m.id));
      banner('MISSION PASSED · মিশন সফল', '+' + rw.xp + ' XP' + (e ? ' · ৳' + rw.money : '') + ' · ' + mmss(run.t));
      note('MISSION PASSED · মিশন সফল', m.title + ' · +' + rw.xp + ' XP' + (e ? ' · +৳' + rw.money : ''), 5, 1);
      S.bannerBusy = true; setTimeout(() => { if (S) S.bannerBusy = false; }, 2500);
      say(m.outro, m);
      S.run = null;
      award(rw.xp, 'MISSION');
      const Mp = GPS(); if (Mp) safe('mis-gps', () => Mp.clearWaypoint());
    } else {
      const w = WHY[why] || [why, ''];
      if (why === 'abandon') { S.run = null; popup('MISSION ABANDONED · মিশন বাতিল', null); const Mp = GPS(); if (Mp) safe('mis-gps', () => Mp.clearWaypoint()); }
      else {
        banner('MISSION FAILED · মিশন ব্যর্থ', w[0] + ' · ' + w[1] + ' · retry at ' + m.giver.en);
        S.failT = 40; // the retry offer stays on the HUD and the GPS for a while
        const Mp = GPS(); if (Mp) safe('mis-gps', () => Mp.setWaypoint(m.giver.at[0], m.giver.at[1]));
      }
    }
    writeSave();
    placeMarker();
    if (S) hudTick(true);
  }
  M.start = (id, force) => { // tests / screenshots: start a mission without walking to the giver
    if (!S || !M.byId[id]) return false;
    const m = M.byId[id];
    if (!force && (levelFor(PROG.xp).level < m.level || !hasNeeds(m))) return false;
    if (S.run && S.run.state === 'active') endRun('abandon');
    startRun(m); return true;
  };
  M.abandon = () => { if (S && S.run) endRun('abandon'); };

  // ---------- radar: the objective, badges close by, and the givers when the map module is missing ----------
  function radar(c, G, k) {
    if (!S) return;
    const yaw = G.player.yaw, sc = 1 / k;
    const dot = (x, z, fill, r, shape) => {
      c.save(); c.translate(x, z); c.rotate(-yaw); c.scale(sc, sc);
      c.fillStyle = fill; c.strokeStyle = 'rgba(0,0,0,.75)'; c.lineWidth = 1.5; c.beginPath();
      if (shape === 'diamond') { c.moveTo(0, -r); c.lineTo(r, 0); c.lineTo(0, r); c.lineTo(-r, 0); c.closePath(); } else c.arc(0, 0, r, 0, Math.PI * 2);
      c.fill(); c.stroke(); c.restore();
    };
    if (!(I.Map && I.Map.landmarks)) for (const gv of S.givers) dot(gv.x, gv.z, PROG.done[gv.m.id] ? '#7fb8d6' : '#ffb020', 5);
    if (S.badgeNear) { const b = S.badgeNear.b; dot(b.x, b.z, 'rgba(191,227,143,' + (0.45 + 0.4 * Math.sin(S.t * 5)) + ')', 3.5); }
    const run = S.run, m = run && run.state === 'active' ? M.byId[run.id] : null, d = m && target(run, m);
    if (d) dot(d.x, d.z, '#ffcf3b', 7, 'diamond');
  }

  // ---------- hook ----------
  function start(world) {
    stop();
    const G = world.G || VG.Game;
    PROG = readSave();
    S = { G, scene: world.scene, t: 0, geo: {}, mat: {}, mats: [], texs: [], removers: [], givers: [], run: null, used: {}, useRm: null,
      hudKey: '', hudT: 0, hudN: 0, failT: 0, noteT: 0, noteH: '', noteS: '', noteP: 0, foundSet: new Set(PROG.found), badgeNear: null, levelFlash: 0, econSync: false, bannerBusy: false };
    resolve();
    const root3 = new THREE.Group(); root3.name = 'misRoot'; world.scene.add(root3); S.root = root3;
    safe('mis-givers', () => buildGivers(root3));
    safe('mis-marker', () => buildMarker(root3));
    safe('mis-badges', () => buildBadges(root3));
    I.radarExtra = I.radarExtra || [];
    I.radarExtra.push(radar);
    hudTick(true);
  }
  function stop() {
    if (!S) return;
    if (S.useRm) S.useRm();
    for (const r of S.removers) safe('mis-stop', r);
    const i = I.radarExtra ? I.radarExtra.indexOf(radar) : -1; if (i >= 0) I.radarExtra.splice(i, 1);
    if (S.root && S.root.parent) S.root.parent.remove(S.root);
    for (const k in S.geo) S.geo[k].dispose();
    for (const k in S.mat) S.mat[k].dispose();
    for (const m of S.mats) m.dispose();
    for (const t of S.texs) t.dispose();
    if (S.badgeMesh && S.badgeMesh.dispose) S.badgeMesh.dispose();
    if (S.run && S.run.state === 'active') { const Mp = GPS(); if (Mp) safe('mis-gps', () => Mp.clearWaypoint()); }
    writeSave();
    S = null;
  }
  function tick(dt, real, G) {
    if (!S || !G.player) return;
    S.t += dt;
    S.levelFlash = Math.max(0, S.levelFlash - dt);
    if (S.noteT > 0 && (S.noteT -= real > 0 ? real : dt) <= 0) S.hudKey = '';
    // the economy may arrive after us: hand it the unlocks earned so far, once
    if (!S.econSync) { const e = Econ(); if (e && e.unlock) { S.econSync = true; for (const id of PROG.unlocked) safe('mis-econ', () => e.unlock(id)); } }
    // givers: only the close ones are drawn; they turn to face you
    const p = G.player.pos;
    for (const gv of S.givers) {
      const d = Math.hypot(gv.x - p.x, gv.z - p.z), vis = d < 260;
      if (gv.grp.visible !== vis) gv.grp.visible = vis;
      if (!vis) continue;
      const busy = S.run && S.run.state === 'active' && S.run.id !== gv.m.id;
      gv.mark.visible = !busy;
      gv.mark.material = levelFor(PROG.xp).level < gv.m.level ? S.mat.markLock : PROG.done[gv.m.id] ? S.mat.markDone : S.mat.markNew;
      gv.mark.position.y = 2.55 + Math.sin(S.t * 2.4 + gv.x) * 0.12; gv.mark.rotation.y = S.t * 1.6;
      gv.tag.visible = d < 45;
      if (d < 30) gv.fig.rotation.y = Math.atan2(p.x - gv.x, p.z - gv.z);
    }
    // the mission (a failed one is forgotten after a while; the giver still offers it)
    if (S.run && S.run.state === 'failed' && (S.failT -= dt) <= 0) {
      const g = S.run && M.byId[S.run.id].giver.at, Mp = GPS();
      S.run = null; S.hudKey = '';
      if (Mp && Mp.state && Mp.state.wp && g && Math.hypot(Mp.state.wp[0] - g[0], Mp.state.wp[1] - g[1]) < 2) safe('mis-gps', () => Mp.clearWaypoint());
    }
    const run = S.run;
    if (run && run.state === 'active') {
      const m = M.byId[run.id], ev = runTick(run, m, sense(), dt);
      if (ev === 'step') { popup('OBJECTIVE · ' + m.steps[run.step].en.toUpperCase(), null); ding(); onStep(); }
      else if (ev === 'cp') { ding(); waypoint(); placeMarker(); S.hudKey = ''; }
      else if (ev === 'done') endRun('done');
      else if (ev.indexOf('fail:') === 0) endRun(ev.slice(5));
      if (S && S.ring && S.ring.visible) S.ring.rotation.z = S.t * 0.6;
      if (S && S.beam && S.beam.visible) S.mat.beam.opacity = 0.16 + 0.08 * Math.sin(S.t * 3);
    }
    if (!S) return;
    if (S.badgeMesh) badgesTick(dt);
    S.hudT -= real > 0 ? real : dt;
    if (S.hudT <= 0 || ++S.hudN >= 8) { S.hudT = 0.2; S.hudN = 0; hudTick(false); } // 5 Hz, or every 8th frame on slow machines
  }
  I.hooks.push({ name: 'missions', start, stop, tick });

  // ---------- test / screenshot helpers ----------
  M.state = () => (S ? {
    level: levelFor(PROG.xp).level, xp: PROG.xp, found: PROG.found.length, badges: S.badges ? S.badges.length : 0,
    givers: S.givers.length, run: S.run ? { id: S.run.id, step: S.run.step, state: S.run.state, why: S.run.why || null } : null,
    near: S.badgeNear ? S.badgeNear.b.i : null,
  } : null);
  M.debugPick = (i) => { // tests / screenshots: pick up badge i where it lies
    if (!S || !S.badges) return null;
    const b = S.badges.find(o => o.i === i); if (!b || S.foundSet.has(i)) return null;
    pickBadge(b); S.badgeMesh.instanceMatrix.needsUpdate = true; hudTick(true); return M.state();
  };
  M._s = () => S;
})(typeof window !== 'undefined' ? window : globalThis);
