# CULTURAL VALIDATION REPORT (Gate 6)

**Project:** LAST SIGNAL: CHATTOGRAM
**Reviewer:** Independent QA (read-only on content; this file is the only output)
**Date of checks:** 2026-12-06
**Scope:** `07_ENVIRONMENT/CULTURAL_AUTHENTICITY.md`, `03_SCREENPLAY/` (all files including `DIALOGUE_LIBRARY.md`), `04_GAMEPLAY/`, `06_CINEMATICS/`, `02_CHARACTER_BIBLE/`, `07_ENVIRONMENT/AUDIO_BIBLE.md`, `07_ENVIRONMENT/ENVIRONMENT_BIBLE.md`
**Method:** file reads, `grep` term searches, `awk` scene-ID resolution, and a read of the speaker profiles. Every finding cites file and line. This is a QA consistency check against the project's own rules. It is not a cultural review, and it does not replace the Bangladeshi cultural reviewer's sign-off.

## Result

**GATE 6: FAIL (blocked).** Gate 6 cannot pass while the required reviewer is missing (`CULTURAL_AUTHENTICITY.md` line 196, section 12). Separately, the screenplay needs two rule decisions and one completeness fix before the reviewer sees it.

| Check | Result | Count |
|---|---|---|
| 1. CULTURAL_AUTHENTICITY.md states UNVERIFIED and requires a named Bangladeshi reviewer | PASS on the statements. The reviewer is not named. | 0 text gaps; 1 blocker: reviewer MISSING |
| 2. No stereotyping, exoticism or poverty tourism; romanised Bangla flagged in DIALOGUE_LIBRARY | PASS on hard hits and on the flags in DIALOGUE_LIBRARY; reviewer items noted | 0 hard hits; 38 of 38 register rows flagged; 2 reviewer items (occupational traits) |
| 3. Religious references respectful; no unsourced religious identity assigned | PASS on identity; 1 borderline item | 0 named characters assigned a religion; 1 implied observance (borderline) |

---

## Check 1: Statement of UNVERIFIED status and reviewer requirement

- **UNVERIFIED stated.** `07_ENVIRONMENT/CULTURAL_AUTHENTICITY.md:10`: "No cultural claim in this file has been checked against a source. Every factual statement is UNVERIFIED unless a sentence says otherwise, and none is VERIFIED." **PASS.**
- **Not approved stated.** Line 3: "This file has not been validated by a Bangladeshi cultural reviewer. It is not approved and must not be released in its current form." **PASS.**
- **Reviewer required before release.** Section 12, line 194: "A Bangladeshi cultural reviewer, preferably from Chattogram, must validate this file before any release... This is a required pre-release step." **PASS.**
- **Reviewer named.** Line 196: "The reviewer is MISSING at the time of writing." Item 1 requires the reviewer to be identified and engaged, but the file names no one. **This is the blocker, not a text defect.**

**Count: 0 text gaps. 1 blocker: no named reviewer.**

---

## Check 2: Stereotyping, exoticism and poverty tourism; romanised Bangla flags

### Keyword search and speaker read
- Keyword search across `01_STORY`, `02_CHARACTER_BIBLE`, `03_SCREENPLAY`, `04_GAMEPLAY`, `05_BRANCHING_NARRATIVE`, `06_CINEMATICS` for: poor, poverty, slum, destitute, beggar, starving, backward, primitive, exotic, mysterious, savage, tribal, chaotic, dirty, third world, war-torn, hopeless, helpless, grateful, colourful, dusty, bazaar, spice, ragged, barefoot, emaciated, crowd, rickshaw, shack, rubble, corpse, humble.
- **Hard hits (stereotyping, exoticism or poverty tourism): 0.**
- "poor bloke with a spreadsheet" (`CHAPTER_03_NAMES_ON_THE_LIST.md:200`, scene C03-07; `CHAPTER_06_THE_SOURCE.md:207`) is a joke about a faceless operator, not about poverty or a community. Not counted.
- **Speaker profiles read in full** (`03_SCREENPLAY/DIALOGUE_LIBRARY.md` lines 25-60). The characters are individuated, with the exception of two occupational traits below.

### Reviewer items (occupation as trait)
These are not hard hits. They are listed because `CULTURAL_AUTHENTICITY.md:125` states: "No character defined by religion, class, appearance, or occupation as a joke or as a trait by default."
- **Kamal (boatman)**, `03_SCREENPLAY/DIALOGUE_LIBRARY.md:41`: "Gruff, Bangla-speaking." The occupation and the trait are the whole profile. Kamal does have scene-level actions (`CH05_RECONCILIATION_LOG.md:52`: recovers the lanyard), so the risk is in the library profile, not the scenes.
- **Hashem (tea-stall owner)**, `DIALOGUE_LIBRARY.md:42` ("Dry") and `03_SCREENPLAY/PROLOGUE.md:260`: "This coast is the front of nothing. Nothing happens here except fish." The line is a flat joke tied to occupation and place. Reviewer to confirm it is character humour, not a regional joke.

