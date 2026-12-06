# QA RE-RUN: GATES 1, 2, 4, 5 AND 7. LAST SIGNAL: CHATTOGRAM

**Reviewer:** QA Director (DIR-09), reporting to EX-01
**Review date:** 2026-12-06
**Scope:** Gates 1 (requirement compliance), 2 (narrative consistency), 4 (gameplay coherence), 5 (technical feasibility), 7 (independent approval). Gates 3 (geography) and 6 (cultural authenticity) are NOT assessed here; a separate reviewer owns them. An untracked file `11_QUALITY_ASSURANCE/QA_RERUN_GATES_3_6.md` exists in the working tree; it was not read or relied on.
**Gate numbering:** this report uses the CANON_BRIEF section 8 numbering (1 to 7). The studio `GAME_STUDIO/MANAGEMENT/QUALITY_GATES.md` numbers gates differently (1 requirement, 2 department, 3 technical, 4 integration, 5 independent QA, 6 executive). Section 7 of this report is the independent-approval gate.
**Base path for relative citations:** `/home/user/futty/LAST_SIGNAL_CHATTOGRAM/` (unless a path begins with `GAME_STUDIO/`, which is relative to `/home/user/futty/`).
**Prior verdict:** `11_QUALITY_ASSURANCE/FINAL_GDD_APPROVAL.md` (FAILED). This report re-tests the items that verdict required.

---

## VERDICT

| Gate | Result | Blocking basis (short) |
|---|---|---|
| 1. Requirement compliance | **FAIL** (Section 19 separately OPEN-OWNER) | No task-board IDs for any LAST SIGNAL deliverable; decision register lacks DEC-003 to DEC-006 and the A-1/A-3 rulings; D-008 card requirement not met (Gate 2). |
| 2. Narrative consistency | **FAIL** | Finale card differs between files and may name the unconfirmed check-in; retrospective narration still present; finale day and recording time conflict across 5 files; PLOT beat 4 conflicts with C07-04. |
| 4. Gameplay coherence | **CONDITIONAL** | Ending rule is now single-sourced and consistent (PASS in substance). Remaining: stale scope and timing text in MISSION_DESIGN, three flags without a screenplay reader, rifle prop unconfirmed. |
| 5. Technical feasibility | **FAIL** | Scene count stated as 109 in four technical and gameplay documents; the screenplay has 110. Engine not chosen (DEC-004 open). The scope basis (a "CPO scope decision") is not recorded in any register. |
| 7. Independent approval | **NOT GRANTED (FAIL)** | Gates 1, 2 and 5 fail on this pass. Gate 4 is conditional. Gates 3 and 6 are not closed. |

**Status of the deliverable: UNDER REVIEW. Not APPROVED. Not COMPLETE. Not released.** No executive (Gate 6) approval is requested or implied by this report. The result is the same DIR-09 role as the earlier pass; this is a single-agent QA pass, not a second independent tester.

**Positive confirmations (verified this pass):** D-008 is recorded (`GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md:14`). The screenplay now has 110 scene blocks with 15 fields in order, no empty fields and no duplicate IDs. The resolver maps all 88 input combinations to exactly one ending. Ahanaf is present at the beach in every ending across ENDINGS, CH07 and ENDING_SCENES. The surge, the cut and the card are one block with no player input (`03_SCREENPLAY/CHAPTER_07_THE_LAST_SIGNAL.md:385` to `:430`). No body is shown. The final question is verbatim. Names, Taisir's gender and ages pass.

---

## 0. Checks run, and how they were run

| Check | Method | Result |
|---|---|---|
| Scene-field check, all screenplay blocks | Read-only Python (`python3 -I`, inline, no file written). Parses `SCENE ID:` blocks in `03_SCREENPLAY/*.md`. | 110 blocks in 9 files. 0 duplicate IDs. 0 field-order failures. 0 empty fields. |
| Resolver enumeration (ENDINGS section 1.2) | Read-only Python, inline. 4 stances x 2 privacy x bond 0 to 10 = 88. | 88 mapped, 0 unmapped. A = 22, B = 8, C = 58. Matches the prior pass. This tests the rule text, not the game code. |
| Forbidden-name sweep (Samira, Samirah, Choudhury, Chaudhury, Ahnaf, Ahanf) | Read-only Python over all `.md` except `evidence/`. | 7 hits, all in CANON_BRIEF notes, QA reports or revision logs. None in narrative text. |
| Taisir male-pronoun sweep | Read-only Python, sentence-window regex over 01, 03, 04, 05, 06 folders. Heuristic; 47 candidate lines. | Sampled 30 candidates by hand. All refer to other characters (Montasir, Sohel, Rezwan). No male pronoun for Taisir found in the sample. Method limit: a line-by-line read of all 47 was not done. |
| Retrospective narration cues | `grep` on NARRATION lines for since, I've, I have, I still, later, years, afterwards. | See finding G2-02. |
| Card text and roll-call order | `grep -n` per file, full text of C07-11 read. | See finding G2-01. |
| Scope count | Count of `^SCENE ID:` per file, compared with every stated count. | See finding G5-01. |
| Flags with readers | `grep` of flag names in `03_SCREENPLAY` and `NARRATIVE_VARIABLES.md` section 5. | See finding G4-02. |
| Production code unchanged this cycle | `git log --oneline 091532d..HEAD -- games index.html api` (empty); `git status --short`. | No commit since `091532d` touches `games/`, `index.html` or `api/`. Commit `091532d` itself (display strings) remains an open owner ruling (P-01). |
| Section 19 presence | `grep -rl "Section 19" /home/user/futty --exclude-dir=.git` (all file types). | Referenced in 8 files. Criteria text is present in none. |
| Task-board and register IDs | `grep` of `GAME_STUDIO/PROJECT_MANAGEMENT/TASK_BOARD.md` and `DECISION_REGISTER.md`. | TASK_BOARD: only TSK-2026-001 and SIM-001 rows; 0 LAST SIGNAL or LST rows. Register: 0 `DEC-00x` entries. |

