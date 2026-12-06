# ASSET PIPELINE — LAST SIGNAL: CHATTOGRAM

**Document:** 09_TECHNICAL_DESIGN / ASSET_PIPELINE
**Owner:** Engineering Director (DIR-08), under the CTO (EX-02). Content approval sits with the departments named in section 3.
**Status:** DRAFT, UNDER REVIEW. Not approved. Not COMPLETE.
**Task-board ID:** Not assigned. Related planned tasks: LST-TSK-093 (build pipeline) and LST-TSK-047 (engine choice), in `10_PRODUCTION/TASK_REGISTER.md`.
**Depends on:** `GAME_ENGINE_EVALUATION.md` (engine pending), `TECHNICAL_ARCHITECTURE.md`, `SYSTEM_REQUIREMENTS.md` (REQ-058, REQ-118, REQ-176 to REQ-177, REQ-180 to REQ-185, REQ-187)
**Governing brief:** `LAST_SIGNAL_CHATTOGRAM/CANON_BRIEF.md`

---

## 1. Purpose and scope

This document defines how every asset enters, is recorded in, and leaves the LAST SIGNAL: CHATTOGRAM build. It covers asset categories, naming, file formats, review and approval, the provenance record each asset needs, and the import checks the build runs.

It applies to every asset, whether made in-house, produced by an agent workflow, or taken from a third party. It does not authorise the production of any asset. Constitution section 6 forbids game production until the Owner gives the first assignment.

**Scope limit.** The Engineering Director owns the pipeline, the validators, and the build gate. The Engineering Director does not own content. Content is owned by the departments listed in section 3 and approved by the responsible executive. Engineering does not change another department's asset (constitution section 3, Prohibited list).

## 2. The licence rule

**No third-party asset is used without a licence record.**

This applies to all of the following:

- models, textures, materials, and HDRIs
- audio, music, sound effects, voice recordings, and recorded messages
- fonts, including Bangla fonts
- geographic data, including OpenStreetMap-derived points, roads, buildings, elevation, and boundaries
- code libraries and vendored scripts, including `games/shared/lib/three.min.js` and `games/shared/lib/peerjs.min.js`
- templates, sample scripts, and tutorial material

### 2.1 What a licence record is

A **licence record** is a dated entry in the licence register (section 9) with a unique ID in the form `LIC-nnnn`. It names the licensor, the licence and its version, the permitted uses (internal review, commercial release, derivative), any attribution or share-alike terms, the date the terms were checked, and a terms status. A record is valid only when the terms were checked against the licensor's own text.

### 2.2 Rules

1. An asset from a third party with no licence ID fails import. The build does not run.
2. A licence record that does not list the intended use fails import for that use.
3. A record whose terms have not been checked against the licensor's text has status UNVERIFIED. Assets under an UNVERIFIED record may be used in internal review only. They may not enter a release build.
4. A retired asset is marked RETIRED in the register. Its licence record is kept.
5. Attribution text required by a licence is written to the credits file by the build. A missing attribution fails the build.
6. **In-house assets** carry `licence_id` set to the value `IN-HOUSE`, and they do not need a register entry. The rule in 2.2(1) applies to every other `source.type`. This scope is applied by the validator at step 3 of section 8.

### 2.3 Google-derived content is never accepted

The Google Maps screenshot supplied by the Owner is an orientation reference only (CANON_BRIEF section 11). It must not enter the pipeline as geometry, texture, tile, or imagery, and it must not be traced. Google photorealistic 3D tiles are not licensed for this project and must not be loaded (`MAP_LICENSE_AND_ATTRIBUTION.md` section 2, row "Google Maps", status EXCLUDED). The validator rejects any asset whose provenance names Google Maps, Google Earth, or Google photorealistic tiles as a source (section 8, step 6).

### 2.4 Source status at the date of writing

These statuses come from the geography research folder, which was tested on 2026-12-06.

