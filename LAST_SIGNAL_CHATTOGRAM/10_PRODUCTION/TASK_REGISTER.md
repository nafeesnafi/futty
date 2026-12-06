# TASK REGISTER: LAST SIGNAL: CHATTOGRAM

**Owner of this file:** COO (EX-03)
**Status of this file:** UNDER REVIEW. Prepared by the COO and submitted to the CEO. Not approved.
**Scope:** every production and planning task needed to take the documentation to a vertical slice (Prologue plus the Patenga coastal zone), with the milestone gates that connect them. Full production (Chapters 01 to 06 in playable form, full city coverage) is registered at the M4 gate, not here. See `PRODUCTION_ROADMAP.md`.
**Related files:** `DEPENDENCY_MATRIX.md`, `MILESTONES.md`, `DEPARTMENT_RESPONSIBILITIES.md` (all in this folder).

---

## 1. Rules used in this register

1. **Task IDs** use the form `LST-TSK-###`, numbered 001 to 232 and never reused. 001 to 138 are the planning set (sections 4 to 9). 139 to 204 and 223 to 231 are records for existing documents (section 10; 223 to 231 were added after later re-checks of the folder). 205 to 222 and 232 are the revision cycle after QA FAILED (section 11; 232 was added in revision 3). In the tables and in the dependency column, the three-digit number is used alone (for example `008-012` means `LST-TSK-008` to `LST-TSK-012`).
2. **Statuses** are the studio statuses from `GAME_STUDIO/MANAGEMENT/TASK_MANAGEMENT.md`: NOT STARTED, ASSIGNED, IN PROGRESS, UNDER REVIEW, QA FAILED, REVISION REQUIRED, QA PASSED, APPROVED, COMPLETED. The five planning documents (128 to 132) are UNDER REVIEW. The 75 document records (139 to 204 and 223 to 231) carry the real status of each document: 56 are QA FAILED, 18 are UNDER REVIEW, and CANON_BRIEF.md is OWNER INPUT. Of the 18 revision tasks (205 to 222), 4 are IN PROGRESS (206, 207, 212, 214), because revision drafts already exist in the Narrative, Creative, CPO, and Animation folders (records 227 to 230) that are not yet QA-tested or director-approved. The other 14 are NOT STARTED, and all other planned tasks are NOT STARTED. No task is COMPLETED. Where a planned task has a draft in section 10, it stays NOT STARTED until its revision and QA pass are recorded, because a draft is not task completion.
3. **Owner positions** are taken from `GAME_STUDIO/AUTOMATION/roster.py`. Worker IDs have the form `WRK-<DEPT>-<NN>`, director IDs `DIR-<NN>`, executive IDs `EX-<NN>`. These are proposed owners. Each director confirms the assignment at workflow Step 4, and each task has one assignee only.
4. **Geographic research has no roster position.** Tasks 027 to 032 and 033 use `WRK-CRE-05` (Research Specialist) as an interim owner. This is an owner decision (OD-07), because the roster has no geographic position and roster changes go through the CHRO and the CEO.
5. **Owner decisions.** Each task that needs an owner decision carries an `OD-` code (section 3). An OD-tagged task may be prepared before the decision, but its completion or approval waits for the answer. The exceptions are tasks whose purpose is to raise or record the question: 001, 136 and 138.
6. **Phase boundaries for production.** Asset production (models, animation clips and sets, recordings, music, sound effects, UI motion, prototype code) belongs to Phase 2 (M2). It starts only after M1 exit and an explicit Owner authorisation of asset and code production (studio decision D-006). Phase 1 contains specifications, plans, budgets, and sign-offs only. Every Phase 1 task depends only on tasks in Phase 0 or Phase 1.
7. **Gate references.** "Studio Gate" means the six gates in `GAME_STUDIO/MANAGEMENT/QUALITY_GATES.md`. "Canon check" means the seven checks in `LAST_SIGNAL_CHATTOGRAM/CANON_BRIEF.md` section 8. They are not merged in this register.

---

## 2. Summary

| Phase (milestone) | Task IDs | Count |
|---|---|---|
| Phase 0: Documentation and planning foundation (M0) | 001-013, 018-032, 034-036, 105, 125-138 | 46 |
| Phase 1: Vertical-slice design freeze (specifications only) (M1) | 014-017, 037-045, 047-050, 052-065, 067, 072, 074, 076-078, 087-098, 099-102, 104, 106 | 55 |
| Phase 2: Vertical-slice playable prototype, asset and code production (M2) | 046, 051, 066, 068-071, 073, 075, 079-086, 107-113, 115, 116, 119, 121 | 28 |
| Phase 3: Slice QA validation (M3) | 103, 114, 117, 118, 120 | 5 |
| Phase 4: Vertical-slice approval (M4) | 122, 123, 124 | 3 |
| Phase 5: Full production (M5), placeholder | 033 | 1 |
| Document records for existing documents (section 10; records, not planned tasks) | 139-204, 223-231 | 75 |
| Revision cycle after QA FAILED (section 11) | 205-222, 232 | 19 |
| **Total** | | **232** |

Status count (all 232 IDs): 147 NOT STARTED (133 original plus 14 revision), 4 IN PROGRESS (revision tasks 206, 207, 212, 214), 24 UNDER REVIEW (5 planning, 18 document records, and revision task 232), 56 QA FAILED (document records), 1 OWNER INPUT (CANON_BRIEF.md, which has no studio status), 0 COMPLETED.

---

## 3. Owner decisions (OD)

| Code | Decision needed | Source | Blocks |
|---|---|---|---|
| OD-01 | Team size and budget for the reference plan. Every duration in the roadmap is an ESTIMATE until this is given. | COO request | 134, 135 |
| OD-02 | Official title (DEC-003). The alternate title candidate stays open until the owner chooses. | Canon brief section 1 | 001, 046 |
| OD-03 | Host project for the narrative mode (DEC-004). Existing Gorilla Bahini project or a separate game. | Canon brief section 1 | 094, 107 |
| OD-04 | Shared surnames (DEC-005). Default is no family relation between the two Abrars or the two Mustafas. | Canon brief section 3 | 008-012 |
| OD-05 | Vertical-slice area (DEC-006). Default proposal: Patenga coastal zone. | Canon brief section 6 | 055, and everything downstream |
| OD-06 | Prologue location. The canon does not place the Prologue. | COO gap analysis | 040 |
| OD-07 | Staffing of geographic research. Add a roster position, or accept the interim owner. | COO gap analysis | 027, 136 |
| OD-08 | Slice scope: combat intensity level, whether Chapter 07 is playable in the slice or design-only, and whether the Chapter 01 to 06 screenplays are deferred to full production. | COO proposal | 055, 059 |
| OD-09 | Spending on voice recording (Prologue and Chapter 07 sequence). | Approval matrix (spending = Owner) | 083, 086, 135 |
| OD-10 | Target platforms and devices for the slice. | COO gap analysis | 048, 102 |
| OD-11 | Publication of `GAME_STUDIO/` and any slice build (D-007). | Decision Register D-007 | 138 |
| OD-12 | External cultural-authenticity reviewer, and their cost. | Canon brief section 8, check 6 | 037, 135 |
| OD-13 | Paid engine or technology licences, if any. | COO gap analysis | 047, 135 |
| OD-14 | Epilogue day for the Patenga final scene after the surge: Day 18 with an epilogue, or Day 27 only (P-13, NC-14). CANON 5.0 settles the surge, the death, and Ahanaf's presence in all endings; it does not settle the epilogue day. | FINAL_GDD_APPROVAL section 5 | 205, 214 |
| OD-15 | Ahanaf's single injury, single place, and single clip source (P-21, P-22; NC-21, NC-22). The current files disagree. | PROJECT_STATUS section 2 | 209, 210 |

---

## 4. Phase 0: Documentation and planning foundation (M0)