No file outside `11_QUALITY_ASSURANCE/` was written. No production file was modified. The only writes are this report.

---

## 1. Source availability

| Source | Status | Effect |
|---|---|---|
| Owner Section 19 acceptance criteria | **Not in repository** (confirmed in all file types) | Gate 1 cannot be checked verbatim. Proxy criteria are used (as the prior pass). **OPEN-OWNER.** |
| `PROJECT_STATUS.md` | Present (`LAST_SIGNAL_CHATTOGRAM/PROJECT_STATUS.md`, 60 lines) | Used. Its gate table and owner decisions 1 to 11 are cited. Owner decision list skips item 9 (LOW, editorial). |
| Root `README.md`, `MASTER_GDD.md` | Present (7 and 105 lines) | Not reviewed in depth; outside the gates' core files. |

---

## 2. Gate 1: Requirement compliance. FAIL

### 2.1 Requirement checks

| # | Requirement (source) | Result | Evidence |
|---|---|---|---|
| R1-01 | Owner directive D-008 recorded in the decision register | PASS | `GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md:14` |
| R1-02 | Owner directive 5.0 implemented: sudden surge, no bodies, four deaths, Ahanaf present, final question verbatim before surge, identical card | **FAIL** (identical card) | Surge, cut and question PASS (`CHAPTER_07_THE_LAST_SIGNAL.md:385` to `:430`). Card not identical across files; see G2-01. |
| R1-03 | Three endings A, B, C kept as record codas, chosen by the existing resolver | PASS in text | `05_BRANCHING_NARRATIVE/ENDINGS.md` section 1.2 and section 2 |
| R1-04 | Scene format (15 fields) | PASS | Read-only check, section 0 |
| R1-05 | Task-board traceability (QA quality standard) | **FAIL** | `CHAPTER_07_THE_LAST_SIGNAL.md:4` ("Task ID: MISSING"); `ENDING_SCENES.md:4` (MISSING); `PROLOGUE.md:5` ("Task-board ID: MISSING"). `TASK_BOARD.md` has no LAST SIGNAL or LST row (count 0). Finding G1-01. |
| R1-06 | Decisions affecting others logged in DECISION_REGISTER (constitution section 3, rule 4) | **FAIL** | DEC-003 to DEC-006 absent (count 0). Ruling A-1 (`03_SCREENPLAY/CHAPTER_06_THE_SOURCE.md:30`) and A-3 (`:31`) not logged. CPO scope decision cited by `09_TECHNICAL_DESIGN/SYSTEM_REQUIREMENTS.md:182` is not in the register. Finding G1-02. |
| R1-07 | Commit `091532d` changed production display strings (CANON 0.1) | **OPEN-OWNER** | No production file changed after `091532d` (git log empty). Authority for `091532d` still unrecorded. P-01 (EX-01 ruling). Not counted as a failure in this pass. |
| R1-08 | Owner Section 19 criteria | **OPEN-OWNER** | Section 1 above. |
| R1-09 | Official title, no real organisation in fictional crime, no copyrighted material | Not re-tested in this pass | Carried from prior pass (PASS on spot check; copyright UNVERIFIED). |

### 2.2 Gate 1 findings

| ID | Severity | Finding | Owner | Required revision |
|---|---|---|---|---|
| G1-01 | HIGH | No task-board IDs for LAST SIGNAL deliverables. Headers say MISSING (`PROLOGUE.md:5`, `CHAPTER_07_THE_LAST_SIGNAL.md:4`, `ENDING_SCENES.md:4`). Prior GV-01 is still open. | EX-03 (COO) | Create TSK/LST IDs, record in each header and in `TASK_BOARD.md` |
| G1-02 | HIGH | Register gaps: DEC-003 to DEC-006 (CANON 10) not logged; A-1 and A-3 rulings not logged; CPO scope decision not logged. D-008 is logged. | EX-01 (register); DIR-03, DIR-04 propose | Log DEC-003 to DEC-006 and the rulings (P-02 to P-07, P-20) |
| G1-03 | OPEN-OWNER | Section 19 acceptance criteria absent. Blocks a verbatim Gate 1 pass. | Owner, via EX-01 | Place Section 19 in repository |

---

## 3. Gate 2: Narrative consistency. FAIL

### 3.1 Requirement checks (prior NC items re-tested)

