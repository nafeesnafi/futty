# QA RERUN: GATE 3 (GEOGRAPHIC ACCURACY) AND GATE 6 (CULTURAL AUTHENTICITY)

**Project:** LAST SIGNAL: CHATTOGRAM
**Reviewer:** Independent read-only QA rerun (not the author of any reviewed file)
**Date of checks:** 2026-12-06
**Status of this record:** This rerun is the current record for Gates 3 and 6 in this scope. It does not replace the QA Director's Gate 5 review, and it does not replace the Bangladeshi cultural reviewer's sign-off.
**Path convention:** file references are relative to `LAST_SIGNAL_CHATTOGRAM/` unless shown otherwise. Repo-level references start at `GAME_STUDIO/` or `.claude/`.
**Method:** file reads with line numbers; uncapped repo-wide searches; an offline check of each register row against its cited evidence file (osm_id, type, coordinates, and manifest URL); a cross-check of `evidence/` against `query_manifest.csv`; a scan of every `LOCATION:` line in `03_SCREENPLAY/`; a scan of quoted romanised Bangla against the dialogue register; a keyword scan for real security-force, media and organisation names; a read of `GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md`; and a web check of the 2027 Ramadan and Eid dates. No Nominatim or other geographic source was queried. Real-world accuracy of coordinates and names is UNVERIFIED.

---

## 1. Results

| Gate | Result | Reason |
|---|---|---|
| 3a. Geographic accuracy, point layer (`LANDMARK_REGISTER.csv`, evidence) | **CONDITIONAL** | Labelling is honest and no area is VERIFIED. Each register row matches its cited evidence record. Open: the ODbL notice is missing from the data files; the nine single-hit VERIFIED rows were not re-checked as GV-06 asked; LM-006 has no corroborating record; and two invented street names conflict with CANON_BRIEF.md:79. |
| 3b. Geographic accuracy, roads and boundary | **BLOCKED** | Road geometry, connectivity and the municipal boundary are MISSING or UNVERIFIED. The connectivity test cannot run (G3-06). |
| 6. Cultural authenticity | **BLOCKED** | No Bangladeshi cultural reviewer is named anywhere in the repository. The engagement is an Owner decision (OD-12) with cost MISSING. Gate 6 cannot pass under `07_ENVIRONMENT/CULTURAL_AUTHENTICITY.md` section 12. Content findings below are not blocking but must be closed before sign-off. |

No gate is marked PASS. None can be marked PASS on the present evidence.

---

## 2. Gate 3: Geographic accuracy

### 2.1 Checks that pass

| Check | Evidence | Result |
|---|---|---|
| Each register row matches its cited evidence record | Offline check of all 15 coordinate rows: the osm_id and type named in `coordinate_source` appear in the cited JSON, and its lat and lon equal the register values | PASS (15 of 15). The check does not test the name or the real-world position. |
| Register URL equals the manifest exact URL | Same check, `source_url` against `evidence/query_manifest.csv` `exact_url` | PASS (15 of 15) |
| Evidence manifest covers evidence files | `query_manifest.csv`: 30 rows; every `query_*.json` on disk is listed | PASS. The one unmatched manifest row is `query_crb_chattogram_FAILED_http629.html`, an error page with no file-based record. |
| No area is marked VERIFIED | `STREET_COVERAGE_AUDIT.csv`: 0 VERIFIED cells in 12 rows. `GEOGRAPHIC_FIDELITY_SPEC.md:73` | PASS |
| Road geometry status honest | `STREET_COVERAGE_AUDIT.csv` `road_geometry_status` is MISSING in all 12 rows. `GEOGRAPHIC_GAPS.md:22-32` (G-01) | PASS (honestly labelled) |
| No Google-derived content used as a source | `MAP_LICENSE_AND_ATTRIBUTION.md:33`; `MAP_QA_REPORT.md` check 11; no Google content in any evidence file | PASS |
| Sensitive sites are ambient only | `LANDMARK_REGISTER.csv:9, :12, :17, :18` each carry "ambient background only" or equivalent; `:22` is the fictional-facility placeholder rule. The screenplay has no airport or Shah Amanat reference. | PASS |
| Bangla names not invented | `name_bangla_if_verified` is empty in all 21 rows | PASS |
| Screenplay place names map to register rows | Scan of all `LOCATION:` lines in `03_SCREENPLAY/` (section 2.2, G3-07). The real places found are Patenga, Patenga Sea Beach, Halishahar, Karnaphuli River and Chattogram. Each has a register row: LM-006, LM-013/LM-014, LM-015, and LM-001 for the railway (Chattogram itself has no landmark row; audit row 1 is UNVERIFIED). Pahartali, Kotwali and Sea Beach appear in dialogue and scene text with register rows LM-008 to LM-012. | PASS for real places. The fictional names are handled under G3-04. |

