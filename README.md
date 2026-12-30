# Futt Sepia Games 🎮

A small browser game platform with a sepia-toned dashboard. Open `index.html` in any modern browser.
There's nothing to install and no build step.

```
index.html               ← dashboard (game list + your records)
games/football/index.html  ← Futty Football
games/racing/index.html    ← Supercar Rush
games/parkour/index.html   ← Sky Runner (3D)
games/champions/index.html ← Futt Champions (3D, online)
games/vanguard/index.html  ← Gorilla Bahini (3D first-person shooter)
games/duel/index.html      ← Sepia Duel (2D fighting, online)
games/spacesuit-explorer/  ← SpaceSuit Explorer (astronaut dress-up learning game)
spacesuit-explorer/        ← short link: /spacesuit-explorer redirects to the game
games/shared/lib/          ← three.js and PeerJS (vendored, MIT)
```

Records (football W/D/L, best racing distance per car, best parkour times) are saved in the browser's localStorage
and shown on the dashboard.

## ⚽ Futty Football

You (blue) vs the CPU (red) in a 90-second match. Score in the **right** goal.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | Arrow keys / WASD | Drag on the pitch |
| Kick | Space (hold for more power) | KICK button |
| Pause | P | — |

Difficulty: Easy, Normal or Hard.

## 🏎️ Supercar Rush

An endless highway racer: weave through traffic as long as you can and pick up ⚡ cans for nitro.

| Car | Strength |
| --- | --- |
| Ferrari | Fastest acceleration |
| Porsche | Sharpest handling |
| Bugatti | Highest top speed |

| Action | Keyboard | Touch |
| --- | --- | --- |
| Steer | ←/→ or A/D | Hold left/right half of the screen |
| Accelerate / brake | ↑ / ↓ | Auto-accelerates while touching |
| Nitro | Shift or Space | Two fingers |
| Pause | P | — |

## 🏃 Sky Runner (3D parkour)

A third-person 3D platformer built with [three.js](https://threejs.org) (r160, vendored in
`games/shared/lib/` under its MIT license, so it works offline). Reach the golden flag in every
level as fast as you can:

1. **Warm Up**: gaps, steps and a narrow beam
2. **Moving Parts**: moving platforms and bounce pads
3. **Sky Tower**: a spiral climb with crumbling platforms
4. **Stepping Stones**: easy hops and gentle steps to get your legs going
5. **Lazy River**: slow drifting platforms. Wait for them to come to you
6. **Crumble Path**: brown platforms fall away shortly after you land. Keep moving
7. **Bounce House**: red pads launch you high. Steer while you fly
8. **Balance Beam**: long narrow beams. Walk, don't sprint, if you wobble
9. **Corner Turns**: the path snakes left and right. Swing the camera around each corner
10. **Lift Off**: blue platforms going up and down work like lifts. Ride them up
11. **Little Spiral**: a short climb around and around
12. **Mixed Bag**: a bit of everything you've learned so far
13. **Long Jumps**: wider gaps. Hold Shift (or push the stick all the way) to sprint before you jump
14. **Ferry Crossing**: platforms slide toward you and away. Jump when they are closest
15. **Gentle Descent**: down we go. Big drops are safe, just land on the platform
16. **Pogo**: chain bounce pads together. Each one sends you higher
17. **Tightrope**: even thinner beams, and some of them crumble
18. **Windmill**: pairs of platforms swing past each other. Time it right
19. **Twin Towers**: climb one tower, cross the bridge, climb the next
20. **Elevator Shaft**: lifts take you up between ledges. Mind the timing
21. **Zig Zag Canyon**: sharp angles left and right over a long drop
22. **Hopscotch**: small squares, quick rhythm. Short jumps, no sprinting needed
23. **Sky Highway**: a fast, straight run. Sprint the whole way for a great time
24. **Pendulum Run**: fast swinging platforms. Watch the rhythm before jumping
25. **The Gauntlet**: crumble, bounce, move, repeat. No time to rest
26. **Staircase to Heaven**: one long climb. Don't look back down
27. **Floating Islands**: big islands, big gaps. Sprint and leap between them
28. **Crumble Spiral**: a spiral where every other step gives way under you
29. **Conveyor**: platforms slide forward and back along the path. Ride them across the gaps
30. **Rooftops**: leap across rooftops of different heights
31. **Sunset Sprint**: narrow beams with long jumps in between. Fast and risky
32. **Bounce Maze**: pads go up, down and around the corner
33. **Storm Front**: a grey sky and restless platforms in every direction
34. **Mist Walk**: the fog rolls in. Small platforms, long beams, careful footing
35. **Grand Spiral**: a tall, tight spiral with small steps. Keep climbing
36. **Leap of Faith**: huge drops onto distant platforms. Commit to every jump
37. **Shuffle**: crossing movers, some fast and some slow. Pick your moment
38. **Needle Point**: tiny one-step pillars. Land softly, then go again
39. **Up and Over**: bounce up, run across, drop down. Repeat until the flag
40. **Twilight Run**: the sun is setting. A long course of everything mixed together
41. **Pillar Hop**: tall pillars at different heights. Every jump is up or down
42. **Rush Hour**: fast movers in both directions. Don't get left behind
43. **Crumbling Bridge**: a long bridge falling apart under your feet. Do not stop
44. **Moonrise**: night falls. Climb toward the moon on lifts and pads
45. **Star Steps**: small glowing steps in the dark sky
46. **Midnight Express**: a long fast course in the dark. Sprint on every gap
47. **Clockwork**: platforms moving on every axis at once. Learn the timing
48. **Sky Fortress**: climb the walls of a floating fortress, ledge by ledge
49. **Freefall**: bounce high, then drop a long way onto small targets
50. **Double Helix**: two tight spirals in opposite directions with crumbling steps
51. **Razor Edge**: paper-thin beams, long gaps and no room for mistakes
52. **Chaos Engine**: fast, small, moving, crumbling. Expert runners only
53. **Summit**: the final climb. Every trick you know, all the way to the top of the sky

