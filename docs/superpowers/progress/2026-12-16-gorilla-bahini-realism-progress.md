# Gorilla Bahini realism: progress so far

Updated: 2026-12-16 · Branch: `claude/relaxed-wozniak-ka3nip` (pushed to GitHub)

Goal: make Gorilla Bahini look and play closer to modern AAA shooters (your Modern Warfare 4 screenshots
were the quality bar), as an original game set in Chattogram, Bangladesh. Nothing is copied from that game.

- Design: `docs/superpowers/specs/2026-12-14-gorilla-bahini-realism-design.md`
- Plan: `docs/superpowers/plans/2026-12-14-gorilla-bahini-realism.md`

## Done and merged

| Part | What it adds | Status |
|---|---|---|
| Hooks | Menu: **Ultra** graphics and **Time & weather** (random, morning, noon, golden hour, overcast, rain, night); online guests get the host's weather; optional modules can't crash a match | Done |
| Asset library | 41 scanned 3D props from Poly Haven (AC units, power poles and cables, shop shutters, street lamps, barriers, bins, crane, LPG cylinders, generator, crates, plants…), 15 photo texture sets, Bangla shop signs (46 invented shops, Noto Sans Bengali font) | Done, not yet placed in the map |
| Sky & weather | Real photographed skies that light the scene; sun direction from each photo; rain streaks, wet shiny ground, puddles, lightning with thunder; starry night; moving cloud shadows and grime on walls | Done |
| Rendering | Haze that glows toward the sun, sunbeams, eye adaptation (bright yard vs dark warehouse), motion blur (gun stays sharp), film-like colour, sharper shadows near you, soft shadows on Ultra, road reflections when wet, automatic resolution to keep the frame rate | Done; Medium preset and some effects not yet checked on screen |
| Movement | Tactical sprint (double-tap Shift), vault over cover up to 1.3 m, climb onto cars, containers and low roofs up to 2.7 m (Space), lean with Q/E (synced online), smoother speed changes and strafe tilt. Campaign "examine" moved to F, FPS counter to the backquote key; old saved keys are migrated | Done; a few in-game checks still need one more run |
| Weapons & effects | Detailed rifle, SMG and sniper with optics and glowing reticles, gloved hands with a watch and camo sleeves, lit smoke for shots, impacts and explosions, better sparks and casings | Done |
| Soldiers | Skinned soldiers with full gear, fine muted camo, faces with South Asian skin tones, better run, aim, crouch, lean and death poses; draw calls per soldier 22 → 8; much cheaper on phones | Done |

Tests: 55 automated tests pass (`node --test games/vanguard/test/*.test.js`).

## Stopped before finishing (not merged)

Their partial work sits in `.claude/worktrees/` on this cloud machine only and may be lost. Plan on restarting them.

| Part | What it will do |
|---|---|
| Yard | Fix the almost-black containers and walls (dark photo × dark tint in `map.js`); parked cars, CNGs and rickshaws as cover; cables, AC units, shutters with Bangla signs, crane, clutter, weeds, crows |
| City | Chattogram buildings outside the walls replacing the beige blocks: windows, balconies, signboards, water tanks, palms, cables, lit windows at night |
| Campaign | Real skies in all four missions, realistic sea and river water, the sea surge, mission dressing with the new props |
| Bot guns | Realistic bot rifles, SMGs and snipers (they are crude tan blocks now) |

## Known issues to fix

- Containers and some walls still render almost black (the yard fix above).
- The city behind the walls is still plain beige/grey blocks (the city work above).
- Bot guns look like blocks in close-ups.
- Hands barely show at the hip; most of the reload happens below the screen.
- Balcony railing can be vaulted (drops you into the alley); the 2.2 m fences and 2.8 m truck box can't be climbed.
- No HUD meter for tactical sprint.
- Sunbeams rarely show with a high sun.

## How to continue

Say "continue the Gorilla Bahini realism plan". Order: yard, city and campaign (in parallel), bot guns, then a
final pass: merge, screenshots of every preset and mission, performance check, README update, push.

Screenshots tool: `node tools/shot.js <label> <gfx 0-3> <compound|m1..m4> [repo root] [weather]`
(saves to `tools/shots/`).
