# ART BIBLE — LAST SIGNAL: CHATTOGRAM

**Status:** UNDER REVIEW. QA gates 1–6 and executive approval are pending. This file is not approved.
**Owner:** Art Director (DIR-02), with the Graphics Director (DIR-01) for technical standards and the Graphics UI direction.
**Executive:** EX-05 Chief Product Officer.
**Task-board ID:** MISSING. No LAST SIGNAL entry was found in `GAME_STUDIO/PROJECT_MANAGEMENT/TASK_BOARD.md`.
**Canon sources:** `LAST_SIGNAL_CHATTOGRAM/CANON_BRIEF.md`, Sections 0, 1, 2, 4, 6 and 11.
**Related files:** `ENVIRONMENT_BIBLE.md`, `WEATHER_AND_ATMOSPHERE.md`, `CULTURAL_AUTHENTICITY.md`. Character designs are owned by `02_CHARACTER_BIBLE` (Character Director, DIR-07), which is currently MISSING from the project folder.

**Labels.** No source was consulted for this draft. Every factual statement is UNVERIFIED unless a sentence says otherwise, and none is VERIFIED. Creative direction is tagged ASSUMPTION.

---

## 1. Visual identity pillars

The game is a first-person war drama told through a young soldier's eyes. The visual language must serve three things: the protagonist's perception, the emotional weight of each chapter, and the grounded reality of a real city.

1. **Realistic.** Materials, light and scale behave as they would in a real coastal city. No fantasy stylisation, no exaggerated colour, no heroic lens distortion.
2. **Contemporary.** The year is 2027 in a fictional alternate timeline. Technology, vehicles and clothing are of the present day. Phones, screens and generators are everywhere; nothing is retro.
3. **Cinematic.** Framing, pacing and lighting are controlled as in a film. The camera is motivated: it looks where a person would look.
4. **Grounded.** The conflict is fictional, but the city is real and ordinary. The visuals must never feel like a generic war game.

**ASSUMPTION.** The three pillars and the chapter-based colour logic in Section 3 are creative direction for the Owner's review.

---

## 2. Realism and cinematic framing

- **Scale.** Human eye-height, roughly the height of a standing adult, is the default camera. Doorways, stairs, rickshaws and shopfronts are scaled to real dimensions.
- **Detail density.** Background detail is layered but not cluttered. The eye should rest on a small number of story-relevant objects per frame.
- **Lens feel.** A moderate focal length (equivalent to a normal to short telephoto field of view) for most play. Wider lenses only for establishing views on the Patenga shoreline and the hillside. No extreme fisheye or Dutch tilts for ordinary scenes.
- **Depth of field.** Shallow depth of field is used in close conversation and emotional moments. Deep focus is used for establishing city views and for the Patenga finale.
- **Motion blur and grain.** Subtle. No heavy film grain used as a costume effect.

---

## 3. Colour grading rules

The grading system is rule-based so that every artist and every lighting pass makes the same choice.

### 3.1 Two registers

| Register | Use | Saturation | Contrast | Warmth | Notes |
|---|---|---|---|---|---|
| **Ordinary civilian** | Market, tea stall, family home, school, rooftop, public life, festival, banter scenes | Natural. Colours of fruit, cloth, paint, signage and vehicles are allowed to be lively. | Moderate | Neutral to warm | The city's colour is a gift. Do not grey it out to look "serious". |
| **Tragic or crisis** | Loss, grief, fear, confrontation, fabrication exposed, relief desk under strain, night emergency | Reduced, not zero. Keep skin tones honest. | Moderate to high in shadows | Slightly cooler; warm only at a human focal point | Colour is drained in the environment, not in the faces. |

### 3.2 Transition rules

- Colour changes between registers must be motivated by a story event, not applied as a sudden filter.
- Transitions happen over the length of a scene or a deliberate cut. Never flash between registers within a single shot.
- In a scene that begins ordinary and turns tragic, the drain begins at the moment the audience understands the event. Use lighting and sound as well as grade.
- The tragic register never uses sepia, teal-and-orange, bleach bypass or other named commercial looks as a default.

### 3.3 Rules that apply in both registers

