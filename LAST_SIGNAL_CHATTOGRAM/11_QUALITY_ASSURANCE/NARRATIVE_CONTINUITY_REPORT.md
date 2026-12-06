# NARRATIVE CONTINUITY REPORT: LAST SIGNAL: CHATTOGRAM (Gate 2)

**Reviewer:** QA Director (DIR-09)
**Review date:** 2026-12-06
**Gate verdict: FAIL.** Gate 2 cannot pass while the ending mechanics, the decision inventory, and the Ahanaf and recording facts disagree between authoritative files (findings NC-01, NC-02, NC-04, NC-05 and the cross-referenced GP-01 to GP-04 in FINAL_GDD_APPROVAL.md).
**Status of the deliverable:** UNDER REVIEW. Not APPROVED. Not COMPLETE. The producing departments mark their own files UNDER REVIEW or DRAFT (for example PROLOGUE.md line 3, ENDINGS.md line 4, PLOT_STRUCTURE.md line 3).

Severity scale and method: see `QA_STANDARDS.md` sections 4 and 6. Citations are `FILE:LINE` (or scene ID). Paths are relative to `LAST_SIGNAL_CHATTOGRAM/`.

---

## 1. Summary of counts

| Severity | Count |
|---|---|
| CRITICAL | 2 |
| HIGH | 8 |
| MEDIUM | 10 |
| LOW | 5 |
| OBSERVATION | 3 |

Total findings (excluding observations): 25. Observations are listed separately in section 3.3.

Gate 2 check results: names PASS, gender PASS, kinship PASS, ages PASS, chapter titles and final question PASS, timeline key timestamps PASS, plants PASS with two PARTIAL (T1, NC-22; T5, NC-09), endings resolver (ENDINGS.md) PASS on totality and reachability, but FAIL on consistency of the ending's final scene and on the decision model (NC-01, NC-02).

---

## 2. What was checked, and the result

### 2.1 Names and forbidden forms (PASS)
- Swept every project file except `08_CHATTOGRAM_GEOGRAPHY/evidence/` for: Samira, Samirah, Choudhury, Chaudhury, Chowdhury, Ahnaf, Ahanf, Lieutenant Samira.
- Only hits: `CANON_BRIEF.md:42` (the permitted "previously" note) and `CANON_BRIEF.md:47` (the typo note). Chowdhury appears only in real OSM street and place names in 08_CHATTOGRAM_GEOGRAPHY (see OBS-01).
- Other hits, reviewed by hand, are not violations: `PROLOGUE.md:342` "Ahanafer" (Bangla genitive "for Ahanaf", needs native review, see OBS-02); `CHAPTER_03_NAMES_ON_THE_LIST.md:248` Parveen says "Ahanaf, or Ahan, or something" (a deliberate mis-recollection, OBS-02).
- Permanent names used: Montasir Mustafa, Nafees Abrar, Dr Heba, Ahanaf Abrar, Taisir Mustafa. Ages match CANON_BRIEF section 3 (24, 25, 27, 24, 29) in the character bibles (`02_CHARACTER_BIBLE/*.md`, grep-checked).

### 2.2 Taisir as a woman (PASS with method limit)
- `02_CHARACTER_BIBLE/TAISIR_MUSTAFA.md:14` states she is a woman and uses she/her throughout.
- Screenplay and branching files refer to her with she/her and as "Boss" or "Team Leader". The "Sir" forms found in `CHAPTER_01_THE_STATIC.md:43-59` and `CHAPTER_02_UNVERIFIED.md:948-966` are addressed to Colonel Rezwan, not to Taisir. The rest of the screenplay was not checked for address forms line by line.
- Limit: the pronoun check is a line-level regex over "Taisir" and male forms, then read by hand. It is not a complete line-by-line read of every file.

### 2.3 Kinship (PASS)
- No file asserts kinship between the two Abrars or the two Mustafas. `02_CHARACTER_BIBLE/RELATIONSHIP_MAP.md:16-17` states "No kinship assumed". `05_BRANCHING_NARRATIVE/NARRATIVE_VARIABLES.md:105` says the same. DEC-005 remains OPEN (CANON_BRIEF.md:100), and it must be logged (see FINAL_GDD_APPROVAL.md, proposed entry P-05).

### 2.4 Chapter names and final question (PASS)
- Chapter titles match CANON_BRIEF section 4 in all files that use them. The H1 titles of four screenplay files use a colon form ("CHAPTER 01: THE STATIC" at `CHAPTER_01_THE_STATIC.md:1`, `CHAPTER_02_UNVERIFIED.md:1`, `CHAPTER_06_THE_SOURCE.md:1`, `CHAPTER_07_THE_LAST_SIGNAL.md:1`), while the body headers use the em-dash form. This is LOW (see NC-17).
- The final question "When the war ends, who takes responsibility for the stories it leaves behind?" is verbatim at `03_SCREENPLAY/CHAPTER_07_THE_LAST_SIGNAL.md:360` and `03_SCREENPLAY/ENDING_SCENES.md:140`, and in ENDINGS.md section 2.

