# MILESTONES: LAST SIGNAL: CHATTOGRAM

**Owner:** COO (EX-03)
**Status of this file:** UNDER REVIEW. Not approved.
**Honest project status as of 2026-12-06:** M0 is NOT ACHIEVED. The documentation set (74 drafts under folders 01 to 11 and the root, per TASK_REGISTER section 10) was QA FAILED on 2026-12-06 (`11_QUALITY_ASSURANCE/FINAL_GDD_APPROVAL.md`, VERDICT: FAILED). It is returned to IN PROGRESS for the revision cycle in `TASK_REGISTER.md` section 11 (LST-TSK-205 to 222). No document is complete. The five production-planning files in `10_PRODUCTION/` are drafted and under review. The Owner's finale directive (CANON 5.0, D-008) is recorded and is part of the revision.

**Status vocabulary:** milestone and criterion statuses use the studio task statuses from `GAME_STUDIO/MANAGEMENT/TASK_MANAGEMENT.md`. A criterion is MET only when the evidence exists and is recorded. A milestone is COMPLETED only after Studio Gate 6 (CEO approval).

**Related files:** `TASK_REGISTER.md` (task IDs and phase tables), `DEPENDENCY_MATRIX.md` (chains), `PRODUCTION_ROADMAP.md` (phases, durations, gate reviews).

---

## 1. Milestone summary

| Milestone | Name | Phase | Current status | Gate review | Tasks (see register phase tables) |
|---|---|---|---|---|---|
| M0 | Documentation complete and QA-approved | Phase 0 | QA FAILED (not achieved) | GR-0 | 46 tasks: 001-013, 018-032, 034-036, 105, 125-138 |
| M1 | Vertical-slice design freeze (specifications only) | Phase 1 | NOT STARTED | GR-1 | 55 tasks: 014-017, 037-045, 047-050, 052-065, 067, 072, 074, 076-078, 087-102, 104, 106 |
| M2 | Vertical-slice playable prototype (asset and code production; Prologue checkpoint inside) | Phase 2 | NOT STARTED | GR-2 | 28 tasks: 046, 051, 066, 068-071, 073, 075, 079-086, 107-113, 115, 116, 119, 121 |
| M3 | Slice QA validation | Phase 3 | NOT STARTED | GR-3 | 5 tasks: 103, 114, 117, 118, 120 |
| M4 | Vertical slice approved | Phase 4 | NOT STARTED | GR-4 | 3 tasks: 122, 123, 124 |
| M5 | Full production authorised | Phase 5 | NOT STARTED | GR-5 | 1 placeholder task (033) and a successor register |

**Why M0 is QA FAILED, not IN PROGRESS and not COMPLETED:** the drafts exist, and QA has tested them and returned FAILED. M0 is not achieved until the revision cycle (tasks 205 to 222) passes QA and Studio Gate 6 records CEO approval (task 126). The M1 to M5 milestones stay NOT STARTED, as their entry criteria require M0 exit.

**Why M2 is the asset and code milestone:** the Owner's definition of M2 is "vertical-slice playable, prototype stage". The slice is the Prologue plus the Patenga zone, and it first plays as one piece at task 121. So all asset production, recording, and prototype code sits in M2, and M2 exits when 121 plays from start to finish. The Prologue checkpoint (115, 116, 119) is reached inside M2 and is not a separate milestone.

---

## 2. Canon-check to studio-gate mapping

The canon brief (section 8) lists seven checks. The studio's Quality Gates (`GAME_STUDIO/MANAGEMENT/QUALITY_GATES.md`) list six gates. The two schemes are kept separate in every criterion below. This table is the only place where they are related.

| Canon check | Name | Studio gate where checked | Checked by |
|---|---|---|---|
| 1 | Requirement compliance | Studio Gate 1 (Requirement Verification) | QA Functional Tester; CPO for criteria |
| 2 | Narrative consistency | Studio Gate 2 (Department Quality), then Gate 5 | Narrative Director; QA (tasks 035, 106) |
| 3 | Geographic accuracy | Studio Gate 2 (Geographic research), then Gate 5 | Geographic research; QA (task 032) |
| 4 | Gameplay coherence | Studio Gate 1 (CPO criteria) and Gate 3 | CPO; Gameplay Tester |
| 5 | Technical feasibility | Studio Gate 3 (Technical Quality) | CTO; Engineering Director |
| 6 | Cultural authenticity | Studio Gate 2 plus external review (OD-12) | Narrative Director; external reviewer (task 037) |
| 7 | Independent approval | Studio Gate 5 (Independent QA) and Gate 6 (Executive Approval) | QA Director; executives; CEO |

