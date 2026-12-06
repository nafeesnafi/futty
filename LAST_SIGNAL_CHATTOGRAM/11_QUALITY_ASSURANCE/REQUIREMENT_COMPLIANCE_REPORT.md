# REQUIREMENT COMPLIANCE REPORT: LAST SIGNAL: CHATTOGRAM (Gate 1)

**Reviewer:** QA Director (DIR-09)
**Review date:** 2026-12-06
**Gate verdict: FAIL.** Gate 1 cannot be a clean PASS for two reasons. First, the owner's Section 19 acceptance criteria are not available in the repository, so the criterion-by-criterion table required by the assignment could not be built from the source. Second, several brief requirements fail on evidence (ending mechanics, decision documentation, governance records). A repository-history question (commit `091532d`) is recorded as UNVERIFIED authority, not as a failure.
**Status of the deliverable:** UNDER REVIEW. Not APPROVED. Not COMPLETE.

Citations are `FILE:LINE` or scene ID. Paths are relative to `LAST_SIGNAL_CHATTOGRAM/` unless stated.

---

## 1. Source availability (read this first)

| Source the assignment names | Found in repository? | Consequence |
|---|---|---|
| Owner directive, Section 19 acceptance criteria | No. `CANON_BRIEF.md` has sections 0 to 11 only. It contains no Section 19 and no acceptance criteria list. | The Section 19 table cannot be built verbatim. Section 4 of this report uses a proxy table built from CANON_BRIEF sections 0 to 11 and from the assignment text. Every row is labelled PROXY. No criterion has been invented and attributed to the owner. |
| `PROJECT_STATUS.md` with the file tree | No. The file is absent from `LAST_SIGNAL_CHATTOGRAM/`. | The tree was checked against the counts and names given in the assignment and in CANON_BRIEF. Exact names were checked only where given. |
| `README.md`, `MASTER_GDD.md` | No. | Reported as absent. No penalty (CEO-owned, not yet written). |
| `GAME_STUDIO/PROJECT_MANAGEMENT/TASK_BOARD.md` entry for this project | No entry. | See GV-01. |
| `GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md` entries for this project | No entries. Only D-001 to D-007 are present, and none relates to LAST SIGNAL decisions. | See GV-02. |

**Request to EX-01:** provide the text of owner Section 19 and the current PROJECT_STATUS.md file tree. QA will rebuild Section 4 verbatim and re-run Gate 1 when they are available.

---

## 2. File structure check

Counts are from the assignment. Names are checked where the assignment gives them. Each folder was listed with `find` on 2026-12-06.

