# Gorilla Bahini: live status

Kept up to date after every merge. Last update: 2026-12-22 (continued in Claude Duet) · Branch `claude/relaxed-wozniak-ka3nip` (pushed)

Plans: realism `docs/superpowers/plans/2026-12-14-gorilla-bahini-realism.md` ·
islands `docs/superpowers/plans/2026-12-21-gorilla-bahini-islands.md`

## Game modes (main menu)
| Mode | Status |
|---|---|
| Campaign · Last Signal (story, separate section) | Upgraded visuals merged; story unchanged |
| Islands · Free roam (GTA 6 / MW2 style) | In progress |
| Deploy vs bots (Compound deathmatch) | Upgraded, merged |
| Play online | Works as before; vehicle sync to do |

## Realism plan: all merged
| Part | Status |
|---|---|
| Asset library (41 scanned props, 15 photo textures, Bangla signs) | ✅ Merged |
| Sky & weather (real skies, rain, night, wet ground) | ✅ Merged |
| Rendering (haze, sunbeams, eye adaptation, motion blur, Ultra) | ✅ Merged |
| Movement (tactical sprint, vault, climb, lean Q/E) | ✅ Merged |
| Weapons & effects (detailed guns, hands, smoke) | ✅ Merged |
| Soldiers (gear, camo, faces, animations) | ✅ Merged |
| Bot guns | ✅ Merged |
| City outside the walls | ✅ Merged |
| Campaign (skies, sea and river water, surge) | ✅ Merged |
| Yard (black containers fixed, shopfronts, cables, vehicles as cover) | ✅ Merged |
| Final check of all presets and missions | ⏳ To do |

## Islands mode
| # | System | Status |
|---|---|---|
| 1 | World: 7 islands, sea, roads, bridges, full airport, AERD space center | ✅ First version: terrain streaming, sea, 3 bridges, roads, runway, trees, radar, mode start/stop |
| 2 | Vehicles: every car, jeep, CNG, rickshaw, microbus, pickup, boat drivable | ✅ First version: 8 kinds parked on every island, drift, slopes, bridges, flooding, crashes, chase camera |
| 3 | Buildings: high-rises with lifts, hospital, armory, garage, safehouse, terminal, tower, hangars, AERD interiors | ✅ First version: 126 city buildings, 12 enterable towers (stairs, lifts, roofs), all functional buildings, port/airport/army/village/beach/AERD (AERD interiors simple) |
| 4 | Audio: Bangla music, radio, place sounds, Chittagonian dialogue | ✅ First version: 4 procedural radio stations (N switches), place ambience, 25 Chittagonian lines with subtitles (need a native speaker check) |
| 5 | Physics: ragdolls, props, explosions, splashes, wind | ✅ First version: verlet ragdolls + firing range at the army base, exploding barrels/LPG, vehicle fires, splashes, tree sway |
| 6 | Air: plane, helicopter, AERD rockets, parachute | ✅ First version: 3 planes (runway take-off/landing), 3 helicopters (airport, army, tower roof), Tara-1 rocket launch, parachute + fall damage |
| 7 | AI: NPCs, pedestrians, traffic, police/army response, world simulation | ✅ First version: left-hand traffic, pedestrians who flee and talk, trouble level 0-5 with police, army squads and an attack helicopter |
| 8 | Economy & interactive world: taka, shops, restaurants, property, activities | ⏳ After buildings |
| 9 | Map & navigation: map screen, GPS routes, minimap, landmarks | ⏳ After world |
| 10 | Gameplay: missions, XP, progression, collectibles | ⏳ Last |
| 11 | Online sync for vehicles; integration and budgets | ⏳ Last |

## Known issues
- Islands AI: no traffic lights or overtaking; police can snag on building corners; the attack helicopter flies a fixed orbit; aircraft in flight can't be shot.
- Islands: driven vehicles can't be shot yet; rickshaw can't climb steep hills; bullets don't pass windows; lift from a middle floor only goes down; speech is standard Bangla.
- Voices speak standard Bangla (no Chittagonian accent available); record lines into `assets/voice/` to replace them.
- Cars and CNGs are fairly blocky; rain doubles drawing cost (reflections).
- Mission 2 is heavy to draw; Mission 4 looks washed out toward the sun.

## How to continue
Say "continue the Gorilla Bahini plan". Next: economy (8), map (9), gameplay (10), online sync (11).

## How to test Islands
Menu → ISLANDS · FREE ROAM. F near a vehicle or door to use it, W/S/A/D drive, Space handbrake, R horn, N next radio station. Hospital heals, armory refills ammo, garage spawns a vehicle, safehouse saves your spot. Firing range with dummies at the army base (south island). Planes at the airport (Shift/C throttle, W/S pitch, A/D bank), helicopters (Space/Shift up, C down), the rocket at the AERD pad on the jungle island; F or Space opens the parachute.
