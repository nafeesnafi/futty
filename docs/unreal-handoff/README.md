# Gorilla Bahini: Unreal Engine 5 build kit

Everything a new chat needs to rebuild **Gorilla Bahini** (the browser game in `nafeesnafi/futty`, folder
`games/vanguard`) as a realistic open-world shooter in **Unreal Engine 5** (written for 5.5+; use your
installed version, e.g. 5.9).

Files in this folder:
- `README.md`: this plan (paste it into the new chat first)
- `montasir-mustafa.jpg`: **the only photo of the owner to use in the game**
- `voice-script.md` and `voice-lines.json`: the 56 spoken lines (Chittagonian and Bangla) with meanings

---

## 0. Read this first: honest expectations

- **"GTA 6 quality in 2 to 3 hours" is not possible**, not with any tool or team size. GTA 6 is years of work by
  thousands of people. What *is* realistic tonight, using free high-end Epic content (City Sample, MetaHumans,
  Megascans), is a **playable, very good-looking vertical slice**:
  - one detailed Chittagong city district plus simpler outer islands
  - drivable cars, walking, shooting and a few NPCs
  - Lumen, Nanite and Megascans make it look photoreal at a glance

  Plan for the full game to take weeks of evenings.
- Unreal assets (`.uasset`, `.umap`) are binary. Two people or agents editing the same file will **destroy each
  other's work**. Parallel work only stays safe with these three rules:
  1. Each role owns its own plugin or folder.
  2. Code lives in C++ and Python editor scripts, and Blueprints stay thin.
  3. World Partition with One File Per Actor is on, so level edits don't collide.
- Big downloads (City Sample is about 100 GB, plus Megascans and MetaHumans) take time. **Start the downloads
  before anything else.**
- Don't use real brands (car makers, logos), copied GTA or Call of Duty content, or anyone else's likeness.
  The owner's own photo (below) is allowed, by his request.

---

## 1. The game (what to build)

**Name:** Gorilla Bahini: Nil Sagar *(Bangladesh open world; genre references: GTA-style free roam plus Modern
Warfare-style gunplay. Original content only.)*

**Supreme leader:** **Montasir Mustafa** (মুনতাসির মুস্তাফা), legend and chairman of the Mustafa Group.
- The player character is Montasir Mustafa.
- His portrait (`montasir-mustafa.jpg`, the only photo allowed) goes on the Mustafa Group HQ banner, in a framed
  portrait in the HQ lobby, and on city billboards.
- Never use any other photo of him.

**Map: 7 islands named after the divisions of Bangladesh.** Bangladesh has 8 divisions; following the owner's
choice of 7, Mymensingh is left out (it could be added later as a small 8th island).

| Island | Role and look | Key places |
|---|---|---|
| **Chattogram** (capital) | Biggest and densest city: high-rises, markets, port, hills | Mustafa Group of Industries HQ (tallest tower), Mustafa Corporate House, Mustafa Family Foundation, Mustafa Trades, Mustafa Garments, Mustafa Ship Yard, container port, hospital, bank, school, apartments |
| **Dhaka** | Second city, airport and science | International airport (runway, terminal, tower, hangars), **AERD space center** (Amateur Experimental Rocketry Dhaka: 2 launch pads, assembly building, mission control, visitor centre) |
| **Sylhet** | Tea-garden hills, waterfalls, army base | Tea estates, army base with firing range, helipad |
| **Rajshahi** | Farmland | **Mustafa Agro Farm** with real cows and cattle, mango orchards, rice paddies, river ghats |
| **Khulna** | Mangrove forest and industry | Sundarbans-style mangroves, **Mustafa Cement Mill**, jetties |
| **Barishal** | Rivers and boats | Fishing village, launch (ferry) terminal, floating market |
| **Rangpur** | Small town and countryside | Town bazaar, rail yard, rural roads |

- Bridges join Chattogram, Dhaka, Sylhet and Rajshahi. The other islands are reached by boat or air.
- Each island gets its English name and its Bangla name on signs and on the map.

**Language and voices:**
- Everyone speaks Bangla. People from Chattogram speak **Chatgaiya (Chittagonian)**; others speak standard Bangla.
- Subtitles show the Bangla text plus English.
- The 56 lines are in `voice-script.md`. Write more with the same characters.

