# CREDITS SEQUENCE — CRD-01

**Owner:** Animation Director (DIR-06), with the Creative Director.
**Status:** DRAFT, UNDER REVIEW. Not approved. Not COMPLETE.
**Task-board ID:** MISSING. Raise with EX-05.
**Sources:** `CINEMATIC_BIBLE.md` (camera, silence rules), `FINAL_SEQUENCE.md` (CIN-FIN-03, the signal log card, used as the final card), `../CANON_BRIEF.md` section 0.2 (fiction notice) and section 5.0 (finale), `../08_CHATTOGRAM_GEOGRAPHY/MAP_LICENSE_AND_ATTRIBUTION.md` section 3 (attribution wording).
**Music:** none. The roll and the final card sit in silence. This replaces the earlier MUS-07A roll. Reason: the credits follow the surge cut and the card's silence (CANON 5.0; AUDIO_BIBLE 1.2). Any cue under the roll would contradict that silence. No existing or licensed music is used.

---

## 1. Concept

The credits are a record, not a celebration. They are the only sequence without a character. The roll shows the fiction notice, the map attribution, and the studio and cast roles. No figure, person's image, voice, or music appears. The roll ends on the signal log card (CIN-FIN-03), the same card that closes the finale and each coda. It is not a question, and it does not repeat the question. The game ends on the record of the four people, not on a triumph.

## 2. Camera, composition and field set

- **Framing:** O (observer). EWS of the sea wall at Patenga from the water side, in clear morning light. The same wall as CIN-FIN-02, with the sand empty.
- **Movement:** LOCK for the whole roll. No drift. A still frame is the only image.
- **Composition:** sea in the upper two-thirds; the wall as a horizontal line in the lower third. Negative space above the text. Text sits on the water and the wall, centred, not framed in a box.
- **Lighting:** clear morning light. No fog. The shore post's mast light is dark for the whole roll (no blink). No light is added to the text.
- **Weather:** clear, sea calm. Fog has lifted (WEATHER section 8). ASSUMPTION.
- **Palette:** ordinary register. The sea is grey-green. No grade change during the roll.
- **Positioning:** no figure in frame. No boat lamp.
- **SFX:** the sea wash only, low, with the backwash over the shingle at the wall foot. No generator knock. No mast hum. Silence between text blocks is allowed; the sea is the only sound.
- **Music:** none.
- **Dialogue:** none on screen. Text only.
- **Transition in:** fade up from black on the sea sound, one second after the card fades (see FINAL_SEQUENCE CIN-END-A/B/C, card fade).
- **Transition out:** the roll ends on CIN-FIN-03 (section 4). The fade out is to black, then the title menu (not in this file).

## 3. What the credits show (order)

Each block is a text block of about 4 s with a 2 s hold, in a fixed sans or serif face chosen by the Graphics UI team (not set here; `../07_ENVIRONMENT/ART_BIBLE.md`). Bangla and English are shown where the cultural reviewer approves.

1. **Fiction notice** (first, held 8 s). "LAST SIGNAL: CHATTOGRAM is a work of fiction. The conflict, its units, institutions, officials and broadcasts are fictional. The city, its places and its geography are real. No real organisation, government or person is depicted as taking part in the fictional events." (CANON_BRIEF 0.2.) Always shown in full. Never skipped.
2. **Title** (2 s): LAST SIGNAL: CHATTOGRAM.
3. **Map data attribution** (held 6 s). Recommended wording, pending legal review (MAP_LICENSE_AND_ATTRIBUTION section 3): "© OpenStreetMap contributors. Map data is available under the Open Database License (ODbL). https://www.openstreetmap.org/copyright". Always shown in full. Never skipped. The same credit appears in the in-game Map data panel.
4. **Roles by position** (listed by studio position and department, not by real name in this file):
   - Story and Narrative: Narrative Director (DIR-04); Head Story Writer; Scriptwriter; Dialogue Writer; Narrative Editor.
   - Character: Character Director (DIR-07).
   - Creative: Creative Director (DIR-03).
   - Art: Art Director (DIR-02); Graphics Director (DIR-01).
   - Audio: Audio Director (DIR-05); Voice Direction Specialist; Bangla language reviewer; Cultural authenticity reviewer.
   - Animation: Animation Director (DIR-06).
   - Geography: geographic research team.
   - Engineering and technical: Engineering Director (DIR-08); CTO (EX-02).
   - Quality: QA Director (DIR-09).
   - Production: COO (EX-03). Executive: Chief Product Officer (EX-05). CEO (EX-01).
   - Cast: "Voice cast, credited by character" with character names (Montasir Mustafa, Nafees Abrar, Dr Heba, Ahanaf Abrar, Taisir Mustafa). Actor names are added by the Owner at release. ASSUMPTION.
   - Note: role titles are the studio's position names from the roster. Confirm with the Owner before release.
