# REVISION LOG — 04_GAMEPLAY

**Owner of this log:** Chief Product Officer (EX-05).
**Trigger:** FAILED QA, `../11_QUALITY_ASSURANCE/FINAL_GDD_APPROVAL.md` (2026-12-06), section 4 (GP-01 to GP-10, GV-01 to GV-09).
**Status of this folder after revision:** UNDER REVIEW. Not QA-approved. Nothing here is COMPLETE. No decision in this log is entered in `GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md`. The entries below are proposals to EX-01.
**Not edited, by rule:** `03_SCREENPLAY/`, `05_BRANCHING_NARRATIVE/`, `CANON_BRIEF.md`, and all other folders.
**Baseline:** the pre-revision versions of the six gameplay files, as QA read them.
**Read before finalising:** `05_BRANCHING_NARRATIVE` as revised by DIR-03 (DECISION_SYSTEM sections 1.1 to 1.3; NARRATIVE_VARIABLES sections 2.6, 3 and 5; ENDINGS sections 1 and 2; BRANCHING_FLOWCHART; the 05 REVISION_LOG). `GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md` D-008 (Owner direction, finale). D-008 is consistent with `MISSION_DESIGN.md`, section 8, and adds nothing that contradicts it.

---

## 1. Files changed

| File | Change |
|---|---|
| `MISSION_DESIGN.md` | Rewritten (revision 2). Maps gameplay onto screenplay scene IDs and the DECISION_SYSTEM IDs. Adds the 12-unit scope (section 1), the Mission 5 realignment to screenplay C05, the M7 finale per Owner Directive 5.0 (section 8), and a routed-items list (section 9). Removed: the old decision IDs, the caveat choice, the tiffin requirement, the stepped TRUTH_DISCLOSED, the four-value relationships, the M7 ending rule, and the invented Source Checks. |
| `GAMEPLAY_DESIGN.md` | Loop unit changed to the scene block (section 3). Decision and variable references point to 05 (section 4.5). Session figures reconciled to 109 blocks (section 5). Finale statement added as section 6.1a. Section 6.5 corrected (the Prologue has no decision). Section 8 item 6 updated. Section 9.1 rewritten: 109 blocks, 12 units, 24-block slice, new kit table with coverage note, relative effort. The old kit table is removed. Section 9 vertical-slice bullet and section 10 items 1, 5 and 7 updated. |
| `PLAYER_SYSTEMS.md` | Section 8.1 variable table aligned to NARRATIVE_VARIABLES (0 to 10 scalars, derived TRUTH_DISCLOSED, seven live relationship pairs at −3 to +3, and the FORWARD_STANCE and AHANAF_PRIVACY flags). Section 6 rule 5: a Source Check result writes no persistent state. Section 8: decision IDs are MAJ and MIN, with D1 to D4 by label. |
| `INTERACTION_SYSTEMS.md` | Section 2.1: no option asks the player to say something false; the forward is fixed text. Section 3 intro: ten pairs, seven live. Section 3.2: Taisir's test points named by ID. Section 5.3: tiffin example replaced; the Ahanaf notebook memory marked open. Section 5.4: memory cap points to MISSION_DESIGN section 0. |
| `ACCESSIBILITY.md` | Section 4 example objects: the tiffin carrier and the relief desk are replaced by screenplay locations. Section 7 item 2: the marked-content list rewritten against screenplay blocks; the tiffin, the delayed message and the radio-log memory are removed. Section 7 item 5: no Chapter 05 memory is required. New item 5a: the Chapter 07 warning does not name the event, and the gentler form keeps the same cut. |
| `USER_INTERFACE.md` | Keyword-checked only (not read in full). No change made. It had no decision IDs, no variable values and no tiffin reference in the keyword check. The Quiet Hour objective line stays hidden by default. A full read is open (section 7). |
| `REVISION_LOG.md` | New. This file. |

---

## 2. GP resolutions (FINAL_GDD_APPROVAL section 4)

