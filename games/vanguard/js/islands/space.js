// Space (Islands): the AERD Padma-1 heavy rocket (4 strap-on boosters, core stage, upper stage, fairing with a launch
// escape tower, the Shapla crew capsule) on the big AERD pad beside the little Tara-1, a real launch, staging, a gravity
// turn to orbit around a small planet, the AERD Station to rendezvous and dock with, a deorbit burn, re-entry, parachutes
// and a splashdown in the sea by the islands. All designs and names are original (AERD = Amateur Experimental Rocketry
// Dhaka; padma = the river, shapla = the water lily).
//
// The flight model is pure (no THREE) and runs in node (test/islands-space.test.js): a point-mass planet (radius
// PL.R, so orbit takes minutes, not an hour), flight in one plane (x east of the pad, y up from the planet's centre),
// exponential atmosphere, drag, Isp that grows from sea level to vacuum, per-stage propellant.
//
// Controls (keyboard; touch in brackets). The autopilot (T) flies the ascent and the orbit insertion by itself until
// you touch the pitch keys.
//   F board (at the foot of the service tower) / abort the countdown / launch escape (capsule off) in flight / exit after splashdown
//   W/S pitch toward the horizon / back up · SHIFT/C throttle · Z full · X cut · SPACE next stage [JUMP]
//   T autopilot · 1 hold prograde · 2 hold retrograde · R rendezvous + dock with the station (in orbit) · B deorbit and come home
//   , / . time warp (x1 .. x50 coasting in space, x4 with engines or air) · mouse look · wheel zoom
//
// Rendering: below PL.SWAP the rocket flies in the island world (camera far plane, fog and sky darken with height);
// above it G.scene is swapped to a light space scene (stars, sun, a procedural planet with the Bay of Bengal, atmosphere
// rim, clouds, day / night side and city lights) so space costs less than the ground. Coming home, the capsule is put
// back over the sea near the islands so it splashes down where the player can swim to a beach or a boat.
//
// Public: VG.Space.PL, STG, newFlight(), step(f, inp, dt), elements(f), guide(f, st), mass(f), stage(f), station(r, ang),
//   stationStep(s, dt), stationPos(s), rendezvous(f, s), predictDown(f), splashTarget(I), visX(s)
//   runtime: VG.Space.board(), flight (current or null), craft, state() (tests / screenshots), warp
(function (root) {
  const VG = root.VG = root.VG || {};
  const SP = VG.Space = VG.Space || {};
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const PI = Math.PI;

  // ======================================================================================================
  // pure: planet, rocket, flight
  // ======================================================================================================
  const PL = { R: 1.0e6, G0: 9.81, H: 7200, RHO0: 1.225, ATM: 140e3, KARMAN: 100e3, SWAP: 32e3, ORBIT_PERI: 70e3, APO: 125e3, SKY_H: 12000 };
  PL.MU = PL.G0 * PL.R * PL.R;
  // masses kg, thrust N (vacuum), isp s (sea level, vacuum); 4 boosters
  const STG = {
    booster: { n: 4, dry: 1300, prop: 8000, thrust: 330e3, isp0: 245, isp1: 270 },
    core: { dry: 5200, prop: 40000, thrust: 950e3, isp0: 265, isp1: 300 },
    upper: { dry: 1500, prop: 5200, thrust: 120e3, isp0: 200, isp1: 335 },
    fairing: 700, les: 500, capsule: 3400,
    COUNT: 10, HOLD: 3, UPPER_DELAY: 2, FAIRING_ALT: 55e3,
  };
  SP.PL = PL; SP.STG = STG;
  const rhoAt = (h) => (h >= PL.ATM ? 0 : PL.RHO0 * Math.exp(-Math.max(0, h) / PL.H));
  const soundAt = (h) => (h < 11000 ? 340 - h * 0.0041 : 295);
  SP.rhoAt = rhoAt;

  function newFlight(h0) {
    return {
      phase: 'pad', t: 0, met: 0, x: 0, y: PL.R + (h0 || 0), vx: 0, vy: 0, h0: h0 || 0, ang: 0, thr: 1, stage: 0,
      bp: STG.booster.prop * STG.booster.n, cp: STG.core.prop, up: STG.upper.prop, fairing: true, les: true,
      uT: -1, chute: 0, auto: true, mode: 'ascent', hold: '', heat: 0, q: 0, maxQ: 0, maxQsaid: false, maxAlt: 0,
      ev: [], flags: {}, landV: 0, docked: false, warp: 1, alt: h0 || 0, speed: 0, vr: 0, vt: 0, mach: 0, apo: 0, peri: -PL.R,
    };
  }
  SP.newFlight = newFlight;
  function mass(f) {
    let m = STG.capsule + (f.les ? STG.les : 0) + (f.fairing ? STG.fairing : 0);
    if (f.stage < 3) m += STG.upper.dry + f.up;
    if (f.stage < 2) m += STG.core.dry + f.cp;
    if (f.stage < 1) m += STG.booster.n * STG.booster.dry + f.bp;
    return m;
  }
  SP.mass = mass;
  // engines burning now: vacuum thrust and mass flow at full throttle
  function engines(f, out) {
    let F = 0, md = 0, isp0 = 0, b = 0, c = 0, u = 0;
    if (f.phase !== 'climb' && f.phase !== 'orbit' && f.phase !== 'reentry') { out.F = 0; return out; }
    if (f.stage === 0 && f.bp > 0) { b = STG.booster.n; F += STG.booster.thrust * b; md += b * STG.booster.thrust / (STG.booster.isp1 * PL.G0); isp0 += b * STG.booster.thrust * STG.booster.isp0 / STG.booster.isp1; }
    if (f.stage <= 1 && f.cp > 0) { c = 1; F += STG.core.thrust; md += STG.core.thrust / (STG.core.isp1 * PL.G0); isp0 += STG.core.thrust * STG.core.isp0 / STG.core.isp1; }
    if (f.stage === 2 && f.up > 0 && f.uT >= STG.UPPER_DELAY) { u = 1; F += STG.upper.thrust; md += STG.upper.thrust / (STG.upper.isp1 * PL.G0); isp0 += STG.upper.thrust * STG.upper.isp0 / STG.upper.isp1; }
    out.F = F; out.md = md; out.F0 = isp0; out.b = b; out.c = c; out.u = u;
    return out;
  }
  SP.engines = (f) => engines(f, {});
  function cdA(f) {
    if (f.stage < 3) return f.stage === 0 ? 0.32 * 42 : 0.3 * 16;
    return f.chute === 2 ? 700 : f.chute === 1 ? 35 : 1.25 * 12;
  }
  // orbital elements (pure): altitude, speeds, apoapsis / periapsis altitude, time to apoapsis
  function elements(f) {
    const r = Math.hypot(f.x, f.y), ux = f.x / r, uy = f.y / r, v2 = f.vx * f.vx + f.vy * f.vy;
    const vr = f.vx * ux + f.vy * uy, vt = f.vx * uy - f.vy * ux; // radial, along track (east)
    const eps = v2 / 2 - PL.MU / r, hm = r * vt;
    f.alt = r - PL.R; f.speed = Math.sqrt(v2); f.vr = vr; f.vt = vt; f.r = r;
    f.theta = Math.atan2(f.x, f.y); f.down = f.theta * PL.R;
    if (eps >= 0) { f.apo = Infinity; f.peri = hm * hm / PL.MU / 2 - PL.R; f.ecc = 1; f.tApo = Infinity; return f; }
    const a = -PL.MU / (2 * eps), e = Math.sqrt(Math.max(0, 1 + 2 * eps * hm * hm / (PL.MU * PL.MU)));
    f.apo = a * (1 + e) - PL.R; f.peri = a * (1 - e) - PL.R; f.ecc = e; f.sma = a;
    f.period = 2 * PI * Math.sqrt(a * a * a / PL.MU);
    // time to apoapsis from the eccentric anomaly
    if (e > 1e-4) {
      const cosE = clamp((1 - r / a) / e, -1, 1);
      let E = Math.acos(cosE); if (vr < 0) E = 2 * PI - E;
      const M = E - e * Math.sin(E);
      f.tApo = (PI - M) / (2 * PI) * f.period; if (f.tApo < 0) f.tApo += f.period;
    } else f.tApo = 0;
    return f;
  }
  SP.elements = elements;
  // flight path angle (from local up toward east) and local frame helpers
  const fpa = (f) => Math.atan2(f.vt, f.vr);
  SP.fpa = fpa;
  function wrap(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }

  // separations: returns the event name or ''
  function stage(f, why) {
    if (f.phase === 'pad' || f.phase === 'count') return '';
    if (f.stage === 0) { f.stage = 1; f.bp = 0; f.ev.push('boosters'); return 'boosters'; }
    if (f.stage === 1) { f.stage = 2; f.cp = 0; f.uT = 0; f.ev.push('stage1'); return 'stage1'; }
    if (f.stage === 2) {
      if (f.fairing && why !== 'capsule') { f.fairing = false; f.les = false; f.ev.push('fairing'); return 'fairing'; }
      f.stage = 3; f.up = 0; f.fairing = false; if (f.les && why === 'abort') f.ev.push('abort'); f.les = false; f.docked = false; f.ev.push('capsule'); return 'capsule';
    }
    return '';
  }
  SP.stage = stage;

  // autopilot (pure): steers f.ang and sets f.thr; st = station (rendezvous) or null
  function guide(f, st) {
    const m = f.mode, alt = f.alt;
    let want = f.ang, thr = f.thr;
    if (m === 'ascent') {
      const k = clamp((alt - 600) / 52000, 0, 1);
      want = 1.46 * Math.pow(k, 0.62);
      if (f.q > 12000) want = clamp(want, fpa(f) - 0.12, fpa(f) + 0.12); // no big angle of attack at max Q
      thr = 1;
      if (f.apo >= PL.APO) { thr = 0; f.mode = 'coast'; f.ev.push('meco'); }
    } else if (m === 'coast') {
      want = fpa(f); thr = 0;
      if (alt < 80e3 && f.apo < PL.APO - 4000) thr = 1; // drag ate some apoapsis
      const F = engines(f, {}).F || STG.upper.thrust, burn = Math.max(5, 0.5 * (Math.sqrt(PL.MU / (PL.R + f.apo)) - f.vt) * mass(f) / F);
      if (alt > 70e3 && f.tApo < burn * 0.55 + 3) f.mode = 'circ';
    } else if (m === 'circ') {
      want = PI / 2 + clamp(f.vr * 0.012, -0.35, 0.35); thr = 1;
      if (f.peri > Math.min(f.apo - 3000, 110e3) || f.vr < -60) { thr = 0; f.mode = 'idle'; f.ev.push('seco'); }
    } else if (m === 'deorbit') {
      want = fpa(f) + PI; thr = f.peri > 30e3 ? 1 : 0;
      if (thr === 0) { f.mode = 'entry'; f.ev.push('deorbited'); }
    } else if (m === 'entry') {
      want = fpa(f) + PI; thr = 0; // heat shield first (the capsule's base faces the flow)
      if (f.stage < 3 && (alt < 95e3 || f.vr < -20)) stage(f, 'capsule');
    } else if (m === 'rdv' && st) {
      const r = rendezvous(f, st); want = r.ang; thr = r.thr;
      if (r.docked) { f.mode = 'idle'; thr = 0; }
    } else { thr = 0; if (f.stage === 3) want = fpa(f) + PI; }
    f.want = want; f.thr = thr;
    return f;
  }
  SP.guide = guide;

  // station: circular orbit (radius r) at angle ang (rad, same sense as the craft's downrange angle)
  function station(r, ang) { return { r, ang, w: Math.sqrt(PL.MU / (r * r * r)) }; }
  SP.station = station;
  function stationStep(s, dt) { s.ang += s.w * dt; return s; }
  SP.stationStep = stationStep;
  function stationPos(s, out) {
    out = out || {};
    const v = s.w * s.r;
    out.x = s.r * Math.sin(s.ang); out.y = s.r * Math.cos(s.ang);
    out.vx = v * Math.cos(s.ang); out.vy = -v * Math.sin(s.ang);
    return out;
  }
  SP.stationPos = stationPos;
  // closing guidance: approach along the line of sight at a speed that falls with the range, docking under 12 m and 1.5 m/s
  const sp0 = {};
  function rendezvous(f, s) {
    const S = stationPos(s, sp0), r = Math.hypot(f.x, f.y), ux = f.x / r, uy = f.y / r;
    const px = S.x - f.x, py = S.y - f.y, d = Math.hypot(px, py), ux2 = d > 1e-6 ? px / d : 0, uy2 = d > 1e-6 ? py / d : 0;
    const rvx = f.vx - S.vx, rvy = f.vy - S.vy, rel = Math.hypot(rvx, rvy);
    const want = Math.min(80, 0.03 * d + 0.4) * (d > 6 ? 1 : 0);
    const ex = ux2 * want - rvx, ey = uy2 * want - rvy, e = Math.hypot(ex, ey);
    const ang = Math.atan2(ex * uy - ey * ux, ex * ux + ey * uy);
    const eng = engines(f, {}), F = eng.F || 1;
    const aligned = Math.abs(wrap(ang - f.ang)) < 0.2;
    const thr = e > 0.25 && aligned ? clamp(e * mass(f) / F * 1.5, 0.02, 1) : 0;
    return { ang, thr, d, rel, docked: d < 12 && rel < 1.5 };
  }
  SP.rendezvous = rendezvous;

  // one integration step (accelerations: gravity, thrust, drag)
  const eng0 = {};
  function accel(f, out) {
    const r = Math.hypot(f.x, f.y), ux = f.x / r, uy = f.y / r, h = r - PL.R;
    let ax = -PL.MU / (r * r) * ux, ay = -PL.MU / (r * r) * uy;
    const m = mass(f), e = engines(f, eng0), rho = rhoAt(h);
    let F = 0;
    if (e.F > 0 && f.thr > 0) {
      const p = rho / PL.RHO0;
      F = (e.F + (e.F0 - e.F) * p) * f.thr; // thrust grows as the air pressure falls
      const dx = ux * Math.cos(f.ang) + uy * Math.sin(f.ang), dy = uy * Math.cos(f.ang) - ux * Math.sin(f.ang);
      ax += dx * F / m; ay += dy * F / m;
    }
    const v = Math.hypot(f.vx, f.vy);
    let q = 0;
    if (rho > 0 && v > 0) { q = 0.5 * rho * v * v; const D = q * cdA(f) / m; ax -= f.vx / v * D; ay -= f.vy / v * D; }
    out.ax = ax; out.ay = ay; out.F = F; out.md = e.F > 0 ? e.md * f.thr : 0; out.q = q; out.rho = rho; out.eng = e;
    return out;
  }
  const A0 = {}, A1 = {};
  function burn(f, md, h) {
    let left = md * h;
    if (left <= 0) return;
    const e = eng0;
    if (f.stage === 0) {
      const mb = e.b ? e.b * STG.booster.thrust / (STG.booster.isp1 * PL.G0) : 0, mc = e.c ? STG.core.thrust / (STG.core.isp1 * PL.G0) : 0, k = left / Math.max(1e-9, mb + mc);
      f.bp = Math.max(0, f.bp - mb * k); f.cp = Math.max(0, f.cp - mc * k);
    } else if (f.stage === 1) f.cp = Math.max(0, f.cp - left);
    else if (f.stage === 2) f.up = Math.max(0, f.up - left);
  }
  function integrate(f, h) {
    accel(f, A0);
    f.vx += A0.ax * h / 2; f.vy += A0.ay * h / 2;
    f.x += f.vx * h; f.y += f.vy * h;
    burn(f, A0.md, h);
    accel(f, A1);
    f.vx += A1.ax * h / 2; f.vy += A1.ay * h / 2;
    f.q = A1.q; f.rho = A1.rho; f.F = A1.F;
  }

  // inp: {pitch (-1 back up .. 1 toward the horizon), thr (-1 .. 1 rate), cut, full, stage, abort}
  // dt is real seconds; f.warp multiplies it. Returns the events of this step (also left in f.ev until read).
  function step(f, inp, dt, st) {
    inp = inp || {};
    f.t += dt;
    if (f.phase === 'count') { if (f.t >= STG.COUNT) { f.phase = 'ignite'; f.t = 0; f.ev.push('ignite'); } return f.ev; }
    if (f.phase === 'ignite') { if (f.t >= STG.HOLD) { f.phase = 'climb'; f.t = 0; f.met = 0; f.ev.push('liftoff'); } else return f.ev; }
    if (f.phase === 'pad' || f.phase === 'splash' || f.phase === 'landed' || f.phase === 'crash') return f.ev;
    elements(f);
    const space = f.alt > 60e3;
    // pilot input
    if (inp.pitch) { f.auto = false; f.hold = ''; if (f.mode !== 'idle') f.mode = 'idle'; f.want = undefined; f.ang = wrap(f.ang + inp.pitch * (space ? 0.9 : 0.32) * dt); }
    if (inp.thr) { f.thr = clamp(f.thr + inp.thr * 0.6 * dt, 0, 1); if (f.mode === 'rdv' || f.mode === 'deorbit') f.mode = 'idle'; }
    if (inp.full) f.thr = 1;
    if (inp.cut) { f.thr = 0; if (f.mode === 'rdv' || f.mode === 'deorbit' || f.mode === 'circ') f.mode = 'idle'; }
    if (inp.stage) stage(f, inp.stage === 'capsule' ? 'capsule' : '');
    if (inp.abort && f.stage < 3) { // launch escape: the capsule leaves everything else (the tower's motor kicks it clear low down)
      const kick = f.les ? 40 : 0, r = Math.hypot(f.x, f.y);
      f.stage = 3; f.bp = f.cp = f.up = 0; f.fairing = false; f.les = false; f.docked = false; f.ev.push('abort', 'capsule');
      f.vx += f.x / r * kick; f.vy += f.y / r * kick; f.mode = 'entry'; f.auto = true;
    }
    if (f.auto && f.stage < 3 && f.mode !== 'idle') guide(f, st);
    else if (f.mode === 'deorbit' || f.mode === 'entry' || f.mode === 'rdv') guide(f, st);
    else if (f.stage === 3 && !inp.pitch) { f.want = fpa(f) + PI; f.thr = 0; }
    if (f.hold === 'pro') f.want = fpa(f); else if (f.hold === 'retro') f.want = fpa(f) + PI;
    if (f.want !== undefined) {
      const rate = space || f.stage === 3 ? 1.4 : 0.35, d = wrap(f.want - f.ang);
      f.ang = wrap(f.ang + clamp(d, -rate * dt, rate * dt));
    }
    if (f.docked && st) { // riding with the station: nothing to integrate but the orbit
      stationStep(st, dt * f.warp); const S = stationPos(st, sp0); f.x = S.x; f.y = S.y; f.vx = S.vx; f.vy = S.vy; f.met += dt * f.warp; elements(f);
      if (f.thr > 0.05 || inp.stage) { f.docked = false; f.ev.push('undock'); }
      return f.ev;
    }
    // automatic staging and fairing
    if (f.stage === 0 && f.bp <= 0) stage(f);
    if (f.stage === 1 && f.cp <= 0) stage(f);
    if (f.stage === 2) { const was = f.uT; f.uT += dt * f.warp; if (was < STG.UPPER_DELAY && f.uT >= STG.UPPER_DELAY) f.ev.push('upper'); }
    if (f.fairing && f.alt > STG.FAIRING_ALT) { f.fairing = false; f.les = false; f.ev.push('fairing'); }
    // integrate (small steps in the air or under power)
    const T = dt * f.warp, powered = f.thr > 0 && engines(f, {}).F > 0, hmax = powered || f.alt < PL.ATM ? 0.02 : 0.25;
    const n = Math.min(400, Math.ceil(T / hmax)), h = T / n;
    for (let i = 0; i < n; i++) {
      integrate(f, h);
      if (st) stationStep(st, h);
      f.met += h;
      const r = Math.hypot(f.x, f.y);
      if (r - PL.R <= 0) { f.landV = Math.hypot(f.vx, f.vy); land(f); break; }
    }
    elements(f);
    // records and events
    if (f.alt > f.maxAlt) {
      if (f.maxAlt < PL.KARMAN && f.alt >= PL.KARMAN) f.ev.push('karman');
      f.maxAlt = f.alt;
    }
    if (f.q > f.maxQ) f.maxQ = f.q;
    else if (!f.maxQsaid && f.maxQ > 15000 && f.q < f.maxQ * 0.95) { f.maxQsaid = true; f.ev.push('maxq'); }
    f.mach = f.speed / soundAt(f.alt);
    const hot = f.rho > 0 ? Math.sqrt(f.rho) * f.speed * f.speed * f.speed / 2.5e8 : 0;
    f.heat = f.vr < 0 || f.stage === 3 ? clamp(hot, 0, 1.6) : 0;
    if (f.phase === 'climb' && f.peri > PL.ORBIT_PERI && f.alt > PL.ORBIT_PERI) { f.phase = 'orbit'; if (!f.flags.orbit) { f.flags.orbit = true; f.ev.push('orbit'); } }
    else if (f.phase === 'orbit' && f.peri < PL.ORBIT_PERI) f.phase = 'climb';
    if (f.phase !== 'orbit' && f.stage === 3 && f.vr < 0 && f.alt < 100e3 && f.chute === 0) { if (f.phase !== 'reentry') { f.phase = 'reentry'; f.ev.push('entry'); } }
    if (f.stage === 3 && f.vr < 0) {
      if (f.chute === 0 && f.alt < 7000 && f.speed < 420) { f.chute = 1; f.phase = 'chute'; f.ev.push('drogue'); }
      if (f.chute === 1 && f.alt < 1500) { f.chute = 2; f.ev.push('main'); }
    }
    return f.ev;
  }
  function land(f) {
    const r = Math.hypot(f.x, f.y), k = PL.R / r;
    f.x *= k; f.y *= k;
    f.vx = f.vy = 0; f.thr = 0;
    f.phase = f.stage === 3 && f.landV < 16 ? 'splash' : 'crash';
    f.ev.push(f.phase);
  }
  SP.step = step;

  // horizontal distance still to fly before touching down (a quick ballistic + parachute run on a copy)
  function predictDown(f) {
    const c = Object.assign({}, f, { ev: [], flags: Object.assign({}, f.flags), warp: 1, auto: false, mode: 'idle', hold: '' });
    const d0 = Math.atan2(c.x, c.y) * PL.R;
    for (let i = 0; i < 6000 && c.phase !== 'splash' && c.phase !== 'crash'; i++) step(c, {}, 0.25);
    return Math.atan2(c.x, c.y) * PL.R - d0;
  }
  SP.predictDown = predictDown;
  // the island-world x of a downrange distance on the way up (squeezed, so the islands stay below the climbing rocket)
  SP.visX = (s) => (s < 300 ? s : 300 + (s - 300) * 0.08);
  // a splashdown point: open sea east of the AERD pad, inside the map
  function splashTarget(I) {
    const L = I.LAUNCH, b = I.BOUNDS;
    for (let r = 1100; r < 2600; r += 100) for (let a = -0.4; a <= 0.4; a += 0.1) {
      const x = L.x + Math.cos(a) * r, z = L.z + Math.sin(a) * r;
      if (x > b.x1 - 250 || x < b.x0 + 250 || z > b.z1 - 250 || z < b.z0 + 250) continue;
      let ok = true;
      for (let dx = -150; dx <= 150 && ok; dx += 75) for (let dz = -150; dz <= 150 && ok; dz += 75) if (I.heightAt(x + dx, z + dz) > -3) ok = false;
      if (ok) return { x, z };
    }
    return { x: L.x + 1300, z: L.z };
  }
  SP.splashTarget = splashTarget;

  if (typeof root.THREE === 'undefined' || !root.document) return; // node: the flight model only
  // ======================================================================================================
  // runtime (browser)
  // ======================================================================================================
  const THREE = root.THREE, I = VG.Islands = VG.Islands || {};
  I.hooks = I.hooks || [];
  const SAVE = 'fsg.vanguard.islands.space';
  const O = new THREE.Vector3(60000, 0, 60000); // space-scene origin: far off the map, so the island modules idle while in space
  const DP = 40000; // planet centre distance in the space scene (the planet is drawn to scale by angle)
  const gfxNow = () => Math.max(0, Math.min(3, +((VG.Game && VG.Game.settings && VG.Game.settings.gfx) || 0)));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const c3 = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
  function cyl(rt, rb, h, x, y, z, col, seg, open) { const g = new THREE.CylinderGeometry(rt, rb, h, seg || 28, 1, !!open); g.translate(x, y + h / 2, z); return [g, c3(col)]; }
  function box(w, h, d, x, y, z, col) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return [g, c3(col)]; }
  const Yv = new THREE.Vector3(0, 1, 0);
  function bar(a, b, t, col) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length(), g = new THREE.BoxGeometry(t, len, t);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Yv, d.normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    return [g, c3(col)];
  }
  function lathe(prof, seg, col, phi0, phiL) { const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg || 32, phi0 || 0, phiL || Math.PI * 2); return [g, c3(col)]; }
  const merge = (p) => I.mergeColored(p);
  const WH = 0xf1f1ec, GRN = 0x0b6b4c, RED = 0xd42a3c, DK = 0x1c1c1e, GY = 0x8d9094, FOIL = 0xc9a24a, MET = 0x5c5f63;

  // ---------- materials ----------
  let M = null;
  function mats() {
    if (M) return M;
    const hi = gfxNow() >= 1;
    M = {
      body: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.06 }),
      metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: hi ? 0.65 : 0.3 }),
      glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
      flame: flameMat(), plasma: plasmaMat(),
    };
    return M;
  }
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); draw(x, w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  const BN = '"Noto Sans Bengali", "Hind Siliguri", sans-serif';
  function decal(r, h, arc, draw, w, hh) { // a curved label wrapped on a cylinder of radius r (front = +z)
    const tex = canvasTex(w || 256, hh || 1024, draw);
    const g = new THREE.CylinderGeometry(r, r, h, 12, 1, true, -arc / 2, arc);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.name = 'isSpaceDecal'; m.renderOrder = 2; return m;
  }

  // ---------- flame and plasma shaders (additive, HDR so the bloom catches them) ----------
  function flameMat() {
    return new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uVac: { value: 0 }, uI: { value: 1 }, uHot: { value: new THREE.Color(1.0, 0.86, 0.55) } },
      vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
      fragmentShader: `uniform float uT, uVac, uI; uniform vec3 uHot; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        float h(float n){ return fract(sin(n) * 43758.5453); }
        void main(){
          float a = 1.0 - vUv.y; // 0 at the nozzle
          float edge = abs(dot(normalize(vN), normalize(vV)));
          float fl = 0.85 + 0.15 * h(floor(uT * 30.0) + floor(a * 9.0));
          float diam = mix(0.75 + 0.5 * pow(abs(sin(a * 22.0 - uT * 3.0)), 6.0), 1.0, uVac);
          vec3 core = mix(uHot * 3.2, vec3(1.0, 0.42, 0.08) * 1.6, smoothstep(0.05, 0.55, a));
          core = mix(core, vec3(0.55, 0.62, 1.0) * 1.2, uVac * 0.55);
          float al = pow(1.0 - a, 1.6) * smoothstep(0.0, 0.45, edge) * fl * diam * uI * mix(1.0, 0.55, uVac);
          gl_FragColor = vec4(core * al, al);
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false,
    });
  }
  function plasmaMat() {
    return new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uI: { value: 0 } },
      vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
      fragmentShader: `uniform float uT, uI; varying vec3 vN; varying vec3 vV; varying vec3 vP;
        void main(){
          float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
          float n = 0.7 + 0.3 * sin(vP.y * 3.0 + uT * 40.0) * sin(atan(vP.x, vP.z) * 7.0 - uT * 23.0);
          float along = clamp(-vP.y / 2.2, 0.0, 1.0);
          vec3 c = mix(vec3(1.0, 0.9, 0.7) * 3.0, vec3(1.0, 0.25, 0.45) * 2.0, along);
          float a = uI * (0.25 + 0.75 * f) * n * (1.0 - along * 0.6);
          gl_FragColor = vec4(c * a, a);
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false,
    });
  }
  function flameMesh(r0, len, open) {
    const g = new THREE.CylinderGeometry(r0, r0 * (open || 1.6), len, 18, 1, true);
    g.translate(0, -len / 2, 0);
    const m = new THREE.Mesh(g, mats().flame); m.name = 'isSpaceFlame'; m.visible = false; m.renderOrder = 7; m.frustumCulled = false;
    return m;
  }

  // ---------- Padma-1: parts (y = 0 at the bottom of the core engine bells) ----------
  const BOOST_R = 3.45, TOP = 67;
  const GEO = {};
  function geos() {
    if (GEO.core) return GEO;
    const core = [], up = [], cap = [], fl = [], fr = [], les = [], bst = [];
    // core stage: 3 engines, thrust structure, tank, bands, interstage
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; core.push(cyl(0.55, 0.95, 2.3, Math.cos(a) * 1.05, 0, Math.sin(a) * 1.05, 0x2b2b2d, 18, true), cyl(0.35, 0.5, 0.7, Math.cos(a) * 1.05, 2.2, Math.sin(a) * 1.05, MET, 12)); }
    core.push(cyl(2.1, 2.1, 1.1, 0, 2.6, 0, 0x34363a, 32), cyl(2.1, 2.1, 34, 0, 3.7, 0, WH, 40));
    core.push(cyl(2.12, 2.12, 1.4, 0, 6.2, 0, GRN, 40), cyl(2.12, 2.12, 0.5, 0, 7.8, 0, RED, 40), cyl(2.12, 2.12, 0.6, 0, 34.8, 0, GRN, 40));
    core.push(cyl(2.12, 2.12, 3.0, 0, 37.7, 0, 0x2a2c2f, 40)); // interstage
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; core.push(bar([Math.cos(a) * 2.1, 4.5, Math.sin(a) * 2.1], [Math.cos(a) * (BOOST_R - 1.1), 5.5, Math.sin(a) * (BOOST_R - 1.1)], 0.35, GY), bar([Math.cos(a) * 2.1, 26, Math.sin(a) * 2.1], [Math.cos(a) * (BOOST_R - 1.1), 26, Math.sin(a) * (BOOST_R - 1.1)], 0.35, GY)); }
    for (let i = 0; i < 2; i++) { const a = i * PI + 0.3; core.push(box(0.45, 30, 0.45, Math.cos(a) * 2.15, 21, Math.sin(a) * 2.15, 0xb9bcbf)); } // cable raceways
    // upper stage: vacuum engine (hidden in the interstage until stage 1 falls away), tank, adapter
    up.push(cyl(0.35, 1.35, 2.8, 0, 37.9, 0, 0x2d2b29, 28, true), cyl(0.5, 0.5, 0.8, 0, 40.4, 0, MET, 14));
    up.push(cyl(2.1, 2.1, 9.2, 0, 40.7, 0, WH, 40), cyl(2.12, 2.12, 0.5, 0, 42.2, 0, RED, 40), cyl(2.12, 2.12, 1.0, 0, 48.1, 0, GRN, 40));
    up.push(cyl(2.0, 2.1, 0.6, 0, 49.9, 0, 0x3a3c40, 40));
    // Shapla: service module (foil, radiators) with the heat shield face, capsule cone, windows, docking ring
    cap.push(cyl(1.98, 1.98, 0.25, 0, 50.45, 0, 0x2a1d14, 40)); // heat shield (dark ablator)
    cap.push(cyl(1.95, 1.95, 2.7, 0, 50.7, 0, FOIL, 32));
    for (let i = 0; i < 4; i++) { const a = i * PI / 2; cap.push(box(0.08, 2.2, 1.4, Math.cos(a) * 1.97, 52.05, Math.sin(a) * 1.97, 0xdfe3e6)); }
    cap.push(lathe([[1.95, 53.4], [1.9, 53.6], [1.05, 56.2], [0.85, 56.45], [0.62, 56.5]], 40, WH));
    cap.push(cyl(0.6, 0.62, 0.55, 0, 56.45, 0, 0x6b6e72, 24), cyl(0.66, 0.66, 0.12, 0, 56.95, 0, 0xcfd2d4, 24));
    for (let i = 0; i < 3; i++) { const a = PI / 2 + (i - 1) * 0.55; const g = new THREE.BoxGeometry(0.42, 0.42, 0.06); g.rotateY(-a + PI / 2); g.rotateX(-0.3); g.translate(Math.cos(a) * 1.62, 54.6, Math.sin(a) * 1.62); cap.push([g, c3(0x10161c)]); }
    cap.push(cyl(1.92, 1.92, 0.3, 0, 54.0, 0, GRN, 40));
    // fairing halves (an ogive split along x), launch escape tower
    const prof = []; for (let i = 0; i <= 14; i++) { const t = i / 14, y = 49.6 + t * 10.6, r = t < 0.38 ? 2.26 : 2.26 * Math.cos((t - 0.38) / 0.62 * 1.42) + 0.08; prof.push([Math.max(0.12, r), y]); }
    fl.push(lathe(prof, 20, WH, 0, PI)); fr.push(lathe(prof, 20, WH, PI, PI));
    fl.push(lathe([[2.28, 52.2], [2.28, 53.0]], 20, GRN, 0, PI)); fr.push(lathe([[2.28, 52.2], [2.28, 53.0]], 20, GRN, PI, PI));
    les.push(cyl(0.32, 0.32, 3.2, 0, 61.6, 0, RED, 14), cyl(0.05, 0.32, 1.6, 0, 64.8, 0, 0xe0e0e0, 14), cyl(0.04, 0.04, 1.2, 0, 66.2, 0, GY, 6));
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; les.push(bar([Math.cos(a) * 0.9, 59.4, Math.sin(a) * 0.9], [Math.cos(a) * 0.28, 61.8, Math.sin(a) * 0.28], 0.1, 0xd9d9d9), cyl(0.12, 0.2, 0.5, Math.cos(a) * 0.4, 61.2, Math.sin(a) * 0.4, DK, 8)); }
    // strap-on booster (its own axis at x = z = 0; placed at BOOST_R)
    bst.push(cyl(0.5, 0.95, 1.7, 0, 0, 0, 0x2b2b2d, 18, true), cyl(1.15, 1.15, 28.3, 0, 1.6, 0, WH, 28), cyl(1.17, 1.17, 1.0, 0, 3.4, 0, GRN, 28), cyl(1.17, 1.17, 0.4, 0, 4.8, 0, RED, 28));
    bst.push(lathe([[1.15, 29.9], [1.05, 31.2], [0.7, 32.6], [0.18, 33.6], [0.02, 33.8]], 28, WH));
    for (let i = 0; i < 4; i++) { const a = i * PI / 2; bst.push(box(0.1, 2.2, 1.1, Math.cos(a) * 1.2, 1.9, Math.sin(a) * 1.2, DK)); }
    GEO.core = merge(core); GEO.up = merge(up); GEO.cap = merge(cap); GEO.fl = merge(fl); GEO.fr = merge(fr); GEO.les = merge(les); GEO.bst = merge(bst);
    GEO.chuteM = merge(chuteParts(9, 0xe8622a, 0xf2f2f2)); GEO.chuteD = merge(chuteParts(2.6, 0xe8622a, 0xf2f2f2));
    return GEO;
  }
  function chuteParts(R, a, b) { // a striped dome with rigging lines meeting at y = 0
    const p = [], n = 12, H = R * 1.9;
    for (let i = 0; i < n; i++) p.push(lathe([[R, H], [R * 0.92, H + R * 0.35], [R * 0.6, H + R * 0.62], [0.05, H + R * 0.74]], n, i % 2 ? a : b, i / n * PI * 2, PI * 2 / n));
    for (let i = 0; i < 8; i++) { const t = i / 8 * PI * 2; p.push(bar([0, 0, 0], [Math.cos(t) * R, H, Math.sin(t) * R], 0.05, 0xdddddd)); }
    return p;
  }
  function partMesh(g, name, metal) { const m = new THREE.Mesh(g, metal ? mats().metal : mats().body); m.name = name; m.castShadow = true; m.receiveShadow = true; return m; }
  // a new rocket: group (rotates about its base), parts by name
  function buildRocket() {
    const G0 = geos(), g = new THREE.Group(); g.name = 'isSpacePadma';
    const P = { boosters: [] };
    P.core = partMesh(G0.core, 'isSpaceCore'); g.add(P.core);
    P.up = partMesh(G0.up, 'isSpaceUpper'); g.add(P.up);
    P.cap = new THREE.Group(); P.cap.name = 'isSpaceShapla'; g.add(P.cap);
    P.capMesh = partMesh(G0.cap, 'isSpaceCapsule', true); P.cap.add(P.capMesh);
    P.fl = partMesh(G0.fl, 'isSpaceFairL'); P.fr = partMesh(G0.fr, 'isSpaceFairR'); P.les = partMesh(G0.les, 'isSpaceLES');
    g.add(P.fl, P.fr, P.les);
    for (let i = 0; i < 4; i++) {
      const a = i * PI / 2 + PI / 4, b = new THREE.Group(); b.name = 'isSpaceBooster';
      b.position.set(Math.cos(a) * BOOST_R, 0.3, Math.sin(a) * BOOST_R);
      b.add(partMesh(G0.bst, 'isSpaceBoosterBody'));
      const fm = flameMesh(0.95, 26, 2.2); fm.position.y = 0.05; b.add(fm); b.userData.flame = fm;
      g.add(b); P.boosters.push(b);
    }
    P.coreFlame = flameMesh(2.0, 34, 2.0); P.coreFlame.position.y = 0.05; P.core.add(P.coreFlame);
    P.upFlame = flameMesh(1.3, 16, 2.6); P.upFlame.position.y = 37.95; P.up.add(P.upFlame);
    // labels: AERD and পদ্মা-১ down the core, the Shapla emblem on the capsule
    const lab = decal(2.13, 22, 1.1, (x, w, h) => {
      x.fillStyle = '#0b6b4c'; x.font = 'bold 150px Arial Narrow, Arial, sans-serif'; x.textAlign = 'center';
      x.save(); x.translate(w / 2 + 52, h / 2); x.rotate(-PI / 2); x.fillText('AERD', 0, 0); x.restore();
      x.fillStyle = '#1b1b1b'; x.font = 'bold 82px ' + BN; x.save(); x.translate(w / 2 - 62, h * 0.52); x.rotate(-PI / 2); x.fillText('পদ্মা-১', 0, 0); x.restore();
      x.fillStyle = '#0b6b4c'; x.fillRect(w * 0.2, 30, w * 0.6, 90); x.fillStyle = '#d42a3c'; x.beginPath(); x.arc(w * 0.47, 75, 26, 0, 6.3); x.fill(); // flag
    });
    lab.position.y = 21; P.core.add(lab);
    const emb = decal(1.96, 2.2, 1.2, (x, w, h) => {
      x.translate(w / 2, h / 2);
      for (let i = 0; i < 8; i++) { x.save(); x.rotate(i * PI / 4); x.fillStyle = i % 2 ? '#f7c6d6' : '#e9779c'; x.beginPath(); x.ellipse(0, -60, 22, 56, 0, 0, 6.3); x.fill(); x.restore(); }
      x.fillStyle = '#f5c400'; x.beginPath(); x.arc(0, 0, 18, 0, 6.3); x.fill();
      x.fillStyle = '#0b6b4c'; x.font = 'bold 54px ' + BN; x.textAlign = 'center'; x.fillText('শাপলা', 0, 170);
    }, 256, 512);
    emb.position.y = 52.0; P.cap.add(emb);
    // re-entry plasma around the base of the capsule, parachutes on top
    P.plasma = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), mats().plasma); P.plasma.name = 'isSpacePlasma';
    P.plasma.scale.set(2.5, 2.0, 2.5); P.plasma.position.y = 50.3; P.plasma.visible = false; P.plasma.renderOrder = 8; P.cap.add(P.plasma);
    P.drogue = partMesh(G0.chuteD, 'isSpaceDrogue'); P.drogue.position.y = 57; P.drogue.visible = false; P.cap.add(P.drogue);
    P.mains = new THREE.Group(); P.mains.position.y = 57; P.mains.visible = false; P.cap.add(P.mains);
    for (let i = 0; i < 3; i++) { const m = partMesh(G0.chuteM, 'isSpaceMain'); m.rotation.z = (i - 1) * 0.38; m.rotation.x = i === 1 ? 0.3 : -0.12; P.mains.add(m); }
    g.userData.parts = P;
    return g;
  }

  // ---------- the big pad: launch mount, flame deflector, service tower with the crew access arm ----------
  const MOUNT = 6; // rocket base above the pad
  function padSite() { const L = I.LAUNCH; return { x: L.x + 20, z: L.z - 34 }; }
  function buildPad(scene) {
    const s = padSite(), y = I.groundAt(s.x, s.z), p = [], mp = [], gl = [];
    // mount: a deck on four legs over the deflector, hold-down posts
    p.push(box(14, 1.4, 14, 0, MOUNT - 0.7, 0, 0x6f6f6c));
    for (const [dx, dz] of [[-5.5, -5.5], [5.5, -5.5], [-5.5, 5.5], [5.5, 5.5]]) p.push(box(2.2, MOUNT - 1.4, 2.2, dx, (MOUNT - 1.4) / 2, dz, 0x7b7b77));
    p.push(box(4.2, 2.4, 9, 0, 1.2, 0, 0x4d4a46)); // deflector wedge (the exhaust leaves north and south)
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; p.push(box(0.6, 1.4, 0.6, Math.cos(a) * 5.2, MOUNT + 0.7, Math.sin(a) * 5.2, 0x3d3d3d)); }
    // service tower: 9 m square lattice, 74 m, north of the rocket (z +), arms at the capsule and the core
    const tz = -13, T = 74, RD = 0x9c2a1f; // north of the rocket (-z): the south side stays open for the view
    for (const [dx, dz] of [[-4.5, -4.5], [4.5, -4.5], [-4.5, 4.5], [4.5, 4.5]]) mp.push(box(0.7, T, 0.7, dx, T / 2, tz + dz, RD));
    for (let h = 4; h < T; h += 5) {
      mp.push(box(9.6, 0.4, 0.5, 0, h, tz - 4.5, RD), box(9.6, 0.4, 0.5, 0, h, tz + 4.5, RD), box(0.5, 0.4, 9.6, -4.5, h, tz, RD), box(0.5, 0.4, 9.6, 4.5, h, tz, RD));
      if (h + 5 < T) for (const sx of [-1, 1]) { mp.push(bar([sx * 4.5, h, tz - 4.5], [-sx * 4.5, h + 5, tz - 4.5], 0.25, RD), bar([sx * 4.5, h, tz + 4.5], [-sx * 4.5, h + 5, tz + 4.5], 0.25, RD)); }
    }
    mp.push(box(10.5, 0.6, 10.5, 0, T, tz, 0x5a5a5a), box(0.25, 9, 0.25, 0, T + 4.5, tz, 0xcccccc)); // roof, lightning rod
    mp.push(box(3, 3, 3, 0, 1.5, tz, 0x6a6e72)); // lift house
    for (const h of [MOUNT + 18, MOUNT + 36]) mp.push(box(1.2, 0.8, 6.3, 0, h, -5.35, 0x6a6e72)); // umbilical arms
    gl.push(box(0.6, 0.6, 0.6, 0, T + 9.2, tz, 0xff2a1a));
    const g = new THREE.Group(); g.name = 'isSpacePad'; g.position.set(s.x, y, s.z);
    const a = partMesh(merge(p), 'isSpaceMount'), b = partMesh(merge(mp), 'isSpaceTower', true), c = new THREE.Mesh(merge(gl), mats().glow);
    c.name = 'isSpaceBeacon'; g.add(a, b, c);
    // crew access arm: swings away before ignition (pivot at the tower)
    const arm = new THREE.Group(); arm.position.set(0, MOUNT + 54.2, tz + 4.5);
    arm.add(partMesh(merge([box(1.8, 2.4, 6.4, 0, 0, 3.2, 0xd8d8d4), box(2.0, 0.3, 6.6, 0, -1.3, 3.3, 0x6a6e72)]), 'isSpaceArm', true));
    g.add(arm);
    scene.add(g);
    // colliders: tower, mount (the rocket itself gets one while it stands there)
    const P = VG.Phys, cols = [];
    if (P && P.add) {
      cols.push(P.add({ x0: s.x - 5, x1: s.x + 5, z0: s.z + tz - 5, z1: s.z + tz + 5, y0: y, y1: y + T, mat: 'metal' }));
      cols.push(P.add({ x0: s.x - 7, x1: s.x + 7, z0: s.z - 7, z1: s.z + 7, y0: y + MOUNT - 1.4, y1: y + MOUNT, mat: 'concrete' }));
    }
    return { group: g, arm, beacon: c, x: s.x, y, z: s.z, base: y + MOUNT, tz, cols };
  }

  // ---------- particles: smoke (alpha) and fire (additive) pools, one draw call each ----------
  const PVS = 'attribute float size; attribute vec4 pcol; varying vec4 vC; uniform float uScale;\n'
    + 'void main() { vC = pcol; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = min(size * uScale / max(0.5, -mv.z), 600.0); gl_Position = projectionMatrix * mv; }';
  const PFS = 'varying vec4 vC;\nvoid main() { vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; if (r > 1.0) discard; float s = 1.0 - r; gl_FragColor = vec4(vC.rgb * (0.82 + 0.18 * (1.0 - d.y * 2.0)), vC.a * s * s); }';
  function pool(n, additive) {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 4), size = new Float32Array(n);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('pcol', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('size', new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage));
    g.setDrawRange(0, 0);
    const m = new THREE.ShaderMaterial({ vertexShader: PVS, fragmentShader: PFS, uniforms: { uScale: { value: 600 } }, transparent: true, depthWrite: false, fog: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.name = additive ? 'isSpaceFire' : 'isSpaceSmoke'; pts.renderOrder = additive ? 9 : 6;
    const P = { n, pos, col, size, g, m, pts, next: 0, hi: 0, age: new Float32Array(n), life: new Float32Array(n), vel: new Float32Array(n * 3),
      s0: new Float32Array(n), s1: new Float32Array(n), rgba: new Float32Array(n * 4), drag: new Float32Array(n), rise: new Float32Array(n), fire: !!additive };
    P.emit = function (x, y, z, vx, vy, vz, life, s0, s1, r, gg, b, a, drag, rise) {
      let k = -1;
      for (let i = 0; i < 16; i++) { const j = (P.next + i) % n; if (P.life[j] <= 0) { k = j; break; } }
      if (k < 0) k = P.next;
      P.next = (k + 1) % n;
      P.pos[k * 3] = x; P.pos[k * 3 + 1] = y; P.pos[k * 3 + 2] = z; P.vel[k * 3] = vx; P.vel[k * 3 + 1] = vy; P.vel[k * 3 + 2] = vz;
      P.age[k] = 0; P.life[k] = life; P.s0[k] = s0; P.s1[k] = s1;
      P.rgba[k * 4] = r; P.rgba[k * 4 + 1] = gg; P.rgba[k * 4 + 2] = b; P.rgba[k * 4 + 3] = a; P.drag[k] = drag || 0; P.rise[k] = rise || 0;
      if (k + 1 > P.hi) P.hi = k + 1;
    };
    P.clear = function () { P.life.fill(0); P.hi = 0; P.g.setDrawRange(0, 0); };
    P.shift = function (dx, dy, dz) { for (let k = 0; k < P.hi; k++) { P.pos[k * 3] += dx; P.pos[k * 3 + 1] += dy; P.pos[k * 3 + 2] += dz; } };
    P.update = function (dt, scale) {
      let hi = 0;
      for (let k = 0; k < P.hi; k++) {
        if (P.life[k] <= 0) { P.col[k * 4 + 3] = 0; P.size[k] = 0; continue; }
        P.age[k] += dt;
        const t = P.age[k] / P.life[k];
        if (t >= 1) { P.life[k] = 0; P.col[k * 4 + 3] = 0; P.size[k] = 0; continue; }
        const e = Math.exp(-P.drag[k] * dt);
        P.vel[k * 3] *= e; P.vel[k * 3 + 1] = P.vel[k * 3 + 1] * e + P.rise[k] * dt; P.vel[k * 3 + 2] *= e;
        P.pos[k * 3] += P.vel[k * 3] * dt; P.pos[k * 3 + 1] += P.vel[k * 3 + 1] * dt; P.pos[k * 3 + 2] += P.vel[k * 3 + 2] * dt;
        P.size[k] = P.s0[k] + (P.s1[k] - P.s0[k]) * Math.sqrt(t);
        if (P.fire) { const h = 1 - t; P.col[k * 4] = P.rgba[k * 4] * 2.2; P.col[k * 4 + 1] = P.rgba[k * 4 + 1] * (0.3 + 0.7 * h) * 2.2; P.col[k * 4 + 2] = P.rgba[k * 4 + 2] * h * h * 2.2; P.col[k * 4 + 3] = P.rgba[k * 4 + 3] * h; }
        else { P.col[k * 4] = P.rgba[k * 4]; P.col[k * 4 + 1] = P.rgba[k * 4 + 1]; P.col[k * 4 + 2] = P.rgba[k * 4 + 2]; P.col[k * 4 + 3] = P.rgba[k * 4 + 3] * Math.min(1, t * 6) * (1 - t); }
        hi = k + 1;
      }
      P.hi = hi; P.g.setDrawRange(0, hi); P.m.uniforms.uScale.value = scale;
      if (hi) { P.g.attributes.position.needsUpdate = true; P.g.attributes.pcol.needsUpdate = true; P.g.attributes.size.needsUpdate = true; }
      P.pts.visible = hi > 0;
    };
    P.dispose = () => { if (pts.parent) pts.parent.remove(pts); g.dispose(); m.dispose(); };
    return P;
  }
  function emitN(rate, dt, fn) { let n = rate * dt; while (n > 0) { if (n >= 1 || Math.random() < n) fn(); n -= 1; } }

  // ---------- planet: procedural ocean / land / clouds, Bay of Bengal, day and night, city lights, atmosphere ----------
  const NOISE = `
    float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
    float fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < OCT; i++) { s += a * vn(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; } return s / (1.0 - pow(0.5, float(OCT))); }`;
  function earthMat(gfx, isl) {
    const n = Math.min(7, isl.length);
    const u = { sunDir: { value: new THREE.Vector3(0, 1, 0) }, uT: { value: 0 }, uIsl: { value: [] }, uFade: { value: 1 } };
    for (let i = 0; i < 7; i++) u.uIsl.value.push(new THREE.Vector3(i < n ? isl[i][0] : 9, i < n ? isl[i][1] : 9, i < n ? isl[i][2] : 0));
    return new THREE.ShaderMaterial({
      defines: { OCT: gfx === 0 ? 4 : 6, CLOUDS: gfx === 0 ? 0 : 1 },
      uniforms: u,
      vertexShader: 'varying vec3 vO; varying vec3 vN; varying vec3 vW; void main(){ vO = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: NOISE + `
        uniform vec3 sunDir; uniform float uT, uFade; uniform vec3 uIsl[7];
        varying vec3 vO; varying vec3 vN; varying vec3 vW;
        void main(){
          vec3 n = normalize(vO);
          float lon = atan(n.x, n.y), lat = asin(clamp(-n.z, -1.0, 1.0));
          // continents everywhere, and the head of the Bay of Bengal around the launch site (lon 0, lat 0)
          float c = fbm(n * 2.3 + vec3(4.1, 1.3, 7.7)) - 0.55 + 0.18 * (fbm(n * 11.0) - 0.5);
          float d = length(vec2(lon * 0.9, lat));
          float wig = ((fbm(n * 38.0) - 0.5) * 0.07 + (fbm(n * 170.0) - 0.5) * 0.02) * smoothstep(0.01, 0.06, d);
          float bayW = 0.17 + max(-lat, 0.0) * 0.8 + 0.05 * sin(lat * 9.0);
          float bay = max(lat - 0.0055 + wig, abs(lon) - bayW + wig);
          float reg = smoothstep(0.95, 0.5, d);
          float land = mix(c, bay * 3.0, reg);
          float isl = 0.0;
          for (int i = 0; i < 7; i++) { vec3 q = uIsl[i]; isl = max(isl, q.z - length(vec2(lon - q.x, lat - q.y))); }
          if (isl > 0.0) land = max(land, 0.02);
          float sea = 1.0 - smoothstep(-0.004, 0.004, land);
          // colours
          float dry = fbm(n * 7.0 + 3.0);
          vec3 lc = mix(vec3(0.05, 0.16, 0.035), vec3(0.3, 0.25, 0.13), smoothstep(0.5, 0.72, dry + max(0.0, -lat) * 0.2));
          lc = mix(lc, vec3(0.04, 0.13, 0.05), reg * smoothstep(0.25, 0.0, lat) * 0.7); // the green delta
          float mtn = smoothstep(0.22, 0.4, lat) * smoothstep(0.9, 0.5, abs(lon + 0.1)) * reg;
          lc = mix(lc, vec3(0.32, 0.29, 0.26), mtn * 0.8);
          lc = mix(lc, vec3(0.92), mtn * smoothstep(0.62, 0.75, fbm(n * 26.0)));
          float river = reg * smoothstep(0.3, 0.0, lat) * step(0.0, lat) * smoothstep(0.012, 0.0, abs(fbm(n * 60.0 + vec3(0.0, lat * 20.0, 0.0)) - 0.5));
          lc = mix(lc, vec3(0.06, 0.12, 0.14), river * 0.8);
          float pole = smoothstep(1.15, 1.3, abs(lat));
          lc = mix(lc, vec3(0.9, 0.93, 0.96), pole);
          vec3 oc = mix(vec3(0.004, 0.025, 0.075), vec3(0.02, 0.15, 0.2), smoothstep(-0.06, 0.0, land));
          oc = mix(oc, vec3(0.05, 0.14, 0.12), reg * smoothstep(-0.02, 0.0, land) * smoothstep(0.1, 0.0, d) * 0.6); // silty water off the delta
          vec3 alb = mix(lc, oc, sea);
          // light
          vec3 N = normalize(vN), V = normalize(cameraPosition - vW), L = normalize(sunDir);
          float ndl = dot(N, L), day = smoothstep(-0.1, 0.15, ndl);
          vec3 col = alb * (max(ndl, 0.0) * 1.35 + 0.012);
          col += sea * pow(max(dot(reflect(-L, N), V), 0.0), 80.0) * vec3(1.5, 1.3, 1.05) * day;
          #if CLOUDS
          float cl = smoothstep(0.52, 0.78, fbm(n * 5.5 + vec3(uT * 0.004, 0.0, uT * 0.002)) * 0.75 + fbm(n * 21.0) * 0.25);
          cl *= 1.0 - pole * 0.5;
          col = mix(col, vec3(0.95, 0.96, 1.0) * (max(ndl, 0.0) * 1.15 + 0.01), cl * 0.88);
          #else
          float cl = 0.0;
          #endif
          // night: city lights, densest in the delta
          float lights = (1.0 - sea) * (1.0 - pole) * smoothstep(0.62, 0.8, fbm(n * 140.0)) * (0.35 + 2.2 * reg * smoothstep(0.35, 0.0, abs(lat - 0.08)));
          col += (1.0 - day) * lights * (1.0 - cl) * vec3(1.6, 1.05, 0.5) * 0.9;
          // twilight band and atmosphere seen through the edge
          float tw = smoothstep(-0.12, 0.0, ndl) * smoothstep(0.22, 0.0, ndl);
          col += tw * vec3(0.5, 0.18, 0.05) * 0.5;
          float fr = pow(1.0 - max(dot(N, V), 0.0), 3.0);
          col = mix(col, vec3(0.14, 0.3, 0.75) * (0.05 + 0.9 * day), clamp(fr * 0.6 + 0.05 * day, 0.0, 1.0));
          gl_FragColor = vec4(col, uFade);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
  }
  function atmoMat() {
    return new THREE.ShaderMaterial({
      uniforms: { center: { value: new THREE.Vector3() }, Rp: { value: 1 }, Ra: { value: 1.06 }, sunDir: { value: new THREE.Vector3(0, 1, 0) } },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform vec3 center, sunDir; uniform float Rp, Ra; varying vec3 vW;
        void main(){
          vec3 ro = cameraPosition, rd = normalize(vW - ro), oc = center - ro;
          float tca = dot(oc, rd), b = sqrt(max(dot(oc, oc) - tca * tca, 0.0));
          if (tca < 0.0) b = length(oc);
          float hgt = max((b - Rp) / (Ra - Rp), 0.0);
          float dens = exp(-hgt * 6.0);
          vec3 cp = ro + rd * max(tca, 0.0), nrm = normalize(cp - center);
          float sl = smoothstep(-0.25, 0.3, dot(nrm, normalize(sunDir)));
          float mie = pow(max(dot(rd, normalize(sunDir)), 0.0), 10.0);
          vec3 c = (vec3(0.16, 0.36, 1.0) * 0.95 + vec3(1.0, 0.55, 0.25) * mie * 0.7) * dens * sl;
          gl_FragColor = vec4(c, 1.0);
        }`,
      side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    });
  }
  function starsMesh(n, R) {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), sz = new Float32Array(n);
    let s = 1234567;
    const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < n; i++) {
      let x, y, z;
      if (i % 3 === 0) { const t = r() * 6.283, w = (r() - 0.5) * 0.25; x = Math.cos(t); y = w; z = Math.sin(t); const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l; const yy = y * 0.8 + z * 0.6; z = z * 0.8 - y * 0.6; y = yy; } // a milky band
      else { const u = r() * 2 - 1, t = r() * 6.283, q = Math.sqrt(1 - u * u); x = q * Math.cos(t); y = u; z = q * Math.sin(t); }
      pos[i * 3] = x * R; pos[i * 3 + 1] = y * R; pos[i * 3 + 2] = z * R;
      const b = Math.pow(r(), 3), tint = r();
      col[i * 3] = (0.6 + 0.4 * b) * (tint > 0.85 ? 1 : 0.85); col[i * 3 + 1] = 0.65 + 0.35 * b; col[i * 3 + 2] = tint < 0.15 ? 0.6 : 1;
      sz[i] = 1.2 + b * 3.2;
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('size', new THREE.BufferAttribute(sz, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: { uA: { value: 1 } },
      vertexShader: 'attribute float size; attribute vec3 color; varying vec3 vC; void main(){ vC = color; gl_PointSize = size; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uA; varying vec3 vC; void main(){ vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.25, 0.0, dot(d, d)); gl_FragColor = vec4(vC * a * uA * 1.6, 1.0); }',
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false,
    });
    const p = new THREE.Points(g, m); p.frustumCulled = false; p.name = 'isSpaceStars';
    return p;
  }
  function sunSprite() {
    const t = canvasTex(128, 128, (x, w) => { const gr = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.12, 'rgba(255,248,230,1)'); gr.addColorStop(0.3, 'rgba(255,220,160,0.35)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, w); });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: new THREE.Color(6, 5.6, 5), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
    s.name = 'isSpaceSun'; s.scale.setScalar(9000); return s;
  }
  // the high sky over the island world on the way up: deep blue to black above the horizon (opaque pass, blended)
  function hiSkyMesh() {
    const m = new THREE.ShaderMaterial({
      uniforms: { uA: { value: 0 }, uDip: { value: 0 }, uDark: { value: 0 }, sunDir: { value: new THREE.Vector3(0, 1, 0) } },
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99998; }',
      fragmentShader: `uniform float uA, uDip, uDark; uniform vec3 sunDir; varying vec3 vD;
        void main(){
          vec3 d = normalize(vD);
          float e = d.y + uDip;
          if (e < -0.004) discard;
          float k = pow(clamp(e / (1.0 + uDip), 0.0, 1.0), 0.33);
          vec3 hor = vec3(0.2, 0.42, 0.95) * (1.0 - 0.45 * uDark), zen = mix(vec3(0.03, 0.09, 0.28), vec3(0.0005, 0.001, 0.004), uDark);
          vec3 c = mix(hor, zen, k);
          c += vec3(1.0, 0.85, 0.6) * pow(max(dot(d, normalize(sunDir)), 0.0), 40.0) * 0.6;
          gl_FragColor = vec4(c, uA * smoothstep(-0.004, 0.01, e));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: false, fog: false, side: THREE.BackSide,
    });
    m.userData.noFX = true;
    const s = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), m); s.name = 'isSpaceHiSky'; s.frustumCulled = false; s.renderOrder = -999;
    s.onBeforeRender = function (r, sc, cam) { this.position.setFromMatrixPosition(cam.matrixWorld); this.updateMatrixWorld(); };
    return s;
  }

  // ---------- AERD Station: truss, modules, four solar wings, radiators, docking port (-x end) ----------
  function buildStation() {
    const p = [], m = [], g = new THREE.Group(); g.name = 'isSpaceStation';
    p.push(box(44, 1.2, 1.2, 0, 0, 0, 0xc9ccce));
    for (let i = -20; i <= 20; i += 4) p.push(bar([i, -0.6, -0.6], [i + 4, 0.6, 0.6], 0.12, 0x9a9ea2));
    m.push(cyl(2.1, 2.1, 9, 0, -4.5, 0, 0xe9e9e4, 24)); m[m.length - 1][0].rotateZ(PI / 2);
    const mod = (x, y, z, r, l, c) => { const q = cyl(r, r, l, 0, -l / 2, 0, c, 24); q[0].rotateX(PI / 2); q[0].translate(x, y, z); m.push(q); };
    mod(0, -3, 0, 2.1, 10, 0xeeeeea); mod(0, -3, 9, 1.9, 8, FOIL); mod(0, -3, -9, 1.9, 8, 0xe2e2dc);
    m.push(box(4, 0.15, 7, 0, -6.2, 0, 0xf0f0f0));
    mod(0, -3, -14.2, 0.9, 2.4, 0xb0b3b6); mod(0, -3, -15.45, 1.05, 0.3, 0xd8d8d8); // docking adapter and ring
    const sm = partMesh(merge(p), 'isSpaceTruss', true), mm = partMesh(merge(m), 'isSpaceModules');
    g.add(sm, mm);
    const tex = canvasTex(256, 512, (x, w, h) => { x.fillStyle = '#0d1d3c'; x.fillRect(0, 0, w, h); x.strokeStyle = '#7a8fb4'; x.lineWidth = 2; for (let i = 0; i <= w; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } for (let j = 0; j <= h; j += 24) { x.beginPath(); x.moveTo(0, j); x.lineTo(w, j); x.stroke(); } x.fillStyle = 'rgba(80,120,200,0.25)'; x.fillRect(0, 0, w / 2, h); });
    const pm = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.55, roughness: 0.28, side: THREE.DoubleSide, emissive: new THREE.Color(0.02, 0.03, 0.06) });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(7, 24), pm); w.name = 'isSpaceWing';
      w.position.set(sx * 16, 0, sz * 13.5); w.rotation.x = -PI / 2; g.add(w);
    }
    const lights = new THREE.Mesh(merge([box(0.5, 0.5, 0.5, -22, 0.8, 0, 0xff2020), box(0.5, 0.5, 0.5, 22, 0.8, 0, 0x20ff40), box(0.4, 0.4, 0.4, 0, -1.9, -15.4, 0xffffff)]), mats().glow);
    lights.name = 'isSpaceStationLights'; g.add(lights); g.userData.lights = lights;
    g.userData.port = new THREE.Vector3(0, -3, -15.6);
    return g;
  }

  // ======================================================================================================
  // flight runtime
  // ======================================================================================================
  const S = SP._s = { world: null, pad: null, craft: null, flight: null, space: null, inSpace: false, parts: null, debris: [], st: null, hud: null, snd: null, saved: null };
  SP.warp = 1;
  const WARPS = [1, 2, 4, 10, 25, 50];
  const say = (bn, en) => { if (VG.IslandSound && VG.IslandSound.say) VG.safe('space-say', () => VG.IslandSound.say({ bn, en, who: { bn: 'এআরডি নিয়ন্ত্রণ', en: 'AERD mission control' } })); };
  const banner = (a, b) => { if (VG.HUD && VG.HUD.banner) VG.HUD.banner(a, b || ''); };
  function beep(f, dur, vol) {
    const A = VG.Audio, ctx = A && A.ctx && A.ctx();
    if (!ctx || !A.bus) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(A.bus());
    g.gain.setValueAtTime(vol || 0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.start(t); o.stop(t + dur + 0.05);
  }
  function loadSave() { try { return Object.assign({ best: 0, orbits: 0, docks: 0, splash: 0 }, JSON.parse(localStorage.getItem(SAVE) || '{}')); } catch (_) { return { best: 0, orbits: 0, docks: 0, splash: 0 }; } }
  function writeSave() { try { localStorage.setItem(SAVE, JSON.stringify(S.saved)); } catch (_) { /* private mode */ } }
  function xp(n, why) { const Ms = I.Missions; if (Ms && Ms.award) VG.safe('space-xp', () => Ms.award(n, why)); }

  // ---------- the craft (a G.driving stand-in: pos, spec, phase are read by the HUD, missions and other modules) ----------
  function newCraft() {
    const pad = S.pad, g = buildRocket(), pivot = new THREE.Group();
    pivot.name = 'isSpaceCraft'; pivot.add(g);
    pivot.position.set(pad.x, pad.base, pad.z);
    S.world.scene.add(pivot);
    const c = { kind: 'padma', spec: { name: 'AERD Padma-1', bn: 'এআরডি পদ্মা-১', air: 'rocket', hp: 1000, max: 4000 }, pos: new THREE.Vector3(pad.x, pad.base, pad.z),
      vx: 0, vy: 0, vz: 0, yaw: 0, health: 1000, phase: 'pad', onGround: true, pivot, group: g, P: g.userData.parts, yOff: 0, map: 'up', idleT: 0 };
    const P = VG.Phys;
    if (P && P.add) c.col = P.add({ x0: pad.x - 5, x1: pad.x + 5, z0: pad.z - 5, z1: pad.z + 5, y0: pad.base, y1: pad.base + TOP, mat: 'metal' });
    S.craft = c;
    return c;
  }
  function dropCraft(c) {
    if (!c) return;
    if (c.col && VG.Phys) { VG.Phys.remove(c.col); c.col = null; }
    if (c.pivot.parent) c.pivot.parent.remove(c.pivot);
    c.pivot.traverse(o => { if (o.material && o.material.map && o.name === 'isSpaceDecal') { o.material.map.dispose(); o.material.dispose(); } });
    if (S.craft === c) S.craft = null;
  }

  // ---------- boarding ----------
  function board(p) {
    const G = VG.Game, c = S.craft;
    if (!c || S.flight || G.driving || !p || !p.alive) return;
    const f = S.flight = newFlight(S.pad.base);
    f.phase = 'count'; f.t = 0; SP.flight = f;
    c.phase = 'count'; c.driver = p; c.map = 'up'; c.lastCount = 11; S.eventsT = 0; S.retMap = null;
    G.driving = c; G.driveHook = drive;
    G.vmRoot.visible = false; p.reload = null; p.ads = 0;
    document.body.classList.add('driving');
    if (VG.Audio && VG.Audio.init) VG.Audio.init();
    p.yaw = 0.35; p.pitch = 0.18; S.cam = { dist: 105, lookT: 9 };
    SP.warp = 1;
    hint();
    banner('AERD PADMA-1 · পদ্মা-১', 'SHAPLA CREW CAPSULE · শাপলা · T-10');
    say('পদ্মা-১, উৎক্ষেপণের দশ সেকেন্ড বাকি। সব ব্যবস্থা প্রস্তুত।', 'Padma-1, ten seconds to launch. All systems go.');
    startSound();
    showHud(true);
    if (I.onEnter) VG.safe('enter', () => I.onEnter(c));
  }
  SP.board = () => board(VG.Game && VG.Game.player);
  // leave the craft: on the pad (abort), or out of the floating capsule after splashdown
  function leave(force) {
    const G = VG.Game, c = S.craft, p = G.player;
    if (S.inSpace) exitSpace();
    restoreAtmos();
    G.driving = null; G.driveHook = null; G.vmRoot.visible = true;
    document.body.classList.remove('driving');
    I.setDriveHint(''); I.panel.speed = ''; I.panel.bar = -1;
    stopSound(); showHud(false);
    if (c) {
      c.driver = null;
      let x = c.pos.x + 4, z = c.pos.z, y = Math.max(I.groundAt(x, z, c.pos.y + 2), -1.3);
      if (c.phase === 'count' || c.phase === 'pad') { x = S.pad.x + 7.5; z = S.pad.z + S.pad.tz; y = I.groundAt(x, z, S.pad.y + 3); }
      if (p && !force) { p.pos.set(x, y + 0.05, z); p.vel.set(0, 0, 0); p.pitch = 0; }
    }
    const f = S.flight;
    if (f && (f.phase === 'count' || f.phase === 'pad')) { S.flight = SP.flight = null; if (c) { c.phase = 'pad'; c.P.arm = 0; } }
    else if (c) { c.abandoned = true; c.idleT = 0; }
    SP.warp = 1;
    if (I.onExit && c) VG.safe('exit', () => I.onExit(c));
  }

  // ---------- input ----------
  function readKeys(inp) {
    const d = inp.down, pr = inp.pressed, st = inp.stick, G = VG.Game;
    const o = { pitch: 0, thr: 0, cut: !!pr.KeyX, full: !!pr.KeyZ, stage: !!(pr.Space), use: !!(pr.KeyF || pr.KeyE) };
    const y = (d.KeyS ? 1 : 0) - (d.KeyW ? 1 : 0) + (st ? st.y : 0);
    o.pitch = clamp(-y, -1, 1); // W: nose toward the horizon (east)
    if (Math.abs(o.pitch) < 0.15) o.pitch = 0;
    o.thr = (d.ShiftLeft || d.ShiftRight ? 1 : 0) - (d.KeyC ? 1 : 0);
    o.auto = !!pr.KeyT; o.pro = !!pr.Digit1; o.retro = !!pr.Digit2; o.rdv = !!pr.KeyR; o.home = !!pr.KeyB;
    o.warpUp = !!pr.Period; o.warpDn = !!pr.Comma; o.wheel = inp.wheel || 0;
    for (const k of ['Space', 'KeyF', 'KeyE', 'KeyX', 'KeyZ', 'KeyT', 'Digit1', 'Digit2', 'KeyR', 'KeyB', 'Period', 'Comma']) pr[k] = false;
    if (G.touch && o.stage) { const f = S.flight; if (f && f.phase === 'orbit' && f.stage >= 2 && !f.fairing) { o.stage = false; o.home = true; } }
    return o;
  }
  function maxWarp(f) { const pow = f.thr > 0 && engines(f, {}).F > 0; return f.phase === 'count' || f.phase === 'ignite' ? 1 : !pow && f.alt > 70e3 ? 50 : 4; }

  // ---------- per frame while aboard ----------
  function drive(dt, inp) {
    const G = VG.Game, c = S.craft, f = S.flight, p = G.player;
    if (!c || !f || G.driving !== c) { leave(true); return false; }
    const k = readKeys(inp);
    // F: abort the countdown, the launch escape in flight, out of the capsule once down
    if (k.use) {
      if (f.phase === 'count') { say('উৎক্ষেপণ বাতিল।', 'Launch aborted.'); banner('ABORT', 'উৎক্ষেপণ বাতিল'); leave(); return true; }
      if (f.phase === 'splash' || f.phase === 'landed') { leave(); return true; }
      if ((f.phase === 'climb' || f.phase === 'orbit') && f.stage < 3) step(f, { abort: true }, 0, S.st);
    }
    if (k.auto && f.stage < 3) { f.auto = !f.auto; if (f.auto) { f.mode = f.phase === 'orbit' ? 'idle' : f.apo >= PL.APO ? 'coast' : 'ascent'; } banner(f.auto ? 'AUTOPILOT ON' : 'AUTOPILOT OFF', f.auto ? 'স্বয়ংক্রিয় চালনা' : 'হাতে চালনা'); }
    if (k.pro) { f.hold = f.hold === 'pro' ? '' : 'pro'; f.auto = false; if (f.mode !== 'deorbit' && f.mode !== 'entry') f.mode = 'idle'; banner(f.hold ? 'HOLD PROGRADE' : 'HOLD OFF', ''); }
    if (k.retro) { f.hold = f.hold === 'retro' ? '' : 'retro'; f.auto = false; if (f.mode !== 'deorbit' && f.mode !== 'entry') f.mode = 'idle'; banner(f.hold ? 'HOLD RETROGRADE' : 'HOLD OFF', ''); }
    if (k.rdv) {
      if (f.phase === 'orbit' && S.st && f.stage === 2) { f.mode = 'rdv'; f.hold = ''; banner('RENDEZVOUS AUTOPILOT', 'এআরডি স্টেশনের দিকে'); say('স্টেশনের দিকে যাচ্ছি, ডকিংয়ের প্রস্তুতি নিন।', 'Closing on the station, prepare to dock.'); }
      else banner('NO STATION IN REACH', f.stage === 3 ? 'CAPSULE HAS NO ENGINE' : 'REACH ORBIT FIRST');
    }
    if (k.home && (f.phase === 'orbit' || f.alt > 60e3)) { f.docked = false; f.mode = f.stage < 3 ? 'deorbit' : 'entry'; f.hold = ''; banner('DEORBIT BURN · ঘরে ফেরা', 'RETROGRADE · BURN TO PERIAPSIS 30 KM'); say('ঘরে ফেরার সময়। রেট্রো বার্ন শুরু।', 'Time to come home. Starting the deorbit burn.'); }
    if (k.warpUp || k.warpDn) {
      const i = WARPS.indexOf(SP.warp);
      SP.warp = WARPS[clamp(i + (k.warpUp ? 1 : -1), 0, WARPS.length - 1)];
    }
    SP.warp = Math.min(SP.warp, maxWarp(f));
    f.warp = SP.warp;
    // the flight model
    const inS = { pitch: k.pitch, thr: k.thr, cut: k.cut, full: k.full, stage: k.stage ? (f.stage === 2 && !f.fairing ? 'capsule' : true) : false };
    if (f.phase === 'count' || f.phase === 'ignite') { inS.pitch = 0; inS.stage = false; }
    if (f.phase === 'orbit' && !S.st) spawnStation(f);
    step(f, inS, dt, S.st);
    events(f);
    if (G.driving !== c) return true;
    // land / sea contact in the island world (the model's sea level is y = 0)
    if (!S.inSpace && (f.phase === 'climb' || f.phase === 'reentry' || f.phase === 'chute') && f.met > 2) {
      const gy = I.groundAt(c.pos.x, c.pos.z, c.pos.y + 2);
      if (gy > 0.5 && c.pos.y - (f.stage === 3 ? 1.2 : 0) <= gy + 0.3 && f.vr < 0) { f.landV = f.speed; f.phase = f.stage === 3 && f.speed < 16 ? 'landed' : 'crash'; f.ev.push(f.phase === 'landed' ? 'landed' : 'crash'); f.vx = f.vy = 0; events(f); }
    }
    if (G.driving !== c) return true;
    place(c, f, dt);
    effects(c, f, dt);
    camera(c, f, dt, inp, k.wheel);
    if (S.inSpace) p.pos.set(S.spaceAt.x, S.spaceAt.y, S.spaceAt.z); else p.pos.set(c.pos.x, Math.max(c.pos.y, 1) + 0.3, c.pos.z);
    p.vel.set(0, 0, 0);
    S.hudT = (S.hudT || 0) - dt; if (S.hudT <= 0) { S.hudT = 0.1; hud(f); hint(); }
    soundTick(f);
    return true;
  }
  function hint() {
    const G = VG.Game, f = S.flight, t = G.touch;
    if (!f) return;
    let h;
    if (f.phase === 'count') h = 'T-' + Math.max(0, Math.ceil(STG.COUNT - f.t)) + ' · [{use}] ABORT';
    else if (f.phase === 'ignite') h = 'IGNITION · HOLD-DOWN';
    else if (f.phase === 'splash' || f.phase === 'landed') h = '[{use}] OPEN THE HATCH · বের হন';
    else if (f.stage === 3) h = t ? 'DRAG TO LOOK' : 'MOUSE LOOK · WHEEL ZOOM · , . WARP';
    else h = t ? 'STICK PITCH · JUMP STAGE · [{use}] ESCAPE' : 'W/S PITCH · SHIFT/C THROTTLE · X CUT · SPACE STAGE · T AUTO · 1/2 PRO/RETRO · R DOCK · B HOME · , . WARP · [{use}] ESCAPE';
    I.setDriveHint(h);
  }

  // ---------- events: banners, voice, staging debris, achievements ----------
  function events(f) {
    const c = S.craft, G = VG.Game;
    for (const e of f.ev) {
      switch (e) {
        case 'ignite': banner('IGNITION · প্রজ্বলন', 'MAIN ENGINES + 4 BOOSTERS'); say('ইগনিশন! সব ইঞ্জিন চালু।', 'Ignition! All engines running.'); beep(1320, 0.5, 0.16); break;
        case 'liftoff':
          if (c.col && VG.Phys) { VG.Phys.remove(c.col); c.col = null; }
          c.phase = 'climb'; banner('LIFTOFF · উৎক্ষেপণ', 'AERD PADMA-1 HAS CLEARED THE TOWER');
          say('লিফটঅফ! পদ্মা-১ আকাশে, টাওয়ার পার হয়েছে।', 'Liftoff! Padma-1 has cleared the tower.'); break;
        case 'maxq': banner('MAX Q', 'সর্বোচ্চ বায়ুচাপ পার'); say('সর্বোচ্চ বায়ুচাপ পার হলাম।', 'Through max Q.'); break;
        case 'boosters': sep('boosters'); banner('BOOSTER SEPARATION', 'চার বুস্টার আলাদা'); say('বুস্টার আলাদা হয়েছে। চমৎকার!', 'Booster separation confirmed.'); break;
        case 'meco': banner('MAIN ENGINE CUTOFF', 'COAST TO APOAPSIS · ' + Math.round(f.apo / 1000) + ' KM'); break;
        case 'stage1': sep('stage1'); banner('STAGE SEPARATION', 'প্রথম ধাপ আলাদা'); say('প্রথম ধাপ আলাদা। দ্বিতীয় ধাপ প্রস্তুত।', 'Stage separation. Upper stage ready.'); break;
        case 'upper': banner('UPPER STAGE IGNITION', 'দ্বিতীয় ধাপ চালু'); break;
        case 'fairing': sep('fairing'); banner('FAIRING JETTISON', 'শাপলা উন্মুক্ত · ESCAPE TOWER GONE'); say('ফেয়ারিং আলাদা। শাপলা এখন খোলা আকাশে।', 'Fairing jettisoned.'); break;
        case 'karman':
          banner('WELCOME TO SPACE · মহাকাশে স্বাগতম', 'KÁRMÁN LINE · 100 KM'); say('কারমান রেখা পার! মহাকাশে স্বাগতম।', 'Past the Kármán line. Welcome to space!');
          if (!S.saved.space) { S.saved.space = 1; writeSave(); xp(500, 'Space'); } else xp(100, 'Space');
          beep(660, 0.25, 0.12); setTimeout(() => beep(990, 0.4, 0.12), 220); break;
        case 'orbit':
          S.saved.orbits++; writeSave(); c.phase = 'orbit';
          banner('ORBIT · কক্ষপথে', 'APO ' + Math.round(f.apo / 1000) + ' KM · PERI ' + Math.round(f.peri / 1000) + ' KM · R TO DOCK · B TO COME HOME');
          say('আমরা কক্ষপথে! অভিনন্দন, শাপলা।', 'We are in orbit! Congratulations, Shapla.'); xp(S.saved.orbits === 1 ? 1000 : 200, 'Orbit'); break;
        case 'seco': banner('ORBIT INSERTION COMPLETE', 'R RENDEZVOUS · B DEORBIT · , . TIME WARP'); break;
        case 'undock': banner('UNDOCKED', 'আলাদা হলাম'); S.dockCool = 15; break;
        case 'deorbited': banner('DEORBIT BURN COMPLETE', 'PERIAPSIS ' + Math.round(f.peri / 1000) + ' KM · CAPSULE SEP NEXT'); break;
        case 'capsule': sep(f.abortSep ? 'none' : 'capsule'); f.abortSep = false; banner('CAPSULE SEPARATION', 'শাপলা একা · HEAT SHIELD FORWARD'); say('শাপলা আলাদা। তাপ-ঢাল সামনে।', 'Capsule separation. Heat shield forward.'); break;
        case 'abort': sep('abort'); f.abortSep = true; banner('LAUNCH ESCAPE', 'জরুরি উদ্ধার'); say('জরুরি অবস্থা! শাপলা আলাদা।', 'Abort! Abort! Capsule away.'); break;
        case 'entry': banner('RE-ENTRY · পুনঃপ্রবেশ', 'PLASMA BLACKOUT POSSIBLE'); say('বায়ুমণ্ডলে ঢুকছি। কিছুক্ষণ যোগাযোগ থাকবে না।', 'Entering the atmosphere. Expect blackout.'); break;
        case 'drogue': banner('DROGUE CHUTE', 'ছোট প্যারাসুট খুলেছে'); say('ড্রোগ প্যারাসুট খুলেছে।', 'Drogue chute deployed.'); break;
        case 'main': banner('MAIN PARACHUTES', 'তিনটি প্যারাসুট খুলেছে'); say('মূল প্যারাসুট খুলেছে, শাপলা নিরাপদ।', 'Main chutes out. Shapla is safe.'); break;
        case 'splash': case 'landed': {
          const water = I.isWater ? I.isWater(c.pos.x, c.pos.z) : true;
          f.phase = 'splash'; c.phase = 'splash';
          banner(water ? 'SPLASHDOWN · সাগরে অবতরণ' : 'TOUCHDOWN · অবতরণ', 'WELCOME HOME, SHAPLA · [F] OPEN THE HATCH');
          say(water ? 'স্প্ল্যাশডাউন! ঘরে স্বাগতম, শাপলা।' : 'অবতরণ সম্পন্ন! ঘরে স্বাগতম।', 'Splashdown! Welcome home, Shapla.');
          if (water && VG.IslandPhys && VG.IslandPhys.splash) VG.IslandPhys.splash(c.pos.x, 0, c.pos.z, 3);
          splashFx(c);
          S.saved.splash++; writeSave(); xp(f.flags.orbit ? 800 : 300, 'Home'); break;
        }
        case 'crash': crashCraft(c, f); break;
        case 'dock': break;
      }
    }
    f.ev.length = 0;
    if (f.alt > S.saved.best) { S.saved.best = f.alt; S.bestDirty = true; }
    if (S.bestDirty && (S.saveT = (S.saveT || 0) + 1) > 120) { S.saveT = 0; S.bestDirty = false; writeSave(); }
    // docking (pure rendezvous decides)
    S.dockCool = Math.max(0, (S.dockCool || 0) - 1 / 60);
    if (f.mode === 'idle' && S.st && !f.docked && f.phase === 'orbit' && f.stage === 2 && S.dockCool <= 0) {
      const r = rendezvous(f, S.st);
      if (r.docked) {
        f.docked = true; S.saved.docks++; writeSave();
        banner('DOCKED · ডকিং সম্পন্ন', 'AERD STATION · THRUST OR SPACE TO UNDOCK');
        say('ডকিং সম্পন্ন! এআরডি স্টেশনে স্বাগতম।', 'Docking confirmed. Welcome aboard AERD Station.'); xp(S.saved.docks === 1 ? 800 : 150, 'Docking');
      }
    }
  }
  function spawnStation(f) { // the station waits 7 km ahead on the craft's own orbit radius
    elements(f);
    S.st = station(Math.max(PL.R + 100e3, f.r), f.theta + 7000 / f.r);
  }

  // ---------- where the craft is drawn ----------
  const tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), axisZ = new THREE.Vector3(0, 0, 1);
  function islandX(c, f) {
    if (c.map === 'down' && S.retMap) { const m = S.retMap; return m.tx - (m.D - (f.down - m.s0)) * 0.25; }
    return S.pad.x + SP.visX(f.down || 0);
  }
  function place(c, f, dt) {
    elements(f);
    c.yOff = f.stage === 3 ? 51.6 : 0;
    c.group.position.y = -c.yOff;
    const vis = (o, on) => { if (o && o.visible !== on) o.visible = on; };
    const P = c.P;
    vis(P.fl, f.fairing); vis(P.fr, f.fairing); vis(P.les, f.les); vis(P.core, f.stage < 2); vis(P.up, f.stage < 3);
    for (const b of P.boosters) vis(b, f.stage < 1);
    // swap scenes at the edge of space
    if (!S.inSpace && f.alt > PL.SWAP && f.phase !== 'count') enterSpace(c, f);
    else if (S.inSpace && f.alt < PL.SWAP - 500) exitSpace(c, f);
    const z = S.retMap && c.map === 'down' ? S.retMap.tz : S.pad.z;
    if (!S.inSpace) {
      c.pos.set(islandX(c, f), f.alt, z);
      if (f.phase === 'pad' || f.phase === 'count' || f.phase === 'ignite') c.pos.set(S.pad.x, S.pad.base, S.pad.z);
      if (f.phase === 'splash' && c.floatY !== undefined) { c.floatT = (c.floatT || 0) + dt; c.pos.y = c.floatY + Math.sin(c.floatT * 1.3) * 0.25; }
      c.pivot.position.copy(c.pos);
      atmos(f);
    } else {
      c.pivot.position.copy(O);
      spaceFrame(c, f);
    }
    c.pivot.quaternion.setFromAxisAngle(axisZ, -f.ang);
    if (f.phase === 'splash') { c.pivot.rotation.set(Math.sin((c.floatT || 0) * 0.9) * 0.06, 0, Math.sin((c.floatT || 0) * 1.1) * 0.05); }
    c.vx = f.vt * 0.08; c.vy = f.vr; c.vz = 0;
    c.phase = f.phase === 'reentry' || f.phase === 'chute' ? f.phase : f.phase;
    // the crew access arm swings back at T-6
    if (S.pad && S.pad.arm) { const want = f.phase === 'count' && f.t < 4 ? 0 : 1.35; P.arm = (P.arm || 0) + clamp(want - (P.arm || 0), -0.4 * dt, 0.4 * dt); S.pad.arm.rotation.y = P.arm; }
  }

  // ---------- the island world on the way up: sky darkens, fog thins, the far plane opens up ----------
  function atmos(f) {
    const G = VG.Game, w = S.world, h = Math.max(0, f.alt);
    if (h < 400 && !S.saved0) return;
    if (!S.saved0) S.saved0 = { far: G.camera.far, near: G.camera.near, fog: w.scene.fog ? w.scene.fog.density : 0 };
    const k = 1 - Math.exp(-h / PL.SKY_H), dark = clamp((h - 500) / 30000, 0, 1);
    const far = Math.min(140000, Math.max(S.saved0.far, 2600 + h * 3.2));
    if (Math.abs(G.camera.far - far) > 50) { G.camera.far = far; G.camera.near = far > 12000 ? 1.5 : S.saved0.near; G.camera.updateProjectionMatrix(); }
    if (w.scene.fog && w.scene.fog.isFogExp2) w.scene.fog.density = Math.max(2e-6, S.saved0.fog * Math.pow(1 - clamp(h / 4000, 0, 1), 2) + 1.2 / far * (1 - k));
    w.scene.userData.vgNoFog = h > 3000 ? { sunDir: null } : null;
    const hs = S.hiSky, u = hs.material.uniforms;
    hs.visible = h > 400; u.uA.value = clamp((h - 400) / 9000, 0, 1); u.uDark.value = dark; u.uDip.value = Math.acos(PL.R / (PL.R + h));
    if (VG.Sky && VG.Sky.state) u.sunDir.value.copy(VG.Sky.state.sunDir);
    S.starsA.visible = h > 6000; S.starsA.material.uniforms.uA.value = clamp((h - 6000) / 20000, 0, 1);
    // the planet below the edge of the island world
    const e = S.earthA; e.visible = h > 1500;
    if (e.visible) { placePlanet(e, G.camera.position, Math.max(1, G.camera.position.y), 0.9 * far, 0); S.earthMat.uniforms.sunDir.value.copy(S.sunI); }
  }
  function restoreAtmos() {
    const G = VG.Game, w = S.world;
    if (!S.saved0 || !w) { S.saved0 = null; return; }
    G.camera.far = S.saved0.far; G.camera.near = S.saved0.near; G.camera.updateProjectionMatrix();
    if (w.scene.fog) w.scene.fog.density = S.saved0.fog;
    w.scene.userData.vgNoFog = null;
    S.hiSky.visible = false; S.starsA.visible = false; S.earthA.visible = false;
    S.saved0 = null;
  }
  // a planet drawn by angle: centre straight below at distance D (scene units), radius to scale
  function placePlanet(mesh, at, alt, D, theta) {
    const k = D / (PL.R + alt);
    mesh.position.set(at.x, at.y - (PL.R + alt) * k, at.z);
    mesh.scale.setScalar(PL.R * k);
    mesh.rotation.set(0, 0, theta);
    return k;
  }
  function localSun(f, out) { // the sky's sun (fixed in space) seen from the craft's place on the orbit
    const s = S.sunI, th = f.theta || 0, ct = Math.cos(th), st = Math.sin(th);
    return out.set(s.x * ct - s.y * st, s.x * st + s.y * ct, s.z).normalize();
  }

  // ---------- space: its own light scene ----------
  function buildSpace(gfx) {
    const sc = new THREE.Scene(); sc.name = 'isSpaceScene';
    sc.background = new THREE.Color(0, 0, 0);
    const sun = new THREE.DirectionalLight(0xfff4e6, 3.2); sc.add(sun, sun.target);
    const hemi = new THREE.HemisphereLight(0x0a0f18, 0x1c3550, 0.35); sc.add(hemi);
    const stars = starsMesh(gfx === 0 ? 1600 : 4200, 110000); sc.add(stars);
    const sunS = sunSprite(); sc.add(sunS);
    const earth = new THREE.Mesh(S.earthGeo, S.earthMat); earth.name = 'isSpaceEarth'; earth.frustumCulled = false; sc.add(earth);
    const atmo = new THREE.Mesh(S.earthGeo, atmoMat()); atmo.name = 'isSpaceAtmo'; atmo.frustumCulled = false; atmo.renderOrder = 3; sc.add(atmo);
    const stn = buildStation(); stn.visible = false; sc.add(stn);
    sc.userData.vgNoFog = { sunDir: new THREE.Vector3(0, 1, 0), sunCol: new THREE.Color(1, 0.97, 0.92), sunI: 3.2 };
    return { scene: sc, sun, hemi, stars, sunS, earth, atmo, stn };
  }
  function enterSpace(c, f) {
    const G = VG.Game, sp = S.space;
    S.inSpace = true; S.prevScene = G.scene;
    S.spaceAt = c.pos.clone();
    G.scene = sp.scene;
    sp.scene.add(c.pivot);
    for (const k of ['smoke', 'fire']) { S.parts[k].clear(); sp.scene.add(S.parts[k].pts); }
    for (const d of S.debris) d.obj.parent && d.obj.parent.remove(d.obj);
    S.debris.length = 0;
    restoreAtmos();
    G.camera.far = 160000; G.camera.near = 0.5; G.camera.updateProjectionMatrix();
    sp.scene.environment = S.world.scene.environment || null;
    if (c.map === 'up') { c.map = 'space'; }
  }
  function exitSpace(c, f) {
    const G = VG.Game, w = S.world;
    S.inSpace = false;
    if (S.prevScene) G.scene = S.prevScene;
    c = c || S.craft; f = f || S.flight;
    if (c) w.scene.add(c.pivot);
    for (const k of ['smoke', 'fire']) { S.parts[k].clear(); w.scene.add(S.parts[k].pts); }
    for (const d of S.debris) d.obj.parent && d.obj.parent.remove(d.obj);
    S.debris.length = 0;
    S.space.stn.visible = false;
    G.camera.far = S.farBase || 2600; G.camera.near = 0.25; G.camera.updateProjectionMatrix();
    // coming home: the capsule is put over the sea near the islands so it splashes down within reach
    if (c && f && c.map !== 'up') {
      S.tgt = S.tgt || splashTarget(I);
      elements(f);
      S.retMap = { s0: f.down, D: Math.max(0, predictDown(f)), tx: S.tgt.x, tz: S.tgt.z };
      c.map = 'down';
    }
  }
  const sunL = new THREE.Vector3(), camL = new THREE.Vector3();
  function spaceFrame(c, f) {
    const sp = S.space, G = VG.Game;
    localSun(f, sunL);
    sp.sun.position.copy(O).addScaledVector(sunL, 500); sp.sun.target.position.copy(O);
    sp.sunS.position.copy(O).addScaledVector(sunL, 100000);
    sp.scene.userData.vgNoFog.sunDir.copy(sunL);
    S.earthMat.uniforms.sunDir.value.copy(sunL);
    const k = placePlanet(sp.earth, O, f.alt, DP, f.theta);
    sp.atmo.position.copy(sp.earth.position); sp.atmo.scale.setScalar((PL.R + 60e3) * k); sp.atmo.rotation.set(0, 0, 0);
    const au = sp.atmo.material.uniforms; au.center.value.copy(sp.earth.position); au.Rp.value = PL.R * k; au.Ra.value = (PL.R + 60e3) * k; au.sunDir.value.copy(sunL);
    sp.stars.position.copy(G.camera.position);
    // station: relative position in the craft's local frame (x east, y up); far away it is drawn closer and smaller
    const stn = sp.stn;
    if (S.st) {
      const s = stationPos(S.st, sp0), r = Math.hypot(f.x, f.y), ux = f.x / r, uy = f.y / r;
      const px = s.x - f.x, py = s.y - f.y, lx = px * uy - py * ux, ly = px * ux + py * uy, d = Math.hypot(lx, ly);
      const sc = d > 9000 ? 9000 / d : 1;
      stn.visible = d < 400e3;
      stn.position.set(O.x + lx * sc, O.y + ly * sc, O.z + 0);
      stn.scale.setScalar(sc);
      if (f.docked) { // port on the capsule's nose
        const nose = new THREE.Vector3(Math.sin(f.ang), Math.cos(f.ang), 0);
        stn.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), nose.clone().negate());
        tmpV.copy(stn.userData.port).applyQuaternion(stn.quaternion);
        stn.position.copy(O).addScaledVector(nose, 57.2 - c.yOff).sub(tmpV); stn.scale.setScalar(1);
      } else stn.quaternion.setFromAxisAngle(Yv, 0.4);
      stn.userData.lights.visible = (performance.now() % 1400) < 160;
      S.stnD = d;
    }
  }

  // ---------- staging: parts fall away (debris tumbles and falls in the island world, drifts back in space) ----------
  function sep(kind) {
    const c = S.craft, f = S.flight, P = c.P, list = [];
    if (kind === 'boosters') for (const b of P.boosters) list.push([b, 7]);
    else if (kind === 'stage1') list.push([P.core, 2]);
    else if (kind === 'fairing') { list.push([P.fl, 9], [P.fr, 9]); if (f.les || P.les.visible) list.push([P.les, 3]); }
    else if (kind === 'capsule' || kind === 'abort') { list.push([P.up, 1.5]); if (P.fl.visible) list.push([P.fl, 9], [P.fr, 9]); if (P.les.visible) list.push([P.les, 3]); for (const b of P.boosters) if (b.visible) list.push([b, 6]); if (P.core.visible) list.push([P.core, 2]); }
    c.pivot.updateMatrixWorld(true);
    const scene = S.inSpace ? S.space.scene : S.world.scene;
    const ang = f.ang, ax = Math.sin(ang), ay = Math.cos(ang);
    for (const [o, kick] of list) {
      const m = o.clone(); // the original stays (hidden) in the rocket; the copy is the falling part
      o.updateMatrixWorld(true); m.matrixAutoUpdate = true;
      o.matrixWorld.decompose(m.position, m.quaternion, m.scale);
      m.traverse(q => { if (q.name === 'isSpaceFlame') q.visible = false; });
      scene.add(m);
      m.getWorldPosition(tmpV);
      let ox = tmpV.x - c.pivot.position.x, oz = tmpV.z - c.pivot.position.z; const ol = Math.hypot(ox, oz) || 1; ox /= ol; oz /= ol;
      if (o === P.fl) { ox = -ay; oz = 0.3; } else if (o === P.fr) { ox = ay; oz = -0.3; }
      const v = S.inSpace ? { x: ox * kick, y: 0, z: oz * kick } : { x: c.vx + ox * kick, y: f.vr + 0, z: oz * kick };
      if (o === P.up || o === P.core) { v.x -= ax * 4; v.y -= ay * 4; }
      if (o === P.les) { v.x += ax * 30; v.y += ay * 30; }
      S.debris.push({ obj: m, v, w: { x: rnd(-0.4, 0.4), y: rnd(-0.2, 0.2), z: rnd(-0.6, 0.6) * (o === P.fl || o === P.fr ? 2 : 1) }, t: 0, space: S.inSpace, les: o === P.les });
      if (S.parts && !S.inSpace) for (let i = 0; i < 10; i++) S.parts.smoke.emit(tmpV.x + rnd(-2, 2), tmpV.y + rnd(-3, 3), tmpV.z + rnd(-2, 2), rnd(-6, 6), rnd(-6, 6), rnd(-6, 6), rnd(1.5, 3), 3, 10, 0.92, 0.92, 0.9, 0.5, 0.8, 0);
      else if (S.parts) for (let i = 0; i < 6; i++) S.parts.fire.emit(tmpV.x + rnd(-1, 1), tmpV.y + rnd(-1, 1), tmpV.z + rnd(-1, 1), rnd(-8, 8), rnd(-8, 8), rnd(-8, 8), rnd(0.15, 0.3), 1, 3, 1, 0.8, 0.5, 0.6, 0.5, 0); // pyro flash
    }
    if (VG.FX) VG.FX.shake = Math.max(VG.FX.shake || 0, 0.5);
    beep(180, 0.3, 0.2);
  }
  function stepDebris(dt) {
    const f = S.flight;
    // craft acceleration along its axis (space: the parts fall behind it)
    const acc = f && f.F > 0 ? f.F / mass(f) : 0, ax = f ? Math.sin(f.ang) : 0, ay = f ? Math.cos(f.ang) : 1;
    for (let i = S.debris.length - 1; i >= 0; i--) {
      const d = S.debris[i], o = d.obj; d.t += dt;
      if (d.space) { d.v.x -= ax * acc * dt; d.v.y -= ay * acc * dt; }
      else { d.v.y -= 9.81 * dt; const e = Math.exp(-0.05 * dt); d.v.x *= e; d.v.z *= e; if (d.les && d.t < 2.5) { d.v.y += 25 * dt; if (S.parts) S.parts.fire.emit(o.position.x, o.position.y + 60, o.position.z, 0, -20, 0, 0.3, 2, 5, 1, 0.7, 0.3, 0.9, 1, 0); } }
      o.position.x += d.v.x * dt; o.position.y += d.v.y * dt; o.position.z += d.v.z * dt;
      o.rotation.x += d.w.x * dt; o.rotation.y += d.w.y * dt; o.rotation.z += d.w.z * dt;
      const gone = d.t > (d.space ? 25 : 45) || (!d.space && o.position.y < I.groundAt(o.position.x, o.position.z, o.position.y) - 2);
      if (!d.space && !gone && d.t > 1 && o.position.y < 1) { if (VG.IslandPhys && VG.IslandPhys.splash && Math.hypot(o.position.x - VG.Game.camera.position.x, o.position.z - VG.Game.camera.position.z) < 3000) VG.IslandPhys.splash(o.position.x, 0, o.position.z, 5); d.t = 999; }
      if (gone || d.t >= 999) { if (o.parent) o.parent.remove(o); S.debris.splice(i, 1); }
    }
  }

  // ---------- flames, smoke column, pad cloud, shake, re-entry plasma, parachutes ----------
  const nz = new THREE.Vector3();
  function effects(c, f, dt) {
    const P = c.P, G = VG.Game, m = mats(), parts = S.parts, gfx = gfxNow(), Q = [0.45, 0.75, 1, 1.2][gfx];
    const lit = f.phase === 'ignite' || ((f.phase === 'climb' || f.phase === 'orbit') && f.thr > 0 && (f.F || 0) > 0);
    const e = engines(f, {}), k = f.phase === 'ignite' ? Math.min(1, f.t / 1.2) : f.thr, vac = clamp(f.alt / 40000, 0, 1);
    m.flame.uniforms.uT.value += dt; m.flame.uniforms.uVac.value = vac; m.plasma.uniforms.uT.value += dt;
    const fl = (o, on, sx, sy) => { o.visible = on; if (on) o.scale.set(sx * (0.92 + 0.08 * Math.random()), sy * (0.9 + 0.1 * Math.random()), sx * (0.92 + 0.08 * Math.random())); };
    const ign = f.phase === 'ignite';
    for (const b of P.boosters) fl(b.userData.flame, lit && (ign || e.b > 0), (1 + vac * 1.6), k * (1 + vac * 1.2));
    fl(P.coreFlame, lit && (ign || e.c > 0), 1 + vac * 1.8, k * (1 + vac * 1.3));
    fl(P.upFlame, lit && e.u > 0, 1 + vac * 1.5, k * (1 + vac));
    // particles (island world only: there is no air to hold smoke up high)
    if (parts && !S.inSpace) {
      const bx = c.pos.x, by = c.pos.y - c.yOff, bz = c.pos.z, ax = Math.sin(f.ang), ay = Math.cos(f.ang);
      const pad = S.pad, near = f.alt - pad.base < 200;
      if (lit && near) { // the deflector throws a white-grey cloud north and south, steam rolls out over the pad
        const kk = ign ? k : clamp(1 - (f.alt - pad.base) / 200, 0, 1);
        emitN(110 * kk * Q, dt, () => { const sgn = Math.random() < 0.5 ? -1 : 1, sp = rnd(22, 48); parts.smoke.emit(pad.x + rnd(-3, 3), pad.y + rnd(0.5, 3), pad.z + sgn * rnd(4, 8), rnd(-9, 9), rnd(1, 9), sgn * sp, rnd(9, 16), 7, rnd(30, 52), 0.9, 0.89, 0.86, 0.78, 0.35, 1.2); });
        emitN(30 * kk * Q, dt, () => { const a = Math.random() * 6.283, sp = rnd(8, 20); parts.smoke.emit(pad.x + Math.cos(a) * 9, pad.y + 1, pad.z + Math.sin(a) * 9, Math.cos(a) * sp, rnd(2, 6), Math.sin(a) * sp, rnd(10, 18), 9, rnd(30, 45), 0.97, 0.97, 0.97, 0.65, 0.25, 0.8); });
      }
      if (lit && f.alt < 16000) { // the column: puffs left where the rocket was; they hang, widen and drift
        const n = f.alt < 3000 ? 70 : 40, hot = f.stage < 2 ? 1 : 0.4;
        emitN(n * Q, dt, () => {
          const t = Math.random(), back = t * Math.min(60, (f.speed || 0) * dt * 1.2);
          parts.smoke.emit(bx - ax * (8 + back) + rnd(-2, 2), by - ay * (8 + back) + rnd(-2, 2), bz + rnd(-2, 2), rnd(-1.5, 1.5) + 1.5, rnd(-2, 1), rnd(-1.5, 1.5), rnd(22, 36) * (gfx ? 1 : 0.6), 6 * hot + 3, rnd(26, 44) + f.alt * 0.002, 0.93, 0.9, 0.86, 0.62 * hot, 0.02, 0);
        });
        emitN(110 * Q, dt, () => parts.fire.emit(bx - ax * 2 + rnd(-2.5, 2.5), by - ay * 2, bz + rnd(-2.5, 2.5), -ax * rnd(40, 80), -ay * rnd(40, 80), rnd(-4, 4), rnd(0.25, 0.5), 5, 14, 1, 0.78, 0.4, 0.9, 1.2, 0));
      }
      // shake on the ground and in the first minute
      const cam = G.camera.position, dist = Math.hypot(cam.x - pad.x, cam.y - pad.y, cam.z - pad.z);
      if (lit && VG.FX) VG.FX.shake = Math.max(VG.FX.shake || 0, (ign ? 0.9 * k : 0.7) * Math.max(0, 1 - (f.alt - pad.base) / 4000) + (f.q > 20000 ? 0.25 : 0) + (dist < 600 ? 0.3 * (1 - dist / 600) : 0));
    }
    // re-entry: plasma sheath and a burning trail
    const heat = f.heat || 0;
    P.plasma.visible = heat > 0.04 && f.stage === 3;
    m.plasma.uniforms.uI.value = clamp(heat * 0.7, 0, 0.9);
    if (P.plasma.visible && parts) {
      const ax = Math.sin(f.ang), ay = Math.cos(f.ang), base = S.inSpace ? O : c.pos;
      emitN(45 * heat * Q, dt, () => parts.fire.emit(base.x - ax * 1.5 + rnd(-1.2, 1.2), base.y - ay * 1.5 + rnd(-1.2, 1.2), base.z + rnd(-1.2, 1.2), ax * rnd(50, 90) + rnd(-4, 4), ay * rnd(50, 90) + rnd(-4, 4), rnd(-4, 4), rnd(0.3, 0.6), 1.5, 5, 1, 0.42, 0.3, 0.35, 0.4, 0));
      if (VG.FX) VG.FX.shake = Math.max(VG.FX.shake || 0, heat * 0.4);
    }
    P.drogue.visible = f.chute === 1 && f.phase !== 'splash';
    P.mains.visible = f.chute === 2 && f.phase !== 'splash';
    if (P.mains.visible) { P.mainsT = Math.min(1, (P.mainsT || 0) + dt * 0.6); const s = 0.3 + 0.7 * P.mainsT; P.mains.scale.set(s, 1, s); }
  }
  function splashFx(c) {
    c.floatY = -1.8; c.floatT = 0;
    const p = S.parts; if (!p) return;
    for (let i = 0; i < 30; i++) { const a = Math.random() * 6.283, sp = rnd(4, 12); p.smoke.emit(c.pos.x + Math.cos(a) * 2.2, 0.4, c.pos.z + Math.sin(a) * 2.2, Math.cos(a) * sp, rnd(4, 10), Math.sin(a) * sp, rnd(0.8, 1.6), 1.5, 4, 0.95, 0.97, 1, 0.7, 1.2, -9); }
  }
  function crashCraft(c, f) {
    const G = VG.Game;
    f.phase = 'crash'; c.phase = 'crash'; c.health = 0;
    const x = c.pos.x, y = Math.max(c.pos.y - c.yOff, 0.5), z = c.pos.z;
    if (VG.IslandPhys && VG.IslandPhys.explode) VG.IslandPhys.explode(x, y + 2, z, { radius: 24, power: 30, dmg: 300, fire: 3 });
    else if (VG.FX && VG.FX.explosion) VG.FX.explosion(x, y, z);
    if (VG.FX) VG.FX.shake = Math.max(VG.FX.shake || 0, 1.5);
    banner('VEHICLE LOST · যান হারিয়েছে', 'AERD WILL BUILD ANOTHER');
    c.pivot.visible = false;
    const p = c.driver;
    if (p && G.driving === c) { leave(true); if (p.alive) G.damage(p, 400, null, { id: 'rocket', name: 'Rocket crash' }, false, { x: 0, y: -1, z: 0 }, 0); }
  }

  // ---------- camera: orbits the craft (mouse / drag), swings to a side view in the air, free in space ----------
  const camT = new THREE.Vector3();
  function camera(c, f, dt, inp, wheel) {
    const G = VG.Game, p = G.player, cam = G.camera, C = S.cam;
    const moved = Math.abs(p.lookDX || 0) > 0.5 || Math.abs(p.lookDY || 0) > 0.5;
    p.lookDX = p.lookDY = 0;
    C.lookT = moved ? 0 : C.lookT + dt;
    if (wheel) C.dist = clamp(C.dist * Math.pow(1.12, wheel > 0 ? 1 : -1), 22, 600);
    const want = f.stage === 3 ? 34 : f.phase === 'count' || f.phase === 'ignite' ? 105 : 125;
    if (C.lookT > 2.5) C.dist += (want - C.dist) * Math.min(1, dt * 0.8);
    if (!S.inSpace && C.lookT > 2.5) { // drift toward a side view, the rocket climbing to the right
      const wy = f.phase === 'splash' ? p.yaw : 0.25, wp = f.phase === 'count' || f.phase === 'ignite' ? 0.16 : f.phase === 'splash' ? -0.25 : 0.05;
      p.yaw += Math.atan2(Math.sin(wy - p.yaw), Math.cos(wy - p.yaw)) * Math.min(1, dt * 0.7);
      p.pitch += (wp - p.pitch) * Math.min(1, dt * 0.7);
    }
    p.pitch = clamp(p.pitch, -1.45, 1.45);
    const up = f.stage === 3 ? 1.5 : f.phase === 'count' || f.phase === 'ignite' ? 26 : 30, ax = Math.sin(f.ang), ay = Math.cos(f.ang);
    const base = S.inSpace ? O : c.pivot.position;
    camT.set(base.x + ax * up, base.y + ay * up, base.z);
    const cx = -Math.sin(p.yaw) * Math.cos(p.pitch), cy = Math.sin(p.pitch), cz = -Math.cos(p.yaw) * Math.cos(p.pitch);
    cam.position.set(camT.x - cx * C.dist, camT.y - cy * C.dist, camT.z - cz * C.dist);
    if (!S.inSpace) cam.position.y = Math.max(cam.position.y, I.groundAt(cam.position.x, cam.position.z, cam.position.y) + 2, 1.5);
    const sh = (VG.FX && VG.FX.shake) || 0;
    if (sh > 0.01) { cam.position.x += (Math.random() - 0.5) * sh * 0.8; cam.position.y += (Math.random() - 0.5) * sh * 0.8; cam.position.z += (Math.random() - 0.5) * sh * 0.8; }
    cam.up.set(0, 1, 0);
    cam.lookAt(camT);
    const fov = VG.vfov ? VG.vfov(G.settings.fov) : 70;
    if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix(); }
  }

  // ---------- HUD: flight panel (left), orbit map, big countdown ----------
  function showHud(on) {
    if (!S.hud && on) {
      const d = document.createElement('div'); d.id = 'spaceHud';
      d.style.cssText = 'position:fixed;left:14px;bottom:120px;z-index:30;pointer-events:none;font:600 12px/1.35 ui-monospace,Menlo,Consolas,monospace;color:#d8f5e6;'
        + 'background:linear-gradient(180deg,rgba(6,18,16,.78),rgba(4,10,14,.72));border:1px solid rgba(120,220,170,.35);border-radius:10px;padding:10px 12px;min-width:210px;text-shadow:0 1px 2px #000;box-shadow:0 4px 18px rgba(0,0,0,.35)';
      const cd = document.createElement('div'); cd.id = 'spaceCount';
      cd.style.cssText = 'position:fixed;left:50%;top:26%;transform:translateX(-50%);z-index:30;pointer-events:none;font:800 96px/1 system-ui,sans-serif;color:#fff;text-shadow:0 0 24px rgba(255,170,60,.8),0 2px 6px #000;opacity:0;transition:opacity .25s';
      const map = document.createElement('canvas'); map.width = 160; map.height = 160; map.style.cssText = 'display:block;margin-top:8px;width:160px;height:160px';
      const txt = document.createElement('div');
      d.appendChild(txt); d.appendChild(map);
      document.body.appendChild(d); document.body.appendChild(cd);
      S.hud = { d, cd, map, txt, ctx: map.getContext('2d') };
    }
    if (S.hud) { S.hud.d.style.display = on ? '' : 'none'; if (!on) S.hud.cd.style.opacity = '0'; }
  }
  const km = (m) => (Math.abs(m) >= 1e6 ? '∞' : (m / 1000).toFixed(m < 100000 && m > -100000 ? 1 : 0));
  function barH(label, frac, col) { const w = Math.round(clamp(frac, 0, 1) * 100); return `<div style="display:flex;align-items:center;gap:6px;margin:2px 0"><span style="width:44px;opacity:.8">${label}</span><span style="flex:1;height:7px;background:rgba(255,255,255,.12);border-radius:4px;overflow:hidden"><i style="display:block;height:100%;width:${w}%;background:${col}"></i></span><span style="width:30px;text-align:right">${w}%</span></div>`; }
  function hud(f) {
    const H = S.hud; if (!H) return;
    elements(f);
    const cnt = f.phase === 'count' ? Math.max(0, Math.ceil(STG.COUNT - f.t)) : -1;
    if (cnt !== S.lastCnt) {
      S.lastCnt = cnt;
      H.cd.textContent = cnt > 0 ? 'T-' + cnt : f.phase === 'ignite' ? 'IGNITION' : '';
      H.cd.style.opacity = cnt > 0 || f.phase === 'ignite' ? '1' : '0';
      if (cnt > 0) { beep(cnt <= 3 ? 1100 : 880, 0.12, 0.12); if (cnt === 5) say('পাঁচ... চার... তিন... দুই... এক...', 'Five, four, three, two, one...'); }
    }
    if (f.phase === 'ignite') H.cd.textContent = f.t > 2 ? 'LIFTOFF' : 'IGNITION';
    else if (cnt < 0 && H.cd.style.opacity !== '0') H.cd.style.opacity = '0';
    const met = f.phase === 'count' ? 'T-' + Math.ceil(STG.COUNT - f.t) : 'T+' + String(Math.floor(f.met / 60)).padStart(2, '0') + ':' + String(Math.floor(f.met % 60)).padStart(2, '0');
    const modeName = { ascent: 'ASCENT', coast: 'COAST', circ: 'CIRCULARISE', deorbit: 'DEORBIT', entry: 'RE-ENTRY', rdv: 'RENDEZVOUS', idle: 'MANUAL' }[f.mode] || f.mode;
    const ap = (f.auto && f.mode !== 'idle') || f.mode === 'rdv' || f.mode === 'deorbit' || f.mode === 'entry' ? '<b style="color:#7dffb4">AUTO · ' + modeName + '</b>' : '<b style="color:#ffd27d">' + (f.hold ? 'HOLD ' + f.hold.toUpperCase() : 'MANUAL') + '</b>';
    const stg = ['BOOSTERS + CORE', 'CORE STAGE', 'UPPER STAGE', 'SHAPLA CAPSULE'][f.stage];
    let s = `<div style="display:flex;justify-content:space-between;color:#9fe9c4"><b>AERD PADMA-1</b><span>${met}</span></div>`;
    s += `<div style="font-size:26px;font-weight:800;color:#fff;margin:2px 0">${km(f.alt)}<small style="font-size:12px;opacity:.7"> KM</small> <span style="font-size:18px">${Math.round(f.speed)}<small style="font-size:12px;opacity:.7"> M/S</small></span></div>`;
    s += `<div>MACH ${f.mach.toFixed(1)} · V/S ${f.vr >= 0 ? '▲' : '▼'}${Math.abs(f.vr).toFixed(0)} · Q ${(f.q / 1000).toFixed(1)} kPa</div>`;
    s += `<div>APO <b>${f.apo === Infinity ? 'ESCAPE' : km(f.apo)}</b> · PERI <b>${f.peri < -PL.R * 0.9 ? '—' : km(f.peri)}</b> KM</div>`;
    s += `<div style="margin:3px 0">${stg} · THR ${Math.round(f.thr * 100)}%${f.heat > 0.05 ? ' · <b style="color:#ff8a5a">HEAT ' + Math.round(f.heat * 100) + '%</b>' : ''}</div>`;
    if (f.stage < 1) s += barH('BOOST', f.bp / (STG.booster.prop * STG.booster.n), '#ffb347');
    if (f.stage < 2) s += barH('CORE', f.cp / STG.core.prop, '#7dd3ff');
    if (f.stage < 3) s += barH('UPPER', f.up / STG.upper.prop, '#9dffb0');
    s += `<div style="margin-top:3px">${ap} · WARP x${SP.warp}${f.docked ? ' · <b style="color:#7dffb4">DOCKED</b>' : S.st && S.stnD !== undefined ? ' · STN ' + (S.stnD < 2000 ? Math.round(S.stnD) + ' M' : (S.stnD / 1000).toFixed(1) + ' KM') : ''}</div>`;
    s += `<div style="opacity:.65">BEST ${km(Math.max(S.saved.best, f.maxAlt))} KM · ORBITS ${S.saved.orbits}</div>`;
    H.txt.innerHTML = s;
    I.panel.speed = ''; I.panel.bar = -1;
    // orbit map: planet, atmosphere, the orbit (conic from the elements), the craft and the station
    const x = H.ctx, W = 160, ctr = W / 2, rp = 34;
    const scl = rp / PL.R * (f.apo > 400e3 && f.apo < Infinity ? Math.min(1, (PL.R + 400e3) / (PL.R + f.apo)) : 1);
    x.clearRect(0, 0, W, W);
    x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.arc(ctr, ctr, 78, 0, 6.3); x.fill();
    x.fillStyle = '#123a5c'; x.beginPath(); x.arc(ctr, ctr, PL.R * scl, 0, 6.3); x.fill();
    x.strokeStyle = 'rgba(110,170,255,.5)'; x.lineWidth = 2; x.beginPath(); x.arc(ctr, ctr, (PL.R + 70e3) * scl, 0, 6.3); x.stroke();
    const th = f.theta || 0, rot = (px, py) => [ctr + (px * Math.cos(-th) - py * Math.sin(-th)) * scl, ctr - (px * Math.sin(-th) + py * Math.cos(-th)) * scl];
    if (f.phase !== 'count' && f.phase !== 'pad' && f.ecc < 1 && f.sma) {
      const v2 = f.vx * f.vx + f.vy * f.vy, rv = f.x * f.vx + f.y * f.vy, r = f.r, k1 = (v2 - PL.MU / r) / PL.MU, k2 = rv / PL.MU;
      const ex = k1 * f.x - k2 * f.vx, ey = k1 * f.y - k2 * f.vy, w = Math.atan2(ey, ex), e = f.ecc, p = f.sma * (1 - e * e), sgn = f.x * f.vy - f.y * f.vx > 0 ? 1 : -1;
      x.strokeStyle = '#7dffb4'; x.lineWidth = 1.5; x.beginPath();
      for (let i = 0; i <= 96; i++) { const nu = i / 96 * 6.2832, rr = p / (1 + e * Math.cos(nu)), a = w + sgn * nu; const q = rot(rr * Math.cos(a), rr * Math.sin(a)); if (i) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }
      x.stroke();
    }
    if (S.st) { const s2 = stationPos(S.st, {}), q = rot(s2.x, s2.y); x.fillStyle = '#ffd27d'; x.fillRect(q[0] - 2.5, q[1] - 2.5, 5, 5); }
    const q = rot(f.x, f.y); x.fillStyle = '#fff'; x.beginPath(); x.arc(q[0], q[1], 3.2, 0, 6.3); x.fill();
  }

  // ---------- sound: rumble + roar + crackle, thinning with the air; re-entry roar ----------
  let noiseBuf = null;
  function noise(ctx) {
    if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); let b = 0;
    for (let i = 0; i < d.length; i++) { b = b * 0.55 + (Math.random() * 2 - 1) * 0.45; d[i] = b; }
    return noiseBuf;
  }
  function startSound() {
    stopSound();
    const A = VG.Audio, ctx = A && A.ctx && A.ctx();
    if (!ctx || !A.bus) return;
    try {
      const out = ctx.createGain(); out.gain.value = 0; out.connect(A.bus());
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300; lp.connect(out);
      const nz = ctx.createBufferSource(); nz.buffer = noise(ctx); nz.loop = true; const ng = ctx.createGain(); ng.gain.value = 1; nz.connect(ng); ng.connect(lp);
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 34; const og = ctx.createGain(); og.gain.value = 0.5; o.connect(og); og.connect(lp);
      const hp = ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 2400; hp.Q.value = 0.6;
      const nz2 = ctx.createBufferSource(); nz2.buffer = noise(ctx); nz2.loop = true; nz2.playbackRate.value = 0.7; const cg = ctx.createGain(); cg.gain.value = 0; nz2.connect(hp); hp.connect(cg); cg.connect(out);
      nz.start(); o.start(); nz2.start();
      S.snd = { ctx, out, lp, og, cg, nz, nz2, o };
    } catch (_) { S.snd = null; }
  }
  function soundTick(f) {
    const s = S.snd; if (!s) return;
    const t = s.ctx.currentTime, set = (p, v, tc) => p.setTargetAtTime(v, t, tc || 0.1);
    const lit = f.phase === 'ignite' || ((f.F || 0) > 0 && f.thr > 0), air = clamp((f.rho || 0) / PL.RHO0 * 4, 0, 1), heat = f.heat || 0;
    const roar = lit ? (f.phase === 'ignite' ? Math.min(1, f.t / 1.5) : f.thr) * (0.25 + 0.75 * air) * (f.stage < 2 ? 1 : 0.5) : 0;
    set(s.lp.frequency, 180 + 700 * roar + 900 * heat);
    set(s.cg.gain, lit ? (0.25 + 0.6 * Math.random()) * air * roar : heat * 0.3, 0.03);
    set(s.out.gain, Math.min(0.5, roar * 0.42 + heat * 0.25 + (f.chute ? 0.04 : 0)), 0.2);
  }
  function stopSound() {
    const s = S.snd; if (!s) return; S.snd = null;
    try { s.out.gain.setTargetAtTime(0, s.ctx.currentTime, 0.08); setTimeout(() => { for (const o of [s.nz, s.nz2, s.o]) o.stop(); s.out.disconnect(); }, 400); } catch (_) { /* closed */ }
  }

  // ---------- islands hook ----------
  SP.state = () => {
    const f = S.flight, c = S.craft;
    return { flight: f ? { phase: f.phase, alt: f.alt, speed: f.speed, apo: f.apo, peri: f.peri, stage: f.stage, mode: f.mode, met: f.met, heat: f.heat, chute: f.chute, docked: f.docked, theta: f.theta } : null,
      inSpace: S.inSpace, craft: c ? { x: c.pos.x, y: c.pos.y, z: c.pos.z, phase: c.phase } : null, pad: S.pad ? { x: S.pad.x, y: S.pad.y, z: S.pad.z, base: S.pad.base } : null,
      station: S.stnD, debris: S.debris.length, saved: S.saved, warp: SP.warp };
  };
  I.hooks.push({
    name: 'space',
    start(w) {
      if (!I.LAUNCH) return;
      S.world = w; S.saved = loadSave(); S.debris = []; S.flight = SP.flight = null; S.st = null; S.inSpace = false; S.saved0 = null; S.retMap = null; S.tgt = null;
      const gfx = gfxNow();
      M = null; mats();
      S.pad = buildPad(w.scene);
      S.parts = { smoke: pool([700, 1400, 2000, 2600][gfx], false), fire: pool([220, 400, 500, 600][gfx], true) };
      w.scene.add(S.parts.smoke.pts, S.parts.fire.pts);
      // planet (shared geometry), the high sky and stars for the island world on the way up
      const isl = (I.ISLANDS || []).map(q => [(q.x - S.pad.x) / PL.R, -(q.z - S.pad.z) / PL.R, q.R * 1.05 / PL.R]);
      S.earthGeo = new THREE.SphereGeometry(1, gfx === 0 ? 64 : 128, gfx === 0 ? 32 : 64);
      S.earthMat = earthMat(gfx, isl);
      const ma = S.earthMat.clone(); ma.depthTest = false; ma.depthWrite = false; ma.uniforms = S.earthMat.uniforms; ma.userData.noFX = true;
      S.earthA = new THREE.Mesh(S.earthGeo, ma); S.earthA.name = 'isSpaceEarthLow'; S.earthA.renderOrder = -997; S.earthA.frustumCulled = false; S.earthA.visible = false; w.scene.add(S.earthA);
      S.hiSky = hiSkyMesh(); S.hiSky.visible = false; w.scene.add(S.hiSky);
      S.starsA = starsMesh(gfx === 0 ? 900 : 2200, 400); S.starsA.renderOrder = -998; S.starsA.visible = false;
      S.starsA.onBeforeRender = function (r, sc, cam) { this.position.setFromMatrixPosition(cam.matrixWorld); this.updateMatrixWorld(); };
      w.scene.add(S.starsA);
      S.space = buildSpace(gfx);
      S.sunI = (VG.Sky && VG.Sky.state && VG.Sky.state.sunDir ? VG.Sky.state.sunDir.clone() : new THREE.Vector3(0.4, 0.8, 0.3)).normalize();
      S.farBase = w.G && w.G.camera ? w.G.camera.far : 2600;
      newCraft();
      const pad = S.pad;
      S.removeUse = I.use({ r: 10, h: 4, label: 'Board AERD Padma-1 to orbit · পদ্মা-১ রকেটে মহাকাশে', at: () => [pad.x + 7, pad.y + 1, pad.z + pad.tz],
        ok: () => !!S.craft && !S.flight && S.craft.phase === 'pad', fn: (p) => board(p) });
    },
    stop() {
      const G = VG.Game;
      if (G && S.craft && G.driving === S.craft) leave(true);
      if (S.inSpace) exitSpace();
      restoreAtmos();
      if (S.removeUse) S.removeUse();
      for (const d of S.debris) if (d.obj.parent) d.obj.parent.remove(d.obj);
      S.debris = [];
      dropCraft(S.craft);
      if (S.pad) { for (const c of S.pad.cols) VG.Phys.remove(c); if (S.pad.group.parent) S.pad.group.parent.remove(S.pad.group); }
      if (S.parts) { S.parts.smoke.dispose(); S.parts.fire.dispose(); S.parts = null; }
      if (S.space) S.space.scene.traverse(o => { if (o.geometry && o.geometry !== S.earthGeo) o.geometry.dispose(); });
      if (S.earthGeo) S.earthGeo.dispose();
      for (const k in GEO) { if (GEO[k] && GEO[k].dispose) GEO[k].dispose(); delete GEO[k]; }
      if (M) { for (const k in M) M[k].dispose(); M = null; }
      stopSound(); showHud(false);
      S.flight = SP.flight = null; S.st = null; S.space = null; S.pad = null; S.world = null;
    },
    tick(dt, real, G) {
      if (!S.world || !S.pad) return;
      const c = S.craft, f = S.flight;
      if (c && f && G.driving !== c) { // flying without a pilot (left the capsule, died): the model still runs
        if (f.phase !== 'splash' && f.phase !== 'crash' && f.phase !== 'landed') { f.warp = 1; step(f, {}, dt, S.st); events(f); if (S.craft === c && f.phase !== 'crash') { place(c, f, dt); effects(c, f, dt); } }
        c.idleT += dt;
        const far = Math.hypot(G.player.pos.x - c.pos.x, G.player.pos.z - c.pos.z);
        if (f.phase === 'crash' || (c.idleT > 90 && far > 150) || c.idleT > 600) { dropCraft(c); S.flight = SP.flight = null; S.st = null; S.retMap = null; S.respawnT = 20; }
      }
      if (!S.craft && S.respawnT !== undefined && (S.respawnT -= dt) <= 0) { S.respawnT = undefined; newCraft(); }
      if (S.craft && !S.flight) { S.craft.pivot.visible = Math.hypot(G.camera.position.x - S.pad.x, G.camera.position.z - S.pad.z) < 3000; }
      if (S.debris.length) stepDebris(dt);
      S.pad.beacon.visible = (performance.now() % 1500) < 200 || !!(f && f.phase === 'count');
      if (S.parts) { const sc = (G.renderer ? G.renderer.domElement.height : 720) / (2 * Math.tan(G.camera.fov * Math.PI / 360)); S.parts.smoke.update(dt, sc); S.parts.fire.update(dt, sc); }
      if (S.earthMat) S.earthMat.uniforms.uT.value += dt * (SP.warp || 1);
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