Green platforms are checkpoints. Fall into the clouds and you respawn at the last one.

| Action | Keyboard / mouse | Touch |
| --- | --- | --- |
| Move | WASD / Arrows | Left stick |
| Sprint | Shift | Push the stick all the way |
| Jump | Space | JUMP button |
| Look | Mouse (click to lock, Esc to release) | Drag the right side |
| Back to checkpoint | R | — |
| Pause | P | — |

## 🏆 Futt Champions (3D football, vs bot, cup, shootout or online)

11-a-side 3D football with a broadcast camera. Pick any of the 36 clubs from the 2025/26 Champions
League league phase (simplified kits, no crests).

**Modes:** Play vs Bot (Easy / Normal / Hard) · **Champions Cup**, a 16-club knockout (Round of 16 to
Final, saved in the browser, other ties simulated from club ratings, draws go to penalties, trophy
celebration) · **Penalty Shootout**, five kicks each then sudden death, aiming your kicks and diving
as the keeper · **Online** with an invite code.

**On the pitch:** the ball has spin, so finesse shots curl and full-power strikes knuckle. Dribbling
uses touches (sprint touches are heavier and can be nicked). Players shield, jump for headers and hit
volleys. The game has offside, fouls, yellow and red cards, free kicks with a wall and penalties
(aim, curl and power for your own; dive in goal for theirs). Players have stamina, and there are
Defensive / Balanced / Attacking mentalities. Goal nets ripple, the camera zooms near goal, and goals
get a celebration orbit and a slow-motion replay.

| Action | Keyboard | Gamepad | Touch |
| --- | --- | --- | --- |
| Move / sprint | WASD or arrows / Shift (double-tap: knock-on) | Left stick / RB or RT | Stick / SPRINT |
| Pass (tackle when defending) | J or Z | A | PASS |
| Through ball | L or C | Y | THRU |
| Lob / cross | I or V | X | LOB |
| Shoot, hold for power, sideways to curl (slide tackle when defending) | K or X | B | SHOOT |
| Fake shot | Pass while charging Shoot | A while holding B | PASS while holding SHOOT |
| Switch player / hold: shield or call a team-mate to press | Q or Space | LB | SWITCH |
| Mentality (defensive / balanced / attacking) | 1 / 2 / 3 | D-pad | DEF/BAL/ATT button |
| Pause / mute | P or Esc / M | Start | ❚❚ |

