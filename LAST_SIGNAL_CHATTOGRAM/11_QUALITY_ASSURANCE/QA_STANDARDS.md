# QA STANDARDS: LAST SIGNAL: CHATTOGRAM

**Department:** Quality Assurance (QA Director, DIR-09, reporting to EX-01)
**Scope of this QA pass:** Gate 1 (requirements), Gate 2 (narrative consistency), Gate 4 (gameplay coherence), Gate 5 (technical feasibility), Gate 7 (independent approval status).
**Not reviewed in this pass:** Gate 3 (geographic accuracy) and Gate 6 (cultural authenticity). Both are recorded as NOT REVIEWED. Either one blocks approval on its own.
**Review date:** 2026-12-06
**Task-board ID:** none. `GAME_STUDIO/PROJECT_MANAGEMENT/TASK_BOARD.md` contains no entry for LAST SIGNAL: CHATTOGRAM (see FINAL_GDD_APPROVAL.md, finding GV-01).
**Status of this document:** QA working standard. It states criteria only. It is not an approval of any deliverable.

---

## 1. Authority and independence

- QA reads the folder `LAST_SIGNAL_CHATTOGRAM/` and writes only to `11_QUALITY_ASSURANCE/` (CANON_BRIEF section 9; constitution section 3, rule 3).
- QA does not fix content. Every finding names an owner (department and position ID). Fixes go back through the owning director.
- QA does not approve its own work and does not approve department work as final. Executive approval (EX-05 for narrative and gameplay, EX-02 for technical, EX-01 for integration) is a separate gate (studio Gate 6).

## 2. Gate mapping (brief numbering versus studio numbering)

The canon brief (section 8) defines seven gates. The studio's `GAME_STUDIO/MANAGEMENT/QUALITY_GATES.md` defines six. QA uses the brief's numbers in its reports and maps them as follows.

| Brief gate (CANON_BRIEF s.8) | Studio gate (QUALITY_GATES.md) | Checked by this QA pass | Notes |
|---|---|---|---|
| 1. Requirement compliance | 1. Requirement Verification | Yes | Owner acceptance criteria (Section 19) were not available. See REQUIREMENT_COMPLIANCE_REPORT.md. |
| 2. Narrative consistency | 2. Department Quality (narrative part) | Yes | Cross-document continuity, names, timeline, plants, endings. |
| 3. Geographic accuracy | (no studio equivalent) | No, NOT REVIEWED | 08_CHATTOGRAM_GEOGRAPHY is independent and reviewed by QA. A separate QA pass is required. |
| 4. Gameplay coherence | 3. Technical Quality (design part) and 4. Integration | Yes | Mission design, decision system, variables, failure states. |
| 5. Technical feasibility | 3. Technical Quality (engineering part) | Yes | 09_TECHNICAL_DESIGN, traceability, host-code claims. |
| 6. Cultural authenticity | (no studio equivalent) | No, NOT REVIEWED | Needs a cultural reviewer. A separate QA pass is required. |
| 7. Independent approval | 5. Independent QA | Yes | Records what has and has not been verified. |
| (not a QA gate) | 6. Executive Approval | No | Owned by the executives (APPROVAL_MATRIX.md). |

## 3. Gate criteria applied

### Gate 1: Requirement compliance (PASS only if all apply)
1. Every file in the owner file structure exists (counts per folder, and names where the owner has given them).
2. Every owner acceptance criterion is traceable to evidence. Where the criterion text is not available, the criterion is recorded as UNVERIFIED and Gate 1 cannot be a clean PASS.
3. Brief sections 0 to 8 are respected: fictional story, real city, no copyrighted material, no operational military detail, no invented geography, no forced humour in tragic scenes, honest status labels, the approved story canon, the permanent names, the chapter names, the three endings, at least three decisions that change the outcome, and the six persistent variables.
4. Every scene in `03_SCREENPLAY` has the 15 mandatory fields in order.

### Gate 2: Narrative consistency (PASS only if all apply)
1. Names: the five permanent names are used throughout. No previous name (Samira, Samirah, Chowdhury as a character name, Choudhury, Chaudhury, Lieutenant Samira) appears outside the explicit "previously" note in CANON_BRIEF section 3. "Ahanf" does not appear. The missing character is "Ahanaf".
2. Gender: Taisir is a woman in every file. Pronouns and address are checked. Male pronouns or male address forms applied to Taisir are a defect.
3. Relationships: shared surnames carry no assumed kinship (DEC-005). Relationship values agree across files.
4. Timeline: day and date mapping (Day n = n + 2 March 2027, ASSUMPTION) and key timestamps agree between TIMELINE.md, PLOT_STRUCTURE.md, SYNOPSIS.md and the screenplay.
5. Events: each fixed event (forward at 23:52 Day 6, Nafees lost Day 11, Ahanaf found alive Day 13, recording delivered Chapter 07) appears in the same form in every file that mentions it.
6. Twists T1 to T9 are each foreshadowed by a plant that appears in an earlier chapter than the landing chapter, and the plant has the content the twist needs (not only the P-ID tag).
7. Endings: the resolver in ENDINGS.md is total (every input combination maps to exactly one ending) and every ending is reachable. Each ending reflects the decisions that feed it.