| Prior item | Re-test result | Evidence |
|---|---|---|
| NC-01 Ahanaf in Ending C | **Closed in text.** Ratification by owner is OPEN-OWNER (P-02). | `05_BRANCHING_NARRATIVE/ENDINGS.md:84`; `CHAPTER_07_THE_LAST_SIGNAL.md:15` (seam, "Ahanaf" in the surviving group); `ENDING_SCENES.md:17`; `01_STORY/PLOT_STRUCTURE.md:320` (rule point 5). "Montasir is alone on the beach" no longer present in SYNOPSIS or STORY_OVERVIEW (grep, 0 hits). |
| NC-02 Ending model | **Closed in text.** One resolver in ENDINGS section 1. MISSION_DESIGN "M7-D1" rule no longer present (grep, 0 hits). PLOT D5 withdrawn (`PLOT_STRUCTURE.md:252`, `DECISION_SYSTEM.md:112`). Resolver: 88/88 mapped. Owner ratification OPEN-OWNER. | `ENDINGS.md:8`, `:20` to `:31` (section 1.2); section 0 of this report. |
| NC-03 North school gate scene C01-06 canon | **Still open.** Scene exists in the screenplay. Not in PLOT, TIMELINE or SYNOPSIS (grep returns only character bibles). | `CHAPTER_01_THE_STATIC.md` C01-06. P-04. |
| NC-04 A-1 and A-3 ruled in screenplay without register entry | **Still open.** A-1 ruling is creative and owner-blocked (P-06). A-3 needs EX-01 (P-07). | `CHAPTER_06_THE_SOURCE.md:30` to `:31`. |
| NC-05 PLOT recording text ("tomorrow") | **Closed.** PLOT now reads "tonight, after this". | `PLOT_STRUCTURE.md:295`. |
| NC-06 recording length | **Open, and the header claim is inaccurate.** The header says "about 300 words" (`CHAPTER_07_THE_LAST_SIGNAL.md:21`, `:334`). The NAFEES (recording) lines in C07-09 count 346 words. Bible-level "2:14" is in `TIMELINE.md:196`. `DIALOGUE_LIBRARY.md:322` (VC-08) still says about three minutes. | G2-05 |
| NC-07 recording delivery time | **Open.** Day 17 07:00 in PLOT and TIMELINE; Day 18 17:50 in CH07 (C07-09). | G2-04 |
| NC-08 D1 to D4 and "TRUST with the Cell" | **Partly closed.** Crosswalk added (`DECISION_SYSTEM.md` section 1.3). "TRUST with the Cell" wording still present in `PLOT_STRUCTURE.md:145` to `:146` and `:181`. | G2-16 |
| NC-09 T5 second refusal clue | Not re-tested in this pass. | Carried from prior pass (PARTIAL). |
| NC-11 thermos colour | **Closed in text.** C06-12 gives no colour. `ENDING_SCENES.md` no longer contains "flask is green" (grep, 0 hits). Montasir bible marks "plain steel, not green" as ASSUMPTION P-12 (`02_CHARACTER_BIBLE/MONTASIR_MUSTAFA.md:135`). | `CH05_RECONCILIATION_LOG.md:150` |
| NC-15 Taisir "three words" | **Partly open.** Bible fixed to "three faint pen marks" (`02_CHARACTER_BIBLE/TAISIR_MUSTAFA.md:101`, `:140`). PROLOGUE still says "writes three words on the back of her hand" (`03_SCREENPLAY/PROLOGUE.md:132`, `:595`, `:639`, `:879`). | G2-14 |
| NC-16 RELATIONSHIP_MAP north road and Ending C | Not re-tested in this pass. | Carried from prior pass. |
| NC-21 Ahanaf injury and place | **Closed in text; ratification OPEN-OWNER (owner decision 3).** Bible now says broken lower leg, shed, hospital (`02_CHARACTER_BIBLE/AHANAF_ABRAR.md:119` to `:120`, `:145` to `:146`). No "wrist" or "sling" in the bible or CH07 (grep). CH06 A-7 (`CHAPTER_06_THE_SOURCE.md:35`) and CQ-1 (`:571`) say "pending ratification". | P-21 |
| NC-22 clip source | **Closed in text; ratification OPEN-OWNER (P-22).** Bible says public recruitment video (`AHANAF_ABRAR.md:89`); PLOT (`PLOT_STRUCTURE.md:314`) and SYNOPSIS (`SYNOPSIS.md:58`) agree. The bible line that named a private voice note as the clip source is gone. | P-22 |
| NC-23 Ahanaf at Patenga dawn | **Open.** PLOT beat 4 says Ahanaf present on crutches at Day 17 dawn (`PLOT_STRUCTURE.md:270`). C07-04 says absent (`CHAPTER_07_THE_LAST_SIGNAL.md:51`, and the note at `:32`). | G2-06 |
| NC-24 voice-note count | **Closed in bible.** Bible now says one full note plus the trailer (`NAFEES_ABRAR.md:84`). The CH05 log counts five items (R-10). Text-level reconciliation in PLOT and TIMELINE not checked. | LOW |
| NC-25 open CQ items | Partly open. CQ-5 closed (speaker is Montasir, `CHAPTER_07_THE_LAST_SIGNAL.md:436`). CQ-10 is Gate 6. Others not re-tested in this pass. | |
| NC-13, NC-14 cinematic codas and epilogue days | **Open, and worse than the prior pass.** See G2-07. | |

