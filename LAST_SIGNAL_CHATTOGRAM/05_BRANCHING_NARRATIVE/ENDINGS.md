# ENDINGS — LAST SIGNAL: CHATTOGRAM

**Department:** Creativity and Innovation (Creative Director, DIR-03), 05_BRANCHING_NARRATIVE
**Status:** UNDER REVIEW — pending independent QA (Gates 1–6). Not COMPLETE.
**Companion files:** `DECISION_SYSTEM.md` (decisions), `NARRATIVE_VARIABLES.md` (variables), `BRANCHING_FLOWCHART.md` (structure).
**Canon basis:** `../CANON_BRIEF.md` sections 2, 4, 5 and **5.0 (owner directive, 2026-12-06, D-008)**. Section 5.0 governs the finale and supersedes earlier ending canon where they conflict.

**What this file is.** Section 1 is the only statement of the ending rule. Every other file points here. Section 2 is the finale, which is the same in every ending. Sections 3 to 5 are the three codas. A coda is the record that exists afterwards: what the public, the unit file and the people who remain say about the four people on the sand, and about the forwarding. The codas do not show the four after the finale. They decide the record, not the fate (CANON_BRIEF 5.0).

---

## 1. The ending rule (single source)

The ending is decided once, after the Patenga reply (MAJ-06), by a resolver over three inputs:

- **FORWARD_STANCE** (NAMED, UNIT, DEFLECTED, SILENT). Set by MAJ-04 in Chapter 06 and raised, never lowered, by MAJ-06 in Chapter 07.
- **AHANAF_PRIVACY** (KEPT, EXPOSED). Set by MAJ-05 in Chapter 06.
- **TEAM_BOND** (0–10). Accumulated from Chapters 01, 03, 05 and 07.

ACCOUNTABILITY is not a direct input. It decides whether MAJ-04 and MAJ-06 can raise the stance. It reaches the ending only through the stance.

### 1.1 Accumulated gates

| Gate | Read at | Requirement | Source of the ACCOUNTABILITY behind it |
|---|---|---|---|
| NAMED statement completed | MAJ-04, Chapter 06 | ACCOUNTABILITY ≥ 5 | Chapter 01 (D1 told), Chapter 02 (MIN-04 Wait, MIN-05 Check), Chapter 03 (MAJ-01 Full), Chapter 04 (MAJ-02 Hold), Chapter 05 (MAJ-03 Shared) |
| Raise DEFLECTED or SILENT to UNIT | MAJ-06, Chapter 07 | ACCOUNTABILITY ≥ 5 | As above, plus MIN-09 if taken |
| Raise UNIT to NAMED | MAJ-06, Chapter 07 | ACCOUNTABILITY ≥ 6 | As above, plus MIN-09 and MAJ-06 (d) if taken |

A player who has been honest in several chapters reaches the gates without a single "good" choice being decisive. A player who has been silent in most places does not reach them, and that is recorded as a path, not a judgement.

### 1.2 Resolver rules (applied in order)

| Rule | Condition | Ending |
|---|---|---|
| R1 | FORWARD_STANCE = NAMED | **A — THE TRUTH** |
| R2 | FORWARD_STANCE = UNIT AND AHANAF_PRIVACY = KEPT AND TEAM_BOND ≥ 3 | **B — THE BROTHERHOOD** |
| R3 | FORWARD_STANCE = UNIT AND AHANAF_PRIVACY = KEPT AND TEAM_BOND ≤ 2 | **C — THE SILENCE** |
| R4 | FORWARD_STANCE = UNIT AND AHANAF_PRIVACY = EXPOSED | **C — THE SILENCE** |
| R5 | FORWARD_STANCE = DEFLECTED or SILENT | **C — THE SILENCE** |

The table is total. Every combination of the three inputs maps to exactly one ending, because FORWARD_STANCE is single-valued and each rule for UNIT tests privacy and then bond in a fixed order.

### 1.3 Truth table for mixed states

