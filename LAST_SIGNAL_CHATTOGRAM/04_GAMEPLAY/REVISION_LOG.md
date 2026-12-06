# REVISION LOG — 04_GAMEPLAY

**Owner of this log:** Chief Product Officer (EX-05).
**Trigger:** FAILED QA, `../11_QUALITY_ASSURANCE/FINAL_GDD_APPROVAL.md` (2026-12-06), section 4 (GP-01 to GP-10, GV-01 to GV-09).
**Status of this folder after revision:** UNDER REVIEW. Not QA-approved. Nothing here is COMPLETE. No decision in this log is entered in `GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md`. The entries below are proposals to EX-01.
**Not edited, by rule:** `03_SCREENPLAY/`, `05_BRANCHING_NARRATIVE/`, `CANON_BRIEF.md`, and all other folders.
**Baseline:** the pre-revision versions of the six gameplay files, as QA read them.

---

## 1. Files changed

| File | Change |
|---|---|
| `MISSION_DESIGN.md` | Rewritten (revision 2). Maps gameplay onto screenplay scene IDs and the DECISION_SYSTEM IDs. Adds the 12-unit scope (section 1), the Mission 5 realignment, the M7 finale per Owner Directive 5.0 (section 8), a routed-items list (section 9). The old decision IDs, caveat choice, tiffin requirement, stepped TRUTH_DISCLOSED, four-value relationships, the M7 ending rule, and the invented Source Checks are removed. |
| `GAMEPLAY_DESIGN.md` | Loop unit changed to the scene block (section 3). Decision and variable references point to 05 (section 4.5). Session figures reconciled to 109 blocks (section 5). Finale statement added as section 6.1a. Section 6.5 corrected (the Prologue has no decision). Section 8 item 6 updated. Section 9.1 rewritten: 109 blocks, 12 units, 24-block slice, new kit table, relative effort. Old kit table removed. Section 10 items 1 and 5 updated, item 7 added. Vertical-slice bullet in section 9 updated. |
| `PLAYER_SYSTEMS.md` | Section 8.1 variable table aligned to NARRATIVE_VARIABLES (0 to 10 scalars, derived TRUTH_DISCLOSED, ten pairs at −3 to +3, FORWARD_STANCE and AHANAF_PRIVACY flags). Section 6 rule 5: Source Check results write no persistent state. Section 8: IDs are MAJ and MIN. |
| `INTERACTION_SYSTEMS.md` | Section 2.1: no option asks the player to say something false; the forward is fixed text. Section 3 intro: ten pairs. Section 3.2: Taisir's test points named by ID. Section 5.3: tiffin example replaced; the Ahanaf notebook memory marked open. Section 5.4: memory cap points to MISSION_DESIGN section 0. |
| `ACCESSIBILITY.md` | Section 3 example objects no longer include the tiffin carrier, and the relief desk is replaced by screenplay locations. Section 7 item 5: no Chapter 05 memory is required. New item 5a: the Chapter 07 warning does not name the event, and the gentler form keeps the same cut. |
| `USER_INTERFACE.md` | Checked. No change needed. It has no decision IDs, no variable values, and no tiffin reference. The Quiet Hour objective line stays hidden by default. |
| `REVISION_LOG.md` | New. This file. |

---

## 2. GP resolutions (FINAL_GDD_APPROVAL section 4)

| ID | Finding | Resolution in 04 | Status |
|---|---|---|---|
| GP-01 (dup. NC-02) | Two ending rules: MISSION_DESIGN M7-D1 versus ENDINGS.md | MISSION_DESIGN no longer has its own rule. It points to the ENDINGS.md resolver (section 1.2) and says the choices decide only the coda. The 05 side (ENDINGS, DECISION_SYSTEM, PLOT D5) is not edited by me. | 04 aligned. 05 routed. |
| GP-02 | Four inventories with different IDs and a fixed forward presented as a choice | One scheme in 04: MAJ-01 to MAJ-06, MIN-01 to MIN-09. Removed the M2-D1 caveat. The forward is fixed (C02-08). | 04 aligned. D1 to D4 routed. |
| GP-03 | Mission 5 described different content from screenplay C05 | Mission 5 follows screenplay C05 (C05-01 to C05-12: flask, lanyard, MAJ-03, MIN-08). Tiffin removed from 04. Stock-room check removed. | 04 aligned. Required-memory question routed. |
| GP-04 | Flags written but never read | 04 invents no persistent flag. Source Checks write no persistent state. The flags 04 still names (FORWARD_STANCE, AHANAF_PRIVACY) are read by the resolver in ENDINGS.md. Unread-flag removal in 05 is routed to DIR-03. | 04 clean. 05 routed. |
| GP-05 (dup. NC-08) | D1 to D4 and "TRUST with the Cell" not in 05 | D1 to D4 named by screenplay label and marked UNMAPPED wherever they appear. "TRUST with the Cell" is not used in 04. | Open. Routed to DIR-03 and DIR-04. |
| GP-06 | Variable model mismatch (four values, three-step TRUTH) | PLAYER_SYSTEMS 8.1, INTERACTION_SYSTEMS 3, and the MISSION_DESIGN header aligned to NARRATIVE_VARIABLES section 2. | 04 aligned. |
| GP-07 | Rifle prop, assumption | Left as an ASSUMPTION in GAMEPLAY_DESIGN 6.3 and PLAYER_SYSTEMS 1. Still open. | Open. Owner. |
| GP-08 | 40 scenes versus 109 blocks | Scope set to 109 blocks in 12 mission units. Slice = 24 blocks (PRO and C01). Kit budget derived from screenplay LOCATION lines, in relative units, with no dates or headcount. The 40-scene figure is withdrawn in 04. | 04 aligned. 09 routed. Team size: owner. |
| GV-01 to GV-09 | Governance, roster, repository | Not 04 items. Out of scope for this revision. The GV-06 status of LM-005 is not used in 04. | Not in scope. |

