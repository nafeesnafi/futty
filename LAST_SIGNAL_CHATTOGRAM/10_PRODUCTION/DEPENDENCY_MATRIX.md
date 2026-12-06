# DEPENDENCY MATRIX: LAST SIGNAL: CHATTOGRAM

**Owner:** COO (EX-03)
**Status:** UNDER REVIEW. Not approved.
**Companion files:** `TASK_REGISTER.md` (task IDs, owners, acceptance criteria), `MILESTONES.md`, `PRODUCTION_ROADMAP.md`.

This file records what each task waits for, and which documents each stage depends on. It follows the studio rule in `GAME_STUDIO/MANAGEMENT/WORKFLOW.md`, Step 5: a task starts only when all of its dependencies are APPROVED. Dependencies on Owner decisions (OD codes) and on Owner authorisation of asset or code production are listed in the Notes column where they apply, because they are not task IDs.

All IDs below are `LST-TSK-###`. Only the three-digit number is written in the table.

---

## 1. Task-to-task dependency matrix

| Task | Depends on (task IDs) | Notes |
|---|---|---|
| 001 | none | Owner decisions OD-02 to OD-05 are recorded as Open, not answered |
| 002 | 001 | |
| 003 | 002 | Canon brief is the input |
| 004 | 003 | |
| 005 | 003, 027 | |
| 006 | 003, 008, 009, 010, 011, 012 | |
| 007 | 006 | |
| 008 | 003 | OD-04 |
| 009 | 003 | OD-04 |
| 010 | 003 | |
| 011 | 003 | OD-04 |
| 012 | 003 | OD-04 |
| 013 | 008, 009, 010, 011, 012 | |
| 014 | 008, 009, 010, 011, 012, 055 | |
| 015 | 008, 009, 010, 011, 012 | |
| 016 | 015 | |
| 017 | 016, 067 | |
| 018 | 006 | |
| 019 | 018 | |
| 020 | 019 | |
| 021 | 020 | |
| 022 | 006 | |
| 023 | 008, 009, 010, 011, 012, 019, 022 | |
| 024 | 023 | |
| 025 | 006, 020, 023 | |
| 026 | 025, 031 | |
| 027 | 001 | OD-07 (interim owner) |
| 028 | 027 | |
| 029 | 028 | |
| 030 | 029 | |
| 031 | 029, 030 | |
| 032 | 031 | QA independent of 028 to 031 |
| 033 | 027 | Full production placeholder |
| 034 | 001 | |
| 035 | 006, 007 | |
| 036 | 021 | |
| 037 | 023 | OD-12 |
| 038 | 003, 015 | |
| 039 | 038 | |
| 040 | 038, 055 | OD-06 |
| 041 | 031, 038 | |
| 042 | 032, 041 | |
| 043 | 032, 042 | |
| 044 | 042 | |
| 045 | 039 | |
| 046 | 001 | OD-02 |
| 047 | 055 | OD-13 |
| 048 | 055 | OD-10 |
| 049 | 047, 048 | |
| 050 | 049 | |
| 051 | 042, 050 | Asset production; Owner authorisation after M1 exit |
| 052 | 042 | |
| 053 | 042 | |
| 054 | 049, 042 | |
| 055 | 001, 006 | OD-05, OD-08 |
| 056 | 055 | |
| 057 | 056 | |
| 058 | 032, 055 | |
| 059 | 056 | OD-08 |
| 060 | 056, 059 | |
| 061 | 056, 058, 059, 060 | |
| 062 | 032, 058 | |
| 063 | 006, 055 | |
| 064 | 056 | |
| 065 | 020, 039 | |
| 066 | 039, 056 | |
| 067 | 047 | |
| 068 | 065 | |
| 069 | 042, 067 | |
| 070 | 017, 056 | Clip production after M1 exit and Owner authorisation |
| 071 | 053, 067 | |
| 072 | 023 | |
| 073 | 072, 017 | |
| 074 | 025, 032, 072 | |
| 075 | 074, 017 | |
| 076 | 067 | |
| 077 | 003, 047 | |
| 078 | 008, 009, 010, 011, 012, 024 | |
| 079 | 032, 077 | |
| 080 | 024, 077 | |
| 081 | 056, 077 | |
| 082 | 070 | |
| 083 | 078, 024 | OD-09; Owner approves spend |
| 084 | 079, 080, 081, 082 | |
| 085 | 025, 077 | |
| 086 | 078, 025 | OD-09; Owner approves spend |
| 087 | 019, 047 | |
| 088 | 019, 087 | |
| 089 | 019 | |
| 090 | 031, 042 | |
| 091 | 014, 047 | |
| 092 | 088 | |
| 093 | 047, 048 | |
| 094 | 001 | OD-03 |
| 095 | 047 | |
| 096 | 087, 088, 093 | |
| 097 | 039, 042, 043, 045 | |
| 098 | 007, 016, 021, 061, 077, 088, 097 | CPO approval |
| 099 | 057 | |
| 100 | 064, 065 | |
| 101 | 049, 054 | |
| 102 | 048 | |
| 103 | 114 | |
| 104 | 034 | |
| 105 | 007, 021, 032, 034, 035, 036, 220 | Studio Gate 5 for M0. Re-issued after the QA FAILED verdict of 2026-12-06; waits for the QA re-review (220) |
| 106 | 058, 061, 062, 097 | |
| 107 | 023, 064, 070, 081, 087, 088, 094 | Owner authorisation of prototype code (M2 entry); OD-03 |
| 108 | 032, 051, 062, 090, 093, 107 | Verified geography required (032) |
| 109 | 065, 107 | |
| 110 | 090, 108 | |
| 111 | 091, 108 | |
| 112 | 089, 107 | |
| 113 | 088, 092 | |
| 114 | 108, 113 | |
| 115 | 107 | |
| 116 | 107, 109 | |
| 117 | 108 | |
| 118 | 101, 108 | |
| 119 | 104, 107 | |
| 120 | 114, 115, 116, 117, 118, 119, 121 | Studio Gate 5 for the slice |
| 121 | 073, 075, 083, 084, 086, 108 | |
| 122 | 103, 120 | |
| 123 | 120, 122 | Studio Gate 6 |
| 124 | 123 | |
| 125 | 105 | |
| 126 | 105, 125, 220 | Studio Gate 6 for M0. Waits for the QA re-review (220) explicitly |
| 127 | 126 | |
| 128 | none (reviewed as one package with 129 to 132) | UNDER REVIEW |
| 129 | none (reviewed as one package with 128, 130 to 132) | UNDER REVIEW |
| 130 | none (reviewed as one package with 128, 129, 131, 132) | UNDER REVIEW |
| 131 | none (reviewed as one package with 128 to 130, 132) | UNDER REVIEW |
| 132 | none (reviewed as one package with 128 to 131) | UNDER REVIEW |
| 133 | 132 | |
| 134 | 133 | OD-01 |
| 135 | 134 | OD-01, OD-09, OD-12, OD-13 |
| 136 | 001 | OD-07 |
| 137 | 001 | |
| 138 | none | OD-11 |
| 139 | none | Record of existing draft (README.md, root) |
| 140 | none | Record of existing draft (MASTER_GDD.md, root) |
| 141 | 105 | Record of existing draft (PROJECT_STATUS.md, root) |
| 142 | none | Record of existing draft (PLOT_STRUCTURE.md) |
| 143 | none | Record of existing draft (STORY_OVERVIEW.md) |
| 144 | none | Record of existing draft (SYNOPSIS.md) |
| 145 | none | Record of existing draft (THEMES.md); no planned task |
| 146 | none | Record of existing draft (TIMELINE.md) |
| 147 | none | Record of existing draft (MONTASIR_MUSTAFA.md); OD-04 |
| 148 | none | Record of existing draft (NAFEES_ABRAR.md); OD-04 |
| 149 | none | Record of existing draft (DR_HEBA.md) |
| 150 | none | Record of existing draft (AHANAF_ABRAR.md); OD-04, OD-15 |
| 151 | none | Record of existing draft (TAISIR_MUSTAFA.md); OD-04 |
| 152 | none | Record of existing draft (RELATIONSHIP_MAP.md); no planned task |
| 153 | none | Record of existing draft (PROLOGUE.md) |
| 154 | none | Record of existing draft (CHAPTER_01); OD-08 |
| 155 | none | Record of existing draft (CHAPTER_02); OD-08 |
| 156 | none | Record of existing draft (CHAPTER_03); OD-08 |
| 157 | none | Record of existing draft (CHAPTER_04); OD-08 |
| 158 | none | Record of existing draft (CHAPTER_05); OD-08 |
| 159 | none | Record of existing draft (CHAPTER_06); OD-08 |
| 160 | none | Record of existing draft (CHAPTER_07) |
| 161 | none | Record of existing draft (DIALOGUE_LIBRARY.md) |
| 162 | none | Record of existing draft (ENDING_SCENES.md) |
| 163 | none | Record of existing draft (VOICE_FIX_LOG.md); working log |
| 164 | none | Record of existing draft (CH05_RECONCILIATION_LOG.md); working log |
| 165 | none | Record of existing draft (ACCESSIBILITY.md); no planned task |
| 166 | none | Record of existing draft (GAMEPLAY_DESIGN.md) |
| 167 | none | Record of existing draft (INTERACTION_SYSTEMS.md) |
| 168 | none | Record of existing draft (MISSION_DESIGN.md) |
| 169 | none | Record of existing draft (PLAYER_SYSTEMS.md) |
| 170 | none | Record of existing draft (USER_INTERFACE.md) |
| 171 | none | Record of existing draft (BRANCHING_FLOWCHART.md) |
| 172 | none | Record of existing draft (DECISION_SYSTEM.md) |
| 173 | none | Record of existing draft (ENDINGS.md) |
| 174 | none | Record of existing draft (NARRATIVE_VARIABLES.md) |
| 175 | none | Record of existing draft (CHAPTER_CINEMATICS.md) |
| 176 | none | Record of existing draft (CINEMATIC_BIBLE.md) |
| 177 | none | Record of existing draft (CREDITS_SEQUENCE.md); no planned task |
| 178 | none | Record of existing draft (FINAL_SEQUENCE.md) |
| 179 | none | Record of existing draft (OPENING_SEQUENCE.md) |
| 180 | none | Record of existing draft (07_ENVIRONMENT/AUDIO_BIBLE.md); folder conflict |
| 181 | none | Record of existing draft (ART_BIBLE.md) |
| 182 | none | Record of existing draft (ENVIRONMENT_BIBLE.md) |
| 183 | none | Record of existing draft (WEATHER_AND_ATMOSPHERE.md) |
| 184 | none | Record of existing draft (CULTURAL_AUTHENTICITY.md); OD-12 |
| 185 | OD-07 | Record of existing draft (GEOGRAPHIC_FIDELITY_SPEC.md) |
| 186 | OD-07 | Record of existing draft (GEOGRAPHIC_GAPS.md) |
| 187 | OD-07 | Record of existing draft (GIS_IMPORT_PIPELINE.md) |
| 188 | OD-07 | Record of existing draft (LANDMARK_REGISTER.csv) |
| 189 | OD-07 | Record of existing draft (MAP_DATA_SOURCES.md) |
| 190 | OD-07 | Record of existing draft (MAP_LICENSE_AND_ATTRIBUTION.md); OD-11 |
| 191 | OD-07 | Record of existing draft (MAP_QA_REPORT.md) |
| 192 | OD-07 | Record of existing draft (STREET_COVERAGE_AUDIT.csv) |
| 193 | OD-07 | Record of the evidence folder (one row) |
| 194 | OD-13 | Record of existing draft (ASSET_PIPELINE.md) |
| 195 | OD-13 | Record of existing draft (GAME_ENGINE_EVALUATION.md); DEC-004 |
| 196 | OD-13 | Record of existing draft (SYSTEM_REQUIREMENTS.md); OD-05 |
| 197 | OD-13 | Record of existing draft (TECHNICAL_ARCHITECTURE.md) |
| 198 | 032 | Record of QA output (GEOGRAPHIC_VALIDATION_REPORT.md) |
| 199 | 037 | Record of QA output (CULTURAL_VALIDATION_REPORT.md); OD-12 |
| 200 | 035 | Record of QA output (NARRATIVE_CONTINUITY_REPORT.md) |
| 201 | 105 | Record of QA output (REQUIREMENT_COMPLIANCE_REPORT.md); RC-01 |
| 202 | none | Record of QA output (QA_STANDARDS.md) |
| 203 | 198, 199, 200, 201 | Record of QA output (FINAL_GDD_APPROVAL.md) |
| 204 | none | Owner input (CANON_BRIEF.md); DEC-003 to DEC-006 |
| 205 | none | OD-14; EX-01 decision (P-03, P-13) |
| 206 | 205; 142, 168, 173 | Ending-selection model (NC-02, GP-01) |
| 207 | 205, 206; 160, 162 | Finale screenplay (CANON 5.0, D-008) |
| 208 | 207; 161 | Finale dialogue |
| 209 | 207; 150, 155, 159, 160; OD-15 | Ahanaf continuity (NC-21, NC-22) |
| 210 | 207, 209; 147 to 152; OD-04, OD-15 | Character bible revisions |
| 211 | 210 | Backstory consistency |
| 212 | 206; 168 | Gameplay M7 revision |
| 213 | 206, 207; 172, 174 | Unread-flag audit (GP-04), finale flags |
| 214 | 207; 175, 176, 178; OD-14 | Finale cinematic shot lists |
| 215 | 206, 207; 142, 143, 144, 146; EX-01 (P-08, P-10) | Plot and synopsis alignment |
| 216 | 207, 214; 180; OD-09 (no spend) | Audio impact check |
| 217 | OD-07; 188, 192 | Relabel LM-007 and LM-019 |
| 218 | 217; 188, 192, 198; RC-01 (blocked) | QA Gate 3 re-review |
| 219 | 037, 208, 216; 199; OD-12 (blocked) | QA Canon check 6 re-review |
| 220 | 206 to 219; RC-01 and OD-12 (blocked) | QA re-review of the revised set; feeds 105 |
| 221 | 220 | CPO approval of revised department deliverables |
| 222 | 220 | COO status reconciliation (GV-01, GV-08) |
| 223 | none | Record of existing working log (02_CHARACTER_BIBLE/REVISION_LOG.md) |
| 224 | none | Record of existing working log (03_SCREENPLAY/REVISION_LOG_STORY.md); routed to EX-03 |
| 225 | OD-07 | Record of existing self-check (08_CHATTOGRAM_GEOGRAPHY/REVISION_LOG.md) |
| 226 | OD-13 | Record of existing working log (09_TECHNICAL_DESIGN/REVISION_LOG.md); spike time-box MISSING (COO) |
| 227 | OD-14, OD-15 (routed) | Record of existing working log (03_SCREENPLAY/REVISION_LOG_ENDINGS.md); feeds 207, 215 |
| 228 | none | Record of existing working log (04_GAMEPLAY/REVISION_LOG.md); feeds 212, 166 to 170 |
| 229 | none | Record of existing working log (05_BRANCHING_NARRATIVE/REVISION_LOG.md); feeds 206, 213 |
| 230 | OD-14 (routed) | Record of existing working log (06_CINEMATICS/REVISION_LOG.md); feeds 214 |
| 231 | none | Record of this folder's revision 3 log (10_PRODUCTION/REVISION_LOG.md); feeds 232 |
| 232 | 226, 228, 231 | Scene-count and governance consistency pass (revision 3); feeds 168 and 212 review |

