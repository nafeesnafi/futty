# DEPARTMENT RESPONSIBILITIES: LAST SIGNAL: CHATTOGRAM

**Owner:** COO (EX-03)
**Status:** UNDER REVIEW. Not approved.
**Source of truth for roles:** `GAME_STUDIO/AUTOMATION/roster.py` (positions and authorised and prohibited lists), `GAME_STUDIO/MANAGEMENT/APPROVAL_MATRIX.md` (sign-off), and `LAST_SIGNAL_CHATTOGRAM/CANON_BRIEF.md` section 9 (folder ownership). Where this file and those sources differ, the sources win, and the difference must be reported to the CEO.

---

## 1. Rules that apply to every department

1. **Write only into what you own.** A department writes only into the folders and files listed for it below. Anything else goes to the owning department through its director.
2. **No silent edits.** A department never changes another department's approved work. A change request goes to the owning director, who decides whether to make the change, and the change is recorded. Approved specification changes are logged in `GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md` before the change is made (canon non-negotiable rule 4).
3. **No self-approval.** No department approves its own work as final. QA runs its gate independently, and the executive approves the department result.
4. **QA is read-only for production.** QA writes only to `11_QUALITY_ASSURANCE/`. It reports defects; it does not fix them.
5. **Canon is the floor.** No department may contradict canon sections 1 to 6 without a Decision Register entry and CEO authority.
6. **Sign-off is recorded.** Each approval records the date and the approver's position ID in `APPROVAL_MATRIX.md`.
7. **Owner-level items are not decided by a department.** Spending, publication, deployment, and the title and host project all belong to the Owner or to the CEO, as shown in section 3.

## 2. Department-by-department responsibilities

Each entry lists: the department's director and executive, owned folders and files, what the department must not change, and its sign-off authority. Position IDs follow the roster.

### 2.1 Chief Executive Officer (EX-01)

- **Owned files:** `LAST_SIGNAL_CHATTOGRAM/README.md`, `MASTER_GDD.md`, `PROJECT_STATUS.md`. The Decision Register for the studio (`GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md`), where canon and scope decisions are recorded.
- **Must not change:** the content of any department's folder. The CEO does not perform production tasks (roster, EX-01).
- **Sign-off authority:** integrated deliverables (Studio Gate 6), the M0 documentation approval, the vertical-slice integrated approval, and the approval of roles and job descriptions proposed by the CHRO. Recipient of QA reports, because QA reports to the CEO (decision D-002).

### 2.2 Chief Technology Officer (EX-02)

- **Manages:** Graphics (DIR-01) and Engineering (DIR-08).
- **Owned folders and files:** `09_TECHNICAL_DESIGN/` (technical architecture, engine decision, host-project integration decision, technical budgets approval). Approval of the technical side of `07_ENVIRONMENT/` (through Graphics).
- **Must not change:** the artistic direction (Art), the story, the screenplay, or gameplay rules. The CTO approves technical feasibility, not creative content.
- **Sign-off authority:** engine, architecture, and security changes (then CEO). Graphics and engineering department results (`APPROVAL_MATRIX.md`). Any paid technology licence goes to the Owner for spending approval.

### 2.3 Chief Operating Officer (EX-03), this department

- **Owned folders and files:** `10_PRODUCTION/` (this set: roadmap, responsibilities, task register, dependency matrix, milestones). `PROJECT_MANAGEMENT/TASK_BOARD.md` and `PROJECT_MANAGEMENT/DEPENDENCIES.md` in the studio. The staffing plan and budget plan (proposals only). `BUDGETS.md` in this folder is the financial budget, with every amount MISSING. It is not the technical budget file in `09_TECHNICAL_DESIGN/`. `REVISION_LOG.md` records the changes made in this folder.
- **Must not change:** any department's creative, technical, or QA content. The COO does not perform production tasks. The COO does not approve its own planning documents.
- **Sign-off authority:** the COO approves nothing that is a department deliverable. Its outputs (planning documents) are reviewed by the CEO and approved by the CEO. Spending is for the Owner (`APPROVAL_MATRIX.md`).

