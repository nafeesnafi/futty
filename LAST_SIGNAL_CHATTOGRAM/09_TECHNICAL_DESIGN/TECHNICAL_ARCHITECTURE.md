# TECHNICAL ARCHITECTURE — LAST SIGNAL: CHATTOGRAM

**Document:** 09_TECHNICAL_DESIGN / TECHNICAL_ARCHITECTURE
**Owner:** Engineering Director (DIR-08), under the CTO (EX-02)
**Status:** DRAFT, UNDER REVIEW. Not approved. Not COMPLETE.
**Task-board ID:** Not assigned in `GAME_STUDIO/PROJECT_MANAGEMENT/TASK_BOARD.md`. The production plan tracks the related work as LST-TSK-087 (narrative systems), LST-TSK-088 (branching and dialogue runtime), LST-TSK-089 (save and persistence), and LST-TSK-093 (build pipeline). Those are planned, not started.
**Depends on:** `GAME_ENGINE_EVALUATION.md` (engine decision pending), `SYSTEM_REQUIREMENTS.md`, `ASSET_PIPELINE.md`
**Design sources:** `04_GAMEPLAY/` (GAMEPLAY_DESIGN, PLAYER_SYSTEMS, USER_INTERFACE, ACCESSIBILITY, MISSION_DESIGN, INTERACTION_SYSTEMS), `05_BRANCHING_NARRATIVE/` (DECISION_SYSTEM, NARRATIVE_VARIABLES, ENDINGS), `07_ENVIRONMENT/AUDIO_BIBLE.md`, `08_CHATTOGRAM_GEOGRAPHY/`, and canon in `CANON_BRIEF.md`. All of these are UNDER REVIEW and not QA-approved.

---

## 1. Design principles

1. **Engine-neutral data.** Narrative, dialogue, decision, save, geography, and cinematic data are JSON files that any engine, or the existing web stack, can read. Engine objects reference data by ID and never own story data.
2. **JSON at runtime.** The current host has no build step (VERIFIED: `games/vanguard/index.html` loads scripts with `<script src>`). JSON is parsed natively in browsers and in every candidate engine. Writers may author in another format only through a converter in the asset pipeline that writes JSON. No parser for another format ships with the game.
3. **Story logic is data, not code.** Scenes, conditions, and effects are declared in data. Code provides the interpreter. The interpreter must reject any data it cannot evaluate, rather than guessing.
4. **Stable IDs.** Every line, scene, decision, character, flag, geography area, keepsake, and shot has an ID that does not change after approval. Renaming an ID is a change to an approved specification and is logged first (constitution section 3, rule 4).
5. **The save record is the source of truth for player state.** Engines keep a cache. The persistent store is the save record (section 6).
6. **No hidden timers except the ones the design names.** The design has two time windows (section 4.3). Nothing else expires, and no decision has a timer.
7. **Non-graphic.** Combat in the campaign is non-graphic and cinematic. No weapon-handling, tactical, positional, or route data is stored in any system (`GAMEPLAY_DESIGN.md` section 8, rules 1 to 3).
8. **Source geography is immutable.** Gameplay adjustments live in a separate, labelled design layer (CANON_BRIEF section 6).
9. **No network, no microphone, no multiplayer in the campaign.** The campaign has no runtime network dependency (`GAMEPLAY_DESIGN.md` section 8, rules 11 and 12). The host's online layer (`net.js`, `voice.js`, `api/turn.js`) is not used by the campaign.

## 2. Systems overview

Each system is tagged REQUIRED (needed for the vertical slice and the full game) or OPTIONAL (valuable, deferrable, or dependent on an open owner decision). The same tags are used in `SYSTEM_REQUIREMENTS.md`.

| ID | System | Tag | Role | Design source |
|---|---|---|---|---|
| SYS-01 | Narrative system | REQUIRED | Prologue and chapter sequencing, scene order, progression gates, endings resolver | `05` DECISION_SYSTEM, ENDINGS |
| SYS-02 | Dialogue system | REQUIRED | Topic and line playback, conditional lines, speaker identity, radio and voice modes, subtitles, captions | `03_SCREENPLAY`, `04` INTERACTION_SYSTEMS, USER_INTERFACE section 7 |
| SYS-03 | Branching decision system | REQUIRED | Decisions, silence, deferral, variable writes, flags, decision records | `05` DECISION_SYSTEM, NARRATIVE_VARIABLES |
| SYS-04 | Save system | REQUIRED | Checkpoints, manual slots, integrity, migration, settings separation | `04` PLAYER_SYSTEMS section 9 |
| SYS-05 | Character systems | REQUIRED | Character status (ACTIVE, MISSING, LOST, FOUND), pair relationships, presence in scenes | `02_CHARACTER_BIBLE`, NARRATIVE_VARIABLES section 2.6 |
| SYS-06 | World environment | REQUIRED | Scene kit loading, time of day, weather, interactables, navigation, collision | `07_ENVIRONMENT`, GAMEPLAY_DESIGN section 9.1 |
| SYS-07 | Audio system | REQUIRED | Music, ambience, voice playback, radio processing, cue table, ducking, recording playback | `07` AUDIO_BIBLE |
| SYS-08 | Cinematic system | REQUIRED | Shot lists, camera cuts, letterbox, scripted sequences, title cards, skip rules | `06_CINEMATICS` (present, 5 files, checked 2026-12-06; not yet cross-checked against this table), ACCESSIBILITY section 5 |
| SYS-09 | UI system | REQUIRED | HUD, objective line, decision prompts, menus, settings, input remapping, accessibility | USER_INTERFACE, ACCESSIBILITY |
| SYS-10 | Geographic environment | REQUIRED | Layer manifest, coverage status, design layer, sensitive-site flags, area loading | `08_CHATTOGRAM_GEOGRAPHY`, CANON_BRIEF section 6 |
| SYS-11 | Localisation (Bangla and English) | REQUIRED | String table, subtitle language modes, font coverage, reading time | ACCESSIBILITY section 2.3 |
| SYS-12 | Information layer | REQUIRED | Tidemark messages, radio log, Recordings playback, Source Check, Keepsakes, Journal, Contacts | PLAYER_SYSTEMS sections 4 to 8, USER_INTERFACE sections 3 to 5, 9 |
| SYS-13 | Deathmatch host integration | OPTIONAL | Keeps the existing online deathmatch running beside the campaign (DEC-004 assumption, not yet logged) | Canon section 1 |
| SYS-14 | Browser build target | OPTIONAL | Web export of the campaign, depends on the engine decision | `GAME_ENGINE_EVALUATION.md` section 9 |
| SYS-15 | Facial performance | OPTIONAL | Blendshape or captured-performance playback in dialogue scenes | Owner decision |
| SYS-16 | Telemetry | OPTIONAL | Local, opt-in, anonymised playtest counters. No personal data. | Owner decision |
| SYS-17 | Text-to-speech | REQUIRED | Opt-in reading of messages, transcripts, captions, and the Journal. Required because the accessibility rules in ACCESSIBILITY section 6 are a gate for Gameplay acceptance. | ACCESSIBILITY section 6 |

