# SYSTEM REQUIREMENTS — LAST SIGNAL: CHATTOGRAM

**Document:** 09_TECHNICAL_DESIGN / SYSTEM_REQUIREMENTS
**Owner:** Engineering Director (DIR-08), under the CTO (EX-02)
**Status:** DRAFT, UNDER REVIEW. Not approved. Not COMPLETE. No requirement is marked met.
**Task-board ID:** Not assigned in `GAME_STUDIO/PROJECT_MANAGEMENT/TASK_BOARD.md`. Related planned tasks: LST-TSK-087, 088, 089, 093, 095 (`10_PRODUCTION/TASK_REGISTER.md`).
**Architecture:** `TECHNICAL_ARCHITECTURE.md` (system IDs SYS-01 to SYS-17)
**Engine:** Not chosen. See `GAME_ENGINE_EVALUATION.md`.
**Revision:** R-001, 2026-12-06 (scope alignment, finale requirements REQ-209 to REQ-214, link fixes). Full log in `REVISION_LOG.md`.

---

## 1. How to read this document

- **Requirement IDs** run REQ-001 onward. IDs are stable. A retired requirement is marked RETIRED and its number is not reused.
- **Tag** is REQUIRED or OPTIONAL. REQUIRED means needed for the prototype / vertical slice (the Prologue plus Chapter 01) or for the production scope (the full screenplay, 110 scene blocks). A REQUIRED row that applies only to the production scope says so in its text (for example REQ-209 to REQ-214, which are CH07 only). OPTIONAL means valuable, deferrable, or dependent on an open owner decision. The tag is always the second column of the table row.
- **Source** names the design file the requirement comes from, using the abbreviations in section 2. Where a requirement comes from the engineering analysis and not from a design file, the source is `ENG`. An `ENG` row has no design-file source, and it is labelled as engineering-originated so a reader can tell it apart from a row that a design file has pending.
- **TARGET** values are goals to be measured. They are not achieved values. No target in this document has been measured.
- **ESTIMATE** values are engineering estimates. They are replaced by spike measurements (`GAME_ENGINE_EVALUATION.md` section 7).
- **Status words** follow the constitution: a requirement is met only after QA has tested it.

## 2. Source map

### 2.1 Abbreviations (paths relative to `LAST_SIGNAL_CHATTOGRAM/`)

| Abbreviation | File |
|---|---|
| CB | `CANON_BRIEF.md` |
| GD | `04_GAMEPLAY/GAMEPLAY_DESIGN.md` |
| PS | `04_GAMEPLAY/PLAYER_SYSTEMS.md` |
| IS | `04_GAMEPLAY/INTERACTION_SYSTEMS.md` |
| MD | `04_GAMEPLAY/MISSION_DESIGN.md` |
| UI | `04_GAMEPLAY/USER_INTERFACE.md` |
| AC | `04_GAMEPLAY/ACCESSIBILITY.md` |
| DS | `05_BRANCHING_NARRATIVE/DECISION_SYSTEM.md` |
| NV | `05_BRANCHING_NARRATIVE/NARRATIVE_VARIABLES.md` |
| EN | `05_BRANCHING_NARRATIVE/ENDINGS.md` |
| AB | `07_ENVIRONMENT/AUDIO_BIBLE.md` |
| AR | `07_ENVIRONMENT/ART_BIBLE.md` |
| MG | `08_CHATTOGRAM_GEOGRAPHY/MAP_LICENSE_AND_ATTRIBUTION.md` |
| MDS | `08_CHATTOGRAM_GEOGRAPHY/MAP_DATA_SOURCES.md` |
| TR | `10_PRODUCTION/TASK_REGISTER.md` |
| SP | `03_SCREENPLAY/` (folder; 9 scene files, 110 scene blocks; present 2026-12-06) |
| CI | `06_CINEMATICS/` (folder; 5 files including `FINAL_SEQUENCE.md`; present 2026-12-06) |
| ENG | Engineering analysis (this folder). No design-file source. |

### 2.2 System-to-folder map

The brief's folder ownership (CB section 9) maps to the systems as follows. Presence was checked on 2026-12-06.

| System | Owning folder (CB section 9) | Present at time of writing | Source used |
|---|---|---|---|
| SYS-01 Narrative | `01_STORY`, `05_BRANCHING_NARRATIVE` | 01 present; 05 present | CB, MD, EN, DS |
| SYS-02 Dialogue | `03_SCREENPLAY` | Present (9 files, 110 scene blocks) | IS, AC, SP (not yet cross-checked) |
| SYS-03 Decisions and variables | `05_BRANCHING_NARRATIVE` | Present | DS, NV, PS |
| SYS-05 Characters | `02_CHARACTER_BIBLE` | Present | IS, NV |
| SYS-06 World | `04_GAMEPLAY`, `07_ENVIRONMENT` | Present | GD, MD, AR |
| SYS-07 Audio | `07` AUDIO_BIBLE (in `07_ENVIRONMENT`) | Present | AB |
| SYS-08 Cinematic | `06_CINEMATICS` | Present (5 files) | AC (letterbox and skip only), IS, CI (not yet cross-checked) |
| SYS-09 UI | `04_GAMEPLAY` (UI direction in `07`) | Present | UI, AC |
| SYS-10 Geography | `08_CHATTOGRAM_GEOGRAPHY` | Present | MG, MDS, CB section 6 |
| SYS-11 Localisation | `04_GAMEPLAY` (AC section 2.3) | Present | AC |
| SYS-12 Information layer | `04_GAMEPLAY` | Present | PS, UI |
| Build and validation | `09_TECHNICAL_DESIGN` | Present (this folder) | ENG, TR |

Revision R-001 (2026-12-06): the `03_SCREENPLAY` and `06_CINEMATICS` folders are now present. An earlier draft of this section recorded them as NOT PRESENT; that status is OUTDATED. The rows that cite them (REQ-002, REQ-128 to REQ-131, REQ-209 to REQ-214) have not yet been checked line by line against the screenplay and cinematic files. That check is open item 1.

## 3. Functional requirements