| Folder | Required | Present | Result | Notes |
|---|---|---|---|---|
| 01_STORY | 5 | 5: PLOT_STRUCTURE, STORY_OVERVIEW, SYNOPSIS, THEMES, TIMELINE | PASS | |
| 02_CHARACTER_BIBLE | 6 | 6: AHANAF_ABRAR, DR_HEBA, MONTASIR_MUSTAFA, NAFEES_ABRAR, RELATIONSHIP_MAP, TAISIR_MUSTAFA | PASS | |
| 03_SCREENPLAY | PROLOGUE, CH01 to CH07, DIALOGUE_LIBRARY | All 9 present | PASS | Extra documented files: ENDING_SCENES.md, VOICE_FIX_LOG.md, CH05_RECONCILIATION_LOG.md. These are working logs and are allowed. |
| 04_GAMEPLAY | 6 | 6: ACCESSIBILITY, GAMEPLAY_DESIGN, INTERACTION_SYSTEMS, MISSION_DESIGN, PLAYER_SYSTEMS, USER_INTERFACE | PASS | |
| 05_BRANCHING_NARRATIVE | 4 | 4: BRANCHING_FLOWCHART, DECISION_SYSTEM, ENDINGS, NARRATIVE_VARIABLES | PASS | |
| 06_CINEMATICS | 5 | 5: CHAPTER_CINEMATICS, CINEMATIC_BIBLE, CREDITS_SEQUENCE, FINAL_SEQUENCE, OPENING_SEQUENCE | PASS (count) | Exact owner names not given in the assignment. Count only. |
| 07_ENVIRONMENT | 5: ENVIRONMENT_BIBLE, ART_BIBLE, AUDIO_BIBLE, WEATHER_AND_ATMOSPHERE, CULTURAL_AUTHENTICITY | All 5 present | PASS | |
| 08_CHATTOGRAM_GEOGRAPHY | 8 | 8: GEOGRAPHIC_FIDELITY_SPEC, GEOGRAPHIC_GAPS, GIS_IMPORT_PIPELINE, LANDMARK_REGISTER.csv, MAP_DATA_SOURCES, MAP_LICENSE_AND_ATTRIBUTION, MAP_QA_REPORT, STREET_COVERAGE_AUDIT.csv | PASS | Plus `evidence/` (raw query files). Content not reviewed (Gate 3). |
| 09_TECHNICAL_DESIGN | 4 | 4: ASSET_PIPELINE, GAME_ENGINE_EVALUATION, SYSTEM_REQUIREMENTS, TECHNICAL_ARCHITECTURE | PASS | |
| 10_PRODUCTION | 5 | 5: DEPARTMENT_RESPONSIBILITIES, DEPENDENCY_MATRIX, MILESTONES, PRODUCTION_ROADMAP, TASK_REGISTER | PASS | |
| 11_QUALITY_ASSURANCE | Owner tree: 5. Assignment: 4 reports. | Created by this review: NARRATIVE_CONTINUITY_REPORT.md, REQUIREMENT_COMPLIANCE_REPORT.md, QA_STANDARDS.md, FINAL_GDD_APPROVAL.md. | PARTIAL | The owner tree lists 5 files for this folder. The assignment names 4. The fifth file is not defined in the materials, so QA has not invented it. See GV-03. |
| Root: README.md, MASTER_GDD.md, PROJECT_STATUS.md | CEO-owned | None present | Absent, no penalty | |

---

## 3. Scene format (assignment check)

- 109 scene blocks across `03_SCREENPLAY/*.md`. Each has the 15 fields in order. No field is empty. No scene ID is duplicated.
- The 15-field list is taken from `03_SCREENPLAY/PROLOGUE.md:9` ("Every scene uses the fifteen fields in order") and from the structure every scene uses. No separate template file exists.
- **Result: PASS.**

---

## 4. Proxy acceptance table (PROXY, not Section 19)

Each row is a requirement stated in CANON_BRIEF sections 0 to 11 or in the assignment. The source is named in each row. These rows are a substitute for Section 19 and must be replaced by the owner's criteria when they are available. Status words follow `QA_STANDARDS.md` section 5.