| ID | Title | Dept | Owner | Depends on | Status | Owner decision | Acceptance criteria |
|---|---|---|---|---|---|---|---|
| LST-TSK-001 | Record DEC-003 to DEC-006 in the Decision Register as Open, with options | Executive | EX-01 | none | NOT STARTED | OD-02 to OD-05 (recorded, not answered here) | Four entries exist, each with options and status Open. Canon references to DEC-003 to DEC-006 resolve. |
| LST-TSK-002 | Create the folder skeleton 01 to 11 and the root files MASTER_GDD.md, PROJECT_STATUS.md, README.md (headers only) | Executive | EX-01 | 001 | NOT STARTED | — | Folder names match canon sections 7 and 9. Skeleton contains no story content. |
| LST-TSK-003 | Master plot, Prologue to Chapter 07, using the canon chapter names | Narrative | WRK-NAR-01 | 002 | NOT STARTED | — | Every beat in canon sections 2 and 4 is present. No beat contradicts canon. No real organisation or real person is attached to a fictional act. The final question appears verbatim as in canon section 4. |
| LST-TSK-004 | Lore: fictional units, institutions, factions, in-universe documents | Narrative | WRK-NAR-04 | 003 | NOT STARTED | — | All institutions are fictional. Each entry cites a master-plot section. No real government is named as a party to the fictional crisis. |
| LST-TSK-005 | Setting rules and region document for Chattogram | Narrative | WRK-NAR-05 | 003, 027 | NOT STARTED | — | Real place names match the source register (027). No invented street names or neighbourhoods. No street straightened or simplified. |
| LST-TSK-006 | Chapter outlines: Prologue and Chapters 01 to 07 | Narrative | WRK-NAR-01 | 003, 008-012 | NOT STARTED | — | All seven canon chapter names are exact. Each outline lists characters, purpose, and the decision points it touches. No outline moves a canon event. |
| LST-TSK-007 | Narrative editing and continuity pass on 003 and 006 | Narrative | WRK-NAR-07 | 006 | NOT STARTED | — | Change log records every edit. No approved plot fact is changed without Narrative Director approval. |
| LST-TSK-008 | Character bible: Montasir Mustafa | Character | WRK-CHR-03 | 003 | NOT STARTED | OD-04 | Canon traits and arc, first-person voice. States "no assumed relation to Taisir Mustafa" as the default pending OD-04. |
| LST-TSK-009 | Character bible: Nafees Abrar | Character | WRK-CHR-03 | 003 | NOT STARTED | OD-04 | Humour used for morale, loyalty, bravery. Bible rules state that his death is never shown graphically. States "no assumed relation to Ahanaf Abrar" pending OD-04. |
| LST-TSK-010 | Character bible: Dr Heba | Character | WRK-CHR-03 | 003 | NOT STARTED | — | At least two independent objectives, including one that can conflict with Montasir. Not written as a decorative romantic role. |
| LST-TSK-011 | Character bible: Ahanaf Abrar | Character | WRK-CHR-03 | 003 | NOT STARTED | OD-04 | Spelled "Ahanaf" everywhere. Quiet, reserved, observant traits. States no assumed relation to Nafees Abrar pending OD-04. |
| LST-TSK-012 | Character bible: Taisir Mustafa | Character | WRK-CHR-03 | 003 | NOT STARTED | OD-04 | Recorded as a woman, per canon. Traits from canon. No assumed relation to Montasir Mustafa. No previous name appears in the bible. |
| LST-TSK-013 | Backstories for the five permanent characters | Character | WRK-CHR-04 | 008-012 | NOT STARTED | — | Consistent with the master plot. No backstory adds a plot event. |
| LST-TSK-018 | Major decision map: at least three decisions | Creative | WRK-CRE-04 | 006 | NOT STARTED | — | Each decision has all eight fields from canon section 5: situation, options, immediate consequence, long-term consequence, affected characters, variable changes, mission changes, ending influence. At least three change the outcome. |
| LST-TSK-019 | Persistent variable specification | Creative | WRK-CRE-03 | 018 | NOT STARTED | — | Covers TRUST, ACCOUNTABILITY, TEAM_BOND, CIVILIAN_TRUST, TRUTH_DISCLOSED, CHARACTER_RELATIONSHIPS. Each has a range, update triggers, and a named consumer (ending, mission, or dialogue). |
| LST-TSK-020 | Ending model: Endings A (THE TRUTH), B (THE BROTHERHOOD), C (THE SILENCE) | Creative | WRK-CRE-04 | 019 | NOT STARTED | — | Each ending has conditions built only from 019 variables. The final ending reflects the whole-game state. Each ending is reachable. |
| LST-TSK-021 | Consequence test: each decision changes the outcome | Creative | WRK-CRE-06 | 020 | NOT STARTED | — | Report lists, for each decision, the outcome that differs. Any cosmetic-only decision is returned to its owner. |
| LST-TSK-022 | Screenplay format and style guide | Narrative | WRK-NAR-02 | 006 | NOT STARTED | — | Defines scene headers, notation for first-person narration, and cutscene notation. |
| LST-TSK-023 | Prologue screenplay: THE FIRST DAY | Narrative | WRK-NAR-02 | 019, 022, 008-012 | NOT STARTED | — | Introduces Montasir, Nafees, Ahanaf, Taisir and civilian life in Chattogram. Ends on the first sign that something extraordinary is happening. Carries the branching hooks from 018. |
| LST-TSK-024 | Prologue dialogue lines | Narrative | WRK-NAR-03 | 023 | NOT STARTED | — | Every line matches its character's bible voice. No plot fact is changed. |
| LST-TSK-025 | Chapter 07 screenplay: THE LAST SIGNAL (Patenga Sea Beach) | Narrative | WRK-NAR-02 | 006, 020, 023 | NOT STARTED | — | Covers reconciliation where appropriate, consequences of Montasir's decisions, the Nafees recording, and Montasir's reflection on courage. Uses the endings in 020. |
| LST-TSK-026 | Patenga dialogue and ambient barks | Narrative | WRK-NAR-03 | 025, 031 | NOT STARTED | — | Barks refer only to features validated in 031. No real sensitive site is named as an objective. |
| LST-TSK-027 | Geographic source inventory and licence register for Chattogram | Geographic (interim) | WRK-CRE-05 | 001 | NOT STARTED | OD-07 | Each source is listed with licence and permitted use. No Google tiles, no scraping, no tracing of Google content. ODbL attribution recorded. |
| LST-TSK-028 | Patenga coastal zone data extraction from licensed sources | Geographic (interim) | WRK-CRE-05 | 027 | NOT STARTED | — | Each extracted record names source, retrieval date, and licence. No geometry traced from a map screenshot. |
| LST-TSK-029 | Coverage labels per area | Geographic (interim) | WRK-CRE-05 | 028 | NOT STARTED | — | Every area is labelled VERIFIED, PARTIALLY VERIFIED, UNVERIFIED, MISSING, or OUTDATED, with evidence. No area is VERIFIED on the strength of appearing on a map. |
| LST-TSK-030 | Sensitive-site screening | Geographic (interim) | WRK-CRE-05 | 029 | NOT STARTED | — | Sensitive sites are marked ambient-only. None is usable as an objective, an attack route, or security detail. |
| LST-TSK-031 | Patenga validation report (zone baseline) | Geographic (interim) | WRK-CRE-05 | 029, 030 | NOT STARTED | — | Covers zone boundary, approach roads, coastline, residential and commercial areas, each with a label. Open gaps are listed. |
| LST-TSK-032 | Independent geographic verification of 031 | QA | WRK-QA-01 | 031 | NOT STARTED | — | QA verdict per claim. QA writes only to `11_QUALITY_ASSURANCE/`. The producing team does not run this task. |
| LST-TSK-034 | Documentation test plan and canon-compliance checklist | QA | WRK-QA-01 | 001 | NOT STARTED | — | Each checklist item traces to a canon section: names, fictional units, copyright, operational detail, geography labels, gate mapping. Approved by QA Director. |
| LST-TSK-035 | Narrative consistency test for 006 and 007 against canon sections 2 and 4 | QA | WRK-QA-01 | 006, 007 | NOT STARTED | — | Table lists each canon beat with pass or fail and the document section that satisfies it. |
| LST-TSK-036 | Branch coverage test for 021 | QA | WRK-QA-02 | 021 | NOT STARTED | — | Every decision and every ending is reachable. Test log per path. |
| LST-TSK-105 | M0 documentation QA report (Studio Gate 5) | QA | WRK-QA-01 | 007, 021, 032, 034, 035, 036, 220 | NOT STARTED | — | Verdict for each M0 document and each canon check. Reports to QA Director. Re-issued after the QA FAILED verdict of 2026-12-06 (FINAL_GDD_APPROVAL.md). Not complete until 220 passes. |
| LST-TSK-125 | Update MASTER_GDD.md and PROJECT_STATUS.md to the M0 state | Executive | EX-01 | 105 | NOT STARTED | — | Status lines use only studio statuses. No item is shown COMPLETED without Studio Gate 6. |
| LST-TSK-126 | M0 integrated documentation approval | Executive | EX-01 | 105, 125 | NOT STARTED | — | Approval recorded in `GAME_STUDIO/MANAGEMENT/APPROVAL_MATRIX.md` with date and approver ID. |
| LST-TSK-127 | Owner report: M0 result | Executive | EX-01 | 126 | NOT STARTED | — | Uses the owner report format in `GAME_STUDIO/MANAGEMENT/WORKFLOW.md`. Lists outstanding issues honestly. |
| LST-TSK-128 | PRODUCTION_ROADMAP.md | COO | EX-03 | none (reviewed as one package with 129 to 132) | UNDER REVIEW | — | File exists, 2,000+ words, every phase has entry, exit, and gate review, all durations marked ESTIMATE. Not self-approved. |
| LST-TSK-129 | DEPARTMENT_RESPONSIBILITIES.md | COO | EX-03 | none (reviewed as one package with 128, 130 to 132) | UNDER REVIEW | — | Every department has owned folders, prohibited changes, and sign-off authority. |
| LST-TSK-130 | TASK_REGISTER.md (this file) | COO | EX-03 | none (reviewed as one package with 128, 129, 131, 132) | UNDER REVIEW | — | 60+ tasks, studio statuses only, roster IDs only, OD codes on every owner decision. |
| LST-TSK-131 | DEPENDENCY_MATRIX.md | COO | EX-03 | none (reviewed as one package with 128 to 130, 132) | UNDER REVIEW | — | Covers every task in 130. Critical-path chains listed and checked against the matrix. |
| LST-TSK-132 | MILESTONES.md | COO | EX-03 | none (reviewed as one package with 128 to 131) | UNDER REVIEW | — | M0 to M5 with entry and exit criteria, each with a current status. |
| LST-TSK-133 | Enter the LST tasks and dependencies on the studio task board and in PROJECT_MANAGEMENT/DEPENDENCIES.md | COO | EX-03 | 132 | NOT STARTED | — | Every task ID appears. Dependency records match 131. |
| LST-TSK-134 | Staffing plan by phase (ESTIMATE basis) | COO | EX-03 | 133 | NOT STARTED | OD-01 | Staffing per department per phase, mapped to roster IDs. No hire or external role assumed without approval. |
| LST-TSK-135 | Budget plan and spending register | COO | EX-03 | 134 | NOT STARTED | OD-01, OD-09, OD-12, OD-13 | Every external spend listed. No spend starts without Owner approval. |
| LST-TSK-136 | Proposal for a geographic research roster position | HR | EX-04 | 001 | NOT STARTED | OD-07 | Draft job description. CEO approves the roster change. `roster.py`, generated files and validation are updated together. |
| LST-TSK-137 | Decision Register entries for vertical-slice scope and staffing outcomes | Executive | EX-01 | 001 | NOT STARTED | — | Each outcome has an ID, date, and approver. |
| LST-TSK-138 | Publication decision for GAME_STUDIO (D-007) | Executive | EX-01 | none | NOT STARTED | OD-11 | Owner decision recorded. No deployment change before it is recorded. |

