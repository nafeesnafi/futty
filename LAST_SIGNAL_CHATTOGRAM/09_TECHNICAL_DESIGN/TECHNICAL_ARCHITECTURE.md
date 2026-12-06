# TECHNICAL ARCHITECTURE — LAST SIGNAL: CHATTOGRAM

**Document:** 09_TECHNICAL_DESIGN / TECHNICAL_ARCHITECTURE
**Owner:** Engineering Director (DIR-08), under the CTO (EX-02)
**Status:** DRAFT, UNDER REVIEW. Not approved. Not COMPLETE.
**Task-board ID:** Not assigned.
**Depends on:** `GAME_ENGINE_EVALUATION.md` (engine decision pending, DEC to be assigned), `SYSTEM_REQUIREMENTS.md`, `ASSET_PIPELINE.md`
**Governing brief:** `LAST_SIGNAL_CHATTOGRAM/CANON_BRIEF.md`
**Gameplay source:** `LAST_SIGNAL_CHATTOGRAM/04_GAMEPLAY/` does not exist yet (PENDING). Gameplay-dependent parts below are marked ASSUMPTION.

---

## 1. Design principles

1. **Engine-neutral data.** All narrative, dialogue, decision, save, geography, and cinematic data is stored as JSON in files that any engine or the existing web stack can read. Engine-specific objects reference these data files by ID and never own the story data.
2. **JSON at runtime, authoring format is optional.** The current host has no build step (VERIFIED, `games/vanguard/index.html` loads scripts directly). JSON is parsed natively in browsers and in every engine. YAML may be used by writers as an authoring format only if a converter runs in the asset pipeline and writes JSON. No YAML parser is shipped to the runtime.
3. **Story logic is data, not code.** Scenes, conditions, and effects are declared in data. Code provides the interpreter. This lets Narrative and Creative change outcomes without an engineering change, subject to the decision-register rule (constitution section 3, rule 4).
4. **Stable IDs everywhere.** Every line, scene, decision, character, variable, geography area, and cinematic shot has an ID that never changes once approved. Renaming an ID is a change to an approved specification and must be logged first.
5. **Save data is the single source of truth for player state.** Engines hold a cache of state. The persistent store is the save record. See section 6.
6. **Non-graphic and cinematic.** Combat in the campaign is non-graphic. No weapon-handling, tactical, or attack-route data is stored in any system in this architecture (CANON_BRIEF section 0, rule 4).
7. **Separation of source and design geography.** Source geographic data is immutable. Gameplay adjustments live in a separate, labelled design layer (CANON_BRIEF section 6).

## 2. Systems overview

Each system is tagged REQUIRED (needed for the vertical slice and the full game) or OPTIONAL (valuable, but the game can ship without it). The tags are used identically in `SYSTEM_REQUIREMENTS.md`.

| ID | System | Tag | One-line role |
|---|---|---|---|
| SYS-01 | Narrative system | REQUIRED | Chapter and scene sequencing, progression gates, prologue and chapter order |
| SYS-02 | Dialogue system | REQUIRED | Line playback, speaker identity, radio and voice modes, subtitles, conditional lines |
| SYS-03 | Branching decision system | REQUIRED | Timed and untimed player decisions, consequences, variable changes, ending rules |
| SYS-04 | Save system | REQUIRED | Persistent state, slots, integrity checks, migration, export |
| SYS-05 | Character systems | REQUIRED | Character presence, status (ACTIVE, MISSING, LOST, FOUND), relationships, schedules, animation hooks |
| SYS-06 | World environment | REQUIRED | Level streaming, weather, time of day, props, interactables, navigation |
| SYS-07 | Audio system | REQUIRED | Music, ambience, voice playback, radio processing, cue tables, mixing |
| SYS-08 | Cinematic system | REQUIRED | Shot lists, camera cuts, letterbox, scripted sequences, title cards |
| SYS-09 | UI system | REQUIRED | HUD, objectives, subtitles, menus, accessibility settings, input remapping |
| SYS-10 | Geographic environment | REQUIRED | Chattogram data layers, coverage status, design layer, sensitive-site flags, tile loading |
| SYS-11 | Localisation (Bangla and other languages) | OPTIONAL | Text tables, font fallback, shaping checks |
| SYS-12 | Deathmatch host integration | OPTIONAL | Keeps the existing online deathmatch running beside the campaign (DEC-004 assumption) |
| SYS-13 | Browser build target | OPTIONAL | Web export of the campaign, depends on engine decision |
| SYS-14 | Facial performance | OPTIONAL | Blendshape or performance-capture playback for dialogue scenes |
| SYS-15 | Telemetry | OPTIONAL | Local, opt-in, anonymised playtest counters. No personal data. |

