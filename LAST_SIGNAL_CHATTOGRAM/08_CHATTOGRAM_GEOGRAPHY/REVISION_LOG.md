# Revision Log: 08_CHATTOGRAM_GEOGRAPHY

**Trigger:** FAILED QA. `11_QUALITY_ASSURANCE/GEOGRAPHIC_VALIDATION_REPORT.md` (Gate 3 conditional pass, Finding 1 and 2) and `11_QUALITY_ASSURANCE/FINAL_GDD_APPROVAL.md` (GV-06: LM-005 over-stated as VERIFIED).
**Date:** 2026-12-06
**Scope:** files in `08_CHATTOGRAM_GEOGRAPHY/` except `evidence/`. No `evidence/` file was altered.
**Status of this revision:** a self-check by the producing department. It is not Gate 5 and does not clear QA's conditional pass. QA must re-verify.

## 1. Changes

| # | Finding or source | File | Line or row | Before | After | Reason |
|---|---|---|---|---|---|---|
| 1 | GV-06 | LANDMARK_REGISTER.csv | LM-005 status (row 6) | VERIFIED | PARTIALLY VERIFIED | One Nominatim hit. The saved query ranked Mainamati War Cemetery (Cumilla) first, and the Chittagong record is third. The name is not checked against the CWGC record. Note updated with the upgrade condition. |
| 2 | QA Finding 1 | LANDMARK_REGISTER.csv | LM-007 Agrabad (row 8) | VERIFIED | PARTIALLY VERIFIED | Point only. Extent MISSING. Matches the audit row. Note updated. |
| 3 | QA Finding 1 | LANDMARK_REGISTER.csv | LM-019 Lalkhan Bazar (row 20) | VERIFIED | PARTIALLY VERIFIED | Representative point. Extent not recorded. Matches the audit row. Note updated. |
| 4 | QA Check 1 (not a failure, cross-reference requested) | LANDMARK_REGISTER.csv | LM-002 DC Hill (row 3) | VERIFIED | VERIFIED (unchanged) | Note appended: point-level VERIFIED only; the audit area row is PARTIALLY VERIFIED. |
| 5 | QA Check 1 (cross-reference requested) | LANDMARK_REGISTER.csv | LM-006 Patenga Sea Beach (row 7) | VERIFIED | VERIFIED (unchanged) | Note appended: point-level VERIFIED only; the audit area row is PARTIALLY VERIFIED. |
| 6 | QA Finding 2 | STREET_COVERAGE_AUDIT.csv | Row 1, Chattogram City Corporation, `landmark_coverage` | PARTIALLY VERIFIED (source "None obtained") | UNVERIFIED | A partial label with no source weakens the honest-status rule. |
| 7 | Consistency sweep | GEOGRAPHIC_FIDELITY_SPEC.md | Coverage table, Agrabad row | "Place node (VERIFIED)" | "Place node, point only (PARTIALLY VERIFIED, LM-007)" | Contradicted the register after change 2. |
| 8 | Consistency sweep | GEOGRAPHIC_FIDELITY_SPEC.md | Coverage table, Lalkhan Bazar / CRB / War Cemetery row | "cemetery (VERIFIED)" and suburb not labelled | Each feature labelled with its register ID and status | Contradicted the register after changes 1 and 3. |
| 9 | Count correction | GEOGRAPHIC_GAPS.md | Section 1, Landmarks and Areas | 12 / 3 / 6 landmarks | 9 VERIFIED, 6 PARTIALLY VERIFIED, 6 UNVERIFIED, 0 MISSING (register); 0 / 6 / 4 / 2 (audit) | Recomputed from the CSV files. |
| 10 | Consistency sweep | GEOGRAPHIC_GAPS.md | G-07 | "The coordinate is VERIFIED from OSM" | Coordinate comes from an OSM record (LM-017, PARTIALLY VERIFIED) | Matches the register. |
| 11 | Second-source requirement (GV-06, canon s.6) | GEOGRAPHIC_GAPS.md | New G-19; G-17 related note; priority list | No entry | G-19 added (nine VERIFIED rows need a second source) | Makes the remaining single-source VERIFIED rows explicit. No existing gap ID was renumbered. |
| 12 | Report update | MAP_QA_REPORT.md | Check 4 | 12 / 3 / 6 | Original count kept and corrected count 9 / 6 / 6 / 0 added | Counts changed. |
| 13 | Report update | MAP_QA_REPORT.md | New section 7 | No entry | Revision record, manifest result, counts, open items | Records this revision. |
| 14 | Licence check | MAP_LICENSE_AND_ATTRIBUTION.md | Section 1, new bullet "Publication dependency (D-007)" | Not stated as a dependency in section 1 | Stated: D-007 is "Open — Owner decision" (GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md line 13). Publication would trigger ODbL Public Use obligations. D-007 is not treated as decided. | Owner's requirement. |

