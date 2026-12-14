# Gorilla Bahini Realism Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Gorilla Bahini look and move like a modern AAA shooter (Chattogram setting) using real CC0 assets and engine upgrades.

**Architecture:** Each workstream owns its own files (new modules are guarded globals under `window.VG`); shared files get small hook points in Task 0. Agents work in parallel git worktrees and commit there; the orchestrator merges, integrates and verifies with headless screenshots.

**Tech Stack:** three.js r160 global build (vendored), plain browser JS, Poly Haven CC0 assets, gltf-transform (dev only, via npx), Playwright + SwiftShader for screenshots, `node --test` for pure logic.

**Spec:** `docs/superpowers/specs/2026-12-14-gorilla-bahini-realism-design.md`

## Global Constraints

- No build step, no ES modules at runtime: every file is a classic `<script>` using globals `THREE` and `VG`.
- Every new module is optional: game code calls it only behind `if (VG.X && VG.X.fn)`; a throw inside a module must be caught and logged, never stop a match.
- Assets: Poly Haven CC0 (or OFL font) only, under `games/vanguard/assets/<kind>/<id>/` with a `LICENSE.txt`; textures 1k (2k only for hero surfaces), models `.glb`, total new assets ≤ 60 MB.
- Presets: `gfx` 0 Low (phones, no post), 1 Medium, 2 High, 3 Ultra. Low must keep working and stay light.
- Original content only: no Modern Warfare names, logos, signs, characters; Bangla text and brands are invented.
- Do not change Compound collision layout, lanes or spawns except new cover that keeps `P.fits` true at every spawn and leaves lanes ≥ 3 m wide.
- Agents never push, never switch branches in the main checkout, and commit only inside their own worktree.

## Review Focus

1. A new asset fails to load (404, slow network) → the level still builds with procedural fallbacks; no console `pageerror`.
2. Online match between players with different `gfx` → same weather, same cover/collision, lean visible to others.
3. Phone (touch, gfx 0) → new movement reachable by touch, frame cost not raised by High-only effects.
4. Campaign missions (night, overcast, dusk, sea surge) → still play start to finish with new sky/water; night vision and flashlight still work.
5. Settings saved by older builds (no `wx`, `gfx` ≤ 2, saved key binds with `use: KeyE`) → load without conflicts.

Each workstream's verification step covers the lines it owns (assets: 1; sky/net: 2; movement: 3, 5; campaign: 4).

---

### Task 0: Scaffold hooks (orchestrator)

**Files:** Modify `games/vanguard/index.html`, `js/game.js`, `js/map.js`, `js/net.js`; create stubs `js/sky.js`, `js/matfx.js`, `js/render.js`, `js/assets.js`, `js/signs.js`, `js/city.js`, `js/detail.js`, `js/water.js`, `js/lib/gltf-loader.js`, `js/lib/rgbe-loader.js`; add `tools/shot.js` (screenshot harness).

**Produces:**
- `VG.ticks: Array<(dt:number, real:number, G) => void>` run every unpaused frame before rendering.
- `G.settings.wx` ∈ `random|morning|noon|golden|overcast|rain|night`; `G.resolveWx(choice) -> concrete preset`; online `start` message carries `wx`; `G.wx` holds the preset of the current match.
- Hooks: `VG.Sky.setupCompound(scene, G)` (once, replaces old sky/sun/fog/hemi; must set `G.sun`), `VG.Sky.applyWeather(scene, G, wx)` (every match), `VG.City.buildCompound(scene, gfx, bounds)`, `VG.Detail.buildCompound(scene, gfx, bounds, kit)` (inside `Map.build`, before nav), old skyline skipped when `VG.City.replacesSkyline`.
- Menu: Graphics gets `Ultra` (3); new select `optWx`.
- `node tools/shot.js <label> [gfx] [compound|m1..m4] [root]` writes `tools/shots/<label>-*.png` and prints errors and `renderer.info`.

- [ ] Steps: add hooks and stubs; run `node tools/shot.js scaffold 2 compound` → same picture as before, `page errors: none` apart from known 404 favicon; commit.

### Task 1: Sky, weather and material weathering (agent "sky")

**Files:** `js/sky.js`, `js/matfx.js`, `js/lib/rgbe-loader.js`, `assets/sky/*`.
**Interfaces:** implements Task 0 Sky hooks; `VG.Sky.setupLevel(scene, {preset, center:[x,z], shadows:bool}) -> {sun, hemi}` for the campaign; publishes `VG.Sky.state = {sunDir:Vector3, sunColor:Color, sunIntensity, fogColor:Color, fogDensity, wet:0..1, night:bool, exposure}` (updated per frame). `VG.MatFX.patchScene(scene)` patches standard materials once (wetness, cloud shadows, ground dirt gradient, tiling break-up) and is idempotent.
- [ ] One HDRI per preset (1k `.hdr` for IBL + ≤ 4k `.jpg` background), sun direction from the HDRI's brightest region, presets tuned so no surface is near-black; rain particles + lightning + wet roads; `node --test` for `resolveWx`/sun-extraction helpers; screenshots of all 7 presets on Compound; commit.