### 2.4 Chief Product Officer (EX-05)

- **Manages:** Art (DIR-02), Creative (DIR-03), Narrative (DIR-04), Audio (DIR-05), Animation (DIR-06), and Character (DIR-07).
- **Owned files:** acceptance criteria for the vertical slice (task 057 in the register), and the gameplay acceptance sign-off for `04_GAMEPLAY/`. Co-owner, with the Creative Director, of the `05_BRANCHING_NARRATIVE/` acceptance.
- **Must not change:** story text, art, audio, or animation content. The CPO defines what counts as acceptance, not how a deliverable is written.
- **Sign-off authority:** department deliverables for Art, Creative, Narrative, Audio, Animation, and Character. The CPO's approval comes after the director's review and the QA gate (Studio Gate 5), not before.

### 2.5 Chief Human Resources Officer (EX-04)

- **Owned files:** `GAME_STUDIO/ORGANIZATION/` and the roster in `GAME_STUDIO/AUTOMATION/roster.py`, which is the single source. Job descriptions for any new position.
- **Must not change:** the content of any department's folder.
- **Sign-off authority:** proposes changes to roles and job descriptions. The CEO approves (`APPROVAL_MATRIX.md`).
- **Current action:** the proposal for a geographic research position (task 136, owner decision OD-07).

### 2.6 Creative and Innovation (DIR-03, reports to EX-05)

- **Owned folders:** `04_GAMEPLAY/` (slice scope, core mechanics, combat design, balance tables, interaction flow, geographic design layer), `05_BRANCHING_NARRATIVE/` (decision map, persistent variables, ending model, consequence test). Canon section 9 assigns both to the Creative Director, with the CPO for gameplay acceptance.
- **Owned workers:** Creative Strategist (WRK-CRE-01), Gameplay Innovation Specialist (WRK-CRE-02), Mechanics Designer (WRK-CRE-03), Experience Designer (WRK-CRE-04), Research Specialist (WRK-CRE-05, interim geographic owner), Creative Reviewer (WRK-CRE-06).
- **Must not change:** the content of each branch decision's text and scenes, which belongs to Narrative. The Creative Department sets the structure, the variables, and the ending logic. A plot fact (who did what, when) belongs to Narrative. If a branch needs a new plot fact, the request goes to the Narrative Director.
- **Must not change:** the geography source. The design layer is separate and labelled.
- **Sign-off authority:** Creative department deliverables (through the CPO). The Creative Reviewer reviews other departments' work but does not edit it (roster rule).

### 2.7 Story and Narrative (DIR-04, reports to EX-05)

- **Owned folders:** `01_STORY/` (master plot, lore, setting rules, chapter outlines), `03_SCREENPLAY/` (style guide, Prologue and Chapter 07 screenplays, dialogue, barks, quest and mission text). Canon names the Narrative Director as owner of canon.
- **Owned workers:** Head Story Writer (WRK-NAR-01), Scriptwriter (WRK-NAR-02), Dialogue Writer (WRK-NAR-03), Lore Developer (WRK-NAR-04), Worldbuilding Specialist (WRK-NAR-05), Quest Writer (WRK-NAR-06), Narrative Editor (WRK-NAR-07).
- **Must not change:** character identities (the Character Department owns them), the branch structure (Creative), the geographic facts (the geographic research team), or the dialogue system code (Engineering).
- **Must not change without a Decision Register entry:** any approved plot fact. Canon changes are proposed by the Narrative Director and recorded by the CEO.
- **Sign-off authority:** Narrative department deliverables (through the CPO). Cultural authenticity review (canon check 6) is recorded by the Narrative Director, with the external reviewer if the Owner approves it.