### 2.2 Findings

**G3-01 (Medium). LM-006 has no corroborating record, and the repair-pass label is unexplained.**
- The manifest gives `status_source` = "trailer read by repair pass (batch 1)" for 12 files. Three VERIFIED rows cite files with that label: LM-002 (`LANDMARK_REGISTER.csv:3`, `evidence/query_dc_hill.json`), LM-006 (`:7`, `evidence/query_patenga_sea_beach.json`) and LM-016 (`:17`, `evidence/query_shah_amanat_airport.json`).
- LM-002 and LM-016 are corroborated. `evidence/query_dc_hill_chattogram.json` (manifest "console (batch 2)") and `evidence/query_shah_amanat_airport_retry.json` (manifest "console (batch 2)") carry the same osm_id, type, coordinates and name as the repair-pass files. The concern for those two is only the unexplained label, not the data.
- LM-006 has no second file. Its only record is `query_patenga_sea_beach.json`, which carries the repair-pass label.
- **Close:** re-run the Patenga Sea Beach query live (one request per second, per `MAP_LICENSE_AND_ATTRIBUTION.md` section 2), replace the file with the live response, and record the retrieval time. The manifest should also state what "trailer read by repair pass" means for the other eleven files.

**G3-02 (High). The nine single-hit VERIFIED rows were not re-checked, and the spec, GV-06 and G-19 disagree.**
- `LANDMARK_REGISTER.csv` still has nine VERIFIED rows: LM-001, 002, 004, 006, 008, 011, 012, 016, 018. Each rests on one Nominatim hit.
- `11_QUALITY_ASSURANCE/FINAL_GDD_APPROVAL.md:98` (GV-06) asked Gate 3 to "check all 12 VERIFIED rows" and "re-check the other VERIFIED rows." `GEOGRAPHIC_GAPS.md:122-126` (G-19) leaves this open.
- G-19 (`GEOGRAPHIC_GAPS.md:123`) attributes the second-source requirement to "Canon section 6." The text of `CANON_BRIEF.md:78-84` does not state one. It requires coverage labels per area and forbids marking an area VERIFIED because it appears on a map.
- `GEOGRAPHIC_FIDELITY_SPEC.md:18` defines landmark VERIFIED as "a source record was retrieved and the feature's name and type match." A single matching hit meets that definition.
- So the spec and GV-06 disagree, and the canon citation in G-19 is not supported by the canon text.
- **Close:** the CEO rules whether landmark VERIFIED needs a second source (the GV-06 position) or the spec definition applies (the spec position), and records the ruling in `GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md`. Correct the canon citation in G-19. If the second-source rule stands, check the nine rows or downgrade them.

