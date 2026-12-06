# REVISION LOG — 05_BRANCHING_NARRATIVE

**Department:** Creativity and Innovation (Creative Director, DIR-03)
**Revision:** the revision cycle after the FAILED QA review (NARRATIVE_CONTINUITY_REPORT.md, 2026-12-06; FINAL_GDD_APPROVAL.md, 2026-12-06).
**Owner directive applied:** CANON_BRIEF 5.0 (2026-12-06, D-008): the Patenga finale is a sudden, shared death of Montasir, Taisir, Dr Heba and Ahanaf; the endings decide the record, not the fate.
**Status of every change:** UNDER REVIEW. Nothing here is approved, and no change is COMPLETE. DECISION_REGISTER entries are proposed only (section 6). This department does not write to the register.
**Files changed:** `DECISION_SYSTEM.md`, `NARRATIVE_VARIABLES.md`, `ENDINGS.md`, `BRANCHING_FLOWCHART.md`. This log is new. No other file was edited.

---

## 1. Findings addressed in this department's files

| Finding | Addressed by | Status after this revision |
|---|---|---|
| NC-02, GP-01 (one ending model) | ENDINGS.md section 1 is the single source of the rule. DECISION_SYSTEM MAJ-04, MAJ-05 and MAJ-06 item 8 and NARRATIVE_VARIABLES 2.3 now name the input only. The flowchart edges carry R1 to R5 labels only. PLOT D5 and SYNOPSIS section 9 are withdrawn as a model (routed, section 5). | Closed in this department's files. Open in PLOT, SYNOPSIS and MISSION_DESIGN (routed). |
| NC-08, GP-05 (D1 to D4 unregistered; "TRUST with the Cell" undefined) | D1 to D4 registered in DECISION_SYSTEM 1.2 with the eight items, using the screenplay's own option names. "TRUST with the Cell" removed (no Cell variable exists; the Cell's effects are not tracked). | Closed in this department's files. |
| GP-02 (four decision inventories disagree) | One inventory: DECISION_SYSTEM 1.1 (nine MIN, six MAJ). Crosswalk for D1 to D5 in 1.3. | Closed in this department's files. |
| GP-04 (flags written, not read) | Seven flag states removed (section 3.2). Three flags kept, each with a gate, resolver input or formula reader. | Closed in this department's files. Screenplay read sites still exist and are routed. |
| GP-06 (variable model conflict) | NARRATIVE_VARIABLES 2.5 and 2.6 are the model. Coda TRUTH bands made explicit. | Closed in this department's files. MISSION_DESIGN routed. |
| NC-01 and the owner directive (Ahanaf at the beach) | ENDINGS section 2 states that Ahanaf is present in every ending and is part of the group at the surge. Ending C no longer has Ahanaf absent. | Closed in this department's files. Screenplay and PLOT routed. |
| NC-14, NC-13 (Day 19 to 27 epilogue; CIN-END-C) | ENDINGS now has one finale and three records (no Day 19 to 27 epilogue). | Closed in this department's files. Screenplay and CIN-END-C routed. |
| CQ-5 (speaker of the final question) | The question is spoken by Montasir in narration before the surge, verbatim (CANON 5.0). ENDINGS E-3 is rewritten. | Closed in this department's files. Screenplay routed. |
| NC-19 (D1 labelled "only major decision") | DECISION_SYSTEM 1.1 and 1.2 say D1 to D4 are plot-level decisions, not MAJ or MIN. MAJ-01 remains the first MAJ. | Label settled here. Screenplay routed. |

---

## 2. Changes by file

### 2.1 ENDINGS.md
- **Section 1 (resolver).** Tables 1.1 to 1.4 are unchanged, so the 88-combination enumeration and the reachability results of the previous QA pass still hold. Changes: a note that section 1 is the single source; a new 1.5 (resolver runs after the finale beats, selects the coda only); fallback item 4 cites MIN-09 (a) and MAJ-06 (d) by ID; Chapter 01 added to the ACCOUNTABILITY sources (D1 told).
- **Section 2 (finale).** Rewritten as the common finale: morning arrival; recording in full; reply; the question spoken by Montasir in narration (verbatim); sudden sea surge; cut; the final card (four check-ins, three "confirmed loss", one "position not confirmed", no names); then the coda. Dusk and the Nafees-speaks-the-question placement are withdrawn.
- **Sections 3, 4, 5 (codas).** The earlier "final consequences" bullets (which had the four acting after the finale) are replaced by records: the statement on file, the public record, the review file, Ahanaf's reason on file, the unit file, the recording. Ending C has three record variants (C-1 DEFLECTED or SILENT; C-2 UNIT with KEPT and bond 2 or less; C-3 UNIT with EXPOSED), matching the resolver rules R5, R3 and R4. Last spoken lines are kept where they describe something done while alive. "You can still ask me" is removed, because it reads as Ahanaf surviving.
- **Section 6 (new).** Record summary table across A, B and C.
- **Section 7.** E-3 rewritten (question spoken by Montasir in narration). E-4 (morning) added. E-5 (surge, cut, card and four on the sand are identical) added.

