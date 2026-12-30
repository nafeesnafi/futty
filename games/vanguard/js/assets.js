// Asset library: optimised Poly Haven glTF models (CC0) and PBR texture sets, listed in assets/manifest.json
// (written by tools/fetch-assets.js). Every call is failure-safe: a missing file resolves to an empty group or
// null with a console.warn, so dressing code never breaks the game.
//
//   VG.Assets.load('exterior_aircon_unit') -> Promise<THREE.Group>     clone sharing geometry/materials
//   VG.Assets.load('modular_electricity_poles#<part name>')              one top-level part of a kit, centred on x/z
//   VG.Assets.instanced(id, [Matrix4...], {castShadow, receiveShadow})  -> Promise<THREE.Group> of InstancedMeshes
//   VG.Assets.pbr('painted_plaster_wall', 2) -> {map, normalMap, roughnessMap, aoMap|null}
//   VG.Assets.list() -> Promise<[{id, file, tris, size, bbox:{min,max,size}, scale, category, parts?}]>
//   VG.Assets.ready(['old_tyre', ...]) -> Promise (models loaded into the cache)
(function () {
  const VG = (window.VG = window.VG || {});
  if (typeof THREE === 'undefined') return;

  // Asset paths are relative to games/vanguard/; work out where that is from this script's own URL so the
  // library also works from tools/assets-demo.html.
  let BASE = '';
  try {
    const src = document.currentScript && document.currentScript.src;
    if (src) BASE = new URL('../', src).href;
  } catch (e) { /* relative */ }

  const ENV_INTENSITY = 0.7;
  const LEGACY_PBR = { asphalt_02: 1, brick_4: 1, concrete_block_wall_02: 1, corrugated_iron_02: 1, damp_beach_sand: 1 };
  const templates = {}; // id -> Promise<Object3D|null>
  const texLoader = new THREE.TextureLoader();
  const texBase = {};   // url -> Texture (shared Source)
  const pbrCache = {};
  let manifest = null;
  let manifestP = null;

  function url(rel) { return BASE + rel; }
  function warn() { try { console.warn.apply(console, ['[assets]'].concat([].slice.call(arguments))); } catch (e) { /* */ } }
  function maxAniso() {
    const r = VG.Render && VG.Render.renderer;
    return r && r.capabilities ? Math.min(8, r.capabilities.getMaxAnisotropy()) : 8;
  }

  function loadManifest() {
    if (manifestP) return manifestP;
    manifestP = fetch(url('assets/manifest.json'))
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('manifest ' + r.status))))
      .then((m) => { manifest = m; return m; })
      .catch((e) => { warn('manifest unavailable', e.message); manifest = { models: [], pbr: [] }; return manifest; });
    return manifestP;
  }
  loadManifest();

  function entry(id) {
    return manifest && manifest.models.find((m) => m.id === id);
  }

  // Shared material/shadow setup, done once on the template.
  function prepare(root) {
    const aniso = maxAniso();
    root.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (!m || m.userData.vgPrepared) continue;
        m.userData.vgPrepared = true;
        if ('envMapIntensity' in m) m.envMapIntensity = ENV_INTENSITY;
        for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) if (m[k]) m[k].anisotropy = aniso;
        if (m.alphaTest > 0 || m.transparent) {
          // foliage cutouts: hard alpha so shadows and sorting behave
          m.transparent = false; m.alphaTest = Math.max(0.5, m.alphaTest || 0); m.side = THREE.DoubleSide;
          o.castShadow = true;
          o.customDepthMaterial = undefined;
        }
      }
    });
    return root;
  }

  function loadTemplate(id) {
    if (templates[id]) return templates[id];
    templates[id] = loadManifest().then(() => {
      const e = entry(id);
      const file = e ? e.file : 'assets/models/' + id + '/' + id + '.glb';
      if (!THREE.GLTFLoader) { warn('GLTFLoader missing'); return null; }
      return new Promise((resolve) => {
        new THREE.GLTFLoader().load(url(file), (g) => {
          const root = g.scene || (g.scenes && g.scenes[0]);
          if (!root) { warn('empty glTF', id); resolve(null); return; }
          root.name = id;
          root.userData.assetId = id;
          root.updateMatrixWorld(true);
          resolve(prepare(root));
        }, undefined, (err) => { warn('failed to load', id, err && err.message ? err.message : err); resolve(null); });
      });
    });
    return templates[id];
  }

  // 'kit#sel' picks top-level children of a kit and centres them on x/z as one object. sel is a name
  // (raw or three-sanitised), an index, 'prefix*', or a comma list of those. Manifest 'presets' lists good ones.
  function partOf(root, sel) {
    const San = THREE.PropertyBinding ? THREE.PropertyBinding.sanitizeNodeName : (x) => x;
    const picked = [];
    for (const term of sel.split(',').map((t) => t.trim()).filter(Boolean)) {
      if (/^\d+$/.test(term)) { if (root.children[+term]) picked.push(root.children[+term]); continue; }
      const star = term.endsWith('*');
      const t = star ? term.slice(0, -1) : term;
      for (const c of root.children) {
        const n = c.name.trim();
        if (star ? (n.startsWith(t) || n.startsWith(San(t))) : (n === t || n === San(t))) picked.push(c);
      }
    }
    if (!picked.length) return null;
    const g = new THREE.Group();
    const inner = new THREE.Group();
    for (const c of picked) if (inner.children.indexOf(c) < 0) inner.add(c.clone());
    g.add(inner);
    const box = new THREE.Box3().setFromObject(inner);
    inner.position.x -= (box.min.x + box.max.x) / 2;
    inner.position.z -= (box.min.z + box.max.z) / 2;
    return g;
  }

  function resolveObject(id) {
    const hash = id.indexOf('#');
    const base = hash >= 0 ? id.slice(0, hash) : id;
    return loadTemplate(base).then((root) => {
      if (!root) return null;
      if (hash < 0) return root.clone();
      const p = partOf(root, id.slice(hash + 1));
      if (!p) warn('no part', id);
      return p;
    });
  }

  function emptyGroup(id) { const g = new THREE.Group(); g.name = id + ' (missing)'; g.userData.missing = true; return g; }

  function load(id) {
    return resolveObject(String(id)).then((o) => {
      if (!o) return emptyGroup(id);
      const g = new THREE.Group();
      g.name = id; g.userData.assetId = id;
      g.add(o);
      return g;
    }).catch((e) => { warn('load', id, e && e.message); return emptyGroup(id); });
  }

  // One InstancedMesh per sub-mesh; matrices are world (or parent-space) transforms of each copy.
  function instanced(id, matrices, opts) {
    opts = opts || {};
    return resolveObject(String(id)).then((o) => {
      const group = new THREE.Group();
      group.name = id + ' x' + (matrices ? matrices.length : 0);
      if (!o || !matrices || !matrices.length) { if (!o) group.userData.missing = true; return group; }
      o.updateMatrixWorld(true);
      const tmp = new THREE.Matrix4();
      o.traverse((m) => {
        if (!m.isMesh) return;
        const im = new THREE.InstancedMesh(m.geometry, m.material, matrices.length);
        im.name = m.name;
        for (let i = 0; i < matrices.length; i++) im.setMatrixAt(i, tmp.multiplyMatrices(matrices[i], m.matrixWorld));
        im.instanceMatrix.needsUpdate = true;
        im.castShadow = opts.castShadow !== false;
        im.receiveShadow = opts.receiveShadow !== false;
        if (m.customDepthMaterial) im.customDepthMaterial = m.customDepthMaterial;
        im.computeBoundingSphere();
        im.computeBoundingBox && im.computeBoundingBox();
        group.add(im);
      });
      return group;
    }).catch((e) => { warn('instanced', id, e && e.message); return new THREE.Group(); });
  }

  function tex(file, srgb, repeat) {
    let base = texBase[file];
    if (!base) {
      base = texBase[file] = texLoader.load(url(file), () => {
        for (const c of base.userData.clones) c.needsUpdate = true;
      }, undefined, () => warn('texture missing', file));
      base.userData.clones = [];
      base.wrapS = base.wrapT = THREE.RepeatWrapping;
      base.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      base.anisotropy = maxAniso();
    }
    const t = base.clone(); // shares the image Source: one GPU upload per file
    t.userData = {};
    if (Array.isArray(repeat)) t.repeat.set(repeat[0], repeat[1]); else t.repeat.set(repeat, repeat);
    if (base.image && base.image.width) t.needsUpdate = true; else base.userData.clones.push(t);
    return t;
  }

  function hasAO(set) {
    if (LEGACY_PBR[set]) return false;
    const p = manifest && manifest.pbr && manifest.pbr.find((x) => x.id === set);
    return p ? p.maps.indexOf('ao') >= 0 : true;
  }

  // Phone (lightest): only the colour map is downloaded; normal / roughness / AO become 1x1 neutral textures
  // (flat normal, roughness and AO factor 1), so every material keeps the same shape and shader.
  const lite = () => !!(VG.Game && VG.Game.settings && VG.Game.settings.lite);
  function flat(rgb, repeat) {
    const t = new THREE.DataTexture(new Uint8Array([rgb[0], rgb[1], rgb[2], 255]), 1, 1, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true;
    if (Array.isArray(repeat)) t.repeat.set(repeat[0], repeat[1]); else t.repeat.set(repeat, repeat);
    return t;
  }

  function pbr(set, repeat) {
    if (repeat == null) repeat = 1;
    const lo = lite();
    const key = set + '|' + repeat + (lo ? '|lite' : '');
    if (pbrCache[key]) return pbrCache[key];
    const dir = 'assets/pbr/' + set + '/';
    const out = lo ? {
      map: tex(dir + 'diff.jpg', true, repeat),
      normalMap: flat([128, 128, 255], repeat),
      roughnessMap: flat([255, 255, 255], repeat),
      aoMap: hasAO(set) ? flat([255, 255, 255], repeat) : null,
    } : {
      map: tex(dir + 'diff.jpg', true, repeat),
      normalMap: tex(dir + 'nor_gl.jpg', false, repeat),
      roughnessMap: tex(dir + 'rough.jpg', false, repeat),
      aoMap: hasAO(set) ? tex(dir + 'ao.jpg', false, repeat) : null,
    };
    pbrCache[key] = out;
    return out;
  }

  function list() {
    return loadManifest().then((m) => (m.models || []).slice());
  }

  function ready(ids) {
    return Promise.all((ids || []).map((id) => loadTemplate(String(id).split('#')[0]))).then(() => undefined, () => undefined);
  }

  VG.Assets = {
    base: BASE, load, instanced, pbr, list, ready,
    manifest: () => manifest,
    pbrSets: () => loadManifest().then((m) => (m.pbr || []).slice()),
  };
})();
