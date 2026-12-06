# GEOGRAPHIC VALIDATION REPORT (Gate 3)

**Project:** LAST SIGNAL: CHATTOGRAM
**Reviewer:** Independent QA (read-only on content; this file is the only output)
**Date of checks:** 2026-12-06
**Scope:** `08_CHATTOGRAM_GEOGRAPHY/` (all files), `03_SCREENPLAY/`, `04_GAMEPLAY/`, `09_TECHNICAL_DESIGN/`, `10_PRODUCTION/`, `CANON_BRIEF.md` Section 6
**Method:** file reads, `grep`, `awk` and line-level reads. Every finding cites file and line.

## Result

**GATE 3: PASS, CONDITIONAL.** All five checks pass. The pass is conditional on correcting two register labels (Finding 1).

| Check | Result | Count |
|---|---|---|
| 1. VERIFIED landmark coordinates match saved evidence | PASS | 8 of 8 matched |
| 2. No area marked VERIFIED in STREET_COVERAGE_AUDIT.csv without a source | PASS | 0 violations |
| 3. Screenplay place names are in the register or marked unverified | PASS | 0 unsourced real street names; 1 capitalisation note; 1 generic route name |
| 4. No Google content, tiles, screenshots or derived geometry as a source | PASS | 0 uses as source (orientation-only mentions noted) |
| 5. Sensitive facilities are not gameplay objectives | PASS | 0 airport mentions in screenplay; 0 objectives in gameplay |

---

## Check 1: Landmark coordinates against evidence (8 rows)

Each row was checked by exact-string search of the coordinate in the cited evidence file, then by reading the OSM record the coordinate belongs to.

| Row | Landmark | Evidence file (as cited in register) | Result |
|---|---|---|---|
| LM-001 | Chattogram Railway Station | `evidence/query_chattogram_railway_station_retry.json` | MATCH (osm_id 9851701312, 22.3340209, 91.8295576) |
| LM-002 | DC Hill | `evidence/query_dc_hill.json` | MATCH (osm_id 156280091, 22.3413124, 91.8327645) |
| LM-004 | Foy's Lake | `evidence/query_foys_lake_retry.json` | MATCH (osm_id 1794287, 22.3735262, 91.7879627) |
| LM-005 | Chittagong Commonwealth War Cemetery | `evidence/query_chattogram_war_cemetery.json` | MATCH (osm_id 162589093, 22.3572073, 91.8286716). The first record in this file is Mainamati (Cumilla), which the register excludes. The coordinate matches the Chittagong record, not Mainamati. |
| LM-006 | Patenga Sea Beach | `evidence/query_patenga_sea_beach.json` | MATCH (osm_id 5152958986, 22.2344444, 91.7922552) |
| LM-007 | Agrabad | `evidence/query_agrabad.json` | MATCH (osm_id 9123368019, 22.3247829, 91.8113615) |
| LM-008 | Kotwali Police Station | `evidence/query_kotwali_police.json` | MATCH (osm_id 1329028719, 22.3337319, 91.8370557) |
| LM-011 | Pahartali Thana | `evidence/query_pahartali_thana.json` | MATCH (osm_id 514101788, 22.3580307, 91.7890971) |

**Count: 8 match, 0 mismatch.**

---

## Check 2: VERIFIED in STREET_COVERAGE_AUDIT.csv without a source

- A search for bare `VERIFIED` (excluding `PARTIALLY VERIFIED` and `UNVERIFIED`) returned no rows. No area is marked VERIFIED in the audit.
- Every audit row that carries a non-VERIFIED label cites a dataset or states "None obtained", with one exception (Finding 3).
- Minor (not a violation): `STREET_COVERAGE_AUDIT.csv:2` gives `landmark_coverage` as `PARTIALLY VERIFIED` while the source column reads "None obtained". A partial label with no source weakens the honest-status rule (canon Section 0.7).

**Count: 0 violations.**

---

## Check 3: Screenplay place names

Method: `grep -rhoE` for capitalised place phrases across the story folders, a name search for each real place found, `grep` for every `LOCATION:` line in `03_SCREENPLAY` (the first 120 were read in full; each sampled line carries an UNVERIFIED or "street not yet verified" marker), and a case-insensitive search for "river lane" across the whole project tree.

Real places in the screenplay and their geography status:

| Place | Screenplay locations (sample) | Geography status |
|---|---|---|
| Chattogram | `DIALOGUE_LIBRARY.md:324` (FC-06 list); `CHAPTER_05_THE_QUIET_HOUR.md` | `STREET_COVERAGE_AUDIT.csv:2` (UNVERIFIED) |
| Patenga / Patenga Sea Beach | `CHAPTER_01_THE_STATIC.md:21`; `CHAPTER_07_THE_LAST_SIGNAL.md:145` ("Point VERIFIED; shoreline UNVERIFIED"); `ENDING_SCENES.md:116` | `LANDMARK_REGISTER.csv:7` LM-006 (point-level VERIFIED). Area in `STREET_COVERAGE_AUDIT.csv:4`. |
| Halishahar | `PROLOGUE.md:216, 304`; `CHAPTER_07_THE_LAST_SIGNAL.md:114` ("Area UNVERIFIED. Street not yet verified.") | `LANDMARK_REGISTER.csv:13-14` LM-013 (UNVERIFIED), LM-014 (PARTIALLY VERIFIED) |
| Pahartali | `CHAPTER_07_THE_LAST_SIGNAL.md:218`; `DIALOGUE_LIBRARY.md:` (Pahartali in FC-06) | `LANDMARK_REGISTER.csv:11-12` LM-010 (UNVERIFIED), LM-011, LM-012 |
| Kotwali | `CHAPTER_01_THE_STATIC.md:226` (cousin in Kotwali); `DIALOGUE_LIBRARY.md:325` (FC-07) | `LANDMARK_REGISTER.csv:9-10` LM-008, LM-009 (UNVERIFIED) |
| Karnaphuli River | `PROLOGUE.md:437`; `CHAPTER_06_THE_SOURCE.md:68` | `LANDMARK_REGISTER.csv:16` LM-015 (PARTIALLY VERIFIED) |
| Dhaka | `DIALOGUE_LIBRARY.md:320` (FC-02 list, city reference only) | Not a game location. Not required in the geography folder. |

**Street names.** No real street name is unsourced.

- "River Lane" appears in `03_SCREENPLAY/DIALOGUE_LIBRARY.md:45` as a capitalised proper name. The screenplay's own text treats the same place as an unverified descriptor: `CHAPTER_02_UNVERIFIED.md:8` lists "the river lane" as UNVERIFIED, lowercase uses appear at `CHAPTER_02_UNVERIFIED.md:114, 152, 162, 203`, and `CHAPTER_06_THE_SOURCE.md:68` reads "street not yet verified." The name is not presented as a real street, so it is not a violation. **Nit:** capitalise only if the source is changed; otherwise use "the river lane (UNVERIFIED)" in the library.
- "port road" (`CHAPTER_01_THE_STATIC.md:349, 351, 363, 365`, scene C01-05 / P-08) is a generic route type, used as a fictional rumour route. It is not a proper name. Low risk. Recommend an ASSUMPTION tag.

Generic terms ("shore road", "the bridge", "the lane", "sea wall", "relay yard") are not proper names and were not counted.

**Count: 0 unsourced real street names. 1 capitalisation nit (River Lane). 1 generic route name (port road).**

---

## Check 4: Google content as a source

Searched `08_CHATTOGRAM_GEOGRAPHY/`, `03_SCREENPLAY/`, `04_GAMEPLAY/`, `06_CINEMATICS/`, `07_ENVIRONMENT/`, `09_TECHNICAL_DESIGN/` and `10_PRODUCTION/` for `google`, `maps`, `tile`, `satellite`, `basemap`, `screenshot`, `polygon`, `geometry`, `plus code`.

- No Google tile, screenshot, geometry or text is used as a source for any row, area or query. `evidence/source_check_log.csv:33` records one `google.com/robots.txt` request as a connectivity probe only ("NOT USED FOR DATA").
- The Owner's Google Maps screenshot is referred to as **orientation only** in `GEOGRAPHIC_FIDELITY_SPEC.md:67`, `MAP_DATA_SOURCES.md:83`, `GEOGRAPHIC_GAPS.md:41`, and `09_TECHNICAL_DESIGN/ASSET_PIPELINE.md:48`. Canon Section 6 allows Google Maps "only as a general visual reference." These are permitted uses, not sources.
- All other Google mentions are prohibitions or exclusions: `MAP_LICENSE_AND_ATTRIBUTION.md:33, 63`; `ENVIRONMENT_BIBLE.md:218`; `09_TECHNICAL_DESIGN/ASSET_PIPELINE.md:46-48, 65, 235` (source screening rejects Google-derived references); `SYSTEM_REQUIREMENTS.md:323` (REQ-184); `GAME_ENGINE_EVALUATION.md:209` (exclusion); `10_PRODUCTION/DEPARTMENT_RESPONSIBILITIES.md:127`.
- `GEOGRAPHIC_GAPS.md:47` and `MAP_DATA_SOURCES.md:78` mention Google Books summaries of a CDA plan. These were not used as data.

