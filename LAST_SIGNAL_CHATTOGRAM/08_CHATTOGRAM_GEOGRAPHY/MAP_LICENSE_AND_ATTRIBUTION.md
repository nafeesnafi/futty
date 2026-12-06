# Map Licence and Attribution: LAST SIGNAL: CHATTOGRAM

**Owner:** Geographic Research (08_CHATTOGRAM_GEOGRAPHY)
**Date of review:** 2026-12-06
**Legal status:** This is a research summary, not legal advice. Every "needs legal review" item below must be reviewed by a qualified licensing lawyer before the game ships or any data is distributed.

## 1. Summary

- Every OpenStreetMap (OSM) based item in this folder is under the **Open Database License (ODbL) 1.0**. OSM data and any derived database carry share-alike obligations. Map images and statistics made from the data are produced works with an attribution obligation only.
- Attribution is required in every case where OSM data is used. The OSM copyright page asks for credit to OpenStreetMap and its contributors, and a clear statement that the data is available under the ODbL.
- A shipped game is "Public Use" under the OSM Foundation's own definition, so the attribution and notice rules apply in full. Whether the game's code, art and narrative are a Produced Work, a Collective Database, or a Derivative Database is the central open legal question (section 5).
- **Publication dependency (D-007).** The studio decision register (`GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md`, line 13) records D-007 as "Open — Owner decision". Whether these OSM-derived files are published with the website is not decided. Once the Owner publishes them, the ODbL Public Use obligations in section 4 (attribution, and share-alike for the extracted database) apply. Note that the files are already on the remote branch (GEOGRAPHIC_GAPS.md G-15). This document does not treat D-007 as decided.\n- Government, CDA, and Wikimedia Commons sources have **not** been opened for their licence terms. Their status is UNVERIFIED. They must not be used as geometry until their terms are read and recorded.

## 2. Source-by-source licence table

| Source | Licence or terms | Where verified | Obligations if used | Status |
|---|---|---|---|---|
| OpenStreetMap data (all OSM features, Nominatim results) | ODbL 1.0 | Official legal text at `opendatacommons.org/licenses/odbl/1-0/` (HTTP 200, saved as `evidence/source_pages/_odbl_1_0_page.html`). OSM copyright page at `www.openstreetmap.org/copyright` (HTTP 200, saved) | Attribution; notice for public use; share-alike for Derivative Databases; no additional restrictions | VERIFIED (text read) |
| Nominatim service (returned records) | Records carry the licence line "Data © OpenStreetMap contributors, ODbL 1.0" in every response (see `evidence/query_*.json`, field `licence`) | Saved responses | Same as OSM data | VERIFIED |
| Nominatim usage policy | No more than one request per second; identify the application in the User-Agent; display attribution as suitable for the medium | `operations.osmfoundation.org/policies/nominatim/` (HTTP 200, saved in `evidence/source_pages/nominatim_usage_policy.html`) | Rate limit; User-Agent; attribution | VERIFIED (text read) |
| OSMF Licence and Legal FAQ | Explains Public Use, Produced Work, Derivative Database and Collective Database | `osmfoundation.org/wiki/Licence/Licence_and_Legal_FAQ` (HTTP 200, saved) | Interpretive guidance only, not the licence itself | VERIFIED (text read; not binding) |
| Geofabrik extracts | Extracts are OSM data, so ODbL applies to the data. Geofabrik's own download terms were **not** read | Geofabrik homepage reachable (HTTP 200); download host unreachable | Expect ODbL attribution. Read Geofabrik terms before any download | UNVERIFIED (Geofabrik terms not read) |
| Overpass API output | OSM data, so ODbL applies. The Overpass service terms were not read | Service unreachable | Same as OSM data | UNVERIFIED (service not reached) |
| Chattogram City Corporation boundary and ward data | Unknown. Site not reached over validated TLS | Not opened | Unknown | UNVERIFIED |
| CDA planning information | Unknown. Site not reached | Not opened | Unknown | UNVERIFIED |
| OCHA COD admin boundaries and geoBoundaries (HDX, `data.humdata.org`) | Terms not read. Both pages returned HTTP 202 with empty bodies. geoBoundaries licence varies by dataset (per search snippet) | Not opened | Unknown | UNVERIFIED (no content returned) |
| National GIS catalogue (`gis.gov.bd`) | Terms not read. Stale links returned HTTP 404 | Not opened | Unknown | UNVERIFIED |
| SimpleMaps Bangladesh GIS (per search snippet, CC BY 4.0) | Not opened. Not an official source | Search snippet only | Would require attribution if used | UNVERIFIED |
| Bangladesh open data (`data.gov.bd`) | Homepage reachable. Licence of any dataset not identified | Homepage only | Unknown until a dataset is picked | UNVERIFIED |
| Wikimedia Commons ward map (`File:Chattogram City Corporation Ward Map (bn).svg`) | Commons file licence not read in this session. The file is user-made and not an official publication | Search snippet only | Unknown; attribution likely required. Not to be used as geometry | UNVERIFIED |
| Wikipedia and Wikidata text | Wikipedia text is generally CC BY-SA. The specific licence was not read in this session | Search snippets only | Attribution and share-alike for copied text. Facts are used only as leads | UNVERIFIED (licence not read) |
| EPSG registry (`epsg.io`) | CRS parameters, used for reference | Pages retrieved (HTTP 200) | Cite as source for CRS parameters | VERIFIED (parameters read); licence not read |
| Google Maps (screenshot supplied by the Owner, and any Google content) | Not a source. Owner's screenshot is orientation only | Not used | Not permitted as geometry | EXCLUDED |

