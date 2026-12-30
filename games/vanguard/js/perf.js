// Performance guard: keeps the game smooth on PCs and light enough not to crash phones (target: a steady 60 fps).
// - Splits huge merged meshes (whole-map kerbs, poles, lamps, cables, port dressing...) into 300-1000 m pieces
//   (roads twice that) so the camera only draws what is near and in view (Islands mode).
// - Detail distance (Phone, Low, Medium): small split pieces (kerbs, cables, lamp heads, poles, surf...) drop out
//   of the draw list beyond a distance per setting. tools/islands-draw-budget.js counts the result per setting.
// - View distance and fog per graphics level in Islands (Phone 380 m, Low 600 m ... Ultra 2.6 km).
// - First visit: PCs start on Medium, phones on Low; small or low-memory phones on Phone (lightest).
// - Auto quality: dynamic resolution (render.js) first; when it is at its floor and the frame rate still stays
//   under 48 fps, the graphics level steps down by itself (with a short notice), Phone (lightest) last.
(function () {
  const VG = window.VG = window.VG || {};
  const G = VG.Game;
  const PF = VG.Perf = {};
  // piece size: small pieces cull more (good for weak GPUs), big pieces mean fewer draw calls (better on High)
  PF.cell = () => [300, 400, 800, 1000][Math.max(0, Math.min(3, +G.settings.gfx || 0))];
  // road surfaces are cheap in triangles and seen from far: twice the piece size (half the draw calls)
  PF.cellFor = (name) => (/^isRoads-/.test(name || '') ? 2 : 1) * PF.cell();
  const FAR = [600, 1000, 1500, 2600]; // Islands view distance per gfx level
  const FAR_LITE = 380;                 // Phone (lightest)
  const GFX_NAMES = ['Low', 'Medium', 'High', 'Ultra'];
  const lite = () => !!(G && G.settings && G.settings.lite);
  PF.far = () => (lite() ? FAR_LITE : FAR[Math.max(0, Math.min(3, +G.settings.gfx || 0))]);
  PF.texMax = () => (lite() ? 256 : 512); // Low / Phone: big textures shrunk to this size
  const selValue = () => (VG.Render && VG.Render.gfxSelectValue ? VG.Render.gfxSelectValue(G.settings) : String(G.settings.gfx));

  // ---------- first-run defaults and phone caps ----------
  // game.js saves the settings while it starts (the menu binding), so by now localStorage always has them: the first
  // visit is G.firstRun, read by game.js before that save
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem('fsg.vanguard.settings') || 'null'); } catch (_) { saved = null; }
  const lowMem = navigator.deviceMemory && navigator.deviceMemory <= 4;
  if (G && G.settings) {
    const first = G.firstRun != null ? !!G.firstRun : !saved || saved.gfx == null;
    if (first) {
      G.settings.gfx = G.touch || lowMem ? 0 : 1; // first visit: PCs start on Medium, phones and low-memory devices on Low
      if (!G.touch) G.settings.lite = false;       // (game.js already picked Phone (lightest) for small phones)
      try { const s = JSON.parse(localStorage.getItem('fsg.vanguard.settings') || '{}'); s.gfx = G.settings.gfx; s.lite = !!G.settings.lite; localStorage.setItem('fsg.vanguard.settings', JSON.stringify(s)); } catch (_) { /* private mode */ }
    }
    if (G.touch) G.settings.gfx = Math.min(+G.settings.gfx, lowMem ? 0 : 1);
    G.settings.lite = !!G.settings.lite && +G.settings.gfx === 0; // Phone (lightest) only on top of Low
    const sel = document.getElementById('optGfx'); if (sel) sel.value = selValue();
  }

  // ---------- mesh splitting ----------
  const SKIP = /sea|water|ocean|sky|dome|terrain|grass|tree|palm|veh|phy|bot|ped|soldier|cow|cattle|rain|cloud|isChairman/i;
  function splitMesh(mesh) {
    const g = mesh.geometry, pos = g && g.attributes.position;
    if (!pos || pos.isInterleavedBufferAttribute || (g.groups && g.groups.length > 1) || Array.isArray(mesh.material)) return 0;
    for (const k in g.attributes) if (g.attributes[k].isInterleavedBufferAttribute) return 0;
    if (g.morphAttributes && Object.keys(g.morphAttributes).length) return 0;
    const idx = g.index ? g.index.array : null, triN = idx ? idx.length / 3 : pos.count / 3, C = PF.cellFor(mesh.name);
    const cells = new Map();
    for (let t = 0; t < triN; t++) {
      const a = idx ? idx[t * 3] : t * 3, b = idx ? idx[t * 3 + 1] : t * 3 + 1, c = idx ? idx[t * 3 + 2] : t * 3 + 2;
      const cx = (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3, cz = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3;
      const key = Math.floor(cx / C) + ',' + Math.floor(cz / C);
      let l = cells.get(key); if (!l) cells.set(key, l = []); l.push(a, b, c);
    }
    if (cells.size < 2) return 0;
    const remap = new Int32Array(pos.count).fill(-1), geos = [];
    for (const list of cells.values()) {
      const used = [];
      for (const v of list) if (remap[v] < 0) { remap[v] = used.length; used.push(v); }
      const ng = new THREE.BufferGeometry();
      for (const name in g.attributes) {
        const at = g.attributes[name], is = at.itemSize, arr = new at.array.constructor(used.length * is);
        for (let i = 0; i < used.length; i++) for (let k = 0; k < is; k++) arr[i * is + k] = at.array[used[i] * is + k];
        ng.setAttribute(name, new THREE.BufferAttribute(arr, is, at.normalized));
      }
      const ix = used.length > 65535 ? new Uint32Array(list.length) : new Uint16Array(list.length);
      for (let i = 0; i < list.length; i++) ix[i] = remap[list[i]];
      ng.setIndex(new THREE.BufferAttribute(ix, 1));
      ng.computeBoundingSphere(); ng.computeBoundingBox();
      geos.push(ng);
      for (const v of used) remap[v] = -1;
    }
    mesh.geometry = geos[0];
    for (let i = 1; i < geos.length; i++) {
      const m = new THREE.Mesh(geos[i], mesh.material);
      m.castShadow = mesh.castShadow; m.receiveShadow = mesh.receiveShadow; m.renderOrder = mesh.renderOrder;
      m.layers.mask = mesh.layers.mask; m.userData.gbChunk = true; m.name = mesh.name + '#' + i;
      mesh.add(m);
    }
    g.dispose();
    return geos.length;
  }
  function splitInstanced(mesh) {
    const n = mesh.count, C = PF.cell(), m4 = new THREE.Matrix4(), p = new THREE.Vector3(), cells = new Map();
    for (let i = 0; i < n; i++) {
      mesh.getMatrixAt(i, m4); p.setFromMatrixPosition(m4);
      const key = Math.floor(p.x / C) + ',' + Math.floor(p.z / C);
      let l = cells.get(key); if (!l) cells.set(key, l = []); l.push(i);
    }
    if (cells.size < 2) return 0;
    const lists = [...cells.values()], col = new THREE.Color();
    const mats = lists.map(l => l.map(i => { const m = new THREE.Matrix4(); mesh.getMatrixAt(i, m); return m; }));
    const cols = mesh.instanceColor ? lists.map(l => l.map(i => { const c = new THREE.Color(); mesh.getColorAt(i, c); return c; })) : null;
    for (let c = 1; c < lists.length; c++) {
      const im = new THREE.InstancedMesh(mesh.geometry, mesh.material, lists[c].length);
      lists[c].forEach((_, j) => { im.setMatrixAt(j, mats[c][j]); if (cols) im.setColorAt(j, cols[c][j]); });
      im.castShadow = mesh.castShadow; im.receiveShadow = mesh.receiveShadow; im.userData.gbChunk = true; im.name = mesh.name + '#' + c;
      if (im.computeBoundingSphere) im.computeBoundingSphere();
      mesh.add(im);
    }
    lists[0].forEach((_, j) => { mesh.setMatrixAt(j, mats[0][j]); if (cols) mesh.setColorAt(j, cols[0][j] || col); });
    mesh.count = lists[0].length; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.boundingSphere = null; if (mesh.computeBoundingSphere) mesh.computeBoundingSphere();
    return lists.length;
  }
  const triCount = (g) => (g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0) / 3;
  PF.splitScene = function (scene) {
    let split = 0;
    const cands = [];
    scene.traverse(o => {
      if (!o.isMesh || o.isSkinnedMesh || o.userData.gbSplit || o.userData.gbChunk || o.userData.noSplit || !o.frustumCulled) return;
      if (SKIP.test(o.name || '') || (o.parent && SKIP.test(o.parent.name || ''))) return;
      const g = o.geometry; if (!g || !g.attributes || !g.attributes.position) return;
      if (o.isInstancedMesh) {
        if (o.count < 24) return;
        if (!o.boundingSphere && o.computeBoundingSphere) o.computeBoundingSphere();
        if (o.boundingSphere && o.boundingSphere.radius > 300) cands.push(o);
      } else {
        if (!g.boundingSphere) g.computeBoundingSphere();
        if (g.boundingSphere && g.boundingSphere.radius > 300 && triCount(g) > 2000) cands.push(o);
      }
    });
    // named small details that are not split (e.g. the brand plaques by building doors) join the detail list too
    scene.traverse(o => { if ((o.isMesh || o.isSprite) && !o.userData.gbDetail && DETAIL_OF[o.name]) PF.addDetail(o); });
    for (const o of cands) {
      o.userData.gbSplit = true;
      try { split += o.isInstancedMesh ? splitInstanced(o) : splitMesh(o); } catch (e) { console.warn('[perf split]', o.name, e); }
      PF.addDetail(o);
      for (const c of o.children) if (c.userData.gbChunk) PF.addDetail(c);
    }
    return split;
  };

  // ---------- detail distance (Phone, Low, Medium) ----------
  // Split pieces of small street furniture drop out of the draw list beyond a distance: kerbs, weeds, cables and lamp
  // heads are a pixel or two that far out, yet each 300 m piece is a draw call. A piece is hidden by clearing its
  // layer mask, not .visible: the first piece is the parent of the others (three still walks a parent's children
  // when only the parent's layers miss the camera). High and Ultra keep everything.
  //   class: [Phone, Low, Medium] metres from the camera to the piece's bounding sphere
  PF.DETAIL = {
    fine: [140, 200, 320],  // kerbs, weeds, cables, lamp heads and night light pools
    mid: [240, 320, 480],   // lamp posts, power poles, sidewalks, jetties, bridge pillars
    far: [260, 400, 640],   // surf foam along the shore (transparent: overdraw too)
  };
  const DETAIL_OF = { isKerbs: 'fine', isWeeds: 'fine', isCables: 'fine', isLampHeads: 'fine', isLampPools: 'fine',
    isBldPlaque: 'fine', isLamps: 'mid', isPoles: 'mid', isSidewalks: 'mid', isJetties: 'mid', isBridgePillars: 'mid', isSurf: 'far' };
  PF.detailClass = (name) => DETAIL_OF[String(name || '').replace(/#\d+$/, '')] || null;
  // the distance for a class at the current setting (Infinity: no limit)
  PF.detailDist = function (cls) {
    const row = PF.DETAIL[cls]; if (!row) return Infinity;
    const g = +G.settings.gfx || 0;
    return lite() ? row[0] : g <= 2 ? (row[g + 1] != null ? row[g + 1] : Infinity) : Infinity;
  };
  PF.detail = [];
  PF.addDetail = function (o) {
    const cls = PF.detailClass(o.name);
    if (!cls || o.userData.gbDetail) return;
    const s = o.isSprite ? { center: new THREE.Vector3(), radius: Math.max(o.scale.x, o.scale.y) } : o.isInstancedMesh ? (o.boundingSphere || (o.computeBoundingSphere(), o.boundingSphere)) : (o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere));
    if (!s) return;
    o.updateMatrixWorld(true);
    const c = s.center.clone().applyMatrix4(o.matrixWorld);
    o.userData.gbDetail = { cls, x: c.x, y: c.y, z: c.z, r: s.radius, mask: o.layers.mask || 1, hidden: false };
    PF.detail.push(o);
  };
  // show / hide the pieces for a camera position (cheap: a few hundred distance checks, a few times a second)
  // lim: optional { fine, mid, far } override (render.js: the wet-street mirror drops more, then restores)
  PF.MIRROR = { fine: 90, mid: 160, far: 260 };
  PF.updateDetail = function (cam, lim) {
    let hidden = 0;
    lim = lim || { fine: PF.detailDist('fine'), mid: PF.detailDist('mid'), far: PF.detailDist('far') };
    for (const o of PF.detail) {
      const d = o.userData.gbDetail;
      const far = Math.hypot(d.x - cam.x, d.y - cam.y, d.z - cam.z) - d.r > lim[d.cls];
      if (far !== d.hidden) { d.hidden = far; o.layers.mask = far ? 0 : d.mask; }
      if (far) hidden++;
    }
    return hidden;
  };

  // ---------- Low graphics: shrink big textures (phones run out of GPU memory); Phone (lightest): to 256 px ----------
  const shrunk = new WeakMap(); // texture -> size it was shrunk to
  PF.shrinkTextures = function (scene, max) {
    let n = 0; const seen = new Set();
    scene.traverse(o => {
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of ms) for (const k in m) {
        const t = m[k];
        if (!t || !t.isTexture || t.isDataTexture || t.isRenderTargetTexture || seen.has(t) || shrunk.get(t) <= max) continue;
        seen.add(t);
        const im = t.image;
        if (!im || !(im.width > max || im.height > max) || !(im instanceof HTMLImageElement || im instanceof HTMLCanvasElement || (window.ImageBitmap && im instanceof ImageBitmap))) continue;
        if (im instanceof HTMLImageElement && !im.complete) continue;
        const s = max / Math.max(im.width, im.height), cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(im.width * s)); cv.height = Math.max(1, Math.round(im.height * s));
        try { cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); } catch (_) { continue; }
        // free the GPU copy first: an already-uploaded texture would otherwise only be partly overwritten (and keep its memory)
        t.dispose(); t.image = cv; t.needsUpdate = true; shrunk.set(t, max); n++;
      }
    });
    return n;
  };

  // ---------- Islands: split + view distance ----------
  let iw = null, scans = [], prevFar = 900;
  function islandsStart(world) {
    iw = world; scans = [0.5, 4, 12, 30];
    prevFar = 900;
    applyFar();
  }
  function applyFar() {
    if (!iw || !G.camera) return;
    G.camera.far = PF.far(); G.camera.updateProjectionMatrix();
  }
  let scanT = 0, detailT = 0;
  function islandsTick(dt) {
    if (!iw) return;
    scanT += dt;
    while (scans.length && scanT >= scans[0]) {
      scans.shift(); const n = PF.splitScene(iw.scene); if (n) PF.lastSplit = (PF.lastSplit || 0) + n;
      if (+G.settings.gfx === 0) PF.shrunk = (PF.shrunk || 0) + PF.shrinkTextures(iw.scene, PF.texMax());
    }
    detailT -= dt;
    if (detailT <= 0 && PF.detail.length && G.camera) { detailT = 0.2; PF.updateDetail(G.camera.position); }
    // fog thick enough that the view-distance edge never shows
    const f = iw.scene.fog, far = G.camera.far;
    if (f && f.isFogExp2) { const need = 1.6 / far; if (f.density < need) f.density = need; }
    else if (f && f.isFog && f.far > far * 0.95) { f.far = far * 0.95; f.near = Math.min(f.near, far * 0.3); }
  }
  function islandsStop() { iw = null; scans = []; scanT = 0; PF.detail = []; }
  const I = VG.Islands = VG.Islands || {};
  I.hooks = I.hooks || [];
  I.hooks.push({ name: 'perf', start: islandsStart, stop: islandsStop, tick: islandsTick });

  // ---------- auto quality ----------
  // aims at 60 fps: render.js dynamic resolution does the fine control (52-58 fps); when that is at its floor and
  // the frame rate still stays under 48 fps for 4 s (or under 30 fps for 3 s, whatever the resolution), the
  // graphics level steps down one notch, at most every 10 s, never back up by itself (VG.Render.aqStep)
  const aq = { slowT: 0, panicT: 0, coolT: 0 };
  let warmT = 0, toastEl = null;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.style.cssText = 'position:fixed;left:50%;top:18%;transform:translateX(-50%);background:rgba(10,14,20,.82);color:#fff;padding:10px 18px;border-radius:10px;font:600 14px system-ui,sans-serif;z-index:60;pointer-events:none;transition:opacity .4s'; document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.style.opacity = '1';
    clearTimeout(toastEl.t); toastEl.t = setTimeout(() => { toastEl.style.opacity = '0'; }, 3500);
  }
  // one step down: Ultra -> High -> Medium -> Low -> Phone (lightest), then nothing
  PF.lower = function () {
    const g = +G.settings.gfx || 0;
    if (g <= 0 && lite()) return false;
    const toLite = g <= 0;
    if (toLite) { G.settings.gfx = 0; G.settings.lite = true; } else G.settings.gfx = g - 1;
    try {
      const s = JSON.parse(localStorage.getItem('fsg.vanguard.settings') || '{}');
      s.gfx = G.settings.gfx; s.lite = !!G.settings.lite; localStorage.setItem('fsg.vanguard.settings', JSON.stringify(s));
    } catch (_) { /* private mode */ }
    const sel = document.getElementById('optGfx'); if (sel) sel.value = selValue();
    VG.safe('perf', () => G.setupRenderer());
    applyFar();
    if (toLite && iw) { scans.push(scanT + 0.5); scans.sort((a, b) => a - b); } // shrink the textures again, to the Phone size
    toast('Graphics lowered to ' + (toLite ? 'Phone' : GFX_NAMES[g - 1]) + ' for smoother play · গ্রাফিক্স কমানো হলো');
    return true;
  };
  PF.auto = !/[?&]noautoperf/.test(location.search) && !navigator.webdriver;
  PF.aq = aq;
  VG.ticks = VG.ticks || [];
  VG.ticks.push(function (dt, real) {
    if (!PF.auto || !G.running || G.paused || document.hidden || !(real > 0)) { aq.slowT = aq.panicT = 0; return; }
    warmT += real; if (warmT < 6) return; // let loading hitches pass
    const R = VG.Render, atFloor = R && R.dynAtFloor ? R.dynAtFloor() : true;
    const step = R && R.aqStep ? R.aqStep(aq, real, G.fps, atFloor) : false;
    if (step && PF.lower()) warmT = 3; // the new level's shaders compile: skip the next 3 s of hitches too
  });
})();
