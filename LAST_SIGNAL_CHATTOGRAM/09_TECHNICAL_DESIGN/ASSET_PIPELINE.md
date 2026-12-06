# ASSET PIPELINE — LAST SIGNAL: CHATTOGRAM

**Document:** 09_TECHNICAL_DESIGN / ASSET_PIPELINE
**Owner:** Engineering Director (DIR-08), under the CTO (EX-02). Content approval sits with the departments named in section 5.
**Status:** DRAFT, UNDER REVIEW. Not approved. Not COMPLETE.
**Task-board ID:** Not assigned.
**Depends on:** `GAME_ENGINE_EVALUATION.md` (engine pending), `TECHNICAL_ARCHITECTURE.md`, `SYSTEM_REQUIREMENTS.md` (REQ-064, REQ-081 to REQ-082, REQ-089 to REQ-090)
**Governing brief:** `LAST_SIGNAL_CHATTOGRAM/CANON_BRIEF.md`

---

## 1. Purpose and scope

This document defines how every asset enters, is recorded in, and leaves the LAST SIGNAL: CHATTOGRAM build. It covers asset categories, naming, file formats, review and approval, the provenance record each asset needs, and the import validation the build runs.

It applies to every asset, whether authored in-house, produced by an agent workflow, or taken from a third party. It does not authorise the production of any asset. Constitution section 6 forbids game production before the Owner gives the first assignment.

**Scope limit.** The Engineering Director owns the pipeline, the validators, and the build gate. The Engineering Director does not own the content. Content is owned by the departments listed in section 5 and approved by the executive. Engineering does not change another department's asset (constitution section 3, Prohibited list).

## 2. The non-negotiable licence rule

**No third-party asset is used without a licence record.**

This applies to all of the following, without exception:

- models, textures, materials, and HDRIs
- audio, music, sound effects, and voice recordings
- fonts, including Bangla fonts
- geographic data, including OpenStreetMap extracts, elevation, and administrative boundaries
- code libraries and vendored scripts, including the existing `three.min.js`, `peerjs.min.js`, and any engine plug-in
- templates, sample scripts, and tutorial material

A **licence record** is a dated entry in the licence register with a unique ID (format `LIC-nnnn`), the licensor, the licence name, the licence version, the permitted uses (commercial, derivative, redistribution), any attribution or share-alike terms, and the date the terms were checked. A record is valid only if the terms were checked against the licensor's own text on the check date.

**Rules that follow from this:**

1. An asset with no licence ID fails import. The validator rejects it and the build does not run.
2. A licence record that does not list the intended use (for example, commercial release) fails import for that use.
3. A licence record whose terms have not been checked against the licensor's text is marked UNVERIFIED. Assets under an UNVERIFIED record may be used in internal review only. They may not enter a release build.
4. An asset that is removed from the project is marked RETIRED in the register. The licence record is kept, not deleted (constitution section 5: keep history).
5. Attribution text required by a licence is written to the credits file by the build. A missing attribution fails the build.

**Google-derived content is never accepted.** The Google Maps screenshot supplied by the Owner is a visual orientation reference only (CANON_BRIEF section 11). It must not enter the pipeline as geometry, texture, tile, or imagery, and it must not be traced. Google photorealistic 3D tiles are not licensed for this project's use and must not be loaded. The validator rejects any asset whose provenance names Google Maps, Google Earth, or Google photorealistic tiles as a source.

**Commercial and generative sources.** Any asset produced by a generative tool must have a provenance record stating the tool, the version, and the licence terms of that tool for the intended use. These terms are UNVERIFIED until checked against the tool provider's own text. No generated asset is used in a release build until its terms are VERIFIED.

## 3. Asset categories

| Code | Category | Examples | Owning department (content) | Engineering role |
|---|---|---|---|---|
| CHR | Characters | Five permanent characters: body models, rigs, skin and clothing materials | Character Director (dir-07), Animation Director (dir-06) | Import, rig validation, LOD check |
| ENV | Environments | Patenga coastal zone blocks, interior sets, props at the environment level | Art Director (dir-02), Graphics Director (dir-01) | Import, collision check, streaming check |
| PRP | Props | Vehicles, furniture, signage, communication equipment, non-weapon props | Art Director | Import, collision and scale check |
| AUD | Audio | Ambience, music, sound effects, interface sounds | Audio Director (dir-05) | Format, loudness, cue-table check |
| VO | Voice | Dialogue voice clips keyed to line IDs | Audio Director with Dialogue Writer | Format, ID mapping check |
| CIN | Cinematic scripts | Shot lists (JSON), camera rig definitions | Animation Director with Creative Director | Schema check, reference check |
| GEO | Geographic data layers | OSM-derived road, building, and waterway layers; elevation; boundaries; design-layer adjustments | Geographic research (independent of narrative and art), reviewed by QA | Licence, coverage, sensitive-site, and source-immutability checks |
| DAT | Story data | Dialogue files, decision definitions, ending rules, character table, variable schema | Narrative Director (dir-04) | Schema and ID validation |
| FNT | Fonts | Latin and Bangla fonts used in UI and subtitles | Graphics Director | Licence and glyph-coverage check |
| UI | Interface images | Icons, HUD textures | Graphics Director | Format and naming check |

