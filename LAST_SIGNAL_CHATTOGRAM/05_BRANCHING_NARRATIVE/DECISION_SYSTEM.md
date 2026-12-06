# DECISION SYSTEM — LAST SIGNAL: CHATTOGRAM

**Department:** Creativity and Innovation (Creative Director, DIR-03), 05_BRANCHING_NARRATIVE
**Status:** UNDER REVIEW — pending independent QA (Gates 1–6). Not COMPLETE.
**Companion files:** `NARRATIVE_VARIABLES.md` (variables, flags, reader index), `ENDINGS.md` (the only statement of the ending rule, and the finale), `BRANCHING_FLOWCHART.md` (structure).
**Canon basis:** `../CANON_BRIEF.md` sections 2, 4, 5 and 5.0 (owner directive, D-008).
**Revision:** this file was revised after the failed QA cycle (NC-02, NC-08, GP-02, GP-04). See `REVISION_LOG.md`.

---

## 1. Purpose and principles

The game is told in the first person by Montasir Mustafa. Decisions do not decide whether the fabricated recording is forwarded, whether Nafees is lost, whether Ahanaf is found alive, or whether the surviving group is lost at Patenga (CANON_BRIEF 5.0). Those are canon. What the player decides is:

- how Montasir speaks, and to whom;
- what he owns and what he does not;
- whether he protects or exposes a person who is not in the room;
- how the unit grieves; and
- what the record says afterwards (the ending coda).

Four principles govern the system.

1. **Every active option writes at least one variable, or changes a declared threshold.** An option that changes only scene text is listed as "no write" and is allowed. A "no write" option is a real choice in the scene; it has no variable effect. (Amended in this revision. The earlier wording, "every choice writes at least one variable or flag", was contradicted by many "no write" entries and by flags with no reader.)
2. **Silence is a choice.** When the player does not speak, Montasir says nothing, and that is recorded as an action. Silence writes the consequence listed in its entry in section 1.1. That consequence may be "no write" (see principle 1). The entry is the authority for what silence does.
3. **No option is a moral score.** Options are different ways a tired, loyal, fallible person can act. The most "honest" option is not automatically the best one for every relationship, and the most "protective" option is not automatically right. The ending rules reward a coherent path, not a checklist.
4. **Endings are accumulated.** The record depends on state gathered across Chapters 01 to 07 and the plot decisions D1 to D4. It is decided once by the resolver in `ENDINGS.md` section 1. No decision file restates the resolver.

---

## 1.1 Decision inventory (single table, MIN-01 to MIN-09 and MAJ-01 to MAJ-06)

This is the one inventory of the nine minor and six major decisions. Writes are the numeric writes and flag writes that remain after the revision. Reads are the variables or flags that the decision's options or gates depend on. "Later read" names the threshold or gate that reads the write. Variable names: TRUST, ACC (ACCOUNTABILITY), BOND (TEAM_BOND), CIV (CIVILIAN_TRUST), TRUTH (TRUTH_DISCLOSED), STANCE (FORWARD_STANCE), PRIV (AHANAF_PRIVACY), PC (PRIVATE_CONFESSION). Pairs: M–N, M–A, M–T, M–H, N–A, N–T, N–H.