### 2.5 Timeline (PASS on key facts; see NC-06 and NC-07 for recording timing)
- Day n = n + 2 March 2027 (ASSUMPTION). Checked: Day 4 = 6 March (scene C01-06 TIME line in `CHAPTER_01_THE_STATIC.md`), Day 6 = 8 March (`CHAPTER_02_UNVERIFIED.md:346`), Day 11 = 13 March (`CHAPTER_05_THE_QUIET_HOUR.md` TIME lines), Day 14 = 16 March (`01_STORY/TIMELINE.md:179`), Day 16 = 18 March (`CHAPTER_07_THE_LAST_SIGNAL.md:63`).
- Key timestamps agree between `01_STORY/TIMELINE.md` rows 80-98, `01_STORY/PLOT_STRUCTURE.md` and the screenplay: 21:30 Ahanaf leaves (TIMELINE row 88; `CHAPTER_06_THE_SOURCE.md:234`), 22:14 last transmission, 22:50 log, 23:10 clip, 23:41 Shirin, 23:44 "I'm checking", 23:52 forward, 20:40 to 20:52 boat channel on Day 11.
- Exceptions: NC-06 (recording delivery time), NC-07 (recording length note), and the Day 19 to 27 epilogue (NC-03).

### 2.6 Five-name, relationship and decision variable checks
- Relationship starting values in NARRATIVE_VARIABLES section 2.6 match the pair list. The ten pairs are listed once each.
- Decision writes that were compared across DECISION_SYSTEM section 5, NARRATIVE_VARIABLES section 5 and the decision entries: MIN-01, MIN-02, MIN-04, MIN-05, MIN-07, MIN-08, MIN-09, MAJ-01, MAJ-02, MAJ-03, MAJ-04, MAJ-05, MAJ-06. All agree on values. The screenplay copies of MIN-08 (`CHAPTER_05_THE_QUIET_HOUR.md:292-295`) and MAJ-03 (`CHAPTER_05_THE_QUIET_HOUR.md:286-291`) were compared and match. MIN-04 in CHAPTER_02 was spot-checked only.
- SYNOPSIS section 9 (`01_STORY/SYNOPSIS.md:183-194`) does not match this set. It has five decisions D1 to D5 with variables that are not in NARRATIVE_VARIABLES. See GP-02 in FINAL_GDD_APPROVAL.md.

### 2.7 Twist foreshadowing (T1 to T9)
Each plant was checked for its presence in the scene text (not only its P-ID tag) and for its position before the landing chapter.

| Twist | Lands | Plants checked (file and line) | Result |
|---|---|---|---|
| T1 fabrication method | Ch06 Day 14 10:30 | P-01 `PROLOGUE.md:238-285` (recruitment film, "All stations clear" at 166); P-02 `PROLOGUE.md:272`; P-06 `CHAPTER_01_THE_STATIC.md:214-218`; P-15 `CHAPTER_03_NAMES_ON_THE_LIST.md:187` | PARTIAL (plant present; the clip source is contested, NC-22) |
| T2 Montasir's own forward | Ch06 Day 14 11:00 | P-08 `CHAPTER_01_THE_STATIC.md:349-363`; P-03 `PROLOGUE.md:416`; P-24 `CHAPTER_03_NAMES_ON_THE_LIST.md:115-125`; P-20 Ch04 | PASS |
| T3 Ahanaf's whereabouts | Ch06 Day 13 08:00 | P-10 `CHAPTER_02_UNVERIFIED.md:213`; P-12 `CHAPTER_02_UNVERIFIED.md:458` (pencil line "post stand-down", second line not legible); P-16 `CHAPTER_03_NAMES_ON_THE_LIST.md:225-251`; P-17; P-21 | PASS |
| T4 half-true abandonment (the tick) | Ch06 Day 14 13:00 | P-07 `CHAPTER_01_THE_STATIC.md:276`; the tick at 22:50 `CHAPTER_01_THE_STATIC.md:870`; P-16 "At night" `CHAPTER_03_NAMES_ON_THE_LIST.md:237` | PASS |
| T5 Taisir refused twice | Ch06 Day 14 14:30 | P-10 (first refusal, shown, `CHAPTER_02_UNVERIFIED.md:213`); P-18 "I'd tell him again" `CHAPTER_04_THE_HUMAN_QUEUE.md:110`. The 20:40 second request is off-screen by design (`01_STORY/TIMELINE.md:87`) and is not planted in any shown scene | PARTIAL (NC-09) |
| T6 Rezwan's memo | Ch06 Day 14 16:00 | P-05 `CHAPTER_01_THE_STATIC.md:47-59` (Rezwan briefing); P-09 `CHAPTER_01_THE_STATIC.md:551` (Cell coordination delay); P-19 `CHAPTER_04_THE_HUMAN_QUEUE.md:103`; the "clean sentence" request `CHAPTER_02_UNVERIFIED.md` (C02-12) | PASS |
| T7 one operator, not a network | Ch06 Day 14 09:00 | P-13 `CHAPTER_02_UNVERIFIED.md:483`; P-15 `CHAPTER_03_NAMES_ON_THE_LIST.md:187`, "scheduled posting" at `:199` | PASS |
| T8 Amena died, Ahanaf buried her | Ch06 Day 13 08:00 | Mridha call with Jamal, medicine and dialysis `CHAPTER_02_UNVERIFIED.md:98-126`; P-14 "Dialysis interrupted" in the visual description of C03-04 `CHAPTER_03_NAMES_ON_THE_LIST.md:143` | PASS (PLOT note is inaccurate, see NC-10) |
| T9 unresolved origin | Ch06 Day 14 18:00 | P-16 bus stand `CHAPTER_03_NAMES_ON_THE_LIST.md:237` and `:250`; the bus horn in the clip `CHAPTER_02_UNVERIFIED.md:566-569` | PASS |