### Azan (religious sound) as a clue: rule question, not a respect failure
- **C02-07**, `03_SCREENPLAY/CHAPTER_02_UNVERIFIED.md:499`: the sung call at 23:10 is the wrong-hour defect that exposes the fabricated clip. `06_CINEMATICS/CINEMATIC_BIBLE.md:124` explicitly allows religious sound "as a clue except in the fabricated clip, where it is a deliberate wrong-hour defect." This is permitted by the studio's own rule. **Reviewer note only:** the reviewer should confirm the call timing, since `07_ENVIRONMENT/AUDIO_BIBLE.md:58` requires it to match a verified schedule.
- **C01-08**, `03_SCREENPLAY/CHAPTER_01_THE_STATIC.md:647, 977`: the genuine voice note carries FP-04, an azan "from the same location as Ahanaf's voice," and the player is prompted to compare it (`CHAPTER_01_THE_STATIC.md:679`). This is not the fabricated clip, so CINEMATIC_BIBLE:124 does not cover it. `AUDIO_BIBLE.md:59` ("No character should comment on the azan as a plot clue except in a scene where the human response is the subject") also points the other way. **Decision needed:** the Narrative Director and Audio should either keep FP-04 in C01-08 and record an amended rule in `GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md`, or move FP-04 to a non-religious cue. Neither option should be chosen by QA.

### Romanised Bangla flagged for native-speaker review
- **Flags in DIALOGUE_LIBRARY (scoped check): PASS.** `03_SCREENPLAY/DIALOGUE_LIBRARY.md:248`: "Every row requires a native review from a Chattogram speaker before recording." The Section 3 table (lines 250 onward) has 38 rows beginning `| B-`, and all 38 are marked `REQUIRED` in the "Native review" column. Line 347 confirms "All require native review."
- **Completeness of the register: FAIL (finding).** The register is not a full inventory of the screenplay's Bangla. Verified gaps:
  - `03_SCREENPLAY/CHAPTER_01_THE_STATIC.md:220` (scene C01-03): "GRANDMOTHER (in Bangla, quiet, ashamed): 'Ami bujhte parchhi na...'" The string "Ami bujhte" has 0 matches in `DIALOGUE_LIBRARY.md`.
  - `03_SCREENPLAY/CHAPTER_02_UNVERIFIED.md:118` (scene C02-02): NURUL's Bangla line ("Jamal bhai boat niye gechhen...") has 0 matches in the register.
  - Not checked line by line: the other untagged Nurul lines at `CHAPTER_02_UNVERIFIED.md:130, 134, 138`.

**Count: 0 hard hits. 38 of 38 register rows flagged. 2 verified missing rows (CH01:220; CH02:118). 2 occupational-trait reviewer items. 2 azan items (1 reviewer note, 1 rule decision).**

---

## Check 3: Religious references and identity assignment

### Identity assignment
- Terms searched across `01_STORY`, `02_CHARACTER_BIBLE`, `03_SCREENPLAY`, `04_GAMEPLAY`, `05_BRANCHING_NARRATIVE`, `06_CINEMATICS`, `07_ENVIRONMENT`: Muslim, Hindu, Christian, Buddhist, Islam, mosque, Quran, Allah, namaz, salam, Khoda hafez, Allah hafez, Nomoshkar, Bhagaban, Bhagwan, God, prayer, Eid, church, temple, Bismillah, Inshallah, Alhamdulillah, hijab, imam, priest, monk, faith, religion, sacred, Ramadan, Puja, Fajr, Maghrib, Janaza.
- `07_ENVIRONMENT/AUDIO_BIBLE.md:375` confirms: "`CANON_BRIEF.md` does not state the religious identity of any character."
- **Named characters assigned a religion: 0.**
- No religious greetings appear in the screenplay or the character bible. The only religious words are idioms ("God forgive me," `CHAPTER_03_NAMES_ON_THE_LIST.md:235`; "God. Professor.," `CHAPTER_02_UNVERIFIED.md:908`), which are not identity.