| ID | Ch | Decision (short) | Options and writes | Reads | Later read or gate |
|---|---|---|---|---|---|
| MIN-01 | 01 | Answer order in the first outage | (a) CIV +1, M–H +1; (b) TRUST +1; (c) CIV −1 | none | CIV scene threshold; M–H gate (MIN-03) |
| MIN-02 | 01 | Nafees's joke in the outage | (a) BOND +1, M–N +1; (b) BOND −1, M–N −1; (c) no write | none | BOND resolver input; M–N finale threshold |
| MIN-03 | 01 | Heba's first contact | (a) CIV +1, M–H +1; (b) M–H −1; (c) no write | M–H | M–H gate (≥ 1) for Chapter 04 queue data |
| MIN-04 | 02 | Team speculation about Ahanaf | (a) N–A +1, M–A +1; (b) ACC +1; (c) TRUST −1, N–A −1, M–A −1; (d) no write | M–A | M–A gate (MAJ-05 ask); ACC gate; N–A threshold (Chapter 06 reunion) |
| MIN-05 | 02 | Check the recording's metadata | (a) ACC +1; (b) no write; (c) no write | none | ACC gate. (b) and (c) differ only in scene text |
| MIN-06 | 03 | Missing-person desk | (a) CIV +1, M–H +1; (b) CIV −1, M–H −1; (c) no write | M–H | M–H gate (MIN-03); CIV threshold |
| MAJ-01 | 03 | Private confession to Taisir | (a) TRUST +1, ACC +2, M–T +2, PC = FULL; (b) PC = PARTIAL; (c) BOND −1, M–T −2, PC = DENIED; (d) M–T −1 | none | PC formula (MAJ-04 TRUST); PC = PARTIAL discovery in Chapter 06 (TRUST −2); ACC gate |
| MIN-07 | 04 | Leave a civilian call unanswered | (a) CIV +1, M–H +1; (b) no write; (c) CIV −1, M–H −1 | M–H | M–H gate; CIV threshold. (a) added in this revision, see REVISION_LOG |
| MAJ-02 | 04 | Relief-queue correction | (a) CIV +2, M–H +1, TRUTH +1; (b) ACC +1, CIV −1; (c) TRUST +1, CIV +1, M–T +1; (d) CIV −1, M–H −2 | M–H | TRUTH band (coda); M–H manner (finale, ≤ −2); CIV threshold |
| MAJ-03 | 05 | How the unit handles Nafees's loss | (a) BOND +3, TRUST +1, ACC +1, M–N +1, N–T +1, N–H +1; (b) BOND +1, CIV +1; (c) BOND −2, TRUST −1, M–T −1, M–H −1; (d) BOND −1 | none | BOND resolver input; ACC gate; N–T, N–H, M–N finale thresholds; TRUST rite text |
| MIN-08 | 05 | Nafees's last voice note | (a) BOND +1; (b) M–N +1; (c) no write | none | BOND threshold (≥ 5, coda wording); M–N finale threshold (≥ 2) |
| MAJ-04 | 06 | Public acknowledgment of the forwarding | (a) NAMED: TRUST +2 (−1 more if PC = DENIED), CIV −2, ACC +1, STANCE = NAMED; (b) UNIT: TRUST +1, CIV −1, STANCE = UNIT; (c) DEFLECTED: TRUST −2 (−3 if PC = FULL), CIV −2, STANCE = DEFLECTED; (d) SILENT: TRUST −1, CIV −1, STANCE = SILENT. TRUTH per stance (NARRATIVE_VARIABLES 2.5) | ACC (gate for (a)); PC (formula) | STANCE resolver input (ENDINGS 1.2); MAJ-06 gate |
| MAJ-05 | 06 | Ahanaf's private reason | (a) PRIV = KEPT; (b) if M–A ≥ 1: PRIV = KEPT, M–A +1; if M–A < 1: PRIV = EXPOSED, M–A −1, TRUST −1; (c) PRIV = EXPOSED, M–A −2, TRUST −1; (d) PRIV = KEPT (default), M–A −1 | M–A | PRIV resolver input (ENDINGS 1.2); TRUTH +3 when exposed (derived) |
| MIN-09 | 07 | Apology to Taisir | (a) M–T +2, ACC +1, BOND +1, TRUST +1; (b) no write; (c) no write | none | M–T threshold (≥ 1, Chapter 07 scene form); BOND resolver input; ACC gate |
| MAJ-06 | 07 | The Patenga reply | (a) gate: STANCE raised only if the gate is met (ENDINGS 1.1); otherwise recorded as (b); (b) no write; (c) M–T −1, BOND −1; (d) ACC +1, TRUST +1, BOND +1; (e) no write | STANCE, ACC (gate) | STANCE resolver input; BOND resolver input |

**Plot-level decisions.** D1 to D4 are registered in section 1.2. They are not counted in the nine MIN or six MAJ. The plot files and the screenplay use the same IDs.

**Count.** Nine minor (MIN-01 to MIN-09) and six major (MAJ-01 to MAJ-06) decisions. No decision was removed in this revision. Two decisions had flag-only options; those options are now "no write" (MIN-05 (b) and (c)) or keep their numeric write (MIN-07, MIN-08). See REVISION_LOG.

---

## 1.2 Plot-level decisions D1 to D4 (registered)

These four decisions are set in `01_STORY/PLOT_STRUCTURE.md` and used by the screenplay. They are registered here with the eight required items. Option names are the screenplay's own (CH01, CH02, CH03, CH04 and CH05 branch tags), so the IDs and option names must match in every file.