### 3.2 Gate 2 findings

| ID | Severity | Location (file:line) | Finding | Owner | Owner decision dependency |
|---|---|---|---|---|---|
| G2-01 | **CRITICAL** | `06_CINEMATICS/FINAL_SEQUENCE.md:132` to `:135`; `06_CINEMATICS/CREDITS_SEQUENCE.md:61` to `:64`; `03_SCREENPLAY/CHAPTER_07_THE_LAST_SIGNAL.md:423` to `:426`; `03_SCREENPLAY/ENDING_SCENES.md:143` to `:146`, `:255` to `:258`, `:363` to `:366` | **The signal log card is not identical across files.** In the cinematic card and credits, "position not confirmed" is CHECK-IN 2. In the screenplay card and all three codas it is entry 4 (05:49). CANON 5.0 and D-008 require one card in every ending, and the card is the same in all three codas per `ENDING_SCENES.md:17`. A second, related problem: in C07-11 the roll is called in the order Taisir (`CHAPTER_07_THE_LAST_SIGNAL.md:399` to `:400`), Heba (`:401`), Ahanaf (`:402`), Montasir (`:403`). If the relay log follows roll order, entry 4 (the unconfirmed one) maps to Montasir. That names the one person the canon says must not be named. This is an inference from order, not an explicit name, but it breaks "nobody is named" in practice. | DIR-06 (card in FINAL_SEQUENCE and CREDITS); DIR-04 (CH07 and ENDING_SCENES); DIR-04 to ensure roll order does not map to log order | Owner should confirm which card text is canon. Under D-008 the screenplay order (entry 4) is the one written in the source files, so the cinematic card should follow it unless the owner rules otherwise. |
| G2-02 | **HIGH** (OPEN-OWNER) | Narration, verified by grep: `03_SCREENPLAY/CHAPTER_01_THE_STATIC.md:822`, `:959`; `CHAPTER_02_UNVERIFIED.md:165`, `:567`; `CHAPTER_03_NAMES_ON_THE_LIST.md:333` ("I have been asked, since"); `CHAPTER_05_THE_QUIET_HOUR.md:261` ("I have read the line a great many times since"), `:442` ("since I'm bad at records now"); `PROLOGUE.md:363`, `:564` ("I still have the trailer"), `:638` ("I've never told her that") | **Montasir's narration still speaks from after the events.** Under D-008 the narrator dies at the surge, so these lines imply survival. The unit's own edit logs record this (`03_SCREENPLAY/REVISION_LOG_ENDINGS.md:118` to `:120`). Count: at least 11 unambiguous retrospective lines in this grep. PROJECT_STATUS owner decision 10 says "about 20" and gives the example "CHAPTER_04 C04-10/11 'since the loss'". That phrase is not in CHAPTER_04 (grep 0 hits); the closest match is `CHAPTER_05_THE_QUIET_HOUR.md:355` ("since" in another sense). The count and the example in PROJECT_STATUS should be corrected. | DIR-04 with the owner | **Owner decision 10 (narrator frame).** Option (a), a notebook kept up to the morning, cannot hold the in-moment narration of C07-10 and C07-11 (for example `CHAPTER_07_THE_LAST_SIGNAL.md:412` "and I was going to say—"). The owner must choose an option that covers the finale narration as well as the earlier lines. Not closed by this report. |
| G2-03 | **HIGH** (OPEN-OWNER for the day) | Finale day and time: `01_STORY/PLOT_STRUCTURE.md:273` (Day 18, 05:50, "at dawn"); `01_STORY/TIMELINE.md:197` to `:198` (20 Mar, 05:50 and 06:00); `01_STORY/SYNOPSIS.md:235` ("At dawn on Day 18"); `03_SCREENPLAY/CHAPTER_07_THE_LAST_SIGNAL.md:388` (DAY 19, 05:40 to 05:52); `06_CINEMATICS/FINAL_SEQUENCE.md:32` (Day 19, 05:30 to 06:20); `05_BRANCHING_NARRATIVE/ENDINGS.md:86` (arrival "morning", undated, reply in the same sequence). Within CH07 the reply is at Day 18, 18:10 (`CHAPTER_07_THE_LAST_SIGNAL.md:357`), after an arrival at dusk on Day 18 (`:277`, 17:30). ENDINGS says the arrival and the reply are both morning. | DIR-04 (CH07), DIR-03 (ENDINGS), EX-05 (MISSION_DESIGN section 8, which still says "DIR-04 must reconcile"), DIR-06 | **Owner-blocked: finale timing.** The owner directive fixes "the morning the unit's last signal is meant to go out", not a day. Owner or EX-01 must ratify Day 19 (CH07, FINAL_SEQUENCE) or Day 18 (PLOT, TIMELINE, SYNOPSIS). Until then the day conflict is open. Also the reply and arrival timing must be one rule. |
| G2-04 | **HIGH** (OPEN-OWNER for the day) | Recording delivery: `01_STORY/PLOT_STRUCTURE.md:272` (Day 17, 07:00); `01_STORY/TIMELINE.md:196` (Day 17, 07:00, "(2:14)"); `CHAPTER_07_THE_LAST_SIGNAL.md:19` (seam, line 19: "delivered at dusk on Day 18"); `:316` (C07-09, DAY 18, 17:50) | Delivery day and time conflict. Same root as the finale day. | DIR-04 (PLOT beat 6 and TIMELINE row) | Owner-blocked with G2-03 (P-10). |
| G2-05 | MEDIUM | `CHAPTER_07_THE_LAST_SIGNAL.md:21`, `:334` (claims "about 300 words"); `:313` to `:353` (the spoken text is 346 words); `DIALOGUE_LIBRARY.md:322` (about three minutes); `TIMELINE.md:196` ("2:14"); `CH05_RECONCILIATION_LOG.md:152` ("DECIDED, implementation routed") | Recording length is not reconciled. The header's "about 300 words" is inaccurate: 346 spoken words is about 2:20 to 2:30 at 140 to 150 words per minute, against 2:14. The 2:14 record has been decided (R-3), but the text has not been trimmed to it, and DIALOGUE_LIBRARY still says about three minutes. | DIR-04 (trim or change the length claim); DIR-04 (DIALOGUE_LIBRARY) | Owner decision not needed unless the owner wants a different length. P-09 (EX-05 listed). |
| G2-06 | HIGH | `01_STORY/PLOT_STRUCTURE.md:270` ("Ahanaf is there on crutches" at Day 17 dawn, "present in every ending") versus `03_SCREENPLAY/CHAPTER_07_THE_LAST_SIGNAL.md:51` (C07-04 "Ahanaf absent") and `:32` ("absent from the Day 17 dawn group by his own choice"). CH07 C07-11 says Day 19 is "the first dawn he has come to the wall" (`:389`). | PLOT beat 4 and CH07 disagree on whether Ahanaf is at the wall on Day 17. (NC-23, still open.) | DIR-04 (align PLOT beat 4 to CH07) | None. Not owner-blocked. P-23. |
| G2-07 | HIGH | `06_CINEMATICS/FINAL_SEQUENCE.md:239` (END-A/B/C-01 to -03 "show ... alive on Days 19 to 24"); `06_CINEMATICS/CINEMATIC_BIBLE.md:231` ("Day 19 to 27 timeline"); `03_SCREENPLAY/ENDING_SCENES.md:46` (END-A-01 DAY 21), `:344` (END-C-04 DAY 30), `:121` (END-A-04 DAY 30); `ENDING_SCENES.md:17` ("the four are not present") | Three different descriptions of the coda timeline. The screenplay codas (Days 21 to 30, four absent) are the record, and they match the directive. The cinematic file still describes codas with the four alive on Days 19 to 24, which contradicts D-008 and the screenplay. | DIR-06 (FINAL_SEQUENCE section 5 item 2; CINEMATIC_BIBLE item 14) | None. D-008 governs. |
| G2-08 | LOW | `01_STORY/PLOT_STRUCTURE.md:311` to `:313` ("This is the only place where the ending rule is stated") versus `05_BRANCHING_NARRATIVE/ENDINGS.md:8` ("Section 1 is the only statement of the ending rule"). PLOT point 6 (`:320`) still describes ENDINGS section 2 as "an evening sequence ... Nafees's recording asks the final question", which ENDINGS no longer says. | Two files each claim to be the single source. The PLOT statement is a pointer plus restatement. | DIR-04 and DIR-03 (agree one source) | None. |
| G2-09 | MEDIUM | `03_SCREENPLAY/PROLOGUE.md:132`, `:595`, `:639`, `:879` ("three words on the back of her hand") versus `02_CHARACTER_BIBLE/TAISIR_MUSTAFA.md:101` ("three faint pen marks") | The device is written differently in the screenplay and the bible (NC-15 partly open). | DIR-04 (PROLOGUE) and DIR-07 (bible) agree one form | None. |
| G2-10 | MEDIUM | `ENDING_SCENES.md:49` (review page "one line marked 'position not confirmed'" under a visible list of four names); `ENDING_SCENES.md` Haq line names the four in order (Ahanaf, Heba, Montasir, Taisir) | Staging risk for the "nobody is named" rule. A visible list with one marked line can point to a name by position. | DIR-04 (remove the mark from the list, or make the marked line unattached to any name) | None. Related to G2-01 and the owner's ruling on card order. |
| G2-11 | LOW | `CHAPTER_07_THE_LAST_SIGNAL.md:247` ("leg in a cast") vs `02_CHARACTER_BIBLE/AHANAF_ABRAR.md:120` ("leg splinted") | Minor wording. | DIR-07 | None |