**Count: 0 uses as source. PASS.**

---

## Check 5: Sensitive facilities as gameplay objectives

- `03_SCREENPLAY/`: zero mentions of "airport", "Shah Amanat", "runway", "terminal" or "aerodrome".
- `04_GAMEPLAY/`: zero airport objectives. The hits are prohibitions: `GAMEPLAY_DESIGN.md:154` ("No real sensitive sites as objectives... airports... ambient background only") and `INTERACTION_SYSTEMS.md:118` ("No restricted spaces").
- `MISSION_DESIGN.md:27` states "Sensitive sites are ambient background only and never objectives."
- Kotwali police station (`LM-008`) and Pahartali Thana (`LM-011`) do not appear as objectives. Kotwali appears only as a family location (`CHAPTER_01_THE_STATIC.md:226`).

**Count: 0 objectives. PASS.**

---

## Findings

### Finding 1 (important, correction required before Gate 3 is recorded): Two area rows labelled VERIFIED with extent missing
Canon Section 6 requires coverage labels per area and forbids marking an area VERIFIED because it appears on a map. Two register rows are area-level features labelled VERIFIED from a single OSM point, with the register's own note saying the extent is not recorded. The audit labels the same areas PARTIALLY VERIFIED.

| Register row | Register label | Register's own note | Audit row | Audit label |
|---|---|---|---|---|
| `LANDMARK_REGISTER.csv:8` LM-007 Agrabad | VERIFIED | "Extent not recorded." | `STREET_COVERAGE_AUDIT.csv:5` Agrabad | PARTIALLY VERIFIED ("District extent not recorded") |
| `LANDMARK_REGISTER.csv:20` LM-019 Lalkhan Bazar | VERIFIED | "Representative point; extent not recorded." | `STREET_COVERAGE_AUDIT.csv:11` Lalkhan Bazar corridor | PARTIALLY VERIFIED |

- **Failure scenario:** A downstream team reads "VERIFIED" for Agrabad or Lalkhan Bazar as an area and places streets or landmarks in it. The audit says the area is only partly verified.
- **Fix:** Relabel LM-007 and LM-019 as PARTIALLY VERIFIED (point verified, extent missing).
- **Not counted:** LM-006 (Patenga Sea Beach) and LM-002 (DC Hill) are also labelled VERIFIED with extent missing. They are point-level rows, and the screenplay uses the same convention ("Point VERIFIED; shoreline UNVERIFIED," `CHAPTER_07_THE_LAST_SIGNAL.md:145`). They are consistent with the screenplay, but the audit's PARTIALLY VERIFIED label for Patenga (`STREET_COVERAGE_AUDIT.csv:4`) should be cross-referenced in the register note.

### Finding 2 (nit): Partial label without a source
- **File:** `08_CHATTOGRAM_GEOGRAPHY/STREET_COVERAGE_AUDIT.csv:2`
- **Issue:** `landmark_coverage` is PARTIALLY VERIFIED with source "None obtained."
- **Fix:** Set to UNVERIFIED.

### Finding 3 (nit): River Lane capitalisation
- **File:** `03_SCREENPLAY/DIALOGUE_LIBRARY.md:45`
- **Issue:** Capitalised "River Lane" reads as a proper street name, while the chapters call the same place "the river lane" (UNVERIFIED, `CHAPTER_02_UNVERIFIED.md:8`).
- **Fix:** Match the chapters' wording.

---

## Limits of this review

- I did not query Nominatim, OSM or any external source. Checks are against the saved evidence only.
- I did not verify the real-world accuracy of OSM coordinates. Check 1 tests consistency between the register and the saved evidence, which is what the gate requires.
- The Overpass, Geofabrik and CDA sources are recorded as unreachable in `evidence/source_check_log.csv`. No road geometry was reviewed.
- Check 3 read the first 120 `LOCATION:` lines in full, not all of them.