**Checks applied to this matrix:**
- Every task ID from 001 to 232 appears once (planning set 001 to 138, document records 139 to 204 and 223 to 231, revision cycle 205 to 222 and 232).
- Mechanical check (run on 2026-12-06, revision 3): 232 rows in section 1, numbered 001 to 232 with no gaps or duplicates (see the check in 10_PRODUCTION/REVISION_LOG.md, section 7).
- Every predecessor named exists in the register.
- No cycles. The graph was checked by hand by walking every chain in section 3 to its root. Several tasks depend on higher-numbered tasks (for example 014, 040, 047, 048, 063 depend on 055, and 103 depends on 114), so the numbering is not a valid execution order. Execution order follows the dependencies, not the IDs. This check should be repeated mechanically if the register is edited.

---

## 2. Document dependency matrix

Documents are the artefacts that tasks produce and consume. The path column is the planned location under `LAST_SIGNAL_CHATTOGRAM/`, using the folders in canon section 9.

| Document | Planned path | Produced by task | Depends on documents | Needed by tasks |
|---|---|---|---|---|
| Canon brief | `CANON_BRIEF.md` | Owner input (exists) | none | 003, 018, 034, 035 |
| Decision Register entries DEC-003 to DEC-006 | `GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md` | 001 | Canon brief | 046, 055, 094 |
| Master plot | `01_STORY/MASTER_PLOT.md` | 003 | Canon brief, folder skeleton | 004, 005, 006, 008-012, 038, 077 |
| Lore | `01_STORY/LORE.md` | 004 | Master plot | 005 |
| Setting rules | `01_STORY/SETTING_RULES.md` | 005 | Master plot, Source register | 063 |
| Chapter outlines | `01_STORY/CHAPTER_OUTLINES.md` | 006 | Master plot, Character bibles | 007, 018, 022, 025, 055, 063 |
| Character bibles | `02_CHARACTER_BIBLE/*.md` | 008-012 | Master plot | 013, 014, 015, 023, 024, 078 |
| Backstories | `02_CHARACTER_BIBLE/BACKSTORIES.md` | 013 | Character bibles | 015 |
| Decision map | `05_BRANCHING_NARRATIVE/DECISION_MAP.md` | 018 | Chapter outlines | 019, 023, 065 |
| Variable specification | `05_BRANCHING_NARRATIVE/VARIABLES.md` | 019 | Decision map | 020, 023, 087, 089 |
| Ending model | `05_BRANCHING_NARRATIVE/ENDINGS.md` | 020 | Variable specification | 021, 025, 065 |
| Screenplay style guide | `03_SCREENPLAY/STYLE_GUIDE.md` | 022 | Chapter outlines | 023 |
| Prologue screenplay | `03_SCREENPLAY/PROLOGUE.md` | 023 | Canon brief, Decision map, Style guide, Variables, Character bibles | 024, 037, 072, 073, 078, 080, 083, 107 |
| Prologue dialogue | `03_SCREENPLAY/PROLOGUE_DIALOGUE.md` | 024 | Prologue screenplay | 078, 080, 083 |
| Chapter 07 screenplay | `03_SCREENPLAY/CHAPTER_07.md` | 025 | Canon brief, Character bibles, Decision map, Ending model, Prologue screenplay | 026, 074, 085, 086 |
| Patenga barks | `03_SCREENPLAY/PATENGA_BARKS.md` | 026 | Chapter 07, Patenga validation | none in register |
| Source register and licence register | `08_CHATTOGRAM_GEOGRAPHY/SOURCE_REGISTER.md` | 027 | Canon brief section 6 | 005, 028, 033 |
| Patenga extraction and coverage labels | `08_CHATTOGRAM_GEOGRAPHY/PATENGA_EXTRACT.md` | 028, 029 | Source register | 030 |
| Sensitive-site screen | `08_CHATTOGRAM_GEOGRAPHY/SENSITIVE_SITES.md` | 030 | Coverage labels | 031 |
| Patenga validation report | `08_CHATTOGRAM_GEOGRAPHY/PATENGA_VALIDATION.md` | 031 (verified by 032) | Coverage labels, Sensitive-site screen | 026, 041, 042, 043, 058, 062, 074, 079, 090, 108 (direct); 121 (through 108) |
| Canon-compliance checklist | `11_QUALITY_ASSURANCE/CANON_CHECKLIST.md` | 034 | Canon brief, Decision Register | 104, 105, 106 |
| Art bible | `07_ENVIRONMENT/ART_BIBLE.md` | 038 | Master plot, Character concepts | 039, 040, 041 |
| Palette rules | `07_ENVIRONMENT/PALETTE.md` | 039 | Art bible | 045, 065, 066, 097 |
| Slice scope | `04_GAMEPLAY/SLICE_SCOPE.md` | 055 | Canon brief, Chapter outlines | 014, 040, 047, 048, 056, 058, 063 |
| Core mechanics | `04_GAMEPLAY/CORE_MECHANICS.md` | 056 | Slice scope | 057, 059, 060, 064, 066, 081 |
| Combat design | `04_GAMEPLAY/COMBAT_DESIGN.md` | 059 | Core mechanics | 060, 061 |
| Technical budgets | `09_TECHNICAL_DESIGN/BUDGETS.md` | 049 | Engine selection, Platforms | 050, 054, 101, 118 |
| Engine and platform decisions | `09_TECHNICAL_DESIGN/ENGINE_DECISION.md` | 047, 048 | Slice scope | 049, 067, 093, 102 |
| Narrative systems technical design | `09_TECHNICAL_DESIGN/NARRATIVE_SYSTEMS.md` | 087 | Variables, Engine decision | 088, 096, 107 |
| Runtime specification | `09_TECHNICAL_DESIGN/RUNTIME_SPEC.md` | 088 | Narrative systems design | 092, 096, 098, 107, 113 |
| Cinematic shot lists | `06_CINEMATICS/PROLOGUE_SHOTS.md`, `06_CINEMATICS/CHAPTER_07_SHOTS.md` | 072, 074 | Prologue screenplay, Chapter 07, Patenga validation | 073, 075, 121 |
| Audio bible | `07_AUDIO_BIBLE/AUDIO_BIBLE.md` | 077 | Master plot, Engine decision | 079, 080, 081, 084, 085 |
| Production plan set | `10_PRODUCTION/*.md` | 128-132 | Decision Register | 133, 134, 135 |

