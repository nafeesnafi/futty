# LAST SIGNAL: CHATTOGRAM — User Interface

**Status: UNDER REVIEW.** Drafted by the Chief Product Officer (EX-05). Not QA-approved.
**Scope:** layout, behaviour and information structure only. This document describes the interface in words. It contains no pixel dimensions, palette, typeface or icon artwork. Those belong to the Graphics Director (dir-01) and Art Director (dir-02) under the UI direction in canon section 9.
**Read with:** `PLAYER_SYSTEMS.md` (phone, Source Check, Keepsakes, saves), `INTERACTION_SYSTEMS.md` (topics and tone), `ACCESSIBILITY.md` (every rule below has an accessibility counterpart).

---

## 1. Principles

1. **The world comes first.** The interface is quiet by default. Most of the time the player sees the city, the people and their faces. Nothing is on screen that does not need to be.
2. **Information is shown as information, not as score.** The interface shows what was said, who sent it, when, and from where. It does not show numbers for trust, guilt or relationships.
3. **Missing information is shown as missing.** A source label that is incomplete says "unknown", not nothing. The interface never hides a gap.
4. **Choices are read before they are made.** Decision prompts show the people affected and the content of each option in full before the player commits.
5. **No flashing, no urgency colour, no countdown.** Nothing in the interface blinks, pulses in a warning pattern, or counts down.
6. **Meaning does not rest on colour.** Every state is also expressed in text or shape (see `ACCESSIBILITY.md`, section 3).

## 2. HUD (heads-up display)

The HUD is minimal. In normal play the screen has three elements at most.

- **Interaction prompt.** Appears in the lower centre of the view when an object or person can be used. It shows the action word and the object's name. It fades in and out. It is the only element that appears in the world space.
- **Objective line.** A single line of text in the upper left, describing the current objective in plain language (for example, "Find out whether the bridge is open."). It changes at scene breaks, not during scenes. It can be hidden, and it is hidden by default in the Quiet Hour (Mission 5), where the objective line is replaced by nothing.
- **Unread indicator.** A small mark on the edge of the phone's icon, shown only when the player has unread messages. It has a text label on hover or focus for screen readers.

What the HUD does not contain:

- No health bar, ammunition counter, minimap, compass, stamina, or score.
- No trust, guilt, or relationship meters.
- No timers, clocks, or countdowns of any kind.
- No crosshair in campaign scenes, because the campaign has no firing (ASSUMPTION, `GAMEPLAY_DESIGN.md`, section 6.3). Deathmatch in the host project keeps its own HUD outside this document.

## 3. Phone interface

The phone is held in the player's hands in first person. Opening it is a single action. The phone's screen fills most of the view, with the scene dimmed behind it, so the player stays in the world and can close the phone without losing their place.

**Home screen.** Shows the five apps in a single row or a simple grid, labelled with words (Messages, Recordings, Sources, Contacts, Journal). Each app has a text label visible at all times. There are no decorative app icons that could be confused with real products.

**Status line.** A single line at the top of the phone reads the current situation in words, for example "No signal" or "Signal weak." It is narrative, and it has no mechanical effect.

**Tidemark (the messaging app).** The in-world messaging app is called Tidemark. The app is fictional. Its interface is described in section 5 below.

**Closing the phone.** A single action closes it. The phone cannot be closed during a decision prompt; the prompt is shown first.

**Phone in a scene.** When the phone opens during a scene, the scene continues quietly behind it and any conversation is paused. Ambient audio continues unless the player has chosen to pause it (`ACCESSIBILITY.md`, section 9).

## 4. Radio interface

The radio is a separate device, shown at the shoulder or hip in first person when the player is listening. It is not a phone app. It has two channels.

- **Unit Net.** The military-style team channel. Traffic is brief, formal and sometimes garbled. Taisir and the team speak here.
- **Civil Net.** The civilian channel. Traffic comes from relief points, shelters and civilian contacts. It is informal and often urgent in tone, but nothing on it is timed.

