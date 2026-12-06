# GAME ENGINE EVALUATION — LAST SIGNAL: CHATTOGRAM

**Document:** 09_TECHNICAL_DESIGN / GAME_ENGINE_EVALUATION
**Owner:** Engineering Director (DIR-08), under the CTO (EX-02)
**Status:** DRAFT, UNDER REVIEW. Not approved. Not COMPLETE.
**Task-board ID:** Not assigned. No Engineering entry for this project exists in `GAME_STUDIO/PROJECT_MANAGEMENT/TASK_BOARD.md` at the time of writing.
**Decision required:** DEC (ID to be assigned by the CEO). See section 9. The engine choice is a significant decision and belongs to the Owner.
**Governing brief:** `LAST_SIGNAL_CHATTOGRAM/CANON_BRIEF.md`

---

## 1. Purpose and method

This document evaluates the engine options for the narrative mode of LAST SIGNAL: CHATTOGRAM. It compares four options against the criteria the Owner and CEO set for the technical design. It ends with a recommendation, the conditions that would change it, and the decision the Owner must make.

**Method and limits (VERIFIED facts are about the repository only; everything else is a desk study):**

- This is a desk study. No prototype, benchmark, or import test was run. No engine was installed.
- Facts about the existing repository were checked by reading files. They are labelled VERIFIED below.
- Vendor licensing, pricing, platform-support, and feature claims for Godot, Unity, and Unreal Engine come from model knowledge. They were not re-verified against vendor pages on the date of this document. They are labelled UNVERIFIED and must be checked before the Owner decides.
- Hardware figures are ESTIMATE. None of them is measured.
- Scores in section 5 are judgements by the Engineering Director for comparison. They are not measurements.

## 2. Verified facts about the existing stack

These were checked by reading the repository on 2026-12-06.

| # | Fact | Status | Source |
|---|---|---|---|
| F1 | The host project is a static HTML and JavaScript first-person game. It uses no build step. | VERIFIED | `games/vanguard/index.html` loads scripts directly with `<script src>` tags |
| F2 | Rendering uses a vendored three.js build in `games/shared/lib/three.min.js`. The exact version was not confirmed. | PARTIALLY VERIFIED | File exists. Version string not found by search. |
| F3 | Online play uses PeerJS 1.5.4, vendored in `games/shared/lib/peerjs.min.js`. | VERIFIED | `"version":"1.5.4"` in the file |
| F4 | `api/turn.js` is a Vercel serverless function. It issues TURN credentials from Cloudflare, Metered, or a static configuration. It returns 503 if none is configured. | VERIFIED | Read of `api/turn.js` |
| F5 | Save data uses `localStorage` through a wrapper that silently discards write failures. | VERIFIED | `games/vanguard/js/game.js` lines 7-8 |
| F6 | An existing campaign script (`games/vanguard/js/campaign.js`) and story engine (`narrative.js`) exist. They belong to a different story and use a different save key. | VERIFIED | Read of both files. The campaign header names "OPERATION: ASHES OF VERDAN". |
| F7 | Level geometry is built from box primitives with procedural textures. A search of `games/` for `GLTFLoader`, `.glb`, `.gltf`, `OBJLoader` and `FBXLoader` found no model loader. | VERIFIED for box primitives (`campaign.js` `box()` and `wallX()`, `textures.js`). The absence of a model loader is a search result, not a full code review. | Grep of `games/` |
| F8 | The gameplay design exists in `LAST_SIGNAL_CHATTOGRAM/04_GAMEPLAY/` (GAMEPLAY_DESIGN, PLAYER_SYSTEMS, INTERACTION_SYSTEMS, USER_INTERFACE, ACCESSIBILITY, MISSION_DESIGN). It is UNDER REVIEW and not QA-approved. Its section 9.1 now uses the screenplay count (110 scene blocks), and the earlier estimate of about 40 authored scenes is withdrawn. The screenplay in `03_SCREENPLAY/` holds 110 scene blocks (PRO 12, C01 12, C02 12, C03 12, C04 11, C05 12, C06 16, C07 11, END 12). The scope basis (production: full screenplay, 110 scene blocks; prototype: Prologue plus Chapter 01) is the screenplay count. The CPO decision that scope equals the screenplay is not yet recorded in `04_GAMEPLAY/` and is routed to CPO. This document uses the screenplay count. | VERIFIED for the 110 count (own count 2026-12-06, scene ID lines); the CPO scope decision is a dependency, not yet recorded | `03_SCREENPLAY/*.md` (SCENE ID lines); `04_GAMEPLAY/GAMEPLAY_DESIGN.md` section 9.1 |
| F9 | `DEC-003` to `DEC-006` are referenced in the brief. They are not in `GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md`, which uses the numbering `D-001` to `D-007`. The production plan uses `OD-01` to `OD-13` for open owner decisions. `D-007` (publication of `GAME_STUDIO/`) is open. | VERIFIED | Grep of the register and of `10_PRODUCTION/` |

