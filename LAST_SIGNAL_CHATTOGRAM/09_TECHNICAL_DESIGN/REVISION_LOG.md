# REVISION LOG: 09_TECHNICAL_DESIGN

**Folder owner:** Engineering Director (DIR-08), under the CTO (EX-02)
**Project:** LAST SIGNAL: CHATTOGRAM
**Revision:** R-001
**Date:** 2026-12-06
**Trigger:** QA FAILED verdict in `11_QUALITY_ASSURANCE/FINAL_GDD_APPROVAL.md` (section 4, GP-08 scope; technical Gate 5) and `11_QUALITY_ASSURANCE/REQUIREMENT_COMPLIANCE_REPORT.md` (technical traceability).
**Status of this revision:** UNDER REVIEW. Not QA-tested. Not approved. Not COMPLETE. No requirement is marked met.
**Task-board ID:** none issued for this revision. See GV-01 in FINAL_GDD_APPROVAL.md. The planned tasks are LST-TSK-047, 087, 088, 089, 093, 095 (`10_PRODUCTION/TASK_REGISTER.md`).
**Scope of this revision:** documentation only. No file outside `09_TECHNICAL_DESIGN/` was edited. No file in `games/`, `index.html`, or `api/` was touched. Nothing was committed.

---

## 1. Basis for the revision

| Input | Used for |
|---|---|
| `CANON_BRIEF.md` sections 0 and 5.0 | Ground rules; finale canon (D-008) |
| `FINAL_GDD_APPROVAL.md` section 4 (GP-08) | Scope mismatch: 40 scenes vs 109 scene blocks |
| `REQUIREMENT_COMPLIANCE_REPORT.md` section 2 and 4 | File structure and traceability |
| `GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md` | D-008 confirmed present, Active, Owner |