---

## 3. Gate reviews

| Gate review | Milestone | What is reviewed | Decision maker | Record |
|---|---|---|---|---|
| GR-0 | M0 | All M0 documents; QA report 105; CEO approval 126 | CEO | Approval matrix entry; Owner report 127 |
| GR-1 | M1 | Specifications and plans; QA report 106; CPO approval 098; CTO approval 096; Art Director sign-off 097 | CEO, after executive approvals | Decision Register entry for the freeze (137) |
| GR-2 | M2 | Integrated slice playable (121); Prologue checkpoint results (115, 116, 119); asset and recording records; Owner authorisation | Owner, on CEO recommendation | Owner report |
| GR-3 | M3 | Regression baseline (114); Patenga functional and performance results (117, 118); integrated QA report (120) | QA Director verdict; CEO | QA report and approval record |
| GR-4 | M4 | Release candidate 122; CEO approval 123; Owner playtest 124 | Owner | Owner decision recorded |
| GR-5 | M5 | Vertical-slice results; full-production register; staffing and budget (134, 135) | Owner | Decision Register entry |

---

## 4. M0: Documentation complete and QA-approved

**Current status: QA FAILED. Not achieved (2026-12-06).** Source: `FINAL_GDD_APPROVAL.md` (VERDICT: FAILED); `PROJECT_STATUS.md` section 1 (Gate 3 CONDITIONAL PASS, Canon check 6 FAIL and blocked). Gate numbers here are the studio's (Studio Gate N); canon checks are written as "Canon check N".

**Revision cycle:** `TASK_REGISTER.md` section 11, tasks 205 to 222. Exit requires the QA re-review (220, re-issuing 105), the CPO approval of department deliverables (221), and CEO approval (126). The M0 exit criteria below are the ones that must be met.

### Entry criteria

| # | Criterion | Evidence | Status |
|---|---|---|---|
| E0.1 | Owner's canon brief is available and binding | `LAST_SIGNAL_CHATTOGRAM/CANON_BRIEF.md` exists | MET |
| E0.2 | Studio process documents exist | `GAME_STUDIO/MANAGEMENT/WORKFLOW.md`, `QUALITY_GATES.md`, `APPROVAL_MATRIX.md`, `TASK_MANAGEMENT.md` exist | MET |
| E0.3 | Roster defines the owner positions used in the register | `GAME_STUDIO/AUTOMATION/roster.py` | MET |
| E0.4 | Open canon decisions DEC-003 to DEC-006 recorded in the Decision Register | Task 001 | NOT MET. The register holds D-001 to D-008. D-008 is the finale (CANON 5.0). No DEC-003 to DEC-006 entry exists |
| E0.5 | Folder skeleton and root files created | Task 002 | MET IN SUBSTANCE, RECORD NOT CLOSED. Folders 01 to 11 and the root files exist. Task 002 has no record, and the root files carry status content beyond headers |
| E0.6 | Production plan set drafted | Tasks 128 to 132 | MET for drafting. UNDER REVIEW |

### Exit criteria