### 3.1 Narrative structure (SYS-01)

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-001 | REQUIRED | SYS-01 | The campaign shall present a prologue and seven chapters in canon order (PRO, CH01 to CH07), with the mission structure in MD section 0. | CB section 4; MD |
| REQ-002 | REQUIRED | SYS-01 | Chapter names shall be stored as data and displayed exactly: THE FIRST DAY, THE STATIC, UNVERIFIED, NAMES ON THE LIST, THE HUMAN QUEUE, THE QUIET HOUR, THE SOURCE, THE LAST SIGNAL. | CB section 4; GD section 7 |
| REQ-003 | REQUIRED | SYS-01 | Each chapter shall reach its chapter-end condition as listed in MD. The build shall fail validation for any chapter whose end condition references a missing decision or scene. | MD (each mission, "Chapter-end condition") |
| REQ-004 | REQUIRED | SYS-01 | The forwarding of the fabricated recording shall occur as a scripted event in CH02 and set the flag RECORDING_FORWARDED. The player shall have no choice that prevents it. | NV section 1 rule 1; GD Pillar 3 |
| REQ-005 | REQUIRED | SYS-01 | These canon events shall occur in every playthrough: Nafees is lost in CH05; Ahanaf is found alive and the recording is exposed in CH06; Nafees's recording is delivered in CH07; the CH07 finale surge and the four losses at Patenga (REQ-209, REQ-213) occur in every ending. | NV section 1 rule 1; CB section 4; CB section 5.0 |
| REQ-006 | REQUIRED | SYS-01 | Nafees's loss shall not be depicted graphically. Build validation shall flag any CH05 scene that carries a graphic-violence tag. | CB section 3; AC section 7; MD Mission 5 |
| REQ-007 | REQUIRED | SYS-01 | The CH07 closing question "When the war ends, who takes responsibility for the stories it leaves behind?" shall appear as on-screen canon text. The same wording shall be the line Montasir speaks in narration just before the surge (REQ-214). | CB section 4; CB section 5.0 |
| REQ-008 | REQUIRED | SYS-01 | The CH07 primary setting shall be Patenga Sea Beach, and the ending sequence shall be staged there. | CB section 4; GD section 9.1 |
| REQ-009 | REQUIRED | SYS-01 | Endings A (THE TRUTH), B (THE BROTHERHOOD), and C (THE SILENCE) shall each be reachable in the build. | CB section 5; EN |
| REQ-010 | REQUIRED | SYS-01 | The story shall contain no single controlling antagonist and no mastermind-reveal scene. | CB section 2; GD Pillar 4; GD section 8 item 7 |
| REQ-011 | REQUIRED | SYS-01 | There shall be no game-over screen. Each failure state shall route to an alternate scene that rejoins the main line. | GD section 6.1; MD section 0 |
| REQ-012 | REQUIRED | SYS-01 | Mission 5 shall contain no combat and no failure state that punishes the player. | MD Mission 5 |
| REQ-013 | REQUIRED | SYS-01 | The campaign shall be single-player and shall make no network request during play. | CB section 1; GD section 8 items 11 and 12; ENG |
| REQ-014 | REQUIRED | SYS-01 | No decision shall have a real-time timer. The caller windows in REQ-020 are the only time-limited inputs, and they are not decisions. | GD sections 4.5 and 6.2; UI section 6 |

### 3.2 Decisions and variables (SYS-03)

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-015 | REQUIRED | SYS-03 | The campaign shall include at least three decisions that change the outcome. The design defines six major decisions (MAJ-01 to MAJ-06) and nine minor decisions (MIN-01 to MIN-09). | CB section 5; NV section 5; DS section 8 |
| REQ-016 | REQUIRED | SYS-03 | Each decision shall write at least one variable or flag that a later scene, option, or ending rule reads. A write with no reader shall fail review. | GD section 6.5; NV section 1 rule 5; PS section 8.1 |
| REQ-017 | REQUIRED | SYS-03 | Each major decision definition shall carry the eight fields: situation, options, immediate consequence, long-term consequence, affected characters, variable changes, mission changes, and ending influence. | CB section 5; DS section 6 |
| REQ-018 | REQUIRED | SYS-03 | Silence shall be a recorded option in every major decision and in the minor decisions where the design defines it. Silence shall write its stated consequence, never zero, and shall not close a later option. | DS section 3 |
| REQ-019 | REQUIRED | SYS-03 | A decision marked deferrable shall offer "Decide later". A deferred decision shall be resolved in a later scene by a named character, and that character's choice shall be shown. | GD section 6.2; UI section 6; MD (chapter-end conditions) |
| REQ-020 | REQUIRED | SYS-03 | Only two time windows shall exist: (a) caller and queue lines in CH01 and CH04, open about 12 seconds of play time and shown as a static line at the screen edge, with no number; (b) the CH02 team speculation, which runs for a fixed length of dialogue. | DS section 4; UI section 6 |
| REQ-021 | REQUIRED | SYS-03 | A caller window shall close as a recorded "unanswered" outcome and shall pause when the game pauses. | DS section 4 item 1 and section 5 (MIN-01, MIN-07) |
| REQ-022 | REQUIRED | SYS-03 | No time window shall run during CH05, during the CH06 reveal once confrontation has begun, or during the CH07 Patenga scene. | DS section 4 item 3 |
| REQ-023 | REQUIRED | SYS-03 | A locked option shall appear greyed, with the character shown looking away, and shall not display a threshold or a number. MAJ-04 option NAMED shall always be selectable, and its failure shall be shown in the scene. | DS section 2.3 |
| REQ-024 | REQUIRED | SYS-03 | A failed gate shall record its stated fallback outcome. For MAJ-04, a NAMED choice below ACCOUNTABILITY 5 shall record as UNIT with status "stopped short". | DS section 6 (MAJ-04); EN section 1.4 |
| REQ-025 | REQUIRED | SYS-03 | The variables TRUST, ACCOUNTABILITY, TEAM_BOND, CIVILIAN_TRUST, TRUTH_DISCLOSED, and CHARACTER_RELATIONSHIPS shall exist with exactly these names. No alias shall be used. | CB section 5; PS section 8.1 |
| REQ-026 | REQUIRED | SYS-03 | The scalar variables TRUST, ACCOUNTABILITY, TEAM_BOND, and CIVILIAN_TRUST shall be integers from 0 to 10, with starting values 5, 1, 6, and 5. Values shall clamp at the ends. | NV sections 1 rule 3 and 2.1 to 2.4 |
| REQ-027 | REQUIRED | SYS-03 | CHARACTER_RELATIONSHIPS shall hold ten pairs, each an integer from −3 to +3, with the starting values in NV section 2.6. | NV section 2.6 |
| REQ-028 | REQUIRED | SYS-03 | ACCOUNTABILITY shall be non-decreasing. The runtime shall reject any write that lowers it. | NV section 1 rule 6 |
| REQ-029 | REQUIRED | SYS-03 | TRUTH_DISCLOSED shall be derived, not typed. It shall equal min(10, E + S + P + Q), where E is 4 if the chapter is CH06 or later and 0 otherwise; S is the stance points (NAMED 3, UNIT 2, DEFLECTED 0, SILENT 0, and 0 while FORWARD_STANCE is unset); P is 3 if AHANAF_PRIVACY is EXPOSED and 0 otherwise; and Q is 1 if QUEUE_STATE is PUBLISHED and 0 otherwise. The clamp is applied once, to the sum. QA shall test the formula. | NV sections 2.5 and 4; DS section 6 |
| REQ-030 | REQUIRED | SYS-03 | Variable values shall not be shown to the player in play, in menus, or in any log. A QA build may show them. | PS section 8.1; DS section 2.4; UI section 2 |
| REQ-031 | REQUIRED | SYS-03 | Each decision's effects shall apply as one transaction. A partial application shall not be possible. | ENG |
| REQ-032 | REQUIRED | SYS-03 | Decision records shall be append-only and shall use game time, so that pausing does not change them. | PS section 8; ENG |
| REQ-033 | REQUIRED | SYS-03 | The Journal shall list decisions by ID (for example M2-D1), with a short title, the option chosen, and the people affected. It shall show Deferred status and the later resolution. It shall not show future decisions or ending conditions. | PS section 8; UI section 8 |
| REQ-034 | REQUIRED | SYS-03 | Chapter-local flags shall reset at chapter end unless a mission document says otherwise. | PS section 8.1 |
| REQ-035 | REQUIRED | SYS-03 | Relationships shall be stored only in CHARACTER_RELATIONSHIPS. Kinship shall not be inferred from shared surnames. | CB section 3; NV section 2.6 note; DEC-005 default (no relation) |
| REQ-036 | REQUIRED | SYS-03 | The campaign shall define no new persistent variable without a Decision Register entry. | PS section 8.1 |