Story data (DAT) is listed here because it is an asset with its own provenance and validation. The Narrative Director owns its content.

## 4. Naming conventions

**General rule:** lowercase `snake_case` for file names, with a category prefix. IDs inside data use the uppercase dotted form given in the architecture document. A file name never contains spaces, accents, or characters outside `a-z`, `0-9`, `_`, and `.`.

| Category | File name pattern | Example |
|---|---|---|
| Character model | `chr_<character>_<part>_v<nnn>.glb` | `chr_montasir_body_v001.glb` |
| Character material | `chr_<character>_mat_<name>_v<nnn>.png` | `chr_taisir_mat_uniform_base_v002.png` |
| Environment block | `env_<area>_<block>_v<nnn>.glb` | `env_patenga_beach_promenade_v001.glb` |
| Prop | `prp_<name>_v<nnn>.glb` | `prp_bench_concrete_v001.glb` |
| Ambience | `aud_amb_<area>_<time>_v<nnn>.wav` | `aud_amb_patenga_dusk_v001.wav` |
| Music | `aud_mus_<cue>_v<nnn>.wav` | `aud_mus_ending_v001.wav` |
| Sound effect | `aud_sfx_<name>_v<nnn>.wav` | `aud_sfx_radio_squelch_v001.wav` |
| Voice clip | `vo_<speaker>_<chapter>_<scene>_<line>.wav` | `vo_taisir_ch02_s003_l001.wav` |
| Shot list | `cin_<scene>.json` | `cin_PRO_END.json` |
| Geographic source layer | `geo_src_<source>_<layer>_<area>_<yyyymmdd>.<ext>` | `geo_src_osm_buildings_patenga_20261206.gpkg` |
| Geographic design layer | `geo_des_<area>_<change>_v<nnn>.json` | `geo_des_patenga_adjust_v001.json` |
| Story data | `dat_<type>_<chapter>.json` | `dat_dialogue_ch02.json` |
| Font | `fnt_<family>_<weight>.<ext>` | `fnt_<family>_regular.woff2` |

**Speaker codes** follow the architecture document: `montasir`, `nafees`, `heba`, `ahanaf`, `taisir`, or `npc_<code>`. Fictional and retired names are not accepted in any file name. The retired-name list is held by the Narrative Director and is checked by the validator (REQ-046).

**Version numbers.** `_v001` increments on each approved change. Old versions are kept in the archive area, not deleted. Only the current version is referenced by data.

## 5. File formats

| Category | Source format (kept in the source area) | Runtime format (in the build) | Notes |
|---|---|---|---|
| Characters | Native DCC file (.blend or .fbx), exported as glTF | glTF 2.0 binary (.glb) | Engine-neutral runtime. An engine-specific import is allowed only after the engine decision. |
| Textures | PNG, 16-bit where needed | Compressed format chosen per engine (ASSUMPTION: KTX2 or WebP for web, engine-native otherwise) | Power-of-two sizes are a validation warning, not a block. |
| Environments | glTF or native DCC | glTF or engine scene format | Collision meshes are separate, named `_col`. |
| Audio (music, ambience, sound effects) | WAV, 48 kHz, 24-bit | OGG Vorbis or Opus (ASSUMPTION, engine-dependent) | Loudness target set by the Audio Director. |
| Voice | WAV, 48 kHz, 24-bit, mono | OGG Vorbis or Opus | One clip per line ID. |
| Shot lists | JSON, UTF-8 | JSON | Schema in the architecture document, section 5.7. |
| Story data | JSON, UTF-8 | JSON | Schema in the architecture document, section 5. YAML may be used by writers only through a converter in this pipeline that writes JSON. |
| Geographic source | GeoPackage (.gpkg), or GeoJSON for small extracts | Processed tiles or meshes, produced by the engine's data tool | Coordinate reference system: WGS 84 (EPSG:4326) for storage. Metric work in WGS 84 / UTM zone 46N (EPSG:32646), which covers Chattogram (ESTIMATE: verify the zone during the first import). |
| Design layer | JSON | JSON | Each change lists its base source layer ID and a DEC or change-log reference. |
| Fonts | Original font file with licence | WOFF2 for web, engine-native otherwise | Bangla font must cover the Bengali script block and be checked for shaping support. |

## 6. Provenance record

Every asset has one provenance record. The record is stored as a JSON sidecar file with the same base name and the suffix `.prov.json`. Assets without a sidecar fail import.