| # | FORWARD_STANCE | AHANAF_PRIVACY | TEAM_BOND | ACCOUNTABILITY (at MAJ-04/06) | Rule | Ending | Note |
|---|---|---|---|---|---|---|---|
| 1 | NAMED | KEPT | 7 | 8 | R1 | A | Full admission; the private reason stays private. Ahanaf is present and chooses silence about it. |
| 2 | NAMED | EXPOSED | 2 | 6 | R1 | A | The admission is complete and the cost to Ahanaf is accepted and shown. Harshest version of A. |
| 3 | NAMED, stopped short (ACC 4) | KEPT | 6 | 4 | R2 | B | Recorded as UNIT. The player sees the halt. Brotherhood holds because the stance is UNIT. |
| 4 | UNIT | KEPT | 3 | 5 | R2 | B | Boundary: bond of exactly 3 is B. Fragile brotherhood. |
| 5 | UNIT | KEPT | 2 | 6 | R3 | C | Verified account given; the unit's bond does not hold. |
| 6 | UNIT | EXPOSED | 9 | 5 | R4 | C | The private reason is used as cover for a unit-level statement. Ahanaf's distance is the centre of the record. |
| 7 | DEFLECTED | KEPT | 9 | 5 | R5 | C | Deflection holds; the team is close to him but the public record is his silence. |
| 8 | SILENT | KEPT | 9 | 9 | R5 | C | Silence at MAJ-04 and no MAJ-06 gate taken. High accountability in private does not, by itself, raise the public stance. |
| 9 | SILENT, raised at MAJ-06 (a) | KEPT | 6 | 5 | R2 | B | MAJ-06 (a) gate met (ACC ≥ 5) raises SILENT to UNIT. |
| 10 | UNIT, MAJ-06 (c) old line | KEPT | 5 | 6 | R2 | B | The old line cannot lower UNIT. BOND −1 only. |
| 11 | DEFLECTED, MAJ-06 (a) gate failed (ACC 4) | KEPT | 6 | 4 | R5 | C | The gate for raising DEFLECTED is ACC ≥ 5; recorded as (b). |
| 12 | UNIT, MAJ-06 (a) gate failed (ACC 5, needs 6 for NAMED) | KEPT | 4 | 5 | R2 | B | UNIT cannot be raised to NAMED below 6. |
| 13 | DEFLECTED, bond declined at both Chapter 07 options | KEPT | 2 | 3 | R5 | C | No stance is raised; C is the stance outcome. |
| 14 | UNIT, both Chapter 07 bond options declined, from BOND 2 at arrival | KEPT | 2 | 4 | R3 | C | The only route from a verified account to C without privacy exposure. See fallback 4. |

Rows 3, 9, 10, 12 and 14 show that a single line in Chapter 07 cannot flip an ending alone. The raise is always conditional on accumulated ACCOUNTABILITY, and the bond options are conditional on what the player has done with the unit before.

### 1.4 Fallback rule (overlapping or borderline conditions)

1. **Precedence.** When conditions overlap, precedence is stance, then privacy, then bond. The stance decides the branch. Privacy decides within UNIT. Bond decides within UNIT and KEPT.
2. **Boundary values.** A TEAM_BOND of exactly 3 is B. A TEAM_BOND of exactly 2 is C in the UNIT and KEPT case. Ties are never resolved by a hidden random roll; the resolver is deterministic.
3. **Stopped short.** A NAMED choice made below the MAJ-04 gate is recorded as UNIT. It is not counted as NAMED for the resolver, and it cannot be raised to NAMED except through the MAJ-06 gate at ACC ≥ 6.
4. **Good-faith protection.** No good-faith path ends in C by fallback. A player who (i) gives the verified account, (ii) keeps Ahanaf's private reason private, and (iii) takes at least one of the two Chapter 07 bond options (MIN-09 (a) or MAJ-06 (d)), ends in B. The only fallback into C from UNIT is the case in row 5 and row 14: the bond has been allowed to fall to 2 and both Chapter 07 bond options have been declined. The Chapter 07 scene is written so that Taisir and Heba each ask the unit to speak when TEAM_BOND is at or below 2 on arrival, so the player is offered two chances to restore it before the resolver runs.
5. **Exposure is not automatically C.** EXPOSED with NAMED is A, because the admission is complete. EXPOSED with UNIT is C, because the private reason was used as cover for a partial statement. Both are shown with the cost to Ahanaf.
6. **No hidden fourth ending.** The resolver never produces a state that is not one of A, B or C.

### 1.5 When the resolver runs

The resolver runs once, after the finale beats and before the coda (section 2, beats 6 and 7). It selects the coda only. It never changes the finale's beats, the people on the sand, or the sea surge. The gates in 1.1 are the only places an earlier choice can reach the stance.