### 3.3 Resolver (SYS-01 and SYS-03)

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-037 | REQUIRED | SYS-01 | The ending resolver shall evaluate once, after MAJ-06, using the rules R1 to R5 in the order given, and the first matching rule shall win. | EN section 1.2 |
| REQ-038 | REQUIRED | SYS-01 | The resolver shall be deterministic. No random roll shall be used, and boundary values (TEAM_BOND exactly 3 or 2) shall follow EN section 1.4. | EN section 1.4 |
| REQ-039 | REQUIRED | SYS-01 | The build shall fail if the resolver rules do not cover every combination of FORWARD_STANCE, AHANAF_PRIVACY, and TEAM_BOND. | EN section 1.2 (total table); ENG |
| REQ-040 | REQUIRED | SYS-01 | The MAJ-06 gates shall be applied as written: raising UNIT to NAMED requires ACCOUNTABILITY 6 or more; raising DEFLECTED or SILENT to UNIT requires ACCOUNTABILITY 5 or more. The stance shall not be lowered at MAJ-06. | DS section 6 (MAJ-06); EN section 1.1 |

### 3.4 Save system (SYS-04)

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-041 | REQUIRED | SYS-04 | A checkpoint shall be written at the start of every scene. A checkpoint shall never be written during a decision prompt. The three most recent checkpoints shall be kept. | PS section 9 |
| REQ-042 | REQUIRED | SYS-04 | A checkpoint shall contain: position, scene state, Keepsakes, persistent variables, flags, phone state, decision records, open and Deferred decisions, and chapter-local flags. | PS sections 4, 8, 9 |
| REQ-043 | REQUIRED | SYS-04 | The campaign shall provide three manual save slots, available only at scene breaks and never in the final scene of a chapter. | PS section 9; UI section 8 |
| REQ-044 | REQUIRED | SYS-04 | Each save slot shall show its chapter name, scene name, and device date. An empty slot shall read "Empty". | UI section 8 |
| REQ-045 | REQUIRED | SYS-04 | Only the player shall delete a save. The game shall not delete a save. | PS section 9 |
| REQ-046 | REQUIRED | SYS-04 | Loading a save shall not reveal whether a decision would have been better. The game shall not show outcomes before choice. | PS section 9 |
| REQ-047 | REQUIRED | SYS-04 | Every save write shall return success or failure, and a failure shall be shown to the player. A silent discard of a write error is not permitted. | ENG; `games/vanguard/js/game.js` lines 7 to 8 (VERIFIED: the wrapper discards errors) |
| REQ-048 | REQUIRED | SYS-04 | Each save record shall carry a checksum. A failed check on load shall offer the previous checkpoint. The game shall never start a new campaign silently. | PS section 9; ENG |
| REQ-049 | REQUIRED | SYS-04 | Writes shall use a temporary key or file before the slot is replaced, so that an interrupted write leaves the previous record intact. | ENG |
| REQ-050 | REQUIRED | SYS-04 | Each save record shall carry a schema version. An older record shall migrate one step at a time. A newer record shall be refused without being overwritten. | ENG |
| REQ-051 | REQUIRED | SYS-04 | The campaign's storage key shall be distinct from the existing campaign key `fsg.vanguard.campaign6`. | PS section 9; GD section 9 (VERIFIED: `campaign.js` line 9) |
| REQ-052 | REQUIRED | SYS-04 | Settings shall be stored separately from campaign progress, so that resetting progress keeps the settings. | ENG; AC section 1 |
| REQ-053 | REQUIRED | SYS-04 | Save records shall store identifiers, not live engine objects. | PS section 12 |
| REQ-054 | REQUIRED | SYS-04 | A save record shall contain game state only. It shall hold no personal data, device identifier, or network address, and it shall not be sent over a network. Cloud sync is out of scope. | PS section 9; CB section 1; ENG |
| REQ-055 | REQUIRED | SYS-04 | Restoring a save with the same choices shall produce the same variable store, flags, and ending as the original path. | ENG; NV (determinism) |
| REQ-056 | REQUIRED | SYS-04 | A save corruption shall show a message with the option to restore the previous checkpoint. | PS section 9 |

### 3.5 Characters and conversation (SYS-05)

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-057 | REQUIRED | SYS-05 | The five permanent characters shall appear with canon names and ages: Montasir Mustafa (24), Nafees Abrar (25), Dr Heba (27), Ahanaf Abrar (24), and Taisir Mustafa (29). | CB section 3 |
| REQ-058 | REQUIRED | SYS-05 | No previous character name shall appear in any data file, UI string, or build output. Build validation shall check against a retired-name list held by the Narrative Director. | CB section 3; ENG |
| REQ-059 | REQUIRED | SYS-05 | Taisir Mustafa shall be presented as a woman. Gendered text and pronouns shall be validated against the Character Bible. | CB section 3 |
| REQ-060 | REQUIRED | SYS-05 | Character status shall be one of ACTIVE, MISSING, LOST, or FOUND. Status shall change only through narrative effects. Ahanaf shall become MISSING in CH02 and FOUND in CH06. Nafees shall become LOST in CH05. | CB section 4; NV section 2.6; ENG |
| REQ-061 | REQUIRED | SYS-05 | Dr Heba shall have independent objectives and her own events and decisions. The campaign shall contain no romance system. Relationship values track trust and respect. | CB section 3; GD section 8 item 8; MD |
| REQ-062 | REQUIRED | SYS-05 | Montasir Mustafa shall be the first-person narrator. The player shall not voice Montasir through input. Montasir speaks only through authored topic responses. | CB section 3; PS section 1; IS section 2.1 |
| REQ-063 | REQUIRED | SYS-05 | Ahanaf shall have no conversation in CH01 to CH05. His relationship shall be held in recordings, notebook Keepsakes, and what other characters say. His value shall not be shown to the player. | IS section 3.2 |
| REQ-064 | REQUIRED | SYS-05 | A pair relationship shall move only as NV section 2.6 states. Ahanaf's pairs shall be frozen while the team has no contact with him. Nafees's pairs shall move at most ±1 each in CH07. | NV section 2.6 |
| REQ-065 | REQUIRED | SYS-05 | Conversation shall offer two to five topic options. A topic that is exhausted shall stay readable in the log and shall be greyed in its label only. | IS section 2.1 |
| REQ-066 | REQUIRED | SYS-05 | An interruption shall cut the character's line, open the topic list, and restore the line after the topic with its content preserved. | IS section 2.2 |
| REQ-067 | REQUIRED | SYS-05 | A tone choice (Plain, Serious, Lighten) shall never change the facts the player learns. Lighten shall never be the highest-value option in a decision about a person's fate. | IS sections 2.3 and 2.4; GD section 4.2 |
| REQ-068 | REQUIRED | SYS-05 | "Stay silent" shall always be available in conversation and shall be recorded in the conversation log. | IS section 3.1 |
| REQ-069 | REQUIRED | SYS-05 | Refusals by characters to humour shall be authored text and shall not penalise the player beyond the scene's tone. | IS section 2.3; GD section 6.4 |
| REQ-070 | REQUIRED | SYS-05 | Characters may disagree with the protagonist. Dialogue data shall support opposing lines in the same scene. | CB section 0 rule 6; GD Pillar 5 |