```json
{
  "schema": "lsc.provenance",
  "version": 1,
  "asset_id": "CHR.MONTASIR.BODY.v001",
  "file": "chr_montasir_body_v001.glb",
  "category": "CHR",
  "author": "Character Director (dir-07), with the worker named in the task-board entry",
  "created": "2026-12-06",
  "origin": "in-house",
  "source": {
    "type": "in-house | licensed third-party | public data | generated tool",
    "reference": "URL or file path of the source, or the tool name and version",
    "licence_id": "LIC-0000",
    "licence_name": "name of licence or terms",
    "licence_terms_checked": "YYYY-MM-DD",
    "terms_status": "VERIFIED | UNVERIFIED",
    "permitted_use": ["internal review", "commercial release", "derivative"],
    "attribution_text": "text the credits file must show, or empty",
    "share_alike": false
  },
  "derived_from": [],
  "modifications": "description of changes made to the source",
  "review": {
    "director": "name of director who reviewed",
    "qa_test_id": "QA test reference",
    "executive_approval": "pending | approved",
    "approval_date": null
  },
  "status": "DRAFT | IN_REVIEW | APPROVED | RETIRED",
  "task_board_id": "not assigned"
}
```

**Field rules:**

- `author` names a position, and where relevant a worker, from the roster. The record never names a real person from outside the studio.
- `source.type` must be exactly one of the listed values. A value not in the list fails validation.
- `licence_id` must match an entry in the licence register. The Engineering Director does not write licence terms. The licence record is created and checked by the responsible department (ASSUMPTION: the CEO assigns this to the COO, to be confirmed in the decision register).
- `terms_status` set to UNVERIFIED blocks any use outside internal review (section 2, rule 3).
- `derived_from` lists the asset IDs or the source layer IDs the asset was built from. It is required for every design-layer change (GEO).
- `share_alike` true triggers a check that the licence allows the project's release terms. This is an owner and legal question (UNVERIFIED for OpenStreetMap-derived data).

## 7. Review and approval steps

Each asset moves through the same steps. No step may be skipped and no step may be done by the same position that produced the asset (constitution section 3, rule 2).

| Step | Who | Output | Gate |
|---|---|---|---|
| 1. Authoring | Producing department and worker | Asset file, provenance sidecar with status DRAFT | Task-board ID present |
| 2. Self-check | Producing worker | Checklist: naming, format, provenance complete | Provenance complete |
| 3. Department review | Responsible director (for example, Art Director for ENV) | Review note, status IN_REVIEW | Department standard met |
| 4. Import validation | Build pipeline (automated, owned by Engineering) | Validation report | Every check in section 8 passes |
| 5. Independent QA test | QA Director (dir-09) and QA positions | Test record in `11_QUALITY_ASSURANCE/` | QA gates 1 to 6 for the asset's category |
| 6. Executive approval | Responsible executive | Approval record, status APPROVED | Executive approval recorded |
| 7. Build inclusion | Build pipeline | Asset appears in the build manifest | Approved status only |
| 8. Retirement | Responsible director | Status RETIRED, file moved to archive | Record kept |

**Geographic layers (GEO)** add a second review. Geographic research prepares the layer. QA reviews the coverage status, sensitive-site flags, source immutability, and the licence before step 4 is allowed to pass.

**Story data (DAT)** adds a continuity review by the Narrative Editor before step 5. Narrative consistency is Gate 2 in the brief.

**Cinematic scripts (CIN)** add a storyboard sign-off by the Animation Director and the Creative Director before step 4.

**Who approves what.** Engineering approves that an asset is technically valid for import. It does not approve content. Only the owning department and the responsible executive approve content for release. The Engineering Director may approve a technical submission for QA but may not mark any asset COMPLETE.

## 8. Import validation steps

The build pipeline runs these checks in order. The first failure stops the import for that asset and writes a report. A failed asset is not partly imported.

