# ENDINGS — LAST SIGNAL: CHATTOGRAM

**Department:** Creativity and Innovation (Creative Director, DIR-03), 05_BRANCHING_NARRATIVE
**Status:** UNDER REVIEW — pending independent QA (Gates 1–6). Not COMPLETE.
**Companion files:** `DECISION_SYSTEM.md` (decisions), `NARRATIVE_VARIABLES.md` (variables), `BRANCHING_FLOWCHART.md` (structure).
**Canon basis:** `../CANON_BRIEF.md` sections 2, 4, 5 and 6.

The three endings are not a moral scorecard. Each is reached by a coherent path through the whole game. None is a punishment screen. Each ends on the same final question, and each leaves the player with a different understanding of who answers for the stories a war leaves behind.

---

## 1. How the ending is decided

The ending is decided once, after the Patenga reply (MAJ-06). It is a resolver over three inputs:

- **FORWARD_STANCE** (NAMED, UNIT, DEFLECTED, SILENT). Set by MAJ-04 in Chapter 06 and raised, never lowered, by MAJ-06 in Chapter 07.
- **AHANAF_PRIVACY** (KEPT, EXPOSED). Set by MAJ-05 in Chapter 06.
- **TEAM_BOND** (0–10). Accumulated from Chapters 01, 03, 05 and 07.

ACCOUNTABILITY is not a direct input. It decides whether MAJ-04 and MAJ-06 can raise the stance. It is therefore accumulated across Chapters 02, 03, 04, 05 and 06, and it reaches the ending through the stance.

### 1.1 Accumulated gates

| Gate | Read at | Requirement | Source of the ACCOUNTABILITY behind it |
|---|---|---|---|
| NAMED statement completed | MAJ-04, Chapter 06 | ACCOUNTABILITY ≥ 5 | Chapter 02 (MIN-04 Wait, MIN-05 Check), Chapter 03 (MAJ-01 Full), Chapter 04 (MAJ-02 Hold), Chapter 05 (MAJ-03 Shared) |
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
| 5 | UNIT | KEPT | 2 | 6 | R3 | C | Verified account given; the unit's bond does not hold. Montasir is alone with a clean public record. |
| 6 | UNIT | EXPOSED | 9 | 5 | R4 | C | The private reason is used as cover for a unit-level statement. Ahanaf's distance is the centre of the ending. |
| 7 | DEFLECTED | KEPT | 9 | 5 | R5 | C | Deflection holds; the team is close to him but the public record is his silence. |
| 8 | SILENT | KEPT | 9 | 9 | R5 | C | Silence at MAJ-04 and no MAJ-06 gate taken. High accountability in private does not, by itself, raise the public stance. |
| 9 | SILENT, raised at MAJ-06 (a) | KEPT | 6 | 5 | R2 | B | MAJ-06 (a) gate met (ACC ≥ 5) raises SILENT to UNIT. |
| 10 | UNIT, MAJ-06 (c) old line | KEPT | 5 | 6 | R2 | B | The old line cannot lower UNIT. BOND −1 only. |
| 11 | DEFLECTED, MAJ-06 (a) gate failed (ACC 4) | KEPT | 6 | 4 | R5 | C | The gate for raising DEFLECTED is ACC ≥ 5; recorded as (b). |
| 12 | UNIT, MAJ-06 (a) gate failed (ACC 5, needs 6 for NAMED) | KEPT | 4 | 5 | R2 | B | UNIT cannot be raised to NAMED below 6. |
| 13 | DEFLECTED, bond declined at both Chapter 07 options | KEPT | 2 | 3 | R5 | C | No stance is raised; C is the stance outcome. |
| 14 | UNIT, both Chapter 07 bond options declined, from BOND 2 at arrival | KEPT | 2 | 4 | R3 | C | The only route from a verified account to C without privacy exposure. See fallback 2.3. |

Rows 3, 9, 10, 12 and 14 show that a single line in Chapter 07 cannot flip an ending alone. The raise is always conditional on accumulated ACCOUNTABILITY, and the bond options are conditional on what the player has done with the unit before.

### 1.4 Fallback rule (overlapping or borderline conditions)

