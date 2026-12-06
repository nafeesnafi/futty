# LAST SIGNAL: CHATTOGRAM — Accessibility

**Status: UNDER REVIEW.** Drafted by the Chief Product Officer (EX-05). Not QA-approved. Accessibility requirements are a gate for Gameplay acceptance; any item marked ASSUMPTION needs Engineering or Audio Director confirmation.
**Read with:** `USER_INTERFACE.md` (subtitle layout, phone and radio), `PLAYER_SYSTEMS.md` (input, saves, pause), `INTERACTION_SYSTEMS.md` (memories and content warnings), `GAMEPLAY_DESIGN.md` (non-goals).
**Governing principle:** accessibility options change how the story is received. They never change what happens in it. No accessibility setting may alter a decision, a variable, an ending, or whether a scene occurs.

---

## 1. Principles

1. **Every story fact is available in more than one form.** A line is spoken, subtitled, and in the transcript. A radio caption is in the log. A recording is in the Recordings app as text.
2. **Every state is expressed in more than one channel.** Colour, shape, text and position all carry meaning where meaning matters.
3. **The player controls pace.** Nothing expires. Reading time, scene skipping for those who need it, and pause behaviour are all player-set.
4. **Sensitive content is announced, not hidden.** Grief and loss are present in the story. The player is warned before them and can choose a gentler form of the same scene.
5. **Settings are discoverable at the start.** The first screen after the title offers the subtitle and motion settings before any scene starts.

## 2. Subtitles

### 2.1 Size

- Subtitle text size has at least four steps, from the default to a largest size that remains fully legible when the subtitle band is scaled. The largest size must fit the longest authored line without clipping (tested on the longest Bangla and English lines).
- Text size can be changed in the pause menu and the title menu, and takes effect at once.
- Radio captions follow the same size setting as dialogue, so no caption type is harder to read than another.

### 2.2 Background

- A player can choose between three subtitle backgrounds: none (text only with the scene visible), a solid backing panel, and a semi-transparent backing panel.
- The default is a backing panel. Text must pass a contrast check against any background the scene can produce; the check is a QA gate for the Graphics Director to confirm, not a fixed ratio stated here.
- Subtitles do not depend on a colour to show who is speaking (see section 3).

### 2.3 Bangla-with-English-subtitle policy

This is the policy for the game's bilingual dialogue.