| ID | Finding | Resolution in 04 | Status |
|---|---|---|---|
| GP-01 (dup. NC-02) | Two ending rules: MISSION_DESIGN M7-D1 versus ENDINGS.md | MISSION_DESIGN has no rule of its own. It points to the ENDINGS.md resolver (section 1.2) and says the choices decide only the coda. 05 has since been revised by DIR-03: ENDINGS now matches the Owner Directive (section 2, codas as record). | 04 aligned. Screenplay alignment routed to DIR-04. |
| GP-02 | Four inventories with different IDs, and a fixed forward presented as a choice | One scheme in 04: MAJ-01 to MAJ-06 and MIN-01 to MIN-09 (DECISION_SYSTEM 1.1). D1 to D4 are registered plot-level decisions (1.2). The M2-D1 caveat is removed. The forward is fixed text (C02-08). | 04 aligned. |
| GP-03 | Mission 5 described different content from screenplay C05 | Mission 5 follows screenplay C05 (C05-01 to C05-12: flask, lanyard, MAJ-03, MIN-08). Tiffin removed from 04. The stock-room check is removed. CH05_RECONCILIATION_LOG has no required-memory entry, so none is claimed. | 04 aligned. Required-memory question routed to DIR-04. |
| GP-04 (flags) | Flags written but not read | 05 has removed CALLER_UNANSWERED, SELF_CHECK, QUEUE_SILENCE, NOTE_HELD, NAFEES_HANDLING, QUEUE_STATE and HEBA_INDEPENDENT (NARRATIVE_VARIABLES 3.2). The flags 04 names, FORWARD_STANCE and AHANAF_PRIVACY, are read by the resolver (ENDINGS 1.2). 04 invents no flag. Source Checks write nothing. | 04 clean. Re-check after 05 revision. |
| GP-05 (dup. NC-08) | D1 to D4 and "TRUST with the Cell" not in 05 | D1 to D4 are now registered (DECISION_SYSTEM 1.2) with their writes. 04 uses the labels. "TRUST with the Cell" is not used in 04. | Resolved in 05. 04 aligned. |
| GP-06 | Variable model mismatch (four values, three-step TRUTH) | PLAYER_SYSTEMS 8.1, INTERACTION_SYSTEMS 3 and the MISSION_DESIGN header aligned to NARRATIVE_VARIABLES section 2 (scalars 0 to 10, derived TRUTH_DISCLOSED, seven live pairs and three static pairs). | 04 aligned. |
| GP-07 | Rifle prop, assumption | Left as an ASSUMPTION in GAMEPLAY_DESIGN 6.3 and PLAYER_SYSTEMS 1. | Open. Owner. |
| GP-08 | 40 scenes versus 109 blocks | Scope set to 109 blocks in 12 mission units. Slice = 24 blocks (PRO and C01). Kit budget derived from screenplay LOCATION lines, in relative units, with no dates or headcount. The 40-scene figure is withdrawn in 04. | 04 aligned. 09 routed. Team size: owner. |
| GV-01 to GV-09 | Governance, roster, repository | Not 04 items. Out of scope. | Not in scope. |

---

## 3. Scope (GP-08) as set

- **Production scope:** 109 scene blocks (PRO 12, C01 12, C02 12, C03 12, C04 11, C05 12, C06 16, C07 10, END 12), in **12 mission units** (`MISSION_DESIGN.md`, section 1). Two more blocks are required by Owner Directive 5.0 (surge cut and signal-log card), so the total becomes 111 when they are written.
- **Mission units:** U00 PRO; U01 C01; U02 C02; U03 C03; U04 C04; U05 C05; U06A C06-01 to C06-08 (proposed split); U06B C06-09 to C06-16 (proposed split); U07 C07; U08 to U10 coda A, B, C (4 blocks each).
- **Prototype / vertical slice:** U00 and U01, **24 blocks**, Patenga-independent (no Patenga Sea Beach block). Its locations are in the Patenga coastal zone by screenplay LOCATION lines. Whether that zone is the DEC-006 slice area is for the owner (section 6).
- **Kit budget:** 16 kit pieces (6 large, 5 medium, 5 small). The slice uses 8 of them. The kit rows cover about 96 of 109 blocks; the 12 coda blocks are unassigned pending the DIR-04 rewrite.
- **Effort:** about 50 units for kit and about 218 for blocks (2 each), about 270 in total. The slice is about 72. These are relative units, estimates pending team size. The weights are an ASSUMPTION. EX-03 and DIR-08 convert them to person-days once the owner gives the team size.
- **Block length:** the 9 to 11 hour target implies about 5 to 6 minutes per block. The earlier 12 to 20 minute scene figure is withdrawn. RISK.

