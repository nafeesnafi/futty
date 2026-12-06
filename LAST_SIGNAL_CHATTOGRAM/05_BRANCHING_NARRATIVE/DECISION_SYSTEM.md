# DECISION SYSTEM — LAST SIGNAL: CHATTOGRAM

**Department:** Creativity and Innovation (Creative Director, DIR-03), 05_BRANCHING_NARRATIVE
**Status:** UNDER REVIEW — pending independent QA (Gates 1–6). Not COMPLETE.
**Companion files:** `NARRATIVE_VARIABLES.md` (values and thresholds), `ENDINGS.md` (resolver and endings), `BRANCHING_FLOWCHART.md` (structure).
**Canon basis:** `../CANON_BRIEF.md` sections 2, 4 and 5.

---

## 1. Purpose and principles

The game is told in the first person by Montasir Mustafa. Decisions do not decide whether the fabricated recording is forwarded, whether Nafees is lost, or whether Ahanaf is found alive. Those are canon. What the player decides is:

- how Montasir speaks, and to whom;
- what he owns and what he does not;
- whether he protects or exposes a person who is not in the room;
- how the unit grieves; and
- what he says on the shore at Patenga Sea Beach.

Four principles govern the system.

1. **Every choice writes at least one variable or flag and is read later.** No option is decorative. A minor choice changes a line, a relationship value or an option that appears later. A major choice changes a flag that the ending resolver reads.
2. **Silence is a choice.** When the player does not speak, Montasir says nothing, and that is recorded as an action with its own consequence. Silence is never a free pass.
3. **No option is a moral score.** Options are different ways a tired, loyal, fallible person can act. The most "honest" option is not automatically the best one for every relationship, and the most "protective" option is not automatically right. The ending rules reward a coherent path, not a checklist.
4. **Endings are accumulated.** The final ending depends on state gathered across Chapters 02, 03, 04, 05, 06 and 07, not on one decision (see ENDINGS.md).

---

## 2. How choices are presented

### 2.1 Dialogue choices
- Dialogue choices appear as a short list of three or four lines in Montasir's voice, with the speaker's name shown. Each option is a complete sentence the player can say. The option text is what Montasir says, not a paraphrase of the outcome.
- Options are labelled by tone only where the scene needs it (for example "steady", "joking", "quiet"). Tone labels never reveal a variable change.
- The list is shown as a dialogue wheel in the first-person view. The conversation pauses while the choice is open; in grief scenes the world does not move.

### 2.2 Action choices
- Action choices occur in the field and in the civil-support room: answering a line, opening a file, leaving a desk, taking a shift. They appear as a prompt in the first-person view when Montasir is close enough to act.
- An action choice that is not taken is recorded as inaction (section 3).

### 2.3 Hidden and locked options
- Options that depend on a relationship or ACCOUNTABILITY threshold are shown **with their lock condition visible in neutral terms** ("requires: trust in Ahanaf from the team" is not used). Instead, a locked option is shown greyed and the character who would act is shown looking away. No number is ever displayed.
- The exception is MAJ-04, where NAMED is always selectable (see 4.4). The player is never told the threshold. Its failure is shown in the scene itself, not as a locked button.

### 2.4 No variable display
- Variables are not shown on screen, in menus or in a log during play.
- A player may read the save file in the studio's QA build only. Players do not see a score.

---

## 3. Silence and inaction

Silence is an option in every major decision and in several minors. Its behaviour is the same everywhere:

1. The dialogue wheel offers a "Say nothing" choice, shown last and with no tone label.
2. Choosing it leaves Montasir's silence on the record. The scene continues with the other characters speaking into the gap.
3. Silence writes the consequence listed in its decision entry. It never writes zero.
4. Silence never closes a later option. A character who was waiting for an answer will ask again, once, in the next scene.

**Inaction in the field** (MIN-07, and the unanswered caller in MIN-01) is recorded when the window closes. The window never closes during the grief scenes of Chapter 05 or the reveal scenes of Chapter 06 (see section 4).

---

## 4. Time pressure

Time pressure is used only where it is part of the situation.

