# SYSTEM REQUIREMENTS — LAST SIGNAL: CHATTOGRAM

**Document:** 09_TECHNICAL_DESIGN / SYSTEM_REQUIREMENTS
**Owner:** Engineering Director (DIR-08), under the CTO (EX-02)
**Status:** DRAFT, UNDER REVIEW. Not approved. Not COMPLETE.
**Task-board ID:** Not assigned.
**Architecture:** `TECHNICAL_ARCHITECTURE.md` (system IDs SYS-01 to SYS-15 used below)
**Engine:** Not chosen. See `GAME_ENGINE_EVALUATION.md` (DEC to be assigned).

---

## 1. How to read this document

- **Requirement IDs** run REQ-001 onward. IDs are stable. A retired requirement is marked RETIRED and never reused.
- **Tag** is REQUIRED (needed for the vertical slice and the full game) or OPTIONAL (valuable, deferrable, or dependent on an open owner decision).
- **Source** names the canon or design document the requirement comes from. The gameplay design document `LAST_SIGNAL_CHATTOGRAM/04_GAMEPLAY/` does not exist yet (PENDING, VERIFIED by glob on 2026-12-06). Where a requirement depends on that document, the source says `GDD PENDING` and the requirement is also marked ASSUMPTION in its text.
- **TARGET** values are goals to be measured. They are not achieved values. No target in this document has been measured.
- **ESTIMATE** values are engineering estimates, not measurements. They are replaced by spike measurements (see `GAME_ENGINE_EVALUATION.md` section 7).
- **Canon** means `CANON_BRIEF.md`. Section numbers refer to that file.

## 2. Functional requirements

### 2.1 Narrative and story structure (SYS-01)

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-001 | REQUIRED | SYS-01 | The campaign shall present a prologue and seven chapters in canon order: PRO, CH01 to CH07. | Canon §4 |
| REQ-002 | REQUIRED | SYS-01 | Canon chapter names shall be stored as data and displayed exactly: THE FIRST DAY, THE STATIC, UNVERIFIED, NAMES ON THE LIST, THE HUMAN QUEUE, THE QUIET HOUR, THE SOURCE, THE LAST SIGNAL. | Canon §4 |
| REQ-003 | REQUIRED | SYS-01 | The narrative runner shall execute scene blocks in order and resume at the last completed block after a restore. | Canon §5; architecture §4.1 |
| REQ-004 | REQUIRED | SYS-01 | Ending selection shall use an ordered data rule table with a mandatory fallback. A build without a fallback shall fail. | Canon §5 |
| REQ-005 | REQUIRED | SYS-01 | The forwarding of the fabricated recording shall be a scripted event in CH02, and the flag RECORDING_FORWARDED shall be set by it. Whether it is also a player choice is ASSUMPTION pending Narrative Director review. | Canon §2 |
| REQ-006 | REQUIRED | SYS-01 | The fabricated recording shall be exposed and Ahanaf shall be found alive in CH06. | Canon §4 CH06 |
| REQ-007 | REQUIRED | SYS-01 | Nafees Abrar shall be lost in CH05 while helping civilians. The loss shall be presented through dialogue, radio, and absence. | Canon §3, §4 CH05 |
| REQ-008 | REQUIRED | SYS-01 | Death shall not be depicted graphically. Build validation shall flag any CH05 scene data containing graphic-violence tags. | Canon §3 Nafees |
| REQ-009 | REQUIRED | SYS-01 | The closing question "When the war ends, who takes responsibility for the stories it leaves behind?" shall appear as canon text at the end of CH07. | Canon §4 CH07 |
| REQ-010 | REQUIRED | SYS-01 | The primary setting of CH07 shall be Patenga Sea Beach. | Canon §4 CH07 |
| REQ-011 | REQUIRED | SYS-01 | Each of Ending A (THE TRUTH), Ending B (THE BROTHERHOOD), and Ending C (THE SILENCE) shall be reachable in a build. | Canon §5 |
| REQ-012 | REQUIRED | SYS-01 | The story shall contain no villain who explains the whole crisis. The build data shall contain no single-mastermind flag or character. | Canon §2 |
| REQ-013 | REQUIRED | SYS-01 | The campaign shall be single-player and shall not require a network connection to play. | Canon §1 |

