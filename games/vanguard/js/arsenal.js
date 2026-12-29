// Arsenal runtime: pooled rockets and grenades (bounce, fuse, cooking), explosions routed through the right damage
// path for the mode (Islands: VG.IslandPhys.explode, which also wrecks vehicles; elsewhere a radial blast here),
// smoke screens that block bot sight, the grenade arc preview, weapon pickups (Compound / TDM: bots drop guns and
// a few launchers and LMGs lie around), armory items for the Islands arms counter and the Islands loadout save.
// Pure helpers (stepBody, rocketStep, blastDamage, simulateArc, segSphere) need no DOM and run under node --test.
(function () {
  const VG = window.VG = window.VG || {};
  const R = VG.Arsenal = VG.Arsenal || {};

  // ===================================================================================== pure
  // advance a ballistic body {x,y,z,vx,vy,vz,r,bounce,friction} by dt against
  // ray(ox,oy,oz,dx,dy,dz,max) -> {t,nx,ny,nz} | null. Returns the impact speed (0 = no contact).
  R.stepBody = function (b, dt, ray, grav) {
    if (b.rest) return 0;
    b.vy -= (grav == null ? 9.81 : grav) * dt;
    const mx = b.vx * dt, my = b.vy * dt, mz = b.vz * dt, len = Math.hypot(mx, my, mz);
    if (len < 1e-7) return 0;
    const dx = mx / len, dy = my / len, dz = mz / len;
    const h = ray(b.x, b.y, b.z, dx, dy, dz, len + b.r);
    if (!h) { b.x += mx; b.y += my; b.z += mz; return 0; }
    // rest on the contact point, one radius out along the surface normal (no creeping into grazed floors)
    const t = Math.max(0, h.t);
    b.x += dx * t + h.nx * b.r; b.y += dy * t + h.ny * b.r; b.z += dz * t + h.nz * b.r;
    const vn = b.vx * h.nx + b.vy * h.ny + b.vz * h.nz;
    if (vn >= 0) return 0; // moving away already
    const e = b.bounce == null ? 0.38 : b.bounce, f = b.friction == null ? 0.72 : b.friction;
    const nx = h.nx * vn, ny = h.ny * vn, nz = h.nz * vn;
    b.vx = (b.vx - nx) * f - nx * e; b.vy = (b.vy - ny) * f - ny * e; b.vz = (b.vz - nz) * f - nz * e;
    if (h.ny > 0.7 && Math.hypot(b.vx, b.vy, b.vz) < 0.9) { b.vx = b.vy = b.vz = 0; b.rest = true; }
    return -vn;
  };
  // rocket motor: accelerates along its heading to vmax, sags a little under gravity
  R.ROCKET = { v0: 38, vmax: 115, acc: 260, grav: 1.6, life: 5, r: 0.08 };
  R.rocketStep = function (rk, dt) {
    const sp = Math.hypot(rk.vx, rk.vy, rk.vz) || 1, ns = Math.min(R.ROCKET.vmax, sp + R.ROCKET.acc * dt), k = ns / sp;
    rk.vx *= k; rk.vy = rk.vy * k - R.ROCKET.grav * dt; rk.vz *= k;
    rk.px = rk.x; rk.py = rk.y; rk.pz = rk.z;
    rk.x += rk.vx * dt; rk.y += rk.vy * dt; rk.z += rk.vz * dt; rk.t += dt;
    return rk.t < R.ROCKET.life;
  };
  // radial damage with linear falloff; through cover it is softened, never zero
  R.blastDamage = function (def, d, los) {
    if (!(d < def.radius)) return 0;
    const k = 1 - d / def.radius;
    return def.dmg * k * (los === false ? 0.35 : 1);
  };
  // segment a->b vs sphere (c, r): parameter of the first touch in [0,1], or -1
  R.segSphere = function (ax, ay, az, bx, by, bz, cx, cy, cz, r) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, fx = ax - cx, fy = ay - cy, fz = az - cz;
    const a = dx * dx + dy * dy + dz * dz, b = fx * dx + fy * dy + fz * dz, c = fx * fx + fy * fy + fz * fz - r * r;
    if (c <= 0) return 0;
    if (a < 1e-9) return -1;
    const disc = b * b - a * c; if (disc < 0) return -1;
    const t = (-b - Math.sqrt(disc)) / a;
    return t >= 0 && t <= 1 ? t : -1;
  };
  // fill out (Float32Array, xyz triples) with a throw's path; returns the point count. No allocation.
  const arcBody = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0.06, rest: false, bounce: 0.38, friction: 0.72 };
  R.simulateArc = function (x, y, z, vx, vy, vz, ray, out, dt, maxT) {
    const b = arcBody; b.x = x; b.y = y; b.z = z; b.vx = vx; b.vy = vy; b.vz = vz; b.rest = false;
    const n = out.length / 3; let i = 0, t = 0, bounces = 0;
    out[0] = x; out[1] = y; out[2] = z; i = 1;
    while (i < n && t < maxT && !b.rest) {
      if (R.stepBody(b, dt, ray) > 0 && ++bounces > 2) { out[i * 3] = b.x; out[i * 3 + 1] = b.y; out[i * 3 + 2] = b.z; i++; break; }
      out[i * 3] = b.x; out[i * 3 + 1] = b.y; out[i * 3 + 2] = b.z; i++; t += dt;
    }
    return i;
  };

  // ===================================================================================== runtime
  const G = () => VG.Game, A = () => VG.Audio || {};
  // world ray for bodies: physics boxes + ground (Islands terrain already includes the sea surface)
  const worldRay = (ox, oy, oz, dx, dy, dz, max) => (VG.Phys ? VG.Phys.raycast(ox, oy, oz, dx, dy, dz, max) : null);
  const inWater = (x, y, z) => { const I = VG.Islands; return !!(I && I.active && I.isWater && y < (I.SEA || 0) + 0.25 && I.isWater(x, z)); };
  const islands = () => !!(VG.Islands && VG.Islands.active && VG.IslandPhys && VG.IslandPhys.active);

  // ---------- explosions ----------
  R.explode = function (x, y, z, def, owner) {
    const g = G(); if (!g) return;
    if (islands()) { VG.IslandPhys.explode(x, y, z, { radius: def.radius, power: def.id === 'rpg' ? 20 : 16, dmg: def.dmg, fire: def.id === 'rpg' ? 1.6 : 1 }, owner); return; }
    g.explosionFx(x, y, z);
    if (g.net) g.net.boom(x, y, z);
    const P = VG.Phys;
    for (const e of g.actors) {
      if (!e.alive || !(e === owner || g.hostile(owner, e))) continue;
      const cy = e.pos.y + (e.height || 1.8) * 0.5, dx = e.pos.x - x, dy = cy - y, dz = e.pos.z - z, d = Math.hypot(dx, dy, dz);
      let dmg = R.blastDamage(def, d, !P || P.los(x, y + 0.3, z, e.pos.x, cy, e.pos.z));
      if (dmg <= 0) continue;
      if (e === owner) dmg *= 0.6; // your own blast still hurts
      const l = Math.hypot(dx, dz) || 1;
      if (e.isPlayer && e.vel) { const push = 7 * (1 - d / def.radius); e.vel.x += dx / l * push; e.vel.z += dz / l * push; e.vel.y = Math.max(e.vel.y, push * 0.5); }
      g.damage(e, dmg, owner, def, false, { x: dx / l, y: 0.5, z: dz / l }, d);
    }
  };

  // ---------- pools ----------
  const ROCKETS = [], NADES = [], SMOKES = [], PICKS = [];
  let built = false, rocketGeo, rocketMat, fragGeo, smokeGeo, nadeMats, flameMat, line, lineBuf, ring, lastNow = -1;
  function build() {
    if (built) return; built = true;
    rocketMat = new THREE.MeshStandardMaterial({ color: 0x4d5a3a, roughness: 0.5, metalness: 0.5 });
    const body = new THREE.CylinderGeometry(0.03, 0.03, 0.5, 10); body.rotateX(Math.PI / 2);
    const nose = new THREE.ConeGeometry(0.046, 0.2, 12); nose.rotateX(Math.PI / 2); nose.translate(0, 0, 0.34);
    const head = new THREE.CylinderGeometry(0.046, 0.046, 0.12, 12); head.rotateX(Math.PI / 2); head.translate(0, 0, 0.18);
    rocketGeo = [body, nose, head];
    flameMat = new THREE.SpriteMaterial({ map: VG.Tex.flash(), color: new THREE.Color(0xffb050).multiplyScalar(4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 4; i++) {
      const grp = new THREE.Group();
      for (const geo of rocketGeo) grp.add(new THREE.Mesh(geo, rocketMat));
      for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.09, 0.08), rocketMat); f.rotation.z = k * Math.PI / 2 + Math.PI / 4; f.position.set(Math.cos(f.rotation.z + Math.PI / 2) * 0.05, Math.sin(f.rotation.z + Math.PI / 2) * 0.05, -0.22); grp.add(f); }
      const fl = new THREE.Sprite(flameMat); fl.scale.setScalar(0.6); fl.position.z = -0.34; grp.add(fl);
      grp.visible = false;
      ROCKETS.push({ on: false, m: grp, x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0, vx: 0, vy: 0, vz: 0, t: 0, trail: 0, owner: null, whoosh: 0 });
    }
    fragGeo = new THREE.SphereGeometry(0.032, 10, 8); fragGeo.scale(1, 1, 1.35);
    smokeGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.11, 10); smokeGeo.rotateX(Math.PI / 2);
    nadeMats = { frag: new THREE.MeshStandardMaterial({ color: 0x3f4632, roughness: 0.7, metalness: 0.25 }), smoke: new THREE.MeshStandardMaterial({ color: 0x5b5f5c, roughness: 0.6, metalness: 0.4 }) };
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(fragGeo, nadeMats.frag); m.visible = false; m.castShadow = true;
      NADES.push({ on: false, m, kind: 'frag', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0.06, rest: false, bounce: 0.38, friction: 0.72, fuse: 0, owner: null, spin: 0 });
    }
    // arc preview: a line and a landing ring
    lineBuf = new Float32Array(64 * 3);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lineBuf, 3)); lg.setDrawRange(0, 0);
    line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xffe28a, transparent: true, opacity: 0.85, depthWrite: false }));
    line.frustumCulled = false; line.visible = false; line.renderOrder = 6;
    const rg = new THREE.RingGeometry(0.32, 0.42, 28); rg.rotateX(-Math.PI / 2);
    ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0xffe28a, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
    ring.visible = false; ring.renderOrder = 6;
  }
  function attach(o) { const g = G(); if (g && g.scene && o.parent !== g.scene) g.scene.add(o); }

  R.reset = function () {
    for (const r of ROCKETS) { r.on = false; r.m.visible = false; }
    for (const n of NADES) { n.on = false; n.m.visible = false; }
    SMOKES.length = 0;
    for (const p of PICKS) if (p.mesh && p.mesh.parent) p.mesh.parent.remove(p.mesh);
    PICKS.length = 0; R.hint = ''; R.pickTarget = null; deadSeen.clear(); staticT = 2;
    if (line) { line.visible = false; ring.visible = false; }
  };

  // ---------- rockets ----------
  R.fireRocket = function (owner, x, y, z, dx, dy, dz) {
    build();
    const rk = ROCKETS.find(r => !r.on) || ROCKETS.reduce((a, b) => (a.t > b.t ? a : b));
    rk.on = true; rk.t = 0; rk.trail = 0; rk.owner = owner; rk.whoosh = 0.3;
    rk.x = rk.px = x; rk.y = rk.py = y; rk.z = rk.pz = z;
    rk.vx = dx * R.ROCKET.v0; rk.vy = dy * R.ROCKET.v0; rk.vz = dz * R.ROCKET.v0;
    attach(rk.m); rk.m.visible = true; rk.m.position.set(x, y, z);
    return rk;
  };
  const _v = { x: 0, y: 0, z: 0 };
  function rocketHit(rk) {
    const g = G(), P = VG.Phys, def = VG.WEAPONS.rpg;
    const sx = rk.px, sy = rk.py, sz = rk.pz, ex = rk.x - sx, ey = rk.y - sy, ez = rk.z - sz, len = Math.hypot(ex, ey, ez) || 1e-6;
    const dx = ex / len, dy = ey / len, dz = ez / len;
    let best = len, kind = null, who = null, zone = null;
    const h = worldRay(sx, sy, sz, dx, dy, dz, len);
    if (h && h.t < best) { best = h.t; kind = 'world'; }
    if (P && g) for (const a of g.actors) {
      if (!a.alive || (a === rk.owner && rk.t < 0.4)) continue;
      const r = P.rayActor(sx, sy, sz, dx, dy, dz, a, best);
      if (r) { best = r.t; kind = 'actor'; who = a; zone = r.zone; }
    }
    const V = VG.Vehicles;
    if (V && V.list) for (const v of V.list) {
      if (v.removed || !v.spec || (v.driver === rk.owner && rk.t < 0.6)) continue;
      const rr = Math.max(v.spec.len || 4, v.spec.wid || 2) * 0.42, t = R.segSphere(sx, sy, sz, rk.x, rk.y, rk.z, v.pos.x, v.pos.y + (v.spec.hgt || 1.5) * 0.5, v.pos.z, rr);
      if (t >= 0 && t * len < best) { best = t * len; kind = 'vehicle'; who = v; }
    }
    const AIR = VG.Air;
    if (AIR && AIR.list) for (const v of AIR.list) {
      if (!v || v.removed || !v.pos || (v.driver === rk.owner && rk.t < 0.6)) continue;
      const rr = v.spec && v.spec.len ? v.spec.len * 0.4 : 5, t = R.segSphere(sx, sy, sz, rk.x, rk.y, rk.z, v.pos.x, v.pos.y + 1, v.pos.z, rr);
      if (t >= 0 && t * len < best) { best = t * len; kind = 'air'; who = v; }
    }
    if (!kind) return false;
    _v.x = sx + dx * best - dx * 0.15; _v.y = sy + dy * best - dy * 0.15; _v.z = sz + dz * best - dz * 0.15;
    if (kind === 'actor' && g) g.damage(who, def.dmg, rk.owner, def, zone === 'head', { x: dx, y: dy, z: dz }, rk.t * 80);
    if (kind === 'vehicle' && V.damage) VG.safe('rpg-vehicle', () => V.damage(who, def.dmg * 0.8, 'explosion'));
    if (kind === 'air' && AIR.damage) VG.safe('rpg-air', () => AIR.damage(who, def.dmg, 'explosion'));
    return true;
  }
  function stepRockets(dt) {
    const FX = VG.FX, q = FX && FX.quality ? FX.quality() : 1, gap = q === 0 ? 4 : 2.4, cam = G() && G().camera;
    for (const rk of ROCKETS) {
      if (!rk.on) continue;
      const alive = R.rocketStep(rk, dt);
      if (rocketHit(rk) || !alive) {
        rk.on = false; rk.m.visible = false;
        const h = alive ? _v : rk;
        R.explode(h.x, h.y, h.z, VG.WEAPONS.rpg, rk.owner);
        continue;
      }
      rk.m.position.set(rk.x, rk.y, rk.z);
      rk.m.lookAt(rk.x + rk.vx, rk.y + rk.vy, rk.z + rk.vz);
      rk.trail += Math.hypot(rk.x - rk.px, rk.y - rk.py, rk.z - rk.pz);
      while (rk.trail > gap) { rk.trail -= gap; const k = rk.trail / Math.max(1, Math.hypot(rk.vx, rk.vy, rk.vz)); if (FX) FX.rocketTrail(rk.x - rk.vx * k, rk.y - rk.vy * k, rk.z - rk.vz * k, rk.vx, rk.vy, rk.vz); }
      if (cam && A().rocketLoop) { rk.whoosh -= dt; if (rk.whoosh <= 0) { rk.whoosh = 0.22; A().rocketLoop(rk.x, rk.z); } }
    }
  }

  // ---------- grenades ----------
  R.throwNade = function (kind, owner, x, y, z, vx, vy, vz, fuseLeft) {
    build();
    const n = NADES.find(q => !q.on) || NADES[0];
    n.on = true; n.kind = kind; n.owner = owner; n.rest = false; n.burn = 0; n.emit = 0;
    n.x = x; n.y = y; n.z = z; n.vx = vx; n.vy = vy; n.vz = vz; n.spin = 8 + Math.random() * 6;
    n.fuse = fuseLeft != null ? fuseLeft : VG.WEAPONS[kind].fuse;
    n.m.geometry = kind === 'smoke' ? smokeGeo : fragGeo; n.m.material = nadeMats[kind];
    attach(n.m); n.m.visible = true; n.m.position.set(x, y, z);
    return n;
  };
  function stepNades(dt) {
    const FX = VG.FX, q = FX && FX.quality ? FX.quality() : 1;
    for (const n of NADES) {
      if (!n.on) continue;
      if (n.burn > 0) { // smoke canister: billows until it is spent
        n.burn -= dt; n.emit -= dt;
        if (n.emit <= 0) { n.emit = q === 0 ? 0.5 : 0.24; if (FX) FX.smokeScreen(n.x, n.y, n.z, Math.min(1, 1.3 - n.burn / VG.WEAPONS.smoke.smoke)); }
        if (n.burn <= 0) { n.on = false; n.m.visible = false; }
        continue;
      }
      const sub = dt > 0.02 ? 2 : 1;
      for (let s = 0; s < sub; s++) {
        const hit = R.stepBody(n, dt / sub, worldRay);
        if (hit > 1.2 && A().bounce) A().bounce(n.x, n.z, hit / 8);
        if (hit && inWater(n.x, n.y, n.z)) { n.vx = n.vy = n.vz = 0; n.rest = true; }
      }
      if (!n.rest) { n.m.rotation.x += n.spin * dt; n.m.rotation.y += n.spin * 0.6 * dt; }
      n.m.position.set(n.x, n.y, n.z);
      n.fuse -= dt;
      if (n.fuse <= 0) {
        if (n.kind === 'smoke') {
          const d = VG.WEAPONS.smoke;
          n.burn = d.smoke; n.emit = 0;
          SMOKES.push({ x: n.x, y: n.y, z: n.z, t: 0, life: d.smoke + 6, r: d.radius });
          if (SMOKES.length > 4) SMOKES.shift();
          if (A().hiss) A().hiss(n.x, n.z, 5);
        } else { n.on = false; n.m.visible = false; R.explode(n.x, n.y + 0.1, n.z, VG.WEAPONS[n.kind], n.owner); }
      }
    }
    for (let i = SMOKES.length - 1; i >= 0; i--) { const s = SMOKES[i]; s.t += dt; if (s.t > s.life) SMOKES.splice(i, 1); }
  }
  // does a sight line pass through a smoke screen (for bots)
  R.smokeBlocks = function (ax, ay, az, bx, by, bz) {
    for (const s of SMOKES) {
      const grow = Math.min(1, s.t / 2.5) * Math.min(1, (s.life - s.t) / 4), r = s.r * grow;
      if (r < 1) continue;
      if (R.segSphere(ax, ay, az, bx, by, bz, s.x, s.y + 1.6, s.z, r) >= 0) return true;
    }
    return false;
  };
  R.activeSmokes = () => SMOKES.length;
  R.liveRockets = () => ROCKETS.filter(r => r.on).length;
  R.liveNades = () => NADES.filter(n => n.on).length;

  // arc preview while a grenade is cooking (o: origin, v: velocity) or hide it (null)
  R.preview = function (o, v) {
    build();
    if (!o) { line.visible = false; ring.visible = false; return; }
    attach(line); attach(ring);
    const n = R.simulateArc(o.x, o.y, o.z, v.x, v.y, v.z, worldRay, lineBuf, 0.05, 3);
    line.geometry.setDrawRange(0, n); line.geometry.attributes.position.needsUpdate = true; line.visible = true;
    ring.position.set(lineBuf[(n - 1) * 3], lineBuf[(n - 1) * 3 + 1] + 0.03, lineBuf[(n - 1) * 3 + 2]); ring.visible = true;
  };

  // ---------- pickups (Compound / TDM, offline) ----------
  const deadSeen = new Set();
  let staticT = 2;
  const pickModes = () => { const g = G(); return g && (g.mode === 'ffa' || g.mode === 'tdm') && !g.net && !g.online; };
  R.drop = function (id, x, y, z, life, stat) {
    const g = G(); if (!g || !VG.WEAPONS[id]) return null;
    if (PICKS.length >= 8) { const old = PICKS.findIndex(p => !p.stat); if (old < 0) return null; const o = PICKS.splice(old, 1)[0]; if (o.mesh.parent) o.mesh.parent.remove(o.mesh); }
    const src = VG.buildBotGun(id), mesh = src.group; mesh.scale.setScalar(1.25);
    const glow = new THREE.Mesh(R._glowGeo || (R._glowGeo = new THREE.RingGeometry(0.25, 0.55, 24).rotateX(-Math.PI / 2)),
      R._glowMat || (R._glowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd56a).multiplyScalar(1.6), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })));
    glow.position.y = -0.33; mesh.add(glow);
    const gy = VG.Phys && VG.Phys.groundY ? VG.Phys.groundY(x, z, y + 1) : 0;
    mesh.position.set(x, Math.max(gy, y || 0) + 0.4, z); g.scene.add(mesh);
    const p = { id, x, y: mesh.position.y, z, mesh, t: 0, life: life || 40, stat: !!stat };
    PICKS.push(p); return p;
  };
  function stepPicks(dt) {
    const g = G(), pl = g && g.player;
    R.hint = ''; R.pickTarget = null;
    if (!g) return;
    if (pickModes()) {
      // dead bots drop their gun (always the heavy ones, sometimes the rest)
      for (const b of g.bots) {
        if (b.alive) { deadSeen.delete(b); continue; }
        if (deadSeen.has(b)) continue;
        deadSeen.add(b);
        const id = b.wpn, heavy = id === 'shotgun' || id === 'lmg' || id === 'rpg';
        if (id && (heavy || Math.random() < 0.3)) R.drop(id, b.pos.x, b.pos.y, b.pos.z, 30);
      }
      // a few heavy weapons lie at fixed spots and come back a while after they are taken
      staticT -= dt;
      if (staticT <= 0 && g.spawns && g.spawns.length > 3) {
        staticT = 6;
        const want = ['rpg', 'lmg', 'shotgun'];
        want.forEach((id, i) => {
          if (PICKS.some(p => p.stat && p.slot === i)) return;
          if (R['_cool' + i] > g.now) return;
          const s = g.spawns[Math.floor((i + 0.5) / want.length * g.spawns.length) % g.spawns.length];
          const p = R.drop(id, s[0] + 1.5, 0, s[1] + 1.5, 1e9, true); if (p) p.slot = i;
        });
      }
    }
    for (let i = PICKS.length - 1; i >= 0; i--) {
      const p = PICKS[i]; p.t += dt;
      p.mesh.rotation.y += dt * 1.2; p.mesh.position.y = p.y + Math.sin(p.t * 2.4) * 0.05;
      if (p.t > p.life) { if (p.mesh.parent) p.mesh.parent.remove(p.mesh); PICKS.splice(i, 1); continue; }
      if (!pl || !pl.alive || !pl.giveWeapon) continue;
      const d = Math.hypot(pl.pos.x - p.x, pl.pos.z - p.z);
      if (d > 1.6 || Math.abs(pl.pos.y - p.y) > 2.2) continue;
      const def = VG.WEAPONS[p.id], have = pl.carries(p.id);
      if (have) { // ammo only
        const a = pl.ammo[p.id]; if (a.reserve >= def.reserve * 1.5) continue;
        a.reserve = Math.min(Math.round(def.reserve * 1.5), a.reserve + def.mag * (def.mag < 3 ? 2 : 1));
        take(i, p, '+ ' + def.name + ' AMMO');
      } else if (pl.freeSlot()) { pl.giveWeapon(p.id, true); take(i, p, def.name); }
      else {
        R.pickTarget = p; R.hint = `HOLD [${g.keyLabel ? g.keyLabel('use') : 'F'}] SWAP FOR ${def.name.toUpperCase()}`;
        if (g.input && g.input.pressed && g.input.pressed.KeyE) { const old = pl.giveWeapon(p.id, true); take(i, p, def.name); if (old) R.drop(old, pl.pos.x, pl.pos.y, pl.pos.z, 30); }
      }
    }
  }
  function take(i, p, label) {
    const g = G();
    if (p.mesh.parent) p.mesh.parent.remove(p.mesh);
    PICKS.splice(i, 1);
    if (p.stat) R['_cool' + p.slot] = g.now + 35;
    if (VG.HUD && VG.HUD.popup) VG.HUD.popup(label, 0);
    if (A().magIn) A().magIn();
  }
  R.picks = () => PICKS;

  // ---------- armory (Islands arms counter): economy.js appends these and calls grant() after payment ----------
  VG.ARMORY_ITEMS = [
    { id: 'wpn-pistol-ammo', name: 'Pistol magazines', bn: 'পিস্তলের গুলি', price: 90, ammo: 'pistol' },
    { id: 'wpn-shotgun', name: 'Pump 12G shotgun', bn: 'পাম্প শটগান', price: 1400, weapon: 'shotgun' },
    { id: 'wpn-lmg', name: 'LMG-100 machine gun', bn: 'লাইট মেশিনগান', price: 2600, weapon: 'lmg' },
    { id: 'wpn-rpg', name: 'RPG launcher + 3 rockets', bn: 'রকেট লঞ্চার', price: 4200, weapon: 'rpg' },
    { id: 'wpn-rockets', name: 'Rockets x3', bn: 'রকেট', price: 900, ammo: 'rpg' },
    { id: 'nade-frag', name: 'Frag grenades x2', bn: 'গ্রেনেড', price: 300, grant: { frag: 2 } },
    { id: 'nade-smoke', name: 'Smoke grenade', bn: 'স্মোক গ্রেনেড', price: 180, grant: { smoke: 1 } },
  ];
  for (const it of VG.ARMORY_ITEMS) it.shop = 'arms';
  // returns the message for the shop menu
  R.grant = function (p, it) {
    if (!p || !p.giveWeapon) return '';
    let msg = '';
    if (it.weapon) { p.giveWeapon(it.weapon, true); msg = VG.WEAPONS[it.weapon].name + ' is yours · অস্ত্র কেনা হলো'; }
    if (it.grant) for (const k in it.grant) { const d = VG.WEAPONS[k]; p.nades[k] = Math.min(d.max, (p.nades[k] || 0) + it.grant[k]); msg = 'Grenades packed · গ্রেনেড নেওয়া হলো'; }
    R.save(p);
    return msg;
  };
  // Islands loadout survives reloads and respawns
  const KEY = 'fsg.vanguard.arsenal';
  R.save = function (p) {
    const g = G(); if (!g || g.mode !== 'islands' || !p || !p.prims) return;
    try { localStorage.setItem(KEY, JSON.stringify({ prims: p.prims, nades: p.nades })); } catch (e) { /* private mode */ }
  };
  R.load = function () {
    try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s && Array.isArray(s.prims) ? s : null; } catch (e) { return null; }
  };

  // ---------- per frame (driven from FX.update so it also runs under G._sim) ----------
  R.update = function (dt) {
    const g = G(); if (!g || !g.running) return;
    if (g.now < lastNow - 0.5) R.reset(); // a new match / chapter restarted the clock
    lastNow = g.now;
    if (!(dt > 0)) return;
    if (built) { stepRockets(dt); stepNades(dt); }
    stepPicks(dt);
  };
})();
