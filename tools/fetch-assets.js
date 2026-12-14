#!/usr/bin/env node
// Gorilla Bahini asset fetcher: downloads a curated set of CC0 models and PBR textures from Poly Haven
// and writes optimised files into games/vanguard/assets/ plus assets/manifest.json.
//
//   node tools/fetch-assets.js            # everything
//   node tools/fetch-assets.js models     # only models
//   node tools/fetch-assets.js pbr        # only texture sets
//   ONLY=old_tyre,lifebuoy node tools/fetch-assets.js models
//
// Build-time tools (@gltf-transform, meshoptimizer, sharp) are installed on first run into TOOLDIR
// (default: <os tmpdir>/vg-asset-tools), never into the repository. Nothing here runs in the game.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execSync, spawnSync } = require('child_process');
// Node's built-in fetch only honours HTTPS_PROXY with NODE_USE_ENV_PROXY=1 (Node >= 22.21): re-run with it.
if ((process.env.HTTPS_PROXY || process.env.https_proxy) && !process.env.NODE_USE_ENV_PROXY) {
  const r = spawnSync(process.execPath, process.argv.slice(1), { stdio: 'inherit', env: Object.assign({}, process.env, { NODE_USE_ENV_PROXY: '1' }) });
  process.exit(r.status == null ? 1 : r.status);
}
const { createRequire } = require('module');

const ROOT = path.resolve(__dirname, '..', 'games', 'vanguard');
const OUT_MODELS = path.join(ROOT, 'assets', 'models');
const OUT_PBR = path.join(ROOT, 'assets', 'pbr');
const MANIFEST = path.join(ROOT, 'assets', 'manifest.json');
const TOOLDIR = process.env.TOOLDIR || path.join(os.tmpdir(), 'vg-asset-tools');
const CACHE = path.join(TOOLDIR, 'cache');
const PKGS = ['@gltf-transform/core@4', '@gltf-transform/functions@4', '@gltf-transform/extensions@4', 'meshoptimizer', 'sharp'];

// id: [triangle budget, texture size, category, note]
const MODELS = {
  exterior_aircon_unit: [15000, 1024, 'wall', 'split AC outdoor unit; hang on facades'],
  modular_electricity_poles: [40000, 1024, 'street', 'kit of concrete/wood poles with insulators; see parts'],
  modular_electric_cables: [15000, 512, 'street', 'kit of hanging cable spans; see parts'],
  rollershutter_door: [15000, 1024, 'shop', 'shop shutter (door size)'],
  rollershutter_window_01: [15000, 512, 'shop', 'window shutter'],
  rollershutter_window_02: [15000, 512, 'shop', 'window shutter'],
  rollershutter_window_03: [15000, 512, 'shop', 'window shutter'],
  street_lamp_01: [15000, 512, 'street', 'street light pole'],
  street_lamp_02: [15000, 512, 'street', 'street light pole'],
  concrete_road_barrier_02: [15000, 1024, 'street', 'jersey barrier, cover'],
  metal_trash_can: [15000, 512, 'street', 'bin'],
  water_manhole_cover: [15000, 512, 'street', 'manhole, flat on ground'],
  utility_box_01: [15000, 512, 'street', 'electric cabinet'],
  utility_box_02: [15000, 512, 'street', 'electric cabinet'],
  security_light: [15000, 512, 'wall', 'wall flood light'],
  old_tyre: [15000, 512, 'clutter', 'tyre'],
  overhead_crane: [40000, 1024, 'yard', 'gantry crane'],
  small_lpg_tank: [15000, 512, 'clutter', 'LPG cylinder'],
  propane_tank: [15000, 512, 'clutter', 'gas tank'],
  portable_generator: [15000, 512, 'clutter', 'generator'],
  Barrel_01: [15000, 512, 'clutter', 'oil drum'],
  barrel_03: [15000, 512, 'clutter', 'oil drum'],
  cardboard_box_01: [15000, 512, 'clutter', 'carton'],
  plastic_crate_03: [15000, 512, 'clutter', 'plastic crate'],
  hand_truck: [15000, 512, 'clutter', 'hand trolley'],
  metal_jerrycan: [15000, 512, 'clutter', 'jerrycan'],
  wooden_crate_02: [15000, 512, 'clutter', 'wooden crate (no pallet on Poly Haven)'],
  industrial_pastic_container: [15000, 512, 'clutter', 'IBC tank'],
  modular_metal_gutter: [15000, 512, 'wall', 'kit of gutter/downpipe parts; see parts'],
  modular_airduct_rectangular_01: [15000, 512, 'wall', 'kit of duct parts; see parts'],
  caged_hanging_light: [15000, 512, 'shop', 'hanging bulb cage'],
  flood_lights: [15000, 512, 'yard', 'flood light mast head'],
  covered_car: [15000, 1024, 'vehicle', 'car under tarp'],
  lifebuoy: [15000, 512, 'yard', 'quay lifebuoy'],
  modular_chainlink_fence: [15000, 512, 'yard', 'kit of fence parts; see parts'],
  pachira_aquatica_01: [15000, 512, 'plant', 'potted tree'],
  shrub_02: [15000, 512, 'plant', 'shrub'],
  shrub_04: [15000, 512, 'plant', 'shrub'],
  weed_plant_02: [6000, 512, 'plant', 'weeds for cracks'],
  fern_02: [15000, 512, 'plant', 'fern'],
  potted_plant_02: [15000, 512, 'plant', 'potted plant'],
};