**G3-03 (Medium). The ODbL notice is missing from the data files that contain OSM-derived values.**
- `LANDMARK_REGISTER.csv` and `STREET_COVERAGE_AUDIT.csv` contain OSM-derived names and coordinates. Neither carries "ODbL", an OpenStreetMap credit, or the licence URI (grep count 0 in both).
- `MAP_LICENSE_AND_ATTRIBUTION.md:41-43` recommends a manifest note for "any data file or dataset that contains extracted OSM features." Line 10 says attribution is "required in every case where OSM data is used." The recommended wording is a proposal pending legal review (line 45).
- The evidence JSON files carry the licence field in 26 of 30 cases. The four without it hold no OSM record (`nominatim_status.json`, `query_nazrul_square.json`, `query_nazrul_square_retry.json`, `query_zero_point_nandan_kanan.json`).
- The OSM-derived files are already on the remote branch (`GEOGRAPHIC_GAPS.md:106`, G-15). `MAP_LICENSE_AND_ATTRIBUTION.md:53` says use inside the studio is not Public Use, and whether the ODbL obligations apply to the published files is a legal question for review, not something this rerun decides.
- **Close:** add the manifest note from the licence file to the top of each CSV, or to a README in `08_CHATTOGRAM_GEOGRAPHY/`, with the licence URI. Legal review confirms the final wording.

**G3-04 (Medium). Two invented street names conflict with CANON_BRIEF.md:79, and one named shop is unchecked.**
- `CANON_BRIEF.md:79`: "Do not invent street names, neighbourhoods, or landmark positions."
- "River Lane" is a household's address at `03_SCREENPLAY/DIALOGUE_LIBRARY.md:45` (capitalised). `03_SCREENPLAY/CHAPTER_02_UNVERIFIED.md:8` labels the river lane UNVERIFIED, and the lowercase form recurs at lines 114, 152, 162 and 203.
- "port road" is a named route in a rumour at `03_SCREENPLAY/CHAPTER_01_THE_STATIC.md:349, 351, 363, 365`.
- `GEOGRAPHIC_VALIDATION_REPORT.md` (Check 3) calls both "not a violation" because they are not presented as real streets. The canon wording has no such exception, and no decision records one.
- "Jalil Store" is a named shop at `CHAPTER_02_UNVERIFIED.md:130, 132, 152`. It is not in the register, and no check that it is not a real business is recorded (`07_ENVIRONMENT/CULTURAL_AUTHENTICITY.md:184`, checklist item 29). Result: UNVERIFIED.
- **Close:** the CEO rules whether fictional street names are allowed in the real city. If yes, amend `CANON_BRIEF.md:79` and record the amendment. If no, replace the names with the UNVERIFIED descriptors the chapters already use. Confirm "Jalil Store" is fictional or replace it.

**G3-05 (Medium). The earlier conditional verdict is stale.**
- `GEOGRAPHIC_VALIDATION_REPORT.md` predates the revision. Its Finding 1 asked for LM-007 and LM-019 to be relabelled; `LANDMARK_REGISTER.csv:8` and `:20` now read PARTIALLY VERIFIED.
- Its Finding 2 asked for `STREET_COVERAGE_AUDIT.csv:2` to be changed to UNVERIFIED. It already reads UNVERIFIED in `landmark_coverage`. The report's statement that the cell reads PARTIALLY VERIFIED is out of date.
- `MAP_QA_REPORT.md` section 7 records both changes. `GEOGRAPHIC_VALIDATION_REPORT.md` has not been rerun.
- **Close:** the QA Director reruns Gate 3 on the current files.

**G3-06 (High, blocking the road layer). Connectivity and road geometry cannot be tested.**
- `STREET_COVERAGE_AUDIT.csv` shows MISSING in `connectivity_validation` for all 12 rows, and in `road_geometry_status` for all 12. No road graph exists (`GEOGRAPHIC_GAPS.md:22-32`, G-01). The Overpass and Geofabrik hosts failed (`GEOGRAPHIC_GAPS.md:24`).
- The Gate 3 connectivity test has therefore not been run, and the vertical slice (DEC-006, `CANON_BRIEF.md:84`) cannot pass Gate 3.
- **Close:** G-01 (`GEOGRAPHIC_GAPS.md:25-30`), then the connectivity validation in `GIS_IMPORT_PIPELINE.md` section 6.

