// Islands life (task 5): traffic on the roads, pedestrians on the sidewalks, the trouble level and the
// security / army response. Original designs; every name is invented.
//
// Pure part (also runs in node, see test/islands-life.test.js):
//   VG.Life.CAPS, capsFor(gfx, lite)                   hard caps per graphics preset (traffic, peds, responders)
//   VG.Life.makeLane(pts, o), pointAt(lane, s), project(lane, x, z), laneTarget(lane, s, dir, look, out)
//   VG.Life.lateral(x, z, ax, az, tx, tz)             signed offset to the LEFT of a travel direction
//   VG.Life.steerTo(yaw, x, z, tx, tz) -> -1..1, gapAhead(x, z, yaw, half, myLen, others, maxD),
//   VG.Life.followSpeed(cruise, gap), throttleFor(speed, target) -> {throttle, handbrake}
//   VG.Life.buildNet(roads, bridges) -> lanes with crossings (junc) and end links (Bangladesh: keep LEFT)
//   VG.Life.newTrouble(), troubleEvent(t, kind, now, x, z), troubleTick(t, dt, now, seen), troubleLevel(t)
//   VG.Life.RESPONSE, response(level, gfx, lite) -> {police, army, heli}; ringOk(...), pickRing(...)
// Runtime (browser, Islands hook "life"):
//   AI traffic (car, CNG, rickshaw, microbus, pickup) spawned and removed in a ring out of sight; drives on the
//   left, follows at a gap, stops and honks, turns at crossings, crosses bridges. Taking a traffic car (use key)
//   throws its driver out, who runs off.
//   Pedestrians (instanced, 4 draw calls for all of them) walk the sidewalks, idle, flee from gunfire, explosions
//   and cars, ragdoll when killed (VG.IslandPhys.ragdoll) and talk Chittagonian (VG.IslandSound.say).
//   Trouble 0-5 (stars under the radar): 1-3 police on foot and in cars with light bars, 4 army squads in jeeps
//   from the base's direction, 5 an attack helicopter when air.js defines one. Responders are VG.Bot soldiers
//   (existing AI, straight-line movement instead of the compound's nav grid). Dying resets the level; with no
//   saved safehouse you wake up at the nearest hospital.
//   VG.Life.state() -> counts for tests and screenshots; VG.Life.setTrouble(level); VG.Life.sim(seconds)
(function (root) {
  const VG = root.VG = root.VG || {};
  const I = VG.Islands = VG.Islands || {};
  I.hooks = I.hooks || [];
  const L = VG.Life = VG.Life || {};
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  // =====================================================================================================
  // pure
  // =====================================================================================================
  // hard caps per preset (gfx 0 Low .. 3 Ultra); pedView: peds drawn up to this distance (m)
  const CAPS = [
    { traffic: 10, peds: 14, resp: 6, pedView: 70 },
    { traffic: 18, peds: 24, resp: 8, pedView: 90 },
    { traffic: 26, peds: 34, resp: 10, pedView: 110 },
    { traffic: 34, peds: 40, resp: 12, pedView: 130 },
  ];
  // Phone (lightest): gfx 0 + settings.lite
  const CAPS_LITE = { traffic: 5, peds: 8, resp: 4, pedView: 50 };
  const capsFor = (gfx, lite) => (lite ? CAPS_LITE : CAPS[clamp(Math.round(+gfx || 0), 0, 3)]);

  // ---------- lanes: a road polyline with arc length ----------
  function makeLane(pts, o) {
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const a = pts[0], b = pts[pts.length - 1];
    const closed = pts.length > 3 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 1;
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
    return Object.assign({ id: 0, pts, cum, len: cum[cum.length - 1], closed, width: 8, kind: 'road', junc: [], links: [[], []], box: [x0, z0, x1, z1] }, o || {});
  }
  function segAt(lane, s) {
    const c = lane.cum;
    let lo = 0, hi = c.length - 2;
    if (s <= 0) return 0;
    if (s >= c[hi]) return hi;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (c[m] <= s) lo = m; else hi = m - 1; }
    return lo;
  }
  const normS = (lane, s) => (lane.closed ? ((s % lane.len) + lane.len) % lane.len : clamp(s, 0, lane.len));
  // [x, z, tx, tz]: the point at arc length s and the unit tangent (direction of increasing s)
  function pointAt(lane, s, out) {
    out = out || [0, 0, 0, 0];
    s = normS(lane, s);
    const i = segAt(lane, s), a = lane.pts[i], b = lane.pts[i + 1], sl = lane.cum[i + 1] - lane.cum[i] || 1, t = (s - lane.cum[i]) / sl;
    out[0] = a[0] + (b[0] - a[0]) * t; out[1] = a[1] + (b[1] - a[1]) * t;
    out[2] = (b[0] - a[0]) / sl; out[3] = (b[1] - a[1]) / sl;
    return out;
  }
  // nearest arc length to (x, z) and the distance to the centreline
  function project(lane, x, z) {
    let bs = 0, bd = 1e18;
    const P = lane.pts;
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1], ex = b[0] - a[0], ez = b[1] - a[1], l2 = ex * ex + ez * ez || 1;
      const t = clamp(((x - a[0]) * ex + (z - a[1]) * ez) / l2, 0, 1);
      const px = a[0] + ex * t - x, pz = a[1] + ez * t - z, d = px * px + pz * pz;
      if (d < bd) { bd = d; bs = lane.cum[i] + t * (lane.cum[i + 1] - lane.cum[i]); }
    }
    return { s: bs, d: Math.sqrt(bd) };
  }
  // signed distance to the left of a travel direction (tx, tz) through (ax, az); left of (tx, tz) is (tz, -tx)
  // (three.js, y up: facing -z the right hand is +x)
  const lateral = (x, z, ax, az, tx, tz) => (x - ax) * tz - (z - az) * tx;
  // where a driver aims: `look` metres ahead along the travel direction, in the middle of the LEFT half
  const tmpP = [0, 0, 0, 0];
  function laneTarget(lane, s, dir, look, out) {
    out = out || [0, 0];
    const p = pointAt(lane, s + dir * look, tmpP), tx = p[2] * dir, tz = p[3] * dir, off = lane.width / 4;
    out[0] = p[0] + tz * off; out[1] = p[1] - tx * off;
    return out;
  }
  // steering input (+1 = full right, as the D key) toward a point
  function steerTo(yaw, x, z, tx, tz) {
    const want = Math.atan2(-(tx - x), -(tz - z));
    return clamp(-wrapA(want - yaw) * 2.4, -1, 1);
  }
  // free distance ahead inside a corridor of half width `half`; others: [{x, z, r (radius)}]; L.gapWho = the
  // obstacle that set the gap
  function gapAhead(x, z, yaw, half, myLen, others, maxD) {
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    let gap = maxD;
    L.gapWho = null;
    for (let i = 0; i < others.length; i++) {
      const o = others[i], dx = o.x - x, dz = o.z - z;
      const along = dx * fx + dz * fz;
      if (along <= 0 || along > maxD + o.r + myLen) continue;
      const lat = Math.abs(dx * -fz + dz * fx);
      if (lat > half + o.r) continue;
      const g = along - myLen / 2 - o.r;
      if (g < gap) { gap = g; L.gapWho = o; }
    }
    return Math.max(0, gap);
  }
  // the speed that still stops 4 m short of an obstacle at a comfortable 4 m/s²
  const followSpeed = (cruise, gap) => Math.min(cruise, Math.sqrt(Math.max(0, 2 * 4 * (gap - 4))));
  function throttleFor(speed, target) {
    const d = target - speed;
    if (target < 0.3 && speed < 0.8) return { throttle: 0, handbrake: true };
    if (d > 0.3) return { throttle: clamp(d / 3, 0.25, 1), handbrake: false };
    if (d < -0.6 && speed > 0.5) return { throttle: clamp(d / 3, -1, -0.15), handbrake: false };
    return { throttle: 0, handbrake: false };
  }

  // ---------- the road network ----------
  function segInter(a, b, c, d) { // segments ab, cd -> [t, u] or null
    const rx = b[0] - a[0], rz = b[1] - a[1], sx = d[0] - c[0], sz = d[1] - c[1];
    const den = rx * sz - rz * sx;
    if (Math.abs(den) < 1e-9) return null;
    const qx = c[0] - a[0], qz = c[1] - a[1];
    const t = (qx * sz - qz * sx) / den, u = (qx * rz - qz * rx) / den;
    return t >= -1e-6 && t <= 1 + 1e-6 && u >= -1e-6 && u <= 1 + 1e-6 ? [t, u] : null;
  }
  function buildNet(roads, bridges) {
    const lanes = roads.map((r, i) => makeLane(r.pts, { id: i, width: r.width, kind: r.kind || 'road', island: r.island }));
    for (const br of bridges || []) {
      const pa = br.axis === 'x' ? [br.a, br.c] : [br.c, br.a], pb = br.axis === 'x' ? [br.b, br.c] : [br.c, br.b];
      const n = Math.max(2, Math.ceil(Math.abs(br.b - br.a) / 20)), pts = [];
      for (let k = 0; k <= n; k++) pts.push([pa[0] + (pb[0] - pa[0]) * k / n, pa[1] + (pb[1] - pa[1]) * k / n]);
      lanes.push(makeLane(pts, { id: lanes.length, width: 14, kind: 'bridge', island: br.from, bridge: br.id }));
    }
    // crossings: a spatial hash of segments, then every pair from two different lanes in a cell
    const CELL = 30, cells = new Map();
    for (const ln of lanes) for (let i = 0; i < ln.pts.length - 1; i++) {
      const a = ln.pts[i], b = ln.pts[i + 1];
      const i0 = Math.floor(Math.min(a[0], b[0]) / CELL), i1 = Math.floor(Math.max(a[0], b[0]) / CELL);
      const k0 = Math.floor(Math.min(a[1], b[1]) / CELL), k1 = Math.floor(Math.max(a[1], b[1]) / CELL);
      for (let x = i0; x <= i1; x++) for (let z = k0; z <= k1; z++) {
        const key = x * 100000 + z; let c = cells.get(key); if (!c) cells.set(key, c = []); c.push([ln, i]);
      }
    }
    const seen = new Set();
    for (const c of cells.values()) for (let p = 0; p < c.length; p++) for (let q = p + 1; q < c.length; q++) {
      const [A, i] = c[p], [B, j] = c[q];
      if (A === B) continue;
      const key = A.id < B.id ? A.id + ':' + i + ':' + B.id + ':' + j : B.id + ':' + j + ':' + A.id + ':' + i;
      if (seen.has(key)) continue; seen.add(key);
      const r = segInter(A.pts[i], A.pts[i + 1], B.pts[j], B.pts[j + 1]);
      if (!r) continue;
      const sa = A.cum[i] + r[0] * (A.cum[i + 1] - A.cum[i]), sb = B.cum[j] + r[1] * (B.cum[j + 1] - B.cum[j]);
      if (!A.junc.some(J => J.to === B.id && Math.abs(J.s - sa) < 8)) A.junc.push({ s: sa, to: B.id, ts: sb });
      if (!B.junc.some(J => J.to === A.id && Math.abs(J.s - sb) < 8)) B.junc.push({ s: sb, to: A.id, ts: sa });
    }
    for (const ln of lanes) ln.junc.sort((a, b) => a.s - b.s);
    // dead ends: continue on a road (or bridge) that starts near this end, or join a road that passes close by
    for (const ln of lanes) {
      if (ln.closed) continue;
      for (let e = 0; e < 2; e++) {
        const P = e ? ln.pts[ln.pts.length - 1] : ln.pts[0];
        for (const o of lanes) {
          if (o === ln) continue;
          const oa = o.pts[0], ob = o.pts[o.pts.length - 1];
          const da = Math.hypot(oa[0] - P[0], oa[1] - P[1]), db = Math.hypot(ob[0] - P[0], ob[1] - P[1]);
          const reach = ln.kind === 'bridge' || o.kind === 'bridge' ? 60 : 14;
          if (!o.closed && Math.min(da, db) < reach) { ln.links[e].push({ to: o.id, ts: da < db ? 0 : o.len, dir: da < db ? 1 : -1 }); continue; }
          const pr = project(o, P[0], P[1]);
          if (pr.d < 8 && (o.closed || (pr.s > 3 && pr.s < o.len - 3))) ln.links[e].push({ to: o.id, ts: pr.s, dir: 0 });
        }
      }
    }
    return lanes;
  }

  // ---------- trouble ----------
  // gains per event and the level each kind of event can push you to on its own (shooting the air: 1 star)
  const T_GAIN = { shot: 0.35, shotNear: 1, carjack: 0.7, hitCar: 0.25, hurtCiv: 1.1, killCiv: 1.5, hitLaw: 0.6, killLaw: 1.1, wreck: 1.1 };
  const T_CAP = { shot: 1.99, shotNear: 2.99, carjack: 1.99, hitCar: 1.99, hurtCiv: 5.99, killCiv: 5.99, hitLaw: 5.99, killLaw: 5.99, wreck: 4.99 };
  const newTrouble = () => ({ heat: 0, lastSeen: -1e9, lastShot: -1e9, cool: false, x: 0, z: 0, changed: -1e9 });
  const troubleLevel = (t) => Math.min(5, Math.floor(t.heat + 1e-9));
  const troubleGrace = (level) => 8 + level * 3; // seconds out of sight before the stars start to fade
  const T_FADE = 6; // seconds per star while fading
  function troubleEvent(t, kind, now, x, z) {
    let g = T_GAIN[kind];
    if (!g) return troubleLevel(t);
    if (kind === 'shot' || kind === 'shotNear') { if (now - t.lastShot < 3) g *= 0.05; t.lastShot = now; }
    const before = troubleLevel(t), cap = T_CAP[kind];
    if (t.heat < cap) t.heat = Math.min(cap, t.heat + g);
    t.heat = Math.min(5.99, t.heat);
    t.lastSeen = now; // somebody saw it and called it in
    if (x !== undefined) { t.x = x; t.z = z; }
    if (troubleLevel(t) !== before) t.changed = now;
    return troubleLevel(t);
  }
  function troubleTick(t, dt, now, seen, x, z) {
    if (seen) { t.lastSeen = now; if (x !== undefined) { t.x = x; t.z = z; } }
    const lv = troubleLevel(t);
    t.cool = lv > 0 && now - t.lastSeen > troubleGrace(lv);
    if (t.heat > 0 && (t.cool || lv === 0)) {
      t.heat = Math.max(0, t.heat - dt / T_FADE);
      if (troubleLevel(t) !== lv) t.changed = now;
    }
    return troubleLevel(t);
  }
  function troubleReset(t) { t.heat = 0; t.cool = false; t.lastSeen = -1e9; t.changed = -1e9; }

  // ---------- response per level ----------
  const RESPONSE = [
    { police: 0, army: 0, heli: 0 },
    { police: 2, army: 0, heli: 0 },
    { police: 4, army: 0, heli: 0 },
    { police: 6, army: 0, heli: 0 },
    { police: 4, army: 6, heli: 0 },
    { police: 2, army: 8, heli: 1 },
  ];
  // units on foot per level, within the preset's cap (the army keeps at least one squad from level 4)
  function response(level, gfx, lite) {
    const r = Object.assign({}, RESPONSE[clamp(level | 0, 0, 5)]), cap = capsFor(gfx, lite).resp;
    while (r.police + r.army > cap) { if (r.police > 0 && (level >= 4 || r.army === 0)) r.police--; else r.army--; }
    return r;
  }
  const SQUAD = { police: 2, army: 4 };

  // ---------- spawn ring ----------
  // (x, z) is a good place to spawn something: between minR and maxR from the player and outside the view cone
  function ringOk(px, pz, fx, fz, x, z, o) {
    const dx = x - px, dz = z - pz, d = Math.hypot(dx, dz);
    if (d < o.minR || d > o.maxR) return false;
    if (o.anyView) return true;
    return (dx * fx + dz * fz) / d < o.cosView;
  }
  function pickRing(cands, px, pz, fx, fz, o) {
    for (let i = 0; i < cands.length; i++) if (ringOk(px, pz, fx, fz, cands[i][0], cands[i][1], o)) return i;
    return -1;
  }

  Object.assign(L, {
    CAPS, CAPS_LITE, capsFor, makeLane, pointAt, project, lateral, laneTarget, steerTo, gapAhead, followSpeed, throttleFor, buildNet, segAt,
    newTrouble, troubleEvent, troubleTick, troubleLevel, troubleReset, troubleGrace, T_GAIN, T_CAP, T_FADE, RESPONSE, response, SQUAD, ringOk, pickRing,
  });

  if (typeof root.THREE === 'undefined' || !root.document) return; // node: pure logic only

  // =====================================================================================================
  // runtime (browser)
  // =====================================================================================================
  const THREE = root.THREE;
  const V3 = THREE.Vector3;
  let S = null; // the running session
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const say = (x, pos) => { if (VG.IslandSound && VG.IslandSound.say) VG.safe('life-say', () => VG.IslandSound.say(x, pos)); };
  const groundY = (x, z, y) => (VG.Phys && VG.Phys.groundAt ? VG.Phys.groundAt(x, z, y) : I.groundAt(x, z, y));

  const SCARED = [
    { who: 'passer', bn: 'পালাও! গুলি গরের!', en: "Run! Someone's shooting!" },
    { who: 'passer', bn: 'আল্লাহ গো, বাঁচাও!', en: 'Oh God, help!' },
    { who: 'passer', bn: 'ইবা পাগল অই গেইয়ে না কী!', en: 'Has this one gone mad?' },
    { who: 'passer', bn: 'সর, সর! গাড়ি আইয়ের!', en: 'Move, move! A car is coming!' },
  ];
  const POLICE = { bn: 'পুলিশ', en: 'Police' }, ARMY = { bn: 'সেনা', en: 'Army' };
  const LAW_BARK = {
    police: [{ who: POLICE, bn: 'থামো! পুলিশ!', en: 'Stop! Police!' }, { who: POLICE, bn: 'অস্ত্র নামাও, হাত উপরে!', en: 'Drop the weapon, hands up!' }],
    army: [{ who: ARMY, bn: 'চারদিক ঘিরি ফেলো!', en: 'Surround the area!' }, { who: ARMY, bn: 'লক্ষ্য দেখা যার, গুলি চালাও!', en: 'Target in sight, open fire!' }],
  };
  // traffic mix per island
  const MIX = {
    city: [['car', 0.25], ['cng', 0.28], ['rickshaw', 0.17], ['van', 0.03], ['bicycle', 0.02], ['microbus', 0.1], ['pickup', 0.1], ['luxsuv', 0.02], ['offroader', 0.015], ['hypercar', 0.008], ['racecar', 0.007]],
    port: [['pickup', 0.35], ['microbus', 0.15], ['car', 0.15], ['cng', 0.2], ['rickshaw', 0.07], ['van', 0.08]],
    airport: [['car', 0.34], ['microbus', 0.3], ['cng', 0.3], ['luxsuv', 0.03], ['hypercar', 0.01], ['racecar', 0.01], ['offroader', 0.01]],
    beach: [['cng', 0.4], ['rickshaw', 0.35], ['car', 0.21], ['offroader', 0.02], ['luxsuv', 0.01], ['hypercar', 0.005], ['racecar', 0.005]],
    jungle: [['jeep', 0.6], ['pickup', 0.4]],
    village: [['rickshaw', 0.4], ['cng', 0.42], ['van', 0.12], ['bicycle', 0.06]],
    army: [['jeep', 0.7], ['pickup', 0.3]],
  };
  const ROAD_SPEED = { avenue: 15, street: 12, ring: 17, spoke: 12, bridge: 17, road: 12 };
  const SHIRTS = [0xd9d4c4, 0x3c6e9e, 0xb8402e, 0x2e7d55, 0xe0b23a, 0x6b4d8a, 0xf2efe8, 0x8a5a3a, 0x2a2f3a, 0xc76f9a, 0x4fa3a5];
  const LEGS = [0x2b4a7a, 0x3a5a3a, 0x24242a, 0x5b4a3a, 0x7a2e3a, 0x2f5f8f, 0x6d6a60, 0x1f3550];
  const SKIN = [0x9c6b4c, 0x7a5038, 0xb07c5a, 0x8d5f43, 0x6b4630];

  // ---------- small helpers ----------
  const tmpD = new V3();
  function camInfo(G) {
    const c = G.camera, d = tmpD.set(0, 0, -1).applyQuaternion(c.quaternion);
    const l = Math.hypot(d.x, d.z) || 1;
    return { x: c.position.x, z: c.position.z, fx: d.x / l, fz: d.z / l };
  }
  // roughly on screen: in front of the camera (or right next to it)
  function inView(x, z, slack) {
    const c = S.cam, dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz);
    if (d < (slack || 12)) return true;
    return (dx * c.fx + dz * c.fz) / d > 0.3 && d < 700;
  }
  function lanesNear(x, z, r, filter) {
    const out = [];
    for (const ln of S.net) {
      const b = ln.box;
      if (x < b[0] - r || x > b[2] + r || z < b[1] - r || z > b[3] + r) continue;
      if (filter && !filter(ln)) continue;
      out.push(ln);
    }
    return out;
  }
  // a random point on a lane in a ring around the player, outside the player's and the camera's view
  function ringPoint(minR, maxR, filter, anyView, bias) {
    const at = S.at, near = lanesNear(at.x, at.z, maxR, filter);
    if (!near.length) return null;
    const o = { minR, maxR, cosView: 0.25, anyView };
    for (let k = 0; k < 24; k++) {
      const ln = pick(near), s = Math.random() * ln.len, p = pointAt(ln, s, []);
      if (!ringOk(at.x, at.z, S.cam.fx, S.cam.fz, p[0], p[1], o)) continue;
      if (bias && (p[0] - at.x) * bias[0] + (p[1] - at.z) * bias[1] < 0.3 * Math.hypot(p[0] - at.x, p[1] - at.z)) continue;
      if (!anyView && inView(p[0], p[1], minR * 0.8)) continue;
      return { lane: ln, s, x: p[0], z: p[1], tx: p[2], tz: p[3] };
    }
    return null;
  }

  // ---------- audio: a horn from a traffic vehicle ----------
  function honk(v) {
    const A = VG.Audio, ctx = A && A.ctx && A.ctx();
    if (!ctx || !A.bus) return;
    const d = Math.hypot(v.pos.x - S.cam.x, v.pos.z - S.cam.z), k = clamp(1 - d / 70, 0, 1);
    if (k <= 0) return;
    VG.safe('honk', () => {
      const t = ctx.currentTime, g = ctx.createGain(), lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 1600; g.connect(lp); lp.connect(A.bus());
      const bell = v.kind === 'rickshaw', f = v.kind === 'cng' ? 540 : bell ? 2300 : 390;
      for (const m of bell ? [1] : [1, 1.26]) { const o = ctx.createOscillator(); o.type = bell ? 'sine' : 'square'; o.frequency.value = f * m; o.connect(g); o.start(t); o.stop(t + 0.5); }
      g.gain.setValueAtTime(0.045 * k, t); g.gain.setTargetAtTime(0, t + 0.3, 0.05);
    });
  }

  // =====================================================================================================
  // traffic
  // =====================================================================================================
  // obstacles every driver looks at this frame: vehicles, the player, pedestrians, responders on foot
  // (pooled entries, refilled every frame: nothing keeps one past the frame; sp = the vehicle's speed, set by
  // pedsTick once for all pedestrians)
  function obstacle(i, x, z, r, v, player, ped) {
    const P = S.obsPool;
    let o = P[i];
    if (!o) o = P[i] = { x: 0, z: 0, r: 0, v: null, player: false, ped: null, sp: 0 };
    o.x = x; o.z = z; o.r = r; o.v = v; o.player = player; o.ped = ped; o.sp = 0;
    S.obs.push(o);
  }
  function buildObstacles() {
    const out = S.obs; out.length = 0;
    if (!S.obsPool) S.obsPool = [];
    const V = VG.Vehicles, G = S.G, p = G.player, ax = S.at.x, az = S.at.z;
    let n = 0;
    for (const v of V.list) {
      if (v.removed || v.spec.boat || v.aiPilot || (v.spec.air && !v.onGround)) continue;
      if (Math.abs(v.pos.x - ax) > 360 || Math.abs(v.pos.z - az) > 360) continue;
      obstacle(n++, v.pos.x, v.pos.z, (v.spec.len + v.spec.wid) / 4 + 0.3, v, v === G.driving, null);
    }
    if (p.alive && !G.driving) obstacle(n++, p.pos.x, p.pos.z, 0.6, null, true, null);
    for (const pd of S.peds) if (pd.mode !== 'dead' && pd.near) obstacle(n++, pd.pos.x, pd.pos.z, 0.45, null, false, pd);
    for (const b of S.law) if (b.alive) obstacle(n++, b.pos.x, b.pos.z, 0.5, null, false, null);
    return out;
  }
  function pickKind(isl) {
    const mix = MIX[isl] || MIX.city;
    let r = Math.random();
    for (const [k, w] of mix) { r -= w; if (r <= 0) return k; }
    return mix[0][0];
  }
  // take control of a vehicle: its own update is muted while the AI drives (the vehicles hook would otherwise
  // step it a second time with no input); the player can still take it (v.driver set by the enter flow)
  function adopt(v, ai) {
    ai.v = v; ai.orig = v.update; v.lifeAI = ai;
    v.update = (dt, inp) => (v.lifeAI && !v.driver ? 0 : ai.orig(dt, inp));
    if (v.park) { VG.Phys.remove(v.park); v.park = null; }
    return ai;
  }
  function release(ai) {
    const v = ai.v;
    if (!v) return;
    if (v.lifeAI === ai) v.lifeAI = null;
    if (v.update !== ai.orig) v.update = ai.orig;
  }
  function cruiseOf(v, lane) {
    const lim = ROAD_SPEED[lane.kind] || 12;
    if (v.kind === 'rickshaw' || v.kind === 'van') return 4.2;
    if (v.kind === 'bicycle') return 6;
    if (v.kind === 'cng') return Math.min(10.5, lim);
    return Math.min(v.spec.max * 0.7, lim);
  }
  function spawnVehicle(kind, at, dir, extra) {
    const V = VG.Vehicles;
    const tx = at.tx * dir, tz = at.tz * dir, off = at.lane.width / 4;
    const x = at.x + tz * off, z = at.z - tx * off, y = groundY(x, z);
    if (I.heightAt(x, z) < 0.4 && I.deckAt(x, z) === null) return null;
    if (!VG.Phys.fits(x, y + 0.35, z, 1.2, 1.5)) return null;
    for (const o of V.list) if (Math.hypot(o.pos.x - x, o.pos.z - z) < 12) return null;
    const v = V.spawn(kind, x, y, z, Math.atan2(-tx, -tz), { seed: (Math.random() * 1000) | 0 });
    if (!v) return null;
    const ai = adopt(v, Object.assign({ lane: at.lane, s: at.s, dir, next: null, ignore: null, stuck: 0, honkT: 0, block: 0, panic: 0, born: S.t, slot: (S.slotN = (S.slotN || 0) + 1) & 1, acc: 0 }, extra || {}));
    const sp = cruiseOf(v, at.lane) * 0.7;
    v.vx = -Math.sin(v.yaw) * sp; v.vz = -Math.cos(v.yaw) * sp; v.speed = sp;
    return ai;
  }
  function spawnTraffic(initial) {
    const at = ringPoint(initial ? (S.fillR ? 12 : 45) : 120, initial ? (S.fillR || 240) : 250, (ln) => ln.len > 40, initial);
    if (!at) return;
    let kind = pickKind(at.lane.island || 'city');
    if (at.lane.kind === 'bridge' && (kind === 'rickshaw' || kind === 'van' || kind === 'bicycle')) kind = 'cng';
    const ai = spawnVehicle(kind, at, Math.random() < 0.5 ? 1 : -1, { traffic: true });
    if (ai) S.traffic.push(ai);
  }
  // decide what to do at the next crossing or dead end; greedy toward a goal for responders
  function planAhead(ai, look) {
    const lane = ai.lane, s = ai.s, dir = ai.dir;
    if (ai.next) return;
    for (const j of lane.junc) {
      const rem = (j.s - s) * dir;
      if (rem < 3 || rem > look) continue;
      if (ai.ignore === j) continue;
      const to = S.net[j.to];
      const opts = [];
      for (const d of [1, -1]) { const room = d > 0 ? to.len - j.ts : j.ts; if (to.closed || room > 35) opts.push(d); }
      if (!opts.length) { ai.ignore = j; continue; }
      let turn = 0;
      if (ai.goal) { // the way that points at the goal best (straight on counts too)
        const here = pointAt(lane, j.s, []), sx = here[2] * dir, sz = here[3] * dir;
        const gx = ai.goal.x - here[0], gz = ai.goal.z - here[1], gl = Math.hypot(gx, gz) || 1;
        let best = (sx * gx + sz * gz) / gl + 0.15;
        for (const d of opts) { const tp = pointAt(to, j.ts, []), sc = (tp[2] * d * gx + tp[3] * d * gz) / gl; if (sc > best) { best = sc; turn = d; } }
      } else if (Math.random() < (lane.kind === 'ring' ? 0.25 : 0.4)) turn = pick(opts);
      if (turn) { ai.next = { at: j.s, lane: to, s: j.ts, dir: turn }; return; }
      ai.ignore = j; // straight on
    }
    if (!lane.closed) {
      const endS = dir > 0 ? lane.len : 0, rem = (endS - s) * dir;
      if (rem < look) {
        const links = lane.links[dir > 0 ? 1 : 0];
        if (links.length) {
          let lk = pick(links);
          if (ai.goal && links.length > 1) {
            let bs = -1e9;
            for (const c of links) { const to = S.net[c.to], p = pointAt(to, c.ts + (c.dir || 1) * 30, []); const sc = -Math.hypot(p[0] - ai.goal.x, p[1] - ai.goal.z); if (sc > bs) { bs = sc; lk = c; } }
          }
          const to = S.net[lk.to];
          let d = lk.dir;
          if (!d) { const opts = [1, -1].filter(q => to.closed || (q > 0 ? to.len - lk.ts : lk.ts) > 30); d = opts.length ? pick(opts) : 1; }
          ai.next = { at: endS, lane: to, s: lk.ts, dir: d };
        } else ai.next = { at: endS, lane, s: endS, dir: -dir, uturn: true }; // turn around
      }
    }
  }
  const tgt = [0, 0];
  function remTo(ai) {
    let rem = (ai.next.at - ai.s) * ai.dir;
    if (ai.lane.closed) { rem = ((rem % ai.lane.len) + ai.lane.len) % ai.lane.len; if (rem > ai.lane.len - 5) rem = -1; }
    return rem;
  }
  function driveTarget(ai, look) {
    const n = ai.next;
    if (n) {
      const rem = remTo(ai);
      if (rem < look) return laneTarget(n.lane, n.s, n.dir, Math.max(3, look - Math.max(0, rem)), tgt);
    }
    return laneTarget(ai.lane, ai.s, ai.dir, look, tgt);
  }
  function switchIfPassed(ai) {
    const n = ai.next;
    if (!n) return;
    if (remTo(ai) > 1.5) return;
    if (n.uturn) { // wait until the nose has come round
      const v = ai.v, p = pointAt(ai.lane, ai.s, []), fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
      if ((fx * p[2] + fz * p[3]) * n.dir < 0.3) return;
    }
    ai.lane = n.lane; ai.dir = n.dir; ai.s = project(n.lane, ai.v.pos.x, ai.v.pos.z).s; ai.next = null; ai.ignore = null;
  }
  // one AI driver step
  function drive(ai, dt) {
    const v = ai.v;
    ai.s = project(ai.lane, v.pos.x, v.pos.z).s;
    switchIfPassed(ai);
    const sp = v.speed, look = clamp(5 + Math.abs(sp) * 0.75, 6, 16);
    planAhead(ai, look + 25);
    const t = driveTarget(ai, look);
    const steer = steerTo(v.yaw, v.pos.x, v.pos.z, t[0], t[1]);
    let cruise = ai.cruise || cruiseOf(v, ai.lane);
    if (ai.panic > 0) { ai.panic -= dt; cruise = Math.min(v.spec.max * 0.85, cruise * 1.5); }
    if (ai.next && (ai.next.uturn || ai.next.lane !== ai.lane) && remTo(ai) < 30) cruise = Math.min(cruise, ai.next.uturn ? 3 : 7);
    cruise = Math.max(Math.min(cruise, 16 - Math.abs(steer) * 10), 2.5);
    // following: anything in the corridor ahead
    if (ai.ignoreCars > 0) ai.ignoreCars -= dt;
    const list = S.obsTmp || (S.obsTmp = []), ign = ai.ignoreCars > 0; // (one array for every driver: no garbage)
    list.length = 0;
    for (let i = 0; i < S.obs.length; i++) { const o = S.obs[i]; if (o.v !== v && !(ign && o.v)) list.push(o); }
    const gap = gapAhead(v.pos.x, v.pos.z, v.yaw, v.spec.wid / 2 + 0.25, v.spec.len, list, 40);
    const who = L.gapWho;
    let target = followSpeed(cruise, gap);
    if (ai.stop) target = 0;
    const inp = throttleFor(sp, target);
    inp.steer = steer;
    ai.orig(dt, inp);
    // blocked by the player: wait, then honk
    if (who && who.player && sp < 1.5 && target < 1) { ai.block += dt; if (ai.block > 1.2 && S.t > ai.honkT) { ai.honkT = S.t + rnd(2.5, 5); honk(v); } } else ai.block = 0;
    // stuck (a jam at a crossing, a wall): ignore other cars for a moment; given up on when out of sight
    if (!ai.stop && Math.abs(v.speed) < 0.4) ai.stuck += dt; else ai.stuck = Math.max(0, ai.stuck - dt * 2);
    if (ai.stuck > 5 && !(who && who.player)) ai.ignoreCars = 2;
  }
  function dropTraffic(ai, remove) {
    const i = S.traffic.indexOf(ai);
    if (i >= 0) S.traffic.splice(i, 1);
    release(ai);
    if (remove && ai.v && !ai.v.removed && !ai.v.driver) VG.Vehicles.remove(ai.v);
  }
  function trafficTick(dt) {
    const G = S.G, cap = S.caps.traffic;
    const all = S.trafficTmp || (S.trafficTmp = []); // a copy (drivers drop out of S.traffic on the way), no garbage
    all.length = 0; for (let i = 0; i < S.traffic.length; i++) all.push(S.traffic[i]);
    for (const ai of all) {
      const v = ai.v;
      if (!v || v.removed) { dropTraffic(ai, false); continue; }
      if (v.driver || v === G.driving) { dropTraffic(ai, false); continue; } // the player took it
      if (v.health <= 0 || v.sunk) { dropTraffic(ai, false); S.wrecks.push(v); continue; }
      const d = Math.hypot(v.pos.x - S.at.x, v.pos.z - S.at.z), vis = inView(v.pos.x, v.pos.z), seen = vis || d < 140;
      if (d > 330 || (ai.stuck > 9 && !vis)) { dropTraffic(ai, true); continue; }
      if (d > 260 && !vis) { ai.far = (ai.far || 0) + dt; if (ai.far > 4) { dropTraffic(ai, true); continue; } } else ai.far = 0;
      // out of sight and over 140 m away: drives at 30 Hz (every other frame, half of them each frame, with the
      // time it missed); nearby or in view: every frame
      ai.acc = (ai.acc || 0) + dt;
      if (!seen && ((S.frameN + (ai.slot || 0)) & 1)) continue;
      drive(ai, ai.acc); ai.acc = 0;
    }
    S.frameN = (S.frameN || 0) + 1;
    // wrecks and cars left behind go away out of sight
    for (const v of S.wrecks.slice()) {
      if (v.removed) { S.wrecks.splice(S.wrecks.indexOf(v), 1); continue; }
      if (!v.driver && Math.hypot(v.pos.x - S.at.x, v.pos.z - S.at.z) > 300 && !inView(v.pos.x, v.pos.z)) { S.wrecks.splice(S.wrecks.indexOf(v), 1); VG.Vehicles.remove(v); }
    }
    if (S.traffic.length < cap && S.t > S.trafficT) { S.trafficT = S.t + (S.traffic.length < cap / 2 ? 0.2 : 0.6); spawnTraffic(false); }
  }
  // the player takes a traffic car: the driver jumps out and runs
  function onEnter(v) {
    const ai = v.lifeAI;
    if (!ai) return;
    const law = !!ai.lawCar;
    if (ai.traffic) dropTraffic(ai, false); else { release(ai); const i = S.lawCars.indexOf(ai); if (i >= 0) S.lawCars.splice(i, 1); }
    S.wrecks.push(v);
    if (law) { troubleAdd('carjack'); return; }
    const p = S.G.player, rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw), side = v.spec.wid / 2 + 0.8;
    const pd = spawnPed(v.pos.x - rx * side, v.pos.z - rz * side, null, true);
    if (pd) { fleePed(pd, p.pos.x, p.pos.z, 9); say(SCARED[2], pd.pos); }
    troubleAdd('carjack');
  }

  // =====================================================================================================
  // pedestrians
  // =====================================================================================================
  // low-poly people: every part is white or a shade of grey in its vertex colours, multiplied by the instance's
  // colour (shirt, skin, trousers), so the whole crowd draws in four calls
  function pedMeshes(scene, cap) {
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, vertexColors: true });
    const skinMat = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0, vertexColors: true });
    const W = [1, 1, 1], D = [0.13, 0.13, 0.13];
    const box = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
    const taper = (g, y0, k) => { const pa = g.attributes.position; for (let i = 0; i < pa.count; i++) if (pa.getY(i) < y0) { pa.setX(i, pa.getX(i) * k); pa.setZ(i, pa.getZ(i) * (0.5 + k / 2)); } return g; };
    // shirt: chest wider than the waist, short sleeves, a collar line
    const torso = I.mergeColored([
      [taper(box(0.4, 0.56, 0.22, 0, 1.17, 0), 1.17, 0.84), W],
      [box(0.13, 0.17, 0.17, -0.25, 1.36, 0), W], [box(0.13, 0.17, 0.17, 0.25, 1.36, 0), W],
      [box(0.16, 0.03, 0.15, 0, 1.455, 0.01), [0.82, 0.82, 0.82]],
    ]);
    // head: neck, face, black hair cap, a darker nose and brow line for some shape
    const skull = new THREE.SphereGeometry(0.11, 10, 8); skull.scale(0.95, 1.12, 1.02); skull.translate(0, 1.6, 0);
    const hair = new THREE.SphereGeometry(0.118, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55); hair.scale(0.97, 1.05, 1.06); hair.translate(0, 1.625, 0.012);
    const neck = new THREE.CylinderGeometry(0.05, 0.055, 0.12, 8); neck.translate(0, 1.48, 0);
    const head = I.mergeColored([[skull, W], [hair, D], [neck, [0.92, 0.92, 0.92]], [box(0.03, 0.05, 0.04, 0, 1.585, -0.11), [0.85, 0.85, 0.85]], [box(0.13, 0.015, 0.02, 0, 1.64, -0.1), [0.35, 0.35, 0.35]]]);
    // leg: trouser leg (pivot at the hip) and a dark sandal / shoe pointing forward
    const leg = I.mergeColored([[taper(box(0.15, 0.82, 0.16, 0, -0.41, 0), -0.4, 0.82), W], [box(0.11, 0.06, 0.24, 0, -0.84, -0.04), [0.16, 0.14, 0.12]]]);
    // arm (pivot at the shoulder): bare forearm and a hand
    const arm = I.mergeColored([[taper(box(0.085, 0.5, 0.085, 0, -0.27, 0), -0.25, 0.85), W], [box(0.08, 0.1, 0.07, 0, -0.56, 0), [0.9, 0.9, 0.9]]]);
    for (const g of [skull, hair, neck]) g.dispose();
    const mk = (geo, m, n, shadow) => {
      const im = new THREE.InstancedMesh(geo, m, n);
      im.name = 'isLifePed'; im.frustumCulled = false; im.castShadow = !!shadow; im.receiveShadow = false;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.setColorAt(0, new THREE.Color(1, 1, 1));
      im.count = 0;
      scene.add(im); return im;
    };
    return { torso: mk(torso, mat, cap, true), head: mk(head, skinMat, cap, false), leg: mk(leg, mat, cap * 2, true), arm: mk(arm, skinMat, cap * 2, false), mats: [mat, skinMat], geos: [torso, head, leg, arm] };
  }
  let pedSeq = 0;
  function spawnPed(x, z, at, force) {
    if (S.peds.length >= S.caps.peds + (force ? 2 : 0)) return null;
    const pd = {
      id: 'ped' + (++pedSeq), ped: true, isPlayer: false, alive: true, name: 'Civilian', team: 2, health: 60, lastHit: -99, lastFired: -99,
      kills: 0, deaths: 0, score: 0, streak: 0, height: 1.72, radius: 0.3, yaw: Math.random() * 6.28, lean: 0,
      pos: new V3(x, groundY(x, z), z), vel: new V3(), mode: 'walk', t: rnd(8, 30), spd: rnd(1.1, 1.6), phase: Math.random() * 6.28,
      lane: null, s: 0, dir: Math.random() < 0.5 ? 1 : -1, side: Math.random() < 0.5 ? 1 : -1, off: 0, jit: 0,
      shirt: pick(SHIRTS), legs: pick(LEGS), skin: pick(SKIN), fleeX: 0, fleeZ: 0, near: false, stuckT: 0, acc: 0,
    };
    if (at) { pd.lane = at.lane; pd.s = at.s; pd.off = sidewalkOff(at.lane); }
    else attachLane(pd);
    S.peds.push(pd);
    return pd;
  }
  const sidewalkOff = (lane) => lane.width / 2 + (lane.island === 'city' ? 1.75 : 1.3);
  function attachLane(pd) {
    let best = null, bd = 60, bs = 0;
    for (const ln of lanesNear(pd.pos.x, pd.pos.z, 60, (l) => l.kind !== 'bridge')) {
      const pr = project(ln, pd.pos.x, pd.pos.z);
      if (pr.d < bd) { bd = pr.d; best = ln; bs = pr.s; }
    }
    pd.lane = best; pd.s = bs;
    if (best) {
      const p = pointAt(best, bs, []);
      pd.side = lateral(pd.pos.x, pd.pos.z, p[0], p[1], p[2], p[3]) >= 0 ? 1 : -1;
      pd.off = sidewalkOff(best);
    }
  }
  function spawnPedRing(initial) {
    const at = ringPoint(initial ? 6 : 35, initial ? Math.min(90, S.fillR || 90) : 95, (ln) => ln.kind !== 'bridge' && ln.len > 30, initial);
    if (!at) return;
    const side = Math.random() < 0.5 ? 1 : -1, off = sidewalkOff(at.lane) + rnd(-0.6, 0.6);
    const x = at.x + at.tz * off * side, z = at.z - at.tx * off * side;
    if (I.heightAt(x, z) < 0.6 || !VG.Phys.fits(x, groundY(x, z) + 0.05, z, 0.3, 1.7)) return;
    const pd = spawnPed(x, z, at);
    if (pd) { pd.side = side; if (Math.random() < 0.25) { pd.mode = 'idle'; pd.t = rnd(3, 12); } }
  }
  function fleePed(pd, fx, fz, secs) {
    if (pd.mode === 'dead') return;
    const t = secs || rnd(6, 11);
    pd.t = pd.mode === 'flee' ? Math.max(pd.t, t) : t;
    pd.mode = 'flee'; pd.fleeX = fx; pd.fleeZ = fz; pd.spd = rnd(4.2, 5.6); pd.jit = rnd(-0.4, 0.4);
  }
  function scare(x, z, r, secs) {
    let n = 0;
    for (const pd of S.peds) {
      if (pd.mode === 'dead') continue;
      if (Math.hypot(pd.pos.x - x, pd.pos.z - z) < r) { fleePed(pd, x, z, secs); n++; }
    }
    if (n && S.t > S.scaredT) { S.scaredT = S.t + rnd(7, 12); if (Math.hypot(S.at.x - x, S.at.z - z) < 60) say(pick(SCARED.slice(0, 3))); }
    for (const ai of S.traffic) if (Math.hypot(ai.v.pos.x - x, ai.v.pos.z - z) < r * 1.3) ai.panic = 8;
    return n;
  }
  function killPed(pd, imp, attacker, blast) {
    if (pd.mode === 'dead') return;
    pd.mode = 'dead'; pd.alive = false; pd.health = 0;
    const R = VG.IslandPhys && VG.IslandPhys.ragdoll;
    if (R) R((S.people && S.people.ragActor(pd)) || { x: pd.pos.x, y: pd.pos.y, z: pd.pos.z, yaw: pd.yaw, vel: pd.vel, colors: [pd.legs, pd.shirt, pd.skin] }, imp); // [people]
    if (attacker && attacker.isPlayer) troubleAdd('killCiv', pd.pos.x, pd.pos.z);
    void blast;
    scare(pd.pos.x, pd.pos.z, 45, 10);
  }
  function hurtPed(pd, amount, attacker, head, dir) {
    if (pd.mode === 'dead') return;
    pd.health -= amount * (head ? 1.6 : 1); pd.lastHit = S.G.now;
    if (pd.health <= 0) {
      const l = dir ? Math.hypot(dir.x, dir.z) || 1 : 1, k = amount > 70 ? 5 : 3;
      killPed(pd, dir ? { x: dir.x / l * k, y: 0.6, z: dir.z / l * k, at: [pd.pos.x, pd.pos.y + (head ? 1.6 : 1.2), pd.pos.z] } : { x: 0, y: 0, z: 0 }, attacker, false);
    } else {
      if (attacker && attacker.isPlayer) troubleAdd('hurtCiv', pd.pos.x, pd.pos.z);
      if (attacker && attacker.pos) fleePed(pd, attacker.pos.x, attacker.pos.z, 12); else fleePed(pd, pd.pos.x, pd.pos.z, 8);
      scare(pd.pos.x, pd.pos.z, 30, 9);
    }
  }
  // move a pedestrian by (dx, dz) with a wall check; false when blocked
  function stepPed(pd, dx, dz) {
    const P = VG.Phys, p = pd.pos;
    const tryAt = (x, z) => {
      const y = groundY(x, z, p.y + 0.5);
      if (y - p.y > 0.6 || I.heightAt(x, z) < -0.4) return false;
      if (!P.fits(x, y + 0.05, z, 0.28, 1.7)) return false;
      p.x = x; p.z = z; p.y = y; return true;
    };
    if (tryAt(p.x + dx, p.z + dz)) return true;
    if (Math.abs(dx) > 1e-4 && tryAt(p.x + dx, p.z)) return true;
    if (Math.abs(dz) > 1e-4 && tryAt(p.x, p.z + dz)) return true;
    return false;
  }
  function pedTick(pd, dt) {
    const p = pd.pos;
    let mvx = 0, mvz = 0;
    if (pd.mode === 'walk') {
      if (!pd.lane) { attachLane(pd); if (!pd.lane) { pd.mode = 'idle'; pd.t = 5; return; } }
      const ln = pd.lane;
      pd.s = project(ln, p.x, p.z).s;
      if (!ln.closed && ((pd.dir > 0 && pd.s > ln.len - 2) || (pd.dir < 0 && pd.s < 2))) pd.dir = -pd.dir;
      const q = pointAt(ln, pd.s + pd.dir * 2.5, []);
      const tx = q[0] + q[3] * pd.off * pd.side, tz = q[1] - q[2] * pd.off * pd.side;
      const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz) || 1;
      mvx = dx / d * pd.spd; mvz = dz / d * pd.spd;
      pd.t -= dt;
      if (pd.t < 0) { pd.mode = 'idle'; pd.t = rnd(2, 8); }
    } else if (pd.mode === 'idle') {
      pd.t -= dt;
      if (pd.t < 0) { pd.mode = 'walk'; pd.t = rnd(10, 35); pd.spd = rnd(1.1, 1.6); if (Math.random() < 0.3) pd.dir = -pd.dir; }
    } else if (pd.mode === 'flee') {
      const dx = p.x - pd.fleeX, dz = p.z - pd.fleeZ, d = Math.hypot(dx, dz) || 1;
      const a = Math.atan2(dz, dx) + pd.jit;
      mvx = Math.cos(a) * pd.spd; mvz = Math.sin(a) * pd.spd;
      pd.t -= dt;
      if (pd.t < 0 || d > 90) { pd.mode = 'walk'; pd.t = rnd(10, 30); pd.spd = rnd(1.2, 1.7); pd.jit = 0; attachLane(pd); }
    }
    // step aside for the player on foot
    const pl = S.G.player;
    if (pd.mode !== 'flee' && pl.alive && !S.G.driving) {
      const dx = p.x - pl.pos.x, dz = p.z - pl.pos.z, d = Math.hypot(dx, dz);
      if (d < 1.1 && d > 1e-3) { mvx += dx / d * 1.2; mvz += dz / d * 1.2; }
    }
    if (Math.hypot(mvx, mvz) > 0.05) {
      if (!stepPed(pd, mvx * dt, mvz * dt)) {
        pd.stuckT += dt;
        if (pd.mode === 'flee') pd.jit += (Math.random() < 0.5 ? -1 : 1) * 1.2;
        else if (pd.stuckT > 0.4) { pd.dir = -pd.dir; pd.stuckT = 0; }
        pd.vel.set(0, 0, 0);
      } else {
        pd.stuckT = 0; pd.vel.set(mvx, 0, mvz);
        const want = Math.atan2(-mvx, -mvz), rate = pd.mode === 'flee' ? 9 : 5;
        pd.yaw += clamp(wrapA(want - pd.yaw), -rate * dt, rate * dt);
      }
    } else pd.vel.set(0, 0, 0);
    pd.phase += dt * Math.hypot(pd.vel.x, pd.vel.z) * 3.2;
  }
  // cars hit pedestrians; pedestrians jump away from cars coming at them
  function pedVsCars(pd) {
    const G = S.G, p = pd.pos;
    for (const o of S.obs) {
      const v = o.v;
      if (!v) continue;
      const sp = o.sp;
      if (sp < 2.5) continue;
      const dx = p.x - v.pos.x, dz = p.z - v.pos.z;
      if (Math.abs(dx) > 25 || Math.abs(dz) > 25) continue;
      const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), along = dx * fx + dz * fz, lat = dx * -fz + dz * fx;
      const hl = v.spec.len / 2 + 0.3, hw = v.spec.wid / 2 + 0.3;
      if (Math.abs(along) < hl && Math.abs(lat) < hw && Math.abs(p.y - v.pos.y) < 2) {
        if (sp > 6) {
          const k = Math.min(1.1, 0.5 + sp * 0.04), sx = lat > 0 ? -fz : fz, sz = lat > 0 ? fx : -fx;
          killPed(pd, { x: v.vx * k + sx * 1.5, y: 2 + sp * 0.12, z: v.vz * k + sz * 1.5, blast: true }, v === G.driving ? G.player : null, true);
          return;
        }
        fleePed(pd, v.pos.x, v.pos.z, 3); // a bump: get out of the way
      } else if (along > hl && along < hl + 6 + sp * 0.9 && Math.abs(lat) < hw + 1.4 && sp > 7 && pd.mode !== 'flee') {
        const sx = lat >= 0 ? -fz : fz, sz = lat >= 0 ? fx : -fx; // jump to the near side
        pd.mode = 'flee'; pd.t = 1.6; pd.spd = 5.5; pd.fleeX = p.x - sx * 3; pd.fleeZ = p.z - sz * 3; pd.jit = 0;
        if (S.t > S.scaredT && Math.random() < 0.4) { S.scaredT = S.t + 8; say(SCARED[3]); }
      }
    }
  }
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), ONE = new V3(1, 1, 1), VP = new V3(), COL = new THREE.Color();
  // world = T(pos) * Ry(yaw) * T(local) * Rx(swing)
  function placePart(im, idx, pd, lx, ly, lz, rx, col) {
    const c = Math.cos(pd.yaw), s = Math.sin(pd.yaw);
    VP.set(pd.pos.x + lx * c + lz * s, pd.pos.y + ly, pd.pos.z - lx * s + lz * c);
    Q.setFromEuler(E.set(rx, pd.yaw, 0, 'YXZ'));
    M4.compose(VP, Q, ONE);
    im.setMatrixAt(idx, M4);
    im.setColorAt(idx, COL.setHex(col));
  }
  function drawPeds() {
    if (S.people) { S.pedsDrawn = S.people.draw(S.peds, S.cam, S.caps.pedView); return; } // [people]
    const M = S.pm, view = S.caps.pedView;
    let n = 0;
    for (const pd of S.peds) {
      if (pd.mode === 'dead') continue;
      if (Math.hypot(pd.pos.x - S.cam.x, pd.pos.z - S.cam.z) > view) continue;
      const sp = Math.hypot(pd.vel.x, pd.vel.z), run = clamp((sp - 2) / 3, 0, 1);
      const amp = sp > 0.1 ? 0.45 + 0.35 * run : 0, sw = Math.sin(pd.phase) * amp;
      const lean = run * 0.22, bob = sp > 0.1 ? Math.abs(Math.cos(pd.phase)) * 0.04 : 0;
      VP.set(pd.pos.x, pd.pos.y + bob, pd.pos.z);
      Q.setFromEuler(E.set(-lean, pd.yaw, 0, 'YXZ'));
      M4.compose(VP, Q, ONE);
      M.torso.setMatrixAt(n, M4); M.torso.setColorAt(n, COL.setHex(pd.shirt));
      M.head.setMatrixAt(n, M4); M.head.setColorAt(n, COL.setHex(pd.skin));
      placePart(M.leg, n * 2, pd, -0.095, 0.9 + bob, 0, sw, pd.legs);
      placePart(M.leg, n * 2 + 1, pd, 0.095, 0.9 + bob, 0, -sw, pd.legs);
      // fleeing close to danger: hands over the head
      const up = pd.mode === 'flee' && pd.t > 4 ? -2.7 : 0;
      placePart(M.arm, n * 2, pd, -0.255, 1.36 + bob, lean * 0.4, up || -sw * 0.9, pd.skin);
      placePart(M.arm, n * 2 + 1, pd, 0.255, 1.36 + bob, lean * 0.4, up || sw * 0.9, pd.skin);
      n++;
    }
    for (const k of ['torso', 'head', 'leg', 'arm']) {
      const im = M[k];
      im.count = k === 'leg' || k === 'arm' ? n * 2 : n;
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
    }
    S.pedsDrawn = n;
  }
  function pedsTick(dt) {
    const cap = S.caps.peds;
    for (let i = 0; i < S.obs.length; i++) { const o = S.obs[i]; if (o.v) o.sp = Math.hypot(o.v.vx, o.v.vz); } // after the traffic moved
    for (let i = S.peds.length - 1; i >= 0; i--) {
      const pd = S.peds[i];
      if (pd.mode === 'dead') { S.peds.splice(i, 1); continue; }
      const d = Math.hypot(pd.pos.x - S.at.x, pd.pos.z - S.at.z);
      if (d > 150 || (d > 110 && !inView(pd.pos.x, pd.pos.z))) { S.peds.splice(i, 1); continue; }
      pd.near = d < 60;
      // far ones think four times less often
      pd.acc += dt;
      if (d > 70 && pd.acc < 0.25) continue;
      const step = Math.min(pd.acc, 0.3); pd.acc = 0;
      pedTick(pd, step);
      if (d < 70) pedVsCars(pd);
      // a word when the player walks up
      // F (use) next to someone starts a chat at once; otherwise they speak up now and then
      const talkKey = d < 3 && S.G.input && S.G.input.pressed && S.G.input.pressed.KeyF && !(VG.Vehicles && VG.Vehicles.nearest && VG.Vehicles.nearest(S.at.x, S.at.z, 3));
      if (d < 4 && !S.G.driving && pd.mode !== 'flee' && (talkKey || S.t > S.chatT) && S.trouble.heat < 0.5) {
        S.chatT = S.t + rnd(14, 25);
        const C = VG.IslandSound && VG.IslandSound.CHATTER;
        if (C && C.length) say(pick(C), pd.pos);
        pd.mode = 'idle'; pd.t = 3; pd.yaw = Math.atan2(-(S.at.x - pd.pos.x), -(S.at.z - pd.pos.z));
      }
    }
    if (S.peds.length < cap && S.t > S.pedT) { S.pedT = S.t + (S.peds.length < cap / 2 ? 0.1 : 0.4); spawnPedRing(false); }
    drawPeds();
  }

  // =====================================================================================================
  // trouble
  // =====================================================================================================
  function troubleAdd(kind, x, z) {
    if (!S) return;
    const at = S.G.player.pos, before = troubleLevel(S.trouble);
    const lv = troubleEvent(S.trouble, kind, S.G.now, x !== undefined ? x : at.x, z !== undefined ? z : at.z);
    S.known = { x: at.x, z: at.z };
    if (lv > before) S.flashT = 2;
  }
  // the player fired: who heard it?
  function gunfire() {
    const p = S.G.player, x = p.pos.x, z = p.pos.z;
    let near = 0;
    for (const pd of S.peds) if (pd.mode !== 'dead' && Math.hypot(pd.pos.x - x, pd.pos.z - z) < 30) near++;
    for (const b of S.law) if (b.alive && Math.hypot(b.pos.x - x, b.pos.z - z) < 45) near++;
    scare(x, z, 55, rnd(7, 11));
    const isl = I.islandAt(x, z);
    if (near) troubleAdd('shotNear', x, z); else if (isl && isl.id === 'city') troubleAdd('shot', x, z);
  }

  // ---------- HUD stars (under the radar) ----------
  function starsEl() {
    let el = document.getElementById('lifeStars');
    if (!el) {
      el = document.createElement('div'); el.id = 'lifeStars';
      el.style.cssText = 'position:absolute;left:22px;top:230px;width:200px;text-align:center;pointer-events:none;'
        + 'font:700 25px/1 Rajdhani,sans-serif;letter-spacing:3px;text-shadow:0 2px 3px rgba(0,0,0,.85),0 0 1px #000;display:none;z-index:5';
      for (let i = 0; i < 5; i++) { const s = document.createElement('span'); s.textContent = '★'; el.appendChild(s); }
      (document.getElementById('hud') || document.body).appendChild(el);
    }
    return el;
  }
  function hudTick(dt) {
    const el = S.stars || (S.stars = starsEl()), t = S.trouble, lv = troubleLevel(t);
    S.flashT = Math.max(0, S.flashT - dt);
    const show = lv > 0 || S.flashT > 0;
    const blink = t.cool ? Math.sin(S.t * 6) > 0 : S.flashT > 0 ? Math.sin(S.t * 16) > -0.3 : true;
    const key = show + '|' + lv + '|' + blink;
    if (key === S.hudKey) return;
    S.hudKey = key;
    el.style.display = show ? 'block' : 'none';
    for (let i = 0; i < 5; i++) el.children[i].style.color = i < lv ? (blink ? '#ffcc4d' : 'rgba(255,204,77,.35)') : 'rgba(255,255,255,.22)';
  }

  // =====================================================================================================
  // responders
  // =====================================================================================================
  let LawBot = null;
  function lawClass() {
    if (LawBot || !VG.Bot) return LawBot;
    LawBot = class extends VG.Bot {
      // no compound nav grid in the Islands: straight lines, sidestep when blocked
      goTo(node) { this.goal = node; this.path = node ? [node] : null; this.pi = 0; }
      seekCover() {}
      followPath(dt, speed) {
        if (!this.path || this.pi >= this.path.length) return false;
        const n = this.path[this.pi], dx = n.x - this.pos.x, dz = n.z - this.pos.z, d = Math.hypot(dx, dz);
        if (d < 1.5) { this.pi++; return this.pi < this.path.length; }
        let a = Math.atan2(dz, dx);
        if (this.blocked && !(this.sideT > 0)) { this.sideT = rnd(0.6, 1.2); this.side = Math.random() < 0.5 ? -1 : 1; }
        if (this.sideT > 0) { this.sideT -= dt; a += this.side * 1.3; }
        this.desire(Math.cos(a) * speed, Math.sin(a) * speed, dt);
        return true;
      }
      update(dt, now) {
        if (this.alive && S) {
          const k = this.calm ? this.home : S.known;
          if (this.calm && k && Math.hypot(k.x - this.pos.x, k.z - this.pos.z) < 3) this.home = { x: this.pos.x + rnd(-60, 60), z: this.pos.z + rnd(-60, 60) };
          if (this.state === 'patrol' && (!this.path || this.pi >= this.path.length || now > (this.lawRepath || 0))) {
            this.lawRepath = now + rnd(2, 4);
            if (k) { this.path = [{ x: k.x + rnd(-5, 5), y: 0, z: k.z + rnd(-5, 5) }]; this.pi = 0; }
          } else if (this.state === 'investigate' && !this.path && this.lastKnown) { this.path = [{ x: this.lastKnown.x, y: 0, z: this.lastKnown.z }]; this.pi = 0; }
        }
        super.update(dt, now);
      }
      updateDeath(dt) { // no respawn: the body ragdolls (props.js) or falls, then the officer is removed
        if (!this.model.visible) { this.gone = true; return; }
        super.updateDeath(dt);
        if (this.dieT > 2.6) { this.model.visible = false; this.gone = true; }
      }
    };
    return LawBot;
  }
  let lawSeq = 0;
  function makeOfficer(kind, x, z, yaw) {
    const G = S.G, C = lawClass();
    if (!C) return null;
    const b = VG.safe('law-bot', () => new C(G, kind === 'army' ? 'Army' : 'Police', 1, 3 + (lawSeq % 5)));
    if (!b) return null;
    b.id = 'law' + (++lawSeq); b.law = true; b.lawKind = kind;
    b.spawn(x, z, yaw);
    b.pos.y = groundY(x, z);
    b.wpn = kind === 'army' ? (Math.random() < 0.8 ? 'ar' : 'sniper') : (Math.random() < 0.65 ? 'smg' : 'ar');
    for (const id in b.guns) b.guns[id].group.visible = id === b.wpn;
    b.def = VG.WEAPONS[b.wpn]; b.mag = b.def.mag;
    b.dmgMul = kind === 'army' ? 0.75 : 0.5; b.aimMul = kind === 'army' ? 1.1 : 1.5;
    const m = b.mats;
    if (kind === 'police') { // plain blue-grey uniform, no helmet kit, a blue band
      b.helmet.visible = false;
      m.pants.color.setHex(0x232c3d); m.vest.color.setHex(0x51637f);
      m.band.color.setHex(0x2a6cff); m.band.emissive.setHex(0x1a3fa0);
    } else { m.band.color.setHex(0x3d5a2a); m.band.emissive.setHex(0x1a2a10); }
    b.home = { x, z };
    b.state = 'investigate'; b.lastKnown = new V3(S.known.x, 0, S.known.z); b.path = null;
    G.bots.push(b); G.actors.push(b); G.byId.set(b.id, b);
    S.law.push(b);
    return b;
  }
  function removeOfficer(b) {
    const G = S.G;
    const rm = (arr) => { const i = arr ? arr.indexOf(b) : -1; if (i >= 0) arr.splice(i, 1); };
    rm(S.law); rm(G.bots); rm(G.actors);
    if (G.byId) G.byId.delete(b.id);
    if (b.model && b.model.parent) b.model.parent.remove(b.model);
    // a ragdoll copy may still use the materials: dispose them later (or at stop)
    S.oldMats.push(b);
    if (S.oldMats.length > 30) disposeBot(S.oldMats.shift());
  }
  function disposeBot(b) {
    for (const k in b.mats) if (b.mats[k] && b.mats[k].dispose) b.mats[k].dispose();
    if (b.skel && b.skel.dispose) b.skel.dispose();
  }
  // a light bar on a police car (two small boxes, swapped between lit and dark)
  function lightBar(v) {
    if (!S.lbGeo) {
      S.lbGeo = new THREE.BoxGeometry(0.42, 0.12, 0.2);
      S.lbMat = [new THREE.MeshBasicMaterial({ color: 0xff2a2a }), new THREE.MeshBasicMaterial({ color: 0x2a6cff }), new THREE.MeshBasicMaterial({ color: 0x331111 }), new THREE.MeshBasicMaterial({ color: 0x111633 })];
    }
    const g = new THREE.Group(); g.name = 'lifeLightBar';
    const a = new THREE.Mesh(S.lbGeo, S.lbMat[0]), b = new THREE.Mesh(S.lbGeo, S.lbMat[1]);
    a.position.set(-0.23, 0, 0); b.position.set(0.23, 0, 0); g.add(a, b);
    g.position.set(0, v.spec.hgt + 0.06, 0.1);
    v.group.add(g);
    return { g, a, b };
  }
  function dispatch(kind, n) {
    n = n || SQUAD[kind];
    // army: from the direction of the base; police: anywhere out of sight
    let bias = null;
    if (kind === 'army') {
      const base = I.zones.find(zn => zn.kind === 'army');
      if (base) { const dx = base.x - S.at.x, dz = base.z - S.at.z, l = Math.hypot(dx, dz); if (l > 150) bias = [dx / l, dz / l]; }
    }
    const at = ringPoint(100, 190, (ln) => ln.len > 50 && ln.kind !== 'bridge', false, bias) || ringPoint(100, 220, (ln) => ln.len > 50, false, null);
    if (at) {
      const p = pointAt(at.lane, at.s, []);
      const dir = ((S.at.x - p[0]) * p[2] + (S.at.z - p[1]) * p[3]) >= 0 ? 1 : -1;
      const kindV = kind === 'army' ? 'jeep' : (Math.random() < 0.7 ? 'car' : 'pickup');
      const ai = spawnVehicle(kindV, at, dir, { lawCar: kind, crew: n, cruise: kind === 'army' ? 15 : 17, goal: { x: S.at.x, z: S.at.z } });
      if (ai) {
        if (kind === 'police') ai.bar = lightBar(ai.v);
        S.lawCars.push(ai);
        return n;
      }
    }
    // no road out of sight: they come on foot
    const r = ringPoint(70, 140, null, false, bias);
    if (!r) return 0;
    for (let i = 0; i < n; i++) makeOfficer(kind, r.x + rnd(-2, 2), r.z + rnd(-2, 2), 0);
    return n;
  }
  function dismount(ai) {
    const v = ai.v, n = ai.crew || 2;
    const rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw), fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
    const spots = [[rx, rz, 1.6, 0.6], [-rx, -rz, 1.6, 0.6], [rx, rz, 1.6, -0.9], [-rx, -rz, 1.6, -0.9], [-fx, -fz, 3.2, 0], [rx, rz, 2.8, 0], [-rx, -rz, 2.8, 0]];
    let made = 0;
    for (let i = 0; i < spots.length && made < n; i++) {
      const [sx, sz, d, f] = spots[i], x = v.pos.x + sx * d + fx * f, z = v.pos.z + sz * d + fz * f;
      if (!VG.Phys.fits(x, groundY(x, z) + 0.05, z, 0.35, 1.8)) continue;
      if (makeOfficer(ai.lawCar, x, z, v.yaw)) made++;
    }
    if (made && S.t > S.barkT) { S.barkT = S.t + rnd(8, 14); say(pick(LAW_BARK[ai.lawCar])); }
    ai.crew = 0; ai.stop = true;
  }
  function lawCarsTick(dt) {
    for (const ai of S.lawCars.slice()) {
      const v = ai.v, drop = () => { const i = S.lawCars.indexOf(ai); if (i >= 0) S.lawCars.splice(i, 1); release(ai); };
      if (!v || v.removed) { drop(); continue; }
      if (ai.bar) { const on = Math.sin(S.t * 14) > 0; ai.bar.a.material = S.lbMat[on ? 0 : 2]; ai.bar.b.material = S.lbMat[on ? 3 : 1]; }
      if (v.driver || v.health <= 0) { drop(); if (!v.driver) S.wrecks.push(v); continue; }
      if (ai.crew && troubleLevel(S.trouble) === 0) { // called off: the car joins the traffic
        ai.crew = 0; ai.goal = null; ai.stop = false; ai.cruise = 0; ai.traffic = true; drop(); adopt(v, ai); S.traffic.push(ai);
        if (ai.bar) { ai.bar.a.material = S.lbMat[2]; ai.bar.b.material = S.lbMat[3]; }
        continue;
      }
      if (ai.crew) {
        ai.goal = { x: S.at.x, z: S.at.z };
        const d = Math.hypot(v.pos.x - S.at.x, v.pos.z - S.at.z);
        if (d < 30 || ai.stuck > 4) ai.stop = true;
        if (ai.stop && Math.abs(v.speed) < 1.2) dismount(ai);
        drive(ai, dt);
        if (d > 400) { drop(); VG.Vehicles.remove(v); }
      } else {
        // parked with the lights on; stays there (it can be taken) and goes away out of sight
        ai.parkedT = (ai.parkedT || 0) + dt;
        ai.orig(dt, { throttle: 0, handbrake: true, steer: 0 });
        if (ai.parkedT > 1.5 && Math.abs(v.speed) < 0.2) {
          drop(); S.wrecks.push(v);
          if (ai.bar) { ai.bar.a.material = S.lbMat[0]; ai.bar.b.material = S.lbMat[1]; }
        }
      }
    }
  }
  // ---------- attack helicopter (needs a helicopter kind from air.js) ----------
  function heliKind() {
    const K = VG.Vehicles && VG.Vehicles.KINDS;
    if (!K) return null;
    for (const k in K) if (/heli|chopper/i.test(k) || K[k].heli || K[k].rotor) return k;
    return null;
  }
  function spawnHeli() {
    const kind = heliKind();
    if (!kind) return;
    const a = Math.atan2(-S.cam.fz, -S.cam.fx) + rnd(-0.6, 0.6); // from behind the camera
    const x = S.at.x + Math.cos(a) * 260, z = S.at.z + Math.sin(a) * 260, y = Math.max(groundY(x, z), 0) + 60;
    // air.js builds aircraft itself (VG.Air.spawn adds them to V.list too); VG.Vehicles.spawn for any other kind
    const A = VG.Air;
    let v = null;
    if (A && A.spawn && A.SPECS && A.SPECS[kind]) {
      const n = A.list ? A.list.length : 0;
      v = VG.safe('heli', () => A.spawn(kind, x, y, z, 0, {})) || (A.list && A.list.length > n ? A.list[A.list.length - 1] : null);
    } else v = VG.safe('heli', () => VG.Vehicles.spawn(kind, x, y, z, 0, { seed: 7 }));
    if (!v || v.kind !== kind) return;
    v.spool = 1; v.onGround = false;
    // a shot-down gunship comes back (air.js) parked at the army base, not hovering where it was called in
    const pad = I.zones.find(zn => zn.island === 'army' && zn.kind === 'helipad');
    if (pad) v.home = { x: pad.x + 14, y: groundY(pad.x + 14, pad.z), z: pad.z, yaw: 0, opts: {} };
    const h = { v, ang: a, t: 0, burst: 0, nextShot: S.t + 4, falling: false };
    h.orig = v.update; v.lifeAI = h; v.aiPilot = true;
    v.update = (dt, inp) => (v.lifeAI && !v.driver ? 0 : h.orig(dt, inp));
    if (v.park) { VG.Phys.remove(v.park); v.park = null; }
    const gunner = h.gunner = {
      id: 'lawHeli', name: 'Helicopter', isPlayer: false, law: true, heliGunner: true, team: 1, alive: true, health: 600, lastHit: -99, lastFired: -99,
      kills: 0, deaths: 0, score: 0, streak: 0, height: 2.4, radius: 1.2, yaw: 0, lean: 0, pos: new V3(x, y - 1.2, z), vel: new V3(),
      damaged() {}, die() {}, hear() {}, def: VG.WEAPONS.ar,
    };
    S.G.actors.push(gunner); S.G.byId.set(gunner.id, gunner);
    S.heli = h;
    say({ who: ARMY, bn: 'হেলিকপ্টার আইয়ের, মাথা নিচু গরো!', en: 'Helicopter inbound, keep your heads down!' });
  }
  function removeHeli(keepWreck) {
    const h = S.heli; if (!h) return;
    S.heli = null;
    const G = S.G, i = G.actors.indexOf(h.gunner);
    if (i >= 0) G.actors.splice(i, 1);
    if (G.byId) G.byId.delete(h.gunner.id);
    h.v.lifeAI = null; h.v.update = h.orig; h.v.aiPilot = false;
    if (!keepWreck && !h.v.removed) {
      VG.Vehicles.remove(h.v);
      const AL = VG.Air && VG.Air.list, i2 = AL ? AL.indexOf(h.v) : -1;
      if (i2 >= 0) AL.splice(i2, 1);
    }
  }
  function heliTick(dt) {
    const h = S.heli, v = h.v, G = S.G, p = G.player;
    if (v.removed) { removeHeli(true); return; }
    h.t += dt;
    if (h.falling) {
      h.vy = (h.vy || 0) - 9.8 * dt; v.pos.y += h.vy * dt; v.yaw += dt * 2.5;
      v.group.position.set(v.pos.x, v.pos.y, v.pos.z); v.group.rotation.set(0.3, v.yaw, 0.2, 'YXZ');
      const gy = groundY(v.pos.x, v.pos.z);
      if (v.pos.y <= Math.max(gy, 0)) {
        if (VG.IslandPhys && VG.IslandPhys.explode) VG.IslandPhys.explode(v.pos.x, Math.max(gy, 0) + 0.5, v.pos.z, { radius: 10, power: 18, dmg: 150, fire: 2 }, p);
        if (VG.Vehicles.damage) VG.Vehicles.damage(v, 1e4, 'explosion');
        removeHeli(true);
      }
      return;
    }
    // orbit the player at 45 m, 24 m up, nose toward the player
    h.ang += dt * 0.22;
    const tx = S.at.x + Math.cos(h.ang) * 45, tz = S.at.z + Math.sin(h.ang) * 45;
    const ty = Math.max(groundY(tx, tz), 0, p.pos.y) + 24;
    const dx = tx - v.pos.x, dy = ty - v.pos.y, dz = tz - v.pos.z, d = Math.hypot(dx, dy, dz), sp = Math.min(28, d * 0.8);
    if (d > 0.01) { v.vx = dx / d * sp; v.vz = dz / d * sp; v.pos.x += v.vx * dt; v.pos.y += dy / d * sp * dt; v.pos.z += v.vz * dt; }
    const want = Math.atan2(-(S.at.x - v.pos.x), -(S.at.z - v.pos.z));
    v.yaw += clamp(wrapA(want - v.yaw), -1.5 * dt, 1.5 * dt);
    v.speed = sp; v.spool = 1; v.onGround = false;
    v.group.position.set(v.pos.x, v.pos.y, v.pos.z); v.group.rotation.set(-Math.min(0.25, sp * 0.01), v.yaw, 0, 'YXZ');
    const gn = h.gunner; gn.pos.set(v.pos.x, v.pos.y - 1.2, v.pos.z); gn.vel.set(v.vx, 0, v.vz); gn.yaw = v.yaw;
    // the door gunner: bursts at the player when it can see them
    if (p.alive && S.t > h.nextShot) {
      const ox = v.pos.x, oy = v.pos.y - 2, oz = v.pos.z, aim = p.pos.y + 1.1;
      const ddx = p.pos.x - ox, ddy = aim - oy, ddz = p.pos.z - oz, dl = Math.hypot(ddx, ddy, ddz);
      if (dl < 120 && VG.Phys.los(ox, oy, oz, p.pos.x, aim, p.pos.z)) {
        const err = 0.045 + Math.hypot(p.vel.x, p.vel.z) * 0.006;
        const dir = new V3(ddx / dl + rnd(-err, err), ddy / dl + rnd(-err, err), ddz / dl + rnd(-err, err)).normalize();
        const o = new V3(ox, oy, oz);
        G.fireBullet(gn, o, dir, VG.WEAPONS.ar, o, 0.55);
        if (VG.FX && VG.FX.muzzle) VG.FX.muzzle(o.x, o.y, o.z, false);
        if (VG.Audio && VG.Audio.shot) VG.Audio.shot(VG.WEAPONS.ar.sound, false, ox, oz);
        gn.lastFired = G.now;
        if (h.burst % 8 === 0) scare(S.at.x, S.at.z, 45, 8);
        S.seenNow = true;
        h.burst++;
        h.nextShot = S.t + (h.burst % 8 ? 0.11 : rnd(2.2, 3.5));
      } else h.nextShot = S.t + 0.5;
    }
  }
  function hurtHeli(gn, amount, attacker) {
    const h = S.heli;
    if (!h || h.falling) return;
    gn.health -= amount; gn.lastHit = S.G.now;
    if (attacker && attacker.isPlayer && VG.HUD && VG.HUD.hitmarker) VG.HUD.hitmarker(gn.health <= 0 ? 'kill' : 'hit');
    if (gn.health <= 0) {
      h.falling = true; h.vy = 0; gn.alive = false;
      const G = S.G, i = G.actors.indexOf(gn); if (i >= 0) G.actors.splice(i, 1);
      if (attacker && attacker.isPlayer) troubleAdd('killLaw');
      if (VG.HUD && VG.HUD.banner) VG.HUD.banner('HELICOPTER DOWN', '');
    }
  }
  function lawTick(dt) {
    const G = S.G, p = G.player, lv = troubleLevel(S.trouble), want = response(lv, S.gfx, S.lite);
    const count = { police: 0, army: 0 };
    let seen = false;
    for (const b of S.law.slice()) {
      if (b.gone) { removeOfficer(b); continue; }
      if (!b.alive) continue;
      const d = Math.hypot(b.pos.x - S.at.x, b.pos.z - S.at.z);
      if (!b.calm) count[b.lawKind]++;
      if (b.lastFired > (b.lifeShot || -1)) { b.lifeShot = b.lastFired; if (S.t > (S.lawScareT || 0)) { S.lawScareT = S.t + 0.5; scare(b.pos.x, b.pos.z, 40, 8); } }
      if (!b.calm && b.visible && b.target === p) { seen = true; if (S.t > S.barkT && d < 40) { S.barkT = S.t + rnd(9, 16); say(pick(LAW_BARK[b.lawKind])); } }
      if ((d > 260 || (b.calm && (d > 70 || S.t - (b.calmT || 0) > 30))) && !inView(b.pos.x, b.pos.z)) removeOfficer(b);
    }
    for (const ai of S.lawCars) if (ai.crew) count[ai.lawCar] += ai.crew;
    // everyone out there, standing down or not: never more than the preset's cap
    let total = 0;
    for (const b of S.law) if (b.alive) total++;
    for (const ai of S.lawCars) total += ai.crew || 0;
    const cap = S.caps.resp, armyShort = want.army - count.army >= 2 && total + 2 > cap;
    // stand down extra units (they walk off and vanish out of sight); the police make room for the army
    for (const kind of ['police', 'army']) {
      let extra = count[kind] - want[kind];
      for (const b of S.law) {
        if (extra <= 0) break;
        const busy = lv > 0 && b.visible && b.target === p && !(kind === 'police' && armyShort);
        if (b.alive && !b.calm && b.lawKind === kind && !busy) { b.calm = true; b.state = 'patrol'; b.target = null; b.path = null; b.calmT = S.t; extra--; }
      }
    }
    // new squads, one at a time
    if (lv > 0 && S.t > S.dispatchT) {
      for (const kind of ['army', 'police']) {
        const n = Math.min(SQUAD[kind], want[kind] - count[kind], cap - total);
        if (n >= Math.min(2, SQUAD[kind])) { S.dispatchT = S.t + (kind === 'army' ? 7 : 5); dispatch(kind, n); break; }
      }
    }
    lawCarsTick(dt);
    if (want.heli && !S.heli && S.t > S.heliT) { S.heliT = S.t + 25; spawnHeli(); }
    if (S.heli) {
      if (!want.heli && !S.heli.falling && !inView(S.heli.v.pos.x, S.heli.v.pos.z)) removeHeli(false);
      else heliTick(dt);
    }
    return seen;
  }
  // G.hostile in the Islands: responders fight only the player (and not each other); pedestrians are hit by
  // the player's bullets but never targeted by the AI. null = not ours to decide.
  function hostile(a, b) {
    if (a.ped || b.ped) return !!(a.isPlayer || b.isPlayer);
    if (a.law && b.law) return false;
    if (a.law || b.law) {
      const o = a.law ? b : a, me = a.law ? a : b;
      return !!o.isPlayer && !me.calm;
    }
    return null;
  }

  // ---------- player death, respawn at the hospital ----------
  function playerDied() {
    troubleReset(S.trouble);
    S.flashT = 0;
    for (const b of S.law) if (b.alive) { b.calm = true; b.target = null; b.state = 'patrol'; b.path = null; }
  }
  function hospitalSpot(x, z) {
    let best = null, bd = 1e9;
    for (const zn of I.zones) if (zn.kind === 'hospital') { const d = Math.hypot(zn.x - x, zn.z - z); if (d < bd) { bd = d; best = zn; } }
    if (!best) return null;
    // open ground on the sidewalk of the road nearest to it
    let pt = null, pdist = 1e9, w = 8;
    for (const l of lanesNear(best.x, best.z, 90, (q) => q.kind !== 'bridge')) { const pr = project(l, best.x, best.z); if (pr.d < pdist) { pdist = pr.d; pt = pointAt(l, pr.s, []); w = l.width; } }
    const cands = [];
    if (pt) for (const k of [0, 1, -1, 2, -2, 3, -3]) for (const sd of [1, -1]) { const off = (w / 2 + 1.8) * sd; cands.push([pt[0] + pt[2] * k * 3 + pt[3] * off, pt[1] + pt[3] * k * 3 - pt[2] * off]); }
    cands.push([best.x + best.r + 4, best.z]);
    for (const [cx, cz] of cands) {
      const y = groundY(cx, cz);
      if (I.heightAt(cx, cz) > 0.4 && VG.Phys.fits(cx, y + 0.05, cz, 0.4, 1.8)) return { x: cx, y, z: cz, yaw: Math.atan2(-(best.x - cx), -(best.z - cz)) };
    }
    return null;
  }

  // ---------- install / remove the wrappers (each undone only while still ours) ----------
  function hookIn(G) {
    const H = S.H = {}, V = VG.Vehicles;
    H.prevHostile = G.hostile;
    H.hostile = function (a, b) { if (S && G.mode === 'islands') { const r = hostile(a, b); if (r !== null) return r; } return H.prevHostile(a, b); };
    G.hostile = H.hostile;
    H.prevDamage = G.damage;
    H.damage = function (victim, amount, attacker) {
      if (S && victim && G.mode === 'islands') {
        if (victim.ped) { hurtPed(victim, amount, attacker, arguments[4], arguments[5]); return; }
        if (victim.heliGunner) { hurtHeli(victim, amount, attacker); return; }
        if (victim.law && victim.alive && attacker && attacker.isPlayer) {
          if (victim.health - amount <= 0) troubleAdd('killLaw', victim.pos.x, victim.pos.z);
          else if (!victim.lawHit) { victim.lawHit = true; troubleAdd('hitLaw', victim.pos.x, victim.pos.z); }
          victim.calm = false;
        }
      }
      const r = H.prevDamage.apply(this, arguments);
      // the player died: trouble is over (also caught in tick for deaths that skip G.damage)
      if (S && victim && victim.isPlayer && !victim.alive && S.wasAlive) { S.wasAlive = false; S.diedAt = { x: victim.pos.x, z: victim.pos.z }; playerDied(); }
      return r;
    };
    G.damage = H.damage;
    // the player's bullets can hit pedestrians: the ones near the ray join the actor list for this one shot
    H.prevFire = G.fireBullet;
    H.fire = function (shooter, o, dir) {
      if (!S || !shooter || !shooter.isPlayer || G.mode !== 'islands') return H.prevFire.apply(this, arguments);
      const n = G.actors.length;
      for (const pd of S.peds) {
        if (pd.mode === 'dead') continue;
        const dx = pd.pos.x - o.x, dy = pd.pos.y + 1 - o.y, dz = pd.pos.z - o.z, t = dx * dir.x + dy * dir.y + dz * dir.z;
        if (t < 0 || t > 262) continue;
        const ex = dx - dir.x * t, ey = dy - dir.y * t, ez = dz - dir.z * t;
        if (ex * ex + ey * ey + ez * ez < 2.5) G.actors.push(pd);
      }
      try { return H.prevFire.apply(this, arguments); } finally { G.actors.length = n; }
    };
    G.fireBullet = H.fire;
    H.prevBoom = G.explosionFx;
    H.boom = function (x, y, z) {
      const r = H.prevBoom ? H.prevBoom.apply(this, arguments) : undefined;
      if (S && G.mode === 'islands') VG.safe('life-boom', () => {
        const byPlayer = Math.hypot(G.player.pos.x - x, G.player.pos.z - z) < 80 ? G.player : null;
        for (const pd of S.peds.slice()) {
          if (pd.mode === 'dead') continue;
          const dx = pd.pos.x - x, dz = pd.pos.z - z, d = Math.hypot(dx, pd.pos.y + 1 - y, dz);
          if (d < 7) { const l = Math.hypot(dx, dz) || 1, s = Math.min(9, (7 - d) * 2.2); killPed(pd, { x: dx / l * s, y: 2 + s * 0.4, z: dz / l * s, blast: true }, byPlayer, true); }
        }
        scare(x, z, 70, 12);
        if (byPlayer && Math.hypot(byPlayer.pos.x - x, byPlayer.pos.z - z) < 60) troubleAdd('shotNear', x, z);
      });
      return r;
    };
    G.explosionFx = H.boom;
    if (V) {
      H.prevDes = V.onDestroyed;
      H.des = function (v, why) {
        if (H.prevDes) VG.safe('vehicle-destroyed', () => H.prevDes(v, why));
        if (S && why !== 'crash' && why !== 'land' && Math.hypot(v.pos.x - G.player.pos.x, v.pos.z - G.player.pos.z) < 120) troubleAdd('wreck', v.pos.x, v.pos.z);
      };
      V.onDestroyed = H.des;
      H.prevDam = V.onDamage;
      H.dam = function (v, a, why) {
        if (H.prevDam) VG.safe('vehicle-damage', () => H.prevDam(v, a, why));
        if (S && why === 'bullet' && v.lifeAI) { v.lifeAI.panic = 10; if (!v.lifeAI.shot) { v.lifeAI.shot = true; troubleAdd(v.lifeAI.lawCar ? 'hitLaw' : 'hitCar', v.pos.x, v.pos.z); } }
      };
      V.onDamage = H.dam;
    }
    H.prevRespawn = I.respawn;
    H.respawn = function (p) {
      const G2 = VG.Game, sv = G2 && G2.store ? G2.store.get(I.saveKey, null) : null;
      if (S && S.diedAt && !(sv && sv.safe)) {
        const h = hospitalSpot(S.diedAt.x, S.diedAt.z);
        S.diedAt = null;
        if (h) { p.pos.set(h.x, h.y + 0.05, h.z); p.yaw = h.yaw; p.vel.set(0, 0, 0); return; }
      }
      if (S) S.diedAt = null;
      return H.prevRespawn.apply(this, arguments);
    };
    I.respawn = H.respawn;
  }
  function hookOut(G) {
    const H = S && S.H, V = VG.Vehicles;
    if (!H) return;
    if (G.hostile === H.hostile) G.hostile = H.prevHostile;
    if (G.damage === H.damage) G.damage = H.prevDamage;
    if (G.fireBullet === H.fire) G.fireBullet = H.prevFire;
    if (G.explosionFx === H.boom) G.explosionFx = H.prevBoom;
    if (V && V.onDestroyed === H.des) V.onDestroyed = H.prevDes || null;
    if (V && V.onDamage === H.dam) V.onDamage = H.prevDam || null;
    if (I.respawn === H.respawn) I.respawn = H.prevRespawn;
  }
  // taking a car: chained once at load (sound.js chains after us the same way)
  const prevEnter = I.onEnter;
  I.onEnter = (v) => { if (prevEnter) prevEnter(v); if (S) VG.safe('life-enter', () => onEnter(v)); };

  // =====================================================================================================
  // start / stop / tick
  // =====================================================================================================
  function start(world) {
    stop();
    const G = world.G, gfx = +world.gfx || 0, lite = gfx === 0 && !!(G && G.settings && G.settings.lite);
    S = {
      G, scene: world.scene, gfx, lite, caps: capsFor(gfx, lite), net: buildNet(I.roads, I.BRIDGES), traffic: [], peds: [], law: [], lawCars: [], wrecks: [],
      oldMats: [], obs: [], trouble: newTrouble(), t: 0, trafficT: 0, pedT: 0, dispatchT: 0, heliT: 0, chatT: 5, scaredT: 0, barkT: 0,
      filled: false, lastFired: -99, wasAlive: true, known: { x: 0, z: 0 }, at: { x: 0, z: 0 }, cam: { x: 0, z: 0, fx: 0, fz: -1 }, heli: null, flashT: 0, hudKey: '',
    };
    S.pm = pedMeshes(world.scene, S.caps.peds + 2);
    if (VG.People && VG.People.crowd) { S.people = VG.People.crowd(world.scene, gfx, S.caps.peds + 2, lite); for (const k of ['torso', 'head', 'leg', 'arm']) S.pm[k].visible = false; } // [people] people.js draws the crowd
    hookIn(G);
    // radar: responders as red dots, their cars blinking blue, the helicopter
    I.radarExtra = (I.radarExtra || []).filter(f => !f.life);
    const dots = (c, G2, k) => {
      if (!S) return;
      const r = 3 / k;
      c.fillStyle = '#ff4b3e';
      for (const b of S.law) if (b.alive && !b.calm) { c.beginPath(); c.arc(b.pos.x, b.pos.z, r, 0, Math.PI * 2); c.fill(); }
      if (S.heli) c.fillRect(S.heli.v.pos.x - r * 1.6, S.heli.v.pos.z - r * 1.6, r * 3.2, r * 3.2);
      if (Math.sin(S.t * 10) > 0) { c.fillStyle = '#4d8bff'; for (const ai of S.lawCars) c.fillRect(ai.v.pos.x - r, ai.v.pos.z - r, r * 2, r * 2); }
    };
    dots.life = true;
    I.radarExtra.push(dots);
  }
  function stop() {
    if (!S) return;
    const G = S.G;
    hookOut(G);
    for (const ai of S.traffic.slice()) dropTraffic(ai, true);
    for (const ai of S.lawCars) { release(ai); if (ai.v && !ai.v.removed && !ai.v.driver) VG.Vehicles.remove(ai.v); }
    if (S.heli) removeHeli(false);
    for (const v of S.wrecks) if (!v.removed && !v.driver) VG.Vehicles.remove(v);
    for (const b of S.law.slice()) removeOfficer(b);
    for (const b of S.oldMats) disposeBot(b);
    if (G.actors) G.actors = G.actors.filter(a => !a.law && !a.ped);
    if (G.bots) G.bots = G.bots.filter(b => !b.law);
    for (const k of ['torso', 'head', 'leg', 'arm']) { const im = S.pm[k]; if (im.parent) im.parent.remove(im); if (im.dispose) im.dispose(); }
    for (const g of S.pm.geos) g.dispose();
    if (S.people) S.people.dispose(); // [people]
    for (const m of S.pm.mats) m.dispose();
    if (S.lbGeo) { S.lbGeo.dispose(); for (const m of S.lbMat) m.dispose(); }
    const el = document.getElementById('lifeStars'); if (el) el.style.display = 'none';
    I.radarExtra = (I.radarExtra || []).filter(f => !f.life);
    S = null;
  }
  function tick(dt, real, G) {
    if (!S || G.mode !== 'islands' || !G.player || !(dt > 0)) return;
    dt = Math.min(dt, 0.1);
    S.t += dt;
    const p = G.player, at = G.driving ? G.driving.pos : p.pos;
    S.at.x = at.x; S.at.z = at.z;
    S.cam = camInfo(G);
    // the first frame: fill the streets around the player (the world was behind the loading screen)
    if (!S.filled) {
      S.filled = true;
      for (let i = 0; i < S.caps.traffic * 2 && S.traffic.length < S.caps.traffic; i++) spawnTraffic(true);
      for (let i = 0; i < S.caps.peds * 2 && S.peds.length < S.caps.peds; i++) spawnPedRing(true);
    }
    // the player died: trouble is over; with no safehouse you wake up at the hospital
    if (S.wasAlive && !p.alive) { if (!S.diedAt) S.diedAt = { x: p.pos.x, z: p.pos.z }; playerDied(); }
    S.wasAlive = p.alive;
    if (p.alive && p.lastFired !== S.lastFired) { S.lastFired = p.lastFired; if (G.now - p.lastFired < 0.5) gunfire(); }
    buildObstacles();
    trafficTick(dt);
    pedsTick(dt);
    S.seenNow = false;
    const seen = lawTick(dt) || S.seenNow;
    troubleTick(S.trouble, dt, G.now, seen && p.alive, p.pos.x, p.pos.z);
    if (seen) S.known = { x: p.pos.x, z: p.pos.z };
    hudTick(real > 0 ? real : dt);
  }
  I.hooks.push({ name: 'life', start, stop, tick });

  // ---------- test / screenshot helpers ----------
  L.state = () => (S ? {
    traffic: S.traffic.length, moving: S.traffic.filter(a => Math.abs(a.v.speed) > 1).length, peds: S.peds.length, pedsDrawn: S.pedsDrawn || 0,
    law: S.law.filter(b => b.alive).length, lawCars: S.lawCars.length, heli: !!S.heli, level: troubleLevel(S.trouble), heat: +S.trouble.heat.toFixed(2),
    caps: S.caps, lanes: S.net.length,
  } : null);
  L.setTrouble = (level) => { if (!S) return; S.trouble.heat = clamp(level, 0, 5.99); S.trouble.lastSeen = S.G.now; S.known = { x: S.G.player.pos.x, z: S.G.player.pos.z }; S.dispatchT = 0; S.heliT = 0; S.flashT = 2; };
  L.addTrouble = (kind) => troubleAdd(kind);
  // screenshots / tests: clear the streets and fill them again around the player, in view too
  L.refill = (radius) => {
    if (!S) return;
    for (const ai of S.traffic.slice()) dropTraffic(ai, true);
    S.peds.length = 0; S.filled = false; S.fillR = radius || 0;
  };
  // screenshots: n more vehicles on lanes of one kind ('bridge', 'avenue', ...) near the player, in view too
  L.debugSpawn = (laneKind, n, maxR, cx, cz) => {
    if (!S) return 0;
    let made = 0;
    if (cx !== undefined) { S.at.x = cx; S.at.z = cz; }
    for (let i = 0; i < n * 6 && made < n; i++) {
      const at = ringPoint(5, maxR || 150, (ln) => (!laneKind || ln.kind === laneKind) && ln.len > 40, true);
      if (!at) continue;
      let kind = pickKind(at.lane.island || 'city');
      if (at.lane.kind === 'bridge' && (kind === 'rickshaw' || kind === 'van' || kind === 'bicycle')) kind = 'car';
      const ai = spawnVehicle(kind, at, Math.random() < 0.5 ? 1 : -1, { traffic: true });
      if (ai) { S.traffic.push(ai); made++; }
    }
    return made;
  };
  // advance the whole game (player, bots, every Islands hook) without rendering
  L.sim = (secs, step) => {
    const G = VG.Game, dt = step || 1 / 30;
    for (let i = 0; i < secs / dt && G.running; i++) {
      G.now += dt;
      if (G.step) G.step(dt, dt);
      for (const t of VG.ticks) VG.safe('sim-tick', () => t(dt, dt, G));
    }
    return L.state();
  };
  L._s = () => S;
})(typeof window !== 'undefined' ? window : globalThis);