SYS-12 and SYS-17 are added here because the GDD gives the phone, Source Check, and text-to-speech their own rules. They are not in the brief's list of ten systems, and they are tagged on their own.

## 3. System interaction

```mermaid
flowchart LR
    subgraph DATA[Authored data - JSON, versioned]
        SC[Scene scripts<br/>SYS-01]
        DL[Dialogue files<br/>SYS-02]
        DC[Decision definitions<br/>SYS-03]
        CS[Shot lists<br/>SYS-08]
        GL[Geo manifest and layers<br/>SYS-10]
        AC[Cue table<br/>SYS-07]
        LC[String tables<br/>SYS-11]
    end

    VS[(Variable store and flags<br/>SYS-03 schema)]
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
    INF[Information layer<br/>SYS-12] --> VS
    VS --> INF
    INF --> UI
    VS <--> SAVE
    UI -->|settings| SAVE
    WE -->|interactables| NAR
```

**Reading the diagram.** Arrows show data or control. The variable store and flags are the hub for story state. Authored data flows in from the top. Presentation systems (dialogue, audio, cinematics, UI, information layer) read state. They write state only through a decision, a dialogue effect, or a narrative effect, never directly. Presentation can therefore change without changing a story result.

## 4. Data flow descriptions

### 4.1 Narrative flow (SYS-01)

1. On load, the narrative runner reads the chapter index. It lists PRO (THE FIRST DAY), CH01 (THE STATIC), CH02 (UNVERIFIED), CH03 (NAMES ON THE LIST), CH04 (THE HUMAN QUEUE), CH05 (THE QUIET HOUR), CH06 (THE SOURCE), and CH07 (THE LAST SIGNAL), in canon order.
2. Each chapter lists scenes. A scene is an ordered list of blocks: dialogue, decision, cinematic, mission step, world gate, effect, and checkpoint.
3. A world gate waits for a condition on the variable store or a flag. The runner does not poll for unrelated state.
4. A decision block pauses the sequence until the decision runner returns a choice, a deferral, or a silence record (section 4.3).
5. Each scene start writes a checkpoint (section 6.1). Checkpoints are never written during a decision prompt.
6. At the end of CH07, the resolver (section 5.5) selects END_A, END_B, or END_C. The rules are total and deterministic. No random roll is used.
7. Canon events are scripted blocks, not decisions. The forwarding of the fabricated recording in CH02, the loss of Nafees in CH05, and the finding of Ahanaf in CH06 always occur. Variables change how the player responds to them, never whether they occur (`NARRATIVE_VARIABLES.md` section 1).

### 4.2 Dialogue flow (SYS-02)

1. The runner requests a dialogue file by scene ID.
2. The dialogue system evaluates each line's conditions. A line whose conditions are false is skipped.
3. The playback step requests the text (SYS-11), the voice clip (SYS-07), the display name, the mode (`voice`, `radio`, `recording`, or `internal`), and the reading time.
4. Subtitles show the speaker label. An unidentified speaker shows "Unknown voice" until the story names them. A missing voice clip does not stop the line. The subtitle still shows and the failure is logged.
5. Effects run after playback. They change variables, set flags, or change a character's status.
6. Radio mode applies a band-limit filter and a squelch cue. The text and meaning do not change (AUDIO_BIBLE section 1.3).

### 4.3 Decision and time-window flow (SYS-03)