Free kicks near goal and penalties: move the gold target, Switch cycles curl, hold Shoot for power.
Facing a penalty: hold left or right as the kick is taken to dive.

**Changing controls:** *Controls* (main menu or pause menu) lets you rebind every keyboard action
(main + spare key each) and every gamepad button, switch sprint between hold and tap-to-toggle, and
pick the touch button size and a left-handed layout (stick on the right). Settings are saved in the
browser; on-screen hints show your current keys.

**Online play.** *Play Online → Create invite* gives a 6-character code and an invite link; your
friend enters the code (or opens the link) to join, from anywhere, on Wi-Fi or mobile data. The host's
browser runs the match and sends the guest 20 updates per second. Two ways to connect, chosen
automatically:

1. **Direct (WebRTC via [PeerJS](https://peerjs.com))**, using public STUN and TURN servers so it also
   works between different networks.
2. **Relay**: if no direct connection opens within ~5 s (common on mobile data behind carrier-grade
   NAT), the match goes through free public MQTT brokers over secure websockets (`js/relay.js`). The
   host listens on several brokers at once; 15 updates per second with a little more smoothing.

The lobby shows which one you're on ("direct" or "via relay"). To add your own TURN service, put its
credentials in `games/champions/js/netconfig.js`. If a guest leaves, the bot takes over their team.

Online play needs the game served from a normal web address (for example GitHub Pages); sandboxed
previews block outside connections.

For local testing: `index.html?peerhost=localhost&peerport=9000&peerpath=/myapp&peersecure=0` points at
your own PeerServer, `&mqtt=ws://localhost:8888` at your own MQTT-over-websocket broker, and
`&relay=1` makes the guest skip the direct attempt.

## 🎯 Gorilla Bahini (3D first-person deathmatch)

A first-person shooter against bots on **Compound**, a three-lane map: a warehouse on the left flank
(close quarters), a container courtyard in the middle, and a long alley with a sniper balcony on the right
(reached by a ladder or stairs). Play free-for-all or team deathmatch with 5 to 7 bots; the first to 30 kills
wins (10-minute limit). Every sound is generated in the browser with the Web Audio API.

| Action | Keyboard / mouse |
| --- | --- |
| Move / sprint | WASD / Shift |
| Crouch (slide while sprinting) | C (toggle) or hold Ctrl |
| Jump · climb ladders | Space · W at a ladder |
| Fire / aim down sights | Left / right mouse button |
| Reload | R |
| Weapons (M4A1, MP5, AX-50 sniper) | 1 2 3 or mouse wheel |
| UAV (3-kill streak) / airstrike (5-kill streak) | 4 / 5 |
| Hold breath while scoped | Shift |
| Scoreboard · FPS counter · pause | Tab · F · Esc |

**Campaign: LAST SIGNAL: CHATTOGRAM** (content warning: military trauma, civilian casualties, death, moral distress).
A playable slice of four missions (about 25 minutes), set in Chattogram in a fictional 2027. You play Montasir
Mustafa, a Specialist in a civil-support communications unit that keeps coastal relays working. This is not the
whole story; it covers four missions:

1. *Prologue. The First Day* (night, Patenga shore post): defend the relay from armed men while a flat civil-frequency
   voice reads place names with no breath in it. Night vision on.
2. *Chapter 01. The Static* (night, riverside block): a sector briefing, then a street search. A figure in a shop
   doorway: fire or hold. Civilians are present and must not be shot. Night vision on.
3. *Chapter 02. Unverified* (river edge and mudflat): search for Ahanaf, a tense stretch in the reeds, then a
   recording attributed to him arrives. You can forward it now or hold and verify; either way it is forwarded at 23:52.
   Only the squad's reaction changes.
4. *Chapter 07. The Last Signal* (Patenga sea wall, dusk to dawn): a recording from Nafees, the four on the wall for the
   last check-in, the final question, and a sudden sea surge. The finale is non-graphic and no one is shown surviving.
   It ends on the unit's signal log: three check-ins confirmed lost, one not confirmed.

Timed decisions use the same mechanic as before: time slows, sound drops under a heartbeat and tinnitus, and you have a
few seconds to press the key shown (or tap) before the bar burns out. Doing nothing is also a choice. Choices feed the
Psyche & Guilt matrix (guilt, civilian casualties, squad trust, broken vows), which changes the squad's lines and how the
world looks (colour drains away, the screen tints with guilt). Progress is saved after each mission, under a separate
save key from earlier builds, so old saves do not load. Code: `js/narrative.js` (decisions, subtitles), `js/trauma.js` (shell shock
effects), `js/campaign.js` (levels and story scripts).

**Online (1v1, 2v2, 4v4).** *Play Online → Create lobby* gives a 6-character code and an invite link.
Friends join with the code; everyone can switch teams, and the host picks the format and starts the match.
Empty slots are filled with bots, and a bot takes over if a player leaves. The host's browser runs the
match (bots, health, kills, respawns); each player moves their own soldier and reports their own hits, so
shooting feels instant. Kill goal: 15 (1v1), 20 (2v2), 30 (4v4).

Online play works between any networks (different Wi-Fi, mobile data). A guest first tries a direct WebRTC
connection, through a TURN relay when one is set up (see *Online play between different networks* below).
If that hasn't connected within 6 seconds, it switches to the same internet relay as Sepia Duel: game
messages pass through free public MQTT brokers (`games/shared/lib/relay.js`), at 10 updates a second instead
of 20. Voice chat needs a direct (or TURN) connection, so it is off for players on the internet relay; the
lobby says when that happens. `?viarelay=1` forces the internet relay for testing (`?relay=wss://…` uses your own broker), and `?peerhost=…` points
the game at a self-hosted PeerServer.

**Voice chat.** In an online lobby, pick *Push to talk* (hold V, or the MIC button on phones), *Open mic*,
*Listen only* or *Off*. Everyone hears everyone in the lobby; in a match you only hear your own team. Each
pair of players talks over a direct WebRTC audio call, and the HUD shows who is talking. The browser asks
for microphone permission, and voice needs the game served over https.

**Custom controls.** On PC, *Controls* lets you rebind every action to any key or mouse button (saved in
the browser). On phones, *Touch layout* lets you drag every button where you want it, resize it and set
the button opacity.

**On phones and tablets** (play sideways): the left thumb is a floating move stick (push it to the
edge to sprint), drag the right side of the screen to look, and hold FIRE (drag it to aim while shooting).
There are buttons for AIM, JUMP, CROUCH (slide while sprinting), R (reload) and ⇄ (switch weapon), plus
STEADY while scoped and UAV / AIRSTRIKE when a streak is ready. Graphics default to Low on phones.

**Graphics.** The *Graphics* setting (Low / Medium / High) scales the renderer:
- **Post-processing (Medium and High):** filmic ACES tone mapping, ambient occlusion in the corners and under
  objects, bloom on muzzle flashes, tracers, sparks and lamps, a lens pass (vignette, slight chromatic aberration,
  film grain), and a soft blur at the screen edges while aiming down sights. High uses more AO samples and
  4x MSAA. Low draws straight to the screen with none of these passes.
- **Lighting and materials:** each level has a procedural sky used for reflections, exponential fog, and
  soft sun shadows. Surfaces have normal and roughness maps, so asphalt, concrete and corrugated metal catch
  the light. There are puddles, rubble, pallets, fences and trim on the walls.
- **Weapons:** metal reflects the sky, edges are bevelled, and the red-dot sight's reticle stays on target.
  Recoil is spring-driven, and the guns eject brass casings that bounce and tink on the floor.
- **Soldiers:** jointed legs with knees, a plate carrier with pouches and a radio, knee and elbow pads, and a
  helmet with night vision, headset, balaclava and goggles. Civilians in the campaign wear none of the gear.
- **Effects:** layered muzzle flashes with smoke, tapered tracer ribbons, metal sparks that bounce, concrete
  dust and debris chunks, and blood mist with splatter on nearby walls and floors. All effects are pooled,
  so firing creates no new objects.

Health regenerates after 4 seconds without damage. Headshots deal double damage (triple with the sniper),
and bullets go through wooden crates and railings. Enemies show on the radar for a moment when they fire.
Bots patrol, react to gunfire, strafe in fights and retreat to cover when they are hurt. Difficulty
(Recruit / Regular / Veteran) changes their reaction time, accuracy and damage.
Code: `games/vanguard/js/` (map, physics, nav, player, bots, weapons, fx, post, textures, hud, audio, game).

### Islands · Free roam
Menu → **ISLANDS · FREE ROAM**: seven islands named after Bangladesh's divisions (the Nil Sagar islands, as in Mustafa City; Mymensingh left out) to explore and fight in. Bridges join them all; every island has a bilingual welcome sign and its name on the map.
- **Chattogram · চট্টগ্রাম** (capital): the big city, Mustafa Group HQ, markets, container terminal, launch terminal.
- **Dhaka · ঢাকা**: the international airport and the AERD space centre (Amateur Experimental Rocketry Dhaka).
- **Sylhet · সিলেট**: tea-garden hills, the Jhorna waterfall, a zipline, the Mustafa Agro Farm.
- **Rajshahi · রাজশাহী**: rice paddies, a mango orchard, Padma sand banks and the river ghat.
- **Khulna · খুলনা**: container port, Sundarbans-style mangroves, Mustafa Cement Mill and Ship Yard, jetties.
- **Barishal · বরিশাল**: fishing village, launch terminal, floating market.
- **Rangpur · রংপুর**: town bazaar, rail yard, the cantonment with its firing range.
- **Get around:** F near a car, jeep, pickup, microbus, CNG, rickshaw, boat, plane or helicopter to use it. Driving: W/S/A/D, Space handbrake, R horn, N next radio station. Plane: Shift/C throttle, W/S pitch, A/D bank. Helicopter: Space/Shift up, C down. F or Space opens the parachute. M opens the map; click to set a GPS route.
- **The city:** 12 towers to enter (stairs, lifts, rooftop helipads). The hospital heals, the arms counter sells ammo, garages give vehicles and the safehouse saves your spot.
- **Living world:** traffic on the left, people on the streets, and a 0–5 trouble level that brings police, army jeeps and an attack helicopter.
- **Money (৳):** shops, restaurants, ATMs, property that earns income, a boat race and street cricket.
- **Missions:** 11 missions from givers on the map, levels 1–20, 50 hidden Shapla badges.
- **Online:** PLAY ONLINE → mode "Islands free roam" for 2–4 players.
Code: `games/vanguard/js/islands/` (world, map, vehicles, buildings, air, life, sound, props, economy, missions, online).

## 🥋 Sepia Duel (2D fighting, vs bot, 2 players or online)

A side-view one-on-one fighting game on a sunset dojo stage. Rook (rust gi) and Ash (slate gi) fight
best of three rounds (60 seconds each, first to two). Play the bot (Easy / Normal / Hard), a friend on the
same keyboard, or a friend online.

| Action | vs Bot / Online | 2P: Player 1 | 2P: Player 2 | Touch |
| --- | --- | --- | --- | --- |
| Move | A/D or ←/→ | A/D | ←/→ | ◀ ▶ |
| Jump / crouch | W/S or ↑/↓ | W/S | ↑/↓ | ▲ ▼ |
| Punch (crouching: low punch) | J or Z | F | , or Num1 | PUNCH |
| Kick (crouching: sweep, in the air: jump kick) | K or X | G | . or Num2 | KICK |
| Fireball (costs a third of the energy bar) | L or C | H | / or Num3 | ★ |
| Block | Hold away from your opponent | | | |
| Pause | P or Esc | | | |

Punches that connect chain into more punches or a kick. Sweeps knock down and must be blocked crouching;
jump kicks must be blocked standing. Crouching ducks under fireballs, and two fireballs cancel out. Landing
and taking hits fills your energy bar. *Play online → Create invite* gives a 6-character code and a link,
the host's browser runs the fight, and a bot takes over if your friend leaves.

Online play works between any two networks (different Wi-Fi, mobile data). The guest first tries a direct
WebRTC connection; if that hasn't connected within 6 seconds (common on mobile data and strict routers),
it switches to an internet relay that passes game messages through free public MQTT brokers
(`broker.emqx.io`, `broker.hivemq.com`, `test.mosquitto.org`) over secure WebSockets. The status corner
shows `direct` or `relay`. The relay adds a little delay and is a shared public service, so only game
data goes through it. Code: `games/shared/lib/relay.js`. Options: `?relay=wss://…` uses your own broker,
and `?turn=turn:host:port&turnuser=…&turnpass=…` adds your own TURN server for direct connections. Records (W/L vs the bot and online) are saved under `fsg.duel`.

## 🧑‍🚀 SpaceSuit Explorer (learning game, ages 6–12)

*Dress an Astronaut. Prepare for Discovery.* Pick an astronaut, choose a mission, build the right suit
and complete the safety checks. Open it at `/spacesuit-explorer` or `games/spacesuit-explorer/index.html`.

**Flow:** Welcome → choose mission → dress the astronaut → inspect equipment → safety checklist →
play the mission → debrief (stars, points, badges) → next mission.

**Dress-up:** drag gear onto the astronaut (mouse, or long-press on touch), or tap an item and press
**Put on**. Nine slots: suit, helmet, comms, gloves, boots, life support, tether, tools and protection.
**Check My Suit** blocks the mission until the outfit is right: missing, wrong, unneeded, fake or
non-matching parts are circled in red with an explanation and a hint. Readiness only reaches 100%
when every slot is correct.

| # | Mission | You learn |
| --- | --- | --- |
| 1 | Spacewalk (ISS) | EVA suits, tethers, life support. Repair a solar panel |
| 2 | Lunar Explorer | Moon dust, temperature extremes, route planning with limited life support |
| 3 | Launch & Return | Launch-and-entry suits vs EVA suits, air hose, harness, countdown and splashdown |
| 4 | Life in Orbit | Ordinary clothes inside the station, protective gear only when a task needs it |
| 5 | Mars Research | A clearly labeled **hypothetical** future mission with concept gear |
| 6 | Emergency Training | Simulated warnings: stop, identify, checklist, respond |

Missions unlock in order. Points come from correct choices and from fixing mistakes, and there are
10 badges. A Space Suit Encyclopedia links to NASA's education pages. Progress is saved in
localStorage (`fsg.spacesuit`), and **My Achievements → Reset progress** clears it after you confirm.
This game is not affiliated with or endorsed by NASA.

Validation tests: `node --test games/spacesuit-explorer/test/validate.test.js`

## 🌐 Online play between different networks (relay setup)

All three online games work across networks without any setup: Futt Champions and Sepia Duel fall back to
their internet relay, and Gorilla Bahini falls back to `games/shared/lib/relay.js`. A **TURN server** is
optional, but it makes the connection better. Games then connect through TURN instead of the shared public
brokers, so there is less delay, Gorilla Bahini plays at the full 20 updates a second, and Gorilla Bahini's voice chat
works between different networks. Without it, voice chat only works when a direct connection is possible.
Gorilla Bahini asks the site's serverless function `api/turn.js` for short-lived TURN credentials (the secret key
stays on the server). Set it up once:

1. **Get a free TURN key from Cloudflare.** Sign in at [dash.cloudflare.com](https://dash.cloudflare.com),
   open **Realtime → TURN Server**, create a TURN key, and copy its **Turn Token ID** and **API Token**.
2. **Add them to Vercel.** In the Vercel project: **Settings → Environment Variables**, add
   `CLOUDFLARE_TURN_KEY_ID` and `CLOUDFLARE_TURN_API_TOKEN`.
3. **Redeploy** (Deployments → ⋯ → Redeploy), so the function picks up the new variables.
4. **Check it.** Open `https://<your-site>/api/turn`: it should show `{"iceServers":[...]}`. A
   `"No TURN provider configured"` message means the variables aren't set on that deployment yet.

Other providers work too: Metered.ca (`METERED_TURN_DOMAIN`, `METERED_TURN_API_KEY`), or any TURN server
(`TURN_URLS` comma separated, `TURN_USERNAME`, `TURN_CREDENTIAL`). Testing switches for Gorilla Bahini:
`?peerrelay=1` forces connections through TURN, and `?turn=turn:host:3478&turnuser=…&turnpass=…` uses a
specific TURN server. Invite links keep these settings. Code: `games/shared/lib/ice.js` (browser side)
and `api/turn.js` (server side).