### 3.3 What passed in Gate 2

Names, gender, ages, kinship (no kinship asserted, DEC-005 open), chapter names, verbatim final question, Ahanaf in every ending, the resolver's totality, the removal of the M7-D1 rule, the Nafees loss staging (off-screen, non-graphic), the surge cut with no body, and the absence of player input in the finale (`CHAPTER_07_THE_LAST_SIGNAL.md` C07-11 PLAYER INTERACTION: "No choice"). Twist plants are not re-tested in this pass beyond the items above.

---

## 4. Gate 4: Gameplay coherence. CONDITIONAL

### 4.1 Requirement checks

| # | Requirement | Result | Evidence |
|---|---|---|---|
| R4-01 | One ending rule used by mission design | PASS | `04_GAMEPLAY/MISSION_DESIGN.md` section 8 defers to ENDINGS section 1.2. No M7-D1 rule remains. |
| R4-02 | Mission units map to screenplay blocks | **FAIL** (stale count) | `MISSION_DESIGN.md:49` (U07 = 10, C07-01 to C07-10); `:52` (total 109); `:57` ("total moves to 111 when they are written"). Actual: C07 has 11 blocks, total 110. See G5-01. |
| R4-03 | Tiffin memory (prior GP-03) | PASS | `CHAPTER_05_THE_QUIET_HOUR.md` contains "tiffin" 0 times. MISSION_DESIGN section 5 says it follows the screenplay (`MISSION_DESIGN.md:108`). |
| R4-04 | Quiet Hour: no failure state, no timer | PASS (carried) | `MISSION_DESIGN.md:172`. |
| R4-05 | Finale not branched; surge not affected by any setting | PASS | `MISSION_DESIGN.md:209`; `CHAPTER_07_THE_LAST_SIGNAL.md` C07-11. |
| R4-06 | Mission 7 finale section consistent with the screenplay | **FAIL** (stale) | `MISSION_DESIGN.md:201` says the surge cut and card are "not yet in the screenplay" (they are, in C07-11). `:205` says the timing conflict is open (dusk versus morning). See G4-01. |
| R4-07 | Unread flags (prior GP-04) | **OPEN** | See G4-02. |
| R4-08 | Rifle prop (prior GP-07, weapon-related) | **OPEN-OWNER** | `04_GAMEPLAY/GAMEPLAY_DESIGN.md:119` (ASSUMPTION: player carries an issued rifle as a cinematic prop). CANON 0.4 restricts weapon detail. Owner must confirm or remove. |