### 3.6 World and exploration (SYS-06)

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-071 | REQUIRED | SYS-06 | The camera shall be first-person from the soldier's perspective. The player shall not see a full body model in normal play. | CB section 1; PS section 1 |
| REQ-072 | REQUIRED | SYS-06 | Exploration areas shall be bounded per scene. The player shall be able to return to a previous area within the same chapter. There shall be no open world, no fast travel between unvisited areas, and no collectible hunt. | GD sections 4.1 and 8 item 4 |
| REQ-073 | REQUIRED | SYS-06 | The player's movement set shall be walk, look, and a stop-and-listen hold. Sprint is optional in exploration. The campaign shall have no jump, crouch, climb, vault, or stamina. | PS section 2 |
| REQ-074 | REQUIRED | SYS-06 | Collision shall prevent the player becoming stuck at a conversation point. This shall be tested. | PS section 2 (ASSUMPTION, to be tested) |
| REQ-075 | REQUIRED | SYS-06 | One contextual Interact action shall show a single prompt in the lower centre. The prompt shall not blink or flash. The nearer of two interactions shall win. | PS section 3; UI section 2 |
| REQ-076 | REQUIRED | SYS-06 | Doors that a scene keeps closed shall be scripted, and the closure shall be explained in the world. | PS section 2 |
| REQ-077 | REQUIRED | SYS-06 | Keepsakes shall be limited to six at any time. Story events add and remove them. They have no stats, durability, crafting, or combat use, and nothing is consumed. | PS section 4 |
| REQ-078 | REQUIRED | SYS-06 | Time of day, weather, and lighting shall be set per scene from data. | AR; AB; ENG |
| REQ-079 | REQUIRED | SYS-06 | Interactables shall send events to the narrative runner through the same effect format as dialogue. | ENG; GD section 9 |
| REQ-080 | REQUIRED | SYS-06 | Combat in the campaign shall be non-graphic. The campaign shall have no player firing. Injuries shall not be shown in close detail. | GD section 6.3; AR sections 8.1 and 8.2 (non-graphic rule) |
| REQ-081 | REQUIRED | SYS-06 | No weapon-handling instruction, tactic, position, route, or security information shall appear in any data, UI string, mission text, or build output. | GD sections 6.3 and 8 item 2; CB section 0 rule 4 |
| REQ-082 | REQUIRED | SYS-06 | Real sensitive sites shall appear only as ambient background. They shall never be objectives, routes, hazards, vantage points, or cover. Validation shall reject any such use. | CB section 6; GD section 8 item 3; AR section 10 item 6 (sensitive-site rule) |
| REQ-083 | REQUIRED | SYS-06 | Scene kit pieces shall be reused across scenes. The team room, the relief desk and shelter hall, and the beach shall be built first and shall not be cut. | GD section 9.1 |
| REQ-084 | REQUIRED | SYS-06 | Production scope: the campaign shall be sized for the full screenplay, 110 scene blocks across 12 mission units (the CPO scope decision, not yet recorded in `04_GAMEPLAY/`), plus about 10 memory sequences (REQ-086) and the Mission 0 and Mission 5 variants. Prototype scope: the Prologue (PRO, 12 scene blocks) plus Chapter 01 (C01, 12 scene blocks), 24 scene blocks in total. The earlier estimate of about 40 authored scenes is withdrawn for scene count (GD section 9.1 now uses 110 blocks; the CPO scope record is open item 12). Memory sequences, gentler-form scenes and mission variants are separate authored units and are not counted in the 109. The scope shall be re-estimated after the vertical slice. | SP (scene block count, own count 2026-12-06); CPO scope decision; GD section 9.1 (RISK, superseded for scene count) |
| REQ-085 | REQUIRED | SYS-06 | Authored scene length shall be 12 to 20 minutes, and chapter length 75 to 110 minutes. The full-campaign length of 9 to 11 hours is a RISK to be re-estimated. This is a TARGET for playtest measurement, not an achieved value. | GD section 5 |
| REQ-086 | REQUIRED | SYS-06 | The campaign shall contain no more than ten memory sequences. The Ahanaf notebook sketch in Mission 2 and the tiffin carrier in Mission 5 are required. | MD section 0; IS section 5.4 |
| REQ-087 | REQUIRED | SYS-06 | A memory sequence shall run 60 to 120 seconds, shall be triggered by Examine on a marked object, and shall have a reduced-motion form. | IS sections 5.1 and 5.2 |
| REQ-088 | REQUIRED | SYS-06 | The campaign shall be set in the real city of Chattogram, Bangladesh, and shall not use a fictional city that resembles it. | CB sections 1 and 6 |

### 3.7 Information layer (SYS-12)

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-089 | REQUIRED | SYS-12 | The phone shall have five apps labelled in words: Messages, Recordings, Sources, Contacts, and Journal. The in-world messaging app shall be Tidemark, which is fictional. No real product or brand shall appear. | PS section 5; UI section 3; GD section 8 item 10 |
| REQ-090 | REQUIRED | SYS-12 | Each message shall show a source label (sender, route, time, origin) that cannot be hidden. A missing field shall display "unknown", never blank. | PS section 5; UI section 1 principle 3 |
| REQ-091 | REQUIRED | SYS-12 | Message history shall be kept for the whole campaign. No thread or message shall be removed. | PS section 5; UI section 5 |
| REQ-092 | REQUIRED | SYS-12 | The phone shall have no network. Messages arrive by scripted events. The status line is narrative only and has no mechanical effect. No clock shall count down. | PS section 5; UI section 3 |
| REQ-093 | REQUIRED | SYS-12 | The phone shall not open during a decision prompt. Opening and closing shall each take one action. | PS section 5; UI section 3 |
| REQ-094 | REQUIRED | SYS-12 | Source Check shall offer four results: Confirmed, Partly confirmed, Unconfirmed, and Contradicted. Each shall show a basis line. The game shall not mark a result as right or wrong during play. Source Check shall have no timer. | PS section 6; GD section 4.4 |
| REQ-095 | REQUIRED | SYS-12 | A Source Check result may be changed before chapter end. A changed result shall be marked Revised, and the earlier result shall stay visible. | PS section 6 rule 5; UI section 5 |
| REQ-096 | REQUIRED | SYS-12 | Each correct Source Check conclusion shall be supported by at least two authored sources. | GD section 4.4 |
| REQ-097 | REQUIRED | SYS-12 | Recordings shall support play, pause, rewind 10 seconds, and restart, at fixed speed. Every recording shall have a transcript. | PS section 7 |
| REQ-098 | REQUIRED | SYS-12 | The disputed CH02 recording shall stay available for playback after its first appearance and shall never be deleted, including after it is exposed as fabricated. | PS section 7 |
| REQ-099 | REQUIRED | SYS-12 | Radio shall have two channels, Unit Net and Civil Net. A garbled gap shall display as "[unclear]". The campaign shall have no transmit control. | UI section 4 |
| REQ-100 | REQUIRED | SYS-12 | Radio captions shall show channel name and source label in a label style that does not depend on colour. | UI section 7; AC section 3 |
| REQ-101 | REQUIRED | SYS-12 | The Journal shall be a phone app. The Keepsakes shelf shall be a short list with a one-line description and an image, with no sorting or filtering. A Keepsake added by a story event shall show a single-line notice in the subtitle band. | PS sections 4 and 5; UI section 10 |
| REQ-102 | REQUIRED | SYS-12 | Contacts shall unlock through story events. Contact details shall be fictional. | PS section 5 |