**G3-07 (Low). Extent is not recorded for most VERIFIED rows, and the screenplay scan found one bounded gap.**
- The register has no extent or coordinate-type column. Seven VERIFIED rows (LM-001, 004, 008, 011, 012, 016, 018) are nodes, ways or relations whose coordinate is a representative point. Notes do not state this consistently.
- The `LOCATION:` scan found the real places listed in section 2.1 and no other real place. Fictional locations such as "the aid post", "the relay post" and "the Mridha house" are handled under G3-04 and the UNVERIFIED labels already in the scenes.
- **Close:** add a `coordinate_type` column (node, representative point or centroid).

**G3-08 (Low). Real-world accuracy of coordinates and names has not been checked by any reviewer.**
- `MAP_QA_REPORT.md` section 3, item 9, and `GEOGRAPHIC_GAPS.md:131` say so. This rerun did not check it either. Result: UNVERIFIED.
- **Close:** field or authoritative cross-check of the slice landmarks (G-11, `GEOGRAPHIC_GAPS.md:86-88`).

### 2.3 Gate 3 verdict

- **3a, point layer: CONDITIONAL.** Closing G3-01, G3-02 and G3-03 would allow a re-check toward PASS. G3-04 needs a canon ruling.
- **3b, roads and boundary: BLOCKED.** G3-06 and the boundary (G-02) cannot be closed inside this folder.
- The map as a whole cannot be PASS until both are cleared.

---

## 3. Gate 6: Cultural authenticity

### 3.1 Gate status

**BLOCKED.**
- **Repository search.** An uncapped search of the whole repository (excluding `.git`) for "reviewer", "Bangladeshi", "sign-off" and "engaged" returns only placeholders and open items. The named-reviewer field is empty in `07_ENVIRONMENT/CULTURAL_AUTHENTICITY.md:196`, and `PROJECT_STATUS.md:17` says the gate cannot pass without one.
- **Engagement status.** The reviewer is an Owner decision, OD-12 "external cultural reviewer and cost," with cost MISSING (`10_PRODUCTION/MILESTONES.md:243`; `10_PRODUCTION/DEPENDENCY_MATRIX.md:373`; `10_PRODUCTION/REVISION_LOG.md:54`; `10_PRODUCTION/BUDGETS.md:51`). The task LST-TSK-037 is NOT STARTED (`10_PRODUCTION/TASK_REGISTER.md:123`).
- **Decision and task records.** `GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md` has entries D-001 to D-008. None names a reviewer or records a sign-off, and none is a LAST SIGNAL cultural decision. `GAME_STUDIO/PROJECT_MANAGEMENT/TASK_BOARD.md` (9 lines) has no LAST SIGNAL entry.
- Under `07_ENVIRONMENT/CULTURAL_AUTHENTICITY.md` section 12 (lines 194-202), Gate 6 may not pass until the reviewer is engaged, checks every UNVERIFIED item, answers each [REVIEWER] item, and signs off in the decision register.

### 3.2 Checklist answers from the evidence read

The 31 items in `07_ENVIRONMENT/CULTURAL_AUTHENTICITY.md` section 11 are answered only where the repository gives evidence. UNVERIFIED means the item was not checked at scene level or against an external source.

