# LAST SIGNAL: CHATTOGRAM — Player Systems

**Status: UNDER REVIEW.** Drafted by the Chief Product Officer (EX-05). Not QA-approved.
**Read with:** `GAMEPLAY_DESIGN.md` (pillars, loop, non-goals), `INTERACTION_SYSTEMS.md` (conversation and investigation), `USER_INTERFACE.md` (layout), `ACCESSIBILITY.md` (input remapping, pacing).
**Scope:** how the player moves, acts, carries information, records decisions and saves progress. Visual style, palette, fonts and audio direction belong to the Art, Graphics and Audio directors and are not specified here.

---

## 1. Player character and perspective

- The player is **Montasir Mustafa** (24). The camera is first-person, and the protagonist's voice is heard in narration only at scripted moments (canon section 3: "First-person narration").
- The player never sees a full body model in normal play. Hands are visible when the player holds the phone or a document, and when interacting with an object. The rifle is visible as a slung prop only (ASSUMPTION, see `GAMEPLAY_DESIGN.md`, section 6.3).
- Montasir's dialogue lines are not voiced by player input. He speaks only through the conversation system's authored responses (see `INTERACTION_SYSTEMS.md`, section 2). This keeps the character consistent with canon while the player chooses his stance.

## 2. Movement

| Action | Purpose | Notes |
|---|---|---|
| Walk | Default movement | Speed is slower in conversation and in quiet scenes, not in response to any timer. |
| Sprint | Used rarely; mostly for emergency scenes | Disabled during conversation, decision prompts and Source Check. Optional in exploration. |
| Look | Camera control | Sensitivity configurable. Head sway and camera shake can be reduced (see `ACCESSIBILITY.md`, section 5). |
| Stop and listen | A dedicated hold action that pauses the player and raises the ambient audio mix | Used in the Quiet Hour and in memory sequences. Holding is always optional. |

Design constraints:

- **No jump, no crouch, no climbing, no vaulting.** None of these movement types is needed for narrative. Avoiding them removes a class of traversal bugs and keeps the player focused on listening.
- **No stamina bar.** Stamina implies combat and survival pressure that the game does not contain.
- **Collision** is simple: walls, doors and furniture. Civilians and team members have simple avoidance. Engineering must ensure the player cannot become stuck at a conversation point (ASSUMPTION, to be tested).
- **Doors** open with one interaction. Some doors are scripted to stay closed until a scene allows them to open, and the game explains this in-world (a closed shutter, a locked office, a crowd).

## 3. Interaction

There is one contextual **Interact** action. When an object, a person, a document or a phone can be used, a single prompt shows its name and the action. The prompt is the only on-screen element that appears in the world.

Interaction types:

- **Talk** — start a conversation with a person (see `INTERACTION_SYSTEMS.md`).
- **Examine** — look at an object. Examining some objects triggers a memory sequence (see `INTERACTION_SYSTEMS.md`, section 5).
- **Read** — read a printed or screen document (a list, a sign, a notice).
- **Assist** — begin a civilian or team assistance task (see `MISSION_DESIGN.md`).
- **Use phone** — open the phone for the scene's current item or task.
- **Take** — pick up a Keepsake (section 4). Only Keepsakes can be taken.

Rules:

- Interaction never takes the player out of first-person view except for documents, which open in a full-screen panel.
- Interaction prompts never blink or flash. They appear and disappear with a short fade.
- If two interactions are in range, the nearer one wins. The player can cancel by walking away.

## 4. Inventory: Keepsakes (justified and minimal)

**Decision: the game has no general inventory.** It has a single **Keepsakes** shelf, limited to a fixed set of story objects. Inventory is included only because the canon requires memory sequences triggered by objects (canon section 4 and the brief for INTERACTION_SYSTEMS), and because some objects must be carried between scenes to be read later.

**Justification (narrative necessity):**

1. A memory sequence that is triggered by an object requires the object to exist in the player's possession across scenes. A cap on the number of such objects keeps the memories specific.
2. Some documents (a handwritten list, a printed roster, a ticket) must remain available for Source Check in a later scene. The phone can photograph documents, but the physical object is what can be compared. Keepsakes provide that comparison in a single list.
3. Nafees's handwritten note and Ahanaf's notebook page are narrative objects. Their presence in the Keepsakes shelf after the chapter in which they are lost is part of the emotional design (see `MISSION_DESIGN.md`, Mission 5).

**Constraints:**

- Maximum **six** Keepsakes at any one time. Keepsakes are added and removed by story events, not by the player's choice. (ASSUMPTION: a player may choose to drop one Keepsake in a scene where it is not required. This is not needed for the story and can be cut.)
- Keepsakes have no weight, stats, durability, crafting or combat use.
- Keepsakes are shown as a short list with a one-line description and an image. They are not a grid, and there is no sorting or filtering.
- No item is consumed. Nothing in the game is used up.
- Keepsakes are part of the save state (section 9).

## 5. Phone interface

The phone is Montasir's personal device with a fictional in-world messaging app named **Tidemark**. It is the game's main information surface. It has five apps.

