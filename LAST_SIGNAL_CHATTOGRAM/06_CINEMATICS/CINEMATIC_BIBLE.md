# CINEMATIC BIBLE — LAST SIGNAL: CHATTOGRAM

**Owner:** Animation Director (DIR-06), with the Creative Director for cinematic direction.
**Status:** DRAFT, UNDER REVIEW. Not QA-verified. Not approved. Not COMPLETE.
**Task-board ID:** MISSING. No LAST SIGNAL cinematic entry exists in `GAME_STUDIO/PROJECT_MANAGEMENT/TASK_BOARD.md`. Raise with EX-05 before submission.
**Canon sources:** `../CANON_BRIEF.md` (binding), `../03_SCREENPLAY/` (scene IDs), `../07_ENVIRONMENT/AUDIO_BIBLE.md` (MUS- cue IDs), `ART_BIBLE.md`, `WEATHER_AND_ATMOSPHERE.md`, `../04_GAMEPLAY/ACCESSIBILITY.md`.
**Companion files:** `OPENING_SEQUENCE.md`, `CHAPTER_CINEMATICS.md`, `FINAL_SEQUENCE.md`, `CREDITS_SEQUENCE.md`.
**Labels:** ASSUMPTION marks creative choices. UNVERIFIED marks any real place or weather fact not yet verified. No commercial game or film was used as a visual reference.

---

## 1. Principles

1. **The city is the protagonist's home.** Cinematics show Chattogram as ordinary before they show anything wrong with it. Colour is not drained from the city to signal seriousness (ART_BIBLE 3.1).
2. **Witness, do not spectacle.** Violence, injury and death are never shown. Loss is carried by reaction, by objects that stand for people, by the procedural voice of a log, and by silence (ART_BIBLE 8.2).
3. **The player keeps the eyes.** Cinematics are authored in the player's own sight line wherever the screenplay puts Montasir in the scene. The player is never moved against their own look.
4. **Sound leads.** The audio mix carries the emotional information. Picture cuts follow sound, not the reverse (AUDIO_BIBLE 11.1).
5. **No cinematic makes a decision.** Choices stay in the player's hands. Where the screenplay offers a prompt, the cinematic holds until it is answered or the player chooses to let it run.

---

## 2. Camera language

### 2.1 Modes
Every cinematic is tagged with one mode per shot.

| Mode | Meaning | Use |
|---|---|---|
| **F** First person | Camera at Montasir's eye height (about 1.6 m, ART_BIBLE 2). Montasir's hands, service boots and handset are visible. | Default for all scenes Montasir is in. |
| **S** Screen-only | Camera on a device, handset light or log page. No body. | Radio, phone and log scenes (C05-02, C05-03, C02-07). |
| **O** Observer | Authored third-person cut to a shot Montasir is in. Used sparingly. | Shared-frame beats (PRO-08), memory, and the opening (OPN-01). |
| **M** Memory | Memory register and reduced-motion form (see 2.4). | CIN-PRO-03, CIN-03-01. |

### 2.2 When the camera leaves first person
The camera may leave first person only for one of these reasons:
1. Montasir is physically in the frame and the screenplay describes him from outside (PRO-08, PRO-05 pull-back).
2. The event happens where he is not present, or is not able to see it (a shot of the sea wall during the capsize is heard, not seen).
3. A memory is shown (mode M).
4. The opening and credits (OPN-01, CRD-01).

Outside these, the camera stays on Montasir's sight line, including during Nafees's ramp recording (CIN-04-01, first-person hands on the phone).