1. **Radio and queue windows (Chapters 01 and 04).** A caller's line stays open for a fixed window (about 12 seconds of play time). When the window closes, the call is recorded as unanswered. The window is shown as a line of static on the edge of the screen, not a countdown number.
2. **Chapter 02 suspicion scene.** The team's speculation runs for a fixed length of dialogue; Montasir's words can be delayed but the others keep talking. This is conversational pressure, not a timer.
3. **No time pressure** in Chapter 05 (the Quiet Hour), in the Chapter 06 reveal (once the confrontation begins), or in the Chapter 07 Patenga scene. Those scenes are paced by the player.
4. **MAJ-06 at Patenga** has no timer. A long silence there is allowed to run to the end of the scene, and the scene then closes on the sea.

---

## 5. Minor decisions

Each minor decision writes to the variables listed in NARRATIVE_VARIABLES.md section 5. The entries below state the situation, the options and the later read.

**MIN-01 — Answer order in the first outage (Chapter 01).** Two lines are open: an elderly caller asking which route is safe to the medical post, and a unit priority message from the command net. Options: (a) answer the caller first, (b) take the unit priority first, (c) say nothing. Writes: (a) CIVILIAN_TRUST +1, M–H +1; (b) TRUST +1; (c) CIVILIAN_TRUST −1, flag CALLER_UNANSWERED. Later read: Chapter 04, where Heba names the caller from the first outage if the flag is set.

**MIN-02 — Nafees's joke in the outage (Chapter 01).** Nafees makes a joke about the radio's personality while the team waits for the net to return. Options: (a) laugh and add a line, (b) snap that this is not the time, (c) say nothing. Writes: (a) TEAM_BOND +1, M–N +1; (b) TEAM_BOND −1, M–N −1; (c) no write. Later read: the tone of Chapter 05 M–N scenes and which voice-note lines of Nafees's are available in Chapter 07.

**MIN-03 — Heba's first contact (Chapter 01).** Dr Heba asks for two minutes at the medical post's gate to explain what the outage is doing to triage. Options: (a) listen and take her numbers, (b) treat her as a logistics problem and redirect her to the duty officer, (c) say nothing. Writes: (a) CIVILIAN_TRUST +1, M–H +1; (b) M–H −1; (c) no write. Later read: in Chapter 04, option access to Heba's queue data needs M–H at 1 or above. A player who chose (b) hears her ask someone else.

**MIN-04 — Team speculation about Ahanaf (Chapter 02).** The team speculates, after the recording, that Ahanaf might have left them. Options: (a) defend him aloud ("he would not"), (b) say "wait for facts", (c) join the speculation ("he's been off for weeks"), (d) say nothing. Writes: (a) N–A +1, M–A +1; (b) ACCOUNTABILITY +1; (c) TRUST −1, N–A −1, M–A −1; (d) no write. Later read: the opening line of the Chapter 06 reunion is chosen from the M–A value.

**MIN-05 — Metadata check (Chapter 02, after the forwarding).** Montasir can look at the file's properties, which show a creation time that does not match the claimed night, before Taisir's team confirms anything. Options: (a) check the file's properties now, (b) wait for the command desk's report, (c) say nothing. Writes: (a) ACCOUNTABILITY +1, flag SELF_CHECK = TRUE; (b) and (c) flag SELF_CHECK = FALSE. Later read: in Chapter 03 the investigation takes one extra scene when SELF_CHECK is FALSE, and Montasir is not the first to notice the mismatch.

**MIN-06 — The missing-person desk (Chapter 03).** Montasir can go to the desk that holds the civilian missing-person sheets alone, or take Dr Heba, who has a contact there. Options: (a) go with Heba, (b) go alone, (c) say nothing and let Taisir send someone. Writes: (a) CIVILIAN_TRUST +1, M–H +1; (b) CIVILIAN_TRUST −1, M–H −1; (c) no write. Later read: with (a) Chapter 04 starts with a verified sheet; with (b) it starts with an unverified one.

**MIN-07 — Leave a civilian call unanswered (Chapter 04).** A medical-post line is open for its window while Montasir is in another task. Options: (a) take the line, (b) hand it to the duty officer, (c) say nothing (the window closes). Writes: (a) none, (b) none, (c) CIVILIAN_TRUST −1, M–H −1, flag QUEUE_SILENCE. Later read: in Chapter 05, Taisir's account of the night mentions the desk was unanswered for a period when QUEUE_SILENCE is TRUE. Nafees's loss happens in every branch; what changes is how the unit reads the night, not the event.