1. **Presence.** The file and its `.prov.json` sidecar both exist.
2. **Provenance schema.** The sidecar validates against section 6. All required fields are present and `source.type` is in the allowed list.
3. **Licence record.** `licence_id` exists in the licence register, has status active, and is not RETIRED.
4. **Licence terms status.** `terms_status` is VERIFIED for any use other than internal review. The build refuses a release build with any UNVERIFIED asset.
5. **Permitted use.** The intended use of the build (internal review, release) is in `permitted_use`.
6. **Source screening.** The `source.reference` and `derived_from` fields are scanned for Google Maps, Google Earth, and Google photorealistic tiles. A match fails the import.
7. **File format.** The file's content matches its extension. The type is checked by content signature, not by extension alone. Executable and script content in an asset file fails the import.
8. **Naming.** The name matches the pattern in section 4, the version is the current one, and no retired name appears.
9. **Size.** The file is within its category limit. Limits are set by the Graphics Director and the Audio Director and are recorded in the decision register. Until set, the validator records a warning, not a block (ASSUMPTION).
10. **Category checks.**
    - CHR: rig present, bone count within the limit, a single root, no unsupported extensions.
    - ENV and PRP: collision mesh present where required, scale within expected bounds, no duplicate object names.
    - AUD and VO: sample rate and bit depth as specified, no clipping above 0 dBFS, loudness within the Audio Director's target.
    - VO: the clip name matches a line ID that exists in the dialogue data.
    - CIN: JSON validates against the shot-list schema, and every referenced camera rig and dialogue line exists.
    - DAT: JSON validates, every line ID is unique, every reference resolves, and no retired name appears (REQ-046).
    - GEO: see the geographic checks below.
    - FNT: licence permits embedding, and the font covers the glyphs used by the locale (Bengali block for Bangla text).
11. **Geographic checks (GEO only).**
    - Every area has a coverage status from the allowed set: VERIFIED, PARTIALLY VERIFIED, UNVERIFIED, MISSING, OUTDATED. A missing status fails the import.
    - An area is displayed as VERIFIED only if its status is VERIFIED. The validator blocks any output that displays a lower status as VERIFIED.
    - Sensitive-site flags are set for every area that contains a sensitive site. A flagged site must be listed with an ambient-only role. Any objective, route, or target role fails the import (REQ-060).
    - The source layer's hash is recorded at import. Any later change to a source layer fails the build unless the change is recorded as a new source version. Design-layer changes never alter the source file.
    - Street, neighbourhood, and landmark names are compared with the source. A name in the design layer that is not in the source fails the import unless the change is recorded in the decision register.
12. **Attribution.** Every licence with an attribution requirement has an entry in the credits file. A missing entry fails the build.
13. **Manifest.** The asset is added to the build manifest with its hash, ID, licence ID, and status. The build fails if the manifest and the file set differ.

## 9. Licence register

The licence register is a single file, located at `LAST_SIGNAL_CHATTOGRAM/09_TECHNICAL_DESIGN/LICENCE_REGISTER.md`. It is created when the first licensed or public-data asset is proposed. Until it exists, any asset that needs a licence fails validation at step 3. Each entry lists the licence ID, licensor, licence name and version, permitted uses, attribution, share-alike status, the date the terms were checked against the licensor's text, and the terms status (VERIFIED or UNVERIFIED).

Known licences that need an entry before use (status UNVERIFIED for this project):

| Item | Expected licence | Why it needs an entry |
|---|---|---|
| OpenStreetMap extracts | Open Database Licence (ODbL) | Attribution and share-alike terms for derived databases (owner and legal question) |
| Geofabrik extracts | Follow the OpenStreetMap licence (ASSUMPTION) | Redistribution of the extract terms |
| Elevation data | To be identified by the geographic research team | Public or commercial terms vary by source |
| three.js | MIT (in `games/shared/lib/three.LICENSE`) | Vendored library, record needed for the campaign build |
| PeerJS | Licence file `games/shared/lib/peerjs.LICENSE` | Vendored library, record needed |
| Engine (once chosen) | Vendor licence | Tiered and royalty terms to check before commitment |
| Bangla and Latin fonts | To be identified | Embedding rights |
| Audio libraries and voice actors | Per contract or licence | Voice and music rights |

These are the expected licences from model knowledge and the repository. They are UNVERIFIED until checked against each licensor's own text.

## 10. Retention and archive

- Source files, sidecars, and reports are kept. Nothing is deleted.
- A superseded asset moves to the archive area with its sidecar and its last validation report.
- The build manifest for every release is kept with its hashes so that any released build can be rebuilt.

## 11. Open items

| # | Item | Owner | Status |
|---|---|---|---|
| 1 | Engine choice, which fixes the runtime formats in section 5 | Owner | OPEN |
| 2 | Licence register creation and first entries | COO (ASSUMPTION) with the responsible department | NOT STARTED |
| 3 | OpenStreetMap share-alike position for derived data | Owner and legal | OPEN |
| 4 | Vertical-slice area (DEC-006) and the first data extract | Owner and geographic research | OPEN |
| 5 | Size limits and loudness targets | Graphics Director and Audio Director | PENDING |
| 6 | Retired-name list | Narrative Director | PENDING |
| 7 | Decision register entries for DEC-003 to DEC-006 | CEO | NOT PRESENT in the register (VERIFIED) |

## 12. Status

This pipeline is a proposal. It is not approved and is not COMPLETE. No asset has been imported, and no validator has been run. The validator is to be built only after an assignment is given. Before any step is used, QA reviews it against Gates 1 to 6 (`GAME_STUDIO/MANAGEMENT/QUALITY_GATES.md`).
