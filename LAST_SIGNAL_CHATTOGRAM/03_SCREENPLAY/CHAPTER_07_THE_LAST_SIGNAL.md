# CHAPTER 07 — THE LAST SIGNAL

**Status:** UNDER REVIEW. Not QA-approved. Not COMPLETE.
**Task ID:** MISSING. Raised to EX-05 in the director report (GV-01).
**Department:** Story and Narrative (DIR-04).
**Revision:** Finale rebuilt under the OWNER DIRECTIVE (CANON_BRIEF section 5.0, D-008). Revision log: `REVISION_LOG_ENDINGS.md` in this folder.
**Canon basis:** `../CANON_BRIEF.md` sections 4 and 5 (binding). Character bibles (binding for voice, gesture and clothing). Plot facts from `../01_STORY/PLOT_STRUCTURE.md`, with the recording text and timing corrections listed below. Decision IDs, variables and the MAJ-06 gate from `../05_BRANCHING_NARRATIVE/`.

---

## Seam and assumptions

**Seam (ASSUMPTION).** This chapter runs from the public statement (Day 16) to the morning of Day 19. It carries the arrival at Patenga Sea Beach, the one full delivery of Nafees's recording, the apology to Taisir (MIN-09), and the Patenga reply (MAJ-06). The reply can raise FORWARD_STANCE only where the gates are met. The chapter then ends in one morning on the sea wall. Montasir reflects on courage at dusk, and speaks the final question at dawn. The scheduled last signal goes out at 06:10. The sea surges over the wall section before it goes. The surge, the four deaths and the signal-log card are the same in every run. The ending codas (`ENDING_SCENES.md`) are chosen from the variables after the card. They are set in the record, after the surge.

**The finale (OWNER DIRECTIVE, CANON 5.0).** The surviving group on the wall is Montasir, Taisir, Dr Heba and Ahanaf. They die in a sudden sea surge at the shoreline during a storm advisory, on the morning the unit's last signal is meant to go out. The surge is an accident of nature and timing, not an attack. No operational detail is given. No body is shown. The scene cuts mid-sentence.

**Foreshadowing (light, fair, not telegraphed).** The surge is prepared by four small lines: the sea's mood in C07-04, the low cloud over the river mouth in C07-08, the radio advisory at the end of C07-10, and the scheduled signal at dawn in C07-11. The unit's routine is the cover. The lines do not name loss.

**Recording timing (ASSUMPTION, CQ-7).** The recording is delivered at dusk on Day 18, at the Patenga sequence. `PLOT_STRUCTURE.md` beat 6 says Day 17 at 07:00. The timing here follows the resolver and the Patenga sequence. PLOT is not edited here. Proposed as P-10 in the revision log.

**Recording text (CQ-8 and CQ-15, closed).** The spoken text in C07-09 is about 350 words (2 minutes 14 seconds at about 155 words per minute), to match the 2:14 length fixed in Chapter 05 and PLOT's "about two minutes". Changes from the `PLOT_STRUCTURE.md` text:
1. Opening: "Professor. You didn't turn round just now, so I'm saying this to your back." Added.
2. "Three" is expanded: "Forgiving yourself is not the same as telling yourself it wasn't you. It was you."
3. The ramp paragraph says "I'm at the boat ramp tonight ... And tonight, after this, I'm on the shore road wall." (PLOT line 292 says "tomorrow"; see revision log, P-08.) The timeline has the boat leaving at 18:10 on Day 11, the same day as the recording (16:30).
4. The Heba, Sohel and Taisir lines are kept, shortened.
5. The "Colonel's voice" line is kept, as the last request before "Go and sleep."

**The kept boat note (NOTE_HELD, MIN-08, CQ-9 closed).** Chapter 05 has five voice-note items. The fourth is the 14-second 18:04 note, recorded at the ramp before the boat left. The fifth is the full recording. The bible's "three messages" are the outage messages, not this count. In C07-09 the 14-second note is played first, but only if NOTE_HELD is TRUE (MIN-08 (b), or the (c) default). If NOTE_HELD is FALSE, it was already played to the room in Chapter 05 and it is skipped.

**Routed Chapter 05 items closed here.** R-2 (NOTE_HELD payoff, C07-09). R-3 (length, see above). R-4 (Shahana, C07-04). R-5 (paper transfer form, C07-08). R-6 (NAFEES_HANDLING read, C07-09). R-8 (the "lessons column" is the term for any review; C07-02 is consistent). R-9 (Rumi's arm is a splint, C07-04 and C07-08). R-11 (C07-04 D4-B: Shahana is not on the wall). R-12 (Kamal's palm bandage is an ASSUMPTION carried from C05-04).

**Ahanaf's position at dawn (NC-23).** He is absent from the Day 17 dawn group by his own choice (C07-04). He comes to the wall on Day 19 for the scheduled check-in, which he has agreed to. He comes last.

**Ahanaf's private material (A-1 and A-3).** As in Chapter 06. A-3 is revealed in C07-07. A-1 is not restated here.

**Final question (CQ-5, closed).** Montasir speaks the question in narration, once, in C07-11, just before the surge. The recording does not ask it. The text is verbatim from CANON_BRIEF section 4 and 5.0.

**Band reads (CQ-16).** The thresholds (CIVILIAN_TRUST 2 or below cold; 7 or above thanks; TRUST 4 or above read together) are the working values of this chapter. They are not yet in DECISION_SYSTEM. Registration is proposed in the revision log. EX-05 to route.

**Bangla.** Short, common phrases, romanised, with English in brackets. Flagged for native review (CQ-10; Gate 6 NOT REVIEWED).

---

## C07 Scene list

| Scene | Day and time | Beat | Clue or variable |
|---|---|---|---|
| C07-01 | Day 16, 10:00 | The statement on the phones | Depends on MAJ-04 |
| C07-02 | Day 16, 15:00 | The Joint Cell review. Rezwan's "lessons" | T6 closed; P-05 |
| C07-03 | Day 16, 20:00 | Shirin's door | CIVILIAN_TRUST; "Is this him?" |
| C07-04 | Day 17, 05:40 | Dawn on the sea wall. The empty place or Shahana | D4 variant; Ahanaf absent; the sea's mood (plant) |
| C07-05 | Day 17, 06:10 | Montasir and Taisir at the water's edge | MIN-09; D1 variant |
| C07-06 | Day 17, 11:00 | Heba and the listening session. Consented names | Heba's consent condition; QUEUE_STATE; HEBA_INDEPENDENT |
| C07-07 | Day 17, 16:00 | Ahanaf on the clinic bench | A-3; P-22; "I'll come last" (plant) |
| C07-08 | Day 18, 17:30 | Patenga Sea Beach, dusk. Arrival | Paper transfer form; low cloud (plant); QUEUE_STATE; CIVILIAN_TRUST; TRUST |
| C07-09 | Day 18, 17:50 | Nafees's boat note (if kept), then the recording, once | NOTE_HELD; NAFEES_HANDLING |
| C07-10 | Day 18, 18:10 | The Patenga reply, then the reflection on courage. Advisory on the radio (plant) | MAJ-06 |
| C07-11 | Day 19, 05:40 | The last scheduled signal from the wall. Four check-ins. The final question. The surge. Signal-log card | Common finale; not branched |

---

## THE SCENES