**Consequence for the evaluation.** The existing web stack is a working prototype base for the deathmatch mode. It is not yet a realistic-fidelity art or cinematic pipeline. Any option is therefore a new production build for the campaign, not a continuation of the existing level code. This matters for the "continue" option in section 4.

**Scale (revised 2026-12-06).** Production scope is the full screenplay: 110 scene blocks across 12 mission units. The prototype and vertical slice is the Prologue plus Chapter 01, which is 24 scene blocks. The gameplay design's older estimate of about 40 authored scenes (`GAMEPLAY_DESIGN.md` section 9.1) is superseded for scene count (`GAMEPLAY_DESIGN.md` section 9.1 now uses 110). Authoring throughput is therefore a criterion (section 3), not a footnote. No engine has been tested against either volume. The "12 mission units" grouping is in `04_GAMEPLAY/MISSION_DESIGN.md` section 1, across eight missions (Mission 0 to Mission 7) plus three codas. It is a proposal, and the CPO scope decision that would adopt it is not yet recorded.

## 3. Criteria and what they mean for this game

The brief sets a realistic and cinematic goal in a real city. The criteria below are the ones the Owner asked to be compared. Each has a plain meaning for LAST SIGNAL.

| Criterion | What it means here |
|---|---|
| Visual fidelity | Realistic, cinematic first-person urban environment, night and dusk lighting, rain, coast at Patenga |
| Geographic environment support | Import of real Chattogram data: road networks, building footprints, terrain, and the coastline, at city scale |
| Performance on modest hardware | A playable campaign on a common consumer PC (ESTIMATE: see section 7) |
| Performance on web targets | A playable build in a browser, relevant to the existing host (DEC-004 assumption) |
| Asset pipeline | Import of glTF or FBX models, textures, and audio; validation; versioning |
| Character animation tooling | Humanoid rigging, retargeting, facial performance, and animation blending for dialogue scenes |
| Cinematic tools | Timeline, camera cuts, sequencing of dialogue, and letterboxed scenes |
| Authoring throughput | Ability to author the production scope (110 scene blocks, 12 mission units) and the prototype (24 scene blocks), with their reusable scene kits, without hand-coding each scene |
| Development complexity | Effort for a small team to reach a vertical slice |
| Hardware requirements (player side) | Minimum and recommended specification for players |
| Licensing cost | Cost of the engine and any royalty or runtime fee for a commercial release |
| Team fit | Whether the studio's worker positions (AI agents, see `GAME_STUDIO/DEPARTMENTS/ENGINEERING/README.md`) can author, import, and build the engine's assets as text files or from a command line. An editor-only or binary-asset workflow scores lower. This is not a question of hiring. |
| Bangla text rendering (not scored) | Correct Bengali shaping, conjunct forms, and font fallback in UI and subtitles (`ACCESSIBILITY.md` section 2.3). None of the four options has been tested for this. It is a required spike check for whichever engine is chosen, and it is UNVERIFIED for all four. |

## 4. The four options

### 4.1 Option A — Continue with the existing three.js web stack

**What it is.** Extend the current static JavaScript project. Use three.js for rendering and the existing story engine pattern for scripts.

**Strengths.**
- No engine licence. three.js is MIT-licensed (UNVERIFIED for the vendored version; the licence file is present as `three.LICENSE`).
- Runs in any modern browser with no install. Matches the existing host and the no-build-step design (F1).
- Lowest player hardware requirement of the four options (ESTIMATE).
- Existing code can be reused: the promise-based script helpers and subtitle engine in `narrative.js` (F6), the audio code, and the online layer.

