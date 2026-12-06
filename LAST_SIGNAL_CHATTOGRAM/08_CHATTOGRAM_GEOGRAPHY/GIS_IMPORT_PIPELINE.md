# GIS Import Pipeline: LAST SIGNAL: CHATTOGRAM

**Owner:** Geographic Research (08_CHATTOGRAM_GEOGRAPHY)
**Status:** Recommended workflow. **No import has been run.** Nothing in this document has been executed against any data. Tool availability in the research sandbox was not tested.
**Depends on:** `MAP_DATA_SOURCES.md` (reachability), `MAP_LICENSE_AND_ATTRIBUTION.md` (licences), `GEOGRAPHIC_FIDELITY_SPEC.md` (what fidelity means).

## 1. Principles

1. **Source is immutable.** Every downloaded file is stored once, read-only, with its hash. Nothing edits the raw file. Downloaded files are untrusted data: each goes in its own empty directory, and tools are run against the file path, not from inside the directory.
2. **Every step is reproducible from a script.** Manual edits in QGIS are allowed only for review and are never the only record. A GUI edit that is not captured in a script or a recorded parameter set does not count.
3. **Provenance travels with the data.** Each imported layer has a manifest entry (section 5).
4. **Source geography is never overwritten.** Gameplay adjustments go into a separate, labelled design layer, as the canon requires (CANON_BRIEF section 6).
5. **No unlicensed or unverified layer enters a shipped build.** A layer whose licence is UNVERIFIED stays in staging.

## 2. Recommended stack

| Layer of the pipeline | Tool | Why | Status in this sandbox |
|---|---|---|---|
| Review and visual checks | QGIS (desktop) | Free, open source, inspects CRS, attribute tables, validity | Homepage reachable (HTTP 200). Not installed or tested |
| Read, convert, clip, validate | GDAL/OGR (`ogrinfo`, `ogr2ogr`, `gdalinfo`) | Standard command-line tools for vector and raster formats; scriptable; handles GeoPackage and GeoJSON | Homepage returned HTTP 302 (not followed). Not installed or tested |
| Clip large OSM extracts | `osmium-tool` (`osmium extract`), if used | Clips `.osm.pbf` to a polygon efficiently | Not tested |
| Storage for working data | GeoPackage (`.gpkg`) | Single file, SQLite-based, multiple layers, carries CRS and metadata, widely supported | Not tested |
| Interchange and small layers | GeoJSON (RFC 7946) | Human-readable, Git-friendly for small files | Not tested |
| Multi-user database | PostGIS | Only if several people query the data at once or topology checks need a server. Not needed now | Not used |

**Formats to avoid:** Shapefile (limits of 10-character field names, multiple sidecar files, no Unicode metadata). Use GeoPackage instead.

## 3. Pipeline steps

### Step 1: Acquire
- Record the URL, the retrieval date, the HTTP status, the server's `Last-Modified` header where present, and the file's MD5 or SHA-256 hash.
- For Geofabrik, download the `.md5` file as well and verify the extract against it before use.
- Do not use a homepage as evidence for a dataset. The dataset URL must be the one downloaded.
- Current state: Geofabrik and Overpass are unreachable; the Chattogram City Corporation and CDA sources are not validated. Nothing can be acquired today.

### Step 2: Stage raw
- Store the raw file in a staging folder with a name that includes the source and date, for example `raw/osm_bangladesh_<date>.osm.pbf`.
- Mark the file read-only.
- Put the hash in the manifest.

### Step 3: Inspect
- `gdalinfo` or `ogrinfo -so` for each layer: geometry type, feature count, declared CRS, and extent.
- Check that the declared CRS matches the source's documentation. A missing or wrong CRS is a blocking defect.
- For OSM PBF, inspect with `osmium fileinfo` for the replication timestamp.

### Step 4: Clip and filter
- Clip to the **chosen boundary**. The boundary is UNVERIFIED (see the spec). Until an official boundary is obtained, the clip must be labelled as "provisional extent" and must not be used for any coverage claim.
- Filter by tag and category. Keep only the features the game needs. Do not carry in attack-relevant or sensitive-site detail that is not needed for ambient background.