### 4.2 Gate 4 findings

| ID | Severity | Location | Finding | Owner | Dependency |
|---|---|---|---|---|---|
| G4-01 | HIGH | `04_GAMEPLAY/MISSION_DESIGN.md:57`, `:201`, `:205`, `:216` | The Mission 7 section and the revision notes describe the screenplay as it was before this revision (surge and card not yet written; dusk versus morning conflict open; total 111). They must be updated to 110 blocks, one new block C07-11 holding both the surge and card, and the finale day to be set by the owner. | EX-05 (CPO) with DIR-04 | Owner: finale day (G2-03) |
| G4-02 | MEDIUM | Flags CALLER_UNANSWERED (MIN-01, read listed as "Chapter 04 Heba's line", `05_BRANCHING_NARRATIVE/NARRATIVE_VARIABLES.md:124`), SELF_CHECK (MIN-05, "Chapter 03 investigation length", `:125`), QUEUE_SILENCE (MIN-07, "Chapter 05 Taisir's account", `:126`). None of the three names appears in any screenplay scene (grep of `03_SCREENPLAY/*.md`; QUEUE_SILENCE is written in `CHAPTER_04_THE_HUMAN_QUEUE.md` (MIN-07 prompt, line 153) and has no reader in any screenplay file). | Standard applied: a flag has a read site only if a named screenplay scene or gate tests it. The NARRATIVE_VARIABLES section 5 table is an intended-reader list, not evidence of a read. Under this standard three flags have no read site. NOTE_HELD and NAFEES_HANDLING now have read sites in C07-09 (`CHAPTER_07_THE_LAST_SIGNAL.md` FORESHADOWING table). | DIR-03 with DIR-04 | None (P-15). If a formula reader is intended, DIR-03 should name it in the screenplay. |
| G4-03 | MEDIUM | `CHAPTER_07_THE_LAST_SIGNAL.md:21` and `:334` (length claim) | Gameplay sizing of C07-09 follows the stated length. Length not yet reconciled (G2-05). | DIR-04 | None |
| G4-04 | OPEN-OWNER | `04_GAMEPLAY/GAMEPLAY_DESIGN.md:119` | Rifle prop ASSUMPTION. | Owner (weapon content) | Owner confirm or remove |

### 4.3 Gate 4 result basis

CONDITIONAL, not PASS. The ending rule, the Quiet Hour, the Chapter 05 mapping and the finale's non-branching are coherent. The gate cannot pass while MISSION_DESIGN section 8 and section 1 describe a screenplay that no longer exists, while three flags have no read site, and while the finale day is undecided. These are fixable by EX-05 and DIR-03 without owner input, except the finale day and the rifle prop.

---

## 5. Gate 5: Technical feasibility. FAIL

### 5.1 Requirement checks

