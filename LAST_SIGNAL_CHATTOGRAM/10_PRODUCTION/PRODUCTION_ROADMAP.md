# PRODUCTION ROADMAP: LAST SIGNAL: CHATTOGRAM

**Owner:** COO (EX-03)
**Reviewer:** CEO (EX-01). Not self-approved.
**Status:** UNDER REVIEW. Not approved. Nothing in this roadmap is complete.
**Companion files:** `TASK_REGISTER.md`, `DEPENDENCY_MATRIX.md`, `MILESTONES.md`, `DEPARTMENT_RESPONSIBILITIES.md` (all in this folder).

---

## 1. Purpose and status

This roadmap sets out the path from the current documentation stage to a vertical-slice build, and then to full production. It names the phases, the entry and exit criteria for each, the gate reviews that decide whether a phase closes, and the risks the owner should know about.

It is a plan. It does not start any work. Under studio decision D-006 in the Decision Register, no game production (assets, gameplay code, recordings) begins until the Owner gives an assignment. This roadmap asks the Owner to give that assignment at the right point, and says what each assignment will cover.

**Honest status:**
- The only file in `LAST_SIGNAL_CHATTOGRAM/` before this set is `CANON_BRIEF.md`. It is binding and it is the input to every phase.
- Drafts exist for 74 documents across folders 01 to 11 and the root (`TASK_REGISTER.md` section 10). They were QA FAILED on 2026-12-06 (`11_QUALITY_ASSURANCE/FINAL_GDD_APPROVAL.md`). No document is complete. Audio, art production, animation production, and engineering have no finished deliverables.
- The Owner's finale directive (CANON_BRIEF section 5.0, decision D-008) is recorded and is part of the revision cycle (`TASK_REGISTER.md` section 11).
- The Decision Register does not yet contain DEC-003 to DEC-006 for this project. They are referenced by the canon brief but are not recorded in `GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md`.
- The Patenga coastal zone is the proposed vertical-slice area (DEC-006). It is not confirmed. No geographic data for it has been verified.
- The existing host project, Gorilla Bahini in `games/vanguard/`, is confirmed to exist in the repository. Using it for the narrative mode is an assumption (DEC-004).

## 2. Ground rules that apply to every phase

1. **Fictional story, real city.** The conflict is fictional. The city is real Chattogram. Real place names, landmarks, and roads keep their real positions and names. No street is invented, straightened, or simplified.
2. **No copyrighted material.** The inspiration novels are influences only. No existing song, soundtrack, game character, or game art is reused. The four-figure screenshot supplied by the owner is not a character or costume reference.
3. **No operational military detail.** Combat is non-graphic and cinematic. No weapon-use instructions, tactics, routes, or security detail about real sites appear in any document or build.
4. **Canon is fixed.** The permanent names, the chapter names, and the approved story facts do not change without a Decision Register entry. The missing colleague's name is spelled Ahanaf in every file. The retired previous names do not appear in any file.
5. **No assumed family relations.** Nafees Abrar and Ahanaf Abrar, and Montasir Mustafa and Taisir Mustafa, share surnames. No relation is assumed unless the owner confirms it (DEC-005).
6. **Durations are ESTIMATE.** Every duration in this file is an ESTIMATE in relative units. They are not calendar dates. Converting them into dates requires the Owner's team size and budget (OD-01). Until then, no date may be quoted.
7. **Gates are separate from canon checks.** The studio's six Quality Gates and the seven canon checks are both applied. `MILESTONES.md` section 2 maps one to the other.
8. **Specifications before assets.** Phase 1 produces specifications and sign-offs only. Phase 2 is the first phase that produces assets, recordings, or code, and it starts only after the Owner authorises it.

## 3. How durations are stated

The relative durations below are given in "relative weeks" of a reference team. The reference team is not defined yet. Its size, skills, and budget are the Owner's to set. The COO will convert the ranges into a staffing and budget plan once the Owner has answered OD-01 (tasks 134 and 135).