**Document-level notes:**
- The Prologue screenplay (023) is a major hub: it feeds the prologue prototype, cinematics, voice, and music. A revision to it reopens 024, 072, 073, 078, 080, 083 and 107.
- The Patenga validation report (031) is a hub for the Patenga zone. Any change to its labels reopens 041, 042, 043, 058, 062, 074, 079 and 090.
- The Chapter 07 screenplay (025) and the ending model (020) must be changed together, under the rule in `GAME_STUDIO/MANAGEMENT/APPROVAL_MATRIX.md` (approved specification change, logged in the Decision Register).

---

### 2.1 Planned paths versus files found (2026-12-06)

The planned paths in the table above were written before the drafts. Most names differ. This table is the mapping used by section 10 of `TASK_REGISTER.md`. The planned paths are not changed here, because a rename is a decision for the owning department.

| Planned path (section 2) | File found | Match |
|---|---|---|
| `01_STORY/MASTER_PLOT.md` | `01_STORY/PLOT_STRUCTURE.md`, with `SYNOPSIS.md` and `STORY_OVERVIEW.md` | No single master plot file |
| `01_STORY/LORE.md`, `SETTING_RULES.md`, `CHAPTER_OUTLINES.md` | none | Missing |
| `02_CHARACTER_BIBLE/*.md` (five bibles) | same names | Yes |
| `02_CHARACTER_BIBLE/BACKSTORIES.md` | none | Missing |
| `05_BRANCHING_NARRATIVE/DECISION_MAP.md` | `DECISION_SYSTEM.md`, `BRANCHING_FLOWCHART.md` | Split |
| `05_BRANCHING_NARRATIVE/VARIABLES.md` | `NARRATIVE_VARIABLES.md` | Renamed |
| `05_BRANCHING_NARRATIVE/ENDINGS.md` | `ENDINGS.md` | Yes |
| `03_SCREENPLAY/STYLE_GUIDE.md` | none | Missing |
| `03_SCREENPLAY/PROLOGUE.md` | `PROLOGUE.md` | Yes |
| `03_SCREENPLAY/PROLOGUE_DIALOGUE.md` | `DIALOGUE_LIBRARY.md` (combined) | Combined |
| `03_SCREENPLAY/CHAPTER_07.md` | `CHAPTER_07_THE_LAST_SIGNAL.md` | Renamed |
| `03_SCREENPLAY/PATENGA_BARKS.md` | none | Missing |
| `08_CHATTOGRAM_GEOGRAPHY/SOURCE_REGISTER.md` | `MAP_DATA_SOURCES.md`, `MAP_LICENSE_AND_ATTRIBUTION.md` | Split |
| `08_CHATTOGRAM_GEOGRAPHY/PATENGA_EXTRACT.md`, `SENSITIVE_SITES.md` | none | Missing |
| `08_CHATTOGRAM_GEOGRAPHY/PATENGA_VALIDATION.md` | none. `MAP_QA_REPORT.md` is the producer's own check | Missing (task 031 not a validation report yet) |
| `11_QUALITY_ASSURANCE/CANON_CHECKLIST.md` | none. `QA_STANDARDS.md` exists | Missing |
| `07_ENVIRONMENT/ART_BIBLE.md` | same name | Yes |
| `07_ENVIRONMENT/PALETTE.md`, `04_GAMEPLAY/SLICE_SCOPE.md`, `CORE_MECHANICS.md`, `COMBAT_DESIGN.md` | none | Missing |
| `09_TECHNICAL_DESIGN/BUDGETS.md` (technical performance budgets, task 049) | none | Missing. Not the same file as `10_PRODUCTION/BUDGETS.md`, which is the financial budget |
| `09_TECHNICAL_DESIGN/ENGINE_DECISION.md` | none. `GAME_ENGINE_EVALUATION.md` is a desk study | Renamed; no decision made |
| `09_TECHNICAL_DESIGN/NARRATIVE_SYSTEMS.md`, `RUNTIME_SPEC.md` | none | Missing |
| `06_CINEMATICS/PROLOGUE_SHOTS.md`, `CHAPTER_07_SHOTS.md` | none. `OPENING_SEQUENCE.md` and `FINAL_SEQUENCE.md` exist | Renamed |
| `07_AUDIO_BIBLE/AUDIO_BIBLE.md` | `07_ENVIRONMENT/AUDIO_BIBLE.md` | Folder conflict (DEPARTMENT_RESPONSIBILITIES section 4) |
| `10_PRODUCTION/*.md` | same names | Yes |