| Source | Status | Use in this pipeline |
|---|---|---|
| OpenStreetMap data (ODbL 1.0) | VERIFIED text | Permitted with attribution and the share-alike analysis in section 9 |
| Nominatim records | VERIFIED (point records, reachable) | Named points and a few features. Not road networks or boundaries. |
| Nominatim usage policy | VERIFIED text | One request per second and an identifying User-Agent (REQ-187) |
| Geofabrik regional extract | UNVERIFIED. Download host reset the connection; terms not read. | Not usable until reachable and its terms are read |
| Overpass API | UNREACHABLE | Not usable |
| Chattogram City Corporation, CDA, Bangladesh Bureau of Statistics | UNVERIFIED. TLS verification failed; no dataset obtained. | Not usable |
| `data.gov.bd` | Homepage only. No Chattogram geometry dataset identified. | Not usable until a dataset is identified and its licence read |
| Wikimedia Commons ward map | UNVERIFIED. User-made, not an official publication. | Excluded as geometry |
| Wikipedia and Wikidata text | UNVERIFIED licence | Leads only. Not imported as content. |
| Google Maps and Google content | EXCLUDED | Never imported |

Consequence: the only geographic source currently in use is point data from Nominatim. Any road or building layer needs a new source and a new licence record.

## 3. Asset categories

| Code | Category | Examples | Owning department (content) | Engineering role |
|---|---|---|---|---|
| CHR | Characters | Five permanent characters: body models, rigs, skin and clothing materials | Character Director (dir-07), Animation Director (dir-06) | Import, rig validation, level-of-detail check |
| ENV | Environments | Patenga coastal zone blocks, interior scene kit pieces | Art Director (dir-02), Graphics Director (dir-01) | Import, collision check, streaming check |
| PRP | Props | Furniture, signage, communication equipment, notices, non-weapon props | Art Director | Import, collision and scale check |
| KSK | Keepsake images | Images for the six-item Keepsakes shelf | Art Director | Format and naming check |
| UI | Interface images | Icons, phone and HUD textures | Graphics Director | Format and naming check |
| FNT | Fonts | Latin and Bangla fonts for UI and subtitles | Graphics Director | Licence and glyph-coverage check |
| AUD | Audio | Ambience, music, sound effects, interface sounds | Audio Director (dir-05) | Format, loudness, cue-table check |
| VO | Voice | Dialogue voice clips keyed to line IDs | Audio Director with the Dialogue Writer | Format and ID mapping check |
| REC | Recordings | Pre-rendered in-world recordings, including the disputed CH02 recording and Nafees's last voice note | Audio Director, with Narrative for the transcript | Format, transcript match, and playback-control check |
| CIN | Cinematic scripts | Shot lists (JSON) and camera rig definitions | Animation Director with Creative Director | Schema check and reference check. `06_CINEMATICS` is present (5 files, checked 2026-12-06), but its shot-list content has not been checked against this category yet. |
| GEO | Geographic layers | Source layers (points, roads, buildings, waterways), elevation, boundaries, design-layer changes | Geographic research, reviewed by QA | Licence, coverage, sensitive-site, and source-immutability checks |
| DAT | Story data | Dialogue files, decision definitions, resolver rules, character table, flag and variable schema | Narrative Director (dir-04), Creative Director (dir-03) | Schema, ID, and totality checks |

**Note on DAT.** Story data is an asset with its own provenance and validation. The Narrative Director owns its content. `03_SCREENPLAY` is present (9 files, 110 scene blocks, checked 2026-12-06). Its approval status is set by its own documents, not by this file.

## 4. Naming conventions

**General rule.** Lowercase `snake_case` for file names, with a category prefix. IDs inside data use the uppercase dotted form in the architecture document. File names contain only `a-z`, `0-9`, `_`, `-`, and `.`. No spaces, no accents.