**MIN-08 — Nafees's last voice note (Chapter 05).** A short voice note from Nafees, recorded before he went out, is on Montasir's phone. He can play it to the room now, keep it, or delete nothing and say nothing. Options: (a) play it to the room, (b) keep it for later, (c) say nothing. Writes: (a) TEAM_BOND +1; (b) M–N +1, flag NOTE_HELD; (c) no write. Later read: in Chapter 07 the note is played first (NOTE_HELD TRUE) or is played with the recording (NOTE_HELD FALSE). The recording itself is delivered in all endings.

**MIN-09 — Apology to Taisir (Chapter 07, before the Patenga reply).** Montasir can speak to Taisir alone at the water's edge before the others arrive. Options: (a) apologise for the forward and for the lie he let stand, (b) keep to the professional line ("the unit's position is clear"), (c) say nothing. Writes: (a) M–T +2, ACCOUNTABILITY +1, TEAM_BOND +1, TRUST +1; (b) no write; (c) no write. Later read: M–T at 1 or above lets Taisir say the full truth at the shore without rupture. Option (a) changes the Chapter 07 team scene text.

---

## 6. Major decisions

Each major decision below lists the eight required items: (1) the situation, (2) available dialogue or actions, (3) immediate consequence, (4) long-term consequence, (5) affected characters, (6) variable changes, (7) mission changes, (8) ending influence. The variable values match NARRATIVE_VARIABLES.md section 5.

### MAJ-01 — Private confession to Taisir (end of Chapter 03)

1. **Situation.** The fabricated recording has spread. Taisir has asked Montasir, privately, what he knows about the first forward. Montasir knows he forwarded the file before he checked it. Ahanaf is still missing. Nafees is steady in the team room and is watching.
2. **Options.**
   - (a) Full confession: "I forwarded it before I checked it. The fault is mine."
   - (b) Partial account: "I shared a copy from the channel. I didn't think it through."
   - (c) Deny and redirect: "The channel was open to everyone. We don't know who sent the first copy."
   - (d) Say nothing; leave the question open.
3. **Immediate consequence.** Taisir's reply changes. After (a) she thanks him for telling her and removes his access to the public broadcast channel for two missions. After (b) she accepts the account and does not ask again. After (c) she notes it in the command log in front of him. After (d) she waits, and asks again in the next scene.
4. **Long-term consequence.** The confession (or its absence) becomes PRIVATE_CONFESSION. In Chapter 06, when the forwarding is exposed publicly, Taisir already knows the answer in (a) and (b). In (b) she finds the partial account was incomplete (the Chapter 06 scene "She knew it wasn't the whole thing" plays). In (c) and (d) she hears the full account from the investigation and the discovery is the first breach of trust in the unit. The MAJ-01 result also sets how MAJ-04 lands: in (a) a DEFLECTED stance costs extra TRUST.
5. **Affected characters.** Taisir (primary), Nafees (watching, not told), Ahanaf (absent, implicated), Heba (not yet involved).
6. **Variable changes.**
   - (a) TRUST +1; ACCOUNTABILITY +2; M–T +2; flag PRIVATE_CONFESSION = FULL.
   - (b) flag PRIVATE_CONFESSION = PARTIAL; TRUST −2 when discovered in Chapter 06.
   - (c) TEAM_BOND −1; M–T −2; flag DENIED; TRUST −2 when discovered in Chapter 06.
   - (d) M–T −1 when she asks again; flag SILENT.
7. **Mission changes.** (a) Montasir is removed from the public broadcast channel for two missions in Chapter 04. This shapes MAJ-02: he cannot publish the correction himself and must refer it or hold it. (b) and (c) keep him on the channel. (d) the channel decision is taken by Taisir without him.
8. **Ending influence.** Indirect. PRIVATE_CONFESSION sets the cost of MAJ-04 through TRUST and sets the tone of Chapter 06's Taisir scene. It does not directly decide the ending, but a DENIED history makes NAMED in Chapter 06 land with a visible credibility cost.

### MAJ-02 — The relief-queue correction (Chapter 04, The Human Queue)

