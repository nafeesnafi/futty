# FINAL GDD APPROVAL: LAST SIGNAL: CHATTOGRAM

**Reviewer:** QA Director (DIR-09), reporting to EX-01
**Review date:** 2026-12-06
**Deliverable under review:** the LAST SIGNAL: CHATTOGRAM documentation set in `LAST_SIGNAL_CHATTOGRAM/` (folders 01 to 10, CANON_BRIEF.md). Root documents README.md, MASTER_GDD.md and PROJECT_STATUS.md are absent and were not reviewed.

## VERDICT: FAILED

**Status: QA FAILED** (TASK_MANAGEMENT.md side state). The deliverable returns to IN PROGRESS. It is not APPROVED and not COMPLETED. No executive approval (studio Gate 6) is recorded, and none is requested by this report.

This QA review does not approve the GDD. Gates 1, 2, 4 and 5 fail on their own evidence. Gate 7 fails because this review has not passed. Gates 3 and 6 are NOT REVIEWED; by the brief's rule each blocks approval alone.

---

## 1. Gate results

| Gate (brief numbering, QA_STANDARDS section 2) | Result | Basis |
|---|---|---|
| 1. Requirement compliance | **FAIL** | Owner Section 19 is not in the repository (input gap, RC-01), so the criteria table could not be built verbatim. Proxy criteria fail on ending selection, decision documentation, task-board traceability and decision register. Commit `091532d` is an open ruling, UNVERIFIED authority (RC-02), not a failure. See REQUIREMENT_COMPLIANCE_REPORT.md. |
| 2. Narrative consistency | **FAIL** | Two CRITICAL findings: Ahanaf's presence in Ending C (NC-01), and the model of how the ending is chosen (NC-02). Eight HIGH findings, including the Ahanaf injury and place conflict (NC-21) and the clip source (NC-22), which were found on the second pass. Names, gender, kinship, ages, chapter titles, the final question, timeline and most twist plants PASS. See NARRATIVE_CONTINUITY_REPORT.md. |
| 3. Geographic accuracy | **NOT REVIEWED** | Outside this pass. One known issue: LM-005 marked VERIFIED on one hit (GV-06). A separate QA pass is required. |
| 4. Gameplay coherence | **FAIL** | The Quiet Hour sub-check PASSES (no failure state, no timer). The ending resolution in MISSION_DESIGN contradicts ENDINGS.md. The mission-to-screenplay mapping for Mission 5 does not match. Several flags are written and never read. |
| 5. Technical feasibility | **FAIL** | Scope mismatch: the technical and gameplay documents size the campaign at about 40 authored scenes; the screenplay contains 109 scene blocks. Traceability PASS on row count and source columns. Host-code claims PASS only for file existence and the storage key (see 3.1). |
| 6. Cultural authenticity | **NOT REVIEWED** | Outside this pass. A cultural reviewer is required. |
| 7. Independent approval | **FAIL** | QA has not passed. The verified and unverified items are listed in section 3. |

Overall: **FAILED**. Gate 3 and Gate 6 are NOT REVIEWED and must be reviewed before any approval can be considered.

---

## 2. Findings count

Counted from the reports in this folder as they number their own findings. Observations are not defects.

| Source | CRITICAL | HIGH | MEDIUM | LOW | Defects |
|---|---|---|---|---|---|
| NARRATIVE_CONTINUITY_REPORT.md (NC-01 to NC-25) | 2 | 8 | 10 | 5 | 25 |
| REQUIREMENT_COMPLIANCE_REPORT.md (RC-01 to RC-04; RC-01 input gap, RC-02 open ruling, RC-04 observation, not counted) | 0 | 0 | 1 | 0 | 1 |
| This report, section 4 (GP-01 to GP-10, GV-01 to GV-09). Duplicates not counted: GP-01 (of NC-02), GP-05 (of NC-08), GV-03 (of RC-03), GV-09 (of RC-02). GP-09 is a PASS. | 0 | 8 | 4 | 0 | 12 |
| **Total defects** | **2** | **16** | **15** | **5** | **38** |