| App | Purpose | Notes |
|---|---|---|
| **Messages** | Message history, with threads per contact or unit | Shows incoming and outgoing messages. Messages can carry attachments (audio, image, document). Read state is tracked. |
| **Recordings** | Playback of recorded audio, including the disputed recording | Section 7 covers playback. |
| **Sources** | Source Check: the verification board | Lists the item under check, the available sources, and the result. Section 6 covers it. |
| **Contacts** | Names, roles and last-known numbers | Contact details are fictional. Unlocks through story events. |
| **Journal** | Decision log and a short personal note stream | Section 8 covers it. |

Phone rules:

- The phone is opened by the player with one action and closed with one action. It cannot be opened during a decision prompt; the decision prompt is shown first.
- Messages do not vanish. The full history is kept for the entire campaign, and scrolling is always possible.
- A message's **source label** (sender, route, time, place-of-origin text if known) is always visible and cannot be hidden. Missing labels are displayed as "unknown" rather than blank, because the game's core skill depends on noticing missing information.
- The phone has no network. Messages arrive by scripted events. The fiction explains this as signal failure in the crisis, which is canon (Chapter 01 THE STATIC). It is a narrative constraint, not a simulation.
- **Battery and signal** are not gameplay systems. A signal indicator may appear as a narrative cue (no signal, weak signal) and has no effect on what can be done.
- The phone does not display a clock that counts down to anything.

## 6. Source Check (verification workflow)

Source Check is the verification mechanic described in `GAMEPLAY_DESIGN.md`, section 4.4. Its player-facing rules:

1. The player selects an item in **Messages** or **Recordings** and chooses **Check**. The item then appears in the Sources app.
2. The Sources app lists **sources** available for that item. A source is another message, a radio log entry, a contact's statement, a file summary, or an observation the player makes in the scene (for example, a visible notice). The number of sources depends on the mission.
3. The player marks each source as **Compared**. Comparing takes no real time and cannot be failed. What the player learns depends on which sources they compare and how they read them.
4. The player sets a result: **Confirmed**, **Partly confirmed**, **Unconfirmed**, or **Contradicted**. The result is the player's, not the game's. The game then shows a basis line, for example "Two sources disagree on the time."
5. A result set on an item is shown in the Sources app and the Journal. A result does not write a persistent variable or a flag. Any later reaction to a result is authored in the screenplay block that shows it, and only in that block. The player may change a result before the chapter ends. A changed result is recorded in the Journal as "Revised", with the earlier result visible.
6. A result can be wrong. The game does not grade the result during play. It records it, and characters react to it later.

Rules for Source Check outcomes:

- **Correct result.** The sources that support the correct conclusion are visible from the start. The player who compares them finds it.
- **Partly correct.** The player has compared some sources, but not the one that contradicts the conclusion.
- **Wrong.** The player has either compared too few sources or has reached a conclusion the evidence does not support. The game does not say "wrong"; it shows the basis line and a later scene shows the consequence.

Source Check has no timer and no penalty for taking longer.

## 7. Recorded audio playback

- Recordings are played through the **Recordings** app. The player can play, pause, rewind 10 seconds, and restart. Speed is fixed at normal.
- Every recording has a **transcript** that is available as text. The transcript is authored and matches the audio. Subtitles follow the same text (see `USER_INTERFACE.md`, section 7).
- Recordings have **metadata** (source route, time as stated within the fiction, file length, and a summary line). Metadata is incomplete for some recordings, and the gaps are part of the verification puzzle.
- Recording playback can be interrupted by a scene event. The player can resume from where they stopped.
- The disputed recording in Chapter 02 is available for playback at any time after its first appearance. It is never deleted, even when it is exposed as fabricated.
- ASSUMPTION: recordings are pre-rendered audio files authored by the Audio Director (dir-05). The game does not generate audio at runtime.

## 8. Decision tracking

Decisions are shown to the player in the **Journal** app, in a form that reflects what happened without becoming a scoreboard.

- Each entry has a decision ID from `DECISION_SYSTEM.md` (for example **MAJ-04**, or **MIN-08**), a short title, the option chosen, and a line describing who was affected. Decisions with no ID in that inventory (D1 to D4, `MISSION_DESIGN.md`, section 3) appear with their screenplay label until DIR-03 assigns IDs.
- Entries are not numeric. The Journal does not show TRUST, ACCOUNTABILITY, TEAM_BOND, CIVILIAN_TRUST, TRUTH_DISCLOSED or CHARACTER_RELATIONSHIPS values. Those values are internal and are expressed through characters' behaviour.
- The Journal shows deferred decisions as **Deferred** with the later resolution shown when it occurs.
- The player may read the Journal at any time, including during a chapter. It does not show future decisions or ending conditions.

### 8.1 Persistent state (canon variables)

The game stores exactly these persistent variables. No new persistent variable may be added without a Decision Register entry.