### D1 — The Day 5 civil notice (Chapter 01, Day 6 06:00)
1. **Situation.** The handover tick on the Day 5 sheet (22:50) was made without sending the civil notice. Taisir asks at the 06:00 team check.
2. **Options.** TOLD (Montasir says the notice was never sent); NOT TOLD (he says nothing).
3. **Immediate consequence.** TOLD: Taisir writes the fact in the unit log that morning. NOT TOLD: the log has no entry.
4. **Long-term consequence.** The tick is confirmed in Chapter 06 when TOLD, and discovered from the sheet when NOT TOLD. Text only.
5. **Affected characters.** Taisir (primary), Montasir.
6. **Variable changes.** TOLD: M–T +1, ACC +1. NOT TOLD: no write.
7. **Mission changes.** None in the screenplay. Closest MISSION_DESIGN ID (concept only, unconfirmed): M1-D1 (the notice). See 1.3.
8. **Ending influence.** Indirect, through ACC (MAJ-04 gate) and M–T.

### D2 — Forward of the clip (Chapter 02, Day 6 23:53)
1. **Situation.** After the forward to the squad at 23:52, Montasir may also send the clip to Heba's aid coordination group.
2. **Options.** SQUAD ONLY (no further send); SQUAD AND AID GROUP.
3. **Immediate consequence.** SQUAD AND AID GROUP: the group's chime; the group is the source of Heba's Chapter 04 line.
4. **Long-term consequence.** Heba's line in Chapter 04 and Chapter 05 names the people who went onto the water. Text only.
5. **Affected characters.** Heba (primary), the aid group's volunteers (unnamed), Montasir.
6. **Variable changes.** SQUAD ONLY: no write. SQUAD AND AID GROUP: CIV −1, M–H −2.
7. **Mission changes.** None in the screenplay.
8. **Ending influence.** Indirect. M–H −2 can close the MIN-03 queue-data gate in Chapter 04. At the finale, M–H ≤ −2 changes only Heba's manner; she is present in every ending.

### D3 — Search list for tomorrow (Chapter 03, Day 9 11:15)
1. **Situation.** The official Joint Cell list (endorsed by Taisir) or Heba's ground list is used for the Day 10 search.
2. **Options.** OFFICIAL; HEBA.
3. **Immediate consequence.** OFFICIAL: the team searches the wrong block; a neighbour's light is lost in the queue. HEBA: the team reaches the right bank and sees a torch; the tide turns. Ahanaf's near miss.
4. **Long-term consequence.** The near miss is told by Ahanaf in Chapter 06. Text only.
5. **Affected characters.** Montasir, Sohel, Heba, Ahanaf (absent, near miss).
6. **Variable changes.** OFFICIAL: CIV −1. HEBA: M–H +1.
7. **Mission changes.** The search route (Chapter 03 scene 9).
8. **Ending influence.** Indirect. CIV and M–H are read by the gate and threshold lists in NARRATIVE_VARIABLES section 5.

### D4 — Boat-team list (Chapter 04, Day 11 09:00)
1. **Situation.** Taisir assigns the boat team to the Joint Cell list or Heba's list. Nafees's loss is fixed in both branches.
2. **Options.** JOINT; HEBA.
3. **Immediate consequence.** HEBA: Shahana and her husband are in the first pickup. JOINT: they are not reached before the surge.
4. **Long-term consequence.** The Chapter 05 wall scene and the Chapter 07 scene vary by branch. Text only.
5. **Affected characters.** Taisir (decides), Heba, Shahana and her husband (unnamed in the decision), Nafees (on the boat).
6. **Variable changes.** JOINT: no write. HEBA: M–H +1.
7. **Mission changes.** The boat team's assignment (Chapter 04 boat leg).
8. **Ending influence.** Indirect, through M–H only.

### 1.3 Crosswalk (IDs used across files)