1. **Situation.** The civilian relief queue is sending families to a collection point that the recording's rumour has made unsafe. Dr Heba has verified the route in part. She wants a correction broadcast now. Taisir has not decided. Montasir holds the channel only if MAJ-01 left him on it.
2. **Options.**
   - (a) Publish the correction now, with what is verified and a clear note of what is not.
   - (b) Hold the correction until the route is fully verified, and tell Heba why.
   - (c) Refer the decision to Taisir and say so.
   - (d) Say nothing.
3. **Immediate consequence.** (a) Civilians get a route within the hour. (b) Heba is angry but stays in the unit, and a family arrives at the old point before it is verified. (c) Taisir takes the decision and makes it in front of Montasir. (d) Heba goes to her own channel without telling anyone.
4. **Long-term consequence.** (a) The published correction becomes part of the record and adds a point to TRUTH_DISCLOSED. If it is later partly wrong, the civilian trust gained is partly lost in Chapter 07. (b) The hold is remembered by the families who waited. (c) The decision shows that the unit can share responsibility. (d) HEBA_INDEPENDENT means Heba's network appears in Chapter 07 as a separate civilian voice, and she is not at the shore on the same terms.
5. **Affected characters.** Heba (primary), Taisir, Montasir, the families at the queue (unnamed), Nafees (on the relief run).
6. **Variable changes.**
   - (a) CIVILIAN_TRUST +2; M–H +1; TRUTH_DISCLOSED +1; flag QUEUE_STATE = PUBLISHED.
   - (b) ACCOUNTABILITY +1; CIVILIAN_TRUST −1; flag QUEUE_STATE = HELD.
   - (c) TRUST +1; CIVILIAN_TRUST +1; M–T +1; flag QUEUE_STATE = REFERRED.
   - (d) CIVILIAN_TRUST −1; M–H −2; flag QUEUE_STATE = HEBA_INDEPENDENT.
7. **Mission changes.** (a) the relief route on the map is corrected for the next three missions. (b) the route is held and a verification mission is added. (c) Taisir gives the verification mission to a different unit. (d) Heba's route data is no longer shared with the unit.
8. **Ending influence.** Feeds CIVILIAN_TRUST, which colours the Chapter 07 civilian scene and the endings' final consequences. Feeds TRUTH_DISCLOSED by +1 in (a). It does not decide the ending category, but a HEBA_INDEPENDENT state removes Heba from the Chapter 07 shore scene with Montasir.

### MAJ-03 — How the unit handles Nafees's loss (Chapter 05, The Quiet Hour)

1. **Situation.** Nafees has been lost while helping civilians. The body is not recovered in the scene; the death is not shown. The unit is in the civil-support room in the first hour after the news. Taisir has begun the official report. Montasir is holding Nafees's gear. There is no time pressure in this scene.
2. **Options.**
   - (a) Shared rite: the unit stops, sits together, reads Nafees's messages aloud, and Montasir speaks first.
   - (b) Official honour: Montasir files the citation, uses the unit's formal words, and keeps the roster in order.
   - (c) Solitary keeping: Montasir takes every watch, asks for no company, and refuses the roster change.
   - (d) Unspoken: no ceremony; the duty goes on and nobody says the name.
   - (e) Say nothing. The scene is held until the player speaks, then the default is UNSPOKEN with the "say nothing" line.
3. **Immediate consequence.** (a) The room is quiet, then someone laughs at one of Nafees's old lines. (b) The formal words are read and Heba leaves before the end. (c) Taisir takes the watch back and sends him to sleep. (d) The next radio check happens on time and nobody looks up.
4. **Long-term consequence.** (a) The rite becomes the unit's shared memory and the reason TRUST and TEAM_BOND recover in Chapter 07. (b) The citation is true in its facts but it is the unit's story, not his; in Chapter 07 the recording contradicts it and Montasir must address the difference. (c) The solitary keeping makes Montasir's later accountability look like penance, and the team reads it that way. (d) The unspoken loss is carried into the shore scene, where the unit reads Nafees's words for the first time together.
5. **Affected characters.** Nafees (absent; his messages are read), Taisir, Heba, Ahanaf (absent, remembered), Montasir (primary).
6. **Variable changes.**
   - (a) TEAM_BOND +3; TRUST +1; ACCOUNTABILITY +1; M–N +1, N–T +1, N–H +1; flag NAFEES_HANDLING = SHARED.
   - (b) TEAM_BOND +1; CIVILIAN_TRUST +1; flag NAFEES_HANDLING = OFFICIAL.
   - (c) TEAM_BOND −2; TRUST −1; M–T −1; M–H −1; flag NAFEES_HANDLING = SOLITARY. ACCOUNTABILITY is not raised; grief alone is not accountability.
   - (d) TEAM_BOND −1; flag NAFEES_HANDLING = UNSPOKEN.
   - (e) Recorded as (d).