| # | Criterion | Evidence | Status |
|---|---|---|---|
| X0.1 | Master plot, chapter outlines, and narrative editing complete | Tasks 003, 006, 007. Drafts 142 to 146 exist | NOT MET. Drafts QA FAILED (NC-01 to NC-25). Tasks 003, 006, 007 are NOT STARTED in the register |
| X0.2 | Character bibles for all five permanent characters complete | Tasks 008 to 013. Drafts 147 to 152 exist | NOT MET. Drafts QA FAILED (NC-15, NC-21). No backstories file (task 013) |
| X0.3 | Branching system complete: at least three decisions change the outcome; three endings defined and reachable | Tasks 018 to 021, 036 | NOT MET. Ending rule conflicts (NC-02, GP-01). Decision inventories disagree (GP-02). Unread flags (GP-04). Coverage test 036 not run |
| X0.4 | Prologue and Chapter 07 screenplays complete | Tasks 022 to 025. Drafts 153, 160 exist | NOT MET. Drafts QA FAILED. Style guide (022) not found. Finale rewrite (207) NOT STARTED |
| X0.5 | Geographic register, labels, and Patenga validation report complete and independently verified | Tasks 027 to 032 | NOT MET. Gate 3 is CONDITIONAL PASS (GEOGRAPHIC_VALIDATION_REPORT.md, read with PROJECT_STATUS.md): LM-007 and LM-019 need relabel (217). Road geometry MISSING (GEOGRAPHIC_GAPS.md). Patenga validation report (031) not found under its planned name. Independent verification by QA (218) NOT STARTED |
| X0.6 | Documentation QA plan and canon-compliance checklist complete | Tasks 034, 035 | NOT MET. QA_STANDARDS.md and NARRATIVE_CONTINUITY_REPORT.md exist. CANON_CHECKLIST.md (034) not found. Narrative consistency result is FAIL |
| X0.7 | Documentation QA report issued, verdict per document | Task 105 (Studio Gate 5) | NOT MET. FINAL_GDD_APPROVAL.md is a set-level FAILED verdict, not a per-document verdict. Re-review 220 NOT STARTED |
| X0.8 | Status records updated; no item marked COMPLETED without Gate 6 | Task 125 | NOT MET. PROJECT_STATUS.md now states QA FAILED. Studio task-board entries missing (GV-01). Status conflicts open (GV-08, reconciled by 222) |
| X0.9 | CEO approval recorded | Task 126 (Studio Gate 6) | NOT MET. No approval recorded or requested |
| X0.10 | Owner report issued | Task 127 | NOT MET. Depends on 126 |

**Decisions this milestone needs from the Owner:** OD-02 (title), OD-03 (host project), OD-04 (surnames), OD-05 (slice area), OD-07 (geographic staffing). The owner decisions are not needed to complete the documents, but several documents cannot be approved without them. OD-01 (team size and budget) is needed for M1 staffing.

---

## 5. M1: Vertical-slice design freeze (specifications only)

**Current status: NOT STARTED** (blocked by M0 exit)

Phase 1 produces specifications, plans, budgets, and sign-offs. It produces no finished assets, recordings, animation sets, or prototype code.

### Entry criteria

| # | Criterion | Evidence | Status |
|---|---|---|---|
| E1.1 | M0 exit criteria met and GR-0 approved | Milestone M0 record | NOT STARTED |
| E1.2 | Slice area decided (DEC-006) | OD-05 recorded in the Decision Register (task 137) | NOT STARTED |
| E1.3 | Slice scope decided, including combat intensity and whether Chapter 07 is playable or design-only | OD-05 and OD-08 recorded in the Decision Register (task 137) | NOT STARTED |
| E1.4 | Team size and budget recorded | OD-01; tasks 134 and 135 | NOT STARTED |
| E1.5 | Geographic research owner confirmed (interim or new roster position) | OD-07; task 136 | NOT STARTED |

### Exit criteria

| # | Criterion | Evidence | Status |
|---|---|---|---|
| X1.1 | Slice scope, mechanics, acceptance criteria and combat design complete | Tasks 055 to 061, 057 | NOT STARTED |
| X1.2 | Art, graphics, animation, and audio specifications complete, with Art Director sign-off | Tasks 038 to 045, 049, 050, 052 to 054, 064, 065, 067, 072, 074, 076, 077, 078, 097 | NOT STARTED |
| X1.3 | Engine and platform decided; technical design approved by CTO | Tasks 047, 048, 087 to 096 | NOT STARTED |
| X1.4 | QA test plans complete and canon-compliance check passed | Tasks 099 to 102, 104, 106 | NOT STARTED |
| X1.5 | Department deliverables approved by CPO (and CTO for engineering) | Tasks 096, 098 | NOT STARTED |
| X1.6 | Owner authorises asset and code production (D-006), which is the gate into M2 | Owner decision recorded | NOT STARTED |
| X1.7 | Design freeze recorded; later changes go through the Decision Register | Task 137 | NOT STARTED |

