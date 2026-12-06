# MILESTONES: LAST SIGNAL: CHATTOGRAM

**Owner:** COO (EX-03)
**Status of this file:** UNDER REVIEW. Not approved.
**Honest project status as of this file:** nothing is complete. Only `CANON_BRIEF.md` exists under `LAST_SIGNAL_CHATTOGRAM/`. The story, character, branching, screenplay, geography, and art documents have not been written yet. The five production-planning files in `10_PRODUCTION/` are drafted and under review.

**Status vocabulary:** the milestone and criterion statuses use the studio task statuses from `GAME_STUDIO/MANAGEMENT/TASK_MANAGEMENT.md`. A criterion is MET only when the evidence exists and is recorded. A milestone is COMPLETED only after Studio Gate 6 (CEO approval).

**Related files:** `TASK_REGISTER.md` (task IDs), `DEPENDENCY_MATRIX.md` (chains), `PRODUCTION_ROADMAP.md` (phases, durations, gate reviews).

---

## 1. Milestone summary

| Milestone | Name | Phase | Current status | Gate review | Task IDs (see register) |
|---|---|---|---|---|---|
| M0 | Documentation complete and QA-approved | Phase 0 | IN PROGRESS | GR-0 | 001-013, 018-032, 034-036, 105, 125-138 |
| M1 | Vertical-slice design freeze | Phase 1 | NOT STARTED | GR-1 | 014-017, 037-066, 067-082, 084-085, 087-102, 104, 106 (full list in the register, Phase 1 table) |
| M2 | Vertical-slice playable, prototype stage (Prologue) | Phase 2 | NOT STARTED | GR-2 | 083, 107, 109, 112, 113, 115, 116, 119 |
| M3 | Patenga zone prototype and integrated slice QA | Phase 3 | NOT STARTED | GR-3 | 086, 103, 108, 110, 111, 114, 117, 118, 120, 121 |
| M4 | Vertical slice approved | Phase 4 | NOT STARTED | GR-4 | 122, 123, 124 |
| M5 | Full production authorised | Phase 5 | NOT STARTED | GR-5 | 033 and successor register |

**Why M0 is IN PROGRESS and not NOT STARTED:** the studio process is running (this planning set exists, and the canon brief is in place). The creative documents themselves have not started. The status reflects both facts.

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
| GR-1 | M1 | All design freeze documents; QA report 106; CPO approval 098; CTO approval 096; Art Director sign-off 097 | CEO, after executive approvals | Decision Register entry for the freeze (137) |
| GR-2 | M2 | Prologue prototype; gameplay test 115; UI test 116; defect verification 119; Owner authorisation to proceed | Owner, on CEO recommendation | Owner report |
| GR-3 | M3 | Patenga prototype; integrated QA report 120; regression baseline 114 | QA Director verdict; CEO | QA report and approval record |
| GR-4 | M4 | Release candidate 122; CEO approval 123; Owner playtest 124 | Owner | Owner decision recorded |
| GR-5 | M5 | Vertical-slice results; full-production register; staffing and budget (134, 135) | Owner | Decision Register entry |

---

## 4. M0: Documentation complete and QA-approved

**Current status: IN PROGRESS**

### Entry criteria

| # | Criterion | Evidence | Status |
|---|---|---|---|
| E0.1 | Owner's canon brief is available and binding | `LAST_SIGNAL_CHATTOGRAM/CANON_BRIEF.md` exists | MET |
| E0.2 | Studio process documents exist | `GAME_STUDIO/MANAGEMENT/WORKFLOW.md`, `QUALITY_GATES.md`, `APPROVAL_MATRIX.md`, `TASK_MANAGEMENT.md` exist | MET |
| E0.3 | Roster defines the owner positions used in the register | `GAME_STUDIO/AUTOMATION/roster.py` | MET |
| E0.4 | Open canon decisions DEC-003 to DEC-006 recorded in the Decision Register | Task 001 | NOT MET. The register holds only D-001 to D-007 |
| E0.5 | Folder skeleton and root files created | Task 002 | NOT MET |
| E0.6 | Production plan set drafted | Tasks 128 to 132 | MET for drafting. UNDER REVIEW |

### Exit criteria

| # | Criterion | Evidence | Status |
|---|---|---|---|
| X0.1 | Master plot, chapter outlines, and narrative editing complete | Tasks 003, 006, 007 | NOT STARTED |
| X0.2 | Character bibles for all five permanent characters complete | Tasks 008 to 013 | NOT STARTED |
| X0.3 | Branching system complete: at least three decisions change the outcome; three endings defined and reachable | Tasks 018 to 021, 036 | NOT STARTED |
| X0.4 | Prologue and Chapter 07 screenplays complete | Tasks 022 to 025 | NOT STARTED |
| X0.5 | Geographic register, labels, and Patenga validation report complete; independently verified | Tasks 027 to 032 | NOT STARTED |
| X0.6 | Documentation QA plan and canon-compliance checklist complete | Tasks 034, 035 | NOT STARTED |
| X0.7 | Documentation QA report issued, verdict per document | Task 105 (Studio Gate 5) | NOT STARTED |
| X0.8 | Status records updated; no item marked COMPLETED without Gate 6 | Task 125 | NOT STARTED |
| X0.9 | CEO approval recorded | Task 126 (Studio Gate 6) | NOT STARTED |
| X0.10 | Owner report issued | Task 127 | NOT STARTED |

**Decisions this milestone needs from the Owner:** OD-02 (title), OD-03 (host project), OD-04 (surnames), OD-05 (slice area), OD-07 (geographic staffing). OD-01 (team size and budget) is needed to start M1 staffing.

---

## 5. M1: Vertical-slice design freeze