### 2.8 Character Development (DIR-07, reports to EX-05)

- **Owned folders:** `02_CHARACTER_BIBLE/` (character bibles, backstories, behaviour profiles, concept sheets, model identity sheets, rig specifications).
- **Owned workers:** Character Concept Designer (WRK-CHR-01), Character Model Designer (WRK-CHR-02), Character Personality Developer (WRK-CHR-03), Character Backstory Writer (WRK-CHR-04), Character Behavior Designer (WRK-CHR-05), Character Rigging Specialist (WRK-CHR-06).
- **Must not change:** plot events (Narrative), dialogue lines (Narrative), appearance of an approved identity without Character Director approval, or AI code (Engineering).
- **Sign-off authority:** Character department deliverables (through the CPO). Identity sheets require Character Director approval before the Art Department may use them.

### 2.9 Graphics (DIR-01, reports to EX-02)

- **Owned folders (technical side):** the technical part of `07_ENVIRONMENT/`: texture pipeline specification, LOD sets, lighting presets, render configuration and budget reports, effects specifications that touch rendering, and the HUD and menu UI layouts (in-match and menus).
- **Owned workers:** 2D Graphics Designer (WRK-GFX-01), 3D Graphics Designer (WRK-GFX-02), UI Designer (WRK-GFX-03), HUD Designer (WRK-GFX-04), Texture Artist (WRK-GFX-05), Rendering Specialist (WRK-GFX-06), Lighting Specialist (WRK-GFX-07), Visual Effects Artist (WRK-GFX-08).
- **Must not change:** the approved palette or art style (Art), the character model identity (Character), gameplay rules shown in the HUD (Creative sets them), or the engine architecture (CTO).
- **Sign-off authority:** Graphics department results (through the CTO). Render budgets are approved by the CTO.

### 2.10 Art (DIR-02, reports to EX-05)

- **Owned folders (artistic side):** `07_ENVIRONMENT/` artistic files: the art bible, palette and colour rules, concept art, environment art specifications, background and skyline art, prop style sheets, surface art direction, and the title and identity treatment (subject to OD-02).
- **Owned workers:** Concept Artist (WRK-ART-01), Environment Artist (WRK-ART-02), Background Artist (WRK-ART-03), Prop Designer (WRK-ART-04), Texture Artist (Artistic Surface) (WRK-ART-05), Color Specialist (WRK-ART-06), Visual Identity Designer (WRK-ART-07).
- **Must not change:** technical texture formats or budgets (Graphics), gameplay collision (Engineering), or any character identity (Character).
- **Sign-off authority:** the Art Director signs off art specifications (task 097). The CPO approves the Art department result.

### 2.11 Animation (DIR-06, reports to EX-05)

- **Owned folders:** `06_CINEMATICS/` (shot lists, cinematic performance, camera specifications), and the animation pipeline specification.
- **Owned workers:** 2D Animator (WRK-ANI-01), 3D Animator (WRK-ANI-02), Character Animator (WRK-ANI-03), Environment Animator (WRK-ANI-04), Motion Designer (WRK-ANI-05), VFX Animator (WRK-ANI-06), Animation Technical Specialist (WRK-ANI-07).
- **Must not change:** the screenplay (Narrative) or the character design (Character). Cinematic direction is shared with the Creative Director, but the Creative Director does not edit shot lists.
- **Sign-off authority:** Animation department results (through the CPO).

### 2.12 Audio (DIR-05, reports to EX-05)

- **Owned folders:** `07_AUDIO_BIBLE/` (the audio bible, voice direction briefs, mix and integration specifications, music, sound effects, ambience, foley). See section 4 for the numbering issue.
- **Owned workers:** Music Composer (WRK-AUD-01), Sound Designer (WRK-AUD-02), Ambient Audio Specialist (WRK-AUD-03), Foley Artist (WRK-AUD-04), Voice Direction Specialist (WRK-AUD-05), Audio Engineer (WRK-AUD-06).
- **Must not change:** dialogue text (Narrative), gameplay logic that triggers audio (Engineering), or animation timing (Animation; raise the issue with the Animation Director).
- **Sign-off authority:** Audio department results (through the CPO). Recording spend is for the Owner.