## 3. Critical-path chains

The critical path is the longest chain of dependencies to the vertical-slice approval (task 124). Lengths are counted in tasks, from 001 to 124. Durations are not given here because they are ESTIMATE and depend on the team size in OD-01.

### CP-1: scope and engineering chain (16 tasks)
001 → 002 → 003 → 008 → 006 → 055 → 047 → 087 → 088 → 107 → 108 → 121 → 120 → 122 → 123 → 124

- Gate points: 001 (Decision Register), 055 (OD-05 and OD-08), 107 (OD-03 and Owner authorisation of prototype code), 120 (Studio Gate 5), 123 (Studio Gate 6).
- Any delay in 055 delays the whole vertical slice.

### CP-2: asset chain (16 tasks; parallel to CP-1 and equal in length to it)
001 → 002 → 003 → 008 → 006 → 055 → 047 → 049 → 050 → 051 → 108 → 121 → 120 → 122 → 123 → 124

- Shares 001 to 055 and 047 with CP-1.
- Node 051 is asset production and needs Owner authorisation after M1 exit. This is a planned gate, not a dependency on code.

### CP-3: cinematic and ending chain (16 tasks)
001 → 002 → 003 → 008 → 006 → 018 → 019 → 020 → 025 → 074 → 075 → 121 → 120 → 122 → 123 → 124