| # | Requirement (source) | Status | Evidence (file:line or scene ID) |
|---|---|---|---|
| P-01 | Documentation only, no code changes to `games/`, `index.html`, `api/` (CANON s.0.1, s.6 scope) | **UNVERIFIED (authority)** | Commit `091532d` ("Gorilla Bahini rename and LAST SIGNAL: CHATTOGRAM wave 1 documents", 2026-12-06) changes `games/vanguard/index.html` (title and logo), `games/vanguard/js/net.js` (line 435, invite text) and `index.html` (line 187, game card name). These are display strings. CANON s.0.1 prohibits code changes, and s.5 requires an approved task and owning department for game changes. No task or approval is in TASK_BOARD or DECISION_REGISTER. The commit message calls the change deliberate. Whether the Owner or EX-01 requested it is not in the repository. Ruling requested from EX-01. See RC-02. |
| P-02 | Fictional story, real city; no real organisation attached to a fictional crime (s.0.2) | PASS | Fictional units and institutions are named as fictional (for example `CHAPTER_03_NAMES_ON_THE_LIST.md:22`, "FICTIONAL, to be entered in the register under LM-021"). Real places are Patenga, Chattogram and Karnaphuli, used with UNVERIFIED positions. Spot check only. |
| P-03 | No copyrighted material (s.0.3) | UNVERIFIED | No comparison against any existing novel, song or game was performed. The inspiration works are named only as influences (`CANON_BRIEF.md:22`). |
| P-04 | No operational military detail (s.0.4) | PARTIAL | Combat is non-graphic (`04_GAMEPLAY/MISSION_DESIGN.md:29`). A cinematic rifle prop is an ASSUMPTION (`04_GAMEPLAY/GAMEPLAY_DESIGN.md:115`), awaiting owner confirmation. DIALOGUE_LIBRARY FC-04 lists munitions terms as a filter list (`03_SCREENPLAY/DIALOGUE_LIBRARY.md:322`), which is a control, not content. See GP-07. |
| P-05 | Do not invent geographic data; real places keep real names (s.0.5, s.6) | NOT REVIEWED | Gate 3. Not reviewed in this pass. |
| P-06 | No forced humour in tragic scenes (s.0.6) | PARTIAL | Tone rules are stated (`04_GAMEPLAY/MISSION_DESIGN.md:223-226`; `01_STORY/PLOT_STRUCTURE.md:210`). The screenplay was not read line by line for tone. Gate 6 territory. |
| P-07 | Honest status labels; creative assumptions labelled ASSUMPTION (s.0.7) | PARTIAL | Most files carry a status line and label assumptions. Exceptions: LM-005 is VERIFIED on a single hit (`08_CHATTOGRAM_GEOGRAPHY/LANDMARK_REGISTER.csv:6`), contrary to s.6. The character-bible backstory is labelled ASSUMPTION. See GV-06. |
| P-08 | Official title LAST SIGNAL: CHATTOGRAM; alternate not used as official (s.1, DEC-003) | PASS | The alternate title appears only in `CANON_BRIEF.md`. No other file uses it. |
| P-09 | Format: single-player, narrative, first-person soldier (s.1) | PASS | First-person narration in `03_SCREENPLAY` and `01_STORY/STORY_OVERVIEW.md:42`. |
| P-10 | Premise: fabricated recording forwarded before verification; no single mastermind; ends at Patenga (s.2) | PASS | Forward in the scene timed "Day 6, 23:41 to 23:53" in `CHAPTER_02_UNVERIFIED.md`; mastermind absent by T7 and `ENDINGS.md` section 1; Patenga final scene in `CHAPTER_07_THE_LAST_SIGNAL.md`. |
| P-11 | Five permanent names and roles and ages (s.3) | PASS | Ages in bibles: Montasir 24, Nafees 25, Dr Heba 27, Ahanaf 24, Taisir 29. Surname notes stated. |
| P-12 | Taisir is a woman; characterisation preserved (s.3) | PASS (method limit) | `02_CHARACTER_BIBLE/TAISIR_MUSTAFA.md:14`. Regex and hand reading. See NARRATIVE_CONTINUITY_REPORT.md section 2.2. |
| P-13 | Shared surnames not assumed related (s.3, DEC-005) | PASS | `02_CHARACTER_BIBLE/RELATIONSHIP_MAP.md:16-17`. DEC-005 is OPEN and must be logged (proposed P-05 in FINAL_GDD_APPROVAL.md). |
| P-14 | Chapter structure and names verbatim (s.4) | PASS | Titles checked in all files (NARRATIVE_CONTINUITY_REPORT.md section 2.4). |
| P-15 | Chapter 05 loss changes Montasir and the team meaningfully; Nafees's loss fixed (s.4) | PARTIAL | Loss is fixed and non-graphic (`CHAPTER_05_THE_QUIET_HOUR.md` C05-02, C05-03, C05-07). Its effect on variables is written (MAJ-03). But NAFEES_HANDLING is not read in Chapters 06 or 07 (GP-04). |
| P-16 | Chapter 07 final question verbatim (s.4) | PASS | `CHAPTER_07_THE_LAST_SIGNAL.md:360`. |
| P-17 | Three endings with the named content (s.5 A, B, C) | PARTIAL | Ending content is written (`05_BRANCHING_NARRATIVE/ENDINGS.md` sections 3 to 5). Ending C's Ahanaf presence conflicts (NC-01). Ending selection conflicts with MISSION_DESIGN (GP-01) and PLOT D5 (NC-02). |
| P-18 | At least three decisions that change the outcome; real consequences, not cosmetic (s.5) | PARTIAL | Six major decisions (MAJ-01 to MAJ-06) with variable writes (`DECISION_SYSTEM.md`). Count met. But the decision inventories disagree (GP-02; NC-08). SYNOPSIS section 9 names decision effects (for example D1 "TRUST (with Taisir)" and D3 "TRUST (with the Cell)") that are not defined in NARRATIVE_VARIABLES. Flags NOTE_HELD, NAFEES_HANDLING, QUEUE_SILENCE, CALLER_UNANSWERED and SELF_CHECK are written but not read (GP-04), which breaches the "nothing cosmetic" rule. |
| P-19 | Each decision documented with eight items: situation, options, immediate consequence, long-term consequence, affected characters, variable changes, mission changes, ending influence (s.5) | PARTIAL | MAJ-01 to MAJ-06 have all eight (`DECISION_SYSTEM.md` sections 6). MIN-01 to MIN-09 carry a shorter form and lack immediate and long-term consequence, mission changes and ending influence (`DECISION_SYSTEM.md` section 5). D1 to D5 (PLOT and SYNOPSIS) are not documented in the decision system at all. |
| P-20 | Six persistent variables: TRUST, ACCOUNTABILITY, TEAM_BOND, CIVILIAN_TRUST, TRUTH_DISCLOSED, CHARACTER_RELATIONSHIPS (s.5) | PASS | `05_BRANCHING_NARRATIVE/NARRATIVE_VARIABLES.md` sections 2.1 to 2.6. But see GP-06 for a conflicting model in MISSION_DESIGN. |
| P-21 | Ending must reflect the whole game (s.5) | PARTIAL | ENDINGS.md resolver reads the accumulated gates (section 1.1). MISSION_DESIGN M7-D1 reads a different set (GP-01). |
| P-22 | Geography: real Chattogram; coverage labelled; gameplay in a separate design layer; no sensitive sites as combat objectives (s.6) | NOT REVIEWED | Gate 3. Partial observation: LM-005 status (GV-06); OBS-01 on real street names. No sensitive site was found as an objective in the narrative or gameplay files (spot grep, `03_SCREENPLAY`, `04_GAMEPLAY`). |
| P-23 | Vertical slice proposal DEC-006 remains OPEN (s.6) | PASS | Stated as open in CANON_BRIEF s.10 and in the production files. |
| P-24 | Each department writes only into its folders (s.7, s.9) | PARTIAL | Folder ownership is stated in each file header. Ownership of `08_CHATTOGRAM_GEOGRAPHY` is "Geographic research (independent)", a position that is not in the roster (`GAME_STUDIO/AUTOMATION/roster.py`). See GV-07. |
| P-25 | Required output structure exists (s.7) | PASS | Section 2 above. |
| P-26 | Quality gates applied to every deliverable (s.8) | PARTIAL | Gates 1, 2, 4, 5 and 7 are reviewed here. Gates 3 and 6 are NOT REVIEWED. |
| P-27 | Open decisions DEC-003 to DEC-006 and listed open owner decisions (s.10) | PASS | The items are stated as OPEN in CANON_BRIEF s.10 and cited in the 09 and 10 files. Not logged in DECISION_REGISTER (GV-02). |
| P-28 | Reference images used for orientation only; not traced; not used as character reference (s.11) | UNVERIFIED (Gate 3 and Gate 6) | `08_CHATTOGRAM_GEOGRAPHY/GEOGRAPHIC_FIDELITY_SPEC.md:67` and `GEOGRAPHIC_GAPS.md:125` state the screenshot is orientation only. The art bible was not checked against the armed-figures screenshot rule. |
| A-01 (assignment) | Every required file exists | PASS | Section 2 above. |
| A-02 (assignment) | Scene fields in order | PASS | Section 3 above. |
| A-03 (assignment) | Root README, MASTER_GDD, PROJECT_STATUS exist | Absent, no penalty | Section 1 above. |
| A-04 (assignment) | Each deliverable traceable to a task-board ID (QA Director quality standard, `GAME_STUDIO/AUTOMATION/roster.py` DIR-09 entry) | **FAIL** | No TSK ID for this project in TASK_BOARD.md. Headers read "Task-board ID: MISSING" (`PROLOGUE.md:4`, `PLOT_STRUCTURE.md:4`) or "No TASK-BOARD ID has been issued" (`NARRATIVE_VARIABLES.md:5`). See GV-01. |
| A-05 (assignment) | Decisions that affect others logged in DECISION_REGISTER (constitution s.3, rule 4) | **FAIL** | No LAST SIGNAL entries (GV-02). Unlogged changes include the canon rulings in `CHAPTER_06_THE_SOURCE.md:30-31` and the rename commit (RC-02, authority UNVERIFIED). |