---

## 5. Phase 1: Vertical-slice design freeze, specifications only (M1)

| ID | Title | Dept | Owner | Depends on | Status | Owner decision | Acceptance criteria |
|---|---|---|---|---|---|---|---|
| LST-TSK-014 | Behaviour profiles for slice characters | Character | WRK-CHR-05 | 008-012, 055 | NOT STARTED | — | Each slice character has a profile traceable to its bible. No AI code written. |
| LST-TSK-015 | Character concept sheets for the five characters | Character | WRK-CHR-01 | 008-012 | NOT STARTED | — | Labelled as concept. Original designs. No reference to commercial game characters or to the four-figure screenshot in canon section 11. |
| LST-TSK-016 | Model identity sheets and approved variants | Character | WRK-CHR-02 | 015 | NOT STARTED | — | Identity signed off by Character Director. No identity change without approval. |
| LST-TSK-017 | Rig specifications for the five characters | Character | WRK-CHR-06 | 016, 067 | NOT STARTED | — | Rig fits the animation pipeline spec (067). No change to appearance. |
| LST-TSK-037 | Cultural authenticity review arrangement for Prologue and Patenga text | QA | WRK-QA-01 | 023 | NOT STARTED | OD-12 | Reviewer named, scope written. Owner approves any spend before the reviewer is engaged. |
| LST-TSK-038 | Art bible for narrative mode | Art | WRK-ART-01 | 003, 015 | NOT STARTED | — | Style and reference rules. The four-figure screenshot is not used as a reference. Approved by Art Director. |
| LST-TSK-039 | Palette and colour-usage rules | Art | WRK-ART-06 | 038 | NOT STARTED | — | Rules are checkable. Approved by Art Director. |
| LST-TSK-040 | Prologue location and environment concept | Art | WRK-ART-02 | 038, 055 | NOT STARTED | OD-06 | Location chosen by the owner. Concept labelled. No invented street names. |
| LST-TSK-041 | Patenga concept art | Art | WRK-ART-01 | 031, 038 | NOT STARTED | — | Concept derived only from 031 labels. Labelled as concept. |
| LST-TSK-042 | Patenga environment art specification | Art | WRK-ART-02 | 041, 032 | NOT STARTED | — | Uses verified geography only. Unverified areas are flagged, not drawn as fact. |
| LST-TSK-043 | Background and skyline art specification | Art | WRK-ART-03 | 042, 032 | NOT STARTED | — | Skyline and river features derived from licensed data only. |
| LST-TSK-044 | Prop style sheets for the slice | Art | WRK-ART-04 | 042 | NOT STARTED | — | Style sheets within the palette. No gameplay-relevant prop behaviour. |
| LST-TSK-045 | Surface art direction for slice textures | Art | WRK-ART-05 | 039 | NOT STARTED | — | Direction sheet approved by Art Director. |
| LST-TSK-047 | Engine and technology selection for the slice | Engineering | EX-02 | 055 | NOT STARTED | OD-13 | Decision recorded with rationale, alternatives, licence cost. CTO approves. Owner approves any paid licence. |
| LST-TSK-048 | Target platforms and devices for the slice | Engineering | EX-02 | 055 | NOT STARTED | OD-10 | Written list. Owner approves. Feeds 049 and 102. |
| LST-TSK-049 | Technical budgets for the slice (draw calls, texel density, frame time) | Graphics | WRK-GFX-06 | 047, 048 | NOT STARTED | — | Numeric budgets. CTO approves. Measured in 101 and 118. |
| LST-TSK-050 | Texture pipeline specification | Graphics | WRK-GFX-05 | 049 | NOT STARTED | — | Formats and resolutions fit the budget in 049. |
| LST-TSK-052 | Lighting presets (day, dusk, night) for Patenga, as specification | Graphics | WRK-GFX-07 | 042 | NOT STARTED | — | Presets documented as values. No change to visibility rules. |
| LST-TSK-053 | Effects specifications (sea spray, dust, wind) | Graphics | WRK-GFX-08 | 042 | NOT STARTED | — | Marked non-gameplay. No effect alters a hitbox. |
| LST-TSK-054 | Render budget report (pre-build estimate) | Graphics | WRK-GFX-06 | 049, 042 | NOT STARTED | — | Estimates within 049. Risks flagged. |
| LST-TSK-055 | Vertical-slice scope: Prologue plus Patenga zone; entry and exit points; playtime | Creative | WRK-CRE-01 | 001, 006 | NOT STARTED | OD-05, OD-08 | Scope fixed. Excludes Chapters 01 to 06 gameplay. Playtime is an ESTIMATE. |
| LST-TSK-056 | Core interaction mechanics (movement, interaction, communication device, civilian interaction) | Creative | WRK-CRE-03 | 055 | NOT STARTED | — | Each mechanic has a spec and an acceptance hook. No combat rules. |
| LST-TSK-057 | Slice acceptance criteria | Executive | EX-05 | 056 | NOT STARTED | — | Each criterion is testable by QA. CPO approves. |
| LST-TSK-058 | Patenga exploration and interaction flow | Creative | WRK-CRE-04 | 032, 055 | NOT STARTED | — | Uses verified areas only. Unverified areas excluded. |
| LST-TSK-059 | Combat design: non-graphic, cinematic, no operational detail | Creative | WRK-CRE-03 | 056 | NOT STARTED | OD-08 | No weapon-use instructions, tactics, routes, or security detail. Intensity level as set by OD-08. |
| LST-TSK-060 | Balance tables | Creative | WRK-CRE-03 | 056, 059 | NOT STARTED | — | Numbers with source notes. Reviewed in 061. |
| LST-TSK-061 | Creative review of slice design | Creative | WRK-CRE-06 | 056, 058, 059, 060 | NOT STARTED | — | Review report. Items are returned to their owners, not edited by the reviewer. |
| LST-TSK-062 | Gameplay design layer for geographic adjustments | Creative | WRK-CRE-04 | 032, 058 | NOT STARTED | — | Separate, labelled layer. Source geography unchanged. Each adjustment has a reason. |
| LST-TSK-063 | Mission briefs and objectives for Prologue and Patenga | Narrative | WRK-NAR-06 | 006, 055 | NOT STARTED | — | Objectives match 055. No real sensitive site is an objective. |
| LST-TSK-064 | HUD layout and in-match indicators for the slice | Graphics | WRK-GFX-04 | 056 | NOT STARTED | — | HUD reports only rules defined in 056. |
| LST-TSK-065 | Menu and dialogue choice UI layouts | Graphics | WRK-GFX-03 | 020, 039 | NOT STARTED | — | Choice UI shows only decisions defined in 018. |
| LST-TSK-067 | Animation pipeline specification and import rules | Animation | WRK-ANI-07 | 047 | NOT STARTED | — | Import settings for the selected engine. No creative decisions. |
| LST-TSK-072 | Prologue cinematic shot list | Animation | WRK-ANI-03 | 023 | NOT STARTED | — | Every shot references a scene in 023. No graphic depiction of any death. |
| LST-TSK-074 | Chapter 07 shot list (Patenga final sequence) | Animation | WRK-ANI-03 | 025, 032, 072 | NOT STARTED | — | Shots reference 025 and verified geography only. |
| LST-TSK-076 | Camera and capture specification | Animation | WRK-ANI-07 | 067 | NOT STARTED | — | Camera rules for first-person narration and cinematics. |
| LST-TSK-077 | Audio bible for narrative mode | Audio | WRK-AUD-06 | 003, 047 | NOT STARTED | — | Audio direction and dialogue mix rules. Approved by Audio Director. |
| LST-TSK-078 | Voice direction brief for the five characters | Audio | WRK-AUD-05 | 008-012, 024 | NOT STARTED | — | One brief per character, consistent with its bible. |
| LST-TSK-087 | Technical design: narrative systems | Engineering | WRK-ENG-01 | 019, 047 | NOT STARTED | — | Covers every variable in 019. CTO reviews. |
| LST-TSK-088 | Branching and dialogue runtime specification | Engineering | WRK-ENG-01 | 019, 087 | NOT STARTED | — | Supports every decision in 018. No code written before M2. |
| LST-TSK-089 | Save, load and persistence specification | Engineering | WRK-ENG-02 | 019 | NOT STARTED | — | Saves every persistent variable. |
| LST-TSK-090 | Physics and collision specification for Patenga | Engineering | WRK-ENG-04 | 031, 042 | NOT STARTED | — | Collision based on verified geometry. No real route altered. |
| LST-TSK-091 | AI behaviour implementation plan for civilians and NPCs | Engineering | WRK-ENG-05 | 014, 047 | NOT STARTED | — | Each profile in 014 maps to an implementation step. No code. |
| LST-TSK-092 | Authoring tool specification for dialogue and branch graph | Engineering | WRK-ENG-06 | 088 | NOT STARTED | — | Tool spec only. |
| LST-TSK-093 | Build pipeline and slice build configuration | Engineering | WRK-ENG-07 | 047, 048 | NOT STARTED | — | Reproducible configuration. No deployment. |
| LST-TSK-094 | Host project integration decision | Engineering | EX-02 | 001 | NOT STARTED | OD-03 | Decision recorded. If the host project is used, any change to `games/vanguard/` needs an approved task. |
| LST-TSK-095 | Confirm no online or backend dependency for the slice | Engineering | WRK-ENG-03 | 047 | NOT STARTED | — | Written statement. Any backend need goes to CTO approval. |
| LST-TSK-096 | CTO approval of technical design (087, 088, 093) | Engineering | EX-02 | 087, 088, 093 | NOT STARTED | — | Approval recorded in APPROVAL_MATRIX. |
| LST-TSK-097 | Art Director sign-off of art specifications | Art | DIR-02 | 039, 042, 043, 045 | NOT STARTED | — | Sign-off recorded. CPO approves at 098. |
| LST-TSK-098 | CPO approval of M1 department deliverables | Executive | EX-05 | 007, 016, 021, 061, 077, 088, 097 | NOT STARTED | — | Each department deliverable approved with date and approver ID. |
| LST-TSK-099 | Slice acceptance test plan | QA | WRK-QA-01 | 057 | NOT STARTED | — | Each criterion in 057 maps to a test. |
| LST-TSK-100 | UI test plan for the slice | QA | WRK-QA-03 | 064, 065 | NOT STARTED | — | Covers HUD and choice UI. |
| LST-TSK-101 | Performance test plan against budgets | QA | WRK-QA-04 | 049, 054 | NOT STARTED | — | Each budget metric has a measurement method. |
| LST-TSK-102 | Compatibility matrix for target platforms | QA | WRK-QA-05 | 048 | NOT STARTED | — | Covers each platform in 048. |
| LST-TSK-104 | Bug verification workflow | QA | WRK-QA-07 | 034 | NOT STARTED | — | States and reopen rules defined. |
| LST-TSK-106 | Canon-compliance check of all M1 design documents | QA | WRK-QA-01 | 058, 061, 062, 097 | NOT STARTED | — | Checklist from 034 applied. Report to QA Director. |

