# LAST SIGNAL: CHATTOGRAM — Mission Design

**Status: UNDER REVIEW.** Drafted by the Chief Product Officer (EX-05). Not QA-approved. Revision 3 (2026-12-06): scene count corrected to 110 blocks and the finale aligned to the screenplay's C07-11 block. Revision 2 followed FAILED QA (`11_QUALITY_ASSURANCE/FINAL_GDD_APPROVAL.md`, section 4). Changes are logged in `REVISION_LOG.md` in this folder. Revision 3 has not been QA-tested.
**Read with:** `GAMEPLAY_DESIGN.md`, `PLAYER_SYSTEMS.md`, `INTERACTION_SYSTEMS.md`.
**Canon basis:** `../CANON_BRIEF.md`, sections 2, 4, 5 (including the Owner Directive, section 5.0) and 6.
**Authoritative sources for content:** scene content is in `../03_SCREENPLAY/` (scene blocks, IDs `PRO-01` to `C07-11`, `END-A-01` to `END-C-04`). Decision and variable content is in `../05_BRANCHING_NARRATIVE/` (`DECISION_SYSTEM.md`, `NARRATIVE_VARIABLES.md`, `ENDINGS.md`). This file does not restate scene content or numbers. It maps gameplay structure onto those IDs.

---

## 0. Shared rules

**Numbering.** Mission number equals chapter number. The Prologue is Mission 0. THE QUIET HOUR is Mission 5. Chapter 06 is played as two mission units (6A and 6B, section 2).

**Decision IDs.** The IDs in `DECISION_SYSTEM.md` are used: MAJ-01 to MAJ-06 and MIN-01 to MIN-09 (section 1.1). The four plot-level decisions D1 to D4 are registered in section 1.2 of the same file under their screenplay labels, and this document uses those labels. Gameplay documents do not invent decision IDs.

**Variables.** Only the variables in `NARRATIVE_VARIABLES.md` section 2 are used. The five scalar variables (TRUST, ACCOUNTABILITY, TEAM_BOND, CIVILIAN_TRUST, TRUTH_DISCLOSED) are integers 0 to 10. CHARACTER_RELATIONSHIPS are ten pairs at −3 to +3. Seven are live (M–N, M–A, M–T, M–H, N–A, N–T, N–H). A–T, A–H and T–H are static (`NARRATIVE_VARIABLES.md`, section 2.6). FORWARD_STANCE and AHANAF_PRIVACY are flags read by the ending resolver. Variable writes are not restated here. They are in `DECISION_SYSTEM.md` sections 1.1 and 1.2.

**Memory cap.** At most 10 memory sequences (`INTERACTION_SYSTEMS.md`, section 5.4). The current screenplay requires none. Which objects, if any, become required memories is an open question for DIR-04 (section 9).

**Source Checks do not write persistent state.** A Source Check result is shown in the Sources app and the Journal, and the player may revise it. No persistent variable or flag is written by a Source Check. Where a later screenplay block reacts to what the player found, that reaction is authored in that block, and the block is named in the mission table below.

**No failure ends the game.** The word "failure" in this document means something the player did not intend, not a game-over. No mission contains a failure state that changes survival, the finale, or the ending resolver. Where a screenplay block has an alternate branch, it is listed as a screenplay branch, not as a gameplay failure.

**Silence.** Silence is a recorded choice (`DECISION_SYSTEM.md`, section 3). No prompt has a timer.

**Unanswered lines.** A call or message that the player does not answer is recorded when the player moves on. No window closes by itself. This is the proposed resolution of the 12-second window in MIN-01 and MIN-07 (`DECISION_SYSTEM.md`, section 4). It is routed to DIR-03 to confirm, and it applies to every mission below.

**Combat.** Non-graphic and cinematic only. No player-controlled firing (ASSUMPTION, `GAMEPLAY_DESIGN.md`, section 6.3). No weapon handling, tactics or security detail appears in any mission.

**Geography.** Places are named only where `03_SCREENPLAY` names them, and their verification status is carried from the screenplay LOCATION lines. Patenga Sea Beach is the only named beach. Its extent is MISSING (`08_CHATTOGRAM_GEOGRAPHY`), so it is blocked for production until geography is verified.

---

## 1. Scope in scene blocks

One **scene block** is one `SCENE ID` in `03_SCREENPLAY`. It is the unit the scripting pipeline authors and the unit this document counts. One **play scene** is one block as played. The two are the same, so no block is split in play. A **mission** is a canon chapter (PRO, C01 to C07). A **mission unit** is the production grouping used for scope, scheduling and the slice. The budget in `GAMEPLAY_DESIGN.md`, section 9.1, uses these units.

