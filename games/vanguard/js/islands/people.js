// Islands people: Chattogram street pedestrians with procedural clothing (original designs).
//   VG.People.KINDS                         lungi, panjabi, office, rickshaw, vendor, elder, saree, salwar, hijab,
//                                           burqa, schoolboy, schoolgirl
//   VG.People.look(kind, seed)              -> clothing / skin / hair description (deterministic per seed)
//   VG.People.pickKind(seed)                -> a kind, weighted like a Chattogram street
//   VG.People.create(kind, seed, gfx)       -> {object3D, bones, mesh, look, animate(dt, speed, state), pose(...), dispose}
//       one SkinnedMesh, 17 bones in the bots.js BONES layout (identity bind rotations, so props.js ragdolls it),
//       two material groups: cloth (pattern atlas: lungi checks, saree prints with borders, pinstripes, florals)
//       and skin (material.userData.sss = 'skin'); states walk | run | idle | talk | flee | panic
//   VG.People.crowd(scene, gfx, cap, lite)  -> {draw(peds, cam, view), ragActor(pd), stats, dispose}
//       LOD: the nearest few = skinned people (2 calls + 2 shadow calls each, count capped per gfx), the rest
//       one shared superset geometry drawn as two InstancedMeshes (mid casts shadows, far does not) whose vertex
//       shader masks the garments each instance wears and animates the limbs: 3 calls for any number of people.
(function (root) {
  const VG = root.VG = root.VG || {};
  const P = VG.People = VG.People || {};
  if (typeof root.THREE === 'undefined') return;
  const THREE = root.THREE;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  // ---------------------------------------------------------------------------------------------------
  // skeleton (same layout as bots.js BONES / props.js BONE_BIND)
  // ---------------------------------------------------------------------------------------------------
  const BONES = [
    ['hips', -1, 0, 0.95, 0], ['spine', 0, 0, 1.07, 0], ['chest', 1, 0, 1.27, 0], ['neck', 2, 0, 1.49, 0], ['head', 3, 0, 1.58, 0],
    ['armL', 2, -0.18, 1.44, 0], ['foreL', 5, -0.18, 1.14, 0], ['handL', 6, -0.18, 0.87, 0],
    ['armR', 2, 0.18, 1.44, 0], ['foreR', 8, 0.18, 1.14, 0], ['handR', 9, 0.18, 0.87, 0],
    ['thighL', 0, -0.1, 0.92, 0], ['shinL', 11, -0.1, 0.48, 0], ['footL', 12, -0.1, 0.08, 0],
    ['thighR', 0, 0.1, 0.92, 0], ['shinR', 14, 0.1, 0.48, 0], ['footR', 15, 0.1, 0.08, 0],
  ];
  P.BONES = BONES;

  // ---------------------------------------------------------------------------------------------------
  // looks
  // ---------------------------------------------------------------------------------------------------
  // garment bits (the instanced crowd masks the superset geometry with them)
  const B = {
    BASE: 0, LEGS: 1, SANDALS: 2, SHOES: 3, TORSO_M: 4, TORSO_F: 5, SLEEVE_L: 6, SLEEVE_S: 7, TUNIC: 8, TROUSERS: 9,
    LUNGI: 10, LUNGI_FOLD: 11, SAREE: 12, PALLU: 13, DUPATTA: 14, GOWN: 15, HIJAB: 16, NIQAB: 17, SHORTS: 18,
    HAIR_S: 19, HAIR_L: 20, BEARD: 21, TUPI: 22, GAMCHA_N: 23, GAMCHA_H: 24, BASKET: 25, STICK: 26, BAG: 27,
  };
  P.BITS = B;
  // colour slots: 0 skin, 1 top, 2 bottom, 3 accent, 4 hair, 5 fixed (own vertex colour)
  const SKINS = [0x7a5038, 0x86593f, 0x956749, 0x684330, 0xa27556, 0x573726]; // South Asian browns (sRGB; SSS warms them)
  const BRIGHT = [0xc8102e, 0xd6336c, 0xe8590c, 0xf2b705, 0x2b8a3e, 0x0c8599, 0x1c4ed8, 0x7b2cbf, 0xa61e4d, 0x5c940d, 0xf76707, 0x087f5b];
  const PASTEL = [0xf3e9d2, 0xbfd7ea, 0xf6c6d0, 0xcde8c4, 0xf9e1a8, 0xd9c8f0, 0xffffff, 0xe7d6c1];
  const LUNGI = [[0x1d3c78, 0x2f6fbf, 0xf0f0f0], [0x1f5f3a, 0x3f9a5c, 0x101010], [0x6b1c2a, 0xa8323e, 0xf3d36b], [0x22304a, 0x4a5f86, 0xd8d8d8],
    [0x3b2a5a, 0x6b4a9a, 0xf0e0f0], [0x0f4c5c, 0x2a8c9c, 0xf6f1e0], [0x4a3a20, 0x8a6a3a, 0x1a1a1a]];
  const DARK = [0x16161a, 0x1c2433, 0x2a1d1a, 0x1e2a22, 0x3a1622];
  const TROUS = [0x2a2e38, 0x1f2a44, 0x5c5446, 0x161618, 0x3a3f4a, 0x6e6250];
  const GOLD = 0xd4a63a;
  const KINDS = P.KINDS = ['lungi', 'panjabi', 'office', 'rickshaw', 'vendor', 'elder', 'saree', 'salwar', 'hijab', 'burqa', 'schoolboy', 'schoolgirl'];
  const KIND_W = [16, 8, 12, 6, 5, 6, 15, 12, 6, 7, 4, 3];
  function rng(seed) { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  P.rng = rng;
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  P.hash = hashStr;
  P.pickKind = function (seed) {
    const r = rng(seed ^ 0x9e3779b9)(), tot = KIND_W.reduce((a, b) => a + b, 0);
    let x = r * tot;
    for (let i = 0; i < KINDS.length; i++) { x -= KIND_W[i]; if (x < 0) return KINDS[i]; }
    return KINDS[0];
  };
  // look: bits (garments worn), cols[slot] = [c1, c2, c3] hex, tiles[slot] = pattern tile, anim style, scale
  function look(kind, seed) {
    if (KINDS.indexOf(kind) < 0) kind = 'lungi';
    const R = rng(seed + 17), pick = (a) => a[Math.floor(R() * a.length) % a.length], ch = (p) => R() < p;
    const L = { kind, seed, female: false, kid: false, elder: false, style: 0, scale: 0.95 + R() * 0.06, bits: {}, cols: [], tiles: [0, 0, 0, 0, 7, 0] };
    const on = (...bs) => { for (const b of bs) L.bits[b] = 1; };
    const skin = pick(SKINS);
    let hair = ch(0.85) ? 0x141110 : 0x2a1e16;
    let top = [pick(PASTEL), 0xffffff, 0x333333], bot = [pick(TROUS), 0x222222, 0x111111], acc = [pick(BRIGHT), GOLD, 0xffffff];
    on(B.BASE);
    const man = () => { on(B.HAIR_S); if (ch(0.3)) on(B.BEARD); };
    const shirt = () => {
      on(B.TORSO_M, ch(0.75) ? B.SLEEVE_S : B.SLEEVE_L);
      const r = R();
      if (r < 0.3) { top = [pick(PASTEL), pick(BRIGHT), 0xffffff]; L.tiles[1] = 2; } // gingham
      else if (r < 0.45) { top = [pick(PASTEL), pick([0x1c4ed8, 0x5a5a6a, 0xa61e4d]), 0xffffff]; L.tiles[1] = 3; } // stripes
      else top = [ch(0.5) ? pick(PASTEL) : pick(BRIGHT), 0xffffff, 0xffffff];
    };
    switch (kind) {
      case 'lungi':
        man(); on(B.LUNGI, B.SANDALS);
        if (ch(0.25)) { on(B.TORSO_M); top = [0xf2f0ea, 0xffffff, 0xffffff]; } else shirt(); // sando vest or a shirt
        bot = pick(LUNGI).slice(); L.tiles[2] = 1;
        if (ch(0.3)) { on(B.GAMCHA_N); acc = [0xb8202e, 0xf2f0ea, 0x1f6f3a]; L.tiles[3] = 2; }
        break;
      case 'panjabi':
        man(); on(B.TORSO_M, B.SLEEVE_L, B.TUNIC, B.SANDALS);
        top = [pick([0xffffff, 0xf3ead8, 0xcfe3f2, 0xd8ecd0, 0x2a2f3a, 0x7a1f2e]), GOLD, 0xffffff]; L.tiles[1] = 6;
        if (ch(0.6)) { on(B.TROUSERS); bot = [0xf4f1ea, 0xffffff, 0xffffff]; } else { on(B.LUNGI); bot = pick(LUNGI).slice(); L.tiles[2] = 1; }
        if (ch(0.5)) on(B.TUPI);
        if (ch(0.5)) on(B.BEARD);
        break;
      case 'office':
        man(); shirt(); on(B.TROUSERS, B.SHOES); if (ch(0.3)) on(B.BAG);
        acc = [0x2a2a2a, 0x111111, 0x444444];
        break;
      case 'rickshaw':
        man(); on(B.TORSO_M, B.LUNGI_FOLD, B.LEGS, B.SANDALS); L.scale = 0.93 + R() * 0.04;
        if (ch(0.5)) { on(B.SLEEVE_S); top = [pick([0x8a7a5a, 0x5a6a7a, 0xb0a080, 0x7a5a5a]), 0x555555, 0x333333]; } else top = [0xe8e4d8, 0xffffff, 0xffffff];
        bot = pick(LUNGI).slice(); L.tiles[2] = 1;
        on(ch(0.55) ? B.GAMCHA_H : B.GAMCHA_N); acc = [pick([0xb8202e, 0x1f6f3a, 0xd9480f]), 0xf2f0ea, 0x203a80]; L.tiles[3] = 2;
        break;
      case 'vendor':
        man(); shirt(); on(B.LUNGI, B.SANDALS, B.BASKET, B.GAMCHA_H); L.style = 2;
        bot = pick(LUNGI).slice(); L.tiles[2] = 1; acc = [0xb8202e, 0xf2f0ea, 0x1f6f3a]; L.tiles[3] = 2;
        break;
      case 'elder':
        L.elder = true; L.style = 3; hair = 0xd8d4cc;
        if (ch(0.65)) {
          on(B.HAIR_S, B.BEARD, B.TUPI, B.TORSO_M, B.SLEEVE_L, B.TUNIC, B.STICK, B.SANDALS);
          top = [pick([0xffffff, 0xf0ead8, 0xe6e6e0]), 0xe0d8c0, 0xffffff]; L.tiles[1] = 6;
          if (ch(0.5)) { on(B.LUNGI); bot = pick(LUNGI).slice(); L.tiles[2] = 1; } else { on(B.TROUSERS); bot = [0xf2efe6, 0xffffff, 0xffffff]; }
        } else {
          L.female = true; on(B.HAIR_L, B.TORSO_F, B.SLEEVE_S, B.SAREE, B.PALLU, B.STICK, B.SANDALS);
          top = [0xe8e2d4, 0xffffff, 0xffffff]; bot = [0xf2efe6, pick([0x2b8a3e, 0xc8102e, 0x1c4ed8]), 0x888888]; L.tiles[2] = 5;
        }
        L.scale = 0.92 + R() * 0.04;
        break;
      case 'saree': {
        L.female = true; on(B.HAIR_L, B.TORSO_F, B.SLEEVE_S, B.SAREE, B.PALLU, B.SANDALS);
        const c = pick(BRIGHT);
        bot = [c, ch(0.6) ? GOLD : pick(BRIGHT), ch(0.5) ? GOLD : pick(PASTEL)]; L.tiles[2] = 5;
        top = [ch(0.5) ? pick(BRIGHT) : c, 0xffffff, 0xffffff];
        L.scale = 0.92 + R() * 0.05;
        break;
      }
      case 'salwar':
      case 'hijab':
        L.female = true; on(B.TORSO_F, R() < 0.6 ? B.SLEEVE_L : B.SLEEVE_S, B.TUNIC, B.TROUSERS, B.SANDALS);
        top = [pick(R() < 0.5 ? BRIGHT : PASTEL), pick(BRIGHT), GOLD]; L.tiles[1] = R() < 0.6 ? 4 : 6;
        bot = [ch(0.5) ? top[0] : pick(PASTEL), 0xffffff, 0xffffff];
        acc = [pick(BRIGHT), GOLD, pick(PASTEL)]; L.tiles[3] = 6;
        if (kind === 'hijab') { on(B.HIJAB); acc = [pick([0x1a1a22, 0x6b2a3a, 0x2a3a5a, 0xcfb8a0, 0x3a5a4a, 0xe0c8d0]), 0x000000, 0x000000]; L.tiles[3] = 0; }
        else on(B.HAIR_L, B.DUPATTA);
        L.scale = 0.92 + R() * 0.05;
        break;
      case 'burqa': {
        L.female = true; on(B.GOWN, B.SLEEVE_L, B.HIJAB, B.SANDALS);
        const d = pick(DARK);
        top = [d, 0x000000, 0x000000]; acc = [ch(0.6) ? d : pick(DARK), 0, 0];
        if (ch(0.4)) on(B.NIQAB);
        L.scale = 0.92 + R() * 0.05;
        break;
      }
      case 'schoolboy':
        L.kid = true; on(B.HAIR_S, B.TORSO_M, B.SLEEVE_S, B.SHOES, B.BAG, ch(0.5) ? B.SHORTS : B.TROUSERS); if (L.bits[B.SHORTS]) on(B.LEGS);
        top = [0xf6f6f2, 0xffffff, 0xffffff]; bot = [pick([0x1f2a50, 0x2a3a2a, 0x3a3f4a]), 0, 0]; acc = [pick([0x1c4ed8, 0xc8102e, 0x2b8a3e]), 0x222222, 0];
        L.scale = 0.64 + R() * 0.1;
        break;
      case 'schoolgirl':
        L.kid = true; L.female = true; on(B.HAIR_L, B.TORSO_F, B.SLEEVE_S, B.TUNIC, B.TROUSERS, B.DUPATTA, B.SHOES, B.BAG);
        top = [pick([0xf6f6f2, 0xbfd7ea, 0x9fc6e8]), 0xffffff, 0xffffff]; bot = [0xf6f6f2, 0, 0]; acc = [pick([0x1f2a50, 0xc8102e, 0x1c4ed8]), 0, 0];
        L.scale = 0.62 + R() * 0.1;
        break;
    }
    L.cols = [[skin, skin, skin], top, bot, acc, [hair, hair, hair], [0xffffff, 0xffffff, 0xffffff]];
    L.hair = hair;
    L.key = kind + ':' + (seed >>> 0);
    // ragdoll capsule colours (life.js fallback): legs, shirt, skin
    L.rag = [bot[0], top[0], skin];
    return L;
  }
  P.look = look;

  // ---------------------------------------------------------------------------------------------------
  // pattern atlas: 8 x 8 tiles of 64 px. r = secondary colour mask, g = accent mask, b = shade
  // ---------------------------------------------------------------------------------------------------
  let ATLAS = null;
  function atlas() {
    if (ATLAS) return ATLAS;
    const T = 64, N = 8, W = T * N, d = new Uint8Array(W * W * 4);
    const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
    const fr = (x) => x - Math.floor(x);
    const tiles = [
      (u, v, n) => [0, 0, 0.92 + 0.08 * n],                                                       // 0 plain cloth
      (u, v, n) => {                                                                               // 1 lungi madras checks
        const a = fr(u * 2) < 0.5 ? 1 : 0, b = fr(v * 2) < 0.5 ? 1 : 0;
        const line = (Math.abs(fr(u * 4) - 0.5) < 0.035 || Math.abs(fr(v * 4) - 0.5) < 0.035) ? 1 : 0;
        return [(a + b) / 2, line, 0.9 + 0.1 * n];
      },
      (u, v, n) => [((fr(u * 4) < 0.5 ? 1 : 0) + (fr(v * 4) < 0.5 ? 1 : 0)) / 2, 0, 0.92 + 0.08 * n], // 2 gingham
      (u, v, n) => [fr(u * 8) < 0.14 ? 1 : 0, 0, 0.94 + 0.06 * n],                               // 3 pinstripe
      (u, v, n) => {                                                                               // 4 floral print
        const cx = Math.floor(u * 3), cy = Math.floor(v * 3), jx = h2(cx, cy) * 0.4 + 0.3, jy = h2(cy, cx + 7) * 0.4 + 0.3;
        const dx = fr(u * 3) - jx, dy = fr(v * 3) - jy, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
        const petal = r < 0.13 + 0.07 * Math.cos(a * 5) ? 1 : 0, core = r < 0.05 ? 1 : 0;
        const leaf = !petal && r < 0.3 && Math.abs(Math.sin(a * 2 + 1)) > 0.92 ? 1 : 0;
        return [leaf, petal && !core ? 1 : 0, 0.93 + 0.07 * n];
      },
      (u, v, n) => {                                                                               // 5 saree: body + hem border
        if (v < 0.17) { const zz = Math.abs(fr(u * 12) - 0.5) * 0.1 + 0.05; return [1, Math.abs(v - zz) < 0.018 || v < 0.025 ? 1 : 0, 0.95 + 0.05 * n]; }
        if (v < 0.2) return [0, 1, 1];
        const cx = Math.floor(u * 6), cy = Math.floor(v * 6), dx = fr(u * 6) - 0.5 - (cy % 2) * 0.25, dy = fr(v * 6) - 0.5;
        return [0, Math.hypot(dx, dy * 1.4) < 0.11 ? 1 : 0, 0.92 + 0.08 * n + 0 * cx];
      },
      (u, v, n) => {                                                                               // 6 boota (sparse motifs)
        const dx = fr(u * 5) - 0.5, dy = fr(v * 5 + (Math.floor(u * 5) % 2) * 0.5) - 0.5;
        return [0, Math.hypot(dx, dy) < 0.1 ? 1 : 0, 0.93 + 0.07 * n];
      },
      (u, v, n) => { const s = h2(Math.floor(u * 40), 3) * 0.5 + 0.5 * n; return [0, 0, 0.7 + 0.3 * s]; },   // 7 hair strands
    ];
    for (let t = 0; t < tiles.length; t++) {
      const ox = (t % N) * T, oy = Math.floor(t / N) * T;
      for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
        const u = (x + 0.5) / T, v = (y + 0.5) / T, n = h2(x * 0.7 + t, y * 1.3) * 0.6 + h2(x, y + 9) * 0.4;
        const c = tiles[t](u, v, n), i = ((oy + y) * W + ox + x) * 4;
        d[i] = clamp(c[0], 0, 1) * 255; d[i + 1] = clamp(c[1], 0, 1) * 255; d[i + 2] = clamp(c[2], 0, 1) * 255; d[i + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(d, W, W, THREE.RGBAFormat);
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
    tex.needsUpdate = true;
    ATLAS = tex;
    return tex;
  }
  P.atlas = atlas;

  // ---------------------------------------------------------------------------------------------------
  // geometry builder
  // ---------------------------------------------------------------------------------------------------
  const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
  class Builder {
    constructor(all) { this.all = all; this.pos = []; this.nor = []; this.col = []; this.c2 = []; this.c3 = []; this.pat = []; this.si = []; this.sw = []; this.rig = []; this.idx = [[], []]; this.n = 0; }
    // o: w (bone | fn(x, y, z) -> [[bone, w], ...]), mat 0 cloth / 1 skin, slot, bit, cols [c1, c2, c3] hex, tile, rep [u, v], shade
    add(geo, o) {
      if (!geo.attributes.normal) geo.computeVertexNormals();
      const p = geo.attributes.position, nr = geo.attributes.normal, uv = geo.attributes.uv, cnt = p.count, base = this.n;
      const cs = o.cols.map(lin), sh = o.shade || 1, rep = o.rep || [1, 1], tile = o.tile || 0;
      for (let i = 0; i < cnt; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        this.pos.push(x, y, z); this.nor.push(nr.getX(i), nr.getY(i), nr.getZ(i));
        this.col.push(cs[0][0] * sh, cs[0][1] * sh, cs[0][2] * sh); this.c2.push(cs[1][0] * sh, cs[1][1] * sh, cs[1][2] * sh); this.c3.push(cs[2][0] * sh, cs[2][1] * sh, cs[2][2] * sh);
        this.pat.push(uv ? uv.getX(i) * rep[0] : 0, uv ? uv.getY(i) * rep[1] : 0, tile);
        let w = typeof o.w === 'function' ? o.w(x, y, z) : o.w;
        if (typeof w === 'number') w = [[w, 1]];
        let tot = 0; for (const q of w) tot += q[1];
        let best = w[0][0], bw = -1;
        for (let k = 0; k < 4; k++) {
          const q = w[k];
          this.si.push(q ? q[0] : 0); this.sw.push(q ? q[1] / (tot || 1) : 0);
          if (q && q[1] > bw) { bw = q[1]; best = q[0]; }
        }
        this.rig.push(best, o.bit || 0, o.slot);
      }
      const dst = this.idx[this.all ? 0 : o.mat || 0];
      if (geo.index) for (let i = 0; i < geo.index.count; i++) dst.push(base + geo.index.getX(i));
      else for (let i = 0; i < cnt; i++) dst.push(base + i);
      this.n += cnt;
      geo.dispose();
    }
    build() {
      const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute;
      g.setAttribute('position', new F(this.pos, 3)); g.setAttribute('normal', new F(this.nor, 3));
      g.setAttribute('color', new F(this.col, 3));
      if (this.all) g.setAttribute('aRig', new F(this.rig, 3));
      else {
        g.setAttribute('c2', new F(this.c2, 3)); g.setAttribute('c3', new F(this.c3, 3)); g.setAttribute('pat', new F(this.pat, 3));
        g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new F(this.sw, 4));
      }
      const a = this.idx[0], b = this.idx[1];
      g.setIndex(a.concat(b));
      if (!this.all) { g.addGroup(0, a.length, 0); g.addGroup(a.length, b.length, 1); }
      g.computeBoundingSphere();
      return g;
    }
  }
  // loft through rings {c, a, b} (centre, two radius axes); caps: 1 bottom, 2 top, 3 both
  function loft(rings, seg, caps) {
    const pos = [], uv = [], idx = [], n = rings.length, row = seg + 1;
    for (let j = 0; j < n; j++) {
      const r = rings[j], nx = rings[Math.min(n - 1, j + 1)].c, pv = rings[Math.max(0, j - 1)].c;
      const dir = [nx[0] - pv[0], nx[1] - pv[1], nx[2] - pv[2]];
      const cr = [r.a[1] * r.b[2] - r.a[2] * r.b[1], r.a[2] * r.b[0] - r.a[0] * r.b[2], r.a[0] * r.b[1] - r.a[1] * r.b[0]];
      const sg = cr[0] * dir[0] + cr[1] * dir[1] + cr[2] * dir[2] > 0 ? -1 : 1;
      for (let i = 0; i <= seg; i++) {
        const t = i / seg * Math.PI * 2, s = Math.sin(t) * sg, c = Math.cos(t);
        pos.push(r.c[0] + s * r.a[0] + c * r.b[0], r.c[1] + s * r.a[1] + c * r.b[1], r.c[2] + s * r.a[2] + c * r.b[2]);
        uv.push(i / seg, r.v !== undefined ? r.v : j / (n - 1));
      }
    }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) {
      const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
    const cap = (j, up) => {
      const r = rings[j], ci = pos.length / 3;
      pos.push(r.c[0], r.c[1], r.c[2]); uv.push(0.5, 0.5);
      for (let i = 0; i < seg; i++) { const a = j * row + i; if (up) idx.push(ci, a, a + 1); else idx.push(ci, a + 1, a); }
    };
    if (caps & 1) cap(0, false);
    if (caps & 2) cap(n - 1, true);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  // vertical ring at height y
  const ry = (y, rx, rz, cx, cz, v) => ({ c: [cx || 0, y, cz || 0], a: [rx, 0, 0], b: [0, 0, rz], v });
  // ribbon ring along a path: centre, width axis (half width), thickness
  function ribbon(pts, seg) {
    const rings = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[Math.min(pts.length - 1, i + 1)], o = pts[Math.max(0, i - 1)];
      const d = [q[0] - o[0], q[1] - o[1], q[2] - o[2]], dl = Math.hypot(d[0], d[1], d[2]) || 1;
      const nrm = p[3]; // outward normal [x, y, z]
      // width axis = dir x normal
      let wx = d[1] * nrm[2] - d[2] * nrm[1], wy = d[2] * nrm[0] - d[0] * nrm[2], wz = d[0] * nrm[1] - d[1] * nrm[0];
      const wl = Math.hypot(wx, wy, wz) || 1, hw = p[4] / 2;
      wx = wx / wl * hw; wy = wy / wl * hw; wz = wz / wl * hw;
      rings.push({ c: [p[0], p[1], p[2]], a: [wx, wy, wz], b: [nrm[0] * 0.012, nrm[1] * 0.012, nrm[2] * 0.012], v: i / (pts.length - 1) });
      void dl;
    }
    return loft(rings, seg || 6, 3);
  }
  const mx = new THREE.Matrix4();
  function sphere(r, ws, hs, x, y, z, sx, sy, sz, phi0, phiL, th0, thL) {
    const g = new THREE.SphereGeometry(r, ws, hs, phi0 || 0, phiL || Math.PI * 2, th0 || 0, thL || Math.PI);
    g.scale(sx || 1, sy || 1, sz || 1); g.translate(x, y, z); return g;
  }
  function box(w, h, d, x, y, z) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; }
  function cyl(r0, r1, h, seg, x, y, z, open) { const g = new THREE.CylinderGeometry(r0, r1, h, seg, 1, !!open); g.translate(x, y, z); return g; }
  // drop triangles whose centroid passes fn (face openings)
  function cut(g, fn) {
    const ng = g.index ? g.toNonIndexed() : g; if (ng !== g) g.dispose();
    const p = ng.attributes.position, uv = ng.attributes.uv, keepP = [], keepU = [];
    for (let i = 0; i < p.count; i += 3) {
      const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
      if (fn(cx, cy, cz)) continue;
      for (let k = 0; k < 3; k++) { keepP.push(p.getX(i + k), p.getY(i + k), p.getZ(i + k)); if (uv) keepU.push(uv.getX(i + k), uv.getY(i + k)); }
    }
    const o = new THREE.BufferGeometry();
    o.setAttribute('position', new THREE.Float32BufferAttribute(keepP, 3));
    if (uv) o.setAttribute('uv', new THREE.Float32BufferAttribute(keepU, 2));
    o.computeVertexNormals(); ng.dispose();
    return o;
  }
  void mx;

  // ---------- weights ----------
  const lerpW = (y, y0, y1, b0, b1) => { const t = clamp((y - y0) / (y1 - y0), 0, 1); return [[b0, 1 - t], [b1, t]]; };
  function torsoW(x, y) {
    if (y > 1.53) return lerpW(y, 1.53, 1.6, 3, 4);
    if (y > 1.42) return lerpW(y, 1.42, 1.53, 2, 3);
    if (y > 1.17) return lerpW(y, 1.17, 1.27, 1, 2);
    return lerpW(y, 0.95, 1.1, 0, 1);
  }
  const armW = (s) => (x, y) => {
    const a = s < 0 ? 5 : 8;
    if (y > 1.2) return [[a, 1]];
    if (y > 1.08) return lerpW(y, 1.08, 1.2, a + 1, a);
    if (y > 0.9) return [[a + 1, 1]];
    return lerpW(y, 0.84, 0.9, a + 2, a + 1);
  };
  const legW = (s) => (x, y) => {
    const t = s < 0 ? 11 : 14;
    if (y > 0.88) return lerpW(y, 0.88, 0.98, t, 0);
    if (y > 0.52) return [[t, 1]];
    if (y > 0.44) return lerpW(y, 0.44, 0.52, t + 1, t);
    if (y > 0.12) return [[t + 1, 1]];
    return [[t + 2, 1]];
  };
  // skirts / lungi / gown: hips at the waist, then more and more the thigh (and shin) on its side
  function skirtW(x, y) {
    if (y > 0.98) return torsoW(x, y);
    const f = clamp((0.95 - y) / 0.55, 0, 1) * 0.9, l = clamp(0.5 - x / 0.16, 0, 1), r = 1 - l;
    const sh = clamp((0.48 - y) / 0.4, 0, 1) * 0.5; // below the knee a little of the shin
    return [[0, 1 - f], [11, f * l * (1 - sh)], [14, f * r * (1 - sh)], [l > r ? 12 : 15, f * sh]];
  }

  // ---------------------------------------------------------------------------------------------------
  // the body: all parts of a look (near: only what it wears; all: the superset for the instanced crowd)
  // ---------------------------------------------------------------------------------------------------
  function addPerson(Bd, L, hi, lo) {
    const all = Bd.all, has = (b) => all || !!L.bits[b];
    const S = hi ? 14 : lo ? 6 : 8, s2 = hi ? 10 : lo ? 4 : 6;
    const C = L.cols, T = L.tiles;
    const put = (bit, slot, geo, w, extra) => {
      const o = Object.assign({ bit, slot, w, mat: slot === 0 ? 1 : 0, cols: C[slot] || C[5], tile: slot < 5 ? T[slot] : 0 }, extra || {});
      Bd.add(geo, o);
    };
    const fixed = (hex) => ({ cols: [hex, hex, hex], tile: 0 });
    // ---- base: head, face, neck, arms, hands, feet ----
    if (has(B.BASE)) {
      put(B.BASE, 0, sphere(0.1, S, hi ? 10 : 7, 0, 1.665, -0.005, 0.92, 1.13, 1.03), 4);
      put(B.BASE, 0, sphere(0.06, s2, 6, 0, 1.6, -0.03, 1.1, 0.8, 1.15), 4);                // jaw / chin
      put(B.BASE, 0, cyl(0.046, 0.052, 0.14, s2, 0, 1.53, 0.005, true), (x, y) => lerpW(y, 1.47, 1.58, 3, 4));
      put(B.BASE, 0, sphere(0.022, 6, 4, -0.093, 1.66, 0.0, 0.5, 1.2, 1), 4);
      put(B.BASE, 0, sphere(0.022, 6, 4, 0.093, 1.66, 0.0, 0.5, 1.2, 1), 4);
      if (hi || (all && !lo)) {
        put(B.BASE, 0, (() => { const g = new THREE.ConeGeometry(0.018, 0.05, 6); g.rotateX(-1.25); g.translate(0, 1.648, -0.112); return g; })(), 4, { shade: 0.92 });
        put(B.BASE, 0, box(0.036, 0.008, 0.012, 0, 1.612, -0.104), 4, { shade: 0.62 });   // lips
        const eye = (sx) => {
          put(B.BASE, 5, sphere(0.012, 6, 4, sx * 0.034, 1.686, -0.096, 1.25, 0.7, 0.5), 4, fixed(0xe8e2d8));
          put(B.BASE, 5, sphere(0.007, 6, 4, sx * 0.034, 1.686, -0.101, 1, 1, 0.5), 4, fixed(0x1a120c));
          put(B.BASE, 4, box(0.032, 0.007, 0.01, sx * 0.035, 1.706, -0.099), 4, { tile: 0 });
        };
        eye(-1); eye(1);
      }
      for (const s of [-1, 1]) {
        put(B.BASE, 0, loft([ry(1.47, 0.045, 0.045, s * 0.19), ry(1.3, 0.042, 0.042, s * 0.19), ry(1.14, 0.036, 0.036, s * 0.19), ry(0.95, 0.032, 0.03, s * 0.19), ry(0.88, 0.027, 0.024, s * 0.19)], s2, 2), armW(s));
        put(B.BASE, 0, sphere(0.04, s2, 6, s * 0.19, 0.825, -0.008, 0.72, 1.25, 0.55), s < 0 ? 7 : 10);
        put(B.BASE, 0, box(0.075, 0.05, 0.2, s * 0.1, 0.045, -0.045), s < 0 ? 13 : 16, { shade: 0.95 });
        put(B.BASE, 0, cyl(0.035, 0.04, 0.12, s2, s * 0.1, 0.12, 0, true), legW(s));     // ankle
      }
    }
    // ---- legs (bare shins under folded lungi / shorts) ----
    if (has(B.LEGS)) for (const s of [-1, 1]) put(B.LEGS, 0, loft([ry(0.95, 0.075, 0.075, s * 0.1), ry(0.7, 0.068, 0.07, s * 0.1), ry(0.48, 0.05, 0.052, s * 0.1), ry(0.3, 0.048, 0.05, s * 0.1, 0.008), ry(0.11, 0.036, 0.038, s * 0.1)], s2, 0), legW(s));
    // ---- footwear ----
    if (has(B.SANDALS)) for (const s of [-1, 1]) {
      put(B.SANDALS, 5, box(0.088, 0.018, 0.235, s * 0.1, 0.009, -0.045), s < 0 ? 13 : 16, fixed(L.female ? 0x7a3a2a : 0x2a2420));
      put(B.SANDALS, 5, box(0.09, 0.014, 0.03, s * 0.1, 0.068, -0.08), s < 0 ? 13 : 16, fixed(L.female ? GOLD : 0x3a2a20));
    }
    if (has(B.SHOES)) for (const s of [-1, 1]) put(B.SHOES, 5, (() => { const g = new THREE.BoxGeometry(0.095, 0.075, 0.25, 1, 1, 2); g.translate(s * 0.1, 0.037, -0.05); return g; })(), s < 0 ? 13 : 16, fixed(0x141414));
    // ---- torsos ----
    if (has(B.TORSO_M)) put(B.TORSO_M, 1, loft([ry(0.9, 0.165, 0.115), ry(1.0, 0.16, 0.11), ry(1.12, 0.165, 0.112), ry(1.27, 0.19, 0.118), ry(1.39, 0.2, 0.112), ry(1.45, 0.175, 0.098), ry(1.495, 0.1, 0.075), ry(1.53, 0.062, 0.058)], S, 0), torsoW, { rep: [3, 1.5] });
    if (has(B.TORSO_F)) put(B.TORSO_F, 1, loft([ry(0.9, 0.175, 0.125), ry(1.02, 0.145, 0.1), ry(1.14, 0.14, 0.1), ry(1.27, 0.165, 0.125, 0, -0.012), ry(1.33, 0.17, 0.12, 0, -0.008), ry(1.4, 0.18, 0.102), ry(1.455, 0.155, 0.09), ry(1.5, 0.09, 0.07), ry(1.53, 0.058, 0.054)], S, 0), torsoW, { rep: [3, 1.5] });
    // sleeves: a rounded shoulder cap that tucks under the torso's shoulder line, then the tube
    const sleeve = (bit, y1, r) => { for (const s of [-1, 1]) put(bit, 1, loft([ry(1.435, r * 0.4, r * 0.4, s * 0.178), ry(1.418, r * 0.85, r * 0.8, s * 0.186), ry(1.385, r + 0.006, r + 0.003, s * 0.19), ry(1.3, r, r, s * 0.19), ry(y1, r - 0.006, r - 0.006, s * 0.19)], s2, 1 | 2), armW(s), { rep: [1, 1] }); };
    if (has(B.SLEEVE_S)) sleeve(B.SLEEVE_S, 1.25, 0.058);
    if (has(B.SLEEVE_L)) sleeve(B.SLEEVE_L, 0.9, 0.05);
    // tunic (panjabi / kameez) below the waist to the knee
    if (has(B.TUNIC)) put(B.TUNIC, 1, loft([ry(1.02, 0.17, 0.12), ry(0.9, 0.19, 0.135), ry(0.7, 0.215, 0.15), ry(0.48, 0.235, 0.165)], S, 0), skirtW, { rep: [3, 1] });
    if (has(B.TROUSERS)) for (const s of [-1, 1]) put(B.TROUSERS, 2, loft([ry(0.98, 0.09, 0.09, s * 0.095), ry(0.72, 0.082, 0.085, s * 0.1), ry(0.48, 0.066, 0.07, s * 0.1), ry(0.13, 0.058, 0.062, s * 0.1)], s2, 0), legW(s), { rep: [1, 2] });
    if (has(B.SHORTS)) for (const s of [-1, 1]) put(B.SHORTS, 2, loft([ry(0.98, 0.09, 0.09, s * 0.095), ry(0.75, 0.085, 0.088, s * 0.1), ry(0.62, 0.084, 0.086, s * 0.1)], s2, 0), legW(s));
    if (has(B.SHORTS) || has(B.TROUSERS)) put(all ? B.TROUSERS : (L.bits[B.SHORTS] ? B.SHORTS : B.TROUSERS), 2, loft([ry(1.0, 0.17, 0.12), ry(0.9, 0.18, 0.125), ry(0.84, 0.1, 0.1)], S, 2), torsoW);
    // lungi: a tube from the waist with a knot fold in front
    if (has(B.LUNGI)) {
      put(B.LUNGI, 2, loft([ry(1.0, 0.175, 0.125), ry(0.85, 0.2, 0.15), ry(0.5, 0.215, 0.165), ry(0.1, 0.225, 0.175)], S, 0), skirtW, { rep: [2, 2] });
      if (hi) put(B.LUNGI, 2, box(0.09, 0.05, 0.03, 0.02, 0.97, -0.13), 0, { rep: [0.5, 0.5] });
    }
    if (has(B.LUNGI_FOLD)) put(B.LUNGI_FOLD, 2, loft([ry(1.0, 0.175, 0.125), ry(0.85, 0.2, 0.15), ry(0.55, 0.21, 0.16), ry(0.5, 0.21, 0.16)], S, 0), skirtW, { rep: [2, 1] });
    // saree: the lower drape (pleats in front) and the pallu across the chest over the left shoulder
    if (has(B.SAREE)) {
      const pr = [];
      for (const y of [1.0, 0.86, 0.6, 0.32, 0.04]) pr.push(ry(y, y > 0.9 ? 0.18 : 0.205 + (0.86 - y) * 0.03, y > 0.9 ? 0.13 : 0.15 + (0.86 - y) * 0.035, 0, 0, (y - 0.04) / 0.96));
      put(B.SAREE, 2, loft(pr, S, 0), skirtW, { rep: [3, 1] });
      if (hi) put(B.SAREE, 2, (() => { const g = new THREE.BoxGeometry(0.12, 0.8, 0.02, 1, 3, 1); g.translate(0.03, 0.46, -0.17); return g; })(), skirtW, { rep: [0.6, 1] });
    }
    if (has(B.PALLU)) put(B.PALLU, 2, ribbon([
      [0.16, 0.96, -0.12, [0.3, 0, -1], 0.16], [0.06, 1.14, -0.15, [0, 0.1, -1], 0.24], [-0.06, 1.3, -0.15, [-0.2, 0.2, -1], 0.26],
      [-0.15, 1.45, -0.07, [-0.6, 0.8, -0.2], 0.22], [-0.17, 1.47, 0.06, [-0.5, 0.8, 0.4], 0.2], [-0.14, 1.32, 0.15, [-0.2, 0, 1], 0.24], [-0.12, 1.0, 0.17, [0, 0, 1], 0.28], [-0.12, 0.8, 0.17, [0, 0, 1], 0.3],
    ], hi ? 6 : 4), (x, y) => (y < 1.0 && x < 0 ? lerpW(y, 0.8, 1.0, 1, 2) : torsoW(x, y)), { rep: [1, 1.5] });
    if (has(B.DUPATTA)) {
      const d = (s) => [[s * 0.1, 0.96, -0.15, [0, 0, -1], 0.13], [s * 0.12, 1.25, -0.15, [0, 0.1, -1], 0.13], [s * 0.15, 1.45, -0.09, [s * 0.4, 0.8, -0.3], 0.13], [s * 0.12, 1.5, 0.04, [s * 0.3, 0.9, 0.3], 0.12], [0, 1.47, 0.1, [0, 0.4, 1], 0.12]];
      const pts = d(-1).concat(d(1).reverse());
      put(B.DUPATTA, 3, ribbon(pts, hi ? 6 : 4), torsoW, { rep: [0.6, 3] });
    }
    // burqa gown: shoulders to the ankles
    if (has(B.GOWN)) put(B.GOWN, 1, loft([ry(1.52, 0.07, 0.065), ry(1.46, 0.17, 0.1), ry(1.38, 0.2, 0.12), ry(1.2, 0.175, 0.13), ry(0.98, 0.19, 0.14), ry(0.6, 0.23, 0.17), ry(0.05, 0.27, 0.2)], S, 0), (x, y) => (y > 0.98 ? torsoW(x, y) : skirtW(x, y)), { rep: [3, 2] });
    // hijab: hood with a face opening, and a cape over the shoulders
    if (has(B.HIJAB)) {
      put(B.HIJAB, 3, cut(sphere(0.116, S, hi ? 9 : 6, 0, 1.665, 0.0, 0.94, 1.13, 1.04, 0, Math.PI * 2, 0, Math.PI * 0.82), (x, y, z) => z < -0.04 && y > 1.585 && y < 1.73 && Math.abs(x) < 0.078), 4);
      put(B.HIJAB, 3, loft([ry(1.56, 0.09, 0.09, 0, 0.005), ry(1.48, 0.17, 0.13), ry(1.36, 0.24, 0.16), ry(1.2, 0.235, 0.15)], S, 0), (x, y) => (y > 1.5 ? lerpW(y, 1.5, 1.56, 3, 4) : [[2, 1]]));
    }
    if (has(B.NIQAB)) put(B.NIQAB, 3, sphere(0.112, s2, 5, 0, 1.64, -0.012, 0.95, 0.9, 1.05, Math.PI * 1.5 - 0.95, 1.9, Math.PI * 0.45, Math.PI * 0.4), 4);
    // hair: short cap tilted back; long: cap, bun and plait; beard; prayer cap
    if (has(B.HAIR_S)) put(B.HAIR_S, 4, (() => { const g = new THREE.SphereGeometry(0.107, S, hi ? 6 : 4, 0, Math.PI * 2, 0, Math.PI * 0.5); g.scale(0.95, 1.12, 1.06); g.rotateX(0.45); g.translate(0, 1.672, 0.004); return g; })(), 4, { rep: [6, 1] });
    if (has(B.HAIR_L)) {
      put(B.HAIR_L, 4, (() => { const g = new THREE.SphereGeometry(0.107, S, hi ? 6 : 4, 0, Math.PI * 2, 0, Math.PI * 0.53); g.scale(0.95, 1.12, 1.06); g.rotateX(0.55); g.translate(0, 1.668, 0.006); return g; })(), 4, { rep: [6, 1] });
      put(B.HAIR_L, 4, sphere(0.048, s2, 5, 0, 1.635, 0.105, 1.1, 0.9, 0.8), 4, { rep: [3, 1] });
      put(B.HAIR_L, 4, loft([ry(1.6, 0.025, 0.02, 0, 0.12), ry(1.45, 0.022, 0.018, 0, 0.13), ry(1.25, 0.016, 0.014, 0, 0.14)], 6, 2), (x, y) => lerpW(y, 1.3, 1.55, 2, 4), { rep: [2, 4] });
    }
    if (has(B.BEARD)) {
      put(B.BEARD, 4, sphere(0.104, s2, 5, 0, 1.655, -0.008, 0.95, 1.12, 1.06, Math.PI * 1.5 - 1.05, 2.1, Math.PI * 0.6, Math.PI * 0.3), 4, { rep: [5, 1] });
      put(B.BEARD, 4, box(0.05, 0.009, 0.014, 0, 1.628, -0.106), 4, { rep: [1, 1] });
    }
    if (has(B.TUPI)) put(B.TUPI, 5, cyl(0.088, 0.096, 0.06, s2, 0, 1.765, 0.012, false), 4, fixed(0xf6f4ee));
    // gamcha: checked towel round the neck with two ends, or wrapped round the head
    if (has(B.GAMCHA_N)) {
      put(B.GAMCHA_N, 3, loft([{ c: [0, 1.5, 0.01], a: [0.115, 0, 0], b: [0, 0, 0.1] }, { c: [0, 1.46, 0.0], a: [0.125, 0, 0], b: [0, 0, 0.11] }], S, 0), [[3, 0.5], [2, 0.5]], { rep: [3, 0.3] });
      for (const s of [-1, 1]) put(B.GAMCHA_N, 3, ribbon([[s * 0.09, 1.47, -0.1, [s * 0.2, 0.3, -1], 0.08], [s * 0.1, 1.3, -0.13, [0, 0, -1], 0.09], [s * 0.1, 1.17, -0.13, [0, 0, -1], 0.09]], 4), 2, { rep: [0.5, 1] });
    }
    if (has(B.GAMCHA_H)) put(B.GAMCHA_H, 3, loft([ry(1.69, 0.104, 0.112, 0, 0.004), ry(1.73, 0.108, 0.115, 0, 0.004), ry(1.77, 0.098, 0.106, 0, 0.006), ry(1.79, 0.06, 0.07, 0, 0.006)], S, 2), 4, { rep: [3, 0.5] });
    // vendor's basket on the head (on a coiled cloth), with produce
    if (has(B.BASKET)) {
      put(B.BASKET, 5, cyl(0.24, 0.15, 0.13, S, 0, 1.86, 0, true), 4, fixed(0x9a7440));
      put(B.BASKET, 5, cyl(0.15, 0.15, 0.01, S, 0, 1.8, 0, false), 4, fixed(0x7a5a30));
      const prod = [0xe8c23a, 0xc0392b, 0x3f8f3a, 0xe67e22][L.seed % 4];
      put(B.BASKET, 5, sphere(0.225, S, 5, 0, 1.885, 0, 1, 0.35, 1, 0, Math.PI * 2, 0, Math.PI * 0.5), 4, fixed(prod));
    }
    if (has(B.STICK)) {
      put(B.STICK, 5, cyl(0.013, 0.011, 0.86, 6, 0.19, 0.4, -0.05, false), 10, fixed(0x5a3a1e));
      put(B.STICK, 5, cyl(0.016, 0.016, 0.07, 6, 0.19, 0.84, -0.05, false), 10, fixed(0x3a2410));
    }
    if (has(B.BAG)) {
      put(B.BAG, 3, (() => { const g = new THREE.BoxGeometry(0.27, 0.32, 0.12, 1, 2, 1); g.translate(0, 1.2, 0.17); return g; })(), 2, { tile: 0 });
      for (const s of [-1, 1]) put(B.BAG, 5, box(0.03, 0.3, 0.2, s * 0.12, 1.33, 0.02), 2, fixed(0x222222));
    }
  }

  // ---------------------------------------------------------------------------------------------------
  // materials
  // ---------------------------------------------------------------------------------------------------
  let MATS = null;
  function mats() {
    if (MATS) return MATS;
    const tex = atlas();
    const cloth = new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0, vertexColors: true });
    cloth.userData.peopleCloth = true;
    cloth.onBeforeCompile = (sh) => {
      sh.uniforms.pAtlas = { value: tex };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 c2;\nattribute vec3 c3;\nattribute vec3 pat;\nvarying vec3 vC2;\nvarying vec3 vC3;\nvarying vec3 vPat;')
        .replace('#include <color_vertex>', '#include <color_vertex>\nvC2 = c2; vC3 = c3; vPat = pat;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D pAtlas;\nvarying vec3 vC2;\nvarying vec3 vC3;\nvarying vec3 vPat;')
        .replace('#include <color_fragment>', [
          'vec2 pTile = vec2(mod(vPat.z, 8.0), floor(vPat.z / 8.0));',
          'vec2 pUv = (pTile + 0.03 + fract(vPat.xy) * 0.94) / 8.0;',
          'vec4 pTx = textureGrad(pAtlas, pUv, dFdx(vPat.xy) * 0.1175, dFdy(vPat.xy) * 0.1175);',
          'vec3 pCol = mix(mix(vColor, vC2, pTx.r), vC3, pTx.g) * (0.55 + 0.45 * pTx.b);',
          'diffuseColor.rgb *= pCol;',
        ].join('\n'));
    };
    cloth.customProgramCacheKey = () => 'vgPeopleCloth1';
    const skin = new THREE.MeshStandardMaterial({ roughness: 0.58, metalness: 0, vertexColors: true });
    skin.userData.sss = 'skin'; // [render] VG.MatFX subsurface scattering
    // instanced crowd: superset geometry, garments masked and limbs posed in the vertex shader
    const crowd = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, vertexColors: true });
    crowd.onBeforeCompile = (sh) => injectCrowd(sh, true);
    crowd.customProgramCacheKey = () => 'vgPeopleCrowd1';
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    depth.onBeforeCompile = (sh) => injectCrowd(sh, false);
    depth.customProgramCacheKey = () => 'vgPeopleCrowdDepth1';
    MATS = { cloth, skin, crowd, depth };
    return MATS;
  }
  const RIG_GLSL = `
attribute vec3 aRig;
attribute vec4 iAnim;
attribute vec2 iMask;
attribute vec3 iTop;
attribute vec3 iBot;
attribute vec3 iAcc;
attribute vec4 iSkin;
vec3 pRx(vec3 p, vec3 o, float a) { p -= o; float c = cos(a), s = sin(a); return o + vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c); }
vec3 pRy(vec3 p, vec3 o, float a) { p -= o; float c = cos(a), s = sin(a); return o + vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c); }
float pOn() {
  float bit = aRig.y; float m = bit < 15.5 ? iMask.x : iMask.y; float b = bit < 15.5 ? bit : bit - 16.0;
  return mod(floor(m / exp2(b) + 0.001), 2.0);
}
void pRig(inout vec3 p, inout vec3 n) {
  float b = aRig.x, ph = iAnim.x, sp = iAnim.y, md = iAnim.z, t = iAnim.w;
  float run = clamp((sp - 2.0) / 3.0, 0.0, 1.0), wk = step(0.1, sp);
  float amp = wk * (0.42 + 0.35 * run) * (md > 2.5 && md < 3.5 ? 0.6 : 1.0);
  float sw = sin(ph) * amp;
  if (b > 10.5) {
    bool L = b < 13.5; float sg = L ? 1.0 : -1.0;
    float th = sw * sg, kn = -wk * (0.08 + (0.5 + 0.6 * run) * max(0.0, cos(ph) * sg));
    vec3 hip = vec3(L ? -0.1 : 0.1, 0.92, 0.0), knee = vec3(hip.x, 0.48, 0.0);
    if (b > 11.5 && b < 13.5 || b > 14.5) { p = pRx(p, knee, kn); n = pRx(n, vec3(0.0), kn); }
    p = pRx(p, hip, th); n = pRx(n, vec3(0.0), th);
  } else if (b > 4.5) {
    bool L = b < 7.5; float sg = L ? -1.0 : 1.0;
    float sh = sw * 0.8 * sg, el = 0.15 + 0.9 * run + wk * 0.1;
    if (md > 0.5 && md < 1.5) { sh = 2.7 + 0.12 * sin(t * 9.0 + (L ? 0.0 : 1.7)); el = 0.6; }
    else if (!L && md > 1.5 && md < 2.5) { sh = 2.75; el = 0.75; }
    else if (!L && md > 2.5 && md < 3.5) { sh = 0.22 + 0.12 * sw; el = 0.45; }
    else if (!L && md > 3.5) { sh = 0.35 + 0.2 * sin(t * 2.3); el = 1.2 + 0.35 * sin(t * 3.1); }
    vec3 shp = vec3(L ? -0.18 : 0.18, 1.44, 0.0), elp = vec3(shp.x, 1.14, 0.0);
    if (b > 5.5 && b < 7.5 || b > 8.5) { p = pRx(p, elp, el); n = pRx(n, vec3(0.0), el); }
    p = pRx(p, shp, sh); n = pRx(n, vec3(0.0), sh);
  }
  if (b > 2.5 && b < 4.5) { float lk = (1.0 - wk) * sin(t * 0.37 + ph) * 0.35; p = pRy(p, vec3(0.0, 1.5, 0.0), lk); n = pRy(n, vec3(0.0), lk); }
  if (b > 0.5 && b < 10.5) {
    float lean = -(0.05 * wk + 0.25 * run) - (md > 2.5 && md < 3.5 ? 0.22 : 0.0);
    p = pRx(p, vec3(0.0, 0.95, 0.0), lean); n = pRx(n, vec3(0.0), lean);
  }
  p.y += wk * abs(cos(ph)) * 0.035;
}
`;
  function injectCrowd(sh, color) {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + RIG_GLSL);
    if (color) {
      sh.vertexShader = sh.vertexShader
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3( normal );\n{ vec3 pP = position; pRig(pP, objectNormal); }\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3( tangent.xyz );\n#endif')
        .replace('#include <color_vertex>', '#include <color_vertex>\n{ float sl = aRig.z; vColor.rgb = sl < 0.5 ? iSkin.rgb : sl < 1.5 ? iTop : sl < 2.5 ? iBot : sl < 3.5 ? iAcc : sl < 4.5 ? vec3(iSkin.a) : vColor.rgb; }');
    }
    sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = vec3( position );\n{ vec3 pN = vec3(0.0, 1.0, 0.0); pRig(transformed, pN); }\nif (pOn() < 0.5) transformed = vec3(0.0, -40.0, 0.0);');
  }

  // ---------------------------------------------------------------------------------------------------
  // a person (near LOD): one SkinnedMesh, 17 bones
  // ---------------------------------------------------------------------------------------------------
  const GEO = new Map(); // look key -> geometry (shared with ragdoll copies; LRU)
  const GEO_MAX = 48;
  function geoFor(L) {
    let g = GEO.get(L.key);
    if (g) { GEO.delete(L.key); GEO.set(L.key, g); return g; }
    const Bd = new Builder(false);
    addPerson(Bd, L, true);
    g = Bd.build();
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.25);
    GEO.set(L.key, g);
    while (GEO.size > GEO_MAX) { const k = GEO.keys().next().value; GEO.get(k).dispose(); GEO.delete(k); }
    return g;
  }
  const X = new THREE.Vector3(1, 0, 0), EU = new THREE.Euler();
  function poseBones(bones, L, ph, sp, state, t) {
    const run = clamp((sp - 2) / 3, 0, 1), wk = sp > 0.1 ? 1 : 0, style = L.style;
    const amp = wk * (0.42 + 0.35 * run) * (style === 3 ? 0.6 : 1), sw = Math.sin(ph) * amp;
    const idle = 1 - wk, br = Math.sin(t * 1.7) * 0.02 * idle, twist = Math.sin(ph) * 0.12 * amp;
    const lean = -(0.05 * wk + 0.25 * run) - (style === 3 ? 0.22 : 0);
    bones[0].position.set(0, 0.95 + wk * Math.abs(Math.cos(ph)) * 0.035 - run * 0.03, 0);
    bones[0].quaternion.setFromEuler(EU.set(0, twist, idle * Math.sin(t * 0.5) * 0.03));
    bones[1].quaternion.setFromEuler(EU.set(lean * 0.5 + br, -twist * 0.6, 0));
    bones[2].quaternion.setFromEuler(EU.set(lean * 0.5 + br, -twist * 0.6, 0));
    let look = idle * Math.sin(t * 0.37 + L.seed) * 0.4, nod = 0;
    if (state === 'talk') { nod = Math.sin(t * 2.7) * 0.07; look *= 0.3; }
    if (state === 'panic' || state === 'flee') look = Math.sin(t * 3.1) * 0.25;
    bones[3].quaternion.setFromEuler(EU.set(-lean * 0.3, look * 0.4, 0));
    bones[4].quaternion.setFromEuler(EU.set(nod - lean * 0.3 + (style === 2 ? 0.05 : 0), look * 0.6, 0, 'YXZ'));
    for (const s of [-1, 1]) {
      const L1 = s < 0, sg = L1 ? 1 : -1;
      // legs
      const th = sw * sg, kn = -(wk * (0.08 + (0.5 + 0.6 * run) * Math.max(0, Math.cos(ph) * sg)) + idle * 0.03);
      const tb = L1 ? 11 : 14;
      bones[tb].quaternion.setFromEuler(EU.set(th, 0, idle * (L1 ? -0.03 : 0.03)));
      bones[tb + 1].quaternion.setFromAxisAngle(X, kn);
      bones[tb + 2].quaternion.setFromAxisAngle(X, -(th + kn) * 0.45);
      // arms
      let sh = -sw * 0.8 * sg, el = 0.15 + 0.9 * run + wk * 0.1, roll = L1 ? -0.07 : 0.07, wr = 0;
      if (state === 'panic') { sh = 2.7 + 0.12 * Math.sin(t * 9 + (L1 ? 0 : 1.7)); el = 0.6; roll = L1 ? 0.25 : -0.25; }
      else if (state === 'flee') { sh = -sw * 1.1 * sg + 0.2; el = 1.2; }
      else if (!L1 && style === 2) { sh = 2.75; el = 0.75; roll = -0.15; }
      else if (!L1 && style === 3) { sh = 0.22 + 0.12 * sw; el = 0.45; }
      else if (state === 'talk' && (!L1 || Math.sin(t * 0.9) > 0.3)) { sh = 0.35 + 0.2 * Math.sin(t * 2.3 + s); el = 1.2 + 0.35 * Math.sin(t * 3.1 + s); wr = Math.sin(t * 4.1 + s) * 0.3; }
      else if (idle && L.female && L1 && style === 0) { sh = 0.1; el = 0.25 + br; }
      const ab = L1 ? 5 : 8;
      bones[ab].quaternion.setFromEuler(EU.set(sh, 0, roll));
      bones[ab + 1].quaternion.setFromAxisAngle(X, el);
      bones[ab + 2].quaternion.setFromEuler(EU.set(wr, 0, 0));
    }
  }
  P.poseBones = poseBones;
  function create(kind, seed, gfx, lk) {
    const L = lk || look(kind, seed);
    const M = mats();
    const rootObj = new THREE.Group(); rootObj.name = 'vgPerson';
    const bones = BONES.map(([name]) => { const b = new THREE.Bone(); b.name = name; return b; });
    BONES.forEach(([, parent, x, y, z], i) => {
      if (parent < 0) { bones[i].position.set(x, y, z); rootObj.add(bones[i]); return; }
      const pb = BONES[parent]; bones[i].position.set(x - pb[2], y - pb[3], z - pb[4]); bones[parent].add(bones[i]);
    });
    rootObj.updateMatrixWorld(true);
    const skel = new THREE.Skeleton(bones);
    const mesh = new THREE.SkinnedMesh(geoFor(L), [M.cloth, M.skin]);
    mesh.name = 'vgPersonMesh';
    mesh.bind(skel, new THREE.Matrix4());
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.3);
    mesh.castShadow = (gfx === undefined ? 1 : gfx) > 0; mesh.receiveShadow = false;
    rootObj.add(mesh);
    rootObj.scale.setScalar(L.scale);
    const per = {
      object3D: rootObj, mesh, bones, skel, look: L, ph: (seed % 100) / 16, t: (seed % 37) * 0.7,
      pose(ph, sp, state, t) { poseBones(bones, L, ph, sp, state || 'walk', t); },
      animate(dt, speed, state) {
        speed = speed || 0;
        if (state === 'idle' || state === 'talk') speed = 0;
        this.ph += dt * speed * 3.2; this.t += dt;
        poseBones(bones, L, this.ph, speed, state || (speed > 2.5 ? 'run' : speed > 0.1 ? 'walk' : 'idle'), this.t);
      },
      dispose() { if (rootObj.parent) rootObj.parent.remove(rootObj); skel.dispose(); },
    };
    per.animate(0, 0, 'idle');
    return per;
  }
  P.create = (kind, seed, gfx) => create(kind, seed >>> 0, gfx);
  P.stats = (kind, seed) => { // dev / tests: triangles and draw groups of the near model
    const g = geoFor(look(kind, seed >>> 0));
    return { tris: g.index.count / 3, groups: g.groups.length, verts: g.attributes.position.count };
  };

  // ---------------------------------------------------------------------------------------------------
  // crowd: near skinned people + one superset geometry instanced for everyone else
  // ---------------------------------------------------------------------------------------------------
  P.NEAR = [3, 6, 10, 14];     // skinned people per gfx (2 calls + 2 shadow calls each)
  P.NEAR_D = [16, 22, 28, 34];  // ... within this distance (m)
  P.MID_D = [0, 35, 45, 55];    // instanced people within this distance cast shadows
  P.NEAR_LITE = 1; P.NEAR_D_LITE = 12; // Phone (lightest): one skinned person, close by
  const SUPER = [null, null];
  function superGeo(lo) {
    if (SUPER[lo ? 1 : 0]) return SUPER[lo ? 1 : 0];
    const Bd = new Builder(true);
    const L = look('lungi', 1); L.cols = [[0x888888, 0x888888, 0x888888], [0xffffff, 0, 0], [0xffffff, 0, 0], [0xffffff, 0, 0], [0x111111, 0, 0], [0xffffff, 0, 0]];
    addPerson(Bd, L, false, !!lo);
    const g = SUPER[lo ? 1 : 0] = Bd.build();
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 1e5);
    return g;
  }
  P.superStats = (lo) => { const g = superGeo(lo); return { tris: g.index.count / 3, verts: g.attributes.position.count }; };
  function maskOf(L) { let lo = 0, hi = 0; for (const k in L.bits) { const b = +k; if (b < 16) lo += Math.pow(2, b); else hi += Math.pow(2, b - 16); } return [lo, hi]; }
  function crowd(scene, gfx, cap, lite) {
    gfx = clamp(+gfx || 0, 0, 3); cap = Math.max(4, cap | 0);
    const M = mats();
    const mkIM = (shadow, name, lo) => {
      const geo = superGeo(lo);
      const ig = new THREE.InstancedBufferGeometry();
      for (const k in geo.attributes) ig.setAttribute(k, geo.attributes[k]);
      ig.setIndex(geo.index); ig.boundingSphere = geo.boundingSphere;
      const A = {};
      for (const [k, n] of [['iAnim', 4], ['iMask', 2], ['iTop', 3], ['iBot', 3], ['iAcc', 3], ['iSkin', 4]]) {
        A[k] = new THREE.InstancedBufferAttribute(new Float32Array(cap * n), n); A[k].setUsage(THREE.DynamicDrawUsage); ig.setAttribute(k, A[k]);
      }
      const im = new THREE.InstancedMesh(ig, M.crowd, cap);
      im.name = name; im.frustumCulled = false; im.castShadow = shadow; im.receiveShadow = false; im.count = 0;
      im.customDepthMaterial = M.depth;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(im);
      return { im, ig, A, n: 0 };
    };
    const mid = mkIM(gfx > 0, 'isLifePed', gfx === 0), far = mkIM(false, 'isLifePedFar', true); // far: the lighter superset
    const near = new Map(); // ped id -> person
    const C = { near, mid, far, built: 0, nearN: lite ? P.NEAR_LITE : P.NEAR[gfx], nearD: lite ? P.NEAR_D_LITE : P.NEAR_D[gfx], midD: P.MID_D[gfx], last: 0, list: [], warmQ: [], warmOn: false, gone: false };
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), SC = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
    const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
    function lookOf(pd) {
      if (pd._pl) return pd._pl;
      const seed = hashStr(String(pd.id || Math.random()));
      const L = pd._pl = look(P.pickKind(seed), seed);
      L.mask = maskOf(L); L.lin = L.cols.map((c) => lin(c[0]));
      // instanced: blend the pattern colours a little so checks and prints read at a distance
      for (const s of [1, 2, 3]) if (L.tiles[s]) { const b = lin(L.cols[s][1]); L.lin[s] = L.lin[s].map((v, i) => v * 0.7 + b[i] * 0.3); }
      L.hairLin = lin(L.hair)[0];
      L.ph = (seed % 628) / 100; L.t0 = (seed % 97) * 0.37;
      pd.shirt = L.rag[1]; pd.legs = L.rag[0]; pd.skin = L.rag[2];
      return L;
    }
    function stateOf(pd, d, sp) {
      if (pd.mode === 'flee') return pd.t > 4 ? 'panic' : 'flee';
      if (sp > 0.1) return sp > 2.5 ? 'run' : 'walk';
      if (pd.talkT > 0 || (pd._pl && pd._pl.chat && d < 60)) return 'talk';
      return 'idle';
    }
    function release(id) { const per = near.get(id); if (!per) return; per.dispose(); near.delete(id); }
    function warmIdle(deadline) {
      C.warmOn = false;
      while (C.warmQ.length && !C.gone && (!deadline || deadline.timeRemaining() > 6)) { const L = C.warmQ.shift(); if (!GEO.has(L.key)) geoFor(L); }
    }
    C.draw = function (peds, cam, view) {
      const t = now(), dt = C.last ? clamp(t - C.last, 0, 0.1) : 0; C.last = t;
      const list = C.list; list.length = 0;
      const pl = VG.Game && VG.Game.player;
      for (const pd of peds) {
        if (pd.mode === 'dead') continue;
        const ax = pd.acc && pd.acc < 0.35 ? pd.acc : 0;
        const x = pd.pos.x + pd.vel.x * ax, z = pd.pos.z + pd.vel.z * ax;
        const d = Math.hypot(x - cam.x, z - cam.z);
        if (d > view) continue;
        const L = lookOf(pd), sp = Math.hypot(pd.vel.x, pd.vel.z);
        L.ph += dt * sp * 3.2; L.t0 += dt;
        if (pd.mode === 'idle' && pl && Math.hypot(pl.pos.x - pd.pos.x, pl.pos.z - pd.pos.z) < 4.5) pd.talkT = 1; else pd.talkT = 0;
        if (pd.mode === 'idle' && L.chat === undefined) L.chat = (L.seed % 3) === 0;
        list.push({ pd, L, x, z, d, sp });
      }
      list.sort((a, b) => a.d - b.d);
      // near set: the closest N within range (a little hysteresis), at most 2 new models a frame, and at most one
      // new body shape every third frame (a shape is ~1-3 ms of geometry in node, several times that on a phone;
      // until then the person is drawn instanced)
      const want = new Set();
      let builds = 0;
      if (C.geoCool > 0) C.geoCool--;
      // shapes of people walking towards the near range are built ahead in the browser's idle time after a frame
      // (requestIdleCallback), so that they are mostly ready when the person gets close
      C.warmQ.length = 0;
      for (let i = 0; i < list.length && i < C.nearN + 4; i++) {
        const e = list[i];
        if (e.d > C.nearD + 18) break;
        if (!near.has(e.pd.id) && !GEO.has(e.L.key) && C.warmQ.indexOf(e.L) < 0) C.warmQ.push(e.L);
      }
      if (C.warmQ.length && !C.warmOn && root.requestIdleCallback) { C.warmOn = true; root.requestIdleCallback(warmIdle); }
      for (let i = 0; i < list.length && want.size < C.nearN; i++) {
        const e = list[i], has = near.has(e.pd.id);
        if (e.d > C.nearD + (has ? 3 : 0)) break;
        if (!has) {
          if (builds >= 2) continue;
          const shape = !GEO.has(e.L.key);
          if (shape && C.geoCool > 0) continue;
          if (shape) C.geoCool = 3;
          builds++; C.built++; const per = create(e.L.kind, e.L.seed, gfx, e.L); scene.add(per.object3D); near.set(e.pd.id, per);
        }
        want.add(e.pd.id);
      }
      for (const id of Array.from(near.keys())) if (!want.has(id)) release(id);
      mid.n = 0; far.n = 0;
      for (const e of list) {
        const { pd, L, sp } = e, st = stateOf(pd, e.d, sp);
        const per = near.get(pd.id);
        const y = pd.pos.y;
        if (per) {
          per.object3D.position.set(e.x, y, e.z); per.object3D.rotation.set(0, pd.yaw, 0);
          poseBones(per.bones, L, L.ph, st === 'idle' || st === 'talk' ? 0 : sp, st, L.t0);
          continue;
        }
        const B2 = e.d < C.midD ? mid : far, i = B2.n++;
        M4.compose(V.set(e.x, y, e.z), Q.setFromAxisAngle(UP, pd.yaw), SC.setScalar(L.scale));
        B2.im.setMatrixAt(i, M4);
        const A = B2.A, mode = st === 'panic' ? 1 : st === 'talk' ? 4 : L.style;
        A.iAnim.setXYZW(i, L.ph, st === 'idle' || st === 'talk' ? 0 : sp, mode, L.t0);
        A.iMask.setXY(i, L.mask[0], L.mask[1]);
        A.iTop.setXYZ(i, L.lin[1][0], L.lin[1][1], L.lin[1][2]);
        A.iBot.setXYZ(i, L.lin[2][0], L.lin[2][1], L.lin[2][2]);
        A.iAcc.setXYZ(i, L.lin[3][0], L.lin[3][1], L.lin[3][2]);
        A.iSkin.setXYZW(i, L.lin[0][0], L.lin[0][1], L.lin[0][2], L.hairLin);
      }
      for (const B2 of [mid, far]) {
        B2.im.count = B2.n; B2.im.visible = B2.n > 0;
        if (B2.n) { B2.im.instanceMatrix.needsUpdate = true; for (const k in B2.A) B2.A[k].needsUpdate = true; }
      }
      return list.length;
    };
    // an actor for VG.IslandPhys.ragdoll: the person's own model (built now if it was drawn instanced)
    C.ragActor = function (pd) {
      const L = lookOf(pd);
      if (L.kid || Math.abs(L.scale - 1) > 0.09) { pd.shirt = L.rag[1]; pd.legs = L.rag[0]; pd.skin = L.rag[2]; if (L.kid) return null; }
      let per = near.get(pd.id);
      if (!per) { per = create(L.kind, L.seed, gfx, L); near.set(pd.id, per); }
      per.object3D.scale.setScalar(1); // the ragdoll is built at the adult bind pose
      per.object3D.position.set(pd.pos.x, pd.pos.y, pd.pos.z); per.object3D.rotation.set(0, pd.yaw, 0);
      poseBones(per.bones, L, L.ph, Math.hypot(pd.vel.x, pd.vel.z), pd.mode === 'flee' ? 'flee' : 'walk', L.t0);
      per.object3D.updateMatrixWorld(true);
      return { model: per.object3D, bones: per.bones, pos: pd.pos, yaw: pd.yaw, vel: pd.vel, ped: true };
    };
    C.stats = () => ({ near: near.size, mid: mid.n, far: far.n, built: C.built, drawCalls: near.size * 2 + (mid.n ? 1 : 0) + (far.n ? 1 : 0) });
    C.dispose = function () {
      C.gone = true; C.warmQ.length = 0;
      for (const id of Array.from(near.keys())) release(id);
      for (const B2 of [mid, far]) { if (B2.im.parent) B2.im.parent.remove(B2.im); B2.ig.dispose(); }
    };
    return C;
  }
  P.crowd = crowd;
})(typeof window !== 'undefined' ? window : globalThis);