Three points determine whether an estimate is usable:
- Team size per department. The roadmap assumes that each department has at least one worker on each of its tasks, and that no worker holds more than one assignment at a time.
- Budget for external services: voice recording (OD-09), the external cultural reviewer (OD-12), and any paid licence (OD-13).
- The time it takes the Owner to answer the open decisions. Several phases stop until those answers are recorded.

## 4. Phase 0: Documentation and planning foundation

**Milestone:** M0, documentation complete and QA-approved.
**Current status:** QA FAILED. M0 is not achieved (2026-12-06). The phase is back in IN PROGRESS for the revision cycle.
**Duration:** ESTIMATE 6 to 8 relative weeks, for the documentation work with the reference team. The revision cycle (tasks 205 to 222) is not yet estimated, because the team size is still OD-01.

**Purpose.** Produce every document the vertical slice depends on: the master plot, chapter outlines, the five character bibles, the branching system (at least three decisions, three endings, and the persistent variables), the Prologue and Chapter 07 screenplays, and a validated Patenga zone baseline with its geographic labels. Each document is QA-tested before it is approved.

**Entry criteria:**
- The canon brief is in place (met).
- The studio process documents are in place (met).
- Decisions DEC-003 to DEC-006 are recorded as Open in the Decision Register (task 001, not met).
- The folder skeleton exists (task 002, not met).
- The Owner has answered OD-07, or has accepted the interim geographic research owner in task 027.

**Exit criteria:**
- Master plot, chapter outlines, and narrative continuity pass are complete (tasks 003, 006, 007).
- All five character bibles are complete (tasks 008 to 013).
- The branching system is complete and each of its endings is reachable (tasks 018 to 021, 036).
- The Prologue and Chapter 07 screenplays are complete (tasks 022 to 025).
- The Patenga zone is registered, labelled, screened for sensitive sites, and independently verified (tasks 027 to 032).
- The documentation QA report gives a verdict for each document (task 105, Studio Gate 5).
- The CEO approves the integrated documentation set (task 126, Studio Gate 6).

**Revision cycle after QA FAILED (2026-12-06).** The revision is set out in `TASK_REGISTER.md` section 11 (tasks 205 to 222, and 232 for the revision 3 consistency pass) and sequenced in `DEPENDENCY_MATRIX.md` (CP-5). It covers: one ending-selection rule that conforms to ENDINGS.md (206); the finale screenplay, dialogue, cinematics, and character bibles to CANON 5.0 and D-008 (207, 208, 210, 214); Ahanaf continuity (209, OD-15); M7 and unread flags (212, 213); the Gate 3 relabel and re-review (217, 218); the cultural re-review, which is blocked by OD-12 (219); and the QA re-review (220). The revision adds no production work, no recording, and no spend. Durations for the revision are not estimated.

**Gate review GR-0.** The CEO reviews the full set against the canon brief. The review checks canon checks 1 to 3 and 6 to 7 directly, using the QA report, and records the result in the approval matrix. A document that fails a canon check returns to its owner. It does not pass with a note.

**Risks in this phase:**
- A branching system with cosmetic decisions. The consequence test (task 021) is designed to catch this.
- The Patenga zone is UNVERIFIED at the start, because no verified geographic data has been recorded yet. If verification returns less than VERIFIED for the zone, the contingency in `DEPENDENCY_MATRIX.md` section 3 applies.
- Canon drift between the chapter outlines and the screenplays. The narrative consistency test (task 035) is run before 105.

## 5. Phase 1: Vertical-slice design freeze

**Milestone:** M1, vertical-slice design freeze (specifications only).
**Current status:** NOT STARTED.
**Duration:** ESTIMATE 10 to 14 relative weeks, largely parallel across departments.

**Purpose.** Fix the scope of the slice, and produce every specification that the production phase will be built from. The slice is the Prologue plus the Patenga coastal zone, which hosts the Chapter 07 ending. Specifications include the art bible, palette, environment and prop specs, graphics budgets, animation pipeline, audio bible, gameplay mechanics, combat design (non-graphic), engineering design and runtime specs, and QA test plans. No asset, recording, animation set, or code is produced in this phase.