### 2.3 Player agency inside cinematics
- **Look:** during any F-mode cinematic the player keeps yaw and pitch control within a limit of ±30 degrees, so the player can still look at the empty chair (C02-01), the pencilled wall (PRO-02) or the sea. The limit is removed in S mode, which is screen-only.
- **Prompts:** where the screenplay has a PLAYER INTERACTION prompt inside a scene (e.g. PRO-06, C02-08, C07-10), the cinematic holds on the prompt. It does not auto-resolve.
- **Pause:** every cinematic can be paused. Memory and recording playback pause on the first input (C07-09: "the player may pause the recording once, before the 'Three' line").
- **Skip:** every cinematic has a skip-to-read control, as ACCESSIBILITY section 10 requires. Skip shows the text form and then gives the same choices. Skip never removes a decision, a required memory's content or a required line.
- **Handover:** a cinematic ends with a control handover. The camera returns to the player's own eye line over at least one second, so the player never loses orientation.

### 2.4 Memory form and reduced motion
- **Full form:** memory register grade (3.4), slow drift of 0.5 m or less, shallow focus.
- **Reduced-motion form:** no camera drift. A still image or slow fade in place of movement (ACCESSIBILITY section 5). Used by default for CIN-PRO-03 and CIN-03-01 when the option is on.
- **Text-only form:** a short scripted passage over a still image (INTERACTION_SYSTEMS 154).
- Camera shake from events is replaced by a still camera plus a subtitle or sound cue (ACCESSIBILITY 5.2).

### 2.5 Lens, depth and motion
- Moderate lens (roughly 35–50 mm equivalent) for most F-mode shots. Wider only for the Patenga shoreline and the city establishing shots (ART_BIBLE 2).
- Shallow focus in close conversation and grief. Deep focus for the city and the finale.
- No Dutch angles, lens flare, fisheye, or head bob in cinematics. Head sway is off in cinematic mode.
- Handheld movement is used only in CIN-01-02 (the gate, "handheld at Montasir's shoulder") and CIN-06-01 (the torch). Elsewhere the camera is locked, dollied or cranes.

### 2.6 Shot vocabulary
Shot codes used in the chapter and final files:

| Code | Meaning |
|---|---|
| EWS / WS | Extreme wide / wide establishing |
| MS / MCU / CU / ECU | Medium shot / medium close-up / close-up / extreme close-up |
| 2S | Two-shot |
| OTS | Over-the-shoulder |
| INS | Insert (object, screen, page) |
| POV | Point of view (Montasir's sight line) |
| LOCK | Locked camera |
| PUSH / PULL / TRACK / CRANE / DRIFT | Movement. DRIFT is the listening drift: the camera slowly moves to whoever is speaking, as the screenplay asks (e.g. C01-04, PRO-03) |
| CUT-ON-SOUND | Picture cut lands on the next sound's first attack |

Rules: cuts respect the line of action (ART_BIBLE 10.1). Negative space is used in grief scenes (ART_BIBLE 10.4). No "hero on a rubble heap", no slow-motion walk through debris, no silhouette against a burning sky (ART_BIBLE 10.10).

---

## 3. Lighting and colour per emotional register

### 3.1 Registers
| Register | Used for | Grade rule |
|---|---|---|
| **Ordinary civilian** | Market, tea stall, home, school, rooftop, banter, the Prologue | Natural saturation, moderate contrast, neutral to warm. Fruit, cloth, paint and signage stay lively (ART_BIBLE 3.1). |
| **Crisis** | Briefings, relay, aid post, search, sea wall in the outage | Reduced saturation, not zero. Skin honest. Shadows keep detail. Cooler light; warm only at a human focal point (a lamp, a torch). |
| **Tragic** | Loss, log, grief (Chapter 05), confrontation (Chapter 06) | Crisis grade with the environment drained further. Faces never greyed. No sepia, teal-and-orange, bleach bypass, or named commercial look (ART_BIBLE 3.2). |
| **Radio/screen** | Handsets, phones, the clip, the civil voice | Cool blue-white, narrow band. Screens are the brightest objects in the frame and are never used for drama beyond their light. |
| **Memory** | CIN-PRO-03 and CIN-03-01 | Ordinary register with lower contrast and softer focus. No sepia, no vignette, no added grain (ASSUMPTION; see Section 9, item 1). |

### 3.2 Lighting motivation
Every light has a visible origin (ART_BIBLE 6.4): bench lamp, fluorescent tube, generator bulb, torch, phone glow, sea light, boat lamp. No invisible key light. Power-cut scenes use only lanterns, screens, torches and headlights (WEATHER 7).

### 3.3 Transition between registers
A register change needs a story event. It happens across the scene or on a deliberate cut, never as a flash within one shot (ART_BIBLE 3.2). In a scene that starts ordinary and turns, the drain begins at the moment the audience understands the event, and light and sound lead the grade.

---

## 4. Transition grammar

| Transition | Use |
|---|---|
| **Hard cut on action** | Default between shots within a scene. |
| **Sound bridge** | Next scene's audio starts 1–2 s before its picture. Used across most scene boundaries. |
| **Carrier cut** | Radio hiss or carrier carries from one scene into the next without black. Used at the relay goes quiet (PRO-10 to PRO-12). |
| **Match cut** | Hands, notebook, handset, pencil. Used for parallel action (C01-04 ticking, C06-01 torch). |
| **Dissolve** | Time skip of an hour or more (C03-02 to C03-03 is a cut, C03-01 to C03-02 is a dissolve, per screenplay). |
| **Fade to black under sea** | Chapter end. Sea sound continues under the black and carries into the title card (PRO-12 transition). |
| **Title card** | Exact canon title text: "PROLOGUE — THE FIRST DAY", "CHAPTER 01 — THE STATIC", through "CHAPTER 07 — THE LAST SIGNAL". Titles are never presented as status labels (WEATHER 8 note). |
| **Hard cut to black** | Used only at the resolver after C07-10 and for the grief silences. |

**Silence rule (AUDIO_BIBLE 1.2):** a silence over 4 s has a visual or dialogue anchor. Shock silence is used at most twice per chapter.

---

## 5. Non-graphic and sensitive-content rules

1. No visible wounds, blood, medical procedure in close detail, or body. Heba's clinical treatment is shown at distance and in the hands (ART_BIBLE 8.2).
2. **Nafees Abrar's death is off-screen.** It is carried by the radio transmission (C05-03), the log line (C05-07) and Heba's words to Ahanaf (C06-02). No body, wound, or close view of injury appears at any point.
3. **Ahanaf's injury** is a splinted lower leg. The swelling is seen at distance. The camera stays on hands and the splint (C06-02).
4. **Amena Mridha's death and burial** are carried by Rokeya's words and a tarpaulin weighted by stones. Nothing is shown of the body.
5. **Children** are never in peril on screen, including in memory. Lamia (C05-02 onward) is heard and seen only as a child receiving care at distance. Shathi and Tuli are seen with bandages and cards, never with injury close up.
6. **Religious sound** (azan, temple bells) stays in the ambience layer. It is never a jump-cue, never the music, and never a clue except in the fabricated clip, where it is a deliberate wrong-hour defect (AUDIO_BIBLE 2.3). Call timings are ASSUMPTION pending the Cultural authenticity reviewer.
7. **Weapons** are carried, not used. No handling sequence, no operational detail, no visible tactic (CANON_BRIEF 0.4; ART_BIBLE 7.4). Real sensitive sites are never framed as targets or cover (ART_BIBLE 10.6).
8. **Review:** every shot that involves injury or death goes to the Art Director, Narrative Director and QA Director before approval (ART_BIBLE 8.2 item 8).

---

## 6. Music and sound direction

- Music is cited by MUS- ID from AUDIO_BIBLE section 10. No new cue ID is minted in this folder. Where a cinematic needs a cue the Audio Bible does not provide, the file says so as **REQUEST to DIR-05**.
- The mix follows AUDIO_BIBLE 11: dialogue first, radio second, ambience third, music fourth. Music never enters over an essential line.
- Music is the first layer to give way. Shock and grief silences override all layers (11.2).
- Ambient city sound for every location is general sound type only, until geographic verification (AUDIO_BIBLE 2).

---

## 7. Accessibility

- Subtitles are on by default and cannot be turned off for radio or announcements. Radio and loudspeaker lines carry their source label (AUDIO_BIBLE 12).
- Each fair-play sound cue (FP-01 to FP-04) has a bracketed accessibility note, shown only when "Detailed audio notes" is on.
- No flashing. The status LED changes colour slowly. No strobe on the clip playback.
- All emotional or plot audio cues have a subtitle or UI representation.
- Reduced motion, camera-sway, and skip rules apply to every cinematic (Section 2.3, 2.4).

---

## 8. Table of cinematics

Mode key: F, S, O, M (2.1). Skip: all cinematics are skippable to read (2.3). MUS cues are AUDIO_BIBLE IDs or REQUEST.

| Cinematic ID | Title (working) | Scene IDs | Modes | Music (MUS-) | Chapter file |
|---|---|---|---|---|---|
| OPN-01 | Before the Check | Precedes PRO-01 | O, then F | MUS-P01 | OPENING_SEQUENCE.md |
| CIN-PRO-01 | The Carrier | PRO-10 (19:10), PRO-12 | F, S | MUS-P03 | CHAPTER_CINEMATICS.md |
| CIN-PRO-02 | Play This If I'm Dull | PRO-08 | F, O | MUS-P02 | CHAPTER_CINEMATICS.md |
| CIN-PRO-03 | The Staircase (memory M-01) | Narration in PRO-03 (no scene ID; see Section 9) | M | MUS-P01 (low) | CHAPTER_CINEMATICS.md |
| CIN-01-01 | Maintain Composure | C01-01 | F | MUS-01A | CHAPTER_CINEMATICS.md |
| CIN-01-02 | Forty Minutes Too Long | C01-06 | F, O | none; MUS-01B on Heba's entry | CHAPTER_CINEMATICS.md |
| CIN-01-03 | Two Taps | C01-08 | F | none | CHAPTER_CINEMATICS.md |
| CIN-02-01 | The Second Chair | C02-01 | F | none | CHAPTER_CINEMATICS.md |
| CIN-02-02 | Low | C02-05 | S, F | none | CHAPTER_CINEMATICS.md |
| CIN-02-03 | Six Screens | C02-07 | S | MUS-02A (from first play) | CHAPTER_CINEMATICS.md |
| CIN-02-04 | Send | C02-08 | F, S | MUS-02A (ends on forward) | CHAPTER_CINEMATICS.md |
| CIN-03-01 | The Drain (memory M-02) | C03-08 (told) | M, F | MUS-P01 (low) | CHAPTER_CINEMATICS.md |
| CIN-03-02 | The Light | C03-10 | F, O | MUS-03B | CHAPTER_CINEMATICS.md |
| CIN-04-01 | The Ramp | C04-10 | F | MUS-P02 | CHAPTER_CINEMATICS.md |
| CIN-04-02 | 18:10 | C04-11 | F, O | REQUEST (held note, MUS-04B-derived) | CHAPTER_CINEMATICS.md |
| CIN-05-01 | Two Sugar | C05-02, C05-03 | S | MUS-05A (after grief silence) | CHAPTER_CINEMATICS.md |
| CIN-05-02 | Deceased | C05-07 | S, F | MUS-05B | CHAPTER_CINEMATICS.md |
| CIN-06-01 | Two and One | C06-01 | F | none | CHAPTER_CINEMATICS.md |
| CIN-06-02 | Ami Ahanaf Abrar | C06-02 | F, O | MUS-06A | CHAPTER_CINEMATICS.md |
| CIN-06-03 | The Page | C06-12 | F | none | CHAPTER_CINEMATICS.md |
| CIN-07-01 | Reactions | C07-01 | F, S | none | CHAPTER_CINEMATICS.md |
| CIN-07-02 | The Empty Place | C07-04 | O | MUS-07A | CHAPTER_CINEMATICS.md |
| CIN-07-03 | The Recording | C07-09 | F, O | MUS-07B (tail only; Section 9) | CHAPTER_CINEMATICS.md |
| CIN-07-04 | The Reply | C07-10 (first part) | F, O | MUS-07C (at question) | CHAPTER_CINEMATICS.md |
| CIN-FIN-01 | Dusk at Patenga | C07-08 | O, F | MUS-07A | FINAL_SEQUENCE.md |
| CIN-FIN-02 | The Question Card | C07-10 (close) | O | MUS-07C | FINAL_SEQUENCE.md |
| CIN-END-A | The Truth | END-A-01 to END-A-04 | F, O | MUS-07A (coda) | FINAL_SEQUENCE.md |
| CIN-END-B | The Brotherhood | END-B-01 to END-B-04 | F, O | MUS-07A (coda) | FINAL_SEQUENCE.md |
| CIN-END-C | The Silence | END-C-01 to END-C-04 | F, O | MUS-05B (coda) | FINAL_SEQUENCE.md |
| CRD-01 | Credits | None (post-resolver) | O | MUS-07A, then none | CREDITS_SEQUENCE.md |

---

## 9. Open items, assumptions and unreconciled scenes

1. **Memory grade (ASSUMPTION).** The memory register is not in the Art Bible. It needs a Graphics and Art Director decision and a DECISION_REGISTER entry through DIR-06. It must not be sepia (ART_BIBLE section 12 flags the conflict with the studio art bible).
2. **CIN-PRO-03 has no scene ID.** The staircase memory exists only as narration in PRO-03. Narrative must add a scene ID before production.
3. **Chapter 05 and Chapter 06 are not reconciled.** CHAPTER_06's header records that CHAPTER_05 was not reconciled in its pass, and CHAPTER_05 open question 10 says the Chapter 06 opening (C06-01, Day 13 06:00, Mridha torch call) must be reconciled with the Lamia and Kamal scenes (C05-02 to C05-12), where the boat team has not yet been told the search has moved to the shed. This folder cuts hard from C05-12 (Day 12, 22:00) to C06-01 (Day 13, 06:00) and does not depict how the search moved or who was told. Dependent points, all unresolved: Heba telling Ahanaf of Nafees's death (C06-02); the father not told (C05-11); Sohel's transfer request (C05-10); the Lamia and Kamal payoffs.
4. **CQ-5, speaker of the final question.** The screenplay (C07-10) has narration ask it. AUDIO_BIBLE 9.5 has an unaccompanied voice sing it. ENDING_SCENES has Nafees ask it in E-3. This folder follows the screenplay for the text and the Audio Bible for the sound. Narrative Director to rule.
5. **MUS-07B and C07-09.** AUDIO_BIBLE lists MUS-07B with "plucked string and hand percussion in full form, with recording audio". C07-09 says the playback has no music. This folder keeps the speech music-free and uses MUS-07B only as a two-second tail after the last line. Audio Director to confirm.
6. **Chapter 05 weather.** WEATHER 8 says Chapter 05 has no storms. C05-01 has a surge and C05-03 has rain on the cabin roof. This folder uses rain as sound only and keeps the surge as a rising tide, not a storm. Art Director to confirm.
7. **Finale weather.** WEATHER 5 approves sea fog at two or three moments. This folder uses fog only at the dawn wall (CIN-07-02). Dusk scenes are clear with haze. Fog frequency at Patenga is UNVERIFIED.
8. **Rumi's pronoun.** The screenplay uses both forms. This folder writes "Rumi" only. Narrative to settle.
9. **Other open items.** CQ-4 (Ahanaf present in Ending C, per ENDINGS.md; STORY_OVERVIEW has him leave), CQ-7 and CQ-15 (recording timing and length). Nothing here hard-codes a recording duration.
10. **Production matrix naming.** DEPENDENCY_MATRIX expects `06_CINEMATICS/PROLOGUE_SHOTS.md` and `CHAPTER_07_SHOTS.md`. This folder uses the five file names set in the brief. Production Director (COO) to reconcile.
11. **Bangla lines.** All Bangla in these files is draft and needs native review from a Chattogram reviewer before recording (CQ-10).
12. **Taisir** is a woman. She is "she" in every file.
