# LAST SIGNAL: CHATTOGRAM — Gameplay Design

**Status: UNDER REVIEW.** Drafted by the Chief Product Officer (EX-05) for gameplay acceptance. Not QA-approved, not approved by the Creative Director (dir-03). Nothing in this file is COMPLETE.
**Canon basis:** `../CANON_BRIEF.md` (sections 1, 2, 4, 5, 6). Canon chapter names and the six branching variables are used exactly as written there.
**Companion documents:** `PLAYER_SYSTEMS.md`, `MISSION_DESIGN.md`, `INTERACTION_SYSTEMS.md`, `USER_INTERFACE.md`, `ACCESSIBILITY.md` (all in this folder).
**Host project:** the existing Gorilla Bahini codebase (ASSUMPTION, DEC-004). Engine facts were checked on 2026-12-06 by reading the opening lines of `games/vanguard/js/campaign.js`, `narrative.js` and `voice.js`, and by searching `audio.js` for speech code. The modules `hud.js` and `touch.js` were not read; any statement about them is an ASSUMPTION from the filename alone.

---

## 1. Design intent in one paragraph

LAST SIGNAL: CHATTOGRAM is a single-player, first-person narrative game about what a soldier does with information when people are afraid. The player is Montasir Mustafa. The game is played mostly through listening, talking, walking through a real city, and deciding what to repeat. The player should finish a chapter feeling that a human being made a choice that cost something, not that they cleared an objective. Combat exists only as non-graphic, cinematic tension. Spectacle is subordinate to the emotional narrative.

## 2. Game pillars

Every feature in this design must serve at least one pillar. A feature that serves none is cut.

**Pillar 1 — Listen before you speak.**
The core skill is attention. Messages, recordings, radio traffic and civilian voices arrive faster than the player can process them. The game rewards the player who reads the second message, asks the second question, and notices which voice is lying. It never rewards speed of forwarding.

**Pillar 2 — Every message has a person at the other end.**
Information in this game is not abstract. A rumour about a route changes whether a family walks or waits. A false list changes whether a relative is searched for or given up on. Civilian consequences are shown in the same scene as the decision that caused them.

**Pillar 3 — The protagonist is responsible, and the game does not let him off.**
Montasir forwards the fabricated recording in Chapter 02 (canon). The player does not get a choice to avoid that act. What the player controls is everything afterwards: how Montasir speaks about it, whether he discloses it, and whether he takes it on. The game makes the player carry the weight of their own earlier attitudes.

**Pillar 4 — No villain explains everything.**
The disaster is produced by manipulation, opportunism, institutional confusion, fear and ordinary mistakes (canon section 2). Gameplay never reveals a single controlling antagonist. When information is explained, it is explained by several people, each with a small motive, and the player assembles the picture from fragments.

**Pillar 5 — Humour is a human tool, not a reward.**
Nafees and the team use humour for morale. The game lets the player use humour, and lets other characters refuse it. Humour is never the highest-value option in a grief scene (see `INTERACTION_SYSTEMS.md`, section 2.4).

## 3. Core loop

The loop is deliberately slower than a shooter. One pass through the loop is one scene block (one `SCENE ID` in `03_SCREENPLAY`, see `MISSION_DESIGN.md`, section 1). A chapter contains 8 to 12 blocks. The Prologue and Chapters 01 to 05 and 07 contain 10 to 12 each; Chapter 06 contains 16 and is played as two mission units.

1. **Arrive.** The player enters a location through a scene break, usually with a radio or phone notification already waiting.
2. **Attend.** The player walks and listens. Ambient voices, radio traffic and phone messages give partial information. Objects can trigger memory sequences.
3. **Speak.** The player starts conversations, chooses topics, and chooses tone (humour or seriousness where the scene allows it).
4. **Assist.** The player helps a civilian or a team member with one concrete task (for example, reading a list aloud, calling a number, carrying a message to the right person). Assistance is always optional in its form, but the scene reports what happened if the player does not help.
5. **Verify.** When a message or recording arrives, the player may check it against sources (Source Check). The check can be incomplete, can be done wrongly, and can be skipped.
6. **Decide.** A decision prompt appears at a scene's climax. The prompt shows what is at stake for named people. It has no timer.
7. **Live with it.** The next scene shows the consequence, usually through a character's reaction or a changed civilian situation, not a score.