### 2.2 Dialogue (SYS-02)

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-014 | REQUIRED | SYS-02 | Every dialogue line shall have a stable ID in the form CHAPTER.SCENE.LINE, unique across the project. The build shall validate uniqueness. | Architecture §5.1 |
| REQ-015 | REQUIRED | SYS-02 | Dialogue lines with conditions shall play only when every condition is true. | Architecture §4.2 |
| REQ-016 | REQUIRED | SYS-02 | Every spoken line shall show a subtitle that identifies the speaker. | Accessibility, §4 of this document |
| REQ-017 | REQUIRED | SYS-02 | A missing voice clip shall not stall dialogue. The subtitle shall still show and the failure shall be logged. | Architecture §4.2 |
| REQ-018 | REQUIRED | SYS-02 | Radio lines shall use a presentation distinct from voice lines (band filter and squelch cue). The text and meaning shall not change. | Canon §1 (radio is the premise's communication theme); GDD PENDING |
| REQ-019 | REQUIRED | SYS-02 | Dialogue text shall be original. Build validation shall reject text that matches a pre-supplied list of excluded passages supplied by the Narrative Director. | Canon §0 rule 3 |
| REQ-020 | REQUIRED | SYS-02 | Humorous lines shall be marked with a tone tag. Build validation shall reject a humorous tag in any scene marked tragic. | Canon §0 rule 6 |
| REQ-021 | REQUIRED | SYS-02 | Dialogue shall be able to depict characters disagreeing with the protagonist. The data format shall support opposing lines in the same scene. | Canon §0 rule 6 |
| REQ-022 | OPTIONAL | SYS-11 | Subtitles and interface text shall be available in Bangla in addition to the primary language. The primary language is an owner decision. | Canon §1 (authentic Bangladeshi identity); owner decision |
| REQ-023 | OPTIONAL | SYS-02 | Dialogue voice variants in Bangla shall be supported as an alternative to English voice clips. | Canon §1; owner decision |

### 2.3 Branching decisions and variables (SYS-03)

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-024 | REQUIRED | SYS-03 | The campaign shall include at least three major decisions that change the outcome. | Canon §5 |
| REQ-025 | REQUIRED | SYS-03 | Each major decision shall change at least one persistent variable and one downstream scene or ending weight. Cosmetic-only decisions shall fail review. | Canon §5 |
| REQ-026 | REQUIRED | SYS-03 | Each decision definition shall carry the eight fields: situation, options, immediate consequence, long-term consequence, affected characters, variable changes, mission changes, and ending influence. | Canon §5 |
| REQ-027 | REQUIRED | SYS-03 | The persistent variables TRUST, ACCOUNTABILITY, TEAM_BOND, CIVILIAN_TRUST, TRUTH_DISCLOSED, and CHARACTER_RELATIONSHIPS shall exist with exactly these names. No alias shall be used. | Canon §5 |
| REQ-028 | REQUIRED | SYS-03 | A decision's effects shall apply as one atomic transaction. A partial application shall not be possible. | Architecture §4.3 |
| REQ-029 | REQUIRED | SYS-03 | Decision records shall be append-only and use game time, so that pausing does not change them. | Architecture §5.3 |
| REQ-030 | REQUIRED | SYS-03 | Timed decisions shall pause with the game and show a visible countdown. Timeout shall select a documented default option. | GDD PENDING; ASSUMPTION for the default-option rule |
| REQ-031 | REQUIRED | SYS-03 | Variable ranges and numeric defaults shall be set by the Narrative Director and recorded in the decision register. Engineering shall not hard-code them. | Constitution §3 rule 4; architecture §5.2 |
| REQ-032 | REQUIRED | SYS-03 | The relationship between two characters shall be stored only in CHARACTER_RELATIONSHIPS. Kinship shall not be inferred from shared surnames. | Canon §3 surnames; DEC-005 default |
| REQ-033 | OPTIONAL | SYS-03 | A pause-menu log shall list the player's past decisions and their recorded consequences. | GDD PENDING; ASSUMPTION |

### 2.4 Save system (SYS-04)

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-034 | REQUIRED | SYS-04 | An automatic checkpoint shall be written at each completed narrative block and at each decision. | Architecture §4.4 |
| REQ-035 | REQUIRED | SYS-04 | The campaign shall provide three manual save slots and one automatic slot, plus one backup record. The slot count is ASSUMPTION pending GDD. | GDD PENDING |
| REQ-036 | REQUIRED | SYS-04 | Every save write shall return success or failure. A failure shall be shown to the player. Silent discard of write errors is not permitted. | Architecture §6.4; `games/vanguard/js/game.js` lines 7-8 (VERIFIED) |
| REQ-037 | REQUIRED | SYS-04 | A save record shall carry a checksum. A failed checksum on load shall offer the backup record. | Architecture §6.2 |
| REQ-038 | REQUIRED | SYS-04 | Writes shall use a temporary key or file before replacing the slot, so that an interrupted write leaves the previous slot intact. | Architecture §6.2 |
| REQ-039 | REQUIRED | SYS-04 | Save records shall carry a schema version. An older record shall migrate. A newer record shall be refused without being overwritten. | Architecture §6.3 |
| REQ-040 | REQUIRED | SYS-04 | The campaign storage key shall be distinct from the existing campaign key `fsg.vanguard.campaign6`. | `games/vanguard/js/campaign.js` line 9 (VERIFIED) |
| REQ-041 | REQUIRED | SYS-04 | Settings shall be stored separately from campaign progress, so that resetting progress does not reset settings. | Architecture §6.1 |
| REQ-042 | REQUIRED | SYS-04 | Restoring a save shall reproduce the same variable store and the same ending as the original play path, given the same choices. | Architecture §8 |
| REQ-043 | REQUIRED | SYS-04 | A save record shall contain game state only. It shall contain no personal data, device identifiers, or network addresses. It shall not be transmitted over a network. | Privacy; Canon §1 single-player |
| REQ-044 | OPTIONAL | SYS-04 | Players may export and import a save file in JSON form. | Owner decision |

### 2.5 Character systems (SYS-05)

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-045 | REQUIRED | SYS-05 | The five permanent characters shall be present with canon names and ages: Montasir Mustafa (24), Nafees Abrar (25), Dr Heba (27), Ahanaf Abrar (24), Taisir Mustafa (29). | Canon §3 |
| REQ-046 | REQUIRED | SYS-05 | No previous character name shall appear in any data file, UI string, or build output. Build validation shall search for a supplied list of retired names. | Canon §3 |
| REQ-047 | REQUIRED | SYS-05 | Taisir Mustafa shall be presented as a woman. Pronoun and gendered text shall be validated against the Character Bible. | Canon §3 |
| REQ-048 | REQUIRED | SYS-05 | Character status shall take one of ACTIVE, MISSING, LOST, or FOUND. Status changes shall be made only by narrative effects. | Architecture §4.5 |
| REQ-049 | REQUIRED | SYS-05 | Ahanaf Abrar shall change status from MISSING to FOUND in CH06, and the campaign shall reflect that change in dialogue and presence. | Canon §3, §4 CH06 |
| REQ-050 | REQUIRED | SYS-05 | Dr Heba shall have independent objectives and be able to trigger her own events and decisions. | Canon §3 Dr Heba |
| REQ-051 | REQUIRED | SYS-05 | Montasir Mustafa shall be the first-person narrator. Every major event shall be presented through his perception. | Canon §3 |
| REQ-052 | OPTIONAL | SYS-14 | Dialogue scenes may use facial performance playback (blendshapes or captured performance). | Owner decision; architecture SYS-14 |
| REQ-053 | REQUIRED | SYS-05 | Character records shall hold the callsign and role keys listed in the character table. Missing keys shall fail the build. | Architecture §5.5 |

### 2.6 World environment and exploration (SYS-06)

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-054 | REQUIRED | SYS-06 | The campaign shall be first-person, from the soldier's perspective. | Canon §1 |
| REQ-055 | REQUIRED | SYS-06 | The campaign shall support exploration and character interaction in the vertical-slice area. | Canon §1; GDD PENDING |
| REQ-056 | REQUIRED | SYS-06 | The vertical slice shall be set in the Patenga coastal zone, including Patenga Sea Beach and its approach. This is proposed under DEC-006 and is not confirmed. | Canon §6 DEC-006 |
| REQ-057 | REQUIRED | SYS-06 | Time of day, weather, and lighting shall be set per scene from data. | Canon §1 (cinematic); GDD PENDING |
| REQ-058 | REQUIRED | SYS-06 | Interactables shall send events to the narrative runner only through the effect format. | Architecture §4.6 |
| REQ-059 | REQUIRED | SYS-06 | Combat in the campaign shall be non-graphic and presented cinematically. No weapon-handling instruction, tactic, or attack route shall appear in any data, UI, or documentation output. | Canon §0 rule 4; Canon §6 |
| REQ-060 | REQUIRED | SYS-06 | Real sensitive sites shall appear only as ambient background. Any objective, route, or target use of such a site shall fail validation. | Canon §6 |
| REQ-061 | REQUIRED | SYS-06 | The deathmatch weapons and bot modules (`weapons.js`, `bots.js`) shall not be used for campaign combat unless a decision says so. | Architecture §7; DEC-004 assumption |

### 2.7 Audio (SYS-07)

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-062 | REQUIRED | SYS-07 | All audio shall be referenced by ID through the cue table. A missing cue shall be logged and shall not stop play. | Architecture §4.7 |
| REQ-063 | REQUIRED | SYS-07 | Music and ambience shall duck automatically under dialogue. | Architecture §4.7 |
| REQ-064 | REQUIRED | SYS-07 | An audio file shall not be imported without a provenance record. | Canon §0 rule 3; ASSET_PIPELINE.md |
| REQ-065 | REQUIRED | SYS-07 | Audio shall have independent volume controls for music, ambience, dialogue, and effects. | Accessibility, §4 of this document |
| REQ-066 | OPTIONAL | SYS-07 | Procedural audio from the existing audio module may be used for interface sounds. | `games/vanguard/js/audio.js` (VERIFIED existence); owner decision |

### 2.8 Cinematics (SYS-08)

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-067 | REQUIRED | SYS-08 | Cinematic sequences shall be defined as shot-list data with shot IDs, duration, transition, and dialogue references. | Architecture §5.7 |
| REQ-068 | REQUIRED | SYS-08 | The letterbox presentation shall be switchable per sequence. | Architecture §4.8 |
| REQ-069 | REQUIRED | SYS-08 | The visual part of a cinematic shall be skippable if the setting allows. Dialogue text shall still be delivered in the skip path. | Accessibility, §4 of this document |
| REQ-070 | REQUIRED | SYS-08 | The Patenga Sea Beach ending sequence shall play in full, with the CH07 final question as on-screen text. | Canon §4 CH07 |
| REQ-071 | OPTIONAL | SYS-08 | Designers shall have a camera-cut editor tool. | ASSUMPTION; GDD PENDING |

### 2.9 User interface (SYS-09)

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-072 | REQUIRED | SYS-09 | The HUD shall show the current objective as text, with a setting to hide it. | Architecture §4.9; GDD PENDING |
| REQ-073 | REQUIRED | SYS-09 | Decision prompts shall show each option as text, not only as colour or icon. | Accessibility, §4 of this document |
| REQ-074 | REQUIRED | SYS-09 | A content warning screen shall appear before the campaign. It shall name the themes: war, disappearance, loss, grief, and misinformation, stated without graphic description. | Canon §0 rule 6; Canon §1 emotional emphasis |
| REQ-075 | REQUIRED | SYS-09 | Input shall be remappable for all campaign actions. | Accessibility, §4 of this document |
| REQ-076 | OPTIONAL | SYS-09 | A setting shall allow timed decisions to be extended or made untimed. | Accessibility; ASSUMPTION; game design may reject |

### 2.10 Geographic environment (SYS-10)

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-077 | REQUIRED | SYS-10 | The city shall be the real Chattogram metropolitan area. No fictional city resembling it shall be built. | Canon §6 |
| REQ-078 | REQUIRED | SYS-10 | Real streets, neighbourhoods, and landmarks shall keep their real names and positions. Gameplay shall not move a landmark or straighten a street. | Canon §6 |
| REQ-079 | REQUIRED | SYS-10 | Every geographic area shall carry a coverage status: VERIFIED, PARTIALLY VERIFIED, UNVERIFIED, MISSING, or OUTDATED. An area shall be labelled VERIFIED only on evidence, never because it appears on a map. | Canon §6 |
| REQ-080 | REQUIRED | SYS-10 | Source geographic data shall be immutable. Gameplay adjustments shall be stored in a separate, labelled design layer. | Canon §6 |
| REQ-081 | REQUIRED | SYS-10 | The import pipeline shall reject any geographic layer that lacks a licence record. | Canon §6 sources; `ASSET_PIPELINE.md` |
| REQ-082 | REQUIRED | SYS-10 | The import pipeline shall reject any content derived from Google Maps, including tiles, screenshots, and traced geometry. | Canon §6, §11 |
| REQ-083 | REQUIRED | SYS-10 | Each area shall carry a sensitive-site flag. Flagged sites shall be enforced as ambient-only by validation. | Canon §6 |
| REQ-084 | REQUIRED | SYS-10 | Geographic layers shall load per active area. The whole city shall not be loaded at once. | Architecture §4.10; performance TARGETS REQ-093 and REQ-096 |
| REQ-085 | OPTIONAL | SYS-10 | Full-city traversal shall be supported beyond the vertical slice. | ASSUMPTION; owner decision after slice |

### 2.11 Platform, integration, and extensions

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-086 | OPTIONAL | SYS-13 | The campaign may be built as a browser target. The requirement depends on DEC-004 and the engine decision. | Canon §1 host project (DEC-004 assumption) |
| REQ-087 | OPTIONAL | SYS-12 | The existing online deathmatch shall keep working alongside the campaign. | Canon §1 (DEC-004 assumption) |
| REQ-088 | OPTIONAL | SYS-15 | Playtest telemetry may be collected locally and only with the player's opt-in. It shall be anonymised and contain no personal data. | Privacy; owner decision |
| REQ-089 | REQUIRED | Build | Asset validation shall run before every build. A validation failure shall block the build. | `ASSET_PIPELINE.md` section 6 |
| REQ-090 | REQUIRED | Build | Story data, character data, and dialogue data shall validate against their schemas before build. | Architecture §5 |

## 3. Performance requirements (TARGETS, to be measured)

Every value in this section is a TARGET. It is not an achieved value. It must be measured on the reference hardware and recorded by QA before it can be reported as met. Hardware values are ESTIMATE.

**Reference hardware (ESTIMATE, not measured):** a consumer PC with a 4-core CPU, 8 GB RAM, and a discrete GPU with 4 GB VRAM of the entry-to-mid class. The exact model is set after the spike. Recorded as ESTIMATE in `GAME_ENGINE_EVALUATION.md` section 7.

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-091 | REQUIRED | Performance | TARGET: median frame rate of 60 fps at the medium preset on the reference hardware. Measured, not achieved. | Engineering standard; ESTIMATE hardware |
| REQ-092 | REQUIRED | Performance | TARGET: 95th-percentile frame time at or below 20 ms at the medium preset during the vertical slice. Measured, not achieved. | Engineering standard |
| REQ-093 | REQUIRED | Performance | TARGET: from title screen to first playable control within 15 s on a broadband connection, excluding first-time asset download. Measured, not achieved. | Engineering standard; ESTIMATE |
| REQ-094 | REQUIRED | Performance | TARGET: no scene transition with a visible hitch longer than 100 ms. Measured, not achieved. | Engineering standard |
| REQ-095 | REQUIRED | Performance | TARGET: a save write of a record up to 1 MB completes within 500 ms. Measured, not achieved. | Architecture §6 |
| REQ-096 | REQUIRED | Performance | TARGET: peak memory use of the campaign at or below 2 GB on the reference hardware. Measured, not achieved. | ESTIMATE |
| REQ-097 | OPTIONAL | Performance | TARGET: browser build initial download at or below 60 MB compressed. Measured, not achieved. Applies only if REQ-086 is adopted. | ESTIMATE |
| REQ-098 | REQUIRED | Performance | Minimum player hardware shall be stated in the store listing only after measurement. Until then the statement is ESTIMATE: 4 CPU cores, 8 GB RAM, 4 GB VRAM. | ESTIMATE |

## 4. Accessibility requirements

The campaign contains tense, emotional, and war-themed material. The studio treats accessibility as a requirement, not a feature.

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-099 | REQUIRED | SYS-09 | Subtitles shall be on by default, with at least three sizes and a high-contrast background option. | Accessibility standard, to be confirmed by QA |
| REQ-100 | REQUIRED | SYS-09 | Subtitles shall show speaker labels, with a setting to turn them off. | Accessibility |
| REQ-101 | REQUIRED | SYS-02 | Subtitle display time shall scale with text length, with a minimum of 2.3 s per line. The reading-speed value is ASSUMPTION for QA to test. | Architecture §4.2 |
| REQ-102 | REQUIRED | SYS-09 | Photosensitivity: the flash limit shall be on by default and shall cap flashes at 3 per second. Lightning and post-processing effects shall respect this limit. The existing campaign code uses lightning (`campaign.js` lightning timing, VERIFIED) and shall be reviewed against this limit. | Accessibility standard (flash guidance, to be confirmed by QA) |
| REQ-103 | REQUIRED | SYS-09 | Reduced motion: a setting shall reduce camera shake and head motion to a set scale, down to zero. | Architecture §5.8 |
| REQ-104 | REQUIRED | SYS-09 | Input remapping shall cover movement, interaction, decision selection, subtitle advance, and cinematic skip. | Accessibility |
| REQ-105 | REQUIRED | SYS-08 | Cinematic skip shall be available, and dialogue text shall remain available in the skip path. | Architecture §4.8 |
| REQ-106 | REQUIRED | SYS-09 | Colour shall not be the only way information is conveyed. Status and decision states shall use text or shape as well. | Accessibility |
| REQ-107 | REQUIRED | SYS-09 | The content warning (REQ-074) shall be shown before play and shall be re-readable from the menu. | Canon §0 rule 6 |
| REQ-108 | OPTIONAL | SYS-11 | Bangla text shall render with correct shaping, line breaking, and font coverage. The engine and font are to be verified by QA before use. | Canon §1 |

## 5. Save-data integrity requirements

These requirements collect the save rules from section 2.4 and add test conditions. QA tests them independently.

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-109 | REQUIRED | SYS-04 | QA shall test a forced interruption during a save write and confirm the previous slot is intact. | REQ-038 |
| REQ-110 | REQUIRED | SYS-04 | QA shall test a corrupted record (truncated, altered field) and confirm the backup offer. | REQ-037 |
| REQ-111 | REQUIRED | SYS-04 | QA shall test a storage-full condition and confirm the player is shown a failure message. | REQ-036 |
| REQ-112 | REQUIRED | SYS-04 | QA shall test a newer-version record and confirm it is refused without modification. | REQ-039 |
| REQ-113 | REQUIRED | SYS-04 | QA shall test that a restored path produces the same ending as the original path. | REQ-042 |

## 6. Traceability and counts

Requirement counts are produced by searching this file for the tag column. The counts below were produced by that search at the time of writing and are recorded so that any later change is visible.

- Total REQ items: 113 (REQ-001 to REQ-113)
- REQUIRED: 99
- OPTIONAL: 14

Counts were produced by a pattern search of the tag column (`^| REQ-nnn | REQUIRED |` and `^| REQ-nnn | OPTIONAL |`) on the draft as written. Re-run the same search after any edit. Each REQ appears in exactly one row.

## 7. Open items

| # | Item | Owner | Status |
|---|---|---|---|
| 1 | Gameplay design document (04_GAMEPLAY) | CEO and Creative Director | PENDING. Requirements marked GDD PENDING depend on it. |
| 2 | Engine choice | Owner | OPEN |
| 3 | Browser build (DEC-004) | Owner | OPEN |
| 4 | Vertical-slice area (DEC-006) | Owner | OPEN |
| 5 | Shared-surname handling (DEC-005) | Owner | OPEN; default applied: no relation |
| 6 | Title (DEC-003) | Owner | OPEN; not used in this document |
| 7 | Bangla scope (REQ-022, REQ-023, REQ-108) | Owner | OPEN |
| 8 | Measured performance values (section 3) | QA, after spike | NOT STARTED |
| 9 | Accessibility standard references | QA | TO CONFIRM |
| 10 | Decision register entries for DEC-003 to DEC-006 | CEO | NOT PRESENT in `GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md` (VERIFIED) |

## 8. Status

This is a draft requirement set. It is not approved and is not COMPLETE. It goes to QA for independent review against Gates 1 to 6 (`GAME_STUDIO/MANAGEMENT/QUALITY_GATES.md`) and then to the responsible executive. No requirement is marked met until it has been tested.