**Entry criteria:**
- M0 exit is met and GR-0 has approved it.
- The slice area is decided (OD-05, DEC-006) and the slice scope is decided (OD-08).
- Team size and budget are recorded (OD-01, tasks 134 and 135).
- The geographic research owner is confirmed (OD-07).

**Exit criteria:**
- Slice scope, mechanics, acceptance criteria, and combat design are complete (tasks 055 to 061).
- Art, graphics, animation, and audio specifications are complete and signed off by the Art Director (task 097 and the specification tasks in the register).
- The engine and target platforms are decided. The CTO approves the technical design (tasks 047, 048, 096).
- QA test plans are complete, and the canon-compliance check on all M1 documents is passed (tasks 099 to 102, 104, 106).
- The CPO approves the department deliverables (task 098).
- The Owner authorises asset and code production (D-006). This is a separate authorisation, not implied by the freeze, and it is the gate into Phase 2.

**Gate review GR-1.** The CEO reviews the executive approvals, the QA report, and the Owner's authorisation. The Decision Register entry for the freeze (task 137) lists every specification that is frozen. Any later change to a frozen item requires an approved specification change under `GAME_STUDIO/MANAGEMENT/APPROVAL_MATRIX.md`.

**Risks in this phase:**
- Scope growth. Combat, chapter coverage, and extra locations are the most likely sources. OD-08 is the control.
- Specifications that cannot be built on the chosen engine. The CTO approval is the control.
- Art and graphics specs that conflict over the same folder (`07_ENVIRONMENT`). Department responsibilities in `DEPARTMENT_RESPONSIBILITIES.md` assign each file to one author.

## 6. Phase 2: Vertical-slice playable prototype (M2)

**Milestone:** M2, vertical-slice playable, prototype stage.
**Current status:** NOT STARTED.
**Duration:** ESTIMATE 14 to 20 relative weeks. This is the largest phase because it contains all asset production, recording, and prototype code.

**Purpose.** Build the slice from the Phase 1 specifications. The work runs in three strands that join at task 121:
- **Narrative mode systems and the Prologue.** The Prologue, THE FIRST DAY, is the first playable piece. It introduces the team, Chattogram, and the first sign that something extraordinary is happening. It exercises the first-person controls, the interaction and communication-device mechanics, the choice UI, the persistence system, and the first voice recordings. Its completion is an internal checkpoint (tasks 115, 116, 119), not a gate.
- **The Patenga coastal zone.** The zone is built from verified geography and the Phase 1 specifications: environment models and LODs, physics and collision, civilian and NPC behaviour, and ambience.
- **Cinematics and audio.** Shot-based animation sets, the Chapter 07 final sequence, music, sound effects, foley, and the recordings for the Prologue and Chapter 07 voice lines.

The strands join at task 121, which plays the slice from start to finish. That is the M2 exit.

**Entry criteria:**
- M1 exit is met and GR-1 has approved it.
- The Owner has authorised asset and code production (D-006).
- The host project decision is recorded (OD-03, task 094).
- The voice spend is approved (OD-09).
- The Prologue screenplay and dialogue are approved (tasks 023, 024).

**Exit criteria:**
- The Patenga zone is traversable from verified geography (tasks 051, 108).
- Menus, choice UI, persistence, and the branch runtime run in the build (tasks 109, 112, 113).
- Physics and civilian AI prototypes run in the Patenga zone (tasks 110, 111).
- Animation, transition, environment motion, and VFX assets are produced to specification (tasks 066, 068 to 071, 073, 075).
- Audio is produced to specification and mixed (tasks 079 to 086).
- The titled asset is produced under the owner's chosen title (task 046).
- The integrated slice plays from start to finish (task 121).
- The Prologue checkpoint is reached: the Prologue is playable, its gameplay and UI tests are reported, and its defects are verified (tasks 115, 116, 119).

**Gate review GR-2.** The Owner reviews the integrated slice, with the CEO's recommendation, before the QA validation phase begins. A slice that is fun but does not meet the criteria in task 057 does not pass.

