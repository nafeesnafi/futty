# LAST SIGNAL: CHATTOGRAM — Mission Design

**Status: UNDER REVIEW.** Drafted by the Chief Product Officer (EX-05). Not QA-approved. Branching thresholds and variable ranges are ASSUMPTIONS pending the Creative Director (folder 05, not yet written).
**Read with:** `GAMEPLAY_DESIGN.md`, `PLAYER_SYSTEMS.md`, `INTERACTION_SYSTEMS.md`.
**Canon basis:** `../CANON_BRIEF.md`, sections 2, 4, 5 and 6. Chapter names are canon and used verbatim.

---

## 0. Shared rules for every mission

**Numbering.** Mission number equals chapter number. The Prologue is Mission 0. THE QUIET HOUR is Mission 5.

**Template.** Every mission lists: objectives; scene sequence; civilian assistance; verification (source set and outcomes); decisions (ID, options, consequence, variable direction, ending influence); failure states (each with an alternate scene and rejoin point); and the chapter-end condition.

**Memory cap.** The campaign contains no more than 10 memory sequences (`INTERACTION_SYSTEMS.md`, section 5.4). Two are required for story comprehension: the Ahanaf notebook sketch in Mission 2 and the tiffin carrier in Mission 5. The remaining eight are optional and assigned by the Narrative Director within this cap.

**Decision IDs.** Format M{n}-D{k}. Each mission contains at least one decision that changes a persistent variable. Three decisions are major (they change the ending family): M2-D1, M4-D2, and M6-D2. The final decision M7-D1 resolves the endings.

**Variables used.** TRUST, ACCOUNTABILITY, TEAM_BOND, CIVILIAN_TRUST, TRUTH_DISCLOSED (none / partial / full), and CHARACTER_RELATIONSHIPS (four values: Taisir Mustafa, Dr Heba, Nafees Abrar, Ahanaf Abrar). No other persistent variable is used. Chapter-local flags are allowed (`PLAYER_SYSTEMS.md`, section 8.1).

**Variable direction** in this document means the direction and rough size of the change (for example, "CIVILIAN_TRUST down, small"). Exact values are the Creative Director's.

**No failure ends the game.** Every failure state routes to an alternate scene and rejoins the main line. The word "failure" in this document means a state the player did not intend, not a game-over.

**No hard timers.** No scene, decision or assistance task expires. Silence and absence are choices with authored consequences.

**Geography.** Only Patenga Sea Beach is named as a location. Other locations are described by function (shelter hall, relief desk, clinic waiting area, family room, street). All location layouts are UNVERIFIED pending folder 08_CHATTOGRAM_GEOGRAPHY. Sensitive sites are ambient background only and never objectives.

**Combat.** Non-graphic and cinematic only. Campaign stance: no player-controlled firing (ASSUMPTION, `GAMEPLAY_DESIGN.md`, section 6.3). No weapon handling or tactics appear in any mission.

**Ending computation (summary, detailed in M7).** The final decision is the player's choice. The cumulative record decides whether that choice resolves into its own ending or flows into Ending A, THE TRUTH.

---

## Mission 0 — THE FIRST DAY (Prologue)

**Objectives**
- Meet Montasir's ordinary life: the unit, the team room, the city, and the friends.
- Learn the basic verbs: talk, examine, phone, Keepsakes.
- End on the first sign that something extraordinary is happening.

**Scene sequence**
1. *Morning in the team room.* Montasir, Nafees and Ahanaf trade jokes about the rota. Nafees is funny and generous; Ahanaf is quiet and reads. Taisir enters with the day's order. Tone and humour are introduced. No crisis.
2. *The street and a tea stall.* A walk through the civilian day. Ambient voices, a vendor, a child who asks about the radio. Optional conversation with the vendor (a Share topic about the weather and prices).
3. *The unit's supply corridor.* A short task: Taisir asks Montasir to take a message to the relief desk. The message is routine. The player learns the phone and the Messages app.
4. *The relief desk.* A civilian family asks about a bus that does not come, and about where they should wait. A brief Help topic. Dr Heba is not in this mission.
5. *Evening on the seafront approach.* Nafees, Montasir and Ahanaf talk about the future. Humour and honesty. The first unusual radio silence, then a single garbled line on the unit net.
6. *End card.* The garbled line recurs on the phone as an unknown message with no source label. Ends the Prologue.

**Civilian assistance.** Relay a routine message to the relief desk and report back what the family says (Help topic, one line of response).

**Verification (Source Check 0, "the stop note").** After scene 3, the relief desk's note tells Montasir that a family's pickup is at one stop. The family's own card names another stop. Source set: the relief-desk note (written from an older sheet, shown by its date line); the family's card; a radio log line about the stop; a clerk's remark.
- Correct result: **Partly confirmed.** The card is the family's own record; the note was copied from an earlier sheet. The basis line names both.
- Partly correct: **Unconfirmed**, with the card not compared.
- Wrong result: **Confirmed** on the note alone. Accepted. Consequence: in scene 4 the family returns from the wrong stop, tired but not angry, and says so. CIVILIAN_TRUST down, small. Nafees makes a joke that the sheet is older than the tea.
- The stakes are deliberately low. The player learns the workflow where a wrong result costs a family a walk.