---

## 5. Findings

| ID | Severity | Location | Finding | Owner | Required revision |
|---|---|---|---|---|---|
| RC-01 | INPUT GAP (not a defect of the deliverable) | Section 4 P-17, P-18, P-21 | Gate 1 cannot be certified verbatim because the owner's Section 19 is not in the repository. This is a gap in the inputs. The ending-selection and decision-inventory conflicts that block P-17, P-18 and P-21 are reported separately (NARRATIVE_CONTINUITY_REPORT NC-02, FINAL_GDD_APPROVAL GP-02). | EX-01 (provide Section 19 and PROJECT_STATUS.md) | Provide the criteria. Re-run Gate 1. |
| RC-02 | OPEN RULING (UNVERIFIED authority, not counted as a defect) | Commit `091532d`: `games/vanguard/index.html`, `games/vanguard/js/net.js`, `index.html` | Display-string changes to production code were committed in the same commit as the LAST SIGNAL documents. CANON s.0.1 says documentation only. The commit message describes the change as deliberate and says saved-record keys are unchanged. No task, approval or register entry is in the repository, so whether the change is authorised cannot be verified. QA has not judged it a breach. The name change may also fall under DEC-004, which is open. | EX-01 to rule whether the Owner requested the change. If not, DIR-08 (`games/` owner under EX-02) reverts or records it. QA has not changed the code. | Ruling from EX-01, then DECISION_REGISTER entry (proposed P-01). |
| RC-03 | MEDIUM | Section 2 and assignment | The 11_QUALITY_ASSURANCE tree lists 5 files, the assignment names 4. | EX-01 | Confirm the fifth file's name and purpose. |
| RC-04 | OBSERVATION | `CANON_BRIEF.md` and root files | Root documents README, MASTER_GDD, PROJECT_STATUS are absent. CEO-owned; no penalty applied. | EX-01 | Not a defect for this gate. Listed so the Owner's report is complete. |