### 2.13 Game Engineering (DIR-08, reports to EX-02)

- **Owned folders:** `09_TECHNICAL_DESIGN/` (narrative systems design, runtime specification, save and persistence specification, physics specification, AI implementation plan, authoring tool specification, build configuration). Game code for the prototype, once authorised.
- **Owned workers:** Gameplay Programmer (WRK-ENG-01), Frontend Programmer (WRK-ENG-02), Backend Programmer (WRK-ENG-03), Physics Programmer (WRK-ENG-04), AI Programmer (WRK-ENG-05), Tools Developer (WRK-ENG-06), Build and Deployment Engineer (WRK-ENG-07).
- **Must not change:** approved specs (any department), art or audio assets, or the security policy without CTO approval. Changes to `games/vanguard/` need an approved task and the owning department (canon section 6).
- **Must not do:** deploy to production without Executive and CEO approval, and publish anything before OD-11 is answered.
- **Sign-off authority:** Engineering results through the CTO. Architecture, engine, and security changes go to the CTO, then the CEO.

### 2.14 Quality Assurance (DIR-09, reports to EX-01)

- **Owned folders:** `11_QUALITY_ASSURANCE/` only. This includes the canon-compliance checklist, test plans, QA reports, and the geographic verification report.
- **Owned workers:** Functional Tester (WRK-QA-01), Gameplay Tester (WRK-QA-02), UI Tester (WRK-QA-03), Performance Tester (WRK-QA-04), Compatibility Tester (WRK-QA-05), Regression Tester (WRK-QA-06), Bug Verification Specialist (WRK-QA-07).
- **Must not change:** any production file, any spec, or any expected result to fit a new behaviour. A test expectation changes only with a logged approval (task 103).
- **Sign-off authority:** QA verdicts (Studio Gate 5). QA does not approve, and its verdict is not overridden by any executive without a Decision Register entry and CEO authority.

### 2.15 Geographic research team (no roster position)

- **Owned folders:** `08_CHATTOGRAM_GEOGRAPHY/` only. This includes the source register and licence register, the Patenga extraction, coverage labels, sensitive-site screen, the Patenga validation report, and the metro coverage matrix.
- **Owner, interim:** Research Specialist (WRK-CRE-05). This is a placeholder until the Owner answers OD-07. The open CHRO decision (CHRO-GEO-01, `MILESTONES.md` section 10) decides between a new roster position and an existing owner. This file does not change the roster. The team is required by canon to be independent of narrative and art. The interim owner sits in Creative, so it is independent of Art and Narrative in its outputs, but it reports through the CPO. OD-07 decides whether to add a roster position.
- **Must not change:** the narrative (Narrative), the art (Art), or the gameplay design layer (Creative, which uses the geography as an input and labels its own adjustments). Source geography is never overwritten by a design adjustment.
- **Must not do:** trace or copy from Google Maps content, scrape map services, use unlicensed imagery, or record a real sensitive site as an objective.
- **Sign-off authority:** the team's own outputs are not approved by the team. QA verifies them (task 032). The CPO approves the department result (interim). The CEO approves the arrangement under OD-07.

## 3. Owner-level items (no department decides these)

| Item | Decided by | Recorded in |
|---|---|---|
| Official title (DEC-003) | Owner | Decision Register |
| Host project (DEC-004) | Owner | Decision Register |
| Surname relations (DEC-005) | Owner | Decision Register |
| Vertical-slice area (DEC-006) | Owner | Decision Register |
| Spending on voices, reviewers, licences | Owner | `APPROVAL_MATRIX.md` |
| Publication and deployment | CEO and Owner | `APPROVAL_MATRIX.md` |
| Authorisation of asset and code production | Owner | Decision Register |