### 2.8 Endings resolver (ENDINGS.md section 1.2)
- Enumerated all 88 combinations of FORWARD_STANCE (4), AHANAF_PRIVACY (2) and TEAM_BOND (0 to 10). Result: 0 unmapped. Ending A: 22 combinations (all NAMED). Ending B: 8 (UNIT, KEPT, bond 3 to 10). Ending C: 58. All three endings are reachable. A is reachable only from NAMED.
- The ENDINGS.md section 1.3 table is consistent with the rules (checked rows 1, 3, 5, 8, 9, 14 in particular).
- Reachability of NAMED: ACCOUNTABILITY 5 is reachable before MAJ-04 (start 1, plus MIN-04 Wait 1, MIN-05 Check 1, MAJ-01 Full 2, MAJ-02 Hold 1, MAJ-03 Shared 1, which sums to 7). The ACCOUNTABILITY gate is reachable.
- The resolver PASSES on totality and reachability. It FAILS as the single authoritative ending mechanic because the mission design specifies a different rule (NC-02, MISSION_DESIGN instance).

### 2.9 Quiet Hour (Chapter 05) content checks
- Mechanical: CHAPTER_05 has 12 scene blocks and the 15 fields (see 3.1).
- Death is off-screen in C05-02, C05-03 and C05-07, as the reconciliation log (F-12) records. This pass took that from the log and from the radio-transcript hits it cites. The scenes themselves were not re-read in full, so this is not a re-reading check.
- Nafees's loss is fixed (PLOT line 324). It is not changed by any decision.
- Reconciliation log: edits spot-checked in the scene text (E-2 at `CHAPTER_05_THE_QUIET_HOUR.md:212`, the lanyard wording E-8 at `CHAPTER_05_THE_QUIET_HOUR.md:436`). Other edits were not individually re-read. The log's own status is "Working record. Not QA-approved" (CH05 log line 3).

---

## 3. Findings

Owner IDs: DIR-04 Narrative Director (story, screenplay); DIR-03 Creative Director (branching, variables); DIR-07 Character Director (bibles); DIR-06 Animation Director (cinematics); EX-05 Chief Product Officer (gameplay, through DIR-03 for branching); EX-03 COO (task board); EX-01 CEO (studio records and rulings). Worker IDs are given where the file names them (for example WRK-NAR-07, the narrative editor who wrote the reconciliation log).

### 3.1 Scene format
- PASS. 109 scene blocks in `03_SCREENPLAY/*.md` (PRO 12, C01 12, C02 12, C03 12, C04 11, C05 12, C06 16, C07 10, END 12). Each block has the 15 fields in order: SCENE ID, CHAPTER, LOCATION, TIME, CHARACTERS, SCENE PURPOSE, VISUAL DESCRIPTION, CAMERA DIRECTION, LIGHTING, ENVIRONMENTAL AUDIO, CHARACTER ACTION, DIALOGUE, PLAYER INTERACTION, EMOTIONAL OBJECTIVE, TRANSITION. No field is empty. No scene ID is duplicated.
- Note: no standalone template file exists. The 15-field list is the one declared in `PROLOGUE.md:9` ("Every scene uses the fifteen fields in order") and used in every scene block. QA checked against that list. This is the best available source, and it is labelled as such.

### 3.2 Findings table