The loop does not include inventory management, crafting, levelling, stealth scoring, combat rewards or currency.

## 4. Moment-to-moment play

### 4.1 Exploration

The player moves on foot through hand-built environments. Exploration serves three functions: it establishes place, it gives the player a reason to stop and listen, and it allows safe investigation (see `INTERACTION_SYSTEMS.md`, section 4).

- Exploration areas are bounded. There are no open-world sandboxes. Each scene has a navigable area that is large enough to hold two or three optional conversations and one object-triggered memory.
- The player can always return to a previous scene area within the same chapter. The player cannot re-enter a completed scene's decision state.
- Exploration does not reward completionism with unlocks. Optional content adds texture, relationship change and sometimes information. It never adds power.
- Navigation aids are optional (see `ACCESSIBILITY.md`, section 9, Exploration Assist).

### 4.2 Conversation

Conversation is the primary verb. The conversation system is described in full in `INTERACTION_SYSTEMS.md`. The design points that matter here:

- The player chooses topics, not lines of dialogue, for most exchanges. The character's answer is authored.
- Interruption is allowed at defined moments and always has a social cost (for example, Taisir will ask the player to finish).
- Humour and seriousness are selectable where the scene allows it. A selection never changes the facts the player learns, only the emotional register in which they are learned.

### 4.3 Civilian assistance

Civilian assistance is the practical side of Pillar 2. Each chapter contains at least one assistance task that is not a decision on its own but leads into one. Examples of the kind of task (exact tasks are in `MISSION_DESIGN.md`):

- Reading a list of names aloud to a waiting family and recording what they say.
- Taking a call from a civilian doctor's team and writing down a location accurately.
- Carrying a message from a shelter to a relief point.

Assistance tasks are short, have no failure-by-timer, and always produce an outcome. A civilian who is not helped in time is still helped later by someone else, or is not, and the scene states which.

### 4.4 Information verification (Source Check)

Verification is the game's most distinctive mechanic and the one most likely to be misread. Its rules are:

- A message or recording enters the phone with a source label (who sent it, where it arrived, when). Labels can be incomplete.
- The player opens **Source Check** and compares the item against available sources. Sources are other messages, radio logs, a civilian contact's account, and in some missions a recording's metadata summary. Sources are authored; there is no simulated internet.
- The player reaches one of four results: **Confirmed**, **Partly confirmed**, **Unconfirmed**, **Contradicted**. Each result has a stated basis that the player can read.
- The player can be wrong. Marking an item Confirmed when it is Contradicted is allowed. The game records it, and characters later bring it up.
- Verification is never a puzzle with one answer hidden behind a clever trick. The correct result is always supported by at least two sources, and the game explains the reasoning after the scene.

### 4.5 Moral decisions

Decisions occur at scene climaxes. Their design rules:

- Each decision has at least two options, and at least one option is a real cost for someone the player has come to know.
- No decision is labelled good or bad in its text. The prompt describes who is affected and what they will feel.
- Decisions set persistent variables: TRUST, ACCOUNTABILITY, TEAM_BOND, CIVILIAN_TRUST, TRUTH_DISCLOSED and CHARACTER_RELATIONSHIPS. Their ranges and writes are defined in `../05_BRANCHING_NARRATIVE/NARRATIVE_VARIABLES.md`. Decisions use the IDs in `DECISION_SYSTEM.md` (MAJ-01 to MAJ-06, MIN-01 to MIN-09).
- No decision has a hard real-time timer. Silence is an option (see section 6.2).

## 5. Session structure