5. **Music** (held 4 s): "Original score. All musical material original to this project." Text only. No existing song or soundtrack is named.
6. **Sound and recording** (held 4 s): "Recorded in the studio's session rooms; room tone recorded in each session." Placeholder for the recording studio name, to be confirmed.

**Removed from the earlier draft:** the dedication "For the people of Chattogram, who showed us the city." It reads as a celebration over the finale and was not approved by the Owner. It is not in the roll. The Owner may reinstate it by decision.

Total roll: about 60 s at the default reading speed. The roll must hold each block long enough to read (subtitle reading-time rule applies to credits text). The player may skip the roll to the final card, but blocks 1 and 3 are always shown in full first.

## 4. Final card

- **Card:** CIN-FIN-03, the signal log card. Text is identical to FINAL_SEQUENCE CIN-FIN-03 (copied from CHAPTER_07 C07-11, lines 420 to 427):
  - UNIT SIGNAL LOG — PATENGA RELAY POST
  - DAY 19 (21 March 2027), 05:40 to 06:10
  - CHECK-INS: 4
  - 1. 05:44 — CONFIRMED LOSS
  - 2. 05:45 — CONFIRMED LOSS
  - 3. 05:47 — CONFIRMED LOSS
  - 4. 05:49 — POSITION NOT CONFIRMED
  - SCHEDULED SIGNAL 06:10 — NO FURTHER ENTRY
- The unconfirmed entry is entry 4 (05:49), the fourth. The card's order and wording match CHAPTER_07 C07-11 and FINAL_SEQUENCE CIN-FIN-03. The card has no names.
- **Hold:** 10 s.
- **Music:** none.
- **Sound:** none. The silence is the anchor. The sea is not restored under the card.
- **Transition:** fade to black over 1 s, then the title menu (not in this file).
- The earlier "THINGS THAT ARE NOT YET" card is retired. It was the Prologue's heading, and it would read as a hopeful close over the finale.

## 5. Accessibility and skip

- Credits text is read by the screen-reader or text-to-speech setting if enabled (ACCESSIBILITY, TTS section). Each block is read before it is removed.
- Reduced motion: no change is needed. The roll has no camera movement.
- No flashing. No light changes on the wall.
- The final card's text is also the subtitle band.
- Skip: the roll can be skipped to the final card. The fiction notice and the attribution are always shown in full and are never skipped (CANON 0.2; ODbL attribution).

## 6. Open items

1. **Attribution wording** is a proposal pending legal review (MAP_LICENSE_AND_ATTRIBUTION section 3). The OSM publication question (D-007, Owner) is not decided here.
2. **Cast credit** is ASSUMPTION. Owner to decide.
3. **Dedication** is removed from this roll. Reinstatement is an Owner decision.
4. **Final card wording** is the signal log card in FINAL_SEQUENCE. The Narrative Director and the Owner must rule on it (see FINAL_SEQUENCE section 5, item 8).
5. **Role titles** must match the released studio roster. Production to confirm.
6. **No real named person or organisation** appears in this file. Check at QA.