**Weaknesses against the criteria.**
- Fidelity: three.js provides physically based materials and shadows. Reaching a realistic cinematic look requires custom work in global illumination, shadow quality, post-processing, and LOD. Each piece is a project in itself (F7).
- Geography: three.js has no first-party city-scale terrain or building pipeline. A tile loader would be a third-party dependency that needs its own licence record.
- Animation: no retargeting pipeline, no blend-tree tooling, no facial performance system. Animation would be built on the glTF `AnimationMixer` by hand.
- Cinematics: no timeline or camera-cut editor. Scenes would be scripted in code, which slows writers and directors.
- Development complexity: the team would build the editor, pipeline, and cinematic tools itself.

**Summary.** The cheapest and most web-native option. Its ceiling for the realistic-cinematic goal is the lowest of the four, and most of the gap would be filled by custom tools.

### 4.2 Option B — Godot Engine (version 4 series)

**What it is.** An open-source engine with GDScript and C# support and a web export.

**Strengths.**
- Free and open-source under the MIT licence (UNVERIFIED for the current release).
- Web export is a first-party feature (UNVERIFIED). Threaded web builds need cross-origin isolation headers, which the current static host may not send.
- Light footprint. Small-team friendly. Lower development complexity than Unity or Unreal (ESTIMATE).
- glTF import is first-party (UNVERIFIED).
- Scenes and scripts are plain text files, which suits worker positions that author and review as text. A headless command-line export is expected but UNVERIFIED and must be spiked.

**Weaknesses against the criteria.**
- Fidelity: the rendering pipeline is capable and improving, but its realistic-lighting ceiling is below Unreal and Unity HDRP at the same asset quality (UNVERIFIED comparison).
- Geography: no first-party city-scale terrain or 3D-tile streaming. Community add-ons exist for map and terrain data, and each would need a licence and maintenance review (UNVERIFIED).
- Cinematics: `AnimationPlayer` and tweening cover simple sequences. There is no Sequencer or Timeline equivalent with the same depth (UNVERIFIED).
- Animation: retargeting and facial performance tooling are less mature than in Unity or Unreal (UNVERIFIED).

**Summary.** The best fit for licence cost and web export, with a moderate fidelity ceiling and weaker geographic and cinematic tooling.

### 4.3 Option C — Unity (version 6 series, Universal Render Pipeline)

**What it is.** A commercial engine with C#, the Universal Render Pipeline (URP) for scalable rendering, and the High Definition Render Pipeline (HDRP) for higher fidelity.

**Strengths.**
- Cinematic tools: Timeline and Cinemachine are mature first-party tools for scripted camera work (UNVERIFIED for the current version).
- Animation: Humanoid retargeting, Animation Rigging, and blend trees are first-party (UNVERIFIED).
- Geography: Cesium for Unity provides 3D-tile and globe-scale data streaming (UNVERIFIED). OpenStreetMap-derived building data can be imported through a documented pipeline, subject to the ODbL attribution rules in `ASSET_PIPELINE.md`.
- URP runs on modest hardware with reasonable scalability (ESTIMATE). HDRP is available for higher-end targets.
- A WebGL export exists (UNVERIFIED). Build size and threading constraints need testing.
- Large community, many documented production patterns.

**Weaknesses against the criteria.**
- Licensing: the engine licence is tiered by revenue and company size. Current thresholds and terms must be checked before a decision (UNVERIFIED). This is a real cost item for a commercial release.
- Web export: WebGL builds are usually larger than a three.js page and need a build step outside the repository. The current repository has no build step (F1). Adopting Unity would change the hosting model for the campaign.
- Team fit: the workflow is centred on the editor. Scenes are serialised as text, but normal authoring and builds run through the editor. Batch-mode builds from a command line are expected but UNVERIFIED and must be spiked. The existing code is JavaScript (F1), so C# is a new language for this repository.
- Fidelity at the top end needs HDRP and higher-end hardware, which conflicts with the modest-hardware target.

**Summary.** The most balanced option across the criteria. It has strong cinematic, animation, and geographic tooling at moderate cost, with an export path to the web that changes the hosting model.

