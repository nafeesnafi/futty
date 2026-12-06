# Map QA Report: LAST SIGNAL: CHATTOGRAM

**Audit of:** the Geographic Research outputs in `08_CHATTOGRAM_GEOGRAPHY/`
**Standard:** CANON_BRIEF.md section 8, item 3, "Geographic accuracy", applied with the rules in CANON_BRIEF section 0 and section 6.
**Date:** 2026-12-06
**Type of review:** Self-check by the producing department. **This is not Gate 5 (Independent QA).** The no-self-approval rule (CANON_BRIEF section 3 and QUALITY_GATES.md "The producing department never runs Gate 5") means this report cannot approve the work. Independent QA by the QA Director (dir-09) is required and has **not** been done.

**Naming note:** the studio's six-gate table in `GAME_STUDIO/MANAGEMENT/QUALITY_GATES.md` defines Gate 3 as "Technical Quality". The project canon defines item 3 of its own seven-item list as "Geographic accuracy". This audit uses the canon definition, because that is the one the project brief sets. The collision should be resolved by the CEO.

## 1. Verdict

**Gate 3 (geographic accuracy): NOT PASSED as a whole. Partial pass for the items that were in scope.**

The outputs are honest and traceable. They do not invent coordinates, they do not claim any area is VERIFIED, and they keep sensitive sites as background only. But the map is not complete. Road geometry, connectivity, the municipal boundary, Bangla names and field validation are all MISSING or UNVERIFIED. The outputs are a sourced set of points and a gap register, not a map.

## 2. Checks and results

| # | Check | Method | Result |
|---|---|---|---|
| 1 | Every coordinate traces to a queried record | Script read `LANDMARK_REGISTER.csv`, took each row's file pointer and OSM type and ID, then checked that the file is in `evidence/query_manifest.csv`, that the register's `source_url` equals the manifest's `exact_url`, and that the saved file contains that record with identical latitude and longitude strings. The first version of this check only searched all files and did not test the URL; it has been replaced | **PASS.** 15 of 15 coordinate rows matched the manifest and the saved record |
| 2 | Every coordinate has a source URL and retrieval date | Script check of the URL against the manifest, and a non-empty retrieval date | **PASS.** 15 of 15 for coordinates. UNVERIFIED rows now carry the exact URL of the query that failed, or are marked as having no query. The earlier LM-003 and LM-005 URLs were wrong (commentary text, and a query that was not the one run). They are corrected from the manifest |
| 3 | Coordinates lie inside the sanity envelope (lat 22.2 to 22.5, lon 91.7 to 92.0) | Script check | **PASS.** This is a sanity check only, not a boundary |
| 4 | VERIFIED count is computed from the CSV, not by hand | Script count of `verification_status` | Original 2026-12-06 count was 12 VERIFIED, 3 PARTIALLY VERIFIED, 6 UNVERIFIED. **Corrected on revision: 9 VERIFIED, 6 PARTIALLY VERIFIED, 6 UNVERIFIED, 0 MISSING** (21 landmark rows). See section 7 |
| 5 | No area is marked VERIFIED | Review of `STREET_COVERAGE_AUDIT.csv` and the spec's coverage table | **PASS.** No area is VERIFIED |
| 6 | Real names unchanged, no invented names | Review, plus string check of audit street names against saved JSON | **PASS WITH CORRECTION.** One audit street name was misspelled. "Commerce College Road" is "Commerce Collage Road" in OSM, and the audit and gaps files now use the OSM spelling. One name was removed: a "D C Hill Road" entry came from a web listing that carried a Google-style plus code, so it is not used. All other sampled names appear in saved records |
| 7 | No Bangla names used without verification | Script check of `name_bangla_if_verified` | **PASS.** All blank |
| 8 | Sensitive sites carry the ambient-only note | Script check of all rows whose category is government, airport, or police | **PASS.** Every such row carries "ambient background only; not a gameplay objective" |
| 9 | No route, targeting, access or security content | Keyword search for attack, target, route, vulnerab, breach, weapon, ambush, sniper and escape across all deliverables | **PASS WITH REVIEW.** Each hit is either a negative statement ("no routes", "not a target"), a data-source route ("Geofabrik route"), or a rule that forbids the content. None describes a real attack route or vulnerability |
| 10 | No fictional crimes attached to real facilities | Review of text | **PASS.** The register and spec forbid it. A fictional-clinic placeholder row exists |
| 11 | No Google-derived geometry or content | Review of sources and tests | **PASS.** The owner's screenshot was not traced. Google Maps was not scraped. One `google.com/robots.txt` probe was made as a connectivity test only; no Google page or tile was used |
| 12 | Boundary status honest | Review | **PASS.** The boundary is marked UNVERIFIED. The Commons ward SVG is marked as unofficial and not used as geometry |
| 13 | Licence claims match the saved texts | Review of licence file against `evidence/source_pages/` | **PASS.** ODbL, OSM copyright, the Nominatim usage policy and the OSMF FAQ were read from saved copies. Government, CDA, Commons, Wikipedia and Geofabrik terms are marked UNVERIFIED, not assumed |
| 14 | CRS claims match the registry | Review of pipeline file against saved `epsg_*.html` | **PASS WITH NOTE.** EPSG:9680, 32646 and 3106 parameters were read from the registry. The scale figures in the pipeline are an own calculation and are labelled as such. The first draft said scale was reduced away from the central meridian; that was wrong and has been corrected |
| 15 | Evidence files are valid | Script parse of every `query_*.json` | **PASS WITH NOTE.** All parse, except `query_crb_chattogram_FAILED_http629.html`, which is an error page kept as evidence and renamed so it is not mistaken for data |
| 16 | Failed or simulated steps are stated honestly | Review | **PASS.** The pipeline states that no import was run. Road, boundary, CDA and Bangla steps are described as blocked, not done |
| 17 | Word-count minimums | `wc -w` at the time of this check | Spec 2,027 (min 1,500). Sources 2,265 (min 1,000). Licence 1,729 (min 800). Pipeline 2,024 (min 1,200). Gaps 2,224 (min 1,000). QA report 1,631 (min 800). All pass | **PASS** |
| 18 | Required landmark list covered | Compared with the brief | **PASS.** All the brief's named items are present. Nazrul Square is kept with no coordinate, pointing to DC Hill. CRB name is PARTIALLY VERIFIED. Shah Amanat is ambient only |