---

## 6. M2: Vertical-slice playable prototype (asset and code production)

**Current status: NOT STARTED** (blocked by M1 exit and Owner authorisation)

### Entry criteria

| # | Criterion | Evidence | Status |
|---|---|---|---|
| E2.1 | M1 exit criteria met and GR-1 approved | Milestone M1 record | NOT STARTED |
| E2.2 | Owner authorises asset and code production (D-006) | Owner decision | NOT STARTED |
| E2.3 | Host project decision recorded | OD-03; task 094 | NOT STARTED |
| E2.4 | Voice spend approved | OD-09; tasks 083, 086 | NOT STARTED |
| E2.5 | Prologue screenplay and dialogue approved | Tasks 023, 024 | NOT STARTED |

### Internal checkpoint: Prologue plays

| # | Criterion | Evidence | Status |
|---|---|---|---|
| C2.1 | Prologue plays from start to finish against the criteria in task 057 | Task 107 | NOT STARTED |
| C2.2 | Prologue gameplay and UI tests reported; defects verified | Tasks 115, 116, 119 | NOT STARTED |

The checkpoint is recorded inside M2. It is not a gate review.

### Exit criteria

| # | Criterion | Evidence | Status |
|---|---|---|---|
| X2.1 | Patenga zone traversable from verified geography | Tasks 051, 108 | NOT STARTED |
| X2.2 | Menus, choice UI, persistence, and branch runtime run in the build | Tasks 109, 112, 113 | NOT STARTED |
| X2.3 | Physics and civilian AI prototypes run in the Patenga zone | Tasks 110, 111 | NOT STARTED |
| X2.4 | Animation sets, clips, transitions, environment motion, and VFX produced to specification | Tasks 066, 068, 069, 070, 071, 073, 075 | NOT STARTED |
| X2.5 | Audio produced to specification: Prologue voice, Chapter 07 voice, ambience, music, effects, foley, mix | Tasks 079 to 086 | NOT STARTED |
| X2.6 | Titled asset produced under the owner's chosen title | Task 046 | NOT STARTED |
| X2.7 | Integrated slice (Prologue, Patenga, cinematics, audio) plays from start to finish | Task 121 | NOT STARTED |

**Important:** M2 is a prototype stage. A playable slice shows that the systems work. It does not show that the slice is QA-validated.

---

## 7. M3: Slice QA validation

**Current status: NOT STARTED** (blocked by M2 exit and GR-2)

### Entry criteria

| # | Criterion | Evidence | Status |
|---|---|---|---|
| E3.1 | M2 exit criteria met and GR-2 approved | Milestone M2 record | NOT STARTED |
| E3.2 | Patenga validation report independently verified | Tasks 031, 032 (completed in M0) | NOT STARTED |
| E3.3 | Patenga physics and collision specification approved | Task 090 (M1) | NOT STARTED |

### Exit criteria

| # | Criterion | Evidence | Status |
|---|---|---|---|
| X3.1 | Regression baseline recorded; Prologue results still pass; suite-change rule in force | Tasks 114, 103 | NOT STARTED |
| X3.2 | Patenga functional tests run against the criteria in 057 | Task 117 | NOT STARTED |
| X3.3 | Patenga performance measured against the budgets in 049 | Task 118 | NOT STARTED |
| X3.4 | Integrated vertical-slice QA report issued (Studio Gate 5) | Task 120 | NOT STARTED |

---

## 8. M4: Vertical slice approved

**Current status: NOT STARTED** (blocked by M3 exit)

### Entry criteria

| # | Criterion | Evidence | Status |
|---|---|---|---|
| E4.1 | M3 exit criteria met and GR-3 approved | Milestone M3 record | NOT STARTED |
| E4.2 | All open slice defects are either fixed and verified, or recorded with Owner acceptance | Task 119 and the bug tracker | NOT STARTED |

### Exit criteria