### 3.8 Dialogue and localisation (SYS-02, SYS-11)

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-103 | REQUIRED | SYS-02 | Every dialogue line shall have a stable ID in the form CHAPTER.SCENE.LINE, unique across the project. Build validation shall check uniqueness. | ENG; architecture section 5.1 |
| REQ-104 | REQUIRED | SYS-02 | A line with conditions shall play only when every condition is true. | ENG |
| REQ-105 | REQUIRED | SYS-02 | Every spoken line shall have a subtitle with a speaker label. An unknown speaker shall be labelled "Unknown voice" until the story names them. No placeholder name shall be used. | AC section 2.4 |
| REQ-106 | REQUIRED | SYS-02 | A missing voice clip shall not stop a line. The subtitle shall still show, and the failure shall be logged. | ENG |
| REQ-107 | REQUIRED | SYS-02 | Radio lines shall use a distinct audio treatment. The text and meaning shall not change. | AB section 1.3; UI section 4 |
| REQ-108 | REQUIRED | SYS-02 | Dialogue text shall be original. Build validation shall check against a list of excluded passages supplied by the Narrative Director. | CB section 0 rule 3 |
| REQ-109 | REQUIRED | SYS-02 | Humorous lines shall carry a tone tag. Build validation shall reject a humorous tag in a scene marked tragic. | CB section 0 rule 6; GD section 6.4; IS section 2.4 |
| REQ-110 | REQUIRED | SYS-11 | Bangla shall be the spoken language of the civilian and team scenes, as the default audio. | AC section 2.3 item 1 (canon) |
| REQ-111 | REQUIRED | SYS-11 | Subtitles shall offer three language modes: English, Bangla, and Bangla with English beneath. English is the default. The both-language mode is the default for players who select Bangla as their reading language. | AC section 2.3 items 2 and 3 |
| REQ-112 | REQUIRED | SYS-11 | A joke that depends on Bangla wordplay shall keep its meaning in the English subtitle, and the transcript shall carry the reference note. The note shall not appear in the subtitle band. | AC section 2.3 item 4 |
| REQ-113 | REQUIRED | SYS-11 | Each English and Bangla text shall be reviewed by a native speaker of that language, and the review shall be recorded in the QA folder. | AC section 2.3 item 5 (ASSUMPTION about the review process) |
| REQ-114 | REQUIRED | SYS-11 | Mixed-language lines shall be subtitled in the language of each sentence, with no special marker. | AC section 2.3 item 7 |
| REQ-115 | REQUIRED | SYS-11 | Bangla text shall render with correct conjunct forms. Engineering shall confirm the chosen font before the layout is locked. | AC section 2.3 item 6; UI section 11 (UNVERIFIED) |
| REQ-116 | OPTIONAL | SYS-11 | Bangla voice recordings may be offered as an alternative to English voice clips, subject to an owner decision. | CB section 1; AC section 12 item 1 (UNVERIFIED availability) |
| REQ-117 | REQUIRED | SYS-02 | Playback of a line in radio, voice, recording, or internal mode shall use the mode's presentation as set by the scene. | IS section 3; UI section 7 |

### 3.9 Audio (SYS-07)

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-118 | REQUIRED | SYS-07 | Every sound shall be referenced by ID through the cue table. A missing cue shall be logged and shall not stop play. | ENG; AB |
| REQ-119 | REQUIRED | SYS-07 | Music and ambience shall duck under dialogue. Water and wind shall never mask dialogue, and water shall drop 4 to 6 dB under a voice. | AB section 4; ENG |
| REQ-120 | REQUIRED | SYS-07 | A shock silence shall last 1 to 3 seconds and occur at most twice per chapter. After Nafees is lost, the ambience shall thin to room tone and distant sea. | AB section 1.2 |
| REQ-121 | REQUIRED | SYS-07 | The radio's audio treatment shall follow the four degradation stages across the story. | AB section 6.3 |
| REQ-122 | REQUIRED | SYS-07 | Audio dropouts shall never remove a fact the player must have. Essential information shall be repeated or shown in subtitles. | AB section 6.2 (dropout rule) |
| REQ-123 | REQUIRED | SYS-07 | The call to prayer shall be placed only at a time of day that matches the scene. The timing schedule shall be checked against a verified source before use. | AB section 2.3 (ASSUMPTION pending cultural review) |
| REQ-124 | REQUIRED | SYS-07 | Recordings shall be pre-rendered audio files. The game shall not generate recording audio at runtime. | PS section 7 (ASSUMPTION) |
| REQ-125 | REQUIRED | SYS-07 | Independent volume controls shall exist for dialogue, ambient, radio, music, and effects. | UI section 8 (Settings, Audio) |
| REQ-126 | REQUIRED | SYS-07 | Pausing shall keep ambient audio and radio playing by default, and shall stop recordings. Both shall be settings. | PS section 11; AC section 9 item 4 |
| REQ-127 | OPTIONAL | SYS-07 | Procedural audio from the existing module may be used for interface sounds. | ENG; `games/vanguard/js/audio.js` (VERIFIED existence) |

### 3.10 Cinematics (SYS-08)

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-128 | REQUIRED | SYS-08 | Cinematic sequences shall be defined as shot-list data with shot IDs, durations, transitions, and dialogue references. | ENG; architecture section 5.7; CI (`06_CINEMATICS` present; cross-check pending, open item 1) |
| REQ-129 | REQUIRED | SYS-08 | Letterbox presentation shall be switchable per sequence. | AC section 5 item 4 |
| REQ-130 | REQUIRED | SYS-08 | The visual part of a cinematic may be skipped. Its dialogue text shall still be delivered in the skip path. | AC section 10; IS section 5.2 |
| REQ-131 | REQUIRED | SYS-08 | The CH07 ending sequence shall play in full at Patenga Sea Beach, with the closing question on screen. The finale beats are governed by REQ-209 to REQ-214. | CB section 4; CB section 5.0; MD Mission 7 |
| REQ-132 | OPTIONAL | SYS-08 | Designers may have a camera-cut editor tool. | ENG |

