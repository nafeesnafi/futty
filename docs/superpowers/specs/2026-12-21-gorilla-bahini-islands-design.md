# Gorilla Bahini: Islands free-roam mode (design)

Date: 2026-12-21 · Status: approved by the owner ("7 big islands, driveable cars and planes and rickshaws,
boats, helicopter, rocket, big buildings that are functional"; "kind of GTA 6 and COD MW2"; earlier standing
instruction "do what you think the best").

## Intent
An open world to explore and fight in: GTA-style freedom (take any vehicle, a living city, trouble escalates)
with Modern Warfare-style gunplay and movement (already in the game). Original content only: a fictional
archipelago in the Bay of Bengal off Chattogram ("Nil Sagar islands"), invented names, no copied maps,
characters, logos, music or story from GTA or Call of Duty.

## Goals
- New menu mode **Islands · Free roam**; Compound deathmatch and the campaign stay unchanged.
- 7 big islands (600 m to 1.6 km each) in a ~5 x 5 km sea: City (high-rises), Port (containers, cranes),
  Airport (runway, hangars), Beach (hotels, piers), Jungle hills with a rocket launch site, Fishing village,
  Army base. City, Port, Airport and Beach joined by bridges; the rest by boat or air.
- Vehicles entered with the examine/use key (F): car, jeep, CNG, cycle rickshaw, speedboat, fishing trawler,
  small plane, helicopter, and a rocket ridden from the launch pad (eject with a parachute). Arcade handling.
- Big enterable buildings: floors, stairs, working lifts, doors, rooftops with helipads. Functional ones:
  hospital (heal), armory (ammo/weapons), garage (spawn a vehicle), safehouse (save position).
- A living world (wave 2): traffic, pedestrians, and a 0-5 trouble level that sends security patrols, then
  army squads, then a helicopter; bots fight with the existing AI.
- Online later: each driver simulates their own vehicle and sends its state; host runs bots/traffic.

## Non-goals (first version)
- No story missions, money economy, character customisation, or realistic flight/driving simulation.

## Constraints
- Same tech as the rest of the game: three.js r160 global build, classic scripts, no runtime build step,
  every module optional and guarded. Reuse VG.Sky, VG.Water, VG.Assets, VG.Signs, VG.City style, VG.Render.
- Performance tiers: view distance by gfx (phones ~400 m); terrain and buildings stream in by distance.
- Player physics gets a terrain hook (`P.groundAt`) so walking works on hills.

## Approaches considered
1. Separate new game: clean but duplicates weapons, movement, sky, net. Rejected.
2. **New mode inside Gorilla Bahini** (chosen): reuses everything built so far; new code lives in
   `games/vanguard/js/islands/`.
3. Replace the Compound with the islands: loses the deathmatch arena. Rejected.

## Left to the builders
Exact island shapes, road layout, vehicle tuning, building interiors, values and budgets within the plan.