| Category | File name pattern | Example |
|---|---|---|
| Character model | `chr_<character>_<part>_v<nnn>.glb` | `chr_montasir_body_v001.glb` |
| Character material | `chr_<character>_mat_<name>_v<nnn>.png` | `chr_taisir_mat_uniform_base_v002.png` |
| Environment block | `env_<area>_<block>_v<nnn>.glb` | `env_patenga_promenade_v001.glb` |
| Prop | `prp_<name>_v<nnn>.glb` | `prp_bench_concrete_v001.glb` |
| Keepsake image | `ksk_<keepsake>_v<nnn>.png` | `ksk_tiffin-carrier_v001.png` |
| UI image | `ui_<name>_v<nnn>.png` | `ui_phone_home_v001.png` |
| Font | `fnt_<family>_<weight>.woff2` | `fnt_bangla-ui_regular.woff2` (family choice is the Graphics Director's) |
| Ambience | `aud_amb_<area>_<time>_v<nnn>.wav` | `aud_amb_patenga_dusk_v001.wav` |
| Music | `aud_mus_<cue>_v<nnn>.wav` | `aud_mus_ending_v001.wav` |
| Sound effect | `aud_sfx_<name>_v<nnn>.wav` | `aud_sfx_radio_squelch_v001.wav` |
| Voice clip | `vo_<speaker>_<chapter>_<scene>_<line>.wav` | `vo_taisir_ch02_s003_l001.wav` |
| Recording | `rec_<id>_v<nnn>.wav` | `rec_ch02_disputed_v001.wav` |
| Shot list | `cin_<scene>.json` | `cin_CH07_END.json` |
| Geographic source layer | `geo_src_<source>_<layer>_<area>_<yyyymmdd>.<ext>` | `geo_src_nominatim_points_patenga_20261206.json` |
| Geographic design layer | `geo_des_<area>_<change>_v<nnn>.json` | `geo_des_patenga_adjust_v001.json` |
| Story data | `dat_<type>_<chapter>.json` | `dat_dialogue_ch02.json` |

**Speaker codes** follow the architecture document: `montasir`, `nafees`, `heba`, `ahanaf`, `taisir`, `npc_<code>`, `unit_net`, `civil_net`, and `unknown`.

**Retired names.** Fictional and retired names are not accepted in any file name. The retired-name list is held by the Narrative Director and checked by the validator (REQ-058).

**Versions.** `_v001` increments with each approved change. Earlier versions move to the archive, not deleted. Data references only the current version.

## 5. File formats

| Category | Source format (kept in the source area) | Runtime format (in the build) | Notes |
|---|---|---|---|
| Characters | Native DCC file (`.blend` or `.fbx`), exported to glTF | glTF 2.0 binary (`.glb`) | An engine-specific import is allowed only after the engine decision. |
| Textures | PNG, 16-bit where needed | Compressed format chosen per engine (ASSUMPTION: KTX2 or WebP for web, engine-native otherwise) | Power-of-two sizes are a warning, not a block. |
| Environments and props | glTF or native DCC | glTF or engine scene format | Collision meshes are separate and named with the suffix `_col`. |
| Audio (ambience, music, effects) | WAV, 48 kHz, 24-bit (ASSUMPTION: the sample rate and depth are proposed, not set by the Audio Director) | OGG Vorbis or Opus (ASSUMPTION, engine-dependent) | Loudness working targets in `AUDIO_BIBLE` section 11.3 (ASSUMPTION; final values set by the audio engineer). |
| Voice and recordings | WAV, 48 kHz, 24-bit, mono | OGG Vorbis or Opus | One clip per line ID or recording ID. Recordings are pre-rendered (`PLAYER_SYSTEMS.md` section 7). |
| Shot lists and story data | JSON, UTF-8 | JSON | Schemas are in the architecture document, section 5. Writers may author in another format only through a converter in this pipeline that writes JSON. |
| Geographic source | GeoJSON or GeoPackage (`.gpkg`) | Processed by the engine's data tool into the runtime form | Storage CRS WGS 84 (EPSG:4326). Metric work in WGS 84 / UTM zone 46N (EPSG:32646), which covers the Chattogram longitude (ESTIMATE: confirm during the first import, `MAP_DATA_SOURCES.md` lists EPSG:32646 as a verified CRS definition). |
| Design layer | JSON | JSON | Each change lists its base source layer ID and a Decision Register reference. |
| Fonts | Original font file with its licence | WOFF2 for web, engine-native otherwise | The Bangla font must cover the Bengali script block and support the required shaping (`ACCESSIBILITY.md` section 2.3). |

## 6. Provenance record

Every asset has one provenance record, stored as a JSON sidecar with the same base name and the suffix `.prov.json`. An asset without a sidecar fails import.

### 6.1 Filled example (in-house asset)

This record illustrates the format. The `CHR.MONTASIR` asset is not an existing asset, and this record is not a record of one.

```json
{
  "schema": "lsc.provenance",
  "version": 1,
  "asset_id": "CHR.MONTASIR.BODY.v001",
  "file": "chr_montasir_body_v001.glb",
  "category": "CHR",
  "author": "Character Director (DIR-07) and the worker named in the task-board entry",
  "created": "2026-12-06",
  "source": {
    "type": "in-house",
    "reference": "Authored in the studio's modelling tool from the Character Bible",
    "licence_id": "IN-HOUSE",
    "licence_name": "Studio work product",
    "licence_terms_checked": "not applicable",
    "terms_status": "VERIFIED",
    "permitted_use": ["internal review", "commercial release", "derivative"],
    "attribution_text": "",
    "share_alike": false
  },
  "derived_from": [],
  "modifications": "Initial model",
  "review": {
    "director": "Character Director (DIR-07)",
    "qa_test_id": "QA-PENDING",
    "executive_approval": "pending",
    "approval_date": null
  },
  "status": "IN_REVIEW",
  "task_board_id": "not assigned"
}
```

`QA-PENDING` and `executive_approval: pending` are deliberate values. The record cannot move to APPROVED until QA and the executive have filled them in. The record is also not in the Task Board, so `not assigned` is accurate.

### 6.2 Field rules

| Field | Allowed values and rules |
|---|---|
| `schema` | Exactly `lsc.provenance`. |
| `version` | Integer, currently `1`. |
| `asset_id` | `<CATEGORY>.<NAME>.<PART>.v<nnn>`, matching the file name. |
| `file` | The file name, following section 4. |
| `category` | One of CHR, ENV, PRP, KSK, UI, FNT, AUD, VO, REC, CIN, GEO, DAT. |
| `author` | A position from the roster, and where relevant the worker named in the task-board entry. A real person from outside the studio is never named. |
| `created` | Date in ISO form `YYYY-MM-DD`. |
| `source.type` | Exactly one of `in-house`, `licensed third-party`, `public data`, or `generated tool`. Any other value fails validation. |
| `source.reference` | A URL, a file path, or a tool name with version. For `public data`, the source's own page. |
| `source.licence_id` | `IN-HOUSE` only when `source.type` is `in-house`. Otherwise an existing register ID `LIC-nnnn`. |
| `source.licence_name` | The licence name and version. |
| `source.licence_terms_checked` | The date the terms were read against the licensor's text, `YYYY-MM-DD`, or `not applicable` for in-house work. |
| `source.terms_status` | `VERIFIED` or `UNVERIFIED`. UNVERIFIED blocks any use beyond internal review (section 2.2, rule 3). |
| `source.permitted_use` | A list drawn from `internal review`, `commercial release`, and `derivative`. |
| `source.attribution_text` | Text the credits file must show, or an empty string. |
| `source.share_alike` | `true` or `false`. `true` triggers the release-terms check in section 8, step 4. This is an owner and legal question for ODbL-derived data (section 9). |
| `derived_from` | A list of asset IDs or source layer IDs. Required for every design-layer change. |
| `review.executive_approval` | `pending` or `approved`. |
| `status` | One of `DRAFT`, `IN_REVIEW`, `APPROVED`, `RETIRED`. |
| `task_board_id` | A task-board ID, or `not assigned` until one is issued. |

The licence register is not consulted for `in-house` assets (section 2.2, rule 6).

## 7. Review and approval steps

Each asset moves through the same steps. No step is skipped, and no step is done by the position that produced the asset (constitution section 3, rule 2).

| Step | Who | Output | Gate |
|---|---|---|---|
| 1. Authoring | Producing department and worker | Asset file and provenance sidecar, status DRAFT | Task-board ID issued |
| 2. Self-check | Producing worker | Checklist: naming, format, provenance complete | Provenance complete |
| 3. Department review | Responsible director (for example, the Art Director for ENV) | Review note, status IN_REVIEW | Department standard met |
| 4. Import validation | Build pipeline (automated, owned by Engineering) | Validation report | Every check in section 8 passes |
| 5. Independent QA test | QA Director (DIR-09) and QA positions | Test record in `11_QUALITY_ASSURANCE/` | Gates 1 to 6 for the asset's category (CB section 8) |
| 6. Executive approval | Responsible executive | Approval record, status APPROVED | Executive approval recorded |
| 7. Build inclusion | Build pipeline | Asset appears in the build manifest | Status APPROVED only |
| 8. Retirement | Responsible director | Status RETIRED, file moved to archive | Record kept |

**Geographic layers (GEO)** add a second review. Geographic research prepares the layer. QA reviews the coverage status, sensitive-site flags, source immutability, and the licence before step 4 is allowed to pass.

**Story data (DAT)** adds a continuity review by the Narrative Editor before step 5, for narrative consistency (CB section 8, gate 2).

**Cinematic scripts (CIN)** add a storyboard sign-off by the Animation Director and the Creative Director before step 4.

**Recordings (REC)** add a transcript check against the audio, because the transcript is the text the player reads (`PLAYER_SYSTEMS.md` section 7).

**Who approves what.** Engineering approves that an asset is technically valid for import. It does not approve content. The owning department and the responsible executive approve content for release. The Engineering Director may submit a technical result to QA but may not mark any asset COMPLETE.

## 8. Import validation steps

The build runs these checks in order. The first failure stops the import for that asset and writes a report. A failed asset is not partly imported.

1. **Presence.** The file and its `.prov.json` sidecar both exist.
2. **Provenance schema.** The sidecar validates against section 6. All required fields are present, and `source.type` is in the allowed list.
3. **Licence record.** For every `source.type` other than `in-house`, `licence_id` exists in the licence register, is active, and is not RETIRED. A third-party asset with no register entry fails here. This step does not apply to `in-house` assets, which carry `licence_id: IN-HOUSE`.
4. **Licence terms status.** `terms_status` is VERIFIED for any use other than internal review. A release build refuses any UNVERIFIED asset. If `share_alike` is true, the release terms are checked against the licence before the build is allowed.
5. **Permitted use.** The intended use of the build (internal review or release) appears in `permitted_use`.
6. **Source screening.** `source.reference` and `derived_from` are scanned for Google Maps, Google Earth, and Google photorealistic tiles. A match fails the import.
7. **File format.** The file's content matches its extension, and the type is checked by content signature. Executable or script content in an asset file fails the import.
8. **Naming.** The name matches section 4, the version is current, and no retired name appears (REQ-058).
9. **Size.** The file is within its category limit. The limits are set by the Graphics Director and the Audio Director and recorded in the Decision Register. Until they are set, the validator records a warning, not a block (ASSUMPTION).
10. **Category checks.**
    - CHR: rig present, bone count within the limit, a single root, no unsupported extensions.
    - ENV and PRP: collision mesh present where required, scale within expected bounds, no duplicate object names.
    - KSK and UI: dimensions and format as set by the Graphics Director.
    - FNT: licence permits embedding, and the font covers the glyphs used by the locale. For Bangla text this means the Bengali block.
    - AUD, VO, and REC: sample rate and bit depth as specified, no clipping above 0 dBFS, and loudness within the working targets in `AUDIO_BIBLE` section 11.3 (ASSUMPTION until the audio engineer sets final values).
    - VO and REC: the ID exists in the dialogue or recording data. For REC, the transcript exists and matches the audio, as checked at step 3 of section 7.
    - CIN: JSON validates against the shot-list schema, and every referenced camera rig and dialogue line exists.
    - DAT: JSON validates, every line ID is unique, every reference resolves, every resolver rule set is total (REQ-039), and no retired name appears.
    - GEO: see step 11.
11. **Geographic checks (GEO only).**
    - Every area has a coverage status from the allowed set (VERIFIED, PARTIALLY VERIFIED, UNVERIFIED, MISSING, OUTDATED). A missing status fails the import.
    - An area is displayed as VERIFIED only if its status is VERIFIED. The validator blocks any output that shows a lower status as VERIFIED (REQ-181).
    - Sensitive-site flags are set for every area that contains a sensitive site. A flagged site must be listed with an ambient-only role. Any objective, route, or target role fails the import (REQ-082, REQ-185).
    - The source layer's hash is recorded at import. A later change to a source layer fails the build unless it is recorded as a new source version. Design-layer changes never alter the source file (REQ-180).
    - Street, neighbourhood, and landmark names in the design layer are compared with the source. A name not in the source fails the import unless the change is recorded in the Decision Register.
    - An extract of OpenStreetMap-derived data carries the ODbL notice required by `MAP_LICENSE_AND_ATTRIBUTION.md` section 3.
    - The research steps (acquire, stage, inspect, clip, reproject, validate, export, record) are defined in `08_CHATTOGRAM_GEOGRAPHY/GIS_IMPORT_PIPELINE.md`. Those steps run first. The checks here apply on top. Where the two documents differ, the stricter rule applies. That file also keeps any layer with an UNVERIFIED licence in staging, which matches rule 3 of section 2.2.
12. **Attribution.** Every licence with an attribution requirement has an entry in the credits file. A missing entry fails the build (REQ-141).
13. **Manifest.** The asset is added to the build manifest with its hash, ID, licence ID, and status. The build fails if the manifest and the file set differ.

## 9. Licence register

The licence register is a single file at `LAST_SIGNAL_CHATTOGRAM/09_TECHNICAL_DESIGN/LICENCE_REGISTER.md`. **Link status (2026-12-06): this file is planned and does not exist yet.** It is created before the first third-party or public-data asset is imported. Until it exists, every third-party asset fails step 3.

Each entry lists: the licence ID, the licensor, the licence name and version, the permitted uses, the attribution text, the share-alike status, the date the terms were checked against the licensor's text, and the terms status.

The entries below are the expected licences. Their status is taken from `MAP_LICENSE_AND_ATTRIBUTION.md` and the repository. They are not yet registered.

| Item | Expected licence | Status and reason |
|---|---|---|
| OpenStreetMap data and Nominatim records | Open Database Licence 1.0 (ODbL) | VERIFIED text (`MAP_LICENSE_AND_ATTRIBUTION.md`). Attribution is required. Share-alike for any derived database is an owner and legal question (`MAP_LICENSE_AND_ATTRIBUTION.md` section 6). |
| Nominatim usage policy | Usage policy, not a licence | VERIFIED text. One request per second and an identifying User-Agent (REQ-187). |
| OSMF licence FAQ | Interpretive guidance only | Not binding. Used for the definitions of Public Use, Produced Work, and Derivative Database. |
| Geofabrik extracts | Geofabrik terms (not read). OSM data is ODbL. | UNVERIFIED. The download host reset the connection, so the file was not obtained. |
| Chattogram City Corporation, CDA, and Bangladesh government data | Unknown | UNVERIFIED. Not obtained. |
| Wikimedia Commons ward map | Commons file licence (not read) | UNVERIFIED. Excluded as geometry. |
| three.js | MIT (`games/shared/lib/three.LICENSE`) | Vendored library. Record needed for the campaign build. |
| PeerJS 1.5.4 | Licence file `games/shared/lib/peerjs.LICENSE` | Vendored library. Record needed only if the campaign uses it (it is not planned to). |
| Engine (once chosen) | Vendor licence | Tiered and royalty terms to be checked before commitment (OD-13). |
| Bangla and Latin fonts | To be identified | Embedding rights to be read. |
| Audio libraries and voice actors | Per contract or licence | Voice, music, and recording rights. |

**Derived-data question.** `MAP_LICENSE_AND_ATTRIBUTION.md` section 4 states that a derived database that is distributed inside the game is subject to ODbL share-alike, and that the status of the game's own databases (levels, asset manifests, gameplay data) as a Collective Database is a legal question. The research folder also notes that `LANDMARK_REGISTER.csv`, `STREET_COVERAGE_AUDIT.csv`, and the saved `evidence/` files contain OSM-derived data. Whether those folders are published with the website is open decision D-007 in the Decision Register. The Owner must decide that before any push that serves them.

## 10. Retention and archive

- Source files, sidecars, and reports are kept. Nothing is deleted.
- A superseded asset moves to the archive with its sidecar and its last validation report.
- The build manifest for each release is kept with its hashes, so that the release can be rebuilt.

## 11. Open items

| # | Item | Owner | Status |
|---|---|---|---|
| 1 | Engine choice, which fixes the runtime formats in section 5 (LST-TSK-047, OD-13) | Owner | OPEN |
| 2 | Creation of the licence register and its first entries | Responsible department, with the COO assigning it (ASSUMPTION) | NOT STARTED |
| 3 | ODbL share-alike position for derived data, and the Collective or Derivative Database question | Owner and legal review | OPEN |
| 4 | Publication of the studio folders that hold OSM-derived data (D-007) | Owner | OPEN |
| 5 | A road, building, or elevation source with a verified licence, because Geofabrik and Overpass are not available | Geographic research | OPEN |
| 6 | Size limits, loudness targets, and sample-rate confirmation | Graphics Director and Audio Director | PENDING |
| 7 | Retired-name list (REQ-058) | Narrative Director | PENDING |
| 8 | `03_SCREENPLAY` and `06_CINEMATICS` (dialogue and cinematic owner documents). Both folders are now present (R-001, 2026-12-06); the earlier NOT PRESENT status is OUTDATED. Owner sign-off of their contents is still open | Narrative Director; Animation Director | OPEN (present; owner sign-off pending) |
| 9 | DEC-003 to DEC-006 are referenced in the brief but not in the Decision Register (VERIFIED) | CEO | NOT PRESENT |

## 12. Status

This pipeline is a proposal. It is not approved and is not COMPLETE. No asset has been imported and no validator has been run. The validator is built only after an assignment is given. Before any step is used, QA reviews it against Gates 1 to 6 (`GAME_STUDIO/MANAGEMENT/QUALITY_GATES.md`).
