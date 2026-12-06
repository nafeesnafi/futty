# Geographic Gaps: LAST SIGNAL: CHATTOGRAM

**Owner:** Geographic Research (08_CHATTOGRAM_GEOGRAPHY)
**Date:** 2026-12-06
**Purpose:** A complete list of what is missing, uncertain or outdated in the geography work, what research is needed, and the concrete steps to close each gap. Each gap has a status, a blocker, and an owner for the next action.

Gap status uses the five canon statuses: VERIFIED, PARTIALLY VERIFIED, UNVERIFIED, MISSING, OUTDATED. Where a gap is closed by an external action (for example, an Owner supplying a file), this document cannot close it by itself.

## 1. Summary of the position today

- **Landmarks (LANDMARK_REGISTER.csv, 21 rows):** 9 VERIFIED, 6 PARTIALLY VERIFIED, 6 UNVERIFIED, 0 MISSING. VERIFIED here means a queried coordinate with a matching name and type, from a single Nominatim hit. Rows LM-005, LM-007 and LM-019 were downgraded to PARTIALLY VERIFIED on the 2026-12-06 revision (see REVISION_LOG.md). UNVERIFIED includes the fictional-clinic placeholder and the Nazrul Square alias, which has no coordinate.
- **Areas (STREET_COVERAGE_AUDIT.csv, 12 rows):** 0 VERIFIED, 6 PARTIALLY VERIFIED, 4 UNVERIFIED, 2 MISSING. Road geometry is MISSING in all 12 rows.
- **Road geometry:** MISSING everywhere. No road network has been obtained.
- **Boundary:** UNVERIFIED. The official site was not validated over TLS, and no dataset was downloaded.
- **Licences:** ODbL is verified for OSM data. Government, CDA, Commons and Wikipedia terms are UNVERIFIED.
- **Bangla names:** none verified, so none are in use.

The map is therefore a set of verified points and a list of places, not a map. It must not be described as complete.

## 2. Gap register

### G-01: Road network is MISSING (critical)
- **What is missing:** any road geometry or road graph for Chattogram. Connectivity between the named areas cannot be checked.
- **Why:** Overpass (`overpass-api.de`) returned no response, with a TLS connection reset (curl exit 35). Geofabrik's download host (`download.geofabrik.de`) returned the same reset after a proxy CONNECT was accepted. A bare re-probe printed an `[agent-proxy]` line: `ws_closed_mid_exchange` (the tunnel to the egress proxy closed before the exchange completed). The README classes this as a tunnel failure, not a policy denial (no 403 or 407). Whether the egress side or the origin caused it cannot be seen from the sandbox.
- **Steps to close:**
  1. Re-test both hosts at a later time. Record the HTTP status or the curl exit code each time.
  2. Ask the sandbox operator whether egress to `download.geofabrik.de` and `overpass-api.de` is permitted for this session. Do not work around the proxy and do not use `-k`.
  3. When reachable, download the Bangladesh extract, verify its `.md5`, and clip it to the provisional extent with `osmium extract` or equivalent.
  4. Validate connectivity in the pipeline (`GIS_IMPORT_PIPELINE.md` section 6).
  5. As a fallback, ask the Owner to supply an extract file, with its source and date.
- **Blocks:** the Patenga vertical slice (`GEOGRAPHIC_FIDELITY_SPEC.md` section 6.2).
- **Owner of next action:** sandbox operator, then Geographic Research.

### G-02: Municipal boundary is UNVERIFIED (critical)
- **What is missing:** the official boundary geometry of Chattogram City Corporation, and the current ward list.
- **Why:** `ccc.gov.bd` returned a 301 on plain HTTP, then failed HTTPS certificate verification (curl exit 60, unable to get local issuer). The legacy `chittagong.gov.bd` returned HTTP 503. Sources disagree on the ward count (41 wards in one source, wards up to 21 in another, 55 councillors in a third).
- **Steps to close:**
  1. Ask the sandbox operator to resolve an open discrepancy: `openssl s_client -CAfile /root/.ccr/ca-bundle.crt` verifies `ccc.gov.bd` (return code 0), but curl fails the same host (exit 60). Also ask the Owner to supply the boundary file and a copy of the official ward notice, if the trust path is not fixed.
  2. If a file is supplied, record its origin, date, licence and hash in a manifest entry.
  3. Confirm with the CEO whether the game world is the corporation area or the wider metropolitan area (`GEOGRAPHIC_FIDELITY_SPEC.md` section 4.1).
  4. Do not use the Commons ward SVG as geometry, and do not trace the Owner's Google Maps screenshot.
- **Blocks:** any coverage claim for a district, ward or boundary.