## 3. What did not pass, or is not done

1. **Road geometry: MISSING.** No road network. Connectivity cannot be checked anywhere. This blocks the Patenga slice.
2. **Municipal boundary: UNVERIFIED.** The official site was not validated over TLS. The ward count is disputed across sources.
3. **Area extents: UNVERIFIED** for Kotwali, Pahartali and Halishahar. No area polygon was retrieved, and the polygon query was not run.
4. **Patenga shoreline and beach extent: MISSING.** Only a single point.
5. **CDA planning data: MISSING.**
6. **Bangla names: MISSING.** None verified.
7. **Nazrul Square alias: UNVERIFIED.** The name has no Nominatim record and rests on secondary sources.
8. **CRB full name: PARTIALLY VERIFIED.**
9. **Field validation: not done.** No position was checked on the ground. VERIFIED means a queried OSM record matched; it does not mean surveyed.
10. **Distance tolerance: not set.** No agreed tolerance exists for relative positions.
11. **Licences for non-OSM sources: UNVERIFIED.**
12. **Projected CRS: NEEDS CONFIRMATION.** The provisional choice is EPSG:9680.
13. **Tools untested.** QGIS, GDAL and osmium were not installed or run.
14. **Decision register: DEC-003 to DEC-006 are absent** from `GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md`. The vertical-slice recommendation depends on DEC-006, which has no record. This research team did not edit the register.
15. **Publication decision (D-007) is open.** If these files are published, the extracted OSM data is Public Use under ODbL.

## 4. Process observations

- **Scope held.** Every write stayed in `08_CHATTOGRAM_GEOGRAPHY/`. No file in `GAME_STUDIO/` or other departments' folders was changed.
- **Nominatim rate limit held.** Requests were spaced at least 1.1 seconds apart, sequentially. The usage policy's one-request-per-second limit and the User-Agent requirement were met.
- **No TLS verification was disabled.** Failed hosts were retried with the proxy CA bundle named in the sandbox README. curl still failed them. `openssl s_client` with the same bundle verified `ccc.gov.bd`. The discrepancy is recorded as unresolved, not explained away.
- **Git finding (important).** This research team did not commit. However, other sessions committed this folder's files during the work: `dff6d47`, `9ea0a9f`, `7c4f8cc` and `06540c0`, all on 2026-12-06 between 09:19 and 09:24 UTC. These include the landmark register, the source pages and evidence JSON. The local branch equals `origin/claude/cool-babbage-uquukk` (head `3521f47`), so the OSM-derived files are on the remote branch. The Owner and CEO must decide on D-007 and the ODbL Public Use position before further pushes. Three files in this folder differed from HEAD at the time of the last check and are uncommitted.
- **TASK_BOARD not updated.** The board contains no geography entry. Adding one is for the COO or CEO.