- **Skin tones.** Must read as natural for a range of complexions. Do not shift skin toward grey, green or orange to communicate mood.
- **White balance.** Set per location: daylight over the sea, tungsten or LED indoors, generator light in relief tents. The white balance difference is part of the storytelling and must be consistent within a location.
- **Black levels.** Shadows keep detail. No crushed blacks used to hide assets.

---

## 4. Character visual styles

**Dependency.** The `02_CHARACTER_BIBLE` for LAST SIGNAL is MISSING from the project folder. The studio-level `GAME_STUDIO/KNOWLEDGE_BASE/CHARACTER_BIBLE.md` is a NOT STARTED template containing no LAST SIGNAL characters, so it cannot be used as a source. Character silhouette, costume, uniform detail, facial design, hair and insignia are owned by the Character Director (DIR-07) and must be taken from that bible, not from this file.

**Neutral constraints the Art Director sets now:**

1. **No redesign.** This file does not define any character's costume, face or insignia. Artists must not create or adjust a character design from this file.
2. **Silhouette readability.** Each principal character must be recognisable from a distance by silhouette alone once the bible is approved.
3. **Palette harmony.** Character costume colours must sit within the grading registers in Section 3 and must not clash with the environment palette in a way that hides the character.
4. **Civilian characters.** Civilians are dressed as people in a contemporary Bangladeshi city would dress (UNVERIFIED; to be checked by the cultural reviewer against `CULTURAL_AUTHENTICITY.md`). Their clothing is ordinary and varied, not costume.
5. **Uniform.** The protagonist's unit is a fictional unit. Any uniform, badge or insignia must be fictional and approved by the Narrative and Character teams. No real military insignia, flags or unit markings.
6. **Reference images.** The four armed figures in the Owner's screenshot from a commercial video game are **not** a character or costume reference (CANON_BRIEF Section 11). Nothing in the game may be modelled on them.

**MISSING.** Character Bible approval, character-level palette, facial design and costume references.

---

## 5. Material standards

Material standards are written as targets for the Graphics Director to convert into texture and shader specifications. Values are not set here.

1. **Concrete and plaster.** Matte to semi-matte. Show staining, hairline cracks, weathering at edges and patched repairs. Salt-staining near the coast.
2. **Brick.** Visible in unfinished facades and boundary walls. Mortar varies in colour and texture.
3. **Metal.** Painted steel and galvanised metal show wear: chipped paint, rust at joints and fixings, dust on horizontal surfaces. Shutters are scratched, not pristine.
4. **Tin and corrugated roofs.** Dented, rusted at fixings, patched with tarpaulin or sheet. Sound-making surfaces where rain falls.
5. **Tarpaulin and fabric.** Semi-translucent in sunlight, faded blue, white or orange. Creased and wind-worn. Cloth on lines is textured with wear.
6. **Tiles.** Glazed floor tiles with dust and wear, grout discoloured. Stone and terrazzo in older buildings.
7. **Timber.** Painted or unpainted; weathered grey on exteriors near the coast.
8. **Vegetation.** Leaves show dust and wind damage in the dry season, and fresh growth after rain.
9. **Water.** Sea surfaces are dark and grey-green in overcast light, with breaking white at the shore. Puddles and wet asphalt reflect the sky and shopfront light.
10. **Skin.** Subsurface scattering and sweat response. Visible sweat in heat and humidity; dry in cool night scenes.

**Forbidden materials.** Chrome and glossy plastic as default. Pristine modern glass towers in the city core. Stone or marble as default in the residential areas.

---

## 6. Lighting standards

1. **Daylight.** Sun is strong but often diffused by humidity and haze. Hard noon sun is used sparingly. Shadows are soft in overcast periods.
2. **Sea light.** Open, cool, reflective light at Patenga. Haze reduces contrast with distance.
3. **Interior light.** Mixed sources. Ceiling fans and tubes create flat light; windows provide directional light. Interiors must not be lit by an invisible source with no motivation.
4. **Night light.** Shop lights, streetlights, phone screens, torches and generator tubes. Each source has a visible origin. Ambient darkness is kept so that the light sources read.
5. **Power-cut light.** When power is out, the scene loses its ceiling and street light. Remaining sources are lanterns, screens, torches and vehicle headlights. See the Weather file for behaviour.
6. **Relief-tent light.** Generator-powered tubes with a slight flicker. Tent fabric glows. Light is functional, not theatrical.
7. **Fire and flame.** Lanterns, cooking fires and candles are used as ordinary sources, not as dramatic effects.
8. **Forbidden lighting.** Lens flares as default; rim-light halos on every character; coloured neon spot lighting used for "danger"; blue-and-red emergency-light cliché used for every crisis moment.