1. **Precedence.** When conditions overlap, precedence is stance, then privacy, then bond. The stance decides the branch. Privacy decides within UNIT. Bond decides within UNIT and KEPT.
2. **Boundary values.** A TEAM_BOND of exactly 3 is B. A TEAM_BOND of exactly 2 is C in the UNIT and KEPT case. Ties are never resolved by a hidden random roll; the resolver is deterministic.
3. **Stopped short.** A NAMED choice made below the MAJ-04 gate is recorded as UNIT. It is not counted as NAMED for the resolver, and it cannot be raised to NAMED except through the MAJ-06 gate at ACC ≥ 6.
4. **Good-faith protection.** No good-faith path ends in C by fallback. A player who (i) gives the verified account, (ii) keeps Ahanaf's private reason private, and (iii) takes at least one of the two Chapter 07 bond options, ends in B. The only fallback into C from UNIT is the case in row 5 and row 14: the bond has been allowed to fall to 2 and both Chapter 07 bond options have been declined. The Chapter 07 scene is written so that Taisir and Heba each ask the unit to speak when TEAM_BOND is at or below 2 on arrival, so the player is offered two chances to restore it before the resolver runs.
5. **Exposure is not automatically C.** EXPOSED with NAMED is A, because the admission is complete. EXPOSED with UNIT is C, because the private reason was used as cover for a partial statement. Both are shown with the cost to Ahanaf.
6. **No hidden fourth ending.** The resolver never produces a state that is not one of A, B or C.

---

## 2. The Patenga sequence (shared structure)

The final sequence is set at **Patenga Sea Beach**. It has the same beats in every ending. The beats are written differently according to the ending's resolution. No real street, building, or landmark position is used. The sequence uses only the place name, the sea, the sand, the evening light, and the people who come to it.

1. **Arrival.** Montasir walks down to the sand alone. The unit is already there in small groups. The sea is high and the light is going.
2. **The recording.** Nafees's recording is played from Montasir's phone, in Nafees's voice. The recording is an original piece written for the game: it is funny in its first minute, serious in its second, and addressed to Montasir by name. It ends with a request, not an instruction.
3. **The reply (MAJ-06).** Montasir speaks, or does not. The recording's content and the reply are shown in full.
4. **The question.** The question "When the war ends, who takes responsibility for the stories it leaves behind?" is asked. In the recording it is asked by Nafees, once, as a question he wants answered by everyone who hears it. It is not asked by a villain.
5. **Closing.** The camera holds on the sea. The final line of each ending is Montasir's, or the last line the player's stance allows him to say.

---

## 3. ENDING A — THE TRUTH