**Systems** (from the browser version, `games/vanguard/js/islands/*`):
- **Movement:** walk, sprint, tactical sprint, slide, vault, climb, lean, swim.
- **Weapons:** M4-style rifle, MP5-style SMG, AX-50-style sniper with scope, ADS, recoil and reload animations.
- **Vehicles, every one drivable:** sedan, jeep, microbus, pickup, CNG auto-rickshaw, painted cycle rickshaw,
  van-rickshaw, road bicycle, speedboat, fishing trawler, small plane, helicopter, and an AERD rocket you ride
  (then eject with a parachute).
- **Luxury cars (invented brands):** Padma Vayu hypercar (butterfly doors, wing), Karnaphuli Toofan RS racer,
  Sundarban Bagha 4x4, Meghna Raja SUV.
- **Living world:** traffic, pedestrians that talk and flee, and a 0–5 trouble level (police, then roadblocks,
  then army, then helicopter).
- **Time and weather:** day and night cycle; morning, noon, golden hour, overcast, rain and night.
- **Economy:** taka (৳) wallet, shops, restaurants (eat to heal), ATM and bank, buying property for income,
  a vehicle dealer.
- **Interiors:**
  - school with classrooms and a Bangla blackboard
  - hospital with wards
  - bank hall with a vault
  - apartments
  - village homes
  - Mustafa HQ lobby
- **Activities:** missions with XP and levels, boat race, street cricket, carrom, collectibles.
- **Interface:** full map (M) with GPS routes, minimap, Bangla and English landmark names.
- **Physics:** ragdolls, exploding drums and LPG cylinders.
- **Story mode:** a separate menu entry. "Last Signal: Chattogram", 4 missions; story text in
  `games/vanguard/js/campaign.js`.

**Look:** realistic, monsoon-humid Bangladesh. The details that make it read as Bangladesh:
- plastered and painted buildings with rain stains and AC units
- tangled power cables, Bangla shop signboards and rickshaw art
- green CNGs, wet roads in rain
- palms and mangroves

---

## 2. Free resources that save the most time

Use as much existing content as possible. All of these are free; check each licence page before you ship.

| Need | Use | Where |
|---|---|---|
| Realistic city, traffic and crowd tech | **City Sample** (Matrix Awakens city kit with Mass AI traffic and crowds) | Fab / Epic Launcher, free |
| Rocks, ground, plants, surfaces | **Megascans** (photo-scanned, Nanite-ready) | Fab, free for Unreal Engine |
| People, including Montasir Mustafa | **MetaHuman Creator** plus **MetaHuman Animator / Mesh to MetaHuman** | metahuman.unrealengine.com |
| Shooter base (weapons, ADS, game modes, menus) | **Lyra Starter Game** | Fab / Epic Launcher, free |
| Cars | **Vehicle template** (Chaos Vehicles) plus City Sample vehicles as a reference | UE templates / City Sample |
| Water: sea, rivers, waves, buoyancy | **Water plugin** (built in) | UE plugins |
| Terrain and scattering | **Landscape + PCG framework** (procedural trees, rocks, props), **World Partition** | Built in |
| Sky, clouds and weather | **Sky Atmosphere + Volumetric Clouds + Ultra Dynamic Sky** (paid, optional) | Built in / Fab |
| More CC0 models, textures, HDRIs | **Poly Haven**, **ambientCG** | polyhaven.com, ambientcg.com |
| Animations | **Mixamo** (free with an Adobe account), Lyra animations, UE Game Animation Sample | mixamo.com / Fab |
| Monthly free content | Fab "free for the month" | Fab |
| Bangla font | **Noto Sans Bengali** (OFL) | Google Fonts; also in this repo under `games/vanguard/assets/fonts/` |
| Bangla voices | Real recordings (best), or neural TTS with Bangla support such as Google Cloud TTS bn-IN; check that the provider supports Bengali and allows game use | Recording kit in this repo: `tools/record-voices.html` |
| Rocket, rickshaw, CNG | Model in Blender or buy on Fab; reference photos of real Chattogram streets | Fab, Sketchfab (check licences) |

Driving the editor from Claude Code:
- Enable the **Python Editor Script Plugin**.
- Use an **Unreal MCP server** so each agent can create actors, run scripts and take screenshots in the open editor.
- Have agents write C++ and Python, not hand-edited Blueprints.