| Mission unit | Canon | Blocks | Block IDs | Gameplay role |
|---|---|---|---|---|
| U00 | Mission 0, THE FIRST DAY | 12 | PRO-01 to PRO-12 | Slice |
| U01 | Mission 1, THE STATIC | 12 | C01-01 to C01-12 | Slice |
| U02 | Mission 2, UNVERIFIED | 12 | C02-01 to C02-12 | |
| U03 | Mission 3, NAMES ON THE LIST | 12 | C03-01 to C03-12 | |
| U04 | Mission 4, THE HUMAN QUEUE | 11 | C04-01 to C04-11 | |
| U05 | Mission 5, THE QUIET HOUR | 12 | C05-01 to C05-12 | |
| U06A | Mission 6, part A | 8 | C06-01 to C06-08 | Proposed split |
| U06B | Mission 6, part B | 8 | C06-09 to C06-16 | Proposed split |
| U07 | Mission 7, THE LAST SIGNAL | 11 | C07-01 to C07-11 | |
| U08 | Coda, record variant A | 4 | END-A-01 to END-A-04 | Branch |
| U09 | Coda, record variant B | 4 | END-B-01 to END-B-04 | Branch |
| U10 | Coda, record variant C | 4 | END-C-01 to END-C-04 | Branch |
| | **Total** | **110** | | |

