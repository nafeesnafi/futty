# TASK REGISTER: LAST SIGNAL: CHATTOGRAM

**Owner of this file:** COO (EX-03)
**Status of this file:** UNDER REVIEW. Prepared by the COO and submitted to the CEO. Not approved.
**Scope:** every production and planning task needed to take the documentation to a vertical slice (Prologue plus the Patenga coastal zone), with the milestone gates that connect them. Full production (Chapters 01 to 06 in playable form, full city coverage) is registered at the M4 gate, not here. See `PRODUCTION_ROADMAP.md`.
**Related files:** `DEPENDENCY_MATRIX.md`, `MILESTONES.md`, `DEPARTMENT_RESPONSIBILITIES.md` (all in this folder).

---

## 1. Rules used in this register

1. **Task IDs** use the form `LST-TSK-###`, numbered 001 to 138 and never reused. In the tables and in the dependency column, the three-digit number is used alone (for example `008-012` means `LST-TSK-008` to `LST-TSK-012`).
2. **Statuses** are the studio statuses from `GAME_STUDIO/MANAGEMENT/TASK_MANAGEMENT.md`: NOT STARTED, ASSIGNED, IN PROGRESS, UNDER REVIEW, QA FAILED, REVISION REQUIRED, QA PASSED, APPROVED, COMPLETED. Every task is currently NOT STARTED except the five planning documents (128 to 132), which are UNDER REVIEW. No task is COMPLETED. Nothing in this register is complete.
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
| **Total** | | **138** |

Status count: 133 NOT STARTED, 5 UNDER REVIEW, 0 in any other state, 0 COMPLETED.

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
| LST-TSK-105 | M0 documentation QA report (Studio Gate 5) | QA | WRK-QA-01 | 007, 021, 032, 034, 035, 036 | NOT STARTED | — | Verdict for each M0 document and each canon check. Reports to QA Director. |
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

## 10. Gaps in this register (stated, not hidden)

- Chapters 01 to 06 screenplays, playable chapters, and full-city coverage are not registered. They belong to full production. OD-08 proposes deferral. A successor register is required at M4.
- The Patenga validation in 031 is the only geographic validation registered. Other areas are not validated.
- No task covers marketing, store presence, or distribution. These are outside the current scope.
- The M0 documents are not yet written. Only `CANON_BRIEF.md` exists under `LAST_SIGNAL_CHATTOGRAM/`.
- The Decision Register does not yet contain DEC-003 to DEC-006. Task 001 records them.
- Transition and motion assets are a single task (068) each. Their production effort is not separately estimated.
</content>