---

## 2. The finale (common to every ending)

The finale is not branched. The beats below are the same in all three endings. The reply in beat 3 changes its words. The codas in sections 3 to 5 change the record afterwards.

**Who is there.** Montasir, Taisir, Dr Heba and Ahanaf are at Patenga Sea Beach in every ending. Ahanaf is present at the beach in all three endings, and he is part of the group at the surge. Nafees died in Chapter 05 and is not at the beach. No variable changes who is on the sand.

1. **Arrival, dusk on Day 18 (17:30, C07-08).** Montasir walks down to the sand alone. The unit comes in small groups. The four members listed above are on the sand. The evening is ordinary. A storm warning is one line of background radio among other lines. No character reads it as a sign, and the scene does not foreshadow what happens next.
2. **The recording.** At dusk on Day 18 (17:50, C07-09), Nafees's recording is played from Montasir's phone, as the Chapter 07 script writes it. The recording is delivered in every ending.
3. **The reply (MAJ-06).** At dusk on Day 18 (18:10, C07-10), Montasir speaks, or does not. The words depend on the stance and the MAJ-06 gate (DECISION_SYSTEM MAJ-06). The beats do not change. If the player chose (e), the recording plays to the sea and the scene moves on.
4. **The question.** On the dawn of Day 19 (05:40 to 06:10, C07-11), Montasir speaks it in narration, once, before the surge. The words are verbatim from CANON_BRIEF section 4:

   > "When the war ends, who takes responsibility for the stories it leaves behind?"

5. **The surge.** A sudden sea surge at the shoreline, during a storm warning, on the morning the unit's last signal is meant to go out. It is an accident of nature and timing, not an attack. No operational detail is given. The camera does not show bodies. The scene cuts before anything is shown, and it does not dwell on who is harmed.
6. **The final card.** After the cut, the unit's signal log is shown. It is identical in every ending. It lists four check-ins. Three are marked "confirmed loss." One is marked "position not confirmed." Nobody is named. The card shows nothing else. The hint is ambiguous by design.
7. **The coda.** The coda for the chosen ending plays after the card (sections 3 to 5). It is the record. It does not show any of the four after the cut.

**Rules for every coda.** A coda does not say that any of the four is confirmed lost, and it does not resolve the "position not confirmed" entry. A coda refers to the log only as the card shows it. A coda describes documents and public statements, not scenes with the four people alive after the surge.

---

## 3. Ending A — THE TRUTH (coda: the record)

### 3.1 Trigger
Rule R1 (FORWARD_STANCE = NAMED). Reached by MAJ-04 (a) at ACCOUNTABILITY 5 or more, or by MAJ-06 (a) raising UNIT to NAMED at ACCOUNTABILITY 6 or more.

### 3.2 What Montasir did while alive
He named the forwarding in the morning statement, in his own words, before the review made him (MAJ-04 a). He decided what the record says about Ahanaf's reason (MAJ-05 a or b, KEPT; or c, EXPOSED).

### 3.3 The reply and the last line
At the reply, Montasir says, in his own voice:

"I sent it before I checked it. I was wrong, and I was the one who was wrong. I'm not going to make either of those things smaller."

If AHANAF_PRIVACY is EXPOSED, Ahanaf says nothing for a while and then says, "You already said it. Now let me say the rest." He stays at the edge of the group. The surge follows the question.

### 3.4 The coda (the record)
The record that plays after the card is a set of documents, read in order:

1. **The public statement.** The morning statement is on file, in Montasir's own words, with his name on it.
2. **The public record.** The investigation's findings and the fabrication are published. The fabrication is public, the forwarding is attributed to him by name, and the record reads TRUTH_DISCLOSED 7 to 10 (NARRATIVE_VARIABLES 2.5).
3. **The review file.** The file records the forwarding and the statement. It has no outcome line. The review was open on the morning of the surge.
4. **Ahanaf's reason.** If KEPT: "The reason is withheld at the request of the person concerned." If EXPOSED: the reason is on file, and beside it the file records that he was the one who asked for the rest to be said.
5. **The unit file.** It lists the four check-ins as the final card shows them. The file is not closed.
6. **The recording.** Nafees's recording is in the file in full.