Note on the tags: SYS-01 to SYS-10 cover the ten systems named in the brief. SYS-11 to SYS-15 are extensions that the Owner may choose to defer.

## 3. System interaction

```mermaid
flowchart LR
    subgraph DATA[Authored data - JSON, versioned]
        SC[Scene scripts<br/>SYS-01]
        DL[Dialogue files<br/>SYS-02]
        DC[Decision definitions<br/>SYS-03]
        CS[Cinematic shot lists<br/>SYS-08]
        GL[Geo data layers and manifest<br/>SYS-10]
        AC[Audio cue table<br/>SYS-07]
        LC[Localisation tables<br/>SYS-11]
    end

    VS[(Variable store<br/>SYS-03 schema)]
    SAVE[(Save records<br/>SYS-04)]

    NAR[Narrative runner<br/>SYS-01] --> VS
    NAR --> DL
    NAR --> CS
    SC --> NAR
    DC --> DEC[Decision runner<br/>SYS-03]
    DEC --> VS
    DEC --> NAR
    VS --> CH[Character state<br/>SYS-05]
    CH --> WE[World environment<br/>SYS-06]
    DL --> DLG[Dialogue playback<br/>SYS-02]
    DLG --> AU[Audio system<br/>SYS-07]
    DLG --> UI[UI and subtitles<br/>SYS-09]
    CS --> CAM[Cinematic runner<br/>SYS-08]
    CAM --> AU
    CAM --> UI
    GL --> GEO[Geographic loader<br/>SYS-10]
    GEO --> WE
    LC --> DLG
    LC --> UI
    VS <--> SAVE
    UI -->|settings| SAVE
    WE -->|interactables| NAR
```

**Reading the diagram.** Arrows show the direction of data or control. The variable store is the hub for all state. Authored data flows in from the top. Presentation systems (dialogue, audio, cinematics, UI) consume state and never write to it, except through the decision runner or a narrative effect. Presentation is therefore replaceable without changing story results.

## 4. Data flow descriptions

### 4.1 Narrative flow (SYS-01)

1. On load, the narrative runner reads the chapter index (`chapters.json`). The index lists the prologue and the seven chapters by ID, in canon order: PRO, CH01 to CH07.
2. Each chapter lists scenes. A scene is a sequence of blocks: dialogue, cinematic, decision, world gate, and effect.
3. A world gate waits until a condition is true. Conditions read the variable store. Example: a gate that opens an area only after a flag is set.
4. The runner executes blocks in order. A decision block pauses the sequence until the decision runner returns a choice ID.
5. At the end of CH07, the ending rule table (section 5.4) selects END_A, END_B, or END_C. The runner then plays the ending scene set.
6. Every completed block writes a checkpoint marker to the save record (SYS-04), so a restore resumes at the last completed block and not at the last saved frame.

### 4.2 Dialogue flow (SYS-02)

1. The runner requests a dialogue file by scene ID.
2. The dialogue system filters each line by its `conditions` and skips lines whose conditions are false.
3. Each remaining line is passed to playback. Playback requests: the text key (SYS-11), the voice clip ID (SYS-07), the speaker display name, the mode (`voice`, `radio`, or `internal`), and the subtitle timing.
4. The UI displays the subtitle. Audio plays the voice clip. If the clip is missing, the subtitle still shows, and an error is logged. Dialogue must never stall on a missing asset.
5. Each line's `effects` run after playback. Effects change the variable store, set flags, or trigger a character state change.

### 4.3 Decision flow (SYS-03)

1. The narrative runner reaches a decision block with a decision ID.
2. The decision runner loads the decision definition. It checks each option's `requires` conditions against the variable store.
3. The UI presents available options. Timed decisions show a visible countdown. Untimed decisions wait.
4. The chosen option's `effects` are applied atomically. All variable changes, flag changes, and mission changes for that choice are written in one transaction.
5. The decision record (section 5.3) is appended to the save record. A decision record is never edited after it is written. A later decision that changes an earlier outcome adds a new record.
6. The narrative runner resumes at the option's `next` scene.

### 4.4 Save flow (SYS-04)

