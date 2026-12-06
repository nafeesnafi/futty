# Geographic Fidelity Specification: LAST SIGNAL: CHATTOGRAM

**Owner:** Geographic Research (08_CHATTOGRAM_GEOGRAPHY), independent of narrative and art
**Date:** 2026-12-06
**Status:** Draft for CEO and Owner review. Nothing here is approved. No game production has started (CANON_BRIEF section 6; studio rule D-006).
**Governing rules:** CANON_BRIEF.md section 6 (geography rules) and section 0 (ground rules). Where this spec and the canon differ, the canon wins.

## 1. Purpose

The game is set in the real city of Chattogram, Bangladesh. The canon requires that real places keep their real names, that landmarks are not moved for story convenience, and that streets are not straightened or simplified. This spec defines what "geographic fidelity" means for the game, which areas are in scope, what status each area has today, which boundary is proposed, and where the vertical slice should be built.

This spec does not decide the story. It defines what a real-world map must support, and what is missing before any of it can be trusted.

## 2. Status vocabulary

Every claim in this folder uses one of five statuses. They are applied as follows:

- **VERIFIED:** a source record was retrieved and the feature's name and type match. For a landmark, this means the coordinate came from a queried record. For an area, it means the area's extent was taken from an authoritative source, and no area currently qualifies.
- **PARTIALLY VERIFIED:** some source records exist, but the match is a related feature, or the name is not confirmed, or only a point is available rather than the area.
- **UNVERIFIED:** no usable source record was obtained, or the source could not be reached or validated.
- **MISSING:** the data needed does not exist in any obtained source (for example, road geometry).
- **OUTDATED:** a source was found but its date is known to be older than current conditions. No area is currently marked OUTDATED, because no source with a known date was compared with current conditions.

**Important:** VERIFIED here does not mean field-checked, and it does not mean the coordinate is precise to a surveyed standard. OSM coordinates are crowd-sourced points or representative points. The landmark register records this in its notes.

## 3. What geographic fidelity means for this game

Fidelity is defined in four tiers. Each tier has a test that a reviewer can run.

### Tier 1: Real names and real identities
- Every named place uses the name in the source, transliterated consistently. The name in English follows the source, and a Bangla name is shown only if it was verified in a source record.
- **Test:** every name in the game's data traces to a `source_url` in the landmark register or the audit.
- **Current status:** PARTIALLY VERIFIED. About a dozen landmark names are traced to OSM records. No Bangla names are verified, so none are used.

### Tier 2: Real relative positions
- Landmarks are placed where their real coordinates are, at district scale. A landmark is never moved for story convenience (CANON_BRIEF section 6).
- Relative distances between landmarks in the game must match the real distances to within the tolerance agreed for the chosen scale. The tolerance is not yet set, and it must be set by the Creative Director with Geographic Research before any scene is built.
- **Test:** the control-point check in `GIS_IMPORT_PIPELINE.md` section 6, step 8 and step 9.
- **Current status:** PARTIALLY VERIFIED for point positions. No distance tolerance has been agreed.

### Tier 3: Real street network
- Real streets keep their real names, their real connections and their real shape. No street is straightened or simplified in the source layer.
- Gameplay can use a simplified version of a street only in the **design layer**, which is separate, labelled, and never overwrites the source.
- **Test:** a source road graph that passes the connectivity validation in the pipeline.
- **Current status:** MISSING. No road geometry has been obtained. The Overpass API and the Geofabrik extract were not reachable. Street names exist only as sampled address fields, not as a network.

### Tier 4: Sensitive sites as background only
- Real sensitive facilities may appear in the game only as ambient background. Examples in this folder include a major public airport, a police station, a government railway office, and any hospital or clinic.
- A sensitive facility is never an objective, a route node, a target, or a security-relevant location. No route, distance, access point, or vulnerability information about any real site is recorded or used.
- Every such record carries the note: **"ambient background only; not a gameplay objective."**
- **Real facilities are not used for fictional crimes.** Where the story needs a clinic or hospital, the story must use a fictional facility. The register contains a placeholder row for this.

## 4. Chosen boundary (proposed)