1. The runner reaches a decision block with a decision ID.
2. The decision runner loads the definition (section 5.4) and evaluates each option's `requires`. A locked option is shown greyed, with no number, as `DECISION_SYSTEM.md` section 2.3 requires.
3. The player chooses an option, chooses "Say nothing", or chooses "Decide later" where the definition allows deferral.
4. "Say nothing" writes the silence record listed in the definition. It never writes zero and it never closes a later option.
5. "Decide later" marks the decision as Deferred. A later scene resolves it through a named character, and that character's choice is shown on screen.
6. The chosen option's effects apply as one transaction. Variable writes, flags, and mission changes are committed together.
7. A decision record is appended to the Journal and to the save record. Records are append-only and use game time, so pausing does not change them (section 5.4).
8. **Time windows.** The design has two windows, and only these. (a) A caller or queue line in CH01 and CH04 stays open for about 12 seconds of play time, shown as a line of static at the screen edge, not as a number. When it closes, the call is recorded as unanswered (`MIN-01` and `MIN-07`). (b) The team's speculation in CH02 runs for a fixed length of dialogue. This is conversational pressure and is not a timer. No window runs during CH05, during the CH06 reveal once confrontation begins, or during the CH07 Patenga scene.
9. Windows pause with the game.

### 4.4 Information layer flow (SYS-12)

1. Messages, radio traffic, and recordings arrive through scripted events. The phone has no network. "No signal" is a status line with no effect on play.
2. Each item carries a source label (sender, route, time, place of origin). A missing field is stored as the value `unknown`. It is never stored as empty, because a gap is part of the verification puzzle.
3. Source Check: the player selects an item, sends it to the Sources panel, marks sources as Compared, and sets one of four results: Confirmed, Partly confirmed, Unconfirmed, or Contradicted. The result is stored with the item and with the list of compared sources.
4. A changed result is marked Revised. The earlier result stays visible on the Sources panel.
5. Recordings support play, pause, rewind 10 seconds, and restart, at fixed speed. Every recording has a transcript. The disputed CH02 recording is never removed from the store, even after it is exposed.
6. Keepsakes: at most six at any time. Story events add and remove them. The player cannot drop one unless a scene allows it.
7. The Journal shows decisions by ID (for example `M2-D1`), the chosen option, and the people affected. It never shows variable values.

### 4.5 Character flow (SYS-05)

1. Each character has a record (section 5.6) with an ID, display name, role key, default status, and callsign key.
2. Status changes are made only by narrative effects. Ahanaf's status changes to MISSING in CH02 and to FOUND in CH06. Nafees's status changes to LOST in CH05.
3. A character with status LOST is never shown alive in a later live scene. The loss is delivered through dialogue, radio, the last voice note, and absence (`MISSION_DESIGN.md`, Mission 5). Death is not depicted graphically (CANON_BRIEF section 3).
4. Pair relationships are read from the variable store. Ahanaf's pairs are frozen while the team has no contact with him. Nafees's pairs move only through remembered events in CH07, at most ±1 each (`NARRATIVE_VARIABLES.md` section 2.6).

### 4.6 World environment flow (SYS-06)

1. The world environment loads the scene kit piece named by the scene. Kit pieces are reused across scenes with different lighting, people, and props (GAMEPLAY_DESIGN section 9.1).
2. Time of day, weather, and lighting are set per scene from data. The save record stores the scene, not the weather state, unless a story flag depends on it.
3. Interactables send events to the narrative runner through the same effect format as dialogue.
4. Doors that a scene keeps closed are scripted. The game explains the closure in the world (a shutter, a locked office, a crowd).

### 4.7 Audio flow (SYS-07)

1. Every sound is referenced by ID through the cue table (section 5.10).
2. Music is driven by scene tags. Music ducks under dialogue. Water and wind never mask dialogue. Water drops 4 to 6 dB under a speaking voice (AUDIO_BIBLE section 4).
3. The grief passage after Nafees is lost uses room tone and distant sea. Music enters only in its final form (AUDIO_BIBLE section 1.2).
4. Pausing keeps ambient audio and radio playing by default. Recordings stop on pause. Both are settings (ACCESSIBILITY section 9, item 4).

### 4.8 Cinematic flow (SYS-08)

1. A cinematic block refers to a shot list (section 5.7).
2. The cinematic runner disables gameplay input, enables letterbox if the setting allows, and plays the shots in order.
3. Scene skip (skip-to-read) shows the scene's text form and then gives the same choices. It never skips a decision, a required memory's content, or a required line of information (ACCESSIBILITY section 10). This is a different feature from the visual skip of a cinematic. Both are separate settings.

### 4.9 UI flow (SYS-09)

1. The UI reads the settings record (section 5.9) and applies it to every presentation system.
2. The HUD has at most three elements: the interaction prompt, the objective line, and the unread indicator. The campaign HUD layer is separate from the deathmatch HUD in `hud.js`, so no combat indicator appears in campaign scenes (USER_INTERFACE section 11).
3. No element shows a timer, a countdown, a score, or a variable value. No notification uses red or warning styling.
4. Menus are text-based: Title, Pause, Settings, Save slots, Journal, and Chapters (replay in current state, past decisions not changed).

### 4.10 Geographic flow (SYS-10)

1. The loader reads the layer manifest (section 5.8) and loads only the layers for the active area.
2. Each area carries a coverage status (VERIFIED, PARTIALLY VERIFIED, UNVERIFIED, MISSING, OUTDATED) and a sensitive-site flag. The UI displays the status of any area it names. An area below VERIFIED is never presented as verified.
3. The design layer is applied over the source layer at load time. The runtime and the gameplay tools never write to a source file.
4. Attribution text for ODbL-derived data is written to the credits and to the in-game map-data panel (`MAP_LICENSE_AND_ATTRIBUTION.md` section 3).

### 4.11 Localisation flow (SYS-11)