---

## 3. Scope (GP-08) as set

- **Production scope:** 109 scene blocks (PRO 12, C01 12, C02 12, C03 12, C04 11, C05 12, C06 16, C07 10, END 12), in **12 mission units** (`MISSION_DESIGN.md`, section 1). Two more blocks are required by Owner Directive 5.0 (surge cut and signal-log card), so the total becomes 111 when they are written.
- **Mission units:** U00 PRO; U01 C01; U02 C02; U03 C03; U04 C04; U05 C05; U06A C06-01 to C06-08 (proposed split); U06B C06-09 to C06-16 (proposed split); U07 C07; U08 to U10 coda A, B, C (4 blocks each).
- **Prototype / vertical slice:** U00 and U01, **24 blocks**, Patenga-independent (no Patenga Sea Beach block). Its locations are in the Patenga coastal zone by screenplay LOCATION lines. Whether that zone is the DEC-006 slice area is for the owner (see section 6).
- **Kit budget:** 16 kit pieces (6 large, 5 medium, 5 small). The slice uses 8 of them. Relative effort: about 50 units for kit, about 218 for blocks (2 each), about 270 in total. The slice is about 72 units. Estimate only; weights ASSUMPTION; to be converted to person-days by EX-03 and DIR-08 once the owner gives the team size.
- **Block length:** the 9 to 11 hour target implies about 5 to 6 minutes per block. The earlier 12 to 20 minute scene figure is withdrawn. RISK.

---

## 4. ID map (old 04 IDs to 05 IDs)