**Risks in this phase:**
- Tying the narrative mode to the existing deathmatch code in the host project. If OD-03 selects the host project, any change to `games/vanguard/` needs an approved task and the owning department.
- The Prologue's emotional tone depends on voice performance. Recording before the screenplay is approved is not allowed.
- The phase is long and asset-heavy. Its duration is the least certain estimate in the roadmap and depends on OD-01.
- The Patenga build depends on the verification of task 032. If the zone is not VERIFIED, the contingency applies and the build covers only the verified subset.

## 7. Phase 3: Slice QA validation (M3)

**Milestone:** M3, slice QA validation.
**Current status:** NOT STARTED.
**Duration:** ESTIMATE 3 to 5 relative weeks.

**Purpose.** Test the integrated slice independently of the producing departments. QA runs the functional, performance, and regression checks against the acceptance criteria, and reports the verdict per gate. No production work is done in this phase, except fixes made by the owning departments in response to defects.

**Entry criteria:**
- M2 exit is met and GR-2 has approved it.
- The Patenga validation report is independently verified (tasks 031, 032, completed in M0).
- The Patenga physics and collision specification is approved (task 090).

**Exit criteria:**
- The regression baseline is recorded, the Prologue still passes, and the suite-change rule is in force (tasks 114, 103).
- Patenga functional tests run against the criteria in task 057 (task 117).
- Patenga performance is measured against the budgets in task 049 (task 118).
- The integrated vertical-slice QA report gives a verdict per gate (task 120, Studio Gate 5).

**Gate review GR-3.** The QA Director gives the verdict. The CEO reviews it. A failed gate returns the work to its owner through the revision path in the studio workflow. It does not close on a verbal note.

**Risks in this phase:**
- Geographic accuracy. If the Patenga zone has any area the player can reach that is labelled below VERIFIED, the slice must show that area as a labelled gap or exclude it. It must not show it as fact.
- Performance on the target platforms (OD-10). Budgets are set in task 049 and measured in tasks 101 and 118.
- Integration failures between cinematics and gameplay. Task 121 is the place to find them, and this phase verifies the fixes.

## 8. Phase 4: Vertical-slice approval (M4)

**Milestone:** M4, vertical slice approved.
**Current status:** NOT STARTED.
**Duration:** ESTIMATE 2 to 3 relative weeks.

**Purpose.** Package the slice as a release candidate, have the CEO approve it as the integrated deliverable, and present it to the Owner with an honest report.

**Entry criteria:**
- M3 exit is met and GR-3 has approved it.
- All open slice defects are either fixed and verified, or recorded with the Owner's acceptance.

**Exit criteria:**
- A reproducible release candidate exists. It is not deployed (task 122).
- The CEO records integrated approval (task 123, Studio Gate 6).
- The Owner receives the report and plays the slice (task 124).
- The publication decision is recorded (task 138, OD-11).

**Gate review GR-4.** The Owner decides whether the slice meets the vision. The Owner's decision is recorded in the Decision Register, and the Owner decides whether to proceed to full production.

## 9. Phase 5: Full production (M5)

**Milestone:** M5, full production authorised.
**Current status:** NOT STARTED.
**Duration:** not estimated in this roadmap. It depends on the slice results and on the team size.

**Purpose.** Produce Chapters 01 to 06 in playable form, full coverage of the city, and the remaining screenplays, lore, and quests. The register for this phase does not exist yet. It will be written at M4, using the slice results as evidence.

**Entry criteria:**
- M4 exit is met and GR-4 has approved it.
- A full-production register is written and approved (successor to `TASK_REGISTER.md`).
- The staffing and budget plans are approved by the Owner (tasks 134 and 135).

**Exit criteria:**
- The Owner gives the full-production assignment in writing.
- The roadmap is revised and approved for this phase.

**Known scope items for this phase** (listed for planning, not registered as tasks):
- Chapter 01 to 06 screenplays and the playable chapters. Deferral is proposed under OD-08.
- Full-city geographic coverage. The metro coverage matrix (task 033) is the first step.
- Quest and mission text for Chapters 01 to 07.
- Further character production beyond the five permanent characters, if the Owner approves it.