// Useful selectors for VG.Assets.load('<id>#<selector>') on files that hold several variants or a kit.
const PRESETS = {
  modular_electricity_poles: ['preset_01*', 'preset_02*', 'preset_03*', 'pole_large', 'transformer_01'],
  exterior_aircon_unit: ['exterior_aircon_unit', 'exterior_aircon_unit_rusted'],
  rollershutter_door: ['rollershutter_door', 'rollershutter_door_graffiti'],
  rollershutter_window_01: ['rollershutter_window_01', 'rollershutter_window_01_graffiti'],
  rollershutter_window_02: ['rollershutter_window_02', 'rollershutter_window_02_graffiti'],
  rollershutter_window_03: ['rollershutter_window_03', 'rollershutter_window_03_graffiti'],
  metal_trash_can: ['metal_trash_can,metal_trash_can_lid,metal_trash_can_handle_left,metal_trash_can_handle_right', 'metal_trash_can_rust*'],
  shrub_02: ['shrub_02_a', 'shrub_02_b', 'shrub_02_c', 'shrub_02_d'],
  fern_02: ['fern_02_a', 'fern_02_b', 'fern_02_c', 'fern_02_d'],
  weed_plant_02: ['weed_plant_02_a*', 'weed_plant_02_b*', 'weed_plant_02_c*', 'weed_plant_02_d*', 'weed_plant_02_e*'],
  pachira_aquatica_01: ['pachira_aquatica_01_bark_a,pachira_aquatica_01_leaves_a', 'pachira_aquatica_01_bark_b,pachira_aquatica_01_leaves_b',
    'pachira_aquatica_01_bark_c,pachira_aquatica_01_leaves_c', 'pachira_aquatica_01_bark_d,pachira_aquatica_01_leaves_d'],
  modular_chainlink_fence: ['modular_chainlink_fence_door_gate'],
  wooden_crate_02: ['wooden_crate_02_crate,wooden_crate_02_lid'],
};

// set: [repeat hint in metres per tile, note]
const PBR = {
  painted_plaster_wall: [3, 'painted plaster wall'],
  yellow_plaster_02: [3, 'weathered yellow plaster'],
  peeling_painted_wall: [3, 'peeling painted wall'],
  painted_concrete: [3, 'painted concrete'],
  dirty_concrete: [4, 'stained concrete floor'],
  worn_patterned_pavers: [3, 'pavement tiles'],
  worn_asphalt: [4, 'old asphalt'],
  rusty_metal_02: [2, 'rusty metal'],
  rusty_painted_metal: [2, 'painted metal, rust patches'],
  rusty_corrugated_iron: [2, 'corrugated rusty sheet'],
  weathered_planks: [2, 'worn wood planks'],
  brown_mud_dry: [4, 'mud / dirt ground'],
  terrazzo_tiles: [2, 'terrazzo floor'],
  clay_roof_tiles_02: [3, 'roof tiles'],
  rusted_shutter: [3, 'rusted shop shutter'],
};

function tools() {
  const req = createRequire(path.join(TOOLDIR, 'index.js'));
  try { req.resolve('@gltf-transform/functions'); req.resolve('sharp'); req.resolve('meshoptimizer'); } catch (e) {
    fs.mkdirSync(TOOLDIR, { recursive: true });
    if (!fs.existsSync(path.join(TOOLDIR, 'package.json'))) fs.writeFileSync(path.join(TOOLDIR, 'package.json'), '{"private":true}');
    console.log('installing build tools into', TOOLDIR);
    execSync('npm i --no-audit --no-fund ' + PKGS.join(' '), { cwd: TOOLDIR, stdio: 'inherit' });
  }
  return {
    core: req('@gltf-transform/core'), fn: req('@gltf-transform/functions'),
    ext: req('@gltf-transform/extensions'), mo: req('meshoptimizer'), sharp: req('sharp'),
  };
}