### 4.4 Option D — Unreal Engine (version 5 series)

**What it is.** A commercial engine with Blueprints and C++, Lumen global illumination, Nanite geometry, Sequencer for cinematics, and MetaHuman character tooling.

**Strengths.**
- Visual fidelity: the highest ceiling of the four options for realistic lighting and detail (UNVERIFIED comparison).
- Cinematics: Sequencer is the most complete first-party cinematic editor of the four (UNVERIFIED).
- Animation: Control Rig, IK Retargeter, and MetaHuman give the strongest character tooling (UNVERIFIED). MetaHuman licensing terms need a separate check.
- Geography: Cesium for Unreal provides 3D-tile streaming (UNVERIFIED). Unreal's World Partition handles large levels.
- Asset pipeline: mature import for glTF, FBX, and audio.

**Weaknesses against the criteria.**
- Web target: Unreal Engine 5 does not provide a browser (HTML5) export target (UNVERIFIED). This would take the campaign off the existing web host entirely.
- Hardware: Lumen and Nanite are demanding. Reaching the modest-hardware target needs aggressive scalability settings and may still fall short (ESTIMATE).
- Development complexity: the highest of the four. It needs experienced engine programmers and large content teams for the ceiling to pay off.
- Licensing: royalty terms apply above a revenue threshold (UNVERIFIED). Terms change, so they must be checked.
- Team fit: the core assets are binary (`.uasset` and related) and depend on the editor, so worker positions cannot author or diff most of the content as text. C++ and Blueprint are new to the repository.

**Summary.** The best fidelity and cinematic tooling. It fails the web-target criterion and is the heaviest on modest hardware and team effort.

## 5. Comparison

Scores run from 1 (weak) to 5 (strong). For the hardware row, higher means lower requirement, so a higher score is better for the player. These are judgements, not measurements.

| Criterion | A three.js | B Godot 4 | C Unity 6 URP | D Unreal 5 |
|---|---|---|---|---|
| Visual fidelity (realistic, cinematic) | 2 | 3 | 4 | 5 |
| Geographic environment support | 2 | 2 | 4 | 4 |
| Performance on modest hardware | 4 | 4 | 4 | 2 |
| Performance on web targets | 5 | 4 | 3 | 1 |
| Asset pipeline | 2 | 4 | 4 | 5 |
| Character animation tooling | 2 | 3 | 4 | 5 |
| Cinematic tools | 1 | 3 | 4 | 5 |
| Authoring throughput (110 scene blocks; scored against the earlier 40-scene figure, not re-scored) | 2 | 4 | 4 | 2 |
| Development complexity (higher = easier) | 2 | 4 | 3 | 2 |
| Hardware requirements for player (higher = lower need) | 4 | 4 | 3 | 1 |
| Licensing cost (higher = cheaper or free) | 5 | 5 | 3 | 4 |
| Team fit (text-authored, buildable from a command line by worker positions) | 4 | 4 | 3 | 1 |
| **Total (of 60)** | **35** | **44** | **43** | **37** |

**Reading the table.** Under equal weights, Option B (Godot) scores 44 and Option C (Unity) scores 43. The one-point difference is within the uncertainty of desk scoring, and the scores for B and C rest on UNVERIFIED vendor claims. The unweighted total therefore does not select an engine. The recommendation in section 6 depends on a weighting that the Owner must set. The goal criteria named in the brief (visual fidelity, geographic environment, animation, and cinematic tools) total 11 for B, 16 for C, 7 for A, and 19 for D. Option C is the strongest of the three options that run in a browser on that subset. Option B is stronger on licence cost, complexity, and team fit. The web-target score for Option C is 3, not 5, and its licence cost is to be verified. Option D has the highest fidelity score and fails on web and modest hardware. Option A is strongest on web and cost and weakest on fidelity and tooling. The weighting between fidelity and web reach is the real question, and it belongs to the Owner (see section 9). No weighting has been applied to the totals in this document.

**Scope caveat on scores.** The authoring-throughput row was scored against the earlier estimate of about 40 scenes. It has not been re-scored for the 109-scene production scope. Re-scoring is part of the spike (section 7). It may change the totals, and it is not done in this revision.