### 3.5 What the player understands about the question
The stories a war leaves behind are answered for by the people who told them, in the first person and in public, while the people they hurt are still there to hear. Responsibility is not a file or a statement by the institution. It is a sentence a person says with their name on it. The record keeps the sentence.

### 3.6 Emotional note
Hard and clean. The record is not triumphant. It holds the true sentence and its cost, and it does not soften either.

---

## 4. Ending B — THE BROTHERHOOD (coda: the record)

### 4.1 Trigger
Rule R2 (FORWARD_STANCE = UNIT, AHANAF_PRIVACY = KEPT, TEAM_BOND 3 or more). Also reached by a NAMED choice stopped short at MAJ-04 (recorded as UNIT), and by SILENT or DEFLECTED raised to UNIT at MAJ-06.

### 4.2 What Montasir did while alive
He gave the verified account at unit level (MAJ-04 b). He kept Ahanaf's private reason out of every statement (MAJ-05 a, or b with M–A at 1 or above).

### 4.3 The reply and the last line
At the reply, Montasir says, in the unit's voice:

"The unit sent an unchecked recording. That was our mistake and we answered for it in the room where it was made. The part that's mine, I've said to the people who need to hear it. The rest of it belongs to Ahanaf, and I'm not going to hand it to anyone else."

Taisir speaks next, for the unit: the unit will answer for what it sent and will not make anyone a hero to cover it.

### 4.4 The coda (the record)
1. **The verified statement.** On file: "The unit forwarded an unverified recording. The error was ours to fix, and it is fixed." Montasir's own part is recorded in the unit file, as he stated it to the review. The public text does not name him alone.
2. **The unit's account.** Signed by Taisir Mustafa as commander.
3. **Ahanaf's reason.** The file says it is withheld.
4. **The public record.** The fabrication, the unit's forwarding and, if MAJ-02 (a) was taken, the published queue correction are public. The record reads TRUTH_DISCLOSED 6 to 7 (NARRATIVE_VARIABLES 2.5).
5. **The unit file.** It lists the four check-ins as the final card shows them. The file is not closed.
6. **The recording.** Nafees's recording is in the file in full. It is the record's centre, and the unit's account quotes its last request.

### 4.5 What the player understands about the question
Responsibility is shared between the people who acted and the institutions that failed to check. The stories a war leaves behind belong, in part, to the people who lived them, and their private lives are not public property. The one who made the mistake must answer for it, but he does not have to turn his friends into evidence to do so.

### 4.6 Emotional note
Careful and scarred. The record protects a friend's privacy and tells the public the true error. What it protects costs something real, and the record does not pretend it does not.

---

## 5. Ending C — THE SILENCE (coda: the record)

Ending C has three record variants. The resolver chooses one of them by rule. Each uses the same finale.

### 5.1 Trigger
- **Rule R5** (FORWARD_STANCE = DEFLECTED or SILENT): variant C-1.
- **Rule R3** (FORWARD_STANCE = UNIT, AHANAF_PRIVACY = KEPT, TEAM_BOND 2 or less): variant C-2.
- **Rule R4** (FORWARD_STANCE = UNIT, AHANAF_PRIVACY = EXPOSED): variant C-3.

### 5.2 What Montasir did while alive
He deflected at MAJ-04 (c), or stayed silent (d), or gave a verified account while the team's bond had fallen to 2 or less (C-2), or made a unit-level statement that used Ahanaf's private reason as cover (C-3).

### 5.3 The reply and the last line
- **C-1, DEFLECTED.** Montasir says the unit's line, "The recording circulated through an unknown channel. The unit acted in good faith," and stops before the end of the sentence. He hears the old phrase in his own voice.
- **C-1, SILENT.** He says nothing. The recording plays.
- **C-2.** He gives the verified account, then stops. The others do not finish it together.
- **C-3.** He speaks about the unit's error and does not mention Ahanaf. Ahanaf is at the top of the sand, with his back to the group.

The surge follows the question. Ahanaf may come down the sand and stand near Montasir, but no line passes between them. The camera does not hold on them longer than on the rest of the group.