- **Typical block:** about 5 to 6 minutes of play. The earlier figure of 12 to 20 minutes per scene is withdrawn. At 110 blocks it would put the campaign at 22 to 37 hours, which contradicts the target below.
- **Typical chapter:** 8 to 12 blocks, which is about 45 to 75 minutes, plus a chapter-end sequence. Chapter 06 is two mission units.
- **Full campaign:** 9 to 11 hours, which is 110 blocks at 5 to 6 minutes each. This is a RISK, not a commitment. It depends on the block average and on production scale (section 9.1), and it must be re-estimated after the vertical slice (24 blocks).
- **Natural stopping points:** every scene break and every chapter end. The game never asks the player to stop mid-decision.
- **Replay length:** not estimated in this version (open item, section 10).

## 6. Design rules that shape every mission

### 6.1 No failure ends the game abruptly

Failure in this game means that something happened the player did not intend, usually to a civilian or a relationship. Failure never produces a game-over screen. Every failure state routes to an alternate scene that rejoins the chapter's main line (see `MISSION_DESIGN.md`, section 5).

### 6.1a The finale is a scripted end, not a failure

The Patenga finale (Mission 7 and the sea surge that follows it) is the scripted end of the story (Owner Directive, `CANON_BRIEF.md`, section 5.0). It is not a result of the player's play. No choice, setting, difficulty option, reload, skip, or accessibility option changes the surge, the signal-log card, or whether any of the four people are present. The player's choices in Mission 7 and earlier decide only the coda, which is the record (`ENDINGS.md`, section 1.2). No UI element may describe the surge as a result of any choice.

### 6.2 Silence is a choice

No decision expires. If the player does not respond to a prompt, the prompt stays open until the player responds or leaves the scene. When the player leaves without deciding, the game treats the decision as **deferred**. A deferred decision is resolved in a later scene by a character who acts on the player's behalf, and the character's choice is shown. Deferred resolutions are never worse for the player than a deliberate choice by default; they are different, and the story says so.

### 6.3 Combat is non-graphic and minimal

- The campaign has no player-controlled combat. ASSUMPTION (for owner confirmation): the player carries an issued rifle as a cinematic prop and does not fire it in the campaign. Deathmatch in the host project is unaffected.
- Tension is delivered through sound, distance, cut-away and aftermath. Injuries are never shown in close detail.
- No weapon handling, tactics, positions, routes or security information appears in any gameplay description, mission, or interface element. This is a canon rule (section 0, rule 4).

### 6.4 Humour is conditional

Humour is available to the player in most scenes, is refused by characters in grief and danger scenes, and is never the optimal branch in a decision whose subject is a person's death or disappearance.

### 6.5 Nothing is cosmetic

Canon requires at least three decisions to change the outcome (section 5). Chapters 01 to 07 each contain at least one decision that writes a variable. The Prologue contains none. Every write is read by at least one later scene, option or ending rule (`NARRATIVE_VARIABLES.md`, rule 5). A write that no scene reads is removed, and the register of reads is `NARRATIVE_VARIABLES.md`, section 5. The Source Check does not write persistent state (`PLAYER_SYSTEMS.md`, section 6).

## 7. Pacing per chapter

The table gives the intended emotional and gameplay weight of each chapter. Mission detail is in `MISSION_DESIGN.md`.

| Chapter | Canon name | Gameplay weight | Dominant verb | Pacing intent |
|---|---|---|---|---|
| Prologue | THE FIRST DAY | Light | Listen, talk | Warm, funny, dense with people. Ends on the first wrong signal. |
| 01 | THE STATIC | Medium | Verify, assist | Communication failure; first verifications; Dr Heba introduced; first team conflict. |
| 02 | UNVERIFIED | Medium-high | Verify, decide | Ahanaf disappears; the recording; the forward; Nafees defends his friend. |
| 03 | NAMES ON THE LIST | Medium | Investigate, verify | Slow, investigative; missing-person records; civilian voices; rising mistrust. |
| 04 | THE HUMAN QUEUE | High | Assist, decide | Most moral decisions; Dr Heba's expanded role; Taisir's hard calls. Tension without graphic violence. |
| 05 | THE QUIET HOUR | Low | Listen, remember | No combat, no punishing failure, slow scenes. Nafees is lost. The scene breathes. |
| 06 | THE SOURCE | High | Confront, verify | The fabricated recording is exposed; the chain of ordinary mistakes is assembled; confrontations. |
| 07 | THE LAST SIGNAL | High, then low | Reflect, decide | Patenga Sea Beach. Reconciliation where earned. Final decisions. Nafees's recording is delivered. |