### Step 5: Reproject
- Store the working data in WGS 84 (EPSG:4326) for interchange.
- Measure and build in a projected CRS (section 4).
- Reprojection must be recorded with the tool name, version and the transformation used. For any datum shift, the parameters must come from the EPSG registry at run time and be written to the manifest.

### Step 6: Validate (section 6)

### Step 7: Export
- Export to GeoPackage for the working set.
- Export the game-facing design layer separately, with a new file name, and never over the source layer.

### Step 8: Record
- Write the manifest entry, the validation report, and the reviewer's note. Keep them with the output.

## 4. Coordinate reference systems

### 4.1 Storage: WGS 84 (EPSG:4326)
- Use **WGS 84 geographic coordinates (EPSG:4326)** for all storage and interchange. OSM, Nominatim and GeoJSON all use WGS 84.
- **Axis order trap:** EPSG:4326 is defined in the authority order latitude, longitude. GeoJSON (RFC 7946) and most programming libraries use longitude, latitude. The landmark register uses separate `coordinates_lat` and `coordinates_lon` columns, which is unambiguous. Tools that accept "x,y" will silently swap the values if the axis order is wrong. Every import script must state the order explicitly, and the validation step (section 6) must catch a swap.

### 4.2 Projected CRS for measurement: needs confirmation
The projected CRS is used for distances, buffers, and area checks. Two candidates were checked on the EPSG registry (`epsg.io`, retrieved 2026-12-06):

| Candidate | EPSG code | Details from the registry | Notes |
|---|---|---|---|
| WGS 84 / TM 90 NE (Bangladesh, national) | **EPSG:9680** | Datum WGS 84 ensemble. Area of use Bangladesh onshore and offshore. Transverse Mercator, central meridian 90°E, scale factor 0.9996, false easting 500000 m, false northing 0. Remarks: replaced Gulshan 303 / TM 90 NE (EPSG:3106) in Survey of Bangladesh use from 2010 | **Preferred candidate.** It is the national system and needs no datum shift from WGS 84 |
| WGS 84 / UTM zone 46N | EPSG:32646 | Datum WGS 84 ensemble. Area of use 90°E to 96°E, northern hemisphere. Central meridian 93°E, scale 0.9996, false easting 500000 m | **Fallback.** Good for global tools and interoperability. Chattogram lies about 1.2° west of the central meridian. Scale rises away from the central meridian, so the local scale at Chattogram is slightly above 0.9996 (own calculation, about 0.99979, not stated in the registry) |
| Gulshan 303 / TM 90 NE (Bangladesh, legacy) | EPSG:3106 | Datum Gulshan 303, ellipsoid Everest 1830 (1937 Adjustment). Used by Survey of Bangladesh from 1995 to 2009 | **Do not use for new work.** Legacy. A datum shift to WGS 84 would be needed, and the transformation parameters were not read in this session |

**Why the choice needs confirmation:** the registry describes EPSG:9680 as the national system, but the city corporation, CDA and any survey data the project may later receive might use another system. The Owner or the data provider must confirm which CRS the source data is published in. Until then, the working CRS is **provisionally EPSG:9680, marked NEEDS CONFIRMATION**.

**Distortion check (for planning only):** scale distortion at Chattogram is on the order of a few hundred parts per million for either candidate. For a game this is negligible, but the figure should be confirmed by the validation step measuring a known distance before any measurement is used as evidence.

## 5. Provenance manifest

Every import creates one record in a manifest file (for example `manifest.json` or a row in `provenance.csv`). Required fields:

- `dataset_id`: stable ID.
- `source_name`, `source_url` (the dataset URL, not the homepage).
- `retrieved_date` (ISO 8601) and `retrieved_by` (a role or team, not a personal name).
- `http_status` and `response_headers` (`Last-Modified`, `ETag` where present).
- `file_name`, `file_bytes`, `file_sha256`.
- `licence` (the verified licence name and URI, or `UNVERIFIED`), `attribution_text`.
- `declared_crs`, `working_crs`, `transform_used` (with the EPSG transformation code, if any).
- `tool_name`, `tool_version`, `command_line` (exact command).
- `clip_extent` and its status (`PROVISIONAL` until the boundary is verified).
- `validation_report_path`, `validation_result` (PASS, FAIL, PARTIAL).
- `status` (`STAGED`, `REVIEWED`, `APPROVED_FOR_BUILD`, or `REJECTED`). Only a layer with a verified licence, a PASS validation and a reviewer note may move to `APPROVED_FOR_BUILD`.