- Carries the Chapter 07 canon. Any change to the endings model (020) delays the Patenga final sequence (074, 075) and the integration step (121).
- Requires 032 (Patenga verification) as an input to 074, which joins CP-4.

### CP-4: geographic validation chain (near-critical, one step of float)
001 → 027 → 028 → 029 → 030 → 031 → 032 → 042 → 051 → 108

- Ten tasks to the Patenga build (108), against eleven for CP-1 and CP-2 to the same node. The float is one step.
- Blocked by OD-07 (geographic staffing) at 027. If the interim owner (WRK-CRE-05) is not confirmed, this chain cannot start.
- If task 032 returns less than VERIFIED for the Patenga zone, the slice needs the contingency path below.

### CM-0: documentation chain to M0 (10 tasks)
001 → 002 → 003 → 008 → 006 → 007 → 035 → 105 → 126 → 127

- Gate point: 105 (Studio Gate 5 for documentation).

### CP-5: revision cycle after QA FAILED (2026-12-06)
205 → 206 → 207 → 209 → 210 → 211 → 220 → 105 → 126 → 127

- Gate points: 205 (decision record, OD-14), 206 (one ending rule; NC-02), 207 (finale screenplay, CANON 5.0), 220 (QA re-review, Studio Gate 5), 126 (Studio Gate 6).
- Parallel to the chain: 217 → 218 and 219 (blocked by OD-12). Both feed 220.
- Blocked: 218 and 220 need the Section 19 criteria (RC-01). 219 and 220 need a named cultural reviewer (OD-12, cost MISSING).

