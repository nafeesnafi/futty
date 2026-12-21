# Gorilla Bahini Islands Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A free-roam Islands mode: 7 islands, enterable buildings, drivable/flyable vehicles, a living world.
**Architecture:** New modules under `games/vanguard/js/islands/` (globals on `VG.Islands`, `VG.Vehicles`,
`VG.Buildings`, `VG.Air`, `VG.Life`), one owner per file, parallel worktrees, orchestrator merges.
**Tech Stack:** three.js r160 global build, plain JS, `node --test`, Playwright screenshots.
**Spec:** `docs/superpowers/specs/2026-12-21-gorilla-bahini-islands-design.md`

## Global Constraints
- Classic scripts only; every module guarded (`if (VG.X && VG.X.fn)`), errors never stop the game.
- Compound, campaign and online deathmatch must behave exactly as before (run `node tools/shot.js` once).
- Original content only; invented place and shop names; no real brands.
- Budgets per frame on gfx 2 (main pass): ≤ 1,500 draw calls, ≤ 3M triangles; gfx 0 ≤ 600 calls, ≤ 800k.
- Deterministic world generation (seeded), identical on every gfx (collision too).

## Review Focus
1. Falling through terrain or out of the world (edges, bridges, building floors) → never; respawn safely if it happens.
2. Entering/exiting vehicles near walls, in water or mid-air → player ends in a valid spot.
3. Long sessions → memory stays bounded as chunks stream in and out.
4. Phones (gfx 0, touch) → mode loads, touch can drive and exit.
5. Starting Compound or campaign after Islands → old scene fully released, no leftovers.

## Shared contracts (all tasks)
- `VG.Islands.heightAt(x, z) -> number` (ground height, sea floor below 0), `VG.Islands.isWater(x, z) -> bool`,
  `VG.Islands.SEA = 0` (sea level y), `VG.Islands.zones: [{id, island, kind, x, z, r}]` (kinds: city, port,
  airport, beach, jungle, village, army, launchpad, runway, helipad, garage, hospital, armory, safehouse),
  `VG.Islands.roads: [{pts:[[x,z],...], width}]`, `VG.Islands.spawn -> {x, y, z, yaw}`.
- `P.groundAt` (physics.js): function (x, z) -> ground y, default 0; the player controller uses it.
- Vehicles: `VG.Vehicles.define(kind, spec)`, `VG.Vehicles.spawn(kind, x, y, z, yaw) -> vehicle`,
  vehicle = `{kind, group, pos, quat, vel, driver, seats, update(dt, input), enter(actor), exit(actor)}`;
  enter/exit with the `use` action (default KeyF); third-person chase camera while driving.
- Buildings: `VG.Buildings.build(scene, gfx, zoneList)`; colliders via `P.add`; lifts call `VG.ticks`.

### Task 0 (orchestrator): scaffold
- [ ] Stubs `js/islands/{world,vehicles,buildings,air,life}.js`, script tags, menu button `#islandsBtn`
  ("ISLANDS · FREE ROAM"); commit.

### Task 1 (agent "world"): islands, terrain, ocean, roads, mode
- [ ] `world.js`: 7 islands (heightmap terrain with beaches/hills, PBR splat: sand, grass, mud, rock, asphalt),
  ocean via VG.Water, roads and 3 bridges, chunked terrain LOD and streaming, sky via VG.Sky, mode start/stop
  wired to `#islandsBtn` (no bots yet), `P.groundAt` hook in physics.js, minimap/radar data, zones list;
  `node --test` for heightAt/isWater/zones determinism; screenshots from ground and air.

### Task 2 (agent "vehicles"): framework + land and sea vehicles
- [ ] `vehicles.js`: framework per contract; arcade car physics on `heightAt` + P boxes (suspension, drift,
  collisions); car, jeep, CNG, cycle rickshaw; boats (speedboat, trawler) on `isWater` with wave bobbing;
  chase camera, speed HUD, engine sounds; own test level behind `?vtest` until the world lands; tests for
  the physics step; screenshots driving and boating.

### Task 3 (agent "buildings"): big functional buildings
- [ ] `buildings.js`: enterable high-rises (8-20 floors) with stairs, lifts, doors, interiors, rooftops and
  helipads; functional hospital, armory, garage, safehouse; placed by zone; own test area behind `?btest`;
  tests for collider layout (every floor reachable); screenshots inside and outside.

### Task 4 (wave 2, agent "air"): plane, helicopter, rocket, parachute
- [ ] `air.js` on the vehicle framework; runway take-off, helipad spawns, rocket launch sequence from the
  launch pad, eject and parachute; tests; screenshots.

### Task 5 (wave 2, agent "life"): NPC behaviour, traffic, pedestrians, police/army response, world simulation
- [ ] `life.js`: traffic on roads, pedestrians on sidewalks (flee), trouble level 0-5 with escalating squads
  and a helicopter, bots using existing AI on local nav; tests; screenshots.

### Task 5b (wave 2, agent "physics"): ragdolls, object interactions, environment
- [ ] Ragdolls for soldiers and pedestrians, pushable/breakable props, exploding barrels and LPG tanks,
  vehicle crash damage, splashes and wind; tests; screenshots.

### Task 7 (wave 3, agent "economy"): money and businesses (owner request 7 + 8)
- [ ] Taka (৳) wallet + HUD, shops (food, weapons, clothes), restaurants (eat to heal), buy property and
  businesses that earn income, ATM, purchase menus, saves; interactive interiors and objects; activities
  (boat race, street cricket, carrom); tests.

### Task 8 (wave 3, agent "map"): map and navigation (owner request 9)
- [ ] Full map screen (M) with islands, roads and landmarks; GPS waypoint with a route along roads shown on
  minimap and ground; discovered-area fog; landmark names in Bangla and English; tests for routing.

### Task 9 (wave 3, agent "gameplay"): missions and progression (owner request 10)
- [ ] Mission system (givers, objectives, markers, rewards), progression (XP, levels, unlocks), unified
  interaction prompts, exploration collectibles; tests.

### Task 6 (orchestrator): integrate, budgets, online sync of vehicles, README, push.