## 2. Counts after revision

Computed by script from the CSV files, not by hand.

| Table | VERIFIED | PARTIALLY VERIFIED | UNVERIFIED | MISSING | Rows |
|---|---|---|---|---|---|
| LANDMARK_REGISTER.csv | 9 | 6 | 6 | 0 | 21 |
| STREET_COVERAGE_AUDIT.csv (verification_status) | 0 | 6 | 4 | 2 | 12 |

Combined (33 rows): 9 VERIFIED, 12 PARTIALLY VERIFIED, 10 UNVERIFIED, 2 MISSING. The map is not complete.

Road geometry is MISSING in all 12 audit rows. No audit cell reads VERIFIED.

## 3. Manifest check (evidence/query_manifest.csv against the register)

- **Forward:** 15 of 15 coordinate rows matched. The file is in the manifest, the register `source_url` equals `exact_url`, and the saved JSON contains the same lat and lon strings.
- **No-coordinate rows:** LM-003, LM-009, LM-010, LM-013 and LM-020 point to manifest files whose URLs match. LM-021 has no query, as intended.
- **Reverse:** all 30 manifest entries exist on disk. Every JSON or HTML file in `evidence/` (except `nominatim_status.json`, a status file) is in the manifest.
- **Discrepancies:** none in the register-to-manifest links.
- **Provenance note, logged not fixed:** 12 manifest rows say "trailer read by repair pass (batch 1)" in `status_source`. The manifest does not record how that label was produced. One row is an HTTP 629 error page, `query_crb_chattogram_FAILED_http629.html`, which is not data.
- **Not changed:** `evidence/query_manifest.csv`, `evidence/source_check_log.csv` and all raw JSON.

## 4. Deliberately left unchanged

- **LM-002 and LM-006** stay VERIFIED. QA did not count them as failing. They are point-level, and the note now says so.
- **LM-003, LM-009, LM-010, LM-013, LM-020, LM-021** stay UNVERIFIED. Their status is already correct.
- **No new queries.** A second source for the VERIFIED rows needs new evidence, and new evidence in `evidence/` is outside this revision. It is tracked in G-19.
- **No commit or push.** D-007 is open and no commit was requested. Three files in this folder were already uncommitted before this revision (MAP_QA_REPORT section 4).
- **No Gate 3 pass claimed.** QA's conditional pass remains with QA.

## 5. Routed to other owners (not edited here)

| Item | Where | Owner |
|---|---|---|
| Re-verification of the revised register and audit, and the Gate 3 decision | `11_QUALITY_ASSURANCE/` | QA Director (dir-09) |
| GV-06 and P-19 status in the approval file | `11_QUALITY_ASSURANCE/FINAL_GDD_APPROVAL.md` | QA / EX-01 |
| River Lane capitalisation (QA Finding 3) | `03_SCREENPLAY/DIALOGUE_LIBRARY.md:45` | Narrative |
| "port road" route name, ASSUMPTION tag (QA Check 3) | `03_SCREENPLAY/CHAPTER_01_THE_STATIC.md` | Narrative |
| "Geography: partly verified" status line | `PROJECT_STATUS.md:14` says LM-007 and LM-019 are VERIFIED. Now stale. | EX-01 / COO |
| Decision entries DEC-003 to DEC-006 and D-007 | `GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md` | CEO / Owner |
| Task board entry for geography | `PROJECT_MANAGEMENT/TASK_BOARD.md` | COO |
| Git: the geography files are already on the remote branch | Repository | Owner (D-007) |

## 6. Open after this revision

- Second-source checks for the nine VERIFIED landmark rows (G-19).
- Road geometry and connectivity (G-01). Municipal boundary (G-02). CDA data (G-03). Area extents (G-05). Bangla names (G-08). Field validation (G-11). Licences for non-OSM sources (G-13).
- The CWGC name check for LM-005.
- The Owner's decision on D-007.
