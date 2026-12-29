// Deathmatch bots: soldier models plus a state machine (patrol -> investigate -> engage -> take cover).

// ---------- pure animation maths (no THREE, no DOM): tested with node --test ----------
(function (root) {
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const fin = (v, d) => (typeof v === 'number' && isFinite(v) ? v : (d || 0));
  const TAU = Math.PI * 2;
  const LEG = 0.84; // thigh 0.44 + shin 0.40
  const lerp = (a, b, k) => a + (b - a) * k;

  // Two-bone IK: joint position for a root -> target reach of lengths L1, L2, bending toward pole.
  // a, t, pole: {x,y,z}; writes the joint into out and returns it. Unreachable targets clamp to the reach.
  function ik2(a, t, L1, L2, pole, out) {
    out = out || { x: 0, y: 0, z: 0 };
    let dx = t.x - a.x, dy = t.y - a.y, dz = t.z - a.z;
    let d = Math.hypot(dx, dy, dz);
    if (!(d > 1e-6)) { dx = 0; dy = -1; dz = 0; d = 1e-6; }
    dx /= d; dy /= d; dz /= d;
    d = clamp(d, Math.abs(L1 - L2) + 1e-4, L1 + L2 - 1e-4);
    const along = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - along * along));
    // pole component perpendicular to the reach
    let px = fin(pole.x), py = fin(pole.y), pz = fin(pole.z);
    const pd = px * dx + py * dy + pz * dz; px -= dx * pd; py -= dy * pd; pz -= dz * pd;
    let pl = Math.hypot(px, py, pz);
    if (pl < 1e-6) { // pole parallel to the reach: any perpendicular will do
      if (Math.abs(dy) < 0.9) { px = -dz; py = 0; pz = dx; } else { px = 0; py = dz; pz = -dy; }
      pl = Math.hypot(px, py, pz) || 1;
    }
    px /= pl; py /= pl; pz /= pl;
    out.x = a.x + dx * along + px * h; out.y = a.y + dy * along + py * h; out.z = a.z + dz * along + pz * h;
    return out;
  }

  // Pose for one frame from the soldier's state. Model space: x right, y up, -z forward, feet at y = 0.
  // st: { phase, speed, fwd, side, crouch, aim, sprint, lean, pitch, flinch, flinchSide, armed, surrender, dead, time }
  // Returns plain numbers: hip offset/rotation, spine/chest local rotations, head rotation (model space),
  // ankle targets, foot pitch, gun rotation + offset, free-hand targets (relative to each shoulder).
  function pose(st, o) {
    o = o || {};
    st = st || {};
    const speed = clamp(fin(st.speed), 0, 12), crouch = clamp(fin(st.crouch), 0, 1);
    const aim = clamp(fin(st.aim), 0, 1), sprint = clamp(fin(st.sprint), 0, 1) * (1 - aim);
    const lean = clamp(fin(st.lean), -1, 1), pitch = clamp(fin(st.pitch), -1.2, 1.2);
    const flinch = clamp(fin(st.flinch), 0, 1), fs = fin(st.flinchSide) < 0 ? -1 : 1;
    const dead = clamp(fin(st.dead), 0, 1), surr = clamp(fin(st.surrender), 0, 1);
    const armed = st.armed !== false, t = fin(st.time) % 1000, ph = fin(st.phase) % (TAU * 1000);
    let mx = clamp(fin(st.side), -1, 1), mz = -clamp(fin(st.fwd), -1, 1);
    const ml = Math.hypot(mx, mz); if (ml > 1e-4) { mx /= ml; mz /= ml; } else { mx = 0; mz = -1; }
    const amt = clamp(speed / 1.6, 0, 1) * (1 - dead), live = 1 - dead;
    const cycle = 1.1 + 0.2 * speed;
    const A = Math.min(0.36 + 0.08 * sprint, cycle / 4) * amt * (1 - crouch * 0.5);
    const back = mz > 0.3 ? 1 : 0; // backpedal: shorter steps

    // ---- legs: stance slides the foot back, swing lifts it forward ----
    const reach = A * (1 - 0.3 * back);
    const reachDrop = LEG - Math.sqrt(LEG * LEG - Math.pow(reach * 0.97, 2));
    const feet = [o.footL || (o.footL = [0, 0, 0]), o.footR || (o.footR = [0, 0, 0])];
    const pitchF = o.footPitch || (o.footPitch = [0, 0]);
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1;
      let u = ((ph + i * Math.PI) / TAU) % 1; if (u < 0) u += 1;
      let p, lift = 0, fp = 0;
      if (u < 0.5) p = reach * (1 - 4 * u);
      else {
        const w = (u - 0.5) * 2;
        p = -reach + 2 * reach * (0.5 - 0.5 * Math.cos(Math.PI * w));
        lift = Math.sin(Math.PI * w) * (0.08 + 0.1 * sprint) * amt;
        fp = amt * Math.sin(Math.PI * w) * (0.55 * w - 0.6 * (1 - w));
      }
      // crouch: kneel on the right knee, left foot forward
      const kx = crouch * (i ? 0.02 : -0.04), kz = crouch * (i ? 0.34 : -0.3), ky = crouch * (i ? 0.05 : 0);
      feet[i][0] = s * (0.11 + 0.02 * crouch) + mx * p + kx;
      feet[i][1] = 0.08 + lift + ky + dead * 0.02;
      feet[i][2] = mz * p + kz + dead * 0.12 * s;
      pitchF[i] = clamp(fp - (i ? 0.75 : 0) * crouch, -1.2, 1.2);
    }

    // ---- hips ----
    const bob = amt * (0.012 + 0.025 * sprint) * Math.cos(2 * ph);
    o.hipX = 0.014 * amt * Math.sin(ph) - lean * 0.03;
    o.hipY = -(0.015 + reachDrop + crouch * 0.5) + bob - dead * 0.12;
    o.hipZ = 0.04 * crouch + 0.03 * sprint;
    o.hipRx = -0.04 * amt - 0.12 * sprint - 0.2 * crouch;
    o.hipRy = (0.1 * Math.sin(ph) * amt * (1 - aim * 0.6) - 0.3 * aim) * live;
    o.hipRz = 0.04 * amt * Math.cos(ph);

    // ---- spine / chest (local to their parent) ----
    const breath = Math.sin(t * 1.7) * 0.012 * (1 - amt);
    o.spineRx = -0.05 * amt - 0.1 * sprint + 0.08 * crouch + 0.12 * pitch * aim + 0.22 * flinch - 0.25 * dead;
    o.spineRy = (-0.08 * Math.sin(ph) * amt * (1 - aim)) - 0.12 * aim;
    o.spineRz = -lean * 0.2 - o.hipRz * 0.8 + 0.08 * flinch * fs;
    o.chestRx = 0.04 * crouch + 0.2 * pitch * aim + breath + 0.12 * flinch - 0.15 * dead;
    o.chestRy = (-0.06 * Math.sin(ph) * amt * (1 - aim)) - 0.12 * aim;
    o.chestRz = -lean * 0.26 + 0.1 * flinch * fs;

    // ---- head (model space): looks at the aim point, keeps the eyes level-ish while leaning ----
    const totalPitch = o.hipRx + o.spineRx + o.chestRx;
    o.headRx = clamp(pitch * (0.55 + 0.3 * aim) - 0.08 * aim + totalPitch * 0.2 - 0.3 * flinch - 0.5 * dead, -1.2, 1.2);
    o.headRy = (aim ? 0.08 * aim : 0) + 0.15 * flinch * fs + 0.4 * dead * fs + (1 - aim) * (1 - amt) * 0.12 * Math.sin(t * 0.37);
    o.headRz = -lean * 0.3 + 0.25 * dead * fs;

    // ---- gun: shouldered (aim), low ready, sprint carry; rotation in model space, offset from the shoulder pocket ----
    const wA = aim, wS = sprint, wL = Math.max(0, 1 - wA - wS);
    const gbob = amt * (1 - 0.7 * aim);
    o.gunRx = wA * pitch + wL * (-0.55 + pitch * 0.3) + wS * (-0.6) + 0.012 * Math.sin(2 * ph) * gbob + 0.18 * flinch - 1.0 * dead;
    o.gunRy = wL * 0.22 + wS * 0.9 + 0.03 * Math.sin(ph) * gbob + 0.5 * dead;
    o.gunRz = wA * (-lean * 0.35) + wL * 0.1 + wS * 0.6 + 0.9 * dead;
    o.gunX = wL * -0.02 + wS * -0.12 + 0.008 * Math.sin(ph) * gbob;
    o.gunY = wL * -0.06 + wS * -0.16 + 0.01 * Math.sin(2 * ph) * gbob - 0.25 * dead;
    o.gunZ = wL * 0.07 + wS * 0.14 + 0.03 * flinch;
    o.armed = armed;

    // ---- free hands (civilians, unarmed): relative to each shoulder ----
    const swing = 0.2 * amt * Math.cos(ph) * (1 - surr);
    const hl = o.handL || (o.handL = [0, 0, 0]), hr = o.handR || (o.handR = [0, 0, 0]);
    hl[0] = lerp(-0.04, -0.12, surr) - 0.12 * dead; hl[1] = lerp(-0.53 + Math.abs(swing) * 0.25, 0.3, surr); hl[2] = lerp(swing, -0.08, surr);
    hr[0] = lerp(0.04, 0.12, surr) + 0.12 * dead; hr[1] = lerp(-0.53 + Math.abs(swing) * 0.25, 0.3, surr); hr[2] = lerp(-swing, -0.08, surr);
    return o;
  }

  const Pose = { pose, ik2, clamp };
  root.VG = root.VG || {};
  root.VG.SoldierPose = Pose;
  if (typeof module !== 'undefined' && module.exports) module.exports = Pose;
})(typeof window !== 'undefined' ? window : globalThis);