SCENE ID: C07-01
CHAPTER: 07 — THE LAST SIGNAL
LOCATION: Shelter hall, community hall aid post (category; street not yet verified). Phone screens throughout the city are shown in close-up; no location is needed for them.
TIME: DAY 16 (18 March 2027, ASSUMPTION), 10:00.
CHARACTERS: The shelter families (unnamed); PARVEEN AKHTER; DR HEBA's volunteers (unnamed). MONTASIR MUSTAFA is not in the room. His narration covers the scene.
SCENE PURPOSE: The statement goes out. The reaction is shown in the people who had the clip and the people who had the correction. The text on screen depends on the stance chosen in C06-16.
VISUAL DESCRIPTION: A row of phone screens held up in a crowded hall. Each shows the same statement text, and the wording on each screen depends on the variant. Behind the phones, families sit on mats. A boy holds a phone too close to his face. A woman turns her phone face-down on her knee and looks at the window. Parveen reads the statement twice with her lips moving.
CAMERA DIRECTION: Montage of close-ups, each held for two seconds. Begin on a screen. End on the face of a child who looks up from the phone and then down again.
LIGHTING: Pale morning light through high windows. Phone screens are the brightest points.
ENVIRONMENTAL AUDIO: A radio playing a civil channel at low volume, reading the statement. Murmurs. A baby crying once. The tea urn.
CHARACTER ACTION: People scroll, stop, scroll back. A volunteer turns the sound up on a radio and then down again.
DIALOGUE:
NARRATION: The statement went out at ten. I was not in the room when it was read, because the stance I had taken in front of the recording device was the one I had chosen, and I had asked the duty officer to read it without me. On the phones it looked smaller than it had sounded. Some people were angry. Some were relieved, in the flat way people are relieved when a bill has finally been paid. Most of them said nothing, and turned the phone over, and went back to the queue for the boat list.
VOLUNTEER (on the radio, English): ...the unit has stated its part. The investigation is published in full. Civil partners will receive a route update within the hour.
PARVEEN: (quietly, to nobody) Ami ta-i bolechilam. [That is what I said.]
PLAYER INTERACTION: No choice. The variant text shown on screen follows the MAJ-04 result (NAMED, UNIT, DEFLECTED or SILENT). The player sees the chosen text.
EMOTIONAL OBJECTIVE: The public is not asked to forgive. The player sees the cost of the statement in ordinary faces, and sees that it has reached the people who need it.
TRANSITION: The camera holds on Parveen's phone, face up now. Cut to the Joint Cell building.

---

SCENE ID: C07-02
CHAPTER: 07 — THE LAST SIGNAL
LOCATION: Joint Coordination Cell review room. Fictional building; street not yet verified.
TIME: DAY 16, 15:00.
CHARACTERS: COLONEL IQBAL REZWAN (Joint Cell liaison, sector coordination); TAISIR MUSTAFA; MONTASIR MUSTAFA; CAPTAIN NASRIN HAQ (back row, with folder); two Cell staff officers (unnamed, at the table end).
SCENE PURPOSE: The review closes. Rezwan says he believed the clip was real. He does not say "memo." He admits the sector relay failure only when pressed, in the official language of an annex. This closes T6 publicly and leaves the institution's self-protection visible.
VISUAL DESCRIPTION: A long table, too polished. A wall map with coordinate grids and no names. Rezwan sits at the head with a folder, reading glasses pushed up on his forehead. He looks older than the photograph in the first briefing. Taisir sits with her hands flat. Montasir sits opposite with the statement copy on the table in front of him.
CAMERA DIRECTION: Two-shot of Rezwan and Taisir. A slow move to Montasir when he speaks. Rezwan's face is held in profile when he answers the question.
LIGHTING: Overhead strip, white, flat. The map's blue lines are the only colour.
ENVIRONMENTAL AUDIO: A projector fan. Papers turned. A staff officer's chair squeaking. Rezwan's voice, measured.
CHARACTER ACTION: Rezwan closes the folder and sets it square. He takes the glasses off his forehead and folds them.
DIALOGUE:
REZWAN: I believed the clip was real. I passed it on for information, and I did not check it, and that is the finding. The Cell's review will say so in the general terms.
TAISIR: Sir, the lessons column needs names.
REZWAN: The lessons column is for the Cell.
TAISIR: Then it is false in the general way, sir. A column with no names in it is a column that can be read by anyone.
MONTASIR: (quietly) Did you correct it when you knew?
REZWAN: (a long beat) The sector relay failed on Day six, during a test I signed. It was logged as transient. It is in the annex you have read.
MONTASIR: At seven thirty-five.
REZWAN: Yes. At seven thirty-five. (He does not look at Haq.) Yes.
HAQ: (from the back, flat) The annex is attached to the review, sir.
REZWAN: The review is closed. (He stands. The chair scrapes.) I was wrong to ask a unit for one clean sentence while my own sentence was not clean. That is my lesson, and I will write it down myself.
NARRATION: Nobody in the room said the word "memo." Rezwan picked up his folder and walked out past the wall map, and his shoes were loud on the floor. I thought about the phrase "reports of abandonment" and wondered how many people in his life had ever said it to his face.
PLAYER INTERACTION: The player may ask one question:
(a) "Did you correct it when you knew?" (The question above.) Rezwan answers as written. No write.
(b) Say nothing. Rezwan closes the review without the admission. No write. The annex is still on Haq's table, and the inquiry keeps it.
EMOTIONAL OBJECTIVE: The institution closes its file on lessons. The player should feel the institution's real reluctance and the fact that one man admitted one thing.
TRANSITION: Taisir folds her copy of the statement and puts it in her pocket. Cut to a residential block at night.

---

