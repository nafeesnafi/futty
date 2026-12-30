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
| 1 | World: 7 islands, sea, roads, bridges, full airport, AERD space center | ✅ Islands named after the divisions as in Mustafa City: Chattogram (capital), Dhaka (airport + AERD), Sylhet (tea hills), Rajshahi (paddies, mango orchard), Khulna (port, mangroves, cement mill), Barishal (fishing village, floating market), Rangpur (bazaar, rail yard, cantonment); bridges to every island, bilingual welcome signs |
| 2 | Vehicles: every car, jeep, CNG, rickshaw, microbus, pickup, boat drivable | ✅ First version: 8 kinds parked on every island, drift, slopes, bridges, flooding, crashes, chase camera |
| 3 | Buildings: high-rises with lifts, hospital, armory, garage, safehouse, terminal, tower, hangars, AERD interiors | ✅ First version: 126 city buildings, 12 enterable towers (stairs, lifts, roofs), all functional buildings, port/airport/army/village/beach/AERD (AERD interiors simple) |
| 4 | Audio: Bangla music, radio, place sounds, Chittagonian dialogue | ✅ First version: 4 procedural radio stations (N switches), place ambience, 25 Chittagonian lines with subtitles (need a native speaker check) |
| 5 | Physics: ragdolls, props, explosions, splashes, wind | ✅ First version: verlet ragdolls + firing range at the army base, exploding barrels/LPG, vehicle fires, splashes, tree sway |
| 6 | Air: plane, helicopter, AERD rockets, parachute | ✅ First version: 3 planes, 3 helicopters, Tara-1 rocket, parachute + fall damage |
| 7 | AI: NPCs, pedestrians, traffic, police/army response, world simulation | ✅ First version: left-hand traffic, pedestrians, trouble level 0-5 (police, army, attack helicopter) |
| 8 | Economy & interactive world: taka, shops, restaurants, property, activities | ✅ First version: wallet, 23 shops, ATMs, 5 properties with income, boat race, street cricket (no carrom yet) |
| 9 | Map & navigation: map screen, GPS routes, minimap, landmarks | ✅ Full map (M), A* GPS with reroute, minimap, fog and discovery |
| 10 | Gameplay: missions, XP, progression, collectibles | ✅ First version: 11 missions, levels 1–20 with unlocks, 50 Shapla badges |
| 11 | Online sync for vehicles; integration and budgets | ✅ First version: online Islands free roam for 2–4 players, driver-owned vehicle sync; traffic, people and money stay per player |

## Known issues
- Islands: driven vehicles can't be shot yet; rickshaw can't climb steep hills; bullets don't pass windows; speech is standard Bangla.
- Voices speak standard Bangla (no Chittagonian accent available); record lines into `assets/voice/` to replace them.
- Voice line 48 (boatman, recorded): still says the old port name "Bandar Char" (now Khulna); re-record it to rename. Five computer-voice lines that named old places now fall back to the system voice until `tools/gen-voices.js` is run again.
- Cars and CNGs are fairly blocky; rain doubles drawing cost (reflections).
- Mission 2 is heavy to draw; Mission 4 looks washed out toward the sun.

## How to continue
Say "continue the Gorilla Bahini plan". Every Islands system has a first version. Next: polish and playtesting (carrom, shared traffic online, native-speaker check of the Chittagonian lines).

## How to test Islands
Menu → ISLANDS · FREE ROAM. F near a vehicle or door to use it, W/S/A/D drive, Space handbrake, R horn, N next radio station. Hospital heals, armory refills ammo, garage spawns a vehicle and repairs a damaged one parked in front (mechanic beside the door), safehouse saves your spot. In a tower's lift, F opens the floor panel: G, 1-9, R or tap a floor. Downtown shopfronts sell over the counter (grocery, sweets, pharmacy, tea, rice hotel). An apartment tower's caretaker (lobby desk) rents flat 1A for 30 minutes or sells it; its bed sleeps, saves your spot and opens the wardrobe. Firing range with dummies at the Rangpur cantonment (north island).