Pacing rules that apply to all chapters:

- No two high-weight scenes run back to back without a quiet scene between them.
- Each chapter opens with a scene that is not about the crisis (food, a joke, a shared task), so the player has something to lose.
- Chapter 05 is the only chapter that deliberately withholds a playable action for several minutes at a time.

## 8. What is NOT in the game

This section is binding. A feature in this list may not be added without a Decision Register entry and CEO approval.

1. **No technical military simulation.** There is no modelling of unit movement, ordnance, communications equipment, signal propagation, or tactical decision-making. The "Communications unit" is a setting and a source of ordinary human problems, not a system to operate. Radio and phone mechanics are narrative interfaces only.
2. **No weapon-use instructions or tactics.** No gameplay text explains how to handle, load, aim or use a weapon. No mission involves attack planning, routes, or positions.
3. **No real sensitive sites as objectives.** Real infrastructure, ports, airports, government or security facilities are never objectives, routes or hazards. They may appear as ambient background only (canon section 6).
4. **No open world.** No map-based sandbox, no fast travel between unvisited areas, no collectibles hunt.
5. **No combat progression, currency, levelling, crafting or loot.**
6. **No game-over screen** and no hard fail timers (see section 6.1 and 6.2). The finale is a scripted end that no setting changes (section 6.1a).
7. **No single villain or mastermind reveal.** No character is revealed as the author of the entire crisis.
8. **No romance system.** Dr Heba is an independent character with her own objectives (canon section 3). Relationship values track trust and respect, not romantic progression.
9. **No forced humour.** Characters are allowed to refuse, disagree and stay serious.
10. **No real-world brands, platforms or products in the fiction.** In-world apps and networks are fictional (see `USER_INTERFACE.md`).
11. **No voice input.** The game does not use the microphone. No player speech is recognised.
12. **No multiplayer, online leaderboards, or social sharing** in the campaign. The host project's deathmatch and lobby systems are separate and out of scope for this document.
13. **No recorded real people.** No real public figure appears in any recording, message, or news item.
14. **No difficulty setting that changes the story outcome** (see `ACCESSIBILITY.md`).

## 9. Implementability notes (for Engineering, dir-08 under CTO)

These notes state what the design needs from the host. They are not implementation instructions.

- **Scripted scenes.** The host's existing campaign uses a promise-based scripting pattern (`games/vanguard/js/campaign.js`, `narrative.js`). The design is compatible with that pattern, which suits scene-by-scene authoring. ASSUMPTION: Engineering confirms this is reusable for the narrative mode.
- **Timed decisions must be disabled.** `narrative.js` contains timed moral decisions with time dilation and tunnel vision effects. This design requires that mechanic to be off for this project. ASSUMPTION: it can be disabled without affecting deathmatch.
- **Existing psyche data is not reused.** The host's current `S.psyche` fields (guilt, civilian casualties, squad trust, broken vows) belong to a different story. This design uses the six canon variables instead. Mapping decisions belong to the Creative Director and Engineering, and must be logged.
- **Text-to-speech is only partly available.** `audio.js` selects English voices. Bangla voice availability is UNVERIFIED (see `ACCESSIBILITY.md`, section 6).
- **Save data** needs a new namespace. The host's existing campaign save key must not be reused for this narrative mode (see `PLAYER_SYSTEMS.md`).
- **Vertical slice.** The slice is the Prologue and Chapter 01 (24 scene blocks). Their LOCATION lines name the Patenga coastal zone, which is the DEC-006 proposal. The slice contains no Patenga Sea Beach block. Geography is UNVERIFIED pending folder 08_CHATTOGRAM_GEOGRAPHY. Nothing in this design depends on a specific street layout. Gameplay areas must be authored from verified geography later and kept in a separate design layer (canon section 6).

