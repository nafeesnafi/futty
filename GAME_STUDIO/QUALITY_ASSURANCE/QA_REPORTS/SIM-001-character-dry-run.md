# SIM-001 — Dry-run routing: "Create a new game character"

**Type:** Establishment test. **Produces no character.** No assets, code, or specs are changed.
**Execution mode:** Main-session role-play of each position, following `MANAGEMENT/WORKFLOW.md`. The 75 position agents are written to `.claude/agents/` but were not loadable in the establishment session, so no step below was executed by a position agent.
**Task ID:** SIM-001 (TASK_BOARD.md)
**Verdict:** QA FAILED on first review. Defects below were corrected; re-review is recorded in section 11.

## 1. CEO — interpret (EX-01)
- Desired outcome: a new character taken through concept, identity, personality, behaviour, and rig specification to an approved **character record**. Production is out of scope.
- Essential ambiguities: target game, character role, whether the character speaks, and whether it is player-controlled. These are not decided here.
- Assumption for the dry run only: an NPC that speaks. In a real run the CEO asks the Owner for the four items above first, because they change which departments are engaged.

## 2. COO — plan (EX-03)
| Task | Description | Depends on |
|---|---|---|
| T1 | Character brief (role, traits, story slot) | — |
| T2 | Character concept document | T1 |
| T3 | Personality profile | T1 |
| T4 | Backstory document | T1 |
| T5 | Concept art | T2 |
| T6 | Model identity sheet | T5 |
| T7 | Behaviour profile spec | T3 |
| T8 | Rig specification | T6 |
| T9 | Animation set | T8 |
| T10 | Voice brief (only if T1 confirms the character speaks) | T3, T4 |
| T11 | Integration into game (Engineering) | T6, T7, T9, T10 |
| T12 | QA verification of T1–T11 | T11 |
| T13 | Approvals and Owner report | T12 |

## 3. Departments selected (COO)
- **Engaged:** Creativity (T1 brief), Character Development (T2–T4, T6–T8), Art (T5), Narrative (T4 plot consistency, T10 dialogue source), Animation (T9), Engineering (T11), QA (T12).
- **Conditionally engaged:** Audio (T10) — only if T1 is approved with "speaks" = yes.
- **Not engaged:** Graphics (no task in the plan; T6 is an identity sheet owned by Character, and no engine-presentation work is planned). Creativity beyond T1 (no mechanics change).
- **Gating:** Animation starts only after T8 is `APPROVED`; Engineering only after T11's inputs are approved.

## 4. Task distribution (directors)
| Task | Director | Worker | Authorised check |
|---|---|---|---|
| T1 | DIR-03 Creative | WRK-CRE-01 Creative Strategist | Brief only; does not commit roadmap |
| T2 | DIR-07 Character | WRK-CHR-01 Character Concept Designer | Concept doc only |
| T3 | DIR-07 Character | WRK-CHR-03 Character Personality Developer | Does not write dialogue lines |
| T4 | DIR-07 Character | WRK-CHR-04 Character Backstory Writer; plot consistency checked with DIR-04 Narrative | Backstory must match Story Bible; Narrative owns plot |
| T5 | DIR-02 Art | WRK-ART-01 Concept Artist | Concept only; no production model |
| T6 | DIR-07 Character | WRK-CHR-02 Character Model Designer | Identity sheet; approved variants only |
| T7 | DIR-07 Character | WRK-CHR-05 Character Behavior Designer | Behaviour spec; no AI code |
| T8 | DIR-07 Character | WRK-CHR-06 Character Rigging Specialist | Rig spec; does not change appearance |
| T9 | DIR-06 Animation | WRK-ANI-03 Character Animator | Animation set; no personality logic changes |
| T10 | DIR-05 Audio | WRK-AUD-05 Voice Direction Specialist; dialogue text from WRK-NAR-03 Dialogue Writer via DIR-04 | Voice brief; does not alter dialogue text |
| T11 | DIR-08 Engineering | WRK-ENG-01 Gameplay Programmer, WRK-ENG-05 AI Programmer | Implements specs only |
| T12 | DIR-09 QA | WRK-QA-01 Functional Tester, WRK-QA-06 Regression Tester | Read-only on production |
| T13 | EX-05 CPO (creative and product), EX-02 CTO (T11), EX-01 CEO (integration) | — | Per APPROVAL_MATRIX.md |

Separation checks:
- Narrative writers do not change model identity.
- The Character Model Designer does not rig (T8 goes to Rigging).
- The Behavior Designer does not write AI code (T11 goes to AI Programmer).
- Concept art does not become the production model (T6 owns identity).

## 5. Dependencies
Chain: T1 → T2 → T5 → T6 → T8 → T9 → T11. T1 → T3 → T7 → T11. T1 → T4 and {T3, T4} → T10 → T11. T11 → T12 → T13.
No cycles. T9 waits for T8 `APPROVED`; T11 waits for T6, T7, T9, and T10 (or T10 marked not applicable with the reason "character silent").

## 6. Execution (simulated)
Not executed. Routing only; no output files were produced.

## 7. Review and QA (simulated)
- Step 7 (director review): would occur before each submission. Not performed.
- Step 8 (QA): in a real run, T12 would run Gate 1 (requirements), Gate 3 (technical), Gate 4 (integration), and Gate 5 (DIR-09 QA Director). Gates 2 and 6 are director and executive gates, not QA's. Not performed here; section 8 explains why each gate is marked as it is.
- Step 9 (approval): per APPROVAL_MATRIX.md. Not performed.

## 8. Gate status for SIM-001
| Gate | Status | Reason |
|---|---|---|
| 1 Requirement verification | Pending | Needs the Owner to confirm the four ambiguities in section 1 |
| 2 Department quality | Not applicable | No department deliverable exists |
| 3 Technical quality | Not applicable | No code or assets produced |
| 4 Integration quality | Not applicable | Nothing integrated |
| 5 Independent QA | Partial | Run by a read-only general-purpose agent, not by DIR-09. A DIR-09 review is still required. |
| 6 Executive approval | Not applicable | No deliverable to approve; establishment test only |

## 9. Step 10 — Owner report
**Not yet written.** No file exists in `PROJECT_MANAGEMENT/PROGRESS_REPORTS/` for this run. The Owner report will be written when the establishment closes, and it will state that routing was covered, nothing was executed, and no character was created.

## 10. Independent QA result (first review)
The read-only QA agent returned **FAIL** on A (ID typo), D (Graphics selected with no task; Audio gated on an assumption), E (T5 dependency mismatch), F (no Step 10; claim of execution), and G (gate and approval inconsistencies, including EX-02 missing from T11 approval). Each is corrected above.

## 11. Re-review (second independent QA)
Result: **FAIL on three points.**
1. Section 9 claimed a Step 10 report existed. Corrected above: not yet written.
2. Section 7 and section 8 disagreed on which gates T12 runs. Corrected above.
3. Gate 5 is not satisfied. The independent QA was run by a general-purpose agent, not the QA Director (DIR-09), because the position agents are not loadable in this session. This gate stays open until DIR-09 reviews the trace in a session where its agent is available.

Checks A–E and the Gate 6 and T11 approval fixes passed on re-review.

**SIM-001 status: REVISION REQUIRED.** It cannot reach QA PASSED in this session. Items 1 and 2 are fixed; item 3 needs DIR-09.