**Scope decision applied (from the CPO's decision, as stated in the assignment):**
- Production scope: the full screenplay, 109 scene blocks, 12 mission units.
- Prototype and vertical slice: the Prologue plus Chapter 01.

**Dependency:** the CPO decision is not yet recorded in `04_GAMEPLAY/`. `GAMEPLAY_DESIGN.md` section 9.1 still says about 40 scenes. This revision uses the scope above and records the dependency (SYSTEM_REQUIREMENTS section 10, item 12).

**Scene count, checked by DIR-08 on 2026-12-06 (SCENE ID lines in `03_SCREENPLAY/`):**

| File | Scene blocks |
|---|---|
| PROLOGUE.md | 12 (PRO-01 to PRO-12) |
| CHAPTER_01_THE_STATIC.md | 12 (C01-01 to C01-12) |
| CHAPTER_02_UNVERIFIED.md | 12 |
| CHAPTER_03_NAMES_ON_THE_LIST.md | 12 |
| CHAPTER_04_THE_HUMAN_QUEUE.md | 11 |
| CHAPTER_05_THE_QUIET_HOUR.md | 12 |
| CHAPTER_06_THE_SOURCE.md | 16 |
| CHAPTER_07_THE_LAST_SIGNAL.md | 10 |
| ENDING_SCENES.md | 12 (END-A-01 to 04, END-B-01 to 04, END-C-01 to 04) |
| **Total** | **109** |

Prototype scope (PRO + C01) = 24 scene blocks. The count matches the QA count.

---

## 2. Changes by file

### 2.1 SYSTEM_REQUIREMENTS.md

| Change | Where | Reason |
|---|---|---|
| Revision line added to header | Header | Traceability |
| Tag definition amended: REQUIRED now means prototype or production scope, and production-only rows say so in their text | Section 1 | Advisor and scope alignment |
| Source abbreviations SP (`03_SCREENPLAY/`) and CI (`06_CINEMATICS/`) added | Section 2.1 | Sources were missing from the map |
| SYS-02 and SYS-08 status changed from NOT PRESENT to present | Section 2.2 | Folders exist; old status OUTDATED |
| Paragraph on NOT PRESENT status replaced with R-001 note | Section 2.2 | As above |
| REQ-005 now includes the finale surge and the four losses (REQ-209, REQ-213) | Section 3.1 | CB 5.0 |
| REQ-007 now links the question to the narration line (REQ-214) | Section 3.1 | CB 5.0 |
| REQ-021: source `DS sections 4.1 and 5` changed to `DS section 4 item 1 and section 5` | Section 3.2 | Link fix (see 3.2 below) |
| REQ-022: source `DS section 4.3` changed to `DS section 4 item 3` | Section 3.2 | Link fix |
| REQ-084 rewritten: production scope 109 scene blocks and 12 mission units; prototype 24 scene blocks; 40-scene figure marked superseded for scene count. Tag unchanged (REQUIRED) | Section 3.6 | GP-08; CPO scope |
| REQ-131 now refers to REQ-209 to REQ-214 and CB 5.0 | Section 3.10 | Finale alignment |
| **New section 3.12 Finale**, rows REQ-209 to REQ-214, all REQUIRED (see 2.5) | Section 3.12 | Assignment task 2 |
| Counts recalculated (section 9) | Section 9 | Assignment task 5 |
| Open items 12 to 17 added; item 1 rewritten; item 8 unchanged | Section 10 | Dependencies |
| REQ-128 source: NOT PRESENT replaced with present, cross-check pending | Section 3.10 | Link status |

### 2.2 TECHNICAL_ARCHITECTURE.md

| Change | Where |
|---|---|
| Section 8 scale paragraph rewritten to the production and prototype scope; 40-scene figure marked superseded for scene count | Section 8 |
| New subsection 8.1 Finale hooks: scripted event; transition type in shot list; signal log card data shape (four entries, status values, no name field); ending coda via resolver | Section 8.1 |
| SYS-08 row: `06_CINEMATICS` changed from NOT PRESENT to present, cross-check pending | Section 2 (systems overview table), SYS-08 row |

### 2.3 GAME_ENGINE_EVALUATION.md

| Change | Where |
|---|---|
| F8 rewritten: screenplay count 109 (own count), GAMEPLAY 9.1 still says 40, CPO scope not yet recorded in 04 | Section 2 |
| Scale paragraph rewritten (production 109 and 12 units; prototype 24; 12 units not yet reconciled with MISSION_DESIGN's eight missions) | Section 2 |
| Authoring throughput criterion reworded to the new scope | Section 3 |
| Authoring throughput row label in the score table changed. **Scores not changed.** | Section 5 |
| New "Scope caveat on scores" paragraph: the scores were set at 40 scenes and are not re-scored; re-scoring is part of the spike | Section 5 |
| **New "Conditions and approvals" paragraph inserted before Justification**: (1) time-boxed build spike against section 7, including headless build, frame time, WebGL size, Bangla rendering, and authoring at production volume; time-box set by COO; (2) licence check of current Unity terms (UNVERIFIED); (3) Owner approval of the criteria weighting (no weighting applied; unweighted totals B 44, C 43 do not select an engine) | Section 6 |
| **Recommendation text unchanged.** The bold recommendation line, Options and Justification 1 to 5 are the same as before | Section 6 |
| Section 7 condition 10 reworded to the new scope | Section 7 |

### 2.4 ASSET_PIPELINE.md

| Change | Where |
|---|---|
| Licence register path labelled "planned and does not exist yet" (link status) | Section 9 |
| CIN row: `06_CINEMATICS` changed from NOT PRESENT to present | Section 3 (CIN row) |
| DAT note: `03_SCREENPLAY` changed from NOT PRESENT to present | Section 3 (note) |
| Open item 8 changed from NOT PRESENT to present, with owner sign-off pending | Section 11 |

### 2.5 New requirements (SYSTEM_REQUIREMENTS section 3.12)

All six are REQUIRED. None is marked met. Production scope only, except REQ-211, which applies to the whole campaign.

| REQ | Summary | Source |
|---|---|---|
| REQ-209 | Patenga surge is a scripted event; the player cannot change it; no foreshadowing of certainty; not a fail state | CB 5.0 |
| REQ-210 | Cut to black is a cinematic transition (shot-list entry with shot ID) | CB 5.0; REQ-128 |
| REQ-211 | No graphic death or injury anywhere; bodies not shown; build validation rejects tagged shots | CB 5.0; CB 3; REQ-006; REQ-080; ART_BIBLE 8.2 |
| REQ-212 | Signal log card is a data-driven UI element: four entries, three "confirmed loss", one "position not confirmed", no names, identical in A, B, C | CB 5.0; REQ-151 |
| REQ-213 | Finale not branched; ending coda chosen by resolver and changes the record only; Ahanaf present in all three endings | CB 5.0; ENDINGS 1.2; REQ-037 |
| REQ-214 | Montasir speaks the final question in narration before the surge, verbatim with REQ-007 | CB 5.0; CB 4; REQ-007; REQ-105 |

**Note on sources.** The CB 5.0 finale is not yet written into the CH07 screenplay or `06_CINEMATICS/FINAL_SEQUENCE.md`. A keyword search found no surge, signal log card, or cut to black in either. The requirements are therefore ahead of the content they govern. This is recorded as open item 1.

---

## 3. Link audit

Method: every source abbreviation was resolved to a file. Section citations were checked against the headings of the cited file. Code references were checked for existence. Checks were run 2026-12-06.

### 3.1 Resolved (no change needed)

- Abbreviations CB, GD, PS, IS, MD, UI, AC, DS, NV, EN, AB, AR, MG, MDS, TR, ENG all resolve to existing files under `LAST_SIGNAL_CHATTOGRAM/`.
- Section citations checked against headings and resolved: GD sections 4.1 to 4.5, 5, 6.1 to 6.5, 7, 8 (items 1 to 14), 9.1; AC sections 1, 2.1 to 2.4, 3, 4, 5, 6, 7, 8, 9, 10, 12; AR sections 8.1, 8.2, 10 (item 6 is the sensitive-site rule); AB sections 1.2, 1.3, 2.3, 4, 6.2, 6.3; PS sections 1 to 12; UI sections 1 to 11; IS sections 2 to 5; DS sections 2 to 8; NV sections 1, 2.1 to 2.6, 4, 5; EN sections 1.1, 1.2, 1.4; MG sections 2, 3, 5; MDS sections 1, 2; CB sections 0 to 6 and 11.
- `10_PRODUCTION/TASK_REGISTER.md` IDs LST-TSK-047, 087, 088, 089, 093, 095 and 099 exist. OD-03 and OD-05 exist in `10_PRODUCTION/` (DEPENDENCY_MATRIX and MILESTONES).
- `D-008` exists in `GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md` (Active, Owner). CB 5.0 says it is recorded there, and that is true.
- `GAME_STUDIO/DEPARTMENTS/ENGINEERING/README.md` exists.
- Host code paths cited (all outside `LAST_SIGNAL_CHATTOGRAM/`, not edited): `games/vanguard/js/` audio.js, campaign.js, game.js, hud.js, narrative.js, net.js, voice.js, weapons.js, bots.js, textures.js; `games/shared/lib/three.min.js`; `games/shared/lib/peerjs.min.js`; `api/turn.js`. All exist.
- Code claims re-read by DIR-08: `games/vanguard/js/game.js` lines 7 to 8 contain the save wrapper that discards errors (`catch (_) { /* private mode */ }`). `campaign.js` line 9 sets `SAVE = 'fsg.vanguard.campaign6'`. Both match the 09 claims (REQ-047, REQ-051, GEE F5). QA had not checked these (FINAL_GDD_APPROVAL 3.2). They are now read, not run.

### 3.2 Broken or wrong links fixed

| # | File | Broken reference | Fix |
|---|---|---|---|
| L-1 | SYSTEM_REQUIREMENTS REQ-021 | `DS sections 4.1 and 5`: DECISION_SYSTEM has no section 4.1 (section 4 is a single numbered list) | `DS section 4 item 1 and section 5` |
| L-2 | SYSTEM_REQUIREMENTS REQ-022 | `DS section 4.3`: no such section | `DS section 4 item 3` |
| L-3 | SYSTEM_REQUIREMENTS section 2.2, SYS-02 and SYS-08 | Folders marked NOT PRESENT; both exist (03: 9 files; 06: 5 files) | Status updated to present; cross-check left open |
| L-4 | SYSTEM_REQUIREMENTS REQ-002 and REQ-128 to REQ-131 | REQ-128 cited NOT PRESENT folder | Source updated to CI (present; cross-check open) |
| L-5 | SYSTEM_REQUIREMENTS section 10 item 1 | NOT PRESENT | Updated to present; check open |
| L-6 | ASSET_PIPELINE section 3 (CIN row), section 3 note (DAT), section 11 item 8 | NOT PRESENT for 03 and 06 | Updated to present |
| L-7 | TECHNICAL_ARCHITECTURE section 2 table, SYS-08 row | NOT PRESENT | Updated to present |
| L-8 | ASSET_PIPELINE section 9 | `LICENCE_REGISTER.md` cited as if it existed | Labelled "planned, not yet created" |
| L-9 | SYSTEM_REQUIREMENTS REQ-084 | Cited "GD 9.1" for a count the screenplay now contradicts | Source now cites the SP count (own count) and the CPO decision |

No link was left unresolved, other than L-8, which is a planned file and is now labelled as such.

### 3.3 Not checked in depth

- Individual sub-items (for example AC section 7 item 8, GD section 8 item 14 wording) were resolved by heading and item number only, not by reading the content.
- The 06 and 03 folder content was not cross-checked line by line against the 09 requirements. That is open item 1.

---

## 4. Requirement counts

| Measure | Before R-001 | After R-001 | Method |
|---|---|---|---|
| Total requirement rows | 208 | **214** | `^\| REQ-[0-9]{3} \|` |
| REQUIRED | 197 | **203** | `^\| REQ-[0-9]{3} \| REQUIRED \|` |
| OPTIONAL | 11 | **11** | `^\| REQ-[0-9]{3} \| OPTIONAL \|` |
| Check | 197 + 11 = 208 | 203 + 11 = 214 | |

OPTIONAL rows, unchanged: REQ-116, 127, 132, 159, 167, 189, 197, 198, 199, 200, 207.

No row was removed or renumbered. The six additions are REQ-209 to REQ-214. REQ-084 was rewritten and kept its tag. The count in SYSTEM_REQUIREMENTS section 9 was corrected to 214 / 203 / 11.

Other places in the 09 folder that stated a count were checked. The "208" and "197" figures appeared only in section 9, which is now corrected. The "40 scenes" figure remains in the GAME_ENGINE_EVALUATION scoring caveat and in TECHNICAL_ARCHITECTURE section 8, and both now say it is the superseded earlier figure.

---

## 5. Dependencies and escalations (not changed in this revision)

These sit outside DIR-08's authority. They are recorded here and in SYSTEM_REQUIREMENTS section 10. DIR-08 has not edited the files concerned.

| # | Item | Owner | Route |
|---|---|---|---|
| D-1 | CPO scope decision (110 scene blocks, 12 mission units, prototype PRO + C01) is not recorded in `04_GAMEPLAY/`. `GAMEPLAY_DESIGN.md` section 9.1 now uses 110 blocks (revision 3 of 04). The decision record itself is still missing. This row was corrected in revision 3; earlier wording said 04 still said about 40 scenes, which is no longer true | CPO (EX-05) | Via EX-02 |
| D-2 | "12 mission units" is now defined in `04_GAMEPLAY/MISSION_DESIGN.md` section 1 across eight missions (Missions 0 to 7) plus three codas. The CPO decision that adopts the grouping is not recorded | EX-05 with DIR-03 | Via EX-02 |
| D-3 | REQ-085 (12 to 20 minutes per scene) against 110 scene blocks and the 9 to 11 hour target. These cannot all hold | EX-05 (GAMEPLAY_DESIGN sections 5 and 9.1) | Via EX-02 |
| D-4 | The CH07 finale is now in `03_SCREENPLAY/CHAPTER_07_THE_LAST_SIGNAL.md` as block C07-11 (surge, four-entry card, question in narration), not checked line by line here. `06_CINEMATICS/FINAL_SEQUENCE.md` was not re-checked; its text-card claim is unverified | Narrative Director; Animation Director | Via EX-02 |
| D-5 | Content warnings: `04_GAMEPLAY/ACCESSIBILITY.md` section 7 requires a warning before affected scenes. A pre-scene warning on the CH07 finale would remove the surprise that CB 5.0 requires. This is escalated and not decided here | DIR-03 with CPO (EX-05) and the Owner. **Escalated to EX-02 as requested** | Via EX-02 |
| D-6 | Post-finale status values for the four characters (REQ-060 has ACTIVE, MISSING, LOST, FOUND; CB 5.0 is silent) | Narrative Director | Via EX-02 |
| D-7 | Engine decision and weighting. Owner decision. DEC ID not assigned (CEO) | Owner; CEO (ID); CTO (record) | Via EX-02 |
| D-8 | Prototype content slice (PRO + C01) vs the geographic vertical slice (DEC-006, Patenga). REQ-188 applies to geography only | Owner (DEC-006); CPO | Via EX-02 |
| D-9 | Decision register: this revision changes scope and the engine conditions, which affect others. Proposed entries: (a) production and prototype scope; (b) engine recommendation conditions and weighting approval. DIR-08 cannot log these itself | EX-02 (CTO) to route; EX-01 to enter | Via EX-02 |

---

## 6. Terminology note

"Surge" appears in Chapter 05 (C05-01, a tide event logged on Day 11, per `06_CINEMATICS/CHAPTER_CINEMATICS.md` line 295). That is an earlier event. The finale surge in REQ-209 to REQ-214 is a separate event at Patenga in CH07. Readers should not treat them as the same.

---

## 7. Status and next steps

- This revision is submitted for QA under DIR-08's authority. It is not COMPLETE. Gate 5 and the independent QA pass remain open. No executive approval has been given.
- Next: QA re-test of section 9 counts, link audit, and the finale rows against the CH07 text once D-4 is closed.
- No commit has been made. The Owner or CEO decides when studio changes are committed.

---

## 8. Revision 3: scene count 110 and finale block C07-11 (2026-12-06)

- **Scope of this revision:** documents in `09_TECHNICAL_DESIGN/` only. No other folder edited. Nothing committed. Status: UNDER REVIEW, not QA-tested, not approved. Task-register record: LST-TSK-226 (this log) and LST-TSK-232 (the consistency pass across 04, 09 and 10).
- **Count.** The screenplay holds 110 scene blocks: PRO 12, C01 12, C02 12, C03 12, C04 11, C05 12, C06 16, C07 11 (C07-01 to C07-11), END 12. Checked by counting `SCENE ID` lines (110 distinct IDs). Every live "109" scene count in this folder now reads 110: ASSET_PIPELINE (screenplay note), GAME_ENGINE_EVALUATION (F8, scale paragraph, throughput row, build-spike and exit lines, row 10 of the reopen-scope table), TECHNICAL_ARCHITECTURE (scope paragraph), SYSTEM_REQUIREMENTS (folder table, SYS-02, REQ-084, open items 12 and 15). The "111" projection does not appear in this folder.
- **Stale statements corrected.** GAME_ENGINE_EVALUATION F8 and TECHNICAL_ARCHITECTURE said that `04_GAMEPLAY` section 9.1 still says about 40 scenes, and that the 12 mission units did not reconcile with MISSION_DESIGN. Both are no longer true. 04 section 9.1 uses 110 blocks, and MISSION_DESIGN section 1 groups them into 12 units. The CPO decision record is still missing, and that is stated as open.
- **Finale.** SYSTEM_REQUIREMENTS open item 1 said no surge or card exists in CH07. It now cites C07-11. The line-by-line check of REQ-209 to REQ-214 against C07-11 is not done.
- **Not changed (flagged).** `TECHNICAL_ARCHITECTURE.md` shot example `CH07.END.S001` (lines about 438 and 506) uses `CAM.PATENGA.WIDE_DUSK` and `amb_coast_dusk`. The finale is dawn in C07-11, so the dusk cues need a decision before a shot list is built from them. Not edited here.
- **Earlier entries** (sections 1 to 7, and the R-001 log header) record 109 blocks and C07 = 10 as they were at that time. They are history and were not rewritten.
- **Open:** REQ-085 against 110 blocks (D-3). Time-box for the engine spike (unset, COO). C07-08 to C07-10 dusk versus the morning finale in ENDINGS (DIR-04).