| Item | Answer | Basis |
|---|---|---|
| 1 Routine before crisis | UNVERIFIED | Not checked at scene level |
| 2 Homes multi-use, hospitality | UNVERIFIED | Not checked |
| 3 No real service named | UNVERIFIED | Pending "Jalil Store" check (G3-04) |
| 4 Religious practice respectful [REVIEWER] | REVIEWER | |
| 5 Religion absent from cause | YES | `01_STORY/SYNOPSIS.md:64` assigns misinformation to individual actors; `CULTURAL_AUTHENTICITY.md:42` |
| 6 Sacred objects not decor [REVIEWER] | REVIEWER | No sacred object found in keyword search |
| 7 Festival dates 2027 [REVIEWER] | **UNVERIFIED** | Calendar window overlaps expected Eid al-Fitr (section 3.3, G6-10). Story text does not say. |
| 8 Festival in tragedy only with approval | **UNVERIFIED** | No festival named in the story; see G6-10 |
| 9 Food as preparation and sharing | UNVERIFIED | Not checked at scene level |
| 10 Dish names [REVIEWER] | REVIEWER | |
| 11 Multi-generation households [REVIEWER] | REVIEWER | |
| 12 Women professionals | YES | `03_SCREENPLAY/DIALOGUE_LIBRARY.md:31, :35` (Heba and Taisir in professional roles) |
| 13 Male friendship without romance [REVIEWER] | REVIEWER | |
| 14 Shared surnames not assumed | **UNVERIFIED** | The statement at `CULTURAL_AUTHENTICITY.md:72` relies on DEC-005, which is open and not in the decision register. Not checked against the scenes. |
| 15 Bangla naturalness [REVIEWER] | **NO** | `DIALOGUE_LIBRARY.md:248` requires native review; all 53 active rows are REQUIRED. No review recorded. |
| 16 Chittagonian decided and checked | **NO** | Decision not recorded (`CULTURAL_AUTHENTICITY.md:79`). No Chittagonian dialogue found in the screenplay. |
| 17 English not default civilian signage | UNVERIFIED | |
| 18 Bangla signage checked [REVIEWER] | **NO** | `07_ENVIRONMENT/ENVIRONMENT_BIBLE.md:36` and `:38`; no review recorded |
| 19 Humour checked [REVIEWER] | **NO** | No review recorded |
| 20 Workers have names and lives | YES | Kamal, Hashem, Rumi and Shirin are named (`DIALOGUE_LIBRARY.md:40-43`). Kamal and Hashem are thin (G6-06). |
| 21 School, tuition, work without stereotype [REVIEWER] | REVIEWER | |
| 22 Ranks fictional and approved | **NO** | G6-03 |
| 23 Etiquette [REVIEWER] | REVIEWER | |
| 24 Public affection [REVIEWER] | REVIEWER | |
| 25 Crowd as pressure | UNVERIFIED | |
| 26 No poverty tourism | UNVERIFIED | Keyword search only (`CULTURAL_VALIDATION_REPORT.md`, Limits). Scene tone not read in full (G6-08). |
| 27 City shown as plural | UNVERIFIED | |
| 28 No invented tradition as real | UNVERIFIED | |
| 29 No real brands or institutions | **UNVERIFIED** | My scan of the screenplay and bibles for security-force, media and organisation names found none outside the producing department's own FC-01 to FC-03 table (`03_SCREENPLAY/DIALOGUE_LIBRARY.md:335-337`). Brands were not scanned. "Jalil Store" is unchecked (G3-04). |
| 30 Reviewer signed off | **NO** | Gate 6 blocker |
| 31 Sign-off in decision register | **NO** | No entry (`DECISION_REGISTER.md`, D-001 to D-008) |

### 3.3 Findings

**G6-01 (Critical). No named cultural reviewer.** See section 3.1. Close by the Owner deciding OD-12 and the CEO or COO engaging a Chattogram-based reviewer. The reviewer signs off through the Art and Narrative Directors in `DECISION_REGISTER.md` (`CULTURAL_AUTHENTICITY.md:196-199`).