---

## 6. Phase 2: Vertical-slice playable prototype, asset and code production (M2)

Starts only after M1 exit and Owner authorisation of asset and code production (D-006). The internal checkpoint "Prologue plays" (115, 116, 119) is reached inside this phase. M2 exits when the integrated slice plays from start to finish (121).

| ID | Title | Dept | Owner | Depends on | Status | Owner decision | Acceptance criteria |
|---|---|---|---|---|---|---|---|
| LST-TSK-046 | Title and identity treatment (finished asset) | Art | WRK-ART-07 | 001 | NOT STARTED | OD-02 | Uses only the title the owner chooses under DEC-003. Alternate title candidate not used in any file until decided. |
| LST-TSK-051 | Patenga 3D environment models and LODs | Graphics | WRK-GFX-02 | 042, 050 | NOT STARTED | — | Matches 042. LOD set within 049. No real sensitive site used as an objective. |
| LST-TSK-066 | 2D icons and sprite sheets | Graphics | WRK-GFX-01 | 039, 056 | NOT STARTED | — | Within the palette. Spec sheet attached. |
| LST-TSK-068 | UI motion and screen transition assets | Animation | WRK-ANI-05 | 065 | NOT STARTED | — | Transitions for choice and chapter cards, as finished assets. |
| LST-TSK-069 | Environment motion assets (sea water, foliage, flags) | Animation | WRK-ANI-04 | 042, 067 | NOT STARTED | — | Motion fits the budget in 049. |
| LST-TSK-070 | Locomotion and interaction clips for the slice | Animation | WRK-ANI-02 | 017, 056 | NOT STARTED | — | Clip list covers every interaction in 056. |
| LST-TSK-071 | Timeline VFX for the slice | Animation | WRK-ANI-06 | 053, 067 | NOT STARTED | — | Matches 053. |
| LST-TSK-073 | Prologue performance animation sets | Animation | WRK-ANI-03 | 072, 017 | NOT STARTED | — | Matches 072. No change to character personality. |
| LST-TSK-075 | Chapter 07 performance animation sets | Animation | WRK-ANI-03 | 074, 017 | NOT STARTED | — | Matches 074. Final question delivered as in canon section 4. |
| LST-TSK-079 | Ambience loops for the Patenga coast | Audio | WRK-AUD-03 | 032, 077 | NOT STARTED | — | Loops match features validated in 031. No real sensitive site recorded or named. |
| LST-TSK-080 | Prologue music theme set | Audio | WRK-AUD-01 | 024, 077 | NOT STARTED | — | Original compositions only. No existing track used. |
| LST-TSK-081 | Gameplay sound effect set for the slice | Audio | WRK-AUD-02 | 056, 077 | NOT STARTED | — | Effect list covers every event in 056. |
| LST-TSK-082 | Foley for character movement and objects | Audio | WRK-AUD-04 | 070 | NOT STARTED | — | Foley matches the clip set in 070. |
| LST-TSK-083 | Voice recording for the Prologue | Audio | WRK-AUD-05 | 078, 024 | NOT STARTED | OD-09 | Owner approves spend before sessions. Every recorded line matches 024. Session logs kept. |
| LST-TSK-084 | Mix and engine integration specification and mix sheet | Audio | WRK-AUD-06 | 079, 080, 081, 082 | NOT STARTED | — | Mix sheet applied to produced audio. No change to gameplay logic. |
| LST-TSK-085 | Chapter 07 final sequence music | Audio | WRK-AUD-01 | 025, 077 | NOT STARTED | — | Original. Timing matches 074. |
| LST-TSK-086 | Voice recording for the Chapter 07 final sequence | Audio | WRK-AUD-05 | 078, 025 | NOT STARTED | OD-09 | Owner approves spend. Text matches 025. |
| LST-TSK-107 | Prologue playable prototype build | Engineering | WRK-ENG-01 | 023, 064, 070, 081, 087, 088, 094 | NOT STARTED | OD-03 | Starts only after the M2 authorisation. Plays from start to finish against 057. |
| LST-TSK-108 | Patenga zone playable prototype build | Engineering | WRK-ENG-01 | 032, 051, 062, 090, 093, 107 | NOT STARTED | — | Zone traversable per 058. Geometry from 051. Verified geography only. |
| LST-TSK-109 | Frontend UI prototype | Engineering | WRK-ENG-02 | 065, 107 | NOT STARTED | — | Menu and choice UI run in the build. |
| LST-TSK-110 | Physics prototype for Patenga | Engineering | WRK-ENG-04 | 090, 108 | NOT STARTED | — | Collision matches 090. |
| LST-TSK-111 | Civilian and NPC AI prototype | Engineering | WRK-ENG-05 | 091, 108 | NOT STARTED | — | Profiles from 014 run in the zone. |
| LST-TSK-112 | Persistence prototype | Engineering | WRK-ENG-02 | 089, 107 | NOT STARTED | — | Variables persist across save and load. |
| LST-TSK-113 | Dialogue and branch runtime prototype | Engineering | WRK-ENG-01 | 088, 092 | NOT STARTED | — | Branches from 018 execute in the build. |
| LST-TSK-115 | Prologue gameplay test (internal checkpoint) | QA | WRK-QA-02 | 107 | NOT STARTED | — | Report against 057 with feel notes. |
| LST-TSK-116 | Prologue UI test (internal checkpoint) | QA | WRK-QA-03 | 107, 109 | NOT STARTED | — | UI test results recorded. |
| LST-TSK-119 | Bug verification of Prologue defects (internal checkpoint) | QA | WRK-QA-07 | 104, 107 | NOT STARTED | — | Each defect verified or reopened, with status in the bug tracker. |
| LST-TSK-121 | Integration of Prologue, Patenga, cinematics and audio into one slice | Engineering | WRK-ENG-07 | 073, 075, 083, 084, 086, 108 | NOT STARTED | — | Sequence plays start to finish. Each cinematic plays in engine. This is the M2 exit criterion. |

---

## 7. Phase 3: Slice QA validation (M3)

