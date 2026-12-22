// Islands online (task 6): free roam with 2-4 friends over the deathmatch lobby and links (js/net.js, mode 'islands').
//
// Authority (who decides what):
//   - every player owns their own soldier: they move it, take damage, die and respawn locally, and send a compact
//     state 15 times a second; the others show a VG.Remote puppet (at the owner's terrain height, no bot AI).
//   - shooting favours the shooter, as in deathmatch: the shooter's game finds the hit and sends it to the victim's
//     game, which applies it (so local bots, crashes and explosions hurt you the same way). Friendly fire is the
//     host's lobby choice (on by default). The victim announces the kill.
//   - a vehicle belongs to its driver: they simulate it and send its state 12 times a second while driving and
//     until it comes to rest after they got out; everyone else interpolates it 100 ms in the past (with a short
//     extrapolation over gaps). The host keeps the ownership table and settles two players entering the same
//     vehicle (the first claim wins, the other is put out). Vehicles nobody drives are simulated locally.
//   - vehicle damage from bullets (and the driver's crashes) is sent to everyone; explosions are recomputed by
//     every game from the replicated wreck, so it blows up everywhere without counting the damage twice.
//   - traffic, pedestrians, the trouble level and responders (life.js), props and the economy stay local to each
//     player (each game runs its own); a traffic car someone takes becomes a shared vehicle on the fly.
//
// Pure part (node, test/islands-online.test.js): VG.IslandsOnline.pack(state) / unpack(array) (quantized vehicle
//   state), packMe / unpackMe (soldier), Q (quantization steps), newBuf / pushSample / sampleAt (interpolation),
//   newTable / claim / release / free / heard / dropPlayer (ownership), shareDamage(why, simulatedHere),
//   relayKeep(dist, n), keyFor(kind, x, z), dynKey(me, n, kind) / dynKind(key).
// Runtime: VG.IslandsOnline.begin(opts) and joined / left / end / owners (called by net.js), onData(from, msg),
//   active(), state() (counts for tests); Islands hook 'online'.
(function (root) {
  const VG = root.VG = root.VG || {};
  const IO = VG.IslandsOnline = VG.IslandsOnline || {};
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const fin = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d || 0);
  const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const r2 = (v) => Math.round(fin(v) * 100) / 100;

  // =====================================================================================================
  // pure
  // =====================================================================================================
  // quantization steps: position 5 cm, angles 2 mrad, velocity 0.1 m/s, aux (steer / throttle / rotor) 0.01
  const Q = IO.Q = { pos: 20, ang: 500, vel: 10, aux: 100 };
  const qi = (v, k) => Math.round(fin(v) * k);
  // vehicle state: {x, y, z, rx, ry, rz (body rotation, order 'YXZ'; ry = yaw), vx, vy, vz, aux, speed, health,
  //                 ground, afloat, sunk, drv (someone at the wheel)}
  IO.pack = function (s) {
    const f = (s.ground ? 1 : 0) | (s.afloat ? 2 : 0) | (s.sunk ? 4 : 0) | (s.drv ? 8 : 0);
    return [qi(s.x, Q.pos), qi(s.y, Q.pos), qi(s.z, Q.pos), qi(s.rx, Q.ang), qi(wrapA(fin(s.ry)), Q.ang), qi(s.rz, Q.ang),
      qi(s.vx, Q.vel), qi(s.vy, Q.vel), qi(s.vz, Q.vel), qi(s.aux, Q.aux), qi(s.speed, Q.vel), Math.max(0, Math.ceil(fin(s.health))), f];
  };
  IO.unpack = function (a) {
    if (!Array.isArray(a) || a.length < 13) return null;
    const n = (i, k) => fin(a[i]) / k, f = a[12] | 0;
    return { x: n(0, Q.pos), y: n(1, Q.pos), z: n(2, Q.pos), rx: n(3, Q.ang), ry: n(4, Q.ang), rz: n(5, Q.ang),
      vx: n(6, Q.vel), vy: n(7, Q.vel), vz: n(8, Q.vel), aux: n(9, Q.aux), speed: n(10, Q.vel), health: Math.max(0, fin(a[11])),
      ground: !!(f & 1), afloat: !!(f & 2), sunk: !!(f & 4), drv: !!(f & 8) };
  };
  // a player's own soldier: [x, y, z, yaw, pitch, height, weapon, alive, health, lean, vehicle key or 0]
  IO.packMe = function (m) {
    return [r2(m.x), r2(m.y), r2(m.z), Math.round(wrapA(fin(m.yaw)) * 1000) / 1000, Math.round(fin(m.pitch) * 1000) / 1000, r2(m.h || 1.8),
      m.w | 0, m.alive ? 1 : 0, Math.max(0, Math.round(fin(m.health))), r2(clamp(fin(m.lean), -1, 1)), m.veh || 0];
  };
  IO.unpackMe = function (a) {
    if (!Array.isArray(a) || a.length < 10) return null;
    return { x: fin(a[0]), y: fin(a[1]), z: fin(a[2]), yaw: fin(a[3]), pitch: clamp(fin(a[4]), -1.6, 1.6), h: clamp(fin(a[5], 1.8), 0.5, 2.2),
      w: Math.max(0, a[6] | 0), alive: !!a[7], health: clamp(fin(a[8]), 0, 200), lean: clamp(fin(a[9]), -1, 1),
      veh: typeof a[10] === 'string' ? a[10].slice(0, 48) : 0 };
  };

  // ---------- interpolation: samples stamped with the receive time (ms), shown DELAY ms in the past ----------
  IO.DELAY = 100; IO.EXTRA = 250; // extrapolate at most this far past the newest sample
  IO.newBuf = () => ({ s: [] });
  IO.pushSample = function (buf, t, st) {
    const s = buf.s;
    if (s.length && t <= s[s.length - 1].t) t = s[s.length - 1].t + 1; // keep the times increasing
    s.push({ t, st });
    while (s.length > 10) s.shift();
  };
  const lerp = (a, b, k) => a + (b - a) * k;
  const lerpA = (a, b, k) => a + wrapA(b - a) * k;
  // the state at time t (ms): between the two samples around it, or the newest one moved on by its velocity (capped)
  IO.sampleAt = function (buf, t, out) {
    const s = buf.s; out = out || {};
    if (!s.length) return null;
    let a = s[0], b = null;
    if (t <= a.t) return Object.assign(out, a.st);
    for (let i = 1; i < s.length; i++) { if (s[i].t >= t) { b = s[i]; a = s[i - 1]; break; } }
    if (!b) { // past the newest sample: extrapolate
      const n = s[s.length - 1], dt = Math.min(t - n.t, IO.EXTRA) / 1000;
      Object.assign(out, n.st);
      out.x = n.st.x + n.st.vx * dt; out.y = n.st.y + n.st.vy * dt; out.z = n.st.z + n.st.vz * dt;
      return out;
    }
    const k = (t - a.t) / Math.max(1, b.t - a.t), A = a.st, B = b.st;
    Object.assign(out, B);
    if (Math.hypot(B.x - A.x, B.z - A.z) > 60) return out; // a teleport (a respawned wreck): no sweep across the map
    for (const f of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'aux', 'speed']) out[f] = lerp(A[f], B[f], k);
    for (const f of ['rx', 'ry', 'rz']) out[f] = lerpA(A[f], B[f], k);
    return out;
  };

  // ---------- ownership (the host's table): key -> {owner, drv (at the wheel now), t (last heard, ms)} ----------
  IO.STALE = 6000; // a driver who sent nothing for this long loses the vehicle to the next claim
  IO.newTable = () => ({});
  // live(id) -> that player is still here. The first claim wins; a vehicle its driver got out of is free to take.
  IO.claim = function (tab, key, pid, now, live) {
    const r = tab[key];
    if (!r || r.owner === pid || !r.drv || (live && !live(r.owner)) || now - r.t > IO.STALE) {
      tab[key] = { owner: pid, drv: true, t: now };
      return { ok: true, owner: pid };
    }
    return { ok: false, owner: r.owner };
  };
  IO.release = function (tab, key, pid, now) { const r = tab[key]; if (!r || r.owner !== pid) return false; r.drv = false; r.t = now; return true; };
  IO.free = function (tab, key, pid) { const r = tab[key]; if (!r || r.owner !== pid || r.drv) return false; delete tab[key]; return true; };
  IO.heard = function (tab, key, pid, now) { const r = tab[key]; if (r && r.owner === pid) r.t = now; };
  IO.dropPlayer = function (tab, pid) { const out = []; for (const k in tab) if (tab[k].owner === pid) { out.push(k); delete tab[k]; } return out; };
  // which vehicle damage is sent to the others: a bullet hit happens in one game only, a crash in the game that
  // simulates the vehicle; explosions are recomputed everywhere from the replicated wreck (sending them = twice)
  IO.shareDamage = (why, simulatedHere) => why === 'bullet' || ((why === 'crash' || why === 'land') && !!simulatedHere);
  // the host relays vehicle states: every packet near the receiver, one in four beyond 900 m
  IO.relayKeep = (dist, n) => dist < 900 || n % 4 === 0;
  // every game builds the same parked fleet and aircraft, so kind + home spot names a shared vehicle
  IO.keyFor = (kind, x, z) => `${kind}@${Math.round(fin(x))},${Math.round(fin(z))}`;
  // a vehicle made shared on the fly (a traffic car someone took): the key carries its kind
  IO.dynKey = (me, n, kind) => `${me}~${n}~${kind}`;
  IO.dynKind = (key) => { const p = String(key).split('~'); return p.length === 3 && /^[a-z]+$/.test(p[2]) ? p[2] : null; };

  if (typeof root.THREE === 'undefined' || !root.document) return; // node: the pure part only

  // =====================================================================================================
  // runtime (browser)
  // =====================================================================================================
  const I = VG.Islands = VG.Islands || {};
  I.hooks = I.hooks || [];
  const safeName = (s) => String(s || '').replace(/[<>&"']/g, '').trim().slice(0, 12) || 'Player';
  const GENERIC = { explosion: { id: 'explosion', name: 'Explosion', icon: '✹' }, crash: { id: 'crash', name: 'Crash', icon: '✹' }, fall: { id: 'fall', name: 'Fall', icon: '⤓' } };
  const defOf = (w) => (VG.WEAPONS && VG.WEAPONS[w]) || GENERIC[w] || GENERIC.explosion;
  const AIRK = { plane: 1, heli: 1 };
  const NOOP = () => 0;
  const net = () => VG.Net;
  const game = () => VG.Game;
  let S = null, pending = null;

  IO.active = () => !!S;
  IO.state = function () {
    if (!S) return null;
    return { me: S.me, role: S.role, pvp: S.pvp, puppets: [...S.puppets.keys()], keyed: S.keyed.size, mine: [...S.mine.keys()],
      remote: [...S.remote.keys()], table: S.table ? JSON.parse(JSON.stringify(S.table)) : null, sent: S.sent, got: S.got };
  };
  IO.owners = function () { const o = {}; if (S && S.table) for (const k in S.table) o[k] = S.table[k].owner; return o; };

  // ---------- start / end: net.js calls these on the host and on every guest ----------
  IO.begin = function (o) {
    const g = game(); if (!g || !I.start) return;
    pending = { role: o.role === 'host' ? 'host' : 'guest', me: String(o.me), pvp: o.pvp !== false, roster: (o.roster || []).slice(0, 8), own: o.own || {} };
    pending.oldWx = g.settings.wx;
    if (o.wx) g.settings.wx = o.wx; // everyone gets the host's time and weather (the choice is restored once built)
    const n = net(); if (n && n.role) n.holdLeave = true; // the world build leaves any open lobby: not this one
    I.start();
  };
  IO.end = function () { if (S) teardown(); pending = null; };

  function send(m, except) { const n = net(); if (!S || !n || !n.isend) return; S.sent++; n.isend(m, except); }
  function sendTo(id, m) { const n = net(); if (!S || !n || !n.isendTo) return; S.sent++; n.isendTo(id, m); }
  const isHost = () => !!S && S.role === 'host';

  // what game.js talks to as G.net. isHost() is true so every game simulates locally (health, regeneration, its own
  // bots); the network side is done by the wrappers below.
  const NET = {
    isHost: () => true, ready() {}, hit() {}, dmgTo() {}, kill() {}, spawn() {}, air() {}, boom() {}, jet() {}, end() {},
    shot(id, f, e, w) {
      if (!S || id !== game().player.id) return; // only our own soldier's shots (local bots stay local)
      send({ t: 'ish', id: S.me, f: f.map(r2), e: e.map(r2), w });
    },
    update(real) { if (S) VG.safe('islands-online', () => netUpdate(real)); },
  };

  function setup(w) {
    const g = w.G, o = pending; pending = null;
    if (o.oldWx !== undefined) g.settings.wx = o.oldWx;
    S = {
      role: o.role, me: o.me, pvp: o.pvp, names: new Map(), puppets: new Map(), keyed: new Map(), mine: new Map(), remote: new Map(),
      table: o.role === 'host' ? IO.newTable() : null, dseq: 0, meT: 0, vsT: 0, keyT: 0, relayN: new Map(), sent: 0, got: 0,
      attached: false, wasAlive: true, killSent: false, applying: false, H: {}, pos: new Map(),
    };
    for (const r of o.roster) if (r && r.id !== undefined && String(r.id) !== S.me) S.names.set(String(r.id), safeName(r.name));
    // G.online: one team (voice chat reads the roster: everyone hears everyone)
    g.net = NET; g.online = { islands: true, role: o.role, roster: [{ id: S.me, name: 'You', team: 0 }].concat([...S.names].map(([id, name]) => ({ id, name, team: 0 }))) };
    keyVehicles(true);
    for (const k in o.own) if (String(o.own[k]) !== S.me) remoteEntry(k, String(o.own[k])); // who drives what right now
    hookIn(g);
    I.radarExtra = (I.radarExtra || []).filter(f => !f.online);
    const dots = (c, gg, k) => {
      if (!S) return;
      c.fillStyle = '#ffd84d';
      for (const p of S.puppets.values()) {
        if (!p.alive) continue;
        c.beginPath(); c.arc(p.pos.x, p.pos.z, 4.5 / k * 0.6, 0, Math.PI * 2); c.fill();
      }
    };
    dots.online = true;
    I.radarExtra.push(dots);
  }

  // puppets join the actor list once the world has made it (after every start hook)
  function attach() {
    const g = game();
    if (S.attached || !g.actors || !g.player || !g.byId) return;
    S.attached = true;
    // building the world held this tab for a while: don't count that as the others going quiet
    const n = net(), now = performance.now();
    if (n) { n.lastHost = now; if (n.conns) for (const c of n.conns.values()) c.vgSeen = now; }
    for (const [id, name] of [...S.names]) addPuppet(id, name);
  }
  function addPuppet(id, name) {
    const g = game();
    if (S.puppets.has(id) || !g.scene || !g.remotes) return;
    const r = new VG.Remote(g, safeName(name), 0, 1 + S.puppets.size, id, true);
    r.netPlayer = true; r.ready = false; r.alive = false; r.health = 0; r.model.visible = false; r.tLean = 0; r.lean = 0;
    S.puppets.set(id, r); S.names.set(id, r.name);
    const ro = g.online && g.online.roster; if (ro && !ro.some(x => x.id === id)) ro.push({ id, name: r.name, team: 0 });
    g.remotes.push(r); g.actors.push(r); g.byId.set(id, r);
  }
  function removePuppet(id) {
    const g = game(), r = S.puppets.get(id);
    S.names.delete(id);
    const ro = g.online && g.online.roster; if (ro) { const i = ro.findIndex(x => x.id === id); if (i >= 0) ro.splice(i, 1); }
    if (!r) return;
    S.puppets.delete(id);
    if (r.model && r.model.parent) r.model.parent.remove(r.model);
    if (g.remotes) g.remotes = g.remotes.filter(x => x !== r);
    if (g.actors) g.actors = g.actors.filter(x => x !== r);
    if (g.byId && g.byId.get(id) === r) g.byId.delete(id);
  }

  // ---------- wrappers on the shared game (each undone only while still ours) ----------
  const isNetPlayer = (x) => !!x && (x.netPlayer || x === game().player);
  function hookIn(g) {
    const H = S.H, V = VG.Vehicles;
    // local victims are simulated as offline (no G.net); a puppet is never damaged here: its owner decides
    H.prevDamage = g.damage;
    H.damage = function (victim, amount, attacker, def, head, dir, dist) {
      if (!S || g.mode !== 'islands' || !victim) return H.prevDamage.apply(this, arguments);
      if (victim.netPlayer) {
        if (attacker === g.player && S.pvp && victim.alive && amount > 0) {
          sendTo(victim.id, { t: 'ih', v: victim.id, a: S.me, d: r2(amount), hd: head ? 1 : 0, w: (def && def.id) || 'explosion',
            dx: r2(dir ? dir.x : 0), dz: r2(dir ? dir.z : 0), dist: r2(dist || 0) });
          if (VG.HUD) VG.HUD.hitmarker(head ? 'head' : 'hit');
          if (VG.Audio) { if (head) VG.Audio.headshot(); else VG.Audio.hitmarker(); }
        }
        return undefined;
      }
      const me = g.player, was = me.alive, saved = g.net;
      g.net = null;
      let r;
      try { r = H.prevDamage.apply(this, arguments); } finally { g.net = saved; }
      if (S && victim === me && was && !me.alive) announceDeath(attacker, def, head, dir, dist);
      return r;
    };
    g.damage = H.damage;
    H.prevHostile = g.hostile;
    H.hostile = function (a, b) {
      if (S && g.mode === 'islands' && !S.pvp && isNetPlayer(a) && isNetPlayer(b)) return false;
      return H.prevHostile(a, b);
    };
    g.hostile = H.hostile;
    // you respawn yourself (in deathmatch the host places guests)
    H.prevRespawn = g.respawnPlayer;
    H.respawn = function (sx) {
      if (!S || g.mode !== 'islands' || sx !== undefined) return H.prevRespawn.apply(this, arguments);
      const saved = g.net; g.net = null;
      try { return H.prevRespawn.apply(this, arguments); } finally { g.net = saved; if (S) S.killSent = false; }
    };
    g.respawnPlayer = H.respawn;
    if (V) {
      H.prevDam = V.onDamage;
      H.dam = function (v, a, why) {
        if (H.prevDam) VG.safe('vehicle-damage', () => H.prevDam(v, a, why));
        if (S && !S.applying && v && v.netKey && a > 0 && IO.shareDamage(why, !S.remote.has(v.netKey))) send({ t: 'vd', k: v.netKey, a: r2(a), why });
      };
      V.onDamage = H.dam;
    }
  }
  function hookOut(g) {
    const H = S.H, V = VG.Vehicles;
    if (g.damage === H.damage) g.damage = H.prevDamage;
    if (g.hostile === H.hostile) g.hostile = H.prevHostile;
    if (g.respawnPlayer === H.respawn) g.respawnPlayer = H.prevRespawn;
    if (V && V.onDamage === H.dam) V.onDamage = H.prevDam || null;
  }
  // getting in and out (vehicles.js and air.js call these; chained once at load, like life.js and sound.js)
  const prevEnter = I.onEnter, prevExit = I.onExit;
  I.onEnter = (v) => { if (prevEnter) prevEnter(v); if (S) VG.safe('online-enter', () => entered(v)); };
  I.onExit = (v) => { if (prevExit) prevExit(v); if (S) VG.safe('online-exit', () => exited(v)); };

  function announceDeath(attacker, def, head, dir, dist) {
    if (S.killSent) return;
    S.killSent = true;
    const a = attacker && attacker.netPlayer ? attacker.id : null;
    send({ t: 'ik', v: S.me, a, w: (def && def.id) || 'explosion', hd: head ? 1 : 0, dx: dir ? r2(dir.x) : null, dz: dir ? r2(dir.z) : null, dist: r2(dist || 0) });
  }

  // ---------- vehicles: keys, ownership, streaming ----------
  const shareable = (v) => !!v && !v.removed && !!v.spec && !!v.group && v.kind !== 'rocket' && v.kind !== 'parachute' && !v.lifeAI && !v.aiPilot;
  function keyVehicles(all) {
    const V = VG.Vehicles; if (!V || !V.list) return;
    for (const v of V.list) {
      if (v.netKey || !shareable(v)) continue;
      if (!all && !v.home) continue; // later on only aircraft respawned at home; others get a key when driven
      const h = v.home || v.pos;
      let k = IO.keyFor(v.kind, h.x, h.z), n = 1;
      while (S.keyed.has(k) && S.keyed.get(k) !== v && !S.keyed.get(k).removed) k = IO.keyFor(v.kind, h.x, h.z) + '#' + (++n);
      v.netKey = k; S.keyed.set(k, v);
    }
  }
  function stateOf(v) {
    const rot = v.group.rotation, m = S.mine.get(v.netKey);
    const aux = v.kind === 'plane' ? v.thr : v.kind === 'heli' ? v.spool : v.steer;
    return { x: v.pos.x, y: v.pos.y, z: v.pos.z, rx: rot.x, ry: v.yaw, rz: rot.z, vx: v.vx, vy: v.vy || 0, vz: v.vz, aux: aux || 0, speed: v.speed || 0,
      health: v.health, ground: v.onGround, afloat: v.afloat, sunk: v.sunk, drv: !!(m && m.drv) };
  }
  // put a received state on a vehicle (the body angles go back into each kind's own fields, so a new driver
  // carries on from there)
  function applyState(v, st, dt) {
    v.pos.x = st.x; v.pos.y = st.y; v.pos.z = st.z; v.yaw = st.ry; v.vx = st.vx; v.vy = st.vy; v.vz = st.vz; v.speed = st.speed;
    v.onGround = st.ground; v.afloat = st.afloat; v.sunk = st.sunk;
    if (v.kind === 'plane') { v.pitch = st.rx; v.bank = -st.rz; v.thr = st.aux; }
    else if (v.kind === 'heli') { v.tiltF = -st.rx; v.tiltS = -st.rz; v.spool = st.aux; }
    else { v.pitch = st.rx; v.roll = st.rz; v.steer = st.aux; }
    v.group.position.set(st.x, st.y, st.z); v.group.rotation.set(st.rx, st.ry, st.rz, 'YXZ');
    v.spin = (v.spin || 0) + (st.speed || 0) * (dt || 0);
    for (const w of v.wheels || []) { w.mesh.rotation.x = -v.spin / w.r; w.pivot.rotation.y = w.front ? -v.steer * 0.5 : 0; }
  }
  function remoteEntry(k, owner) {
    let v = S.keyed.get(k);
    if (!v || v.removed) v = spawnDynamic(k);
    if (!v) return null;
    let e = S.remote.get(k);
    if (!e) {
      S.mine.delete(k);
      e = { v, buf: IO.newBuf(), owner, orig: v.update, out: {} };
      v.update = NOOP; // its driver's game simulates it; here it only follows
      if (v.park) { VG.Phys.remove(v.park); v.park = null; }
      S.remote.set(k, e);
    }
    e.owner = owner;
    return e;
  }
  function releaseRemote(k, st) {
    const e = S.remote.get(k); if (!e) return;
    S.remote.delete(k);
    const v = e.v;
    if (st) applyState(v, st, 0);
    if (v.update === NOOP) v.update = e.orig;
    if (v.driver && v.driver.netPlayer) v.driver = null;
    // one local step settles it and parks it again (its collision box)
    if (!v.spec.boat && !AIRK[v.kind] && v.health > 0 && Math.hypot(v.vx, v.vz) <= 0.05) v.vx = 0.06;
  }
  function spawnDynamic(k) {
    const kind = IO.dynKind(k); if (!kind) return null;
    let v = null;
    if (AIRK[kind] && VG.Air && VG.Air.spawn) v = VG.Air.spawn(kind, 0, -200, 0, 0, {});
    else if (VG.Vehicles && VG.Vehicles.KINDS && VG.Vehicles.KINDS[kind] && !VG.Vehicles.KINDS[kind].air) v = VG.Vehicles.spawn(kind, 0, -200, 0, 0, { seed: 3 });
    if (!v) return null;
    v.netKey = k; v.dynamic = true; S.keyed.set(k, v);
    return v;
  }
  function entered(v) {
    if (!shareable(v)) return;
    if (!v.netKey) { const k = IO.dynKey(S.me, ++S.dseq, v.kind); v.netKey = k; S.keyed.set(k, v); }
    const k = v.netKey, e = S.remote.get(k);
    if (e) { S.remote.delete(k); if (v.update === NOOP) v.update = e.orig; } // it was coasting under someone else: ours now
    S.mine.set(k, { v, drv: true, restT: 0 });
    if (isHost()) hostClaim(k, S.me); else send({ t: 'vc', k });
    S.vsT = 0; // its state goes out at once
  }
  function exited(v) {
    const k = v && v.netKey, m = k && S.mine.get(k);
    if (!m || !m.drv) return;
    m.drv = false; m.restT = 0;
    if (isHost()) { IO.release(S.table, k, S.me, performance.now()); send({ t: 'vo', k, o: S.me, d: 0 }); } else send({ t: 'vr', k });
  }
  // the local player loses a vehicle someone else claimed first
  function kickOut(k, owner) {
    const g = game(), v = S.keyed.get(k);
    S.mine.delete(k);
    if (v && g.driving === v) {
      if (v.exit) v.exit();
      if (VG.HUD) VG.HUD.banner('TAKEN', (S.names.get(owner) || 'ANOTHER PLAYER').toUpperCase() + ' GOT THERE FIRST');
    }
  }
  function hostClaim(k, pid) {
    const n = net(), live = (id) => id === S.me || !!(n && n.conns && n.conns.has(id));
    const r = IO.claim(S.table, k, pid, performance.now(), live);
    if (r.ok) {
      send({ t: 'vo', k, o: pid, d: 1 });
      if (pid !== S.me) { if (S.mine.has(k)) kickOut(k, pid); remoteEntry(k, pid); }
    } else if (pid === S.me) kickOut(k, r.owner);
    else sendTo(pid, { t: 'vx', k, o: r.owner });
  }

  // ---------- per frame ----------
  function netUpdate(real) {
    const g = game(), p = g.player, n = net();
    attach();
    if (n && n.housekeep) n.housekeep();
    if (!S) return; // the session ended (the host went away)
    // a death that did not come through G.damage (drowning, the world's edge...)
    if (S.wasAlive && !p.alive) announceDeath(null, GENERIC.fall, false, null, 0);
    if (p.alive) S.killSent = false;
    S.wasAlive = p.alive;
    S.meT -= real;
    if (S.meT <= 0) {
      S.meT = 1 / 15;
      const dv = g.driving && g.driving.netKey ? g.driving.netKey : 0;
      send({ t: 'im', id: S.me, s: IO.packMe({ x: p.pos.x, y: p.pos.y, z: p.pos.z, yaw: p.yaw, pitch: p.pitch, h: p.height, w: VG.WEAPON_ORDER.indexOf(p.cur),
        alive: p.alive, health: p.health, lean: p.lean || 0, veh: dv }) });
    }
    S.vsT -= real;
    if (S.vsT > 0) return;
    S.vsT = 1 / 12;
    const list = [];
    for (const [k, m] of S.mine) {
      const v = m.v;
      if (v.removed) { S.mine.delete(k); continue; }
      if (!m.drv) {
        // coasting after we got out: keep sending until it rests (boats bob on the swell: 3 s slow counts)
        const slow = Math.hypot(v.vx, v.vz) < (v.spec.boat ? 0.4 : 0.06) && (v.spec.boat || v.onGround || v.health <= 0);
        m.restT = slow ? m.restT + 1 / 12 : 0;
        if (m.restT > (v.spec.boat ? 3 : 0.4)) {
          S.mine.delete(k);
          send({ t: 'vz', k, s: IO.pack(stateOf(v)) });
          if (isHost()) IO.free(S.table, k, S.me);
          continue;
        }
      }
      list.push([k, IO.pack(stateOf(v))]);
    }
    if (!list.length) return;
    send({ t: 'vs', id: S.me, v: list });
    if (isHost()) for (const [k] of list) IO.heard(S.table, k, S.me, performance.now());
  }
  function tick(dt, real, g) {
    if (g.mode !== 'islands') return;
    attach();
    if (++S.keyT % 120 === 0) keyVehicles(false);
    const t = performance.now() - IO.DELAY;
    for (const [k, e] of S.remote) {
      const v = e.v;
      if (v.removed) { S.remote.delete(k); continue; }
      if (v.update !== NOOP && g.driving !== v) { e.orig = v.update; v.update = NOOP; } // a module swapped it back
      const st = IO.sampleAt(e.buf, t, e.out);
      if (!st) continue;
      applyState(v, st, dt);
      if (st.health < v.health - 0.5) { S.applying = true; try { VG.Vehicles.damage(v, v.health - st.health, 'sync'); } finally { S.applying = false; } }
      const pup = S.puppets.get(e.owner);
      if (st.drv && v.health > 0 && pup) v.driver = pup; else if (v.driver && v.driver.netPlayer) v.driver = null;
    }
    // a puppet riding in a vehicle is hidden (the vehicle shows where it is)
    for (const pup of S.puppets.values()) {
      if (pup.inVeh) pup.model.visible = false;
      else if (pup.alive && !pup.model.visible) pup.model.visible = true;
    }
  }

  // ---------- receiving ----------
  IO.onData = function (from, m) {
    if (!S || !m || typeof m !== 'object' || typeof m.t !== 'string') return;
    S.got++;
    from = String(from);
    const host = isHost();
    if (host) { // the host speaks for every guest: their ids can't be forged
      if ('id' in m) m.id = from;
      if (m.t === 'ik') m.v = from;
      if (m.t === 'ih') m.a = from;
      if (m.to !== undefined) { // for one player
        const to = String(m.to); delete m.to;
        if (to !== S.me) { sendTo(to, m); return; }
      }
    }
    switch (m.t) {
      case 'im': {
        const id = String(m.id), st = IO.unpackMe(m.s), pup = S.puppets.get(id);
        if (host) { if (st) S.pos.set(from, st); send(m, from); }
        if (!st || !pup) return;
        pup.health = st.health;
        if (st.alive && !pup.alive) { pup.spawnAt(st.x, st.y, st.z, st.yaw); pup.model.visible = true; }
        else if (!st.alive && pup.alive) { pup.die(null); pup.health = 0; }
        if (st.alive) { pup.setState(st.x, st.y, st.z, st.yaw, st.pitch, st.h, st.w); pup.tLean = st.lean; }
        pup.inVeh = !!st.veh;
        return;
      }
      case 'ish': {
        const pup = S.puppets.get(String(m.id));
        if (host) send(m, from);
        if (pup && pup.alive) showShot(pup, m);
        return;
      }
      case 'ih': takeHit(String(m.a), m); return;
      case 'ik': {
        if (host) send(m, from);
        const pup = S.puppets.get(String(m.v)), g = game();
        if (!pup || !pup.alive) return;
        const a = m.a === S.me ? g.player : (m.a ? S.puppets.get(String(m.a)) : null);
        pup.health = 0;
        g.applyKill(pup, a || null, defOf(m.w), !!m.hd, m.dx != null ? { x: fin(m.dx), y: 0, z: fin(m.dz) } : null, fin(m.dist));
        return;
      }
      case 'vs': {
        if (host) relayVs(from, m);
        if (!Array.isArray(m.v)) return;
        const owner = String(m.id), now = performance.now();
        for (const it of m.v.slice(0, 12)) {
          if (!Array.isArray(it)) continue;
          const k = String(it[0]), st = IO.unpack(it[1]);
          if (!st) continue;
          const mine = S.mine.get(k);
          if (mine && mine.drv) continue; // we are driving it: ours wins here (the host settles it)
          const e = remoteEntry(k, owner); if (!e) continue;
          IO.pushSample(e.buf, now, st);
          if (host) IO.heard(S.table, k, owner, now);
        }
        return;
      }
      case 'vc': if (host) hostClaim(String(m.k), from); return;
      case 'vr': if (host && IO.release(S.table, String(m.k), from, performance.now())) send({ t: 'vo', k: String(m.k), o: from, d: 0 }); return;
      case 'vo': { // ownership news from the host
        if (host) return;
        const k = String(m.k), o = String(m.o);
        if (o === S.me) return;
        if (S.mine.has(k)) kickOut(k, o);
        remoteEntry(k, o);
        return;
      }
      case 'vx': if (!host) kickOut(String(m.k), String(m.o)); return; // our claim lost
      case 'vz': { // the owner's vehicle came to rest: every game simulates it locally again
        const k = String(m.k);
        if (host) { IO.free(S.table, k, from); send(m, from); }
        const e = S.remote.get(k);
        if (e && e.owner === (host ? from : e.owner)) releaseRemote(k, IO.unpack(m.s));
        return;
      }
      case 'vd': {
        if (host) send(m, from);
        const v = S.keyed.get(String(m.k)), a = clamp(fin(m.a), 0, 1e4);
        if (!v || v.removed || v.health <= 0 || !(a > 0)) return;
        S.applying = true;
        try { VG.Vehicles.damage(v, a, m.why === 'crash' || m.why === 'land' ? m.why : 'bullet'); } finally { S.applying = false; }
        return;
      }
      case 'ijoin': if (!host && String(m.id) !== S.me) { S.names.set(String(m.id), safeName(m.name)); if (S.attached) addPuppet(String(m.id), m.name); banner(m.name, 'JOINED'); } return;
      case 'ileft': if (!host) dropPlayer(String(m.id), m.name); return;
    }
  };
  // vehicle states: everything near the receiver, a quarter of the packets for far-away ones
  function relayVs(from, m) {
    const n = net(); if (!n || !n.ipeers || !Array.isArray(m.v)) return;
    for (const id of n.ipeers()) {
      if (id === from) continue;
      const at = S.pos.get(id), cnt = (S.relayN.get(id) || 0) + 1; S.relayN.set(id, cnt);
      const list = at ? m.v.filter(it => { const st = Array.isArray(it) && IO.unpack(it[1]); return st && IO.relayKeep(Math.hypot(st.x - at.x, st.z - at.z), cnt); }) : m.v;
      if (list.length) sendTo(id, { t: 'vs', id: from, v: list });
    }
  }
  function takeHit(attackerId, m) {
    const g = game(), p = g.player, a = S.puppets.get(attackerId), def = defOf(m.w);
    if (!S.pvp || !p.alive || !a) return;
    const cap = def.dmg ? def.dmg * (def.headMult || 1) * 1.05 : 300;
    const d = clamp(fin(m.d), 0, cap);
    if (!(d > 0)) return;
    g.damage(p, d, a, def, !!m.hd, { x: fin(m.dx), y: 0, z: fin(m.dz) }, fin(m.dist));
  }
  function showShot(a, m) {
    const f = m.f, e = m.e, def = defOf(m.w), g = game();
    if (!Array.isArray(f) || !Array.isArray(e) || f.length < 3 || e.length < 3) return;
    const F = f.slice(0, 3).map(x => fin(x)), E = e.slice(0, 3).map(x => fin(x));
    a.lastFired = g.now;
    VG.FX.tracer(F[0], F[1], F[2], E[0], E[1], E[2]);
    VG.FX.muzzle(F[0], F[1], F[2], false);
    if (VG.Audio && def.sound) VG.Audio.shot(def.sound, false, F[0], F[2]);
    g.bulletPast(F, E);
  }
  function banner(name, what) { if (VG.HUD) VG.HUD.banner(safeName(name).toUpperCase() + ' ' + what, 'FREE ROAM'); }
  function dropPlayer(id, name) {
    for (const [k, e] of [...S.remote]) if (e.owner === id) releaseRemote(k, null);
    if (S.table) IO.dropPlayer(S.table, id);
    S.pos.delete(id); S.relayN.delete(id);
    removePuppet(id);
    banner(name, 'LEFT');
  }
  // net.js (host): a guest joined the running session / left it
  IO.joined = function (id, name) {
    if (!S) return;
    id = String(id); S.names.set(id, safeName(name));
    if (S.attached) addPuppet(id, name);
    send({ t: 'ijoin', id, name: safeName(name) }, id);
    banner(name, 'JOINED');
  };
  IO.left = function (id, name) {
    if (!S) return;
    id = String(id);
    dropPlayer(id, name);
    send({ t: 'ileft', id, name: safeName(name) });
  };

  function teardown() {
    const g = game();
    for (const [k] of [...S.remote]) releaseRemote(k, null);
    for (const id of [...S.puppets.keys()]) removePuppet(id);
    hookOut(g);
    I.radarExtra = (I.radarExtra || []).filter(f => !f.online);
    if (g.net === NET) g.net = null;
    if (g.online && g.online.islands) g.online = null;
    S = null;
  }

  I.hooks.push({
    name: 'online',
    start(w) { if (S) teardown(); if (pending) setup(w); },
    stop() { if (S) teardown(); },
    tick(dt, real, g) { if (S) tick(dt, real, g); },
  });
})(typeof window !== 'undefined' ? window : globalThis);