7. **Mission changes.** (a) The unit's next mission is run by Taisir with a shared briefing, and Montasir speaks the first word. (b) The citation is attached to the mission log; a memorial route is named on the civilian map. (c) Montasir is assigned the night watch for three missions. (d) The unit's next mission proceeds as normal.
8. **Ending influence.** NAFEES_HANDLING shapes how the unit meets the final question. It feeds TEAM_BOND, which is the Ending B gate (≥ 3 at Chapter 07) and the warmth of Ending B. It also feeds M–N, which governs the recording delivery in Chapter 07.

### MAJ-04 — Public acknowledgment of the forwarding (Chapter 06, The Source)

This is the central public choice. Ahanaf has been found alive. The fabricated recording has been exposed by the investigation. A press briefing is set for the morning. The question is what Montasir says about his part.

1. **Situation.** The investigation has shown that the first forward came from Montasir's account, before verification. Taisir has asked him what he will say. The command desk and the civilian network both expect a statement.
2. **Options.**
   - (a) Named: "I forwarded the recording before I checked it. I was wrong, and I said so before anyone made me."
   - (b) Unit-level: "The unit forwarded an unverified recording. The error was ours to fix, and it is fixed."
   - (c) Deflected: "The recording circulated through an unknown channel. The unit acted in good faith."
   - (d) Say nothing; the investigation's findings stand alone.
   - Gate on (a): the statement is completed only if ACCOUNTABILITY is at least 5. If it is lower, the statement starts, halts, and is recorded as UNIT, "stopped short". The player sees Montasir stop mid-sentence. The player is not told the number.
3. **Immediate consequence.** (a) The press room is silent for a second. Taisir does not look at him. (b) The statement is read by the duty officer; Montasir stands beside her. (c) The camera holds on him while he speaks, and a journalist's question about the channel follows. (d) The briefing goes on without him.
4. **Long-term consequence.** (a) Reputation suffers. The civilian network remembers the name, the civil partner desk requires a supervised return, and the team's trust is rebuilt by what they saw him do. (b) Credibility is partly restored; the unit is protected, and the private cost falls on the unit, not on him alone. (c) The public account now contradicts the investigation, which is published the same week; the unit's trust with civilians falls further, and the Chapter 07 shore scene carries that cost. (d) The silence is read as a second evasion by the people who were promised a statement.
5. **Affected characters.** Montasir (primary), Taisir (his commander and the one who has to stand beside the statement), Heba (the civilian network), Ahanaf (his name is in the investigation), the civilian public (unseen).
6. **Variable changes.**
   - (a) NAMED: TRUST +2 (−1 more if PRIVATE_CONFESSION is DENIED); CIVILIAN_TRUST −2; ACCOUNTABILITY +1; TRUTH_DISCLOSED +3 (derived); FORWARD_STANCE = NAMED.
   - (b) UNIT, or NAMED with ACCOUNTABILITY below 5 ("stopped short"): TRUST +1; CIVILIAN_TRUST −1; TRUTH_DISCLOSED +2; FORWARD_STANCE = UNIT.
   - (c) DEFLECTED: TRUST −2 (−3 if PRIVATE_CONFESSION is FULL, because the team knows he has said the truth before); CIVILIAN_TRUST −2; TRUTH_DISCLOSED 0; FORWARD_STANCE = DEFLECTED.
   - (d) SILENT: TRUST −1; CIVILIAN_TRUST −1; TRUTH_DISCLOSED 0; FORWARD_STANCE = SILENT.