**G6-02 (Medium). The romanised Bangla register is incomplete. Two lines are missing; the rest of the scan was clean.**
- The earlier report (`CULTURAL_VALIDATION_REPORT.md`, Finding 2) said the register had 38 rows and omitted `CHAPTER_01_THE_STATIC.md:220` and `CHAPTER_02_UNVERIFIED.md:118`. Both are now registered as B-39 and B-41. The register has 53 active rows (B-46 retired).
- A scan of quoted romanised Bangla in `03_SCREENPLAY/` against the register found two untagged Bangla sentences with no register row: `03_SCREENPLAY/CHAPTER_02_UNVERIFIED.md:130` ("Sobuj gate. Chaaer dokan-er pashe. Dokan-er naam Jalil Store. Sobai chine.") and `:134` ("Ground floor-e pani chhabish inch. Upore-e ekhono pani nei. Ekhon ashchhe."). The other hits are English sentences that use kin terms ("Khala", "bhai", "Apa"). Those are address-form items for the reviewer (`CULTURAL_AUTHENTICITY.md:81`).
- The register's literal meanings are labelled DRAFT (`DIALOGUE_LIBRARY.md:16, :248`). This rerun did not check the Bangla itself. Result: UNVERIFIED pending a native speaker.
- **Close:** add rows for lines 130 and 134, then the reviewer checks all 53 rows and the address forms.

**G6-03 (Medium). Real military rank titles are used with no approved fictional equivalent.**
- Real rank titles appear in the screenplay: Corporal (`03_SCREENPLAY/DIALOGUE_LIBRARY.md:39`, Sohel), Private (`DIALOGUE_LIBRARY.md:40`, Rumi), Colonel (`DIALOGUE_LIBRARY.md:50`, Colonel Rezwan), Captain (`DIALOGUE_LIBRARY.md:51`, Captain Nasrin Haq), Lieutenant (`03_SCREENPLAY/PROLOGUE.md:65`, Taisir) and Specialist (`PROLOGUE.md:46`, Montasir).
- `CULTURAL_AUTHENTICITY.md:103` says "Real ranks and insignia must not be used without a fictional equivalent approved by the Narrative team." Checklist item 22 (line 173) requires approval. No approval record exists. The Character Bible that would define the scheme is MISSING (`CULTURAL_AUTHENTICITY.md:103, :225-228`).
- **Close:** the Narrative Director records a fictional rank scheme, or the Owner accepts the real titles with a recorded decision. Item 22 then becomes YES.

**G6-04 (Medium). The fictional unit and institutions have not been checked against real designations. The scan found no real organisation.**
- The unit is "Detachment Nine". Other fictional bodies are the Joint Coordination Cell, a Civil Affairs office and the Coast Truth Desk (`DIALOGUE_LIBRARY.md:337`; `CHAPTER_02_UNVERIFIED.md:8`). The screenplay labels them fictional, which meets `CANON_BRIEF.md:8`.
- My keyword scan of `01_STORY`, `02_CHARACTER_BIBLE`, `03_SCREENPLAY`, `04_GAMEPLAY`, `05_BRANCHING_NARRATIVE` and `06_CINEMATICS` for BDR, BGB, RAB, Coast Guard, Bangladesh Army, Navy, Air Force, Rifles, Border Guard, ISPR, Mukti Bahini, Muktijoddha, Sector numbers, Z Force, Indian Army, Pakistan Army, Tatmadaw, UNHCR, Red Crescent, BBC, Prothom Alo and Daily Star returned hits only in the producing department's own FC table (`DIALOGUE_LIBRARY.md:335-337`). Nothing else.
- Similarity to real designations (for example, whether "Detachment Nine" matches a real numbered unit) is a semantic question the scan cannot answer. Result: UNVERIFIED.
- The fictional officers are named (Colonel Iqbal Rezwan, `01_STORY/SYNOPSIS.md`; Captain Nasrin Haq, `DIALOGUE_LIBRARY.md:51`). No check that these names do not match a real officer is recorded. UNVERIFIED.
- The host project is titled "Gorilla Bahini" (`CANON_BRIEF.md:18`; `04_GAMEPLAY/GAMEPLAY_DESIGN.md:6`). The narrative mode will sit under that title. Whether a title with that word is acceptable for a story set in a real city is a question for the reviewer and the Owner. No view is taken here.
- **Close:** the reviewer and Narrative Director check the unit, the Civil Affairs office and the officer names for similarity to real designations and names. The Owner rules on the host title.