**Decisions**
- **M0-D1 (minor): the morning rota.** Montasir may ask Taisir to change Montasir's shift so he can visit a civilian family, or accept the rota as set. Options: ask, or accept. Consequence: the player who asks gets a short scene with Taisir who agrees, with one line about discipline. Variables: TEAM_BOND small up if asked politely (Plain or Serious), CHARACTER_RELATIONSHIPS (Taisir) small down if asked with Lighten. Ending influence: none. Later reads: Mission 1 scene 5 (Taisir's view of the unit's discipline) and Mission 3 scene 5 (Taisir's private question). Included so that the first decision has a visible cost.

**Failure states**
- None in the sense of this document. Variations: if the player ignores the team's joke, Nafees says it again later in the scene, slightly less cheerfully. If the player skips the relief-desk task, a different civilian reports to Taisir. If the player marks the stop note Confirmed, the family goes to the wrong stop (see Verification). Rejoin at scene 5.

**Chapter-end condition.** Scene 6 has played; the garbled line is in the Messages app with no source label.

---

## Mission 1 — THE STATIC

**Objectives**
- Understand the communication failure: the phone and the radio do not agree.
- Help civilians get accurate information.
- Meet Dr Heba and understand that she is working independently.
- Experience the first major team conflict.

**Scene sequence**
1. *The team room, no signal.* Messages arrive late and out of order. The unit's radio logs show two versions of the same order. Taisir asks the team to sort out the logs.
2. *The relief desk and a shelter hall.* Civilians ask whether the road is open. Conflicting answers arrive from three sources. The player may check each and must give each family an answer.
3. *Dr Heba at the clinic waiting area.* Introduction. Dr Heba is direct and busy, with her own list of patients and her own objectives. She asks Montasir for a route to a clinic. He does not know it. She is not impressed; she is not cruel.
4. *The first verification.* A message claims a bridge is closed. The player checks it against the radio log and the civilian accounts.
5. *The team argument.* Nafees thinks the message is a rumour and makes a joke about it. Taisir wants the unit to tell civilians nothing until the log is clear. Montasir must take a position.
6. *End card.* The unit sends the civilians a notice. The notice is based on the player's Source Check result (or on Taisir's instruction if the player has not checked).

**Civilian assistance.** Help a family find the correct relief point using the clearest source. A correct answer is accepted; an approximate one is accepted with a note that the family will check again.

**Verification (Source Check 1, "the bridge message").**
- Source set: the message; the unit radio log (two versions, different times); a civilian account from the shelter hall; a clinic note.
- Correct result: **Partly confirmed.** The bridge was reported closed in one version of the log and open in another; the clinic note says the clinic received patients from the far side that morning.
- Partly correct result: **Unconfirmed**, with a note that the civilian account is the only one saying "closed".
- Wrong result: **Contradicted** on the basis of the civilian account alone, or **Confirmed** on the basis of the message alone. Both are accepted. Consequence: the notice to civilians is wrong; a civilian at a search point raises it in Mission 2 scene 2 (later reference); CIVILIAN_TRUST down.

**Decisions**
- **M1-D1: the notice.** Options: publish the notice with the verified basis (Partly confirmed, slower); publish the short notice Taisir wants (no detail); hold the notice until the next radio check. Consequence: CIVILIAN_TRUST and TEAM_BOND. Variables: publishing with basis raises CIVILIAN_TRUST; holding is accepted by Taisir but lowers TEAM_BOND slightly with Nafees. Ending influence: this decision sets the early pattern of openness that Mission 7 can pay off.
- **M1-D2: Dr Heba's route request.** Options: help with the route as known; say you do not know and offer to find out; ignore her. Consequence: CHARACTER_RELATIONSHIPS (Dr Heba) up for honesty, down for ignoring. Variables: small.

**Failure states**
- *Missed call.* If the player does not answer a civilian's call on the Civil Net within the scene, the scene continues without the call. The civilian is helped by Taisir instead, and the scene shows the result. Alternate scene: the clinic receives its patients later than the player would have helped them. Rejoin at scene 4.
- *Wrong notice.* If the wrong basis is published, a civilian returns in scene 2 of Mission 2 with the consequence. Rejoin at Mission 2 scene 1.

**Chapter-end condition.** Notice issued (M1-D1 resolved or deferred); Dr Heba introduced; CHARACTER_RELATIONSHIPS (Dr Heba) has been set by M1-D2.

---

## Mission 2 — UNVERIFIED

**Objectives**
- Ahanaf is missing. Establish what the team knows and what it does not.
- A recording appears online, attributed to Ahanaf, accusing the team of abandoning civilians.
- Montasir forwards it before verifying it (canon, fixed).
- Begin the verification that the player can complete later.