| # | Requirement | Result | Evidence |
|---|---|---|---|
| R5-01 | Scope is stated consistently with the screenplay | **FAIL** | See G5-01. |
| R5-02 | Engine chosen or decision pending with owner dependency | PASS as pending; not feasible yet | `09_TECHNICAL_DESIGN/GAME_ENGINE_EVALUATION.md` (desk study; scored against the old 40-scene estimate, `:166`). DEC-004 open (`CANON_BRIEF.md:110`). OD-03 browser build open (`SYSTEM_REQUIREMENTS.md`). |
| R5-03 | REQ-209 to REQ-214 match the screenplay (SYSTEM_REQUIREMENTS:393 request) | **PASS** for 209, 211, 214; **FAIL** for 212 and 213 | REQ-209 scripted, no input: C07-11 "No choice" PASS. REQ-211 no body, cut: PASS. REQ-214 question before surge in narration, verbatim: PASS (`CHAPTER_07_THE_LAST_SIGNAL.md` C07-11). REQ-212 and REQ-213 identical card: FAIL (G2-01). |
| R5-04 | Host code claims (09) | Carried PASS for existence only | Prior pass: `games/vanguard/js/campaign.js:9` storage key. Production code not modified since `091532d` (git log empty). Behaviour not tested in this pass. |
| R5-05 | Traceability: REQ rows cite sources | Not re-run in full | Prior pass: 208 rows, all sources resolve. Row count changed in REQ-084 only. |

### 5.2 Gate 5 findings

| ID | Severity | Location | Finding | Owner | Dependency |
|---|---|---|---|---|---|
| G5-01 | HIGH | Stated counts: `09_TECHNICAL_DESIGN/TECHNICAL_ARCHITECTURE.md:563` (109); `09_TECHNICAL_DESIGN/SYSTEM_REQUIREMENTS.md:182` (REQ-084, 109), `:404` (109); `04_GAMEPLAY/GAMEPLAY_DESIGN.md:186` (109, "moves to 111"); `09_TECHNICAL_DESIGN/GAME_ENGINE_EVALUATION.md:42` (109); `04_GAMEPLAY/MISSION_DESIGN.md:52` (109). Actual: `03_SCREENPLAY/*.md` has **110** blocks (PRO 12, C01 12, C02 12, C03 12, C04 11, C05 12, C06 16, C07 11, END 12). | Every stated total is one short of the screenplay, and the "111" projection is stale (it assumed two new blocks; the screenplay merged them into C07-11). The prototype figure (24 blocks, PRO plus C01) is correct. The 40-scene figure survives only as a caveat (`GAME_ENGINE_EVALUATION.md:166`; `:42`). | DIR-08 (09 files) and EX-05 (04 files) | Owner decision P-17 on the production scope. The basis of REQ-084 ("the CPO scope decision") is not in any register (count 0), so the scope has no recorded authority. |
| G5-02 | HIGH | `CHAPTER_07_THE_LAST_SIGNAL.md:385` (C07-11) and `06_CINEMATICS/FINAL_SEQUENCE.md:132` | The card requirement (REQ-212/213) cannot be met until the card text is one text (G2-01). | DIR-06, DIR-04 | Owner (card order) |
| G5-03 | HIGH | `CANON_BRIEF.md:110` (DEC-004 OPEN), `09_TECHNICAL_DESIGN/GAME_ENGINE_EVALUATION.md` (no engine decision) | No engine decision. Schedule and budget (`10_PRODUCTION/BUDGETS.md`, 75 lines) cannot be set from a desk study. | EX-02 (CTO) with DIR-08 | **Owner-blocked: DEC-004** (host project and browser build) |
| G5-04 | MEDIUM | `09_TECHNICAL_DESIGN/REVISION_LOG.md:113` and `SYSTEM_REQUIREMENTS.md:393` | Stale: they say no surge or card exists in CH07 or FINAL_SEQUENCE. Both now exist in CH07 C07-11. FINAL_SEQUENCE still has the surge as "[ID REQUESTED]" (`06_CINEMATICS/FINAL_SEQUENCE.md:78`). | DIR-08 | None |

### 5.3 Gate 5 result basis

FAIL on G5-01 and G5-02 (documentation defects that must be fixed before any feasibility sign-off). G5-03 is OPEN-OWNER (DEC-004). The gate cannot pass while the scope count and card text disagree and while no engine is chosen.

---

## 6. Owner-blocked items (reported as OPEN, not passed)

| Item | Status in this pass | Where | Owner action needed |
|---|---|---|---|
| Narrator frame (PROJECT_STATUS owner decision 10) | **OPEN-OWNER.** Retrospective lines remain (G2-02). The proposed option (a) does not cover the in-moment narration of C07-10 and C07-11. | `PROJECT_STATUS.md:32`; G2-02 | Choose the frame for all narration |
| Finale timing (day and time of the surge; arrival and reply timing) | **OPEN-OWNER.** Day 18 versus Day 19 across 6 files (G2-03, G2-04). | G2-03, G2-04 | Ratify one day and time |
| Ending model ratification | Rule is single-sourced in text. **OPEN-OWNER** for ratification (P-03 and D-008). | `ENDINGS.md` section 1 | Ratify |
| Ahanaf's presence in Ending C (P-02) | Text aligned to D-008. **OPEN-OWNER** for ratification. | G2-01 area, ENDINGS:84 | Ratify and log |
| Ahanaf's private reason (A-1, P-06) | Ruled in CH06 A-1 without a register entry. **OPEN-OWNER.** | `CHAPTER_06_THE_SOURCE.md:30` | Owner sign-off; log |
| Recording origin (P-22, clip source) | Public recruitment video in text. **OPEN-OWNER** for ratification. | `AHANAF_ABRAR.md:89`; NC-22 row in section 3.1 | Ratify and log |
| Ahanaf injury and place (P-21) | Leg, shed, hospital in text. **OPEN-OWNER** for ratification. | `AHANAF_ABRAR.md:119` | Ratify |
| Section 19 acceptance criteria | Absent in repository. **OPEN-OWNER.** | Section 1 | Place in repository |
| DEC-004 (host project, browser build) | OPEN. Blocks Gate 5. | `CANON_BRIEF.md:110` | Decide |
| Scope: 109 versus 110 blocks, and scope authority (P-17) | Count wrong by one; authority unrecorded. **OPEN-OWNER.** | G5-01 | Decide and log |
| Commit `091532d` authority (P-01) | **OPEN-OWNER / EX-01.** No production change since. | `git log 091532d..HEAD -- games index.html api` (empty) | Ruling |
| Rifle prop (GP-07) | ASSUMPTION. **OPEN-OWNER.** | `GAMEPLAY_DESIGN.md:119` | Confirm or remove |
| Card order | **OPEN-OWNER** for which order is canon (G2-01). | G2-01 | Confirm |