async function getJSON(url) {
  const r = await fetch(url, { headers: { 'User-Agent': 'vg-asset-fetch' } });
  if (!r.ok) throw new Error(url + ' -> ' + r.status);
  return r.json();
}
async function download(url, dest) {
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) return;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'vg-asset-fetch' } });
      if (!r.ok) throw new Error(url + ' -> ' + r.status);
      fs.writeFileSync(dest, Buffer.from(await r.arrayBuffer()));
      return;
    } catch (e) { if (i === 2) throw e; }
  }
}

function license(id, kind) {
  return 'CC0 1.0 Universal (public domain dedication)\n' +
    'Source: Poly Haven, https://polyhaven.com/a/' + id + '\n' +
    'Kind: ' + kind + '. Optimised for Gorilla Bahini by tools/fetch-assets.js (simplified, textures resized/re-encoded).\n' +
    'https://creativecommons.org/publicdomain/zero/1.0/\n';
}

function countTris(doc) {
  let n = 0;
  for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) {
    const idx = p.getIndices(); const pos = p.getAttribute('POSITION');
    if (p.getMode() !== 4) continue;
    n += (idx ? idx.getCount() : pos.getCount()) / 3;
  }
  return Math.round(n);
}
function nodeTris(node) {
  let n = 0;
  node.traverse((c) => {
    const m = c.getMesh(); if (!m) return;
    for (const p of m.listPrimitives()) { const idx = p.getIndices(); n += (idx ? idx.getCount() : p.getAttribute('POSITION').getCount()) / 3; }
  });
  return Math.round(n);
}
const r3 = (v) => v.map((x) => Math.round(x * 1000) / 1000);

async function processModel(T, id, spec) {
  const [budget, texSize, category, note] = spec;
  const { NodeIO } = T.core;
  const { dedup, weld, simplify, prune, getBounds, textureCompress } = T.fn;
  const files = await getJSON('https://api.polyhaven.com/files/' + id);
  const g = files.gltf && (files.gltf['1k'] || files.gltf['2k']);
  if (!g) throw new Error('no gltf for ' + id);
  const dir = path.join(CACHE, 'models', id);
  const gltfPath = path.join(dir, id + '.gltf');
  await download(g.gltf.url, gltfPath);
  for (const [rel, f] of Object.entries(g.gltf.include || {})) await download(f.url, path.join(dir, rel));

  const io = new NodeIO().registerExtensions(T.ext.ALL_EXTENSIONS);
  const doc = await io.read(gltfPath);
  const srcTris = countTris(doc);
  await doc.transform(dedup(), weld());
  await T.mo.MeshoptSimplifier.ready;
  let tris = countTris(doc);
  let err = 0.002;
  while (tris > budget && err < 0.5) {
    const ratio = Math.max(0.01, (budget / tris) * 0.95);
    await doc.transform(simplify({ simplifier: T.mo.MeshoptSimplifier, ratio, error: err }));
    tris = countTris(doc);
    err *= 2.5;
  }
  // Alpha-tested materials keep PNG colour (leaf cutouts); everything else becomes JPEG.
  const alphaTex = new Set();
  for (const m of doc.getRoot().listMaterials()) if (m.getAlphaMode() !== 'OPAQUE' && m.getBaseColorTexture()) alphaTex.add(m.getBaseColorTexture());
  const alphaNames = [];
  doc.getRoot().listTextures().forEach((t, i) => { if (alphaTex.has(t)) { t.setName(t.getName() || 'alpha' + i); alphaNames.push(t); } });
  for (const t of doc.getRoot().listTextures()) {
    const img = t.getImage(); if (!img) continue;
    const isAlpha = alphaTex.has(t);
    let s = T.sharp(Buffer.from(img)).resize(texSize, texSize, { fit: 'inside', withoutEnlargement: true });
    const out = isAlpha ? await s.png({ compressionLevel: 9, palette: true, quality: 90 }).toBuffer()
      : await s.jpeg({ quality: 78, mozjpeg: true }).toBuffer();
    t.setImage(out); t.setMimeType(isAlpha ? 'image/png' : 'image/jpeg');
    const u = t.getURI(); if (u) t.setURI(u.replace(/\.(png|jpe?g)$/i, isAlpha ? '.png' : '.jpg'));
  }
  await doc.transform(prune());
  // single buffer for a clean .glb
  const root = doc.getRoot(); const buf = root.listBuffers()[0];
  for (const a of root.listAccessors()) a.setBuffer(buf);
  root.listBuffers().slice(1).forEach((b) => b.dispose());

  const outDir = path.join(OUT_MODELS, id);
  fs.mkdirSync(outDir, { recursive: true });
  const glb = await io.writeBinary(doc);
  fs.writeFileSync(path.join(outDir, id + '.glb'), glb);
  fs.writeFileSync(path.join(outDir, 'LICENSE.txt'), license(id, 'model'));

  const scene = root.getDefaultScene() || root.listScenes()[0];
  const b = getBounds(scene);
  const size = [0, 1, 2].map((i) => b.max[i] - b.min[i]);
  const entry = {
    id, file: 'assets/models/' + id + '/' + id + '.glb', tris, srcTris, size: glb.byteLength,
    bbox: { min: r3(b.min), max: r3(b.max), size: r3(size) }, scale: 1, category, note,
    source: 'https://polyhaven.com/a/' + id, license: 'CC0-1.0',
  };
  const tops = scene.listChildren();
  if (tops.length > 1) {
    entry.parts = tops.map((n) => {
      const nb = getBounds(n);
      return { name: n.getName(), tris: nodeTris(n), size: r3([0, 1, 2].map((i) => nb.max[i] - nb.min[i])), center: r3([0, 1, 2].map((i) => (nb.max[i] + nb.min[i]) / 2)) };
    });
  }
  return entry;
}