| ID | Title | Dept | Owner | Depends on | Status | Owner decision | Acceptance criteria |
|---|---|---|---|---|---|---|---|
| LST-TSK-103 | Regression suite maintenance rule | QA | WRK-QA-06 | 114 | NOT STARTED | — | Expected results change only with a logged approval. No silent change to test expectations. |
| LST-TSK-114 | Regression baseline after the Patenga build | QA | WRK-QA-06 | 108, 113 | NOT STARTED | — | Baseline recorded. Prologue results still pass. |
| LST-TSK-117 | Patenga functional test | QA | WRK-QA-01 | 108 | NOT STARTED | — | Each criterion in 057 run for Patenga. |
| LST-TSK-118 | Patenga performance measurement | QA | WRK-QA-04 | 101, 108 | NOT STARTED | — | Measurements against 049 budgets. |
| LST-TSK-120 | Integrated vertical-slice QA report (Studio Gate 5) | QA | WRK-QA-06 | 114, 115, 116, 117, 118, 119, 121 | NOT STARTED | — | Verdict per gate. QA writes only to `11_QUALITY_ASSURANCE/`. |

---

## 8. Phase 4: Vertical-slice approval (M4)

| ID | Title | Dept | Owner | Depends on | Status | Owner decision | Acceptance criteria |
|---|---|---|---|---|---|---|---|
| LST-TSK-122 | Vertical-slice release candidate | Engineering | WRK-ENG-07 | 103, 120 | NOT STARTED | — | Reproducible build with release notes. Not deployed (see 138). |
| LST-TSK-123 | CEO integrated approval of the vertical slice (Studio Gate 6) | Executive | EX-01 | 120, 122 | NOT STARTED | — | Sign-off recorded. |
| LST-TSK-124 | Owner report and playtest review of the vertical slice | Executive | EX-01 | 123 | NOT STARTED | — | Owner report in the WORKFLOW format. M5 decision requested. |

---

## 9. Phase 5: Full production (M5), placeholder

| ID | Title | Dept | Owner | Depends on | Status | Owner decision | Acceptance criteria |
|---|---|---|---|---|---|---|---|
| LST-TSK-033 | Metro coverage matrix for non-slice areas | Geographic (interim) | WRK-CRE-05 | 027 | NOT STARTED | — | Each area labelled. OUTDATED and MISSING areas flagged. The full-production register created at M4 supersedes this placeholder for everything beyond the slice. |

---

## 10. Document records for existing documents (LST-TSK-139 to 204, 223 to 231)

**Basis.** On 2026-12-06, every document under `LAST_SIGNAL_CHATTOGRAM/` had no task ID of its own. The only LST-TSK references in those files named planned tasks, not their own IDs. This section gives each document one record ID. Folder `evidence/` is one row. `10_PRODUCTION/` is excluded because its five planning files already have IDs (128 to 132), and `BUDGETS.md` and `REVISION_LOG.md` in this folder are recorded with the revision work. Eight working logs (223 to 230) were found on later re-checks of the folders and were added at the end, so their IDs are the highest numbers. The folders are being edited by other departments while this set is open, so the list is a snapshot. A later re-check may find more documents, and each would be added at the next free ID.

**Rules for this section.**
1. **Status** is the document's real state. QA FAILED means the document is in the set that `11_QUALITY_ASSURANCE/FINAL_GDD_APPROVAL.md` failed on 2026-12-06 (VERDICT: FAILED). Gate-level results are in `PROJECT_STATUS.md` section 1. Gate 3 is recorded as CONDITIONAL PASS in `GEOGRAPHIC_VALIDATION_REPORT.md`, and Canon check 6 (cultural) is FAIL, blocked, in `CULTURAL_VALIDATION_REPORT.md`.
2. **Planned task(s)** maps each draft to the planned task it drafts (sections 4 to 9). The mapped task stays NOT STARTED until the revision and QA pass are recorded. This is the reconciliation required by GV-08. It is not done by editing the planned rows' statuses here.
3. **Owner** is the accountable position. The director in the Dept column is its manager. Owners add the task-ID line to their document header (see `10_PRODUCTION/REVISION_LOG.md`). This register does not edit other folders.