| # | Criterion | Evidence | Status |
|---|---|---|---|
| X4.1 | Release candidate built, reproducible, and not deployed | Task 122 | NOT STARTED |
| X4.2 | CEO integrated approval recorded (Studio Gate 6) | Task 123 | NOT STARTED |
| X4.3 | Owner playtest and report delivered | Task 124 | NOT STARTED |
| X4.4 | Publication decision recorded (D-007 and OD-11) | Task 138 | NOT STARTED |

M4 is also the point where the full-production register is written (see M5).

---

## 9. M5: Full production authorised

**Current status: NOT STARTED** (blocked by M4 exit)

### Entry criteria

| # | Criterion | Evidence | Status |
|---|---|---|---|
| E5.1 | M4 exit criteria met and GR-4 approved | Milestone M4 record | NOT STARTED |
| E5.2 | Full-production register written, covering Chapters 01 to 06 and the full city coverage | Successor register (not yet created) | NOT STARTED |
| E5.3 | Staffing and budget plans approved by the Owner | Tasks 134, 135 | NOT STARTED |

### Exit criteria

| # | Criterion | Evidence | Status |
|---|---|---|---|
| X5.1 | Owner gives the full-production assignment in writing | Owner message recorded in the Decision Register | NOT STARTED |
| X5.2 | Full-production phase plan replaces the Phase 5 entry of the roadmap | Roadmap revision with Owner approval | NOT STARTED |

---

## 10. Open items affecting milestones

| Item | Effect | Owner |
|---|---|---|
| Decision Register lacks DEC-003 to DEC-006 | Blocks M0 entry criterion E0.4 | CEO (task 001) |
| No geographic research position on the roster | Blocks the geographic chain and M0 exit X0.5 | Owner decision OD-07; CHRO (task 136) |
| Team size and budget unknown | All durations stay ESTIMATE; blocks M1 entry E1.4 | Owner decision OD-01 |
| Numbering conflict: `07` used for both `07_ENVIRONMENT` and the audio bible | Folder structure needs a single answer before task 077 | CEO |
| Chapter 01 to 06 screenplays not in the M0 scope | Not a blocker if OD-08 defers them | Owner decision OD-08 |
| Finale epilogue day (P-13, NC-14) | Blocks 214 (finale shot lists) | Owner decision OD-14 |
| Ahanaf's single injury, place, and clip source (P-21, P-22, NC-21, NC-22) | Blocks 209, 210 | Owner decision OD-15 (creative) |
| Named Bangladeshi cultural reviewer (Canon check 6) | Blocks 219 and M0 exit | Owner decision OD-12 (cost MISSING) |
| Engine build spike time-box (GAME_ENGINE_EVALUATION section 7) | Not set. The spike is not yet a registered task | COO to set, after OD-01 and task 047 (no duration given in this set) |
| Owner Section 19 acceptance criteria not in repository (RC-01) | Blocks 218 and 220 | Owner input to EX-01 |

### OPEN CHRO DECISION: geographic research owner (CHRO-GEO-01)

**Status:** OPEN. Proposed, not decided. Nothing in this file changes the roster.

**Issue.** The roster has no geographic research position (`GAME_STUDIO/AUTOMATION/roster.py`, QA finding GV-07, P-18). Canon section 9 names "geographic research (independent of narrative and art, reviewed by QA)" as owner of folder 08. The interim owner is WRK-CRE-05 (Research Specialist, under DIR-03 Creative). Tasks 027 to 033, 185 to 193, and 217 use WRK-CRE-05 as the interim owner.

**Independence concern.** The interim owner sits in the department that consumes its output (the gameplay design layer, task 062). Gate 3 independence therefore depends on QA review (tasks 032 and 218), not on the interim owner's reporting line.

**Decision needed.** EX-04 (CHRO) proposes either (a) a new geographic research position, through LST-TSK-136 (draft job description; CEO approves the roster change; `roster.py`, generated files and validation updated together), or (b) naming an existing owner. EX-01 (CEO) approves the outcome. The Owner answers OD-07 on staffing. Until then, WRK-CRE-05 remains the interim owner.

**Blocks:** 027 to 033, 136, 217, and the Gate 3 chain (218). The roadmap's Phase 0 entry criterion (OD-07 answered, or the interim owner accepted under task 027; roadmap section 4) is NOT MET until the Owner accepts the interim owner or answers OD-07.
</content>
