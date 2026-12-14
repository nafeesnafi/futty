# Gorilla Bahini: realistic graphics and movement (design)

Date: 2026-12-14 · Status: approved by the owner ("do what you think the best and make it realistic";
"I need this level of graphics", with four Modern Warfare 4 screenshots as the quality bar)

## Intent

The owner wants Gorilla Bahini to look and play like a modern AAA shooter: dense, believable streets,
real light and weather, smooth camera and fluid movement (vaulting over cars, climbing). The reference
screenshots show a Korean street in Call of Duty: Modern Warfare 4. We use them as a **quality bar only**.
The game stays original: Chattogram, Bangladesh, with Bangla signboards, CNG auto-rickshaws,
cycle rickshaws, tangled power lines, LPG cylinders and a container port. We copy no map, character,
logo, name or art from that game.

## Goals

- Photographic look: real scanned models and textures (Poly Haven, CC0), image-based lighting from real
  skies, soft sun shadows, filmic tone and grade, motion blur, sun shafts, haze, wet reflective roads in rain.
- Dense environment: city buildings with Bangla shop signs, balconies, water tanks, AC units, power poles
  with sagging cables around and inside the Compound; parked cars, CNGs and rickshaws as cover; clutter,
  decals, weeds, palms; a dock crane over the container yard.
- Dynamic: each match picks a time and weather (morning, noon, golden hour, overcast, rain, night), or the
  player picks it in the menu; online, the host's choice is used by everyone. Wind moves foliage and cables;
  dust drifts; crows fly; eyes adapt between bright yard and dark warehouse.
- Movement: tactical sprint, vault over low cover, mantle/climb onto cars, containers and low roofs, lean
  left/right, smoother acceleration, camera tilt; works with bots and online play.
- Soldiers and first-person weapons look more real: better-shaped gear, camo, gloves, detailed rifles.
- The four campaign missions get the same sky, light, water and detail upgrades.

## Non-goals

- No new map layout for the Compound. Lanes, spawns, cover lines and the bot navigation stay as they are;
  new cover (cars) is added only where it does not block lanes or spawns.
- No third-person or wall-running parkour.
- No external runtime dependencies or build step: the game stays static files with vendored libraries.

## Anti-goals (fails even if it "works")

- Copying Modern Warfare 4 content (its Korean street, signs, characters, masks, logos).
- Phones becoming unplayable: Low must stay smooth; heavy effects live on High/Ultra.
- A broken match: errors in a new module must not stop the game (every new module is optional and guarded).
- Asset licences that are not CC0/MIT/OFL, or assets without a licence file next to them.

## Constraints

- three.js r160 global build (`THREE`), no EffectComposer, no ES modules; addons must be vendored as
  globals. Poly Haven (api.polyhaven.com, dl.polyhaven.org) is now allowed by the environment.
- Graphics presets: Low (phones, no post), Medium, High, new Ultra (strong PCs). Asset size matters:
  textures at 1k (2k only for hero surfaces), models simplified and packed as .glb.
- Online play: lean and weather must sync; the host simulates bots; protocol changes must stay compatible
  within one deployed version.

## Approaches considered

1. **Procedural only** (everything generated in code): no downloads, but cannot reach the reference look;
   boxes stay boxes. Rejected.
2. **Real CC0 assets + engine upgrade** (chosen): scanned Poly Haven models/textures/HDRIs, optimised and
   committed; engine work on lighting, post-processing, weather and movement. Biggest visual jump for the
   effort; keeps the static-site model.
3. **Switch engine** (Babylon.js, PlayCanvas, Unity WebGL): better tooling, but a rewrite of every system,
   breaks online play and the campaign. Rejected.

## Decisions (owner delegated the how)

- Assets: Poly Haven CC0 only (plus OFL Noto Sans Bengali for signs), stored under
  `games/vanguard/assets/`, each with a licence note; models optimised with gltf-transform (simplify,
  1k/512 textures, .glb).
- Sky: real HDRIs per time/weather preset for lighting and reflections, with the sun direction taken from
  the HDRI; a crisp sky background image; rain/wetness/lightning on top.
- Post on Medium+: height fog with sun scattering, sun shafts, auto exposure, camera motion blur, filmic grade,
  sharpening; Ultra adds soft contact-hardening shadows and planar ground reflections when wet; dynamic
  resolution keeps frame rate.
- Movement on the existing player controller: tactical sprint (double-tap sprint), vault/mantle with jump
  near an edge (up to ~2.7 m: cars, containers, low roofs), lean on Q/E (campaign "examine" moves to F,
  FPS counter to the backquote key), synced online.
- Work split across parallel agents, each owning its own files, merged and verified with screenshots.

## Left to the builders

Exact placements, asset picks within budget, shader details, tuning of every value, keeping every preset
smooth, and fixing the existing "almost black" containers and walls.