(function () {
  if (typeof window === 'undefined' || typeof THREE === 'undefined') return; // node tests load only the maths above
  const VG = window.VG = window.VG || {};
  const P = VG.Phys, N = VG.Nav, A = VG.Audio;
  const D2R = Math.PI / 180;
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  const SP = VG.SoldierPose;

  // invented callsigns (no names from other games)
  VG.CALLSIGNS = ['Kestrel', 'Monsoon', 'Jackal', 'Viper', 'Reaper', 'Cobra', 'Heron', 'Tusker', 'Havoc', 'Shadow', 'Kilo', 'Rook'];

  // difficulty tables: Recruit, Regular, Veteran
  const DIFF = {
    reaction: [0.7, 0.45, 0.26], aimErr: [4.2, 2.6, 1.5], turn: [4, 6.5, 10], dmg: [0.5, 0.72, 0.92], head: [0.04, 0.1, 0.2],
  };
  // uniform colours (trousers/shirt, carrier/helmet cover) per index; the camo map multiplies them, so they stay light
  const CAMO = [[0x626250, 0x6a6a56], [0x585e4e, 0x50564a], [0x6c6656, 0x787060], [0x55595a, 0x4c5152], [0x655a4c, 0x726656], [0x565e4c, 0x626a56]];
  // team deathmatch: one woodland (olive) and one arid (tan) palette so the sides read apart at a glance
  const TEAM_CAMO = [[0x5f6250, 0x666a55, 'wood'], [0x77705c, 0x7a725e, 'arid']];
  // soft rim light on soldiers so their silhouette reads against the level (lower in the campaign's dark levels)
  const RIM = VG.SOLDIER_RIM = { value: 0.38 };
  const RIM_COL = VG.SOLDIER_RIM_COL = new THREE.Color(0.75, 0.8, 0.85); // [render] VG.Render tints it with the sky
  const RIM_GLSL = '\n\t{ float rf = 1.0 - max(dot(normalize(vViewPosition), normal), 0.0); totalEmissiveRadiance += rimCol * rimStr * rf * rf * rf; }';
  function rim(m) {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.rimStr = RIM; sh.uniforms.rimCol = { value: RIM_COL };
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float rimStr; uniform vec3 rimCol;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + RIM_GLSL);
    };
    m.customProgramCacheKey = () => 'vgSoldierRim';
    return m;
  }
  // cloth: per-vertex tint (rgb) and camo amount (a: 0 plain, 1 camo, 2 camo shirt that takes shirtCol), plus rim
  function cloth(m) {
    const shirt = { value: m.color.clone() };
    m.userData.shirt = shirt;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.rimStr = RIM; sh.uniforms.rimCol = { value: RIM_COL }; sh.uniforms.shirtCol = shirt;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 tint; varying vec4 vTint;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvTint = tint;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float rimStr; uniform vec3 rimCol; uniform vec3 shirtCol; varying vec4 vTint;')
        .replace('#include <map_fragment>', [
          'float isShirt = step(1.5, vTint.a);',
          'diffuseColor.rgb = mix(diffuseColor.rgb, shirtCol, isShirt);',
          '#ifdef USE_MAP',
          '\tvec4 sampledDiffuseColor = texture2D(map, vMapUv);',
          '\tdiffuseColor.rgb *= mix(vec3(1.0), sampledDiffuseColor.rgb, clamp(vTint.a, 0.0, 1.0));',
          '#endif',
          'diffuseColor.rgb *= vTint.rgb;'].join('\n'))
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\tif (vTint.a < -0.5) roughnessFactor = 0.62;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + RIM_GLSL);
    };
    m.customProgramCacheKey = () => 'vgSoldierCloth';
    return m;
  }

  function wrap(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ---------- procedural textures (built lazily, shared by every soldier) ----------
  const texCache = {};
  // tileable value noise on a periodic lattice
  function noiseField(size, cells, seed) {
    const g = new Float32Array(cells * cells);
    let s = seed * 9301 + 49297;
    for (let i = 0; i < g.length; i++) { s = (s * 9301 + 49297) % 233280; g[i] = s / 233280; }
    const out = new Float32Array(size * size), k = cells / size;
    for (let y = 0; y < size; y++) {
      const fy = y * k, y0 = Math.floor(fy), ty = fy - y0, sy = ty * ty * (3 - 2 * ty), y1 = (y0 + 1) % cells;
      for (let x = 0; x < size; x++) {
        const fx = x * k, x0 = Math.floor(fx), tx = fx - x0, sx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % cells;
        const a = g[y0 * cells + x0], b = g[y0 * cells + x1], c = g[y1 * cells + x0], d = g[y1 * cells + x1];
        out[y * size + x] = (a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sy;
      }
    }
    return out;
  }
  function fbm(size, seed) {
    const a = noiseField(size, 6, seed), b = noiseField(size, 12, seed + 7), c = noiseField(size, 24, seed + 13), d = noiseField(size, 48, seed + 29);
    for (let i = 0; i < a.length; i++) a[i] = a[i] * 0.5 + b[i] * 0.28 + c[i] * 0.15 + d[i] * 0.07;
    return a;
  }
  // generic multi-colour camo: colours are multipliers of the material colour (team tone), so one pattern serves many teams
  function camoTex(style, size) {
    const key = 'camo:' + style + size;
    if (texCache[key]) return texCache[key];
    const cv = document.createElement('canvas'); cv.width = cv.height = size;
    const g = cv.getContext('2d'), img = g.createImageData(size, size), px = img.data;
    const seeds = style === 'arid' ? [11, 23, 37] : [5, 17, 31];
    const n1 = fbm(size, seeds[0]), n2 = fbm(size, seeds[1]), n3 = fbm(size, seeds[2]), grain = noiseField(size, size >> 1, 3);
    const pal = style === 'arid'
      ? [[1.0, 0.97, 0.93], [0.86, 0.82, 0.75], [0.7, 0.64, 0.56], [0.52, 0.48, 0.43]]
      : [[1.0, 0.98, 0.93], [0.82, 0.84, 0.75], [0.67, 0.61, 0.53], [0.44, 0.43, 0.39]];
    const th = style === 'arid' ? [0.52, 0.6, 0.66] : [0.5, 0.56, 0.62];
    for (let i = 0; i < size * size; i++) {
      let c = pal[0];
      if (n1[i] > th[0]) c = pal[1];
      if (n2[i] > th[1]) c = pal[2];
      if (n3[i] > th[2]) c = pal[3];
      const f = 0.93 + grain[i] * 0.1;
      px[i * 4] = Math.min(255, c[0] * f * 255); px[i * 4 + 1] = Math.min(255, c[1] * f * 255); px[i * 4 + 2] = Math.min(255, c[2] * f * 255); px[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return (texCache[key] = t);
  }
  // fabric normal map: fine over-under weave plus soft horizontal folds (the canvas spans 25 cm of cloth)
  function weaveNormal() {
    if (texCache.weave !== undefined) return texCache.weave;
    texCache.weave = null;
    try {
      const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S;
      const g = cv.getContext('2d');
      g.fillStyle = '#808080'; g.fillRect(0, 0, S, S);
      // folds: light ridge with a dark trough under it, wavy, wrapping across the tile
      g.filter = 'blur(2px)';
      let sd = 7; const r = () => { sd = (sd * 9301 + 49297) % 233280; return sd / 233280; };
      for (let i = 0; i < 22; i++) {
        const y0 = r() * S, amp = 3 + r() * 8, len = 60 + r() * 180, x0 = r() * S, w = 4 + r() * 9, ph = r() * 6;
        for (const [col, dy] of [['rgba(175,175,175,0.35)', 0], ['rgba(60,60,60,0.35)', w * 0.7]]) {
          g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round';
          for (const ox of [0, -S]) for (const oy of [0, -S, S]) { // copies keep the tile seamless
            g.beginPath();
            for (let k = 0; k <= 20; k++) {
              const x = x0 + ox + len * k / 20, y = y0 + oy + dy + Math.sin(ph + k * 0.5) * amp;
              if (k) g.lineTo(x, y); else g.moveTo(x, y);
            }
            g.stroke();
          }
        }
      }
      g.filter = 'none';
      // weave cells (4 px ~ 4 mm)
      const img = g.getImageData(0, 0, S, S), d = img.data;
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const over = ((x >> 2) + (y >> 2)) & 1, t = over ? (x & 3) / 3 : (y & 3) / 3;
        const v = Math.sin(t * Math.PI) * 26 - 13, i = (y * S + x) * 4;
        d[i] = d[i + 1] = d[i + 2] = Math.max(0, Math.min(255, d[i] + v));
      }
      g.putImageData(img, 0, 0);
      const t = VG.Tex && VG.Tex.normal ? VG.Tex.normal('vgSoldierCloth', 1.6, cv) : null;
      if (t) t.wrapS = t.wrapT = THREE.RepeatWrapping;
      texCache.weave = t;
    } catch (e) { console.warn('[bots] cloth normal', e); }
    return texCache.weave;
  }

  // ---------- soldier model: one skinned mesh per material on a 17-bone skeleton, built once per detail level ----------
  const GLASS = new THREE.MeshStandardMaterial({ color: 0x0c0d0e, roughness: 0.06, metalness: 0.7 });
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  function xf(geo, x, y, z, rx, ry, rz, sx, sy, sz) {
    _e.set(rx || 0, ry || 0, rz || 0); _q.setFromEuler(_e);
    _s.set(sx || 1, sy || sx || 1, sz || sx || 1);
    return geo.applyMatrix4(_m4.compose(_p.set(x, y, z), _q, _s));
  }
  const cyl = (r0, r1, h, seg, open, ts, tl) => new THREE.CylinderGeometry(r0, r1, h, seg || 8, 1, !!open, ts || 0, tl || Math.PI * 2);
  const sph = (r, ws, hs, ts, tl) => new THREE.SphereGeometry(r, LO ? Math.min(ws, 8) : ws, LO ? Math.max(3, Math.min(hs, 6)) : hs, 0, Math.PI * 2, ts || 0, tl || Math.PI);
  // rounded box (soft edges catch light like padded fabric)
  let LO = false; // set while building the gfx 0 model
  function rbox(w, h, d, r) {
    if (LO) return new THREE.BoxGeometry(w, h, d);
    r = Math.min(r || 0.012, w / 2 - 0.001, h / 2 - 0.001);
    const sh = new THREE.Shape(), x = -w / 2, y = -h / 2;
    sh.moveTo(x + r, y); sh.lineTo(x + w - r, y); sh.quadraticCurveTo(x + w, y, x + w, y + r); sh.lineTo(x + w, y + h - r);
    sh.quadraticCurveTo(x + w, y + h, x + w - r, y + h); sh.lineTo(x + r, y + h); sh.quadraticCurveTo(x, y + h, x, y + h - r);
    sh.lineTo(x, y + r); sh.quadraticCurveTo(x, y, x + r, y);
    const gm = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.001, d - r * 2), bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.6, bevelSegments: 1, curveSegments: 2 });
    gm.translate(0, 0, -(d - r * 2) / 2);
    return gm;
  }

  // bones: name, parent, bind position (model space, standing straight, arms hanging)
  const BONES = [
    ['hips', -1, 0, 0.95, 0], ['spine', 0, 0, 1.07, 0], ['chest', 1, 0, 1.27, 0], ['neck', 2, 0, 1.49, 0], ['head', 3, 0, 1.58, 0],
    ['armL', 2, -0.18, 1.44, 0], ['foreL', 5, -0.18, 1.14, 0], ['handL', 6, -0.18, 0.87, 0],
    ['armR', 2, 0.18, 1.44, 0], ['foreR', 8, 0.18, 1.14, 0], ['handR', 9, 0.18, 0.87, 0],
    ['thighL', 0, -0.1, 0.92, 0], ['shinL', 11, -0.1, 0.48, 0], ['footL', 12, -0.1, 0.08, 0],
    ['thighR', 0, 0.1, 0.92, 0], ['shinR', 14, 0.1, 0.48, 0], ['footR', 15, 0.1, 0.08, 0],
  ];
  const HIPS = 0, SPINE = 1, CHEST = 2, NECK = 3, HEAD = 4;
  const ARM = s => (s < 0 ? 5 : 8), FORE = s => (s < 0 ? 6 : 9), HAND = s => (s < 0 ? 7 : 10);
  const THIGH = s => (s < 0 ? 11 : 14), SHIN = s => (s < 0 ? 12 : 15), FOOT = s => (s < 0 ? 13 : 16);

  // accumulates skinned geometry: position, normal, box-projected uv, tint (rgb + camo), skin index/weight
  class Builder {
    constructor() { this.pos = []; this.nor = []; this.uv = []; this.tint = []; this.si = []; this.sw = []; this.idx = []; this.n = 0; }
    // o.w: bone index | [[bone, w], ...] ; o.wv: per-vertex weight lists ; o.tint: [r,g,b] ; o.camo: 0 | 1 | 2
    add(geo, o) {
      if (!geo.attributes.normal) geo.computeVertexNormals();
      const p = geo.attributes.position, nr = geo.attributes.normal, cnt = p.count, base = this.n;
      const tn = o.tint || [1, 1, 1], camo = o.camo === undefined ? 1 : o.camo;
      for (let i = 0; i < cnt; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = nr.getX(i), ny = nr.getY(i), nz = nr.getZ(i);
        this.pos.push(x, y, z); this.nor.push(nx, ny, nz);
        const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
        if (ax >= ay && ax >= az) this.uv.push(z * 4, y * 4); else if (ay >= az) this.uv.push(x * 4, z * 4); else this.uv.push(x * 4, y * 4);
        this.tint.push(tn[0], tn[1], tn[2], camo);
        let w = o.wv ? o.wv[i] : o.w;
        if (typeof w === 'number') w = [[w, 1]];
        const a = w[0], b = w[1] || [a[0], 0];
        const tot = a[1] + b[1] || 1;
        this.si.push(a[0], b[0], 0, 0); this.sw.push(a[1] / tot, b[1] / tot, 0, 0);
      }
      if (geo.index) for (let i = 0; i < geo.index.count; i++) this.idx.push(base + geo.index.getX(i));
      else for (let i = 0; i < cnt; i++) this.idx.push(base + i);
      this.n += cnt;
      geo.dispose();
      return this;
    }
    build() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
      g.setAttribute('tint', new THREE.Float32BufferAttribute(this.tint, 4));
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
      g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
      g.setIndex(this.idx);
      g.computeBoundingSphere();
      return g;
    }
  }
  // lofted tube along y through elliptical rings [x, y, z, rx, rz, weights]; pw > 2 squares the section off
  function loft(rings, seg, pw, capTop, capBot) {
    const pos = [], wv = [], idx = [], e = 2 / (pw || 2);
    for (const r of rings) {
      for (let j = 0; j < seg; j++) {
        const a = j / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        pos.push(r[0] + r[3] * Math.sign(c) * Math.pow(Math.abs(c), e), r[1], r[2] + r[4] * Math.sign(s) * Math.pow(Math.abs(s), e));
        wv.push(r[5]);
      }
    }
    const up = rings[1][1] > rings[0][1];
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < seg; j++) {
      const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, d = b + seg;
      if (up) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
    }
    const cap = (ri, top) => { // fan around a centre vertex; top = the end with the larger y
      const r = rings[ri], ci = pos.length / 3; pos.push(r[0], r[1], r[2]); wv.push(r[5]);
      for (let j = 0; j < seg; j++) { const a = ri * seg + j, b = ri * seg + (j + 1) % seg; if (top) idx.push(ci, b, a); else idx.push(ci, a, b); }
    };
    const iTop = up ? rings.length - 1 : 0, iBot = up ? 0 : rings.length - 1;
    if (capTop) cap(iTop, true);
    if (capBot) cap(iBot, false);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return { g, wv };
  }
  const W = (a, wa, b) => (b === undefined ? [[a, 1]] : [[a, wa], [b, 1 - wa]]);

  const SOLDIER = {};
  function soldierGeo(hi) {
    const key = hi ? 'hi' : 'lo';
    if (SOLDIER[key]) return SOLDIER[key];
    LO = !hi;
    const seg = hi ? 12 : 6, sseg = hi ? 13 : 8;
    const body = new Builder(), skin = new Builder(), kit = new Builder(), band = new Builder(), hband = new Builder(), lens = new Builder();
    const add = (B, lo, o) => B.add(lo.g, Object.assign({ wv: lo.wv }, o));
    const BOOT = [0.1, 0.085, 0.07], SOLE = [0.045, 0.042, 0.04], DARK = [0.12, 0.115, 0.1], BLACK = [0.05, 0.05, 0.05];
    const GLOVE = [0.075, 0.07, 0.062], KNIT = [0.13, 0.13, 0.11], PAD = [0.09, 0.09, 0.08], HAIR = [0.035, 0.028, 0.024];

    // ---- trousers, pelvis, shirt (camo uniform) ----
    add(body, loft([[0, 0.885, 0.0, 0.11, 0.085, W(HIPS)], [0, 0.93, 0, 0.162, 0.114, W(HIPS)], [0, 1.0, 0, 0.172, 0.122, W(HIPS)], [0, 1.08, 0, 0.165, 0.115, W(HIPS, 0.6, SPINE)]], seg, 2.4, false, true), { camo: 1 });
    for (const s of [-1, 1]) {
      const T = THIGH(s), S = SHIN(s), x = s * 0.1;
      add(body, loft([
        [x, 0.98, 0, 0.098, 0.105, W(HIPS, 0.6, T)], [x, 0.9, 0, 0.097, 0.103, W(T, 0.85, HIPS)], [x, 0.78, -0.004, 0.089, 0.095, W(T)],
        [x * 0.98, 0.64, -0.004, 0.076, 0.082, W(T)], [x * 0.96, 0.54, -0.006, 0.065, 0.072, W(T)], [x * 0.96, 0.49, -0.004, 0.061, 0.067, W(T, 0.5, S)],
        [x * 0.96, 0.44, 0, 0.06, 0.066, W(S, 0.85, T)], [x * 0.97, 0.36, 0.01, 0.062, 0.07, W(S)], [x, 0.26, 0.008, 0.055, 0.06, W(S)],
        [x, 0.18, 0, 0.052, 0.056, W(S)], [x, 0.135, 0, 0.056, 0.06, W(S, 0.7, FOOT(s))]], seg, 2), { camo: 1 });
      // cargo pocket with a flap
      body.add(xf(rbox(0.032, 0.15, 0.12, 0.012), s * 0.185, 0.73, 0.0, 0, 0, s * 0.06), { w: T, camo: 1, tint: [0.93, 0.93, 0.93] });
      if (hi) body.add(xf(rbox(0.036, 0.035, 0.125, 0.01), s * 0.188, 0.81, 0.0, 0, 0, s * 0.06), { w: T, camo: 1, tint: [0.85, 0.85, 0.85] });
      // boots: shaft, foot, toe cap, sole with a heel
      const F = FOOT(s);
      add(body, loft([[x, 0.2, 0.004, 0.06, 0.066, W(S, 0.6, F)], [x, 0.13, 0.004, 0.06, 0.068, W(F, 0.7, S)], [x, 0.06, 0.004, 0.058, 0.07, W(F)]], seg, 2.2, true, false), { tint: BOOT, camo: -1 });
      body.add(xf(rbox(0.098, 0.075, 0.22, 0.03), x, 0.05, -0.055), { w: F, tint: BOOT, camo: -1 });
      if (hi) body.add(xf(sph(0.05, 10, 6, 0, Math.PI / 2), x, 0.03, -0.155, 0, 0, 0, 0.98, 0.95, 1.1), { w: F, tint: BOOT, camo: -1 });
      body.add(xf(rbox(0.108, 0.028, 0.272, 0.01), x, 0.014, -0.06), { w: F, tint: SOLE, camo: -1 });
    }
    add(body, loft([[0, 1.06, 0, 0.162, 0.112, W(SPINE, 0.7, HIPS)], [0, 1.16, 0, 0.155, 0.108, W(SPINE)], [0, 1.26, -0.004, 0.164, 0.112, W(SPINE, 0.5, CHEST)],
      [0, 1.35, -0.006, 0.172, 0.118, W(CHEST)], [0, 1.42, -0.004, 0.17, 0.112, W(CHEST)], [0, 1.475, 0.002, 0.135, 0.096, W(CHEST)], [0, 1.515, 0.006, 0.07, 0.064, W(CHEST, 0.5, NECK)]], seg, 2.3), { camo: 2 });
    // collar
    add(body, loft([[0, 1.5, 0.006, 0.085, 0.075, W(CHEST, 0.6, NECK)], [0, 1.545, 0.01, 0.07, 0.064, W(NECK)]], seg, 2), { camo: 2, tint: [0.9, 0.9, 0.9] });
    // sleeves: deltoid -> elbow -> cuff
    for (const s of [-1, 1]) {
      const U = ARM(s), F = FORE(s), x = s * 0.18, y = 1.44;
      add(body, loft([
        [x - s * 0.035, y + 0.065, 0, 0.045, 0.056, W(CHEST, 0.7, U)], [x - s * 0.008, y + 0.025, 0, 0.058, 0.059, W(U, 0.5, CHEST)], [x, y - 0.04, 0, 0.058, 0.059, W(U)],
        [x, y - 0.12, 0, 0.051, 0.053, W(U)], [x, y - 0.22, 0, 0.045, 0.047, W(U)], [x, y - 0.28, 0, 0.042, 0.044, W(U, 0.7, F)], [x, y - 0.3, 0.002, 0.042, 0.044, W(U, 0.5, F)],
        [x, y - 0.33, 0.002, 0.043, 0.045, W(F, 0.8, U)], [x, y - 0.42, 0, 0.041, 0.041, W(F)], [x, y - 0.51, 0, 0.036, 0.037, W(F)], [x, y - 0.55, 0, 0.039, 0.041, W(F)]], seg, 2), { camo: 2 });
      // flag-free team band on the upper arm
      add(band, loft([[x, y - 0.06, 0, 0.063, 0.064, W(U)], [x, y - 0.11, 0, 0.059, 0.06, W(U)]], seg, 2), { camo: 0 });
    }
    // belt + buckle
    add(body, loft([[0, 1.04, 0, 0.178, 0.127, W(HIPS, 0.5, SPINE)], [0, 1.085, 0, 0.176, 0.124, W(HIPS, 0.4, SPINE)]], seg, 2.4), { tint: DARK, camo: 0 });
    body.add(xf(rbox(0.06, 0.04, 0.02, 0.006), 0, 1.062, -0.128), { w: HIPS, tint: BLACK, camo: 0 });
    // hair (hidden under helmet/balaclava; shows on civilians)
    body.add(xf(sph(0.104, sseg, 8, 0, Math.PI * 0.42), 0, 1.668, 0.012, -0.35, 0, 0, 0.9, 1.08, 1.04), { w: HEAD, tint: HAIR, camo: 0 });

    // ---- skin: neck, head, ears, hands ----
    add(skin, loft([[0, 1.47, 0.01, 0.052, 0.05, W(NECK, 0.7, CHEST)], [0, 1.55, 0.01, 0.054, 0.052, W(NECK)], [0, 1.62, 0.0, 0.056, 0.056, W(HEAD, 0.6, NECK)]], seg, 2), { camo: 0 });
    skin.add(xf(sph(0.1, sseg, 12), 0, 1.672, 0.008, 0, 0, 0, 0.82, 1.05, 0.95), { w: HEAD, camo: 0 });
    skin.add(xf(sph(0.064, sseg, 8), 0, 1.612, -0.012, 0, 0, 0, 0.95, 0.85, 0.95), { w: HEAD, camo: 0 }); // jaw
    skin.add(xf(rbox(0.02, 0.04, 0.026, 0.008), 0, 1.652, -0.09, -0.3), { w: HEAD, camo: 0 }); // nose
    if (hi) skin.add(xf(sph(0.012, 6, 4), 0, 1.637, -0.096, 0, 0, 0, 1.4, 0.8, 1), { w: HEAD, camo: 0, tint: [0.92, 0.88, 0.86] }); // nose tip
    skin.add(xf(sph(0.016, 8, 4), 0, 1.613, -0.083, 0, 0, 0, 1.5, 0.45, 0.8), { w: HEAD, camo: 0, tint: [0.62, 0.45, 0.42] }); // lips
    for (const s of [-1, 1]) {
      skin.add(xf(sph(0.026, 8, 6), s * 0.083, 1.665, 0.012, 0, 0, 0, 0.45, 1, 0.75), { w: HEAD, camo: 0 }); // ears
      skin.add(xf(sph(0.011, 8, 6), s * 0.032, 1.68, -0.078), { w: HEAD, camo: 0, tint: [0.9, 0.86, 0.8] }); // eye white
      skin.add(xf(sph(0.0065, 6, 4), s * 0.032, 1.68, -0.088), { w: HEAD, camo: 0, tint: [0.03, 0.02, 0.015] }); // iris
      skin.add(xf(rbox(0.03, 0.007, 0.012, 0.003), s * 0.033, 1.697, -0.084, 0, 0, -s * 0.12), { w: HEAD, camo: 0, tint: [0.06, 0.05, 0.045] }); // brow
      if (hi) skin.add(xf(sph(0.016, 6, 4), s * 0.038, 1.643, -0.07, 0, 0, 0, 1.2, 0.8, 0.8), { w: HEAD, camo: 0 }); // cheekbone
    }
    // hands hang palm-in at the wrist joint (x = +-0.18, y = 0.87); gloves are a slightly larger copy in the kit
    const hand = (B, s, k, tn) => {
      const H = HAND(s), x = s * 0.18, y = 0.87, pin = -s; // palm faces the body
      B.add(xf(rbox(0.03 * k, 0.075 * k, 0.075 * k, 0.011), x, y - 0.045, 0), { w: H, tint: tn, camo: 0 });
      B.add(xf(rbox(0.03 * k, 0.06 * k, 0.07 * k, 0.011), x + pin * 0.01, y - 0.1, 0.0, 0, 0, pin * 0.35), { w: H, tint: tn, camo: 0 });
      B.add(xf(cyl(0.012 * k, 0.011 * k, 0.06, 6), x + pin * 0.016, y - 0.045, -0.047, -0.5, 0, pin * 0.3), { w: H, tint: tn, camo: 0 });
    };
    for (const s of [-1, 1]) hand(skin, s, 1, [1, 1, 1]);

    // ---- kit: plate carrier, pouches, radio, hydration carrier, pads, gloves (hidden on civilians) ----
    add(kit, loft([[0, 1.12, 0.004, 0.186, 0.134, W(SPINE)], [0, 1.2, 0.0, 0.188, 0.135, W(SPINE, 0.6, CHEST)], [0, 1.29, -0.004, 0.194, 0.136, W(CHEST, 0.8, SPINE)]], seg, 2.4), { camo: 1 });
    kit.add(xf(rbox(0.3, 0.32, 0.056, 0.03), 0, 1.33, -0.146, -0.05), { w: CHEST, camo: 1 });
    kit.add(xf(rbox(0.3, 0.34, 0.056, 0.03), 0, 1.33, 0.14, 0.03), { w: CHEST, camo: 1 });
    for (const s of [-1, 1]) {
      kit.add(xf(rbox(0.07, 0.03, 0.3, 0.012), s * 0.105, 1.5, -0.004, 0, 0, s * -0.12), { w: CHEST, camo: 1, tint: [0.92, 0.92, 0.92] });
      kit.add(xf(cyl(0.036, 0.036, 0.1, hi ? 10 : 6), s * 0.192, 1.18, -0.05), { w: SPINE, camo: 1 }); // side pouches
    }
    for (const x of [-0.088, 0, 0.088]) {
      kit.add(xf(rbox(0.076, 0.12, 0.05, 0.012), x, 1.215, -0.198), { w: CHEST, camo: 1, tint: [0.96, 0.96, 0.96] });
      kit.add(xf(rbox(0.058, 0.05, 0.026, 0.008), x, 1.29, -0.196), { w: CHEST, tint: BLACK, camo: 0 }); // magazine
      if (hi) kit.add(xf(rbox(0.07, 0.018, 0.052, 0.006), x, 1.28, -0.2), { w: CHEST, tint: [0.12, 0.12, 0.1], camo: 0 }); // bungee retention
    }
    kit.add(xf(rbox(0.18, 0.09, 0.03, 0.01), 0, 1.405, -0.188), { w: CHEST, camo: 1, tint: [0.9, 0.9, 0.9] }); // admin pouch
    if (hi) kit.add(xf(rbox(0.06, 0.012, 0.004, 0.002), 0.04, 1.42, -0.205), { w: CHEST, tint: [0.25, 0.25, 0.22], camo: 0 }); // blank velcro patch
    kit.add(xf(rbox(0.07, 0.13, 0.05, 0.012), -0.12, 1.34, 0.19), { w: CHEST, camo: 1 }); // radio pouch
    kit.add(xf(rbox(0.058, 0.045, 0.045, 0.01), -0.12, 1.425, 0.19), { w: CHEST, tint: [0.1, 0.1, 0.1], camo: 0 }); // radio
    kit.add(xf(cyl(0.005, 0.004, 0.34, 4), -0.13, 1.6, 0.2, 0.08, 0, 0.1), { w: CHEST, tint: BLACK, camo: 0 }); // antenna
    if (hi) kit.add(xf(cyl(0.006, 0.006, 0.22, 4), -0.06, 1.47, 0.02, 0.6, 0, 0.9), { w: CHEST, tint: BLACK, camo: 0 }); // PTT cable
    kit.add(xf(rbox(0.2, 0.26, 0.045, 0.016), 0.035, 1.31, 0.188), { w: CHEST, camo: 1, tint: [0.94, 0.94, 0.94] }); // hydration carrier
    if (hi) kit.add(xf(cyl(0.018, 0.018, 0.13, 6), 0.1, 1.46, -0.13, 0.15), { w: CHEST, tint: [0.12, 0.1, 0.09], camo: 0 }); // tourniquet on the strap
    kit.add(xf(rbox(0.16, 0.08, 0.06, 0.016), 0.0, 1.1, 0.16), { w: HIPS, camo: 1 }); // butt pack
    for (const s of [-1, 1]) {
      kit.add(xf(rbox(0.105, 0.12, 0.045, 0.02), s * 0.098, 0.485, -0.072, -0.1), { w: SHIN(s), tint: PAD, camo: -1 }); // knee pads
      if (hi) kit.add(xf(rbox(0.11, 0.022, 0.13, 0.006), s * 0.098, 0.44, -0.005), { w: SHIN(s), tint: BLACK, camo: 0 }); // strap
      kit.add(xf(sph(0.045, 8, 6), s * 0.18, 1.14, 0.04, 0, 0, 0, 1.05, 1.2, 0.7), { w: FORE(s), tint: PAD, camo: -1 }); // elbow pads
      hand(kit, s, 1.13, GLOVE);
      kit.add(xf(cyl(0.045, 0.043, 0.05, seg), s * 0.18, 0.875, 0), { w: HAND(s), tint: GLOVE, camo: -1 }); // glove cuff
    }

    // ---- helmet: cover, rails, NVG mount, headset, balaclava, goggles (hidden for civilians/insurgents) ----
    // helmet set, three faces: 0 balaclava over the lower face, 1 shemagh round the neck, 2 bare face; goggles ride on the helmet
    const hy = 1.69, hz = 0.005;
    const helmets = [0, 1, 2].map(face => {
      const H = new Builder();
      H.add(xf(sph(0.126, sseg + 2, 9, 0, Math.PI * 0.5), 0, hy - 0.004, hz + 0.004, -0.1, 0, 0, 1, 0.86, 1.08), { w: HEAD, camo: 1 });
      H.add(xf(cyl(0.128, 0.13, 0.018, sseg, true), 0, hy - 0.006, hz + 0.004, -0.1, 0, 0, 1, 1, 1.08), { w: HEAD, camo: 1, tint: [0.8, 0.8, 0.8] });
      for (const s of [-1, 1]) {
        H.add(xf(rbox(0.014, 0.022, 0.13, 0.005), s * 0.126, hy + 0.008, 0.014), { w: HEAD, tint: DARK, camo: -1 }); // rails
        H.add(xf(cyl(0.04, 0.042, 0.032, hi ? 14 : 8), s * 0.106, 1.656, 0.012, 0, 0, Math.PI / 2), { w: HEAD, tint: [0.08, 0.08, 0.075], camo: -1 }); // ear cups
        if (hi) H.add(xf(rbox(0.012, 0.012, 0.075, 0.004), s * 0.112, 1.705, 0.012, 0, 0, 0), { w: HEAD, tint: [0.08, 0.08, 0.075], camo: -1 }); // cup arms
      }
      H.add(xf(rbox(0.045, 0.038, 0.016, 0.006), 0, hy + 0.05, -0.132, -0.4), { w: HEAD, tint: [0.08, 0.08, 0.08], camo: -1 }); // NVG shroud (no device)
      if (hi) H.add(xf(rbox(0.07, 0.01, 0.05, 0.004), 0, hy + 0.104, 0.012), { w: HEAD, tint: [0.22, 0.22, 0.19], camo: 0 }); // velcro
      H.add(xf(rbox(0.06, 0.035, 0.025, 0.008), 0, hy + 0.035, 0.13, 0.45), { w: HEAD, tint: [0.12, 0.12, 0.1], camo: 0 }); // battery pouch
      if (hi && face !== 1) H.add(xf(cyl(0.0035, 0.0035, 0.08, 4), 0.07, 1.61, -0.07, 0.2, 0.8, 1.4), { w: HEAD, tint: BLACK, camo: -1 }); // boom mic
      // goggles pushed up on the helmet front: frame + strap
      H.add(xf(cyl(0.131, 0.131, 0.042, sseg, true, Math.PI - 0.95, 1.9), 0, hy + 0.045, hz + 0.004, 0.3, 0, 0, 1, 1, 1.08), { w: HEAD, tint: [0.07, 0.07, 0.065], camo: -1 });
      H.add(xf(cyl(0.129, 0.129, 0.016, sseg, true), 0, hy + 0.045, hz + 0.004, 0.3, 0, 0, 1, 1, 1.08), { w: HEAD, tint: [0.1, 0.1, 0.09], camo: 0 });
      if (face === 0) { // balaclava: lower face and neck, eyes and nose bridge open
        H.add(xf(new THREE.SphereGeometry(0.104, sseg, LO ? 5 : 8, Math.PI * 1.5 + 0.9, Math.PI * 2 - 1.8, 0, Math.PI * 0.6), 0, 1.668, 0.008, 0, 0, 0, 0.87, 1.1, 1.01), { w: HEAD, tint: KNIT, camo: 0 }); // back and sides of the head
        H.add(xf(sph(0.104, sseg, 8, Math.PI * 0.56, Math.PI * 0.44), 0, 1.668, 0.008, 0, 0, 0, 0.86, 1.1, 1.0), { w: HEAD, tint: KNIT, camo: 0 });
        H.add(xf(sph(0.074, sseg, 6, Math.PI * 0.4, Math.PI * 0.6), 0, 1.612, -0.012, 0, 0, 0, 1.0, 0.9, 1.0), { w: HEAD, tint: KNIT, camo: 0 });
        add(H, loft([[0, 1.46, 0.01, 0.062, 0.06, W(NECK, 0.6, CHEST)], [0, 1.55, 0.01, 0.06, 0.058, W(NECK)], [0, 1.62, 0.004, 0.064, 0.064, W(HEAD, 0.6, NECK)]], seg, 2), { tint: KNIT, camo: 0 });
      } else if (face === 1) { // shemagh wrapped round the neck
        const SH = [0.5, 0.45, 0.36];
        add(H, loft([[0, 1.47, 0.012, 0.085, 0.08, W(NECK, 0.5, CHEST)], [0, 1.52, 0.006, 0.09, 0.085, W(NECK)], [0, 1.575, 0.0, 0.08, 0.078, W(NECK, 0.5, HEAD)], [0, 1.6, 0.0, 0.066, 0.066, W(HEAD, 0.6, NECK)]], seg, 2, true), { tint: SH, camo: 0 });
        H.add(xf(sph(0.05, 8, 5), 0.0, 1.49, 0.07, 0.4, 0, 0, 1.2, 0.8, 0.6), { w: NECK, tint: SH, camo: 0 }); // knot
      }
      return H.build();
    });
    lens.add(xf(cyl(0.134, 0.134, 0.032, sseg, true, Math.PI - 0.8, 1.6), 0, hy + 0.045, hz + 0.004, 0.3, 0, 0, 1, 1, 1.08), { w: HEAD, camo: 0 });
    // ID band round the helmet in the team colour
    hband.add(xf(cyl(0.129, 0.129, 0.016, sseg, true), 0, hy + 0.062, hz + 0.004, -0.1, 0, 0, 1, 1, 1.08), { w: HEAD, camo: 0 });
    LO = false;
    return (SOLDIER[key] = { body: body.build(), skin: skin.build(), kit: kit.build(), helmets, band: band.build(), hband: hband.build(), lens: lens.build() });
  }

  VG._soldierGeo = soldierGeo; // dev: geometry stats

  // bot guns: the shared third-person gun, merged per material (about 29 meshes -> 6) and cached
  const gunCache = {};
  function mergedGun(id) {
    if (!gunCache[id]) {
      const src = VG.buildBotGun(id), g = src.group, groups = new Map();
      g.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(g.matrixWorld).invert();
      g.traverse(o => {
        if (!o.isMesh) return;
        const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
        let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        geo.applyMatrix4(m);
        if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
        if (!groups.has(o.material)) groups.set(o.material, []);
        groups.get(o.material).push(geo);
      });
      const parts = [];
      for (const [mat, list] of groups) {
        let n = 0; for (const q of list) n += q.attributes.position.count;
        const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
        let k = 0;
        for (const q of list) { pos.set(q.attributes.position.array, k * 3); nor.set(q.attributes.normal.array, k * 3); uv.set(q.attributes.uv.array, k * 2); k += q.attributes.position.count; q.dispose(); }
        const out = new THREE.BufferGeometry();
        out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        out.computeBoundingSphere();
        parts.push({ geo: out, mat });
      }
      gunCache[id] = { parts, muzzle: src.muzzle.position.clone() };
    }
    const c = gunCache[id], group = new THREE.Group();
    for (const p of c.parts) { const m = new THREE.Mesh(p.geo, p.mat); m.castShadow = !p.mat.transparent; group.add(m); }
    const muzzle = new THREE.Object3D(); muzzle.position.copy(c.muzzle); group.add(muzzle);
    return { group, muzzle };
  }
  function botGun(id) {
    try { return mergedGun(id); } catch (e) { console.warn('[bots] gun merge', e); return VG.buildBotGun(id); }
  }
  // where the hands go on each gun (gun space: origin at the grip, muzzle along -z), and the butt for the shoulder
  const GUN_FIT = { ar: { hz: -0.33, hy: -0.02, butt: 0.25 }, smg: { hz: -0.29, hy: -0.03, butt: 0.22 }, sniper: { hz: -0.36, hy: -0.035, butt: 0.33 },
    shotgun: { hz: -0.28, hy: -0.0, butt: 0.33 }, lmg: { hz: -0.33, hy: -0.01, butt: 0.37 }, pistol: { hz: -0.06, hy: -0.06, butt: 0.02 }, rpg: { hz: -0.27, hy: 0.06, butt: 0.3 } };

  // pose scratch
  const SPHERE = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.1);
  const qH = new THREE.Quaternion(), qS = new THREE.Quaternion(), qC = new THREE.Quaternion(), qN = new THREE.Quaternion(), qHd = new THREE.Quaternion();
  const qG = new THREE.Quaternion(), qU = new THREE.Quaternion(), qF = new THREE.Quaternion(), qHand = new THREE.Quaternion(), qT = new THREE.Quaternion(), qSh = new THREE.Quaternion(), qFt = new THREE.Quaternion();
  const qInv = new THREE.Quaternion(), qL = new THREE.Quaternion();
  const vH = new THREE.Vector3(), vS = new THREE.Vector3(), vC = new THREE.Vector3(), vSh = new THREE.Vector3(), vW = new THREE.Vector3(), vE = new THREE.Vector3(), vT = new THREE.Vector3();
  const vJ = new THREE.Vector3(), vK = new THREE.Vector3(), vF = new THREE.Vector3(), vPole = new THREE.Vector3(), vG = new THREE.Vector3(), vTmp = new THREE.Vector3();
  const bx = new THREE.Vector3(), by = new THREE.Vector3(), bz = new THREE.Vector3(), mB = new THREE.Matrix4(), eTmp = new THREE.Euler();
  const Q_GRIP_R = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
  const Q_GRIP_L = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 2.0));
  const POSE = {}, ST = {};
  function qe(q, x, y, z) { return q.setFromEuler(eTmp.set(x, y, z, 'YXZ')); }
  // limb orientation: bone +y points from child back to the joint (from - to); z toward/away from the bend pole
  function basis(q, fx, fy, fz, pole, sign) {
    by.set(fx, fy, fz); if (by.lengthSq() < 1e-10) by.set(0, 1, 0); by.normalize();
    bz.copy(pole).addScaledVector(by, -pole.dot(by));
    if (bz.lengthSq() < 1e-8) bz.set(0, 0, 1).addScaledVector(by, -by.z);
    bz.normalize().multiplyScalar(sign);
    bx.crossVectors(by, bz).normalize(); bz.crossVectors(bx, by);
    return q.setFromRotationMatrix(mB.makeBasis(bx, by, bz));
  }
  const local = (out, parentQ, q) => out.copy(qInv.copy(parentQ).invert()).multiply(q);

  class Bot {
    constructor(game, name, team, idx) {
      this.game = game; this.name = name; this.team = team; this.isPlayer = false;
      this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3();
      this.radius = 0.35; this.height = 1.8; this.onGround = false; this.stepUp = 0;
      this.kills = 0; this.deaths = 0; this.score = 0; this.streak = 0;
      this.alive = false; this.health = 100; this.lastHit = -99; this.lastFired = -99;
      this.walk = 0; this.stepT = 0; this.stepUp = 0; // animation state (network players never run the bot spawn code)
      this.buildModel(idx);
      this.resetAnim();
    }

    buildModel(idx) {
      const g = this.game, gfx = +(g.settings && g.settings.gfx), hi = !(gfx === 0);
      const tdm = g.mode === 'tdm', tc = TEAM_CAMO[this.team === 0 ? 0 : 1];
      const [pants, vest] = tdm ? tc : CAMO[idx % CAMO.length];
      const style = tdm ? tc[2] : (idx % 2 ? 'arid' : 'wood');
      const camo = camoTex(style, hi ? 512 : 256), weave = hi ? weaveNormal() : null;
      const fabric = (col, rough) => {
        const o = { color: col, roughness: rough, metalness: 0, map: camo };
        if (weave) { o.normalMap = weave; o.normalScale = new THREE.Vector2(0.7, 0.7); }
        return cloth(new THREE.MeshStandardMaterial(o));
      };
      const mPants = fabric(pants, 0.93), mVest = fabric(vest, 0.86);
      mPants.userData.shirt.value.setHex(pants).multiplyScalar(1.04);
      const mSkin = cloth(new THREE.MeshStandardMaterial({ color: [0x9c6b4c, 0x7a5038, 0xb07c5a, 0x8d5f43, 0x6b4630][idx % 5], roughness: 0.58 }));
      mSkin.userData.sss = 'skin'; // [render] VG.MatFX subsurface scattering
      const teamCol = tdm ? (this.team === 0 ? 0x2f8fe0 : 0xd8352a) : 0x9a2a20;
      const mBand = new THREE.MeshStandardMaterial({ color: teamCol, roughness: 0.6, emissive: teamCol, emissiveIntensity: 0.45 });
      const G = soldierGeo(hi);
      const root = new THREE.Group();
      // skeleton
      const bones = BONES.map(([name]) => { const b = new THREE.Bone(); b.name = name; return b; });
      BONES.forEach(([, parent, x, y, z], i) => {
        if (parent < 0) { bones[i].position.set(x, y, z); root.add(bones[i]); return; }
        const pb = BONES[parent]; bones[i].position.set(x - pb[2], y - pb[3], z - pb[4]); bones[parent].add(bones[i]);
      });
      root.updateMatrixWorld(true);
      const skel = new THREE.Skeleton(bones);
      const ident = new THREE.Matrix4();
      const mesh = (parent, geo, m, shadow) => {
        const o = new THREE.SkinnedMesh(geo, m); o.bind(skel, ident); o.boundingSphere = SPHERE;
        o.castShadow = shadow !== false; parent.add(o); return o;
      };
      this.kit = [];
      mesh(root, G.body, mPants); mesh(root, G.skin, mSkin);
      this.bandMesh = mesh(root, G.band, mBand);
      this.kit.push(mesh(root, G.kit, mVest));
      // helmet kit: cover, NVG, headset, balaclava, goggles (hidden as one for civilians and insurgents)
      const helmet = new THREE.Group(); root.add(helmet);
      mesh(helmet, G.helmets[idx % 3], mVest); mesh(helmet, G.hband, mBand); mesh(helmet, G.lens, GLASS, false);
      this.helmet = helmet; this.mats = { pants: mPants, vest: mVest, skin: mSkin, band: mBand };
      this.bones = bones; this.skel = skel;
      // guns ride on a rig placed every frame; the hands are solved onto them
      this.gunRig = new THREE.Object3D(); root.add(this.gunRig);
      this.guns = {};
      for (const id of VG.WEAPON_ORDER) {
        const gm = botGun(id);
        this.gunRig.add(gm.group); gm.group.visible = false;
        this.guns[id] = gm;
      }
      // ally name tag (TDM)
      if (g.mode === 'tdm' && this.team === g.player.team) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: VG.Tex.label(this.name, '#5cc2ff'), depthTest: false, transparent: true }));
        sp.scale.set(1.2, 0.3, 1); sp.position.y = 2.15; sp.renderOrder = 5; root.add(sp);
      }
      root.visible = false;
      g.scene.add(root);
      this.model = root;
    }

    resetAnim() {
      this.phase = 0; this.spdS = 0; this.aimS = 0; this.sprintS = 0; this.leanS = 0; this.flinchT = 0; this.flinchSide = 1;
      this._lh = this.lastHit; this.deadK = 0;
    }

    spawn(x, z, yaw) {
      this.pos.set(x, 0, z); this.vel.set(0, 0, 0);
      this.health = 100; this.alive = true; this.lastHit = -99; this.streak = 0;
      this.yaw = this.aimYaw = yaw; this.aimPitch = 0; this.height = 1.8;
      const r = Math.random();
      this.wpn = r < 0.36 ? 'ar' : r < 0.62 ? 'smg' : r < 0.77 ? 'sniper' : r < 0.89 ? 'shotgun' : 'lmg';
      for (const id in this.guns) this.guns[id].group.visible = id === this.wpn;
      this.def = VG.WEAPONS[this.wpn]; this.mag = this.def.mag; this.reloadT = 0;
      this.state = 'patrol'; this.target = null; this.path = null; this.pi = 0; this.goal = null;
      this.lastSeen = -99; this.lastKnown = null; this.reactT = 0; this.nextShot = 0; this.burst = 0;
      this.nextThink = 0; this.strafe = 0; this.strafeT = 0; this.coverNode = null; this.coverT = 0;
      this.stuckT = 0; this.skipT = 0; this.lastProgress = this.pos.clone(); this.walk = 0; this.stepT = 0; this.lookT = 0; this.repathT = 0;
      this.crouched = false; this.dieT = 0;
      this.model.visible = true; this.model.rotation.set(0, yaw, 0); this.model.scale.set(1, 1, 1);
      this.resetAnim();
    }

    die(dir) {
      this.alive = false; this.dieT = 0; this.vel.set(0, 0, 0);
      this.fallDir = dir; this.respawnT = 3;
    }

    // ---------- perception ----------
    think(now) {
      const g = this.game, eye = this.pos.y + 1.6;
      const cand = g.actors;
      let best = null, bestScore = 1e9;
      const fx = -Math.sin(this.aimYaw), fz = -Math.cos(this.aimYaw);
      for (const e of cand) {
        if (e === this || !e.alive || !g.hostile(this, e)) continue;
        const dx = e.pos.x - this.pos.x, dz = e.pos.z - this.pos.z, d = Math.hypot(dx, dz);
        if (d > 80) continue;
        const cosA = (dx * fx + dz * fz) / (d || 1);
        const inFov = cosA > Math.cos(55 * D2R) || d < 4 || (e === this.target && now - this.lastSeen < 2);
        if (!inFov) continue;
        if (!P.los(this.pos.x, eye, this.pos.z, e.pos.x, e.pos.y + e.height * 0.82, e.pos.z)) continue;
        if (VG.Arsenal && VG.Arsenal.smokeBlocks(this.pos.x, eye, this.pos.z, e.pos.x, e.pos.y + e.height * 0.82, e.pos.z)) continue; // smoke screen
        // crouched / distant targets are harder to notice
        const s = d * (e === this.target ? 0.6 : 1) * (e.height < 1.5 && d > 25 ? 1.6 : 1);
        if (s < bestScore) { bestScore = s; best = e; }
      }
      if (best) {
        if (best !== this.target || now - this.lastSeen > 1.5) this.reactT = now + DIFF.reaction[g.diff] * rnd(0.8, 1.3);
        this.target = best; this.lastSeen = now; this.lastKnown = best.pos.clone(); this.visible = true;
        if (this.state !== 'cover') { this.state = 'engage'; this.path = null; }
      } else this.visible = false;
    }

    hear(src, now) {
      if (this.follow || this.deaf) return;
      if (this.state === 'engage' && this.visible) return;
      if (this.state === 'cover') return;
      if (this.lastKnown && this.lastKnown.distanceToSquared(src.pos) < 36 && now - this.repathT < 1.5) return;
      this.lastKnown = src.pos.clone(); this.target = src;
      this.state = 'investigate'; this.path = null; this.repathT = now;
      this.aimYaw = this.yaw; // turn toward the sound as the path starts
    }

    damaged(attacker, now) {
      if (attacker && attacker !== this.target && !this.visible) {
        this.target = attacker; this.lastKnown = attacker.pos.clone();
        if (this.state !== 'cover') { this.state = 'investigate'; this.path = null; }
        // snap attention toward the shooter
        this.aimYaw = Math.atan2(-(attacker.pos.x - this.pos.x), -(attacker.pos.z - this.pos.z));
      }
      if (this.health < 35 && this.state !== 'cover' && !this.hold) this.seekCover(now);
    }

    seekCover(now) {
      const threat = this.lastKnown || (this.target && this.target.pos);
      if (!threat) return;
      let best = null, bd = 1e9;
      for (const n of N.covers) {
        const d = Math.hypot(n.x - this.pos.x, n.z - this.pos.z);
        if (d > 24 || d < 1.5) continue;
        const td = Math.hypot(n.x - threat.x, n.z - threat.z);
        if (td < 6) continue;
        // hidden from the threat's eyes at standing chest height?
        if (P.los(threat.x, threat.y + 1.6, threat.z, n.x, n.y + 1.1, n.z)) continue;
        const s = d - td * 0.3;
        if (s < bd) { bd = s; best = n; }
      }
      if (!best) return;
      this.state = 'cover'; this.coverNode = best; this.coverT = 0;
      this.path = N.path(N.nearest(this.pos.x, this.pos.y, this.pos.z), best); this.pi = 0;
    }

    // ---------- movement ----------
    goTo(node) { this.goal = node; this.path = N.path(N.nearest(this.pos.x, this.pos.y, this.pos.z), node); this.pi = 0; }

    followPath(dt, speed, now) {
      if (!this.path || this.pi >= this.path.length) return false;
      let n = this.path[this.pi];
      // string pulling: skip a waypoint when the next one is directly walkable
      if (this.pi + 1 < this.path.length && now > this.skipT) {
        this.skipT = now + 0.25;
        const m = this.path[this.pi + 1];
        if (Math.abs(m.y - this.pos.y) < 0.4 && N.clearPath({ x: this.pos.x, y: this.pos.y, z: this.pos.z }, m)) { this.pi++; n = m; }
      }
      const dx = n.x - this.pos.x, dz = n.z - this.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.6) { this.pi++; return this.pi < this.path.length; }
      this.desire(dx / d * speed, dz / d * speed, dt);
      return true;
    }
    desire(vx, vz, dt) {
      const k = Math.min(1, dt * 9);
      this.vel.x += (vx - this.vel.x) * k; this.vel.z += (vz - this.vel.z) * k;
    }

    turnTo(yaw, pitch, dt, rate) {
      const dy = wrap(yaw - this.aimYaw), max = rate * dt;
      this.aimYaw = wrap(this.aimYaw + Math.max(-max, Math.min(max, dy)));
      this.aimPitch += (pitch - this.aimPitch) * Math.min(1, dt * rate);
    }

    update(dt, now) {
      const g = this.game;
      if (!this.alive) { this.updateDeath(dt); return; }
      if (now >= this.nextThink) { this.nextThink = now + rnd(0.15, 0.25); this.think(now); }

      const diff = g.diff, rate = DIFF.turn[diff];
      let speed = 0, lookYaw = null, lookPitch = 0;
      this.crouched = false;
      if (this.reloadT > 0) { this.reloadT -= dt; if (this.reloadT <= 0) this.mag = this.def.mag; }

      if (this.target && !this.target.alive) { this.target = null; this.visible = false; if (this.state === 'engage') this.state = 'patrol'; }

      switch (this.state) {
        case 'patrol': {
          if (this.hold) { // campaign: hold a position and scan the room
            this.desire(0, 0, dt);
            lookYaw = this.holdYaw + Math.sin(now * 0.4 + this.pos.x) * 0.7;
            break;
          }
          if (this.follow) { // campaign squadmate: stay near the leader
            const f = this.follow, d = Math.hypot(f.pos.x - this.pos.x, f.pos.z - this.pos.z);
            if (d > 3.5 && now > this.repathT + 0.8) {
              this.repathT = now;
              const n = N.nearest(f.pos.x + (this.fx || 0), f.pos.y, f.pos.z + (this.fz || 0)); if (n) this.goTo(n);
            }
            if (d > 2.6 && this.path && this.pi < this.path.length) { speed = d > 9 ? 5.8 : 3.6; this.followPath(dt, speed, now); }
            else { this.desire(0, 0, dt); if (f.yaw !== undefined) lookYaw = f.yaw; }
            break;
          }
          if (!this.path || this.pi >= this.path.length) {
            // wander: random reachable node, biased toward the map interior
            let n = N.random();
            for (let i = 0; i < 4 && Math.hypot(n.x - this.pos.x, n.z - this.pos.z) < 15; i++) n = N.random();
            this.goTo(n);
          }
          speed = 3.8; this.followPath(dt, speed, now);
          break;
        }
        case 'investigate': {
          if (!this.path && this.lastKnown) {
            const n = N.nearest(this.lastKnown.x, this.lastKnown.y, this.lastKnown.z);
            if (n) this.goTo(n);
          }
          speed = 4.6;
          if (!this.followPath(dt, speed, now)) {
            this.lookT += dt; speed = 0;
            lookYaw = this.aimYaw + dt * 1.6; // scan around
            if (this.lookT > 2) { this.lookT = 0; this.state = 'patrol'; this.path = null; }
          } else if (this.lastKnown) {
            lookYaw = Math.atan2(-(this.lastKnown.x - this.pos.x), -(this.lastKnown.z - this.pos.z));
          }
          break;
        }
        case 'engage': {
          const t = this.target;
          if (!t || !this.visible) {
            if (now - this.lastSeen > 1.1) { this.state = 'investigate'; this.path = null; }
            else if (this.lastKnown) lookYaw = Math.atan2(-(this.lastKnown.x - this.pos.x), -(this.lastKnown.z - this.pos.z));
            break;
          }
          const dx = t.pos.x - this.pos.x, dz = t.pos.z - this.pos.z, d = Math.hypot(dx, dz);
          // strafe left / right, or push in with an SMG at long range
          this.strafeT -= dt;
          if (this.strafeT <= 0) { this.strafeT = rnd(0.5, 1.4); this.strafe = [-1, 0, 1][(Math.random() * 3) | 0]; }
          const px = -dz / d, pz = dx / d;
          let mx = px * this.strafe * 2.4, mz = pz * this.strafe * 2.4;
          if (this.wpn === 'smg' && d > 14) { mx += dx / d * 3; mz += dz / d * 3; }
          if (this.wpn === 'sniper') { mx *= 0.3; mz *= 0.3; this.crouched = d > 20; }
          // don't strafe off ledges
          if (this.pos.y > 1 && !this.groundAhead(mx, mz)) { mx = 0; mz = 0; }
          this.desire(mx, mz, dt);
          speed = Math.hypot(mx, mz);
          const aimY = t.pos.y + (this.aimHead ? t.height - 0.17 : t.height * 0.62);
          lookYaw = Math.atan2(-dx, -dz);
          lookPitch = Math.atan2(aimY - (this.pos.y + 1.6), d);
          this.tryFire(now, t, d, lookYaw, lookPitch);
          break;
        }
        case 'cover': {
          this.coverT += dt;
          if (this.followPath(dt, 6.2, now)) {
            speed = 6.2;
          } else {
            speed = 0; this.crouched = true; this.desire(0, 0, dt);
            if (this.visible && this.target) { // exposed anyway: fight back
              const dx = this.target.pos.x - this.pos.x, dz = this.target.pos.z - this.pos.z;
              lookYaw = Math.atan2(-dx, -dz);
              this.tryFire(now, this.target, Math.hypot(dx, dz), lookYaw, 0);
            }
          }
          if (this.health >= 90 || this.coverT > 8) { this.state = this.visible ? 'engage' : 'investigate'; this.path = null; }
          break;
        }
      }

      if (this.state !== 'engage' && !(this.state === 'cover' && speed === 0) && lookYaw === null) {
        const hs = Math.hypot(this.vel.x, this.vel.z);
        if (hs > 0.5) lookYaw = Math.atan2(-this.vel.x, -this.vel.z);
      }
      if (lookYaw !== null) this.turnTo(lookYaw, lookPitch, dt, this.state === 'engage' ? rate : rate * 0.6);
      if (this.state !== 'engage' && this.state !== 'cover' && (!this.path || this.pi >= (this.path ? this.path.length : 0)) && this.state !== 'investigate') this.desire(0, 0, dt);

      // physics
      this.vel.y -= P.GRAVITY * dt;
      const th = this.crouched ? 1.25 : 1.8;
      if (th > this.height && !P.fits(this.pos.x, this.pos.y, this.pos.z, this.radius, th)) { /* stay low */ }
      else this.height += (th - this.height) * Math.min(1, dt * 10);
      P.move(this, dt);
      if (this.blocked && this.onGround && Math.random() < 0.02) this.vel.y = 5.2; // hop over small stuff

      // stuck detection
      this.stuckT += dt;
      if (this.stuckT > 1.2) {
        const moved = this.pos.distanceTo(this.lastProgress);
        if (moved < 0.4 && this.path && this.pi < this.path.length) { this.path = null; if (this.state === 'cover') this.state = 'patrol'; }
        this.lastProgress.copy(this.pos); this.stuckT = 0; this.skipT = 0;
      }

      // body faces aim direction
      this.yaw = this.aimYaw;
      this.animate(dt, now);
    }

    groundAhead(mx, mz) {
      const s = Math.hypot(mx, mz); if (s < 0.01) return true;
      const x = this.pos.x + mx / s * 0.8, z = this.pos.z + mz / s * 0.8;
      const h = P.raycast(x, this.pos.y + 0.3, z, 0, -1, 0, 1);
      return !!h;
    }

    tryFire(now, t, d, yaw, pitch) {
      const g = this.game, def = this.def;
      if (now < this.reactT || this.reloadT > 0 || now < this.nextShot) return;
      if (Math.abs(wrap(yaw - this.aimYaw)) > 8 * D2R) return;
      if (def.id === 'sniper' && d < 6 && Math.random() < 0.5) return; // snipers are clumsy up close
      if (this.mag <= 0) { this.reloadT = def.reload * rnd(0.9, 1.1); this.burst = 0; return; }
      if (this.burst <= 0) this.burst = Math.round(rnd(def.botBurst[0], def.botBurst[1]));
      this.aimHead = Math.random() < DIFF.head[g.diff];
      // aim error grows with target speed, own movement and distance for SMGs
      const ts = Math.hypot(t.vel.x, t.vel.z), ms = Math.hypot(this.vel.x, this.vel.z);
      let err = DIFF.aimErr[g.diff] + ts * 0.3 + ms * 0.4;
      if (def.id === 'sniper') err *= 0.5;
      if (def.id === 'smg' && d > 20) err *= 1.4;
      err *= D2R * (this.aimMul || 1);
      const aimY = t.pos.y + (this.aimHead ? t.height - 0.17 : t.height * 0.6);
      const ox = this.pos.x, oy = this.pos.y + this.height - 0.2, oz = this.pos.z;
      v1.set(t.pos.x - ox, aimY - oy, t.pos.z - oz).normalize();
      const ex = (Math.random() - 0.5) * 2 * err, ey = (Math.random() - 0.5) * 2 * err;
      const dir = new THREE.Vector3(v1.x + ex * v1.z, v1.y + ey, v1.z - ex * v1.x).normalize();
      const mz = new THREE.Vector3(); this.guns[this.wpn].muzzle.getWorldPosition(mz);
      g.fireBullet(this, new THREE.Vector3(ox, oy, oz), dir, def, mz, DIFF.dmg[g.diff] * (this.dmgMul || 1));
      for (let i = 1; i < (def.pellets || 1); i++) { // buckshot: the rest of the pellets in a cone, untraced
        const c = Math.tan(def.pelletSpread * D2R);
        v2.set(dir.x + (Math.random() - 0.5) * 2 * c, dir.y + (Math.random() - 0.5) * 2 * c, dir.z + (Math.random() - 0.5) * 2 * c).normalize();
        g.fireBullet(this, new THREE.Vector3(ox, oy, oz), v2, def, mz, DIFF.dmg[g.diff] * (this.dmgMul || 1), true);
      }
      VG.FX.muzzle(mz.x, mz.y, mz.z, Math.random() < 0.5);
      A.shot(def.sound, false, ox, oz);
      this.mag--; this.burst--; this.lastFired = now;
      this.nextShot = now + (this.burst > 0 ? 60 / def.rpm : rnd(def.botPause[0], def.botPause[1]));
      if (def.id === 'sniper') this.nextShot = now + rnd(def.botPause[0], def.botPause[1]);
      g.noise(this, 70, true);
    }

    // civilians (no kit, no camo, own shirt colour) and insurgents (plain clothes, no helmet) are styled by the
    // campaign after spawning; follow those switches once here
    restyle() {
      const civ = !!this.civ, plain = civ || !this.helmet.visible;
      this._civ = civ; this._plain = plain;
      const m = this.mats;
      for (const mat of [m.pants, m.vest]) {
        if (mat.map && !mat.userData.camo) mat.userData.camo = mat.map;
        const want = plain ? null : (mat.userData.camo || null);
        if (mat.map !== want) { mat.map = want; mat.needsUpdate = true; }
      }
      if (civ) m.pants.userData.shirt.value.copy(m.vest.color);
      else m.pants.userData.shirt.value.copy(m.pants.color).multiplyScalar(1.04);
      this.bandMesh.visible = !civ;
    }

    animate(dt, now) {
      const m = this.model, hs = Math.hypot(this.vel.x, this.vel.z);
      m.position.set(this.pos.x, this.pos.y - Math.max(0, this.stepUp), this.pos.z);
      this.stepUp *= Math.pow(0.001, dt);
      m.rotation.y = this.yaw;
      const bs = this.baseScale || 1; m.scale.set(bs, bs, bs); // children are drawn smaller
      this.walk = (this.walk || 0) + (isFinite(hs) ? hs : 0) * dt * 2.6;
      this.pose(dt, now, isFinite(hs) ? hs : 0);
      // footsteps you can hear
      if (hs > 1.5 && this.onGround) {
        this.stepT -= dt * hs;
        if (this.stepT <= 0) { this.stepT = 1.7; A.footstep(hs > 5, this.pos.x, this.pos.z, false); }
      }
    }

    // smooth the state that drives the pose, then solve the skeleton
    pose(dt, now, hs) {
      if (this.civ !== this._civ || (this.civ || !this.helmet.visible) !== this._plain) this.restyle();
      const k = Math.min(1, dt * 8), bs = this.baseScale || 1;
      this.spdS += ((hs / bs) - this.spdS) * k;
      const spd = this.spdS;
      this.phase = (this.phase + dt * spd / (1.1 + 0.2 * spd) * Math.PI * 2) % (Math.PI * 2000);
      const sy = Math.sin(this.yaw || 0), cy = Math.cos(this.yaw || 0);
      const fwd = hs > 0.05 ? (-this.vel.x * sy - this.vel.z * cy) / hs : 1, side = hs > 0.05 ? (this.vel.x * cy - this.vel.z * sy) / hs : 0;
      const g = this.guns && this.guns[this.wpn], armed = !!(g && g.group.visible) && !this.civ;
      let aim;
      if (this instanceof Remote) aim = this.human ? (spd < 5.2 ? 1 : 0) : (spd < 2.6 ? 1 : 0);
      else aim = ((this.state === 'engage' || this.state === 'cover') && this.visible) || now - this.lastFired < 1.5 ? 1 : 0;
      if (!armed) aim = 0;
      this.aimS += (aim - this.aimS) * Math.min(1, dt * 7);
      const sprint = Math.max(0, Math.min(1, (spd - 4.9) / 1.0));
      this.sprintS += (sprint - this.sprintS) * k;
      this.leanS += ((+this.lean || 0) - this.leanS) * Math.min(1, dt * 10);
      if (this.lastHit !== this._lh) { this._lh = this.lastHit; if (this.alive && this.lastHit > -50) { this.flinchT = 1; this.flinchSide = Math.random() < 0.5 ? -1 : 1; } }
      this.flinchT = Math.max(0, this.flinchT - dt * 4);
      const st = ST;
      st.phase = this.phase; st.speed = spd; st.fwd = fwd; st.side = side;
      st.crouch = Math.max(0, Math.min(1, (1.8 * bs - (this.height || 1.8)) / (0.55 * bs)));
      st.aim = this.aimS; st.sprint = this.sprintS; st.lean = this.leanS; st.pitch = this.aimPitch || 0;
      st.flinch = Math.sin(this.flinchT * Math.PI) * (this.flinchT > 0 ? 1 : 0); st.flinchSide = this.flinchSide;
      st.armed = armed; st.surrender = this.surrender ? 1 : 0; st.dead = this.alive ? 0 : this.deadK; st.time = now;
      this.applyPose(SP.pose(st, POSE));
    }

    applyPose(o) {
      const B = this.bones;
      // spine chain (model space)
      vH.set(o.hipX, 0.95 + o.hipY, o.hipZ); qe(qH, o.hipRx, o.hipRy, o.hipRz);
      B[HIPS].position.copy(vH); B[HIPS].quaternion.copy(qH);
      qe(qL, o.spineRx, o.spineRy, o.spineRz); B[SPINE].quaternion.copy(qL); qS.copy(qH).multiply(qL);
      qe(qL, o.chestRx, o.chestRy, o.chestRz); B[CHEST].quaternion.copy(qL); qC.copy(qS).multiply(qL);
      vS.set(0, 0.12, 0).applyQuaternion(qH).add(vH);
      vC.set(0, 0.2, 0).applyQuaternion(qS).add(vS);
      qe(qHd, o.headRx, o.headRy, o.headRz);
      qN.copy(qC).slerp(qHd, 0.4);
      local(B[NECK].quaternion, qC, qN); local(B[HEAD].quaternion, qN, qHd);
      // gun at the right shoulder pocket
      const fit = GUN_FIT[this.wpn] || GUN_FIT.ar;
      qe(qG, o.gunRx, o.gunRy, o.gunRz);
      vG.set(0.09, 0.2, -0.07).applyQuaternion(qC).add(vC);
      vG.addScaledVector(vTmp.set(0, 0.03, fit.butt).applyQuaternion(qG), -1);
      vG.x += o.gunX; vG.y += o.gunY; vG.z += o.gunZ;
      this.gunRig.position.copy(vG); this.gunRig.quaternion.copy(qG);
      // arms: two-bone IK to the grip / handguard, or free swing
      for (const s of [-1, 1]) {
        const U = ARM(s), F = FORE(s), Hd = HAND(s);
        B[U].position.set(s * (0.18 - 0.02 * this.aimS), 0.17, s < 0 ? -0.04 * this.aimS : -0.01 * this.aimS);
        vSh.copy(B[U].position).applyQuaternion(qC).add(vC);
        let handQ = null;
        if (o.armed) {
          handQ = qHand.copy(qG).multiply(s > 0 ? Q_GRIP_R : Q_GRIP_L);
          if (s > 0) vT.set(0.022, -0.045, 0.035); else vT.set(-0.015, fit.hy, fit.hz);
          vW.copy(vT).applyQuaternion(qG).add(vG).addScaledVector(vTmp.set(0, 0.075, 0).applyQuaternion(handQ), 1);
          if (s > 0) vPole.set(1, -0.45, 0.35); else vPole.set(-0.35, -1, 0.05);
          // never over-reach: slide the support hand back along the gun until the arm can bend
          if (s < 0) for (let it = 0; it < 3; it++) {
            const over = vW.distanceTo(vSh) - 0.53;
            if (over <= 0) break;
            vW.addScaledVector(vTmp.set(0, 0, 1).applyQuaternion(qG), over * 1.1);
          }
        } else {
          const h = s < 0 ? o.handL : o.handR;
          vW.set(h[0], h[1], h[2]).applyQuaternion(qH).add(vSh);
          vPole.set(s * 0.3, -0.1, 1).applyQuaternion(qH);
        }
        SP.ik2(vSh, vW, 0.3, 0.27, vPole, vE);
        basis(qU, vSh.x - vE.x, vSh.y - vE.y, vSh.z - vE.z, vPole, 1);
        basis(qF, vE.x - vW.x, vE.y - vW.y, vE.z - vW.z, vPole, 1);
        local(B[U].quaternion, qC, qU); local(B[F].quaternion, qU, qF);
        if (handQ) local(B[Hd].quaternion, qF, handQ); else B[Hd].quaternion.set(0, 0, 0, 1);
      }
      // legs: two-bone IK to the ankle targets, knees forward
      for (let i = 0; i < 2; i++) {
        const s = i ? 1 : -1, T = THIGH(s), S = SHIN(s), Ft = FOOT(s), f = i ? o.footR : o.footL;
        vJ.set(s * 0.1, -0.03, 0).applyQuaternion(qH).add(vH);
        vF.set(f[0], f[1], f[2]);
        vPole.set(s * 0.18, 0, -1).applyAxisAngle(by.set(0, 1, 0), o.hipRy * 0.7);
        SP.ik2(vJ, vF, 0.44, 0.4, vPole, vK);
        basis(qT, vJ.x - vK.x, vJ.y - vK.y, vJ.z - vK.z, vPole, -1);
        basis(qSh, vK.x - vF.x, vK.y - vF.y, vK.z - vF.z, vPole, -1);
        qe(qFt, o.footPitch[i], o.hipRy * 0.5 + s * 0.08, 0);
        local(B[T].quaternion, qH, qT); local(B[S].quaternion, qT, qSh); local(B[Ft].quaternion, qSh, qFt);
      }
    }

    updateDeath(dt) {
      if (!this.model.visible) {
        this.respawnT -= dt;
        if (this.respawnT <= 0) this.game.respawn(this);
        return;
      }
      this.dieT += dt; this.respawnT -= dt;
      const k = Math.min(1, this.dieT / 0.45), e = k * k;
      const m = this.model;
      // topple away from the shot
      const d = this.fallDir || { x: 0, z: 1 };
      const local = Math.atan2(d.x, d.z) - this.yaw;
      m.rotation.set(Math.cos(local) * e * 1.5, this.yaw, -Math.sin(local) * e * 1.5, 'YXZ');
      m.position.y = this.pos.y + 0.05 - e * 0.05;
      this.slump(dt);
      if (this.dieT > 2.2 && !this.game.keepBodies) { m.visible = false; this.respawnT = Math.max(this.respawnT, 0.6); }
    }
    // limbs go slack while the body topples (layered on the root rotation above)
    slump(dt) {
      if (this.dieT > 1.2 && this.deadK >= 1) return; // settled: stop solving
      this.deadK = Math.min(1, this.dieT / 0.6);
      this.vel.set(0, 0, 0);
      this.pose(dt, this.game.now || 0, 0);
    }
  }
  VG.Bot = Bot;

  // A soldier driven by the network (another player, or a bot simulated by the host).
  // Smoothly follows the newest reported position; on the host it also runs the respawn timer for players.
  class Remote extends Bot {
    constructor(game, name, team, idx, id, human) {
      super(game, name, team, idx);
      this.id = id; this.human = human; this.ready = false;
      this.tgt = new THREE.Vector3(); this.tYaw = 0; this.tPitch = 0; this.tH = 1.8;
      this.aimYaw = this.yaw = 0; this.aimPitch = 0;
      this.setWpn('ar');
    }
    setWpn(id) {
      if (!id || this.wpn === id) return;
      this.wpn = id; this.def = VG.WEAPONS[id];
      for (const k in this.guns) this.guns[k].group.visible = k === id;
    }
    setState(x, y, z, yaw, pitch, h, w) {
      this.tgt.set(x, y, z); this.tYaw = yaw; this.tPitch = pitch; this.tH = h;
      this.setWpn(VG.WEAPON_ORDER[w]);
    }
    spawnAt(x, y, z, yaw) {
      this.pos.set(x, y, z); this.tgt.set(x, y, z); this.vel.set(0, 0, 0);
      this.yaw = this.aimYaw = this.tYaw = yaw;
      this.alive = true; this.health = 100; this.lastHit = -99; this.dieT = 0; this.streak = 0;
      this.model.visible = true; this.model.rotation.set(0, yaw, 0); this.model.scale.set(1, 1, 1);
      this.resetAnim();
    }
    update(dt, now) {
      if (!this.alive) {
        this.updateDeath(dt);
        // host: bring the player back after the respawn delay once their game is loaded
        if (this.human && this.game.net && this.game.net.isHost() && this.ready) {
          this.respawnT -= dt;
          if (this.respawnT <= 0) {
            const [x, z, yaw] = this.game.pickSpawn(this);
            this.spawnAt(x, 0, z, yaw);
            this.game.net.spawn(this.id, x, z, yaw);
          }
        }
        return;
      }
      if (dt <= 0) return;
      const px = this.pos.x, pz = this.pos.z;
      if (this.pos.distanceToSquared(this.tgt) > 36) this.pos.copy(this.tgt);
      else this.pos.lerp(this.tgt, Math.min(1, dt * 14));
      this.vel.set((this.pos.x - px) / dt, 0, (this.pos.z - pz) / dt);
      this.aimYaw = wrap(this.aimYaw + wrap(this.tYaw - this.aimYaw) * Math.min(1, dt * 14));
      this.aimPitch += (this.tPitch - this.aimPitch) * Math.min(1, dt * 14);
      this.yaw = this.aimYaw;
      this.height += (this.tH - this.height) * Math.min(1, dt * 12);
      this.crouched = this.tH < 1.5 * (this.baseScale || 1);
      this.animate(dt, now);
    }
    updateDeath(dt) {
      if (!this.model.visible) return;
      this.dieT += dt;
      const k = Math.min(1, this.dieT / 0.45), e = k * k, m = this.model;
      const d = this.fallDir || { x: 0, z: 1 };
      const local = Math.atan2(d.x, d.z) - this.yaw;
      m.rotation.set(Math.cos(local) * e * 1.5, this.yaw, -Math.sin(local) * e * 1.5, 'YXZ');
      this.slump(dt);
      if (this.dieT > 2.2 && !this.game.keepBodies) m.visible = false;
    }
    die(dir) { this.alive = false; this.dieT = 0; this.vel.set(0, 0, 0); this.fallDir = dir; this.respawnT = 3.5; }
    think() {} hear() {} damaged() {}
  }
  VG.Remote = Remote;
})();