| ID | Severity | Location (file:line or scene ID) | Finding | Owner | Required revision |
|---|---|---|---|---|---|
| NC-01 | CRITICAL | `01_STORY/STORY_OVERVIEW.md:78` ("Ahanaf leaves."); `01_STORY/SYNOPSIS.md:231` (Ending C: "Montasir is alone on the beach"). Versus `05_BRANCHING_NARRATIVE/ENDINGS.md:168` and `:174` (Ahanaf comes down to the sand, "You can still ask me"), `03_SCREENPLAY/ENDING_SCENES.md:22`, `:357`, `:374`, and `03_SCREENPLAY/CHAPTER_07_THE_LAST_SIGNAL.md:29` ("Ahanaf is present at the beach in every ending"). | Ahanaf's presence at the Ending C beach conflicts across four files. The screenplay (CQ-4, `CHAPTER_07_THE_LAST_SIGNAL.md:369`; `ENDING_SCENES.md:386`) routes the question to EX-05, which bypasses the owning Narrative Director. The decision is unruled. | DIR-04 rules; DIR-03 aligns ENDINGS.md; DIR-04 aligns STORY_OVERVIEW, SYNOPSIS and the screenplay. Route through DIR-04, not directly to EX-05. | Owner ruling recorded in DECISION_REGISTER (proposed P-02). Then align the files to the ruling. |
| NC-02 | CRITICAL | `01_STORY/PLOT_STRUCTURE.md:241-244` (D5: "Determines the ending"; options A, B, C map to endings directly). Versus `05_BRANCHING_NARRATIVE/ENDINGS.md:14-20` and `DECISION_SYSTEM.md:202-222` (ending decided after the Patenga reply, MAJ-06, from three inputs). Also `04_GAMEPLAY/MISSION_DESIGN.md:31` and `:334-343` (M7-D1 and "Ending resolution rule": thresholds for B and C that differ from ENDINGS rows 5 and 8 at `ENDINGS.md:52` and `:55`; B sets TRUTH_DISCLOSED to full, where NARRATIVE_VARIABLES 2.5 gives 6). Also `01_STORY/SYNOPSIS.md:185` ("Five decisions change the outcome"). | Three authoritative models say how the ending is chosen: PLOT's D5 (a single three-way choice), ENDINGS (the Patenga reply with accumulated variables) and MISSION_DESIGN M7-D1 (different thresholds). MISSION_DESIGN line 3 says its thresholds are ASSUMPTIONS "pending the Creative Director (folder 05, not yet written)", but folder 05 now exists, so that document is stale. The screenplay follows ENDINGS. This is one underlying defect, reported in this report as NC-02 and in FINAL_GDD_APPROVAL.md as GP-01 (a duplicate, counted once). | DIR-04 (PLOT, SYNOPSIS) and DIR-03 (ENDINGS, DECISION_SYSTEM) agree one model. EX-05 aligns MISSION_DESIGN M7-D1 and its rule to it. | Choose one model. Withdraw the other. Log in DECISION_REGISTER (proposed P-03). |
| NC-03 | HIGH | Canon event in `03_SCREENPLAY/CHAPTER_01_THE_STATIC.md:409-425` (scene C01-06, Day 4, 07:40 to 08:20: Ahanaf stays 40 minutes past an order at the north school gate and disobeys). Not in `01_STORY/PLOT_STRUCTURE.md` Ch01 beats (lines 56-68), not in `01_STORY/TIMELINE.md`, not in SYNOPSIS. Relied on by `02_CHARACTER_BIBLE/TAISIR_MUSTAFA.md:88`, `:92` and `AHANAF_ABRAR.md:80`. | The screenplay adds a canon event (and a second disobedience of Taisir) that the story files and timeline do not contain. The character bible is built on it ("north road" backstory). | DIR-04 adds C01-06 to PLOT and TIMELINE, or removes it. DIR-07 aligns the bibles to the ruling. | Log in DECISION_REGISTER (proposed P-04). |
| NC-04 | HIGH | `03_SCREENPLAY/CHAPTER_06_THE_SOURCE.md:30` (A-1 "ruled in this draft; supersedes the health-crisis draft in DECISION_SYSTEM") and `:31` (A-3, Nafees's unauthorised night search on Day 7, "held for Chapter 07"). Compare `05_BRANCHING_NARRATIVE/DECISION_SYSTEM.md:228-236` (A-1 must be ruled by the Narrative Director "before any script is written"). A-3 is not in PLOT or SYNOPSIS. | A screenplay draft has ruled a canon assumption, and has introduced a new canon event (A-3), without a DECISION_REGISTER entry (constitution section 3, rule 4 and section 5). The VOICE_FIX_LOG (section 3, item 8) records the same gap. | DIR-04 rules on A-1 and A-3 before any further script work. EX-01 confirms the register entry. | Proposed P-06 and P-07 (see FINAL_GDD_APPROVAL.md). |
| NC-05 | HIGH | `01_STORY/PLOT_STRUCTURE.md:292` ("I'm at the boat ramp tonight, and tomorrow I'm on the shore road wall"), versus `01_STORY/PLOT_STRUCTURE.md:171` (the recording mentions the wall "where they will be working tonight") and the boat departs 18:10 on Day 11 (`PLOT_STRUCTURE.md:173`). `03_SCREENPLAY/CHAPTER_07_THE_LAST_SIGNAL.md:16-25` (deviation 5) already changes the text to "And tonight, after this". | PLOT's canon text of the recording is internally inconsistent. The screenplay has fixed it, but PLOT is still the stated source. | DIR-04 updates PLOT line 292 to match the screenplay. Log the text change. | Proposed P-08. |
| NC-06 | MEDIUM | Recording length: `01_STORY/PLOT_STRUCTURE.md:274` ("about two minutes") versus `03_SCREENPLAY/CHAPTER_07_THE_LAST_SIGNAL.md` C07-09 text, which is 460 words (QA count from the blockquote-equivalent text between "If you're listening" and "Go and sleep"). At 130 to 150 words per minute that is 3.1 to 3.5 minutes. CQ-15 (`CHAPTER_07_THE_LAST_SIGNAL.md:377`) and R-3 (CH05 log line 121) are open. | Length is not reconciled. | DIR-04 trims the text to the stated length, or updates PLOT and the 2:14 record in C05-12. | Decision by DIR-04 (proposed P-09). |
| NC-07 | HIGH | Recording delivery time: `01_STORY/PLOT_STRUCTURE.md:271` (Day 17, 07:00) versus `03_SCREENPLAY/CHAPTER_07_THE_LAST_SIGNAL.md:53` and `:308` (C07-09, Day 18, 17:50, dusk). CQ-7 (`CHAPTER_07_THE_LAST_SIGNAL.md`, around line 13) records the conflict and follows the resolver. | The recording's time and place of delivery differ between the story outline and the screenplay. | DIR-04 updates PLOT beat 6. | Proposed P-10. |
| NC-08 | HIGH | Plot decisions D1 to D4 and their variable effects: `PLOT_STRUCTURE.md:75-78` (D1), `:112` (D2), `:144-147` (D3), `:180-182` (D4). Variable "TRUST (with the Cell)" at `PLOT_STRUCTURE.md:146` and `:182`, and `SYNOPSIS.md:185-194`. None of D1 to D4 appears in `DECISION_SYSTEM.md` or `NARRATIVE_VARIABLES.md`, and "TRUST with the Cell" is not a defined variable (NV section 2.1 defines TRUST as the unit's trust in Montasir). Screenplay uses D1 to D4 labels (`CHAPTER_05_THE_QUIET_HOUR.md`, `CHAPTER_06_THE_SOURCE.md:20`). | Four plot decisions are not in the decision system. One variable is undefined. | DIR-03 registers D1 to D4 in DECISION_SYSTEM with the eight required items, or DIR-04 folds them into MIN/MAJ. Define or remove "TRUST with the Cell". | Also GP-05 in FINAL_GDD_APPROVAL.md. |
| NC-09 | MEDIUM | T5 plant. `PLOT_STRUCTURE.md:318` claims the 14:30 refusal is shown in Ch02 (true, `CHAPTER_02_UNVERIFIED.md:185-221`). The 20:40 second refusal is off-screen by design (`TIMELINE.md:87`). The only shown plant for the second refusal is `CHAPTER_04_THE_HUMAN_QUEUE.md:110`. | The foreshadowing of T5's second refusal is thin. T5 is still foreshadowed, but the player has no clue that a second request happened. | DIR-04 adds one shown clue (for example, the Ch02 call log showing a second entry at 20:40) or accepts the thin plant in the record. | Proposed P-11. |
| NC-10 | LOW | `PLOT_STRUCTURE.md:321` says "The dialysis detail is first visible on the list, not in the call." `CHAPTER_02_UNVERIFIED.md:122-126` has dialysis in the call. | The PLOT note is inaccurate. The plant exists earlier, which helps T8. | DIR-04 corrects the PLOT note. | None beyond the note. |
| NC-11 | MEDIUM | Thermos colour. `CHAPTER_06_THE_SOURCE.md:429` ("sees the green shell of it", Nafees's thermos). Not in any bible (CH05 log F-21, R-1 open). `03_SCREENPLAY/ENDING_SCENES.md:330` says "The flask is green, not Nafees's", which implies Nafees's is not green. | Colour contradicted within the screenplay. | DIR-04 (CH06 writer) fixes C06-12, or DIR-07 gives the flask a colour in the bible. Then ENDING_SCENES line 330 is aligned. | Proposed P-12 (decide colour). |
| NC-12 | MEDIUM | Canon event missing from PLOT: `CHAPTER_06_THE_SOURCE.md` (A-5) puts a bus horn in the clip at about 0:31, heard by Montasir at 23:10 to 23:25 and not checked. The horn is shown in `CHAPTER_02_UNVERIFIED.md:566-569`. This is consistent with the bible (`MONTASIR_MUSTAFA.md:76`) but is not in PLOT. Bible states "forwarded the clip ... within eleven minutes" (`MONTASIR_MUSTAFA.md:76`), whereas the PLOT forward is 23:52 (42 minutes after 23:10). | Canon detail exists only in the bible and the screenplay. The eleven-minute figure can be read as 23:41 to 23:52, so it is ambiguous. | DIR-04 adds the horn to PLOT (Ch02 beat 6). DIR-07 clarifies "eleven minutes". | Grouped with NC-03 in the PLOT update. |
| NC-13 | MEDIUM | `03_SCREENPLAY` ENDING tails and the cinematic tags. `06_CINEMATICS/FINAL_SEQUENCE.md:93` tags CIN-END-C as "FORWARD_STANCE = DEFLECTED", but ENDINGS C also covers SILENT and UNIT with EXPOSED (ENDINGS 5.1). `06_CINEMATICS/FINAL_SEQUENCE.md:65-94` schedules ending scenes on Days 19 to 27. | The cinematic trigger for Ending C is incomplete. The Day 19 to 27 epilogue (see NC-03 and the next row) is not in PLOT or ENDINGS. | DIR-06 aligns CIN-END-C triggers to ENDINGS 5.1. | Listed for DIR-06. |
| NC-14 | MEDIUM | Epilogue timeline. `03_SCREENPLAY/ENDING_SCENES.md:266` (END-C-01, Day 19), `:356` (END-C-04, Day 27, 17:20), and END-A-04 (Day 27, 17:40, TIME line 117). Chapter 07 ends on Day 18 (`CHAPTER_07_THE_LAST_SIGNAL.md:340`, Day 18 18:30). PLOT and ENDINGS describe one Patenga sequence and do not mention a Day 27 final scene. The recording is then played again in END-C-04 (`ENDING_SCENES.md:363`). | Two final Patenga scenes on different days, with the recording played twice. | DIR-04 and DIR-03 decide whether the Patenga beat is Day 18 (Chapter 07) with an epilogue, or Day 27 only. Update PLOT and ENDINGS. | Proposed P-13. |
| NC-15 | MEDIUM | Taisir character bible internal contradiction: `02_CHARACTER_BIBLE/TAISIR_MUSTAFA.md:100` ("She writes three words on the back of her hand") versus `:139` ("Three faint pen marks") and the CH05 E-7 fix. Also `:84` ("since the north road") and `:88`, `:92` (north road backstory) differ from the PLOT account of Ahanaf's departure (see NC-03). | Bible contradicts itself and the PLOT. | DIR-07 fixes line 100 to "three faint pen marks" and reconciles the north-road backstory with NC-03. | Listed. |
| NC-16 | MEDIUM | `02_CHARACTER_BIBLE/RELATIONSHIP_MAP.md:45-50, 123-124, 158` describes a "Ch 06 command review" and "north road timeline" and gives Taisir "signs his removal from the channel team" (Ending C). ENDINGS 5.4 says "moves him to a non-operational desk". PLOT Ch06 has no command review scene. | The relationship map describes Chapter 06 and Ending C differently from ENDINGS and PLOT. | DIR-07 aligns RELATIONSHIP_MAP to ENDINGS and PLOT after NC-01 and NC-03 are ruled. | Listed. |
| NC-17 | LOW | `01_STORY/PLOT_STRUCTURE.md:99` and `01_STORY/TIMELINE.md:95` carry the drafting tag "[FIXED]" in the body text. The H1 titles of four screenplay files (`CHAPTER_01_THE_STATIC.md:1`, `CHAPTER_02_UNVERIFIED.md:1`, `CHAPTER_06_THE_SOURCE.md:1`, `CHAPTER_07_THE_LAST_SIGNAL.md:1`) use "CHAPTER 0N: TITLE" instead of the em-dash form the brief uses (CANON_BRIEF section 4). | Drafting artefacts. | DIR-04 removes the tag, moves it to the change log, and uses the canon form. | None. |
| NC-18 | LOW | Dialogue name convention. VOICE_FIX_LOG items 0 to 14 are applied, but DIALOGUE_LIBRARY quotes still show the old forms (VOICE_FIX_LOG section 2); open judgement calls remain (section 3, items 2, 3, 6; `CHAPTER_07_THE_LAST_SIGNAL.md:294` "Hanu"). Several lines are player options, not the characters' own lines. | Stale quotations and open judgement calls. | DIR-04 refreshes DIALOGUE_LIBRARY and rules on the "Hanu" convention. CQ-18 in ENDING_SCENES is the same open item. | Listed. |
| NC-19 | LOW | `03_SCREENPLAY/CHAPTER_01_THE_STATIC.md:11` describes D1 as "the chapter's only major decision", but DECISION_SYSTEM places the first major decision (MAJ-01) at the end of Chapter 03 (`DECISION_SYSTEM.md:102`). CQ-3 in CH06 (`CHAPTER_06_THE_SOURCE.md:572`) records the same conflict. | Labelling conflict. | DIR-03 and DIR-04 agree the label (see NC-08). | Listed. |
| NC-20 | LOW | Shahana wording. `CHAPTER_04_THE_HUMAN_QUEUE.md:56` says "pregnant, very near her time" on Day 9. `PLOT_STRUCTURE.md:182` says "newborn daughter" on Day 17, and the C07-04 D4-A variant uses "newborn". Eight days is within "very near her time", so the CH05 log's F-33 concern (R-4) is weaker than the log states. | The timing is compatible. The "newborn" wording depends on the Day 9 phrase. | DIR-04 confirms the wording. No new canon needed. | Listed. Closes R-4 if accepted. |
| NC-21 | HIGH | `02_CHARACTER_BIBLE/AHANAF_ABRAR.md:117` ("a broken wrist and a cough", found in a community shelter), `:118` (left wrist, "no sling" in C07), `:143-144` (hospital bracelet and sling in C06), `:85` (sheltering at a clinic). Versus `01_STORY/PLOT_STRUCTURE.md:228` ("a broken lower leg, infected", in the fish-drying shed), `:238` ("Ahanaf in the hospital", Day 14 20:00), `:197` and `01_STORY/SYNOPSIS.md:156` (shed on a mudflat), and `01_STORY/STORY_OVERVIEW.md:56`. CQ-1 (`03_SCREENPLAY/CHAPTER_06_THE_SOURCE.md:570`) and CQ-6 (`:575`) record the same conflict. | The injury (wrist versus lower leg), the place (shelter or clinic versus shed or hospital) and the aftermath (sling versus crutches, `PLOT_STRUCTURE.md:269`) conflict between the character bible and the story files. This is a factual contradiction on a story-facing fact. The screenplay C06 follows the story files. | DIR-07 (bible) and DIR-04 (story) agree one injury and one place. DIR-07 aligns AHANAF_ABRAR sections 9 to 17. | Listed. Found on the second pass against the screenplay CQ list, not on the first pass. |
| NC-22 | HIGH | `02_CHARACTER_BIBLE/AHANAF_ABRAR.md:71` (the private voice note to Montasir "is the source of the clip used later") and `:87` (how the clip was made: OPEN QUESTION). Versus `01_STORY/PLOT_STRUCTURE.md:314` (T1: "The voice came from ten seconds of Ahanaf's public recruitment video") and `01_STORY/SYNOPSIS.md:58` (the same public video). CQ-4 (`03_SCREENPLAY/CHAPTER_06_THE_SOURCE.md:573`) records the conflict. | The bible says the clip's source is a private voice note; the story and T1 say a public recruitment video. T1 is PARTIAL in section 2.7 until the source is ruled. | DIR-04 rules the source (per AHANAF_ABRAR section 11.5 the Narrative Director sets it), and DIR-07 aligns the bible. | Owner or Narrative Director ruling, logged in DECISION_REGISTER (proposed P-22). |
| NC-23 | HIGH | `01_STORY/PLOT_STRUCTURE.md:269` (Ch07 beat 4, Day 17 05:40: "Ahanaf is there on crutches, if the player has brought him to the beach"; present in A and B, absent in C). Versus `03_SCREENPLAY/CHAPTER_07_THE_LAST_SIGNAL.md:29` ("He is absent from the dawn group", in every ending) and `:48` (C07-04: "Ahanaf absent"). | PLOT says Ahanaf is at the dawn in A and B. The screenplay says he is absent from the dawn in every ending. This is a PLOT-versus-screenplay conflict, separate from the Ending C conflict in NC-01. The crutches also conflict with NC-21. | DIR-04 aligns PLOT beat 4 to the screenplay, or the screenplay to PLOT, after the NC-01 ruling. | Proposed P-23. |
| NC-24 | MEDIUM | `02_CHARACTER_BIBLE/NAFEES_ABRAR.md:82` ("three voice messages to Montasir" during the outage) and `02_CHARACTER_BIBLE/RELATIONSHIP_MAP.md:179` ("Nafees's third message"). Versus `01_STORY/PLOT_STRUCTURE.md` (one full note on the ramp), `CHAPTER_07_THE_LAST_SIGNAL.md:374` (CQ-9: the ramp note is treated as the third). CH05 log R-10 (`03_SCREENPLAY/CH05_RECONCILIATION_LOG.md:128`) records that the count differs (five items in Chapter 05). | The number of Nafees's voice messages differs between the bible, the story and the reconciliation log. | DIR-07 and DIR-04 agree the count. | Listed. Proposed P-24. |
| NC-25 | MEDIUM | Open screenplay CQ items not covered by another finding (see section 3.5): `CHAPTER_06_THE_SOURCE.md:574, 576, 577`; `CHAPTER_07_THE_LAST_SIGNAL.md:370, 371, 376, 378`; `ENDING_SCENES.md:387, 388, 389, 390, 391`. | Open questions that the producing department has not closed. Some are real conflicts: CQ-5 (CH07 and ENDING_SCENES) names Nafees as the speaker of the final question in ENDINGS E-3, where PLOT and TIMELINE have narration. CQ-6 is an unused bible line (2025 apology). CQ-14 concerns variable writes (see also GP-04). | DIR-04 closes CQ-5, CQ-6, CQ-11, CQ-12, CQ-13 and CQ-17. DIR-03 closes CQ-14. DIR-06 or DIR-03 closes CQ-16. | Listed. |

### 3.3 Observations (no fix required unless the ruling goes against it)

| ID | Location | Observation | Ruling requested |
|---|---|---|---|
| OBS-01 | `08_CHATTOGRAM_GEOGRAPHY/LANDMARK_REGISTER.csv:6` ("Badshah Miah Chowdhury Road"), `08_CHATTOGRAM_GEOGRAPHY/STREET_COVERAGE_AUDIT.csv:11`, `08_CHATTOGRAM_GEOGRAPHY/evidence/query_agrabad_chattogram.json` (Abdul Khalek Chowdhury Road; a Bangla "চৌধুরী" flyover name). These are real OSM names. CANON_BRIEF section 6 forbids altering real names. | The literal rule "no previous name anywhere" applies to character names. It cannot be applied to real street names without breaching section 6. QA does not treat these as Gate 2 failures. | EX-01: confirm the rule applies to people, not to real street names. |
| OBS-02 | `03_SCREENPLAY/PROLOGUE.md:342` ("Ahanafer", Bangla genitive); `03_SCREENPLAY/CHAPTER_03_NAMES_ON_THE_LIST.md:248` ("Ahanaf, or Ahan, or something", Parveen's mis-recollection). | Neither is a misspelling in the narrative. Native review of Bangla forms is already open (CH05 log section 5, VOICE_FIX_LOG). | DIR-04 confirms the mis-recollection is intended. |
| OBS-03 | `04_GAMEPLAY/GAMEPLAY_DESIGN.md:115` (the player carries an issued rifle as a cinematic prop, ASSUMPTION). This is a weapon-related design point and is also a Gate 6 question. | Not a Gate 2 finding. Recorded because CANON_BRIEF section 0 item 4 restricts weapon detail. | EX-05 and the owner: confirm the prop assumption (see GP-07). |

### 3.4 Open items from the Chapter 05 reconciliation log and the brief

| Item | Status found in this review | Reference |
|---|---|---|
| Thermos colour | OPEN. Invented green in `CHAPTER_06_THE_SOURCE.md:429`. Contradicted by ENDING_SCENES line 330. | NC-11, R-1 |
| Recording length | OPEN. 460 words, about 3.1 to 3.5 minutes. PLOT says about two minutes. | NC-06, CQ-15, R-3 |
| Rumour resolution (origin) | Resolved as intended: unresolved origin, twist of absence (T9). Plant present (bus stand, `CHAPTER_03_NAMES_ON_THE_LIST.md:237`). The R-7 question (the "soldiers drowned for nothing" rumour in C05-10 is not reported in Ch06) is still open. | T9, R-7 |
| Shahana wording | OPEN, narrower than logged. Timing compatible (NC-20). | NC-20, R-4, R-11 |
| Chapter 5 vs 6 reconciliation | Partly done. The 15 edits are in place. Routed items R-1 to R-12 are open (see the list in FINAL_GDD_APPROVAL.md). R-2 (NOTE_HELD not paid off) and R-6 (NAFEES_HANDLING not read) are confirmed by QA (GP-04). | GP-04 |

---

### 3.5 Screenplay open questions (CQ items): tick table

Every `- **CQ-n**` item in `03_SCREENPLAY/*.md` was listed by grep on 2026-12-06 (three files: CHAPTER_06, CHAPTER_07, ENDING_SCENES). Each item is ticked against a finding here. CQ-10 is a Gate 6 item (Bangla review) and is NOT REVIEWED.

| CQ | Location | Subject | Covered by |
|---|---|---|---|
| CH06 CQ-1 | `CHAPTER_06_THE_SOURCE.md:570` | Ahanaf's injury and place (wrist, sling, clinic versus leg, shed, hospital) | NC-21 |
| CH06 CQ-2 | `:571` | AHANAF_PRIVACY content, A-1 | NC-04 |
| CH06 CQ-3 | `:572` | D1 timing (Day 6 06:00) versus MAJ-01 (end of Chapter 03) | NC-19 |
| CH06 CQ-4 | `:573` | What the clip is built from (private voice note versus public video) | NC-22 |
| CH06 CQ-5 | `:574` | MISSION_DESIGN Mission 6 chain not used | NC-25 |
| CH06 CQ-6 | `:575` | Ahanaf's whereabouts in decision wording (clinic versus shed) | NC-21 |
| CH06 CQ-14 | `:576` | M-A writes and gate | NC-25 |
| CH06 CQ-17 | `:577` | Day numbering of the refusals | NC-25 |
| CH07 CQ-4 | `CHAPTER_07_THE_LAST_SIGNAL.md:369` | Ahanaf in Ending C | NC-01 |
| CH07 CQ-5 | `:370` | Speaker of the final question (E-3) | NC-25 |
| CH07 CQ-6 | `:371` | 2025 apology line (bible secret, not used) | NC-25 |
| CH07 CQ-7 | `:372` | Recording delivery time | NC-07 |
| CH07 CQ-8 | `:373` | Recording text deviations | NC-05 |
| CH07 CQ-9 | `:374` | Number of voice notes | NC-24 |
| CH07 CQ-10 | `:375` | Bangla lines | OBS-02; Gate 6 NOT REVIEWED |
| CH07 CQ-14 | `:376` | M-H and M-A writes | NC-25 |
| CH07 CQ-15 | `:377` | Recording length | NC-06 |
| CH07 CQ-16 | `:378` | Band read thresholds in C07-08 | NC-25 |
| END CQ-4 | `ENDING_SCENES.md:386` | Ahanaf in Ending C | NC-01 |
| END CQ-5 | `:387` | Speaker of the final question (E-3) | NC-25 |
| END CQ-11 | `:388` | Heba's northern post | NC-25 |
| END CQ-12 | `:389` | Ending dates (Day 19 to 27) | NC-25 and NC-14 |
| END CQ-13 | `:390` | Sohel's transfer in Ending A | NC-25 |
| END CQ-14 | `:391` | Variable writes after the resolver | NC-25 and GP-04 |
| END CQ-18 | `:392` | "Hanu" convention | NC-18 |

## 4. Proposed DECISION_REGISTER entries

Proposed only. QA does not write to the register. Each entry goes to EX-01 through DIR-04 and DIR-03. The full list is in FINAL_GDD_APPROVAL.md section 5.

- P-02: ruling on Ahanaf's presence in Ending C (NC-01).
- P-03: one ending-selection model (NC-02).
- P-04: whether north school gate scene C01-06 is canon (NC-03).
- P-06 and P-07: rulings on A-1 (Ahanaf's private reason) and A-3 (Nafees's night search) (NC-04).
- P-08: recording text at PLOT line 292 (NC-05).
- P-09: recording length (NC-06).
- P-10: recording delivery day and time (NC-07).
- P-11: an extra clue for T5 (NC-09).
- P-12: thermos colour (NC-11).
- P-13: Patenga final scene day and epilogue (NC-14).
- P-21: Ahanaf's injury and place (NC-21).
- P-22: the source of the clip (NC-22).
- P-23: Ahanaf at the Patenga dawn in each ending (NC-23).
- P-24: the number of Nafees's voice messages (NC-24).

---

## 5. Verdict

**Gate 2: FAIL.**
Revisions required before Gate 2 can be re-tested (owners in brackets):
1. Rule on Ahanaf's presence in Ending C and align the four files (NC-01) [DIR-04, DIR-03, DIR-07].
2. Choose one ending-selection model and withdraw the other (NC-02) [DIR-04, DIR-03].
3. Rule on C01-06 and A-1 and A-3, and log them (NC-03, NC-04) [DIR-04, EX-01].
4. Align the recording text, length and delivery in PLOT, the screenplay and the register (NC-05, NC-06, NC-07) [DIR-04].
5. Register D1 to D4 and define or remove "TRUST with the Cell" (NC-08) [DIR-03, DIR-04].
6. Resolve the Day 19 to 27 epilogue against the Chapter 07 final scene (NC-14) [DIR-04, DIR-03, DIR-06].
7. Fix the bible contradictions (NC-15, NC-16) [DIR-07].
8. Fix the thermos colour (NC-11) [DIR-04, DIR-07].
9. Align Ahanaf's injury and place (NC-21) and the Patenga dawn (NC-23) [DIR-07, DIR-04].
10. Rule the source of the clip (NC-22); T1 stays PARTIAL until then [DIR-04, DIR-07, EX-01].
11. Settle the voice-note count (NC-24) and the open CQ items (NC-25) [DIR-07, DIR-04].

Re-verification: QA repeats the resolver enumeration, the scene-field check, the plant ledger and the timeline checks after the revisions.