## 6. Recommendation

**Recommended option for the narrative mode: Option C, Unity 6 with the Universal Render Pipeline, subject to a time-boxed spike and to the licence check.**

**Conditions and approvals attached to this recommendation (added 2026-12-06).** The recommendation is conditional on three things, and it is not adopted until all three are met:
1. **Build spike.** A time-boxed spike run against the exit criteria in section 7. It must show a headless build with no editor interaction, a measured frame time and memory use, the WebGL build size, the Bangla text rendering check in section 3, and a scene-authoring test at production volume (110 scene blocks). The time-box length is not set in this document. The COO (EX-03) sets it.
2. **Licence check.** Current Unity licence terms and thresholds are UNVERIFIED. They must be checked against the vendor's published terms before the decision (section 4.3 and section 8).
3. **Owner approval of the weighting.** The Owner must approve the weighting of the criteria in section 5. No weighting has been applied. The unweighted totals do not select an engine (B 44, C 43), so the weighting is the decision (section 9).

**Justification.**

1. **Fidelity against hardware.** Unity URP gives a realistic, cinematic look at a hardware cost that is plausible for the modest-hardware target (ESTIMATE). Unreal's ceiling is higher, but its default features do not fit modest hardware without heavy compromise. For a story-led game the practical goal is a convincing city, not the top of the fidelity range.
2. **Cinematics and animation.** Timeline, Cinemachine, and Humanoid retargeting map directly to the brief's cinematic first-person, dialogue-heavy chapters. They reduce the custom tool work that Option A would require.
3. **Geography.** Cesium for Unity supports city-scale 3D tiles. This fits the geographic-environment requirement in section 3, provided every data source passes the licence and provenance rules in `ASSET_PIPELINE.md`.
4. **Web reach as a secondary target.** A WebGL build keeps the browser path open. The decision to ship a browser build is separate and is recorded as a condition in section 7.
5. **Cost and workflow.** The licence cost is real but tiered, and it can be checked before commitment. Unity's scene files are text, which is better than Unreal's binary assets for worker positions, but its normal workflow is editor-driven. This is the weakest part of the recommendation. The spike must show that asset import and a build can run from a command line before the choice is confirmed.

**What this recommendation does not do.** It does not start production. Constitution section 6 forbids game production before the Owner gives the first assignment. The recommendation is a proposal for the Owner's decision. No engine has been installed or chosen.

**Why not Option D.** The strongest fidelity and cinematic tools do not outweigh the lack of a browser target and the hardware and team cost. If the Owner removes the web target and accepts a high hardware floor, this recommendation should be reopened (section 7).

**Why not Option A.** Continuing the current stack is the cheapest path to a playable web build. It is not the best path to the realistic-cinematic goal, because most of the cinematic and geographic tooling would have to be built by the studio. It remains the right answer for the deathmatch mode, which is unaffected by this decision (DEC-004 assumption).

**Why not Option B.** Godot scores one point higher on the unweighted total and is the better fit for text-authored, command-line workflows and for licence cost. It is weaker on geographic tooling and on cinematic depth (section 5 subset: 11 against 16). If the Owner weights licence cost, team fit, and the browser target above fidelity and cinematic tools, Godot becomes the preferred option. That is a legitimate choice, and it is the Owner's to make.

## 7. What would change the recommendation

The recommendation should be reopened if any of the following is true. Each is a spike exit criterion: a test that must pass or fail on evidence, not on opinion.