| ID | Document (under `LAST_SIGNAL_CHATTOGRAM/`) | Dept | Owner | Depends on | Status | Owner decision | Planned task(s) this draft covers | Notes |
|---|---|---|---|---|---|---|---|---|
| LST-TSK-139 | `README.md` (root) | Executive | EX-01 | none | UNDER REVIEW | — | 002, 125 | CEO-owned root file. Not in the set reviewed on 2026-12-06. |
| LST-TSK-140 | `MASTER_GDD.md` (root) | Executive | EX-01 | none | UNDER REVIEW | — | 002, 125 | CEO-owned root file. Not in the set reviewed on 2026-12-06. |
| LST-TSK-141 | `PROJECT_STATUS.md` (root) | Executive | EX-01 | 105 | UNDER REVIEW | — | 125 | States QA FAILED and return to IN PROGRESS. Summary only. |
| LST-TSK-142 | `01_STORY/PLOT_STRUCTURE.md` | Narrative | WRK-NAR-01 | none | QA FAILED | — | 003, 006 | Open: ending model (NC-02, D5), recording text (NC-05, P-08), Ahanaf dawn beat (NC-23, P-23). |
| LST-TSK-143 | `01_STORY/STORY_OVERVIEW.md` | Narrative | WRK-NAR-01 | none | QA FAILED | — | 003 | Line 78: Ahanaf in Ending C (NC-01, closed by CANON 5.0). |
| LST-TSK-144 | `01_STORY/SYNOPSIS.md` | Narrative | WRK-NAR-01 | none | QA FAILED | — | 003, 006 | Section 9 effects not defined in NARRATIVE_VARIABLES (NC-08). |
| LST-TSK-145 | `01_STORY/THEMES.md` | Narrative | WRK-NAR-01 | none | QA FAILED | — | none planned | No planned task covers themes. Stated gap. |
| LST-TSK-146 | `01_STORY/TIMELINE.md` | Narrative | WRK-NAR-07 | none | QA FAILED | — | 007 | North school gate entry (P-04); A-1 and A-3 entries (P-06, P-07). |
| LST-TSK-147 | `02_CHARACTER_BIBLE/MONTASIR_MUSTAFA.md` | Character | WRK-CHR-03 | none | QA FAILED | OD-04 | 008 | Default: no assumed relation to Taisir (DEC-005). |
| LST-TSK-148 | `02_CHARACTER_BIBLE/NAFEES_ABRAR.md` | Character | WRK-CHR-03 | none | QA FAILED | OD-04 | 009 | Voice-message count (NC-24, P-24). |
| LST-TSK-149 | `02_CHARACTER_BIBLE/DR_HEBA.md` | Character | WRK-CHR-03 | none | QA FAILED | — | 010 | Independent objectives to be checked against 018. |
| LST-TSK-150 | `02_CHARACTER_BIBLE/AHANAF_ABRAR.md` | Character | WRK-CHR-03 | none | QA FAILED | OD-04, OD-15 | 011 | Injury, place, and clip source conflict (NC-21, NC-22). |
| LST-TSK-151 | `02_CHARACTER_BIBLE/TAISIR_MUSTAFA.md` | Character | WRK-CHR-03 | none | QA FAILED | OD-04 | 012 | "Three words" versus "pen marks" (NC-15). Taisir is a woman (canon, section 3). |
| LST-TSK-152 | `02_CHARACTER_BIBLE/RELATIONSHIP_MAP.md` | Character | WRK-CHR-03 | none | QA FAILED | — | none planned | North-road and ending text (NC-16). Task 013 covers backstories only. |
| LST-TSK-153 | `03_SCREENPLAY/PROLOGUE.md` | Narrative | WRK-NAR-02 | none | QA FAILED | — | 023, 024 | Observance beat PRO-01 (Canon check 6 reviewer item). |
| LST-TSK-154 | `03_SCREENPLAY/CHAPTER_01_THE_STATIC.md` | Narrative | WRK-NAR-02 | none | QA FAILED | OD-08 | none in M0 | Outside M0 scope (OD-08). Azan clue conflicts with CINEMATIC_BIBLE (PROJECT_STATUS item 6). |
| LST-TSK-155 | `03_SCREENPLAY/CHAPTER_02_UNVERIFIED.md` | Narrative | WRK-NAR-02 | none | QA FAILED | OD-08 | none in M0 | Outside M0 scope. Ahanaf injury (NC-21). Wrong-hour call C02-07. |
| LST-TSK-156 | `03_SCREENPLAY/CHAPTER_03_NAMES_ON_THE_LIST.md` | Narrative | WRK-NAR-02 | none | QA FAILED | OD-08 | none in M0 | Outside M0 scope. Missing-person records (canon section 4). |
| LST-TSK-157 | `03_SCREENPLAY/CHAPTER_04_THE_HUMAN_QUEUE.md` | Narrative | WRK-NAR-02 | none | QA FAILED | OD-08 | none in M0 | Outside M0 scope. |
| LST-TSK-158 | `03_SCREENPLAY/CHAPTER_05_THE_QUIET_HOUR.md` | Narrative | WRK-NAR-02 | none | QA FAILED | OD-08 | none in M0 | Outside M0 scope. Tiffin versus flask and lanyard (GP-03, P-16) open. |
| LST-TSK-159 | `03_SCREENPLAY/CHAPTER_06_THE_SOURCE.md` | Narrative | WRK-NAR-02 | none | QA FAILED | OD-08 | none in M0 | Outside M0 scope. Canon rulings A-1 and A-3 not logged (GV-02, P-06, P-07). |
| LST-TSK-160 | `03_SCREENPLAY/CHAPTER_07_THE_LAST_SIGNAL.md` | Narrative | WRK-NAR-02 | none | QA FAILED | — | 025 | Rewritten under 207 (finale). |
| LST-TSK-161 | `03_SCREENPLAY/DIALOGUE_LIBRARY.md` | Narrative | WRK-NAR-03 | none | QA FAILED | — | 024, 026 | 38 romanised rows need native review (Canon check 6). Quotations to refresh (NC-17). |
| LST-TSK-162 | `03_SCREENPLAY/ENDING_SCENES.md` | Narrative | WRK-NAR-02 | none | QA FAILED | — | 020, 025 | END-C-04 Ahanaf presence (NC-01, closed by CANON 5.0). Rewritten under 207. |
| LST-TSK-163 | `03_SCREENPLAY/VOICE_FIX_LOG.md` | Narrative | WRK-NAR-03 | none | QA FAILED | — | none planned | Working log. Judgement calls open (NC-18). |
| LST-TSK-164 | `03_SCREENPLAY/CH05_RECONCILIATION_LOG.md` | Narrative | WRK-NAR-07 | none | QA FAILED | — | none planned | Working log. Routed items R-2 and R-6 (GP-04). |
| LST-TSK-165 | `04_GAMEPLAY/ACCESSIBILITY.md` | Creative | WRK-CRE-04 | none | QA FAILED | — | none planned | No planned task covers accessibility. Stated gap. |
| LST-TSK-166 | `04_GAMEPLAY/GAMEPLAY_DESIGN.md` | Creative | WRK-CRE-04 | none | QA FAILED | — | 055, 056 | Rifle prop is an ASSUMPTION (GP-07, owner to confirm). Scope "about 40 scenes" (GP-08). |
| LST-TSK-167 | `04_GAMEPLAY/INTERACTION_SYSTEMS.md` | Creative | WRK-CRE-03 | none | QA FAILED | — | 056 | Flags written and not read (GP-04). |
| LST-TSK-168 | `04_GAMEPLAY/MISSION_DESIGN.md` | Creative | WRK-CRE-04 | none | QA FAILED | — | 055, 063 | M7-D1 ending rule conflicts with ENDINGS (NC-02, GP-01). Mission 5 versus screenplay (GP-03). |
| LST-TSK-169 | `04_GAMEPLAY/PLAYER_SYSTEMS.md` | Creative | WRK-CRE-03 | none | QA FAILED | — | 056 | Variable model conflict (GP-06). |
| LST-TSK-170 | `04_GAMEPLAY/USER_INTERFACE.md` | Creative | WRK-CRE-04 | none | QA FAILED | — | 064, 065 | HUD and menu layouts are Graphics work (DEPARTMENT_RESPONSIBILITIES 2.9). |
| LST-TSK-171 | `05_BRANCHING_NARRATIVE/BRANCHING_FLOWCHART.md` | Creative | WRK-CRE-04 | none | QA FAILED | — | 018, 021 | Ending selection (NC-02). |
| LST-TSK-172 | `05_BRANCHING_NARRATIVE/DECISION_SYSTEM.md` | Creative | WRK-CRE-04 | none | QA FAILED | — | 018 | Decision inventories disagree (GP-02, P-14). Unread flags (GP-04). |
| LST-TSK-173 | `05_BRANCHING_NARRATIVE/ENDINGS.md` | Creative | WRK-CRE-04 | none | QA FAILED | — | 020 | Reference resolver for 206. |
| LST-TSK-174 | `05_BRANCHING_NARRATIVE/NARRATIVE_VARIABLES.md` | Creative | WRK-CRE-03 | none | QA FAILED | — | 019 | "TRUST with the Cell" undefined (NC-08). No task ID was in its header. |
| LST-TSK-175 | `06_CINEMATICS/CHAPTER_CINEMATICS.md` | Animation | WRK-ANI-03 | none | QA FAILED | — | 072, 074 | CIN-END-C trigger (NC-13). |
| LST-TSK-176 | `06_CINEMATICS/CINEMATIC_BIBLE.md` | Animation | WRK-ANI-07 | none | QA FAILED | — | 067, 076 | Azan clue conflicts (PROJECT_STATUS item 6). |
| LST-TSK-177 | `06_CINEMATICS/CREDITS_SEQUENCE.md` | Animation | WRK-ANI-03 | none | QA FAILED | — | none planned | No planned task covers credits. Stated gap. |
| LST-TSK-178 | `06_CINEMATICS/FINAL_SEQUENCE.md` | Animation | WRK-ANI-03 | none | QA FAILED | — | 074, 075 | Rewritten under 214 (finale). |
| LST-TSK-179 | `06_CINEMATICS/OPENING_SEQUENCE.md` | Animation | WRK-ANI-03 | none | QA FAILED | — | 072 | Prayer-time ASSUMPTION reserved for the reviewer. |
| LST-TSK-180 | `07_ENVIRONMENT/AUDIO_BIBLE.md` | Audio | WRK-AUD-06 | none | QA FAILED | — | 077 | Filed in `07_ENVIRONMENT/`. Folder numbering conflict (DEPARTMENT_RESPONSIBILITIES section 4) is open. |
| LST-TSK-181 | `07_ENVIRONMENT/ART_BIBLE.md` | Art | WRK-ART-01 | none | QA FAILED | — | 038 | Art Director approval not recorded. |
| LST-TSK-182 | `07_ENVIRONMENT/ENVIRONMENT_BIBLE.md` | Art | WRK-ART-02 | none | QA FAILED | — | 038, 042 | Unverified areas must be flagged, not drawn as fact. |
| LST-TSK-183 | `07_ENVIRONMENT/WEATHER_AND_ATMOSPHERE.md` | Graphics | WRK-GFX-07 | none | QA FAILED | — | 052, 053 | Lighting presets and effects are specification only. |
| LST-TSK-184 | `07_ENVIRONMENT/CULTURAL_AUTHENTICITY.md` | Narrative | DIR-04 | none | QA FAILED | OD-12 | 037 | Reviewer MISSING (file line 196). Blocks Canon check 6. |
| LST-TSK-185 | `08_CHATTOGRAM_GEOGRAPHY/GEOGRAPHIC_FIDELITY_SPEC.md` | Geographic (interim) | WRK-CRE-05 | OD-07 | QA FAILED | OD-07 | 027 | Orientation-only use of the screenshot (canon section 11). |
| LST-TSK-186 | `08_CHATTOGRAM_GEOGRAPHY/GEOGRAPHIC_GAPS.md` | Geographic (interim) | WRK-CRE-05 | OD-07 | QA FAILED | OD-07 | 029, 031 | Road geometry MISSING (Overpass and Geofabrik unreachable). |
| LST-TSK-187 | `08_CHATTOGRAM_GEOGRAPHY/GIS_IMPORT_PIPELINE.md` | Geographic (interim) | WRK-CRE-05 | OD-07 | QA FAILED | OD-07 | 028 | |
| LST-TSK-188 | `08_CHATTOGRAM_GEOGRAPHY/LANDMARK_REGISTER.csv` | Geographic (interim) | WRK-CRE-05 | OD-07 | QA FAILED | OD-07 | 029 | LM-007 and LM-019 relabel to PARTIALLY VERIFIED (Gate 3 Finding 1; task 217). LM-005 VERIFIED on one hit (GV-06). |
| LST-TSK-189 | `08_CHATTOGRAM_GEOGRAPHY/MAP_DATA_SOURCES.md` | Geographic (interim) | WRK-CRE-05 | OD-07 | QA FAILED | OD-07 | 027 | |
| LST-TSK-190 | `08_CHATTOGRAM_GEOGRAPHY/MAP_LICENSE_AND_ATTRIBUTION.md` | Geographic (interim) | WRK-CRE-05 | OD-07 | QA FAILED | OD-07, OD-11 | 027 | Publication of OpenStreetMap-derived data (D-007). |
| LST-TSK-191 | `08_CHATTOGRAM_GEOGRAPHY/MAP_QA_REPORT.md` | Geographic (interim) | WRK-CRE-05 | OD-07 | QA FAILED | OD-07 | 031 | Self-check by the producing team. Not an independent verdict (task 032). |
| LST-TSK-192 | `08_CHATTOGRAM_GEOGRAPHY/STREET_COVERAGE_AUDIT.csv` | Geographic (interim) | WRK-CRE-05 | OD-07 | QA FAILED | OD-07 | 029, 033 | Rows 5 and 11 carry the same label issue as 188. |
| LST-TSK-193 | `08_CHATTOGRAM_GEOGRAPHY/evidence/` (raw query and source-page records) | Geographic (interim) | WRK-CRE-05 | OD-07 | QA FAILED | OD-07 | 027, 028 | One row for the folder. Source evidence, not a document. |
| LST-TSK-194 | `09_TECHNICAL_DESIGN/ASSET_PIPELINE.md` | Engineering | WRK-ENG-07 | OD-13 | QA FAILED | OD-13 | 067, 093 | Runtime formats depend on the engine choice (047). |
| LST-TSK-195 | `09_TECHNICAL_DESIGN/GAME_ENGINE_EVALUATION.md` | Engineering | WRK-ENG-01 | OD-13 | QA FAILED | OD-13, DEC-004 | 047 | Desk study, no prototype (GP-10). Engine DEC ID to be assigned by CEO. |
| LST-TSK-196 | `09_TECHNICAL_DESIGN/SYSTEM_REQUIREMENTS.md` | Engineering | WRK-ENG-01 | OD-13 | QA FAILED | OD-13, OD-05 | 087, 088, 089, 093 | REQ-084 "about 40 scenes" versus 110 screenplay blocks (GP-08, P-17). |
| LST-TSK-197 | `09_TECHNICAL_DESIGN/TECHNICAL_ARCHITECTURE.md` | Engineering | WRK-ENG-01 | OD-13 | QA FAILED | OD-13 | 087, 088 | Scope figure as in 196 (GP-08). |
| LST-TSK-198 | `11_QUALITY_ASSURANCE/GEOGRAPHIC_VALIDATION_REPORT.md` | QA | WRK-QA-01 | 032 | UNDER REVIEW | — | 032 | Gate 3 CONDITIONAL PASS. QA output. Not approved by its author. |
| LST-TSK-199 | `11_QUALITY_ASSURANCE/CULTURAL_VALIDATION_REPORT.md` | QA | WRK-QA-01 | 037 | UNDER REVIEW | OD-12 | 037 | Canon check 6 FAIL, blocked (reviewer MISSING). QA output. |
| LST-TSK-200 | `11_QUALITY_ASSURANCE/NARRATIVE_CONTINUITY_REPORT.md` | QA | WRK-QA-01 | 035 | UNDER REVIEW | — | 035 | 2 CRITICAL and 8 HIGH findings (NC-01 to NC-25). QA output. |
| LST-TSK-201 | `11_QUALITY_ASSURANCE/REQUIREMENT_COMPLIANCE_REPORT.md` | QA | WRK-QA-01 | 105 | UNDER REVIEW | — | 105 | Studio Gate 1 FAIL. Section 19 criteria absent (RC-01, owner input). QA output. |
| LST-TSK-202 | `11_QUALITY_ASSURANCE/QA_STANDARDS.md` | QA | DIR-09 | none | UNDER REVIEW | — | 034 | QA standards. Approval rests with the CEO. |
| LST-TSK-203 | `11_QUALITY_ASSURANCE/FINAL_GDD_APPROVAL.md` | QA | DIR-09 | 198, 199, 200, 201 | UNDER REVIEW | — | 105 | VERDICT: FAILED (2026-12-06). QA output. |
| LST-TSK-204 | `CANON_BRIEF.md` (folder root) | Executive | EX-01 | none | OWNER INPUT | DEC-003 to DEC-006 (OD-02 to OD-05) | 003, 034 | Binding input. No studio status applies. Section 5.0 and D-008 added 2026-12-06. |
| LST-TSK-223 | `02_CHARACTER_BIBLE/REVISION_LOG.md` | Character | WRK-CHR-03 (DIR-07) | none | UNDER REVIEW | — | none planned | Working log of the character folder revision. Not QA-approved. Its own header says folder status remains UNDER REVIEW. |
| LST-TSK-224 | `03_SCREENPLAY/REVISION_LOG_STORY.md` | Narrative | WRK-NAR-07 (DIR-04) | none | UNDER REVIEW | — | none planned | Narrative Editor log. Routes task-board items to EX-03 (GV-01); answered by 222 and this register. Not QA-approved. |
| LST-TSK-225 | `08_CHATTOGRAM_GEOGRAPHY/REVISION_LOG.md` | Geographic (interim) | WRK-CRE-05 | OD-07 | UNDER REVIEW | OD-07 | 032 | Producer self-check. States that it does not clear QA's Gate 3 conditional pass. Asks EX-01 to check the PROJECT_STATUS line 14 and the COO to add the task-board geography entry (222). |
| LST-TSK-226 | `09_TECHNICAL_DESIGN/REVISION_LOG.md` | Engineering | WRK-ENG-01 (DIR-08) | OD-13 | UNDER REVIEW | OD-13 | 047, 087, 088, 089, 093, 095 | Says the spike time-box is "set by COO". No time-box has been set. It is open (section 12, item on the spike). |