---

## 7. Animation style reference

The Animation Director (DIR-06) owns the animation bible. This section records only the visual direction the Art Director requires.

1. **Restraint.** Movement is natural and economical. Gestures are small. Characters do not perform for the camera.
2. **Ordinary movement is distinct.** Walking through a market, sitting on a plastic chair, carrying a child, pushing through a queue. These are specific and culturally grounded, and must be reviewed by the cultural reviewer.
3. **Heat and fatigue.** Characters slow down in heat. Sleeve-wiping, fanning and water-drinking are used as believable business.
4. **Weapon handling.** Non-operational and non-instructional. No handling sequences that could serve as real technique (CANON_BRIEF Section 0.4). The Animation Director must confirm this with the Engineering and Narrative leads.
5. **No copied identity.** The animation language must not imitate the movement signature of any commercial title (see Section 11).

---

## 8. VFX standards

### 8.1 General rules

1. **Non-graphic.** Combat and violence are cinematic and non-graphic (CANON_BRIEF Section 0.4). Impacts are suggested through sound, dust, displaced debris and a camera response, not through gore.
2. **Dust and smoke.** Used for atmosphere and mood. Smoke is from ordinary sources (cooking, generators, burning rubbish, vehicle exhaust) unless the story requires otherwise.
3. **No operational detail.** No visual explanation of how any device, weapon or tactic works. No visible attack routes, no marked targets on real buildings.
4. **Fire.** Small, controlled, motivated by a source. Fire is not used as spectacle.
5. **Destruction.** Minimal. Damage is shown through a few symbolic details (broken glass, a shuttered shop, a damaged sign), not whole-building collapse. No destruction of real landmarks.

### 8.2 Injury and death depiction rules

These rules are binding.

1. **No graphic injury.** No visible wounds, open injuries, blood spatter as spectacle, exposed bone or tissue, or medical procedures shown in close detail.
2. **Injuries are implied.** A character's reaction, a dropped object, a stretcher passing out of frame, a cloth held to a body, or the sound of a call for help may communicate injury.
3. **Death is off-screen or understated.** Characters are not shown dying in graphic detail. The camera may cut away, hold on the people who witness the event, or show an object that stands for the person.
4. **Nafees Abrar's loss is never shown graphically.** Chapter 05 (THE QUIET HOUR) depicts his loss through reaction, absence and emotional consequence. No body, wound, close view of injury or blood is shown at any point. His recordings and messages carry his presence afterward.
5. **Civilian casualties.** Shown with restraint and respect. No civilian suffering staged as spectacle, shock or poverty tourism. No injured children as a visual shock device.
6. **Medical scenes.** Relief-desk and emergency-point scenes show the process of care at a distance: queues, supplies, hands moving, people waiting. Graphic medical detail is not shown.
7. **Blood.** Where blood is unavoidable for continuity, it is minimal, not colour-saturated, and appears only in a context that does not glorify it. Any exception needs a Creative Director and Narrative decision logged in the DECISION_REGISTER.
8. **Review.** Every shot involving injury or death goes to the Art Director, the Narrative Director and the QA Director before approval.

---

## 9. UI aesthetic direction

**Scope.** This section sets the palette and tone for the interface. Detailed UI layout, components, HUD behaviour, menus and interaction design belong to the Gameplay and Graphics UI teams. This file does not specify them.

1. **Tone.** The interface is a field-communications device: functional, calm and legible. It feels like a tool used under pressure, not a sci-fi display or a military cockpit.
2. **Information first.** Text is clear and well-sized. Signal and communication status are shown plainly, because the story is about communication failure.
3. **Bilingual.** Interface text supports Bangla and English. The cultural reviewer must approve Bangla rendering. Fonts require verified licences; no font is named here until its licence is confirmed.
4. **No real brands in the UI.** No real operator, platform or device logo in any in-game screen.
5. **Proposed palette (ASSUMPTION, needs DECISION_REGISTER entry before use):**
   - Base dark slate for the device frame, close to neutral grey-blue.
   - Off-white for text on dark, not pure white.
   - A muted amber for warnings and signal status.
   - A desaturated teal for "connected" states.
   - A muted red for alerts, used sparingly and never as a decorative accent.
   - Exact values are for the Graphics Director to set and test for contrast.