**G6-05 (Medium). The azan decision is recorded locally but not in the decision register, and the audio rule still points the other way.**
- `06_CINEMATICS/REVISION_LOG.md:36` (FP-04) records a decision: the C01-08 midday call is the baseline, and the C02-07 call at 23:10 is the wrong-hour defect. It says "Register entry routed to EX-05." `GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md` has no FP-04 or azan entry.
- The earlier report (Finding 3) listed the decision as still needed. That is now stale, but the register entry is still missing.
- `07_ENVIRONMENT/AUDIO_BIBLE.md:59` says "No character should comment on the azan as a plot clue except in a scene where the human response is the subject." The C01-08 gameplay note invites comparing the room's azan with a voice note (`03_SCREENPLAY/CHAPTER_01_THE_STATIC.md:679`). `06_CINEMATICS/CINEMATIC_BIBLE.md:142` (AZ-1) sets the baseline. The files read do not show AUDIO_BIBLE:59 amended to match.
- Prayer times are ASSUMPTION and wait for the reviewer (`03_SCREENPLAY/PROLOGUE.md:22`; `07_ENVIRONMENT/AUDIO_BIBLE.md:58`).
- **Close:** log FP-04 in `DECISION_REGISTER.md`, align AUDIO_BIBLE.md:59 with AZ-1 or record the exception, and have the reviewer confirm the call times.

**G6-06 (Low). Reviewer items on named characters and humour.**
- Occupational traits: Kamal is "Gruff, Bangla-speaking," with occupation as the whole profile (`DIALOGUE_LIBRARY.md:41`). Hashem's profile is "Dry," and his line "This coast is the front of nothing. Nothing happens here except fish." is a flat joke tied to occupation (`DIALOGUE_LIBRARY.md:42`; `03_SCREENPLAY/PROLOGUE.md:260`). `CULTURAL_AUTHENTICITY.md:125` warns about exactly this.
- Running joke: Nafees pays for tea with ten coins, and the tea-stall owner Hashem "has been trying to catch him at it since 2025" (`PROLOGUE.md:286`). The joke is at the expense of a worker. `CULTURAL_AUTHENTICITY.md:21` requires the reviewer to check jokes.
- Observance beat: Montasir "closes his eyes for the length of the azan" (`PROLOGUE.md:36`). Reviewer to confirm the framing or remove it.
- **Close:** reviewer decision on each item. The occupational profiles can be given a personal trait.

**G6-07 (Low). No stereotype, exoticism or poverty-tourism hard hit was found on the evidence read.**
- The keyword search and speaker-profile read (`CULTURAL_VALIDATION_REPORT.md`, Check 2) found none. This rerun did not contradict that search. A keyword search is not a tone review.