### 2.2 DECISION_SYSTEM.md
- **Principles 1 and 2 amended.** The earlier "every choice writes at least one variable or flag" and "silence never writes zero" were contradicted by about a dozen "no write" entries (MIN-02 (c), MIN-03 (c), MIN-06 (c), MIN-07 (b), MIN-08 (c), MIN-09 (b) and (c), MAJ-06 (b) and (e), and others). The principle is now: an active option writes at least one variable or changes a declared threshold; a "no write" option changes only scene text and is allowed. Silence writes the consequence listed in its entry. **This amendment is a Creative Director change to the department's own rules and is flagged for the CPO's acceptance (section 5).**
- **New section 1.1 (inventory).** One table for MIN-01 to MIN-09 and MAJ-01 to MAJ-06, with writes, reads and later reads.
- **New section 1.2.** D1 to D4, with the eight items each.
- **New section 1.3.** Crosswalk for D1 to D5 and the nearest MISSION_DESIGN IDs (concept match only; not confirmed).
- **MIN-05.** Options (b) and (c) had no effect other than the flag SELF_CHECK, which nothing read. They are now "no write". Option (a) keeps ACCOUNTABILITY +1. The decision is not removed.
- **MIN-07.** Option (a) "take the line" had no write. It now writes CIVILIAN_TRUST +1 and M–H +1 (mirroring MIN-01 "civilian first"). This is a new write and a balance change, flagged for the CPO (section 5). QUEUE_SILENCE removed.
- **MIN-01.** CALLER_UNANSWERED removed. (c) keeps CIVILIAN_TRUST −1.
- **MIN-08.** NOTE_HELD removed. (b) keeps M–N +1.
- **MAJ-01.** PRIVATE_CONFESSION = SILENT removed (no reader). Option (d) keeps M–T −1. Option (b) discovery in Chapter 06 is written as TRUST −2.
- **MAJ-02.** QUEUE_STATE and HEBA_INDEPENDENT removed. (d) keeps CIVILIAN_TRUST −1 and M–H −2. The finale manner for Heba is "stands apart", and she is present (see 2.4).
- **MAJ-03.** NAFEES_HANDLING removed. All numeric writes kept.
- **MAJ-04.** TRUTH writes now carry "(derived)". Item 8 names the input only.
- **MAJ-05.** The default is KEPT (the separate UNDECIDED value is removed). Item 8 names the input only. Item 7 (b) now says Ahanaf's role at the finale is the same in every ending.
- **MAJ-06.** Item 1 now names the four members on the sand. Item 4 says the reply changes the words, not the people or the surge. Item 8 names the input only.
- **Section 4.** MAJ-06 has no timer. The finale has no timer.
- **Section 7.** A-1 note added (the screenplay's CH06 A-1 has already ruled it without a register entry; NC-04). Canon question 4 now states the morning surge and the screenplay's dusk as an open alignment.
- **Section 8.** Quality checks updated to the new rules.

### 2.3 NARRATIVE_VARIABLES.md
- **Section 1.** Rule 4 (flags): a flag is kept only if a resolver, a gate or a numeric formula reads it. Rule 5 (new): canon-required variables are read by declared thresholds. Rule 6: no cosmetic writes; section 5 is the reader index. Rule 1 names the finale as fixed by the owner directive.
- **Section 2.1 (TRUST).** The Up and Down lists now match the DECISION_SYSTEM table.
- **Section 2.2 (ACCOUNTABILITY).** Adds D1 told (+1). Gate thresholds are referred to ENDINGS 1.1, not restated.
- **Section 2.3 (TEAM_BOND).** The resolver boundary is referred to ENDINGS 1.2, not restated. Chapter 07 "held apart" is manner only.
- **Section 2.4 (CIVILIAN_TRUST).** Lists now match the table. Adds MIN-07 (a) and the D2 and D3 writes.
- **Section 2.5 (TRUTH_DISCLOSED).** **Coda bands changed.** The earlier single values (4, 6, 7, 10) overlapped once the queue correction was counted (for example, UNIT with the correction gives 7, which read as Ending A). The bands are now: A 7 to 10; B 6 to 7; C 4 to 5 (DEFLECTED or SILENT) and 9 to 10 (UNIT with EXPOSED). They are read by the coda text only, after the resolver.
- **Section 2.6 (pairs).** **Thresholds updated.** M–H ≤ −2 changed from "locks Heba out of the Chapter 07 scene" to "Heba stands apart in manner; she is present" (directive: the four are present and identical in every ending). Live pairs: M–N, M–A, M–T, M–H, N–A, N–T, N–H, each with a declared read. **Static pairs A–T, A–H and T–H removed from the live model** (no writer, no reader; they stay as text at their starting values; DIR-07 to confirm or remove).
- **Section 3.** Flags kept: FORWARD_STANCE, AHANAF_PRIVACY, PRIVATE_CONFESSION (values FULL, PARTIAL, DENIED). Section 3.2 lists the six removed flags and the decision each belonged to. Section 3.3 notes that D1 to D4 are not flags.
- **Section 5.** Replaced by a variable reader index (writers and readers per variable, pair and flag). It is checked against DECISION_SYSTEM 1.1 row by row.

### 2.4 BRANCHING_FLOWCHART.md
- Rewritten. Mermaid uses quoted labels, pipe-style edge labels (`-->|"R1"|`, `-.->|"saves"|`), no node named `end`, and no ≥ symbol. The finale is one node (FIN) feeding the resolver (RES), which feeds three coda nodes (A, B, C). D1 to D4 appear in their chapters. The gate and resolver labels point to ENDINGS.md; they do not restate it.
- The rendering note is honest: the diagram has not been rendered. QA must render it (Gate 5).

---

## 3. Flags and decisions removed or made readable

| Item | Count | Detail |
|---|---|---|
| Decisions removed | **0** | None had a flag as its only effect. |
| Flags removed | **6** (plus one value) | CALLER_UNANSWERED, SELF_CHECK, QUEUE_SILENCE, NOTE_HELD, NAFEES_HANDLING, QUEUE_STATE; value HEBA_INDEPENDENT of QUEUE_STATE. |
| Flags made readable | **0** | The kept flags (FORWARD_STANCE, AHANAF_PRIVACY, PRIVATE_CONFESSION) were already read by a gate, a resolver input or a formula. |
| Options whose only effect was a removed flag | **2** | MIN-05 (b) and (c), now "no write". |
| Options given a write | **1** | MIN-07 (a), CIVILIAN_TRUST +1 and M–H +1. |
| Pairs removed from the live model | **3** | A–T, A–H, T–H (no writer, no reader). |
| Pairs given a declared read | **4** | M–N, N–A, N–T, N–H. |

---

## 4. Checks run on these files

- **Resolver unchanged.** Rules R1 to R5, the gate table, the truth table and the fallback are as before. No write to TEAM_BOND, FORWARD_STANCE or AHANAF_PRIVACY was changed. So the 88-combination enumeration (FORWARD_STANCE 4 × AHANAF_PRIVACY 2 × TEAM_BOND 0 to 10) still maps every combination to one ending. Bond 2 and bond 3 are both still reachable (bond starts at 6, and MIN-09 and MAJ-06 (d) add to it).
- **NAMED is reachable.** ACCOUNTABILITY can reach 5 before MAJ-04 in one path: start 1, D1 told +1, MIN-04 wait +1, MIN-05 check +1, MAJ-01 full +2, MAJ-02 hold +1, MAJ-03 shared +1. The total is 8. This check is by arithmetic, not by QA enumeration.
- **Variables and flags.** Each live variable, pair and flag appears in NARRATIVE_VARIABLES section 5 with at least one writer and one reader. The DECISION_SYSTEM table (1.1) and NARRATIVE_VARIABLES section 5 agree on writers.
- **Names.** Only the forms Montasir Mustafa, Nafees Abrar, Dr Heba, Ahanaf Abrar and Taisir Mustafa appear. Taisir is "she" throughout.
- **Grep.** No file in this folder still uses the withdrawn flags, UNDECIDED, "dusk", "You can still ask me" or "TRUST with the Cell" in a live rule. The only mentions are in removal records.

---

## 5. Routed items (not changed in this department)

Each item names the owner and the file. Nothing below was edited by this department.

**To EX-05 (Chief Product Officer), for MISSION_DESIGN.md and the mission design:**
1. M7-D1 (lines 334 to 343) and the "Ending resolution rule": replace with a pointer to ENDINGS.md section 1. The current rule uses thresholds that differ from ENDINGS rows 5 and 8, and it sets TRUTH_DISCLOSED to "full" for B, where NARRATIVE_VARIABLES 2.5 gives 6 to 7 (NC-02, GP-01).
2. The Mission 7 Heba lock (M–H ≤ −2). Change to manner only, because the four are present in every ending (CANON 5.0).
3. Mission 7 scene 1 and scene 3 (families on the beach; Heba's challenge): align to the finale in ENDINGS section 2 (morning; the four present; no Day 19 to 27 epilogue).
4. Relationship model (GP-06): align the four-value "CHARACTER_RELATIONSHIPS" wording to NARRATIVE_VARIABLES 2.6.
5. MIN-07 (a) new write (CIVILIAN_TRUST +1, M–H +1). Accept or reject.
6. Decision crosswalk (DECISION_SYSTEM 1.3): M1-D1 is a concept match for D1; M4-D2 is a concept match for D4. Confirm or correct.
7. The MISSION_DESIGN count "three majors" (line 17): the decision system now has six MAJ. Align the mission text.
8. Chapter 05 (GP-03, tiffin memory): a separate decision for the CPO and the Narrative Director. This department has no role in it.

**To DIR-04 (Narrative Director), for 01_STORY and 03_SCREENPLAY:**
1. PLOT_STRUCTURE and SYNOPSIS section 9: D5 ("determines the ending") is withdrawn. Rename D5 to MAJ-04 and MAJ-05 (DECISION_SYSTEM 1.3). The ending model is ENDINGS.md section 1 (NC-02).
2. The finale time: CANON 5.0 says the morning of the unit's last signal. C07-09 is set at Day 18 17:50, dusk. PLOT beat 6 (Day 17 07:00). Align one time (NC-07, E-4).
3. Ahanaf at the finale: CANON 5.0 says he is present and part of the group in every ending. CHAPTER_07 C07-04 and line 29 say he is absent from the dawn group in every ending (NC-23). PLOT beat 4 says present in A and B. Align to CANON 5.0 (NC-01, NC-23).
4. The question: spoken by Montasir in narration just before the surge, verbatim (CANON 5.0). Remove "asked by Nafees" from the recording and from ENDING_SCENES (CQ-5, NC-25).
5. The Day 19 to 27 epilogue (ENDING_SCENES END-C-01, END-C-04, END-A-04): the finale is one scene, and the codas are records. The recording is not played twice (NC-14, NC-13).
6. Withdrawn flags. Remove the scene text that reads them, and do not add new reads: CALLER_UNANSWERED (Chapter 04 Heba's line), SELF_CHECK (Chapter 03 length), QUEUE_SILENCE (Chapter 05 Taisir's account), NOTE_HELD (Chapter 07 delivery order and C05-08's promise), NAFEES_HANDLING (Chapter 06 and 07 text), QUEUE_STATE (Chapter 07 civilian scene) and HEBA_INDEPENDENT (Heba's absence from the shore). Heba is present at the finale in every ending.
7. D1 to D4 names: the screenplay already uses TOLD / NOT TOLD, SQUAD ONLY / SQUAD AND AID GROUP, OFFICIAL / HEBA and JOINT / HEBA. Keep them. Replace "Option A" and "Option B" labels in CHAPTER_02 (lines 626 to 627) with the decision-system names.
8. The Chapter 01 "only major decision" label (CHAPTER_01 line 956) (NC-19).
9. CH05 F-30 and C05-09: D2 branch tags match the decision system. No change needed beyond item 7.

**To DIR-07 (Character Director), for 02_CHARACTER_BIBLE:**
1. Confirm or remove the static pairs A–T, A–H and T–H (NARRATIVE_VARIABLES 2.6).
2. Confirm the starting values of the live pairs and the declared scene-form reads for N–A, N–T, N–H and M–N (ASSUMPTION, NARRATIVE_VARIABLES 6.3).
3. The finale manner for Heba (stands apart) and the Chapter 06 reunion read (N–A ≤ 0). Check the bibles for any text that says Heba or Ahanaf may be absent from the finale (directive).

**To DIR-06 (Animation Director), for 06_CINEMATICS:**
1. CIN-END-C and the other ending triggers (NC-13): the finale is common. The cinematic triggers should be the record variants (ENDINGS sections 3 to 5), not a different finale.

**To EX-03 (COO):**
1. A TSK ID for this revision (GV-01). Until then, traceability is to this log.

**To EX-01 (CEO), for DECISION_REGISTER:** see section 6.

**To the Owner, if the Owner wants it:** the morning surge is a direct application of CANON 5.0. The final-card wording (four check-ins; "position not confirmed") and the question's placement are also from 5.0. ASSUMPTION A-1 (the private reason) is still open and needs the Owner's sign-off (P-06, P-22 in QA).

---

## 6. Proposed DECISION_REGISTER entries (proposed only; EX-01 enters them)

- **P-DIR03-01.** One ending model: ENDINGS.md section 1 is the rule. PLOT D5 and MISSION_DESIGN M7-D1 are withdrawn as models. (Proposed by DIR-03 with DIR-04 and EX-05; closes NC-02 and GP-01 in this department's files.)
- **P-DIR03-02.** Plot-level decisions D1 to D4 are registered in DECISION_SYSTEM 1.2 with the screenplay's option names; "TRUST with the Cell" is removed. (NC-08, GP-05.)
- **P-DIR03-03.** Withdrawn flags: CALLER_UNANSWERED, SELF_CHECK, QUEUE_SILENCE, NOTE_HELD, NAFEES_HANDLING, QUEUE_STATE (and the HEBA_INDEPENDENT value). Read sites in the screenplay to be removed by DIR-04. (GP-04; P-15.)
- **P-DIR03-04.** The principle amendment in DECISION_SYSTEM principles 1 and 2: "no write" options are allowed. (Requires CPO acceptance, see section 5.)
- **P-DIR03-05.** Static pairs A–T, A–H and T–H removed from the live model, pending DIR-07. (GP-06; P-14.)
- **P-DIR03-06.** MIN-07 (a) gains CIVILIAN_TRUST +1 and M–H +1. (Requires CPO acceptance.)
- **P-DIR03-07.** Coda TRUTH bands replace the single values (NARRATIVE_VARIABLES 2.5).
- **P-DIR03-08.** The Patenga finale: morning; the question spoken by Montasir in narration; sudden surge, not shown; common final card; three records as codas. Per CANON 5.0 (D-008). (Owner directive; the register entry should cite D-008.)
- **P-DIR03-09.** M–H ≤ −2 becomes manner only at the finale; Heba is present in every ending.

---

## 7. Not done

- No Mermaid rendering. The flowchart is checked by reading only (Gate 5, QA).
- No DECISION_REGISTER entry was written (this department does not write to the register).
- No file in 03_SCREENPLAY and no file in 04_GAMEPLAY was changed.
- No gate threshold was changed in the resolver. The gate values (ACCOUNTABILITY 5 and 6) appear in DECISION_SYSTEM and ENDINGS 1.1. Those are gate values; the rule is in ENDINGS 1.2.
- The numeric values are design targets for playtest (NARRATIVE_VARIABLES 6.1).
- The rule "every active option writes" is amended, not met everywhere. Options marked "no write" are now allowed by rule (section 2.2).

---

## 8. Append: DIR-04 (Narrative Director) timing alignment

- **Changed file:** `ENDINGS.md`, section 2 beats 1, 2, 3 and 4, and assumption E-4. The arrival (17:30), the recording (17:50) and the reply (18:10) are at dusk on Day 18, per CHAPTER_07 C07-08 to C07-10. The question and the surge are at dawn on Day 19 (05:40 to 06:10), per C07-11. The "morning arrival" wording is withdrawn.
- **Not changed:** DECISION_SYSTEM.md. It does not name the finale day. Its note at line 302 (surge in the morning, screenplay at dusk) is now stale; the Narrative Director's routed note stands for the screenplay owner to confirm.
- **Register basis:** D-009 (finale time) and D-008 (finale).
- **Status:** UNDER REVIEW. Not QA-approved.