## 3. Attribution text

The OSM copyright page describes two obligations: give credit to OpenStreetMap by displaying the attribution notice, and make clear that the data is available under the Open Database License. It also says that where OSM data is distributed in data form, the licence should be named and linked directly.

**Recommended attribution for this project (to be approved by legal review):**

- In the game credits and in an in-game "Map data" panel: `© OpenStreetMap contributors. Map data is available under the Open Database License (ODbL). https://www.openstreetmap.org/copyright`
- In any data file or dataset that contains extracted OSM features: a manifest note `Contains information from OpenStreetMap, which is made available under the Open Database License (ODbL). Source: https://www.openstreetmap.org/copyright`, plus the licence URI `https://opendatacommons.org/licenses/odbl/1-0/`. This follows the example notice in ODbL section 4.3.
- In any printed or static map image: the same credit near the map edge.

These wordings are proposals. The ODbL and the OSM copyright page allow a link to the copyright page as the attribution. Confirm the final wording with legal review.

## 4. What the ODbL means for a shipped game

- **Attribution (ODbL 4.3):** if the game is Publicly Used, a notice must be associated with any produced work from the data. A map image, a HUD map, or a cinematic map is a produced work. Attribution is required. Share-alike is not triggered by the image alone.
- **Derivative Database (ODbL 4.4):** if the project adapts, cleans, corrects, or extends OSM data, and publishes that adapted data (for example, a clipped road network with the game's own corrections, or a list of landmarks with game metadata), the adapted database must be offered under the ODbL. This includes distributing it inside the game as a data file. The OSMF FAQ describes a Derivative Database as one where the data is adapted, modified, enhanced, corrected or extended.
- **Collective Database (ODbL 4.5):** where the game's own databases are assembled alongside OSM data but are independent, the share-alike requirement may not apply to the other content. Whether the game's levels, asset manifests, and gameplay data form a Collective Database is a legal question. It is not decided here.
- **Conveying:** the ODbL defines "Convey" as making copies of the database or a derivative available. A game download is a copy transfer, so distributing extracted OSM data inside the game counts as conveying it.
- **This research folder itself:** `LANDMARK_REGISTER.csv`, `STREET_COVERAGE_AUDIT.csv` and the saved `evidence/` JSON contain OSM-derived coordinates and names. Under the OSMF FAQ, use within the studio or organisation is not "Public Use". However, `GAME_STUDIO/` and `LAST_SIGNAL_CHATTOGRAM/` sit in the repository that the website may serve, which is open decision D-007 in `GAME_STUDIO/MANAGEMENT/DECISION_REGISTER.md`. If this folder is published, the extracted OSM data becomes Public Use and the ODbL obligations (attribution, and share-alike for the extract) apply. The Owner must decide on publication before any push that would serve these files.

## 5. Implications for LAST SIGNAL: CHATTOGRAM

1. **Keep source geography separate.** The canon requires that the source geography is never overwritten and that gameplay changes sit in a separate, labelled design layer (CANON_BRIEF section 6). This also helps the share-alike analysis: an unmodified OSM extract can be kept as its own layer, and gameplay adjustments kept apart from it. Note that the landmark register already adds status and notes columns to OSM values. Those columns are annotations, not changes to the OSM values, but the legal analysis should still treat the register as an extract. Any adapted geometry the game ships needs the ODbL analysis.
2. **Ship only the minimum OSM content.** Where the game needs only a name and a coordinate, it is simpler to ship that and not a full road graph.
3. **Do not ship a road graph derived from OSM without a decision.** A routable graph derived from OSM is a Derivative Database if adapted. Shipping it triggers share-alike. That needs a decision by the Owner and legal review before any road data is shipped.
4. **Keep the attribution UI in the first build.** The credits screen and the map-data panel are needed in the vertical slice, even if no OSM data is shipped yet, because the slice may show a map.
5. **Record each licence in the asset manifest.** The technical design layer (`09_TECHNICAL_DESIGN/`) already expects a licence record for every import, with a placeholder that the validator rejects. This research folder provides the values for OSM. Other sources remain UNVERIFIED until read.
6. **Government data may carry its own terms.** Bangladesh government licences were not read. Do not assume open licences.
7. **Do not copy Google content.** Google Maps is excluded as geometry and as text.

## 6. Open items for legal review

- Whether the game's distribution is a Collective Database or a Derivative Database under ODbL 4.4 and 4.5.
- Whether shipping an unmodified OSM point list (names and coordinates) is a Derivative Database or a Collective Database.
- Whether attribution for a game requires the full OSM copyright link or the short credit is enough, given the in-game medium.
- Licences of the CDA, City Corporation, and Commons sources, once accessible.
- Whether any real-facility names, which are public, need additional notice beyond their use as neutral place names.

## 7. Verification

The ODbL text, the OSM copyright text, the Nominatim usage policy, and the OSMF licence FAQ were read from saved copies in `evidence/source_pages/`. Quoted clauses: ODbL 4.3 example notice; ODbL 4.4 share-alike; ODbL 4.5 limits; OSM copyright page "How to credit"; Nominatim usage policy limit of 1 request per second and the User-Agent requirement; OSMF FAQ definitions of "Public Use", "Produced Work", "Derivative Database", "Collective Database".