### G-03: CDA planning data is MISSING (high)
- **What is missing:** planning zones, land use and any planning road classes from the Chattogram Development Authority.
- **Why:** `cda.gov.bd` answered 308 on HTTP and then failed TLS verification (curl exit 60). `planning.cda.gov.bd` returned no response (curl exit 56).
- **Steps to close:** as for G-02. `planning.cda.gov.bd` is a guessed hostname and must not be cited. Three searches found no official CDA Detailed Area Plan PDF; the Scribd and Google Books summaries are of unclear provenance. Ask the Owner for the CDA plan file. Confirm whether CDA publishes planning data under an open licence, and read that licence before any use.
- **Blocks:** verification of the Patenga zone's planning status.

### G-04: Road classes and street naming for named areas are PARTIALLY VERIFIED (high)
- **What is missing:** a confirmed street inventory for each area. Current names come only from address fields of a few POIs in saved Nominatim records (for example, Commerce Collage Road (spelling as in OSM), Ice Factory Road, Dhaka Trunk Road, Halishahar Road, CRB Avenue, Sea Beach Road). No street name for the DC Hill site is confirmed from a Nominatim record.
- **Steps to close:** once G-01 is closed, extract all named highways for each area, compare with the address samples, and record any name that differs.
- **Owner of next action:** Geographic Research.

### G-05: Area extents for Kotwali, Pahartali and Halishahar are UNVERIFIED (high)
- **What is missing:** the extent of each area. Nominatim returned police stations, a livestock office, a housing-estate polygon and memorials, but no area-type record for these three names.
- **Steps to close:**
  1. Query Nominatim again for each area name with `polygon_geojson=1` and a restriction to administrative or neighbourhood types, within the one-request-per-second limit.
  2. If an OSM boundary relation exists, record its relation ID and admin level, and compare with the CCC boundary when obtained.
  3. If no relation exists, leave the extent MISSING. Do not draw one by hand from the screenshot or from memory.
- **Note:** the polygon query was not run in this session. It is a planned next step, not a result.