| Plot ID | Plot chapter and time | Screenplay labels | Nearest MISSION_DESIGN ID (concept only, not confirmed) | Decision-system ID |
|---|---|---|---|---|
| D1 | Ch01, Day 6 06:00 | D1 TOLD / NOT TOLD | M1-D1 (the notice) | none (D1 is a plot-level decision) |
| D2 | Ch02, Day 6 23:53 | D2 SQUAD ONLY / SQUAD AND AID GROUP | none. M2-D1 is the caveat on the forward, a different decision | none |
| D3 | Ch03, Day 9 11:15 | D3 OFFICIAL / HEBA | none. M3-D2 is the civilian woman's search, a different decision | none |
| D4 | Ch04, Day 11 09:00 | D4 JOINT / HEBA | M4-D2 (the release list), concept match only | none |
| D5 (PLOT only) | Ch06, Day 15 18:00 | Public statement, options A, B, C | Not in MISSION_DESIGN. Maps to MAJ-04 with MAJ-05 (option B's withheld reasons) | MAJ-04 and MAJ-05 |

D5 is not registered as a separate decision. PLOT_STRUCTURE D5 and SYNOPSIS section 9 describe it as deciding the ending. That is a second ending model, withdrawn by this revision (ENDINGS.md section 1). DIR-04 is asked to rename D5 to MAJ-04 and MAJ-05 in those two files (REVISION_LOG, routed items).

MISSION_DESIGN uses its own IDs (M{n}-D{k}) and its M7-D1 rule is not the rule of this file. EX-05 is asked to point M7-D1 to `ENDINGS.md` section 1 (REVISION_LOG, routed items).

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
- Options that depend on a relationship or ACCOUNTABILITY threshold are shown **with their lock condition visible in neutral terms**. Instead, a locked option is shown greyed and the character who would act is shown looking away. No number is ever displayed.
- The exception is MAJ-04, where NAMED is always selectable (see MAJ-04 in section 6). The player is never told the threshold. Its failure is shown in the scene itself, not as a locked button.

### 2.4 No variable display
- Variables are not shown on screen, in menus or in a log during play.
- A player may read the save file in the studio's QA build only. Players do not see a score.

---

## 3. Silence and inaction

Silence is an option in every major decision and in several minors. Its behaviour is the same everywhere:

1. The dialogue wheel offers a "Say nothing" choice, shown last and with no tone label.
2. Choosing it leaves Montasir's silence on the record. The scene continues with the other characters speaking into the gap.
3. Silence writes the consequence listed in its entry in section 1.1. That consequence may be "no write" (principle 1).
4. Silence never closes a later option. A character who was waiting for an answer will ask again, once, in the next scene. This does not change any variable.

**Inaction in the field** (MIN-07) is recorded when the window closes. The window never closes during the grief scenes of Chapter 05 or the reveal scenes of Chapter 06 (see section 4).

---

## 4. Time pressure

Time pressure is used only where it is part of the situation.

1. **Radio and queue windows (Chapters 01 and 04).** A caller's line stays open for a fixed window (about 12 seconds of play time). When the window closes, the call is recorded as unanswered. The window is shown as a line of static on the edge of the screen, not a countdown number.
2. **Chapter 02 suspicion scene.** The team's speculation runs for a fixed length of dialogue; Montasir's words can be delayed but the others keep talking. This is conversational pressure, not a timer.
3. **No time pressure** in Chapter 05 (the Quiet Hour), in the Chapter 06 reveal (once the confrontation begins), or at the Chapter 07 Patenga finale. Those scenes are paced by the player.
4. **MAJ-06 at Patenga** has no timer. A long silence there is allowed to run to the end of the scene, and the scene then moves on to the question and the sea surge (ENDINGS.md section 2).

---

## 5. Minor decisions

Each minor decision's writes are in section 1.1. The entries below give the situation, the options and the later read.

**MIN-01 — Answer order in the first outage (Chapter 01).** Two lines are open: an elderly caller asking which route is safe to the medical post, and a unit priority message from the command net. Options: (a) answer the caller first, (b) take the unit priority first, (c) say nothing. Later read: CIV and TRUST scene thresholds. The earlier flag CALLER_UNANSWERED is removed (NARRATIVE_VARIABLES 3.2).

**MIN-02 — Nafees's joke in the outage (Chapter 01).** Nafees makes a joke about the radio's personality while the team waits for the net to return. Options: (a) laugh and add a line, (b) snap that this is not the time, (c) say nothing. Later read: BOND resolver input; M–N finale threshold.

**MIN-03 — Heba's first contact (Chapter 01).** Dr Heba asks for two minutes at the medical post's gate to explain what the outage is doing to triage. Options: (a) listen and take her numbers, (b) treat her as a logistics problem and redirect her to the duty officer, (c) say nothing. Later read: the M–H ≥ 1 gate on Heba's queue data in Chapter 04.

**MIN-04 — Team speculation about Ahanaf (Chapter 02).** The team speculates, after the recording, that Ahanaf might have left them. Options: (a) defend him aloud ("he would not"), (b) say "wait for facts", (c) join the speculation ("he's been off for weeks"), (d) say nothing. Later read: the M–A gate for MAJ-05; the N–A threshold at the Chapter 06 reunion.

**MIN-05 — Metadata check (Chapter 02, after the forwarding).** Montasir can look at the file's properties, which show a creation time that does not match the claimed night, before Taisir's team confirms anything. Options: (a) check the file's properties now, (b) wait for the command desk's report, (c) say nothing. Writes: (a) ACC +1; (b) and (c) no write. The flag SELF_CHECK is removed, because nothing read it. Only option (a) has a variable effect. The ACC gate is its later read.

**MIN-06 — The missing-person desk (Chapter 03).** Montasir can go to the desk that holds the civilian missing-person sheets alone, or take Dr Heba, who has a contact there. Options: (a) go with Heba, (b) go alone, (c) say nothing and let Taisir send someone. Later read: M–H gate; CIV threshold.

**MIN-07 — Leave a civilian call unanswered (Chapter 04).** A medical-post line is open for its window while Montasir is in another task. Options: (a) take the line, (b) hand it to the duty officer, (c) say nothing (the window closes). Writes: (a) CIV +1, M–H +1 (added in this revision, so that taking the line has an effect); (b) no write; (c) CIV −1, M–H −1. The flag QUEUE_SILENCE is removed.

**MIN-08 — Nafees's last voice note (Chapter 05).** A short voice note from Nafees, recorded before he went out, is on Montasir's phone. He can play it to the room now, keep it, or say nothing. Options: (a) play it to the room, (b) keep it for later, (c) say nothing. Writes: (a) BOND +1; (b) M–N +1; (c) no write. The flag NOTE_HELD is removed. Later read: BOND threshold (coda wording); the M–N finale threshold.

**MIN-09 — Apology to Taisir (Chapter 07, before the Patenga reply).** Montasir can speak to Taisir alone at the water's edge before the others arrive. Options: (a) apologise for the forward and for the lie he let stand, (b) keep to the professional line ("the unit's position is clear"), (c) say nothing. Later read: M–T ≥ 1 (full truth at the shore without rupture); BOND and ACC.

---

## 6. Major decisions

Each major decision lists the eight required items: (1) the situation, (2) available dialogue or actions, (3) immediate consequence, (4) long-term consequence, (5) affected characters, (6) variable changes, (7) mission changes, (8) ending influence. The variable values match section 1.1. Item 8 names the input only. The rule is in ENDINGS.md section 1.

### MAJ-01 — Private confession to Taisir (end of Chapter 03)

1. **Situation.** The fabricated recording has spread. Taisir has asked Montasir, privately, what he knows about the first forward. Montasir knows he forwarded the file before he checked it. Ahanaf is still missing. Nafees is steady in the team room and is watching.
2. **Options.**
   - (a) Full confession: "I forwarded it before I checked it. The fault is mine."
   - (b) Partial account: "I shared a copy from the channel. I didn't think it through."
   - (c) Deny and redirect: "The channel was open to everyone. We don't know who sent the first copy."
   - (d) Say nothing; leave the question open.
3. **Immediate consequence.** Taisir's reply changes. After (a) she thanks him for telling her and removes his access to the public broadcast channel for two missions. After (b) she accepts the account and does not ask again. After (c) she notes it in the command log in front of him. After (d) she waits, and asks again in the next scene.
4. **Long-term consequence.** In Chapter 06, when the forwarding is exposed publicly, Taisir already knows the answer in (a). In (b) she finds the partial account was incomplete, which is written as TRUST −2 at discovery. In (c) she hears the full account from the investigation, the first breach of trust in the unit, written as TRUST −2 at discovery.
5. **Affected characters.** Taisir (primary), Nafees (watching, not told), Ahanaf (absent, implicated), Heba (not yet involved).
6. **Variable changes.** (a) TRUST +1; ACC +2; M–T +2; PC = FULL. (b) PC = PARTIAL. (c) BOND −1; M–T −2; PC = DENIED. (d) M–T −1 when she asks again. No flag for silence.
7. **Mission changes.** (a) Montasir is removed from the public broadcast channel for two missions in Chapter 04. This shapes MAJ-02: he cannot publish the correction himself and must refer it or hold it. (b) and (c) keep him on the channel. (d) the channel decision is taken by Taisir without him.
8. **Ending influence.** Indirect. PC is read by the MAJ-04 TRUST formulas. ACC (+2 at (a)) is read by the gates.

### MAJ-02 — The relief-queue correction (Chapter 04, The Human Queue)

1. **Situation.** The civilian relief queue is sending families to a collection point that the recording's rumour has made unsafe. Dr Heba has verified the route in part. She wants a correction broadcast now. Taisir has not decided. Montasir holds the channel only if MAJ-01 left him on it.
2. **Options.**
   - (a) Publish the correction now, with what is verified and a clear note of what is not.
   - (b) Hold the correction until the route is fully verified, and tell Heba why.
   - (c) Refer the decision to Taisir and say so.
   - (d) Say nothing.
3. **Immediate consequence.** (a) Civilians get a route within the hour. (b) Heba is angry but stays in the unit, and a family arrives at the old point before it is verified. (c) Taisir takes the decision and makes it in front of Montasir. (d) Heba goes to her own channel without telling anyone.
4. **Long-term consequence.** (a) The published correction becomes part of the record and adds 1 to TRUTH. (b) The hold is remembered by the families who waited. (c) The decision shows that the unit can share responsibility. (d) Heba's network stays separate. At the finale she stands apart from Montasir in manner, and she is present.
5. **Affected characters.** Heba (primary), Taisir, Montasir, the families at the queue (unnamed), Nafees (on the relief run).
6. **Variable changes.** (a) CIV +2; M–H +1; TRUTH +1. (b) ACC +1; CIV −1. (c) TRUST +1; CIV +1; M–T +1. (d) CIV −1; M–H −2.
7. **Mission changes.** (a) The relief route on the map is corrected for the next three missions. (b) The route is held and a verification mission is added. (c) Taisir gives the verification mission to a different unit. (d) Heba's route data is no longer shared with the unit.
8. **Ending influence.** Indirect. TRUTH +1 in (a) is read by the coda bands. M–H −2 in (d) is read by the Chapter 04 gate and by the finale manner. It does not decide the ending category.

### MAJ-03 — How the unit handles Nafees's loss (Chapter 05, The Quiet Hour)

1. **Situation.** Nafees has been lost while helping civilians. The body is not recovered in the scene; the death is not shown. The unit is in the civil-support room in the first hour after the news. Taisir has begun the official report. Montasir is holding Nafees's gear. There is no time pressure in this scene.
2. **Options.**
   - (a) Shared rite: the unit stops, sits together, reads Nafees's messages aloud, and Montasir speaks first.
   - (b) Official honour: Montasir files the citation, uses the unit's formal words, and keeps the roster in order.
   - (c) Solitary keeping: Montasir takes every watch, asks for no company, and refuses the roster change.
   - (d) Unspoken: no ceremony; the duty goes on and nobody says the name.
   - (e) Say nothing. The scene is held until the player speaks, then the default is (d) with the "say nothing" line.
3. **Immediate consequence.** (a) The room is quiet, then someone laughs at one of Nafees's old lines. (b) The formal words are read and Heba leaves before the end. (c) Taisir takes the watch back and sends him to sleep. (d) The next radio check happens on time and nobody looks up.
4. **Long-term consequence.** (a) The rite becomes the unit's shared memory. (b) The citation is true in its facts but it is the unit's story, not his. (c) The solitary keeping makes Montasir's later accountability look like penance, and the team reads it that way. (d) The unspoken loss is carried into the finale, where the unit hears Nafees's words for the first time together.
5. **Affected characters.** Nafees (absent; his messages are read), Taisir, Heba, Ahanaf (absent, remembered), Montasir (primary).
6. **Variable changes.** (a) BOND +3; TRUST +1; ACC +1; M–N +1, N–T +1, N–H +1. (b) BOND +1; CIV +1. (c) BOND −2; TRUST −1; M–T −1; M–H −1. ACC is not raised; grief alone is not accountability. (d) BOND −1.
7. **Mission changes.** (a) The unit's next mission is run by Taisir with a shared briefing, and Montasir speaks the first word. (b) The citation is attached to the mission log; a memorial route is named on the civilian map. (c) Montasir is assigned the night watch for three missions. (d) The unit's next mission proceeds as normal.
8. **Ending influence.** BOND is a resolver input (ENDINGS 1.2). ACC feeds the gates. M–N, N–T and N–H are read by the finale thresholds (NARRATIVE_VARIABLES 2.6).

### MAJ-04 — Public acknowledgment of the forwarding (Chapter 06, The Source)

This is the central public choice. Ahanaf has been found alive. The fabricated recording has been exposed by the investigation. A press briefing is set for the morning. The question is what Montasir says about his part.

1. **Situation.** The investigation has shown that the first forward came from Montasir's account, before verification. Taisir has asked him what he will say. The command desk and the civilian network both expect a statement.
2. **Options.**
   - (a) Named: "I forwarded the recording before I checked it. I was wrong, and I said so before anyone made me."
   - (b) Unit-level: "The unit forwarded an unverified recording. The error was ours to fix, and it is fixed."
   - (c) Deflected: "The recording circulated through an unknown channel. The unit acted in good faith."
   - (d) Say nothing; the investigation's findings stand alone.
   - Gate on (a): the statement is completed only if ACC is at least 5. If it is lower, the statement starts, halts, and is recorded as (b), "stopped short". The player sees Montasir stop mid-sentence. The player is not told the number.
3. **Immediate consequence.** (a) The press room is silent for a second. Taisir does not look at him. (b) The statement is read by the duty officer; Montasir stands beside her. (c) The camera holds on him while he speaks, and a journalist's question about the channel follows. (d) The briefing goes on without him.
4. **Long-term consequence.** (a) Reputation suffers; the civilian network remembers the name; the review records the statement. (b) Credibility is partly restored; the private cost falls on the unit. (c) The public account now contradicts the investigation, published the same week. (d) The silence is read as a second evasion.
5. **Affected characters.** Montasir (primary), Taisir (his commander and the one who has to stand beside the statement), Heba (the civilian network), Ahanaf (his name is in the investigation), the civilian public (unseen).
6. **Variable changes.**
   - (a) NAMED: TRUST +2 (−1 more if PC = DENIED); CIV −2; ACC +1; TRUTH +3 (derived); STANCE = NAMED.
   - (b) UNIT, or NAMED with ACC below 5 ("stopped short"): TRUST +1; CIV −1; TRUTH +2 (derived); STANCE = UNIT.
   - (c) DEFLECTED: TRUST −2 (−3 if PC = FULL); CIV −2; TRUTH 0 (derived); STANCE = DEFLECTED.
   - (d) SILENT: TRUST −1; CIV −1; TRUTH 0 (derived); STANCE = SILENT.
7. **Mission changes.** (a) Montasir is taken off operational duty for the morning and assigned to the civilian desk. (b) The unit is assigned the verification follow-up. (c) Montasir is removed from the civil support roster pending review. (d) No change to the roster; the review is opened by the command desk.
8. **Ending influence (input only).** STANCE is the first resolver input. The rule, and the gates, are in ENDINGS.md section 1.

### MAJ-05 — Ahanaf's privacy when the truth is found (Chapter 06, The Source)

1. **Situation.** The investigation has found Ahanaf alive. The reason for his absence is private, and it is part of why the recording was possible to shape. The investigation's report includes it. The press and the review board ask for the full account, including the reason. Ahanaf has asked to see Montasir before any statement is released. The content of the private reason is ASSUMPTION A-1 (section 7).
2. **Options.**
   - (a) Protect: Montasir keeps the private reason out of every statement and asks the review board to withhold it.
   - (b) Ask Ahanaf: Montasir asks him what he wants released. If M–A is at 1 or above, Ahanaf asks that it be kept private. If M–A is below 1, Ahanaf says, "Do what you have to," and the reason is released.
   - (c) Expose: Montasir releases the private reason himself, to clear the record and to explain the recording.
   - (d) Say nothing. The default is KEPT.
3. **Immediate consequence.** (a) The review board accepts the request, and the press is told the reason is personal. (b) Ahanaf's answer is given in the scene; in the "keep it" version he says Montasir was right to ask. In the "do what you have to" version he looks away and walks out. (c) The reason is printed in the morning statement and Ahanaf is in the room when it is read. (d) The default is applied and Ahanaf notices the silence.
4. **Long-term consequence.** (a) Ahanaf stays private, and the team learns he chose it. (b) The consent route is the only route in which Ahanaf chooses the outcome himself. (c) Ahanaf's trust in Montasir is broken; his distance is visible at the finale. (d) Ahanaf is left to read the default in the public record.
5. **Affected characters.** Ahanaf (primary), Montasir, Taisir (who must approve the review submission), Nafees (remembered: his messages mention Ahanaf), the public (the review board and press).
6. **Variable changes.** (a) PRIV = KEPT. (b) If M–A ≥ 1: PRIV = KEPT; M–A +1. If M–A < 1: PRIV = EXPOSED; M–A −1; TRUST −1. (c) PRIV = EXPOSED; TRUTH +3 (derived); M–A −2; TRUST −1. (d) PRIV = KEPT (default); M–A −1.
7. **Mission changes.** (a) The review submission is held, and the statement is shortened. (b) Ahanaf's role at the finale is the same in every ending: he is present and is part of the group. (c) The debrief is recorded in the review. (d) As (a).
8. **Ending influence (input only).** PRIV is the second resolver input. The rule is in ENDINGS.md section 1.

### MAJ-06 — The Patenga reply (Chapter 07, The Last Signal)

1. **Situation.** At Patenga Sea Beach, Nafees's recording is played. The four members of the surviving group (Montasir, Taisir, Dr Heba and Ahanaf) are present. The final question is spoken by Montasir in narration just before the surge (ENDINGS.md section 2). Montasir has the last word before the question.
2. **Options.**
   - (a) Finish the statement: he completes the account in his own voice, to the people in the room. This raises the stance only if the gate is met (ENDINGS.md section 1.1).
   - (b) Hold the stance: he says what he said before, without change.
   - (c) Say the old line: he returns to a deflecting phrase ("the channel was not ours to control"). The line is shown, and Montasir stops after the first words; STANCE cannot be lowered.
   - (d) Give the question back: he asks Taisir, Heba and Ahanaf to answer it, and waits.
   - (e) Say nothing. The recording plays to the sea and the scene moves on.
3. **Immediate consequence.** (a) If the gate is met, the unit hears the change in his voice. If not, the line stops in the middle and Heba picks up the thread. (b) The recording plays. (c) The room goes cold. (d) Taisir answers first; Heba answers after her; Ahanaf says a single line. (e) The recording plays alone.
4. **Long-term consequence.** The reply changes the words of the finale and the record. It does not change which people are at the beach, the sea surge, or the signal log card (ENDINGS.md section 2).
5. **Affected characters.** Montasir (primary), Taisir, Heba, Ahanaf, the recording of Nafees (delivered in all endings).
6. **Variable changes.** (a) If the gate is met: STANCE raised (UNIT to NAMED at ACC 6 or more, or DEFLECTED or SILENT to UNIT at ACC 5 or more). Otherwise recorded as (b). (b) None. (c) M–T −1; BOND −1; STANCE unchanged. (d) ACC +1; TRUST +1; BOND +1. (e) None.
7. **Mission changes.** None. Chapter 07 has no mission flow.
8. **Ending influence (input only).** The last input to STANCE. The rule is in ENDINGS.md section 1. It can raise the stance by one step only when the gate is met, and it cannot lower it.

---

## 7. Assumptions and open canon questions

**ASSUMPTION A-1 — Ahanaf's private reason (creative assumption, not canon).** The working draft is a health crisis he chose not to disclose, which led him to leave his post without filing. The mechanics of MAJ-05 do not depend on this content; they depend on the flag AHANAF_PRIVACY. The content must be ruled on by the Narrative Director before any script is written. (The screenplay CH06 A-1 already rules on it without a register entry; NC-04 and P-06.)

**ASSUMPTION A-2 — Origin of the accusing recording (creative assumption, not canon).** The recording combined a genuine short voice note from Ahanaf with sentences re-voiced and reordered by a synthesis tool, then posted by an unattributed account that gained attention by the outrage it caused. There is no single controlling figure. The decision system does not depend on this origin.

**Canon questions for the Narrative Director and the Owner.**
1. Confirm or replace ASSUMPTION A-1 (Ahanaf's private reason).
2. Confirm or replace ASSUMPTION A-2 (origin of the recording).
3. Confirm that Nafees and Ahanaf have no family relationship (the shared surname is not used to imply one).
4. The surge at Patenga is shown in the morning, per CANON_BRIEF 5.0. The screenplay's Chapter 07 scene is set at dusk. DIR-04 to align (REVISION_LOG, routed).

---

## 8. Quality checks against the brief

- At least three major decisions change the outcome: six are defined (MAJ-01 to MAJ-06). The outcome is set by the resolver in ENDINGS.md section 1.
- At least six minor decisions: nine are defined (MIN-01 to MIN-09).
- Each major includes all eight required items. Each plot-level decision (D1 to D4) includes all eight.
- Required majors are present: MAJ-04 (public acknowledgment), MAJ-05 (Ahanaf's privacy), MAJ-03 (Chapter 05, Nafees's loss).
- Silence is a recorded option in every major and in several minors. Silence writes its listed consequence, which may be "no write" (principle 1).
- Time pressure is limited to the outage and queue windows and never reaches the grief or reveal scenes. The finale has no timer.
- Every write in section 1.1 has a read site in NARRATIVE_VARIABLES section 5. No flag without a gate, resolver input or formula reader is kept.
- No villain is introduced. The forward, the fabrication and the exposure are the work of tired people, an unattributed account and a process that was not followed.