### Gate 4: Gameplay coherence (PASS only if all apply)
1. Missions are implementable: each mission has objectives, a scene sequence, and failure states that route back to the main line.
2. The Quiet Hour (Chapter 05, Mission 5) has no punishing failure state, no game-over, no reload prompt and no hard timer.
3. Every decision writes at least one variable or flag, and that variable or flag is read later (DECISION_SYSTEM principle 1; NARRATIVE_VARIABLES rule 5).
4. There is one authoritative decision inventory and one authoritative ending resolver. Competing versions are a defect.
5. Variable deltas for each decision agree across SYNOPSIS.md, DECISION_SYSTEM.md and NARRATIVE_VARIABLES.md.
6. At least three decisions change the outcome (canon section 5).

### Gate 5: Technical feasibility (PASS only if all apply)
1. Claims about existing host code (`games/`, `api/`, `index.html`) are checked against the files. Each claim is cited.
2. Every requirement traces to a design file, and most of the cited sections exist (sampled, not checked exhaustively).
3. Scope (authored scene count, content volume) is sized consistently with the screenplay and gameplay documents.
4. Dependencies that are open (for example DEC-004, the engine choice) are stated honestly and are not treated as resolved.

### Gate 7: Independent approval status
1. Each verified item is listed with its evidence. Each unverified item is listed as UNVERIFIED.
2. No deliverable is marked COMPLETE or APPROVED by this review.
3. Gate 7 is PASS only when this QA review itself passes. If any gate in this review is FAILED, Gate 7 is recorded as FAILED.

## 4. Severity scale for findings

| Severity | Meaning | Effect on approval |
|---|---|---|
| CRITICAL | Contradicts owner canon, or two authoritative sources give incompatible behaviour for a player-facing outcome (for example, how an ending is chosen). | Blocks approval. Must be resolved and re-verified. |
| HIGH | Factual contradiction between documents on a story-facing or design-facing fact, a missing governance record, or a scope mismatch that makes the plan unfeasible as written. | Blocks approval of the gate concerned. |
| MEDIUM | Inconsistency with limited blast radius, or an open item that a later gate will need. | Must be listed as an open revision. Does not block by itself. |
| LOW | Drafting artefact, wording, or formatting. | Fix when convenient. |
| OBSERVATION | Not a defect. A ruling is requested, or a fact is recorded for the record. | No fix required unless the ruling goes against it. |

## 5. Verdict scale

Per gate and per criterion:
- **PASS:** the criterion was checked and met, with evidence cited.
- **PARTIAL:** part of the criterion was met. The unmet part is stated.
- **FAIL:** the criterion was checked and not met.
- **NOT REVIEWED:** the criterion was outside this pass. It is not a pass.
- **UNVERIFIED:** the criterion could not be checked because its source was not available.

Overall:
- **PASSED:** every gate in this QA pass is PASS, and the gates not reviewed have been reviewed by QA.
- **FAILED:** at least one gate in this pass is FAIL. The deliverable returns to IN PROGRESS (TASK_MANAGEMENT.md, side state `QA FAILED`).

Status words used for deliverables follow `GAME_STUDIO/MANAGEMENT/TASK_MANAGEMENT.md`: NOT STARTED, ASSIGNED, IN PROGRESS, UNDER REVIEW, QA PASSED, APPROVED, COMPLETED, with side states QA FAILED and REVISION REQUIRED.

## 6. Method and limits (stated for honesty)

- Mechanical checks were run as scripts, stored in the session scratchpad, not in the project. Scene-field check: all 109 scene blocks in `03_SCREENPLAY/*.md` were parsed. Scene-ID list and counts were generated from the `SCENE ID:` lines.
- Ending resolver: all 88 input combinations (4 stances x 2 privacy states x 11 bond values) were enumerated against the ENDINGS.md section 1.2 rules.
- Name sweeps: regex sweeps over every project file (excluding `08_CHATTOGRAM_GEOGRAPHY/evidence/`, which is raw OSM data). Pronoun checks used line-level regex and were then read by hand. They are not a full read of every line.
- Cross-document checks: plants, twists, variable reads and writes, and timestamps were checked with grep plus targeted reading.
- Read in full: `05_BRANCHING_NARRATIVE/ENDINGS.md`, `DECISION_SYSTEM.md`, `NARRATIVE_VARIABLES.md`, `01_STORY/PLOT_STRUCTURE.md`, `02_CHARACTER_BIBLE/TAISIR_MUSTAFA.md`, `02_CHARACTER_BIBLE/AHANAF_ABRAR.md` (added on the second pass), `03_SCREENPLAY/VOICE_FIX_LOG.md`, the Chapter 05 reconciliation log, and `04_GAMEPLAY/MISSION_DESIGN.md` Mission 5 and the ending-resolution sections (lines 221 to 262 and 334 to 343).
- Read only at the cited lines (grep plus targeted reading): the Chapter 05 and Chapter 07 scenes cited in findings. C05-02, C05-03 and C05-07 were not re-read in full, and the death-off-screen statement (NARRATIVE_CONTINUITY_REPORT 2.9) rests on the log. Also sampled, not read in full: CHAPTER_02 to CHAPTER_04 and CHAPTER_06 beyond the cited scenes, ENDING_SCENES.md beyond the cited scenes, the cinematics, the environment bibles, the audio bible, DIALOGUE_LIBRARY, the production files, and most of 08_CHATTOGRAM_GEOGRAPHY. Any statement about these files is limited to what is cited.
- The owner directive (Section 19 and the file tree in PROJECT_STATUS.md) is not present in the repository. The checks against it are limited to the brief and the assignment text. See REQUIREMENT_COMPLIANCE_REPORT.md.