Radio behaviour:

- Radio messages appear as **radio captions** (section 7) and are added to the radio log in the Messages app. Each caption shows its channel name, its source label, and its time in the fiction.
- A garbled or partly heard transmission is shown with the gap marked as "[unclear]". The full text is available in the log when the scene provides it. The player is never punished for missing a transmission.
- The player can switch channels with one action. Switching does not cancel a scene's radio events.
- The radio has no transmit control in the campaign. Montasir speaks only through the conversation system. (ASSUMPTION: no voice-chat or transmit feature, which also keeps the game clear of the host's multiplayer voice path in `games/vanguard/js/voice.js`.)

## 5. Message history

Tidemark's history is the complete record of the campaign's communication. Its interface has two columns in landscape-like layout and one column in portrait-like layout.

- **Thread list.** Lists threads by contact or unit. Each thread shows the latest message's first words and an unread mark. The threads are ordered by most recent activity. No thread is removed.
- **Thread view.** The selected thread's messages, in time order, newest at the bottom. Each message shows the sender, the time in the fiction, and its **source label** (route, relay, and "unknown" where it is missing).
- **Attachments.** Audio attachments show a small play control and a length. Document attachments open as a full-screen document panel. Image attachments show a thumbnail.
- **Check action.** Every message and attachment has a **Check** action that sends the item to the Sources app (`PLAYER_SYSTEMS.md`, section 6). The action is labelled "Check" and is never hidden.
- **Search.** A simple search field searches message text and source labels. It is not a required system and is provided for players who want to re-read a line.
- **Revised marks.** A message whose verification result has been changed shows a "Revised" word beside its Check mark, with the earlier result available on the Sources page.

The message history never includes the player's own choice labels as a score. Montasir's sent messages are shown exactly as sent.

## 6. Decision prompts

A decision prompt appears at a scene's climax. It takes over the screen with a dimmed scene behind it.

Layout in words:

- **Title line.** A short statement of the situation (for example, "The release list is ready.").
- **Stakes line.** A short sentence naming the people affected and what they stand to lose or gain. This line is always present. It is written by the author, not generated.
- **Options.** Each option is a full sentence, not a single word. Options are listed one under another. The player moves between them with the navigation controls and confirms with one action.
- **Tone marker.** Where the scene allows tone choice, each option shows its register name (Plain, Serious or Lighten) as text.
- **Deferral.** A "Decide later" option is always present where the mission design allows deferral. Choosing it marks the decision as Deferred in the Journal (`PLAYER_SYSTEMS.md`, section 8). It is never presented as the safe choice; its stakes line says that someone else may decide.

Rules:

- No option is labelled as good or bad, and no option has an icon suggesting moral value.
- The prompt has no timer and does not dim, blink or shake as time passes.
- Once confirmed, the chosen option is shown in a single line before the scene resumes: "You said: ..." This confirmation is the only feedback that the choice was made. It does not state consequences.
- The Journal records the decision after confirmation (`PLAYER_SYSTEMS.md`, section 8).

## 7. Subtitle presentation

Subtitles are the primary text for all spoken dialogue and radio traffic. Their full accessibility rules are in `ACCESSIBILITY.md`, section 2. The layout rules are:

- **Position.** Subtitles appear in a fixed band at the lower part of the screen, below the centre, clear of the interaction prompt. They do not move with the camera.
- **Speaker labels.** Every line is preceded by the speaker's name. Speaker names appear in the language the line is spoken in, with an English form where the speaker's name is already in English script (ASSUMPTION for naming policy; see `ACCESSIBILITY.md`, section 2.4).
- **Radio captions.** Radio lines use a distinct label showing the channel (Unit Net or Civil Net) and the speaker. Radio captions appear in the same band as dialogue, but with a different label style, so the difference does not depend on colour.
- **Recordings.** A recording's transcript appears in the Recordings app and, when the recording is played in a scene, as subtitles with the speaker label "Recording" and the recording's source label.
- **Bangla lines.** Bangla dialogue is subtitled in English by default. The Bangla original is shown when the player selects Bangla subtitles, or when the scene is set to Bangla-with-English (see `ACCESSIBILITY.md`, section 2.3).
- **Line length and duration.** A subtitle line remains on screen for at least a set reading time that depends on its length. The reading time can be extended in settings. No subtitle is removed while the player is still reading it because the scene has moved on, unless the player has chosen to skip the scene.

## 8. Menus

Menus are simple and text-based.

**Title menu.** Continue, New game (with a confirmation), Chapters (for replay of seen scenes, see `PLAYER_SYSTEMS.md`), Settings, Credits, Quit.

**Pause menu.** Resume, Save (opens save slots), Load checkpoint, Journal, Settings, Return to title. The pause menu has no skip-scene option; skip-to-read is a separate option (`ACCESSIBILITY.md`, section 10).

**Settings.** Grouped into: Display (subtitle size and background, reduced motion, camera sway), Audio (volumes for dialogue, ambient, radio, music, and an option to keep ambient audio playing on pause), Controls (input remapping, sensitivity, hold versus tap), Accessibility (text-to-speech for messages, reading time, content warnings, Exploration Assist, pacing), and Language (Bangla and English subtitle policy).

**Save slots.** Three slots with their chapter name, scene name, and a date from the device. Empty slots say "Empty."

**Journal.** The decision list described in `PLAYER_SYSTEMS.md`, section 8. It is a scrollable list of decisions with their IDs, titles, chosen options and affected people.

**Chapters.** A list of chapters the player has reached. Replay opens a scene in its current state. Replay does not allow changing past decisions.

## 9. Source Check and recordings panels

**Sources panel.** A full-screen panel with three parts.

- The **item** under check, with its source label and time.
- The **list of sources**, each with a Compared mark. Compared sources show a short summary line.
- The **result** choices: Confirmed, Partly confirmed, Unconfirmed, Contradicted. Each has a basis line that the player may read before choosing. Once a result is set, the basis line shows the sources the result rests on.

The Sources panel shows no "correct" answer. It shows what the player has compared and what the player has concluded.

**Recordings panel.** A full-screen panel with the recording's title or source label, a play and pause control, a rewind-ten-seconds control, a restart control, a playback position shown as a bar with time, and the transcript below. The transcript can be scrolled independently. The panel stops playback when the player leaves it.

## 10. Notifications

Notifications are restrained and always readable.

- A new message or radio transmission produces a short sound (from the Audio Director's set), an unread mark, and no pop-up that covers the scene.
- A scene event that changes the objective line shows the new line in the objective area. It does not show a banner.
- A Keepsake added to the shelf shows a single-line message in the scene's subtitle band, with the Keepsake's name.
- No notification ever uses a countdown, a warning icon, or red alert styling. Nothing in the interface uses urgency as a signal.

## 11. Implementation notes

- The phone, Sources panel, Recordings panel and Journal are overlays on the scene. None needs a separate engine. The host's existing story overlay for radio and spoken subtitles (`games/vanguard/js/narrative.js`) is a starting point for subtitle and caption layout; ASSUMPTION that it can be restyled without changing its timing model, which must be disabled for timed decisions (`GAMEPLAY_DESIGN.md`, section 9).
- ASSUMPTION (filename only; `games/vanguard/js/hud.js` was not read): the host's HUD module is built for combat. If so, a separate campaign HUD layer is needed so that combat indicators do not appear in campaign scenes.
- Text is taken from the shared string table, so that subtitles, transcripts, menus and text-to-speech share one source.
- Font selection for Bangla script and for English is UNVERIFIED and is the Graphics Director's decision. Engineering must confirm the chosen font supports Bangla glyphs before the layout is locked (`ACCESSIBILITY.md`, section 2.3).
- Layout testing must include the largest subtitle size and the longest Bangla and English lines, to confirm that no text is clipped.