1. **Bangla is the spoken language of the civilian and team scenes.** Montasir's world is Bangladeshi, and the Bangla voices are the default audio. This is canon and is not a setting.
2. **English subtitles are shown by default.** The default subtitle language is English. The English subtitle is a translation, not a paraphrase, and is reviewed for meaning, tone and humour against the Bangla original.
3. **Bangla subtitles are a setting.** The player can choose Bangla subtitles, English subtitles, or both: Bangla line with English beneath it. The "both" mode is the default for players who have chosen Bangla as their reading language.
4. **Humour must survive translation.** Where a joke depends on Bangla wordplay, the English subtitle carries the joke's meaning, and the author adds a note in the transcript (for example, "[a pun on a word for tea]") so the English reader is not left without the reference. This note is shown only in the transcript, not in the subtitle band, to keep the band clean.
5. **Reviewing the translation is a native-speaker task.** The English and Bangla texts are reviewed by native speakers of each, and the review is recorded in the QA folder. No translation is considered approved without that review (ASSUMPTION about the review process, Narrative Director to confirm).
6. **Fonts and glyphs.** The chosen font must render Bangla script correctly, including conjunct forms. Font choice is the Graphics Director's; Engineering confirms it before the layout is locked. UNVERIFIED.
7. **Mixed-language lines.** Lines that switch between Bangla and English (common in the team's speech) are subtitled in the language of the sentence, and the switch is not marked with a special symbol.

### 2.4 Speaker labels

- Every subtitle line has a speaker label. The label is the speaker's name, never a role alone, except for the Recording label and radio channel labels.
- The label is set in a different weight or style from the spoken text, so it is distinguishable without colour.
- Speaker names follow the naming policy: names in their native script appear in that script, with the English form beneath when both are shown (ASSUMPTION; to be confirmed by the Narrative Director against the Character Bible).
- Unknown speakers (for example, a voice on a radio whose identity is not yet known) are labelled "Unknown voice" and never given a placeholder name. The label changes when the speaker is identified in the story.

## 3. Colourblind-safe rules

These rules apply to every interface element, scene cue and map or diagram in the game.

1. **No meaning by colour alone.** Every colour-coded state has a shape, text or position counterpart. Examples: the Source Check results carry their words, not only colours; relationship changes are shown in dialogue, not in colour.
2. **Verification results use words, not colour.** Confirmed, Partly confirmed, Unconfirmed and Contradicted are always written out. Any shape used as a marker is a different shape for each result.
3. **Radio channels are labelled, not coloured.** Unit Net and Civil Net are labelled in text and differ in the label's style.
4. **Interaction and tone options use text labels.** Plain, Serious and Lighten are written out. No option uses a colour-only indicator.
5. **Red and green are never the only pair of states.** Where the design needs two opposite states, they differ also in shape and wording.
6. **Colour-vision testing is a QA task.** QA verifies every state under a standard set of colour-vision simulations. QA is read-only for production; any failure is reported to the Graphics Director, not fixed by QA (canon rule for QA).
7. **No palette is specified here.** Palette belongs to the Art and Graphics directors. This document sets only the rule that colour cannot be the only carrier of meaning.

## 4. Audio description of key visuals

Some scenes depend on what the player can see. Audio description provides that information for players who cannot see it, and is also available to any player who wants it.

1. **Key visuals are described in a dedicated description track**, in the player's language choice, delivered as a spoken line when the scene begins or when the visual changes meaning. The track is optional.
2. **What is described.** The location (a community hall, a school shelter, the sea wall), the people present and their posture, objects that matter to the scene (a ledger, a thermos, a notice board), and any change in the scene's state (a notice put up, a family leaving).
3. **What is not described.** Injuries, bodies, or violence in close detail are not described, because they are not shown. Off-screen events are described only as the characters describe them.
4. **Description is short.** One to two sentences per visual, delivered in the gap before dialogue. It never overlaps with a line of dialogue.
5. **Memories have their own description.** Memory sequences have a short passage that describes the memory's setting, delivered before the memory begins (see section 7 for the content warning that precedes certain memories).
6. **The Sources and Recordings panels are readable by screen-reader-compatible text,** where the platform allows (ASSUMPTION; Engineering to confirm the host's platform support).

## 5. Reduced motion

1. **Camera sway and head bob** can be turned off. With them off, the camera holds still while the player walks.
2. **Camera shake** from scene events is replaced by a still camera with a subtitle or sound cue.
3. **Memory sequences** have a reduced-motion form with no camera drift and a still image or a slow fade in place of movement.
4. **Letterbox and title-card effects** can be turned off. Their information is then carried by the subtitle band.
5. **Fades** are gentle and short; no fade flashes or changes brightness rapidly.
6. **No flashing.** Nothing in the game flashes at a rate that can trigger photosensitive reactions. QA tests every scene transition against the standard flash threshold (QA gate).

## 6. Text-to-speech for messages

Text-to-speech (TTS) reads messages, transcripts, radio captions and the Journal aloud, on request.

1. **Opt-in.** TTS is off by default and turned on in settings. When on, the player chooses which content is read: messages, transcripts, captions, or the Journal.
2. **Reads the source label.** The source label is read before the message, so the player hears "unknown route" as well as the text. The source label is never skipped by TTS.
3. **Voices depend on the platform.** The host's speech module (`games/vanguard/js/audio.js`) currently selects English voices. Bangla voice availability is UNVERIFIED and may not exist on every platform. ASSUMPTION: where no Bangla voice is available, TTS reads the English subtitle, not the Bangla original, and the setting says so.
4. **Recordings are not read by TTS.** Recordings are audio already; their transcripts can be read if the player chooses.
5. **Controls.** Play, pause, stop and skip-to-next are available. TTS never auto-advances to the next message without the player's choice.
6. **Speech rate** is adjustable.
7. **No voice input.** TTS is one-way. The game does not listen to the player (`GAMEPLAY_DESIGN.md`, section 8).

## 7. Content warnings for grief and loss

The campaign contains grief, disappearance and the loss of a friend. These are central to the story and are not removed. The following content warning system lets players choose how they meet them.

1. **Warning setting.** Content warnings are on by default. They can be set to: full warnings (before each affected scene and memory); a summary warning (once at the start of each chapter that contains grief or loss); or none. Turning warnings off does not remove any scene.
2. **Affected content** is marked by the author. In the current design this includes: Ahanaf's disappearance (Mission 2), the Mission 3 search point, the clinic scenes in Mission 4 where a family waits for a transport, Nafees's loss (Mission 5, including the tiffin carrier memory), the Mission 6 scene where Ahanaf speaks about Nafees, the delayed message from Nafees at Mission 6 scene 1, Nafees's recording on the sand at Mission 7 scene 5, and the optional Mission 7 memory of the team's radio log page (see `INTERACTION_SYSTEMS.md`, section 5.3). Each has a gentler form in section 7.4. The delayed message's gentler form is the same message, presented as text in the Messages app with no added music or close image.
3. **Warning text** names the kind of content in plain language ("This scene includes the loss of a friend. It is not shown in graphic detail.") and offers two choices: enter the scene, or enter the **gentler form** described in section 7.4.
4. **Gentler form.** Each marked scene has an authored gentler form. The gentler form keeps every fact and every decision. It uses fewer close images, a longer text-based passage in place of some dialogue, and a cut to the team room where the main scene would show the moment. It is not shorter in the information it gives; it is gentler in how the moment is shown. Gentler forms are authored by the Narrative Director, not generated.
5. **Memory sequences** that depict a death or a disappearance are preceded by the warning and the gentler form. No Chapter 05 memory is required in the current screenplay (`MISSION_DESIGN.md`, Mission 5). If one is added, it has both forms.
5a. **Chapter 07 warning wording.** The warning for Mission 7 and the finale does not name the event. It reads, in substance: "This chapter contains scenes of loss. Nothing in it is shown in graphic detail." The gentler form of the finale keeps every fact and the same cut. It is not a different ending and is not a skip.
6. **Refusing to enter a scene does not cost the player anything.** The gentler form is equal in mechanics and outcomes.
7. **Mission 5 is not a skip target.** The player may choose the gentler form. The scene still occurs, and the loss is still delivered.
8. **Resources.** A content warning screen may include a line pointing to support resources in the player's region. ASSUMPTION: the Narrative Director and the Owner determine the resource wording; no resource details are stated here, and none are invented.

## 8. Input remapping

1. **Every action can be remapped**, including: walk directions, look, sprint, stop and listen, interact, phone, radio, Journal, pause, confirm, cancel, and the navigation keys in decision prompts and conversation topics.
2. **Two bindings per action** (primary and alternate), and a reset to defaults.
3. **Conflict handling.** The game warns when two actions share a binding and asks the player to resolve it. It does not silently overwrite.
4. **Hold versus tap.** Actions that require a hold (stop and listen, examine, some memories) can be changed to a tap-to-toggle behaviour.
5. **Controller and keyboard** support may follow the host's existing input layer (ASSUMPTION: the host's touch and desktop input modules, which were not read in detail for this document). Engineering confirms which input methods the narrative mode supports at launch.
6. **Confirmation and cancel** can be swapped for players who prefer the reverse layout.
7. **No action requires a precise timing input.** The campaign has no quick-time events and no timed prompts (`GAMEPLAY_DESIGN.md`, section 6.2).

## 9. Difficulty and assist options

The campaign has **no difficulty tiers** that change the story. The options below are assist options. None of them changes an outcome, a decision, a variable, an ending, or whether a scene occurs.

1. **Exploration Assist.** Shows a waypoint for the next place in the current scene, and highlights the next object that can be examined. It does not reveal clues or decisions. It is off by default.
2. **Reading Assist.** Extends subtitle reading time and the time a Source Check result is shown before the player is asked to confirm. The default reading time is already generous; Reading Assist extends it.
3. **Interaction Assist.** Replaces hold actions with tap-to-toggle (also in section 8), and allows a prompt to be confirmed by one press without a second confirmation.
4. **Pause audio behaviour.** The player chooses whether ambient audio and radio continue on pause, and whether recordings stop on pause. The default is that recordings stop and ambient audio continues, so that the world does not feel frozen.
5. **Movement comfort.** Turning speed and walking speed can be adjusted, and sprint can be set to toggle.
6. **Quiet Hour option.** In Mission 5, the objective line is hidden by default. The player may show it. Showing it does not change any event in the mission.

A design check: a player who uses every assist must reach the same ending as a player who uses none. QA verifies this as a required test (see section 11).

## 10. Pacing options

1. **Skip to read (scene skip).** A scene can be skipped to its text form when the player chooses. Skipping shows the scene's full text (subtitles, memory passages, and every decision prompt's content) and then gives the player the same choices as the full scene. Skipping never skips a decision, a required memory's content, or a required line of information.
2. **Skip rules.** Skip is available in every scene, is announced by a visible control, and shows the text at the reading speed the player has set. Decisions are presented at their normal stakes line; they are not auto-chosen.
3. **Auto-advance** of subtitles can be turned off, so every line is held until the player moves on.
4. **Scene-break pacing.** The time between scenes can be set to shorter or longer. The default is the authored pause. Pacing controls do not change the length of a scene's content.
5. **Replayed scenes.** A scene already seen can be replayed in its skip form.
6. **No silent pacing change.** The game does not speed up or slow down a scene based on how the player plays. Pacing is set only in settings.

## 11. Testing requirements (for QA, read-only)

QA verifies the following and reports to the owning director. QA does not change production.

1. Every subtitle size, background and speaker label combination, at the longest authored lines.
2. Every colour state under colour-vision simulations.
3. Every scene transition for flash thresholds.
4. Every content-warning scene in both its full and gentler forms, confirming that the same facts and decisions are presented.
5. Every assist option, confirming that the ending reached is unchanged across the full set of assist options.
6. Input remapping for every action, including conflict warnings.
7. TTS on every message type, including the source-label read.
8. The Bangla-with-English policy in all three subtitle modes.

## 12. Assumptions and open items

1. Bangla voice availability on target platforms (UNVERIFIED).
2. Bangla font and glyph support (UNVERIFIED; Graphics Director).
3. Native-speaker review process for English and Bangla text (ASSUMPTION).
4. Naming policy for speaker labels (ASSUMPTION; Narrative Director).
5. Resource wording for the content warning screen (ASSUMPTION; Narrative Director and Owner).
6. Platform support for screen readers in the host (ASSUMPTION; Engineering).
7. Supported input methods at launch (ASSUMPTION; Engineering).