| Variable | Meaning in play | Stored as |
|---|---|---|
| TRUST | How far the team and civilians rely on Montasir's word | Integer 0 to 10 (`NARRATIVE_VARIABLES.md`, section 2.1) |
| ACCOUNTABILITY | How far Montasir has taken responsibility for his actions | Integer 0 to 10, non-decreasing (`NARRATIVE_VARIABLES.md`, section 2.2) |
| TEAM_BOND | Strength of the unit's loyalty and cohesion | Integer 0 to 10 (`NARRATIVE_VARIABLES.md`, section 2.3) |
| CIVILIAN_TRUST | How far civilians believe what the unit tells them | Integer 0 to 10 (`NARRATIVE_VARIABLES.md`, section 2.4) |
| TRUTH_DISCLOSED | How much of the verified truth is known outside the unit | Integer 0 to 10, derived at each checkpoint from its components, not typed (`NARRATIVE_VARIABLES.md`, section 2.5) |
| CHARACTER_RELATIONSHIPS | Standing between the five named characters. Seven pairs are live (M–N, M–A, M–T, M–H, N–A, N–T, N–H); A–T, A–H and T–H are static text | Integer −3 to +3 per live pair (`NARRATIVE_VARIABLES.md`, section 2.6) |
| FORWARD_STANCE (flag) | The public stance on the forwarding, set in Chapter 06 and read by the ending resolver | NAMED, UNIT, DEFLECTED or SILENT (`NARRATIVE_VARIABLES.md`, section 3) |
| AHANAF_PRIVACY (flag) | Whether Ahanaf's private reason stays private | KEPT or EXPOSED (`NARRATIVE_VARIABLES.md`, section 3) |

The Journal does not show any of these values. It shows decision IDs and choices only.

Rules for state:

- Every variable is read by at least one later scene. A variable that no scene reads is removed (`GAMEPLAY_DESIGN.md`, section 6.5).
- Variable changes are shown only through character behaviour, text and the ending. The player is never told a number.
- Chapter-local flags (for example, "player checked the duty roster") are permitted and are not persistent variables. They reset at the chapter's end unless a mission document says otherwise.

## 9. Save system

Two kinds of save exist.

**Checkpoints (automatic).**
- A checkpoint is written at the start of every scene. It captures the player's position, scene state, Keepsakes, persistent variables, phone state and open or deferred decisions.
- A checkpoint is never written during a decision prompt. The checkpoint for the decision's scene is the one written at scene start.
- Restoring a checkpoint returns the player to the start of the scene, with the state at that moment. It does not undo decisions made in earlier scenes.
- Checkpoints are not deleted when a new one is written. The most recent three are kept, so a player who loads a checkpoint twice still has a valid restore point.

**Save slots (manual).**
- Three manual save slots, available only at scene breaks and not during a scene. Scene breaks are the transitions the player sees between locations.
- A save slot stores the same state as a checkpoint plus the chapter and scene name.
- Manual saves cannot be made in the middle of a chapter's final scene, to avoid saves that skip a chapter's end condition.

Save rules:

- **No save-scumming trap.** Loading a save never reveals whether a decision would have been better; the game does not show outcomes before they are chosen.
- **No save deletion by the game.** Only the player deletes saves.
- **Save corruption** triggers a message with the option to restore the previous checkpoint. The game never starts a new campaign silently.
- **Namespace.** Save data uses a new namespace for this narrative mode. ASSUMPTION: the host's current campaign key (`fsg.vanguard.campaign6`, from `games/vanguard/js/campaign.js`) is not reused, to avoid mixing the existing campaign's state with this game's.
- Cloud sync is not part of this design (ASSUMPTION).

## 10. Checkpoints and failure recovery

- Failure states are described in `MISSION_DESIGN.md`. Each one routes to an alternate scene, never to a reload prompt.
- A checkpoint restore is offered only when the player has actively asked to reload (for example, from the pause menu). The game does not prompt a reload on its own.
- Scene-level state (who is present, which civilian is waiting) is restored from the checkpoint. The alternate scene is authored to work from any valid checkpoint state.
- Mission 5 has no checkpoint-driven failure. It is covered in `MISSION_DESIGN.md`.

## 11. Pause and menus

- The pause menu offers: resume, save slot, load checkpoint, Journal, settings, and return to title.
- Pausing does not pause ambient audio and radio playback by default. This is an accessibility setting (`ACCESSIBILITY.md`, section 9). Recordings stop on pause.
- The pause menu does not offer a "skip scene" option. Skip-to-read is an accessibility feature with its own rules (`ACCESSIBILITY.md`, section 10).

## 12. Implementability notes

- Phone, Journal, Keepsakes and Source Check are UI and state features. None requires physics. Engineering can build them as separate panels over the scene.
- Scene-start checkpointing matches the host's existing promise-based scripting. ASSUMPTION: Engineering confirms the host can serialise scene state without depending on Three.js objects. Serialised state should hold identifiers, not live objects.
- Text-based transcripts and subtitles reuse the same string table.
- Audio playback needs a play, pause and seek control. The host's audio module has a speech path and a sound path (`games/vanguard/js/audio.js`); a recording player is a new component, ASSUMPTION.
- Input remapping must cover every action in this document (`ACCESSIBILITY.md`, section 8).
