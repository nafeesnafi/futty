// Weapon definitions and procedural gun models: detailed first-person view models (M4A1-style carbine with a
// holographic sight, MP5-style SMG with diopter irons, AX-50-style bolt rifle with a scope) held by gloved hands
// with a wrist watch and camo sleeves, plus cheap third-person guns for bots.
// Everything is procedural: bevelled extrusions / lathes / capsules, merged per material so a whole view model is
// ~20 draw calls, textured with pure-JS DataTextures (no canvas, so the builders also run under `node --test`).
(function () {
  const VG = window.VG = window.VG || {};

  // spreads are half-angles in degrees; recoil in degrees per shot
  // kind: primary | pistol | launcher | melee | throw. kick = view-model kick per shot, kickV = camera kick impulse,
  // adsZ = view model distance at ADS, adsMove = top speed while aiming, moveMul = carry weight, brass = case scale
  VG.WEAPONS = {
    ar: {
      id: 'ar', name: 'M4A1', icon: '︻╦╤─', kind: 'primary', auto: true, rpm: 760, dmg: 30, headMult: 2, upperMult: 1, lowerMult: 0.85,
      falloff: [32, 70], minMult: 0.72, mag: 30, reserve: 150, reload: 1.9, reloadEmpty: 2.5,
      hipSpread: 2.6, adsSpread: 0.12, moveSpread: 2.0, recoilP: 0.55, recoilY: 0.3, adsFov: 52, adsTime: 0.16,
      tracerEvery: 2, sound: 'ar', botBurst: [3, 6], botPause: [0.25, 0.55],
      kick: 0.35, kickV: 2.4, adsZ: -0.4, adsMove: 2.8, moveMul: 1, brass: 1, price: 0,
    },
    smg: {
      id: 'smg', name: 'MP5', icon: '▄︻┻═', kind: 'primary', auto: true, rpm: 900, dmg: 24, headMult: 1.8, upperMult: 1, lowerMult: 0.9,
      falloff: [11, 30], minMult: 0.55, mag: 32, reserve: 192, reload: 1.7, reloadEmpty: 2.2,
      hipSpread: 1.6, adsSpread: 0.35, moveSpread: 0.9, recoilP: 0.38, recoilY: 0.34, adsFov: 62, adsTime: 0.11,
      tracerEvery: 2, sound: 'smg', botBurst: [5, 9], botPause: [0.2, 0.45],
      kick: 0.35, kickV: 2.4, adsZ: -0.36, adsMove: 2.8, moveMul: 1.04, brass: 0.8, price: 0,
    },
    sniper: {
      id: 'sniper', name: 'AX-50', icon: '︻デ═一', kind: 'primary', auto: false, rpm: 55, bolt: 1.15, dmg: 105, headMult: 3, upperMult: 1, lowerMult: 0.8,
      falloff: [90, 160], minMult: 0.9, mag: 5, reserve: 25, reload: 2.6, reloadEmpty: 3.3,
      hipSpread: 7, adsSpread: 0, moveSpread: 4, recoilP: 3.2, recoilY: 0.6, adsFov: 16, adsTime: 0.28, scope: true,
      tracerEvery: 1, sound: 'sniper', botBurst: [1, 1], botPause: [1.4, 2.3],
      kick: 1, kickV: 7, adsZ: -0.4, adsMove: 1.9, moveMul: 0.95, brass: 1.6, shake: 0.3, price: 0,
    },
    // sidearm: always carried, quick to draw, weak past 30 m
    pistol: {
      id: 'pistol', name: 'P-9 Pistol', icon: '╦═', kind: 'pistol', auto: false, rpm: 420, dmg: 34, headMult: 1.9, upperMult: 1, lowerMult: 0.9,
      falloff: [12, 34], minMult: 0.6, mag: 15, reserve: 60, reload: 1.35, reloadEmpty: 1.7,
      hipSpread: 1.5, adsSpread: 0.3, moveSpread: 0.8, recoilP: 1.0, recoilY: 0.45, adsFov: 66, adsTime: 0.1,
      tracerEvery: 3, sound: 'pistol', botBurst: [2, 4], botPause: [0.3, 0.6],
      kick: 0.55, kickV: 3.2, adsZ: -0.34, adsMove: 3.4, moveMul: 1.08, brass: 0.7, swapT: 0.28, price: 0,
    },
    // pump 12-gauge: nine pellets, one-shot inside 6 m, loads a shell at a time
    shotgun: {
      id: 'shotgun', name: 'Pump 12G', icon: '▬▬ι══', kind: 'primary', auto: false, rpm: 80, pump: 0.62, pellets: 9, pelletSpread: 3.4, dmg: 17, headMult: 1.35, upperMult: 1, lowerMult: 0.9,
      falloff: [6, 24], minMult: 0.2, mag: 7, reserve: 28, reload: 0.5, reloadEmpty: 0.5, shells: true, shellT: 0.46,
      hipSpread: 0.8, adsSpread: 0.4, moveSpread: 0.6, recoilP: 3.6, recoilY: 0.8, adsFov: 64, adsTime: 0.17,
      tracerEvery: 1, sound: 'shotgun', botBurst: [1, 1], botPause: [0.75, 1.2],
      kick: 1, kickV: 6, adsZ: -0.42, adsMove: 2.7, moveMul: 0.97, brass: 1.5, shake: 0.18, price: 1400,
    },
    // belt-fed light machine gun: 100 rounds, heavy, slow to aim, rock steady once it settles
    lmg: {
      id: 'lmg', name: 'LMG-100', icon: '︻┳═══', kind: 'primary', auto: true, rpm: 700, dmg: 31, headMult: 1.8, upperMult: 1, lowerMult: 0.9,
      falloff: [40, 90], minMult: 0.75, mag: 100, reserve: 200, reload: 4.6, reloadEmpty: 5.3,
      hipSpread: 3.6, adsSpread: 0.22, moveSpread: 3.0, recoilP: 0.42, recoilY: 0.42, adsFov: 50, adsTime: 0.3,
      tracerEvery: 2, sound: 'lmg', botBurst: [8, 16], botPause: [0.3, 0.6],
      kick: 0.4, kickV: 2.6, adsZ: -0.44, adsMove: 2.2, moveMul: 0.86, brass: 1.05, price: 2600,
    },
    // shoulder-fired rocket launcher: a real projectile (arsenal.js) that explodes on impact, kills vehicles
    rpg: {
      id: 'rpg', name: 'RPG Launcher', icon: '═◄▶', kind: 'launcher', auto: false, rpm: 30, dmg: 210, headMult: 1, upperMult: 1, lowerMult: 1,
      falloff: [999, 1000], minMult: 1, mag: 1, reserve: 3, reload: 3.0, reloadEmpty: 3.0, projectile: 'rocket', radius: 7.5,
      hipSpread: 2.2, adsSpread: 0.15, moveSpread: 2.5, recoilP: 4.5, recoilY: 0.6, adsFov: 50, adsTime: 0.34,
      tracerEvery: 1, sound: 'rpg', botBurst: [1, 1], botPause: [3, 5],
      kick: 1, kickV: 8, adsZ: -0.46, adsMove: 2.0, moveMul: 0.85, brass: 0, shake: 0.45, price: 4200,
    },
    // melee: V for a quick slash with whatever is in hand, or select it to keep swinging
    knife: {
      id: 'knife', name: 'Combat Knife', icon: '—▸', kind: 'melee', auto: true, rpm: 110, dmg: 70, backstab: 160, reach: 2.3, headMult: 1.4, upperMult: 1, lowerMult: 1,
      falloff: [99, 100], minMult: 1, mag: 0, reserve: 0, reload: 1, reloadEmpty: 1, melee: true,
      hipSpread: 0, adsSpread: 0, moveSpread: 0, recoilP: 0, recoilY: 0, adsFov: 80, adsTime: 0.1,
      tracerEvery: 1, sound: 'knife', botBurst: [1, 1], botPause: [0.5, 0.8],
      kick: 0, kickV: 0, adsZ: -0.4, adsMove: 3.4, moveMul: 1.12, brass: 0, price: 0,
    },
    frag: {
      id: 'frag', name: 'Frag Grenade', icon: '●⁎', kind: 'throw', fuse: 3.2, radius: 8, dmg: 175, throwV: 17, carry: 2, max: 4, price: 300,
      auto: false, rpm: 60, mag: 0, reserve: 0, falloff: [99, 100], minMult: 1, headMult: 1, upperMult: 1, lowerMult: 1, adsFov: 80, adsTime: 0.1, sound: 'ar', kick: 0, kickV: 0, adsZ: -0.4, adsMove: 3, moveMul: 1, brass: 0,
    },
    smoke: {
      id: 'smoke', name: 'Smoke Grenade', icon: '◍≈', kind: 'throw', fuse: 1.6, radius: 6, dmg: 0, throwV: 15, carry: 1, max: 3, smoke: 16, price: 180,
      auto: false, rpm: 60, mag: 0, reserve: 0, falloff: [99, 100], minMult: 1, headMult: 1, upperMult: 1, lowerMult: 1, adsFov: 80, adsTime: 0.1, sound: 'ar', kick: 0, kickV: 0, adsZ: -0.4, adsMove: 3, moveMul: 1, brass: 0,
    },
  };
  // firearms with ammo (index = net weapon code: ar/smg/sniper stay 0-2). Knife and throwables are not in here.
  VG.WEAPON_ORDER = ['ar', 'smg', 'sniper', 'pistol', 'shotgun', 'lmg', 'rpg'];
  VG.THROWABLES = ['frag', 'smoke'];
  VG.EXPLOSIVE_DEF = { id: 'explosive', name: 'Explosion', icon: '✹', kind: 'explosive', dmg: 0, headMult: 1, upperMult: 1, lowerMult: 1, falloff: [1, 2], minMult: 1 };

  VG.damageAt = function (def, dist, zone) {
    const [a, b] = def.falloff;
    const k = dist <= a ? 1 : dist >= b ? def.minMult : 1 + (def.minMult - 1) * (dist - a) / (b - a);
    const z = zone === 'head' ? def.headMult : zone === 'upper' ? def.upperMult : def.lowerMult;
    return def.dmg * k * z;
  };

  // sight line height (gun-local y of the optic window / aperture / scope axis) and bore height per weapon
  const SIGHT = { ar: 0.128, smg: 0.1, sniper: 0.132, pistol: 0.052, shotgun: 0.072, lmg: 0.124, rpg: 0.182, knife: 0.05, frag: 0.05, smoke: 0.05 };
  const BORE = { ar: 0.035, smg: 0.036, sniper: 0.04, pistol: 0.024, shotgun: 0.046, lmg: 0.046, rpg: 0.112, knife: 0.05, frag: 0.0, smoke: 0.0 };
  VG.SIGHT_Y = SIGHT;

  // ---------- procedural textures (pure JS -> DataTexture) ----------
  function hash(x, y, s) {
    let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function vnoise(x, y, per, s) { // tileable value noise with period `per`
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const x0 = ((xi % per) + per) % per, y0 = ((yi % per) + per) % per, x1 = (x0 + 1) % per, y1 = (y0 + 1) % per;
    const a = hash(x0, y0, s), b = hash(x1, y0, s), c = hash(x0, y1, s), d = hash(x1, y1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, per, oct, s) {
    let a = 0.5, f = 1, sum = 0, n = 0;
    for (let o = 0; o < oct; o++) { sum += a * vnoise(x * f, y * f, per * f, s + o * 17); n += a; a *= 0.5; f *= 2; }
    return sum / n;
  }
  function rand(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  function dataTex(size, fill, srgb) {
    const d = new Uint8Array(size * size * 4); fill(d, size);
    const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true; return t;
  }
  function normalTex(size, heights, k) {
    const H = new Float32Array(size * size); heights(H, size);
    return dataTex(size, (d, s) => {
      for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
        const dx = H[y * s + (x + 1) % s] - H[y * s + (x - 1 + s) % s];
        const dy = H[((y + 1) % s) * s + x] - H[((y - 1 + s) % s) * s + x];
        let nx = -dx * k, ny = -dy * k, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
        const i = (y * s + x) * 4;
        d[i] = (nx * 0.5 + 0.5) * 255; d[i + 1] = (ny * 0.5 + 0.5) * 255; d[i + 2] = (nz * 0.5 + 0.5) * 255; d[i + 3] = 255;
      }
    });
  }
  const TX = {};
  function textures() {
    if (TX.scratch) return TX;
    // machined/anodised metal: soft noise plus fine scratches
    TX.scratch = normalTex(128, (H, s) => {
      for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) H[y * s + x] = fbm(x / 16, y / 16, 8, 3, 3) * 0.35;
      const r = rand(7);
      for (let i = 0; i < 70; i++) {
        let x = r() * s, y = r() * s; const a = r() * 6.28, l = 4 + r() * 40, dx = Math.cos(a), dy = Math.sin(a), dep = 0.25 + r() * 0.5;
        for (let t = 0; t < l; t++) { H[((y | 0) % s) * s + ((x | 0) % s)] -= dep; x = (x + dx + s) % s; y = (y + dy + s) % s; }
      }
    }, 1.6);
    // stippled polymer
    TX.stipple = normalTex(128, (H, s) => {
      const r = rand(11);
      for (let i = 0; i < 2200; i++) {
        const cx = r() * s, cy = r() * s, rr = 0.8 + r() * 1.6;
        for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) {
          const d = Math.hypot(x, y); if (d > rr) continue;
          const px = (((cx + x) | 0) + s) % s, py = (((cy + y) | 0) + s) % s; H[py * s + px] = Math.max(H[py * s + px], 1 - d / rr);
        }
      }
    }, 2.2);
    // fabric weave (gloves, sleeves, straps)
    TX.weave = normalTex(64, (H, s) => {
      for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
        const cx = Math.floor(x / 4), cy = Math.floor(y / 4);
        H[y * s + x] = ((cx + cy) & 1 ? Math.sin(Math.PI * (x % 4) / 4) : Math.sin(Math.PI * (y % 4) / 4)) * 0.6 + hash(x, y, 5) * 0.25;
      }
    }, 1.4);
    // knurling (turrets, pins)
    TX.knurl = normalTex(64, (H, s) => {
      for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
        const a = Math.abs(Math.sin((x + y) * Math.PI / 8)), b = Math.abs(Math.sin((x - y) * Math.PI / 8)); H[y * s + x] = Math.min(a, b);
      }
    }, 2.5);
    // roughness variation: smudges, handling wear (multiplies the material roughness)
    TX.rough = dataTex(128, (d, s) => {
      for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
        const v = 150 + 105 * Math.min(1, fbm(x / 16, y / 16, 8, 4, 21) * 1.15) - hash(x, y, 9) * 18;
        const i = (y * s + x) * 4; d[i] = d[i + 1] = d[i + 2] = Math.max(0, Math.min(255, v)); d[i + 3] = 255;
      }
    });
    // multi-tone woodland/arid camo for the combat shirt sleeves (woven)
    TX.camo = dataTex(256, (d, s) => {
      const base = [146, 134, 104], cols = [[100, 101, 72], [106, 84, 60], [56, 54, 42], [172, 164, 134]];
      for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
        let c = base;
        const n1 = fbm(x / 32, y / 24, 8, 4, 31), n2 = fbm(x / 28 + 9, y / 36, 8, 4, 43), n3 = fbm(x / 20, y / 20, 12, 3, 57), n4 = fbm(x / 40, y / 40, 6, 3, 71);
        if (Math.abs(n4 - 0.5) < 0.018) c = cols[3];
        if (n1 > 0.56) c = cols[0];
        if (n2 > 0.6) c = cols[1];
        if (n3 > 0.66) c = cols[2];
        const w = ((x >> 1) + (y >> 1)) & 1 ? 1.05 : 0.94, j = 0.92 + hash(x, y, 3) * 0.12, i = (y * s + x) * 4;
        d[i] = Math.min(255, c[0] * w * j); d[i + 1] = Math.min(255, c[1] * w * j); d[i + 2] = Math.min(255, c[2] * w * j); d[i + 3] = 255;
      }
    }, true);
    // watch dial: dark face, lume indices and hands (doubles as the emissive map)
    TX.dial = dataTex(64, (d, s) => {
      for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
        const u = (x + 0.5) / s * 2 - 1, v = (y + 0.5) / s * 2 - 1, r = Math.hypot(u, v), a = Math.atan2(v, u);
        let lum = 0;
        const sect = Math.abs(((a / (Math.PI / 6)) % 1 + 1) % 1 - 0.5);
        if (r > 0.66 && r < 0.86 && sect > 0.42) lum = 1;
        const hand = (ang, len, w) => { const hx = Math.cos(ang), hy = Math.sin(ang), t = u * hx + v * hy, p = Math.abs(-u * hy + v * hx); return t > -0.05 && t < len && p < w; };
        if (hand(1.2, 0.5, 0.06) || hand(-0.4, 0.72, 0.04)) lum = 1;
        const i = (y * s + x) * 4, g = lum ? 220 : 14 + hash(x, y, 1) * 6;
        d[i] = lum ? 170 : g; d[i + 1] = g; d[i + 2] = lum ? 180 : g + 2; d[i + 3] = 255;
      }
    }, true);
    // holographic reticle: 65-MOA-style ring with a centre dot and four ticks
    TX.reticle = dataTex(128, (d, s) => {
      for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
        const u = (x + 0.5) / s * 2 - 1, v = (y + 0.5) / s * 2 - 1, r = Math.hypot(u, v);
        let k = Math.exp(-Math.pow((r - 0.78) / 0.035, 2));
        if (Math.abs(u) < 0.03 && r > 0.5 && r < 0.64 || Math.abs(v) < 0.03 && r > 0.5 && r < 0.64) k = Math.max(k, 1);
        k = Math.max(k, Math.exp(-Math.pow(r / 0.06, 2)));
        if (r > 0.95) k = 0;
        const i = (y * s + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.min(255, k * 255);
      }
    });
    TX.reticle.wrapS = TX.reticle.wrapT = THREE.ClampToEdgeWrapping;
    // coated objective lens: purple/green interference rings toward the rim
    TX.lens = dataTex(64, (d, s) => {
      for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
        const u = (x + 0.5) / s * 2 - 1, v = (y + 0.5) / s * 2 - 1, r = Math.min(1, Math.hypot(u, v)), i = (y * s + x) * 4;
        d[i] = 20 + 50 * r * r; d[i + 1] = 34 + 30 * Math.sin(r * 5) * r; d[i + 2] = 48 + 60 * r; d[i + 3] = 255;
      }
    }, true);
    TX.lens.wrapS = TX.lens.wrapT = THREE.ClampToEdgeWrapping;
    return TX;
  }

  // ---------- materials (vertex colours carry edge wear, UVs are box-projected at bake time) ----------
  const M = {};
  function mats() {
    if (M.alu) return M;
    const T = textures(), sv = (k) => new THREE.Vector2(k, k);
    const std = (o, wear, uvs) => { const m = new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughnessMap: T.rough }, o)); m.userData.wear = wear || 1; m.userData.uvs = uvs || 14; return m; };
    M.alu = std({ color: 0x1d1f22, roughness: 0.5, metalness: 0.65, normalMap: T.scratch, normalScale: sv(0.35), envMapIntensity: 1.25 }, 3.2);       // black anodised
    M.cera = std({ color: 0x8c7552, roughness: 0.62, metalness: 0.18, normalMap: T.stipple, normalScale: sv(0.05), envMapIntensity: 0.9 }, 1.45);    // FDE Cerakote
    M.olive = std({ color: 0x4a5040, roughness: 0.6, metalness: 0.2, normalMap: T.stipple, normalScale: sv(0.05), envMapIntensity: 0.9 }, 1.7);     // ranger-green Cerakote
    M.steel = std({ color: 0x2e3033, roughness: 0.36, metalness: 0.9, normalMap: T.scratch, normalScale: sv(0.3), envMapIntensity: 1.35 }, 2.2);
    M.park = std({ color: 0x30302d, roughness: 0.62, metalness: 0.6, normalMap: T.scratch, normalScale: sv(0.25) }, 1.8);                          // phosphated barrel
    M.bright = std({ color: 0x8a8a88, roughness: 0.25, metalness: 1, normalMap: T.scratch, normalScale: sv(0.2), envMapIntensity: 1.4 }, 1);       // polished bolt
    M.poly = std({ color: 0x1e1f21, roughness: 0.74, metalness: 0.04, normalMap: T.stipple, normalScale: sv(0.45) }, 1.5);
    M.rubber = std({ color: 0x151515, roughness: 0.92, metalness: 0, normalMap: T.stipple, normalScale: sv(0.3) }, 1.2);
    M.knurl = std({ color: 0x222325, roughness: 0.45, metalness: 0.8, normalMap: T.knurl, normalScale: sv(0.8) }, 1.6, 60);
    M.port = new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.8, metalness: 0.3 }); M.port.userData.wear = 1;
    M.brass = std({ color: 0xb58d4a, roughness: 0.3, metalness: 1 }, 1);
    M.glass = new THREE.MeshStandardMaterial({ color: 0xbfe0ff, roughness: 0.03, metalness: 0.95, transparent: true, opacity: 0.14, envMapIntensity: 2.6, depthWrite: false });
    M.glassF = new THREE.MeshStandardMaterial({ color: 0x9cc8ff, emissive: 0x200805, roughness: 0.05, metalness: 0.9, transparent: true, opacity: 0.2, envMapIntensity: 2.2, depthWrite: false });
    M.lens = new THREE.MeshStandardMaterial({ map: T.lens, color: 0x9aa4b4, roughness: 0.04, metalness: 1, envMapIntensity: 2.0 });
    M.dot = new THREE.MeshBasicMaterial({ map: T.reticle, color: new THREE.Color(0xff2a1a).multiplyScalar(5), transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, toneMapped: false });
    // hands and arms
    M.glove = std({ color: 0x46473c, roughness: 0.9, metalness: 0, normalMap: T.weave, normalScale: sv(0.6) }, 1.25, 45);       // olive-grey synthetic
    M.palm = std({ color: 0x2b2722, roughness: 0.78, metalness: 0, normalMap: T.stipple, normalScale: sv(0.25) }, 1.2, 30);     // suede palm
    M.pad = std({ color: 0x262624, roughness: 0.55, metalness: 0.05, normalMap: T.stipple, normalScale: sv(0.2) }, 1.8);        // moulded knuckle armour
    M.sleeve = new THREE.MeshStandardMaterial({ map: T.camo, roughness: 0.96, metalness: 0, normalMap: T.weave, normalScale: sv(0.5) });
    M.strap = std({ color: 0x24241f, roughness: 0.85, metalness: 0, normalMap: T.weave, normalScale: sv(0.5) }, 1, 60);
    M.watch = std({ color: 0x1b1c1d, roughness: 0.4, metalness: 0.5 }, 2.4);
    M.dial = new THREE.MeshStandardMaterial({ map: T.dial, emissiveMap: T.dial, emissive: 0x77ffaa, emissiveIntensity: 0.6, roughness: 0.3, metalness: 0.1 });
    // new arsenal: shotgun shells, blade steel, wood furniture, grenade bodies, rocket warhead
    M.shell = std({ color: 0x8e1d17, roughness: 0.55, metalness: 0.05, normalMap: T.stipple, normalScale: sv(0.1) }, 1.3);
    M.blade = std({ color: 0x9a9c9e, roughness: 0.22, metalness: 1, normalMap: T.scratch, normalScale: sv(0.35), envMapIntensity: 1.6 }, 1.5, 40);
    M.wood = std({ color: 0x5a3a22, roughness: 0.66, metalness: 0, normalMap: T.weave, normalScale: sv(0.12) }, 1.4, 30);
    M.od = std({ color: 0x3f4632, roughness: 0.7, metalness: 0.25, normalMap: T.stipple, normalScale: sv(0.12) }, 1.7);
    M.grey = std({ color: 0x5b5f5c, roughness: 0.6, metalness: 0.4, normalMap: T.scratch, normalScale: sv(0.2) }, 1.5);
    M.warhead = std({ color: 0x4d5a3a, roughness: 0.45, metalness: 0.5, normalMap: T.scratch, normalScale: sv(0.25) }, 1.6);
    M.yellow = std({ color: 0xb89a22, roughness: 0.5, metalness: 0.2 }, 1.2);
    return M;
  }

  // ---------- geometry builders (cached) ----------
  const GC = {};
  let LO = false; // low-detail extrusion (bot guns): one bevel segment, no corner subdivision
  function cached(key, fn) { return GC[key] || (GC[key] = fn()); }
  // closed polygon path with rounded corners (r: number or per-corner array)
  function addPath(path, pts, r) {
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const p = pts[i], a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n], rr = Array.isArray(r) ? r[i] : r;
      if (!rr) { if (i === 0) path.moveTo(p[0], p[1]); else path.lineTo(p[0], p[1]); continue; }
      const da = Math.hypot(a[0] - p[0], a[1] - p[1]), db = Math.hypot(b[0] - p[0], b[1] - p[1]);
      const ra = Math.min(rr, da * 0.45), rb = Math.min(rr, db * 0.45);
      const x1 = p[0] + (a[0] - p[0]) / da * ra, y1 = p[1] + (a[1] - p[1]) / da * ra;
      if (i === 0) path.moveTo(x1, y1); else path.lineTo(x1, y1);
      path.quadraticCurveTo(p[0], p[1], p[0] + (b[0] - p[0]) / db * rb, p[1] + (b[1] - p[1]) / db * rb);
    }
    path.closePath();
    return path;
  }
  function rrect(x0, y0, x1, y1) { return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }
  // extrude a 2D outline (optionally with holes) along local z, centred; tags bevel vertices as worn edges
  function extrude(pts, depth, bev, round, holes) {
    const s = addPath(new THREE.Shape(), pts, round);
    if (holes) for (const h of holes) s.holes.push(addPath(new THREE.Path(), h.pts || h, h.r != null ? h.r : round));
    const b = Math.max(0, Math.min(bev, depth * 0.45));
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(1e-4, depth - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: b > 0 && !LO ? 2 : 1, curveSegments: LO ? 1 : 4 });
    g.translate(0, 0, -(depth - 2 * b) / 2);
    g.computeVertexNormals();
    const n = g.attributes.normal, w = new Float32Array(n.count);
    for (let i = 0; i < n.count; i++) { const z = Math.abs(n.getZ(i)); w[i] = z > 0.12 && z < 0.97 ? 1 : 0; }
    g.setAttribute('wear', new THREE.BufferAttribute(w, 1));
    return g;
  }
  const gBox = (w, h, d, b) => cached('b' + [w, h, d, b], () => extrude(rrect(-w / 2, -h / 2, w / 2, h / 2), d, b == null ? Math.min(0.0025, Math.min(w, h, d) * 0.2) : b, Math.min(w, h) * 0.2));
  // side profile: outline in (z, y), extruded across x
  function gSide(key, pts, width, bev, round, holes) { return cached('s' + key, () => { const g = extrude(pts, width, bev, round, holes); g.rotateY(-Math.PI / 2); return g; }); }
  // cross-section: outline in (x, y), extruded along z
  function gSec(key, pts, len, bev, round, holes) { return cached('c' + key, () => extrude(pts, len, bev, round, holes)); }
  // plan: outline in (x, z), extruded along y
  function gPlan(key, pts, thick, bev, round, holes) { return cached('p' + key, () => { const g = extrude(pts, thick, bev, round, holes); g.rotateX(Math.PI / 2); return g; }); }
  const gCyl = (r, len, seg, r2) => cached('y' + [r, len, seg, r2], () => { const g = new THREE.CylinderGeometry(r2 == null ? r : r2, r, len, seg || 12); g.rotateX(Math.PI / 2); return g; }); // r at -z(front), r2 at +z
  const gCylX = (r, len, seg) => cached('x' + [r, len, seg], () => { const g = new THREE.CylinderGeometry(r, r, len, seg || 10); g.rotateZ(Math.PI / 2); return g; });
  const gCylY = (r, len, seg) => cached('v' + [r, len, seg], () => new THREE.CylinderGeometry(r, r, len, seg || 12));
  // lathe profile [[radius, z]...] (ascending z) around the z axis
  function gLathe(key, prof, seg) { return cached('l' + key, () => { const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), seg || 16); g.rotateX(Math.PI / 2); g.computeVertexNormals(); return g; }); }
  const gTorus = (R, r, seg) => cached('t' + [R, r, seg], () => new THREE.TorusGeometry(R, r, 6, seg || 20));
  const gCaps = (r, len) => cached('k' + [r, len], () => new THREE.CapsuleGeometry(r, Math.max(0.001, len), 3, 8));
  const gSphere = (r) => cached('o' + r, () => new THREE.SphereGeometry(r, 10, 8));
  const gCircle = (r, seg) => cached('r' + [r, seg], () => new THREE.CircleGeometry(r, seg || 24));
  const gPlane = (w, h) => cached('q' + [w, h], () => new THREE.PlaneGeometry(w, h));

  function mesh(g, geo, mat, x, y, z, rx, ry, rz, o) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
    if (o) Object.assign(m.userData, o);
    g.add(m); return m;
  }

  // ---------- bake: merge every mesh under `root` into one mesh per material ----------
  const _m = new THREE.Matrix4(), _inv = new THREE.Matrix4(), _nm = new THREE.Matrix3(), _v = new THREE.Vector3(), _n = new THREE.Vector3();
  function bake(root, name) {
    root.updateMatrixWorld(true);
    _inv.copy(root.matrixWorld).invert();
    const buckets = new Map();
    root.traverse(o => {
      if (!o.isMesh) return;
      let b = buckets.get(o.material); if (!b) buckets.set(o.material, b = []);
      b.push({ geo: o.geometry, m: new THREE.Matrix4().multiplyMatrices(_inv, o.matrixWorld), ud: o.userData });
    });
    const out = new THREE.Group(); out.name = name || 'baked';
    for (const [mat, items] of buckets) {
      let count = 0;
      const geos = items.map(it => { const g = it.geo.index ? it.geo.toNonIndexed() : it.geo; count += g.attributes.position.count; return g; });
      const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), uv = new Float32Array(count * 2), col = new Float32Array(count * 3);
      const uvs = (mat.userData && mat.userData.uvs) || 14, wearK = (mat.userData && mat.userData.wear) || 1;
      let o = 0;
      items.forEach((it, gi) => {
        const g = geos[gi], P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, W = g.attributes.wear;
        _nm.getNormalMatrix(it.m);
        const flip = it.m.determinant() < 0, tint = it.ud.tint || 1, keep = it.ud.keepUV, wear = it.ud.noWear ? 0 : 1;
        for (let t = 0; t < P.count; t += 3) for (let c = 0; c < 3; c++) {
          const i = t + (flip && c ? 3 - c : c);
          _v.fromBufferAttribute(P, i).applyMatrix4(it.m); _n.fromBufferAttribute(N, i).applyMatrix3(_nm).normalize();
          pos[o * 3] = _v.x; pos[o * 3 + 1] = _v.y; pos[o * 3 + 2] = _v.z; nor[o * 3] = _n.x; nor[o * 3 + 1] = _n.y; nor[o * 3 + 2] = _n.z;
          if (keep && U) { uv[o * 2] = U.getX(i); uv[o * 2 + 1] = U.getY(i); } else {
            const ax = Math.abs(_n.x), ay = Math.abs(_n.y), az = Math.abs(_n.z);
            if (ax >= ay && ax >= az) { uv[o * 2] = _v.z * uvs; uv[o * 2 + 1] = _v.y * uvs; }
            else if (ay >= az) { uv[o * 2] = _v.x * uvs; uv[o * 2 + 1] = _v.z * uvs; }
            else { uv[o * 2] = _v.x * uvs; uv[o * 2 + 1] = _v.y * uvs; }
          }
          const w = W ? W.getX(i) * wear : 0, k = tint * (1 + (wearK - 1) * w);
          col[o * 3] = col[o * 3 + 1] = col[o * 3 + 2] = k;
          o++;
        }
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.computeBoundingSphere(); g.computeBoundingBox();
      const mm = new THREE.Mesh(g, mat); mm.castShadow = mm.receiveShadow = false;
      if (mat.transparent) mm.renderOrder = 2;
      out.add(mm);
    }
    return out;
  }

  // orient an object from a "fingers" direction (local +Y) and a "back of hand" direction (local +Z)
  const _b = new THREE.Matrix4(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();
  function basisQuat(Y, Z, q) {
    _z.set(Z[0], Z[1], Z[2]).normalize(); _y.set(Y[0], Y[1], Y[2]);
    _x.crossVectors(_y, _z).normalize(); _y.crossVectors(_z, _x).normalize();
    _b.makeBasis(_x, _y, _z);
    return (q || new THREE.Quaternion()).setFromRotationMatrix(_b);
  }

  // ---------- shared gun parts ----------
  // Picatinny rail along z from z0 (rear) to z1 (front), base at y; teeth every 10 mm
  function rail(g, mat, z0, z1, y, x, rz) {
    const L = z0 - z1, grp = new THREE.Group(); grp.position.set(x || 0, y, (z0 + z1) / 2); if (rz) grp.rotation.z = rz; g.add(grp);
    mesh(grp, gSec('railbase' + L.toFixed(4), [[-0.0105, 0], [0.0105, 0], [0.0105, 0.0035], [0.0085, 0.006], [-0.0085, 0.006], [-0.0105, 0.0035]], L, 0, 0), mat, 0, 0, 0);
    const tooth = gSec('tooth', [[-0.0085, 0], [0.0085, 0], [0.0107, 0.0022], [0.0107, 0.004], [0.0092, 0.0056], [-0.0092, 0.0056], [-0.0107, 0.004], [-0.0107, 0.0022]], 0.0052, 0, 0);
    const n = Math.floor((L - 0.004) / 0.01);
    for (let k = 0; k < n; k++) mesh(grp, tooth, mat, 0, 0.0058, L / 2 - 0.0045 - k * 0.01);
    return grp;
  }
  // rows of M-LOK style slot outlines (as holes) along z, in (z, y) or (x, z) depending on use
  function slots(z0, n, step, len, h, c) {
    const out = [];
    for (let k = 0; k < n; k++) { const z = z0 - k * step; out.push({ pts: rrect(z - len / 2, c - h / 2, z + len / 2, c + h / 2), r: h * 0.49 }); }
    return out;
  }
  // octagonal free-float handguard with M-LOK slots on sides and bottom, rail on top
  function handguard(g, mat, z0, z1, cy, h, nSlots, railMat) {
    const L = z0 - z1, zc = (z0 + z1) / 2, s = 2 * h * Math.tan(Math.PI / 8), t = 0.0034, key = [z0, z1, cy, h, nSlots].join();
    const step = (L - 0.04) / nSlots;
    const sh = slots(z0 - 0.02 - step / 2, nSlots, step, step * 0.72, s * 0.34, cy);
    const side = gSide('hgs' + key, rrect(z1, cy - s / 2, z0, cy + s / 2), t, 0.0008, 0.001, sh);
    mesh(g, side, mat, h - t / 2, 0, 0); mesh(g, side, mat, -h + t / 2, 0, 0);
    const bh = slots(z0 - 0.02 - step / 2, nSlots, step, step * 0.72, s * 0.34, 0).map(o => ({ pts: o.pts.map(p => [p[1], p[0]]), r: o.r }));
    mesh(g, gPlan('hgb' + key, rrect(-s / 2, z1, s / 2, z0), t, 0.0008, 0.001, bh), mat, 0, cy - h + t / 2, 0);
    mesh(g, gBox(s, t, L, 0.0008), mat, 0, cy + h - t / 2, zc);
    const ch = gBox(s + 0.0012, t, L, 0.0008), d = h - t / 2;
    for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) mesh(g, ch, mat, sx * d * Math.SQRT1_2, cy + sy * d * Math.SQRT1_2, zc, 0, 0, -sx * sy * Math.PI / 4);
    // dark liner seen through the slots, end cap ring, top riser + rail
    const oct = []; for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4, r = (h - t - 0.0015) / Math.cos(Math.PI / 8); oct.push([Math.cos(a) * r, Math.sin(a) * r]); }
    mesh(g, gSec('liner' + key, oct, L - 0.004, 0, 0), M.port, 0, cy, zc);
    const ring = []; for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4, r = h / Math.cos(Math.PI / 8); ring.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const hole = []; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; hole.push([Math.cos(a) * 0.0115, Math.sin(a) * 0.0115 - (cy - 0) * 0]); }
    mesh(g, gSec('hgcap' + key, ring, 0.005, 0.0012, 0.0015, [{ pts: hole.map(p => [p[0], p[1] - 0.006]), r: 0 }]), mat, 0, cy, z1 - 0.0025);
    mesh(g, gBox(0.021, 0.004, L - 0.006, 0.0006), railMat || mat, 0, cy + h + 0.002, zc);
    rail(g, railMat || mat, z0 - 0.003, z1 + 0.003, cy + h + 0.004);
  }

  // ---------- the three guns (gun-local: origin at the grip, -Z forward, +Y up) ----------
  function buildAR(g, parts) {
    const m = mats(), B = BORE.ar, S = SIGHT.ar, F = m.cera;
    // upper receiver + flat-top rail
    mesh(g, gSide('arUp', [[0.088, 0.014], [0.088, 0.064], [0.08, 0.0705], [-0.19, 0.0705], [-0.19, 0.02], [-0.172, 0.006], [-0.15, 0.006], [-0.14, 0.014]], 0.046, 0.0025, 0.003), F, 0, 0, 0);
    rail(g, F, 0.085, -0.188, 0.0705);
    // forward assist, brass deflector, ejection port with bolt carrier and open dust cover
    mesh(g, gCyl(0.0075, 0.03, 12), F, 0.025, 0.05, 0.062, 0, -0.25, 0); mesh(g, gLathe('fa', [[0.0001, 0.0], [0.0085, 0.0], [0.0085, 0.008], [0.0065, 0.011], [0.0001, 0.011]], 12), m.alu, 0.031, 0.05, 0.072, 0, -0.25, 0);
    mesh(g, gBox(0.009, 0.013, 0.016, 0.002), F, 0.025, 0.056, 0.018);
    mesh(g, gBox(0.002, 0.022, 0.058, 0.0006), m.port, 0.0232, 0.041, -0.036);
    mesh(g, gBox(0.002, 0.012, 0.034, 0.0006), m.bright, 0.0238, 0.042, -0.03);
    mesh(g, gBox(0.0015, 0.02, 0.062, 0.0005), F, 0.031, 0.024, -0.036, 0, 0, 0.55);
    // charging handle
    mesh(g, gBox(0.044, 0.007, 0.012, 0.0015), m.alu, 0, 0.064, 0.095); mesh(g, gBox(0.016, 0.006, 0.03, 0.0015), m.alu, 0, 0.064, 0.08);
    // lower receiver, magwell flare, trigger guard, trigger, controls, pins
    mesh(g, gSide('arLo', [[0.082, 0.0135], [0.082, -0.018], [0.07, -0.032], [-0.094, -0.032], [-0.097, -0.058], [-0.176, -0.061], [-0.172, -0.03], [-0.176, -0.004], [-0.166, 0.0135]], 0.044, 0.0025, 0.003), F, 0, 0, 0);
    mesh(g, gBox(0.05, 0.008, 0.086, 0.002), F, 0, -0.057, -0.136);
    mesh(g, gSide('arTg', [[-0.1, -0.031], [-0.1, -0.061], [0.0, -0.061], [0.012, -0.05], [0.012, -0.031]], 0.012, 0.0015, 0.004, [{ pts: [[-0.093, -0.034], [-0.093, -0.055], [-0.002, -0.055], [0.005, -0.046], [0.005, -0.034]], r: 0.003 }]), m.alu, 0, 0, 0);
    mesh(g, gSide('arTr', [[-0.044, -0.031], [-0.05, -0.042], [-0.057, -0.052], [-0.055, -0.055], [-0.049, -0.046], [-0.042, -0.033]], 0.006, 0.001, 0.002), m.steel, 0, 0, 0);
    mesh(g, gCylX(0.0055, 0.006), m.alu, -0.024, -0.006, 0.035); mesh(g, gBox(0.003, 0.006, 0.022, 0.001), m.alu, -0.027, -0.003, 0.025, 0.3, 0, 0); // selector
    mesh(g, gBox(0.004, 0.022, 0.012, 0.0012), m.alu, -0.024, 0.004, -0.088); // bolt catch
    mesh(g, gCylX(0.0055, 0.005), m.alu, 0.0245, -0.012, -0.086); // mag release
    for (const z of [-0.155, 0.068]) mesh(g, gCylX(0.0034, 0.047, 10), m.steel, 0, 0.007, z);
    // pistol grip (stippled polymer, raked, finger grooves)
    mesh(g, gSide('arGrip', [[0.032, -0.03], [0.04, -0.048], [0.036, -0.06], [0.046, -0.075], [0.044, -0.088], [0.055, -0.104], [0.065, -0.128], [0.072, -0.137], [0.108, -0.137], [0.11, -0.128], [0.093, -0.07], [0.087, -0.045], [0.094, -0.035], [0.086, -0.029]], 0.031, 0.0065, 0.007), m.poly, 0, 0, 0);
    // buffer tube, castle nut, end plate, stock with cheek, lightening hole, buttpad, lever, QD cup
    mesh(g, gCyl(0.0145, 0.2, 16), m.alu, 0, 0.03, 0.18); mesh(g, gLathe('castle', [[0.0146, 0.0], [0.019, 0.0], [0.019, 0.008], [0.0146, 0.008]], 14), m.alu, 0, 0.03, 0.084);
    mesh(g, gBox(0.05, 0.03, 0.004, 0.0012), m.alu, 0, 0.022, 0.0835);
    mesh(g, gSide('arStock', [[0.165, 0.006], [0.165, 0.05], [0.21, 0.058], [0.3, 0.062], [0.312, 0.07], [0.312, -0.086], [0.292, -0.09], [0.272, -0.04], [0.21, -0.008], [0.18, 0.0]], 0.042, 0.004, 0.006, [{ pts: [[0.232, -0.02], [0.288, -0.07], [0.29, -0.022]], r: 0.006 }]), m.poly, 0, 0, 0);
    mesh(g, gSide('arPad', [[0.31, 0.072], [0.326, 0.07], [0.326, -0.088], [0.31, -0.09]], 0.046, 0.004, 0.005), m.rubber, 0, 0, 0);
    mesh(g, gBox(0.012, 0.008, 0.04, 0.002), m.alu, 0, 0.006, 0.19); mesh(g, gCylX(0.0065, 0.046), m.alu, 0, 0.0, 0.27);
    // handguard, barrel, muzzle device, folded sights
    handguard(g, F, -0.192, -0.472, 0.041, 0.026, 6);
    mesh(g, gCyl(0.0095, 0.14, 14), m.park, 0, B, -0.538);
    mesh(g, gLathe('arMuz', [[0.0098, -0.03], [0.012, -0.029], [0.0122, -0.0225], [0.0122, -0.003], [0.0105, 0.0], [0.0098, 0.0]], 14), m.steel, 0, B, -0.608);
    mesh(g, gLathe('arMuz2', [[0.0105, -0.03], [0.0117, -0.028], [0.0117, 0.0], [0.0105, 0.001]], 14), m.steel, 0, B, -0.636);
    for (let k = 0; k < 3; k++) { const a = Math.PI / 2 + k * Math.PI * 2 / 3; mesh(g, gBox(0.0032, 0.0032, 0.028, 0.0004), m.port, Math.cos(a) * 0.0105, B + Math.sin(a) * 0.0105, -0.652, 0, 0, a); }
    mesh(g, gBox(0.02, 0.006, 0.026, 0.0015), m.alu, 0, 0.0855, -0.455); mesh(g, gBox(0.012, 0.004, 0.022, 0.001), m.alu, 0, 0.09, -0.452);
    mesh(g, gBox(0.024, 0.009, 0.03, 0.002), m.alu, 0, 0.087, 0.066);
    // holographic sight: clamp base, housing, window frames, hood walls/roof, buttons, battery cap, glass
    mesh(g, gBox(0.032, 0.009, 0.1, 0.0015), m.alu, 0, 0.0865, -0.055); mesh(g, gCylX(0.0055, 0.008), m.knurl, -0.019, 0.086, -0.07);
    mesh(g, gBox(0.05, 0.018, 0.104, 0.003), m.alu, 0, 0.1, -0.055);
    const fr = gSec('holoFr', rrect(-0.03, -0.0215, 0.03, 0.0225), 0.006, 0.0015, 0.004, [{ pts: rrect(-0.022, -0.017, 0.022, 0.017), r: 0.003 }]);
    mesh(g, fr, m.alu, 0, S, -0.006); mesh(g, fr, m.alu, 0, S, -0.104);
    mesh(g, gBox(0.006, 0.042, 0.1, 0.0015), m.alu, 0.027, S + 0.001, -0.055); mesh(g, gBox(0.006, 0.042, 0.1, 0.0015), m.alu, -0.027, S + 0.001, -0.055);
    mesh(g, gBox(0.06, 0.006, 0.1, 0.002), m.alu, 0, S + 0.0195, -0.055);
    mesh(g, gBox(0.009, 0.006, 0.004, 0.0012), m.rubber, 0.012, 0.1, -0.002); mesh(g, gBox(0.009, 0.006, 0.004, 0.0012), m.rubber, -0.012, 0.1, -0.002);
    mesh(g, gCylX(0.0075, 0.052, 14), m.knurl, 0, 0.1, -0.103);
    mesh(g, gPlane(0.044, 0.034), m.glass, 0, S, -0.0095); mesh(g, gPlane(0.044, 0.034), m.glassF, 0, S, -0.101);
    parts.hood = new THREE.Object3D(); parts.hood.position.set(0, S, -0.055);
    // PMAG-style polymer magazine (own group: reload moves it)
    const mag = new THREE.Group();
    mesh(mag, cached('arMagG', () => { const s = new THREE.Shape(); s.moveTo(0.032, 0.05); s.lineTo(-0.032, 0.05); s.lineTo(-0.034, 0.0); s.quadraticCurveTo(-0.037, -0.065, -0.053, -0.11); s.lineTo(0.019, -0.121); s.quadraticCurveTo(0.028, -0.055, 0.032, 0.05); const g2 = new THREE.ExtrudeGeometry(s, { depth: 0.019, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelOffset: -0.003, bevelSegments: 2, curveSegments: 6 }); g2.translate(0, 0, -0.0095); g2.rotateY(-Math.PI / 2); g2.computeVertexNormals(); return g2; }), m.poly, 0, 0, 0);
    for (let k = 0; k < 4; k++) { const t = 0.35 + k * 0.17, y = 0.0 - t * 0.11, z = -0.035 * (1 - t) - 0.053 * t + 0.03; mesh(mag, gBox(0.027, 0.0035, 0.05, 0.001), m.poly, 0, y - 0.02, z - 0.012 - k * 0.002, -0.18 - k * 0.04, 0, 0); }
    mesh(mag, gBox(0.031, 0.012, 0.08, 0.003), m.poly, 0, -0.121, -0.016, -0.15, 0, 0);
    mag.position.set(0, -0.07, -0.135);
    parts.mag = mag;
    return { muzzleZ: -0.668, port: [0.03, 0.045, -0.035], grip: { top: [0.06, -0.03, 0.05], axis: [0, -0.1, 0.034] }, fore: -0.34 };
  }

  function buildSMG(g, parts) {
    const m = mats(), B = BORE.smg, S = SIGHT.smg, K = m.alu;
    // stamped receiver tube with pressed ribs, rear cap, cocking tube, front trunnion
    mesh(g, gSec('smgRec', [[-0.022, 0.008], [0.022, 0.008], [0.022, 0.058], [0.012, 0.073], [-0.012, 0.073], [-0.022, 0.058]], 0.27, 0.002, [0.003, 0.003, 0.004, 0.01, 0.01, 0.004]), K, 0, 0, -0.04);
    for (const sx of [1, -1]) { mesh(g, gBox(0.003, 0.006, 0.2, 0.001), K, sx * 0.0225, 0.048, -0.05); mesh(g, gBox(0.003, 0.004, 0.12, 0.001), K, sx * 0.0225, 0.022, -0.02); }
    mesh(g, gBox(0.048, 0.06, 0.012, 0.003), K, 0, 0.04, 0.099);
    mesh(g, gCyl(0.0125, 0.18, 16), K, 0, 0.057, -0.26); mesh(g, gLathe('smgCap', [[0.0001, -0.008], [0.011, -0.008], [0.013, -0.004], [0.013, 0.0]], 16), K, 0, 0.057, -0.35);
    // cocking handle (left, forward)
    mesh(g, gBox(0.02, 0.005, 0.008, 0.0015), m.steel, -0.02, 0.064, -0.31, 0, 0, 0.35); mesh(g, gSphere(0.0055), m.poly, -0.031, 0.068, -0.31);
    // slim ribbed handguard
    mesh(g, gSide('smgHg', [[-0.172, 0.047], [-0.335, 0.047], [-0.335, 0.008], [-0.325, -0.004], [-0.182, -0.004], [-0.172, 0.006]], 0.054, 0.006, 0.006), m.poly, 0, 0, 0);
    for (let k = 0; k < 4; k++) for (const sx of [1, -1]) mesh(g, gBox(0.003, 0.004, 0.14, 0.001), m.poly, sx * 0.0275, 0.008 + k * 0.01, -0.255);
    // barrel, three lugs, thread cap, front sight base + globe + post
    mesh(g, gCyl(0.008, 0.05, 14), m.steel, 0, B, -0.37);
    for (let k = 0; k < 3; k++) { const a = Math.PI / 2 + k * Math.PI * 2 / 3; mesh(g, gBox(0.006, 0.005, 0.012, 0.001), m.steel, Math.cos(a) * 0.01, B + Math.sin(a) * 0.01, -0.365, 0, 0, a); }
    mesh(g, gCyl(0.0092, 0.012, 14), m.steel, 0, B, -0.399);
    mesh(g, gBox(0.016, 0.06, 0.016, 0.003), K, 0, 0.06, -0.338);
    mesh(g, cached('smgGlobe', () => new THREE.TorusGeometry(0.0115, 0.0022, 6, 24)), K, 0, S, -0.338);
    mesh(g, gBox(0.0025, 0.012, 0.003, 0.0004), K, 0, S - 0.006, -0.338);
    // rear diopter drum: plate with an aperture on the sight line plus drum sides
    mesh(g, gSec('smgRear', rrect(-0.011, -0.022, 0.011, 0.012), 0.006, 0.0015, 0.004, [{ pts: [[-0.0042, -0.0042], [0.0042, -0.0042], [0.0042, 0.0042], [-0.0042, 0.0042]], r: 0.0042 }]), K, 0, S, 0.06);
    mesh(g, gCylX(0.012, 0.006, 14), K, 0.016, S - 0.004, 0.06); mesh(g, gCylX(0.012, 0.006, 14), K, -0.016, S - 0.004, 0.06);
    mesh(g, gBox(0.034, 0.012, 0.03, 0.002), K, 0, 0.078, 0.06);
    // ejection port
    mesh(g, gBox(0.002, 0.02, 0.045, 0.0006), m.port, 0.0225, 0.043, -0.05); mesh(g, gBox(0.002, 0.01, 0.03, 0.0005), m.bright, 0.0231, 0.044, -0.05);
    // polymer trigger group + ergonomic grip, guard, selector, magwell
    mesh(g, gSide('smgLo', [[0.03, 0.009], [0.03, -0.02], [-0.06, -0.02], [-0.065, 0.009]], 0.04, 0.003, 0.004), m.poly, 0, 0, 0);
    mesh(g, gSide('smgGrip', [[0.025, -0.018], [0.032, -0.04], [0.028, -0.052], [0.038, -0.068], [0.036, -0.082], [0.048, -0.1], [0.056, -0.122], [0.094, -0.124], [0.097, -0.115], [0.078, -0.05], [0.074, -0.02]], 0.032, 0.006, 0.007), m.poly, 0, 0, 0);
    mesh(g, gSide('smgTg', [[-0.068, -0.018], [-0.075, -0.05], [0.0, -0.058], [0.025, -0.04], [0.025, -0.018]], 0.014, 0.002, 0.008, [{ pts: [[-0.062, -0.021], [-0.066, -0.046], [-0.002, -0.051], [0.018, -0.036], [0.018, -0.021]], r: 0.006 }]), m.poly, 0, 0, 0);
    mesh(g, gSide('smgTr', [[-0.032, -0.02], [-0.037, -0.032], [-0.043, -0.04], [-0.041, -0.043], [-0.035, -0.035], [-0.029, -0.021]], 0.006, 0.001, 0.002), m.steel, 0, 0, 0);
    mesh(g, gCylX(0.007, 0.005), m.steel, -0.022, -0.004, 0.012); mesh(g, gBox(0.003, 0.005, 0.02, 0.001), m.steel, -0.025, -0.004, 0.004, -0.4, 0, 0);
    mesh(g, gBox(0.032, 0.04, 0.062, 0.003), K, 0, -0.008, -0.1);
    // A3-style retractable stock: struts, butt plate, rubber pad
    for (const sx of [1, -1]) { mesh(g, gBox(0.005, 0.01, 0.18, 0.0015), m.steel, sx * 0.025, 0.052, 0.185); mesh(g, gBox(0.005, 0.008, 0.18, 0.0015), m.steel, sx * 0.025, 0.016, 0.185); }
    mesh(g, gSide('smgButt', [[0.27, 0.068], [0.285, 0.068], [0.285, -0.06], [0.27, -0.055], [0.268, 0.0]], 0.05, 0.003, 0.006), m.steel, 0, 0, 0);
    mesh(g, gSide('smgPad', [[0.284, 0.07], [0.296, 0.068], [0.296, -0.062], [0.284, -0.062]], 0.052, 0.003, 0.005), m.rubber, 0, 0, 0);
    parts.hood = null;
    // curved steel 30-round magazine
    const mag = new THREE.Group();
    mesh(mag, cached('smgMagG', () => { const s = new THREE.Shape(); s.moveTo(0.022, 0.07); s.lineTo(-0.022, 0.07); s.lineTo(-0.024, 0.02); s.quadraticCurveTo(-0.03, -0.06, -0.068, -0.115); s.lineTo(-0.028, -0.132); s.quadraticCurveTo(0.014, -0.05, 0.022, 0.07); const g2 = new THREE.ExtrudeGeometry(s, { depth: 0.017, bevelEnabled: true, bevelThickness: 0.0025, bevelSize: 0.0025, bevelOffset: -0.0025, bevelSegments: 2, curveSegments: 8 }); g2.translate(0, 0, -0.0085); g2.rotateY(-Math.PI / 2); g2.computeVertexNormals(); return g2; }), m.steel, 0, 0, 0);
    for (const t of [0.25, 0.6]) mesh(mag, gBox(0.0235, 0.08, 0.004, 0.001), m.steel, 0, -0.04 + (0.5 - t) * 0.04, -0.01 - t * 0.02, -0.35 - t * 0.2, 0, 0);
    mesh(mag, gBox(0.026, 0.008, 0.046, 0.002), m.poly, 0, -0.124, -0.048, -0.4, 0, 0);
    mag.position.set(0, -0.08, -0.1);
    parts.mag = mag;
    return { muzzleZ: -0.406, port: [0.03, 0.045, -0.05], grip: { top: [0.05, -0.02, 0.05], axis: [0, -0.1, 0.03] }, fore: -0.27 };
  }

  function buildSniper(g, parts) {
    const m = mats(), B = BORE.sniper, S = SIGHT.sniper, C = m.olive;
    // action, rail, bolt shroud, chassis lower, magwell
    mesh(g, gSec('snAct', [[-0.021, 0.02], [0.021, 0.02], [0.021, 0.058], [0.014, 0.066], [-0.014, 0.066], [-0.021, 0.058]], 0.26, 0.002, 0.003), m.alu, 0, 0, -0.02);
    rail(g, m.alu, 0.105, -0.17, 0.066);
    mesh(g, gLathe('snShroud', [[0.0001, 0.0], [0.016, 0.0], [0.016, 0.02], [0.012, 0.03], [0.0001, 0.03]], 16), m.steel, 0, B + 0.004, 0.108);
    mesh(g, gSide('snChassis', [[0.125, 0.022], [0.125, -0.012], [0.1, -0.03], [-0.04, -0.03], [-0.046, -0.072], [-0.165, -0.072], [-0.17, -0.02], [-0.2, 0.0], [-0.2, 0.022]], 0.052, 0.003, 0.004), C, 0, 0, 0);
    mesh(g, gBox(0.002, 0.018, 0.06, 0.0006), m.port, 0.0212, 0.045, -0.0);
    // trigger guard, trigger, grip
    mesh(g, gSide('snTg', [[-0.07, -0.029], [-0.07, -0.065], [0.02, -0.065], [0.03, -0.05], [0.03, -0.029]], 0.012, 0.0015, 0.005, [{ pts: [[-0.063, -0.032], [-0.063, -0.058], [0.016, -0.058], [0.022, -0.046], [0.022, -0.032]], r: 0.004 }]), C, 0, 0, 0);
    mesh(g, gSide('snTr', [[-0.02, -0.03], [-0.024, -0.042], [-0.03, -0.051], [-0.028, -0.054], [-0.022, -0.045], [-0.017, -0.031]], 0.006, 0.001, 0.002), m.steel, 0, 0, 0);
    mesh(g, gSide('snGrip', [[0.05, -0.03], [0.058, -0.05], [0.054, -0.062], [0.064, -0.077], [0.062, -0.09], [0.073, -0.106], [0.083, -0.13], [0.09, -0.139], [0.126, -0.139], [0.128, -0.13], [0.111, -0.072], [0.105, -0.045], [0.11, -0.03]], 0.032, 0.0065, 0.007), m.poly, 0, 0, 0);
    // long octagonal handguard, fluted barrel, big muzzle brake with side ports
    handguard(g, C, -0.2, -0.56, B + 0.004, 0.03, 8, C);
    const fl = []; for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, r = k % 4 === 2 ? 0.0118 : 0.0145; fl.push([Math.cos(a) * r, Math.sin(a) * r]); }
    mesh(g, gSec('snFlute', fl, 0.3, 0, 0.0015), m.steel, 0, B, -0.71);
    mesh(g, gCyl(0.0135, 0.04, 16), m.steel, 0, B, -0.88);
    mesh(g, gSide('snBrake', rrect(-0.985, B - 0.019, -0.9, B + 0.019), 0.042, 0.003, 0.004, [0, 1, 2].map(k => ({ pts: rrect(-0.918 - k * 0.022, B - 0.012, -0.906 - k * 0.022, B + 0.012), r: 0.004 }))), m.steel, 0, 0, 0);
    mesh(g, gCyl(0.0125, 0.06, 12), m.port, 0, B, -0.943);
    // folded bipod under the handguard
    mesh(g, gBox(0.03, 0.014, 0.03, 0.003), m.alu, 0, B - 0.04, -0.52);
    for (const sx of [1, -1]) { mesh(g, gCyl(0.0055, 0.17, 10), m.alu, sx * 0.011, B - 0.045, -0.43); mesh(g, gCyl(0.0042, 0.05, 10), m.steel, sx * 0.011, B - 0.045, -0.33); mesh(g, gSphere(0.007), m.rubber, sx * 0.011, B - 0.045, -0.305); }
    // folding skeleton stock: hinge, frame with holes, cheek riser on posts, buttpad, monopod
    mesh(g, gBox(0.05, 0.05, 0.03, 0.004), m.alu, 0, 0.0, 0.14);
    mesh(g, gSide('snStock', [[0.155, 0.035], [0.37, 0.045], [0.375, -0.09], [0.35, -0.1], [0.155, -0.03]], 0.04, 0.003, 0.008, [{ pts: [[0.18, 0.012], [0.33, 0.02], [0.34, -0.03], [0.2, -0.016]], r: 0.01 }, { pts: [[0.25, -0.05], [0.34, -0.055], [0.34, -0.08]], r: 0.008 }]), C, 0, 0, 0);
    mesh(g, gSide('snCheek', [[0.22, 0.072], [0.34, 0.075], [0.345, 0.062], [0.22, 0.058]], 0.044, 0.004, 0.006), C, 0, 0, 0);
    for (const z of [0.25, 0.32]) mesh(g, gCylY(0.004, 0.03, 10), m.steel, 0, 0.052, z);
    mesh(g, gSide('snPad', [[0.372, 0.06], [0.386, 0.058], [0.386, -0.098], [0.372, -0.1]], 0.048, 0.004, 0.006), m.rubber, 0, 0, 0);
    mesh(g, gCylY(0.006, 0.05, 10), m.alu, 0, -0.12, 0.34); mesh(g, gCylY(0.009, 0.008, 12), m.rubber, 0, -0.147, 0.34);
    // scope: rings, tube, objective bell + shade, eyepiece + mag ring, three turrets, lenses
    for (const z of [-0.02, -0.125]) { mesh(g, gBox(0.026, S - 0.078, 0.02, 0.002), m.alu, 0, (S + 0.078) / 2 - 0.006, z); mesh(g, gCyl(0.0205, 0.02, 20), m.alu, 0, S, z); }
    mesh(g, gCyl(0.017, 0.24, 20), m.alu, 0, S, -0.08);
    mesh(g, gLathe('snObj', [[0.017, -0.11], [0.03, -0.06], [0.0305, 0.0], [0.0285, 0.003]], 24), m.alu, 0, S, -0.2);
    mesh(g, gCyl(0.0305, 0.034, 24), m.alu, 0, S, -0.287);
    mesh(g, gLathe('snEye', [[0.017, 0.0], [0.0195, 0.03], [0.0215, 0.062], [0.024, 0.075], [0.024, 0.09], [0.021, 0.092]], 22), m.alu, 0, S, 0.04);
    mesh(g, gCyl(0.0215, 0.022, 24), m.knurl, 0, S, 0.07); mesh(g, gBox(0.006, 0.01, 0.01, 0.002), m.alu, 0.023, S + 0.004, 0.07);
    mesh(g, gCyl(0.0248, 0.014, 22), m.rubber, 0, S, 0.127);
    mesh(g, gBox(0.044, 0.03, 0.05, 0.006), m.alu, 0, S, -0.075);
    mesh(g, gCylY(0.0145, 0.022, 20), m.knurl, 0, S + 0.026, -0.075); mesh(g, gCylY(0.012, 0.004, 18), m.alu, 0, S + 0.039, -0.075);
    for (const sx of [1, -1]) { mesh(g, gCylX(0.012, 0.02, 18), m.knurl, sx * 0.031, S, -0.075); mesh(g, gCylX(0.009, 0.004, 16), m.alu, sx * 0.043, S, -0.075); }
    mesh(g, gCircle(0.027, 28), m.lens, 0, S, -0.302, 0, Math.PI, 0, { keepUV: true }); mesh(g, gCircle(0.019, 24), m.lens, 0, S, 0.135, 0, 0, 0, { keepUV: true });
    // bolt (own group: cycles after each shot)
    const bolt = new THREE.Group();
    mesh(bolt, gCyl(0.004, 0.036, 10), m.bright, 0.018, -0.01, 0, 0, Math.PI / 2, 0);
    mesh(bolt, gCyl(0.0105, 0.024, 14), m.knurl, 0.04, -0.012, 0, 0, Math.PI / 2, 0); mesh(bolt, gSphere(0.0105), m.alu, 0.052, -0.012, 0);
    mesh(bolt, gCyl(0.009, 0.04, 14), m.bright, 0, 0, -0.02);
    bolt.position.set(0.0, B + 0.004, 0.085);
    parts.bolt = bolt; parts.hood = null;
    // .50 cal box magazine
    const mag = new THREE.Group();
    mesh(mag, gBox(0.036, 0.1, 0.1, 0.004), m.alu, 0, 0, 0);
    for (let k = 0; k < 3; k++) for (const sx of [1, -1]) mesh(mag, gBox(0.002, 0.07, 0.006, 0.0006), m.alu, sx * 0.0185, -0.005, -0.03 + k * 0.03);
    mesh(mag, gBox(0.042, 0.012, 0.106, 0.003), m.poly, 0, -0.054, 0);
    mag.position.set(0, -0.06, -0.105);
    parts.mag = mag;
    return { muzzleZ: -0.99, port: [0.03, 0.05, 0.0], grip: { top: [0.08, -0.03, 0.05], axis: [0, -0.1, 0.034] }, fore: -0.38 };
  }

  // ---------- the new arsenal (same conventions: gun-local, origin at the grip, -Z forward, +Y up) ----------
  // shared pistol-grip lower so the right hand sits exactly where it does on the SMG
  function stdGrip(g, m, mat) {
    mesh(g, gSide('smgGrip', [[0.025, -0.018], [0.032, -0.04], [0.028, -0.052], [0.038, -0.068], [0.036, -0.082], [0.048, -0.1], [0.056, -0.122], [0.094, -0.124], [0.097, -0.115], [0.078, -0.05], [0.074, -0.02]], 0.032, 0.006, 0.007), mat || m.poly, 0, 0, 0);
    mesh(g, gSide('smgTg', [[-0.068, -0.018], [-0.075, -0.05], [0.0, -0.058], [0.025, -0.04], [0.025, -0.018]], 0.014, 0.002, 0.008, [{ pts: [[-0.062, -0.021], [-0.066, -0.046], [-0.002, -0.051], [0.018, -0.036], [0.018, -0.021]], r: 0.006 }]), mat || m.poly, 0, 0, 0);
    mesh(g, gSide('smgTr', [[-0.032, -0.02], [-0.037, -0.032], [-0.043, -0.04], [-0.041, -0.043], [-0.035, -0.035], [-0.029, -0.021]], 0.006, 0.001, 0.002), m.steel, 0, 0, 0);
  }
  const GRIP = { top: [0.05, -0.02, 0.05], axis: [0, -0.1, 0.03] };

  // polymer-frame 9 mm service pistol: slide with serrations and three-dot sights, light rail, flush magazine
  function buildPistol(g, parts) {
    const m = mats(), B = BORE.pistol, S = SIGHT.pistol;
    mesh(g, gSide('psFrame', [[0.072, 0.008], [0.072, -0.004], [0.04, -0.012], [-0.11, -0.012], [-0.118, -0.006], [-0.118, 0.008]], 0.027, 0.003, 0.004), m.poly, 0, 0, 0);
    mesh(g, gSide('psGrip', [[0.016, -0.01], [0.026, -0.06], [0.04, -0.112], [0.098, -0.116], [0.09, -0.06], [0.08, -0.012], [0.09, 0.0], [0.074, 0.006]], 0.03, 0.006, 0.006), m.poly, 0, 0, 0);
    mesh(g, gSide('psTg', [[-0.06, -0.01], [-0.062, -0.03], [-0.045, -0.048], [0.02, -0.048], [0.024, -0.01]], 0.012, 0.002, 0.008, [{ pts: [[-0.053, -0.014], [-0.054, -0.03], [-0.041, -0.042], [0.014, -0.042], [0.016, -0.014]], r: 0.006 }]), m.poly, 0, 0, 0);
    mesh(g, gSide('psTr', [[-0.012, -0.012], [-0.016, -0.026], [-0.022, -0.034], [-0.02, -0.037], [-0.012, -0.03], [-0.006, -0.013]], 0.006, 0.001, 0.002), m.steel, 0, 0, 0);
    for (let k = 0; k < 3; k++) mesh(g, gBox(0.0275, 0.0025, 0.012, 0.0008), m.poly, 0, -0.0135, -0.07 - k * 0.017); // rail slots
    mesh(g, gBox(0.004, 0.005, 0.018, 0.001), m.steel, -0.0148, 0.003, -0.022); mesh(g, gBox(0.004, 0.006, 0.008, 0.001), m.steel, -0.016, -0.02, 0.016); // slide stop, mag release
    mesh(g, gBox(0.031, 0.05, 0.004, 0.001), m.poly, 0, -0.06, 0.04, 0.3, 0, 0, { tint: 0.85 }); // grip texture panel edge
    // slide (own part: cycles with each shot and locks back on empty)
    const sl = new THREE.Group();
    mesh(sl, gSide('psSlide', [[0.075, 0.008], [0.075, 0.04], [0.07, 0.045], [-0.12, 0.045], [-0.128, 0.038], [-0.128, 0.008]], 0.025, 0.002, 0.003), m.alu, 0, 0, 0);
    for (let k = 0; k < 7; k++) for (const sx of [1, -1]) mesh(sl, gBox(0.0012, 0.026, 0.0018, 0.0003), m.port, sx * 0.0124, 0.026, 0.065 - k * 0.0045);
    mesh(sl, gBox(0.0015, 0.012, 0.032, 0.0005), m.port, 0.0125, 0.032, -0.012); mesh(sl, gBox(0.0012, 0.01, 0.026, 0.0004), m.bright, 0.0128, 0.033, -0.012);
    for (const sx of [1, -1]) mesh(sl, gBox(0.007, 0.008, 0.008, 0.0015), m.alu, sx * 0.0065, S - 0.002, 0.066);
    mesh(sl, gBox(0.004, 0.009, 0.006, 0.0012), m.alu, 0, S - 0.003, -0.12);
    for (const [x, z] of [[0.0065, 0.0618], [-0.0065, 0.0618], [0, -0.1232]]) mesh(sl, gSphere(0.0013), m.dial, x, S + 0.0005, z);
    sl.position.set(0, 0, 0); parts.slide = sl;
    mesh(g, gCyl(0.0068, 0.006, 14), m.steel, 0, B, -0.13); mesh(g, gCyl(0.0042, 0.002, 12), m.port, 0, B, -0.1335);
    mesh(g, gCyl(0.004, 0.004, 10), m.steel, 0, 0.003, -0.12);
    const mag = new THREE.Group();
    mesh(mag, gBox(0.022, 0.11, 0.03, 0.002), m.steel, 0, 0.02, 0, 0.3, 0, 0);
    mesh(mag, gBox(0.032, 0.011, 0.044, 0.003), m.poly, 0, -0.04, 0.016, 0.06, 0, 0);
    mag.position.set(0, -0.078, 0.064); parts.mag = mag;
    return { muzzleZ: -0.134, port: [0.016, 0.034, -0.012], grip: { top: [0.05, -0.012, 0.05], axis: [0, -0.1, 0.03] },
      left: { kn: [-0.02, -0.07, 0.0], Y: [0.75, 0.25, 0.1], Z: [-0.35, -0.25, -0.9], elbow: [-0.22, -0.34, 0.22] } };
  }

  // pump 12-gauge: receiver, barrel over a magazine tube, ribbed sliding forend, ghost-ring sights, side-saddle shells
  function buildShotgun(g, parts) {
    const m = mats(), B = BORE.shotgun, S = SIGHT.shotgun, K = m.alu;
    mesh(g, gSec('sgRec', [[-0.019, 0.0], [0.019, 0.0], [0.019, 0.052], [0.012, 0.06], [-0.012, 0.06], [-0.019, 0.052]], 0.22, 0.002, [0.003, 0.003, 0.004, 0.008, 0.008, 0.004]), K, 0, 0, -0.03);
    mesh(g, gCyl(0.0105, 0.46, 18), m.park, 0, B, -0.37); mesh(g, gCyl(0.0112, 0.02, 18), m.steel, 0, B, -0.15);
    mesh(g, gCyl(0.0115, 0.38, 16), K, 0, 0.016, -0.33); mesh(g, gLathe('sgCap', [[0.0118, -0.012], [0.0125, -0.008], [0.012, 0.0], [0.0001, 0.001]], 16), K, 0, 0.016, -0.53);
    mesh(g, gSec('sgClamp', [[-0.013, -0.014], [0.013, -0.014], [0.013, 0.044], [-0.013, 0.044]], 0.02, 0.002, 0.008), K, 0, 0.016, -0.5);
    // sights: ghost ring with ears on the receiver, brass bead on a post at the muzzle
    mesh(g, gBox(0.03, 0.008, 0.024, 0.002), K, 0, 0.063, 0.05);
    mesh(g, cached('sgRing', () => new THREE.TorusGeometry(0.0072, 0.0022, 6, 24)), K, 0, S, 0.05);
    for (const sx of [1, -1]) mesh(g, gBox(0.004, 0.022, 0.016, 0.0012), K, sx * 0.0125, S, 0.05);
    mesh(g, gBox(0.005, 0.014, 0.008, 0.0012), K, 0, 0.063, -0.59); mesh(g, gSphere(0.0032), m.brass, 0, S, -0.59);
    // ports, bolt face, loading gate
    mesh(g, gBox(0.002, 0.022, 0.055, 0.0006), m.port, 0.0192, 0.036, -0.045); mesh(g, gBox(0.002, 0.014, 0.04, 0.0005), m.bright, 0.0198, 0.036, -0.045);
    mesh(g, gBox(0.026, 0.002, 0.07, 0.0006), m.port, 0, 0.0005, -0.07);
    mesh(g, gCylX(0.0035, 0.042), m.steel, 0, 0.012, 0.06); mesh(g, gCylX(0.0035, 0.042), m.steel, 0, 0.04, -0.12); // receiver pins
    // side saddle with four shells (left)
    mesh(g, gBox(0.004, 0.034, 0.096, 0.0012), K, -0.021, 0.032, -0.03);
    for (let k = 0; k < 4; k++) { const z = -0.063 + k * 0.022; mesh(g, gCylY(0.0105, 0.05, 12), m.shell, -0.034, 0.036, z); mesh(g, gCylY(0.0109, 0.012, 12), m.brass, -0.034, 0.006, z); }
    // trigger group, grip, fixed polymer stock with a rubber pad
    mesh(g, gSide('sgLo', [[0.075, 0.004], [0.075, -0.02], [-0.065, -0.02], [-0.07, 0.004]], 0.036, 0.003, 0.004), m.poly, 0, 0, 0);
    stdGrip(g, m);
    mesh(g, gSide('sgStock', [[0.078, 0.058], [0.2, 0.05], [0.36, 0.036], [0.36, -0.088], [0.3, -0.08], [0.18, -0.04], [0.098, -0.02], [0.078, -0.004]], 0.04, 0.006, [0.004, 0.02, 0.004, 0.006, 0.03, 0.03, 0.01, 0.004]), m.poly, 0, 0, 0);
    mesh(g, gSide('sgPad', [[0.358, 0.038], [0.376, 0.038], [0.376, -0.09], [0.358, -0.09]], 0.043, 0.004, 0.006), m.rubber, 0, 0, 0);
    // pump (own part: racks back after every shot)
    const pump = new THREE.Group();
    mesh(pump, gSec('sgPump', rrect(-0.023, -0.025, 0.023, 0.021), 0.15, 0.004, 0.012), m.poly, 0, 0, 0);
    for (let k = 0; k < 6; k++) mesh(pump, gSec('sgRib', rrect(-0.0245, -0.0265, 0.0245, 0.0225), 0.006, 0.0015, 0.012), m.poly, 0, 0, -0.06 + k * 0.024, 0, 0, 0, { tint: 0.75 });
    for (const sx of [1, -1]) mesh(pump, gBox(0.003, 0.006, 0.13, 0.001), m.steel, sx * 0.02, 0.006, 0.13);
    pump.position.set(0, 0.016, -0.28); parts.pump = pump;
    // the shell a reload pushes in (hidden inside the receiver at rest)
    const mag = new THREE.Group();
    mesh(mag, gCyl(0.0105, 0.06, 12), m.shell, 0, 0, 0); mesh(mag, gCyl(0.0109, 0.014, 12), m.brass, 0, 0, 0.034);
    mag.position.set(0, 0.022, -0.07); parts.mag = mag;
    return { muzzleZ: -0.6, port: [0.026, 0.036, -0.045], grip: GRIP, fore: -0.28, hgY: 0.016, hgX: -0.038 };
  }

  // belt-fed LMG: long receiver with a feed cover and rail, heavy barrel with a perforated shield, folded bipod,
  // skeleton stock and a 100-round box hanging on the left
  function buildLMG(g, parts) {
    const m = mats(), B = BORE.lmg, S = SIGHT.lmg, K = m.alu;
    mesh(g, gSec('lmRec', [[-0.026, 0.0], [0.026, 0.0], [0.026, 0.072], [0.02, 0.08], [-0.02, 0.08], [-0.026, 0.072]], 0.3, 0.003, [0.004, 0.004, 0.004, 0.01, 0.01, 0.004]), K, 0, 0, -0.05);
    mesh(g, gSide('lmCover', [[0.09, 0.078], [0.09, 0.092], [0.07, 0.1], [-0.16, 0.1], [-0.172, 0.078]], 0.05, 0.003, 0.006), m.od, 0, 0, 0);
    rail(g, K, 0.06, -0.15, 0.1);
    for (const sx of [1, -1]) mesh(g, gBox(0.002, 0.035, 0.24, 0.0008), K, sx * 0.0262, 0.04, -0.05, 0, 0, 0, { tint: 0.8 });
    mesh(g, gBox(0.002, 0.022, 0.06, 0.0006), m.port, 0.0262, 0.045, -0.03); mesh(g, gBox(0.002, 0.014, 0.045, 0.0005), m.bright, 0.0268, 0.045, -0.03);
    mesh(g, gBox(0.02, 0.01, 0.012, 0.002), m.steel, 0.036, 0.05, -0.12); mesh(g, gSphere(0.007), m.poly, 0.048, 0.05, -0.12); // charging handle
    // rear aperture on the rail, front post on the gas block
    mesh(g, gBox(0.024, 0.01, 0.026, 0.002), K, 0, 0.115, 0.04);
    mesh(g, gSec('lmRear', rrect(-0.012, -0.018, 0.012, 0.01), 0.005, 0.0015, 0.003, [{ pts: rrect(-0.0038, -0.0038, 0.0038, 0.0038), r: 0.0038 }]), K, 0, S, 0.04);
    mesh(g, gBox(0.034, 0.034, 0.05, 0.003), K, 0, B, -0.56); mesh(g, gBox(0.012, 0.05, 0.014, 0.002), K, 0, 0.085, -0.56);
    for (const sx of [1, -1]) mesh(g, gBox(0.003, 0.03, 0.012, 0.001), K, sx * 0.009, S - 0.004, -0.56);
    mesh(g, gBox(0.0028, 0.016, 0.004, 0.0005), K, 0, S - 0.008, -0.56);
    // barrel, shield with vent holes, flash hider
    mesh(g, gCyl(0.0125, 0.6, 16), m.park, 0, B, -0.5);
    mesh(g, gCyl(0.021, 0.2, 12), m.od, 0, B, -0.3);
    for (let k = 0; k < 5; k++) for (const sx of [1, -1]) mesh(g, gCylX(0.0045, 0.003, 8), m.port, sx * 0.0205, B + 0.004, -0.23 - k * 0.035);
    mesh(g, gLathe('lmHider', [[0.0001, -0.05], [0.015, -0.05], [0.016, -0.045], [0.016, 0.0], [0.0125, 0.004]], 14), m.steel, 0, B, -0.78);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; mesh(g, gBox(0.003, 0.003, 0.035, 0.0005), m.port, Math.cos(a) * 0.016, B + Math.sin(a) * 0.016, -0.81, 0, 0, a); }
    // handguard and folded bipod
    mesh(g, gSide('lmHg', [[-0.2, 0.03], [-0.42, 0.03], [-0.432, 0.02], [-0.432, -0.006], [-0.42, -0.016], [-0.2, -0.016]], 0.06, 0.004, 0.008), m.poly, 0, 0, 0);
    for (let k = 0; k < 4; k++) for (const sx of [1, -1]) mesh(g, gBox(0.003, 0.004, 0.16, 0.001), m.poly, sx * 0.0305, -0.006 + k * 0.009, -0.31);
    for (const sx of [1, -1]) mesh(g, gBox(0.008, 0.01, 0.2, 0.002), m.steel, sx * 0.016, -0.026, -0.53);
    mesh(g, gCylX(0.008, 0.05, 10), m.steel, 0, -0.022, -0.63); mesh(g, gBox(0.02, 0.012, 0.012, 0.002), m.rubber, 0, -0.03, -0.43);
    // carry handle folded on the right of the barrel
    mesh(g, gSide('lmCarry', [[-0.24, 0.05], [-0.24, 0.1], [-0.36, 0.1], [-0.36, 0.05], [-0.348, 0.05], [-0.348, 0.088], [-0.252, 0.088], [-0.252, 0.05]], 0.012, 0.002, 0.006), m.poly, 0.03, 0, 0);
    // lower, grip, skeleton stock
    mesh(g, gSide('lmLo', [[0.1, 0.004], [0.1, -0.02], [-0.065, -0.02], [-0.07, 0.004]], 0.044, 0.003, 0.004), m.poly, 0, 0, 0);
    stdGrip(g, m);
    mesh(g, gSide('lmStock', [[0.098, 0.072], [0.4, 0.058], [0.4, -0.09], [0.33, -0.084], [0.18, -0.03], [0.098, -0.012]], 0.036, 0.004, [0.004, 0.006, 0.006, 0.03, 0.04, 0.004],
      [{ pts: [[0.15, 0.05], [0.335, 0.042], [0.335, -0.05], [0.2, -0.004]], r: 0.01 }]), m.poly, 0, 0, 0);
    mesh(g, gSide('lmPad', [[0.398, 0.06], [0.414, 0.06], [0.414, -0.092], [0.398, -0.092]], 0.04, 0.004, 0.006), m.rubber, 0, 0, 0);
    // 100-round box with the belt climbing into the feed tray
    const mag = new THREE.Group();
    mesh(mag, gBox(0.06, 0.1, 0.11, 0.004), m.od, 0, 0, 0);
    mesh(mag, gBox(0.062, 0.012, 0.112, 0.003), m.od, 0, 0.046, 0, 0, 0, 0, { tint: 0.8 });
    mesh(mag, gBox(0.012, 0.03, 0.008, 0.002), m.steel, -0.031, 0.0, 0.03);
    for (let k = 0; k < 4; k++) { mesh(mag, gCyl(0.0052, 0.044, 8), m.brass, 0.012 + k * 0.009, 0.06 + k * 0.009, -0.01); mesh(mag, gBox(0.008, 0.004, 0.03, 0.0008), m.steel, 0.012 + k * 0.009, 0.054 + k * 0.009, -0.01); }
    mag.position.set(-0.04, -0.032, -0.07); parts.mag = mag;
    return { muzzleZ: -0.83, port: [0.032, 0.045, -0.03], grip: GRIP, fore: -0.33, hgY: 0.008, hgX: -0.044 };
  }

  // shoulder-fired launcher: steel tube with a flared venturi, wooden heat guard, iron sights, an optic on the left
  // and an over-calibre warhead loaded from the front (the "mag")
  function buildRPG(g, parts) {
    const m = mats(), T = BORE.rpg, S = SIGHT.rpg;
    mesh(g, gLathe('rpgTube', [[0.034, -0.5], [0.04, -0.5], [0.04, 0.3], [0.046, 0.33], [0.058, 0.42], [0.06, 0.44], [0.054, 0.44], [0.034, 0.3], [0.034, -0.48]], 24), m.od, 0, T, 0);
    mesh(g, gCyl(0.0455, 0.22, 20), m.wood, 0, T, -0.02);
    for (const z of [-0.13, 0.09]) mesh(g, gCyl(0.047, 0.014, 20), m.steel, 0, T, z);
    mesh(g, gCyl(0.044, 0.022, 20), m.steel, 0, T, -0.49);
    mesh(g, gSide('rpgFrame', [[0.075, T - 0.032], [0.075, -0.004], [-0.07, -0.004], [-0.1, T - 0.032]], 0.022, 0.003, 0.006), m.steel, 0, 0, 0);
    stdGrip(g, m, m.wood);
    // sights: folding rear peep and front post on top, a stubby optic on the left
    mesh(g, gBox(0.02, 0.018, 0.024, 0.002), m.steel, 0, T + 0.046, 0.12);
    mesh(g, gSec('rpgRear', rrect(-0.012, -0.022, 0.012, 0.011), 0.005, 0.0015, 0.003, [{ pts: rrect(-0.0042, -0.0042, 0.0042, 0.0042), r: 0.0042 }]), m.steel, 0, S, 0.12);
    mesh(g, gBox(0.012, 0.03, 0.014, 0.002), m.steel, 0, T + 0.052, -0.38);
    for (const sx of [1, -1]) mesh(g, gBox(0.003, 0.03, 0.012, 0.001), m.steel, sx * 0.01, S - 0.006, -0.38);
    mesh(g, gBox(0.0028, 0.016, 0.004, 0.0005), m.steel, 0, S - 0.006, -0.38);
    mesh(g, gBox(0.012, 0.03, 0.03, 0.002), m.steel, -0.046, T + 0.02, 0.04);
    mesh(g, gBox(0.03, 0.044, 0.11, 0.004), m.alu, -0.066, T + 0.044, 0.04);
    mesh(g, gCyl(0.013, 0.03, 14), m.alu, -0.066, T + 0.05, -0.02); mesh(g, gCircle(0.011), m.lens, -0.066, T + 0.05, -0.0352, 0, Math.PI, 0, { keepUV: true });
    mesh(g, gCyl(0.012, 0.03, 14), m.rubber, -0.066, T + 0.05, 0.11);
    for (const z of [-0.3, 0.25]) mesh(g, cached('rpgSwivel', () => new THREE.TorusGeometry(0.012, 0.002, 5, 12)), m.steel, 0, T - 0.05, z, 0, Math.PI / 2, 0);
    // warhead
    const mag = new THREE.Group();
    mesh(mag, gLathe('rpgWar', [[0.0001, -0.36], [0.006, -0.358], [0.01, -0.34], [0.024, -0.31], [0.04, -0.24], [0.047, -0.19], [0.047, -0.1], [0.032, -0.07], [0.022, -0.05], [0.022, 0.04]], 20), m.warhead, 0, 0, 0);
    mesh(mag, gCyl(0.0475, 0.012, 20), m.yellow, 0, 0, -0.15);
    mesh(mag, gCyl(0.006, 0.016, 10), m.bright, 0, 0, -0.366);
    mag.position.set(0, T, -0.5); parts.mag = mag;
    return { muzzleZ: -0.866, port: [0.04, T, 0.3], grip: GRIP, fore: -0.27, hgY: T - 0.026, hgX: -0.05 };
  }

  // fixed-blade combat knife held in a hammer grip (the rig tips it forward)
  function buildKnife(g, parts) {
    const m = mats();
    mesh(g, gSide('knHandle', [[0.03, -0.012], [0.036, -0.05], [0.032, -0.07], [0.042, -0.112], [0.088, -0.116], [0.08, -0.07], [0.084, -0.05], [0.07, -0.012]], 0.026, 0.005, 0.006), m.rubber, 0, 0, 0);
    mesh(g, gSide('knPommel', [[0.04, -0.112], [0.09, -0.116], [0.092, -0.128], [0.042, -0.124]], 0.022, 0.002, 0.004), m.steel, 0, 0, 0);
    mesh(g, gBox(0.024, 0.008, 0.074, 0.002), m.steel, 0, -0.008, 0.048, 0.25, 0, 0);
    mesh(g, gSide('knBlade', [[0.068, -0.004], [0.036, 0.11], [0.014, 0.155], [-0.004, 0.184], [-0.007, 0.14], [0.0, 0.09], [0.016, 0.04], [0.032, -0.004]], 0.0045, 0.0013, [0, 0.01, 0.01, 0, 0.02, 0.02, 0.01, 0]), m.blade, 0, 0, 0);
    mesh(g, gSide('knFuller', [[0.06, 0.01], [0.042, 0.08], [0.036, 0.078], [0.053, 0.01]], 0.0052, 0.0005, 0.002), m.steel, 0, 0, 0);
    parts.mag = new THREE.Group();
    return { muzzleZ: -0.01, port: [0.02, 0, 0], grip: GRIP };
  }

  // grenades: fragmentation (segmented egg, spoon and pin ring) and a smoke canister, held like a grip
  function buildNade(g, parts, smoke) {
    const m = mats(), n = new THREE.Group();
    if (smoke) {
      mesh(n, gCyl(0.024, 0.1, 18), m.grey, 0, 0, 0);
      for (const z of [-0.03, 0.03]) mesh(n, gCyl(0.0246, 0.012, 18), m.yellow, 0, 0, z);
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; mesh(n, gCylY(0.0035, 0.004, 8), m.port, Math.cos(a) * 0.012, Math.sin(a) * 0.012, -0.0505, Math.PI / 2, 0, 0); }
    } else {
      mesh(n, gLathe('fragBody', [[0.0001, -0.044], [0.016, -0.041], [0.026, -0.03], [0.03, -0.01], [0.029, 0.012], [0.024, 0.03], [0.014, 0.04], [0.0001, 0.042]], 18), m.od, 0, 0, 0);
      for (const z of [-0.022, -0.004, 0.014]) mesh(n, cached('fragGroove' + z, () => new THREE.TorusGeometry(0.0292 - Math.abs(z + 0.004) * 0.12, 0.0016, 5, 24)), m.od, 0, 0, z, 0, 0, 0, { tint: 0.55 });
    }
    const top = smoke ? 0.05 : 0.04;
    mesh(n, gCyl(0.009, 0.022, 12), m.steel, 0, 0, top + 0.01);
    mesh(n, gBox(0.012, 0.004, 0.075, 0.0012), m.steel, 0, 0.027, top - 0.03, -0.1, 0, 0); // spoon
    mesh(n, cached('pinRing', () => new THREE.TorusGeometry(0.011, 0.0018, 6, 18)), m.bright, -0.02, 0, top + 0.014, 0, Math.PI / 2, 0);
    n.rotation.x = -1.86; n.position.set(0, -0.068, 0.062); g.add(n);
    parts.mag = new THREE.Group();
    return { muzzleZ: -0.03, port: [0.02, 0, 0], grip: GRIP };
  }

  // ---------- hands ----------
  const FING = [ // knuckle x/y, phalanx lengths, radius (gloved)
    { x: -0.0265, y: 0.1, L: [0.043, 0.027, 0.023], r: 0.0096 },
    { x: -0.0088, y: 0.104, L: [0.047, 0.029, 0.024], r: 0.0097 },
    { x: 0.0088, y: 0.101, L: [0.044, 0.027, 0.023], r: 0.0093 },
    { x: 0.0255, y: 0.094, L: [0.035, 0.021, 0.02], r: 0.0084 },
  ];
  // right hand in its own frame: wrist at origin, fingers +Y, back of hand +Z, thumb on -X. Mirrored for the left.
  function buildHand(pose, left, watch) {
    const m = mats(), raw = new THREE.Group(), h = new THREE.Group(); raw.add(h); if (left) raw.scale.x = -1;
    mesh(h, gSec('palm', [[-0.035, 0.008], [0.033, 0.008], [0.038, 0.098], [-0.04, 0.103]], 0.032, 0.01, 0.012), m.glove, 0, 0, 0);
    mesh(h, gSec('palmIn', [[-0.033, 0.012], [0.031, 0.012], [0.035, 0.094], [-0.037, 0.098]], 0.006, 0.002, 0.01), m.palm, 0, 0, -0.0145);
    mesh(h, gSec('knuck', rrect(-0.037, -0.0085, 0.036, 0.0085), 0.007, 0.003, 0.008), m.pad, 0, 0.095, 0.0152, 0.12, 0, 0);
    for (let i = 0; i < 4; i++) mesh(h, gSphere(0.0068), m.pad, FING[i].x, FING[i].y - 0.004, 0.0165, 0, 0, 0, { tint: 1.2 });
    mesh(h, gSec('backpl', [[-0.028, -0.02], [0.026, -0.02], [0.03, 0.02], [-0.032, 0.02]], 0.004, 0.0015, 0.008), m.glove, 0, 0.052, 0.0158, 0, 0, 0, { tint: 0.72 });
    // cuff with velcro strap
    mesh(h, cached('wrist', () => { const g = new THREE.CylinderGeometry(0.031, 0.034, 0.055, 14); g.scale(1, 1, 0.72); return g; }), m.glove, 0, -0.018, -0.001);
    mesh(h, gBox(0.07, 0.022, 0.052, 0.004), m.glove, 0, -0.025, 0.0, 0, 0, 0, { tint: 0.8 });
    mesh(h, gBox(0.028, 0.02, 0.006, 0.002), m.pad, 0.012, -0.025, 0.026);
    for (let i = 0; i < 4; i++) {
      const f = FING[i], c = pose.f[i];
      let j = new THREE.Group(); j.position.set(f.x, f.y, 0); j.rotation.set(c[0], 0, (pose.spread || [0.06, 0.02, -0.03, -0.08])[i]); h.add(j);
      for (let s = 0; s < 3; s++) {
        const L = f.L[s], r = f.r * (1 - s * 0.07);
        mesh(j, gCaps(r, L - r), m.glove, 0, L / 2, 0);
        if (s === 0) mesh(j, gBox(r * 1.5, L * 0.55, 0.005, 0.002), m.pad, 0, L * 0.5, r * 0.9);
        if (s === 2) mesh(j, gCaps(r * 0.82, L * 0.4), m.palm, 0, L * 0.55, -r * 0.35);
        if (s < 2) { const n = new THREE.Group(); n.position.set(0, L, 0); n.rotation.x = c[s + 1]; j.add(n); j = n; }
      }
    }
    // thumb: base pad on the palm then two phalanges
    const t = pose.t, tb = new THREE.Group(); tb.position.set(-0.03, 0.026, -0.006); tb.rotation.set(t[0], t[1], t[2]); h.add(tb);
    mesh(tb, gCaps(0.0145, 0.03), m.glove, 0, 0.018, 0);
    let tj = new THREE.Group(); tj.position.set(0, 0.04, 0); tj.rotation.x = t[3]; tb.add(tj);
    mesh(tj, gCaps(0.0112, 0.022), m.glove, 0, 0.016, 0); mesh(tj, gBox(0.014, 0.018, 0.005, 0.002), m.pad, 0, 0.016, 0.0105);
    const tj2 = new THREE.Group(); tj2.position.set(0, 0.032, 0); tj2.rotation.x = t[4]; tj.add(tj2);
    mesh(tj2, gCaps(0.0105, 0.018), m.glove, 0, 0.013, 0); mesh(tj2, gCaps(0.008, 0.008), m.palm, 0, 0.015, -0.004);
    if (watch) { // field watch on the back of the wrist: strap, case, bezel, dial, crown, crystal
      mesh(h, cached('strap', () => { const g = new THREE.CylinderGeometry(0.0355, 0.0355, 0.019, 18, 1, true); g.scale(1, 1, 0.74); return g; }), m.strap, 0, -0.05, -0.001);
      mesh(h, gCylY(0.018, 0.009, 24), m.watch, 0, -0.05, 0.03, Math.PI / 2, 0, 0);
      mesh(h, cached('bezel', () => new THREE.TorusGeometry(0.0172, 0.0026, 6, 32)), m.watch, 0, -0.05, 0.0345, 0, 0, 0, { tint: 1.6 });
      mesh(h, gCircle(0.0152, 28), m.dial, 0, -0.05, 0.0352, 0, 0, left ? Math.PI : 0, { keepUV: true });
      mesh(h, gCircle(0.0156, 28), m.glass, 0, -0.05, 0.0366);
      mesh(h, gCylX(0.003, 0.006, 8), m.watch, 0.02, -0.05, 0.03);
    }
    return bake(raw, left ? 'leftHand' : 'rightHand');
  }
  // camo combat-shirt sleeve from the wrist back to the elbow, with soft folds and an elastic cuff
  function sleeveGeo(len) {
    return cached('sleeve' + len.toFixed(3), () => {
      const g = new THREE.CylinderGeometry(0.039, 0.052, len, 16, 8, true);
      const p = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), v = y / len + 0.5;
        const k = 1 + 0.07 * Math.sin(v * 23 + a * 2) * Math.sin(a * 3 + v * 7) + (v > 0.9 ? 0.06 : 0);
        p.setXYZ(i, x * k, y, z * k * 0.86);
        uv.setXY(i, uv.getX(i) * 2.4, uv.getY(i) * len * 5);
      }
      g.computeVertexNormals(); return g;
    });
  }
  function addArm(g, hand, wristQ, wristPos, elbow, left) {
    // sleeve axis from elbow to a point just behind the wrist
    const back = new THREE.Vector3(0, -0.045, 0).applyQuaternion(wristQ).add(wristPos);
    const e = new THREE.Vector3().fromArray(elbow), dir = back.clone().sub(e), len = dir.length();
    const s = new THREE.Mesh(sleeveGeo(len), mats().sleeve); s.userData.keepUV = true;
    s.position.copy(e).addScaledVector(dir, 0.5); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    const cuff = new THREE.Mesh(gCylY(0.041, 0.024, 16), mats().sleeve); cuff.userData.keepUV = true;
    cuff.position.copy(back).addScaledVector(dir, -0.012); cuff.quaternion.copy(s.quaternion);
    // sleeve lives in hand-local space so it follows the hand during reloads
    const inv = new THREE.Matrix4().compose(wristPos, wristQ, new THREE.Vector3(1, 1, 1)).invert();
    const outer = new THREE.Group(), holder = new THREE.Group(); holder.add(s, cuff); outer.add(holder);
    holder.applyMatrix4(inv);
    const baked = bake(outer, 'sleeve');
    while (baked.children.length) hand.add(baked.children[0]);
  }

  // per-weapon hand poses (fingers [prox, mid, dist] curl, thumb [rx, ry, rz, j1, j2])
  const GRIP_POSE = { f: [[-0.25, -0.75, -0.45], [-1.35, -1.45, -0.75], [-1.4, -1.45, -0.75], [-1.4, -1.4, -0.7]], t: [-0.5, -0.2, 0.9, -0.35, -0.25] };
  const FORE_POSE = { f: [[-0.9, -1.0, -0.55], [-1.0, -1.05, -0.6], [-1.05, -1.05, -0.6], [-1.1, -1.05, -0.6]], t: [-0.25, 0.2, 1.05, -0.15, -0.1], spread: [0.1, 0.03, -0.04, -0.1] };
  const BOLT_POSE = { f: [[-0.9, -1.1, -0.6], [-1.2, -1.3, -0.7], [-1.3, -1.3, -0.7], [-1.35, -1.3, -0.7]], t: [-0.6, 0.1, 0.7, -0.4, -0.3] };

  const BUILD = { ar: buildAR, smg: buildSMG, sniper: buildSniper, pistol: buildPistol, shotgun: buildShotgun, lmg: buildLMG, rpg: buildRPG,
    knife: buildKnife, frag: (g, p) => buildNade(g, p, false), smoke: (g, p) => buildNade(g, p, true) };
  const LOOSE_POSE = { f: [[-0.55, -0.7, -0.4], [-0.75, -0.85, -0.5], [-0.8, -0.85, -0.5], [-0.85, -0.8, -0.5]], t: [-0.45, -0.1, 0.85, -0.25, -0.2] };
  // per-weapon rig setup: hip cant, right elbow, flash size, hands, a rest offset for knife/grenades
  const VMC = {
    ar: { cant: 0.17, flash: 0.24 }, smg: { cant: 0.15, flash: 0.24 }, sniper: { cant: 0.13, flash: 0.35, elbowR: [0.1, -0.26, 0.43], elbowL: [-0.3, -0.32, 0.02], hgX: -0.044 },
    pistol: { cant: 0.1, flash: 0.17, elbowR: [0.07, -0.3, 0.3] },
    shotgun: { cant: 0.14, flash: 0.4 }, lmg: { cant: 0.12, flash: 0.3, elbowL: [-0.3, -0.33, 0.0] },
    rpg: { cant: 0.08, flash: 0.55, elbowR: [0.12, -0.3, 0.42], elbowL: [-0.3, -0.36, 0.0] },
    knife: { cant: 0, flash: 0, noLeft: true, rest: [-1.05, 0.12, -0.25], restP: [0.02, -0.06, 0.06], elbowR: [0.12, -0.34, 0.32] },
    frag: { cant: 0, flash: 0, noLeft: true, pose: LOOSE_POSE, rest: [-0.25, 0.1, -0.2], restP: [0, -0.02, 0.04], elbowR: [0.12, -0.34, 0.32] },
    smoke: { cant: 0, flash: 0, noLeft: true, pose: LOOSE_POSE, rest: [-0.25, 0.1, -0.2], restP: [0, -0.02, 0.04], elbowR: [0.12, -0.34, 0.32] },
  };
  VG.VM_IDS = Object.keys(BUILD);

  // gun built along -Z (muzzle forward). Origin at the grip.
  function buildGun(id) {
    const g = new THREE.Group(), parts = {};
    const info = BUILD[id](g, parts);
    const group = bake(g, 'gun-' + id);
    const B = BORE[id];
    const muzzle = new THREE.Object3D(); muzzle.position.set(0, B, info.muzzleZ); group.add(muzzle);
    const port = new THREE.Object3D(); port.position.fromArray(info.port); group.add(port);
    let mag = parts.mag;
    const mp = mag.position.clone(); mag = bake(mag, 'mag'); mag.position.copy(mp); group.add(mag);
    if (parts.hood) group.add(parts.hood);
    const sub = (k) => { if (!parts[k]) return null; const bp = parts[k].position.clone(), o = bake(parts[k], k); o.position.copy(bp); group.add(o); return o; };
    const bolt = sub('bolt'), pump = sub('pump'), slide = sub('slide');
    return { group, muzzle, mag, sightY: SIGHT[id], port, hood: parts.hood || undefined, bolt, pump, slide, info };
  }

  const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  const seg = (k, a, b) => ease((k - a) / (b - a));

  // first-person rig: gun + gloved hands + sleeves, plus a flash sprite at the muzzle
  VG.buildViewModel = function (id) {
    const m = mats(), gun = buildGun(id), rig = new THREE.Group(), info = gun.info, B = BORE[id], C = VMC[id] || VMC.ar;
    // everything hangs off `pose`, which cants the gun at the hip so its left side and the hands read on screen;
    // the cant fades to zero at full ADS so the sight line stays exactly on the camera axis
    const pose = new THREE.Group(); rig.add(pose);
    pose.add(gun.group);
    // right hand wrapped around the pistol grip, index finger by the trigger
    const ax = new THREE.Vector3().fromArray(info.grip.axis).normalize();
    const backR = new THREE.Vector3(1, 0.2, 0.25).normalize();
    const fingR = new THREE.Vector3().crossVectors(backR, ax).normalize();
    const qR = basisQuat(fingR.toArray(), backR.toArray());
    const knR = new THREE.Vector3().fromArray(info.grip.top).add(new THREE.Vector3(0.024, -0.045, -0.012));
    const pR = knR.clone().addScaledVector(new THREE.Vector3(0, 0.1, 0).applyQuaternion(qR), -1);
    const right = buildHand(C.pose || GRIP_POSE, false, false);
    addArm(rig, right, qR, pR, C.elbowR || [0.09, -0.27, 0.4], false);
    right.position.copy(pR); right.quaternion.copy(qR); pose.add(right);
    // left hand on the handguard: palm on the left side, thumb over the top, fingers wrapping underneath
    // (pistol: cupping the right hand; knife and grenades: off screen)
    let left = null, qL, pL;
    if (!C.noLeft) {
      if (info.left) {
        qL = basisQuat(info.left.Y, info.left.Z);
        pL = new THREE.Vector3().fromArray(info.left.kn).addScaledVector(new THREE.Vector3(0, 0.1, 0).applyQuaternion(qL), -1);
      } else {
        qL = basisQuat([0.3, 0.55, -0.78], [-0.9, -0.35, 0.1]);
        const hgY = info.hgY != null ? info.hgY : id === 'smg' ? 0.02 : B + 0.002, hgX = info.hgX != null ? info.hgX : C.hgX != null ? C.hgX : id === 'smg' ? -0.037 : -0.04;
        const knL = new THREE.Vector3(hgX + 0.004, hgY + 0.018, info.fore);
        pL = knL.clone().addScaledVector(new THREE.Vector3(0, 0.1, 0).applyQuaternion(qL), -1);
      }
      left = buildHand(FORE_POSE, true, true);
      addArm(rig, left, qL, pL, (info.left && info.left.elbow) || C.elbowL || [-0.28, -0.32, 0.08], true);
      left.position.copy(pL); left.quaternion.copy(qL); pose.add(left);
    }
    rig.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });

    const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: VG.Tex.flash(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xffe2a8 }));
    flash.position.copy(gun.muzzle.position); flash.position.z -= 0.06;
    flash.scale.setScalar(C.flash || 0.01); flash.visible = false;
    pose.add(flash);
    // the flash: hot core sprite plus four flash-hider prongs seen from the side
    const prongMat = new THREE.MeshBasicMaterial({ map: VG.Tex.prong(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, color: new THREE.Color(0xffd29a).multiplyScalar(3) });
    const prongs = new THREE.Group();
    for (let k = 0; k < 4; k++) {
      const pm = new THREE.Mesh(gPlane(0.16, 0.05).clone().translate(0.08, 0, 0), prongMat);
      pm.rotation.set(0, Math.PI / 2, k * Math.PI / 2 + Math.PI / 4);
      prongs.add(pm);
    }
    prongs.position.copy(gun.muzzle.position); prongs.visible = false; pose.add(prongs);
    prongs.scale.setScalar((C.flash || 0.24) / 0.24);
    flash.material.color.multiplyScalar(3); // HDR so it blooms
    // collimated holographic reticle: lives on the camera axis far ahead, so it stays on the aim point while the sight sways
    let dotFar = null;
    if (id === 'ar') { dotFar = new THREE.Mesh(gPlane(0.9, 0.9), m.dot); dotFar.renderOrder = 10; dotFar.visible = false; dotFar.frustumCulled = false; }

    // per-frame animation layered on what player.js writes: smooth magazine swap with the support hand,
    // the bolt gun's right hand works the bolt, the shotgun's pump racks, the pistol slide cycles
    const magY = gun.mag.position.y, magZ = gun.mag.position.z, restR = { p: pR.clone(), q: qR.clone() };
    const restL = left ? { p: pL.clone(), q: qL.clone() } : null, pumpZ = gun.pump ? gun.pump.position.z : 0;
    const qGrab = basisQuat([0.25, 0.15, -1], [-0.5, -0.85, 0.1]);
    const qBolt = basisQuat([-0.2, 0.25, -1], [0.9, 0.45, 0.2]);
    const st = { last: 0, cur: magY }, tv = new THREE.Vector3();
    const def = VG.WEAPONS[id], rest = C.rest || [0, 0, 0], restP = C.restP || [0, 0, 0];
    rig.updateMatrixWorld = function (force) {
      if (!this.visible) return THREE.Object3D.prototype.updateMatrixWorld.call(this, force);
      const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
      let dt = now - st.last; st.last = now; if (!(dt > 0 && dt < 0.1)) dt = 0.016;
      const pl = VG.Game && VG.Game.player, mine = pl && pl.vms && pl.vms[id] === vmOut && pl.cur === id;
      const target = gun.mag.position.y; // what player.js wrote this frame
      let off, hb = 0;
      if (mine && pl.reload) {
        if (def.shells) { // one shell at a time: the hand dips to the carrier and thumbs it in
          const k = (pl.reload.t % def.shellT) / def.shellT;
          off = -0.06 * Math.sin(Math.PI * k); hb = Math.sin(Math.PI * Math.min(1, k * 1.1));
        } else {
          const k = pl.reload.t / pl.reload.dur;
          off = k < 0.42 ? -0.26 * seg(k, 0.26, 0.42) : -0.26 * (1 - seg(k, 0.44, 0.58));
          hb = seg(k, 0.16, 0.28) * (1 - seg(k, 0.6, 0.78));
        }
        st.cur = magY + off;
      } else {
        st.cur += (target - st.cur) * Math.min(1, dt * 16);
        off = st.cur - magY;
        hb = Math.min(1, -off / 0.05);
      }
      gun.mag.position.y = st.cur; gun.mag.rotation.x = -off * 1.2;
      // the launcher shows its warhead only while loaded
      if (def.projectile) gun.mag.visible = !mine || pl.ammo[id].mag > 0 || (pl.reload && pl.reload.t / pl.reload.dur > 0.4);
      // hip cant (rig.userData.ads lets tools/tests force a pose without a player)
      const ads = rig.userData.ads != null ? rig.userData.ads : mine ? ease(pl.ads) : 0, c = 1 - ads;
      pose.rotation.set(0.03 * c + rest[0], C.cant * c + rest[1], -0.05 * c + rest[2]); pose.position.set(-0.012 * c + restP[0], 0.01 * c + restP[1], restP[2]);
      // support hand: rest on the handguard <-> holding the magazine
      if (left) {
        tv.set(-0.03, magY + off - 0.11, magZ + 0.02);
        left.position.copy(restL.p).lerp(tv, hb); left.quaternion.copy(restL.q).slerp(qGrab, hb);
      }
      // bolt cycle (sniper)
      if (gun.bolt) {
        const p = mine && pl.boltT > 0 ? 1 - pl.boltT / def.bolt : 1;
        const lift = seg(p, 0.22, 0.32) * (1 - seg(p, 0.62, 0.72)), pull = seg(p, 0.34, 0.47) * (1 - seg(p, 0.5, 0.6));
        gun.bolt.rotation.z = lift * 1.0; gun.bolt.position.z = 0.085 + pull * 0.075;
        const rb = seg(p, 0.04, 0.2) * (1 - seg(p, 0.76, 0.95));
        tv.set(0.07, B - 0.035 + lift * 0.03, 0.12 + pull * 0.075);
        right.position.copy(restR.p).lerp(tv, rb); right.quaternion.copy(restR.q).slerp(qBolt, rb);
      }
      // pump (shotgun): forend and support hand rack back and forward
      if (gun.pump) {
        const p = mine && pl.boltT > 0 ? 1 - pl.boltT / def.pump : 1;
        const back = seg(p, 0.15, 0.45) * (1 - seg(p, 0.55, 0.85)) * 0.085;
        gun.pump.position.z = pumpZ + back;
        if (left && hb < 0.01) left.position.z += back;
      }
      // slide (pistol): snaps back with the shot, locks open on an empty magazine
      if (gun.slide) gun.slide.position.z = mine ? (pl.ammo[id].mag === 0 && !pl.reload ? 0.024 : Math.min(1, pl.kick * 1.6) * 0.026) : 0;
      THREE.Object3D.prototype.updateMatrixWorld.call(this, force);
    };
    const vmOut = { rig, muzzle: gun.muzzle, port: gun.port, hood: gun.hood, mag: gun.mag, magY, sightY: gun.sightY, flash, prongs, dotFar, hand: left, hands: { left, right }, bolt: gun.bolt, pump: gun.pump, slide: gun.slide, def };
    return vmOut;
  };

  // ---------- cheap third-person guns for bots: a few primitives merged into <= 3 meshes, geometry shared ----------
  // ---------- third-person guns for bots: same silhouettes as the view models at a fraction of the cost ----------
  // Two materials per gun (black metal/polymer + tan or olive Cerakote) so bots.js merges each gun to <= 2 draws;
  // geometry is cached and shared by every bot. gfx 0 gets a box-only version (< 400 triangles).
  const BM = {};
  function botMats() {
    if (BM.dark) return BM;
    const T = textures(), sv = (k) => new THREE.Vector2(k, k);
    BM.dark = new THREE.MeshStandardMaterial({ color: 0x1f2124, roughness: 0.5, metalness: 0.55, normalMap: T.scratch, normalScale: sv(0.3), roughnessMap: T.rough });
    BM.tan = new THREE.MeshStandardMaterial({ color: 0x8c7552, roughness: 0.62, metalness: 0.15, normalMap: T.stipple, normalScale: sv(0.08), roughnessMap: T.rough });
    BM.olive = new THREE.MeshStandardMaterial({ color: 0x4a5040, roughness: 0.62, metalness: 0.15, normalMap: T.stipple, normalScale: sv(0.08), roughnessMap: T.rough });
    for (const k in BM) { BM[k].userData.uvs = 14; BM[k].userData.wear = 1; }
    return BM;
  }
  const botGunCache = {};
  function buildBotGeo(id, lo) {
    const b = botMats(), g = new THREE.Group(), D = b.dark, A = id === 'sniper' || id === 'lmg' || id === 'rpg' ? b.olive : id === 'ar' ? b.tan : D, B = BORE[id], S = SIGHT[id];
    const box = (w, h, d, mat, x, y, z, rx, rz) => mesh(g, lo || Math.min(w, h, d) < 0.012 ? cached('bb' + [w, h, d], () => new THREE.BoxGeometry(w, h, d)) : gBox(w, h, d, Math.min(0.002, Math.min(w, h, d) * 0.2)), mat, x, y, z, rx, 0, rz);
    const cyl = (r, len, mat, x, y, z, seg) => mesh(g, cached('bc' + [r, len, seg || 7], () => { const c = new THREE.CylinderGeometry(r, r, len, seg || 7, 1); c.rotateX(Math.PI / 2); return c; }), mat, x, y, z);
    const side = (k, pts, w, mat) => mesh(g, gSide('bot' + k, pts, w, 0.0025, 0), mat, 0, 0, 0);
    let mz;
    LO = true;
    try {
      if (id === 'ar') {
        if (lo) {
          box(0.046, 0.085, 0.27, A, 0, 0.028, -0.05); box(0.05, 0.05, 0.28, A, 0, 0.041, -0.332); box(0.022, 0.012, 0.56, D, 0, 0.076, -0.19);
          cyl(0.01, 0.2, D, 0, B, -0.56); box(0.026, 0.13, 0.06, D, 0, -0.085, -0.15, 0.2); box(0.03, 0.1, 0.04, D, 0, -0.08, 0.07, -0.35);
          box(0.04, 0.1, 0.14, D, 0, 0.0, 0.24); box(0.05, 0.045, 0.1, D, 0, 0.11, -0.055);
        } else {
          side('arUp', [[0.088, 0.014], [0.088, 0.064], [0.08, 0.0705], [-0.19, 0.0705], [-0.19, 0.02], [-0.15, 0.006], [-0.14, 0.014]], 0.046, A);
          side('arLo', [[0.082, 0.0135], [0.082, -0.018], [0.07, -0.032], [-0.094, -0.032], [-0.097, -0.058], [-0.176, -0.061], [-0.172, -0.03], [-0.166, 0.0135]], 0.044, A);
          box(0.021, 0.011, 0.27, D, 0, 0.076, -0.05); box(0.021, 0.011, 0.27, D, 0, 0.076, -0.33); // rails
          for (let k = 0; k < 9; k++) box(0.023, 0.003, 0.004, D, 0, 0.083, 0.07 - k * 0.03);
          box(0.0015, 0.02, 0.05, D, 0.0232, 0.041, -0.036); // ejection port
          box(0.044, 0.006, 0.012, D, 0, 0.064, 0.095); // charging handle
          // octagonal handguard with dark M-LOK slots
          const oct = []; for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4, r = 0.026 / Math.cos(Math.PI / 8); oct.push([Math.cos(a) * r, Math.sin(a) * r]); }
          mesh(g, gSec('botHg', oct, 0.28, 0.002, 0), A, 0, 0.041, -0.332);
          for (let k = 0; k < 4; k++) for (const sx of [1, -1]) box(0.0012, 0.007, 0.032, D, sx * 0.0262, 0.041, -0.23 - k * 0.06);
          cyl(0.0095, 0.15, D, 0, B, -0.54); cyl(0.012, 0.055, D, 0, B, -0.633, 8);
          side('arGrip', [[0.032, -0.03], [0.045, -0.075], [0.065, -0.128], [0.072, -0.137], [0.108, -0.137], [0.093, -0.07], [0.086, -0.029]], 0.031, D);
          side('arTg', [[-0.1, -0.055], [0.01, -0.055], [0.01, -0.061], [-0.1, -0.061]], 0.012, D);
          cyl(0.0145, 0.1, D, 0, 0.03, 0.13); // buffer tube
          side('arStock', [[0.165, 0.006], [0.165, 0.05], [0.3, 0.062], [0.326, 0.07], [0.326, -0.088], [0.292, -0.09], [0.21, -0.008]], 0.042, D);
          side('arMag', [[-0.103, -0.02], [-0.167, -0.02], [-0.17, -0.07], [-0.188, -0.18], [-0.116, -0.191], [-0.106, -0.09]], 0.025, D);
          // holographic sight: base, housing, window frame
          box(0.032, 0.009, 0.1, D, 0, 0.0865, -0.055); box(0.05, 0.018, 0.104, D, 0, 0.1, -0.055);
          mesh(g, gSec('botHolo', rrect(-0.03, -0.0215, 0.03, 0.0225), 0.1, 0.002, 0, [{ pts: rrect(-0.022, -0.017, 0.022, 0.017), r: 0 }]), D, 0, S, -0.055);
          box(0.044, 0.034, 0.002, D, 0, S, -0.1);
        }
        mz = -0.668;
      } else if (id === 'smg') {
        if (lo) {
          box(0.044, 0.065, 0.27, D, 0, 0.04, -0.04); box(0.054, 0.05, 0.16, D, 0, 0.022, -0.255); cyl(0.012, 0.18, D, 0, 0.057, -0.26);
          box(0.022, 0.15, 0.045, D, 0, -0.08, -0.12, 0.45); box(0.032, 0.1, 0.04, D, 0, -0.07, 0.06, -0.35); box(0.05, 0.08, 0.2, D, 0, 0.03, 0.19);
        } else {
          mesh(g, gSec('botSmgRec', [[-0.022, 0.008], [0.022, 0.008], [0.022, 0.058], [0.012, 0.073], [-0.012, 0.073], [-0.022, 0.058]], 0.27, 0.002, 0), D, 0, 0, -0.04);
          box(0.048, 0.06, 0.012, D, 0, 0.04, 0.099);
          cyl(0.0125, 0.18, D, 0, 0.057, -0.26, 8);
          side('smgHg', [[-0.172, 0.047], [-0.335, 0.047], [-0.335, 0.008], [-0.325, -0.004], [-0.182, -0.004], [-0.172, 0.006]], 0.054, D);
          for (let k = 0; k < 3; k++) for (const sx of [1, -1]) box(0.003, 0.004, 0.14, D, sx * 0.0275, 0.01 + k * 0.012, -0.255);
          cyl(0.008, 0.06, D, 0, B, -0.375); box(0.016, 0.05, 0.016, D, 0, 0.065, -0.338);
          mesh(g, cached('botGlobe', () => new THREE.TorusGeometry(0.0115, 0.0025, 4, 10)), D, 0, S, -0.338);
          box(0.022, 0.034, 0.03, D, 0, 0.09, 0.06); // rear drum
          box(0.02, 0.005, 0.008, D, -0.02, 0.064, -0.31); // cocking handle
          box(0.032, 0.04, 0.062, D, 0, -0.008, -0.1); // magwell
          side('smgMag', [[-0.078, -0.02], [-0.122, -0.02], [-0.13, -0.08], [-0.168, -0.195], [-0.128, -0.212], [-0.095, -0.1]], 0.02, D);
          side('smgGrip', [[0.025, -0.018], [0.036, -0.068], [0.056, -0.122], [0.094, -0.124], [0.078, -0.05], [0.074, -0.02]], 0.032, D);
          side('smgTg', [[-0.075, -0.048], [0.02, -0.048], [0.02, -0.056], [-0.075, -0.056]], 0.014, D);
          for (const sx of [1, -1]) box(0.005, 0.01, 0.18, D, sx * 0.025, 0.052, 0.185);
          box(0.052, 0.13, 0.018, D, 0, 0.004, 0.28);
        }
        mz = -0.406;
      } else if (id === 'pistol') {
        box(0.025, 0.037, 0.2, D, 0, 0.026, -0.026); box(0.027, 0.02, 0.17, D, 0, -0.002, -0.04);
        box(0.03, 0.1, 0.034, D, 0, -0.06, 0.062, 0.3); box(0.01, 0.006, 0.06, D, 0, -0.04, -0.02);
        mz = -0.134;
      } else if (id === 'shotgun') {
        box(0.038, 0.06, 0.22, D, 0, 0.03, -0.03); cyl(0.0105, 0.46, D, 0, B, -0.37, lo ? 5 : 8); cyl(0.0115, 0.36, D, 0, 0.016, -0.33, lo ? 5 : 8);
        box(0.048, 0.046, 0.15, D, 0, 0.014, -0.28); box(0.028, 0.12, 0.04, D, 0, -0.07, 0.065, 0.3); box(0.016, 0.03, 0.09, D, 0, -0.03, -0.02);
        box(0.04, 0.1, 0.26, D, 0, -0.012, 0.22, -0.18); box(0.006, 0.034, 0.09, b.tan, -0.03, 0.034, -0.03);
        mz = -0.6;
      } else if (id === 'lmg') {
        box(0.052, 0.08, 0.3, D, 0, 0.04, -0.05); box(0.05, 0.022, 0.25, A, 0, 0.09, -0.04); cyl(0.0125, 0.62, D, 0, B, -0.5, lo ? 5 : 8);
        cyl(0.021, 0.2, A, 0, B, -0.3, lo ? 6 : 9); box(0.06, 0.046, 0.22, D, 0, 0.007, -0.31); box(0.034, 0.034, 0.05, D, 0, B, -0.56);
        box(0.06, 0.1, 0.11, A, -0.04, -0.032, -0.07); box(0.028, 0.12, 0.04, D, 0, -0.07, 0.065, 0.3);
        box(0.036, 0.13, 0.3, D, 0, -0.01, 0.25, -0.12); box(0.03, 0.016, 0.2, D, 0, -0.026, -0.53);
        mz = -0.83;
      } else if (id === 'rpg') {
        cyl(0.04, 0.94, A, 0, B, -0.03, lo ? 6 : 10); cyl(0.058, 0.1, A, 0, B, 0.4, lo ? 6 : 10); cyl(0.046, 0.22, b.tan, 0, B, -0.02, lo ? 6 : 10);
        cyl(0.045, 0.16, A, 0, B, -0.66, lo ? 6 : 10); cyl(0.024, 0.14, A, 0, B, -0.8, lo ? 5 : 8);
        box(0.022, B, 0.15, D, 0, B / 2 - 0.01, 0.0); box(0.028, 0.12, 0.04, D, 0, -0.07, 0.065, 0.3); box(0.03, 0.044, 0.1, D, -0.066, B + 0.044, 0.04);
        mz = -0.87;
      } else {
        if (lo) {
          box(0.044, 0.05, 0.26, D, 0, 0.043, -0.02); box(0.052, 0.06, 0.32, A, 0, 0.0, -0.04); box(0.06, 0.06, 0.36, A, 0, 0.044, -0.38);
          cyl(0.014, 0.42, D, 0, B, -0.77); box(0.042, 0.038, 0.085, D, 0, B, -0.943); box(0.036, 0.1, 0.1, D, 0, -0.06, -0.105);
          box(0.032, 0.11, 0.045, D, 0, -0.08, 0.09, -0.35); box(0.04, 0.13, 0.24, A, 0, -0.02, 0.26);
          cyl(0.018, 0.34, D, 0, S, -0.08); cyl(0.03, 0.08, D, 0, S, -0.26); box(0.03, 0.05, 0.12, D, 0, 0.095, -0.07);
        } else {
          mesh(g, gSec('botSnAct', [[-0.021, 0.02], [0.021, 0.02], [0.021, 0.058], [0.014, 0.066], [-0.014, 0.066], [-0.021, 0.058]], 0.26, 0.002, 0), D, 0, 0, -0.02);
          box(0.021, 0.01, 0.27, D, 0, 0.071, -0.03);
          side('snChassis', [[0.125, 0.022], [0.125, -0.012], [0.1, -0.03], [-0.04, -0.03], [-0.046, -0.072], [-0.165, -0.072], [-0.17, -0.02], [-0.2, 0.0], [-0.2, 0.022]], 0.052, A);
          const oct = []; for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4, r = 0.03 / Math.cos(Math.PI / 8); oct.push([Math.cos(a) * r, Math.sin(a) * r]); }
          mesh(g, gSec('botSnHg', oct, 0.36, 0.002, 0), A, 0, B + 0.004, -0.38);
          for (let k = 0; k < 5; k++) for (const sx of [1, -1]) box(0.0012, 0.008, 0.035, D, sx * 0.0302, B + 0.004, -0.24 - k * 0.065);
          box(0.021, 0.01, 0.34, A, 0, B + 0.038, -0.38);
          cyl(0.014, 0.34, D, 0, B, -0.73, 8);
          mesh(g, gSide('botBrake', rrect(-0.985, B - 0.019, -0.9, B + 0.019), 0.042, 0.002, 0, [0, 1, 2].map(k => ({ pts: rrect(-0.918 - k * 0.022, B - 0.012, -0.906 - k * 0.022, B + 0.012), r: 0 }))), D, 0, 0, 0);
          box(0.036, 0.1, 0.1, D, 0, -0.06, -0.105); // magazine
          side('snGrip', [[0.05, -0.03], [0.064, -0.077], [0.083, -0.13], [0.09, -0.139], [0.126, -0.139], [0.111, -0.072], [0.11, -0.03]], 0.032, D);
          side('snTg', [[-0.07, -0.059], [0.03, -0.059], [0.03, -0.065], [-0.07, -0.065]], 0.012, A);
          box(0.05, 0.05, 0.03, D, 0, 0.0, 0.14);
          mesh(g, gSide('botSnStock', [[0.155, 0.035], [0.37, 0.045], [0.375, -0.09], [0.35, -0.1], [0.155, -0.03]], 0.04, 0.0025, 0, [{ pts: [[0.19, 0.012], [0.33, 0.02], [0.34, -0.03], [0.2, -0.016]], r: 0 }]), A, 0, 0, 0);
          side('snCheek', [[0.22, 0.072], [0.34, 0.075], [0.345, 0.062], [0.22, 0.058]], 0.044, A);
          box(0.048, 0.155, 0.014, D, 0, -0.02, 0.38); // buttpad
          box(0.008, 0.012, 0.15, D, 0.011, B - 0.045, -0.43); box(0.008, 0.012, 0.15, D, -0.011, B - 0.045, -0.43); // folded bipod
          // scope: rings, tube, objective bell, eyepiece, turrets
          for (const z of [-0.02, -0.125]) box(0.024, S - 0.07, 0.018, D, 0, (S + 0.07) / 2, z);
          cyl(0.017, 0.24, D, 0, S, -0.08, 10); cyl(0.0225, 0.05, D, 0, S, -0.215, 10); cyl(0.03, 0.08, D, 0, S, -0.27, 12);
          cyl(0.022, 0.09, D, 0, S, 0.085, 10);
          box(0.03, 0.022, 0.03, D, 0, S + 0.024, -0.075); box(0.024, 0.026, 0.026, D, 0.026, S, -0.075);
          box(0.016, 0.016, 0.016, D, 0.05, B + 0.01, 0.085); // bolt knob
        }
        mz = -0.99;
      }
    } finally { LO = false; }
    return { group: bake(g, 'botgun-' + id), muzzleZ: mz, B };
  }
  VG.buildBotGun = function (id, lowDetail) {
    const lo = lowDetail != null ? !!lowDetail : !!(VG.Game && VG.Game.settings && +VG.Game.settings.gfx === 0), key = id + (lo ? ':lo' : '');
    if (!botGunCache[key]) botGunCache[key] = buildBotGeo(id, lo);
    const src = botGunCache[key];
    const g = src.group.clone();
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    const muzzle = new THREE.Object3D(); muzzle.position.set(0, src.B, src.muzzleZ); g.add(muzzle);
    return { group: g, muzzle };
  };
  VG._weaponsInternal = { bake, textures, buildGun };
})();