---

## 3. Project setup (lead does this first, about 30–60 min, mostly downloads)

1. **Install:** Unreal Engine 5.x, Visual Studio 2022 (Game development with C++), Git with Git LFS (or Perforce),
   Blender (optional), and Claude Code.
2. **Create the project:** a C++ project named **GorillaBahini** from the Third Person template, or start from
   **Lyra** if you want its weapons and UI. Target platform: Windows PC, Maximum quality.
3. **Project settings:**
   - Lumen GI and reflections, Nanite, Virtual Shadow Maps
   - World Partition with One File Per Actor
   - Enhanced Input
   - Chaos Vehicles, Water, PCG, Mass Entity / Mass AI, Python Editor Script, Niagara and MetaSounds plugins
4. **Add content:** City Sample (or only its building kit and vehicles), the Megascans packs (tropical plants,
   South Asian street props, concrete and plaster), and MetaHumans.
5. **Git:** add a `.gitattributes` that sends `*.uasset *.umap` to LFS, and a `.gitignore` for
   `Binaries/ Intermediate/ Saved/ DerivedDataCache/`.
6. **Folder ownership:** create one plugin per team (below), commit, and push before anyone starts.
7. **Hand out the roles:** paste section 4 into one Claude Code session per role, all opened on the same project.

---

## 4. The team: one Claude Code session per role, working in parallel

**Rule for everyone:** edit only your own plugin or folder. Talk to other teams through the interfaces listed
below. Never edit another team's `.uasset`. Commit small, often, with clear messages, and pull before pushing.

| # | Role | Owns (plugin / folder) | Builds | Uses |
|---|---|---|---|---|
| 0 | **Lead / integrator** | `Config/`, `Source/GorillaBahini/`, `Content/Maps/Main/` | Project setup, GameMode, save game, main menu (Free roam / Story / Online), merges, nightly build | Everything |
| 1 | **World** | `Plugins/GB_World` | 7 division islands (Landscape, World Partition), sea and rivers (Water), roads (spline), bridges, PCG vegetation, sky and weather and day/night | Megascans, Water, PCG |
| 2 | **Chattogram city** | `Plugins/GB_City` | Capital city blocks with City Sample buildings re-skinned Bangladeshi (plaster, AC units, cables, Bangla signs, rickshaw art), port, Mustafa Group buildings, landmarks | City Sample, Megascans |
| 3 | **Interiors and functional buildings** | `Plugins/GB_Interiors` | Hospital, bank and vault, school, apartments, village homes, Mustafa HQ lobby and chairman's office with the portrait, AERD interiors, airport terminal | Megascans props |
| 4 | **Player and characters** | `Plugins/GB_Characters` | Montasir Mustafa MetaHuman (from `montasir-mustafa.jpg`) as the player, soldiers, police, civilians (lungi, shalwar kameez, saree), animation blueprints | MetaHuman, Mixamo/Lyra animations |
| 5 | **Combat** | `Plugins/GB_Combat` | Weapons (rifle, SMG, sniper with scope), ADS, recoil, damage, grenades, ragdolls, hit effects (Niagara) | Lyra weapons |
| 6 | **Ground and sea vehicles** | `Plugins/GB_Vehicles` | Chaos Vehicles: sedan, jeep, microbus, pickup, CNG, rickshaw, van-rickshaw, bicycle, 4 luxury cars, speedboat, trawler; enter/exit on F; radio | Vehicle template |
| 7 | **Air and AERD** | `Plugins/GB_Air` | Plane, helicopter, AERD rocket launch (countdown, stages, eject), parachute | Built from 6's vehicle base |
| 8 | **Living world AI** | `Plugins/GB_Life` | Mass AI traffic and crowds (City Sample style), pedestrian barks, trouble level 0–5, police, army, helicopter | Mass AI, City Sample |
| 9 | **Economy, missions, activities** | `Plugins/GB_Gameplay` | Taka wallet, shops, restaurants, ATM, property, missions and XP, boat race, cricket, carrom, collectibles | 3, 6, 8 |
| 10 | **Audio and dialogue** | `Plugins/GB_Audio` | MetaSounds ambience per place and weather, Bangla radio stations, voice lines and subtitles (`voice-script.md`), Chittagonian barks | Recordings or TTS |
| 11 | **UI and map** | `Plugins/GB_UI` | HUD, full map with GPS (road graph), minimap, Bangla and English labels (Noto Sans Bengali), menus, settings | All |
| 12 | **Performance and QA** | `Tests/`, `Config/DefaultScalability.ini` | Frame budget (60 fps high-end PC), LODs/HLOD, crash checks, playtests, bug reports to owners | All |