1. A checkpoint is written at each completed narrative block and at each decision. Manual saves write the same record format to a player-chosen slot.
2. The save writer serialises the variable store, flags, character states, decision records, current scene, and settings (section 6).
3. The write is validated by a checksum. A failed write is reported to the UI. A silent failure is not allowed (see section 6.4, the gap in `game.js` lines 7-8).
4. On load, the checksum is verified. A failed check offers the previous backup record. A migration runs if the schema version is older than the current one.

### 4.5 Character flow (SYS-05)

1. Each character has a record in the character table (section 5.5): an ID, display name, role, status, and relationship references.
2. Status changes are made only by narrative effects, never by the character system alone. The character system reads status to decide presence, animation set, and dialogue eligibility.
3. Relationship values are stored in `CHARACTER_RELATIONSHIPS` in the variable store and are read by dialogue conditions.
4. A character with status LOST is never shown in a live scene. The loss is depicted through dialogue, radio, and absence, not through graphic depiction (CANON_BRIEF section 3, Nafees Abrar). This is a content rule, enforced by the scene data.

### 4.6 World environment flow (SYS-06)

1. The world environment loads the area set for the current scene from the geographic loader (SYS-10).
2. Time of day, weather, and lighting are set from the scene data. Weather state is part of the save record only when it affects the story (ASSUMPTION).
3. Interactables send events to the narrative runner through the same effect format used by dialogue.

### 4.7 Audio flow (SYS-07)

1. Audio cues are referenced by ID from the cue table. The cue table lists the file, bus, loop state, and mixing ducking rules.
2. Radio mode applies a band-limit filter and a squelch cue at the start and end of each radio line. The filter is a presentation effect and does not change the line's text or meaning.
3. Music is driven by scene tags. It never overrides dialogue ducking.

### 4.8 Cinematic flow (SYS-08)

1. A cinematic block refers to a shot-list file. The shot list defines shots: camera position reference, duration, transitions, and the dialogue or audio cues that play within the shot.
2. The cinematic runner pauses gameplay input, enables letterbox, and plays the shots in order.
3. The player may skip the visual part of a cinematic if the accessibility setting allows it (SYS-09). Dialogue text is still delivered in the skip path.

### 4.9 UI flow (SYS-09)

1. The UI reads the settings record (subtitle size, contrast, motion, remapping, flash limit). It applies them to all presentation systems.
2. The UI displays objectives, decision prompts, subtitles, and menus. It never changes the variable store directly.

### 4.10 Geographic flow (SYS-10)

1. The geographic loader reads the layer manifest (section 5.6). It loads only the layers referenced by the active area.
2. Each area carries a coverage status (VERIFIED, PARTIALLY VERIFIED, UNVERIFIED, MISSING, OUTDATED) and a sensitive-site flag. An area with a status below VERIFIED is never presented as a verified location in any player-facing or review output.
3. The design layer is applied on top of the source layer at load time. The source layer files are never edited by the runtime or by gameplay tools.

## 5. Data formats

All formats are JSON, UTF-8, with a `schema` field and a `version` field on every file.

### 5.1 Dialogue file and line IDs

ID pattern: `<CHAPTER>.<SCENE>.<LINE>`, for example `CH02.S003.L012`. Chapter codes: `PRO`, `CH01` to `CH07`, and ending codes `END_A`, `END_B`, `END_C`. Scene codes are three digits. Line codes are three digits. IDs are never reused.

Speaker codes: `MONTASIR`, `NAFEES`, `HEBA`, `AHANAF`, `TAISIR`. Non-player speakers use `NPC.<code>`. Radio speakers use the unit's callsign from the character table, with a channel tag.

Example dialogue file (sample content written for the format; it is not approved script):

```json
{
  "schema": "lsc.dialogue",
  "version": 1,
  "scene": "CH02.S003",
  "lines": [
    {
      "id": "CH02.S003.L001",
      "speaker": "TAISIR",
      "mode": "radio",
      "text_key": "ch02.s003.l001",
      "voice": "vo_taisir_ch02_s003_l001",
      "conditions": [],
      "effects": []
    },
    {
      "id": "CH02.S003.L002",
      "speaker": "MONTASIR",
      "mode": "voice",
      "text_key": "ch02.s003.l002",
      "voice": "vo_montasir_ch02_s003_l002",
      "conditions": [
        { "var": "TEAM_BOND", "op": ">=", "value": 40 }
      ],
      "effects": [
        { "op": "add", "var": "TEAM_BOND", "value": -5 }
      ]
    }
  ]
}
```