The OSM-derived rows already in `LANDMARK_REGISTER.csv` are recorded per row with `coordinate_source`, `source_url` and `retrieved_date`. They should be migrated into a manifest once the pipeline is set up.

## 6. Validation steps

Run these in order. A failure at any step stops the import.

1. **File integrity.** Verify the hash against the manifest. Verify the `.md5` from the source where one exists.
2. **CRS declared.** A layer with no CRS, or with a CRS that disagrees with the source documentation, fails.
3. **Axis order.** For each point, check the stored order. The landmark sample must return the Chattogram coordinates, with latitude in the 22 range and longitude in the 91 range. A swapped pair (latitude 91, longitude 22) must be rejected.
4. **Bounding gate.** Every coordinate must fall inside an agreed validation envelope. The current envelope is a sanity check, not a boundary: latitude 22.2 to 22.5 and longitude 91.7 to 92.0. It must be labelled as a sanity check, not as the city boundary.
5. **Geometry validity.** Run `ST_IsValid` equivalent checks (`ogr2ogr` with `-makevalid` in a test copy, or QGIS "Check validity"). Record the count of invalid geometries. Do not silently repair them in the source layer.
6. **Duplicates and topology.** Check for duplicate IDs, duplicate geometries, and, for lines, self-intersections and dangling segments.
7. **Name completeness.** Count features with `name`, `name:en` and `name:bn`. Bangla names are kept only where present in the source. None are invented.
8. **Control points.** Compare the imported coordinates for the landmark register's VERIFIED rows with the stored values. Any difference larger than a few metres is a failure, unless the source changed and the change is recorded.
9. **Distance control.** Measure a known short distance in the projected CRS and compare it with the geodesic distance from WGS 84, to confirm the projection and the tool settings.
10. **Licence check.** The layer's licence must be VERIFIED. Otherwise it stays in staging.
11. **Sensitive-site check.** Confirm that any sensitive public facility is present only as an ambient-background feature with the note "ambient background only; not a gameplay objective", and that no route, distance or access attribute is attached. A check failure stops the import.
12. **Independent review.** A second person in a different department reviews the validation report. The producing department does not approve its own layer (no-self-approval rule).

## 7. Import requirements

- **Read-only raw store.** No tool writes to `raw/`.
- **Scripts in version control.** Scripts live in a separate folder from the data, and are run with the data path as an argument.
- **Interpreter safety.** Python or other interpreters that read downloaded data must run with `-I` (isolated mode). Scripts are kept outside the data folder, so no planted module in a download can be imported.
- **Dry run first.** Each new import is run on a sample (for example, a 1 km square) before the full run.
- **Logs.** Every run writes a log with timestamps and tool versions.
- **Size limits.** The working GeoPackage must be kept under a size agreed with the Engineering Director (dir-08), who owns `09_TECHNICAL_DESIGN/`. Large extracts stay in the raw store and are not committed to the repository.
- **Repository hygiene.** Raw extracts must not be committed. Only manifests, validation reports and small reference layers may be committed, and only after the Owner decides on publication (D-007).

## 8. Current blocking status

| Step | Blocked by | Owner to unblock |
|---|---|---|
| Acquire road network | Geofabrik and Overpass unreachable | Sandbox operator or Owner: confirm egress for the download host, or supply an extract |
| Acquire boundary | City corporation TLS not validated; no dataset located | Owner: supply the official boundary file, or confirm an accepted access route |
| Confirm CRS | Source CRS unknown | Owner or data provider |
| Acquire CDA planning data | CDA host not validated | Owner: supply planning data or a contact route |
| Licence for government data | Not read | Geographic Research, once accessible |

No step above has been carried out. This pipeline is a plan, not a record of work done.