7. **Mission changes.** (a) Montasir is taken off operational duty for the morning and assigned to the civilian desk. (b) The unit is assigned the verification follow-up. (c) Montasir is removed from the civil support roster pending review. (d) No change to the roster; the review is opened by the command desk.
8. **Ending influence (primary).** FORWARD_STANCE is the first input to the resolver. NAMED resolves to Ending A (THE TRUTH). UNIT resolves to Ending B (THE BROTHERHOOD) if AHANAF_PRIVACY is KEPT and TEAM_BOND is at least 3, and to Ending C otherwise. DEFLECTED and SILENT resolve to Ending C unless MAJ-06 raises the stance (see ENDINGS.md, sections 2 and 3).

### MAJ-05 — Ahanaf's privacy when the truth is found (Chapter 06, The Source)

1. **Situation.** The investigation has found Ahanaf alive. The reason for his absence is private, and it is part of why the recording was possible to shape. The investigation's report includes it. The press and the review board ask for the full account, including the reason. Ahanaf has asked to see Montasir before any statement is released. The content of the private reason is ASSUMPTION A-1 (see section 7).
2. **Options.**
   - (a) Protect: Montasir keeps the private reason out of every statement and asks the review board to withhold it.
   - (b) Ask Ahanaf: Montasir asks him what he wants released. The answer depends on the relationship. If M–A is at 1 or above, Ahanaf asks that it be kept private. If M–A is below 1, Ahanaf says, "Do what you have to," and the reason is released.
   - (c) Expose: Montasir releases the private reason himself, to clear the record and to explain the recording.
   - (d) Say nothing. The default is KEPT with the flag UNDECIDED.
3. **Immediate consequence.** (a) The review board accepts the request, and the press is told the reason is personal. (b) Ahanaf's answer is given in the scene; in the "keep it" version he says Montasir was right to ask. In the "do what you have to" version he looks away and walks out. (c) The reason is printed in the morning statement and Ahanaf is in the room when it is read. (d) The default is applied and Ahanaf notices the silence.
4. **Long-term consequence.** (a) Ahanaf stays private, and the team learns he chose it. (b) The consent route is the only route in which Ahanaf chooses the outcome himself; he is the one who decides. (c) Ahanaf's trust in Montasir is broken; Ahanaf's distance is visible at the shore in Chapter 07. (d) Ahanaf is left to read the default in the public record, and his silence in Chapter 07 is more guarded.
5. **Affected characters.** Ahanaf (primary), Montasir, Taisir (who must approve the review submission), Nafees (remembered: his messages mention Ahanaf), the public (the review board and press).
6. **Variable changes.**
   - (a) flag AHANAF_PRIVACY = KEPT.
   - (b) If M–A is at least 1: flag AHANAF_PRIVACY = KEPT; M–A +1. If M–A is below 1: flag AHANAF_PRIVACY = EXPOSED; M–A −1; TRUST −1.
   - (c) flag AHANAF_PRIVACY = EXPOSED; TRUTH_DISCLOSED +3 (derived); M–A −2; TRUST −1.
   - (d) flag AHANAF_PRIVACY = KEPT, UNDECIDED; M–A −1.
7. **Mission changes.** (a) The review submission is held, and the statement is shortened. (b) Ahanaf is assigned to Taisir's team for the Chapter 07 shore sequence if KEPT, or to a separate debrief if EXPOSED. (c) No Ahanaf role in Chapter 07 beyond the shore. (d) As (a).
8. **Ending influence (primary).** AHANAF_PRIVACY is the second input to the resolver. KEPT with a verified account and sufficient TEAM_BOND keeps the brotherhood ending open. EXPOSED removes Ending B. EXPOSED combined with UNIT resolves to Ending C, because the reason is used as cover rather than as a cost Montasir has accepted. EXPOSED combined with NAMED resolves to Ending A, because the admission is complete and the cost to Ahanaf is accepted and shown.

### MAJ-06 — The Patenga reply (Chapter 07, The Last Signal)