**Current status: NOT STARTED** (blocked by M0 exit)

### Entry criteria

| # | Criterion | Evidence | Status |
|---|---|---|---|
| E1.1 | M0 exit criteria met and GR-0 approved | Milestone M0 record | NOT STARTED |
| E1.2 | Slice area decided (DEC-006) | OD-05 recorded in Decision Register (137) | NOT STARTED |
| E1.3 | Slice scope decided, including combat intensity and Chapter 07 playable or design-only | Task 055 with OD-08 | NOT STARTED |
| E1.4 | Team size and budget recorded | OD-01, tasks 134 and 135 | NOT STARTED |
| E1.5 | Geographic research owner confirmed (interim or new roster position) | OD-07, task 136 | NOT STARTED |

### Exit criteria

| # | Criterion | Evidence | Status |
|---|---|---|---|
| X1.1 | Slice scope, mechanics, acceptance criteria and combat design complete | Tasks 055 to 061, 057 | NOT STARTED |
| X1.2 | Art, graphics, animation, audio specs complete; Art Director sign-off | Tasks 038 to 054, 064 to 066, 067 to 085, 097 | NOT STARTED |
| X1.3 | Engine and platform decided; technical design approved by CTO | Tasks 047, 048, 087 to 096 | NOT STARTED |
| X1.4 | QA test plans complete and canon-compliance check passed | Tasks 099 to 102, 104, 106 | NOT STARTED |
| X1.5 | Department deliverables approved by CPO (and CTO for engineering) | Tasks 096, 098 | NOT STARTED |
| X1.6 | Owner authorises production of assets and prototype code (D-006) | Owner decision recorded | NOT STARTED |
| X1.7 | Design freeze recorded; later changes go through the Decision Register | Task 137 | NOT STARTED |

---

## 6. M2: Vertical-slice playable, prototype stage (Prologue)

**Current status: NOT STARTED** (blocked by M1 exit and Owner authorisation)

### Entry criteria

| # | Criterion | Evidence | Status |
|---|---|---|---|
| E2.1 | M1 exit criteria met and GR-1 approved | Milestone M1 record | NOT STARTED |
| E2.2 | Owner authorises prototype code (D-006) | Owner decision | NOT STARTED |
| E2.3 | Host project decision recorded | OD-03 with task 094 | NOT STARTED |
| E2.4 | Voice spend approved | OD-09, task 083 | NOT STARTED |
| E2.5 | Prologue screenplay and dialogue approved | Tasks 023, 024 | NOT STARTED |

### Exit criteria

| # | Criterion | Evidence | Status |
|---|---|---|---|
| X2.1 | Prologue plays from start to finish against the acceptance criteria in task 057 | Task 107 | NOT STARTED |
| X2.2 | Menu, choice UI, and persistence run in the build | Tasks 109, 112 | NOT STARTED |
| X2.3 | Branch runtime executes the decisions in the decision map | Task 113 | NOT STARTED |
| X2.4 | Prologue gameplay and UI tests reported; defects verified | Tasks 115, 116, 119 | NOT STARTED |
| X2.5 | Prologue voice recording complete and matches the screenplay | Task 083 | NOT STARTED |

**Important:** M2 is a prototype stage. A playable Prologue shows the systems work. It does not show that the slice is complete.

---

## 7. M3: Patenga zone prototype and integrated slice QA

**Current status: NOT STARTED** (blocked by M2 exit)

### Entry criteria

| # | Criterion | Evidence | Status |
|---|---|---|---|
| E3.1 | M2 exit criteria met and GR-2 approved | Milestone M2 record | NOT STARTED |
| E3.2 | Patenga validation report independently verified | Tasks 031, 032 | NOT STARTED |
| E3.3 | Patenga environment models and LODs produced under Owner authorisation | Task 051 | NOT STARTED |
| E3.4 | Patenga physics and collision specification approved | Task 090 | NOT STARTED |

### Exit criteria

| # | Criterion | Evidence | Status |
|---|---|---|---|
| X3.1 | Patenga zone traversable per the exploration flow (058) | Task 108 | NOT STARTED |
| X3.2 | Patenga physics and civilian AI prototypes run in the zone | Tasks 110, 111 | NOT STARTED |
| X3.3 | Regression baseline recorded; Prologue results still pass | Tasks 114, 103 | NOT STARTED |
| X3.4 | Patenga functional and performance tests reported against budgets | Tasks 117, 118 | NOT STARTED |
| X3.5 | Integrated slice (Prologue, Patenga, cinematics, audio) plays start to finish | Task 121 | NOT STARTED |
| X3.6 | Integrated vertical-slice QA report issued (Studio Gate 5) | Task 120 | NOT STARTED |

---

## 8. M4: Vertical slice approved

**Current status: NOT STARTED** (blocked by M3 exit)

### Entry criteria

| # | Criterion | Evidence | Status |
|---|---|---|---|
| E4.1 | M3 exit criteria met and GR-3 approved | Milestone M3 record | NOT STARTED |
| E4.2 | All open slice defects are either fixed and verified or recorded with Owner acceptance | Task 119 and bug tracker | NOT STARTED |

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
| No geographic research position on the roster | Blocks CP-4 and M0 exit X0.5 | Owner decision OD-07; CHRO (task 136) |
| Team size and budget unknown | All durations stay ESTIMATE; blocks M1 entry E1.4 | Owner decision OD-01 |
| Numbering conflict: `07` used for both `07_ENVIRONMENT` and the audio bible | Folder structure needs a single answer before task 077 | CEO |
| Chapter 01 to 06 screenplays not in the M0 scope | Not a blocker if OD-08 defers them | Owner decision OD-08 |
</content>