## 10. Gate reviews summary

| Gate | Milestone | Decision maker | Passes when |
|---|---|---|---|
| GR-0 | M0 | CEO | Documents approved; QA verdict per document; canon checks 1 to 3 and 6 to 7 passed |
| GR-1 | M1 | CEO, after executive approvals | Department approvals and CTO approval recorded; QA canon check passed; Owner authorises asset and code production |
| GR-2 | M2 | Owner, on CEO recommendation | Integrated slice plays start to finish (121); Prologue checkpoint met; production records complete |
| GR-3 | M3 | QA Director verdict; CEO | Integrated QA report passes each gate |
| GR-4 | M4 | Owner | Slice meets the vision; publication decision recorded |
| GR-5 | M5 | Owner | Full-production register and budget approved |

## 11. Risk register

| Risk | Likelihood (ESTIMATE) | Impact | Control | Owner |
|---|---|---|---|---|
| Patenga geography cannot be verified | Medium | High (blocks the slice) | Contingency in the dependency matrix; OD-05 may change | Geographic research; Owner |
| Scope grows beyond Prologue plus Patenga | High | High | OD-08; scope fixed in task 055 | COO; CPO |
| Canon drift between documents | Medium | High (story is the product) | Narrative consistency test (035); canon check at M1 (106) | Narrative Director; QA |
| Cosmetic branching | Medium | High | Consequence test (021) and coverage test (036) | Creative Director; QA |
| Sensitive or operational detail enters combat or maps | Low to medium | Severe | Combat design rules (059); sensitive-site screen (030) | CPO; Creative Director |
| Cultural inaccuracy in Bangladeshi content | Medium | High | External review (037, OD-12) | Narrative Director |
| Team size or budget too small for the schedule | Unknown until OD-01 | High | Staffing plan (134); phase ranges re-estimated | COO |
| Real names or places attached to fictional acts | Low | Severe | Canon checks 2 and 6; checklist (034) | QA |
| Shared folder edited by two departments | Medium | Medium | Single author per file (see `DEPARTMENT_RESPONSIBILITIES.md`) | COO |

## 12. Owner decisions this roadmap needs

These are listed in full in `TASK_REGISTER.md` section 3. The most important are:

1. **OD-01: team size and budget.** Without this, no duration can be converted into a date, and the staffing and budget plans (134, 135) cannot be finished.
2. **OD-05: slice area.** The Patenga coastal zone is the proposal. Changing it moves the whole critical path.
3. **OD-03: host project.** This decides where the prototype code lives and whether `games/vanguard/` is touched.
4. **OD-07: geographic research owner.** Without a confirmed owner, the geographic chain cannot start.
5. **OD-08: slice scope.** Combat intensity, Chapter 07 playable or design-only, and deferral of Chapters 01 to 06.
6. **OD-02, OD-04, OD-06, OD-09 to OD-13.** Each is listed in the register.
7. **OD-14 and OD-15 (finale revision).** OD-14: the epilogue day for the Patenga final scene (Day 18 with an epilogue, or Day 27 only). OD-15: Ahanaf's single injury, place, and clip source. CANON 5.0 already settles the surge, the death, and Ahanaf's presence in all endings, so these are not reopened.
8. **Budget.** `BUDGETS.md` holds every amount as MISSING. The owner inputs it needs are listed in that file.
9. **Open CHRO decision (CHRO-GEO-01).** Geographic research owner: create a roster position (task 136) or name an existing owner. Decision owner EX-04 (CHRO), approval EX-01, with the Owner's answer on OD-07. See `MILESTONES.md` section 10.

## 13. How this roadmap changes

- Changes to phase entry or exit criteria are proposed by the COO, reviewed by the CEO, and recorded in the Decision Register.
- Changes to canon are made under canon section 0 and the Decision Register, and they are not made in this file.
- Each phase close is reported to the Owner in the owner report format from `GAME_STUDIO/MANAGEMENT/WORKFLOW.md`.
- Statuses in this file are updated only on evidence. No phase is reported as complete until its gate review has passed.
</content>
