// Online team deathmatch (1v1 / 2v2 / 4v4) over WebRTC with PeerJS. Star topology: the host's browser
// runs the match (bots, health, kills, spawns) and relays everything. Each player moves their own soldier
// and reports their own hits (favour-the-shooter), so shooting feels instant even with some latency.
// Empty slots are filled with bots; a bot takes over if a player leaves mid-match.
// Islands free roam (mode 'islands', up to 4 players, join mid-session) uses the same lobby and links; its game
// messages are handled by js/islands/online.js (VG.IslandsOnline). ?netloop=1 swaps PeerJS for an in-browser
// loopback (BroadcastChannel between tabs of one browser) for local two-tab testing.
(function () {
  const VG = window.VG, G = VG.Game;
  const $ = (id) => document.getElementById(id);
  const PREFIX = 'vanguard-web-v1-';
  const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const PROTOCOL = 1;
  const GOALS = { 1: 15, 2: 20, 4: 30 };
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* private mode */ } },
  };

  const N = VG.Net = {
    role: null, peer: null, code: '', size: 2, players: [], me: null, conns: new Map(), host: null,
    inMatch: false, sendT: 0, error: '', mode: 'tdm', pvp: true,
  };
  const ISLANDS_MAX = 4;
  const IO = () => VG.IslandsOnline;
  const islands = () => N.mode === 'islands' && !!IO();
  const maxPlayers = () => (islands() ? ISLANDS_MAX : N.size * 2);

  const r2 = (v) => Math.round(v * 100) / 100;
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d || 0);
  const str = (v) => String(v || '').replace(/[<>&"]/g, '').trim().slice(0, 12);
  const makeCode = () => { let s = ''; for (let i = 0; i < 6; i++) s += ALPHABET[(Math.random() * ALPHABET.length) | 0]; return s; };
  const cleanCode = (s) => (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  const myName = () => str($('onName').value) || 'Player';

  function peerOptions(ice) {
    const q = new URLSearchParams(location.search), o = { debug: 0 };
    if (q.get('peerhost')) { o.host = q.get('peerhost'); o.port = +(q.get('peerport') || 443); o.path = q.get('peerpath') || '/'; o.secure = q.get('peersecure') !== '0'; }
    if (ice && window.FSGIce) o.config = FSGIce.config(ice); // TURN relays so players on different networks can connect
    return o;
  }
  // fetch relay credentials first (normally already prefetched), then run the lobby step
  let iceTicket = 0;
  function withIce(fn) {
    const t = ++iceTicket;
    (window.FSGIce ? FSGIce.get() : Promise.resolve(null)).then(ice => { if (t === iceTicket) fn(ice); });
  }
  // true when the host answered but the two networks never found a working route (needs a TURN relay)
  const stuck = (c) => { const pc = c && c.peerConnection; return !!pc && !!pc.remoteDescription && !['connected', 'completed'].includes(pc.iceConnectionState); };
  const NET_FAIL = "The lobby was found, but your networks couldn't link up (a strict firewall, VPN or mobile network blocks direct connections, and no relay server answered). Try again, or switch one player to another network.";
  function errorText(err) {
    const t = err && err.type;
    if (t === 'peer-unavailable') return `No lobby found for code ${N.code}. Check the code, or ask your friend to create a new one.`;
    if (t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed') return 'Couldn\'t reach the matchmaking server. Check your internet connection and try again.';
    if (t === 'browser-incompatible') return 'This browser can\'t make direct connections (WebRTC is blocked).';
    if (t === 'webrtc') return 'The direct connection failed. A strict firewall or VPN may be blocking it.';
    return 'Something went wrong with the connection. Please try again.';
  }

  // ---------- loopback transport (?netloop=1): tabs of one browser, no servers; mimics a PeerJS DataConnection ----------
  const LOOP = new URLSearchParams(location.search).get('netloop') === '1' && typeof BroadcastChannel !== 'undefined';
  const Loop = {
    conn(bc, me, other) {
      const h = {}, c = {
        relay: false, loop: true, open: false, peer: other, closedFlag: false,
        on(ev, fn) { (h[ev] = h[ev] || []).push(fn); return c; },
        emit(ev, x) { for (const fn of h[ev] || []) { try { fn(x); } catch (e) { console.error(e); } } },
        send(d) { if (c.open) bc.postMessage({ k: 'd', from: me, to: other, d }); },
        close() { if (c.closedFlag) return; bc.postMessage({ k: 'bye', from: me, to: other }); c.gone(); },
        gone() { if (c.closedFlag) return; c.closedFlag = true; c.open = false; c.emit('close'); },
      };
      return c;
    },
    listen(code, onConn) {
      const bc = new BroadcastChannel('vgloop-' + code), conns = new Map();
      bc.onmessage = (e) => {
        const m = e.data || {};
        if (m.k === 'hi' && !conns.has(m.from)) {
          const c = Loop.conn(bc, 'host', m.from); conns.set(m.from, c);
          onConn(c); bc.postMessage({ k: 'ok', from: 'host', to: m.from });
          setTimeout(() => { if (!c.closedFlag) { c.open = true; c.emit('open'); } }, 0);
        } else if (m.to === 'host' && conns.has(m.from)) {
          const c = conns.get(m.from);
          if (m.k === 'd' && c.open) c.emit('data', m.d); else if (m.k === 'bye') { conns.delete(m.from); c.gone(); }
        }
      };
      return { ready: true, close() { for (const c of conns.values()) c.close(); bc.close(); } };
    },
    dial(code) {
      const bc = new BroadcastChannel('vgloop-' + code), me = 'g' + Math.random().toString(36).slice(2, 9), c = Loop.conn(bc, me, 'host');
      bc.onmessage = (e) => {
        const m = e.data || {};
        if (m.to !== me) return;
        if (m.k === 'ok' && !c.open && !c.closedFlag) { c.open = true; c.emit('open'); } else if (m.k === 'd' && c.open) c.emit('data', m.d); else if (m.k === 'bye') c.gone();
      };
      const hi = setInterval(() => { if (c.open || c.closedFlag) { clearInterval(hi); return; } bc.postMessage({ k: 'hi', from: me }); }, 300);
      bc.postMessage({ k: 'hi', from: me });
      const close0 = c.close; c.close = () => { close0(); setTimeout(() => bc.close(), 50); };
      return c;
    },
  };

  // ---------- sending ----------
  function sendConn(c, m) { if (c && c.open) { try { c.send(m); } catch (_) { /* dropped */ } } }
  function toHost(m) { sendConn(N.host, m); }
  function broadcast(m, except) { for (const [id, c] of N.conns) if (id !== except) sendConn(c, m); }
  function sendTo(id, m) { sendConn(N.conns.get(id), m); }

  function destroy() {
    iceTicket++; // cancels a lobby step still waiting for relay credentials
    if (VG.Voice) VG.Voice.reset();
    for (const c of N.conns.values()) { try { c.close(); } catch (_) { /* ignore */ } }
    try { if (N.host) N.host.close(); } catch (_) { /* ignore */ }
    try { if (N.peer) N.peer.destroy(); } catch (_) { /* ignore */ }
    try { if (N.relay) N.relay.close(); } catch (_) { /* ignore */ }
    if (N.inMatch && N.mode === 'islands' && IO()) VG.safe('islands-online', () => IO().end());
    N.peer = null; N.host = null; N.relay = null; N.conns = new Map(); N.inMatch = false; N.players = [];
    G.net = null;
  }

  // ---------- lobby: host ----------
  function create() {
    destroy();
    if (LOOP) { createNow(null); return; }
    if (!window.Peer && !window.FSRelay) return fail('Online play needs the PeerJS library, which didn\'t load.');
    status('Creating lobby…'); withIce(createNow);
  }
  function createNow(ice) {
    destroy();
    N.role = 'host'; N.code = makeCode(); N.size = +$('onSize').value; N.me = 'h'; N.error = '';
    N.mode = $('onMode') && $('onMode').value === 'islands' ? 'islands' : 'tdm';
    N.players = [{ id: 'h', name: myName(), team: 0, pid: PREFIX + N.code }];
    N.nextId = 1;
    status('Creating lobby…'); render();
    if (LOOP) { // local testing: no servers at all
      N.relay = Loop.listen(N.code, acceptGuest); N.peer = { open: true, destroy() {} };
      status(''); render(); return;
    }
    // guests reach us directly (WebRTC) or, when their network blocks that, through the internet relay
    if (window.FSRelay) {
      const relay = N.relay = FSRelay.listen('vanguard', N.code, acceptGuest);
      relay.onready = () => { if (N.relay === relay) { status(''); render(); } };
    }
    if (!window.Peer) return;
    const peer = N.peer = new Peer(PREFIX + N.code, peerOptions(ice));
    if (VG.Voice) VG.Voice.attach(peer);
    peer.on('open', () => { status(''); render(); });
    peer.on('connection', acceptGuest);
    peer.on('error', (err) => {
      if (err.type === 'unavailable-id') { create(); return; }
      if (N.inMatch || err.type === 'peer-unavailable') return;
      if (N.relay && N.relay.ready) { status(''); render(); return; } // direct play is down, the relay still works
      fail(errorText(err));
    });
    peer.on('disconnected', () => { try { peer.reconnect(); } catch (_) { /* ignore */ } });
  }
  function acceptGuest(conn) {
    conn.on('open', () => {
      if (N.players.length >= maxPlayers()) { conn.send({ t: 'full' }); setTimeout(() => conn.close(), 300); return; }
      if (N.inMatch && !islands()) { conn.send({ t: 'busy' }); setTimeout(() => conn.close(), 300); return; }
      const id = 'p' + N.nextId++;
      conn.vgId = id; N.conns.set(id, conn);
      conn.on('data', (m) => onHostData(id, m));
      conn.on('close', () => guestLeft(id));
      conn.on('error', () => guestLeft(id));
    });
  }

  function teamCount(t) { return N.players.filter(p => p.team === t).length; }
  function sendLobby() {
    const base = { t: 'lobby', size: N.size, code: N.code, mode: N.mode, pvp: N.pvp ? 1 : 0, players: N.players.map(p => ({ id: p.id, name: p.name, team: p.team, pid: p.pid })) };
    for (const id of N.conns.keys()) sendTo(id, Object.assign({ you: id }, base));
    render();
    if (VG.Voice) VG.Voice.sync();
  }
  function rebalance() {
    if (N.mode === 'islands') return; // free roam: no teams
    // keep every team within the format's size
    for (const p of N.players) if (teamCount(p.team) > N.size) p.team = 1 - p.team;
  }

  function onHostData(id, m) {
    if (!m || typeof m !== 'object') return;
    const c = N.conns.get(id); if (c) c.vgSeen = performance.now();
    if (m.t === 'bye') { guestLeft(id); return; }
    const pl = N.players.find(p => p.id === id);
    switch (m.t) {
      case 'hello': {
        if (m.v !== PROTOCOL) { sendTo(id, { t: 'reject' }); return; }
        if (pl) return;
        const team = teamCount(0) <= teamCount(1) ? 0 : 1;
        N.players.push({ id, name: str(m.name) || 'Player', team, pid: c && !c.relay && !c.loop ? c.peer : null, relay: !!(c && c.relay) });
        if (N.inMatch && islands()) { // free roam: join the running session
          VG.safe('islands-online', () => IO().joined(id, N.players.find(p => p.id === id).name));
          sendTo(id, islandsStartMsg(id)); sendLobby(); return; // the lobby list keeps voice chat in step
        }
        sendLobby(); return;
      }
      case 'team':
        if (pl && !N.inMatch && teamCount(1 - pl.team) < N.size) { pl.team = 1 - pl.team; sendLobby(); }
        return;
    }
    if (N.inMatch && islands()) { if (pl) VG.safe('islands-online', () => IO().onData(id, m)); return; }
    if (!N.inMatch || !G.running) return;
    const a = G.byId && G.byId.get(id);
    if (!a) return;
    switch (m.t) {
      case 'ready': a.ready = true; if (!a.alive) a.respawnT = 0; break;
      case 'me': {
        const s = m.s; if (!Array.isArray(s)) return;
        a.setState(num(s[0]), num(s[1]), num(s[2]), num(s[3]), num(s[4]), num(s[5], 1.8), s[6] | 0);
        a.score = num(s[7], a.score);
        a.tLean = lean(s[8]); // optional: older clients send 8 fields
        if (a.lean === undefined) a.lean = 0;
        break;
      }
      case 'shot': // relay + let bots hear it
        if (!a.alive) return;
        showShot(a, m);
        broadcast({ t: 'shot', id, f: m.f, e: m.e, w: m.w }, id);
        G.noise(a, 70, true);
        break;
      case 'hit': {
        const v = G.byId.get(m.v), def = VG.WEAPONS[m.w];
        if (!v || !def || !a.alive || !v.alive || !G.hostile(a, v)) return;
        const dmg = Math.max(0, Math.min(def.dmg * def.headMult * 1.05, num(m.d)));
        G.damage(v, dmg, a, def, !!m.hd, { x: num(m.dx), y: 0, z: num(m.dz) }, num(m.dist));
        break;
      }
      case 'air': if (a.alive) G.startAirstrike(a, num(m.x), num(m.z), num(m.dx), num(m.dz, 1)); break;
    }
  }

  function guestLeft(id) {
    const i = N.players.findIndex(p => p.id === id);
    if (i < 0 && !N.conns.has(id)) return;
    N.conns.delete(id);
    const name = i >= 0 ? N.players[i].name : 'A player';
    if (i >= 0) N.players.splice(i, 1);
    if (N.inMatch && islands()) { VG.safe('islands-online', () => IO().left(id, name)); sendLobby(); return; }
    if (N.inMatch && G.running && G.byId && G.byId.has(id)) {
      G.replaceWithBot(id);
      broadcast({ t: 'left', name });
      VG.HUD.banner(name.toUpperCase() + ' LEFT', 'A BOT TAKES OVER');
    } else sendLobby();
  }

  // ---------- lobby: guest ----------
  function join(code) {
    code = cleanCode(code);
    if (code.length !== 6) { N.error = 'Lobby codes are 6 characters, like K7QX2M.'; render(); return; }
    destroy();
    if (LOOP) { N.role = 'guest'; N.code = code; N.error = ''; status('Connecting…'); render(); const c = N.host = Loop.dial(code); wireHost(c); return; }
    if (!window.Peer && !window.FSRelay) return fail('Online play needs the PeerJS library, which didn\'t load.');
    status('Connecting…'); withIce(ice => joinNow(code, ice));
  }
  // direct WebRTC first (lowest delay, voice chat works); if that hasn't connected within a few seconds
  // (mobile data, strict routers), switch to the internet relay
  const DIRECT_WAIT = 6000;
  function joinNow(code, ice) {
    destroy();
    N.role = 'guest'; N.code = code; N.error = ''; status('Connecting…'); render();
    const forceRelay = new URLSearchParams(location.search).get('viarelay') === '1'; // testing aid
    if (!window.Peer || forceRelay) { joinRelay(code); return; }
    const peer = N.peer = new Peer(undefined, peerOptions(ice));
    if (VG.Voice) VG.Voice.attach(peer);
    let direct = null;
    peer.on('open', () => {
      const conn = direct = N.host = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' });
      wireHost(conn);
    });
    peer.on('error', (err) => {
      if (N.inMatch || N.peer !== peer) return;
      if (err.type === 'peer-unavailable' && !window.FSRelay) { fail(errorText(err)); return; }
      joinRelay(code); // the host may only be reachable through the relay
    });
    setTimeout(() => {
      if (N.role !== 'guest' || N.code !== code || N.peer !== peer || (direct && direct.open)) return;
      if (window.FSRelay) joinRelay(code);
      else fail(stuck(direct) ? NET_FAIL : `Couldn't connect to lobby ${code}. Check the code and that the host is still waiting.`);
    }, DIRECT_WAIT);
  }
  function joinRelay(code) {
    if (N.role !== 'guest' || N.code !== code || (N.host && N.host.relay)) return;
    // drop the direct attempt so the host doesn't see us twice (no voice over the relay)
    const old = N.host; N.host = null;
    try { if (old) old.close(); } catch (_) { /* ignore */ }
    try { if (N.peer) N.peer.destroy(); } catch (_) { /* ignore */ }
    N.peer = null; if (VG.Voice) VG.Voice.reset();
    const conn = N.host = FSRelay.dial('vanguard', code);
    wireHost(conn);
    conn.on('error', () => { if (N.host === conn && !N.players.length) fail(`Couldn't connect to lobby ${code}. Check the code and that the host is still waiting.`); });
  }
  function wireHost(conn) {
    conn.on('open', () => { if (N.host !== conn) return; conn.send({ t: 'hello', v: PROTOCOL, name: myName() }); status(conn.relay ? 'Connected through the internet relay (voice chat needs a direct connection).' : ''); });
    conn.on('data', (m) => { if (N.host === conn) onGuestData(m); });
    conn.on('close', () => { if (N.host === conn) hostGone(); });
    if (!conn.relay) conn.on('error', () => { if (N.host === conn) hostGone(); });
  }

  function hostGone() {
    if (N.role !== 'guest' || !N.host) return;
    const was = N.inMatch;
    fail(was ? 'The host left the match.' : 'The connection to the host closed.');
  }

  function onGuestData(m) {
    if (!m || typeof m !== 'object') return;
    N.lastHost = performance.now();
    if (m.t === 'bye') { hostGone(); return; }
    switch (m.t) {
      case 'full': return fail('That lobby is full.');
      case 'busy': return fail('That lobby is already in a match. Try again when it ends.');
      case 'reject': return fail('The host is on a different version of the game. Both of you should reload the page.');
      case 'lobby': N.players = m.players || []; N.size = m.size; N.me = m.you; N.mode = m.mode === 'islands' ? 'islands' : 'tdm'; N.pvp = m.pvp !== 0; if (!N.inMatch) render(); if (VG.Voice) VG.Voice.sync(); return;
      case 'start':
        if (m.mode === 'islands') return startIslands(m);
        return startMatch(m.roster, m.you, m.size, m.diff, m.wx);
    }
    if (N.inMatch && islands()) { VG.safe('islands-online', () => IO().onData('h', m)); return; }
    if (!N.inMatch || !G.running) return;
    switch (m.t) {
      case 's': applySnap(m); break;
      case 'shot': { const a = G.byId.get(m.id); if (a) showShot(a, m); break; }
      case 'kill': {
        const v = G.byId.get(m.v), a = m.a ? G.byId.get(m.a) : null;
        const def = m.w === 'air' ? G.AIRSTRIKE : VG.WEAPONS[m.w];
        if (v) G.applyKill(v, a, def, !!m.hd, m.dx != null ? { x: m.dx, y: 0, z: m.dz } : null, num(m.dist));
        break;
      }
      case 'dmg': G.localHurt(num(m.d), m.a ? G.byId.get(m.a) : null); break;
      case 'spawn': G.respawnPlayer(num(m.x), num(m.z), num(m.yaw)); break;
      case 'boom': G.explosionFx(num(m.x), num(m.y), num(m.z)); break;
      case 'jet': VG.Audio.jet(); break;
      case 'left': VG.HUD.banner(str(m.name).toUpperCase() + ' LEFT', 'A BOT TAKES OVER'); break;
      case 'end': G.endMatch(); break;
    }
  }

  // ---------- match ----------
  function botNames(n, taken) {
    return VG.CALLSIGNS.filter(c => !taken.includes(c)).sort(() => Math.random() - 0.5).slice(0, n);
  }
  // ---------- islands free roam ----------
  function islandsStartMsg(you) {
    return { t: 'start', mode: 'islands', you, pvp: N.pvp ? 1 : 0, wx: N.wx, roster: N.players.map(p => ({ id: p.id, name: p.name })),
      own: IO() && IO().owners ? IO().owners() : {} };
  }
  function startIslands(m) {
    if (!IO()) return fail('This build has no online Islands mode.');
    N.inMatch = true; N.mode = 'islands'; N.pvp = m.pvp !== 0; N.lastHost = performance.now();
    for (const c of N.conns.values()) c.vgSeen = performance.now();
    $('online').classList.add('hidden');
    IO().begin({ role: N.role, me: m.you, roster: m.roster || [], pvp: N.pvp, wx: G.WX.indexOf(m.wx) >= 0 ? m.wx : null, own: m.own || {} });
  }
  // transport for online.js: guest -> host; host -> every guest (except one); to one player (guests go via the host)
  N.isend = function (m, except) { if (N.role === 'host') broadcast(m, except); else toHost(m); };
  N.isendTo = function (id, m) { if (N.role === 'host') sendTo(id, m); else toHost(Object.assign({ to: id }, m)); };
  N.ipeers = function () { return [...N.conns.keys()]; };

  function hostStart() {
    if (N.role !== 'host') return;
    if (N.mode === 'islands') {
      N.wx = G.resolveWx(G.settings.wx);
      for (const id of N.conns.keys()) sendTo(id, islandsStartMsg(id));
      startIslands(islandsStartMsg('h'));
      return;
    }
    rebalance();
    const roster = [];
    const names = botNames(N.size * 2, N.players.map(p => p.name));
    let idx = 0, bi = 0;
    for (const t of [0, 1]) {
      for (const p of N.players.filter(q => q.team === t)) roster.push({ id: p.id, name: p.name, team: t, kind: 'human', idx: idx++ });
      for (let k = teamCount(t); k < N.size; k++) roster.push({ id: 'b' + bi, name: names[bi++] || 'Bot', team: t, kind: 'bot', idx: idx++ });
    }
    const diff = +G.settings.diff, wx = G.resolveWx(G.settings.wx); // everyone plays the host's time & weather
    for (const id of N.conns.keys()) sendTo(id, { t: 'start', roster, you: id, size: N.size, diff, wx });
    startMatch(roster, 'h', N.size, diff, wx);
  }
  function startMatch(roster, you, size, diff, wx) {
    N.inMatch = true; N.sendT = 0; N.size = size; N.lastHost = performance.now();
    for (const c of N.conns.values()) c.vgSeen = performance.now();
    G.net = N;
    $('online').classList.add('hidden');
    G.startMatch({ roster, me: you, goal: GOALS[size] || 30, diff, role: N.role, wx: G.WX.indexOf(wx) >= 0 ? wx : null });
  }
  N.ready = function () { if (N.role === 'guest') toHost({ t: 'ready' }); };

  // called by the game every frame
  N.update = function (dt) {
    N.sendT -= dt;
    if (N.sendT > 0) return;
    N.sendT = 0.05;
    N.tick = (N.tick + 1) | 0;
    const p = G.player, slow = N.tick % 2 === 1; // relay links get every other update (10 Hz) to go easy on the shared brokers
    const now = performance.now();
    if (N.role === 'guest') {
      if (p.alive && !(slow && N.host && N.host.relay)) toHost({ t: 'me', s: [r2(p.pos.x), r2(p.pos.y), r2(p.pos.z), r2(p.yaw), r2(p.pitch), r2(p.height), VG.WEAPON_ORDER.indexOf(p.cur), p.score, r2(p.lean || 0)] });
      housekeep(now);
      return;
    }
    housekeep(now);
    // host snapshot: every actor's state, team scores, clock
    const a = [];
    for (const e of G.actors) {
      const yaw = e.isPlayer ? e.yaw : e.aimYaw, pitch = e.isPlayer ? e.pitch : e.aimPitch;
      const w = VG.WEAPON_ORDER.indexOf(e.isPlayer ? e.cur : e.wpn);
      a.push([e.id, r2(e.pos.x), r2(e.pos.y), r2(e.pos.z), r2(yaw || 0), r2(pitch || 0), r2(e.height), w, e.alive ? 1 : 0, Math.round(e.health), e.kills, e.deaths, e.score, r2(e.isPlayer ? e.lean || 0 : e.tLean || e.lean || 0)]);
    }
    const snap = { t: 's', a, tk: G.teamKills, tl: Math.round(G.timeLeft) };
    for (const c of N.conns.values()) if (!(slow && c.relay)) sendConn(c, snap);
  };

  // drop players who went silent (closed tab, lost connection) so a bot can take over; guests notice a silent host
  function housekeep(now) {
    const quiet = islands() ? 45000 : 15000; // free roam: a slow machine may still be building the islands
    if (N.role === 'guest') { if (now - (N.lastHost || now) > quiet) hostGone(); return; }
    for (const [id, c] of N.conns) {
      if (c.vgSeen && now - c.vgSeen > quiet) { try { c.close(); } catch (_) { /* ignore */ } guestLeft(id); }
    }
  }
  N.housekeep = () => housekeep(performance.now());

  function applySnap(m) {
    if (Array.isArray(m.tk)) G.teamKills = m.tk;
    G.timeLeft = num(m.tl, G.timeLeft);
    for (const s of m.a || []) {
      const e = G.byId.get(s[0]); if (!e) continue;
      e.kills = s[10] | 0; e.deaths = s[11] | 0;
      if (e.isPlayer) {
        if (e.alive && s[8]) e.health = Math.min(e.health + 100, s[9]); // never "heal" faster than the host says
        continue;
      }
      e.score = s[12] | 0; e.health = s[9];
      if (s[8] && !e.alive) e.spawnAt(num(s[1]), num(s[2]), num(s[3]), num(s[4]));
      else if (!s[8] && e.alive) e.die(null);
      e.setState(num(s[1]), num(s[2]), num(s[3]), num(s[4]), num(s[5]), num(s[6], 1.8), s[7] | 0);
      e.tLean = lean(s[13]); if (e.lean === undefined) e.lean = 0;
    }
  }
  // lean of other players (-1..1, + = right; bots.js tilts the upper body, P.rayActor moves the hitbox):
  // network updates come at 10-20 Hz, so ease toward the last value every frame
  const lean = (v) => Math.max(-1, Math.min(1, num(v, 0)));
  VG.ticks = VG.ticks || [];
  VG.ticks.push((dt) => {
    if (!G.net || !G.remotes) return;
    for (const r of G.remotes) {
      if (r.tLean === undefined) continue;
      if (!r.alive) { r.lean = r.tLean = 0; continue; }
      r.lean = (r.lean || 0) + (r.tLean - (r.lean || 0)) * Math.min(1, dt * 14);
      if (Math.abs(r.lean) < 1e-3) r.lean = 0;
    }
  });

  // tracer, flash and sound for someone else's shot; radar ping
  function showShot(a, m) {
    const f = m.f, e = m.e, def = VG.WEAPONS[m.w] || VG.WEAPONS.ar;
    if (!Array.isArray(f) || !Array.isArray(e)) return;
    a.lastFired = G.now;
    VG.FX.tracer(f[0], f[1], f[2], e[0], e[1], e[2]);
    VG.FX.muzzle(f[0], f[1], f[2], false);
    VG.Audio.shot(def.sound, false, f[0], f[2]);
    G.bulletPast(f, e);
  }

  // ---- outgoing events used by game.js ----
  N.shot = function (id, f, e, w) {
    const m = { t: 'shot', id, f: f.map(r2), e: e.map(r2), w };
    if (N.role === 'host') broadcast(m); else toHost(m);
  };
  N.hit = function (v, d, hd, w, dx, dz, dist) { toHost({ t: 'hit', v, d: r2(d), hd: hd ? 1 : 0, w, dx: r2(dx), dz: r2(dz), dist: r2(dist) }); };
  N.dmgTo = function (id, d, a) { sendTo(id, { t: 'dmg', d: r2(d), a }); };
  N.kill = function (v, a, w, hd, dir, dist) { broadcast({ t: 'kill', v, a, w, hd: hd ? 1 : 0, dx: dir ? r2(dir.x) : null, dz: dir ? r2(dir.z) : null, dist: r2(dist || 0) }); };
  N.spawn = function (id, x, z, yaw) { sendTo(id, { t: 'spawn', x: r2(x), z: r2(z), yaw: r2(yaw) }); };
  N.air = function (x, z, dx, dz) { toHost({ t: 'air', x: r2(x), z: r2(z), dx: r2(dx), dz: r2(dz) }); };
  N.boom = function (x, y, z) { broadcast({ t: 'boom', x: r2(x), y: r2(y), z: r2(z) }); };
  N.jet = function () { broadcast({ t: 'jet' }); };
  N.end = function () { broadcast({ t: 'end' }); };
  N.isHost = () => N.role === 'host';

  // back to the lobby after a match (connections stay open)
  N.toLobby = function () {
    N.inMatch = false; G.net = null;
    $('online').classList.remove('hidden');
    if (N.role === 'host') sendLobby(); else render();
  };
  N.leave = function () {
    if (N.holdLeave) { N.holdLeave = false; return; } // the Islands world build starting our own online session
    destroy(); N.role = null; render();
  };

  // ---------- UI ----------
  function status(s) { $('onStatus').textContent = s; }
  function fail(msg) {
    const wasMatch = N.inMatch;
    destroy(); N.role = null; N.error = msg;
    if (wasMatch) G.quitToMenu(true);
    $('menu').classList.add('hidden'); $('online').classList.remove('hidden');
    render();
  }

  function render() {
    const inLobby = !!N.role && (N.role === 'host' ? !!N.peer : N.players.length > 0);
    $('onHome').classList.toggle('hidden', inLobby);
    $('onLobby').classList.toggle('hidden', !inLobby);
    $('onError').textContent = N.error || '';
    if (!inLobby) return;
    $('onCodeShow').textContent = N.code;
    const isl = N.mode === 'islands', host = N.role === 'host', show = (id, on) => { const e = $(id); if (e) e.classList.toggle('hidden', !on); };
    $('onFormat').textContent = isl ? `ISLANDS FREE ROAM · UP TO ${ISLANDS_MAX} PLAYERS · ${N.pvp ? 'FRIENDLY FIRE ON' : 'FRIENDLY FIRE OFF'}`
      : `${N.size}V${N.size} TEAM DEATHMATCH · FIRST TO ${GOALS[N.size]}`;
    show('onTeamB', !isl); show('onSwitch', !isl); show('onSize2', !isl); show('onPvp', isl && host);
    if ($('onTeamAHead')) $('onTeamAHead').textContent = isl ? 'PLAYERS' : 'TEAM A';
    if ($('onMode2')) $('onMode2').value = N.mode;
    if ($('onPvp')) $('onPvp').value = N.pvp ? 'on' : 'off';
    $('onStart').textContent = isl ? 'START FREE ROAM' : 'START MATCH';
    $('onWait').textContent = isl ? 'Waiting for the host to start the free roam…' : 'Waiting for the host to start the match…';
    if (isl) {
      $('onTeam0').innerHTML = N.players.map(p => `<li class="${p.id === N.me ? 'me' : ''}">${p.name}${p.id === 'h' ? ' <i>HOST</i>' : ''}</li>`).join('')
        + '<li class="bot">Open slot</li>'.repeat(Math.max(0, ISLANDS_MAX - N.players.length));
    } else for (const t of [0, 1]) {
      const ul = $('onTeam' + t), list = N.players.filter(p => p.team === t);
      let html = list.map(p => `<li class="${p.id === N.me ? 'me' : ''}">${p.name}${p.id === 'h' ? ' <i>HOST</i>' : ''}</li>`).join('');
      for (let k = list.length; k < N.size; k++) html += '<li class="bot">Bot</li>';
      ul.innerHTML = html;
    }
    $('onStart').classList.toggle('hidden', !host);
    $('onSizeRow').classList.toggle('hidden', !host);
    $('onWait').classList.toggle('hidden', host);
    $('onStart').disabled = host && !N.peer.open;
    if (host) $('onSize2').value = String(N.size);
  }

  // ---------- wiring ----------
  $('onName').value = store.get('fsg.vanguard.name', '') || '';
  $('onName').addEventListener('change', () => store.set('fsg.vanguard.name', myName()));
  $('onlineBtn').addEventListener('click', () => {
    VG.Audio.init(); VG.Audio.ui();
    $('menu').classList.add('hidden'); $('online').classList.remove('hidden'); render();
  });
  if ($('onMode')) $('onMode').addEventListener('change', () => $('onSize').classList.toggle('hidden', $('onMode').value === 'islands'));
  $('onCreate').addEventListener('click', () => { VG.Audio.ui(); store.set('fsg.vanguard.name', myName()); create(); });
  $('onJoin').addEventListener('click', () => { VG.Audio.ui(); store.set('fsg.vanguard.name', myName()); join($('onCode').value); });
  $('onCode').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('onJoin').click(); });
  $('onSwitch').addEventListener('click', () => {
    VG.Audio.ui();
    if (N.role === 'host') { const me = N.players[0]; if (teamCount(1 - me.team) < N.size) { me.team = 1 - me.team; sendLobby(); } }
    else toHost({ t: 'team' });
  });
  $('onSize2').addEventListener('change', () => {
    const s = +$('onSize2').value;
    if (N.players.length > s * 2) { $('onSize2').value = String(N.size); status(`Too many players for ${s}v${s}.`); return; }
    N.size = s; rebalance(); sendLobby(); status('');
  });
  $('onStart').addEventListener('click', () => { VG.Audio.ui(); hostStart(); });
  // game mode (host, in the lobby): team deathmatch or Islands free roam with optional friendly fire
  if ($('onMode2')) $('onMode2').addEventListener('change', () => {
    const md = $('onMode2').value === 'islands' ? 'islands' : 'tdm';
    if (md === 'islands' && N.players.length > ISLANDS_MAX) { $('onMode2').value = N.mode; status(`Free roam takes up to ${ISLANDS_MAX} players.`); return; }
    if (md === 'tdm' && N.players.length > N.size * 2) { $('onMode2').value = N.mode; status(`Too many players for ${N.size}v${N.size}.`); return; }
    N.mode = md; rebalance(); sendLobby(); status('');
  });
  if ($('onPvp')) $('onPvp').addEventListener('change', () => { N.pvp = $('onPvp').value !== 'off'; sendLobby(); });
  $('onCopy').addEventListener('click', () => {
    const u = new URL(location.href.split(/[?#]/)[0]), q = new URLSearchParams(location.search);
    u.searchParams.set('join', N.code);
    for (const k of ['peerhost', 'peerport', 'peerpath', 'peersecure', 'peerice', 'turn', 'turnuser', 'turnpass', 'relay']) if (q.get(k)) u.searchParams.set(k, q.get(k));
    const url = u.toString();
    const done = () => { $('onCopy').textContent = 'LINK COPIED'; setTimeout(() => { $('onCopy').textContent = 'COPY INVITE LINK'; }, 1600); };
    if (navigator.share && G.touch) navigator.share({ title: 'Gorilla Bahini', text: `Join my Gorilla Bahini lobby: ${N.code}`, url }).catch(() => {});
    else if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, () => status(url));
    else status(url);
  });
  $('onBack').addEventListener('click', () => {
    VG.Audio.ui(); N.leave(); N.error = '';
    $('online').classList.add('hidden'); $('menu').classList.remove('hidden');
  });
  // heartbeat on a timer: keeps running (throttled) when a tab is in the background, unlike animation frames
  setInterval(() => {
    if (!N.inMatch) return;
    if (N.role === 'guest') toHost({ t: 'p' }); else if (N.role === 'host') broadcast({ t: 'p' });
  }, 1000);
  addEventListener('pagehide', () => { if (N.role === 'host') broadcast({ t: 'bye' }); else if (N.role === 'guest') toHost({ t: 'bye' }); });

  // invite links: index.html?join=CODE
  const q = new URLSearchParams(location.search).get('join');
  if (q) {
    $('onCode').value = cleanCode(q);
    $('menu').classList.add('hidden'); $('online').classList.remove('hidden'); render();
  }
})();