### 3.11 User interface and menus (SYS-09)

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-133 | REQUIRED | SYS-09 | The HUD shall have at most three elements: the interaction prompt, the objective line, and the unread indicator. It shall show no timer, countdown, minimap, compass, score, or meter. | UI section 2 |
| REQ-134 | REQUIRED | SYS-09 | The objective line shall change only at scene breaks. It shall be hidden by default in the Quiet Hour. | UI section 2; AC section 9 item 6 |
| REQ-135 | REQUIRED | SYS-09 | No notification shall use a countdown, a warning icon, or red alert styling. | UI section 10 |
| REQ-136 | REQUIRED | SYS-09 | A decision prompt shall show a title line, a stakes line (always present), and full-sentence options. Deferral shall be offered where the decision allows it. After confirmation, a single "You said:" line shall show the choice. | UI section 6 |
| REQ-137 | REQUIRED | SYS-09 | The campaign HUD shall be separate from the deathmatch HUD, so no combat indicator appears in campaign scenes. | UI section 11; architecture section 7 |
| REQ-138 | REQUIRED | SYS-09 | The title menu shall offer Continue, New game (with confirmation), Chapters, Settings, Credits, and Quit. | UI section 8 |
| REQ-139 | REQUIRED | SYS-09 | The pause menu shall offer Resume, Save, Load checkpoint, Journal, Settings, and Return to title. It shall not offer a skip-scene option. | UI section 8; PS section 11 |
| REQ-140 | REQUIRED | SYS-09 | Chapter replay shall open a scene in its current state and shall not allow past decisions to be changed. | UI section 8; PS section 10 |
| REQ-141 | REQUIRED | SYS-09 | The attribution notice for OpenStreetMap-derived data shall appear in the credits and in an in-game map-data panel in the first build. | MG section 5 item 4; MG section 3 |
| REQ-142 | REQUIRED | SYS-09 | Settings shall be reachable from the title and pause menus. The first screen after the title shall offer subtitle and motion settings before any scene starts. | AC section 1 principle 5 |
| REQ-143 | REQUIRED | SYS-09 | Input shall be remappable for every campaign action, including movement, look, stop-and-listen, interact, phone, radio, Journal, pause, confirm, cancel, and decision navigation. | AC section 8 item 1; PS section 12 |
| REQ-144 | REQUIRED | SYS-09 | The campaign shall use no quick-time event and no precise-timing input. | AC section 8 item 7; GD section 6.2 |

### 3.12 Finale (CB section 5.0; added in R-001, 2026-12-06)

