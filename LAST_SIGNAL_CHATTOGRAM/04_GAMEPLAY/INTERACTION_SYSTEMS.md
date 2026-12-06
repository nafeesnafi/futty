# LAST SIGNAL: CHATTOGRAM — Interaction Systems

**Status: UNDER REVIEW.** Drafted by the Chief Product Officer (EX-05). Not QA-approved.
**Read with:** `GAMEPLAY_DESIGN.md`, `PLAYER_SYSTEMS.md` (Interact, Keepsakes, phone), `MISSION_DESIGN.md` (where each system is used), `USER_INTERFACE.md` (how choices are shown).
**Canon used:** Montasir Mustafa, Nafees Abrar, Dr Heba, Ahanaf Abrar, Taisir Mustafa (canon section 3). Taisir is she/her. The shared surnames carry no assumed relationship (DEC-005).

---

## 1. Overview

This document covers four systems:

1. **Conversation** (section 2): topics, interruption, and the choice of humour or seriousness.
2. **Relationship interactions** (section 3): the actions that move CHARACTER_RELATIONSHIPS.
3. **Investigation through safe narrative exploration** (section 4): how the player finds out what happened without any military or security content.
4. **Memory sequences** (section 5): short scenes triggered by objects.

All four systems are written in plain terms. None requires a physics simulation, a pathfinding ruleset beyond the host's basic navigation, or a dialogue-tree editor more complex than a line graph with conditions.

## 2. Conversation system

### 2.1 Structure

A conversation is a set of **topics**, not a branching tree of player lines. When the player talks to a character:

- The character opens with an authored line.
- The player sees between two and five topic options. Each option is a short label (for example, "Ask about the list" or "Ask how she is").
- Choosing a topic plays the character's authored response. Some responses open further topics. Some close a topic.
- A topic can be **exhausted** (the character has said everything relevant) and is then greyed in label only, not hidden. Exhausted topics are still readable in the conversation log.
- Each conversation ends with a **close** option. The player can always leave.

Topic types (used for labelling and for the UI icon, see `USER_INTERFACE.md`):

- **Ask** — requests information.
- **Share** — offers something personal.
- **Help** — offers or requests a task.
- **Push** — challenges a character's account.
- **Lighten** — humour, available only where the scene allows it (section 2.4).

Design rules:

- The player's own lines are represented by Montasir's authored responses. The player chooses the topic and the stance; the words are written. This keeps Montasir's voice consistent with canon.
- A topic never contains a lie the game asks the player to tell. Montasir can be mistaken, evasive, or wrong, and the game shows it, and no option asks the player to say something false. The Chapter 02 forward is fixed text (C02-08). The player chooses only the audience (D2, `MISSION_DESIGN.md`, Mission 2).
- No conversation depends on a timer. The character waits.

### 2.2 Interruption

The player can interrupt a character who is speaking, at lines the author has marked **interruptible**. Interruption is an action, not a timer.

- An interruption cuts the character's line and opens the player's topic list at once.
- Each interruption has a **social cost**, shown in the character's reaction, not as a number. The most common costs:
  - The character says "Let me finish." The line is restored after the topic, and the content is preserved.
  - The character's standing with Montasir shifts slightly (CHARACTER_RELATIONSHIPS for that character).
  - In a team scene with Taisir, an interruption can lower TEAM_BOND, because the unit reads it as a lack of discipline. This applies only in scenes where the author has flagged the cost.
- **Interruption is never required to learn a fact.** Every fact in a conversation is available if the player lets the character finish.
- Interruption is not offered in grief or loss scenes where the character is speaking about a person's death or disappearance. The option is removed, not greyed, to keep the scene from feeling like a game mechanic.

### 2.3 Tone selection: seriousness and humour

Where a scene allows it, the topic list includes a tone marker. The three registers are:

- **Plain** — the default. Montasir speaks directly.
- **Serious** — Montasir speaks with weight. This register does not change what he says, only how; the authored line is a more formal version.
- **Lighten** — Montasir uses humour. The line is written in Nafees's style of teasing, or Montasir's dry style, depending on the character. Humour lines are authored and reviewed for cultural authenticity (Bangla-speaking characters, local idiom, English-language humour in the team's voice).

Rules:

- Tone selection never changes facts. A player who chooses Lighten learns the same information as one who chooses Serious. Only the emotional register differs.
- Tone selection is visible before the choice. The UI shows the register name, not an icon alone (see `ACCESSIBILITY.md`, section 3).
- A character may respond to Lighten with a refusal. Refusals are authored. Examples of the kinds of refusal: silence, a short "not now", or an explicit "that isn't funny". The refusal is part of the character's characterisation and does not penalise the player beyond the scene's emotional tone.

### 2.4 Humour gating (rules for every author)

This section is binding for the Narrative Director's team and the Dialogue Writer.

1. **Lighten is disabled in scenes where a person has died, is missing, or is being searched for by name.** The option is not offered. (Chapter 05 and the disappearance scenes in Chapter 02 and Chapter 03 are covered.)
2. **Lighten is refused in dangerous scenes.** In a scene where civilians are in immediate distress, Lighten is offered but the character's response is a refusal or a request to focus.
3. **Lighten is never the highest-value option.** In a decision about a person's fate, the Lighten topic has no variable change beyond tone. The same decision with Serious or Plain has the stated variable effects.
4. **Characters disagree.** Not every team member laughs at the same things. Taisir does not reward humour in front of civilians; Dr Heba answers with directness, sometimes with dry humour of her own; Nafees humour is natural and sometimes wrong.
5. **Humour is written, not generated.** No line is produced by a system. The Dialogue Writer provides each line.

## 3. Relationship interactions

The five named characters form ten pairs in CHARACTER_RELATIONSHIPS. Seven are live, each bounded at −3 to +3. A–T, A–H and T–H are static (`NARRATIVE_VARIABLES.md`, section 2.6). The values are internal and are expressed only through behaviour. The table below describes the four characters Montasir deals with most directly. Pair writes are listed in `NARRATIVE_VARIABLES.md`, section 5.

| Character | Role in play | What moves the value |
|---|---|---|
| **Taisir Mustafa** | Team leader (she/her). Authority without cruelty. | Following orders, speaking honestly in front of the team, taking responsibility, interrupting in the wrong moment. |
| **Dr Heba** | Civilian doctor. Independent objectives. | Practical help, honesty, respect for her judgement, refusing to use her as a source without credit. |
| **Nafees Abrar** | Montasir's closest friend. Humour for morale. | Loyalty, sharing jokes at the right moment, defending him, covering for him, shared memories. |
| **Ahanaf Abrar** | Missing colleague, found alive in Chapter 06. Reserved. | Seen through recordings, notebook entries and the people who speak for him. The value is provisional until Chapter 06. |

### 3.1 Available actions

Each relationship interaction is a topic type that appears when its conditions are met.

- **Check in** — asks how the character is. Available in every chapter. Its effect is small and frequent; no single check-in moves the value far.
- **Apologise** — available only after the player has done something the character can reasonably blame them for. The apology is either accepted, accepted with conditions, or refused. A refusal is not a failure state.
- **Ask for help** — asks the character for a favour. Accepted or declined by the character according to standing.
- **Share a memory** — opens a short memory exchange (section 5). Available in quieter scenes.
- **Stay silent** — the player takes no topic. The character may speak on their own. Staying silent is always available and is recorded as a choice in the conversation log.

### 3.2 Character-specific notes

**Dr Heba** has objectives that continue whether or not the player helps. In Chapter 04 she may need the team to check a list that the player has not yet seen. If the player does not help, she asks someone else, and that person's answer becomes a later scene. Dr Heba is never a romantic option, never a reward for the player, and never a decorative character.

**Nafees** is the most frequently active character before Chapter 05. His lines carry humour, but in Chapter 02 his defence of Ahanaf is the emotional centre of the mission. The player can side with him or challenge him; the game treats both as legitimate, and Nafees does not change his position to suit a choice.

**Taisir** is the team's authority and the person who carries the least comfortable information. The player's relationship with her is tested most in Chapter 04 (MAJ-02 and the boat-team decision D4) and Chapter 06 (the statement, MAJ-04). Her standing does not reset after a disagreement; she can be disappointed and still work with the player.

**Ahanaf** has no conversation in Chapters 01 to 05 because he is missing. Until Chapter 06 the relationship is held in recordings, notebook entries (Keepsakes), and what other characters say about him. His value is provisional and is not shown to the player.

## 4. Investigation through safe narrative exploration

Investigation is how the player learns what happened. It is intentionally low-risk and narrative. It has four properties:

1. **Civilian-facing settings only.** Investigation takes place in places civilians use: a shelter hall, a relief desk, a family's room, a crowded street, a community notice board, a clinic waiting area, a tea stall, the seafront. Places are not named where the name would identify a sensitive site; they are described in general terms until Geography (folder 08) verifies and approves them.
2. **No restricted spaces.** Investigation never requires entering a closed military, port, government or security facility. Any restricted area is shown in the fiction as closed, and the player is told why by a character in plain terms.
3. **No security information.** Investigation content never describes entrances, guard routines, access controls, or infrastructure weaknesses. Clues are about people, documents and times, not about how a place is protected.
4. **No tactics.** Investigation is not planning. The player does not plan a route, a movement or an operation.

### 4.1 What investigation consists of

- **Reading records.** A roster, a relief-desk ledger, a notice or a handwritten list. Records are read in a full-screen document panel.
- **Asking civilians.** Civilians give accounts that conflict with each other, with the phone's messages, and with what the player saw. Their accounts are the main source of verification material for Chapter 03.
- **Comparing notes.** The player can compare two documents or two accounts in the Sources app (see `PLAYER_SYSTEMS.md`, section 6).
- **Following a person.** Some investigations are followed through people, not places. The player is directed to a civilian contact, who has a second contact, who has a list.

### 4.2 Clue design rules

- Every clue has at least two supporting pieces of evidence, or it is marked as an uncertain clue (ASSUMPTION of the Narrative Director).
- A clue never depends on a single item that could be missed without a fallback route to the same fact. If the player misses a document, a character mentions it, or a later scene refers to it.
- Wrong clues are allowed. A civilian may be mistaken, a list may be old, a record may be duplicated. The player is not told which clues are wrong until the chapter's end, or until a later source confirms it.

### 4.3 Investigation outcomes

Investigation produces knowledge, not inventory. When the player has the knowledge, the next scene reflects it. Investigation never locks the player out of a scene that is essential to the chapter; alternate routes are authored.

## 5. Memory sequences

Memory sequences are short scenes, usually 60 to 120 seconds, that are triggered when the player examines a certain object. They show a past moment, often with Nafees or Ahanaf, and they are the main way the player feels what the characters have lost.

### 5.1 Triggering

- A memory is triggered by **Examine** on an object marked as a memory trigger. The object is always visible in the world or is a Keepsake.
- Triggers are never invisible. A player who examines an object will always see the memory's prompt before the memory starts.
- Some memories are **required** for the chapter's story (the player must see them to understand the relationship). Most are optional.
- A memory can be triggered once per playthrough. After it has been seen, the trigger shows the object's ordinary description.

### 5.2 Presentation

- The memory fades from the present scene in first person. Montasir narrates briefly, or not at all.
- Memories are not interactive, except in one case (Share a memory, section 3.1) where the player can choose a tone.
- Memories have a **reduced-motion** form (no camera drift) and a **text-only** form (the memory is shown as a short scripted passage with a still image). Both are authored (`ACCESSIBILITY.md`, sections 5 and 10).
- A memory that depicts a death or disappearance is preceded by a content warning, controlled by the content warning setting (`ACCESSIBILITY.md`, section 7).

### 5.3 Example trigger types (not final content)

These examples are illustrative and show the kind of object that triggers a memory. Final objects are assigned by the Narrative Director.

- A handwritten note in Nafees's hand, about a shared joke from the team's early days (Prologue, optional).
- Ahanaf's notebook pages. No block in the current screenplay stages them as a memory. Whether they become one is open (`MISSION_DESIGN.md`, Mission 2 and section 0).
- Nafees's spare thermos (C05-06) and the green lanyard (C05-11), both in Chapter 05. Neither is a memory sequence in the current screenplay. Whether one becomes a required memory is open (`MISSION_DESIGN.md`, Mission 5). Any memory on these objects carries the content warning and its gentler form (`ACCESSIBILITY.md`, section 7).
- A shared radio log page with a line from the team's first day (Chapter 07, optional).

No memory depicts weapons being used, injuries in close detail, or any real person.

### 5.4 Memory rules

- Memories never change a fact. A memory can reveal something that was not known, but it cannot make a verified fact false.
- Memories never change a persistent variable on their own. Their effect is only what the player takes into the next decision.
- The number of memories in the campaign is capped at 10 (`MISSION_DESIGN.md`, section 0). The cap keeps the Quiet Hour from becoming a sequence of memories without play.

## 6. Implementability notes

- Conversation is a graph of topics with conditions on persistent variables and chapter flags. Standard graph tooling is sufficient. ASSUMPTION: Engineering confirms the host's narrative module (`games/vanguard/js/narrative.js`, which provides subtitles and promise-based scene scripts) can run topic-based conversation without a new engine.
- Interruption is a per-line flag. No timing system is needed.
- Memory sequences can use the host's existing letterbox and title-card effects, but those effects must be disabled in the reduced-motion form.
- Investigation uses document panels, the Sources app and conversation. No new physics or navigation is needed.
- All conversation lines, humour lines and memory passages are stored in the shared string table with speaker and register tags, so the subtitle system and text-to-speech can use the same data.