Findings cross-referenced from other reports (not repeated): NC-01 to NC-25 in NARRATIVE_CONTINUITY_REPORT.md; GP and GV items in FINAL_GDD_APPROVAL.md section 4 (its duplicate rows point back to the items here).

---

## 6. Verdict

**Gate 1: FAIL.**
- Cannot be a clean PASS. Section 19 is unavailable (RC-01).
- Fails on: A-04 (task-board ID, GV-01), A-05 (decision register, GV-02), P-17 and P-18 (ending selection and decision inventory, NC-02, GP-02).
- UNVERIFIED: P-01 (authority for commit `091532d`, RC-02). Not counted as a failure.
- Partial on: P-04, P-06, P-07, P-15, P-17, P-18, P-19, P-20, P-21, P-24, P-26, P-28 and A-03 (absent, no penalty).
- Not reviewed: P-05, P-22 (Gate 3); P-06 and P-28 in part (Gate 6).

Revisions required before re-test (owners in brackets):
1. Provide owner Section 19 and PROJECT_STATUS.md [EX-01].
2. Ruling from EX-01 on whether the Owner requested the change in commit `091532d` (RC-02, UNVERIFIED). If not, DIR-08 reverts or records it. [EX-01, DIR-08]
3. Create TSK IDs for each LAST SIGNAL deliverable and record them [EX-03 COO].
4. Log the decisions listed in FINAL_GDD_APPROVAL.md section 5 [DIR-04, DIR-03, EX-01].
5. Resolve the ending model and the decision inventory (NC-02, GP-01, GP-02) [DIR-03, DIR-04, EX-05].
6. Clarify the 11_QUALITY_ASSURANCE fifth file (RC-03) [EX-01].