**Shared interfaces** (the lead creates these first, in `Source/GorillaBahini/Public/GBInterfaces.h`):
- `IGBInteractable`: the F key on anything usable.
- `IGBDrivable`: Enter, Exit, GetSeatTransform.
- `UGBWorldSubsystem`: island lookup, height and water queries, zone list with names in Bangla and English.
- `UGBTroubleSubsystem`: trouble level.
- `UGBWalletSubsystem`: taka.
- `UGBDialogueSubsystem`: Say(LineId, Speaker).
- `GameplayTags`: Zone.*, Vehicle.*, Weapon.*, Mission.*.

**Paste-ready prompt for each role** (fill in the role number):

```
You are team <#> "<role>" on Gorilla Bahini, an Unreal Engine 5 open-world shooter set on 7 islands named after
Bangladesh's divisions (capital: Chattogram). Read docs/README.md (this plan) first. You own <folder> only; use the
shared interfaces in GBInterfaces.h; never edit other teams' assets. Prefer free Epic/Fab content listed in section 2.
Original content only: no real brands, no copied GTA/CoD content, no other people's likeness; the only photo of the
owner is montasir-mustafa.jpg. Work in C++ and Python editor scripts (Unreal MCP if available), keep Blueprints thin.
Commit small and often. When done, report what works, how you tested it (screenshot or PIE run), and what's left.
```

**Suggested 3-hour schedule:**
- **0:00–0:45:** the lead sets up the project and interfaces while everyone downloads content and reads the plan.
- **0:45–2:15:** all teams build in parallel. The lead merges every 20 minutes and keeps the main map playable.
- **2:15–2:45:** integration. Spawn Montasir in Chattogram, drive a car to the HQ, shoot, open the map.
- **2:45–3:00:** QA pass, packaged build, screenshots.

**Done tonight means:**
- You start as Montasir Mustafa in Chattogram, in front of the Mustafa Group HQ with your portrait.
- You can walk, sprint and shoot.
- You can drive a CNG and a car.
- There is traffic and there are people speaking Chatgaiya.
- Day/night and rain work.
- The other 6 islands exist as landscapes with a few landmarks.

Everything else continues in later sessions.

---

## 5. Making Montasir Mustafa

- **MetaHuman:** use Mesh to MetaHuman, or MetaHuman Creator's presets tuned by eye, with
  `montasir-mustafa.jpg` as the reference:
  - short black hair, trimmed beard and moustache, rectangular glasses with dark top frames
  - black short-sleeve shirt, ID lanyard, wrist watch
  - a confident, arms-crossed idle
- **Title in game:** "Supreme Leader · Chairman, Mustafa Group of Industries" (Bangla: সুপ্রিম লিডার · চেয়ারম্যান, মুস্তাফা গ্রুপ অব ইন্ডাস্ট্রিজ).
- **Portrait placements:** the HQ facade banner, the lobby portrait, the chairman's office, and billboards in
  Chattogram and at AERD (Dhaka).

---

## 6. Where the browser version's work is

Reuse the design, data and text from the browser version. Its code is three.js, not Unreal.

| Content | Location in `nafeesnafi/futty` |
|---|---|
| Islands, zones, roads, place names | `games/vanguard/js/islands/world.js` |
| Buildings, Mustafa landmarks, interiors | `games/vanguard/js/islands/buildings.js`, `interiors.js` |
| Vehicles and handling values | `games/vanguard/js/islands/vehicles.js`, `air.js` |
| AI, trouble level | `games/vanguard/js/islands/life.js` |
| Economy, missions | `games/vanguard/js/islands/economy.js`, `missions.js` |
| Story mode script | `games/vanguard/js/campaign.js` |
| Bangla shop names and signs | `games/vanguard/js/signs.js` |
| Voice lines | `voice-script.md`; generated audio in `games/vanguard/assets/voice/bn/` |
| Design docs | `docs/superpowers/specs/`, `docs/superpowers/plans/` |