6. **Colour in the UI follows the grading register.** During tragic scenes the UI desaturates slightly, consistent with Section 3.
7. **Motion.** UI transitions are short and restrained. No flashing alerts. Any flicker used to represent a signal fault is limited for accessibility review.

---

## 10. Cinematic composition rules

1. **Eye-line and motivation.** Shots follow what the protagonist sees and where he is looking. Cuts respect the line of action.
2. **Frame the city as a community.** Wide shots include people doing ordinary things, not empty frames.
3. **Depth layering.** Foreground, midground and background each carry a story element where possible.
4. **Negative space in grief.** Use empty space around a character in quiet scenes, especially in the Quiet Hour and in the Patenga finale. Do not fill the frame with noise.
5. **Crowd as texture, not spectacle.** Crowds are shot to show pressure and mood, with individuals identifiable in key moments.
6. **Sensitive-site rule.** Real sensitive sites are never framed as targets, vantage points or cover. Wide shots that include them are composed to keep them background.
7. **Patenga finale.** Open framing, sea horizon, wind in cloth and light changing through haze. The shot language should feel like release, not triumph.
8. **Hill framing.** Use stepped composition and vertical lines to show layered housing. Avoid high-ground framing that suggests tactical advantage.
9. **Symmetry.** Use symmetry sparingly. Real cities are asymmetrical.
10. **No stock composition.** No "hero on a rubble heap" framing, no silhouette against a burning sky, no slow-motion walks through debris.

---

## 11. No copying of commercial visual identity

1. The game must not copy the visual identity of any commercial game, film, series or animation. This covers colour palette, UI layout, HUD design, character designs, costume designs, camera language, lighting signature, logo and title treatment, and environmental motifs.
2. Reference material that depicts a commercial title is not a style source. It may be used only to identify what to avoid, and must be logged as such.
3. Every visual decision must be traceable to the canon, the Character Bible, this file, or the approved geography and cultural references.
4. QA checks each deliverable for visual similarity to commercial titles under the gate the QA Director designates for visual originality. The brief's Gate 4 is gameplay coherence, so this check is not assumed to sit under Gate 4.
5. Any artist who believes a visual is similar to an existing commercial work must report it to the Art Director immediately. The Art Director escalates to EX-05.

---

## 12. Governance and register

**Approval chain.** Art Director approves for submission. QA verifies against Gates 1–6 independently (CANON_BRIEF Section 8). EX-05 approves for release. Cultural review by a Bangladeshi cultural reviewer is a required pre-release step (see `CULTURAL_AUTHENTICITY.md`).

**Cross-department decisions.** The palette in Section 9, the grading registers in Section 3, and the injury rules in Section 8 affect other departments. Each needs a DECISION_REGISTER entry through the director before it is treated as settled.

**Register of UNVERIFIED and ASSUMPTION items:**
- UNVERIFIED: the costume and civilian-dress conventions referenced in Section 4 and Section 7.
- UNVERIFIED: whether the Bangla rendering and font choices are suitable (Section 9).
- ASSUMPTION: the two-register grading system (Section 3).
- ASSUMPTION: the proposed UI palette (Section 9.5).
- ASSUMPTION: the Patenga finale composition language (Section 10.7).
- ASSUMPTION: the injury and death rules in Section 8, pending Narrative review.
- MISSING: `02_CHARACTER_BIBLE` for LAST SIGNAL. The studio KNOWLEDGE_BASE character and art bibles are NOT STARTED templates. The studio art bible notes that existing games use a sepia-toned style, an observation the Art Director must confirm, not an approved direction. This file's rule against sepia in tragic grading conflicts with that observation and needs a DECISION_REGISTER entry if the studio direction is adopted for LAST SIGNAL.
- MISSING: Graphic UI direction from the Graphics Director and detailed UI from the Gameplay team.
- MISSING: task-board ID.