---

## 7. Gate 7: Independent approval. NOT GRANTED

This is the independent QA pass by DIR-09. Under the studio rules a QA pass is granted only when Gates 1, 2, 4 and 5 pass on their own evidence and Gates 3 and 6 are closed by their own reviewers. On this pass:

- Gate 1: FAIL.
- Gate 2: FAIL.
- Gate 4: CONDITIONAL.
- Gate 5: FAIL.
- Gate 3 and Gate 6: not assessed here.

QA approval is therefore **not granted**. No COMPLETE, APPROVED or RELEASED status is applied to any LAST SIGNAL deliverable. The deliverable remains UNDER REVIEW, which is the status the producing departments already use.

---

## 8. Required revisions before the next QA pass (owners by position ID)

1. **Card identity (G2-01, G2-10, G5-02).** One card text and one entry order in CH07 C07-11, ENDING_SCENES (all three codas), FINAL_SEQUENCE CIN-FIN-03 and CREDITS. Remove any staging that ties the unconfirmed entry to a visible name. [DIR-04 (WRK-NAR-02), DIR-06]
2. **Narrator frame (G2-02).** After owner decision 10, edit every retrospective line listed in G2-02. Correct the count and the example in `PROJECT_STATUS.md:32`. [DIR-04, owner]
3. **Finale day and recording time (G2-03, G2-04).** After owner ruling, align PLOT beats 4, 6, 7, TIMELINE rows 17 and 18, SYNOPSIS:235, ENDINGS section 2 beat 1, MISSION_DESIGN section 8, FINAL_SEQUENCE:32 and CH07 header and C07-08 to C07-10. [DIR-04, DIR-03, EX-05, DIR-06]
4. **Ahanaf on Day 17 (G2-06).** Align PLOT beat 4 to C07-04. [DIR-04]
5. **Coda timeline in cinematics (G2-07).** Replace FINAL_SEQUENCE:239 and CINEMATIC_BIBLE:231 with the ENDING_SCENES days and the "four not present" rule. [DIR-06]
6. **Recording length (G2-05).** Trim C07-09 to the 2:14 record, or change the 2:14 record and its callers. Correct the header's word count. Update DIALOGUE_LIBRARY VC-08. [DIR-04]
7. **MISSION_DESIGN and technical scope (G4-01, G5-01, G5-04).** Set 110 blocks in every stated total. Remove the "111" projection and the "not yet in the screenplay" text. Update the stale 09 revision notes. Record the scope decision in the register or withdraw REQ-084's basis. [EX-05, DIR-08, EX-02]
8. **Flags (G4-02).** Name a read site for CALLER_UNANSWERED, SELF_CHECK and QUEUE_SILENCE in a screenplay scene, or remove the writes. [DIR-03, DIR-04]
9. **PROLOGUE device (G2-09).** Align "three words" with the bible's "three faint pen marks". [DIR-04, DIR-07]
10. **Governance (G1-01, G1-02).** Create TSK/LST IDs and headers. Log DEC-003 to DEC-006, the A-1 and A-3 rulings, and the scope decision in `DECISION_REGISTER.md`. [EX-03, EX-01, DIR-03, DIR-04]
11. **Duplicate rule statements (G2-08).** Keep one rule source, with a pointer elsewhere. [DIR-03, DIR-04]
12. **Owner ratifications.** Items in section 6. [Owner via EX-01]

---

## 9. Verification notes and limits

- The scene-field, resolver, name and pronoun checks are mechanical or heuristic and were run read-only. The resolver check tests the rule as written in ENDINGS section 1.2, not the game code.
- The Taisir pronoun check is a heuristic. A line-by-line read of all 47 candidate lines was not done.
- Line numbers are from fresh `grep -n` on the current files. The prior report's line numbers drifted (for example PLOT:292 is now PLOT:295; ENDING_SCENES:330 has no flask colour now).
- Twist plants, Chapter 05 reconciliation items R-1 to R-12 and most CQ items were not re-read in full in this pass. Items marked "carried" are the prior pass's results and are not re-verified.
- Production code was not run or tested. Only git history and file existence were checked.
- No executive approval or Gate 6 sign-off is requested. Nothing in this report marks owner-blocked items as closed.