| Old ID (04 before revision) | Disposition |
|---|---|
| M0-D1 (morning rota) | Removed. No screenplay block. No inventory entry. |
| M1-D1 (the notice) | Screenplay D1 (C01-12). **UNMAPPED.** |
| M1-D2 (Heba's route) | MIN-03 (C01-02 and C01-07). |
| M2-D1 (caveat on the forward) | Removed. The forward is fixed (C02-08). |
| M2-D2 (Nafees's defence) | MIN-04 (C02-04). |
| M3-D1 (Taisir's private question) | MAJ-01 (C03-12). |
| M3-D2 (civilian promise) | Removed. |
| M4-D2 (release list) | Removed. Its screenplay counterparts are MAJ-02 (C04-07) and screenplay D4 (C04-08, **UNMAPPED**). |
| M4-D3 (Heba's objective) | Removed. |
| M5-D1 (how Montasir speaks) | Folded into MAJ-03 (C05-08) routes. Speech options are conversation topics. |
| M5-D2 (tiffin carrier) | Removed (object not in screenplay). The screenplay object-based decision is MIN-08 (C05-08). |
| M6-D1 (confrontation with Taisir) | Removed as a decision. Conversation only (C06-09). |
| M6-D2 (disclosure) | MAJ-05 (C06-15). |
| M7-D1 (ending) | MAJ-06 (C07-10). Ending rule is ENDINGS.md. |
| M7-D2 (reconciliation) | Removed as a decision. Only MIN-09 (C07-05) is kept. |
| Source Checks 0 to 6 | Kept as Journal-only checks where the screenplay has a clue chain (C02-07, C03-03 to C03-06, C06-04 to C06-07). Checks on invented scenes (stop note, bridge, stock room, duplicate names, the 5 and 6 "chain" and "account") are removed. None writes persistent state. |

---

## 5. Variable and flag alignment

- TRUTH_DISCLOSED: stepped (none, partial, full) to integer 0 to 10, derived (NARRATIVE_VARIABLES 2.5).
- CHARACTER_RELATIONSHIPS: four values to ten pairs, −3 to +3 (NARRATIVE_VARIABLES 2.6).
- Scalars: range stated as 0 to 10 (NARRATIVE_VARIABLES 2.1 to 2.4), not ASSUMPTION.
- Flags FORWARD_STANCE and AHANAF_PRIVACY listed in 04 as resolver inputs (NARRATIVE_VARIABLES section 3).
- MISSION_DESIGN variable register replaced by a pointer to NARRATIVE_VARIABLES section 5.
- Source Check writes removed (05 has none).

---

## 6. Routed items

**To DIR-03 (Creative Director), 05_BRANCHING_NARRATIVE:**
1. Assign IDs to screenplay D1 (C01-12), D2 (C02-08), D3 (C03-07), D4 (C04-08), or confirm they are absorbed (GP-05, P-14).
2. Place or retire MIN-01 (the outage answer order; the screenplay fixes the 23:30 call as unanswered) and MIN-05 (metadata check; not in the screenplay).
3. Timer: MIN-01 and MIN-07 use a 12-second window (`DECISION_SYSTEM.md`, section 4). 04 proposes "recorded when the player moves on". DIR-03 chooses one rule.
4. Rules that take Heba or Ahanaf off the beach (MAJ-02 option d and its HEBA_INDEPENDENT flag; MAJ-05 consequences; the M–H ≤ −2 lock in NARRATIVE_VARIABLES 2.6). The Owner Directive says all four are present in every ending.
5. ENDINGS.md: the coda rules. Ahanaf alive at the beach in ENDING A, B and C (sections 3.4, 4.2, 5.2 and 5.4), the question spoken by Nafees in the recording (section 2.4 and E-3), and dusk versus the morning surge. The Owner Directive supersedes these.
6. Unread flags (GP-04): NOTE_HELD, NAFEES_HANDLING, QUEUE_SILENCE, CALLER_UNANSWERED, SELF_CHECK, QUEUE_STATE, HEBA_INDEPENDENT. Confirm each reader in 03, or remove the write (P-15).
7. Required memory: whether any Chapter 05 object (flask, lanyard) is a required memory.

**To DIR-04 (Narrative Director), 03_SCREENPLAY:**
1. Confirm the Chapter 06 split (U06A C06-01 to C06-08; U06B C06-09 to C06-16). Proposed.
2. Add the **surge cut** (new block after C07-10) and the **signal-log card** (new block). Four check-ins, three "confirmed loss", one "position not confirmed", no names. The text and the audio description must match and must not disambiguate. The total moves to 111.
3. Move the **final question** into Montasir's narration immediately before the surge. It is currently in the reflection of C07-10, and ENDINGS.md has it in the recording. Verbatim wording is unchanged.
4. Reconcile the finale time. The Owner Directive places the surge on the morning the last signal is due. C07-08 to C07-10 are at dusk on Day 18.
5. Rewrite the coda blocks END-A-01 to END-C-04 as the record only, without the four people on the sand (Owner Directive 5.0). Each coda is branched by the resolver.
6. No block before the surge may state or imply that any of the four will not survive (`MISSION_DESIGN.md`, section 8).
7. Chapter 05 required-memory question (above).
8. Ask the owner whether C05-06 (flask) and C05-11 (lanyard) should stage memory sequences.

**To EX-01 (CEO):**
1. Whether the Patenga coastal zone is the vertical-slice area under DEC-006. The slice (PRO and C01) is in that zone by LOCATION lines but contains no Patenga Sea Beach block.
2. Register proposals for entry, not yet entered: **P-03** (one ending model: the ENDINGS resolver, with MISSION_DESIGN M7 aligned by reference), **P-14** (one decision inventory: MAJ and MIN, plus D1 to D4 placement, and one variable model: NARRATIVE_VARIABLES), **P-15** (unread flags: read sites or removal), **P-16** (Chapter 05 canon: the screenplay, as in this revision), **P-17** (scope: 109 blocks in 12 units; the slice is 24 blocks; kit in relative units).

**To DIR-08 (Engineering Director) and EX-03 (COO), 09_TECHNICAL_DESIGN and 10_PRODUCTION:**
1. The 40-scene figure is superseded. Re-size from 109 blocks, 12 units. Sites: REQ-084 (SYSTEM_REQUIREMENTS line 179), TECHNICAL_ARCHITECTURE line 563, GAME_ENGINE_EVALUATION lines 42, 57 and 157.
2. Convert the relative kit units in `GAMEPLAY_DESIGN.md`, section 9.1, to person-days once the owner gives the team size.

**To the Owner:**
1. Team size (for the kit budget conversion).
2. Block length: the 9 to 11 hour target implies about 5 to 6 minutes per block. Confirm the target or accept a longer campaign.
3. Rifle prop (GP-07): keep as a cinematic prop, or remove.
4. Timing of the finale (section 6, item 4 above), and Owner Directive 5.0 governs the coda content.
5. The DEC-006 slice area (EX-01, item 1 above).

---

## 7. Not verified in this revision

- I read the scene purposes and LOCATION lines for all screenplay blocks, and the full content of the Chapter 06 and Chapter 07 scene lists. I did not read the full text of each block. Block counts for kit pieces are approximate.
- C06 location counts are approximate.
- The kit weights (5, 3, 1 and 2) are an ASSUMPTION of relative effort, not a measurement.
- No file outside 04 was edited. Other folders' claims are cited, not checked.
- The 12-second window and the "moves on" rule are a proposal, not an agreed rule.