### 9.1 Scale and scene-kit budget (RISK)

**Scale is the top feasibility question.** The host's existing campaign (`games/vanguard/js/campaign.js`) is three small hand-built levels.

**Scope (replaces the earlier "about 40 authored scenes").** The production scope is the full screenplay: **110 scene blocks** (PRO 12, C01 12, C02 12, C03 12, C04 11, C05 12, C06 16, C07 11, END 12), grouped into **12 mission units** (`MISSION_DESIGN.md`, section 1). The 40-scene figure came from an earlier design, is superseded, and must not be used for sizing. The surge and the signal-log card are written inside C07-11, so the count is 110, not 111 (`MISSION_DESIGN.md`, section 8). The scope basis is the screenplay count; the CPO decision that records it is not yet made (routed to CPO).

**Vertical slice (prototype).** The slice is the Prologue plus Chapter 01: **24 scene blocks** (PRO-01 to PRO-12, C01-01 to C01-12), on the Patenga-independent route. It contains no Patenga Sea Beach block. It is about a fifth of the full scope by blocks (24 of 110).

**Scene-kit budget (estimate, pending team size).** The kit below is taken from the LOCATION lines in `03_SCREENPLAY`, not from the earlier design. Block counts are approximate, because some blocks use two places and a few locations are only described by category. Effort is in relative units, not time: a large kit piece is 5 units, a medium piece 3, a small piece 1; each block costs 2 units for staging, lighting, direction and audio. This is an ASSUMPTION about relative weights. It has not been checked by Engineering, and it must be converted to person-days by the COO (EX-03) and Engineering Director (DIR-08) once the owner gives the team size. No date or headcount is set here.

| Kit piece | Size | Approx. blocks | Used in (examples) | Status |
|---|---|---|---|---|
| Shore post operations corner, with relay room and partition as variants | Large | ~15 | PRO-02 to PRO-12 (most), C01-04, C01-05, C01-08, C01-10, C02-02, C02-03, C02-05, C02-06 | Build first (highest reuse) |
| Squad room and team sleeping room (variant of the ops corner) | Medium | ~4 | C02-04, C02-07, C02-08, C02-09 | Variant of ops corner if cut |
| Tea stall and lane | Small | ~2 | PRO-04, C02-01 | Cut candidate (fold into the lane) |
| Lane behind the post and generator shed | Small | ~2 | PRO-05, C01-09 | Cut candidate |
| Sea wall, boat ramp and jetty | Medium | ~5 | PRO-06, PRO-08, C02-11, C04-10, C04-11 | Required by the slice (PRO-06, PRO-08) |
| Relay truck cab and higher-site yard | Small | ~3 | C01-11, C01-12, C02-10 | Required by the slice (C01-11, C01-12) |
| Joint Coordination Cell sector room | Medium | ~3 | C01-01, C02-12, C07-02 (variant) | Required by the slice (C01-01) |
| North school and school shelter (classrooms, corridor, yard) | Large | ~11 | C01-02, C01-06, C04-01 to C04-09 | Required by the slice (C01-02, C01-06) |
| Community hall and aid post (with shore-road aid post and shelter-hall variants) | Large | ~12 | C01-03, C01-07, C03-01, C03-04 to C03-08, C05-06, C05-09, C06 (two), C07-01 | Required by the slice (C01-03, C01-07) |
| Coastal relay cabin (with the empty relay post as variant) | Large | ~14 | C03-03, C03-07, C03-09, C03-12, C05-01 to C05-05, C05-07, C05-08, C05-10 to C05-12 | Build early (Chapter 05 and Chapter 03 use it) |
| Records office (fictional) | Small | ~1 | C03-02 | Single use |
| Riverbank, mudflat and fish-drying shed | Large | ~6 | C03-10, C06-01 to C06-04 (approx.) | Blocked: geography UNVERIFIED for the bank path and the shed |
| Civil-support room (Detachment Nine) | Medium | ~7 | C06-05 to C06-08, C06-14 to C06-16 (approx.) | Variant of the cabin or ops corner if cut |
| Hospital ward and eastern clinic (category only) | Medium | ~4 | C06-11 to C06-12 (approx.), C07-06, C07-07 | Blocked: category only |
| Halishahar residential flat | Small | ~1 | C07-03 | Blocked: area UNVERIFIED |
| Patenga Sea Beach and sea wall | Large | ~7 | C03-11, C07-04, C07-05, C07-08 to C07-11 | Blocked: beach extent MISSING (G-10); required for the finale |