SCENE ID: C07-03
CHAPTER: 07 — THE LAST SIGNAL
LOCATION: Residential block, Halishahar. Area UNVERIFIED. Street not yet verified. The flat is two floors below the Mustafa family flat, per the character bible.
TIME: DAY 16, 20:00.
CHARACTERS: MONTASIR MUSTAFA; SHIRIN ABRAR (Ahanaf's mother, dressed for the evening); a neighbour's child (unnamed, on the stairs).
SCENE PURPOSE: Shirin receives Montasir. The consequences of his choices are most personal here. Her reaction depends on the stance. Her question from Day 6 returns: "Is this him?" The answer is now known.
VISUAL DESCRIPTION: A narrow stair lit by a single bulb. A flat door with a hand-painted number. A pot of rice gone cold on the table behind her. Ahanaf's folded beanie sits on the shoe rack, dusty, where it has been since Day 6. A small cactus on the windowsill.
CAMERA DIRECTION: Montasir on the stair, below the frame. Shirin at the top of the frame in the doorway, looking down. A slow push in as she speaks. The beanie is in the foreground for the last shot.
LIGHTING: One bulb, warm yellow. The stair below is in shadow. Her face is half lit.
ENVIRONMENTAL AUDIO: A television in another flat, low. A pressure cooker whistling once. The neighbour's child kicking the stair rail.
CHARACTER ACTION: Montasir holds the statement copy in his hand, folded in four. Shirin reads it on the step without taking it. Then she looks at him.
DIALOGUE:
SHIRIN: Eta ki se? [Is it him?] (She says it as she said it on Day 6, and the room is quieter because she does.)
MONTASIR: No, Khala. It wasn't him. It was never him. It was a voice made from his voice, and it was sent by me, before I checked it.
SHIRIN: Ami jani. [I know.] Ami shobai jani. Tumi amake age bolo nai. [I know everything. You didn't tell me first.]
MONTASIR: No. I'm sorry.
SHIRIN: (variant A, NAMED) (She steps down one stair, then hits his chest once with her open hand. Then she takes his hand and holds it, hard.) Tumi bolecho. Ekhon bolo, sob ta. [You said it. Now say the rest of it.]
SHIRIN: (variant B, UNIT) Dhonyobad. [Thank you.] For the paper. (Beat.) Ki bolte bhulche? [What are you not saying?]
MONTASIR: (variant B) Hanu's reason. It's his. I'm keeping it.
SHIRIN: (variant B) (She nods slowly.) Thik ache. Ami chai tumi bujho, eta tar nijer siddhanto. [All right. I want you to understand, it is his decision.]
SHIRIN: (variant C, DEFLECTED or SILENT) Thik ache, Montasir. Matter ta bondho. [All right, Montasir. The matter is closed.] (She closes the door, politely, without a slam.)
NARRATION: The door shut quietly, which was worse than a slam. I stayed on the stair until the bulb clicked off on its timer. Then I stood in the dark and counted my own breathing until I could stop.
PLAYER INTERACTION: The player chooses Montasir's first words:
(a) "It wasn't him. It was me." Write: none. Shirin's variant is set by MAJ-04 and MAJ-05, not here.
(b) "I'm sorry, Khala." Write: none.
(c) Say nothing. Write: none.
EMOTIONAL OBJECTIVE: The question that started everything is answered by the person who asked it. The player should feel the mother's dignity and the difference the stance has made to her.
TRANSITION: The beanie on the rack. Cut to the sea before dawn.

---

SCENE ID: C07-04
CHAPTER: 07 — THE LAST SIGNAL
LOCATION: Patenga Sea Beach, the sea wall section and the sand below it. Point VERIFIED. Shoreline, wall and approach UNVERIFIED.
TIME: DAY 17 (19 March 2027, ASSUMPTION), 05:40. Dawn, the tide half in.
CHARACTERS: TAISIR MUSTAFA (hair loose, dark teal kurta and grey shawl, sitting on the sea wall with her hand flat on the stone); DR HEBA (white coat over a dark top, with the boat owners' group); SOHEL (apart, at the end of the wall, arms folded); RUMI (boat crew, arm in a splint, strapped to his chest); KAMAL (civilian boatman, bandage across his palm, ASSUMPTION carried from C05-04); MONTASIR MUSTAFA (blue shirt, sleeves down, Nafees's green lanyard on his left wrist, the yellow-and-teal shirt folded over his arm). Ahanaf is absent. He is at the clinic, by his own choice.
SCENE PURPOSE: The squad on the wall at dawn. The D4 variant lands here: Shahana and her newborn, or the empty place where her husband would have sat. Reconciliation is still a question. A light note of the sea's mood is set down.
VISUAL DESCRIPTION: The sea is grey-green and high, flat with small waves. Fishing boats far out with their lamps still on. The sea wall is a long line of concrete with a rail, and a gap where a section has been repaired with fresh cement. Along the wall, the boat owners' group has laid out a blanket with flasks and a paper bag of bread. A thin band of cloud lies on the horizon, which the boatmen look at and then stop looking at.
Variant D4-A (Heba's list): Shahana sits on the blanket with a baby, about a week old, wrapped in a green shawl. Her husband sits beside her with a flask. He says nothing. Shahana holds the baby up for a moment for the light. (The baby was born in the days after Day 9, when Heba's Day 9 note says she was "very near her time".)
Variant D4-B (official list): Shahana is not on the wall. A folded grey blanket sits on the wall in the place where a man would have sat. Nobody touches it. Heba looks at it once.
CAMERA DIRECTION: Wide shot of the wall from the sand. Slow track along the rail. Then a close shot of Taisir's hand on the stone. Then a two-shot of Montasir and Sohel, with a gap between them.
LIGHTING: First pale light. The sea reflects the sky. The fishing boat lamps are small and warm.
ENVIRONMENTAL AUDIO: Waves breaking on the foot of the wall. Gulls. A boat engine starting and stopping. Sohel's breath. The rattle of a flask lid.
CHARACTER ACTION: Taisir sits without looking at anyone. Heba checks the boat owners' list against a card. Rumi shifts his arm and winces. Kamal looks at Montasir for a moment and then nods, once, and goes back to the boats. Montasir stands on the sand below the wall, holding the shirt, and does not climb up at once.
DIALOGUE:
HEBA: (to the boat owners, in Bangla, then English for Montasir) Dui-ta nouka aaj jabe. Baki-gulo kal. [Two boats today. The rest tomorrow.] The bulletin says advisory only. The morning highs are early this week, and the wall is wet. Keep the list off the wall.
RUMI: Sir? (He calls up to Montasir from the wall, with the grin he has had since the prologue.) Apnar jacket ta kothay? [Where's your jacket?]
MONTASIR: (a small laugh, surprised) Onek dore amar kache. [It's been with me a long time.]
RUMI: The sea's in a mood, Sir. It's been in a mood since the pull-back.
NARRATION: Rumi had been pulled from the water with a broken arm and was grinning at me, and I did not know whether I was allowed to grin back. I did not. I held the shirt, which was folded, yellow and teal, and it smelled of the cupboard in the flat where Nafees had left it on Day 10.
SOHEL: (from the wall, not turning) Are you coming up or are you waiting for a boat?
MONTASIR: Coming up.
PLAYER INTERACTION: The player chooses where Montasir stands:
(a) Climbs to the wall and sits beside Taisir. Opens the path to MIN-09 in C07-05.
(b) Stays on the sand and waits. Write: none. Taisir is reached in C07-05 on the water.
(c) Walks to Sohel first. Sohel says: "Don't." Write: none. The transfer request is set aside for dusk.
EMOTIONAL OBJECTIVE: The team is present and not yet reconciled. The player should feel the empty place or the newborn as a choice about the list that was made on Day 11.
TRANSITION: Taisir stands and walks down the sand toward the water. Cut to the tideline.

---

SCENE ID: C07-05
CHAPTER: 07 — THE LAST SIGNAL
LOCATION: Patenga Sea Beach, tideline below the sea wall. Point VERIFIED; shoreline UNVERIFIED.
TIME: DAY 17, 06:10.
CHARACTERS: TAISIR MUSTAFA; MONTASIR MUSTAFA; then SOHEL, RUMI and HEBA on the wall (called down by Taisir).
SCENE PURPOSE: MIN-09. Montasir apologises to Taisir alone at the water's edge, before the others arrive. Taisir takes her refusal public in front of the squad. She asks him to stop calling himself "the one who did it."
VISUAL DESCRIPTION: The tide is coming in across wet sand in thin sheets. Taisir stands with her shoes in her hand. Her hair is loose and blows across her face. Montasir stands a metre off, the shirt over his arm.
CAMERA DIRECTION: Two-shot from the sea side, low and steady. Then a reverse shot over Taisir's shoulder. Then the wall, from the sand, as the squad comes down.
LIGHTING: Pale gold coming up behind the wall. The wet sand reflects it.
ENVIRONMENTAL AUDIO: Thin wave sheets. Wind in her hair. A call from the wall. The fishing boats' engines beginning.
CHARACTER ACTION: Montasir takes his glasses out of his pocket, looks at them, and does not put them on. Taisir rubs the three pen marks on the back of her hand.
DIALOGUE:
MONTASIR: Boss. I'm sorry for the forward. I'm sorry for the tick, and for letting the phrase stand in the room on Day fifteen without you asking me to say it.
TAISIR: (after a pause) Thank you.
MONTASIR: That's not a thank-you conversation.
TAISIR: No. (She looks out at the boats.) Now stop. Don't make it a speech.
MONTASIR: I wasn't going to.
TAISIR: You were going to say three more things and a fourth. (The quick, short laugh again.) Sohel. Rumi. Come down, please. Doctor, you as well.
NARRATION: She did not wait for them to reach the sand. She spoke over the water, and her voice carried the way it did on the net when she wanted a room to stop moving.
TAISIR: (calling up to the squad) The refusal was mine. Twice. Fourteen thirty and twenty forty on Day six. It is in the log and I have said it in the inquiry. I'm saying it here because you should hear it from me.
SOHEL: (from the wall) We know, Boss.
TAISIR: Now you know it from me. (She turns back to Montasir.) And you. Stop calling yourself "the one who did it." You did one thing. I did two. We are not the same size, and you don't get to be the only person on this beach who is sorry.
MONTASIR: I'm not asking to be.
TAISIR: I know you're not. You're doing it anyway, because it's easier to carry than the rest.
PLAYER INTERACTION: MIN-09 is the apology. Option (a) is the apology as written in the DIALOGUE above, and the lines after it are its branch. Options (b) and (c) replace the apology with their own lines and the exchange continues from there. The player chooses:
(a) "Then I'll carry the part that's mine." Taisir: "Good. That's the only part that's yours." Write (MIN-09 (a), as defined in DECISION_SYSTEM): M–T +2; ACCOUNTABILITY +1; TEAM_BOND +1; TRUST +1. No other write.
(b) "The unit's position is clear, Boss." (The professional line.) MIN-09 (b): no write. Taisir: "It's clear. It isn't enough."
(c) Say nothing. MIN-09 (c): no write. Taisir waits, then nods to the wall.
Variant (if D1 was told on Day 6): Taisir adds, quietly: "And I wrote it down the day you told me." Use this line only when PRIVATE_CONFESSION is FULL.
EMOTIONAL OBJECTIVE: Taisir's public accountability sets the tone for the whole beach. The player should feel the relief of an honest exchange without a rescue.
TRANSITION: Sohel and Rumi come down the sand. Heba follows. Cut to the clinic.

---

SCENE ID: C07-06
CHAPTER: 07 — THE LAST SIGNAL
LOCATION: Eastern shelter clinic, family room. Category only; street not yet verified.
TIME: DAY 17, 11:00.
CHARACTERS: DR HEBA (seated, reading from her register); a dozen families (unnamed, on folding chairs); NAFEES'S MOTHER (unnamed, in the second row, with her hands in her lap); MONTASIR MUSTAFA (standing at the back, not invited to speak).
SCENE PURPOSE: Heba's listening session, which continues whatever the detachment decides (Objective D). She reads only the names families have agreed to have read. Nafees's name is read with his mother's consent. The Mridha names are not read. Heba also gives her conditional answer to Montasir's apology and says she has not decided about the northern post.
VISUAL DESCRIPTION: A room with a pale green wall and a poster about handwashing. The families are tired and in their best clothes. Heba's register is open on her knee. A plastic cup of water on the table, untouched. Nafees's mother's shawl is pale grey.
CAMERA DIRECTION: Medium shot of Heba reading, with the families in the foreground, soft focus. Then a close shot on Heba's finger on the page as she finds the next name.
LIGHTING: Daylight through a high window, diffuse and white. Warm lamp by the register.
ENVIRONMENTAL AUDIO: A child whispering. A chair creaks. Heba's voice steady and low. A distant ambulance boat horn on the river, once.
CHARACTER ACTION: Heba reads each name and waits. When a family member lifts a hand, she nods and writes the reply in the margin. When she reaches Nafees's name, she stops and looks at his mother before she reads.
DIALOGUE:
HEBA: Nafees Abrar. Pahartali. Lost on Day eleven, going out to a boat on the shore road wall. He got a child onto a rope before the water took him. His mother asked me to say his name at this session, so I'm saying it. (Beat.) Ami ei naam bolte thakbo. [I'll keep saying this name.]
NAFEES'S MOTHER: (quietly) Ami ki ekhon jaite pari? [Can I go now?] (Heba: "Ektu boshen." [Sit a little.] She sits.)
HEBA: (reading on) Shahana Begum. Eastern block. Transferred on Day thirteen. She's on the boat list and her husband's on the list too. Both consented.
HEBA: (not reading) The Mridha household is not on this list. Their family asked. We do not read their names here.
HEBA: (to Montasir, without turning) Apologies are a start. You're standing at the back. Come and sit where I can see you.
MONTASIR: (sits on the end of a bench) I'm sorry, Doctor Heba. For the forward, and for the names you didn't want on the page.
HEBA: Thank you. Here is the condition. You stop asking me for names you won't write down. You write them on your own card, the way I do, and you spell them back to the family. Then we'll talk about the next one.
MONTASIR: Yes.
HEBA: And the northern post. You'll ask. Don't. I haven't said yes. I'll say when the corridor is built, and not before.
PLAYER INTERACTION: The player chooses how Montasir answers Heba's condition:
(a) "I'll write them on my card and spell them back." Heba nods once. No write.
(b) "The names are yours, not mine." Heba: "They are the families'. Write them down anyway." No write.
(c) Say nothing. Heba continues reading. No write.
Consent is the route to the Chapter 07 reconciliation. The apology is conditional. Heba's attendance at the dusk wall is her own choice in the script and is not gated by any variable.
QUEUE_STATE and HEBA_INDEPENDENT (MAJ-02, read here). If QUEUE_STATE is HEBA_INDEPENDENT, Heba reads from her own card, sits at the front, and says: "I'm not on the shore on your terms. I'll be on it on mine." Her presence on the sand is unchanged. Only her terms change. This is a proposed change to MAJ-02 (d), logged in the revision log. If QUEUE_STATE is PUBLISHED, she reads the published correction aloud to the room. Otherwise the scene plays as written.
EMOTIONAL OBJECTIVE: Heba's objective is the families' version of what is known, and she has it. The player should feel that reconciliation with her is earned through consent, not through the apology alone.
TRANSITION: Heba closes the register and puts the card into her coat pocket. Cut to the clinic bench outside.

---

SCENE ID: C07-07
CHAPTER: 07 — THE LAST SIGNAL
LOCATION: Eastern shelter clinic, outdoor bench under a tree. Category only; street not yet verified.
TIME: DAY 17, 16:00.
CHARACTERS: AHANAF ABRAR (crutches, leg in a cast, grey civilian shirt, sleeves rolled exactly to the elbow, sandals); MONTASIR MUSTAFA.
SCENE PURPOSE: The private conversation. Ahanaf reveals the eastern-road search (A-3) that Nafees made on Day 7 without authorisation, and that he kept quiet. He says what Nafees would have wanted: the boat, not the medal. He asks Montasir to keep the reason where it is. He says he will come to the sand at dusk, last, and that he wants to see the sea without a torch.
VISUAL DESCRIPTION: A small clinic garden with a tap, a bench, a plastic bucket, and a line of drying blankets. The tree's shadow is patchy on the bench. Ahanaf sits with one leg out, the crutches leaning on the bench arm. He holds a paper cup of tea in both hands.
CAMERA DIRECTION: Two-shot from the side. Ahanaf's face in profile, then the camera moves to his hands on the cup. On the line about Nafees, the shot holds on Montasir's face.
LIGHTING: Afternoon sun through leaves, broken into shifting spots. Warm and soft.
ENVIRONMENTAL AUDIO: Drying blankets flapping lightly. A crow. Someone rinsing a cup at the tap. The distant engines of the boats coming in.
CHARACTER ACTION: Ahanaf taps the bench arm twice with one finger, and then stops. He looks at the tea. Montasir takes the thermos out, sets it between them, and does not pour.
DIALOGUE:
AHANAF: Nafees went looking for me after the squad fight, on the eastern road. He went out in the small hours of Day seven and came back at first light with nothing. A volunteer told me after. He didn't report it, because I'd have been in trouble for being unreachable, and he knew that. The last thing I heard on the radio was him, at ten fourteen on Day six. "Come back, Ahanaf. You've forgotten your tea." I was going to answer. I turned the radio off a minute later, to save the battery for the family's torch.
MONTASIR: He never said.
AHANAF: He wouldn't. That was the joke. (He does not smile.) I've kept it quiet because it's his, and because it's the only thing he did on Day 7 that was for me and not for the list.
AHANAF: Hear what I'm saying, Montu. Keep the reason where it is. The house. The names. My leave is mine. The board can have the leave.
MONTASIR: I will.
AHANAF: The thing about the boat. (He turns the cup in his hands.) Nafees would have wanted the boat, not the medal. The medal would have been on his mother's wall and the boat would have gone out. Let him have the boat.
MONTASIR: (quietly) He'd have made a joke about the medal.
AHANAF: He'd have made it on the wall. (The shadow of the tree moves over his face.) Two taps for yes. Montu, I'm not saying yes yet.
AHANAF: I'll come to the sand on the last evening, when you're all there. I'll come last. I want to see the sea without a torch.
NARRATION: He did not say he forgave me. He did not say he didn't. He said he would come last, and I understood that the choice of the last place was itself a sentence, and that I had to listen to the whole of it.
PLAYER INTERACTION: The player chooses Montasir's reply on the bench:
(a) "I'll keep it where it is. You'll tell me when you want it open." No write. The reply reads the privacy flag set in C06-15 and matches the line to it.
(b) "The board will want the reason too." Ahanaf: "Then they'll ask me, and I'll say no." Write: none.
(c) Say nothing. Ahanaf waits, then says: "Good. You're learning the second half." Write: none.
EMOTIONAL OBJECTIVE: The player should feel that Ahanaf is still on Montasir's side in the only way he can be, and that his loyalty has a cost he has chosen to pay.
TRANSITION: Ahanaf stands, takes the crutches, and walks slowly toward the gate. Cut to the sand at dusk.

---

SCENE ID: C07-08
CHAPTER: 07 — THE LAST SIGNAL
LOCATION: Patenga Sea Beach, the sand and the sea wall at dusk. Point VERIFIED; shoreline UNVERIFIED.
TIME: DAY 18 (20 March 2027, ASSUMPTION), 17:30.
CHARACTERS: MONTASIR MUSTAFA (blue shirt, sleeves down, lanyard on wrist, the yellow-and-teal shirt folded over his arm); TAISIR MUSTAFA (already on the sand, sitting, hair loose); DR HEBA (with a small paper bag of bread and rice from the medical post); SOHEL (standing at the top of the sand, with a paper transfer form folded in his jacket and his phone in his hand showing the message from the transfer office that asked for it); RUMI (arm in a splint, sitting on the wall); KAMAL (with the boat owners, at a distance); AHANAF ABRAR (arrives last, on crutches, sleeves rolled to the same point).
SCENE PURPOSE: Patenga arrival. The group gathers in small groups. Montasir walks down alone. Sohel's transfer request is pending. Ahanaf comes last and stands at the edge until Montasir speaks.
VISUAL DESCRIPTION: The sea is high and the light is going. Small boats returning, their lamps coming on. The sand is wet at the edge and dry above. A child runs past with a kite string. The wall above is a line of silhouettes. Heba's paper bag has a damp corner. Over the river mouth, a low bank of cloud has come in since the morning. It is the first in a week, and it is yellow-grey at its base.
CAMERA DIRECTION: Wide shot from the top of the beach as Montasir walks down. Then a slow track along the group. A close shot on Sohel's phone with the form open and the cursor blinking. Then the long shot up the sand as Ahanaf comes last.
LIGHTING: Dusk. The sea is pink-grey. The wet sand reflects the sky. Lamps on the boats.
ENVIRONMENTAL AUDIO: Waves at the wall. Children's voices. A distant call to prayer from a mosque beyond the road. The rattle of the paper bag. Crutch tips on the sand.
CHARACTER ACTION: Montasir stops at the bottom of the steps and looks at the group. He puts the shirt on for a minute and takes it off again. Taisir looks up and nods once. Heba holds out the bag without a word. Sohel does not put the phone away. Ahanaf stops at the edge of the group, where the sand starts. He does not come closer.
BAND READ (ASSUMPTION; thresholds are the chapter's working values, CQ-16). The scene reads values on arrival and changes beats. The values are read from the state at this point, not written here.
- CIVILIAN_TRUST 2 or below: Heba holds out the bag, then takes it back and gives it to Rumi. Nobody on the sand explains it. Narration: "The bag went to someone else. I had earned that."
- CIVILIAN_TRUST 7 or above: Kamal lifts one hand from the boats, once, and goes back to the nets. Nobody on the sand says thank you, and nobody needs to.
- TRUST 4 or above: when Taisir stands in the TRANSITION, she adds: "We'll hear it together, and then we'll read the page together." The account is read by the group, not by Montasir alone, in C07-09.
- QUEUE_STATE = HEBA_INDEPENDENT: Heba sits at the far end with her own volunteers, not in the unit's half-ring. She is on the sand, on her terms. She does not hold out the bag to Montasir.
- Otherwise, the scene plays as written.

DIALOGUE:
HEBA: (holding out the bag) Khan. [Eat.]
MONTASIR: Thanks.
SOHEL: (not looking up from the phone) I haven't sent it.
MONTASIR: Sohel.
SOHEL: I haven't sent it. I'm going to hold it for a day. Then I'll decide. You don't get to decide that for me, Montasir, and I don't want you to be the one who makes me feel better about it.
MONTASIR: Okay.
SOHEL: Okay. (A breath.) I'm holding it. (The transfer form is paper, unsigned, folded in his jacket. The phone shows the message that asked for it.)
TAISIR: (looking at the cloud over the river) Wall at six tomorrow, all of you. Be early. The last check-in goes out at ten past.
AHANAF: (from the edge of the group, in English) Montasir.
MONTASIR: (turns) Hanu.
AHANAF: Say what you're going to say first, and then I'll come up the sand.
PLAYER INTERACTION: The player chooses what Montasir does as Ahanaf waits:
(a) Walks back up the sand to the edge and says "Come on," or "Stay where you are." Ahanaf answers from the position he chooses. Opens the KEPT or EXPOSED reading.
(b) Says nothing. Ahanaf waits for the length of a breath and then comes up the sand alone. No write.
(c) Wipes his glasses and puts them on. (He hasn't worn them on the sand.) Ahanaf says: "You're going to read it, aren't you." Write: none.
EMOTIONAL OBJECTIVE: The unit is present, changed, and still in pieces. Ahanaf's arrival is the first sign of the dusk's real weight.
TRANSITION: Taisir stands and says, to the group, "Sit down, all of you. We're going to hear it." Cut to the phone in Montasir's hand.

---

SCENE ID: C07-09
CHAPTER: 07 — THE LAST SIGNAL
LOCATION: Patenga Sea Beach, the sand below the sea wall, dusk. Point VERIFIED; shoreline UNVERIFIED.
TIME: DAY 18, 17:50.
CHARACTERS: MONTASIR MUSTAFA (plays the file from his phone, seated on the sand); the unit, seated in a loose half-ring: TAISIR MUSTAFA; DR HEBA; SOHEL; RUMI; AHANAF ABRAR (on the sand beside Montasir, leg out, sleeve rolled); the boat owners and KAMAL at a distance.
SCENE PURPOSE: The boat note (if kept), then the one full delivery of Nafees's recording. The voice is funny in the first minute, serious in the second, addressed to Montasir by name, and ends with a request. It does not absolve him. The recording is the only place the player hears Nafees speak in this chapter, apart from the boat note.
VISUAL DESCRIPTION: The phone's small glass shows a grey waveform. The sea is behind the group. The light is almost gone, and the lamps of the boats are the brightest things on the water. Nobody has a torch.
CAMERA DIRECTION: Start on the waveform, held. Then a slow move along the faces as the recording plays: Taisir, Heba, Sohel, Rumi, Ahanaf. Hold on Ahanaf's hands on his knee for the last line. End on Montasir's face, glasses in his shirt pocket.
LIGHTING: Blue dusk. Warm boat lamps. The phone glow on Montasir's face.
ENVIRONMENTAL AUDIO: The recording at close range, with breath, no music. Under it: the sea, the gulls, a child laughing somewhere up the sand, a boat engine far out.
CHARACTER ACTION: Montasir presses play and does not move. Rumi laughs once at the first joke, then covers his mouth. Sohel closes his eyes. Heba's hands are still on the paper bag. Taisir leans forward, both forearms on her knees. Ahanaf does not look at the phone. He taps his knee twice at the Colonel line, then stops.
DIALOGUE:
WHO SPEAKS FIRST (NAFEES_HANDLING, MAJ-03, read here):
- SHARED: Montasir speaks first: "He had a boat, a girl, and a joke about my jacket." Then the playback starts.
- OFFICIAL: Taisir reads the first line of the citation, flat, and stops. Then the playback starts.
- SOLITARY: Montasir sits apart at the edge of the half-ring. Taisir moves down the sand and sits beside him before anything plays.
- UNSPOKEN, or unset: Taisir says "Thank you." Nobody else speaks. The playback starts.

THE BOAT NOTE (NOTE_HELD, MIN-08, read here). Played only if NOTE_HELD is TRUE (MIN-08 (b), or the (c) default). If NOTE_HELD is FALSE, the note was already played to the room in Chapter 05, and this block is skipped. The note is the fourth Chapter 05 item: fourteen seconds, untitled, recorded at the ramp at 18:04, before the boat left.
NAFEES (note): Montasir. The boat is a bucket with ambitions, and I'm getting in it anyway. Keep the tea hot. Don't be dramatic about it.

THE RECORDING (about 350 words; the full note, the fifth Chapter 05 item). The spoken text is subtitled in English. His speech mixes Bangla and English. It is rendered in English here, for the shape of the recording.
NAFEES (recording): Professor. You didn't turn round just now, so I'm saying this to your back. I'm recording the full one, the one I promised on the first day. If you're listening to this, you've been accurate and miserable again. That's your default setting, and I say it with love.
NAFEES (recording): Three things, in order, because you like order.
NAFEES (recording): One. Check the source. Every time. Even when it's your mother, even when it's me. Check the check.
NAFEES (recording): Two. Forgive the source. Whoever sent you that was frightened of the silence, same as you. Don't make them your enemy because it's easier.
NAFEES (recording): Three. Forgive yourself. This is the hard one, and you'll have to do it in front of people, which is the part you hate most. Forgiving yourself is not the same as telling yourself it wasn't you. It was you. Say that first, out loud, to the people it landed on. Then let yourself off, and not one minute before.
NAFEES (recording): Ahanaf is the quiet one. When he says something, listen to the whole sentence. You keep answering the first word.
NAFEES (recording): Taisir is right more often than either of us wants to admit. Let her be right. It's good for her.
NAFEES (recording): Sohel is right about the wall. Don't tell him I said so.
NAFEES (recording): Heba will tell you you're explaining her job to her. Let her. Then ask what she needs and do it without a speech.
NAFEES (recording): And the jacket is a crime. Buy a new one.
NAFEES (recording): I'm at the boat ramp tonight with a flask that is definitely cold. And tonight, after this, I'm on the shore road wall. Sohel says it's the least sensible place for me to be. He's right, which is annoying. I'm going anyway, because somebody is on that wall waiting for a boat.
NAFEES (recording): If I'm lost, don't build a shrine. Make tea. Bring it to somebody on the wall, and tell them I did the Colonel's voice badly on purpose so they'd laugh. The sea doesn't care which of us is the bigger fool.
NAFEES (recording): Right. That's enough accuracy for one day. Go and sleep.
PLAYER INTERACTION: No choice in the playback. The player may pause the recording once, before the "Three" line, or let it run. If paused, the scene holds until the player resumes. No write.
EMOTIONAL OBJECTIVE: The laugh and the grief come together. The player should hear that the funniest man in the unit is giving the most serious instruction, and that nothing in it excuses Montasir.
TRANSITION: The recording ends. The phone's glass goes dark. Nobody speaks. Cut to Montasir with the phone in his hand.

---

SCENE ID: C07-10
CHAPTER: 07 — THE LAST SIGNAL
LOCATION: Patenga Sea Beach, the sand below the sea wall, dusk, then the wall above it. Point VERIFIED; shoreline UNVERIFIED.
TIME: DAY 18, 18:10 (the reply), then 18:30 (the reflection), then 18:40 (the radio).
CHARACTERS: MONTASIR MUSTAFA; TAISIR MUSTAFA; DR HEBA; AHANAF ABRAR; SOHEL; RUMI; KAMAL (at a distance).
SCENE PURPOSE: MAJ-06, the Patenga reply. Montasir has the last word in the scene. The reply can raise FORWARD_STANCE by one step, but only where the gates are met. It cannot lower the stance. Then the reflection on courage. Then a routine civil advisory on the radio, which sets the morning.
VISUAL DESCRIPTION: The group is quiet. The sea is nearly black. The lamps of the boats are in a line. The cloud over the river mouth has spread, and the stars are gone. Montasir stands up off the sand. He puts his glasses on, then takes them off again and folds them.
CAMERA DIRECTION: Montasir in the foreground, standing. The group below him, seated. A slow push as he speaks. Then a long shot from the sea side with the wall on the right, and the sand and the figures in the dusk. The final shot is the radio on the wall, a small grey box, held for two seconds.
LIGHTING: Blue dusk. The boat lamps warm and small. No light on the wall.
ENVIRONMENTAL AUDIO: The sea. A distant engine. Breath. A gull, once. Then the radio's civil channel, low.
CHARACTER ACTION: Montasir speaks, then stops. Taisir does not look away. Heba's hand closes on the paper bag. Ahanaf looks up at Montasir for the first time since the clinic.
DIALOGUE:
MAJ-06 REPLY (the reply offered depends on the player's stance and the gate):
(a) Finish the statement. [IF FORWARD_STANCE is NAMED] Montasir: "I sent it before I checked it. I was wrong, and I was the one who was wrong. I'm not going to make either of those things smaller." [IF FORWARD_STANCE is UNIT and ACCOUNTABILITY is at least 6] The same line, finished. The stance is raised to NAMED. [IF FORWARD_STANCE is UNIT and ACCOUNTABILITY is 5] The line halts at "I was wrong, and—". Heba picks up the thread: "Let him finish it, please." The gate is not met. The stance stays UNIT.
[IF FORWARD_STANCE is DEFLECTED or SILENT and ACCOUNTABILITY is at least 5] Montasir: "The forward was mine. I sent it before I checked it. The tick was mine too." The stance is raised to UNIT. [IF below 5] The line halts. The stance stays as it was.
(b) Hold the stance. Montasir repeats the statement he gave on Day 15, word for word, and sits down.
(c) Say the old line. Montasir begins: "The channel was not ours to control." He stops after the first words. The line is recorded. FORWARD_STANCE is unchanged. TEAM_BOND −1, M–T −1.
(d) Give the question back. Montasir says: "Taisir. Doctor. Ahanaf. I want to hear what you'd answer, before I say anything else." He waits. Taisir answers first, in a level voice: "The unit answers for what it sent." Heba answers after: "The people who were waiting answer too." Ahanaf says one line: "Listen to the whole sentence." ACCOUNTABILITY +1, TRUST +1, TEAM_BOND +1.
(e) Say nothing. The recording has ended. The scene closes on the sea. No write.
NARRATION: Courage was not the boat. It was not the forward, either, though I had once believed the forward was a kind of courage, the kind you show to people you love before you have checked the facts. Nafees had gone out in the dark with a child's weight in his arms. Ahanaf had walked out on a broken leg against two refusals, and then had sat in a shed and buried a woman and waited for a boat that did not come. Taisir had refused twice and written it down. Heba had counted names when everyone else was counting numbers. None of them asked to be called brave. They did the next thing, and they said what it cost, and they did not make it smaller.
NARRATION: Courage is the second look. It is the sentence you say out loud, to the people who were waiting for you, before you let yourself rest. It is the willingness to be the one who was wrong, in front of the people who were right. I had spent my life believing that being right was a kind of safety. On the sand, with the water coming in, I understand that being checked is the safety, and that I have been running from it for years.
NARRATION: The lamps went out one by one along the far rail, and the wall was a dark shape with the sea against it. Nobody reached for a torch. Somebody on the sand, I think it was Rumi, said something that was almost a joke, and nobody laughed, and nobody needed to. Ahanaf moved his crutch a little closer to mine.
RADIO (civil channel, English): ...storm advisory for the coast, wind from the south-west, gusts. Morning high tide is above the usual. Boats in the harbour stay tied. No further advice at this time.
HEBA: (dry, not loud) Boats stay in. We're not boats.
TAISIR: (standing) The wall at six. The last check-in is at ten past, then the relay is clear for the morning crew. Wind only, the bulletin says. Six minutes on the wall.
PLAYER INTERACTION: The reply choice (a) to (e) above. The reflection and the radio are not interactive. The player is carried into the morning without a further choice. The resolver does not run here. It runs after the finale card (C07-11).
EMOTIONAL OBJECTIVE: Montasir's courage is the second look and the public sentence. The player should feel the earned quiet, not triumph. The morning's routine is the only thing the player is given to hold.
TRANSITION: Black screen. A dated title card: DAY 19, 05:40. Cut to the wall in grey light.

---

SCENE ID: C07-11
CHAPTER: 07 — THE LAST SIGNAL
LOCATION: Patenga Sea Beach, the sea wall section near the small relay post, and the sand and rail below it. The boat ramp steps are a short way down the beach, out of frame. Point VERIFIED; shoreline UNVERIFIED.
TIME: DAY 19 (21 March 2027, ASSUMPTION), 05:40 to 06:10. The scene cuts at the surge, before the scheduled last check-in at 06:10. Storm advisory in force (wind only, per the bulletin).
CHARACTERS: MONTASIR MUSTAFA (blue shirt, sleeves down, glasses in his pocket, the yellow-and-teal shirt over his arm); TAISIR MUSTAFA (hair tied back under a grey scarf for the wind, the relay handset and the unit log); DR HEBA (white coat zipped to the neck, the register in its plastic sleeve, the paper bag); AHANAF ABRAR (crutches, leg in a cast, grey civilian shirt; comes last, by the steps, the first dawn he has come to the wall). Out of frame, a short way down the beach at the foot of the ramp steps: SOHEL, RUMI and KAMAL, with the boats tied up for the advisory.
SCENE PURPOSE: The scheduled last check-in from the wall relay post. The four are on the wall for it, as Taisir set it up. The roll is called once, and four check-ins are answered on the same line, unattributed on screen. Montasir gives Rumi the shirt. Montasir speaks the final question in narration. The sea surges over the wall section, and the scene cuts mid-sentence. Non-graphic. No body, no injury, no drowning is shown or spoken.
VISUAL DESCRIPTION: Dawn with no colour. Grey-green sky and low cloud moving fast from the south-west. The sea is high and dark, with white crests, and spray comes over the rail at the repaired section. The boats are tied up at the ramp, their flags cracking. The relay post is a small box on a pole with a dark antenna and one green lamp. The four stand at the rail above the repaired section, close together.
CAMERA DIRECTION: Wide shot from the sand as the four come up the steps. Then a medium shot along the rail as Montasir turns to the ramp. A two-shot of Taisir and the handset. Then a slow move along the four faces, one at a time, as each reads a check-in. Hold on Ahanaf's hand on the rail, two taps. Then a close shot on Montasir's face as he speaks the question. The camera stays on Montasir for the last line. The cut comes on the last word of the sentence.
LIGHTING: Pre-dawn grey. The relay lamp is the only colour. The spray is lit white. Boat flags move against the sky.
ENVIRONMENTAL AUDIO: Wind, steady, with gusts. The sea against the wall, rising. The relay's soft hiss. A flag cracking. Gulls. From the ramp, faint: Rumi laughing once. Then the wind.
CHARACTER ACTION: Montasir takes the shirt from his arm and calls down to the ramp steps: "Rumi. Catch." He passes the folded shirt down over the rail to the path, and Rumi, who has come up to the foot of the steps, catches it. Taisir lifts the handset and calls the roll. Each answers in turn over the wind. Ahanaf taps the rail twice. Montasir looks at the sea.
DIALOGUE:
RUMI: (from the foot of the steps, shouting, the shirt held up) Sir! It's still a crime!
MONTASIR: (calling back, a short laugh) Buy a new one!
TAISIR: (into the handset) Patenga relay, unit check-in. Four on the wall. Calling the roll.
TAISIR: Here.
HEBA: Here. (She reads the time from her card.)
AHANAF: (taps the rail twice) Here.
MONTASIR: Here.
TAISIR: Relay logs four check-ins. Last scheduled signal at six ten. (She lowers the handset.) That's the wall. Six minutes, and the boats stay tied.
HEBA: Boats stay in.
AHANAF: (quiet, from the steps) Montu. Stand where I can see you.
MONTASIR: (turns) Hanu.
AHANAF: (almost a smile) Whole sentence.

FINAL QUESTION (narration, Montasir, spoken once, verbatim). Montasir looks at the water and speaks in the narration voice:
NARRATION: The sea was coming up the sand in long grey tongues, and the wall was the last thing between it and the boats, and I was thinking about the stories that had been told about us for twelve days. When the war ends, who takes responsibility for the stories it leaves behind?
NARRATION: I was going to say the answer to Ahanaf, the short one, the one he had been waiting for me to say all week, and I turned my head to say it, and the sound came before the water, and I was going to say—

HARD CUT, mid-sentence. No further narration.

PLAYER INTERACTION: No choice. The finale is common to all three endings. No write. The four check-ins and the question are watched, not chosen.
EMOTIONAL OBJECTIVE: The quiet is specific and ordinary: a shirt caught at a ramp, a routine check-in, a joke. The question is put to the player in the last clear voice of the chapter. The cut is sudden. The player should feel the loss before they understand it.
TRANSITION: Hard cut to black. Then the SIGNAL LOG card, on a plain grey field, held for ten seconds:

  UNIT SIGNAL LOG — PATENGA RELAY POST
  DAY 19 (21 March 2027), 05:40 to 06:10
  CHECK-INS: 4
  1. 05:44 — CONFIRMED LOSS
  2. 05:45 — CONFIRMED LOSS
  3. 05:47 — CONFIRMED LOSS
  4. 05:49 — POSITION NOT CONFIRMED
  SCHEDULED SIGNAL 06:10 — NO FURTHER ENTRY

  Chapter 07 ends. The ending codas follow in `ENDING_SCENES.md`, set after this card.

---

## Canon questions raised by this chapter

- **CQ-4 (Ahanaf in the endings).** Closed. Ahanaf is at the beach in every run and is part of the group of four in the finale (CANON 5.0). `STORY_OVERVIEW` line 78 and `SYNOPSIS` line 231 (Ahanaf leaves) are superseded by the owner directive. Alignment is listed in the revision log for EX-05 and DIR-04.
- **CQ-5 (speaker of the final question).** Closed. Montasir, in narration, once, in C07-11, verbatim (CANON 5.0). The recording does not ask it. ENDINGS.md E-3 (Nafees asks it) is superseded. ENDINGS to be aligned by DIR-03.
- **CQ-6 (the 2025 apology line).** Closed. Not used in this chapter. The bible line is not canon for the screenplay.
- **CQ-7 (timing of the recording).** Closed for this file: dusk, Day 18. PLOT_STRUCTURE beat 6 (Day 17 07:00) is out of date. Proposed as P-10 in the revision log.
- **CQ-8 (recording text deviations).** Closed. Listed in the header. PLOT line 292 ("tomorrow") is out of date. Proposed as P-08.
- **CQ-9 (number of voice notes).** Closed. Chapter 05 has five items. The 14-second boat note is item 4 and the full recording is item 5. The bible's "three" are outage messages.
- **CQ-10 (Bangla lines).** Open. Native review required. Gate 6 NOT REVIEWED.
- **CQ-14 (M–H and M–A writes in Chapter 07).** Open for the Narrative Director's decision. No writes are added in C07-06, C07-07 or C07-08. The reply in C07-10 writes only through MAJ-06.
- **CQ-15 (recording length).** Closed. About 350 words, 2 minutes 14 seconds. See the header.
- **CQ-16 (band thresholds).** Open for registration. The values are the chapter's working set. Proposed for DECISION_SYSTEM in the revision log.

## FORESHADOWING / PAYOFF LOG (Chapter 07)

| Clue or variable | Planted in | Paid off in this chapter (scene) | Status |
|---|---|---|---|
| **P-02** Nafees's voice impressions | Prologue (Colonel's voice; the clerk) | C07-09 (the Colonel line, "the Colonel's voice badly on purpose"); C07-02 (Rezwan's review is the Colonel's room) | PAID |
| **P-03** "verify, then forward" | Prologue (Montasir's rule as a joke) | C07-09 ("Check the source. Every time."); C07-10 reflection | PAID |
| **P-04** the trailer, "Play This If I'm Dull" | Prologue (17:40, nine-second greeting) | C07-09 (the full note, played once); Chapter 05 item 5 | PAID |
| **P-22** Nafees's answer about the shore road | Ch04 (Day 10, 19:00, "Somebody on the shore road is waiting on a boat") | C07-09 ("somebody is on that wall waiting for a boat") | PAID |
| **P-23** the ramp note recorded on Day 11 at 16:30 | Ch04 (Day 11, 16:30, at the boat ramp) | C07-09 (the recording's ramp paragraph, "tonight, after this") | PAID |
| **P-11** Nafees's 22:14 radio call | Ch02 (Day 6, 22:14, "Come back, Ahanaf. You've forgotten your tea.") | C07-07 (Ahanaf quotes the call and the radio going off) | PAID |
| **P-20** Heba: people went onto the water | Ch04 (Day 9, 16:00) | C06-07 (Ch06). Not on screen in C07-06. | PAID (Ch06) |
| **P-18 / T5** Taisir's "I'd tell him again" | Ch04 | C06-09 (Ch06); C07-05 (the two refusal times repeated: "Fourteen thirty and twenty forty on Day six") | PAID |
| **D4 variant** the boat list | Ch04 (Day 11, 09:00) | C07-04 (Shahana and her baby, about a week old, or the empty blanket). Shahana not on the wall in D4-B (R-11). | PAID |
| **D1 variant** the Day 6 tell | Ch01 (Day 6, 06:00) | C07-05 ("I wrote it down the day you told me") | PAID (if FULL) |
| **MIN-09** apology to Taisir | Decision system | C07-05 | PAID |
| **MAJ-06** the Patenga reply | Decision system | C07-10 | PAID |
| **MIN-08 / NOTE_HELD** the kept boat note (Ch05 C05-08 promises "replayed in Chapter 07 as the first item") | Ch05 C05-08 (item 4, 18:04, 14 seconds) | C07-09 (first item, only if TRUE) | PAID (R-2) |
| **MAJ-03 / NAFEES_HANDLING** how the unit handled the loss | Ch05 C05-08 | C07-09 ("who speaks first", four branches) | PAID (R-6) |
| **MAJ-02 / QUEUE_STATE and HEBA_INDEPENDENT** the relief-queue correction | Ch04 | C07-06 (Heba reads the published correction, or her own card); C07-08 (Heba on the sand, on her terms) | PAID |
| **Sohel's transfer request** (Ch05, paper form) | Ch05 C05-10 (paper form, unsigned) | C07-08 (paper form in jacket; phone shows the message) | OPEN at the finale; resolved per ending in the codas |
| **Final question** | CANON 4 and 5.0; PLOT | C07-11 (narration, verbatim, just before the surge) | PAID |
| **Storm advisory and the sea's mood** (finale set-up) | Ch07 (new) | C07-04 (Rumi "the sea's in a mood"; Heba "the morning highs are early"); C07-08 (low cloud over the river mouth); C07-10 (radio advisory; "Boats stay in. We're not boats."); C07-11 (the scheduled check-in) | PLANTED, PAID by the surge |
| **"I want to see the sea without a torch" / "I'll come last"** | C07-07 (Ahanaf) | C07-08 (arrives last); C07-11 (first dawn he has come to the wall) | PLANTED, PAID by the surge |
| **"Keep the tea hot" and "Make tea"** | Ch05 (C05-08 note); C07-09 (recording's last request) | Codas (the record) | PLANTED |
| **Nafees's jacket line** | Prologue; C07-09 | C07-04 (Rumi's "Where's your jacket?"); C07-11 ("It's still a crime"; "Buy a new one") | PAID |
| **Lamia** (the child on the rope) | Ch05 (20:40 to 20:46) | C06-12 (Ch06). C07-06 has Heba's unnamed account. | PAID (Ch06) |
| **Nafees's green lanyard** (bible) | Bible, Montasir clothing Ch07 | C07-04, C07-08, C07-11 (on the wrist) | PAID |
| **Yellow-and-teal shirt** (bible) | Bible, Nafees clothing | C07-04 (folded), C07-08 (worn briefly), C07-11 (thrown to Rumi) | PAID |
| **Taisir's loose hair and teal kurta** (bible) | Bible, Taisir clothing Ch07 | C07-04, C07-05, C07-08 | PAID |
| **Ahanaf's "the whole sentence"** | C06-03, C06-12; recording | C07-07, C07-09, C07-10, C07-11 ("Whole sentence.") | PAID |
| **Ahanaf's "keep the reason"** | C06-15 (MAJ-05) | C07-07 | PAID |
| **Kamal** (the boatman who swam to the wall) | Ch05 | C07-04, C07-08, C07-11 (at the ramp) | PAID |
| **T9** the untraced origin | Ch06 (C06-11) | Not reopened in this chapter. | DELIBERATELY OPEN |
| **Heba's northern post** (bible) | Bible, Heba Secret 5 | C07-06 ("I haven't said yes") | OPEN BY DESIGN; declined in the codas (Heba's death closes it in the record) |

---