| # | Condition | Would move the recommendation toward |
|---|---|---|
| 1 | Owner confirms that a browser build is not required for the campaign (DEC-004 resolved as a downloadable product) | Option D (Unreal) if fidelity is the top priority |
| 2 | Owner sets licence cost as the first priority | Option B (Godot) |
| 3 | Spike shows Unity WebGL build is larger than an acceptable web download (target to be set by the Owner; the spike measures the actual size) | Option A for the web build, with Unity for a downloadable build |
| 4 | Spike shows URP cannot reach the TARGET frame time on the reference hardware (see SYSTEM_REQUIREMENTS.md) | Option D or a lower fidelity target |
| 5 | Cesium for Unity cannot import the Chattogram OSM and elevation layers within the licence rules | Option D (Cesium for Unreal, same licence check) or a custom importer |
| 6 | Checked licence terms for Unity change the cost above the Owner's budget | Option B or Option A |
| 7 | The studio cannot produce realistic binary art at the target quality, whatever the engine | Engine choice matters less. The art pipeline becomes the blocker and the Art Director must reassess scope before any engine decision. |
| 8 | The spike cannot import assets and build the campaign from a command line without the editor | Option B (text-authored, headless build expected; UNVERIFIED) |
| 9 | Owner weights licence cost, team fit, and the browser target above fidelity and cinematic tools | Option B (Godot), which leads the unweighted total by one point |
| 10 | Scene-authoring spike shows the 110-scene production scope (or the 24-scene prototype) cannot be authored at acceptable throughput in the chosen engine | Reopen scope (the cut order in GAMEPLAY section 9.1, once the CPO scope record exists) before any engine choice |

**Spike exit criteria (proposed, to be run only after an assignment).** A spike of one Patenga block at ESTIMATE scale. It must include: import of one OSM-derived building layer and one elevation layer under the licence rules in `ASSET_PIPELINE.md`; one humanoid character with a dialogue animation; one 60-second cinematic sequence; a build of the spike produced from a command line with no editor interaction; a measured frame time and memory use on the reference hardware; and one dialogue scene authored by a worker position from the scene template, timed against the GDD's authoring estimate. The spike results replace every ESTIMATE in this document.

## 8. Risks specific to the recommendation

- **Licence drift.** Engine licence terms change. The licence record must be re-checked on the decision date and again before any release.
- **Data licensing.** OpenStreetMap data is ODbL. Derived databases may carry share-alike obligations. This is an owner and legal question (UNVERIFIED for this project). It is not resolved here.
- **Google-derived content.** The Google Maps screenshot is a visual reference only (CANON_BRIEF section 11). It must never enter the asset pipeline as geometry or texture. Cesium's Google photorealistic tiles must not be used for this project for that reason.
- **Vendor lock-in.** Unity and Unreal project formats are not portable to other engines. Keeping narrative data in engine-neutral JSON (see `TECHNICAL_ARCHITECTURE.md`) limits that risk.
- **Two-engine split.** Keeping the deathmatch on three.js and the campaign on Unity doubles the stack. This is acceptable only if the Owner decides the campaign is a separate product.

## 9. Decision required from the Owner

**DEC (ID to be assigned by the CEO): Choose the engine for the LAST SIGNAL: CHATTOGRAM narrative mode.** The production plan tracks this as task LST-TSK-047 (owner EX-02, open decision OD-13). The Decision Register uses D-0xx numbering and does not yet hold this entry. The CEO assigns the ID.

Options to decide between: A (three.js), B (Godot 4), C (Unity 6 URP), D (Unreal 5).

The Owner must also set the weighting of the criteria in section 5. The unweighted totals are a tie within uncertainty (B 44, C 43), so the weighting is itself the decision.

The Owner must also decide the following, because they change the engine answer:

1. Whether the campaign must run in a browser (DEC-004, host project).
2. The acceptable web download size and the minimum player hardware.
3. The licence cost ceiling for the engine and any royalty.
4. Whether the campaign ships alongside the deathmatch or as a separate product.

Until this decision is recorded in `GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md`, no engine is adopted, and no engine-specific work may begin. The Engineering Director has not logged this decision, because the register entry is for the CEO to assign.

## 10. Next steps (proposed, not started)

1. Owner reviews this document and answers section 9.
2. CEO assigns a DEC ID and records the decision.
3. If an engine is chosen, COO issues a task-board assignment for a spike against the exit criteria in section 7.
4. QA reviews the spike results independently before the engine decision is confirmed.
5. Licence and provenance records are created for the engine and every data source (see `ASSET_PIPELINE.md`).

## 11. Sources and status summary

| Item | Status |
|---|---|
| Repository facts F1-F9 | VERIFIED or PARTIALLY VERIFIED as marked in section 2 |
| Engine feature and licence claims | UNVERIFIED (model knowledge, not re-checked on 2026-12-06) |
| Hardware figures | ESTIMATE |
| Scores in section 5 | Engineering Director judgement |
| Recommendation | Proposal. Owner decision required. |