Coverage: the rows above account for about 97 of the 98 non-coda blocks (the row counts are approximate, and one non-coda block is not placed in a row). The 12 coda blocks (END-A-01 to END-C-04) are not assigned, because their location depends on the DIR-04 rewrite to record-only codas. If any coda stays on the beach, the Patenga row grows by up to 12 blocks.

Approximate total: 16 kit pieces (6 large, 5 medium, 5 small). The slice uses 8 of them (3 large, 2 medium, 3 small). Full scope: about 50 kit units for kit pieces and about 220 units for blocks (110 blocks at 2 units), which is about 270 units. The slice is about 72 units (its 8 kit pieces, plus 24 blocks at 2 units). These totals are relative, and they are an estimate pending team size.

The earlier kit list (team room, relief desk, clinic waiting area, street and approach road, family room and tea stall, and a clinic in another area) is withdrawn. It was built for the earlier design and is not used for sizing.

**Cut order if scale must be reduced** (first cut is the first listed):
1. Optional conversation topics that exhaust after one line.
2. The tea stall and the lane as separate kit pieces (fold into the ops corner or the community hall).
3. The squad room and team sleeping room (fold into the ops corner as a variant).
4. The hospital ward and eastern clinic (fold into the community hall as a variant). This applies only if DIR-04 agrees.
5. The civil-support room (fold into the coastal relay cabin).

Do not cut: the ops corner, the coastal relay cabin, the north school, the community hall, the Joint Cell room (slice); the Patenga Sea Beach kit (required for the finale); any block that holds a MAJ or MIN decision; or the blocks that carry the finale order in `MISSION_DESIGN.md`, section 8. The required-memory question in Mission 5 is open (`MISSION_DESIGN.md`, Mission 5), so it is not a cut item yet.

## 10. Open questions for the owner and CEO

1. **Scale (top feasibility question).** Is the full scope of 110 scene blocks in 12 mission units (section 9.1) acceptable, and is the 24-block slice the right prototype? Given the owner's team size, the COO and Engineering Director convert the kit units in section 9.1 into schedule. Until then no schedule is set.
2. **Combat in the campaign.** Confirm the no-fire campaign stance (section 6.3) or specify the minimal combat you want.
3. **Host project.** Confirm the narrative mode lives inside the Gorilla Bahini project (DEC-004). This determines whether the existing campaign content is retired.
4. **Title.** Official title is LAST SIGNAL: CHATTOGRAM. DEC-003 remains open.
5. **Session length and replay.** Confirm the 9–11 hour target, which implies about 5 to 6 minutes per block across 110 blocks, is a risk to be re-estimated. Specify the replay-length target. Replay length is not estimated in this version.
7. **Owner Directive timing.** The surge is on the morning the last signal is due (Owner Directive, section 5.0). The screenplay places the finale (C07-11) on the morning of Day 19 (21 March 2027, ASSUMPTION), but C07-08 to C07-10 at dusk on Day 18. DIR-04 and DIR-03 reconcile the arrival and reply times (`MISSION_DESIGN.md`, section 8). This is open.
6. **Shared surnames.** The design assumes no relation between Montasir Mustafa and Taisir Mustafa, and between Nafees Abrar and Ahanaf Abrar (DEC-005). If that changes, the chapter 06 and 07 relationship scenes must be revised.