Notes:
- The 12 units sum to the 110 blocks in the screenplay (PRO 12, C01 12, C02 12, C03 12, C04 11, C05 12, C06 16, C07 11, END 12). The sum is checked: 12+12+12+12+11+12+8+8+11+4+4+4 = 110.
- Chapter 06 has 16 blocks. Splitting it into 6A and 6B is a proposal. The boundary falls between C06-08 (the handover tick) and C06-09 (Taisir's refusals). DIR-04 confirms it.
- The surge and the signal-log card are not separate blocks. They are written inside C07-11 (the common finale, section 8), which is one of the 110. No block is added and the total is not 111.
- **Scope basis:** the scene count of the screenplay (110 blocks) as of the finale revision. The CPO decision that scope equals the screenplay is not yet recorded; routed to CPO for registration.
- The ending units U08 to U10 are codas that run after the finale. They are branched by the ending resolver (`ENDINGS.md`, section 1.2). The finale before them is not branched.
- **Slice (prototype and vertical slice):** U00 and U01 = PRO-01 to PRO-12 and C01-01 to C01-12 = **24 blocks**. The slice contains no Patenga Sea Beach block. The screenplay places the prologue and Chapter 01 in the Patenga coastal zone (LOCATION lines), which is a zone name, not the beach. Whether that zone is the vertical-slice area under DEC-006 is an owner decision.

---

## 2. Mission summaries

Each entry gives the mission unit, its screenplay blocks, the decisions it carries (by MAJ or MIN ID, or by label D1 to D4), its Source Check opportunities, and the rule that applies to it. Content for each block is in the screenplay.

### Mission 0 — THE FIRST DAY (U00, PRO-01 to PRO-12)
- **Verbs:** listen, talk, examine. The trailer note (PRO-08) is heard without a write.
- **Decisions:** none. The screenplay has no decision prompt in the Prologue.
- **Source Check:** none required.
- **Ends on:** PRO-12, the relay returns and reads place names, and the line "It didn't breathe" (Ahanaf).

### Mission 1 — THE STATIC (U01, C01-01 to C01-12)
- **Verbs:** verify, assist, decide.
- **Decisions:**
  - MIN-03 (Heba's first contact): redirect in C01-02; concede in C01-07.
  - MIN-02 (Nafees's joke in the outage): offered in C01-09.
  - D1 (the civil notice, TOLD or NOT TOLD, at the 06:00 team check, C01-12): plot-level decision, registered in `DECISION_SYSTEM.md`, section 1.2.
  - MIN-01 is not placed. The 23:30 aid-post call is canon-fixed as unanswered for about forty minutes in C01-11. Routed to DIR-03.
- **Source Check:** the forward of the port-road rumour (C01-05) is a teaching beat. The team's correction is in the screenplay, so no check is required.

### Mission 2 — UNVERIFIED (U02, C02-01 to C02-12)
- **Verbs:** verify, decide, listen.
- **Decisions:**
  - MIN-04 (team speculation about Ahanaf): the bunk scene, C02-04.
  - D2 (the forward's audience, SQUAD ONLY or SQUAD AND AID GROUP), C02-08: plot-level decision, registered in `DECISION_SYSTEM.md`, section 1.2.
- **Fixed content:** the forward happens in C02-08 with the text "Verify NOW. Do not share." The forward is fixed text and is not a player choice (`CANON_BRIEF.md`, section 2). The player chooses only the audience in D2. The earlier choice of wording is removed.
- **Source Check:** the clip (C02-07) can be checked against the phone's file summary. The result is shown in the Journal. C03 and C06 carry the later checks.
- **MIN-05** (metadata check) is not placed in the screenplay. Routed to DIR-03 and DIR-04.

### Mission 3 — NAMES ON THE LIST (U03, C03-01 to C03-12)
- **Verbs:** investigate, verify, decide.
- **Decisions:**
  - MIN-06 (the missing-person desk): C03-01 (screenplay purpose names it as the first choice of the chapter).
  - D3 (the search list, OFFICIAL or HEBA), C03-07: plot-level decision (`DECISION_SYSTEM.md`, section 1.2). Its consequence lands in C03-10. DECISION_SYSTEM names the search route "Chapter 03 scene 9"; the screenplay places the decision in C03-07. Routed to DIR-03 and DIR-04.
  - MAJ-01 (private confession to Taisir): C03-12, the end of the chapter.
- **Source Check:** the identical-phrasing check (C03-05), the account of the rumour's origin (C03-06), and the two lists (C03-03 and C03-04). None writes persistent state. All results are Journal-only.

### Mission 4 — THE HUMAN QUEUE (U04, C04-01 to C04-11)
- **Verbs:** assist, decide, listen.
- **Decisions:**
  - MIN-07 (a medical-post line open while Montasir is elsewhere): C04-04. Unanswered means recorded when the player moves on (section 0).
  - MAJ-02 (relief-queue correction): C04-07.
  - D4 (the boat team's assignment, JOINT or HEBA), C04-08: plot-level decision (`DECISION_SYSTEM.md`, section 1.2). The decision is Taisir's.
- **Assistance:** Heba's list and the consent rule (C04-05). The consent rule is a player-facing constraint: the family's name does not leave the post without the family's agreement. The screenplay enforces it in C04-05 and C03-04.

### Mission 5 — THE QUIET HOUR (U05, C05-01 to C05-12)
This mission follows screenplay Chapter 05. The earlier design is withdrawn (GP-03; see `REVISION_LOG.md`).

**Canon requirement:** no combat, no failure state, no timer. These are kept. The capsize and rescue (C05-02, C05-03) are heard over the net, not seen. The loss is delivered by the log line in C05-07. No block shows a body.

- **Verbs:** listen, remember, stay with people. The objective line is hidden by default (`USER_INTERFACE.md`).
- **Decisions:**
  - MAJ-03 (how the unit handles Nafees's loss): C05-08. Its routes (a to e) and the default UNSPOKEN are in `DECISION_SYSTEM.md`, section 6.
  - MIN-08 (Nafees's last voice note, 18:04, recorded at the ramp): C05-08.
  - Heba's line (C05-09) and the refusal to forward a rumour (C05-10) are conversation topics with no write. They are not decisions.
- **Required memory:** none is confirmed. The screenplay stages no memory sequence in Chapter 05. The spare flask (C05-06) and the lanyard (C05-11) are objects with no write. Whether either becomes a required memory is for DIR-04 to decide. Routed. The earlier required memory is removed.
- **Source Check:** none. The earlier "stock room" check is withdrawn because the screenplay has no such scene.
- **Chapter-end:** the voice-note list is open and nothing in it is played (C05-12).

### Mission 6A — THE SOURCE, part A (U06A, C06-01 to C06-08)
- **Verbs:** verify, confront.
- **Decisions:** none. The handover tick variant (C06-08) is an existing screenplay branch. It is related to the MAJ-01 timing question (CQ-3 in the screenplay, routed to EX-05).
- **Source Checks:** Ahanaf's account (C06-04), the inquiry (C06-05), the export and its metadata (C06-06), and the forward confirmed (C06-07). Journal-only.

### Mission 6B — THE SOURCE, part B (U06B, C06-09 to C06-16)
- **Verbs:** confront, decide.
- **Decisions:**
  - Taisir's refusals (C06-09) and Rezwan's memo (C06-10): conversation only, no write. The earlier confrontation prompt is removed.
  - MAJ-05 (Ahanaf's private reason): C06-15. Its three answers and the ask rule are in `DECISION_SYSTEM.md`, section 6.
  - MAJ-04 (the public statement; the screenplay labels it D5, which `DECISION_SYSTEM.md` section 1.3 asks DIR-04 to rename): C06-16. Its gate and stances are in `DECISION_SYSTEM.md` and `ENDINGS.md`.
- **Chapter-end:** the statement is recorded. The stance is read by the resolver, not by this mission.

### Mission 7 — THE LAST SIGNAL (U07, C07-01 to C07-11)
Patenga Sea Beach is the primary setting of this mission. Its geography is blocked (section 0). The finale is a scripted end, not a failure. Section 8 covers it.

- **Verbs:** reflect, reconcile, decide. The player's choices affect what the record says, not who is on the sand.
- **Decisions:**
  - MIN-09 (apology to Taisir, before the statement): C07-05.
  - MAJ-06 (the Patenga reply): C07-10. Its options and gates are in `DECISION_SYSTEM.md`. This mission defines no ending rule of its own. The ending is chosen only by the single resolver in `ENDINGS.md`, section 1 (rules R1 to R5), which runs after C07-11 and selects the coda only.
- **No writes:** C07-06 (Heba's listening session), C07-07 (Ahanaf on the clinic bench), C07-08 (arrival) and C07-11 (the common finale, with the surge and the signal-log card) write nothing (`03_SCREENPLAY` reconciliation log, CQ-14). Their content depends on earlier state only.
- **Reconciliation:** there is no separate "reconciliation" decision in this mission. The reconciliation scenes are the existing blocks above. The earlier reconciliation prompt is removed. Its only inventory entry, MIN-09, is kept.
- **Civilian scene:** C07-01 is the public reaction to the statement. Its text depends on the MAJ-04 result (`03_SCREENPLAY`, C07-01 player interaction note). No choice is offered there.

---

## 3. Chapter-level decision map

| Chapter | Blocks where decided | IDs | Notes |
|---|---|---|---|
| PRO | none | | |
| C01 | C01-02, C01-07, C01-09, C01-12 | MIN-03, MIN-02, D1 | D1 plot-level |
| C02 | C02-04, C02-08 | MIN-04, D2 | D2 plot-level; forward text fixed |
| C03 | C03-01, C03-07, C03-12 | MIN-06, D3, MAJ-01 | D3 plot-level |
| C04 | C04-04, C04-07, C04-08 | MIN-07, MAJ-02, D4 | D4 plot-level |
| C05 | C05-08 | MAJ-03, MIN-08 | |
| C06 | C06-15, C06-16 | MAJ-05, MAJ-04 | |
| C07 | C07-05, C07-10 | MIN-09, MAJ-06 | C07-11 is the common finale and is not branched |

Inventory check against `DECISION_SYSTEM.md` (sections 1.1 and 1.2): MIN-01 and MIN-05 are not placed in the screenplay. Every other MAJ and MIN ID is placed. D1 to D4 are registered as plot-level decisions.

---

## 4. Variable register

This section is a pointer. Writes for each decision are in `DECISION_SYSTEM.md`, sections 1.1 and 1.2. Reads are in `NARRATIVE_VARIABLES.md`, section 5 (variable reader index) and section 3 (state flags). This document does not carry a second copy, because a second copy caused the GP-06 conflict.

---

## 5. Failure states

There are no failure states that end a mission, change survival, or change the ending resolver. Screenplay branches are the only alternative paths, and each is authored in its block. Gameplay does not add branches that the screenplay does not contain. Any proposed alternate scene must be a screenplay block (route to DIR-04).

---

## 6. Civilian assistance

Assistance tasks are short and have no timer. Each mission's assistance is the screenplay's own content (for example, Heba's list in C04-03 and C04-05, the search in C03-10). This document does not add assistance tasks the screenplay does not stage.

---

## 7. Canon checks

- Names, gender and ages: unchanged. Taisir is she/her.
- Chapter names: unchanged, used verbatim.
- The final question: unchanged. It is spoken by Montasir in narration in C07-11, immediately before the surge (section 8). It is not a line in the recording.
- The forward: fixed text (C02-08). The player chooses only the audience (D2).
- Nafees's death: fixed in Chapter 05. Not a player choice.
- Ahanaf: found alive in Chapter 06. Present at the beach in every ending (Owner Directive, section 5.0).

---

## 8. Mission 7 finale (Owner Directive, section 5.0)

The finale is one scripted sequence. It is not branched. The ending resolver branches only the coda, which is the record.

**Order of the finale (as written in the screenplay, `CHAPTER_07_THE_LAST_SIGNAL.md`):**
1. C07-08, arrival at Patenga Sea Beach, Day 18 at 17:30 in the screenplay (Ahanaf last; Sohel; Taisir first).
2. C07-09, Nafees's recording, delivered in full once (Day 18, 17:50).
3. C07-10, the Patenga reply (MAJ-06), Day 18 at 18:10.
4. **C07-11, the common finale (Day 19, 21 March 2027, ASSUMPTION, 05:40 to 05:52).** The scheduled check-in on the wall. Montasir speaks the final question once, in narration, before the surge. A hard cut follows, mid-sentence. The surge is shown by sound and the cut, and no body is shown. It is an accident of nature and timing, not an attack, with no operational detail. C07-11 is one block and has no player choice and no write.
5. **Signal-log card (held in C07-11 after the cut).** The unit's signal log lists four check-ins: three marked "CONFIRMED LOSS" and one marked "POSITION NOT CONFIRMED". No one is named. The text alternative and the audio description must be identical and must not disambiguate.
6. Coda by ending: U08, U09 or U10, chosen by the resolver in `ENDINGS.md`, section 1. The coda shows what the public, the team and the unit's file say about the four people. The coda rules are routed (section 9).

**Timing conflict (open, not reconciled).** The screenplay places the finale (C07-11) on the morning of Day 19. C07-08 to C07-10 (arrival, recording and reply) stay at dusk on Day 18 (17:30 to 18:10). `ENDINGS.md` (section 2, beats 1 and 2, and E-4) places the arrival and the recording in the morning. The Owner Directive places the finale on the morning the last signal is due. The Day 19 date is an ASSUMPTION in the screenplay. DIR-04 and DIR-03 must reconcile the arrival and reply times. This document does not set a time.

**Foreshadowing rule.** No block before the surge states or implies that any of the four will not survive. Statements of accountability and of the unit's ordinary plans are allowed. A line that says a character will die, or will not return, is not.

**Not a failure.** The surge and the card are identical in every ending and are not affected by any setting, difficulty option, reload, or choice in this mission.

---

## 9. Routed items

- **DIR-03 (Creative Director):** confirm the window rule for MIN-01 and MIN-07 (`DECISION_SYSTEM.md`, section 4 still has a 12-second window); decide the placement of MIN-01 and MIN-05; remove the M-ID column from the crosswalk in `DECISION_SYSTEM.md` section 1.3, which this document no longer uses; reconcile the D3 location (C03-07 in the screenplay; "Chapter 03 scene 9" in DECISION_SYSTEM 1.2). Checked against the revised 05: D1 to D4 have IDs (1.2); the flags 04 had flagged are removed (NARRATIVE_VARIABLES 3.2); all four are present at the finale (ENDINGS 2).
- **DIR-04 (Narrative Director):** confirm the U06A and U06B split; reconcile the Day 18 dusk setting of C07-08 to C07-10 with the morning finale in `ENDINGS.md` (E-4, section 2); check that C07-11 (the surge, the signal-log card and the final question in narration, now written in 03) matches the Owner Directive; check ENDING_SCENES END-A-01 to END-C-04 against `ENDINGS.md` sections 3 to 5, which are record-only, including who is on the sand at the surge (C07-08 lists Sohel; the Owner Directive and ENDINGS name four); confirm whether C05-06 and C05-11 (flask, lanyard) stage memory sequences; rename the screenplay's D5 label to MAJ-04 (`DECISION_SYSTEM.md` 1.3).
- **EX-01 (CEO):** the vertical-slice area under DEC-006 (the slice contains no Patenga Sea Beach block; the Patenga coastal zone name appears in its locations); the owner decision on the number of mission units and the 12-unit grouping.
- **DIR-08 and EX-03:** the 40-scene figure in `09_TECHNICAL_DESIGN` (REQ-084, TECHNICAL_ARCHITECTURE line 563, GAME_ENGINE_EVALUATION lines 42, 57 and 157) is superseded by 110 blocks and must be re-sized. The scope basis (110 blocks) is not yet a recorded CPO decision (section 1). The schedule is not set in this document.
- **Owner:** GP-07, the rifle prop (`GAMEPLAY_DESIGN.md`, section 6.3), is still an assumption awaiting confirmation.