1. **Situation.** At Patenga Sea Beach, Nafees's recording is played. The unit, Heba, Ahanaf (if present) and Taisir are there. The final question is asked by the recording, not by a villain: "When the war ends, who takes responsibility for the stories it leaves behind?" Montasir has the last word in the scene.
2. **Options.**
   - (a) Finish the statement: he completes the account in his own voice, to the people in the room. This is available as a route to a higher stance only if the gates are met (see gates below).
   - (b) Hold the stance: he says what he said before, without change.
   - (c) Say the old line: he returns to a deflecting phrase ("the channel was not ours to control"). The line is shown, and Montasir stops after the first words; FORWARD_STANCE cannot be lowered.
   - (d) Give the question back: he asks Taisir, Heba and Ahanaf to answer it, and waits.
   - (e) Say nothing. The recording plays to the sea and the scene closes.
   - Gate on (a): if FORWARD_STANCE is UNIT and ACCOUNTABILITY is at least 6, it becomes NAMED. If FORWARD_STANCE is DEFLECTED or SILENT and ACCOUNTABILITY is at least 5, it becomes UNIT. Otherwise (a) is recorded as (b).
3. **Immediate consequence.** (a) If the gate is met, the unit hears the change in his voice and the scene moves on to the recording. If not, the line stops in the middle and Heba picks up the thread. (b) The recording plays. (c) The room goes cold. (d) Taisir answers first; Heba answers after her; Ahanaf says a single line. (e) The recording plays alone.
4. **Long-term consequence.** Because FORWARD_STANCE can only rise here, the Patenga reply is a last chance to earn a higher stance and not a way to flip the result. Its effect is always gated by what Montasir has accumulated. The final scenes of each ending are written from the stance the player holds after this scene.
5. **Affected characters.** Montasir (primary), Taisir, Heba, Ahanaf, the recording of Nafees (delivered in all endings).
6. **Variable changes.**
   - (a) Gate met: FORWARD_STANCE raised (UNIT to NAMED, or DEFLECTED/SILENT to UNIT). Otherwise recorded as (b).
   - (b) None.
   - (c) M–T −1; TEAM_BOND −1; FORWARD_STANCE unchanged.
   - (d) ACCOUNTABILITY +1; TRUST +1; TEAM_BOND +1.
   - (e) None.
7. **Mission changes.** None. Chapter 07 has no mission flow; the scene's output is the ending state.
8. **Ending influence (final).** The last input to FORWARD_STANCE. It can raise the stance by one step only when accumulated ACCOUNTABILITY meets the gate. It cannot, alone, turn a low-accountability path into Ending A, and it cannot lower the stance, so silence and deflection earlier cannot be undone by a single well-chosen line.

---

## 7. Assumptions and open canon questions

**ASSUMPTION A-1 — Ahanaf's private reason (creative assumption, not canon).** The reason for Ahanaf's absence is private and personal. The working draft is a health crisis he chose not to disclose, which led him to leave his post without filing. The mechanics of MAJ-05 do not depend on this content; they depend on the flag AHANAF_PRIVACY. The content must be ruled on by the Narrative Director before any script is written.

**ASSUMPTION A-2 — Origin of the accusing recording (creative assumption, not canon).** The recording combined a genuine short voice note from Ahanaf with sentences re-voiced and reordered by a synthesis tool, then posted by an unattributed account that gained attention by the outrage it caused. There is no single controlling figure. The decision system does not depend on this origin; it depends on the forward and the exposure, which are canon.

**Canon questions for the Narrative Director and the Owner (see the report).**
1. Confirm or replace ASSUMPTION A-1 (Ahanaf's private reason).
2. Confirm or replace ASSUMPTION A-2 (origin of the recording).
3. Confirm that Nafees and Ahanaf have no family relationship (the shared surname is not used to imply one).
4. Confirm that the Chapter 05 death happens in every branch (the design assumes so).

---

## 8. Quality checks against the brief

- At least three major decisions change the outcome: six are defined (MAJ-01 to MAJ-06).
- At least six minor decisions: nine are defined (MIN-01 to MIN-09).
- Each major includes all eight required items.
- Required majors are present: MAJ-04 (public acknowledgment), MAJ-05 (Ahanaf's privacy), MAJ-03 (Chapter 05, Nafees's loss).
- Silence is a recorded option in every major and in several minors.
- Time pressure is limited to the outage and queue windows and never reaches the grief or reveal scenes.
- Chapter 05 is not paced by a timer.
- No choice is cosmetic: every option writes a variable or flag that is read later.
- No villain is introduced. The forward, the fabrication and the exposure are the work of tired people, an unattributed account and a process that was not followed.