These rows apply to the CH07 finale at Patenga Sea Beach, which is production scope only. REQ-211 applies to the whole campaign. The finale is governed by CANON_BRIEF section 5.0 and decision D-008 (`GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md`).

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-209 | REQUIRED | SYS-01 | The Patenga finale surge shall be a scripted event: one fixed sequence and timing. No player input, decision, tone choice, or variable shall change whether, when, or how the surge occurs. The surge shall not be foreshadowed as a certainty before it happens. The finale death shall not be a failure state, a game-over, or a reload prompt (see REQ-011). | CB section 5.0; REQ-011 |
| REQ-210 | REQUIRED | SYS-08 | The cut to black that ends the finale shall be a cinematic transition: a shot-list entry with its own shot ID, transition type, and duration (REQ-128). It shall not be replaced by a title card or a menu. | CB section 5.0; REQ-128 |
| REQ-211 | REQUIRED | SYS-08 | No death or injury shall be rendered graphically anywhere in the campaign, in any cinematic, effect, or UI element. Bodies shall not be shown. The finale shall cut at the surge, and no frame of the surge or after it shall show a body. Build validation shall reject any shot or effect tagged as showing a body, wound, or injury. | CB section 5.0; CB section 3 (Nafees, not depicted graphically); REQ-006; REQ-080; `07_ENVIRONMENT/ART_BIBLE.md` section 8.2 |
| REQ-212 | REQUIRED | SYS-09 | The signal log card shall be a UI element shown in the final card. It shall be data-driven and list exactly four check-in entries: three marked "confirmed loss" and one marked "position not confirmed". No entry shall name a character, and the game shall not map an entry to a character. The card's states shall be shown in words, not colour (REQ-151). Its content shall be identical in Endings A, B, and C. | CB section 5.0; REQ-151 |
| REQ-213 | REQUIRED | SYS-01 | The finale shall not be branched. The surge, the four losses, and the signal log card shall be identical in Endings A, B, and C. The ending coda shall be chosen by the resolver (REQ-037) from the persistent variables and shall change the record only (what the public, the team, and the unit's file say). Ahanaf shall be present at the beach in all three endings. | CB section 5.0; `05_BRANCHING_NARRATIVE/ENDINGS.md` section 1.2; REQ-037 |
| REQ-214 | REQUIRED | SYS-02 | Montasir shall speak the final thematic question, "When the war ends, who takes responsibility for the stories it leaves behind?", in narration just before the surge, as a subtitled line with a speaker label (REQ-105). The wording shall match the on-screen text in REQ-007 verbatim. | CB section 5.0; CB section 4; REQ-007; REQ-105 |

## 4. Accessibility requirements

The campaign contains grief, disappearance, and the loss of a friend. These are central to the story. Accessibility options change how the story is received. They never change what happens in it.

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-145 | REQUIRED | SYS-09 | Subtitle text size shall have at least four steps. The largest step shall fit the longest authored line in both English and Bangla without clipping. | AC section 2.1; UI section 11 |
| REQ-146 | REQUIRED | SYS-09 | Subtitle background shall offer three choices: none, a solid backing panel, and a semi-transparent panel. The default is the backing panel. | AC section 2.2 |
| REQ-147 | REQUIRED | SYS-09 | Subtitle contrast against any background the scene can produce shall pass a QA contrast check set by the Graphics Director. | AC section 2.2 |
| REQ-148 | REQUIRED | SYS-09 | Speaker identity shall not depend on colour. The speaker label shall use a different weight or style from the spoken text. | AC sections 2.2 and 2.4 |
| REQ-149 | REQUIRED | SYS-09 | Subtitle reading time shall scale with line length and shall be extendable in settings. A subtitle shall not be removed while the player is still reading it, unless the player has chosen to skip. | UI section 7; AC section 9 item 2 |
| REQ-150 | REQUIRED | SYS-09 | Auto-advance of subtitles shall be switchable off, so that every line waits for the player. | AC section 10 item 3 |
| REQ-151 | REQUIRED | SYS-09 | Colour shall never be the only carrier of meaning. Source Check results, tone labels, and radio channels shall use words or shapes as well. | AC section 3 items 1 to 5 |
| REQ-152 | REQUIRED | SYS-09 | Every colour state shall be verified by QA under standard colour-vision simulations. QA shall report failures to the Graphics Director and shall not fix them. | AC section 3 item 6 |
| REQ-153 | REQUIRED | SYS-09 | Reduced motion shall turn off camera sway and head bob, replace camera shake with a still camera and a subtitle or sound cue, provide a reduced form of memory sequences, and offer letterbox and title-card removal. | AC section 5 |
| REQ-154 | REQUIRED | SYS-09 | No element shall flash at a rate that can trigger a photosensitive reaction. The engineering limit is three flashes per second, and QA shall test every scene transition against it. | AC section 5 item 6; ENG (3 per second set as engineering limit, to be confirmed by QA) |
| REQ-155 | REQUIRED | SYS-09 | Content warnings shall be set to full, summary, or none. Turning warnings off shall not remove any scene. | AC section 7 item 1 |
| REQ-156 | REQUIRED | SYS-09 | Each content-warned scene shall have a gentler form. The gentler form shall keep every fact and every decision, and shall have equal mechanics and outcomes. | AC section 7 items 4 and 6 |
| REQ-157 | REQUIRED | SYS-09 | The content warning text shall name the kind of content in plain language and shall offer enter or gentler form. Mission 5 shall not be a skip target: the loss is delivered in either form. | AC section 7 items 3 and 7 |
| REQ-158 | REQUIRED | SYS-09 | The content warning screen shall appear before play and shall be re-readable from the menu. Its resource line shall use wording that the Narrative Director and Owner approve. | CB section 0 rule 6; AC section 7 item 8 (ASSUMPTION) |
| REQ-159 | OPTIONAL | SYS-09 | An audio description track shall describe key visuals in one to two sentences, in the gap before dialogue, and shall never describe injuries in close detail. | AC section 4 |
| REQ-160 | REQUIRED | SYS-09 | Input remapping shall offer two bindings per action, a reset to defaults, conflict warnings that require the player to resolve a clash, and tap-to-toggle for hold actions. | AC section 8 items 2 to 4 |
| REQ-161 | REQUIRED | SYS-17 | Text-to-speech shall be off by default and shall read only the content the player chooses. It shall read the source label before the message, shall offer play, pause, stop, and skip, shall never auto-advance, and shall offer adjustable rate. | AC section 6 items 1, 2, 5, and 6 |
| REQ-162 | REQUIRED | SYS-17 | Where no Bangla voice exists on a platform, text-to-speech shall read the English subtitle and the setting shall say so. | AC section 6 item 3 (UNVERIFIED availability) |
| REQ-163 | REQUIRED | SYS-09 | Pausing shall keep ambient audio playing by default. The player may change this setting. | AC section 9 item 4; PS section 11 |
| REQ-164 | REQUIRED | SYS-09 | Scene skip (skip-to-read) shall show a visible control and the scene's text form, then the same choices. It shall never skip a decision, a required memory's content, or a required line of information. | AC section 10 items 1 and 2 |
| REQ-165 | REQUIRED | SYS-09 | No assist option shall change a decision, a variable, an ending, or whether a scene occurs. QA shall verify that the same ending is reached under the full set of assist options. | AC section 9 and design check |
| REQ-166 | REQUIRED | SYS-09 | No difficulty tier shall change the story outcome. | GD section 8 item 14; AC section 9 |
| REQ-167 | OPTIONAL | SYS-09 | A setting may extend the caller windows in REQ-020. This is subject to design review, because the windows are story content and not decisions. | AC section 9 item 2 (Reading Assist, extended by analogy); ENG |
| REQ-168 | REQUIRED | SYS-09 | Scene and movement comfort settings shall include turning speed, walking speed, and a sprint toggle where sprint exists. | AC section 9 item 5; PS section 2 |
| REQ-169 | REQUIRED | SYS-09 | The campaign shall be playable with every assist option off, and with every assist option on, without a change of outcome. | AC section 9 design check |

## 5. Save-data integrity tests

These requirements state the tests QA runs on the save system. They are numbered so they can be traced to the rules above.

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-170 | REQUIRED | SYS-04 | QA shall interrupt a save write and confirm the previous slot is intact (test of REQ-049). | ENG |
| REQ-171 | REQUIRED | SYS-04 | QA shall corrupt a record (truncate it, alter one field) and confirm the previous-checkpoint offer (test of REQ-048). | ENG |
| REQ-172 | REQUIRED | SYS-04 | QA shall simulate a full storage quota and confirm the player sees a failure message (test of REQ-047). | ENG |
| REQ-173 | REQUIRED | SYS-04 | QA shall load a record with a newer schema version and confirm it is refused and not modified (test of REQ-050). | ENG |
| REQ-174 | REQUIRED | SYS-04 | QA shall replay the same choices from a checkpoint and confirm the same ending (test of REQ-055). | ENG |
| REQ-175 | REQUIRED | SYS-03 | QA shall verify the TRUTH_DISCLOSED formula at every checkpoint in CH06 and CH07 (test of REQ-029). | ENG |

## 6. Build, validation, and platform

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-176 | REQUIRED | Build | Asset validation shall run before every build. A validation failure shall block the build. | `ASSET_PIPELINE.md` section 8 |
| REQ-177 | REQUIRED | Build | Story data (dialogue, decisions, resolver, character table) shall validate against its schema before build. Dialogue IDs shall be unique. | ENG; architecture section 5 |
| REQ-178 | REQUIRED | Build | The build shall be reproducible from a configuration file, and it shall not deploy without approval. | TR (LST-TSK-093) |
| REQ-179 | REQUIRED | Build | Engineering shall write a statement that the slice has no online or backend dependency. | TR (LST-TSK-095) |
| REQ-180 | REQUIRED | SYS-10 | Source geographic layers shall be immutable. Gameplay adjustments shall be stored in a separate design layer that cites a decision reference. | CB section 6; MG section 5 item 1 |
| REQ-181 | REQUIRED | SYS-10 | Every geographic area shall carry a coverage status from VERIFIED, PARTIALLY VERIFIED, UNVERIFIED, MISSING, and OUTDATED. An area shall be shown as VERIFIED only when its status is VERIFIED. | CB section 6; MDS section 2 |
| REQ-182 | REQUIRED | SYS-10 | Real streets, neighbourhoods, and landmarks shall keep their real names and positions. Gameplay shall not move a landmark or straighten a street. | CB section 6 |
| REQ-183 | REQUIRED | SYS-10 | The import pipeline shall reject any geographic layer that lacks a licence record. | MG section 5 item 5; `ASSET_PIPELINE.md` section 8 |
| REQ-184 | REQUIRED | SYS-10 | The import pipeline shall reject any content derived from Google Maps or Google photorealistic tiles. | CB section 6 and section 11; MG section 2 |
| REQ-185 | REQUIRED | SYS-10 | Each area with a sensitive site shall carry a flag, and the site shall be validated as ambient-only. | CB section 6 |
| REQ-186 | REQUIRED | SYS-10 | A derived road graph shall not be shipped without an owner decision and legal review. | MG section 5 item 3 |
| REQ-187 | REQUIRED | SYS-10 | Data acquisition from Nominatim shall keep to one request per second and shall identify the application in the User-Agent. | MDS section 1 and MG section 2 (Nominatim usage policy) |
| REQ-188 | REQUIRED | SYS-10 | The vertical slice shall be the Patenga coastal zone only if the owner confirms DEC-006. Its layout shall be verified before any authoring. | CB section 6; GD section 9 (Vertical slice); DEC-006 pending |
| REQ-189 | OPTIONAL | SYS-10 | Geographic data for areas beyond the vertical slice may be added after the slice. | GD section 8 item 4 (no open world); ENG |
| REQ-190 | REQUIRED | SYS-10 | Each geographic layer shall load per active area. The whole city shall not be loaded at once. | ENG |

## 7. Platform, scope exclusions, and extensions

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-191 | REQUIRED | Scope | The campaign shall include no technical military simulation: no unit movement, ordnance, signal propagation, or tactical decision-making. | GD section 8 item 1 |
| REQ-192 | REQUIRED | Scope | The campaign shall include no voice input and shall not use the microphone. | GD section 8 item 11 |
| REQ-193 | REQUIRED | Scope | The campaign shall include no multiplayer, online leaderboard, or social sharing. | GD section 8 item 12 |
| REQ-194 | REQUIRED | Scope | The campaign shall include no real public figure in any recording, message, or news item. | GD section 8 item 13 |
| REQ-195 | REQUIRED | Scope | The campaign shall include no real-world brand, platform, or product in the fiction. In-world apps shall be fictional. | GD section 8 item 10 |
| REQ-196 | REQUIRED | Scope | The campaign shall include no romance system. | GD section 8 item 8 |
| REQ-197 | OPTIONAL | SYS-14 | The campaign may be built as a browser target. The requirement depends on DEC-004 and the engine decision. | CB section 1 (DEC-004 assumption); `GAME_ENGINE_EVALUATION.md` |
| REQ-198 | OPTIONAL | SYS-13 | The existing online deathmatch may keep working alongside the campaign. | CB section 1 (DEC-004 assumption); GD section 8 item 12 |
| REQ-199 | OPTIONAL | SYS-16 | Playtest telemetry may be collected locally, only with the player's opt-in. It shall be anonymised and shall hold no personal data. | ENG; owner decision |
| REQ-200 | OPTIONAL | SYS-15 | Facial performance playback may be used in dialogue scenes. | ENG; owner decision |

## 8. Performance requirements (TARGETS, to be measured)

Every value in this section is a TARGET. It is not an achieved value. It must be measured on the reference hardware and recorded by QA before it may be reported as met. The reference hardware is an ESTIMATE, not a measurement.

**Reference hardware (ESTIMATE):** a consumer PC with 4 CPU cores, 8 GB of RAM, and a discrete GPU with 4 GB of video memory, in the entry-to-mid class. The exact model is set after the spike.

| REQ | Tag | System | Requirement | Source |
|---|---|---|---|---|
| REQ-201 | REQUIRED | Performance | TARGET: median frame rate of 60 frames per second at the medium preset on the reference hardware. Measured, not achieved. | ENG; hardware ESTIMATE |
| REQ-202 | REQUIRED | Performance | TARGET: 95th-percentile frame time at or below 20 ms at the medium preset in the vertical slice. Measured, not achieved. | ENG |
| REQ-203 | REQUIRED | Performance | TARGET: from title screen to first playable control within 15 seconds on a broadband connection, excluding first-time asset download. Measured, not achieved. | ENG; ESTIMATE |
| REQ-204 | REQUIRED | Performance | TARGET: no scene transition with a visible hitch longer than 100 ms. Measured, not achieved. | ENG |
| REQ-205 | REQUIRED | Performance | TARGET: a save write of a record up to 1 MB completes within 500 ms. Measured, not achieved. | ENG |
| REQ-206 | REQUIRED | Performance | TARGET: peak memory use of the campaign at or below 2 GB on the reference hardware. Measured, not achieved. | ENG; ESTIMATE |
| REQ-207 | OPTIONAL | Performance | TARGET: browser build initial download at or below 60 MB compressed. Applies only if REQ-197 is adopted. Measured, not achieved. | ENG; ESTIMATE |
| REQ-208 | REQUIRED | Performance | The minimum player hardware shall be stated only after measurement. Until then the working estimate is 4 CPU cores, 8 GB RAM, and 4 GB video memory. | ENG; ESTIMATE |

## 9. Counts and traceability

- Total requirement items: 214 (REQ-001 to REQ-214).
- REQUIRED: 203
- OPTIONAL: 11 (REQ-116, 127, 132, 159, 167, 189, 197, 198, 199, 200, 207)
- Check: 203 + 11 = 214.
- Change from the previous draft (208 total, 197 REQUIRED): six REQUIRED rows added (REQ-209 to REQ-214). No row was removed or renumbered. REQ-084 was rewritten and keeps its tag.

Counts were re-run on R-001 with the row-pattern search on the tag column (`^\| REQ-[0-9]{3} \| REQUIRED \|` returns 203; `^\| REQ-[0-9]{3} \| OPTIONAL \|` returns 11; `^\| REQ-[0-9]{3} \|` returns 214). Re-run the same search after any edit. Each REQ appears in exactly one row.

## 10. Open items

| # | Item | Owner | Status |
|---|---|---|---|
| 1 | Folders `03_SCREENPLAY` and `06_CINEMATICS` are now present. Check REQ-002, REQ-128 to REQ-131 and REQ-209 to REQ-214 line by line against them. As of 2026-12-06 (first check) a keyword search found no finale surge, no signal log card, and no cut to black in `CHAPTER_07_THE_LAST_SIGNAL.md`. Revision 3 (2026-12-06): block C07-11 in that file now contains the final question in narration, the surge (sound and hard cut, no body shown) and the four-entry signal-log card. `06_CINEMATICS/FINAL_SEQUENCE.md` was not re-checked in this revision. The earlier note that it shows the question as a text card is unverified and stays open (REQ-214). The C07-11 text has not been checked line by line against REQ-209 to REQ-214. The CH05 "surge" is an earlier tide event and is not the finale. CB 5.0 is not yet written into CH07 | Narrative Director (CH07 and the ending text); Animation Director (FINAL_SEQUENCE); DIR-08 for the check | OPEN (folders present; finale not yet written into them) |
| 2 | Engine choice (LST-TSK-047, OD-13) | Owner | OPEN |
| 3 | Browser build requirement (DEC-004, OD-03) | Owner | OPEN |
| 4 | Vertical-slice area (DEC-006, OD-05) | Owner | OPEN |
| 5 | Whether the forwarding has a player-facing choice (REQ-004) | Narrative Director | OPEN |
| 6 | ASSUMPTION A-1 (Ahanaf's private reason), which MAJ-05 requires | Narrative Director and Owner | OPEN |
| 7 | Numeric variable values are design targets and require playtest (REQ-026, REQ-027) | Creative Director | PENDING |
| 8 | Bangla scope, voice availability, and font (REQ-110 to REQ-116, REQ-162) | Owner and Graphics Director | OPEN |
| 9 | Measured performance values (section 8) | QA, after spike | NOT STARTED |
| 10 | Accessibility standards references and resource wording (REQ-154, REQ-158) | QA; Narrative Director and Owner | TO CONFIRM |
| 11 | DEC-003 to DEC-006 are referenced in the brief but not in the Decision Register, which uses D-0xx numbering (D-007 is open) | CEO | NOT PRESENT (VERIFIED) |
| 12 | Production scope (full screenplay, 110 scene blocks) and prototype scope (PRO + C01, 24 scene blocks) are the CPO scope decision. The CPO has not recorded it in `04_GAMEPLAY/` (GAMEPLAY_DESIGN section 9.1 now uses 110 blocks; the decision record is missing) | CPO (EX-05) to record; DIR-08 notes the dependency | OPEN (dependency) |
| 13 | "12 mission units" (CPO) does not reconcile with `04_GAMEPLAY/MISSION_DESIGN.md`, which defines Mission 0 to Mission 7 (eight missions) | EX-05 with DIR-03 | OPEN (dependency) |
| 14 | Two different slices: the content slice (PRO + C01, CPO) and the geographic vertical slice (DEC-006, Patenga coastal zone, REQ-188). REQ-188 applies to geography only. The two need a joint decision | Owner (DEC-006); CPO | OPEN |
| 15 | REQ-085 gives 12 to 20 minutes per authored scene. Across 110 scene blocks that is far above the 9 to 11 hour full-campaign target. The per-scene unit and the total are not reconciled | EX-05 (GAMEPLAY_DESIGN section 5 and 9.1) | OPEN (dependency) |
| 16 | Whether the CH07 finale carries a content warning under AC section 7 (warnings come before affected scenes). A warning would remove the surprise that CB section 5.0 requires. This is not a decision for DIR-08; it is escalated to EX-02 | EX-02 (CTO), with EX-05 and the Owner | OPEN (escalated) |
| 17 | Status values for the four surviving characters after the finale. REQ-060 defines ACTIVE, MISSING, LOST, and FOUND; CB section 5.0 does not state the value after the surge. The signal log names no one | Narrative Director | OPEN |

## 11. Status

This is a draft requirement set. It is not approved and is not COMPLETE. It goes to QA for independent review against Gates 1 to 6 (`GAME_STUDIO/MANAGEMENT/QUALITY_GATES.md`), then to the responsible executive. No requirement is marked met until it has been tested.