## 4. Folder conflicts that must be resolved

1. **`07` is used twice.** The canon assigns `07_ENVIRONMENT` and also `07 AUDIO_BIBLE`. This file uses `07_AUDIO_BIBLE/` as a working name. The CEO must decide the final folder name before task 077 starts. The change is recorded in the Decision Register. No department renames a folder on its own.
2. **`07_ENVIRONMENT` is shared between Art and Graphics.** Each file has one author. Art owns the artistic files and Graphics owns the technical files (section 2.9 and 2.10). A file may be reviewed by the other department but is not co-edited. If both must change a file, the owning director decides and the other director reviews.
3. **`05_BRANCHING_NARRATIVE` sits with Creative, but its content is story.** Creative owns structure and logic. Narrative owns the text and the plot facts. A change to one does not silently change the other.
4. **Geographic research has no roster position.** See section 2.15, the owner decision OD-07, and the open CHRO decision CHRO-GEO-01 (`MILESTONES.md` section 10).
5. **The canon uses DIR-style IDs in some places and roster IDs in others.** Roster IDs are used in the register. The canon's `dir-04` style is the same director, written differently.

## 5. How a cross-department request runs

1. The requesting worker sends the request to its own director.
2. The director checks it against the owning department's folder and the canon.
3. If the owning department must change, the owning director assigns it (workflow Step 4).
4. The change is made as a new revision of the file, with a change note.
5. If the change alters an approved specification, the owning director records it in the Decision Register and the executive approves it.
6. QA re-verifies the affected items, and the approval matrix is updated.

No step may be skipped (workflow rule: "A step may not be skipped").

## 6. Summary table

| Department | Director | Executive | Owned folder(s) | Sign-off authority |
|---|---|---|---|---|
| CEO | n/a | EX-01 | Root files; Decision Register | Integrated deliverables; M0 and slice approvals |
| CTO | n/a | EX-02 | `09_TECHNICAL_DESIGN/` | Architecture, engine, Graphics and Engineering results |
| COO | n/a | EX-03 | `10_PRODUCTION/`; task board | None on department work; plans reviewed by CEO |
| CPO | n/a | EX-05 | Acceptance criteria (057) | Art, Creative, Narrative, Audio, Animation, Character results |
| CHRO | n/a | EX-04 | `ORGANIZATION/`; roster | Roles (proposal; CEO approves) |
| Creative | DIR-03 | EX-05 | `04_GAMEPLAY/`, `05_BRANCHING_NARRATIVE/` | Creative results (via CPO) |
| Narrative | DIR-04 | EX-05 | `01_STORY/`, `03_SCREENPLAY/` | Narrative results (via CPO) |
| Character | DIR-07 | EX-05 | `02_CHARACTER_BIBLE/` | Character results (via CPO) |
| Graphics | DIR-01 | EX-02 | `07_ENVIRONMENT/` (technical), UI layouts | Graphics results (via CTO) |
| Art | DIR-02 | EX-05 | `07_ENVIRONMENT/` (artistic) | Art results (via CPO) |
| Animation | DIR-06 | EX-05 | `06_CINEMATICS/` | Animation results (via CPO) |
| Audio | DIR-05 | EX-05 | `07_AUDIO_BIBLE/` | Audio results (via CPO) |
| Engineering | DIR-08 | EX-02 | `09_TECHNICAL_DESIGN/`, prototype code (when authorised) | Engineering results (via CTO) |
| QA | DIR-09 | EX-01 | `11_QUALITY_ASSURANCE/` | Verdicts (Studio Gate 5); no approval authority |
| Geographic research | none (interim: CRE-05 under DIR-03) | EX-05 (interim) | `08_CHATTOGRAM_GEOGRAPHY/` | Verified by QA; approved by CPO (interim) |