Observations (not defects): OBS-01 (Chowdhury in real street names), OBS-02 (Ahanafer and "Ahan" forms), OBS-03 (rifle prop wording, now GP-07), RC-04 (absent root documents), GP-09 (host-code existence checks PASS; code behaviour not checked).

Recount rule: the reports are the source of truth. If a severity changes in a report, this table is updated to match.

## 3. What is verified and what is not (Gate 7)

### 3.1 Verified by this review (with evidence in the reports)
- All required folders exist with the stated counts; 01, 02, 03 (9 files), 04, 05, 07 (names), 08 (8 files), 09, 10 (see REQUIREMENT_COMPLIANCE_REPORT.md section 2).
- 109 scene blocks in 03_SCREENPLAY have the 15 fields in order, no field is empty, and no scene ID is duplicated (script check).
- Forbidden names (Samira, Samirah, Choudhury, Chaudhury, Ahnaf, Ahanf) do not appear in narrative files, except in CANON_BRIEF's own notes. Chowdhury appears only in real OSM place names in 08 (OBS-01).
- Taisir is a woman in every narrative file reviewed. Male pronouns and male address forms were not found in the regex sweep. The sweep has a method limit.
- Ages of the five permanent characters match CANON_BRIEF section 3.
- Ending resolver (ENDINGS.md section 1.2): all 88 input combinations map to exactly one ending. A is reachable only from NAMED. B is reachable from UNIT with KEPT and bond 3 to 10. C from the rest.
- Twist plants T1 to T9 are present in shown scenes before the landing chapter. Two are PARTIAL: T5, second refusal (NC-09), and T1, because the clip source is contested (NC-22).
- Quiet Hour (Mission 5 and Chapter 05): no failure state, no game-over, no reload prompt, no timer (MISSION_DESIGN.md lines 221 to 247; CHAPTER_05 TIME and no-timer notes at `CHAPTER_05_THE_QUIET_HOUR.md` lines 86, 120, 296, 452).
- Code claims in 09, existence only: `games/vanguard/index.html`, `games/vanguard/js/game.js`, `campaign.js`, `audio.js`, `games/shared/lib/three.min.js`, `peerjs.min.js` and their LICENSE files, and `api/turn.js` exist. The campaign storage key `fsg.vanguard.campaign6` is at `games/vanguard/js/campaign.js:9`. Nothing else in these claims was checked against the code.
- Requirement traceability: 208 requirement rows in `09_TECHNICAL_DESIGN/SYSTEM_REQUIREMENTS.md`, each with a source column. The abbreviations (CB, GD, PS, UI, NV, AC) resolve to files that exist. Most of the cited sections exist (sampled, not checked exhaustively).
- DEC-004 (browser build) is stated as OPEN, and the browser requirements are OPTIONAL (REQ-197, REQ-198). The engine is not chosen, and the evaluation says it was a desk study (`GAME_ENGINE_EVALUATION.md:18`).

### 3.2 Not verified by this review
- Owner Section 19 acceptance criteria (not in the repository).
- PROJECT_STATUS.md and its file tree (absent).
- Geographic accuracy, coverage status, and licence and attribution (Gate 3). Not reviewed.
- Cultural authenticity, Bangla register and native review (Gate 6). Not reviewed. Bangla lines flagged for native review in CH05 log section 5 and VOICE_FIX_LOG remain open.
- Copyright similarity to the inspiration works (CANON s.0.3). No comparison performed.
- Full line-by-line reading of CHAPTER_02 to CHAPTER_04 and CHAPTER_06 beyond the cited scenes; ENDING_SCENES.md beyond the cited scenes; the cinematics, environment, audio, production and most of 08. Statements about these files are limited to what is cited.
- Numeric balance and thresholds (NARRATIVE_VARIABLES section 6 says they are design targets to be playtested).
- Whether the existing host code runs (no build or test was run).
- What 09 says the code does: that `game.js` lines 7 to 8 discard save failures silently (TECHNICAL_ARCHITECTURE.md:544; SYSTEM_REQUIREMENTS REQ-047), and that `audio.js` provides procedural sound (REQ-127). These statements were not checked against the code.
- Whether the 40-scene versus 109-scene scope is intended by the owner.
- Executive approval (studio Gate 6).