**G6-08 (Medium). Scene-level tone has not been reviewed.**
- Keyword search cannot judge poverty tourism, dignity or the staging of suffering (checklist item 26). The highest-risk scenes are the Mridha household flood (`03_SCREENPLAY/CHAPTER_02_UNVERIFIED.md:118-162`, with the child Rafi), the death and burial of Amena (`03_SCREENPLAY/CHAPTER_06_THE_SOURCE.md:100` scene purpose, and `:114` Rokeya's line; B-17 in the register), and the aid-post scenes (`CHAPTER_01_THE_STATIC.md:86-100`).
- **Close:** the reviewer reads these scenes and answers items 1, 2, 9, 25 and 26.

**G6-09 (Low). Fictional facilities are not registered.**
- The aid post, the school triage point and the "City hospital, unnamed" (`CHAPTER_01_THE_STATIC.md:86`; `CHAPTER_06_THE_SOURCE.md:422`) are not in the geography register. They are unnamed, so they do not attach fictional events to a real named hospital, which the register rule forbids (`LANDMARK_REGISTER.csv:22`). G-18 still asks for FICTIONAL status entries. Result: the rule is met in substance. The register entry is outstanding.

**G6-10 (Medium, UNVERIFIED). The story calendar may overlap Ramadan and Eid al-Fitr, and the story does not show it.**
- The story's Day 1 is "3 March 2027, about 05:20" (`03_SCREENPLAY/PROLOGUE.md:22`). The screenplay runs about seventeen days from there, so the window covers about 3 to 19 March 2027.
- Public web sources give expected dates, not official ones: Ramadan 2027 about 8 to 9 February, and Eid al-Fitr 2027 about 9 to 11 March, with 10 March the most cited. Sources: https://blog.wego.com/ramadan-2027/ (Ramadan and Eid dates); https://www.bangladatetoday.com/blog/eid-ul-fitr-2027-date-bangladesh (Eid 10 March, expected); https://www.officeholidays.com/holidays/bangladesh/eid-al-fitr (Bangladesh holiday dates). The date is set by moon sighting under the National Moon Sighting Committee, so these remain UNVERIFIED.
- The story files contain no reference to Ramadan, roza, iftar, sehri or Eid. The only "fast" hits are adjectives (keyword search of `01_STORY`, `02_CHARACTER_BIBLE`, `03_SCREENPLAY`, `04_GAMEPLAY`, `06_CINEMATICS`, `07_ENVIRONMENT`).
- If the window includes Eid, the daytime tea stall, the midday meals, the working queue and the ordinary street life shown as normal are an accuracy issue, and the story may need to say what the city is doing. Whether that applies depends on the confirmed 2027 dates and on what the story intends, which only the reviewer and the Narrative Director can settle.
- **Close:** verify the 2027 dates from an official source (the Ministry of Religious Affairs moon sighting notice, once issued). The Narrative Director and the reviewer then decide whether the calendar needs a festival or fasting layer. Until then, checklist items 7 and 8 stay UNVERIFIED.

---

## 4. What would close each gate

**Gate 3, point layer (to reach PASS):**
1. G3-01: live re-query of LM-006 and an explanation of the repair-pass label.
2. G3-02: CEO ruling on second-source for landmark VERIFIED, then apply it.
3. G3-03: ODbL manifest note on the CSVs or a README; legal review of the final wording.
4. G3-04: canon ruling on invented street names; name check for "Jalil Store".
5. G3-05: QA Director reruns Gate 3 on the current files.

**Gate 3, roads and boundary (to reach PASS):** G-01 and G-02 (road geometry and municipal boundary). Nothing in this folder can close them.

**Gate 6 (to reach PASS):**
1. G6-01: the Owner decides OD-12 (cost), the CEO or COO engages a named Chattogram-based reviewer, and the sign-off is logged. Nothing else passes Gate 6 without this.
2. G6-02, G6-03, G6-05: complete the Bangla register, the rank scheme, and the decision-register entries.
3. G6-04, G6-08, G6-10: reviewer checks unit names and officer names, the high-risk scenes, and the 2027 calendar (after official dates are confirmed).
4. G6-06: reviewer decision on occupational traits, the coin joke and the observance beat.
5. QA then verifies the 31-item checklist independently (`CULTURAL_AUTHENTICITY.md:200`).

---

## 5. Limits of this rerun

- No Nominatim or other geographic source was queried. Coordinates and names were checked only against saved evidence and the register.
- The Bangla was not checked by a native speaker. The scan confirms which lines are registered, not whether the romanisation or the meanings are right.
- The screenplay was checked by keyword search, by reading the cited passages, and by scanning every `LOCATION:` line. Scene tone was not read in full.
- The web check of the 2027 dates is from secondary sources, not an official notice. Those dates are UNVERIFIED.
- The manifest label "trailer read by repair pass" was not explained by any file. This rerun did not reconstruct how it arose.
- No file was edited. This report is the only file written.