---

## 4. ID map (old 04 IDs to 05 IDs)

| Old ID (04 before revision) | Disposition |
|---|---|
| M0-D1 (morning rota) | Removed. No screenplay block. No inventory entry. |
| M1-D1 (the notice) | Screenplay D1 (C01-12), a registered plot-level decision (DECISION_SYSTEM 1.2). |
| M1-D2 (Heba's route) | MIN-03 (C01-02 and C01-07). |
| M2-D1 (caveat on the forward) | Removed. The forward is fixed (C02-08). |
| M2-D2 (Nafees's defence) | MIN-04 (C02-04). |
| M3-D1 (Taisir's private question) | MAJ-01 (C03-12). |
| M3-D2 (civilian promise) | Removed. |
| M4-D2 (release list) | Removed. Its screenplay counterparts are MAJ-02 (C04-07) and D4 (C04-08, plot-level). |
| M4-D3 (Heba's objective) | Removed. |
| M5-D1 (how Montasir speaks) | Folded into MAJ-03 (C05-08) routes. Speech options are conversation topics. |
| M5-D2 (tiffin carrier) | Removed (object not in screenplay). The screenplay object-based decision is MIN-08 (C05-08). |
| M6-D1 (confrontation with Taisir) | Removed as a decision. Conversation only (C06-09). |
| M6-D2 (disclosure) | MAJ-05 (C06-15). |
| M7-D1 (ending) | MAJ-06 (C07-10). Ending rule is ENDINGS.md. |
| M7-D2 (reconciliation) | Removed as a decision. Only MIN-09 (C07-05) is kept. |
| Source Checks 0 to 6 | Kept as Journal-only checks where the screenplay has a clue chain (C02-07, C03-03 to C03-06, C06-04 to C06-07). Checks on invented scenes (stop note, bridge, stock room, duplicate names, and the chain and account checks 5 and 6) are removed. None writes persistent state. |

---

## 5. Variable and flag alignment

- TRUTH_DISCLOSED: stepped (none, partial, full) to integer 0 to 10, derived (NARRATIVE_VARIABLES 2.5).
- CHARACTER_RELATIONSHIPS: four values to ten pairs. Seven are live (M–N, M–A, M–T, M–H, N–A, N–T, N–H) at −3 to +3. A–T, A–H and T–H are static text (NARRATIVE_VARIABLES 2.6).
- Scalars: range stated as 0 to 10 (NARRATIVE_VARIABLES 2.1 to 2.4), not ASSUMPTION.
- Flags FORWARD_STANCE and AHANAF_PRIVACY listed in 04 as resolver inputs (NARRATIVE_VARIABLES section 3.1).
- MISSION_DESIGN variable register replaced by a pointer to DECISION_SYSTEM 1.1 and 1.2 (writes) and NARRATIVE_VARIABLES sections 3 and 5 (reads).
- Source Check writes removed (05 has none).

---

## 6. Routed items (current, after the 05 revision)

Items that the 05 revision has already closed are not listed. The remaining items are:

**To DIR-03 (Creative Director), 05_BRANCHING_NARRATIVE:**
1. MIN-01 and MIN-07 keep a 12-second window (DECISION_SYSTEM section 4; BRANCHING_FLOWCHART line 128). 04 proposes "recorded when the player moves on", with no window that closes by itself. DIR-03 chooses one rule.
2. MIN-01 and MIN-05 are in the inventory but not placed in the screenplay. Decide placement or retirement.
3. DECISION_SYSTEM 1.2 places the D3 search route at "Chapter 03 scene 9". The screenplay places the decision at C03-07. Reconcile the reference.
4. DECISION_SYSTEM 1.3 (crosswalk) still has a column of M-IDs (M1-D1, M2-D1, M3-D2, M4-D2). 04 no longer uses them. Remove the column or mark it historical.

**To DIR-04 (Narrative Director), 03_SCREENPLAY:**
1. Confirm the Chapter 06 split (U06A C06-01 to C06-08; U06B C06-09 to C06-16). Proposed.
2. Add the **surge cut** (new block after C07-10) and the **signal-log card** (new block): four check-ins, three "confirmed loss", one "position not confirmed", no names. The text and the audio description must match and must not disambiguate. The total moves to 111.
3. Move the **final question** into Montasir's narration before the surge. C07-10 currently places it in the reflection. ENDINGS E-3 and the Owner Directive place it in narration.
4. Move the Patenga timing from dusk (C07-08 to C07-10, Day 18, 17:30 to 18:10) to the morning, as ENDINGS E-4 and the Owner Directive require. Or record the conflict for the owner.
5. Check ENDING_SCENES END-A-01 to END-C-04 against ENDINGS sections 3 to 5, which are now record-only. Check who is on the sand at the surge: C07-08 lists Sohel, and the Owner Directive and ENDINGS name four. The Owner Directive does not name Sohel either way, so route the choice to the owner.
6. Confirm whether C05-06 (flask) and C05-11 (lanyard) stage memory sequences. The screenplay has none.
7. Rename the screenplay's D5 label (C06-16) to MAJ-04, as DECISION_SYSTEM 1.3 asks.

**To EX-01 (CEO):**
1. Whether the Patenga coastal zone is the vertical-slice area under DEC-006. The slice (PRO and C01) is in that zone by LOCATION lines but contains no Patenga Sea Beach block.
2. Register proposals, not yet entered: **P-03** (one ending model: the ENDINGS resolver, with MISSION_DESIGN M7 aligned by reference), **P-14** (one decision inventory: DECISION_SYSTEM 1.1 and 1.2, and one variable model: NARRATIVE_VARIABLES), **P-15** (unread flags, now closed in 05 by removal; confirm), **P-16** (Chapter 05 canon: the screenplay, as in this revision), **P-17** (scope: 109 blocks in 12 units; the slice is 24 blocks; kit in relative units).

**To DIR-08 (Engineering Director) and EX-03 (COO), 09_TECHNICAL_DESIGN and 10_PRODUCTION:**
1. The 40-scene figure is superseded. Re-size from 109 blocks in 12 units. Sites: REQ-084 (SYSTEM_REQUIREMENTS line 179), TECHNICAL_ARCHITECTURE line 563, GAME_ENGINE_EVALUATION lines 42, 57 and 157.
2. Convert the relative kit units in `GAMEPLAY_DESIGN.md`, section 9.1, to person-days once the owner gives the team size.

**To the Owner:**
1. Team size (for the kit budget conversion).
2. Block length: the 9 to 11 hour target implies about 5 to 6 minutes per block. Confirm the target or accept a longer campaign.
3. Rifle prop (GP-07): keep as a cinematic prop, or remove.
4. The Patenga finale timing and the record-only coda rule are governed by Owner Directive 5.0 and D-008. DIR-04 applies them to 03.
5. The DEC-006 slice area (see EX-01, item 1).

---

## 7. Not verified in this revision

- **Screenplay reading:** I read the scene purposes and LOCATION lines for PRO, C01 to C05, and the C06 and C07 beat tables and location lines. I did not read the END blocks (END-A-01 to END-C-04), and I did not read the full text of any block. C02-07 and C02-09 purposes were truncated in my reads. Block counts for kit pieces are approximate.
- **USER_INTERFACE:** keyword-checked only. Not read in full.
- **Required memory:** the claim that no Chapter 05 memory is required rests on the absence of any memory block in C05 and on CH05_RECONCILIATION_LOG (which has no required-memory entry, and which has only flask and lanyard chain facts). It is not a full read of that log.
- **Relationship values:** the seven-live model is taken from NARRATIVE_VARIABLES 2.6 as revised. The pairs were not checked against the character bible.
- **Kit weights** (5, 3, 1 and 2) are an ASSUMPTION of relative effort, not a measurement.
- **Window rule:** the "moves on" rule is a proposal, not an agreed rule.
- **Decision register:** D-008 read. It is consistent with MISSION_DESIGN section 8. No other register entry was checked for LAST SIGNAL. I did not enter any register entry.
- **Other folders:** their claims are cited, not checked.

---

## 8. Revision 3: scene count 110, finale alignment, open items (2026-12-06)

- **Files changed:** `MISSION_DESIGN.md` (header, section 0 numbering, section 1 table and notes, section 2 Mission 7 and chapter-map row, section 3, section 7, section 8, section 9 routed items) and `GAMEPLAY_DESIGN.md` (section 5 session figures, section 9.1 scope, Patenga kit row, coverage note, vertical-slice count, open questions 1, 5 and 7). Nothing outside `04_GAMEPLAY/` was edited. Status: UNDER REVIEW, not QA-tested, not approved, nothing COMPLETE. Task records: LST-TSK-168 (QA FAILED, unchanged) and LST-TSK-228 (this log).
- **Scene count (checked).** The screenplay holds 110 blocks: PRO 12, C01 12, C02 12, C03 12, C04 11, C05 12, C06 16, C07 11, END 12. MISSION_DESIGN section 1 units sum to 110 (12, 12, 12, 12, 11, 12, 8, 8, 11, 4, 4, 4; checked by script). All live "109" counts in 04 now read 110, and the "111" projection is removed. Derived figures are recomputed: 22 to 37 hours at 12 to 20 minutes per block; 9 to 11 hours at 5 to 6 minutes per block; about 220 block units (110 at 2 units); 24 of 110 for the slice. Coverage: the kit rows account for about 97 of the 98 non-coda blocks (Patenga row now includes C07-11).
- **Earlier 04 entries** (sections 1 to 7) record 109 blocks and C07 = 10. They are history and were not rewritten.
- **Scope basis (Decision 2).** The scene count of the screenplay (110 blocks) as of the finale revision. The CPO decision that scope equals the screenplay is not yet recorded; routed to CPO for registration. Not stated as approved.
- **Finale (Decision 3).** C07-11 is the common finale: the final question in narration, the surge (sound and hard cut, no body), and the four-entry signal-log card (three CONFIRMED LOSS, one POSITION NOT CONFIRMED). Day 19, 21 March 2027, 05:40 to 05:52 is marked ASSUMPTION in the screenplay. C07-11 has no choice and no write. The surge and the card are part of C07-11, so no block is added. MISSION_DESIGN M7 takes its ending only from the single resolver in `ENDINGS.md` section 1. No M7 ending rule of its own remains in this folder. The M7-D1 text remains only as history: in section 2 (GP-01) and section 4 of this log, and in TASK_REGISTER records for LST-TSK-168 and 206.
- **Timing conflict, open.** The screenplay places C07-08 to C07-10 (arrival, recording, reply) at dusk on Day 18 (17:30 to 18:10). `ENDINGS.md` section 2 (beats 1 and 2) places them in the morning. The finale is on Day 19 in the screenplay. Not reconciled here. Routed to DIR-04 and DIR-03.
- **Three flags with no screenplay reader (open).** Identified as NAFEES_HANDLING, NOTE_HELD and HEBA_INDEPENDENT (the value of QUEUE_STATE). This identification is inferred from LST-TSK-213, which names these three as the finale flags awaiting a read site. NARRATIVE_VARIABLES 3.2 removed all flags in this group, and no gate, resolver input or numeric formula reads them. The screenplay still names them in text: C07-06 (QUEUE_STATE; HEBA_INDEPENDENT) and C07-09 (NOTE_HELD; NAFEES_HANDLING). No scene is invented. Routed to DIR-04 to remove the text, or to DIR-03 to give the flags a reader. Status: OPEN.
- **Not verified in this revision:** the C07-11 text against REQ-209 to REQ-214 (09 log, section 8); FINAL_SEQUENCE; ENDING_SCENES.