### Task 2: Rendering and post (agent "render")

**Files:** `js/post.js`, `js/render.js` (shadows, reflections, dynamic resolution), `setupRenderer()` in `js/game.js` only.
**Interfaces:** reads `VG.Sky.state` when present (falls back to `G.sun`/`scene.fog`). `VG.Render.update(dt, G)` registered in `VG.ticks`.
- [ ] Height fog with sun scattering, sun shafts, auto exposure, camera motion blur (world only, not the gun), filmic grade, sharpening; Ultra: PCSS soft shadows, camera-following shadow frustum, planar ground reflection when `wet > 0.2`; dynamic resolution toward 60 fps; screenshots per preset; commit.

### Task 3: Movement (agent "move")

**Files:** `js/player.js`, `js/physics.js`, `js/touch.js`, `js/audio.js`, `css/style.css`, ACTIONS/help/input region of `js/game.js`, `me` state + remote apply in `js/net.js`.
**Interfaces:** `player.lean ∈ [-1,1]`; remote actors get `.lean` from net; `P.ledgeAt(x, y, z, dirX, dirZ, maxH) -> {top:number, thick:number}|null`.
- [ ] Tactical sprint (double-tap sprint, ~3 s, recharge), vault (obstacle ≤ 1.3 m, thin) and mantle/climb (top ≤ 2.7 m) on jump, lean Q/E with wall check, smoother accel/decel, strafe tilt; binds: leanL `KeyQ`, leanR `KeyE`, use → `KeyF`, fps → `Backquote`, migrate saved conflicts; touch buttons; `node --test` for `ledgeAt` and bind migration; commit.

### Task 4: Soldiers (agent "soldiers")

**Files:** `js/bots.js` only. **Interfaces:** uses `actor.lean` for upper-body tilt.
- [ ] More realistic soldier models (proportions, helmet cover, plate carrier, pouches, gloves, boots, procedural camo, PBR) and smoother walk/run/aim animations; same hitboxes; draw calls per soldier ≤ current; screenshots; commit.

### Task 5: Weapons and effects (agent "weapons")

**Files:** `js/weapons.js`, `js/fx.js`.
- [ ] Detailed M4A1/MP5/AX-50 view models with gloved hands and sleeves, same `buildViewModel` return shape and ADS alignment; soft lit smoke for muzzle/impacts/explosions, better impacts and shells; screenshots incl. ADS; commit.

### Task 6: Asset library (agent "assets")

**Files:** `js/assets.js`, `js/signs.js`, `js/lib/gltf-loader.js`, `assets/models/*`, `assets/pbr/*`, `assets/fonts/*`, `assets/manifest.json`, `tools/fetch-assets.js`.
**Produces:** `VG.Assets.load(id) -> Promise<THREE.Group>` (cached, clone per call), `VG.Assets.instanced(id, matrices) -> Promise<THREE.Group>`, `VG.Assets.pbr(set, repeat) -> {map, normalMap, roughnessMap, aoMap}`, `VG.Signs.texture({bn, en, bg, fg, style}) -> THREE.CanvasTexture` (Noto Sans Bengali).
- [ ] Curated urban/port kit (AC units, poles+cables, shutters, lamps, barriers, bins, manholes, utility boxes, crane, LPG, generator, crates, pallets, plants, tyres) simplified to ≤ 15k tris each, ~12 PBR sets (plaster, painted concrete, paving, wet asphalt, rusty/painted metal, wood, mud, tiles); demo page `tools/assets-demo.html` renders all; commit.

### Task 7 (after 1 + 6 merged): Compound environment (agents "yard" and "city")

- "yard": `js/map.js` materials (fix near-black), container detail, `js/detail.js` (cars/CNGs/rickshaws as cover with collision, shopfronts and signs on the alley, cables, AC units, crane, clutter, decals, weeds/palms with wind, crows, dust).
- "city": `js/city.js` (Chattogram buildings outside the walls with windows, balconies, signs, water tanks, poles/cables, palms; night windows) with `VG.City.replacesSkyline = true`.
- [ ] Screenshots of the five Compound views per agent; spawns still fit; commit.

### Task 8 (after 1 + 6 merged): Campaign (agent "campaign")

**Files:** `js/campaign.js`, `js/water.js`.
- [ ] Missions use `VG.Sky.setupLevel`; realistic water (normals, fresnel, env reflection, foam, surge); dressing with library assets; each mission screenshot; commit.

### Task 9: Integrate and verify (orchestrator)

- [ ] Merge branches, resolve conflicts, run `tools/shot.js` for all presets and missions, check errors and `renderer.info`, fix, update README, push.