The text itself lives in the localisation table keyed by `text_key` (SYS-11). This keeps story text out of code and allows translation without touching scene data.

### 5.2 Variable store schema

The variable store holds the persistent variables named in CANON_BRIEF section 5 with the exact canon names. No alias is allowed.

```json
{
  "schema": "lsc.vars",
  "version": 1,
  "vars": {
    "TRUST":                 { "type": "int", "min": 0, "max": 100, "default": 50 },
    "ACCOUNTABILITY":        { "type": "int", "min": 0, "max": 100, "default": 0 },
    "TEAM_BOND":             { "type": "int", "min": 0, "max": 100, "default": 60 },
    "CIVILIAN_TRUST":        { "type": "int", "min": 0, "max": 100, "default": 50 },
    "TRUTH_DISCLOSED":       { "type": "enum", "values": ["NONE", "PARTIAL", "FULL"], "default": "NONE" },
    "CHARACTER_RELATIONSHIPS": { "type": "map", "key": "PAIR", "value": { "value": "int(-100..100)", "last_scene": "string" } }
  },
  "flags": { "type": "set<string>", "default": [] },
  "chapter": { "type": "string", "default": "PRO" }
}
```

**Defaults marked ASSUMPTION.** The numeric defaults and ranges are engineering placeholders for the data format. The Narrative Director sets the real values through the decision register. Engineering does not hard-code any value.

**Pair keys.** Relationship keys are unordered pairs of character codes in alphabetical order, joined by `|`. Example: `AHANAF|MONTASIR`. Canon note: the shared surnames are not treated as a relationship (DEC-005 default: no relation). The variable store does not infer kinship from surnames.

**Flags.** Flags are event markers. Example: `RECORDING_FORWARDED` is set by the scripted canon event in CH02 (CANON_BRIEF section 2). Whether the forwarding is a player choice is an ASSUMPTION for the Narrative Director to confirm. The flag name is reserved.

### 5.3 Decision definition and record

Each decision follows the eight fields required by CANON_BRIEF section 5: situation, options, immediate consequence, long-term consequence, affected characters, variable changes, mission changes, and ending influence.

Definition format:

```json
{
  "schema": "lsc.decision",
  "version": 1,
  "id": "D02.VERIFY_RECORDING",
  "chapter": "CH02",
  "situation_key": "d02.situation",
  "timed": true,
  "time_limit_seconds": 20,
  "affected": ["MONTASIR", "TAISIR", "NAFEES"],
  "options": [
    {
      "id": "OPT_A",
      "text_key": "d02.opt_a",
      "requires": [],
      "effects": [{ "op": "add", "var": "TRUST", "value": 5 }],
      "mission_changes": ["M02_VERIFY_OPEN"],
      "long_term": "ENDING_WEIGHT_TRUTH",
      "next": "CH02.S004"
    }
  ],
  "ending_influence": ["END_A", "END_B"]
}
```

The sample values above are format examples. Option text, effects, and weights are PENDING the Narrative Director's review and are not canon.

Decision record format, appended to the save record when a choice is made:

```json
{
  "schema": "lsc.decision_record",
  "version": 1,
  "decision": "D02.VERIFY_RECORDING",
  "option": "OPT_A",
  "scene": "CH02.S003",
  "timestamp_game": 1843.2,
  "vars_before": { "TRUST": 50 },
  "vars_after": { "TRUST": 55 },
  "flags_set": [],
  "flags_cleared": []
}
```

Records are append-only. `timestamp_game` is game time, not wall-clock time, so pausing does not change the record.

### 5.4 Ending rule table

Endings are chosen by a rule table, not by code.

```json
{
  "schema": "lsc.endings",
  "version": 1,
  "evaluated_at": "CH07.end",
  "rules": [
    { "ending": "END_B", "priority": 1, "when": [ { "var": "TRUTH_DISCLOSED", "op": "==", "value": "PARTIAL" } ] },
    { "ending": "END_A", "priority": 2, "when": [ { "var": "TRUTH_DISCLOSED", "op": "==", "value": "FULL" }, { "var": "ACCOUNTABILITY", "op": ">=", "value": 60 } ] },
    { "ending": "END_C", "priority": 3, "when": [ { "var": "TRUTH_DISCLOSED", "op": "==", "value": "NONE" } ] }
  ],
  "fallback": "END_C"
}
```