1. Every player-facing string is keyed in the string table. Subtitles, transcripts, menus, Journal text, and text-to-speech read from the same table.
2. The subtitle language setting selects English, Bangla, or both (Bangla line with English beneath). The default is English subtitles. The "both" mode is the default for players who choose Bangla as their reading language (ACCESSIBILITY section 2.3).
3. Bangla text must render with correct conjunct forms. The font must be checked by Engineering before the layout is locked (UNVERIFIED).

## 5. Data formats

All formats are UTF-8 JSON with a `schema` field and a `version` field.

### 5.1 Dialogue file and line IDs

ID pattern: `<CHAPTER>.<SCENE>.<LINE>`, for example `CH02.S003.L012`. Chapter codes: `PRO`, `CH01` to `CH07`, and ending codes `END_A`, `END_B`, `END_C`. Scene and line codes are three digits. IDs are never reused.

Speaker codes: `MONTASIR`, `NAFEES`, `HEBA`, `AHANAF`, `TAISIR`. Other speakers use `NPC.<code>`. Radio speakers use a channel code (`UNIT_NET` or `CIVIL_NET`). The recording speaker is `RECORDING`. Unknown speakers use `UNKNOWN`.

Example (the text is a format example and is not approved script; text is keyed and lives in the string table):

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
      "channel": "UNIT_NET",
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
        { "var": "TEAM_BOND", "op": ">=", "value": 4 }
      ],
      "effects": [
        { "op": "add", "var": "TEAM_BOND", "value": -1 }
      ]
    }
  ]
}
```

The variable and threshold in the second line are format examples. The actual conditions come from the Narrative Director's files.

### 5.2 Variable store schema

The persistent variables use the exact canon names. Ranges and starting values come from `NARRATIVE_VARIABLES.md` (design targets, to be playtested).

```json
{
  "schema": "lsc.vars",
  "version": 1,
  "scalars": {
    "TRUST":           { "type": "int", "min": 0, "max": 10, "start": 5 },
    "ACCOUNTABILITY":  { "type": "int", "min": 0, "max": 10, "start": 1, "monotonic": "non-decreasing" },
    "TEAM_BOND":       { "type": "int", "min": 0, "max": 10, "start": 6 },
    "CIVILIAN_TRUST":  { "type": "int", "min": 0, "max": 10, "start": 5 },
    "TRUTH_DISCLOSED": { "type": "int", "min": 0, "max": 10, "start": 0, "derived": true }
  },
  "relationships": {
    "type": "int", "min": -3, "max": 3,
    "start": {
      "AHANAF|HEBA": 0, "AHANAF|MONTASIR": 2, "AHANAF|NAFEES": 2, "AHANAF|TAISIR": 1,
      "HEBA|MONTASIR": 0, "HEBA|NAFEES": 1, "HEBA|TAISIR": 0,
      "MONTASIR|NAFEES": 3, "MONTASIR|TAISIR": 0, "NAFEES|TAISIR": 1
    }
  },
  "chapter": "PRO"
}
```

**Rules.**

- Values are clamped at the range ends on every write. Every write is recorded in the save record (`NARRATIVE_VARIABLES.md` section 1, rule 3).
- ACCOUNTABILITY is non-decreasing. The runtime rejects any write that lowers it.
- Pair keys are unordered pairs in alphabetical order, joined with `|`. The ten keys are the complete set. Surnames never imply a relation (DEC-005 default: no relation).
- TRUTH_DISCLOSED is derived, not typed. It is recomputed on each write that affects an input. It is the sum of four named terms, clamped once at the end:
  - E (exposure): 4 if the current chapter is CH06 or later, otherwise 0.
  - S (stance): NAMED 3, UNIT 2, DEFLECTED 0, SILENT 0, and 0 while FORWARD_STANCE is unset.
  - P (privacy): 3 if AHANAF_PRIVACY is EXPOSED, otherwise 0.
  - Q (queue): 1 if QUEUE_STATE is PUBLISHED, otherwise 0.
  - TRUTH_DISCLOSED = min(10, E + S + P + Q).

  Source: `NARRATIVE_VARIABLES.md` sections 2.5 and 4. The formula is specified by SYSTEM_REQUIREMENTS REQ-029 and tested by REQ-175.
- The variable values are never shown to the player (`PLAYER_SYSTEMS.md` section 8.1). The QA build may show them.

### 5.3 Flags

Flags are discrete states. They are not persistent variables and are listed here because the resolver reads them.

```json
{
  "schema": "lsc.flags",
  "version": 1,
  "flags": {
    "FORWARD_STANCE":      { "values": ["NAMED", "UNIT", "DEFLECTED", "SILENT"], "start": null },
    "AHANAF_PRIVACY":      { "values": ["KEPT", "EXPOSED"], "start": "KEPT", "undecided_marker": true },
    "PRIVATE_CONFESSION":  { "values": ["FULL", "PARTIAL", "DENIED", "SILENT"], "start": null },
    "SELF_CHECK":          { "values": ["TRUE", "FALSE"], "start": null },
    "NAFEES_HANDLING":     { "values": ["SHARED", "OFFICIAL", "SOLITARY", "UNSPOKEN"], "start": null },
    "QUEUE_STATE":         { "values": ["PUBLISHED", "HELD", "REFERRED", "HEBA_INDEPENDENT"], "start": null },
    "CALLER_UNANSWERED":   { "values": ["TRUE", "FALSE"], "start": "FALSE" },
    "QUEUE_SILENCE":       { "values": ["TRUE", "FALSE"], "start": "FALSE" },
    "NOTE_HELD":           { "values": ["TRUE", "FALSE"], "start": "FALSE" },
    "RECORDING_FORWARDED": { "values": ["TRUE"], "start": "FALSE", "set_by": "CH02 scripted event" }
  }
}
```

`RECORDING_FORWARDED` is a scripted canon event and is not a player choice in this format. Whether the forwarding has a player-facing decision is an open item for the Narrative Director (section 10).

### 5.4 Decision definition and record

Each decision carries the eight fields required by CANON_BRIEF section 5: situation, options, immediate consequence, long-term consequence, affected characters, variable changes, mission changes, and ending influence. The definition holds the mechanical fields. The prose fields are referenced by key.

```json
{
  "schema": "lsc.decision",
  "version": 1,
  "id": "MAJ-04",
  "chapter": "CH06",
  "situation_key": "maj04.situation",
  "affected": ["MONTASIR", "TAISIR", "HEBA", "AHANAF"],
  "deferrable": false,
  "options": [
    {
      "id": "NAMED",
      "text_key": "maj04.a",
      "requires": [],
      "gate": { "var": "ACCOUNTABILITY", "op": ">=", "value": 5, "on_fail": { "record_as": "UNIT", "status": "stopped_short" } },
      "effects": [
        { "op": "add", "var": "TRUST", "value": 2, "extra_if": { "flag": "PRIVATE_CONFESSION", "value": "DENIED", "extra": -1 } },
        { "op": "add", "var": "CIVILIAN_TRUST", "value": -2 },
        { "op": "add", "var": "ACCOUNTABILITY", "value": 1 },
        { "op": "set_flag", "flag": "FORWARD_STANCE", "value": "NAMED" }
      ],
      "mission_changes": ["MAJ04_OFF_OPERATIONAL_MORNING"],
      "next": "CH06.S008"
    },
    {
      "id": "UNIT",
      "text_key": "maj04.b",
      "requires": [],
      "effects": [
        { "op": "add", "var": "TRUST", "value": 1 },
        { "op": "add", "var": "CIVILIAN_TRUST", "value": -1 },
        { "op": "set_flag", "flag": "FORWARD_STANCE", "value": "UNIT" }
      ],
      "next": "CH06.S008"
    },
    {
      "id": "DEFLECTED",
      "text_key": "maj04.c",
      "requires": [],
      "effects": [
        { "op": "add", "var": "TRUST", "value": -2, "extra_if": { "flag": "PRIVATE_CONFESSION", "value": "FULL", "extra": -1 } },
        { "op": "add", "var": "CIVILIAN_TRUST", "value": -2 },
        { "op": "set_flag", "flag": "FORWARD_STANCE", "value": "DEFLECTED" }
      ],
      "next": "CH06.S008"
    }
  ],
  "silence": { "text_key": "maj04.silence", "record_as": "SILENT", "effects": [
    { "op": "add", "var": "TRUST", "value": -1 },
    { "op": "add", "var": "CIVILIAN_TRUST", "value": -1 },
    { "op": "set_flag", "flag": "FORWARD_STANCE", "value": "SILENT" }
  ] },
  "ending_influence": ["resolver R1", "resolver R2", "resolver R5"]
}
```

The values above reproduce the writes in `NARRATIVE_VARIABLES.md` section 5 for MAJ-04. The `extra_if` field adds the stated amount when the named flag has the stated value. It is part of this format and is evaluated before the clamp. Option UNIT is abbreviated, and the full definition is in the Narrative files.

**Gate and stopped-short rule.** A gate that fails does not block the option. It records the option under the stated fallback, and the scene shows Montasir stopping mid-sentence. The player is not told the threshold (DECISION_SYSTEM section 6, MAJ-04).

**Deferral.** `deferrable: true` adds a "Decide later" option, which sets the decision to Deferred in the Journal. A later scene names the character who resolves it.

**Decision record.** Appended when a choice, silence, or deferral is recorded:

```json
{
  "schema": "lsc.decision_record",
  "version": 1,
  "decision": "MAJ-04",
  "outcome": "UNIT",
  "status": "stopped_short",
  "scene": "CH06.S007",
  "game_time_s": 1843.2,
  "vars_before": { "TRUST": 4, "ACCOUNTABILITY": 4, "CIVILIAN_TRUST": 5 },
  "vars_after": { "TRUST": 5, "ACCOUNTABILITY": 4, "CIVILIAN_TRUST": 4 },
  "flags_set": { "FORWARD_STANCE": "UNIT" }
}
```

Records are append-only. A later decision that changes an earlier outcome adds a new record and does not edit the old one.

### 5.5 Ending resolver

The resolver is evaluated once, after MAJ-06 at the end of CH07. The rules are applied in order and are total. The first matching rule wins. Source: `ENDINGS.md` section 1.2.

```json
{
  "schema": "lsc.endings",
  "version": 1,
  "evaluated_at": "CH07.after_MAJ06",
  "rules": [
    { "id": "R1", "when": [ { "flag": "FORWARD_STANCE", "op": "==", "value": "NAMED" } ], "ending": "END_A" },
    { "id": "R2", "when": [ { "flag": "FORWARD_STANCE", "op": "==", "value": "UNIT" }, { "flag": "AHANAF_PRIVACY", "op": "==", "value": "KEPT" }, { "var": "TEAM_BOND", "op": ">=", "value": 3 } ], "ending": "END_B" },
    { "id": "R3", "when": [ { "flag": "FORWARD_STANCE", "op": "==", "value": "UNIT" }, { "flag": "AHANAF_PRIVACY", "op": "==", "value": "KEPT" }, { "var": "TEAM_BOND", "op": "<=", "value": 2 } ], "ending": "END_C" },
    { "id": "R4", "when": [ { "flag": "FORWARD_STANCE", "op": "==", "value": "UNIT" }, { "flag": "AHANAF_PRIVACY", "op": "==", "value": "EXPOSED" } ], "ending": "END_C" },
    { "id": "R5", "when": [ { "flag": "FORWARD_STANCE", "op": "in", "value": ["DEFLECTED", "SILENT"] } ], "ending": "END_C" }
  ]
}
```

The build validates that the rules cover every combination of FORWARD_STANCE, AHANAF_PRIVACY, and TEAM_BOND. A gap fails the build. The engine never produces a state outside END_A, END_B, or END_C.

### 5.6 Character table

```json
{
  "schema": "lsc.characters",
  "version": 1,
  "characters": [
    { "id": "MONTASIR", "name": "Montasir Mustafa", "age": 24, "role_key": "role.montasir", "status_default": "ACTIVE", "callsign_key": "call.montasir" },
    { "id": "NAFEES",   "name": "Nafees Abrar",     "age": 25, "role_key": "role.nafees",   "status_default": "ACTIVE", "callsign_key": "call.nafees" },
    { "id": "HEBA",     "name": "Dr Heba",          "age": 27, "role_key": "role.heba",     "status_default": "ACTIVE", "callsign_key": null },
    { "id": "AHANAF",   "name": "Ahanaf Abrar",     "age": 24, "role_key": "role.ahanaf",   "status_default": "ACTIVE", "callsign_key": "call.ahanaf", "scripted_status": [ { "chapter": "CH02", "status": "MISSING" }, { "chapter": "CH06", "status": "FOUND" } ] },
    { "id": "TAISIR",   "name": "Taisir Mustafa",   "age": 29, "role_key": "role.taisir",   "status_default": "ACTIVE", "callsign_key": "call.taisir" }
  ]
}
```

Status values: `ACTIVE`, `MISSING`, `LOST`, `FOUND`. Nafees's change to LOST is scripted in CH05.

The `callsign_key` and `role_key` values are format examples. A search of `02_CHARACTER_BIBLE` for "callsign" and "call sign" found no matches, so the Character Bible defines no callsigns. Whether callsigns exist is a Character Director decision (section 10, item 6).

Taisir Mustafa is a woman (CANON_BRIEF section 3). No field in this table, and no text generated from it, implies otherwise.

### 5.7 Cinematic shot list

```json
{
  "schema": "lsc.shots",
  "version": 1,
  "scene": "CH07.END",
  "letterbox": true,
  "skippable_visual": true,
  "shots": [
    { "id": "CH07.END.S001", "camera_ref": "CAM.PATENGA.WIDE_DAWN", "duration_s": 12.0, "transition_in": "fade", "audio": ["amb_coast_dawn"], "dialogue": [] },
    { "id": "CH07.END.S002", "camera_ref": "CAM.PATENGA.CLOSE_MONTASIR", "duration_s": 8.5, "transition_in": "cut", "audio": [], "dialogue": ["CH07.S010.L003"] }
  ]
}
```

Camera references name rigs in the scene. The shot IDs and durations are format examples. No shot is approved until the Animation Director and the Creative Director sign the storyboard.

### 5.8 Geographic layer manifest

```json
{
  "schema": "lsc.geo_manifest",
  "version": 1,
  "area": "PATENGA_COAST_SLICE",
  "status": "PARTIALLY VERIFIED",
  "source_layers": [
    {
      "id": "GEO.SRC.NOMINATIM.POINTS.PATENGA",
      "source": "OpenStreetMap via Nominatim point records (ODbL 1.0)",
      "source_date": "2026-12-06",
      "licence_record": "LIC-PENDING",
      "coverage": "PARTIALLY VERIFIED",
      "sensitive": false,
      "immutable": true
    }
  ],
  "design_layers": [
    { "id": "GEO.DES.PATENGA.ADJUST_01", "base": "GEO.SRC.NOMINATIM.POINTS.PATENGA", "change_log": "DEC-PENDING" }
  ],
  "ambient_only_sites": []
}
```

`LIC-PENDING` and `DEC-PENDING` are deliberate failure-state examples. The validator rejects them: no licence record means no import (`ASSET_PIPELINE.md` section 8, step 3), and no decision reference means no design-layer change. The area is PARTIALLY VERIFIED because the Nominatim records are point records and the road and building layers are not yet obtained (`MAP_DATA_SOURCES.md` section 2). The Patenga slice choice is pending DEC-006 (CANON_BRIEF) and is tracked as OD-05 in the production plan.

Google-derived sources are rejected by the validator (ASSET_PIPELINE section 8, step 6).

### 5.9 Settings record

```json
{
  "schema": "lsc.settings",
  "version": 1,
  "subtitles": {
    "size_step": 2,
    "size_steps_total": 4,
    "background": "solid",
    "speaker_labels": true,
    "language": "en",
    "reading_time_scale": 1.0,
    "auto_advance": true
  },
  "motion": { "camera_sway": true, "camera_shake_scale": 1.0, "memory_reduced_form": false, "letterbox": true, "cinematic_visual_skip": true },
  "flash": { "limit_per_second": 3, "limit_enabled": true },
  "content": { "warnings": "full", "gentler_forms": true, "audio_description": false },
  "tts": { "enabled": false, "read": ["messages", "transcripts", "captions", "journal"], "rate": 1.0 },
  "pause": { "ambient_continues": true, "recordings_stop": true },
  "assist": { "exploration": false, "reading": false, "interaction": false, "quiet_hour_objective": "hidden" },
  "input": { "remap": {}, "hold_to_toggle": {}, "swap_confirm_cancel": false, "bindings_per_action": 2 },
  "language_ui": "en"
}
```

Settings are stored under a key that is separate from campaign progress, so resetting progress keeps them (SYSTEM_REQUIREMENTS REQ-052). `subtitles.language` accepts `en`, `bn`, or `bn_en`. The default for players who choose Bangla as their reading language is `bn_en` (ACCESSIBILITY section 2.3). Those players set it themselves. The default for everyone else is `en`.

### 5.10 Cue table (summary)

Each cue has an ID, a file reference, a bus, a loop flag, a ducking rule, and an optional source-licence reference. Example IDs: `amb_coast_dusk`, `vo_taisir_ch02_s003_l001`, `rad_squelch_unit_net`. The cue table is validated by the asset pipeline (`ASSET_PIPELINE.md` section 8).

## 6. Save system detail

### 6.1 Contents and slots

The GDD defines two save kinds (`PLAYER_SYSTEMS.md` section 9). Both use the same record format.

**Checkpoints (automatic).** One is written at the start of every scene. A checkpoint is never written during a decision prompt, so the checkpoint for a decision is the one written at scene start. The three most recent checkpoints are kept, so a player who loads one twice still has a valid restore point. A checkpoint contains:

- chapter, scene, and position
- scene state (who is present, which civilian is waiting)
- Keepsakes (up to six IDs)
- the variable store, flags, and character statuses
- decision records and any open or Deferred decisions
- phone state: thread read states, Source Check results, Revised marks
- the chapter-local flags, which reset at chapter end unless a mission document says otherwise

**Manual slots.** Three slots, available only at scene breaks, never inside the final scene of a chapter (`PLAYER_SYSTEMS.md` section 9). A slot stores the same state as a checkpoint plus a chapter name and scene name for the slot list.

**Settings.** Stored separately (section 5.9).

Storage key format: `lsc.v1.<kind>.<slot>`, for example `lsc.v1.ckpt.1` or `lsc.v1.manual.2`. The existing campaign key `fsg.vanguard.campaign6` is not reused (VERIFIED: `campaign.js` line 9; `PLAYER_SYSTEMS.md` section 9).

### 6.2 Integrity

- The checksum detects accidental corruption and truncation. It is not a defence against a player who edits their own save, and the studio makes no tamper-proofing claim.
- Writes go to a temporary key first, then replace the slot. An interrupted write leaves the previous record intact.
- Before an automatic checkpoint overwrites the oldest of the three, the record is kept until the new write succeeds.
- The save writer returns success or failure. The UI shows a failure. The existing wrapper in `games/vanguard/js/game.js` (lines 7 to 8) discards every error. The campaign must not copy that pattern (VERIFIED).
- "Save corruption triggers a message with the option to restore the previous checkpoint. The game never starts a new campaign silently" (`PLAYER_SYSTEMS.md` section 9).

### 6.3 Migration

Each record carries a schema version. A loader migrates older records one step at a time. A record with a newer version than the loader supports is refused and is not overwritten.

### 6.4 Known gap in the existing code

Save failures in `games/vanguard/js/game.js` are discarded silently. This is recorded as a requirement for the new save system. This document does not modify the existing file, because changes to `games/` need an approved task (CANON_BRIEF section 0).

## 7. Reuse and replacement assessment

| Existing element | Verified location | Decision | Reason |
|---|---|---|---|
| Promise-based script helpers (`say`, `wait`, `card`) | `narrative.js` lines 21 to 58 | Reuse the pattern | Matches the scene-by-scene authoring the GDD describes (GAMEPLAY section 9). ASSUMPTION: Engineering confirms reuse. |
| Timed moral decisions, time dilation, tunnel vision | `narrative.js` (decision code) | Disable for the campaign | The GDD has no decision timers (GAMEPLAY section 9). ASSUMPTION: disabling it does not affect the deathmatch. |
| Psyche and Guilt matrix (`S.psyche`) | `narrative.js` lines 9 to 17 | Replace | Its fields (guiltLevel, civilianCasualties, squadTrust, brokenVows) are not the canon variables. |
| Subtitle and radio caption overlay | `narrative.js` lines 47 to 80 | Reuse the layout, restyle it | The GDD needs four sizes and three backgrounds (ACCESSIBILITY section 2). Timing model review needed (USER_INTERFACE section 11). |
| Campaign level code | `campaign.js` | Replace for the campaign | Box-built levels (F7). The campaign uses the Chattogram geography. |
| Save key and wrapper | `game.js` lines 7 to 8; `campaign.js` line 9 | Replace | Silent failure and a key that belongs to another story. |
| Audio code | `audio.js` | Evaluate | Procedural sound may serve interface sounds. The GDD needs cue-driven dialogue, music, and recording playback. |
| Speech path | `audio.js` | Evaluate | English voices only. Bangla availability is UNVERIFIED (ACCESSIBILITY section 6). |
| HUD | `hud.js` | Separate campaign layer | Combat HUD elements must not appear in campaign scenes (USER_INTERFACE section 11). |
| Deathmatch modules (`weapons.js`, `bots.js`, `net.js`, `voice.js`) | `games/vanguard/js/` | Not used by the campaign | Deathmatch only. The campaign has no firing (GAMEPLAY section 6.3, ASSUMPTION for owner confirmation). |

## 8. Scale and content volume

Scope (revised 2026-12-06, see `REVISION_LOG.md`): the production scope is the full screenplay, 110 scene blocks in `03_SCREENPLAY/` across 12 mission units. The prototype and vertical slice is the Prologue plus Chapter 01, 24 scene blocks. The gameplay design (GAMEPLAY section 9.1) now uses the 110-block count. The earlier estimate of about 40 authored scenes, and the about 10 memory sequences and the Mission 0 and Mission 5 variants, are not counted in the 110. The CPO scope decision that records this is not yet made (SYSTEM_REQUIREMENTS section 10, item 12). Scene volume is the top feasibility question. The architecture supports the scale through data, not through code:

- scene kit pieces are reused, and a scene refers to a kit piece by ID
- a dialogue file holds one scene's lines, so a writer can edit one scene without touching the runtime
- the gentler form of each marked scene is a separate scene with the same decision and effect IDs (ACCESSIBILITY section 7, item 4)

The cut order in GAMEPLAY section 9.1 is an architectural input. Cuts remove data and kit pieces. They do not remove the variables, the required decisions, or the beach.

### 8.1 Finale hooks (CANON_BRIEF section 5.0; SYSTEM_REQUIREMENTS REQ-209 to REQ-214)

These are data hooks only. They are production-scope items (CH07).
- **Scripted event.** The Patenga surge is a scripted event in the CH07 scene script. It has no input branch and reads no ending variable (REQ-209).
- **Transition.** The cut to black is a transition type in the shot-list data (section 5.7), with its own shot ID. The shot-list schema must reject any shot tagged as showing a body or injury (REQ-210, REQ-211).
- **Signal log card.** The card is a data record with four entries. Each entry has an index (1 to 4) and a status of `confirmed_loss` or `position_not_confirmed`. The record has no name field, and the game does not map an entry to a character (REQ-212).
- **Ending coda.** The finale is not branched. The ending coda is selected by the resolver (section 5.5) and changes only the record (REQ-213).

## 9. Non-functional architecture constraints

- **Pause-safe timing.** Timers and windows run on game time. Pausing stops them (section 4.3).
- **No blocking on assets.** A missing voice clip, texture, or layer degrades presentation and is logged. It never blocks a scene or a save.
- **Deterministic story.** Given the same save and the same choices, the variable store, flags, and ending are the same. Randomness is allowed only in presentation (radio glitch effects, AUDIO_BIBLE section 1.3).
- **Content as data.** Story text, the character table, decisions, and the resolver are data. A content change does not require a code change.
- **Offline.** The campaign makes no network request during play (section 1, principle 9).
- **Privacy.** No personal data is stored. Logs record identifiers and error types, not text the player wrote (the campaign has no text input).
- **Accessibility.** Every setting in section 5.9 is reachable from the title menu or the pause menu, and the first screen after the title offers subtitle and motion settings (ACCESSIBILITY section 1, principle 5).

## 10. Open items and decisions

| # | Item | Owner | Status |
|---|---|---|---|
| 1 | Engine choice (LST-TSK-047, OD-13) | Owner, with a DEC ID from the CEO | OPEN |
| 2 | Browser build requirement (DEC-004; OD-03 in the production plan) | Owner | OPEN |
| 3 | Vertical-slice area (DEC-006; OD-05) | Owner, with geographic research | OPEN |
| 4 | Whether the forwarding has a player-facing choice (`RECORDING_FORWARDED`) | Narrative Director | OPEN |
| 5 | Content of ASSUMPTION A-1 (Ahanaf's private reason), which MAJ-05 needs | Narrative Director and Owner | OPEN |
| 6 | Callsigns: the Character Bible defines none (a search found no match). Decide whether callsigns exist, then replace the `callsign_key` format examples | Character Director | OPEN |
| 12 | Traceability: `10_PRODUCTION/DEPENDENCY_MATRIX.md` expects `ENGINE_DECISION.md`, `NARRATIVE_SYSTEMS.md`, `RUNTIME_SPEC.md`, and `BUDGETS.md` in this folder. This folder holds `GAME_ENGINE_EVALUATION.md`, `TECHNICAL_ARCHITECTURE.md` (covering narrative systems and runtime), `SYSTEM_REQUIREMENTS.md`, and `ASSET_PIPELINE.md`. Nothing covers `BUDGETS.md`. Names are not changed here, because that is a COO traceability decision. | COO (traceability) | OPEN |
| 7 | Numeric values in NARRATIVE_VARIABLES (design targets) | Creative Director, after playtest | PENDING |
| 8 | Hash function for the save checksum | Backend Programmer (WRK-ENG-03) | PENDING implementation |
| 9 | Bangla scope and font (ACCESSIBILITY section 12) | Owner and Graphics Director | OPEN |
| 10 | Mapping of the Psyche fields in the old campaign to canon variables | Creative Director and Engineering, logged in the Decision Register | NOT STARTED. The GDD says the mapping must be logged. |
| 11 | Decision IDs DEC-003 to DEC-006 and publication D-007 | CEO | NOT PRESENT in the Decision Register (VERIFIED). The register uses D-0xx numbering. |

## 11. Status

This architecture is a proposal. It is not approved and is not COMPLETE. The design sources it relies on are UNDER REVIEW. It goes to QA for independent review against Gates 1 to 6 (`GAME_STUDIO/MANAGEMENT/QUALITY_GATES.md`) and then to the CTO for approval. No system is implemented until an assignment is given (constitution section 6).