## 5. Required before any "COMPLETE" status

1. Independent QA (QA Director, dir-09) reviews this folder. This research team cannot mark its own work complete.
2. G-01 and G-02 in `GEOGRAPHIC_GAPS.md` are closed, or the Owner accepts a documented limitation.
3. The CEO records DEC-006 and the boundary decision in the decision register.
4. Licences for every layer that will ship are VERIFIED.
5. Field or authoritative cross-checks are made for the vertical-slice landmarks.

## 6. Conclusion

The research is honest about what it has and what it lacks. Its VERIFIED statuses are narrow: a queried OSM record with a matching name and type. None of it has been field-checked, and none of the areas is VERIFIED. The map is not complete, should not be described as complete, and is not ready for production use.

## 7. Revision after FAILED QA (2026-12-06)

This section records the revision made in response to `11_QUALITY_ASSURANCE/GEOGRAPHIC_VALIDATION_REPORT.md` and `11_QUALITY_ASSURANCE/FINAL_GDD_APPROVAL.md` (GV-06). The full change list is in `REVISION_LOG.md`. This revision is still a self-check. It is not Gate 5, and it does not clear QA's conditional pass. QA must re-verify.

**Status changes made**

- LM-005 Chittagong Commonwealth War Cemetery: VERIFIED to PARTIALLY VERIFIED (GV-06). One Nominatim hit, the saved query ranked Mainamati first, and the name has not been checked against the CWGC record.
- LM-007 Agrabad: VERIFIED to PARTIALLY VERIFIED (QA Finding 1). Point only; extent MISSING.
- LM-019 Lalkhan Bazar: VERIFIED to PARTIALLY VERIFIED (QA Finding 1). Point only; extent not recorded.
- STREET_COVERAGE_AUDIT.csv row 1 (Chattogram City Corporation), landmark_coverage: PARTIALLY VERIFIED to UNVERIFIED (QA Finding 2). Its source column reads "None obtained".

**Counts after revision (computed from the CSV files by script)**

| Table | VERIFIED | PARTIALLY VERIFIED | UNVERIFIED | MISSING | Rows |
|---|---|---|---|---|---|
| LANDMARK_REGISTER.csv | 9 | 6 | 6 | 0 | 21 |
| STREET_COVERAGE_AUDIT.csv (verification_status) | 0 | 6 | 4 | 2 | 12 |

Road geometry is MISSING in all 12 audit rows. No cell in the audit reads VERIFIED.

**Manifest check (evidence/query_manifest.csv against the register)**

- Forward check: 15 of 15 coordinate rows. Each row's file is in the manifest, the register `source_url` equals the manifest `exact_url`, and the saved JSON contains the same lat and lon strings.
- Reverse check: all 30 manifest entries exist on disk, and every query JSON on disk is in the manifest. LM-021 has no file pointer, as intended.
- Provenance note: 12 manifest rows carry the status "trailer read by repair pass (batch 1)". The manifest does not record how that label was produced. It is kept as written and was not altered. One row (`query_crb_chattogram_FAILED_http629.html`) is an HTTP 629 error page and is not data.
- No evidence file, manifest or `source_check_log.csv` was changed.

**Still open**

- Every remaining VERIFIED row (9) is a single-hit point record without a second-source check. See GEOGRAPHIC_GAPS.md G-19.
- Road geometry, connectivity, the municipal boundary, area extents, Bangla names, CDA data, field validation and licences for non-OSM sources remain MISSING or UNVERIFIED, as listed in GEOGRAPHIC_GAPS.md.
- Publication of the OSM-derived files depends on owner decision D-007 (Open).

**Not claimed:** the map is not complete. No area is VERIFIED. Gate 3 is not passed by this revision.