The rules above are a format example. The real conditions are PENDING the Narrative Director. The engine must support ordered rules with a fallback. A missing fallback is a build error.

### 5.5 Character table

```json
{
  "schema": "lsc.characters",
  "version": 1,
  "characters": [
    { "id": "MONTASIR", "name": "Montasir Mustafa", "age": 24, "role_key": "role.montasir", "status_default": "ACTIVE", "callsign_key": "call.montasir" },
    { "id": "NAFEES",   "name": "Nafees Abrar",     "age": 25, "role_key": "role.nafees",   "status_default": "ACTIVE", "callsign_key": "call.nafees" },
    { "id": "HEBA",     "name": "Dr Heba",          "age": 27, "role_key": "role.heba",     "status_default": "ACTIVE", "callsign_key": null },
    { "id": "AHANAF",   "name": "Ahanaf Abrar",     "age": 24, "role_key": "role.ahanaf",   "status_default": "ACTIVE", "callsign_key": "call.ahanaf" },
    { "id": "TAISIR",   "name": "Taisir Mustafa",   "age": 29, "role_key": "role.taisir",   "status_default": "ACTIVE", "callsign_key": "call.taisir" }
  ]
}
```

Status values: `ACTIVE`, `MISSING`, `LOST`, `FOUND`. Transitions are set by narrative effects only. The table stores display names as canon. `Dr Heba` has no callsign in this sample because none is set in canon (ASSUMPTION, to be confirmed by the Character Director).

Taisir is a woman. The character table has no gender field that could contradict this, and no pronoun data is generated from the surname or from any other field.

### 5.6 Geographic layer manifest

Each geographic layer is listed in a manifest with its source, licence record ID, coverage status, and sensitivity flag. The full rules are in `ASSET_PIPELINE.md`.

```json
{
  "schema": "lsc.geo_manifest",
  "version": 1,
  "area": "PATENGA_COAST_SLICE",
  "status": "UNVERIFIED",
  "source_layers": [
    { "id": "GEO.SRC.OSM_BUILDINGS.PATENGA", "source": "OpenStreetMap extract (ODbL)", "licence_record": "LIC-PENDING", "coverage": "UNVERIFIED", "sensitive": false }
  ],
  "design_layers": [
    { "id": "GEO.DES.PATENGA.ADJUST_01", "base": "GEO.SRC.OSM_BUILDINGS.PATENGA", "change_log": "DEC-PENDING" }
  ],
  "ambient_only_sites": []
}
```

The area name and vertical-slice choice are PENDING DEC-006. `LIC-PENDING` is a placeholder that the import validator rejects (see `ASSET_PIPELINE.md`). The manifest cannot be loaded until the licence record exists.

### 5.7 Cinematic shot list

```json
{
  "schema": "lsc.shots",
  "version": 1,
  "scene": "PRO.END",
  "letterbox": true,
  "shots": [
    { "id": "PRO.END.S001", "camera_ref": "CAM.PATENGA.WIDE_DUSK", "duration_s": 12.0, "transition_in": "fade", "audio": ["amb_coast_dusk"], "dialogue": [] },
    { "id": "PRO.END.S002", "camera_ref": "CAM.PATENGA.CLOSE_MONTASIR", "duration_s": 8.5, "transition_in": "cut", "audio": [], "dialogue": ["PRO.S010.L003"] }
  ],
  "skippable": true
}
```

Camera references are names of camera rigs in the scene. The shot IDs above are format examples. No shot is approved until the Animation Director and Creative Director sign the storyboard.

### 5.8 Settings record

```json
{
  "schema": "lsc.settings",
  "version": 1,
  "subtitles": { "enabled": true, "size": "medium", "background": "high_contrast", "speaker_labels": true },
  "motion": { "reduce": false, "camera_shake_scale": 1.0, "cinematic_skip": true },
  "flash": { "limit_enabled": true, "max_per_second": 3 },
  "input": { "remap": {} },
  "language": "en"
}
```

## 6. Save system detail

### 6.1 Storage

The save system uses the browser's storage in the web build and the engine's file storage in other builds. The same JSON record format is used in both. A save record contains:

- `schema`: `lsc.save`, and `version` (integer, starting at 1)
- `slot`: `AUTO`, `MANUAL_1` to `MANUAL_3`, or `BACKUP`
- `chapter` and `scene`
- `checkpoint`: the last completed narrative block ID
- `vars`: the full variable store (section 5.2)
- `decisions`: the list of decision records (section 5.3)
- `characters`: status values (section 5.5)
- `settings`: the settings record (section 5.8), stored in a separate key so it survives a reset of campaign progress
- `checksum`: SHA-256 of the canonical JSON of all other fields (ASSUMPTION: the hash function is confirmed by the Backend Programmer during implementation)

Storage key format: `lsc.v1.save.<slot>`. The campaign key must not reuse `fsg.vanguard.campaign6`, which belongs to the existing campaign (VERIFIED in `campaign.js` line 9).

### 6.2 Integrity

- The checksum detects accidental corruption and truncation. It is not a security measure against a player who edits their own save. The requirement is correct restore, not anti-cheat. The studio does not claim tamper-proofing.
- Writes go to a temporary key first, then the slot key is replaced. A crash between the two steps leaves the previous slot intact.
- Before an overwrite, the previous AUTO record is copied to BACKUP.

### 6.3 Migration

Each schema has a version. A loader that finds an older version runs the migration chain step by step. A loader that finds a newer version than it supports refuses to load and shows a message. It never truncates or rewrites a newer record.

### 6.4 Known gap in the existing code

`games/vanguard/js/game.js` lines 7-8 implement `store.set` with a try-catch that discards every error, including quota errors. The new campaign save must not copy this pattern. The save writer must return a success or failure value, and the UI must show a failure. This is recorded here as a requirement, and this document does not modify the existing file (scope rule: no changes to `games/`).

## 7. Reuse and replacement assessment

| Existing element | Verified location | Decision | Reason |
|---|---|---|---|
| Promise-based script helpers (`say`, `wait`, `card`) | `narrative.js` lines 21-58 | Reuse the pattern, not the code | The pattern suits top-to-bottom scripts. The text and variables are for another story. |
| Psyche and Guilt matrix (`S.psyche`) | `narrative.js` lines 9-17 | Replace | Its variables (guiltLevel, civilianCasualties, squadTrust, brokenVows) are not the canon variables. Canon requires the variables in section 5.2. |
| Campaign level code | `campaign.js` | Replace for the campaign | It builds an unrelated level from box primitives (F7). Canon requires the real Chattogram geography. |
| Save key and wrapper | `game.js` lines 7-8, `campaign.js` line 9 | Replace | Silent failure (section 6.4) and a key that belongs to another campaign. |
| Audio code | `audio.js` | Evaluate | Procedural sound design may be retained for UI and effects. Dialogue and music need the cue table in section 4.7. |
| Deathmatch modules (`weapons.js`, `bots.js`, `net.js`) | `games/vanguard/js/` | Not part of the campaign | Deathmatch combat is out of scope for the narrative mode (ASSUMPTION, DEC-004). |

## 8. Non-functional architecture constraints

- **Pause-safe timing.** Timers run on game time, as the existing story engine does (`narrative.js` line 3). Decision timers pause with the game.
- **No blocking on assets.** A missing voice clip, texture, or geography layer degrades presentation and is logged. It never blocks a scene or a save.
- **Deterministic story outcomes.** Given the same save and the same choices, the variable store and ending must be the same. Randomness is allowed only in presentation (glitch effects in radio lines), never in story state.
- **Content separation.** The story text, the character table, and the ending rules are data. A content change does not need a code change.
- **Logging.** Each system writes an error log entry with its ID on any failed load. Logs contain no personal data.

## 9. Open items and decisions

| # | Item | Owner | Status |
|---|---|---|---|
| 1 | Engine choice | Owner (DEC to be assigned) | OPEN |
| 2 | Browser build requirement (DEC-004) | Owner | OPEN |
| 3 | Vertical-slice area (DEC-006) | Owner, with geographic research | OPEN |
| 4 | Numeric variable ranges, defaults, and ending thresholds | Narrative Director | PENDING |
| 5 | Whether the forwarding event is a choice | Narrative Director | ASSUMPTION |
| 6 | Dr Heba callsign and role keys | Character Director | PENDING |
| 7 | Hash function for save checksum | Backend Programmer | PENDING implementation |
| 8 | Bangla localisation scope | Owner | OPEN |

## 10. Status

This architecture is a proposal. It is not approved and is not COMPLETE. It must pass QA review (Gates 1 to 6 in `GAME_STUDIO/MANAGEMENT/QUALITY_GATES.md`) and be approved by the responsible executive before any system is implemented.