### 4.1 Proposal
**Chattogram City Corporation (CCC)** is proposed as the boundary for the game's core geography. Reasons:
- It is the municipal unit that administers the city, and it has wards, which are useful for later gameplay districts.
- Its name and seat are unambiguous in every source reviewed.
- It contains the areas named in the brief (Patenga, Agrabad, Kotwali, Pahartali, Halishahar, DC Hill, the railway station, Foy's Lake) to the extent the sources show.

**Caveat:** the wider Chattogram metropolitan area is larger than the city corporation, and some named areas may lie partly outside it. The Owner must decide whether the game's world is the corporation area or the wider metropolitan area. The canon says "the real Chattogram metropolitan area", which suggests the wider area. The proposal above is therefore a working boundary that the Owner must confirm.

### 4.2 Boundary status: UNVERIFIED
- **Official source:** `ccc.gov.bd` (the address listed on Wikipedia). The plain-HTTP address returned a 301 redirect to `https://ccc.gov.bd/`, and the HTTPS handshake failed certificate verification in the research sandbox. A legacy address `chittagong.gov.bd` returned HTTP 503. `openssl` reports the same host's chain as verified against the proxy CA bundle, while curl does not; this discrepancy is unresolved and has been reported to the operator. No boundary dataset was downloaded.
- **Unofficial source:** a Wikimedia Commons ward map SVG (user-made, not an official publication). It is **not** used as geometry.
- **Discrepancy:** sources disagree on the number of wards. One describes 41 wards, another lists wards up to 21, and another mentions 55 councillors. The current ward structure must be confirmed from an official notice.
- **Google Maps:** the owner's screenshot shows a dotted boundary. It is orientation only and was not traced.

**Status: UNVERIFIED.** The boundary may be used as a provisional extent for planning but not for any coverage claim.

## 5. Coverage areas and their status

The table below uses the statuses from the audit (`STREET_COVERAGE_AUDIT.csv`). No area is VERIFIED.

| Area | Why it matters | Points found | Street names | Road geometry | Area extent | Status |
|---|---|---|---|---|---|---|
| Chattogram City Corporation (whole) | Proposed boundary | none (boundary) | UNVERIFIED | MISSING | UNVERIFIED | UNVERIFIED |
| Patenga coastal zone | Ending location; DEC-006 proposal | Patenga Sea Beach (point, VERIFIED) | UNVERIFIED | MISSING | MISSING | PARTIALLY VERIFIED |
| Agrabad | Commercial district | Place node, point only (PARTIALLY VERIFIED, LM-007) | PARTIALLY VERIFIED | MISSING | MISSING | PARTIALLY VERIFIED |
| Chattogram Railway Station | Transport landmark | Station node (VERIFIED) | PARTIALLY VERIFIED | MISSING | MISSING | PARTIALLY VERIFIED |
| Kotwali | Central area | Police station point (ambient only) | PARTIALLY VERIFIED | MISSING | UNVERIFIED | UNVERIFIED |
| Pahartali | Named in brief | Thana point (ambient only), memorial point | PARTIALLY VERIFIED | MISSING | UNVERIFIED | UNVERIFIED |
| Halishahar | Named in brief | Estate polygon (PARTIALLY VERIFIED); area not found | PARTIALLY VERIFIED | MISSING | UNVERIFIED | UNVERIFIED |
| DC Hill / Nazrul Square | Named in brief; hill park | Park point (VERIFIED); alias unconfirmed | PARTIALLY VERIFIED | MISSING | MISSING | PARTIALLY VERIFIED |
| Lalkhan Bazar / CRB / War Cemetery | Named in brief | Suburb node (PARTIALLY VERIFIED, LM-019); CRB (PARTIALLY VERIFIED, LM-017); cemetery (PARTIALLY VERIFIED, LM-005) | PARTIALLY VERIFIED | MISSING | MISSING | PARTIALLY VERIFIED |
| Khulshi (Foy's Lake, Zoo) | Public landmarks | Lake relation, zoo park (VERIFIED) | UNVERIFIED | MISSING | MISSING | PARTIALLY VERIFIED |
| Karnaphuli River corridor | River, bridges, banks | One river segment (PARTIALLY) | MISSING | MISSING | MISSING | MISSING |

**Sensitive-site rule applied:** the airport is recorded in the register as ambient background only. It is not listed as a coverage area, and no road or access audit is made for its surroundings.

## 6. Vertical-slice recommendation (DEC-006)

### 6.1 Recommendation
Build the vertical slice in the **Patenga coastal zone**, including Patenga Sea Beach and its approach, as the DEC-006 proposal states.

**Why Patenga:**
- The canon ends at Patenga Sea Beach (CHAPTER 07). A slice that covers the ending tests the most important location early.
- It combines coast, public space, residential and commercial areas, which tests a range of fidelity needs in one place.
- Patenga Sea Beach is the best-verified coastal point available (a queried OSM beach record).

### 6.2 Conditions before the slice can start
The slice is **blocked** until these are met. This is a recommendation to the CEO, not a decision.

1. **DEC-006 must be recorded.** The decision register at `GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md` does not contain DEC-003 to DEC-006, although the canon and the technical design documents refer to them. The CEO must add the entry. This research team has not edited the register, because it is outside its folder.
2. **Road geometry for Patenga must be obtained.** The Geofabrik or Overpass route is not currently available. Without it, the coastal road and the approach to the beach cannot be built with real connectivity.
3. **The Patenga boundary must be verified.** The area extent is UNVERIFIED. A slice boundary drawn without a source would be an invented boundary.
4. **Coast and shoreline geometry must be obtained.** Patenga Sea Beach is a single point. Its extent and the shoreline are MISSING.
5. **Sensitive-site separation.** The slice must not include Shah Amanat International Airport as a playable area. Its presence, if any, is ambient background. The design team must confirm that the slice's route and sightlines do not use the airport as a reference point for gameplay.
6. **Field validation.** Before a shipped slice, a reviewer should check at least the landmark positions and the beach approach against an authoritative or field source. Field validation is not yet scheduled.

## 7. Design layer rules

- Source geography: the immutable, sourced layer. It is never edited.
- Design layer: a separate layer with its own file name, its own change log, and a reference to the source feature each change is based on.
- Each design change records: the source feature ID, the change made, the reason, the affected scene, and the approving department.
- No change to a real street's name or position is allowed in the design layer unless the change is a labelled, approved gameplay adjustment.

## 8. Items for the Owner or CEO

1. Confirm whether the game world is the Chattogram City Corporation area or the wider metropolitan area (section 4.1).
2. Provide, or authorise access to, the official City Corporation boundary and ward data, or confirm that the provisional extent is acceptable for the slice.
3. Confirm the projected CRS that official data uses (`GIS_IMPORT_PIPELINE.md` section 4).
4. Record DEC-006 in the decision register.
5. Confirm whether the Bangla names may be used, once a source is obtained.
6. Confirm the publication decision (D-007), because the extracted OSM data in this folder has licence consequences if published.

## 9. What this spec does not claim

- It does not claim that any area of Chattogram is VERIFIED to survey standard.
- It does not claim that the map is complete. Road geometry, connectivity, boundary, Bangla names and field validation are all missing or unverified.
- It does not provide any route, distance, or access information about sensitive sites.
- It does not decide the story. Story events are not placed in this folder.