### Borderline (implied observance on a named character)
- **Montasir**, `03_SCREENPLAY/PROLOGUE.md:36` (scene PRO-01): "He closes his eyes for the length of the azan." This is an implied act of observance on a named character, with no canon basis (`AUDIO_BIBLE.md:375`). It may be read as a gesture of listening rather than prayer. Reviewer to confirm the framing, or remove the eyes-closed beat.
- **Unnamed civilian**, `CHAPTER_03_NAMES_ON_THE_LIST.md:282` (scene C03-07): "a man at the mosque who knows the road." Line 294 flags it as "ASSUMPTION." This is a location link, not an identity.
- **Humour touching prayer (reviewer item)**, `02_CHARACTER_BIBLE/NAFEES_ABRAR.md:98`: "Feel free to pray for me." A joke, not an identity assignment and not mockery.

### Respect and handling
- Prayer times are marked ASSUMPTION and reserved for the reviewer: `PROLOGUE.md:22` (Fajr, PRO-01), `PROLOGUE.md:593` (Maghrib), `06_CINEMATICS/OPENING_SEQUENCE.md:94`. This is correct practice.
- `07_ENVIRONMENT/CULTURAL_AUTHENTICITY.md:42` states religion is not the cause of the crisis. The misinformation chain is attributed to individual actors (`01_STORY/SYNOPSIS.md:64`), not to any faith community.

**Count: 0 named character assignments. 1 borderline observance beat (PROLOGUE:36). 1 unnamed civilian reference (CH03:282). 1 reviewer humour item (NAFEES_ABRAR:98).**

---

## Findings

### Finding 1 (important): No named Bangladeshi reviewer; Gate 6 blocked
- **File:** `07_ENVIRONMENT/CULTURAL_AUTHENTICITY.md:3, 194-199`
- **Issue:** The reviewer is MISSING (line 196). Gate 6 cannot pass under section 12 until a named reviewer checks every UNVERIFIED item and answers each [REVIEWER] item in section 11.
- **Fix:** The CEO or COO identifies and engages a Chattogram-based reviewer. Sign-off is logged in the DECISION_REGISTER through the Art and Narrative Directors.

### Finding 2 (important): Bangla register is incomplete
- **Files:** `03_SCREENPLAY/DIALOGUE_LIBRARY.md:250-` (register); `CHAPTER_01_THE_STATIC.md:220` (C01-03); `CHAPTER_02_UNVERIFIED.md:118` (C02-02)
- **Issue:** Two Bangla lines tagged in the screenplay have no register row. The 38 flagged rows are correct as far as they go, but the register does not cover all screenplay Bangla.
- **Fix:** Add rows for the verified gaps and for the untagged Nurul lines (`CHAPTER_02_UNVERIFIED.md:130, 134, 138`) after checking them.

### Finding 3 (rule decision): Azan as a clue in C01-08
- **File:** `03_SCREENPLAY/CHAPTER_01_THE_STATIC.md:647, 977`; rule in `06_CINEMATICS/CINEMATIC_BIBLE.md:124` and `07_ENVIRONMENT/AUDIO_BIBLE.md:59`
- **Issue:** FP-04 is placed in a genuine scene, which the cinematic rule does not cover.
- **Decision owner:** Narrative Director and Audio. Record the outcome in `DECISION_REGISTER.md`.

### Finding 4 (reviewer items)
- Azan call timings: `PROLOGUE.md:22`, `06_CINEMATICS/OPENING_SEQUENCE.md:94`, `07_ENVIRONMENT/AUDIO_BIBLE.md:58`.
- Montasir's eyes-closed beat during the azan: `PROLOGUE.md:36`.
- Occupational traits: `DIALOGUE_LIBRARY.md:41` (Kamal); `DIALOGUE_LIBRARY.md:42` and `PROLOGUE.md:260` (Hashem).
- Humour touching prayer: `02_CHARACTER_BIBLE/NAFEES_ABRAR.md:98`.
- Native review of 38 flagged rows (`DIALOGUE_LIBRARY.md:248, 347`), including the "numbar" spelling at row B-02.

---

## Limits of this review

- This is a keyword search and a read of the speaker profiles and the cited scenes. I did not read every scene for tone. The stereotype finding is "keyword search plus profile read," not a full tone review.
- I did not verify any religious, festival, food, dialect or social fact. Festival dates for 2027 are not set in the files reviewed.
- I did not check whether Chittagonian dialogue is used. `CULTURAL_AUTHENTICITY.md:79` leaves that decision to the Narrative team and the reviewer.
- `03_SCREENPLAY/CH05_RECONCILIATION_LOG.md` is a Narrative Editor working log. I scanned it for Bangla tokens and religious terms only.
- `DIALOGUE_LIBRARY.md` section 6 lists continuity items (Ahanaf's injury, Lamia's gender, retrospective narration, and the final-question speaker). These are not cultural items, and I did not assess them.
- Scene-level checks on lines not cited here were not performed.