**Scene sequence**
1. *The unit's empty chair.* Ahanaf did not return from his assignment. Nafees is angry and frightened and covers it with jokes that fail. Taisir has incomplete information and says so.
2. *The missing-person search.* A short walk to two civilian points. Civilians say they saw him, or did not. Conflicting accounts.
3. *The recording arrives.* An audio file in a civilian channel, forwarded to the unit. The file's label names Ahanaf. A civilian group asks the unit to confirm it is his voice.
4. *The forward (fixed).* Montasir forwards the recording to the civilian group. The player chooses the caveat wording (M2-D1). The forward always happens.
5. *Nafees defends his friend.* A confrontation in the team room. Nafees says the recording is not Ahanaf's way of speaking. Taisir wants the unit to stop talking about it.
6. *The night watch.* Montasir listens to the recording alone in the Recordings app, and examines Ahanaf's notebook (a Keepsake).

**Civilian assistance.** A civilian woman asks the unit whether her son, who was with a relief team, is safe. The player may answer with what is known (Partly confirmed) or with reassurance (Plain, no basis). Either is recorded; reassurance is recorded as a promise, and it matters in Mission 3.

**Verification (Source Check 2, "the recording").**
- Source set: the recording and its metadata summary (time stamp, route label); the unit radio log for the relevant hour; Ahanaf's notebook entry (Keepsake, memory trigger); a message from Nafees about Ahanaf's habits; a civilian account of the place the recording names.
- Correct result available in Mission 2: **Unconfirmed**, with a basis line: the time conflicts with the radio log, but the decisive source is not yet in hand.
- Correct result after Mission 3 (ledger found): **Contradicted** (time conflict confirmed; Ahanaf was signed for a relief point in a ledger at the time). Full exposure of fabrication is not possible until Mission 6. The game never gives the player a full "fabricated" result before Mission 6.
- Partly correct: **Partly confirmed** on the basis of the voice (Nafees's view) alone.
- Wrong result: **Confirmed** on the basis of the voice. Accepted. Consequence: the claim is repeated to Taisir and the civilian group, and CIVILIAN_TRUST and TRUST drop.

**Decisions**
- **M2-D1 (MAJOR): the caveat on the forward.** Options: (a) "Forwarding, not sure it's him, checking now." (b) "This is Ahanaf. Share it." (c) Forward with no comment (the default if the player does not write a caveat). Consequences: (a) is the most honest available at this point; CIVILIAN_TRUST down, small (the group is told it is unverified); ACCOUNTABILITY up, small; TEAM_BOND holds. (b) TEAM_BOND down sharply with Nafees and Taisir; TRUST down; ACCOUNTABILITY down. (c) TEAM_BOND down, small. Ending influence: (a) keeps Ending A and Ending B open; (b) makes Ending C more likely; (c) is neutral and is the baseline for C. The forward itself is not optional; the wording is. Canon note: the forward is fixed (canon section 2). What the player controls is what is said at the time and what follows.
- **Affected characters:** Nafees (strongly), Taisir, Ahanaf (absent), the civilian group and the civilian woman at the search point.
- **Later reads:** Mission 2 scene 2 (the civilian woman's answer, which reads CIVILIAN_TRUST); Mission 3 scene 4 (the search point, which reads CIVILIAN_TRUST and CHARACTER_RELATIONSHIPS for Nafees through his silence); Mission 6 scene 4 (the civilian group's reception of the verified account, which reads CIVILIAN_TRUST); Mission 7 scene 2 (Taisir's reference to the forward, which reads TRUST).
- **Long-term consequence:** the wording becomes part of the record Montasir must answer for in Mission 6 and Mission 7. The forward itself is never undone.
- **M2-D2: Nafees's defence.** Options: side with Nafees; side with Taisir; stay silent. Consequences: CHARACTER_RELATIONSHIPS (Nafees and Taisir) move in opposite directions for the two sides. Staying silent is recorded and both characters remember it. Variables: TEAM_BOND.

**Failure states**
- *Refusal to open the recording.* If the player does not play the recording, Nafees plays it aloud in the team room at the start of scene 5. Alternate scene: the team hears it together, which is worse for TEAM_BOND. Rejoin at scene 6.
- *Forward not made in time.* Not possible. The forward is scripted and always occurs. The player's only choice is its wording.
- *Missed civilian reassurance.* If the player does not answer the civilian woman, a later scene in Mission 3 shows her waiting at the search point and asking for the unit by name. Rejoin at Mission 3 scene 1.

**Chapter-end condition.** The forward has occurred; M2-D1 is resolved (or deferred and resolved by Taisir in scene 6 with the basis "forwarded without comment"); Ahanaf's notebook trigger has been offered once.

---

## Mission 3 — NAMES ON THE LIST

**Objectives**
- Build the missing-person picture from records and civilian accounts.
- Compare lists, which disagree.
- Complete the decisive verification (ledger) which is the basis for later exposure.
- Rising mistrust inside the unit and among civilians.

**Scene sequence**
1. *The relief desk ledger.* A long handwritten ledger of names, times and relief points. Some names appear twice with different numbers. The player is asked by a volunteer clerk to help correct the entries.
2. *Civilian accounts.* Two families describe the same morning differently. One is certain; one is unsure.
3. *Dr Heba's list.* Dr Heba has a patient list from the clinic. She wants the unit to check it against the relief desk so that families are not searched for twice. Her objective is independent (canon section 3).
4. *The search point.* The woman from Mission 2 is waiting. She asks the unit by name. The player's Mission 2 answer determines her tone.
5. *The team's suspicion.* Taisir privately asks Montasir whether he is certain of the forward's wording. Nafees does not talk to Montasir for a scene.
6. *The ledger find.* The player finds the page where Ahanaf is signed for a relief point at the time the recording names. Completing this unlocks the Contradicted result in Source Check 2.

**Civilian assistance.** Correct the duplicate entries for a family, using two sources (the ledger and the clinic list). Correct entries are accepted; incorrect entries put a family on the wrong list, which becomes a failure state.

**Verification (Source Check 3, "the duplicate names").**
- Source set: the two lists; the ledger page; the civilian accounts; Dr Heba's clinic list.
- Correct result: **Partly confirmed** that the duplicates reflect two different clerks' entries, not two people.
- Partly correct: **Unconfirmed**, leaving the duplicates open.
- Wrong result: **Contradicted** (two people), which sends a family to search for a person who is not missing. Accepted; consequence in failure state below.

**Decisions**
- **M3-D1: Taisir's private question.** Options: tell her the truth about the forward's wording; say you are certain; say you do not know. Consequence: TRUST and CHARACTER_RELATIONSHIPS (Taisir). Honesty raises both slightly and sets a flag for Mission 6.
- **M3-D2: the civilian woman's search.** Options: give her the ledger result; give her a promise; send her to the relief desk. Consequence: CIVILIAN_TRUST. A promise is recorded and is kept or broken in Mission 4 scene 2 (kept if the player helps in Mission 4; broken if not, and the scene shows it).

**Failure states**
- *Wrong family list.* If a family is placed on the wrong list (Source Check 3 wrong, or the duplicate correction wrong), the family returns in Mission 4 scene 2 to correct it. Alternate scene: a family searches a temporary shelter for the wrong name, and the clerk apologises. Rejoin at Mission 4 scene 1.
- *Missed ledger page.* If the player does not find the page, Dr Heba mentions it in scene 3 and the Contradicted result becomes available from her account. Rejoin at scene 5.

**Chapter-end condition.** Source Check 2 has a Contradicted result available; M3-D1 and M3-D2 resolved or deferred.

---

## Mission 4 — THE HUMAN QUEUE

**Objectives**
- Understand that information affects real people at a clinic and relief point.
- Assist Dr Heba's expanded role in practical care.
- Decide how a list of civilians is released to relief teams.
- Tension without graphic violence: sounds, distance, crowds, a delayed transport.

**Scene sequence**
1. *The queue at the relief point.* Crowds, numbered tokens, a long wait. A quiet, tense scene with no conflict.
2. *The family from Mission 3.* They come to correct their entries. The player can help correct them or send them to Dr Heba.
3. *The clinic's waiting area with Dr Heba.* Dr Heba's expanded role: she is triaging, and needs the unit's list to plan transport. She is blunt and kind. She is not a decorative character; she has her own priorities.
4. *Taisir's order.* Taisir has a directive from the unit to release a list to a relief partner. The list is partly unverified.
5. *The decision.* M4-D2 is taken here.
6. *The transport delay.* A bus or truck is late. A family waits. The scene shows the consequence of the list.

**Civilian assistance.** Help Dr Heba read a list of patients aloud to families who cannot read it, and record their responses in the Messages app. This is the task that pays off the Mission 3 promise.

**Verification (Source Check 4, "the release list").**
- Source set: the release list (with entries marked unverified); Dr Heba's clinic note; the relief desk ledger; a civilian account of a transport route.
- Correct result: **Partly confirmed**, with the unverified entries flagged.
- Partly correct: **Unconfirmed** on the whole list.
- Wrong result: **Confirmed** on the whole list. Accepted. Consequence: a family is placed on a transport that is not coming.

**Decisions**
- **M4-D2 (MAJOR): the release list.** Options: (a) release the full list as directed, unverified entries included (fast; some families are sent for names that are wrong); (b) hold the list until the flagged entries are checked (slower; Dr Heba's patients wait longer); (c) release a partial list of verified entries and flag the rest openly. Consequences: (a) CIVILIAN_TRUST down if an error follows; TEAM_BOND up with Taisir (she gets her order). (b) CIVILIAN_TRUST up; TEAM_BOND down with Taisir; CHARACTER_RELATIONSHIPS (Dr Heba) up. (c) balanced; the player is seen to take responsibility; ACCOUNTABILITY up small. Ending influence: (b) and (c) are the paths that keep Ending A and B open; (a), followed by an error, moves toward Ending C.
- **Affected characters:** families in the queue, Dr Heba (her patients and her objective), Taisir (her order), Nafees (his reaction to the error, if one occurs).
- **Later reads:** Mission 4 scene 6 (the transport, which reads CIVILIAN_TRUST); Mission 5 scene 6 (the team room, which reads TEAM_BOND and CHARACTER_RELATIONSHIPS for Taisir and Dr Heba); Mission 6 scene 4 (the civilian group, which reads CIVILIAN_TRUST); Mission 7 scene 5 (the families on the beach, which reads CIVILIAN_TRUST).
- **Long-term consequence:** the option taken here decides whether the unit's first large public-facing act was accurate. Mission 6 reads that record when Montasir is asked to account for it.
- **M4-D3: Dr Heba's objective.** Options: help her get a transport early; ask her what she needs; defer to Taisir. Consequence: CHARACTER_RELATIONSHIPS (Dr Heba) and TRUST.

**Failure states**
- *Delayed assistance.* If the player does not help Dr Heba read the list in scene 3, a family waits longer. Alternate scene: a different volunteer reads it, and the family's reaction is recorded. Rejoin at scene 4.
- *Wrong transport.* If M4-D2 is (a) and the list is wrong, the family is sent on a wrong transport. Alternate scene: the family is returned by the transport in scene 6, shaken. The scene is tense but not graphic. Rejoin at scene 6's end.
- *Promise broken.* If the Mission 3 promise is not kept, the civilian woman's scene in this mission shows her looking for the unit. Rejoin at scene 5.

**Chapter-end condition.** M4-D2 is resolved (or deferred and resolved by Taisir's order). The transport scene has played (with the consequence shown).

---

## Mission 5 — THE QUIET HOUR

**Canon requirement:** Mission 5 has no combat and no gameplay-punishing failure state. This mission meets both requirements.

**Objectives**
- Live through the loss of Nafees Abrar, which is fixed canon and is not a player failure.
- Let the scene breathe. Remaining characters grieve differently.
- Show the consequences of the loss for the team and for Montasir, and let the player act on them.

**Design statement.** The loss is not caused by a choice the player makes. Nothing in this mission makes it more or less likely to happen. Choices in this mission change tone, relationships and what the player remembers. No choice in this mission produces a game-over, a reload prompt, or a rewarded outcome.

**Scene sequence**
1. *The quiet hour.* Ambient sound only: the sea approach, a radio hum, a distant horn. No goals on the HUD. Montasir has been given a short task at the shelter hall (a family, a child's medicine).
2. *The shelter hall.* The player helps the family. The task is ordinary and warm. Nafees is elsewhere, helping civilians on the approach road. Radio traffic is quiet.
3. *The approach road.* The player receives a radio request that Nafees is helping a group of civilians. The sound changes. Scripted and non-graphic.
4. *The cut.* The scene cuts to the team room. No sight of the event. A radio voice reports that Nafees has been lost. The loss is spoken in plain language by Taisir.
5. *The tiffin carrier.* The player may examine Nafees's tiffin carrier (a memory trigger, required, with content warning, see `INTERACTION_SYSTEMS.md`, section 5). The memory is the only required memory in this mission.
6. *The team in the room.* Taisir, Dr Heba and Ahanaf's absence. Each grieves differently: Taisir with procedure; Dr Heba with practical work; Ahanaf's absence (he is still missing) present in every line. The player can speak, be silent, or leave.
7. *Montasir alone.* The player may walk the approach. No task. Silence is the default. The scene ends when the player chooses to return.

**Civilian assistance.** The shelter hall task in scene 1 is the only required assistance. It is warm, not tactical, and it is not a timer.

**Verification (Source Check 4b, "the stock room").** During scene 1 a volunteer's message says the children's fever medicine has been moved to the store room at the back of the shelter hall. Source set: the message; the hall attendant's stock note (dated the previous day); the family's own account of where they were told to go; a second volunteer's remark.
- Correct result: **Partly confirmed.** The stock note is a day old, and the attendant's remark confirms the move. The basis line names both.
- Partly correct: **Unconfirmed**, with the attendant's remark not compared.
- Wrong result: **Confirmed** on the message alone. Accepted. Consequence: the family walks to the wrong room. A volunteer walks them back, and the scene is a quiet alternate beat of a few lines. No variable changes.
- This check is mundane by design. It concerns no one on the team and no decision of the mission, and it cannot cause a loss.
- No other verification is required. Source Check remains available for any open item.

**Decisions**
- **M5-D1: how Montasir speaks to the team.** Options: speak plainly about his part in the recording (Plain); speak with weight about Nafees (Serious); say nothing and leave. Consequence: CHARACTER_RELATIONSHIPS and TEAM_BOND. Plain speech about the recording raises CHARACTER_RELATIONSHIPS with Taisir; Serious speech about Nafees raises it with Dr Heba. Silence moves no variable in either direction: the team reads it as grief, not as blame or praise. The choice is recorded in the Journal and read in Mission 6 scene 5 only as something that was or was not said. Ending influence: Plain speech supports Ending A and B. Silence does not move the ending.
- **M5-D2: the tiffin carrier.** Options: keep it as a Keepsake; give it to Dr Heba to return to Nafees's family (a civilian-facing action); leave it in the team room. Consequence: TEAM_BOND and CIVILIAN_TRUST (small). None is wrong. Each shows a different way to carry the loss.

**Failure variations (not failure states).**
- *Arriving late at the civilian task.* If the player is slow to reach the shelter hall, the family has already been helped by a volunteer. The scene is the same, with a different person present. Rejoin at scene 3.
- *Not examining the tiffin carrier.* The memory is required for the chapter, so it is presented in scene 5 regardless, by Taisir picking up the carrier and handing it to the player. Rejoin at scene 6.
- *Wrong stock room.* Handled by Source Check 4b. Alternate beat: a volunteer walks the family back. Rejoin at scene 2.
- *Leaving the team room early.* The scene ends at the player's choice. The team has no further lines that day. Rejoin at Mission 6 scene 1.

**Chapter-end condition.** Nafees's loss has been delivered (scene 4); the tiffin memory has been shown (scene 5); M5-D1 has been resolved or deferred.

---

## Mission 6 — THE SOURCE

**Objectives**
- Find Ahanaf, alive.
- Expose the fabricated recording and explain the chain of ordinary mistakes that produced it.
- Confront Montasir's responsibility for the forward, and the characters' own responsibility.

**Design statement.** There is no mastermind. The chain: a missing man is misidentified in a list; a volunteer shares his phone with a civilian; old voice notes of Ahanaf are edited into a new message by a community volunteer who wanted attention; a relief coordinator passes on the unverified message; Montasir forwards it. Each link is small. The game does not have a character who explains the whole chain. The player assembles it from fragments.

**Scene sequence**
1. *A delayed message, then news from a clinic.* When the network returns, Tidemark delivers a message from Nafees that was sent during Mission 5 and held while signal was down. It is mundane and warm: a joke about the tiffin carrier and a request to bring tea to the approach. It contains no evidence and the game never treats it as evidence. No Lighten reply is offered to this message in any scene; the player may answer in Plain or Serious, or not at all. Then Dr Heba's team reports a man matching Ahanaf's description in a civilian clinic in another area. The team goes (scripted, non-graphic).
2. *Ahanaf found alive.* Reserved, exhausted, alive. He has his own account and is not a plot device. He is angry and grieving about Nafees.
3. *The chain.* Ahanaf and the civilian volunteer who had his phone explain. The volunteer is contrite. The community editor is a Contacts entry, not an antagonist on screen.
4. *Source Check 5, the full exposure.* The player assembles the sources. The fabrication is shown. The civilian group that received the recording is then given the verified account. If CIVILIAN_TRUST is high, they read it and ask one question. If it is low, they ask to see the named source first, and the player can show the basis line from Source Check 5 or Dr Heba's clinic note. Either way the group's reply is recorded and read in Mission 7.
5. *Confrontation with Taisir.* The player may confront Taisir about the handover and the directive. Taisir takes responsibility for her part in the release and does not forgive herself quickly.
6. *Montasir's responsibility.* Dr Heba challenges Montasir on the forward. Nafees is not present; his absence is the consequence.
7. *The disclosure decision.* M6-D2 is taken here.

**Civilian assistance.** Dr Heba asks the team to take a verified account to the civilian group that received the recording. The player may do this, or send the account through Taisir.

**Verification (Source Check 5, "the source").**
- Source set: the original voice notes (in Ahanaf's own file, shown by him); the metadata of the disputed recording; the volunteer's account; the editor's contact history; the radio log; Ahanaf's own statement.
- Correct result: **Contradicted**, with the full basis: the recording is assembled from older notes, and the metadata matches the editor's device, not the original file.
- Partly correct: **Partly confirmed** that the notes are Ahanaf's, with the assembly unexplained.
- Wrong result: **Confirmed** that the recording is Ahanaf's message. Accepted. The consequence is that Ahanaf is accused again in the next scene by a civilian; the scene shows the cost.

**Decisions**
- **M6-D1: the confrontation.** Options: confront Taisir with the directive; ask her what she would do again; say nothing. Consequence: TRUST and CHARACTER_RELATIONSHIPS (Taisir).
- **M6-D2 (MAJOR): disclosure.** Options: (a) disclose the full account internally, to the unit and to command, including the forward and Montasir's part in it (sets TRUTH_DISCLOSED to partial; ACCOUNTABILITY up). This step is internal only; the public step belongs to M7-D1; (b) disclose the verified chain internally, to the unit and to command, with Ahanaf's privacy and the civilians' names protected and without the detail of Montasir's part (sets TRUTH_DISCLOSED to partial; ACCOUNTABILITY up, small); (c) hold disclosure until Ahanaf agrees (TRUTH_DISCLOSED stays none for now; ACCOUNTABILITY unchanged; TEAM_BOND down if Taisir and Dr Heba disagree). Ending influence: (a) keeps Ending A open and turns the public step in M7-D1 into a question of courage rather than of information; (b) keeps Ending B open if TEAM_BOND holds; (c) leaves TRUTH_DISCLOSED at none and is the path most open to Ending C if the player avoids speaking later.
- **Affected characters:** Taisir (her part in the release), Dr Heba (who challenges Montasir), Ahanaf (whose privacy is at stake), Nafees (absent; his delayed message is read at scene 1).
- **Later reads:** Mission 6 scene 4 (the civilian group, which reads CIVILIAN_TRUST); Mission 7 scene 2 (Taisir, which reads TRUST and TEAM_BOND); Mission 7 scene 6 and M7-D1 (the gates for Ending B and Ending C read TRUTH_DISCLOSED, TEAM_BOND and ACCOUNTABILITY).
- **Long-term consequence:** sets the internal truth the unit holds. Ending B requires it; Ending C can only hold if the internal truth stays private.

**Failure states**
- *Confrontation ends badly.* If Taisir walks out during scene 5, the alternate scene is Montasir speaking to Dr Heba instead. The disclosure question is still asked. Rejoin at scene 6.
- *Ahanaf not approached.* If the player does not speak with Ahanaf in scene 2, he speaks with Dr Heba and the account reaches the player through her. Rejoin at scene 3.

**Chapter-end condition.** Ahanaf has been found alive (scene 2); Source Check 5 has been completed or deferred; M6-D2 has been resolved or deferred.

---

## Mission 7 — THE LAST SIGNAL

**Setting.** Patenga Sea Beach, the primary location of the chapter. Geography UNVERIFIED pending folder 08; the layout of the approach and beach is not specified here.

**Objectives**
- Reconcile relationships where the player has earned it.
- Live with the consequences of Montasir's decisions.
- Make the final decisions.
- Hear Nafees's recording, which he made for his own reasons and which is delivered as the last signal.
- Montasir reflects on courage.

**Scene sequence**
1. *The beach approach.* Quiet, daylight, people walking. Civilian families and fishing boats in the distance. No threat. Families from the shelter hall and the clinic are on the sand. Whether they come to Montasir (CIVILIAN_TRUST high), wait for him to approach (medium), or keep their distance (low) is read from CIVILIAN_TRUST, and it shapes the epilogue.
2. *Taisir.* A conversation about the unit's future. Reconciliation is possible if TRUST and CHARACTER_RELATIONSHIPS allow.
3. *Dr Heba.* Her work continues. She is not forgiving or unforgiving by default; the player's history decides her tone.
4. *Ahanaf.* A conversation about the recording and about Nafees. Ahanaf is reserved; the scene does not resolve everything.
5. *Nafees's recording.* Delivered on the Recordings app and played on the sand. It is an original message, not a copy of any existing work. It is about courage and about keeping faith with people you cannot see. It is not a speech about war.
6. *The account, then the final decision.* Before M7-D1, Montasir checks the account he will present (Source Check 6). M7-D1 is then taken here.
7. *Montasir's reflection.* The narration closes on the final thematic question, written exactly as canon: "When the war ends, who takes responsibility for the stories it leaves behind?"

**Civilian assistance.** An optional final assistance task: help a family find the correct place on the beach to meet a relative. It is short and does not decide the ending.

**Verification (Source Check 6, "the account").** The player checks the account Montasir will present before the final decision. Source set: the verified chain assembled in Mission 6; Ahanaf's statement; the volunteer's account; the editor's contact history; the original voice notes; the Mission 2 basis lines the player has already set.
- Correct result: **Confirmed**, with the full basis: the recording is assembled from older notes, the chain has four links (misidentification, a shared phone, an edit, an unchecked relay), and Montasir's forward is dated correctly.
- Partly correct: **Partly confirmed**, for example with the forward's date or the number of links missing. The presented account then contains a small error.
- Wrong result: **Contradicted** or **Confirmed** on an unsupported point (for example, stating that the editor acted alone with intent, which the sources do not show). The presented account then contains an error, and Ahanaf or Dr Heba corrects it on the sand before the presentation. The correction is shown. It does not change the ending; it changes how the public hears it. The B gate still reads the verified account, which the correction makes accurate.
- The Journal shows the decision history, not the ending.

**Decisions**
- **M7-D1 (MAJOR, ending decision).** Options:
  - **(A) Acknowledge publicly.** Montasir states, to the civilian group and to the public channel, his own part in forwarding the recording. This sets TRUTH_DISCLOSED to full. This is the choice for THE TRUTH.
  - **(B) Present the verified account and protect Ahanaf's privacy.** Montasir states the fabrication and its chain publicly, does not expose Ahanaf's private details, and keeps the unit's bond. This sets TRUTH_DISCLOSED to full, with private details withheld. This is the choice for THE BROTHERHOOD.
  - **(C) Protect the unit's name and refuse to accept his role.** Montasir keeps the unit's reputation and does not speak about his part in public. TRUTH_DISCLOSED is not raised; the internal state from Mission 6 stays as it is. This is the choice for THE SILENCE.
- **M7-D2: reconciliation.** Options: accept, conditionally accept, or refuse each character's apology. Consequence: CHARACTER_RELATIONSHIPS. Refusals are allowed and produce quieter endings for those characters.

**Ending resolution rule.** The final choice is always offered. The cumulative record decides whether it resolves into its own ending:
1. **Choice A** resolves to THE TRUTH. (Ending A.)
2. **Choice B** resolves to THE BROTHERHOOD only if TEAM_BOND is at or above the threshold (ASSUMPTION, Creative Director) and TRUTH_DISCLOSED is at least partial. Otherwise the disclosure spills out anyway, and the ending resolves to THE TRUTH. The team's bond cannot hold a verified account it has not earned.
3. **Choice C** resolves to THE SILENCE only if ACCOUNTABILITY is at or below the threshold (ASSUMPTION). Otherwise Montasir cannot stay silent, and the ending resolves to THE TRUTH.
4. In every case, the variables set the epilogue detail: who speaks to Montasir, who forgives, who does not, and what happens on the sand.

**Failure states**
- *Reconciliation refused.* If the player refuses reconciliation with Taisir, the alternate scene is a quiet conversation in which she stays a colleague and no more. Rejoin at scene 3.
- *Beach alone.* If the player does not speak with anyone, the scene is Montasir alone on the beach with the recording. The endings still resolve on the cumulative record. Rejoin at scene 6.

**Chapter-end condition.** M7-D1 is resolved. The final thematic question has been delivered. The campaign's ending is then shown.

---

## Summary table

| Mission | Canon name | Major decision | Failure variation rejoin |
|---|---|---|---|
| 0 | THE FIRST DAY | none (minor M0-D1) | scene 5 |
| 1 | THE STATIC | none (M1-D1 weighty but not ending-altering) | scene 4 |
| 2 | UNVERIFIED | M2-D1 (the caveat on the forward) | Mission 3 scene 1 |
| 3 | NAMES ON THE LIST | none (M3-D1 and M3-D2 set flags) | Mission 4 scene 1 |
| 4 | THE HUMAN QUEUE | M4-D2 (the release list) | scene 4 to 6 |
| 5 | THE QUIET HOUR | none (M5-D1 sets tone) | Mission 6 scene 1 |
| 6 | THE SOURCE | M6-D2 (disclosure) | Mission 6 scene 3 |
| 7 | THE LAST SIGNAL | M7-D1 (ending) | scene 6 |

Three major decisions (M2-D1, M4-D2, M6-D2) plus M7-D1 meet canon section 5. Every mission has a variable-changing decision.

## Variable register (written in, read in)

Every persistent variable is written by at least one decision or check and read by at least one later scene. A variable without a read is removed (`GAMEPLAY_DESIGN.md`, section 6.5).

| Variable | Written in | Read in |
|---|---|---|
| TRUST | M2-D1 (option b), M2 Source Check 2 (wrong result), M3-D1, M6-D1 | M4-D2 (whether Taisir's order is questioned before it is followed); M6-D1 (the confrontation's tone); M7 scene 2 (reconciliation with Taisir) |
| ACCOUNTABILITY | M2-D1 (option a up, option b down), M4-D2 (option c up), M6-D2 (up in both internal options) | M5-D1 (how much Montasir is able to say about his part); M7-D1 gate for Ending C; M7-D1 epilogue |
| TEAM_BOND | M0-D1, M1-D1, M2-D1, M2-D2, M4-D2, M5-D1, M6-D2 (option c) | M2 scene 5 (Nafees's defence); M5 scene 6 (the team room); M7-D1 gate for Ending B |
| CIVILIAN_TRUST | M0 Source Check 0 (wrong result), M1 Source Check 1, M1-D1, M2-D1, M4-D2, M5-D2 | M2 civilian woman's answer; M3 search point; M4 queue (whether families accept the list); M6 scene 4 (the civilian group's reply); M7 scene 1 (families on the beach) |
| TRUTH_DISCLOSED | M6-D2 (none to partial, internal); M7-D1 option A (full); M7-D1 option B (full, private details withheld) | M7-D1 gate for Ending B (at least partial); M7 epilogue variant |
| CHARACTER_RELATIONSHIPS (Taisir Mustafa) | M0-D1, M1-D2 (indirect), M3-D1, M5-D1 (Plain speech), M6-D1, M7-D2 | M4-D2 scene 4 (Taisir's order); M6 scene 5 (confrontation); M7 scene 2 (reconciliation) |
| CHARACTER_RELATIONSHIPS (Dr Heba) | M1-D2, M4-D3, M5-D1 (Serious speech), M7-D2 | M4 scene 3 (her triage and request); M6 scene 6 (her challenge on the forward); M7 scene 3 |
| CHARACTER_RELATIONSHIPS (Nafees Abrar) | M2-D2, M2-D1 (option b) | M2 scene 5 (his defence); M5 scene 1 (his absence); M6 scene 1 (his delayed message) |
| CHARACTER_RELATIONSHIPS (Ahanaf Abrar) | M2-D2 (indirect), M6-D2 (privacy choice) | M6 scene 2 (his first conversation); M7 scene 4 (his conversation) |

Chapter-local flags (for example, "the player checked the duty roster" or "the stop note was marked Confirmed") are not persistent variables and are not counted here.

## Open items for the Creative Director and Narrative Director

1. Variable ranges and thresholds (ASSUMPTION throughout).
2. Whether "TRUTH_DISCLOSED" is three steps as written, or two.
3. The exact content of Nafees's recording and Ahanaf's notebook. Writing belongs to the Narrative Director; the design requires only the function stated here.
4. Civilian and volunteer minor names (for example, the volunteer who shared a phone and the community editor) are roles in this document. Naming them is a Narrative Director decision.
5. Geography for all locations is UNVERIFIED pending folder 08. The vertical slice (DEC-006) is not yet approved.