### 3.3 Independence statement
This review was executed by one agent acting as DIR-09. The mechanical checks (scene fields, resolver enumeration, name sweeps, timeline lookups) were run as scripts. The judgement calls were made by reading the cited files. This is a single-agent QA pass, not a second independent tester. The producing departments did not run it. The outputs are labelled as such.

---

## 4. Additional findings (gameplay, technical and governance)

These are referenced from the reports and are defined here.

| ID | Severity | Location | Finding | Owner | Required revision |
|---|---|---|---|---|---|
| GP-01 | DUPLICATE (of NC-02) | `04_GAMEPLAY/MISSION_DESIGN.md:31` (ending computation), `:334-343` (M7-D1 and "Ending resolution rule") versus `05_BRANCHING_NARRATIVE/ENDINGS.md:36-40`, `:52`, `:55` and `DECISION_SYSTEM.md:202-222`. Two incompatible ending rules. MISSION_DESIGN says choice C yields THE SILENCE only if ACCOUNTABILITY is at or below a threshold, and otherwise THE TRUTH. ENDINGS row 8 (`ENDINGS.md:55`: SILENT, KEPT, bond 9, ACC 9) yields C. MISSION_DESIGN says choice B yields THE BROTHERHOOD only if bond is at or above a threshold and disclosure is partial, otherwise THE TRUTH. ENDINGS row 5 (`ENDINGS.md:52`: UNIT, KEPT, bond 2) yields C. MISSION_DESIGN also sets TRUTH_DISCLOSED to full for B, while NARRATIVE_VARIABLES section 2.5 gives 6 for B. MISSION_DESIGN line 3 calls its thresholds placeholders pending folder 05, which now exists. | Counted once, in NC-02. Owner EX-05 (MISSION_DESIGN) with DIR-03. | Align M7-D1 and the rule to ENDINGS.md. Log (proposed P-03). |
| GP-02 | HIGH | `MISSION_DESIGN.md:17` (majors M2-D1, M4-D2, M6-D2, M7-D1); `SYNOPSIS.md:185-194` (D1 to D5, "five decisions change the outcome"); `PLOT_STRUCTURE.md:75-182, 241-244` (D1 to D5); `DECISION_SYSTEM.md` (MAJ-01 to MAJ-06, MIN-01 to MIN-09). The screenplay uses D-labels and MAJ/MIN labels together. MISSION_DESIGN `:130` says the player chooses the caveat on the forward (M2-D1), but the forward is fixed text in `CHAPTER_02_UNVERIFIED.md` (the line "Verify NOW. Do not share." at about line 607) and `TIMELINE.md:95` marks it "[FIXED]". | Four decision inventories disagree on IDs, count, and what is a choice. | EX-05 and DIR-03 (single inventory), DIR-04 (PLOT and SYNOPSIS, screenplay labels). | One inventory with one ID scheme. Map old IDs. Log (proposed P-14). |
| GP-03 | HIGH | `MISSION_DESIGN.md:221-262` (Mission 5: scene 1 shelter hall and medicine task; scene 5 required tiffin-carrier memory; M5-D1 Plain/Serious/silent; M5-D2 tiffin decision). `03_SCREENPLAY/CHAPTER_05_THE_QUIET_HOUR.md` contains the word "tiffin" zero times, so the required tiffin-carrier memory is not in the screenplay. The tiffin appears only as an everyday object in `PROLOGUE.md` and `CHAPTER_02_UNVERIFIED.md`. Chapter 05's objects are the spare flask and the lanyard (C05-06, C05-12). Its decisions are MAJ-03 (a to e) and MIN-08. | The gameplay design and the screenplay describe different Chapter 05 content. | EX-05 (MISSION_DESIGN) and DIR-04 (CH05). | Choose which Chapter 05 is canon, align the other, and log (proposed P-16). |
| GP-04 | HIGH | Flags written but not read (NARRATIVE_VARIABLES section 3; DECISION_SYSTEM section 5). NOTE_HELD (MIN-08; C05-08 promises "replayed in Chapter 07"; not in CHAPTER_07). NAFEES_HANDLING (MAJ-03; "read in Chapter 06 and 07"; not read in CHAPTER_06 or CHAPTER_07). QUEUE_SILENCE (MIN-07; "read in Chapter 05"; not read in CHAPTER_05). CALLER_UNANSWERED (MIN-01; no reader in the screenplay). SELF_CHECK (MIN-05; "Chapter 03 investigation length"; no reader in CHAPTER_03). QUEUE_STATE and HEBA_INDEPENDENT (MAJ-02; "Chapter 07 civilian scene"; CHAPTER_07 has Heba on the beach regardless). | DECISION_SYSTEM principle 1 ("every choice writes ... and is read later") and NARRATIVE_VARIABLES rule 5 are not met. These are the cosmetic writes that canon section 5 forbids. CH05 log R-2 and R-6 record two of them. | DIR-04 (readers in screenplay) and DIR-03 (variables). | Add a read site for each, or remove the write. Log (proposed P-15). |
| GP-05 | DUPLICATE (of NC-08) | Plot decisions D1 to D4 and "TRUST with the Cell" are not in DECISION_SYSTEM or NARRATIVE_VARIABLES. | Counted once, in NC-08. | DIR-03 and DIR-04. | See NC-08. |
| GP-06 | MEDIUM | `MISSION_DESIGN.md:19` ("CHARACTER_RELATIONSHIPS (four values: Taisir, Heba, Nafees, Ahanaf)"; TRUTH_DISCLOSED "none / partial / full") versus `NARRATIVE_VARIABLES.md` section 2.5 (numeric 0 to 10) and section 2.6 (ten pairs). | Variable model conflict between gameplay and branching documents. | EX-05 and DIR-03. | Align MISSION_DESIGN to NARRATIVE_VARIABLES, or register a change. Log in P-14. |
| GP-07 | MEDIUM | `04_GAMEPLAY/GAMEPLAY_DESIGN.md:115` (ASSUMPTION: the player carries an issued rifle as a cinematic prop). | Weapon-related design point awaiting owner confirmation. CANON s.0.4 restricts weapon detail, and a Gate 6 question. | EX-05 (CPO) with DIR-06 (Animation) and the owner. | Owner confirms or removes the prop. |
| GP-08 | HIGH | `09_TECHNICAL_DESIGN/SYSTEM_REQUIREMENTS.md:179` (REQ-084: "sized for about 40 authored scenes"); `09_TECHNICAL_DESIGN/TECHNICAL_ARCHITECTURE.md:563`; `09_TECHNICAL_DESIGN/GAME_ENGINE_EVALUATION.md:42, 57, 157`; `04_GAMEPLAY/GAMEPLAY_DESIGN.md:180` ("roughly 40 authored scenes"). The screenplay in `03_SCREENPLAY` contains 109 scene blocks (PRO 12, C01 12, C02 12, C03 12, C04 11, C05 12, C06 16, C07 10, END 12). The 40-scene figure cites "GDD 9.1", and the GDD file (MASTER_GDD.md) is absent. | The engineering sizing and the screenplay do not agree by a factor of about 2.7. The schedule and the engine evaluation rest on the lower figure. | DIR-08 (Engineering, under EX-02), EX-05 (GAMEPLAY_DESIGN), EX-03 (COO, schedule). | Re-size from the screenplay (or cut the screenplay to the sized scope), and state which is authoritative. Log (proposed P-17). |
| GP-09 | PASS | Host-code claims and REQ traceability (see section 3.1). | No defect. | n/a | n/a |
| GP-10 | MEDIUM | `09_TECHNICAL_DESIGN/GAME_ENGINE_EVALUATION.md:164` (Godot 44 vs Unity 43 under equal weights; within the uncertainty stated). `:18` (desk study, no prototype). `SYSTEM_REQUIREMENTS.md:377` (OD-03 browser build OPEN). | Honest open dependency. No engine decision exists, so the schedule cannot be set. | EX-02 (CTO) with DIR-08; owner decision on DEC-004. | Owner decides DEC-004; CTO records the engine decision. |
| GV-01 | HIGH | `GAME_STUDIO/PROJECT_MANAGEMENT/TASK_BOARD.md` (only TSK-2026-001 and SIM-001). Headers read "Task-board ID: MISSING" (`PROLOGUE.md:4`, `PLOT_STRUCTURE.md:4`), "No TASK-BOARD ID has been issued" (`NARRATIVE_VARIABLES.md:5`), or "none found" (`TAISIR_MUSTAFA.md:6`). | Deliverables are not traceable to a task-board ID (DIR-09 quality standard). | EX-03 (COO, owns the task board). | Create TSK IDs and record them in each file header. |
| GV-02 | HIGH | `GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md` (D-001 to D-007; none for LAST SIGNAL). | Constitution section 3, rule 4 and section 5: changes that affect others must be logged first. Unlogged: canon rulings in CH06 A-1 and A-3, the rename commit, D1 to D5, MAJ and MIN decisions, DEC-003 to DEC-006 (CANON s.10, which are project-local IDs). | EX-01 (register). DIR-04 and DIR-03 propose. | Log the proposed entries below. |
| GV-03 | DUPLICATE (of RC-03) | `11_QUALITY_ASSURANCE` (owner tree lists 5 files; assignment names 4). | Counted once, in RC-03. | EX-01. | Confirm name and purpose. |
| GV-06 | HIGH | `08_CHATTOGRAM_GEOGRAPHY/LANDMARK_REGISTER.csv:6` (LM-005 "Chittagong Commonwealth War Cemetery", status VERIFIED on one Nominatim hit; the same query also returned Mainamati War Cemetery, which was excluded; spelling not checked against the CWGC record, per the row's own note). CANON s.6 forbids VERIFIED because a place appears on a map. The register counts 12 VERIFIED rows, 3 PARTIALLY VERIFIED and 6 UNVERIFIED. | A status is over-stated. Gate 3 (not reviewed here) must check all 12 VERIFIED rows. | EX-01 to route to geographic research (see GV-07); QA Gate 3 pass. | Downgrade LM-005 until a second source is checked. Re-check the other VERIFIED rows. |
| GV-07 | HIGH | `CANON_BRIEF.md:101` and `:102` (a "geographic research position missing from the studio roster"); CANON s.9 (folder 08 owner "Geographic research (independent)"); `GAME_STUDIO/AUTOMATION/roster.py` (no such position). | Folder 08 has no owner that exists in the roster, so no accountable worker or director for Gate 3. | EX-01 with EX-04 (CHRO, who maintains the roster). | Create the position through the roster process, or name an existing owner. |
| GV-08 | MEDIUM | `10_PRODUCTION/TASK_REGISTER.md` and `MILESTONES.md` (LST-TSK IDs, statuses such as NOT STARTED, QA task LST-TSK-099 NOT STARTED), against screenplay and bible headers that say UNDER REVIEW or DRAFT. | Production records and document statuses do not agree on what has been done. | EX-03 (COO). | Reconcile statuses. |
| GV-09 | DUPLICATE (of RC-02, open ruling) | Commit `091532d` (2026-12-06): `games/vanguard/index.html` (title and logo strings), `games/vanguard/js/net.js` (invite text), `index.html` (game card name). CANON s.0.1 says documentation only for games/, index.html and api/. | Display-string change in the repository history. Whether it was authorised is UNVERIFIED. QA has not judged it a breach. The commit message says saved-record keys are unchanged. | EX-01 (confirm owner request); DIR-08 (`games/` owner under EX-02) to revert or record. | Ruling (proposed P-01). |

---

## 5. Proposed DECISION_REGISTER entries

QA does not write to the register. Each proposal goes to EX-01 for entry, with the proposing director named.

| Proposed ID | Subject | Proposed by | Decision needed from |
|---|---|---|---|
| P-01 | Whether the display-name change in commit `091532d` is authorised (RC-02, GV-09; UNVERIFIED authority) | EX-01 | Owner |
| P-02 | Ahanaf's presence in Ending C (NC-01) | DIR-04 | Owner (if the choice is creative, DIR-04 proposes and the Owner confirms) |
| P-03 | One ending-selection model: ENDINGS.md resolver versus PLOT D5 and MISSION_DESIGN M7-D1 (NC-02, GP-01) | DIR-03 with DIR-04 and EX-05 | EX-01 |
| P-04 | Whether north school gate scene C01-06 is canon, and its timeline entry (NC-03) | DIR-04 | EX-01 |
| P-05 | DEC-005: no kinship between the two Abrars and the two Mustafas (CANON s.3, s.10) | DIR-04 | Owner |
| P-06 | Ruling on ASSUMPTION A-1, Ahanaf's private reason (currently ruled in CH06 A-1 without a register entry; NC-04) | DIR-04 | Owner (the content is creative and needs owner sign-off) |
| P-07 | Ruling on A-3, Nafees's unauthorised night search on Day 7 (NC-04) | DIR-04 | EX-01 |
| P-08 | Recording text in PLOT_STRUCTURE.md line 292 (NC-05) | DIR-04 | EX-01 |
| P-09 | Recording length: trim to about two minutes, or update PLOT (NC-06) | DIR-04 | EX-05 |
| P-10 | Recording delivery day and time: Day 17 07:00 or Day 18 dusk (NC-07) | DIR-04 | EX-01 |
| P-11 | A shown clue for T5's second refusal (NC-09) | DIR-04 | EX-01 |
| P-12 | Thermos colour (NC-11) | DIR-04 with DIR-07 | DIR-04 |
| P-13 | Patenga final scene: Day 18 with an epilogue, or Day 27 only (NC-14) | DIR-04 with DIR-03 | EX-05 |
| P-14 | One decision inventory and ID scheme, and one variable model (GP-02, GP-06; NC-08 for D1 to D4) | DIR-03 | EX-05 |
| P-15 | Read sites or removal for unread flags (GP-04) | DIR-03 with DIR-04 | EX-05 |
| P-16 | Which Chapter 05 is canon: MISSION_DESIGN Mission 5 or the screenplay (GP-03) | EX-05 with DIR-04 | EX-01 |
| P-17 | Authored scope: about 40 scenes or 109 (GP-08) | DIR-08 with EX-05 and EX-03 | EX-02 and Owner |
| P-18 | Geographic research owner: create the roster position or name an owner (GV-07) | EX-01 | EX-04 (CHRO) |
| P-19 | Status of LM-005 and re-verification of VERIFIED rows (GV-06) | Geographic research (no owner; route via EX-01) | EX-01 |
| P-20 | Open project decisions DEC-003, DEC-004, DEC-005, DEC-006 recorded in the register (GV-02, CANON s.10) | EX-01 | Owner |
| P-21 | Ahanaf's injury and place: one injury (wrist or leg) and one place (shelter or clinic, or shed or hospital) (NC-21) | DIR-07 with DIR-04 | Owner (if creative) |
| P-22 | Source of the fabricated clip: private voice note or public recruitment video (NC-22) | DIR-04 with DIR-07 | Owner |
| P-23 | Ahanaf at the Patenga dawn in each ending: PLOT beat 4 versus screenplay C07-04 (NC-23) | DIR-04 | EX-01 |
| P-24 | Number of Nafees's voice messages (NC-24) | DIR-07 with DIR-04 | EX-01 |

---

## 6. Revisions required (owners by department and position ID)

Ordered by blocking effect. Each item must be closed and re-verified by QA before a new QA pass.

1. **Owner criteria and tree.** Provide owner Section 19 and PROJECT_STATUS.md. [EX-01 (CEO)]
2. **Ending model.** Choose one ending resolver. Align ENDINGS.md, DECISION_SYSTEM.md, MISSION_DESIGN.md (M7-D1 and the rule), PLOT_STRUCTURE.md (D5) and SYNOPSIS.md section 9. [DIR-03 (Creative Director), EX-05 (Chief Product Officer), DIR-04 (Narrative Director)]
3. **Ahanaf in Ending C.** Owner ruling (P-02); then align ENDINGS.md section 5, ENDING_SCENES.md (END-C-04 and CQ-4), CHAPTER_07 (C07-08 staging and CQ-4), PLOT_STRUCTURE.md Chapter 07 beat 4, and STORY_OVERVIEW.md line 78. [DIR-04 with WRK-NAR-02 (Scriptwriter), WRK-NAR-07 (Narrative Editor); DIR-03 for ENDINGS; DIR-06 (Animation Director) for CIN-END-C]
4. **Canon events and assumptions.** Rule on north school gate C01-06 (P-04), A-1 (P-06) and A-3 (P-07). Add or remove them in PLOT_STRUCTURE.md, TIMELINE.md and SYNOPSIS.md. [DIR-04, WRK-NAR-01 (Head Story Writer); DIR-07 (Character Director) for the bibles]
5. **Recording.** Correct PLOT line 292 (P-08), settle length (P-09), settle delivery time (P-10), and align C07-09 and CQ-7, CQ-15. [DIR-04, WRK-NAR-02]
6. **Decision inventory and variables.** Single inventory (P-14). Register D1 to D4 and remove or define "TRUST with the Cell". Add read sites or remove unread flags (P-15). [DIR-03, DIR-04, EX-05]
7. **Chapter 05 canon.** Decide and align the tiffin memory and the Mission 5 decisions (P-16). [EX-05, DIR-04]
8. **Scope.** Re-size engineering and the GDD from the screenplay, or cut the screenplay (P-17). [DIR-08 (Engineering Director, under EX-02), EX-05, EX-03 (COO)]
9. **Geography status and owner.** Downgrade LM-005; re-verify all VERIFIED rows; create or name the geographic research owner (P-18, P-19). [EX-01, EX-04 (CHRO) for roster; geographic research position]
10. **Repository boundary.** Ruling on commit `091532d` (P-01, RC-02; authority UNVERIFIED). [EX-01; DIR-08 for `games/` if reverted]
11. **Task and register records.** Create TSK IDs (GV-01, EX-03) and log the register entries (GV-02, EX-01).
12. **Bibles.** Fix Taisir "three words" versus "pen marks" (NC-15), RELATIONSHIP_MAP north-road and ending text (NC-16), and the thermos colour (NC-11). [DIR-07 (Character Director)]
13. **Cinematics.** CIN-END-C trigger (NC-13) and the Day 19 to 27 epilogue (NC-14). [DIR-06 (Animation Director)]
14. **Gate 3 and Gate 6.** Commission a geographic review and a cultural review before re-test. [EX-01 to assign; QA to run]
15. **Drafting.** Remove "[FIXED]" tags and colon-form titles; refresh DIALOGUE_LIBRARY quotations; close VOICE_FIX_LOG judgement calls (NC-17, NC-18). [DIR-04, WRK-NAR-03 (Dialogue Writer)]
16. **Character facts.** One injury and one place for Ahanaf (NC-21); the clip source (NC-22, P-22); the voice-note count (NC-24). [DIR-07 (Character Director), DIR-04]
17. **Ending C dawn.** Align PLOT beat 4 and C07-04 (NC-23). [DIR-04]

---

## 7. Re-test plan

QA will repeat, on the revised files:
- the scene-field script (all blocks),
- the resolver enumeration (88 combinations, plus the MISSION_DESIGN rule once rewritten, which must produce the same endings as ENDINGS.md),
- the name and pronoun sweeps,
- the plant ledger and the timeline lookups,
- the variable read and write audit,
- the host-code file checks and REQ traceability,
- the Section 19 table once the criteria are provided.

Gate 3 and Gate 6 are separate passes by their own reviewers.

---

## 8. Status statement

- Verdict: **FAILED**. Status: **QA FAILED**.
- Not APPROVED. Not COMPLETED. Not released.
- Gate 7 is FAIL, because this QA review has not passed.
- No executive approval is requested by this report. Executive approval (studio Gate 6) follows a passing QA review.