### 5.4 The coda (the record)
- **C-1 (DEFLECTED or SILENT).** The public record carries the investigation's findings and the fabrication. TRUTH_DISCLOSED reads 4 to 5 (NARRATIVE_VARIABLES 2.5). The forwarding is not attributed to Montasir in the public text. The unit's line stands as the official account. The review file records the unit's line as accepted and the question of Montasir's post as pending review. Ahanaf's reason is withheld by default.
- **C-2 (UNIT, KEPT, bond 2 or less).** The verified statement is on file and the reason is withheld. The unit file records four separate statements from the team, not one account. Montasir's name is clean on paper and is alone in the file.
- **C-3 (UNIT, EXPOSED).** The record contains Ahanaf's private reason, printed beside a statement that does not mention him. TRUTH_DISCLOSED reads 9 to 10 (NARRATIVE_VARIABLES 2.5). The cost falls on Ahanaf in the record, and the record shows it.
- **All three variants.** Nafees's recording is in the file in full. It is the one item in the record that no choice changed. The unit file lists the four check-ins as the final card shows them, and the file is not closed.

### 5.5 What the player understands about the question
Responsibility can be carried in silence. The institution can accept a story and move on, and the person who spread the lie can keep his name clean while losing the people who might have helped him carry it. The question is still there. The game does not answer it for the player; it shows what the silence costs.

### 5.6 Emotional note
Quiet and sorrowful, and not a punishment. The record refuses to pretend that silence is safe, and it does not turn that refusal into a lecture.

---

## 6. The record across the three endings

| Record item | A — THE TRUTH | B — THE BROTHERHOOD | C — THE SILENCE |
|---|---|---|---|
| Statement on file | Named, in his own words | Verified, unit level | Deflected, or none (C-1); verified (C-2); unit-level, no mention of Ahanaf (C-3) |
| Forwarding attributed to | Montasir, by name | The unit; his part in the unit file | The unknown channel (C-1); the unit (C-2, C-3) |
| Ahanaf's reason | Withheld (KEPT) or on file (EXPOSED) | Withheld | Withheld (C-1, C-2); on file (C-3) |
| TRUTH_DISCLOSED band | 7 to 10 | 6 to 7 | 4 to 5 (C-1); 9 to 10 (C-3) |
| Last spoken line before the question | His named sentence | The unit's line, and "the rest belongs to Ahanaf" | The unit's line, cut off (C-1); nothing (SILENT); the account not finished (C-2) |
| Nafees's recording | In the file, in full | In the file, in full; the unit's account quotes it | In the file, in full |
| Final card (log) | Identical | Identical | Identical |
| Four check-ins, file status | Not closed | Not closed | Not closed |

---

## 7. Assumptions

- **ASSUMPTION E-1.** Ahanaf's private reason is as defined in DECISION_SYSTEM.md, ASSUMPTION A-1. The ending text refers to it only as "the reason" and never states it, so the codas do not depend on its final content.
- **ASSUMPTION E-2.** The Nafees recording's content is original and is written in the Scriptwriter's department. This file describes its shape only.
- **ASSUMPTION E-3.** Per CANON_BRIEF 5.0, the final question is spoken by Montasir in narration just before the surge, verbatim. It is not spoken by Nafees, and it is not in the recording. The earlier draft (question asked by Nafees in the recording) is withdrawn. The Narrative Director confirms the placement (REVISION_LOG, routed).
- **ASSUMPTION E-4.** Per CANON_BRIEF 5.0 and CHAPTER_07 C07-11, the surge is at dawn on Day 19 (21 March 2027, 05:40 to 06:10), on the morning the unit's last signal is meant to go out. The arrival, the recording and the reply are at dusk on Day 18 (C07-08 to C07-10). The earlier "dusk finale" setting is withdrawn.
- **ASSUMPTION E-5.** The sea surge, the cut, the four people on the sand and the final card are identical in every ending. No decision changes them.

---

## 8. Quality checks against the brief

- The ending rule is stated once, in section 1. Other files point here.
- The resolver is total and deterministic, and a fallback rule is stated (1.4). The rules R1 to R5, the gate table and the truth table are unchanged from the previous draft, so the 88-combination enumeration still holds.
- The finale is common to every ending. Ahanaf is present at the beach in all three endings and is part of the group at the surge (section 2).
- The surge is sudden, not graphic, and not foreshadowed as certain. The scene cuts before any body, and the log card is identical in all endings.
- The codas describe the record, not the fate. None of them shows the four alive after the surge, none confirms the four as lost, and none resolves the "position not confirmed" entry.
- The final question is verbatim and spoken once, before the surge, by Montasir in narration (E-3).
- No villain explains the story.