### Contingency for CP-4
If 031 or 032 fails, 058 (exploration flow), 062 (design layer), and the Patenga build (108) are re-planned on the verified subset. The owner is asked to choose between (a) narrowing the zone, or (b) accepting a labelled gap for the slice. The choice is recorded in the Decision Register (137). No unverified area is shown as fact.

---

## 4. Summary of what gates what

| Gate | Tasks that must pass first | Milestone it opens |
|---|---|---|
| Documentation approved | 105, 125, 126 | M1 may start (specifications only) |
| Design freeze approved | 098 (with 097, 106) | M2 may start, subject to Owner authorisation of asset and code production |
| Prologue checkpoint (internal, inside M2) | 115, 116, 119 | M2 continues; no milestone change |
| Integrated slice playable | 121 (with 073, 075, 083, 084, 086, 108) | M2 exit; M3 may start (GR-2) |
| Slice QA validated | 120 (with 103, 114, 117, 118) | M3 exit; M4 may start (GR-3) |
| Vertical slice approved | 122, 123, 124 | M4 exit; M5 decision (GR-4, GR-5) |

## 5. Owner-decision blockers

| OD code | Tasks it blocks directly | Critical path affected |
|---|---|---|
| OD-01 | 134, 135 | none (planning only), but all durations depend on it |
| OD-02 | 046 | none |
| OD-03 | 094, 107 | CP-1 |
| OD-04 | 008 to 012 | CP-1 (via 006) |
| OD-05 | 055 | CP-1, CP-2 |
| OD-06 | 040 | none |
| OD-07 | 027, 136 | CP-4 |
| OD-08 | 055, 059 | CP-1 |
| OD-09 | 083, 086 | 121 (via 083 and 086) |
| OD-10 | 048, 102 | CP-2 (via 048 to 093) |
| OD-11 | 138 | none on the slice path, but blocks any public deploy |
| OD-12 | 037 | none on the slice path |
| OD-13 | 047 | CP-1, CP-2 |
</content>
