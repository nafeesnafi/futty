// Compound dressing (task 7, "yard"): parked cars, CNG auto-rickshaws and cycle rickshaws as cover, concrete power
// poles with sagging cable bundles, shopfronts with Bangla signboards on the building block, container doors and
// markings, a rubber-tyred gantry crane, LPG cylinders, generators, tyres, trash, decals, weeds, trees, crows,
// warehouse dust and light shafts.
//
// Rules: every collider comes from the fixed table in D.layout() and is added synchronously, identical on every
// graphics setting (gfx only changes visuals). Visuals are procedural geometry merged per material (a handful of
// draw calls for everything) plus instanced Poly Haven models that stream in asynchronously.
(function () {
  const VG = window.VG = window.VG || {};
  const D = VG.Detail = {};

  // ======================================================================================================
  // fixed layout (pure data, no THREE): colliders + where things go
  // ======================================================================================================
  // vehicle types: length (forward), width, collider parts [f0, f1, y0, y1, inset] in local forward metres
  const VT = {
    sedan: { L: 4.4, W: 1.76, parts: [[-2.2, 2.2, 0, 0.92, 0], [-1.3, 0.85, 0.92, 1.42, 0.1]] },
    micro: { L: 4.7, W: 1.72, parts: [[-2.35, 2.35, 0, 1.0, 0], [-2.33, 1.6, 1.0, 1.85, 0.05]] },
    pickup: { L: 4.9, W: 1.72, parts: [[-2.45, 2.45, 0, 0.95, 0], [0.45, 1.6, 0.95, 1.6, 0.06]] },
    covered: { L: 4.38, W: 1.79, parts: [[-2.19, 2.19, 0, 0.86, 0], [-1.25, 0.95, 0.86, 1.4, 0.12]] },
    cng: { L: 2.65, W: 1.36, pen: true, parts: [[-1.32, 1.32, 0, 1.6, 0]] },
    rick: { L: 2.5, W: 1.12, pen: true, parts: [[-1.25, 1.25, 0, 1.0, 0], [-1.05, -0.1, 1.0, 1.8, 0]] },
  };
  // ax: forward axis, dir: +1/-1 along it. col: body colour (linear-ish sRGB hex)
  const VEHICLES = [
    { t: 'sedan', x: 25.5, z: -7.8, ax: 'z', dir: 1, col: 0xd8d8d2, plate: 0 },     // alley, against the shops
    { t: 'micro', x: 25.45, z: 11.9, ax: 'z', dir: -1, col: 0xe9e9e4, plate: 1 },   // alley
    { t: 'pickup', x: 36.6, z: -25.5, ax: 'z', dir: 1, col: 0x2c4f86, plate: 2 },   // alley north
    { t: 'sedan', x: -29, z: 41.9, ax: 'x', dir: 1, col: 0x7d1d1a, plate: 3 },      // south end
    { t: 'covered', x: -20, z: -46, ax: 'z', dir: 1 },                              // north end, under a cover
    { t: 'cng', x: -9, z: 42, ax: 'x', dir: -1 },
    { t: 'cng', x: 14.6, z: 41.3, ax: 'z', dir: 1 },
    { t: 'cng', x: 32.2, z: 4.8, ax: 'z', dir: -1 },
    { t: 'rick', x: -18, z: -10.3, ax: 'z', dir: 1, art: 0 },
    { t: 'rick', x: 5.2, z: -43.6, ax: 'x', dir: 1, art: 1 },
    { t: 'rick', x: 37, z: 21.2, ax: 'z', dir: -1, art: 2 },
  ];
  const POLE_LINES = [
    [[24.4, -27.6], [24.4, -14], [24.4, 8.4], [24.4, 27.6]],          // alley, along the shops
    [[-23.6, -24], [-23.6, -8], [-23.6, 8], [-23.6, 24]],             // warehouse outer wall
    [[-30, -54.6], [-6, -54.6], [14, -54.6], [34, -54.6]],            // north wall
    [[-30, 54.6], [-6, 54.6], [14, 54.6], [30, 54.6]],                // south wall
  ];
  const POLE_H = 8.6;
  // RTG crane straddling the north container row: leg footprints (x, z)
  const RTG = { x: [-38.5, -25.5], z: [-47.2, -40.8], h: 14.5 };
  // other props with collision: [x0, z0, x1, z1, y1, mat, pen]
  const PROP_BOXES = [
    [19.38, 21.8, 19.96, 22.62, 0.6, 'metal', false, 'gen'],        // generator, courtyard face of the building
    [-23.98, 4.4, -23.4, 5.22, 0.6, 'metal', false, 'gen'],         // generator, warehouse wall
    [24.02, 18.4, 24.55, 19.5, 0.68, 'metal', false, 'lpg'],        // LPG cylinders outside the gas shop
    [43.3, -45.0, 43.95, -43.6, 0.7, 'wood', true, 'tyres'],        // tyre stacks (rubber stops nothing)
    [43.35, -30.3, 43.99, -28.4, 0.93, 'metal', false, 'drums'],    // drums along the east wall
    [-43.75, 53.45, -43.45, 53.75, 3, 'wood', true, 'tree'],        // tree trunks in the south corners
    [43.35, 53.25, 43.65, 53.55, 3, 'wood', true, 'tree'],
  ];

  const GENS = PROP_BOXES.filter(b => b[7] === 'gen');
  const DRUMS = [[43.67, -29.95, 0.3], [43.67, -29.3, 1.2], [43.65, -28.7, 2.0]];
  const TYRES = [[43.62, -44.65, 4], [43.62, -43.95, 3], [41.5, -47.5, 1], [26.2, -12.4, 1], [-22.6, -31.5, 2], [16.8, 31.4, 1]];

  function vehBoxes(v) {
    const T = VT[v.t], out = [];
    for (const [f0, f1, y0, y1, ins] of T.parts) {
      const a = v.dir > 0 ? f0 : -f1, b = v.dir > 0 ? f1 : -f0, hw = T.W / 2 - ins;
      if (v.ax === 'x') out.push({ x0: v.x + a, x1: v.x + b, z0: v.z - hw, z1: v.z + hw, y0, y1 });
      else out.push({ x0: v.x - hw, x1: v.x + hw, z0: v.z + a, z1: v.z + b, y0, y1 });
    }
    return out;
  }

  // Every collider this module adds, in order. Pure function of the fixed tables.
  D.layout = function () {
    const boxes = [];
    for (const v of VEHICLES) {
      const pen = !!VT[v.t].pen;
      for (const b of vehBoxes(v)) boxes.push(Object.assign(b, { mat: 'metal', pen, walk: false, cover: !pen, tag: v.t }));
    }
    for (const line of POLE_LINES) for (const [x, z] of line) {
      boxes.push({ x0: x - 0.15, x1: x + 0.15, z0: z - 0.15, z1: z + 0.15, y0: 0, y1: POLE_H, mat: 'concrete', pen: false, walk: false, cover: false, tag: 'pole' });
    }
    for (const x of RTG.x) for (const z of RTG.z) {
      boxes.push({ x0: x - 0.4, x1: x + 0.4, z0: z - 0.6, z1: z + 0.6, y0: 0, y1: RTG.h, mat: 'metal', pen: false, walk: false, cover: true, tag: 'crane' });
    }
    for (const [x0, z0, x1, z1, y1, mat, pen, tag] of PROP_BOXES) boxes.push({ x0, z0, x1, z1, y0: 0, y1, mat, pen, walk: false, cover: !pen && y1 > 0.8, tag });
    return boxes;
  };
  D.VEHICLES = VEHICLES; D.POLE_LINES = POLE_LINES;

  // ======================================================================================================
  // build
  // ======================================================================================================
  D.buildCompound = function (scene, gfx, bounds, kit) {
    const P = VG.Phys;
    const added = [];
    for (const b of D.layout()) { const c = Object.assign({}, b); delete c.tag; added.push(P.add(c)); }
    D.colliders = added;
    if (D.noVisual || typeof THREE === 'undefined' || !THREE.BufferGeometry) return;
    try { buildVisuals(scene, +gfx || 0, bounds, kit); } catch (e) { console.error('[detail] visuals', e); }
  };

  // ---------- seeded rng ----------
  function mulberry(a) {
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  // live state for the per-frame tick (one tick for the session, rebound on every build)
  let live = null;

  function buildVisuals(scene, gfx, Bd, kit) {
    const hi = gfx >= 2, mid = gfx >= 1;
    const rng = mulberry(9127);
    const root = new THREE.Group(); root.name = 'detail'; scene.add(root);
    D.root = root;
    const kmats = kit && kit.mats ? kit.mats() : {};

    // ---------- geometry batching (one mesh per material) ----------
    const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _m3 = new THREE.Matrix3();
    const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
    const flat = new Map();
    function nonIdx(g) { let f = flat.get(g); if (!f) { f = g.index ? g.toNonIndexed() : g; flat.set(g, f); } return f; }
    function batch(extra) { return { pos: [], nor: [], uv: [], col: [], ext: extra ? [] : null }; }
    function addGeo(b, geo, mtx, col, ext) {
      const g = nonIdx(geo), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
      _m3.getNormalMatrix(mtx);
      const r = col ? col[0] : 1, gg = col ? col[1] : 1, bb = col ? col[2] : 1;
      for (let i = 0; i < P.count; i++) {
        _v.fromBufferAttribute(P, i).applyMatrix4(mtx); b.pos.push(_v.x, _v.y, _v.z);
        _n.fromBufferAttribute(N, i).applyMatrix3(_m3).normalize(); b.nor.push(_n.x, _n.y, _n.z);
        if (U) b.uv.push(U.getX(i), U.getY(i)); else b.uv.push(0, 0);
        b.col.push(r, gg, bb);
        if (b.ext) b.ext.push(ext ? ext[0] : 0, ext ? ext[1] : 0);
      }
    }
    function mtx(parent, px, py, pz, rx, ry, rz, sx, sy, sz) {
      _e.set(rx || 0, ry || 0, rz || 0); _q.setFromEuler(_e); _p.set(px, py, pz); _s.set(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz);
      _m.compose(_p, _q, _s);
      return parent ? new THREE.Matrix4().multiplyMatrices(parent, _m) : _m.clone();
    }
    const UBOX = new THREE.BoxGeometry(1, 1, 1);
    const UCYL = new THREE.CylinderGeometry(1, 1, 1, 12);
    const UCYL6 = new THREE.CylinderGeometry(1, 1, 1, 6);
    const USPH = new THREE.SphereGeometry(1, 8, 5);
    // axis-aligned (in the parent frame) box from corners
    function box(b, M, x0, y0, z0, x1, y1, z1, col) {
      addGeo(b, UBOX, mtx(M, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 0, 0, 0, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)), col);
    }
    // cylinder between two points
    const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
    function rod(b, M, ax, ay, az, bx, by, bz, r, col, geo) {
      _a.set(ax, ay, az); _b.set(bx, by, bz); _d.subVectors(_b, _a); const len = _d.length(); if (len < 1e-5) return;
      _q.setFromUnitVectors(_up, _d.multiplyScalar(1 / len)); _p.addVectors(_a, _b).multiplyScalar(0.5); _s.set(r, len, r);
      _m.compose(_p, _q, _s);
      addGeo(b, geo || UCYL6, M ? new THREE.Matrix4().multiplyMatrices(M, _m) : _m, col);
    }
    function mesh(b, mat, o) {
      if (!b.pos.length) return null;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
      if (b.ext) g.setAttribute('aSway', new THREE.Float32BufferAttribute(b.ext, 2));
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat);
      m.castShadow = !(o && o.cast === false); m.receiveShadow = !(o && o.recv === false);
      m.matrixAutoUpdate = false;
      root.add(m);
      return m;
    }
    const C = (hex, k) => { const c = new THREE.Color(hex); if (k) c.multiplyScalar(k); return [c.r, c.g, c.b]; };

    // ---------- materials ----------
    const paintMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.2, clearcoat: 0.65, clearcoatRoughness: 0.25, side: THREE.DoubleSide });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x1c2428, roughness: 0.05, metalness: 0.2, clearcoat: 1, envMapIntensity: 1.6 });
    glassMat.userData.noFX = true;
    const rubberMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0 });
    const steelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.55 });
    const lightMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.1, emissive: 0xffffff, emissiveIntensity: 0 });
    lightMat.userData.noFX = true;
    const fabricMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
    const concreteMat = kmats.trim || new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x9a968c, roughness: 0.9 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xfff0c8 });
    glowMat.userData.noFX = true;

    const B = {
      paint: batch(), glass: batch(), rubber: batch(), steel: batch(), light: batch(), fabric: batch(),
      concrete: batch(), print: batch(), decal: batch(), sign: batch(), cable: batch(true), glow: batch(), cone: batch(), lcone: batch(), wire: batch(),
    };

    // ---------- decal / print atlas: 2048 x 1024, 8 x 8 cells of 256 x 128 ----------
    const atlas = document.createElement('canvas'); atlas.width = 2048; atlas.height = 1024;
    const ax = atlas.getContext('2d');
    const CW = 256, CH = 128;
    function cell(c, r) {
      const u0 = (c * CW + 3) / 2048, u1 = ((c + 1) * CW - 3) / 2048, v1 = 1 - (r * CH + 3) / 1024, v0 = 1 - ((r + 1) * CH - 3) / 1024;
      return [u0, v0, u1, v1];
    }
    drawAtlas(ax, mulberry(77));
    const atlasTex = new THREE.CanvasTexture(atlas);
    atlasTex.colorSpace = THREE.SRGBColorSpace; atlasTex.anisotropy = 4;
    const decalMat = new THREE.MeshStandardMaterial({ map: atlasTex, transparent: true, depthWrite: false, roughness: 0.85, metalness: 0, vertexColors: true,
      polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    decalMat.userData.noFX = true;
    const printMat = new THREE.MeshStandardMaterial({ map: atlasTex, roughness: 0.6, metalness: 0, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    // Bangla number plates need the font: redraw that row once it is ready
    if (VG.Signs && VG.Signs.ready) VG.Signs.ready.then(() => { drawPlates(ax); atlasTex.needsUpdate = true; });

    // quad: centre c, normal n, tangent u (unit), half sizes, atlas cell uv rect
    const _qa = new THREE.Vector3(), _qb = new THREE.Vector3();
    function quad(b, cx, cy, cz, nx, ny, nz, ux, uy, uz, hw, hh, uv, col, M) {
      const n = new THREE.Vector3(nx, ny, nz).normalize(), u = new THREE.Vector3(ux, uy, uz).normalize();
      const v = new THREE.Vector3().crossVectors(n, u).normalize();
      const pts = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
      const r = col ? col[0] : 1, g = col ? col[1] : 1, bl = col ? col[2] : 1;
      const nn = n.clone(); if (M) nn.transformDirection(M);
      for (const [s, t] of pts) {
        _qa.set(cx + u.x * hw * s + v.x * hh * t, cy + u.y * hw * s + v.y * hh * t, cz + u.z * hw * s + v.z * hh * t);
        if (M) _qa.applyMatrix4(M);
        b.pos.push(_qa.x, _qa.y, _qa.z); b.nor.push(nn.x, nn.y, nn.z);
        b.uv.push(s < 0 ? uv[0] : uv[2], t < 0 ? uv[1] : uv[3]);
        b.col.push(r, g, bl);
        if (b.ext) b.ext.push(0, 0);
      }
    }
    // wall-facing helper: face with outward normal along +x/-x/+z/-z; (a = coordinate along the wall)
    function wallQuad(b, face, w, a, y, hw, hh, uv, col, off) {
      off = off == null ? 0.012 : off;
      if (face === '+x') quad(b, w + off, y, a, 1, 0, 0, 0, 0, -1, hw, hh, uv, col);
      else if (face === '-x') quad(b, w - off, y, a, -1, 0, 0, 0, 0, 1, hw, hh, uv, col);
      else if (face === '+z') quad(b, a, y, w + off, 0, 0, 1, 1, 0, 0, hw, hh, uv, col);
      else quad(b, a, y, w - off, 0, 0, -1, -1, 0, 0, hw, hh, uv, col);
    }
    function groundQuad(b, x, z, ang, hw, hh, uv, k, col) {
      quad(b, x, 0.018 + (k || 0) * 0.0004, z, 0, 1, 0, Math.cos(ang), 0, Math.sin(ang), hw, hh, uv, col);
    }

    // ======================================================================================================
    // vehicles
    // ======================================================================================================
    function vehMatrix(v) {
      const th = v.ax === 'x' ? (v.dir > 0 ? 0 : Math.PI) : (v.dir > 0 ? -Math.PI / 2 : Math.PI / 2);
      return mtx(null, v.x, 0, v.z, 0, th, 0);
    }
    // extruded side profile: outline points (x forward, y up), wheel arches cut into the bottom edge
    function profile(top, L, wheels, ar, bottom, W) {
      const s = new THREE.Shape();
      s.moveTo(top[0][0], top[0][1]);
      for (let i = 1; i < top.length; i++) s.lineTo(top[i][0], top[i][1]);
      const wl = (wheels || []).slice().sort((a, b) => b - a);
      for (const wx of wl) { s.lineTo(wx + ar, bottom); s.absarc(wx, bottom, ar, 0, Math.PI, false); }
      s.lineTo(top[0][0], bottom);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 2, curveSegments: 7 });
      g.translate(0, 0, -W / 2);
      return g;
    }
    const geoCache = {};
    function cached(key, fn) { return geoCache[key] || (geoCache[key] = fn()); }
    const TYRE = new THREE.CylinderGeometry(1, 1, 1, 16); TYRE.rotateX(Math.PI / 2);
    function wheel(M, x, y, z, r, w, hub) {
      addGeo(B.rubber, TYRE, mtx(M, x, y, z, 0, 0, 0, r, r, w), C(0x161616));
      addGeo(B.steel, TYRE, mtx(M, x, y, z + (z > 0 ? 0.012 : -0.012), 0, 0, 0, r * 0.58, r * 0.58, w), hub || C(0x9a9a98));
    }
    function plateQuad(M, x, y, idx, front) {
      const uv = cell(idx % 8, 6);
      quad(B.print, x, y, 0, front ? 1 : -1, 0, 0, 0, 0, front ? -1 : 1, 0.26, 0.11, uv, null, M);
    }
    function lights(M, L, W, yh, front, rear) {
      const hl = L / 2;
      for (const s of [-1, 1]) {
        if (front) box(B.light, M, hl - 0.06, yh, s * (W / 2 - 0.32), hl + 0.015, yh + 0.11, s * (W / 2 - 0.08), C(0xe9eef0));
        if (rear) box(B.light, M, -hl - 0.015, yh + 0.02, s * (W / 2 - 0.3), -hl + 0.06, yh + 0.14, s * (W / 2 - 0.06), C(0xb01010));
      }
    }

    function sedan(v) {
      const M = vehMatrix(v), T = VT.sedan, W = T.W, L = T.L, col = C(v.col);
      const body = cached('sedanBody', () => profile([[-2.2, 0.32], [-2.24, 0.62], [-2.14, 0.9], [-1.45, 0.95], [0.95, 0.95], [1.95, 0.86], [2.2, 0.72], [2.24, 0.5], [2.2, 0.32]], L, [1.35, -1.35], 0.37, 0.32, W - 0.07));
      addGeo(B.paint, body, M, col);
      const gh = cached('sedanGlass', () => profile([[-1.42, 0.95], [-0.98, 1.36], [0.22, 1.4], [0.92, 0.95]], 0, [], 0, 0.95, W - 0.2));
      addGeo(B.glass, gh, M);
      const roof = cached('sedanRoof', () => profile([[-1.02, 1.33], [-0.92, 1.41], [0.22, 1.44], [0.32, 1.37]], 0, [], 0, 1.33, W - 0.16));
      addGeo(B.paint, roof, M, col);
      box(B.paint, M, -0.42, 0.95, -(W - 0.17) / 2, -0.32, 1.4, (W - 0.17) / 2, col); // B pillar
      box(B.rubber, M, L / 2 - 0.05, 0.3, -W / 2 + 0.05, L / 2 + 0.08, 0.48, W / 2 - 0.05, C(0x202020)); // bumpers
      box(B.rubber, M, -L / 2 - 0.08, 0.3, -W / 2 + 0.05, -L / 2 + 0.05, 0.48, W / 2 - 0.05, C(0x202020));
      box(B.steel, M, L / 2 - 0.02, 0.52, -0.35, L / 2 + 0.03, 0.68, 0.35, C(0x2a2a2a));            // grille
      lights(M, L, W, 0.66, true, true);
      for (const s of [-1, 1]) box(B.rubber, M, 0.75, 0.98, s * (W / 2 + 0.02), 0.9, 1.08, s * (W / 2 + 0.14), C(0x151515)); // mirrors
      for (const wx of [1.35, -1.35]) for (const s of [-1, 1]) wheel(M, wx, 0.31, s * (W / 2 - 0.13), 0.31, 0.2);
      plateQuad(M, L / 2 + 0.09, 0.39, v.plate * 2, true); plateQuad(M, -L / 2 - 0.09, 0.39, v.plate * 2 + 1, false);
    }
    function micro(v) {
      const M = vehMatrix(v), T = VT.micro, W = T.W, L = T.L, col = C(v.col);
      const body = cached('microBody', () => profile([[-2.35, 0.32], [-2.37, 1.8], [-2.24, 1.88], [1.25, 1.88], [1.85, 1.2], [2.3, 0.98], [2.38, 0.6], [2.35, 0.32]], L, [1.5, -1.45], 0.36, 0.32, W - 0.07));
      addGeo(B.paint, body, M, col);
      const band = cached('microGlass', () => profile([[-2.24, 1.18], [-2.24, 1.72], [1.22, 1.72], [1.74, 1.2]], 0, [], 0, 1.18, W - 0.03));
      addGeo(B.glass, band, M);
      for (const x of [-1.2, 0.05]) box(B.paint, M, x - 0.05, 1.18, -(W - 0.02) / 2, x + 0.05, 1.73, (W - 0.02) / 2, col); // pillars
      box(B.paint, M, -2.3, 0.86, -W / 2 - 0.006, 2.2, 0.96, W / 2 + 0.006, C(0x1f5aa8)); // side stripe
      box(B.rubber, M, L / 2 - 0.04, 0.3, -W / 2 + 0.05, L / 2 + 0.09, 0.5, W / 2 - 0.05, C(0x202020));
      box(B.rubber, M, -L / 2 - 0.09, 0.3, -W / 2 + 0.05, -L / 2 + 0.04, 0.5, W / 2 - 0.05, C(0x202020));
      lights(M, L, W, 0.78, true, true);
      box(B.steel, M, -1.6, 1.9, -0.6, 1.0, 1.95, 0.6, C(0x3a3a3a)); // roof rack
      for (const wx of [1.5, -1.45]) for (const s of [-1, 1]) wheel(M, wx, 0.3, s * (W / 2 - 0.13), 0.3, 0.19);
      plateQuad(M, L / 2 + 0.1, 0.42, v.plate * 2, true); plateQuad(M, -L / 2 - 0.1, 0.42, v.plate * 2 + 1, false);
    }
    function pickup(v) {
      const M = vehMatrix(v), T = VT.pickup, W = T.W, L = T.L, col = C(v.col);
      const body = cached('pickBody', () => profile([[-2.45, 0.34], [-2.45, 0.95], [0.4, 0.95], [0.45, 1.58], [1.15, 1.6], [1.55, 1.05], [2.4, 0.92], [2.47, 0.55], [2.45, 0.34]], L, [1.55, -1.45], 0.37, 0.34, W - 0.07));
      addGeo(B.paint, body, M, col);
      const cab = cached('pickGlass', () => profile([[0.5, 1.08], [0.52, 1.5], [1.08, 1.52], [1.44, 1.08]], 0, [], 0, 1.08, W - 0.04));
      addGeo(B.glass, cab, M);
      box(B.rubber, M, -2.32, 0.9, -W / 2 + 0.1, 0.32, 0.952, W / 2 - 0.1, C(0x1b1b1b)); // bed liner
      box(B.steel, M, 0.32, 0.95, -W / 2 + 0.06, 0.38, 1.5, W / 2 - 0.06, C(0x333333));    // headache rack
      box(B.rubber, M, L / 2 - 0.04, 0.3, -W / 2 + 0.05, L / 2 + 0.09, 0.5, W / 2 - 0.05, C(0x8a8a88));
      lights(M, L, W, 0.72, true, true);
      for (const wx of [1.55, -1.45]) for (const s of [-1, 1]) wheel(M, wx, 0.32, s * (W / 2 - 0.13), 0.32, 0.21);
      plateQuad(M, L / 2 + 0.1, 0.42, v.plate * 2, true); plateQuad(M, -L / 2 - 0.08, 0.42, v.plate * 2 + 1, false);
      // load in the bed: sacks and a drum
      for (let i = 0; i < 4; i++) addGeo(B.fabric, USPH, mtx(M, -1.9 + i * 0.5, 1.1, (i % 2 ? 0.3 : -0.3), 0, i, 0, 0.32, 0.17, 0.24), C(0xc8b88c));
      addGeo(B.paint, UCYL, mtx(M, -0.3, 1.38, 0.35, 0, 0, 0, 0.28, 0.85, 0.28), C(0x1d4f8a));
    }
    function cng(v) {
      const M = vehMatrix(v), green = C(0x1e7a3a), dark = C(0x123d20);
      box(B.paint, M, -1.15, 0.26, -0.66, 0.85, 0.72, 0.66, green);              // tub
      box(B.paint, M, 0.85, 0.26, -0.48, 1.25, 1.0, 0.48, green);                // nose
      box(B.paint, M, 1.15, 0.35, -0.12, 1.33, 0.75, 0.12, green);               // front fork cover
      box(B.rubber, M, -1.2, 0.3, -0.67, -1.1, 1.15, 0.67, C(0x161616));         // rear panel
      box(B.light, M, -1.215, 0.55, -0.6, -1.19, 0.68, -0.45, C(0xb01010)); box(B.light, M, -1.215, 0.55, 0.45, -1.19, 0.68, 0.6, C(0xb01010));
      addGeo(B.light, USPH, mtx(M, 1.26, 0.9, 0, 0, 0, 0, 0.09, 0.09, 0.05), C(0xe9eef0));
      // canopy roof (half cylinder along x)
      const roof = cached('cngRoof', () => { const g = new THREE.CylinderGeometry(0.68, 0.68, 2.45, 14, 1, true, 0, Math.PI); g.rotateZ(Math.PI / 2); return g; });
      addGeo(B.paint, roof, mtx(M, -0.02, 1.18, 0, 0, 0, 0, 1, 0.62, 1), green);
      // windscreen + cage
      addGeo(B.glass, UBOX, mtx(M, 1.03, 1.18, 0, 0, 0, -0.35, 0.03, 0.42, 1.0));
      for (const s of [-1, 1]) {
        for (let x = -1.05; x <= 0.75; x += 0.16) rod(B.steel, M, x, 0.72, s * 0.665, x, 1.2, s * 0.665, 0.012, dark);
        rod(B.steel, M, -1.1, 0.96, s * 0.665, 0.85, 0.96, s * 0.665, 0.014, dark);
        rod(B.steel, M, 0.95, 0.95, s * 0.5, 1.05, 1.42, s * 0.62, 0.02, dark);
      }
      box(B.rubber, M, -1.05, 0.72, -0.6, -0.45, 0.85, 0.6, C(0x1a1a1a)); box(B.rubber, M, -1.1, 0.85, -0.6, -0.98, 1.2, 0.6, C(0x1a1a1a)); // rear bench
      box(B.rubber, M, 0.25, 0.72, -0.25, 0.7, 0.82, 0.25, C(0x1a1a1a));       // driver seat
      wheel(M, 1.05, 0.22, 0, 0.22, 0.13); wheel(M, -0.75, 0.22, -0.6, 0.22, 0.14); wheel(M, -0.75, 0.22, 0.6, 0.22, 0.14);
      addGeo(B.rubber, TYRE, mtx(M, -1.27, 0.75, 0, 0, Math.PI / 2, 0, 0.21, 0.21, 0.12), C(0x161616)); // spare wheel
      quad(B.print, -1.215, 0.98, 0, -1, 0, 0, 0, 0, 1, 0.24, 0.1, cell((v.x > 0 ? 7 : 6) | 0, 6), null, M); // plate
    }
    const ART = [C(0xc4161c), C(0x1747a6), C(0x0f7a3c), C(0xe0a20a)];
    function rick(v) {
      const M = vehMatrix(v), frame = C(0x1a3d6e), acc = ART[v.art % 4];
      wheel(M, 0.98, 0.33, 0, 0.33, 0.05, C(0xbfbfbf));
      for (const s of [-1, 1]) wheel(M, -0.55, 0.33, s * 0.54, 0.33, 0.05, C(0xbfbfbf));
      rod(B.steel, M, -0.55, 0.33, -0.56, -0.55, 0.33, 0.56, 0.02, frame);                 // rear axle
      rod(B.steel, M, 0.98, 0.33, 0, 0.82, 1.0, 0, 0.022, frame);                           // fork
      rod(B.steel, M, 0.82, 1.0, 0, 0.3, 0.85, 0, 0.022, frame);                            // top tube
      rod(B.steel, M, 0.98, 0.33, 0, -0.2, 0.42, 0, 0.025, frame);                          // down tube
      rod(B.steel, M, 0.82, 1.0, -0.28, 0.82, 1.02, 0.28, 0.014, C(0x999999));              // handlebar
      addGeo(B.rubber, USPH, mtx(M, 0.32, 0.95, 0, 0, 0, 0, 0.14, 0.05, 0.09), C(0x111111)); // saddle
      // passenger box + seat + painted back panel
      box(B.paint, M, -0.95, 0.42, -0.56, -0.15, 0.72, 0.56, acc);
      box(B.fabric, M, -0.9, 0.72, -0.55, -0.25, 0.86, 0.55, C(0x9b1d4a));
      box(B.fabric, M, -0.98, 0.86, -0.55, -0.88, 1.35, 0.55, C(0x9b1d4a));
      quad(B.print, -1.0, 0.95, 0, -1, 0, 0, 0, 0, 1, 0.55, 0.28, cell(v.art % 4, 7), null, M);   // painted art at the back
      // folding hood (quarter cylinder, axis across)
      const hood = cached('rickHood', () => { const g = new THREE.CylinderGeometry(0.6, 0.6, 1.12, 12, 1, true, Math.PI, Math.PI / 2); g.rotateX(Math.PI / 2); return g; });
      addGeo(B.fabric, hood, mtx(M, -0.35, 1.05, 0, 0, 0, 0, 1, 1.25, 1), C(0x151515));
      for (const s of [-1, 1]) box(B.fabric, M, -0.98, 1.0, s * 0.56 - 0.01, -0.3, 1.08, s * 0.56 + 0.01, acc); // trim band
      for (let i = 0; i < 5; i++) rod(B.steel, M, -0.35 - 0.12 * i, 1.05 + Math.cos(i * 0.36) * 0.72, -0.58, -0.35 - 0.12 * i, 1.05 + Math.cos(i * 0.36) * 0.72, 0.58, 0.008, C(0xd0b040));
    }
    for (const v of VEHICLES) {
      if (v.t === 'sedan') sedan(v); else if (v.t === 'micro') micro(v); else if (v.t === 'pickup') pickup(v);
      else if (v.t === 'cng') cng(v); else if (v.t === 'rick') rick(v);
    }
    // covered car: model (async), a plain tarp box until it arrives on low settings
    const cov = VEHICLES.find(v => v.t === 'covered');

    // manhole covers (procedural) and the covered car's tyres under the tarp
    for (const [x, z] of [[30.5, -8], [-6, 28], [10, -30.5]]) {
      addGeo(B.steel, UCYL, mtx(null, x, 0.012, z, 0, 0, 0, 0.36, 0.024, 0.36), C(0x2a2a2a));
      for (let k = -3; k <= 3; k++) box(B.steel, null, x - 0.3, 0.024, z + k * 0.08 - 0.015, x + 0.3, 0.03, z + k * 0.08 + 0.015, C(0x3a3a38));
    }
    if (VEHICLES.some(v => v.t === 'covered')) {
      const v = VEHICLES.find(v => v.t === 'covered'), M = vehMatrix(v);
      for (const wx of [1.29, -1.29]) for (const s of [-1, 1]) wheel(M, wx, 0.3, s * 0.72, 0.3, 0.17);
    }
    // the existing truck (box 29.8-32.2 x 27-33, cab to 34.6): painted Bangladeshi body, wheels, windscreen
    {
      const tc = C(0xd9a21b);
      box(B.paint, null, 29.78, 0.95, 26.98, 32.22, 1.25, 33.02, C(0x8a1c1c));
      box(B.paint, null, 29.88, 0.9, 33.0, 32.12, 2.25, 34.62, tc);
      addGeo(B.glass, UBOX, mtx(null, 31.0, 1.75, 34.63, 0, 0, 0, 1.9, 0.6, 0.02));
      quad(B.print, 31.0, 1.9, 26.97, 0, 0, -1, -1, 0, 0, 1.1, 0.55, cell(3, 7));
      box(B.rubber, null, 29.85, 0.3, 34.58, 32.15, 0.55, 34.75, C(0x202020));
      for (const z of [28.2, 29.3, 33.9]) for (const x of [29.75, 32.25]) wheel(mtx(null, x, 0, z, 0, Math.PI / 2, 0), 0, 0.5, 0, 0.5, 0.3);
      quad(B.print, 31.0, 0.6, 34.76, 0, 0, 1, 1, 0, 0, 0.26, 0.11, cell(5, 6));
    }

    // ======================================================================================================
    // containers: doors with lock bars and hinges, line names, codes, rust streaks
    // ======================================================================================================
    const conts = (VG.Map && VG.Map.containers) || [];
    conts.forEach((c, i) => {
      const r = mulberry(1000 + i);
      const h = 2.6, y0 = c.y0, hl = c.len / 2, hw = 1.22;
      // door end: +1 or -1 along the long axis
      const de = r() < 0.5 ? 1 : -1;
      const bars = C(0x8a8d8f);
      const L = (along, across) => c.alongX ? [c.cx + along, c.cz + across] : [c.cx + across, c.cz + along];
      for (const t of [-0.78, -0.33, 0.33, 0.78]) {
        const [x, z] = L(de * (hl + 0.03), t * hw);
        rod(B.steel, null, x, y0 + 0.22, z, x, y0 + h - 0.24, z, 0.022, bars);
        const [hx, hz] = L(de * (hl + 0.07), t * hw + (t > 0 ? -0.09 : 0.09));
        box(B.steel, null, hx - 0.03, y0 + 1.05, hz - 0.03, hx + 0.03, y0 + 1.3, hz + 0.03, C(0x5a5c5e)); // handles
      }
      for (const t of [-0.97, 0.97]) for (const yy of [0.45, 1.3, 2.15]) {
        const [x, z] = L(de * (hl + 0.025), t * hw);
        box(B.steel, null, x - 0.05, y0 + yy, z - 0.05, x + 0.05, y0 + yy + 0.14, z + 0.05, C(0x404244)); // hinges
      }
      { const [x, z] = L(de * (hl + 0.015), 0); box(B.steel, null, x - 0.015, y0 + 0.2, z - 0.015, x + 0.015, y0 + h - 0.22, z + 0.015, C(0x2a2a2a)); } // door split
      // door code
      {
        const [x, z] = L(de * (hl + 0.02), -0.45 * hw * de);
        const n = c.alongX ? [de, 0, 0] : [0, 0, de], u = c.alongX ? [0, 0, -de] : [de, 0, 0];
        quad(B.decal, x, y0 + 2.05, z, n[0], n[1], n[2], u[0], u[1], u[2], 0.45, 0.22, cell(i % 8, 1));
      }
      // line name on both long sides + rust streaks
      const name = (i * 3 + 1) % 8;
      for (const s of [-1, 1]) {
        const n = c.alongX ? [0, 0, s] : [s, 0, 0], u = c.alongX ? [s, 0, 0] : [0, 0, -s];
        const px = c.alongX ? c.cx : c.cx + s * (hw + 0.012), pz = c.alongX ? c.cz + s * (hw + 0.012) : c.cz;
        if (c.len >= 6) quad(B.decal, px, y0 + 1.75, pz, n[0], n[1], n[2], u[0], u[1], u[2], Math.min(2.4, hl * 0.62), 0.5, cell(name, 0));
        const ns = 2 + ((r() * 3) | 0);
        for (let k = 0; k < ns; k++) {
          const a = (r() * 2 - 1) * (hl - 0.6), sh = 0.5 + r() * 0.55;
          quad(B.decal, px + u[0] * a + n[0] * 0.004, y0 + h - 0.15 - sh, pz + u[2] * a + n[2] * 0.004, n[0], n[1], n[2], u[0], u[1], u[2], 0.25 + r() * 0.3, sh, cell((r() * 6) | 0, 2));
        }
      }
    });

    // ======================================================================================================
    // building block: shopfronts, signboards, windows, AC units, pipes, roof tanks
    // ======================================================================================================
    const shops = []; // {face, w (wall coord), z}
    for (const z of [-23.9, -20.1, -16.3, -12.5, -8.7, -4.9, 4.9, 8.7, 12.5, 16.3, 20.1, 23.9]) shops.push({ face: '+x', w: 24, z });
    for (const z of [-23.9, -20.1, -8.0, -4.6, 5.0, 9.0, 13.0, 17.2, 24.0]) shops.push({ face: '-x', w: 20, z });
    const shutterMats = [[], []], halfMats = [];
    const signList = [];
    shops.forEach((s, i) => {
      const sx = s.face === '+x' ? 1 : -1, ry = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      const half = i % 5 === 2;
      const m = new THREE.Matrix4().compose(new THREE.Vector3(s.w + sx * 0.15, half ? 1.3 : 0, s.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(2.85, half ? 0.46 : 1, 1));
      (half ? halfMats : shutterMats[i % 3 === 0 ? 1 : 0]).push(m);
      // shutter box + side pillars
      box(B.steel, null, s.w + (sx > 0 ? 0 : -0.34), 2.4, s.z - 1.62, s.w + (sx > 0 ? 0.34 : 0), 2.56, s.z + 1.62, C(0x6c6f70));
      if (half) wallQuad(B.print, s.face, s.w, s.z, 0.65, 1.52, 0.65, cell(4 + (i % 4), 7), null, 0.02);
      // signboard
      signList.push({ face: s.face, w: s.w, z: s.z, y: 2.98, hw: 1.75, hh: 0.42, seed: 31 + i * 7 });
      box(B.steel, null, s.w + (sx > 0 ? 0 : -0.1), 2.52, s.z - 1.8, s.w + (sx > 0 ? 0.1 : 0), 3.44, s.z + 1.8, C(0x2b2b2b));
    });
    // windows on the upper floor (over the old ledges) with grilles, ACs and upper signs in between
    const acMats = [], acMatsR = [], secMats = [];
    for (const face of ['+x', '-x']) {
      const w = face === '+x' ? 24 : 20, sx = face === '+x' ? 1 : -1;
      [-24, -16, -8, 4, 12, 20].forEach((z0, k) => {
        if (face === '-x' && z0 === -16) return; // billboard
        const zc = z0 + 1.5;
        wallQuad(B.glass, face, w, zc, 4.55, 1.2, 0.72, [0, 0, 1, 1], null, 0.02);
        box(B.steel, null, w + (sx > 0 ? 0 : -0.06), 3.75, z0 + 0.2, w + (sx > 0 ? 0.06 : 0), 5.35, z0 + 0.3, C(0xd8d6cc));
        box(B.steel, null, w + (sx > 0 ? 0 : -0.06), 3.75, z0 + 2.7, w + (sx > 0 ? 0.06 : 0), 5.35, z0 + 2.8, C(0xd8d6cc));
        box(B.steel, null, w + (sx > 0 ? 0 : -0.06), 5.27, z0 + 0.2, w + (sx > 0 ? 0.06 : 0), 5.37, z0 + 2.8, C(0xd8d6cc));
        for (let zz = z0 + 0.38; zz < z0 + 2.7; zz += 0.16) rod(B.steel, null, w + sx * 0.09, 3.8, zz, w + sx * 0.09, 5.3, zz, 0.011, C(0x2f4f3f));
        for (const yy of [4.3, 4.85]) rod(B.steel, null, w + sx * 0.09, yy, z0 + 0.3, w + sx * 0.09, yy, z0 + 2.7, 0.011, C(0x2f4f3f));
        // AC unit or upper sign in the gap after the window
        const zg = z0 + 4.1;
        if (zg > (z0 < 0 ? -2.6 : 25.3)) return;
        const m = new THREE.Matrix4().compose(new THREE.Vector3(w + sx * 0.22, 4.25, zg), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, sx > 0 ? Math.PI / 2 : -Math.PI / 2, 0)), new THREE.Vector3(1, 1, 1));
        if ((k + (face === '+x' ? 0 : 1)) % 2 === 0) { (k % 3 ? acMats : acMatsR).push(m); box(B.steel, null, w + (sx > 0 ? 0 : -0.45), 3.9, zg - 0.4, w + (sx > 0 ? 0.45 : 0), 3.95, zg + 0.4, C(0x3a3a3a)); }
        else signList.push({ face, w, z: zg, y: 4.6, hw: 0.95, hh: 0.55, seed: 501 + k * 13 + (face === '+x' ? 0 : 7) });
      });
      // security lights and downpipes
      for (const z of [-25.4, -14.5, -3.2, 3.2, 14.5, 25.4]) {
        if (face === '+x' || Math.abs(z) > 10) secMats.push(new THREE.Matrix4().compose(new THREE.Vector3(w, 6.35, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, sx > 0 ? Math.PI / 2 : -Math.PI / 2, 0)), new THREE.Vector3(1, 1, 1)));
      }
      for (const z of [-25.7, -2.3, 2.3, 25.7]) {
        rod(B.steel, null, w + sx * 0.09, 0.05, z, w + sx * 0.09, 7.0, z, 0.055, C(0x7d7a72), UCYL);
        for (const yy of [1.5, 3.5, 5.5]) box(B.steel, null, w + (sx > 0 ? 0 : -0.12), yy, z - 0.07, w + (sx > 0 ? 0.12 : 0), yy + 0.04, z + 0.07, C(0x444444));
      }
    }
    // roof: parapet clutter, black water tanks, satellite dish
    for (const [x, z] of [[21.2, -21], [22.8, -21.5], [21.6, 12], [22.9, 18.5]]) {
      addGeo(B.rubber, UCYL, mtx(null, x, 7.62, z, 0, 0, 0, 0.55, 1.15, 0.55), C(0x111214));
      for (const yy of [7.3, 7.6, 7.9]) addGeo(B.rubber, UCYL, mtx(null, x, yy, z, 0, 0, 0, 0.565, 0.04, 0.565), C(0x0b0b0c));
      box(B.steel, null, x - 0.6, 7.0, z - 0.6, x + 0.6, 7.06, z + 0.6, C(0x5a5a5a));
    }
    // signboards: one atlas, one draw call
    const signCanvas = document.createElement('canvas');
    const SCOLS = 4, SROWS = Math.ceil(signList.length / SCOLS);
    signCanvas.width = 2048; signCanvas.height = 256 * Math.max(1, Math.min(8, SROWS));
    const signTex = new THREE.CanvasTexture(signCanvas); signTex.colorSpace = THREE.SRGBColorSpace; signTex.anisotropy = 4;
    const signMat = new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: 0xffffff, emissiveIntensity: 0.08, roughness: 0.5, metalness: 0 });
    signMat.userData.noFX = true;
    const sctx = signCanvas.getContext('2d');
    sctx.fillStyle = '#d8d0c0'; sctx.fillRect(0, 0, signCanvas.width, signCanvas.height);
    const rows = signCanvas.height / 256;
    const signDraw = [];
    signList.slice(0, SCOLS * rows).forEach((s, i) => {
      const c = i % SCOLS, r = (i / SCOLS) | 0;
      const uv = [(c * 512 + 2) / 2048, 1 - ((r + 1) * 256 - 2) / signCanvas.height, ((c + 1) * 512 - 2) / 2048, 1 - (r * 256 + 2) / signCanvas.height];
      wallQuad(B.sign, s.face, s.w, s.z, s.y, s.hw, s.hh, uv, null, s.hh > 0.5 ? 0.06 : 0.115);
      if (s.hh > 0.5) box(B.steel, null, s.w + (s.face === '+x' ? 0 : -0.05), s.y - s.hh - 0.04, s.z - s.hw - 0.04, s.w + (s.face === '+x' ? 0.05 : 0), s.y + s.hh + 0.04, s.z + s.hw + 0.04, C(0x2b2b2b));
      signDraw.push([s, c, r]);
    });
    function paintSigns() {
      if (!VG.Signs || !VG.Signs.texture) return;
      for (const [s, c, r] of signDraw) {
        const o = VG.Signs.random(s.seed);
        const asp = s.hw / s.hh; // keep the board's proportions
        const style = s.hh > 0.5 ? 'painted' : (s.seed % 3 === 0 ? 'lit' : (s.seed % 5 === 0 ? 'faded' : 'flex'));
        const t = VG.Signs.texture(Object.assign(o, { style, w: 1024, h: Math.round(1024 / asp) }));
        try { sctx.drawImage(t.image, c * 512, r * 256, 512, 256); } catch (e) { /* */ }
        t.dispose();
      }
      signTex.needsUpdate = true;
    }
    if (VG.Signs && VG.Signs.ready) VG.Signs.ready.then(paintSigns); else paintSigns();

    // ======================================================================================================
    // power poles and cables
    // ======================================================================================================
    const poleGeo = cached('pole', () => { const g = new THREE.CylinderGeometry(0.11, 0.17, POLE_H, 4); g.rotateY(Math.PI / 4); g.translate(0, POLE_H / 2, 0); return g; });
    const lamps = [];
    const attach = []; // per line, per pole: list of attachment points
    const xfo = []; // transformers
    POLE_LINES.forEach((line, li) => {
      attach[li] = [];
      line.forEach(([x, z], pi) => {
        const prev = line[Math.max(0, pi - 1)], next = line[Math.min(line.length - 1, pi + 1)];
        let dx = next[0] - prev[0], dz = next[1] - prev[1]; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
        const px = -dz, pz = dx; // crossarm direction
        addGeo(B.concrete, poleGeo, mtx(null, x, 0, z));
        rod(B.steel, null, x - px * 0.85, 7.9, z - pz * 0.85, x + px * 0.85, 7.9, z + pz * 0.85, 0.05, C(0x4a4c4c));
        rod(B.steel, null, x - px * 0.55, 6.6, z - pz * 0.55, x + px * 0.55, 6.6, z + pz * 0.55, 0.04, C(0x4a4c4c));
        const pts = [];
        for (const t of [-0.75, -0.25, 0.25, 0.75]) {
          addGeo(B.light, UCYL, mtx(null, x + px * t, 8.0, z + pz * t, 0, 0, 0, 0.045, 0.16, 0.045), C(0xd9d4c4));
          pts.push([x + px * t, 8.05, z + pz * t, 0.016]);
        }
        for (const t of [-0.45, 0, 0.45]) pts.push([x + px * t, 6.62, z + pz * t, 0.028]);
        pts.push([x + px * 0.18, 5.6, z + pz * 0.18, 0.045], [x - px * 0.18, 5.4, z - pz * 0.18, 0.02]);
        attach[li].push(pts);
        // cable coils and junk strapped to the pole
        const tor = cached('coil', () => new THREE.TorusGeometry(0.32, 0.03, 4, 14));
        if ((li + pi) % 2 === 0) addGeo(B.rubber, tor, mtx(null, x + px * 0.2, 5.0, z + pz * 0.2, 0.3, Math.atan2(px, pz), 0.4), C(0x101010));
        if ((li * 3 + pi) % 3 === 0) xfo.push([x - dx * 0.35, z - dz * 0.35, Math.atan2(dx, dz)]);
        // street light arm with a bulb
        if (pi % 2 === 1 || li === 0) {
          const ox = li === 0 ? 1 : -px, oz = li === 0 ? 0 : -pz; // alley lights lean over the alley
          rod(B.steel, null, x, 6.9, z, x + ox * 1.4, 7.25, z + oz * 1.4, 0.035, C(0x4a4c4c));
          box(B.steel, null, x + ox * 1.4 - 0.25, 7.18, z + oz * 1.4 - 0.12, x + ox * 1.4 + 0.25, 7.3, z + oz * 1.4 + 0.12, C(0x3a3c3c));
          box(B.glow, null, x + ox * 1.4 - 0.2, 7.15, z + oz * 1.4 - 0.08, x + ox * 1.4 + 0.2, 7.18, z + oz * 1.4 + 0.08);
          lamps.push([x + ox * 1.4, 7.15, z + oz * 1.4]);
        }
        // pasted posters / small boards on the pole
        if ((li + pi) % 3 !== 1) {
          const n = [Math.sign(-dx) || 1, 0], fx = Math.abs(px) > 0.5 ? 0 : 1;
          if (fx) quad(B.print, x, 2.6, z + 0.16 * (n[0]), 0, 0, n[0], n[0], 0, 0, 0.14, 0.34, cell(4 + ((li + pi) % 4), 5), null);
          else quad(B.print, x + 0.16, 2.6, z, 1, 0, 0, 0, 0, -1, 0.14, 0.34, cell(4 + ((li + pi) % 4), 5), null);
        }
      });
    });

    // catenary tube (4 sides) with sway weights in aSway (x: weight 0..1, y: phase)
    const cblCol = C(0x101010);
    function cable(a, b, r, sag, phase, segs) {
      const span = Math.hypot(b[0] - a[0], b[2] - a[2]);
      const N = segs || Math.max(7, Math.min(20, Math.round(span / 1.6)));
      const pts = [];
      for (let i = 0; i <= N; i++) {
        const t = i / N;
        pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t, 4 * t * (1 - t)]);
      }
      tube(B.cable, pts, r, phase);
    }
    const RAD = 3;
    function tube(b, pts, r, phase) {
      const n = pts.length;
      const ring = [];
      for (let i = 0; i < n; i++) {
        const p = pts[i], q = pts[Math.min(n - 1, i + 1)], o = pts[Math.max(0, i - 1)];
        const tx = q[0] - o[0], ty = q[1] - o[1], tz = q[2] - o[2]; const tl = Math.hypot(tx, ty, tz) || 1;
        const T = new THREE.Vector3(tx / tl, ty / tl, tz / tl);
        const N1 = new THREE.Vector3().crossVectors(T, Math.abs(T.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize();
        const N2 = new THREE.Vector3().crossVectors(T, N1).normalize();
        const rr = [];
        for (let k = 0; k < RAD; k++) {
          const an = k / RAD * Math.PI * 2, cs = Math.cos(an), sn = Math.sin(an);
          const nx = N1.x * cs + N2.x * sn, ny = N1.y * cs + N2.y * sn, nz = N1.z * cs + N2.z * sn;
          rr.push([p[0] + nx * r, p[1] + ny * r, p[2] + nz * r, nx, ny, nz, p[3] || 0]);
        }
        ring.push(rr);
      }
      const push = (v) => { b.pos.push(v[0], v[1], v[2]); b.nor.push(v[3], v[4], v[5]); b.uv.push(0, 0); b.col.push(cblCol[0], cblCol[1], cblCol[2]); if (b.ext) b.ext.push(v[6], phase || 0); };
      for (let i = 0; i < n - 1; i++) for (let k = 0; k < RAD; k++) {
        const a0 = ring[i][k], a1 = ring[i][(k + 1) % RAD], b0 = ring[i + 1][k], b1 = ring[i + 1][(k + 1) % RAD];
        push(a0); push(b0); push(b1); push(a0); push(b1); push(a1);
      }
    }
    const crng = mulberry(4242);
    // spans along each pole line
    attach.forEach((line, li) => {
      for (let pi = 0; pi < line.length - 1; pi++) {
        const A = line[pi], Bp = line[pi + 1];
        const nW = mid ? A.length : 5;
        for (let k = 0; k < nW; k++) {
          const a = A[k], b = Bp[(k + (k > 5 && crng() < 0.4 ? 1 : 0)) % Bp.length];
          const span = Math.hypot(b[0] - a[0], b[2] - a[2]);
          cable(a, b, a[3], 0.25 + span * (0.03 + crng() * 0.025), crng() * 6);
        }
      }
    });
    // line ends joined across corners and over the courtyard / alley
    const P0 = (li, pi, k) => attach[li][pi][k];
    const cross = [
      [P0(2, 3, 4), P0(0, 0, 4)], [P0(2, 3, 5), P0(0, 0, 5)], [P0(2, 3, 7), P0(0, 0, 7)],
      [P0(2, 0, 4), P0(1, 0, 4)], [P0(2, 0, 6), P0(1, 0, 6)],
      [P0(3, 3, 4), P0(0, 3, 4)], [P0(3, 3, 7), P0(0, 3, 7)],
      [P0(3, 0, 5), P0(1, 3, 5)], [P0(3, 0, 7), P0(1, 3, 7)],
      [P0(1, 1, 6), [20.0, 7.15, 6.0, 0.02]], [P0(1, 1, 7), [20.0, 7.05, 6.4, 0.03]],
      [P0(1, 2, 6), [20.0, 7.15, -20.0, 0.02]], [P0(1, 2, 4), [20.0, 7.1, -20.5, 0.016]],
    ];
    for (const [a, b] of cross) { const span = Math.hypot(b[0] - a[0], b[2] - a[2]); cable(a, b, a[3], 0.4 + span * 0.04, crng() * 6); }
    // alley: drops to the shops and wires across to the east wall
    attach[0].forEach((pts, pi) => {
      const z = POLE_LINES[0][pi][1];
      for (let k = 0; k < (mid ? 4 : 2); k++) {
        const a = pts[4 + (k % 3)], zt = z + (k - 1.5) * 1.9;
        if (Math.abs(zt) < 2.2 || Math.abs(zt) > 25.8) continue;
        cable(a, [24.03, 5.8 - k * 0.25, zt, 0.015], 0.015, 0.2 + crng() * 0.25, crng() * 6, 8);
      }
      for (let k = 0; k < (mid ? 3 : 1); k++) {
        const a = pts[k * 2];
        cable(a, [44.0, 5.75 - k * 0.15, a[2] + (k - 1) * 2.5, 0.015], a[3], 1.0 + crng() * 0.6, crng() * 6);
      }
    });
    // bundles hooked along the alley facade
    for (let k = 0; k < 3; k++) for (const [z0, z1] of [[-25.8, -2.4], [2.4, 25.8]]) {
      let z = z0;
      while (z < z1 - 0.5) { const z2 = Math.min(z1, z + 3.8); cable([24.05 + k * 0.03, 6.05 - k * 0.07, z, 0.014], [24.05 + k * 0.03, 6.05 - k * 0.07, z2, 0.014], 0.014 + k * 0.004, 0.12 + 0.06 * k, k, 6); z = z2; }
    }
    // transformers on some poles (procedural tank + bushings)
    for (const [x, z, a] of xfo) {
      addGeo(B.steel, UCYL, mtx(null, x + Math.sin(a) * -0.05, 5.9, z, 0, 0, 0, 0.32, 0.85, 0.32), C(0x6e7470));
      for (const t of [-0.15, 0, 0.15]) addGeo(B.light, UCYL, mtx(null, x + t, 6.45, z, 0, 0, 0, 0.035, 0.22, 0.035), C(0x6a4a30));
      box(B.steel, null, x - 0.4, 5.45, z - 0.4, x + 0.4, 5.5, z + 0.4, C(0x3a3a3a));
    }

    // barbed wire on top of the perimeter wall
    {
      const H = 6.05, segs = [[[-45.5, -55.5], [45.5, -55.5]], [[45.5, -55.5], [45.5, 55.5]], [[45.5, 55.5], [-45.5, 55.5]], [[-45.5, 55.5], [-45.5, -55.5]]];
      const wcol = C(0x6b6e70);
      for (const [[x0, z0], [x1, z1]] of segs) {
        const len = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / len, dz = (z1 - z0) / len;
        for (let s = 0; s <= len; s += 3) {
          const x = x0 + dx * s, z = z0 + dz * s;
          rod(B.steel, null, x, H, z, x, H + 0.7, z, 0.022, C(0x3a3c3c));
        }
        for (const hh of [0.25, 0.5, 0.68]) rod(B.wire, null, x0, H + hh, z0, x1, H + hh, z1, 0.006, wcol);
        if (hi) {
          // concertina coil
          const pts = [], pitch = 0.42, per = 6, R = 0.24;
          const n = Math.floor(len / pitch * per);
          const nx = -dz, nz = dx;
          for (let i = 0; i <= n; i++) {
            const t = i / per * Math.PI * 2, s = i / per * pitch;
            pts.push([x0 + dx * s + nx * Math.cos(t) * R, H + 0.3 + Math.sin(t) * R, z0 + dz * s + nz * Math.cos(t) * R]);
          }
          tubeColor(B.wire, pts, 0.007, wcol);
        }
      }
    }
    function tubeColor(b, pts, r, col) {
      // thin 3-sided tube, colour col
      const n = pts.length;
      for (let i = 0; i < n - 1; i++) {
        const p = pts[i], q = pts[i + 1];
        const tx = q[0] - p[0], ty = q[1] - p[1], tz = q[2] - p[2]; const tl = Math.hypot(tx, ty, tz) || 1;
        const T = new THREE.Vector3(tx / tl, ty / tl, tz / tl);
        const N1 = new THREE.Vector3().crossVectors(T, new THREE.Vector3(0, 1, 0)); if (N1.lengthSq() < 1e-6) N1.set(1, 0, 0); N1.normalize();
        const N2 = new THREE.Vector3().crossVectors(T, N1).normalize();
        for (let k = 0; k < 3; k++) {
          const a0 = k / 3 * Math.PI * 2, a1 = (k + 1) / 3 * Math.PI * 2;
          const o0 = [N1.x * Math.cos(a0) + N2.x * Math.sin(a0), N1.y * Math.cos(a0) + N2.y * Math.sin(a0), N1.z * Math.cos(a0) + N2.z * Math.sin(a0)];
          const o1 = [N1.x * Math.cos(a1) + N2.x * Math.sin(a1), N1.y * Math.cos(a1) + N2.y * Math.sin(a1), N1.z * Math.cos(a1) + N2.z * Math.sin(a1)];
          const vs = [[p, o0], [q, o0], [q, o1], [p, o0], [q, o1], [p, o1]];
          for (const [P, o] of vs) { b.pos.push(P[0] + o[0] * r, P[1] + o[1] * r, P[2] + o[2] * r); b.nor.push(o[0], o[1], o[2]); b.uv.push(0, 0); b.col.push(col[0], col[1], col[2]); }
        }
      }
    }

    // ======================================================================================================
    // RTG crane over the north container row
    // ======================================================================================================
    {
      const Y = C(0xd8a312), Bk = C(0x1c1c1c), top = 14.2;
      for (const x of RTG.x) {
        for (const z of RTG.z) {
          box(B.paint, null, x - 0.38, 1.0, z - 0.38, x + 0.38, top, z + 0.38, Y);           // leg
          box(B.paint, null, x - 0.4, 0.55, z - 0.6, x + 0.4, 1.0, z + 0.6, Y);              // bogie
          for (const dz of [-0.35, 0.35]) wheel(mtx(null, x, 0, z + dz, 0, 0, 0), 0, 0.5, 0, 0.5, 0.5);
          // hazard stripes on the bogie
          for (let k = 0; k < 4; k++) box(B.paint, null, x - 0.405, 0.6 + k * 0.1, z - 0.6, x + 0.405, 0.65 + k * 0.1, z + 0.6, k % 2 ? Bk : Y);
        }
        box(B.paint, null, x - 0.45, top, RTG.z[0] - 0.5, x + 0.45, top + 1.1, RTG.z[1] + 0.5, Y); // portal beam
        box(B.paint, null, x - 0.3, 6.5, RTG.z[0] + 0.3, x + 0.3, 7.0, RTG.z[1] - 0.3, Y);         // mid tie
        rod(B.paint, null, x, 1.2, RTG.z[0] + 0.3, x, 6.6, (RTG.z[0] + RTG.z[1]) / 2, 0.12, Y);    // diagonal braces
        rod(B.paint, null, x, 1.2, RTG.z[1] - 0.3, x, 6.6, (RTG.z[0] + RTG.z[1]) / 2, 0.12, Y);
      }
      for (const z of RTG.z) box(B.paint, null, RTG.x[0] - 0.6, top + 0.3, z - 0.45, RTG.x[1] + 0.6, top + 1.6, z + 0.45, Y); // girders
      for (const z of RTG.z) for (let x = RTG.x[0] + 0.6; x < RTG.x[1]; x += 1.5) box(B.steel, null, x, top + 1.6, z - 0.47, x + 0.05, top + 1.65, z + 0.47, C(0x333333));
      const tx = -33.5;
      box(B.paint, null, tx - 1.5, top + 1.6, RTG.z[0] - 0.6, tx + 1.5, top + 3.0, RTG.z[1] + 0.6, Y);  // trolley
      box(B.paint, null, tx - 3.3, top - 2.4, RTG.z[0] - 0.2, tx - 1.9, top - 0.4, RTG.z[0] + 1.3, C(0xe8e4d8)); // operator cab
      addGeo(B.glass, UBOX, mtx(null, tx - 2.6, top - 1.2, RTG.z[0] + 1.31, 0, 0, 0, 1.2, 1.2, 0.02));
      rod(B.steel, null, tx - 2.6, top - 0.4, RTG.z[0] + 0.5, tx - 2.6, top + 0.3, RTG.z[0] + 0.5, 0.05, Bk);
      const sy = 6.2; // spreader hanging over the containers
      box(B.paint, null, tx - 3.0, sy, -45.0, tx + 3.0, sy + 0.45, -43.0, Y);
      for (const sx of [-2, 2]) for (const sz of [-0.7, 0.7]) rod(B.steel, null, tx + sx * 0.5, sy + 0.45, -44 + sz, tx + sx * 0.3, top + 1.6, -44 + sz * 0.8, 0.02, C(0x222222));
      quad(B.decal, -32, top + 0.95, RTG.z[1] + 0.46, 0, 0, 1, 1, 0, 0, 2.4, 0.5, cell(2, 0));
      lamps.push([tx, top - 0.1, -44]);
    }

    // ======================================================================================================
    // props: LPG, trash piles, warehouse shelves, decals
    // ======================================================================================================
    // LPG cylinders (procedural), invented brand colours
    {
      const cols = [C(0xb3161b), C(0x1d6b33), C(0x1b4ea0), C(0xd98d0b)];
      let k = 0;
      for (const [x0, z0, nx, nz, sx] of [[24.2, 18.55, 2, 4, 1], [19.75, 20.6, 1, 3, -1], [-23.75, 5.65, 1, 3, 1]]) {
        for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) {
          const x = x0 + sx * a * 0.33, z = z0 + b * 0.31, c = cols[(k++) % 4];
          if (z0 === 18.55 && z > 19.45) continue;
          addGeo(B.paint, UCYL, mtx(null, x, 0.33, z, 0, k, 0, 0.15, 0.5, 0.15), c);
          addGeo(B.paint, USPH, mtx(null, x, 0.58, z, 0, 0, 0, 0.15, 0.08, 0.15), c);
          addGeo(B.paint, UCYL, mtx(null, x, 0.05, z, 0, 0, 0, 0.13, 0.1, 0.13), C(0x2a2a2a));
          addGeo(B.steel, UCYL6, mtx(null, x, 0.66, z, 0, 0, 0, 0.03, 0.08, 0.03), C(0x9a9a9a));
        }
      }
    }
    // trash piles in corners and against walls
    const trng = mulberry(555);
    const bagCols = [C(0x141414), C(0x1b2233), C(0x8f8f8a), C(0x7a3a50), C(0x2a3f2c), C(0x4f3b26), C(0x202020)];
    const piles = [[-43.6, -53.6], [43.4, -53.6], [25.0, -25.3], [-43.4, 53.6, 0.6], [19.3, 25.4], [43.3, 30], [-25.0, -31.2], [-15.8, -24.5], [12.5, 26], [24.8, 1.0, 0.4]];
    for (const [px, pz, k0] of piles) {
      const n = Math.round((mid ? 22 : 10) * (k0 || 1));
      for (let i = 0; i < n; i++) {
        const a = trng() * 6.28, r = Math.sqrt(trng()) * 1.1, x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r * 0.8;
        const kind = trng();
        if (kind < 0.55) { const s = 0.14 + trng() * 0.16; addGeo(B.fabric, USPH, mtx(null, x, s * 0.55, z, trng(), trng() * 6, trng(), s, s * (0.65 + trng() * 0.3), s * 1.1), bagCols[(trng() * bagCols.length) | 0]); }
        else if (kind < 0.8) { const w = 0.25 + trng() * 0.35; box(B.fabric, mtx(null, x, 0, z, 0, trng() * 6, (trng() - 0.5) * 0.3), -w / 2, 0, -w * 0.4, w / 2, 0.04 + trng() * 0.2, w * 0.4, C(0x9a7a52, 0.8 + trng() * 0.4)); }
        else addGeo(B.light, UCYL6, mtx(null, x, 0.04, z, Math.PI / 2, trng() * 6, 0, 0.035, 0.24, 0.035), trng() < 0.5 ? C(0x9ccbd8) : C(0x3f8f4a));
      }
    }
    // warehouse: boxes on the shelves, lamp reflectors with chains
    const brng = mulberry(808);
    for (const [x0, x1, z0, z1] of [[-43, -42.2, -6, 2], [-31.4, -30.6, -4, 4]]) {
      for (let z = z0 + 0.1; z < z1 - 0.4; z += 0.45 + brng() * 0.2) {
        const h = 0.25 + brng() * 0.35, w = 0.35 + brng() * 0.15;
        box(B.fabric, null, x0 + 0.05, 2.6, z, x1 - 0.05, 2.6 + h, z + w, C(0xa07c4e, 0.75 + brng() * 0.4));
        if (brng() < 0.5) box(B.fabric, null, x0 + 0.1, 2.6 + h, z + 0.05, x1 - 0.12, 2.6 + h + 0.2, z + w - 0.08, C(0xb08a58, 0.8 + brng() * 0.3));
      }
      for (const x of [x0 - 0.03, x1 + 0.03]) for (let z = z0; z <= z1; z += 2) box(B.steel, null, x - 0.03, 0, z - 0.03, x + 0.03, 2.62, z + 0.03, C(0x2f5c8a));
    }
    const coneB = B.cone;
    for (const z of [-26, -14, 0, 14, 26]) for (const x of [-40, -30]) {
      box(B.steel, null, x - 0.7, 5.0, z - 0.25, x + 0.7, 5.08, z + 0.25, C(0x3c5a48));
      const cg = cached('cone', () => { const g = new THREE.CylinderGeometry(0.45, 2.1, 4.85, 4, 1, true); g.rotateY(Math.PI / 4); return g; });
      addGeo(coneB, cg, mtx(null, x, 4.9 - 2.43, z, 0, 0, 0, 1.4, 1, 0.75));
    }
    // street lamp light pools (visible at night)
    for (const [x, y, z] of lamps) {
      const cg = cached('lampCone', () => new THREE.CylinderGeometry(0.2, 2.6, 1, 8, 1, true));
      addGeo(B.lcone, cg, mtx(null, x, y / 2, z, 0, 0, 0, 1, y, 1), [0.7, 0.62, 0.5]);
    }

    // ---------- decals: oil, dirt, tyre tracks, sand drifts, wall grime and water stains ----------
    const drng = mulberry(1312);
    let dk = 0;
    // tyre tracks along the alley and through the north gate area
    for (const [x, z0, z1] of [[29.2, -44, 26], [31.0, -44, 26], [-3.5, -50, -36], [-1.7, -50, -36]]) {
      for (let z = z0; z < z1; z += 2.6) groundQuad(B.decal, x + Math.sin(z * 0.11) * 0.25, z + 1.3, Math.PI / 2 + Math.sin(z * 0.2) * 0.05, 1.35, 0.22, cell(4 + ((z * 7) & 3), 3), dk++);
    }
    // oil stains where vehicles stand and around the yard
    for (const v of VEHICLES) if (v.t !== 'rick') groundQuad(B.decal, v.x + (drng() - 0.5), v.z + (drng() - 0.5), drng() * 6, 1.1, 0.7, cell((drng() * 4) | 0, 3), dk++);
    for (let i = 0; i < (mid ? 34 : 16); i++) {
      const x = -42 + drng() * 84, z = -52 + drng() * 104;
      const kind = drng();
      if (kind < 0.35) groundQuad(B.decal, x, z, drng() * 6, 0.9 + drng(), 0.6 + drng() * 0.5, cell((drng() * 4) | 0, 3), dk++);
      else groundQuad(B.decal, x, z, drng() * 6, 2 + drng() * 2.5, 1.2 + drng() * 1.5, cell((drng() * 4) | 0, 4), dk++);
    }
    // wall bases: sand drifts on the ground, grime on the wall, water stains under the tops
    const walls = [ // face, wall coord, a0, a1, top
      ['+x', -45, -54.8, 54.8, 6], ['-x', 45, -54.8, 54.8, 6], ['+z', -55, -44.8, 44.8, 6], ['-z', 55, -44.8, 44.8, 6],
      ['+x', 24, -25.9, -2.1, 7], ['+x', 24, 2.1, 25.9, 7], ['-x', 20, -25.9, -2.1, 7], ['-x', 20, 2.1, 25.9, 7],
      ['+x', -24.0, -30.3, 30.3, 5], ['-z', -30.4, -44.9, -24.5, 5], ['+z', 30.4, -44.9, -24.5, 5],
    ];
    const doorsAt = { '-24': [-16, 0, 16], '-30.4': [-40, -30], '30.4': [-40, -30] };
    for (const [face, w, a0, a1, top] of walls) {
      const skip = doorsAt[String(w)] || [];
      for (let a = a0 + 1.6; a < a1 - 1.4; a += 3.1 + drng() * 0.8) {
        if (skip.some(c => Math.abs(c - a) < 3)) continue;
        if (face[0] === '-' && w === 20 && Math.abs(a + 14) < 2.5) continue;
        wallQuad(B.decal, face, w, a, 0.62, 1.8 + drng() * 0.5, 0.62, cell((drng() * 4) | 0, 5), null, 0.02 + (dk++ % 3) * 0.002);
        if (drng() < 0.55) wallQuad(B.decal, face, w, a + drng() - 0.5, top - 0.95, 0.5 + drng() * 0.6, 0.85, cell(4 + ((drng() * 2) | 0), 5), null, 0.022);
        if (drng() < 0.18) wallQuad(B.print, face, w, a + 1.2, 1.5 + drng() * 0.5, 0.2, 0.13, cell(6 + ((drng() * 2) | 0), 5), null, 0.015);
        const off = face[1] === 'x' ? (face[0] === '+' ? 0.55 : -0.55) : 0;
        const offz = face[1] === 'z' ? (face[0] === '+' ? 0.55 : -0.55) : 0;
        const gx = face[1] === 'x' ? w + off : a, gz = face[1] === 'z' ? w + offz : a;
        groundQuad(B.decal, gx, gz, face[1] === 'x' ? Math.PI / 2 : 0, 1.7, 0.55, cell(4 + ((drng() * 4) | 0), 4), dk++);
      }
    }

    // grass tufts at wall bases and around poles (crossed cutout quads)
    const grassB = batch(), grng = mulberry(2468);
    const tuft = (x, z, sz) => {
      const a = grng() * 3.14, c = cell(6 + ((grng() * 2) | 0), 2), hh = sz * (0.5 + grng() * 0.4), col = C(0xffffff, 0.75 + grng() * 0.35);
      for (const d of [0, Math.PI / 2]) quad(grassB, x, hh, z, Math.cos(a + d + Math.PI / 2), 0, Math.sin(a + d + Math.PI / 2), Math.cos(a + d), 0, Math.sin(a + d), sz, hh, c, col);
    };
    for (const [face, w, a0, a1] of walls) {
      for (let a = a0 + 0.4; a < a1 - 0.4; a += (gfx >= 2 ? 0.9 : gfx ? 1.6 : 3.2) + grng() * 1.4) {
        const off = (face[0] === '+' ? 1 : -1) * (0.12 + grng() * 0.25);
        tuft(face[1] === 'x' ? w + off : a, face[1] === 'z' ? w + off : a, 0.22 + grng() * 0.3);
      }
    }
    for (const line of POLE_LINES) for (const [x, z] of line) for (let k = 0; k < 3; k++) tuft(x + (grng() - 0.5) * 0.7, z + (grng() - 0.5) * 0.7, 0.2 + grng() * 0.2);
    const grassMat = new THREE.MeshStandardMaterial({ map: atlasTex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.9, vertexColors: true });
    // ---------- generators (procedural: open frame, engine, fuel tank, alternator, muffler) ----------
    for (const b of GENS) {
      const cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2, fr = C(0x1c1c1c);
      for (const dx of [-0.26, 0.26]) for (const dz of [-0.38, 0.38]) rod(B.steel, null, cx + dx, 0.03, cz + dz, cx + dx, 0.56, cz + dz, 0.018, fr);
      for (const dx of [-0.26, 0.26]) for (const y of [0.04, 0.56]) rod(B.steel, null, cx + dx, y, cz - 0.38, cx + dx, y, cz + 0.38, 0.018, fr);
      box(B.steel, null, cx - 0.17, 0.06, cz - 0.3, cx + 0.15, 0.36, cz + 0.06, C(0x4a4c4e));              // engine
      addGeo(B.steel, UCYL, mtx(null, cx, 0.22, cz + 0.2, Math.PI / 2, 0, 0, 0.12, 0.26, 0.12), C(0x8a8c8e)); // alternator
      box(B.paint, null, cx - 0.2, 0.4, cz - 0.3, cx + 0.2, 0.55, cz + 0.32, C(0xc8341a));                  // fuel tank
      addGeo(B.steel, UCYL, mtx(null, cx, 0.57, cz - 0.05, 0, 0, 0, 0.04, 0.03, 0.04), C(0x111111));      // cap
      addGeo(B.steel, UCYL, mtx(null, cx + 0.2, 0.3, cz - 0.12, 0, 0, Math.PI / 2, 0.06, 0.14, 0.06), C(0x5a5046)); // muffler
      rod(B.cable, null, cx, 0.3, cz + 0.4, cx + (cx > 0 ? -0.7 : 0.7), 0.02, cz + 1.6, 0.015, cblCol);
    }

    // ---------- Low: procedural stand-ins for the streamed models (no extra draw calls) ----------
    if (!mid) {
      for (const sp of shops) {
        const sx = sp.face === '+x' ? 1 : -1, half = shops.indexOf(sp) % 5 === 2, y0 = half ? 1.3 : 0;
        const xa = sp.w, xb = sp.w + sx * 0.07;
        box(B.steel, null, Math.min(xa, xb), y0, sp.z - 1.54, Math.max(xa, xb), 2.4, sp.z + 1.54, C(0xa9aca8));
        for (let y = y0 + 0.08; y < 2.38; y += 0.11) box(B.steel, null, Math.min(xa, xb + sx * 0.012), y, sp.z - 1.53, Math.max(xa, xb + sx * 0.012), y + 0.025, sp.z + 1.53, C(0x7f8280));
      }
      const cm = vehMatrix(cov), tarp = C(0x4a5566);
      addGeo(B.fabric, geoCache.sedanBody || profile([[-2.2, 0.32], [-2.24, 0.62], [-2.14, 0.9], [-1.45, 0.95], [0.95, 0.95], [1.95, 0.86], [2.2, 0.72], [2.24, 0.5], [2.2, 0.32]], 4.4, [1.35, -1.35], 0.37, 0.32, 1.72), cm, tarp);
      addGeo(B.fabric, cached('sedanCab', () => profile([[-1.42, 0.92], [-0.98, 1.38], [0.22, 1.4], [0.92, 0.92]], 0, [], 0, 0.92, 1.6)), cm, tarp);
      for (const [x, z] of DRUMS) addGeo(B.paint, UCYL, mtx(null, x, 0.46, z, 0, 0, 0, 0.3, 0.92, 0.3), C(0x1d4f8a));
      const tor = cached('tyreTorus', () => { const g = new THREE.TorusGeometry(0.22, 0.08, 6, 14); g.rotateX(Math.PI / 2); return g; });
      for (const [x, z, n] of TYRES) for (let i = 0; i < n; i++) addGeo(B.rubber, tor, mtx(null, x, 0.08 + i * 0.165, z), C(0x161616));
    }

    // ---------- finish the merged meshes ----------
    mesh(B.paint, paintMat); mesh(B.glass, glassMat); mesh(B.rubber, rubberMat); mesh(B.steel, steelMat);
    mesh(B.light, lightMat, { cast: false }); mesh(B.fabric, fabricMat); mesh(B.concrete, concreteMat);
    mesh(B.print, printMat, { cast: false }); mesh(B.sign, signMat, { cast: false }); mesh(grassB, grassMat, { cast: false });
    mesh(B.wire, steelMat, { cast: false, recv: false });
    const dm = mesh(B.decal, decalMat, { cast: false }); if (dm) dm.renderOrder = 1;
    // cables: swaying in the wind (vertex shader), cast shadows
    const cableMat = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.55, metalness: 0.1, vertexColors: true });
    cableMat.userData.noFX = true;
    const windU = { uWind: { value: 0 }, uWindK: { value: 1 } };
    cableMat.onBeforeCompile = (sh) => {
      sh.uniforms.uWind = windU.uWind; sh.uniforms.uWindK = windU.uWindK;
      sh.vertexShader = 'attribute vec2 aSway;\nuniform float uWind, uWindK;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n  float sw = aSway.x * uWindK;\n  transformed += vec3( sin( uWind * 1.3 + aSway.y ) * 0.07, -abs( sin( uWind * 0.7 + aSway.y ) ) * 0.03, cos( uWind * 1.1 + aSway.y * 1.7 ) * 0.05 ) * sw;');
    };
    cableMat.customProgramCacheKey = () => 'vgcable1';
    const cm = mesh(B.cable, cableMat, { recv: false, cast: hi });
    if (cm) cm.frustumCulled = false;
    const glowM = mesh(B.glow, glowMat, { cast: false, recv: false });
    // light shafts: additive gradient
    const grad = document.createElement('canvas'); grad.width = 4; grad.height = 128;
    { const g = grad.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,240,210,1)'); gr.addColorStop(0.6, 'rgba(255,235,200,0.25)'); gr.addColorStop(1, 'rgba(255,230,190,0)'); g.fillStyle = gr; g.fillRect(0, 0, 4, 128); }
    const gradTex = new THREE.CanvasTexture(grad);
    const coneMat = new THREE.MeshBasicMaterial({ map: gradTex, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, vertexColors: true });
    coneMat.userData.noFX = true;
    const coneM = mesh(B.cone, coneMat, { cast: false, recv: false });
    if (coneM) coneM.renderOrder = 2;
    const lconeMat = coneMat.clone(); lconeMat.userData.noFX = true;
    const lconeM = mesh(B.lcone, lconeMat, { cast: false, recv: false });
    if (lconeM) { lconeM.renderOrder = 2; lconeM.visible = false; }

    // ======================================================================================================
    // models (async, instanced)
    // ======================================================================================================
    const A = VG.Assets;
    D.loading = 0;
    const inst = (id, mats, o) => {
      if (!A || !mats.length) return;
      D.loading++;
      A.instanced(id, mats, Object.assign({ castShadow: false }, o)).then((g) => { if (live && live.root === root) root.add(g); })
        .catch(() => { /* failure-safe */ }).then(() => { D.loading--; });
    };
    const M4 = (x, y, z, ry, s, rx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, 0)),
      typeof s === 'number' || s == null ? new THREE.Vector3(s || 1, s || 1, s || 1) : new THREE.Vector3(s[0], s[1], s[2]));
    const ultra = gfx >= 3;
    const tyreM = [];
    for (const [x, z, n] of TYRES) for (let i = 0; i < n; i++) tyreM.push(M4(x + (i % 2) * 0.03, 0.085 + i * 0.165, z, i * 0.7, 1, Math.PI / 2));
    if (mid) { // Low draws its procedural stand-ins instead (built with the merged meshes above)
      inst('rollershutter_door#rollershutter_door', shutterMats[0].concat(halfMats));
      inst('rollershutter_door#rollershutter_door_graffiti', shutterMats[1]);
      const ry = cov.ax === 'z' ? (cov.dir > 0 ? 0 : Math.PI) : (cov.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
      inst('covered_car#covered_car', [M4(cov.x, 0, cov.z, ry)], { castShadow: true });
      inst('barrel_03', DRUMS.map(([x, z, r]) => M4(x, 0, z, r)));
      inst('old_tyre', tyreM.slice(0, 7));
      inst('utility_box_02', [M4(24.25, 0, -1.2, Math.PI / 2)]);
      inst('exterior_aircon_unit#exterior_aircon_unit', acMats);
      inst('exterior_aircon_unit#exterior_aircon_unit_rusted', acMatsR);
      inst('security_light', secMats.filter((m, i) => i % 3 === 0));
      inst('metal_trash_can#metal_trash_can,metal_trash_can_lid,metal_trash_can_handle_left,metal_trash_can_handle_right', [M4(19.6, 0, -1.0, -Math.PI / 2)]);
    }
    if (hi) {
      // trees in the south corners, shrubs along wall bases
      inst('pachira_aquatica_01#pachira_aquatica_01_bark_d,pachira_aquatica_01_leaves_d', [M4(-43.6, 0, 53.6, 0.4, 2.4), M4(43.5, 0, 53.4, 2.1, 2.6)], { castShadow: true });
      const sh = [[-44.2, 50.5, 0], [44.1, 49.8, 2], [-44.2, -46.5, 1], [44.2, 33, 0], [-25, 34.5, 1], [44.2, 18.5, 2]];
      for (let k = 0; k < 3; k++) inst('shrub_02#shrub_02_' + 'abc'[k], sh.filter(e => e[2] === k).map(([x, z]) => M4(x, 0, z, x * 1.3, 1.1)));
    }
    if (ultra) {
      const wm = [], wr = mulberry(99);
      for (const [face, w, a0, a1] of walls) {
        for (let a = a0 + 0.8; a < a1 - 0.8; a += 14 + wr() * 8) {
          const off = face[0] === '+' ? 0.25 : -0.25;
          const x = face[1] === 'x' ? w + off : a, z = face[1] === 'z' ? w + off : a;
          wm.push(M4(x, 0, z, wr() * 6, 1.4 + wr() * 1.2));
        }
      }
      for (let k = 0; k < 3; k++) inst('weed_plant_02#weed_plant_02_' + 'cde'[k] + '*', wm.filter((m, i) => i % 3 === k));
    }

    // ======================================================================================================
    // crows and warehouse dust (animated)
    // ======================================================================================================
    let crows = null, dust = null;
    if (mid) {
      const cg = new THREE.BufferGeometry();
      // body + two wings (V), metres; wings flap by scaling y of the instance
      const v = [
        0.22, 0, 0, -0.18, 0.02, 0.04, -0.18, 0.02, -0.04,   // body top
        0.22, 0, 0, -0.18, -0.03, -0.04, -0.18, -0.03, 0.04, // body bottom
        0.06, 0, 0, -0.08, 0, 0, -0.02, 0.12, 0.42,         // wing L
        0.06, 0, 0, -0.02, 0.12, -0.42, -0.08, 0, 0,        // wing R
        -0.18, 0.01, 0, -0.3, 0.01, 0.07, -0.3, 0.01, -0.07, // tail
      ];
      cg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); cg.computeVertexNormals();
      const cm2 = new THREE.MeshStandardMaterial({ color: 0x0d0d10, roughness: 0.7, side: THREE.DoubleSide });
      const N = hi ? 9 : 5;
      crows = new THREE.InstancedMesh(cg, cm2, N);
      crows.castShadow = false; crows.frustumCulled = false;
      crows.userData.birds = Array.from({ length: N }, (_, i) => ({ r: 18 + i * 3.1, h: 16 + (i % 4) * 3, w: 0.18 + (i % 3) * 0.05, ph: i * 1.7, cx: (i % 2 ? 8 : -10), cz: (i % 3) * 6 - 6, f: 7 + i % 3 }));
      root.add(crows);
    }
    if (mid) {
      const n = hi ? 700 : 300, pos = new Float32Array(n * 3), base = new Float32Array(n * 3);
      const r = mulberry(31337);
      for (let i = 0; i < n; i++) { base[i * 3] = -44.5 + r() * 20; base[i * 3 + 1] = 0.3 + r() * 4.6; base[i * 3 + 2] = -30 + r() * 60; }
      pos.set(base);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const sp = document.createElement('canvas'); sp.width = sp.height = 32;
      { const c = sp.getContext('2d'), gr = c.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,245,225,1)'); gr.addColorStop(1, 'rgba(255,245,225,0)'); c.fillStyle = gr; c.fillRect(0, 0, 32, 32); }
      const pm = new THREE.PointsMaterial({ size: 0.035, map: new THREE.CanvasTexture(sp), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xfff0d8 });
      dust = new THREE.Points(g, pm); dust.frustumCulled = false; dust.userData.base = base;
      root.add(dust);
    }

    live = { root, t: 0, windU, signMat, glowMat, coneMat, lightMat, crows, dust, lconeM };
    if (!D._ticked) { D._ticked = true; VG.ticks = VG.ticks || []; VG.ticks.push(tick); }
  }

  if (typeof THREE === 'undefined') return;
  const _tm = new THREE.Matrix4(), _tq = new THREE.Quaternion(), _te = new THREE.Euler(), _tp = new THREE.Vector3(), _ts = new THREE.Vector3();
  function tick(dt) {
    const L = live; if (!L || !L.root.parent) return;
    L.t += dt;
    const S = VG.Sky && VG.Sky.state, night = !!(S && S.night), wet = S ? S.wet || 0 : 0;
    L.windU.uWind.value = L.t; L.windU.uWindK.value = 1 + wet * 1.5;
    L.signMat.emissiveIntensity = night ? 0.9 : 0.08;
    L.glowMat.color.setRGB(night ? 5 : 1.2, night ? 4.5 : 1.1, night ? 3.6 : 0.9);
    L.coneMat.opacity = night ? 0.16 : 0.06;
    if (L.lconeM) L.lconeM.visible = night;
    L.lightMat.emissiveIntensity = night ? 0.6 : 0;
    if (L.crows) {
      const C = L.crows, Bs = C.userData.birds;
      for (let i = 0; i < Bs.length; i++) {
        const b = Bs[i], a = L.t * b.w + b.ph;
        _tp.set(b.cx + Math.cos(a) * b.r, b.h + Math.sin(L.t * 0.4 + i) * 1.2, b.cz + Math.sin(a) * b.r);
        _te.set(0, -a - Math.PI, Math.sin(L.t + i) * 0.15); _tq.setFromEuler(_te);
        const fl = Math.sin(L.t * b.f + i);
        _ts.set(1.2, 1.2 * (fl > 0.6 ? 0.2 : fl), 1.2);
        _tm.compose(_tp, _tq, _ts); C.setMatrixAt(i, _tm);
      }
      C.instanceMatrix.needsUpdate = true;
    }
    if (L.dust) {
      const a = L.dust.geometry.attributes.position, p = a.array, b = L.dust.userData.base, t = L.t;
      for (let i = 0; i < p.length; i += 3) {
        p[i] = b[i] + Math.sin(t * 0.21 + i) * 0.35;
        p[i + 1] = b[i + 1] + Math.sin(t * 0.13 + i * 0.7) * 0.25;
        p[i + 2] = b[i + 2] + Math.cos(t * 0.17 + i * 1.3) * 0.35;
      }
      a.needsUpdate = true;
    }
  }

  // ======================================================================================================
  // atlas painting (2D canvas)
  // ======================================================================================================
  const LINES = ['MEGHNA LINES', 'KARNAPHULI', 'BAY OF BENGAL CL', 'PADMA OCEAN', 'SUNDARBAN', 'JAMUNA MARINE', 'TEESTA EXPRESS', 'SANGU LINE'];
  const LINE_COL = ['#f2f2ee', '#ffd23a', '#ffffff', '#f2f2ee', '#c8f0d0', '#ffffff', '#ffe9b0', '#ffffff'];
  function drawAtlas(g, r) {
    const W = 256, H = 128;
    g.clearRect(0, 0, 2048, 1024);
    // row 0: shipping line names
    LINES.forEach((t, i) => {
      g.save(); g.translate(i * W, 0);
      g.fillStyle = LINE_COL[i]; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '900 44px "Arial Black", Arial, sans-serif';
      let s = 44; while (g.measureText(t).width > W - 18 && s > 14) { s -= 2; g.font = '900 ' + s + 'px "Arial Black", Arial, sans-serif'; }
      if (i % 3 === 0) { g.beginPath(); g.arc(W / 2, 30, 18, 0, Math.PI * 2); g.lineWidth = 5; g.strokeStyle = LINE_COL[i]; g.stroke(); }
      g.fillText(t, W / 2, i % 3 === 0 ? 82 : 64);
      worn(g, W, H, r, 0.5);
      g.restore();
    });
    // row 1: container codes
    for (let i = 0; i < 8; i++) {
      g.save(); g.translate(i * W, H);
      const code = 'MGL'.slice(0, 3) + 'U ' + String(100000 + ((r() * 899999) | 0)) + ' ' + ((r() * 10) | 0);
      g.fillStyle = 'rgba(245,245,240,0.95)'; g.textAlign = 'left'; g.textBaseline = 'top';
      g.font = 'bold 26px Arial, sans-serif'; g.fillText(['KFLU', 'MGLU', 'BBCU', 'PDOU', 'SDBU', 'JMRU', 'TSXU', 'SGLU'][i] + code.slice(4), 10, 14);
      g.font = 'bold 22px Arial, sans-serif'; g.fillText(r() < 0.5 ? '22G1' : '45G1', 10, 50);
      g.font = '15px Arial, sans-serif'; g.fillText('MAX.GR. 30480 KG', 10, 82); g.fillText('TARE   2200 KG', 10, 102);
      g.restore();
    }
    // row 2: rust streaks (0-5), grass tufts (6-7)
    for (let i = 6; i < 8; i++) {
      g.save(); g.translate(i * W, 2 * H);
      for (let k = 0; k < 70; k++) {
        const x = 20 + r() * (W - 40), h = H * (0.35 + r() * 0.6), lean = (r() - 0.5) * 50;
        g.strokeStyle = 'hsl(' + (60 + r() * 40) + ',' + (25 + r() * 35) + '%,' + (18 + r() * 22) + '%)'; g.lineWidth = 2 + r() * 2.5;
        g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x + lean * 0.3, H - h * 0.6, x + lean, H - h); g.stroke();
      }
      g.restore();
    }
    for (let i = 0; i < 6; i++) {
      g.save(); g.translate(i * W, 2 * H);
      for (let k = 0; k < 9; k++) {
        const x = 10 + r() * (W - 30), w = 8 + r() * 26, len = H * (0.35 + r() * 0.65);
        const gr = g.createLinearGradient(0, 0, 0, len);
        gr.addColorStop(0, 'rgba(78,46,24,' + (0.35 + r() * 0.3) + ')'); gr.addColorStop(0.4, 'rgba(84,52,28,' + (0.15 + r() * 0.15) + ')'); gr.addColorStop(1, 'rgba(90,60,34,0)');
        g.fillStyle = gr; g.fillRect(x, 0, w, len);
      }
      g.restore();
    }
    // row 3: oil stains (0-3), tyre marks (4-7)
    for (let i = 0; i < 4; i++) { g.save(); g.translate(i * W, 3 * H); blob(g, W, H, r, 'rgba(12,10,8,', 0.75, 7); g.restore(); }
    for (let i = 4; i < 8; i++) {
      g.save(); g.translate(i * W, 3 * H);
      for (let y = 22; y < H - 10; y += 6) { g.fillStyle = 'rgba(15,14,12,' + (0.12 + r() * 0.22) + ')'; g.fillRect(0, y, W, 3); }
      const fade = g.createLinearGradient(0, 0, W, 0); fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(0.15, 'rgba(0,0,0,0)'); fade.addColorStop(0.85, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,1)');
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = fade; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
      g.restore();
    }
    // row 4: dirt patches (0-3), sand drifts (4-7)
    for (let i = 0; i < 4; i++) { g.save(); g.translate(i * W, 4 * H); blob(g, W, H, r, 'rgba(70,56,38,', 0.42, 14); g.restore(); }
    for (let i = 4; i < 8; i++) { g.save(); g.translate(i * W, 4 * H); blob(g, W, H, r, 'rgba(176,150,108,', 0.6, 12); g.restore(); }
    // row 5: wall base grime (0-3), water stains (4-7: posters on poles reuse 4-7 too)
    for (let i = 0; i < 4; i++) {
      g.save(); g.translate(i * W, 5 * H);
      const gr = g.createLinearGradient(0, H, 0, 0); gr.addColorStop(0, 'rgba(48,38,26,0.75)'); gr.addColorStop(0.45, 'rgba(60,48,34,0.3)'); gr.addColorStop(1, 'rgba(60,48,34,0)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(40,32,22,' + r() * 0.3 + ')'; g.fillRect(r() * W, H * (0.5 + r() * 0.5), 2 + r() * 10, 2 + r() * 8); }
      edgeFade(g, W, H); g.restore();
    }
    for (let i = 4; i < 8; i++) {
      g.save(); g.translate(i * W, 5 * H);
      if (i < 6) { // water stains
        for (let k = 0; k < 12; k++) { const x = r() * W, w = 4 + r() * 20, len = H * (0.3 + r() * 0.7); const gr = g.createLinearGradient(0, 0, 0, len); gr.addColorStop(0, 'rgba(30,30,26,0.5)'); gr.addColorStop(1, 'rgba(30,30,26,0)'); g.fillStyle = gr; g.fillRect(x, 0, w, len); }
      } else { // pasted bills
        g.fillStyle = i === 6 ? '#e8e0c8' : '#f0d23a'; g.fillRect(8, 6, W - 16, H - 12);
        g.fillStyle = i === 6 ? '#b01c1c' : '#1a1a1a'; g.font = 'bold 28px Arial'; g.textAlign = 'center'; g.fillText(i === 6 ? 'TO-LET' : 'RENT 01', W / 2, 52);
        g.font = '18px Arial'; g.fillText('017-' + ((r() * 9e7) | 0), W / 2, 90); worn(g, W, H, r, 1);
      }
      g.restore();
    }
    // row 6: number plates (drawn again with the Bengali font in drawPlates)
    drawPlates(g);
    // row 7: rickshaw art (0-3), shop interiors (4-7)
    const pal = [['#c4161c', '#ffd400', '#1a8a3a'], ['#1747a6', '#ff6b9a', '#ffe14a'], ['#0f7a3c', '#ff3b30', '#ffffff'], ['#e0a20a', '#7a1fa2', '#00a0e0']];
    for (let i = 0; i < 4; i++) {
      g.save(); g.translate(i * W, 7 * H);
      const p = pal[i];
      g.fillStyle = p[0]; g.fillRect(0, 0, W, H);
      g.fillStyle = p[1]; for (let k = 0; k < 16; k++) { g.beginPath(); g.arc(8 + k * 16, 8, 6, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(8 + k * 16, H - 8, 6, 0, Math.PI * 2); g.fill(); }
      // stylised scene: sun, river, boat, birds
      g.fillStyle = p[1]; g.beginPath(); g.arc(W * 0.75, 46, 18, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#1e4fa0'; g.fillRect(16, 76, W - 32, 22);
      g.fillStyle = p[2]; g.beginPath(); g.moveTo(70, 76); g.lineTo(150, 76); g.lineTo(136, 90); g.lineTo(84, 90); g.closePath(); g.fill();
      g.fillRect(108, 40, 4, 36); g.beginPath(); g.moveTo(112, 42); g.lineTo(140, 70); g.lineTo(112, 70); g.fill();
      g.strokeStyle = '#111'; g.lineWidth = 2; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(40 + k * 22, 40); g.lineTo(46 + k * 22, 46); g.lineTo(52 + k * 22, 40); g.stroke(); }
      g.restore();
    }
    for (let i = 4; i < 8; i++) {
      g.save(); g.translate(i * W, 7 * H);
      g.fillStyle = '#1a1612'; g.fillRect(0, 0, W, H);
      const lg = g.createLinearGradient(0, 0, 0, H); lg.addColorStop(0, 'rgba(255,220,150,0.45)'); lg.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = lg; g.fillRect(0, 0, W, H);
      for (let y = 14; y < H - 10; y += 28) {
        g.fillStyle = '#4a3a2a'; g.fillRect(6, y + 20, W - 12, 4);
        for (let x = 10; x < W - 16; x += 8 + r() * 10) { g.fillStyle = 'hsl(' + ((r() * 360) | 0) + ',' + (40 + r() * 50) + '%,' + (35 + r() * 30) + '%)'; const h = 8 + r() * 12; g.fillRect(x, y + 20 - h, 6 + r() * 6, h); }
      }
      g.restore();
    }
  }
  function drawPlates(g) {
    const W = 256, H = 128;
    const FAM = '"Noto Sans Bengali", "Noto Sans Bengali UI", sans-serif';
    const series = ['গ', 'ঠ', 'থ', 'চ', 'ন', 'ক', 'ম', 'ড'];
    const BN = '০১২৩৪৫৬৭৮৯';
    const bn = (n) => String(n).replace(/\d/g, (d) => BN[+d]);
    for (let i = 0; i < 8; i++) {
      g.save(); g.translate(i * W, 6 * H);
      g.clearRect(0, 0, W, H);
      g.fillStyle = '#f4f4ef'; g.fillRect(4, 4, W - 8, H - 8);
      g.strokeStyle = '#111'; g.lineWidth = 4; g.strokeRect(8, 8, W - 16, H - 16);
      g.fillStyle = '#121212'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = 'bold 34px ' + FAM; g.fillText((i % 3 === 1 ? 'ঢাকা মেট্রো-' : 'চট্ট মেট্রো-') + series[i], W / 2, 40);
      const a = 11 + ((i * 7) % 40), b = 1000 + ((i * 3779) % 9000);
      g.font = 'bold 44px ' + FAM; g.fillText(bn(a) + '-' + bn(b), W / 2, 88);
      g.fillStyle = 'rgba(80,70,50,0.25)'; g.fillRect(4, H - 30, W - 8, 26);
      g.restore();
    }
  }
  function blob(g, W, H, r, rgba, a, n) {
    for (let k = 0; k < n; k++) {
      const x = W * (0.3 + r() * 0.4), y = H * (0.3 + r() * 0.4), rad = H * (0.12 + r() * 0.3);
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, rgba + (a * (0.4 + r() * 0.6)) + ')'); gr.addColorStop(1, rgba + '0)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rad * (1 + r()), rad, r() * 3, 0, Math.PI * 2); g.fill();
    }
  }
  function edgeFade(g, W, H) {
    const f = g.createLinearGradient(0, 0, W, 0); f.addColorStop(0, 'rgba(0,0,0,1)'); f.addColorStop(0.18, 'rgba(0,0,0,0)'); f.addColorStop(0.82, 'rgba(0,0,0,0)'); f.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = f; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
  }
  function worn(g, W, H, r, k) {
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 260 * k; i++) { g.fillStyle = 'rgba(0,0,0,' + r() * 0.8 + ')'; g.fillRect(r() * W, r() * H, 1 + r() * 4, 1 + r() * 3); }
    g.globalCompositeOperation = 'source-over';
  }
})();