| LST-TSK-227 | `03_SCREENPLAY/REVISION_LOG_ENDINGS.md` | Narrative | DIR-04 (log owner) | none | UNDER REVIEW | OD-14, OD-15 (routed) | 207, 215 | Narrative Director's log for the Chapter 07 and ENDING_SCENES revision under section 5.0. Says it is not QA-approved. Register entries (P-D8a, P-D8b, P-23) are proposals to EX-01. Routes PLOT, SYNOPSIS, STORY_OVERVIEW, ENDINGS and 02 bibles to their owners. |
| LST-TSK-228 | `04_GAMEPLAY/REVISION_LOG.md` | Creative | EX-05 (log owner) | none | UNDER REVIEW | — | 212, 166 to 170 | CPO-owned log. Records a rewrite of MISSION_DESIGN (revision 2) including the M7 finale under section 5.0. Says the 05 side (ENDINGS, DECISION_SYSTEM, PLOT D5) is routed to DIR-03 and not edited. Not QA-approved. |

| LST-TSK-229 | `05_BRANCHING_NARRATIVE/REVISION_LOG.md` | Creative | DIR-03 (log owner) | none | UNDER REVIEW | — | 206, 213 | Creative Director's log for the branching folder under section 5.0 (D-008). Says nothing is approved and DECISION_REGISTER entries are proposed only. |
| LST-TSK-230 | `06_CINEMATICS/REVISION_LOG.md` | Animation | DIR-06 (log owner) | none | UNDER REVIEW | OD-14 (epilogue timing, routed) | 214 | Animation Director's log. Rewrote FINAL_SEQUENCE and CINEMATIC_BIBLE to 5.0. Raises items for DIR-04 and DIR-02 (storm warning, bystanders, timing). Says every changed file stays DRAFT, UNDER REVIEW. |
| LST-TSK-231 | `10_PRODUCTION/REVISION_LOG.md` | Production | EX-03 (log owner) | none | UNDER REVIEW | — | 232 | Working log of this folder's revision 3 (110-block count, finale and governance). Not QA-approved. Its own header says the folder status is UNDER REVIEW. |

Counts: 56 QA FAILED (rows 142 to 197), 18 UNDER REVIEW (139 to 141, 198 to 203, 223 to 231), 1 OWNER INPUT (204). Total 75.

**Status note on 206, 207, 212 and 214.** Records 227 to 230 show revision drafts already written in folders 03, 04, 05 and 06. Those tasks are marked IN PROGRESS, not COMPLETE. Their drafts have no QA test and no director or CPO review. The 05 side of 206 (ENDINGS.md, DECISION_SYSTEM.md, and PLOT D5) is still open, so 206 is not complete. Task 214 has a draft, and its timing and storm-warning choices need a check against CANON 5.0 before it can close.

---

## 11. Revision cycle after QA FAILED (LST-TSK-205 to 222, and 232)

**Source.** `11_QUALITY_ASSURANCE/FINAL_GDD_APPROVAL.md` (VERDICT: FAILED, 2026-12-06), `REQUIREMENT_COMPLIANCE_REPORT.md`, and `PROJECT_STATUS.md`. Gate labels are written in full. "Studio Gate N" means the studio's six gates in `GAME_STUDIO/MANAGEMENT/QUALITY_GATES.md`; Studio Gate 6 is CEO approval. "Canon check N" means the seven checks in `CANON_BRIEF.md` section 8; Canon check 6 is cultural authenticity.

**Finale basis.** `CANON_BRIEF.md` section 5.0 and decision D-008 in `GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md` settle: the sudden surge death of Montasir, Taisir, Dr Heba and Ahanaf at Patenga Sea Beach; the non-graphic cut; Ahanaf's presence in all three endings; the identical cause, death, and final log in each ending; the signal log with three "confirmed loss" entries and one "position not confirmed" entry with no name; and the final question, verbatim. No task in this section reopens those points. Acceptance criteria cite section 5.0 and do not restate creative content.

**Blocked tasks.** 219 waits for OD-12 (external Bangladeshi cultural reviewer; cost MISSING). 220 waits for 219, so it is blocked too. 218 and 220 cannot pass while the owner's Section 19 acceptance criteria are absent (RC-01). Those tasks may be prepared but must not be shown as unblocked.