### 3.1 Trigger
- **Rule R1:** FORWARD_STANCE = NAMED. Reached by MAJ-04 (a) with ACCOUNTABILITY at or above 5, or by MAJ-06 (a) raising UNIT to NAMED at ACCOUNTABILITY 6 or more.
- **Typical variable profile:** ACCOUNTABILITY 6–9; TEAM_BOND 4–9; TRUST at 4 or above after MIN-09 or MAJ-03 Shared; AHANAF_PRIVACY either KEPT or EXPOSED (the latter producing the harder version of this ending).
- **Decisions that most shape it:** MAJ-01 Full (earlier honesty in private), MAJ-03 Shared (the unit's shared grief), MAJ-04 Named, MAJ-05 (the privacy choice that sets how Ahanaf stands in the scene), MIN-09 (repairs Taisir).

### 3.2 Final scene and location
Patenga Sea Beach, in the evening. The unit comes to the sand in a loose group. Taisir is there first. Heba arrives with a small paper bag of food from the medical post. Ahanaf comes last, from further up the sand, and stands at the edge of the group until Montasir speaks.

### 3.3 What Montasir does and says
Montasir stands where the group can see him. In the NAMED version he says, in his own voice:

"I sent it before I checked it. I was wrong, and I was the one who was wrong. I'm not going to make either of those things smaller."

After the recording plays he adds that the unit is still the unit, and that he is not asking anyone to carry the mistake for him. He asks Ahanaf one question, in private: whether he wants the reason to stay where it is. In the KEPT version Ahanaf says yes, and Montasir does not repeat the reason to anyone. In the EXPOSED version (harder), Ahanaf says nothing for a while and then says, "You already said it. Now let me say the rest," and the scene shows his cost.

### 3.4 Final consequences
- **Montasir.** Reputation suffers: the civil partner desk requires a supervised return, and his name is in the review. He is not promoted, and the review's final note is a line he will carry. Inside the unit his place is secure because he chose to say the thing that cost him. He ends the game living with the record he made.
- **Taisir.** She stands beside him at the statement and beside him on the sand. Her trust is partly rebuilt by what she saw him do, not by any promise. She signs off his return to duty and says so plainly.
- **Heba.** The civilian network remembers the name. She works with him on the queue but does not call him a friend. Her last line to him is professional and is also a kind of respect.
- **Ahanaf.** He is alive, present, and private about the reason. If KEPT, he stays in the unit and shows Montasir the first sign of forgiveness. If EXPOSED, he keeps his distance, and the final frame shows him with his back to the group, still on the beach.
- **Nafees.** His recording is delivered in full. In this ending it is played to a group that has admitted its error and grieves him openly. His humour is heard by the people who laughed at it.

### 3.5 What the player understands about the question
The stories a war leaves behind are answered for by the people who told them, in the first person and in public, while the people they hurt are still there to hear. Responsibility is not a file or a statement by the institution. It is a sentence a person says with their name on it.

### 3.6 Emotional note
Hard and clean. The ending is not triumphant. It is the feeling of standing in front of people you have let down, saying the true sentence, and finding the ground still holds. The player should feel the cost of the sentence, and the relief that it was finally said.

---

## 4. ENDING B — THE BROTHERHOOD

### 4.1 Trigger
- **Rule R2:** FORWARD_STANCE = UNIT AND AHANAF_PRIVACY = KEPT AND TEAM_BOND ≥ 3. Also reached by UNIT stopped short from MAJ-04 when privacy is KEPT and TEAM_BOND ≥ 3, and by SILENT or DEFLECTED raised to UNIT at MAJ-06.
- **Typical variable profile:** ACCOUNTABILITY 5–7; TEAM_BOND 3–10 (5 or above gives the warm version); TRUST 3 or above; CIVILIAN_TRUST variable; TRUTH_DISCLOSED 6 (the unit's forward is public, the private reason is not).
- **Decisions that most shape it:** MAJ-03 Shared or Official (the unit's bond through Chapter 05), MAJ-05 KEPT (Ahanaf's privacy), MAJ-04 Unit (the verified account), MIN-09 or MAJ-06 (d) (the repair in Chapter 07).

### 4.2 Final scene and location
Patenga Sea Beach at dusk. The unit sits on a driftwood line on the sand with their boots off. Nafees's recording is played. Heba and Taisir sit at either end. Ahanaf sits in the middle, next to Montasir, and does not look at the phone.

### 4.3 What Montasir does and says
In the UNIT version Montasir gives the account the unit has already given publicly. He says:

"The unit sent an unchecked recording. That was our mistake and we answered for it in the room where it was made. The part that's mine, I've said to the people who need to hear it. The rest of it belongs to Ahanaf, and I'm not going to hand it to anyone else."

He then turns to the recording and lets it play to the end. He does not claim the story is complete. When it finishes he asks the group to tell the next part, and Taisir speaks first: she says the unit will answer for what it sent and will not make anyone a hero to cover it.

### 4.4 Final consequences
- **Montasir.** He remains in the unit with a clear record of the forward, an honest verified statement, and his own responsibility on paper and in the room. He does not become a public figure. He has learned to keep a thing private without lying about it.
- **Taisir.** She has run the review and signed the unit's account. Her respect for him is not restored to what it was, but it is real, and she speaks for the unit in the last scene.
- **Heba.** She sees the verified correction go out and the queue restored. She stays close to the unit but on her own terms, and her final line is a direct instruction to Montasir to check the next route himself.
- **Ahanaf.** His private reason stays private. He is with the unit. The scene shows that he chose to sit next to Montasir.
- **Nafees.** His recording is the centre of the scene. The unit listens to it together for the first time since the Quiet Hour, and the funniest line in the recording makes the group laugh, which is what Nafees would have wanted.

### 4.5 What the player understands about the question
Responsibility is shared between the people who acted and the institutions that failed to check. The stories a war leaves behind belong, in part, to the people who lived them, and their private lives are not public property. The one who made the mistake must answer for it, but he does not have to turn his friends into evidence to do so.

### 4.6 Emotional note
Warm and scarred. The brotherhood survives, but it is not untouched. The player should feel that the bond was worth protecting and that protecting it cost something real: a public record that is less than the whole truth, and a friend who is still private.

---

## 5. ENDING C — THE SILENCE

### 5.1 Trigger
- **Rule R5:** FORWARD_STANCE = DEFLECTED or SILENT (after MAJ-06).
- **Rule R4:** FORWARD_STANCE = UNIT AND AHANAF_PRIVACY = EXPOSED.
- **Rule R3:** FORWARD_STANCE = UNIT AND AHANAF_PRIVACY = KEPT AND TEAM_BOND ≤ 2.
- **Typical variable profile:** ACCOUNTABILITY 1–5 (the player has not accumulated the honesty needed for NAMED); TEAM_BOND 0–5; CIVILIAN_TRUST low; TRUTH_DISCLOSED 4 for DEFLECTED or SILENT and 9 for UNIT with EXPOSED.
- **Decisions that most shape it:** MAJ-04 Deflected or Silent, MAJ-01 Denied or Silent, MAJ-03 Solitary or Unspoken, MAJ-05 Expose (with UNIT), and MAJ-06 (c) old line or (b) hold.
- **Principle.** Ending C is the stance of a person who protects the unit's standing and does not accept his own part in spreading the misinformation. It is not a verdict on a player who was unlucky or who grieved badly. Silence is a choice with a cost, and the cost is that Montasir is alone at the end, not that he is punished on screen.

### 5.2 Final scene and location
Patenga Sea Beach, at dusk, with the sea lower than in the other endings. Montasir arrives early and sits alone on the sand. The unit comes later, in pairs, and sits some distance from him. Nafees's recording is played anyway, from Montasir's phone.

### 5.3 What Montasir does and says
Montasir says the unit's line, the one the review has accepted, and stops before the end of the sentence. In the DEFLECTED version he says the old phrase about the channel and hears it in his own voice. In the SILENT version he says nothing and lets the recording play. In the R4 version (UNIT with EXPOSED) he speaks about the unit's error and does not mention Ahanaf, and the scene is shown from Ahanaf's point of view as he stands at the top of the beach.

When the recording finishes, Montasir stays on the sand. Ahanaf comes down the beach and sits one step away. He says a single sentence: "You can still ask me." Montasir does not answer in the scene. The camera holds on the two of them and the sea. The final card is the question.

### 5.4 Final consequences
- **Montasir.** He keeps his place in the unit and his name is clean on paper. He is isolated. The unit's warmth is available to him but he has not asked for it, and the last scene shows him unable to take the first step. He is not destroyed: he is alone and aware of it.
- **Taisir.** She runs the review, accepts the unit's public line, and moves him to a non-operational desk. She does not reject him. She tells him, in the last scene, that the door is not closed, and she does not believe the story she has to tell.
- **Heba.** She is professional and distant. She keeps working on the queue on her own network. In the DEFLECTED version she is the one who names the unit's silence to a journalist, which is the consequence of MAJ-02 Silence if taken.
- **Ahanaf.** He is alive, back in the unit, and quiet. If EXPOSED, he is hurt and distant. If KEPT with bond at 2 or below, he is kind to Montasir in a way that Montasir has not yet earned, and that is the open door the ending leaves.
- **Nafees.** His recording is delivered, complete, and is the one thing in the scene that does not change. The player hears his joke and his request. In C the request is the final thing the player hears on the beach.

### 5.5 What the player understands about the question
Responsibility can be carried in silence. The institution can accept a story and move on, and the person who spread the lie can keep his name clean while losing the people who might have helped him carry it. The question is still there. The game does not answer it for the player; it shows what the silence costs.

### 5.6 Emotional note
Quiet, sorrowful, and not a punishment. The player should feel the loneliness and the unanswered question, and should leave with the sense that the door is still open. The ending is humane because it refuses to pretend that silence is safe, and it does not turn that refusal into a lecture.

---

## 6. Final consequences summary

| Character | A — THE TRUTH | B — THE BROTHERHOOD | C — THE SILENCE |
|---|---|---|---|
| Montasir | Named publicly; reputation suffers; still in the unit | Keeps the record honest without naming himself as a public figure | Clean on paper; alone; unable to take the first step |
| Taisir | Stands beside him; trust partly rebuilt | Speaks for the unit at the end | Moves him to a non-operational desk; door left open |
| Heba | Professional respect; distant | Stays close on her own terms | Distant; works on her own network |
| Ahanaf | Present; privacy kept or cost shown | Present; private reason kept; sits beside Montasir | Alive; quiet; the open door |
| Nafees (recording) | Delivered to a group that grieves openly | Delivered; the group laughs at the joke | Delivered in full; the last thing the player hears |

---

## 7. Assumptions

- **ASSUMPTION E-1.** Ahanaf's private reason is as defined in DECISION_SYSTEM.md, ASSUMPTION A-1. The ending text refers to it only as "the reason" and never states it, so the endings do not depend on its final content.
- **ASSUMPTION E-2.** The Nafees recording's content is original and is written for the game in the Scriptwriter's department. This file describes its shape only.
- **ASSUMPTION E-3.** The final question is in the recording, asked by Nafees, and is not the words of any villain. This follows canon section 4 and must be confirmed by the Narrative Director.

## 8. Quality checks against the brief

- Each ending has its trigger conditions, final scene and location (Patenga Sea Beach), what Montasir does and says, final consequences for each character, the player's understanding of the question, and an emotional note.
- The resolver is total and deterministic, and a fallback rule is stated.
- The three endings are not a scorecard: each is reached by a coherent path and the chapter-level variables that feed the gates are listed.
- Ending C is humane: Ahanaf's open door is shown, Nafees's recording is delivered in full, and no on-screen punishment is used.
- No villain explains the story.