async function processPBR(T, id, spec) {
  const files = await getJSON('https://api.polyhaven.com/files/' + id);
  const pick = { diff: files.Diffuse, nor_gl: files.nor_gl, rough: files.Rough, ao: files.AO };
  const outDir = path.join(OUT_PBR, id);
  fs.mkdirSync(outDir, { recursive: true });
  const maps = [];
  let bytes = 0;
  for (const [name, f] of Object.entries(pick)) {
    if (!f || !f['1k'] || !f['1k'].jpg) continue;
    const src = path.join(CACHE, 'pbr', id, name + '.jpg');
    await download(f['1k'].jpg.url, src);
    const size = name === 'diff' || name === 'nor_gl' ? 1024 : 512;
    const out = await T.sharp(src).resize(size, size, { fit: 'inside' }).jpeg({ quality: name === 'nor_gl' ? 85 : 78, mozjpeg: true }).toBuffer();
    fs.writeFileSync(path.join(outDir, name + '.jpg'), out);
    bytes += out.length; maps.push(name);
  }
  fs.writeFileSync(path.join(outDir, 'LICENSE.txt'), license(id, 'texture set'));
  return { id, dir: 'assets/pbr/' + id + '/', maps, size: bytes, repeat: spec[0], note: spec[1], source: 'https://polyhaven.com/a/' + id, license: 'CC0-1.0' };
}

async function main() {
  const what = process.argv[2] || 'all';
  const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
  const T = tools();
  let manifest = { models: [], pbr: [] };
  if (fs.existsSync(MANIFEST)) manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
  const upsert = (list, e) => { const i = list.findIndex((x) => x.id === e.id); if (i >= 0) list[i] = e; else list.push(e); };
  if (what === 'all' || what === 'models') {
    for (const [id, spec] of Object.entries(MODELS)) {
      if (only && !only.includes(id)) continue;
      try {
        const e = await processModel(T, id, spec);
        upsert(manifest.models, e);
        console.log('model', id, e.srcTris, '->', e.tris, 'tris', (e.size / 1024).toFixed(0) + 'KB', e.bbox.size.join('x') + 'm');
      } catch (e) { console.warn('FAILED model', id, e.message); }
    }
  }
  if (what === 'all' || what === 'pbr') {
    for (const [id, spec] of Object.entries(PBR)) {
      if (only && !only.includes(id)) continue;
      try {
        const e = await processPBR(T, id, spec);
        upsert(manifest.pbr, e);
        console.log('pbr', id, e.maps.join(','), (e.size / 1024).toFixed(0) + 'KB');
      } catch (e) { console.warn('FAILED pbr', id, e.message); }
    }
  }
  manifest.models.sort((a, b) => a.id.localeCompare(b.id));
  manifest.pbr.sort((a, b) => a.id.localeCompare(b.id));
  for (const m of manifest.models) if (PRESETS[m.id]) m.presets = PRESETS[m.id];
  manifest.generated = 'tools/fetch-assets.js';
  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1) + '\n');
  const mt = manifest.models.reduce((s, m) => s + m.size, 0), pt = manifest.pbr.reduce((s, m) => s + m.size, 0);
  console.log('TOTAL models', (mt / 1048576).toFixed(1) + 'MB', manifest.models.length, '| pbr', (pt / 1048576).toFixed(1) + 'MB', manifest.pbr.length);
}
main().catch((e) => { console.error(e); process.exit(1); });
