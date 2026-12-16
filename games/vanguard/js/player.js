// The local player: FPS movement (walk / sprint / crouch / slide / jump / ladders), camera feel
// (head-bob, sway, recoil, FOV) and weapon handling (ADS, fire, reload, switch, scope breathing).
(function () {
  const VG = window.VG = window.VG || {};
  const P = VG.Phys, A = VG.Audio;
  const D2R = Math.PI / 180;
  const HIP = new THREE.Vector3(0.17, -0.2, -0.5);
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  const bPos = new THREE.Vector3(), bVel = new THREE.Vector3(), bUp = new THREE.Vector3();
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t * t * (3 - 2 * t);

  // CoD-style FOV setting is horizontal on a 4:3 frame; three.js wants vertical
  VG.vfov = (h) => 2 * Math.atan(Math.tan(h * D2R / 2) * 0.75) / D2R;

  // ---------- pure movement helpers (also used by node tests) ----------
  const Move = VG.Move = {
    TAC_DUR: 3,        // tactical sprint lasts this long
    TAC_CD: 4,         // and needs this long to recharge after a full run
    TAC_MUL: 1.25,     // speed on top of the normal sprint
    TAP: 0.35,         // double-tap window for the sprint key
    VAULT_H: 1.3,      // vault over obstacles up to this high...
    VAULT_THICK: 2.0,  // ...and this deep (barriers, crates, a car across its width)
    MANTLE_H: 2.7,     // climb onto tops up to this high (cars, containers, low roofs)
    tacNew() { return { on: false, t: 0, cd: 0 }; },
    tacTryStart(s) { if (s.on || s.cd > 0) return false; s.on = true; s.t = Move.TAC_DUR; return true; },
    tacEnd(s) {
      if (!s.on) return;
      const used = 1 - Math.max(0, s.t) / Move.TAC_DUR;
      s.on = false; s.t = 0; s.cd = Move.TAC_CD * Math.max(0.35, used); // a short burst still costs a little
    },
    // advance one frame; sprinting = the normal sprint is still on (fire, ADS, stopping or releasing it ends the tac sprint)
    tacStep(s, dt, sprinting) {
      if (s.on) { s.t -= dt; if (!sprinting || s.t <= 0) Move.tacEnd(s); }
      else if (s.cd > 0) s.cd = Math.max(0, s.cd - dt);
    },
    // Key binding migration. defs: action -> default key (in menu order). stored: what an older build saved (or null).
    // opts.moved: action -> its OLD default key, for defaults that changed; opts.marker: actions that are new in this
    // build (a save without them predates it); opts.fallback: action -> spare keys if its default is taken.
    // Stored keys win; a new default that collides falls back to a spare key or stays unbound (null). No key twice.
    migrateBinds(defs, stored, opts) {
      opts = opts || {};
      const moved = opts.moved || {}, fb = opts.fallback || {}, marker = opts.marker || [];
      const st = stored && typeof stored === 'object' && !Array.isArray(stored) ? stored : {};
      const old = Object.keys(st).length > 0 && marker.length > 0 && marker.every(a => !(a in st));
      const out = {}, used = new Set();
      for (const a in defs) {
        if (!(a in st)) continue;
        const v = st[a];
        if (v !== null && typeof v !== 'string') continue;
        if (old && moved[a] !== undefined && v === moved[a]) continue; // untouched old default: take the new one
        if (v !== null && used.has(v)) continue;
        out[a] = v; if (v) used.add(v);
      }
      for (const a in defs) {
        if (a in out) continue;
        out[a] = null;
        for (const c of [defs[a]].concat(fb[a] || [])) if (c && !used.has(c)) { out[a] = c; used.add(c); break; }
      }
      return out;
    },
  };

  class Player {
    constructor(game) {
      this.game = game;
      this.isPlayer = true; this.name = 'You'; this.team = 0;
      this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3();
      this.radius = 0.35; this.height = 1.8; this.onGround = false; this.stepUp = 0;
      this.kills = 0; this.deaths = 0; this.score = 0; this.headshots = 0; this.shots = 0; this.hits = 0; this.bestStreak = 0;
      this.vms = {};
      for (const id of VG.WEAPON_ORDER) {
        const vm = VG.buildViewModel(id); vm.rig.visible = false; game.vmRoot.add(vm.rig); this.vms[id] = vm;
        if (vm.dotFar) { vm.dotFar.position.set(0, 0, -40); game.vmScene.add(vm.dotFar); } // on the camera axis, 40 m out
      }
      this.reset();
    }

    reset() {
      this.health = 100; this.alive = true; this.lastHit = -99; this.streak = 0;
      this.vel.set(0, 0, 0); this.height = 1.8; this.eye = 1.68; this.stepUp = 0;
      this.ammo = {};
      for (const id of VG.WEAPON_ORDER) { const d = VG.WEAPONS[id]; this.ammo[id] = { mag: d.mag, reserve: d.reserve }; }
      this.cur = this.cur || 'ar'; this.nextWpn = null; this.switchT = 0;
      for (const id in this.vms) this.vms[id].rig.visible = id === this.cur;
      this.ads = 0; this.adsHeld = false; this.sprint = false; this.crouch = false; this.slideT = 0; this.sliding = false;
      this.reload = null; this.nextFire = 0; this.boltT = 0; this.sprintOut = 0; this.triggerLatch = false;
      this.recP = 0; this.recY = 0; this.recTP = 0; this.recTY = 0; this.lastShot = -9;
      this.bob = 0; this.bobAmp = 0; this.lastGround = 0; this.jumpCd = 0; this.landDip = 0;
      this.swayX = 0; this.swayY = 0; this.lookDX = 0; this.lookDY = 0; this.kick = 0;
      this.breath = 4; this.breathOut = false; this.scopeT = 0; this.wasScoped = false;
      this.fovCur = this.game.settings.fov; this.climbing = false; this.ladderSnd = 0;
      this.spreadNow = 2;
      // movement upgrade: tactical sprint, vault/mantle, lean, landing spring
      this.tac = Move.tacNew(); this.sprintTap = -9; this.tacWant = -9; this.tacPose = 0;
      this.trav = null; this.travPose = 0; this.groundY = 0;
      this.lean = 0; this.landX = 0; this.landV = 0; this.blocked = false;
    }

    get def() { return VG.WEAPONS[this.cur]; }

    look(dx, dy) {
      if (!this.alive) return;
      const s = this.game.settings.sens * 0.0021 * (this.fovCur / this.game.settings.fov);
      this.yaw -= dx * s;
      this.pitch = Math.max(-89 * D2R, Math.min(89 * D2R, this.pitch - dy * s));
      this.lookDX += dx; this.lookDY += dy;
    }

    switchTo(id) {
      if (!this.alive || id === this.cur || this.nextWpn) return;
      this.nextWpn = id; this.switchT = 0.42; this.reload = null; A.switchWpn();
    }
    cycle(dir) {
      const o = VG.WEAPON_ORDER, i = o.indexOf(this.nextWpn || this.cur);
      this.switchTo(o[(i + dir + o.length) % o.length]);
    }

    startReload() {
      const a = this.ammo[this.cur], d = this.def;
      if (this.reload || this.nextWpn || a.mag >= d.mag || a.reserve <= 0) return;
      const empty = a.mag === 0;
      this.reload = { t: 0, dur: empty ? d.reloadEmpty : d.reload, empty, out: false, in: false, bolt: false, done: false };
    }

    update(dt, inp, now) {
      if (!this.alive) return;
      const g = this.game, d = this.def, a = this.ammo[this.cur];
      // ---------- input ----------
      let fwd = (inp.down.KeyW ? 1 : 0) - (inp.down.KeyS ? 1 : 0);
      let str = (inp.down.KeyD ? 1 : 0) - (inp.down.KeyA ? 1 : 0);
      let stickMag = 1;
      if (inp.stick) { // analog thumbstick (touch)
        fwd = -inp.stick.y; str = inp.stick.x; stickMag = Math.min(1, Math.hypot(fwd, str));
        if (Math.abs(fwd) < 0.25 && Math.abs(str) > 0.25) fwd = 0;
      }
      if (inp.pressed.Digit1) this.switchTo('ar');
      if (inp.pressed.Digit2) this.switchTo('smg');
      if (inp.pressed.Digit3) this.switchTo('sniper');
      if (inp.wheel) this.cycle(inp.wheel > 0 ? 1 : -1);
      if (inp.pressed.KeyR) this.startReload();

      const ladder = P.ladderAt(this.pos.x, this.pos.y, this.pos.z, this.radius + 0.05);
      const hs = Math.hypot(this.vel.x, this.vel.z);
      // crouch / slide
      const crouchTap = inp.pressed.KeyC || inp.pressed.ControlLeft || inp.pressed.ControlRight;
      if (crouchTap) {
        if (this.sprint && this.onGround && hs > 5) this.startSlide();
        else if (inp.pressed.KeyC) this.crouch = !this.crouch;
      }
      const ctrlHeld = inp.down.ControlLeft || inp.down.ControlRight;
      // sprint
      this.adsHeld = inp.mouse[2];
      const wantSprint = inp.down.ShiftLeft && fwd > 0 && !this.adsHeld && !this.sliding;
      if (wantSprint && !this.sprint && (this.crouch) && P.fits(this.pos.x, this.pos.y, this.pos.z, this.radius, 1.8)) this.crouch = false;
      this.sprint = wantSprint && !this.crouch && !ctrlHeld && (this.onGround || this.sprint || !!this.trav);
      // tactical sprint: double-tap sprint (touch: push the stick to the rim twice)
      if (inp.pressed.ShiftLeft) { if (now - this.sprintTap < Move.TAP) this.tacWant = now; this.sprintTap = now; }
      if (this.sprint && now - this.tacWant < 0.3) { this.tacWant = -9; if (Move.tacTryStart(this.tac)) A.cloth(0.28, 0.16); }
      Move.tacStep(this.tac, dt, this.sprint);
      const tac = this.tac.on;
      const crouched = this.crouch || ctrlHeld || this.sliding;

      // ---------- horizontal movement ----------
      const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
      let wx = -sy * fwd + cy * str, wz = -cy * fwd - sy * str;
      const wl = Math.hypot(wx, wz); if (wl > 0) { wx *= stickMag / wl; wz *= stickMag / wl; }
      if (this.sliding) {
        this.slideT -= dt;
        const sp = Math.max(0, hs - 6.5 * dt);
        if (hs > 0.01) { this.vel.x *= sp / hs; this.vel.z *= sp / hs; }
        if (this.slideT <= 0 || sp < 2.6 || !this.onGround && this.slideT < 0.6) { this.sliding = false; this.crouch = true; }
      } else if (!this.trav) {
        let speed = (this.sprint ? 7.0 * (tac ? Move.TAC_MUL : 1) : 4.6) * (this.game.speedMul || 1);
        if (crouched) speed = 2.4;
        if (this.ads > 0.3) speed = Math.min(speed, d.id === 'sniper' ? 1.9 : 2.8);
        // weight: build up speed a little slower than you shed it, turn hard when reversing
        let k = 2.2;
        if (this.onGround) {
          const tx = wx * speed, tz = wz * speed;
          const into = tx * this.vel.x + tz * this.vel.z;
          k = wl === 0 ? 10 : into < 0 ? 15 : (tx * tx + tz * tz > this.vel.x * this.vel.x + this.vel.z * this.vel.z ? (this.sprint ? 7 : 9) : 11);
        }
        this.vel.x += (wx * speed - this.vel.x) * Math.min(1, k * dt);
        this.vel.z += (wz * speed - this.vel.z) * Math.min(1, k * dt);
      }
      // ---------- vertical: jump, ladder, gravity ----------
      this.jumpCd -= dt;
      if (this.onGround) { this.lastGround = now; this.groundY = this.pos.y; }
      this.climbing = false;
      if (this.trav) this.stepTrav(dt, now);
      else if (ladder && Math.abs(fwd) > 0.3) {
        this.climbing = true; this.sliding = false;
        this.vel.y = fwd > 0 ? 3.4 : -3.4;
        this.vel.x *= 0.5; this.vel.z *= 0.5;
        this.ladderSnd -= dt; if (this.ladderSnd <= 0) { A.ladder(); this.ladderSnd = 0.28; }
      } else {
        if (inp.pressed.Space && this.jumpCd <= 0 && (this.onGround || now - this.lastGround < 0.12)) {
          if (this.crouch && !this.sliding) { if (P.fits(this.pos.x, this.pos.y, this.pos.z, this.radius, 1.8)) this.crouch = false; }
          else if (fwd >= 0 && this.tryTraverse(false, hs, now)) { /* vault / mantle instead of a jump */ }
          else { this.vel.y = 5.4; this.jumpCd = 0.42; this.onGround = false; this.lastGround = -9; this.sliding = false; }
        } else if (!this.onGround && inp.down.Space && fwd > 0 && this.vel.y < 4.5 && !this.sliding) {
          this.tryTraverse(true, hs, now); // jumped at a ledge: grab it
        }
        if (!this.trav) this.vel.y -= P.GRAVITY * dt;
      }
      if (!this.trav) {
        const fall = this.vel.y, wasGround = this.onGround;
        P.move(this, dt);
        if (!wasGround && this.onGround && fall < -3) {
          if (fall < -5) A.land(fall < -9);
          this.landV += Math.min(1.5, -fall * 0.085);
        }
      }
      // height (crouch / slide), only stand up if there is room
      const th = this.trav && this.trav.kind === 'mantle' ? 1.1 : this.sliding ? 1.0 : crouched ? 1.2 : 1.8;
      if (th > this.height && !P.fits(this.pos.x, this.pos.y, this.pos.z, this.radius, th)) { this.crouch = true; }
      else this.height += (th - this.height) * Math.min(1, dt * 12);
      this.eye = this.height - 0.12;
      this.stepUp *= Math.pow(0.0001, dt); // smooth camera over steps
      // landing: a damped spring that dips the camera and comes back with a little overshoot
      this.landV += (-75 * this.landX - 12 * this.landV) * dt; this.landX += this.landV * dt;
      this.landDip = this.landX;

      // ---------- head bob + footsteps ----------
      const nhs = Math.hypot(this.vel.x, this.vel.z);
      const moving = this.onGround && !this.sliding && nhs > 0.5;
      const amp = moving ? (this.sprint ? 0.06 : crouched ? 0.022 : 0.035) * (1 - this.ads * 0.75) : 0;
      this.bobAmp += (amp - this.bobAmp) * Math.min(1, dt * 8);
      if (moving) {
        const stride = this.sprint ? 1.05 : 0.8;
        const before = Math.floor((this.bob + Math.PI / 4) / Math.PI);
        this.bob += nhs * dt / stride * Math.PI;
        if (Math.floor((this.bob + Math.PI / 4) / Math.PI) !== before && !crouched) A.footstep(this.sprint, 0, 0, true);
        if (!crouched) this.game.noise(this, this.sprint ? 14 : 7, false);
      }

      // ---------- lean (Q / E) ----------
      const sy0 = Math.sin(this.yaw), cy0 = Math.cos(this.yaw);
      let lt = (inp.down.LeanR ? 1 : 0) - (inp.down.LeanL ? 1 : 0);
      if (this.sprint || this.trav || this.climbing || this.sliding) lt = 0;
      const side = lt || Math.sign(this.lean);
      if (side) { // never lean the camera into a wall
        const h = P.raycast(this.pos.x, this.pos.y + this.eye, this.pos.z, cy0 * side, 0, -sy0 * side, 0.9);
        const room = h ? Math.max(0, Math.min(1, (h.t - 0.3) / 0.38)) : 1;
        if (lt) lt *= room;
        if (Math.abs(this.lean) > room) this.lean = side * room;
      }
      this.lean += (lt - this.lean) * Math.min(1, dt * 9);
      if (Math.abs(this.lean) < 1e-3) this.lean = 0;

      // ---------- ADS ----------
      const canAds = this.adsHeld && !this.sprint && !this.reload && !this.nextWpn && !this.climbing && !this.trav;
      const adsTarget = canAds ? 1 : 0;
      if (adsTarget && this.ads === 0) A.adsIn();
      this.ads = Math.max(0, Math.min(1, this.ads + (adsTarget ? 1 : -1) * dt / d.adsTime));
      const adsE = ease(this.ads);
      const scoped = d.scope && this.ads > 0.85;

      // scope breathing / hold breath
      this.scopeT += dt;
      let swP = 0, swY = 0;
      if (scoped) {
        const holding = inp.down.ShiftLeft && !this.breathOut && this.breath > 0;
        if (holding) { this.breath -= dt; if (this.breath <= 0) this.breathOut = true; }
        else { this.breath = Math.min(4, this.breath + dt * 1.2); if (this.breathOut && this.breath > 2.5) this.breathOut = false; }
        const k = holding ? 0.08 : this.breathOut ? 2.2 : 1;
        const t = this.scopeT;
        swP = (Math.sin(t * 1.1) * 0.0035 + Math.sin(t * 2.3) * 0.0015) * k;
        swY = (Math.cos(t * 0.8) * 0.0045 + Math.sin(t * 1.9) * 0.0015) * k;
      } else { this.breath = Math.min(4, this.breath + dt); }
      this.scopedNow = scoped; this.holdingBreath = scoped && inp.down.ShiftLeft && !this.breathOut;
      // shaking hands (campaign trauma): small, irregular aim tremor
      const tr = this.tremor || 0;
      if (tr > 0) {
        this.trT = (this.trT || 0) + dt;
        const t2 = this.trT;
        swP += (Math.sin(t2 * 21) * 0.6 + Math.sin(t2 * 34.3) * 0.4 + (Math.random() - 0.5) * 0.5) * tr * 0.012;
        swY += (Math.sin(t2 * 17.4) * 0.6 + Math.sin(t2 * 29.1) * 0.4 + (Math.random() - 0.5) * 0.5) * tr * 0.012;
      }

      // ---------- weapon switching ----------
      if (this.nextWpn) {
        const before = this.switchT;
        this.switchT -= dt;
        if (before > 0.22 && this.switchT <= 0.22) {
          this.vms[this.cur].rig.visible = false; this.cur = this.nextWpn; this.vms[this.cur].rig.visible = true;
          this.boltT = 0;
        }
        if (this.switchT <= 0) { this.nextWpn = null; this.switchT = 0; }
      }

      // ---------- reload ----------
      if (this.reload) {
        const r = this.reload; r.t += dt; const k = r.t / r.dur;
        if (!r.out && k > 0.22) { r.out = true; A.magOut(); }
        if (!r.in && k > 0.58) { r.in = true; A.magIn(); }
        if (!r.done && k > 0.7) {
          r.done = true; const need = d.mag - a.mag, take = Math.min(need, a.reserve); a.mag += take; a.reserve -= take;
        }
        if (r.empty && !r.bolt && k > 0.82) { r.bolt = true; A.bolt(); }
        if (k >= 1) this.reload = null;
      }

      // ---------- firing ----------
      this.boltT -= dt;
      if (this.boltT > 0 && this.boltT < d.bolt - 0.35 && !this.boltPlayed) { this.boltPlayed = true; A.bolt(); this.ejectBrass(true); }
      const trig = inp.mouse[0];
      if (!trig) this.triggerLatch = false;
      if (trig && this.sprint && !this.trav) { this.sprint = false; this.sprintOut = tac ? 0.22 : 0.12; Move.tacEnd(this.tac); }
      this.sprintOut -= dt;
      const ready = !this.reload && !this.nextWpn && this.boltT <= 0 && this.sprintOut <= 0 && !this.climbing && !this.trav && this.travPose < 0.3 && now >= this.nextFire;
      if (trig && ready && (d.auto || !this.triggerLatch)) {
        if (a.mag <= 0) {
          if (!this.triggerLatch) A.dryFire();
          this.triggerLatch = true;
          if (a.reserve > 0) this.startReload();
        } else {
          this.fire(now, scoped, crouched, nhs);
          this.triggerLatch = true;
        }
      }
      if (a.mag === 0 && a.reserve > 0 && !this.reload && !this.nextWpn && !trig) this.startReload();

      // ---------- recoil recovery ----------
      this.recP += (this.recTP - this.recP) * Math.min(1, dt * 26);
      this.recY += (this.recTY - this.recY) * Math.min(1, dt * 26);
      if (now - this.lastShot > Math.max(0.1, 60 / d.rpm * 1.6)) {
        const r = Math.min(1, dt * 6); this.recTP -= this.recTP * r; this.recTY -= this.recTY * r;
      }
      this.kick *= Math.pow(0.0005, dt);
      // damped springs for the weapon kick and camera roll
      this.kickX = (this.kickX || 0) + (this.kickV || 0) * dt; this.kickV = (this.kickV || 0) + (-140 * this.kickX - 15 * this.kickV) * dt;
      this.rollK = (this.rollK || 0) + (this.rollV || 0) * dt; this.rollV = (this.rollV || 0) + (-90 * this.rollK - 11 * this.rollV) * dt;

      // ---------- spread (for crosshair) ----------
      const moveF = Math.min(1, nhs / 4.6);
      let sp = lerp(d.hipSpread + d.moveSpread * moveF + (this.onGround ? 0 : 3), d.adsSpread + d.moveSpread * moveF * 0.15, adsE);
      if (crouched && this.onGround) sp *= 0.75;
      if (this.sprint) sp += 2;
      sp += Math.min(2.5, this.recTP / D2R * 0.35) * (1 - adsE);
      this.spreadNow = sp;

      // ---------- FOV ----------
      const base = g.settings.fov + (this.sprint ? (this.tac.on ? 17 : 10) : 0) + (this.sliding ? 6 : 0) + (this.trav ? 3 : 0);
      const fovT = lerp(base, d.adsFov * g.settings.fov / 80, adsE);
      this.fovCur += (fovT - this.fovCur) * Math.min(1, dt * (this.ads > 0 && this.ads < 1 ? 30 : 10));
      g.camera.fov = VG.vfov(this.fovCur);
      g.camera.updateProjectionMatrix();

      // ---------- camera ----------
      const bobY = Math.sin(this.bob * 2) * this.bobAmp * 0.5, bobX = Math.sin(this.bob) * this.bobAmp * 0.6;
      const breath = Math.sin(now * 1.6) * 0.004 * (1 - adsE);
      const cam = g.camera;
      const ln = this.lean, lx = ln * 0.35 + bobX;
      const rx = cy * lx, rz = -sy * lx;
      let camY = this.pos.y + this.eye - this.stepUp - this.landDip + bobY + breath - Math.abs(ln) * 0.05;
      let travPitch = 0, travRoll = 0;
      if (this.trav) { // vault: the head stays low and just clears the top; mantle: the body pull-up drives it
        const T = this.trav, k = Math.min(1, T.t / T.dur), arc = Math.sin(Math.PI * k);
        if (T.kind === 'vault') camY = lerp(T.y0, T.yEnd, ease(k)) + 1.68 + T.bump * arc - this.landDip;
        travPitch = -(T.kind === 'vault' ? 0.09 : 0.16) * arc;
        travRoll = (T.kind === 'vault' ? 0.07 : 0.03) * arc * T.side;
      }
      cam.position.set(this.pos.x + rx, camY, this.pos.z + rz);
      const shake = VG.FX.shake;
      // strafe tilt from the real sideways speed, plus the lean roll (~10 degrees)
      const lat = (this.vel.x * cy - this.vel.z * sy) / 4.6;
      const roll = -Math.max(-1.3, Math.min(1.3, lat)) * 0.02 * (1 - adsE * 0.7) + (this.sliding ? 0.06 : 0) + travRoll;
      this.roll = (this.roll || 0) + (roll - (this.roll || 0)) * Math.min(1, dt * 8);
      cam.rotation.set(this.pitch + this.recP + swP + travPitch - this.landX * 0.35 + (Math.random() - 0.5) * shake * 0.04,
        this.yaw + this.recY + swY + (Math.random() - 0.5) * shake * 0.04, this.roll - ln * 0.175 + this.rollK * 0.03, 'YXZ');

      // ---------- viewmodel ----------
      this.updateViewModel(dt, now, adsE, scoped, crouched);
      this.lookDX = 0; this.lookDY = 0;
    }

    // spent case out of the ejection port, in world space
    ejectBrass(late) {
      const vm = this.vms[this.cur], cam = this.game.camera;
      if (!vm.port || this.scopedNow) return;
      const pos = bPos; vm.port.getWorldPosition(pos); cam.localToWorld(pos);
      const vel = bVel.set(1, 0, 0).applyQuaternion(cam.quaternion).multiplyScalar(2.2 + Math.random());
      vel.addScaledVector(bUp.set(0, 1, 0).applyQuaternion(cam.quaternion), 1.5 + Math.random() * 0.8);
      vel.x += this.vel.x; vel.z += this.vel.z;
      VG.FX.brass(pos.x, pos.y, pos.z, vel.x, vel.y, vel.z, this.def.id === 'sniper' ? 1.6 : 1);
    }

    startSlide() {
      this.sliding = true; this.slideT = 0.95; this.sprint = false;
      const hs = Math.hypot(this.vel.x, this.vel.z) || 1, boost = Math.max(hs, 9) / hs;
      this.vel.x *= boost; this.vel.z *= boost;
      A.slide();
    }

    // ---------- vault / mantle ----------
    // Jump at cover: vault over thin, low obstacles keeping your speed, or climb onto tops up to 2.7 m.
    // The move is a scripted path (keys: [time 0..1, distance along the face normal, feet y]) checked against
    // the collision world before it starts, so it can never end inside geometry.
    tryTraverse(air, hs, now) {
      if (this.trav || this.climbing || !this.alive) return false;
      const p = this.pos, y = p.y;
      const maxH = Math.min(Move.MANTLE_H - Math.max(0, y - this.groundY), air ? 1.9 : Move.MANTLE_H);
      if (maxH < P.LEDGE_MIN) return false;
      const L = P.ledgeAt(p.x, y, p.z, -Math.sin(this.yaw), -Math.cos(this.yaw), maxH, this.radius);
      if (!L) return false;
      const rise = L.top - y;
      const vaultable = rise <= Move.VAULT_H && L.thick <= Move.VAULT_THICK && !L.rises;
      // standing still at something deep enough to stand on: climb onto it; on the move: go over
      const climbFirst = hs < 1.2 && L.thick >= 0.9;
      let plan = null;
      if (vaultable && !climbFirst) plan = this.planVault(L, hs);
      if (!plan && L.thick >= 0.4) plan = this.planMantle(L, air);
      if (!plan && vaultable && climbFirst) plan = this.planVault(L, hs);
      if (!plan) return false;
      plan.t = 0; plan.x0 = p.x; plan.z0 = p.z; plan.y0 = y; plan.seg = 0; plan.mat = L.mat;
      plan.side = Math.random() < 0.5 ? -1 : 1;
      this.trav = plan;
      this.vel.set(0, 0, 0); this.onGround = false; this.sliding = false; this.lean = 0;
      this.jumpCd = 0.3; this.lastGround = -9;
      if (plan.kind === 'vault') A.vault(L.mat); else A.mantle(L.mat, rise);
      this.game.noise(this, 9, false);
      return true;
    }

    // sweep the body along the path: each sample covers the span between the linear and the eased height
    // (the animation eases y within a segment), plus a body of height h
    pathFits(keys, ux, uz, h) {
      const p = this.pos, r = this.radius;
      for (let i = 0; i < keys.length - 1; i++) {
        const a = keys[i], b = keys[i + 1];
        const n = Math.max(1, Math.ceil(Math.max(Math.abs(b[1] - a[1]), Math.abs(b[2] - a[2])) / 0.1));
        for (let j = 0; j <= n; j++) {
          const f = j / n, s = a[1] + (b[1] - a[1]) * f;
          const y1 = a[2] + (b[2] - a[2]) * f, y2 = a[2] + (b[2] - a[2]) * ease(f);
          const lo = Math.min(y1, y2) + 0.002;
          if (!P.fits(p.x + ux * s, lo, p.z + uz * s, r, Math.abs(y1 - y2) + h)) return false;
        }
      }
      return true;
    }

    planVault(L, hs) {
      const y = this.pos.y, r = this.radius, over = L.top + 0.04;
      const s1 = Math.max(0, L.dist - r - 0.03), s2 = L.dist + L.thick + r + 0.06;
      // land on whatever is beyond; if it is a long way down (a railing, a wall top), finish at the top and fall
      const landOk = L.beyond >= y - 0.7;
      const yEnd = landOk ? L.beyond : over;
      const s3 = s2 + (landOk ? 0.3 : 0.1);
      const keys = [[0, 0, y], [0.36, s1, over], [0.78, s2, over], [1, s3, yEnd]];
      if (!this.pathFits(keys, L.dx, L.dz, 1.05)) return null;
      if (!P.fits(this.pos.x + L.dx * s3, yEnd + 0.002, this.pos.z + L.dz * s3, r, landOk ? 1.2 : 1.05)) return null;
      const rise = L.top - y, carry = Math.max(hs, 3.4);
      return {
        kind: 'vault', keys, ux: L.dx, uz: L.dz, yEnd, endGround: landOk,
        dur: Math.max(0.35, (0.3 + 0.1 * rise) * (carry > 6 ? 0.9 : 1)), carry: carry * 0.92,
        bump: Math.max(0.05, (L.top + 0.72) - (Math.max(y, yEnd) + 1.68)),
      };
    }

    planMantle(L, air) {
      const p = this.pos, y = p.y, r = this.radius, over = L.top + 0.03;
      const s1 = Math.max(0, L.dist - r - 0.03);
      const s2 = L.dist + Math.min(r + 0.12, Math.max(0.2, L.thick - 0.25)); // centre on the top, not past its far edge
      const keys = [[0, 0, y], [0.62, s1, over], [1, s2, L.top]];
      if (!this.pathFits(keys, L.dx, L.dz, 1.05)) return null;
      const ex = p.x + L.dx * s2, ez = p.z + L.dz * s2;
      if (!P.fits(ex, L.top + 0.002, ez, r, 1.2)) return null;
      const stand = P.fits(ex, L.top + 0.002, ez, r, 1.8);
      const rise = L.top - y;
      return {
        kind: 'mantle', keys, ux: L.dx, uz: L.dz, yEnd: L.top, endGround: true, crouchEnd: !stand,
        dur: Math.min(0.8, Math.max(0.4, 0.38 + 0.16 * rise - (air ? 0.06 : 0))), carry: 1.2, bump: 0,
      };
    }

    stepTrav(dt, now) {
      const T = this.trav; T.t += dt;
      const k = Math.min(1, T.t / T.dur), K = T.keys;
      let i = 0; while (i < K.length - 2 && k > K[i + 1][0]) i++;
      const a = K[i], b = K[i + 1], local = Math.max(0, Math.min(1, (k - a[0]) / (b[0] - a[0])));
      // vault keeps its momentum (linear along), mantle eases in and out
      const ls = T.kind === 'vault' ? local : ease(local);
      const s = a[1] + (b[1] - a[1]) * ls, y = a[2] + (b[2] - a[2]) * ease(local);
      this.pos.set(T.x0 + T.ux * s, y, T.z0 + T.uz * s);
      if (i !== T.seg) { // hands land on the top / boots clear it
        T.seg = i;
        if (i === 1 && T.kind === 'mantle') A.mantleTop(T.mat);
      }
      if (k >= 1) {
        const last = K[K.length - 1];
        this.pos.set(T.x0 + T.ux * last[1], last[2], T.z0 + T.uz * last[1]);
        this.vel.set(T.ux * T.carry, 0, T.uz * T.carry);
        this.onGround = !!T.endGround;
        if (this.onGround) { this.lastGround = now; this.groundY = this.pos.y; }
        if (T.crouchEnd) this.crouch = true;
        this.landV += T.kind === 'vault' ? 0.55 : 0.35;
        if (T.endGround) A.land(false);
        this.trav = null; this.jumpCd = 0.18;
      }
    }

    fire(now, scoped, crouched, hs) {
      const d = this.def, a = this.ammo[this.cur], g = this.game;
      a.mag--; this.shots++;
      this.nextFire = now + 60 / d.rpm; this.lastShot = now;
      if (d.bolt) { this.boltT = d.bolt; this.boltPlayed = false; }
      // direction with spread cone
      const cam = g.camera;
      const dir = tmp.set(0, 0, -1).applyQuaternion(cam.quaternion);
      let spr = this.spreadNow * D2R;
      if (scoped) spr = 0;
      if (spr > 0) {
        const r = Math.sqrt(Math.random()) * Math.tan(spr), th = Math.random() * Math.PI * 2;
        const right = tmp2.set(1, 0, 0).applyQuaternion(cam.quaternion);
        const up = bUp.set(0, 1, 0).applyQuaternion(cam.quaternion);
        dir.addScaledVector(right, Math.cos(th) * r).addScaledVector(up, Math.sin(th) * r).normalize();
      }
      // muzzle in world space: viewmodel muzzle is expressed in camera space
      const vm = this.vms[this.cur];
      const mw = new THREE.Vector3();
      vm.muzzle.getWorldPosition(mw); // vm camera sits at the origin with identity rotation
      if (scoped) mw.set(0, -0.15, -0.5);
      cam.localToWorld(mw);
      const showTracer = this.shots % d.tracerEvery === 0 && !scoped;
      g.fireBullet(this, cam.position.clone(), dir.clone(), d, mw, 1, !showTracer);
      // feedback
      A.shot(d.sound, true);
      VG.FX.playerFlash(mw.x, mw.y, mw.z);
      if (!scoped) {
        vm.flash.visible = true; vm.flash.material.rotation = Math.random() * 6.28; this.flashT = 0.045;
        vm.prongs.visible = true; vm.prongs.rotation.z = Math.random() * 1.6; vm.prongs.scale.setScalar(0.8 + Math.random() * 0.5);
      }
      VG.FX.muzzleSmoke(mw.x, mw.y, mw.z);
      if (!d.bolt) this.ejectBrass(false);
      // spring impulses: pitch kick and a little roll (heavier for the sniper)
      this.kickV = (this.kickV || 0) + (d.id === 'sniper' ? 7 : 2.4) * (0.8 + Math.random() * 0.4);
      this.rollV = (this.rollV || 0) + (Math.random() - 0.5) * (d.id === 'sniper' ? 1.4 : 0.5);
      const adsK = this.ads > 0.5 ? 0.7 : 1, crK = crouched ? 0.85 : 1;
      this.recTP += d.recoilP * D2R * adsK * crK * (0.85 + Math.random() * 0.3) * (g.recoilMul || 1);
      this.recTY += (Math.random() - 0.42) * 2 * d.recoilY * D2R * adsK;
      this.kick = Math.min(1, this.kick + (d.id === 'sniper' ? 1 : 0.35));
      if (d.id === 'sniper') VG.FX.shake = Math.max(VG.FX.shake, 0.3);
      g.noise(this, 70, true);
    }

    updateViewModel(dt, now, adsE, scoped, crouched) {
      const g = this.game, vm = this.vms[this.cur], rig = vm.rig, root = g.vmRoot;
      // inertia sway: lags behind mouse movement
      const tx = Math.max(-1, Math.min(1, -this.lookDX * 0.02)), ty = Math.max(-1, Math.min(1, this.lookDY * 0.02));
      this.swayX += (tx - this.swayX) * Math.min(1, dt * 7);
      this.swayY += (ty - this.swayY) * Math.min(1, dt * 7);
      const swK = 1 - adsE * 0.85;
      // positions
      const adsPos = tmp.set(0, -vm.sightY, this.def.id === 'smg' ? -0.36 : -0.4);
      const p = tmp2.copy(HIP).lerp(adsPos, adsE);
      const bobX = Math.sin(this.bob) * this.bobAmp * 0.35, bobY = -Math.abs(Math.cos(this.bob)) * this.bobAmp * 0.35;
      const idle = Math.sin(now * 1.5) * 0.0025 * swK;
      p.x += bobX + this.swayX * 0.02 * swK;
      p.y += bobY + idle - this.swayY * 0.015 * swK - this.landDip * 0.3;
      p.z += this.kick * (this.def.id === 'sniper' ? 0.09 : 0.035);
      let rx = this.kick * (this.def.id === 'sniper' ? 0.12 : 0.05) + this.swayY * 0.05 * swK, ry = this.swayX * 0.08 * swK, rz = this.swayX * 0.1 * swK;
      // sprint carry pose
      this.sprintPose = (this.sprintPose || 0) + ((this.sprint && !this.tac.on ? 1 : 0) - (this.sprintPose || 0)) * Math.min(1, dt * 9);
      const sp = ease(this.sprintPose);
      p.x += -0.04 * sp; p.y += -0.05 * sp; p.z += 0.03 * sp;
      rx += -0.3 * sp; ry += 0.45 * sp; rz += 0.2 * sp;
      p.y += Math.sin(this.bob * 2) * 0.012 * sp; p.x += Math.sin(this.bob) * 0.02 * sp;
      // tactical sprint: rifle up and canted across the chest, muzzle high
      this.tacPose += ((this.sprint && this.tac.on ? 1 : 0) - this.tacPose) * Math.min(1, dt * 10);
      const tp = ease(this.tacPose);
      p.x += -0.05 * tp; p.y += 0.01 * tp; p.z += 0.07 * tp;
      rx += 0.62 * tp; ry += 0.3 * tp; rz += 0.55 * tp;
      p.y += Math.sin(this.bob * 2) * 0.018 * tp; p.x += Math.sin(this.bob) * 0.025 * tp;
      // vault / mantle: weapon swings down and aside while a hand takes the ledge
      this.travPose += ((this.trav ? 1 : 0) - this.travPose) * Math.min(1, dt * (this.trav ? 14 : 7));
      const vp = ease(this.travPose);
      p.x += -0.06 * vp; p.y += -0.2 * vp; p.z += 0.04 * vp;
      rx += -0.45 * vp; ry += 0.25 * vp; rz += 0.45 * vp;
      rz += this.lean * 0.06;
      // slide tilt
      if (this.sliding) { rz += 0.25; p.x -= 0.03; }
      // reload dip: weapon drops off screen and comes back
      let dip = 0;
      if (this.reload) {
        const k = this.reload.t / this.reload.dur;
        dip = k < 0.2 ? ease(k / 0.2) : k > 0.78 ? ease(1 - (k - 0.78) / 0.22) : 1;
        vm.mag.position.y = vm.magY - (k > 0.22 && k < 0.58 ? 0.25 : 0);
      } else vm.mag.position.y = vm.magY;
      // switch: lower then raise
      if (this.nextWpn) { const t = this.switchT; dip = Math.max(dip, t > 0.22 ? ease(1 - (t - 0.22) / 0.2) : ease(t / 0.22)); }
      p.y -= dip * 0.32; p.z += dip * 0.05; rx -= dip * 0.7; rz += dip * 0.3;
      p.z += this.kickX * 0.05; rx += this.kickX * 0.12; rz += this.rollK * 0.06;
      rig.position.copy(p); rig.rotation.set(rx, ry, rz);
      root.visible = !scoped && this.alive;
      if (this.flashT > 0) { this.flashT -= dt; if (this.flashT <= 0) { vm.flash.visible = false; vm.prongs.visible = false; } }
      // collimated red dot: only visible while you are actually looking through the hood
      if (vm.dotFar) {
        let show = false;
        if (adsE > 0.55 && vm.hood && root.visible) {
          vm.hood.getWorldPosition(tmp);
          const dz = -tmp.z; show = dz > 0.05 && Math.hypot(tmp.x, tmp.y) / dz < 0.019 / dz * 0.9;
        }
        vm.dotFar.visible = show;
      }
      g.vmCamera.fov = 58 - adsE * 8;
      g.vmCamera.updateProjectionMatrix();
    }
  }
  VG.Player = Player;
})();