| ID | Task | Dept | Owner | Depends on | Status | Owner decision | Acceptance criteria |
|---|---|---|---|---|---|---|---|
| LST-TSK-205 | Record the finale revision decisions. Confirm D-008 in the register. Record that P-02 (Ahanaf in Ending C) is closed by CANON 5.0, pending the register line. Record the open items OD-14 and P-03 and their owners. | Executive | EX-01 | none | NOT STARTED | OD-14 | Register entries each cite their source (CANON 5.0, D-008, or FINAL_GDD item). Items that section 5.0 settles are not reopened. |
| LST-TSK-206 | Ending-selection model. Conform ENDINGS.md, MISSION_DESIGN M7-D1 and PLOT_STRUCTURE D5 to the ENDINGS.md resolver. The coda is chosen from the NARRATIVE_VARIABLES values, as before. The finale sequence is not branched. | Creative | WRK-CRE-04 (DIR-03) | 205; 173, 168, 142 | IN PROGRESS | — | Resolver enumeration of all 88 input combinations gives the ENDINGS.md result for each. Finale sequence identical in A, B, C (section 5.0). Resolves NC-02 and GP-01 (P-03). |
| LST-TSK-207 | Finale screenplay revision: CHAPTER_07_THE_LAST_SIGNAL.md and ENDING_SCENES.md. Surge at Patenga Sea Beach, non-graphic, scene cuts, bodies not shown. Four named present in all endings. Signal log with four check-ins, nobody named. Final question verbatim, spoken by Montasir before the surge. | Narrative | WRK-NAR-02 (DIR-04) | 205, 206; 160, 162 | IN PROGRESS | — | Each element traces to CANON 5.0 and D-008. No graphic depiction of death. Final question matches section 4 verbatim. Resolves NC-01 and NC-23 for the finale. |
| LST-TSK-208 | Finale dialogue lines and DIALOGUE_LIBRARY refresh. Native-review flags retained. | Narrative | WRK-NAR-03 (DIR-04) | 207; 161 | NOT STARTED | — | Each changed line matches its speaker's bible (210). Romanised Bangla flagged for native review. No line states the surge as certain before it happens. |
| LST-TSK-209 | Continuity pass on Ahanaf's single injury, single place, and single clip source across bibles, CH02, CH06, CH07, and cinematics. | Narrative | WRK-NAR-07 (DIR-04) | 207; OD-15; 150, 155, 159, 160 | NOT STARTED | OD-15 | One injury, one place, and one clip source in every file. Each change logged. Resolves NC-21 and NC-22. |
| LST-TSK-210 | Character bible revisions: Montasir, Taisir, Dr Heba, Ahanaf, Relationship map, and Nafees (voice-message count). Fate is not foreshadowed as certain. Taisir "three words" fix (NC-15). Thermos colour (NC-11, P-12). North-road text (NC-16). | Character | WRK-CHR-03 (DIR-07) | 207, 209; 147 to 152 | NOT STARTED | OD-04, OD-15 | Each bible states the same facts as 207 and 209. No bible foreshadows the surge. Taisir is a woman in every bible. No previous name appears. |
| LST-TSK-211 | Backstory consistency check after 210. | Character | WRK-CHR-04 (DIR-07) | 210 | NOT STARTED | — | No backstory adds a plot event (task 013 rule). |
| LST-TSK-212 | Gameplay M7 revision. Rewrite Mission 7 and its ending rule to match 206. Finale presented as one unbranched sequence. Limited to M7 entries; the full decision inventory (P-14) is not in this cycle. | Creative | WRK-CRE-04 (DIR-03) | 206; 168 | IN PROGRESS | — | M7 rule text equals ENDINGS.md. Every M7 decision writes a variable that a later task reads. CPO acceptance at 221. |
| LST-TSK-213 | Unread-flag audit. Finale-related flags NAFEES_HANDLING, NOTE_HELD, and HEBA_INDEPENDENT get a read site in CH07 or are removed. Other flags (QUEUE_SILENCE, CALLER_UNANSWERED, SELF_CHECK, QUEUE_STATE) are routed to P-15. | Creative | WRK-CRE-03 (DIR-03) | 206, 207; 172, 174 | NOT STARTED | — | Each finale flag has a read site or no write. Resolves GP-04 for the finale. Other flags remain open under P-15. |
| LST-TSK-214 | Finale cinematic shot lists: FINAL_SEQUENCE.md, CHAPTER_CINEMATICS.md, CINEMATIC_BIBLE.md revised to 207 and section 5.0. Surge cut, no bodies, no graphic death. CIN-END-C trigger (NC-13). Epilogue timing per OD-14 (NC-14). | Animation | WRK-ANI-03 (DIR-06) | 207; 175, 176, 178; OD-14 | IN PROGRESS | OD-14 | Every shot references 207. No graphic depiction of death. Creative Director direction (DIR-03) recorded as input. The 06 draft's storm-warning and bystander choices are for EX-05 to check against CANON 5.0 ("during a fictional storm warning"). |
| LST-TSK-215 | Plot and synopsis alignment: PLOT_STRUCTURE (Chapter 07 beat 4 and D5), SYNOPSIS section 9, STORY_OVERVIEW line 78, TIMELINE. Recording text (P-08) and delivery time (P-10) need an EX-01 decision first. | Narrative | WRK-NAR-01 (DIR-04) | 206, 207; 142, 143, 144, 146; EX-01 (P-08, P-10) | NOT STARTED | — | Every file agrees with 206 and 207. Resolves NC-05 and NC-23. |
| LST-TSK-216 | Audio impact check: Chapter 07 music (085) and voice (086) and finale audio cues re-matched to 207 and 214. No recording spend. | Audio | WRK-AUD-05 (DIR-05) | 207, 214; 180 | NOT STARTED | OD-09 (spend, not started) | A changed-line and changed-cue list is sent to the owners of 085 and 086. No spend starts. |
| LST-TSK-217 | Relabel LM-007 (Agrabad) and LM-019 (Lalkhan Bazar) to PARTIALLY VERIFIED: point verified, extent not recorded (Gate 3 Finding 1). Re-check LM-005 (GV-06). | Geographic (interim) | WRK-CRE-05 (interim, under DIR-03) | OD-07; 188, 192 | NOT STARTED | OD-07 | Labels match STREET_COVERAGE_AUDIT.csv. No area is VERIFIED because it appears on a map (canon section 6). |
| LST-TSK-218 | QA re-review of Gate 3 (geographic accuracy) after 217. Independent of the producing team. | QA | WRK-QA-01 (DIR-09) | 217; 188, 192, 198 | NOT STARTED | — | Verdict per row. Writes only to `11_QUALITY_ASSURANCE/`. Blocked while the Section 19 criteria are absent (RC-01). |
| LST-TSK-219 | QA re-review of Canon check 6 (cultural authenticity) once a named reviewer has signed off. The reviewer is engaged under 037. | QA | WRK-QA-01 (DIR-09) | 037, 208, 216; 199; OD-12 | NOT STARTED | OD-12 (BLOCKED, cost MISSING) | Blocked until a named reviewer signs off every item in CULTURAL_VALIDATION_REPORT section 11. Not passed on the strength of QA consistency checks. |
| LST-TSK-220 | QA re-review of the revised set (FINAL_GDD_APPROVAL section 7): scene-field script, resolver enumeration (88 combinations), name and pronoun sweeps, plant ledger, variable read and write audit, host-code checks, REQ traceability, and the Section 19 table once supplied. Feeds 105. | QA | WRK-QA-01 (DIR-09) | 206 to 219 | NOT STARTED | — | Each re-test item has a result. Blocked for the Section 19 table (RC-01). Writes only to `11_QUALITY_ASSURANCE/`. |
| LST-TSK-221 | CPO approval of the revised department deliverables (Narrative, Creative, Animation, Character, Audio). Approval only after QA. | Executive | EX-05 | 220 | NOT STARTED | — | Approval recorded with date and approver ID in `APPROVAL_MATRIX.md`. |
| LST-TSK-222 | Status reconciliation (COO): TASK_REGISTER, MILESTONES, DEPENDENCY_MATRIX, and the studio task board entries reconciled with PROJECT_STATUS.md; document header task-ID lines confirmed as added by owners (GV-01, GV-08). | Executive | EX-03 | 220 | NOT STARTED | — | No status claims more than the evidence. Each document header carries its record ID. Reported to CEO. |
| LST-TSK-232 | Scene-count and governance consistency pass across 04, 09 and 10 (110 blocks; C07-11 finale; the three finale flags with no screenplay reader; task records). Records what was changed and what is open. | Executive | EX-03 (COO) | 226, 228, 231 | UNDER REVIEW | — | 168, 212 | Not QA-approved. Does not close 168 or 212. The CPO scope decision is not recorded. BUDGETS.md is unchanged and every amount stays MISSING. |

**Owner-decision note.** CANON 5.0 already settles Ahanaf's presence in all endings and the death itself, so no task asks the owner to reopen them. OD-14 covers the epilogue day, which 5.0 does not settle. OD-15 covers Ahanaf's injury, place, and clip source, which the story files disagree on.

---

## 12. Gaps in this register (stated, not hidden)

- Chapters 01 to 06 screenplays exist as drafts (records 154 to 159) but have no planned task. Playable chapters and full-city coverage are not registered. They belong to full production. OD-08 proposes deferral. A successor register is required at M4.
- Themes, accessibility, credits, and the relationship map have drafts (records 145, 165, 177, 152) and no planned task.
- **Engine build spike is not a registered task.** `09_TECHNICAL_DESIGN/GAME_ENGINE_EVALUATION.md` section 7 requires a time-boxed spike before any engine choice, and says the COO sets the time-box. No time-box is set, and no duration is given anywhere in this file. The time-box is MISSING and is an open COO item. It waits for OD-01 (team size) and an approved engine evaluation (task 047, OD-13). Until it is set, no spike is scheduled.
- Costs are not in this register. They are in `BUDGETS.md`, where every amount is MISSING.
- The Patenga validation in 031 is the only geographic validation registered. Other areas are not validated.
- No task covers marketing, store presence, or distribution. These are outside the current scope.
- Drafts exist for 74 documents (section 10). The set was QA FAILED on 2026-12-06 (`FINAL_GDD_APPROVAL.md`). Planned tasks that they draft stay NOT STARTED until revised and QA-passed (section 10, rule 2). No document is complete.
- The 10_PRODUCTION budget is not in this register. `BUDGETS.md` holds it, with every amount MISSING.
- The Decision Register does not yet contain DEC-003 to DEC-006. Task 001 records them. D-008 (finale, CANON 5.0) is in the register.
- Transition and motion assets are a single task (068) each. Their production effort is not separately estimated.
</content>
