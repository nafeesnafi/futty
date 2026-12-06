# PROJECT STATUS: LAST SIGNAL: CHATTOGRAM

**Last updated:** 2026-12-06
**Overall status: NOT APPROVED. QA FAILED. Returned to IN PROGRESS.**

This package is a documentation set. It is not a playable game, and no code, art, or audio assets have been produced.

## 1. Gate status (from 11_QUALITY_ASSURANCE)

| Gate | Result | Source |
|---|---|---|
| 1 Requirement compliance | FAIL | REQUIREMENT_COMPLIANCE_REPORT.md. The owner's Section 19 acceptance criteria are not in the repository, so the check used proxy criteria. |
| 2 Narrative consistency | FAIL | NARRATIVE_CONTINUITY_REPORT.md: 2 critical, 8 high. |
| 3 Geographic accuracy | CONDITIONAL PASS | GEOGRAPHIC_VALIDATION_REPORT.md. Two landmark rows (LM-007, LM-019) are labelled VERIFIED but their extent is missing. |
| 4 Gameplay coherence | FAIL | FINAL_GDD_APPROVAL.md section 4. Ending resolution in MISSION_DESIGN contradicts ENDINGS.md. |
| 5 Technical feasibility | FAIL | FINAL_GDD_APPROVAL.md. Scope mismatch: about 40 authored scenes in engineering and gameplay vs 109 scene blocks in the screenplay. |
| 6 Cultural authenticity | BLOCKED | CULTURAL_VALIDATION_REPORT.md. No Bangladeshi cultural reviewer is named. This gate cannot pass without one. |
| 7 Independent approval | FAIL | QA has not passed. |

Overall verdict: **FAILED**. The full QA verdict is in `11_QUALITY_ASSURANCE/FINAL_GDD_APPROVAL.md`.

## 2. Owner decisions required before revision can close

1. **Ending model (NC-02, critical).** One rule for how the ending is chosen, applied consistently across PLOT_STRUCTURE, ENDINGS and MISSION_DESIGN M7.
2. **Ahanaf's presence at the Ending C beach (NC-01, critical).** Decide whether he is present at the final sequence in each ending.
3. **Ahanaf's injury, place and clip source (NC-21, NC-22).** The character bible conflicts with the story files. Owner or Narrative Director to choose one.
4. **Scope (GP-08).** About 40 authored scenes in engineering and gameplay vs 109 screenplay scene blocks. Decide the production scope.
5. **Chapter 5 canon (GP-03).** Chapter 5 was reconciled with chapters 6–7 at the fact level, but routed items remain open (CH05_RECONCILIATION_LOG.md).
6. **Azan clue (FP-04).** The clue in chapter 1 conflicts with CINEMATIC_BIBLE.md.
7. **Gorilla Bahini host and publication (DEC-004; D-007).** Whether the narrative mode lives in the host game, and whether the studio folder and OpenStreetMap-derived data are published with the site.
8. **Commit 091532d authority (RC-02).** Ruling needed on the earlier commit that changed the project's scope.
10. **Narrator frame (new, critical for D-008).** Montasir's narration is written from after the events in about 20 places (for example CHAPTER_02 line 165 "I've replayed it", CHAPTER_03 line 333 "I have been asked, since", CHAPTER_05 "I have read the line a great many times since", CHAPTER_04 C04-10/11 "since the loss", PROLOGUE line 638 "I've never told her"). Under the finale directive the narrator dies at Patenga, so these lines imply survival. Options: (a) narration is a notebook kept up to the morning of the surge, with no retrospective tense; (b) narration is the recovered unit signal log; (c) remove retrospective narration. Narrative Director recommends (a). Not yet edited.
11. **Section 19 acceptance criteria.** The owner's full criteria must be placed in the repository so Gate 1 can be checked verbatim.

## 3. Open items that are not owner decisions
- **Cultural reviewer.** A named Bangladeshi cultural reviewer is required before any release (Gate 6).
- **Native-speaker review** of romanised Bangla lines listed in DIALOGUE_LIBRARY.md.
- **Landmark verification.** Ten of 21 landmark rows are unverified; no area is fully VERIFIED. Road geometry is MISSING (Overpass and Geofabrik were unreachable).
- **Routed narrative items** listed in CH05_RECONCILIATION_LOG.md: thermos colour in C06-12, recording length (2:14 vs about 3 minutes), Shahana's status wording in C07-04, rumour resolution.
- **Missing task-board IDs.** Most documents have no TSK identifier yet (COO to assign).
- **Missing decision-register entries.** Project decisions DEC-003 to DEC-006 are defined in CANON_BRIEF.md section 10 but are not yet in the studio's DECISION_REGISTER.md.
- **Geographic research position** is missing from the studio roster (interim owner used).
- **PDF version** of the GDD is not generated.
- **Budget document** (BUDGETS.md) is expected by the production plan and does not exist.

## 4. What is complete as a draft (UNDER REVIEW, not approved)
- Story: 01_STORY (5 files).
- Character bibles: 02_CHARACTER_BIBLE (6 files).
- Screenplay: 03_SCREENPLAY (prologue, chapters 1–7, endings, dialogue library).
- Gameplay: 04_GAMEPLAY (6 files).
- Branching: 05_BRANCHING_NARRATIVE (4 files).
- Cinematics: 06_CINEMATICS (5 files).
- Environment and audio: 07_ENVIRONMENT (5 files).
- Geography research: 08_CHATTOGRAM_GEOGRAPHY (8 files plus evidence).
- Technical design: 09_TECHNICAL_DESIGN (4 files).
- Production plan: 10_PRODUCTION (5 files).
- QA reports: 11_QUALITY_ASSURANCE (6 files).

## 5. Next step
Owner decisions in section 2, then one revision cycle by the responsible departments, then QA re-review of the failed gates. Gate 3 and Gate 6 must also be closed before any approval.