### G-06: Nazrul Square alias is UNVERIFIED (medium)
- **What is missing:** confirmation that "Nazrul Square" is the official or common name of DC Hill.
- **Why:** Nominatim has no record for "Nazrul Square". Secondary web sources (Wikipedia's DC Hill article and a travel guide) say the 2005 renaming was official. Another guide says no authoritative source was found.
- **Steps to close:** find an official Chattogram City Corporation notice or a Bangladesh government record of the renaming. Until then, the register keeps the row with no coordinate and points to DC Hill's coordinate.

### G-07: CRB full name is PARTIALLY VERIFIED (medium)
- **What is missing:** the confirmed full name of "CRB". The coordinate comes from an OSM record (LM-017, PARTIALLY VERIFIED because the name is not confirmed).
- **Why:** secondary sources use "Central Railway Building" most often and "Chittagong Railway Building" in one news source. No official source was reached. The building is a government office and is ambient background only.
- **Steps to close:** check the Bangladesh Railway East Zone public information, if reachable. Record the official name and its source URL.

### G-08: Bangla names are MISSING (medium)
- **What is missing:** verified Bangla names for every landmark.
- **Why:** no Bangla name was verified in any saved record. The register's `name_bangla_if_verified` column is empty for all rows, as the rule requires.
- **Steps to close:** inspect the `name:bn` tags in the OSM records for each landmark (Nominatim sometimes includes them in display names), and check official signage or government publications. Use only names with a source URL. Do not write Bangla names from memory.

### G-09: Karnaphuli River is a PARTIALLY VERIFIED point, and its geometry is MISSING (medium)
- **What is missing:** the river centreline, banks, islands, bridges and the Patenga shore.
- **Steps to close:** after G-01, extract the waterway and coastline features with `waterway=river` and `natural=coastline`, and record the bridges with `man_made=bridge`. Do not record any bridge as a target or a crossing point for gameplay.

### G-10: Patenga shoreline and beach extent are MISSING (high, blocks the slice)
- **What is missing:** the Patenga Sea Beach extent and the coast line. The only record is a single point (node 5152958986).
- **Steps to close:** after G-01, extract the coastline and beach polygon near Patenga; cross-check the beach polygon against any official or field source.

### G-11: No distance tolerance or field validation (high)
- **What is missing:** an agreed tolerance for relative distances between landmarks, and any field validation of positions.
- **Steps to close:** the Creative Director, with Geographic Research, sets a tolerance per scale. Field validation of the slice's landmarks is scheduled once the slice is approved. Neither is scheduled today.

### G-12: Currency of OSM data is only partly known (medium)
- **What is missing:** a last-edited date for each feature. The only date is the Nominatim replication time, 2026-12-06T08:55:48Z, which is the instance's update time and not the date of each feature.
- **Steps to close:** for each VERIFIED feature, record its OSM object version and last-edit timestamp using the OSM API or the Overpass API when reachable. Mark any feature not edited for a long period as OUTDATED only if a newer source contradicts it.

### G-13: Licence terms for non-OSM sources are UNVERIFIED (high before any shipping)
- **What is missing:** the terms for government datasets, CDA data, Wikimedia Commons, and Wikipedia text. Also unread: the OCHA COD and geoBoundaries terms on HDX (both returned empty responses), the `gis.gov.bd` catalogue terms, and SimpleMaps (CC BY 4.0 per a search snippet). Geofabrik's and Overpass's own service terms were not read.
- **Steps to close:** read each licence and record its name, URI and obligations in `MAP_LICENSE_AND_ATTRIBUTION.md`. Do not use any source whose licence is unknown.

### G-14: The decision register is missing DEC-003 to DEC-006 (high)
- **What is missing:** entries for the owner decisions that the canon and technical documents reference (title, host project, shared surnames, vertical-slice area). The studio register uses the IDs D-001 to D-007 and contains no DEC- entries at all.
- **Why it matters here:** DEC-006 (vertical-slice area) is the basis of the Patenga recommendation. Without a recorded decision, the recommendation has no status.
- **Steps to close:** the CEO records the open decisions in `GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md`. This research team has not edited the register, because it is outside its folder.

### G-15: Public-release status of the extracted OSM data is undecided (high)
- **What is missing:** a decision on whether `GAME_STUDIO/` and the project folders are published with the website (D-007).
- **Why it matters:** if published, the extracted OSM data in this folder is Public Use under ODbL (`MAP_LICENSE_AND_ATTRIBUTION.md` section 4).
- **Steps to close:** the Owner decides on D-007 before any push that would serve these files. **Finding:** these files are already committed and pushed. Commits `dff6d47`, `9ea0a9f`, `7c4f8cc` and `06540c0` (dated 2026-12-06, 09:19 to 09:24 UTC) from other sessions included geography files, including the landmark register, and the local branch matches `origin/claude/cool-babbage-uquukk` (head `3521f47`). Any OSM-derived content is therefore on the remote branch now. Decide whether to keep, rewrite or accept it before the next push. This research team did not rewrite history.

### G-16: Tools are not installed or tested (medium)
- **What is missing:** a tested install of QGIS, GDAL/OGR and `osmium-tool`.
- **Steps to close:** install and record versions in a sandbox that allows it, and run the validation steps on a small sample first.

### G-17: Landmark coverage is incomplete (medium)
- **What is missing:** many public landmarks that a player would reasonably expect in the city, including Batali Hill, Lalkhan Bazar's wider markets, the Chattogram Commonwealth War Cemetery's official name check, and the city's main public spaces.
- **Steps to close:** query each candidate in Nominatim with its exact name, record the result as for the other rows, and apply the same status rules. Do not add a landmark that has only a secondary source.
- **Related:** the LM-005 cemetery name is still unchecked against the CWGC record. See G-19.
- **Excluded by policy:** port, naval, police-operations, and other security-relevant facilities are not to be added as landmarks, except as ambient background with the required note.

### G-18: The fictional clinic is not defined (medium)
- **What is missing:** a fictional clinic or hospital name and location, if the story needs one.
- **Steps to close:** the Narrative Director defines a fictional facility, and it is added to the register with `FICTIONAL` status. No real hospital or clinic may be used for fictional events. Only the placeholder row exists today.

### G-19: Single-source VERIFIED rows need a second-source check (high)
- **What is missing:** nine landmark rows are VERIFIED, each on one saved Nominatim hit. Canon section 6 and the Final GDD Approval (GV-06, `11_QUALITY_ASSURANCE/FINAL_GDD_APPROVAL.md`) require the VERIFIED rows to be re-checked. LM-005 has already been downgraded for this reason.
- **Rows:** LM-001, LM-002, LM-004, LM-006, LM-008, LM-011, LM-012, LM-016, LM-018. LM-002 and LM-006 are point-level only.
- **Why not closed:** no second source was retrieved in this revision. The revision used only the saved evidence and did not run new queries.
- **Steps to close:** for each row, obtain a second, independent record (for example the CWGC record for LM-005, or an official or government record for the police and railway facilities). Where none is found, downgrade the row to PARTIALLY VERIFIED and record the reason in the register note.
- **Owner of next action:** Geographic Research.

## 3. Items that could be mistaken for progress

- **Coordinates from OSM are not field-checked.** VERIFIED means a queried record matched, not that the position was checked on the ground.
- **The Nominatim status response is not a dataset date.** It is the instance update time only.
- **The owner's Google Maps screenshot is not evidence.** It was used for orientation only.
- **The Commons ward map is not geometry.**

## 4. Priority order

1. G-01 (road network) and G-02 (boundary). Without these, nothing can be built.
2. G-10 (Patenga shoreline) and G-14 (DEC-006 recorded). Without these, the slice cannot start.
3. G-03 (CDA data), G-05 (area extents), G-13 (licences).
4. G-04, G-06, G-07, G-08, G-09, G-11, G-12, G-15, G-16, G-17, G-18, G-19.

The first two are external blockers. This folder cannot close them on its own.
