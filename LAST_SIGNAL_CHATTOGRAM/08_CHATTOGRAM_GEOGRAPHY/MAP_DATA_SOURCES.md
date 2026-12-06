# Map Data Sources: LAST SIGNAL: CHATTOGRAM

**Owner:** Geographic Research (08_CHATTOGRAM_GEOGRAPHY)
**Status:** Working record. Status of each source is as tested on **2026-12-06**. Re-test before any import.
**Scope:** Every candidate source for real Chattogram geography, what it was tested for, what it returned, and what it can and cannot supply.

## 1. How the tests were run

- Tool: `curl` from the research sandbox, through the approved egress proxy. Requests used the User-Agent `LastSignalGeoResearch/0.1 (game-studio documentation)`. No personal information is sent.
- Nominatim queries were spaced at least 1.1 seconds apart, sequentially. 32 search requests and 2 status requests were made to `nominatim.openstreetmap.org`. Raw responses are saved in `evidence/`.
- A status code is recorded only when curl received an HTTP response. Where none arrived, the table says "no HTTP response" and gives the curl exit code. Earlier scratch output used "HTTP 000"; that is not a status code and is not used in the record.
- TLS verification was never disabled (no `-k`, no `--insecure`), and `HTTPS_PROXY` was never unset.
- Certificate-chain errors were retried once with the proxy CA bundle named in `/root/.ccr/README.md`. They still failed; see section 4.
- One request to `google.com/robots.txt` was made as a connectivity probe only. No Google Maps page, tile, API or content was requested or used.

## 2. Source status table

"Homepage" means the public front page of the host. "Dataset" means the file or service that would supply geometry. The two are separate, because a homepage response does not prove that data exists or can be downloaded.

| Source | Role | Test made | Result | Dataset content inspected? | Status |
|---|---|---|---|---|---|
| OSM Nominatim search (`nominatim.openstreetmap.org/search`) | Point geocoding for named places | 32 queries | HTTP 200 on all queries that returned JSON; one guessed-name query returned a non-standard HTTP status 629, with an HTML "Error 629 Unknown Error" page (saved as `query_crb_chattogram_FAILED_http629.html`) | Yes, point records only | REACHABLE, used |
| OSM Nominatim status (`/status?format=json`) | Database freshness | 2 requests | HTTP 200; body `"status":0,"message":"OK"`, `data_updated: 2026-12-06T08:55:48+00:00` | Metadata only | REACHABLE |
| OSM Overpass API (`overpass-api.de/api/status`, `/api/interpreter`) | Bulk road and feature queries | Status and interpreter endpoints | No HTTP response. curl exit 35: connection reset by peer during TLS | No | UNREACHABLE (no response) |
| Overpass mirror (`overpass.kumi.systems/api/status`) | Alternative Overpass mirror, not in the original candidate list | 1 request | HTTP 500 | No | UNREACHABLE (server error). Mirror licence and terms not checked; not recommended without review |
| Geofabrik download (`download.geofabrik.de/asia/bangladesh-latest.osm.pbf.md5`, `/asia/bangladesh.html`) | Regional OSM extract for Bangladesh | 3 requests | No HTTP response (curl exit 35). A bare re-probe printed `[agent-proxy]` line: `download.geofabrik.de:443 — ws_closed_mid_exchange` (the tunnel to the egress proxy closed before the exchange completed). An earlier verbose trace showed proxy CONNECT `200 Connection Established`, then the reset. No 403 or 407 policy denial was reported | No | UNREACHABLE (egress tunnel closed, per proxy). Not a policy denial as reported |
| Geofabrik homepage (`www.geofabrik.de`) | Provider information and licence | 1 request | HTTP 200 | Homepage only | REACHABLE (homepage). Does not establish dataset access |
| OSM copyright page (`www.openstreetmap.org/copyright`) | Licence and attribution text | 1 request | HTTP 200 | Yes (saved in `evidence/source_pages/`) | REACHABLE |
| OSM wiki (`wiki.openstreetmap.org`) | Tagging and licence background | 1 request | HTTP 200 | Homepage only | REACHABLE |
| Open Data Commons ODbL 1.0 page (`opendatacommons.org/licenses/odbl/1-0/`) | Licence text | 1 request | HTTP 200 | Yes (saved in `evidence/source_pages/`) | REACHABLE |
| Chattogram City Corporation (`ccc.gov.bd`, `www.ccc.gov.bd`) | Official municipal boundary, wards | HTTPS, HTTP and redirect follow | `http://www.ccc.gov.bd/` gave HTTP 503 on one probe and HTTP 301 to `https://ccc.gov.bd/` on another. `https://ccc.gov.bd/` failed curl certificate verification (exit 60, `ssl_verify_result=20`), also with `--cacert /root/.ccr/ca-bundle.crt`. **Discrepancy:** `openssl s_client -CAfile /root/.ccr/ca-bundle.crt` reported `Verify return code: 0 (ok)` for the same host. The cause is unresolved and is reported to the operator | No | REACHABLE-UNVALIDATED (TLS). Boundary dataset not obtained |
| Legacy city site (`chittagong.gov.bd`) | Older municipal site address listed in Wikidata | 1 request | HTTP 503 | No | UNREACHABLE (service unavailable) |
| Bangladesh Bureau of Statistics (`bbs.gov.bd`) | Census and statistical data, possible small-area references | HTTPS | No HTTP response (curl exit 60: certificate verification) | No | UNREACHABLE (TLS). Survey of Bangladesh was not tested |
| CDA (`cda.gov.bd`) | Chattogram Development Authority planning information | HTTP and HTTPS | `http://cda.gov.bd/` returned 308 to HTTPS. `https://cda.gov.bd/` failed certificate verification (curl exit 60). | No | REACHABLE-UNVALIDATED (TLS). Planning data NOT obtained |
| CDA planning subdomain (`planning.cda.gov.bd`) | Guessed hostname. No search result located it | 1 request | No HTTP response (curl exit 56) | No | UNREACHABLE. Hostname not sourced; do not cite as a located source |
| National GIS catalogue (`gis.gov.bd`, two paths returned by search) | Land Record and Survey Department, BBS and LGED boundary layers (per search snippet, not verified on the page) | 2 requests | HTTP 404 on both paths | No | NOT FOUND (stale links). The catalogue homepage was not tested |
| UN OCHA COD (`data.humdata.org/dataset/cod-ab-bgd`) | Bangladesh administrative level 0 to 4 boundaries with P-codes (per search snippet; BBS-derived) | 2 requests, with and without redirects | HTTP 202 with an empty body both times | No | NO CONTENT RETURNED. Retry later |
| geoBoundaries (`data.humdata.org/dataset/geoboundaries-admin-boundaries-for-bangladesh`) | Bangladesh ADM0 to ADM3 boundaries (per search snippet) | 1 request | HTTP 202 with an empty body | No | NO CONTENT RETURNED. Licence varies by dataset (per snippet). Upazila-level, not city-ward level |
| GeoDASH (`geodash.gov.bd`, upazila boundary layer) | Government GeoNode portal (per search snippet, which described the layer as possibly several years old) | 1 request | Proxy CONNECT failed with response 502, no origin response | No | UNREACHABLE (proxy CONNECT 502). Not a 403 or 407 |
| Chittagong government file portal (`file-chittagong.portal.gov.bd`) | Hosted a Chandanaish master plan PDF in search results | 1 request | Proxy CONNECT failed with response 502 | No | UNREACHABLE (proxy CONNECT 502) |
| Local Government Division (`lgd.gov.bd`) | Government administrative information, possible boundary references | 1 request | HTTP 200 | Homepage only | REACHABLE (homepage). Dataset not identified |
| Bangladesh open data portal (`data.gov.bd`) | Government open datasets | 1 request | HTTP 200 | Homepage only | REACHABLE (homepage). No Chattogram geometry dataset identified in this session |
| EPSG registry (`epsg.io/3106`, `/9680`, `/32646`) | CRS definitions | 3 requests | HTTP 200 each | Yes (CRS parameters) | REACHABLE |
| QGIS (`qgis.org`) | Desktop GIS, planned tool | 1 request | HTTP 200 | Homepage only | REACHABLE |
| GDAL (`gdal.org`) | Translation and validation tools | 1 request (not followed) | HTTP 302 (redirect not followed) | No | REACHABLE (redirect). Not followed |

**Summary:** Nominatim is the only bulk-usable geographic service reached with data content. It supplies single points and a few named features, not road networks, administrative polygons, or boundaries. The road-network source (Overpass or a Geofabrik extract) is UNREACHABLE. The official boundary source (Chattogram City Corporation) is not validated by TLS from this sandbox. CDA planning data is unobtained.

## 3. What each candidate can supply

### 3.1 OpenStreetMap (via Nominatim, and via Overpass or extract when reachable)
- **Can supply:** named points and features (stations, parks, lakes, beaches, memorials, government buildings), place nodes for suburbs, a few landuse polygons, road ways with names in address fields, and the river line.
- **Cannot yet supply:** a routable road graph, administrative boundary polygons, complete building footprints, or a reliable ward list. Nominatim returns only the features matched by a query, so coverage is never complete.
- **Currency:** the Nominatim database reported `data_updated: 2026-12-06T08:55:48+00:00`. This is the replication time of the instance, not the date of the OSM data itself. It is recorded as the dataset version date for OSM-derived rows.
- **Quality:** crowd-sourced. Names are as tagged, and some tags were wrong or ambiguous in tests (see section 3.4). Every OSM-derived coordinate is a single point or representative point, not a surveyed position.

### 3.2 Geofabrik regional extract
- **Would supply:** a regional `.osm.pbf` for Bangladesh, from which a Chattogram clip could be cut. This is the preferred route for road geometry.
- **Status:** the download host reset the TLS connection. The Geofabrik homepage is reachable, so the provider exists but the file could not be fetched. Retry when reachable, and always verify the `.md5` file before use.

### 3.3 Overpass API
- **Would supply:** targeted queries by bounding box or area for roads, buildings, and named features.
- **Status:** unreachable on both the status and interpreter endpoints. The `kumi.systems` mirror returned HTTP 500. Overpass would be an acceptable fallback to Geofabrik, but the mirror's terms would need review first.

### 3.4 Nominatim result quality (observed)
The following query results were not usable as they stood, and were recorded as traps:
- "Chittagong War Cemetery" first returned the Mainamati War Cemetery in Cumilla district. The Chattogram Commonwealth War Cemetery was the third hit.
- "Kotwali" returned a road in Cumilla. "Kotwali Thana" returned a livestock office. The Kotwali Police Station is a separate, correct record.
- "Pahartali" returned a memorial and shops. "Pahartali Thana" returned the police station, which is a different feature from the neighbourhood.
- "Halishahar" returned a housing-estate residential polygon named for the estate.
- "Karnaphuli River" returned one river segment, not the whole river.
- "Nazrul Square" returned no results. Secondary sources say it is the same site as DC Hill.
- "Zero Point, Nandan Kanan" returned no results.
- A query for "Chittagong Railway Bazar", a guessed name, returned an HTTP 629 error page from Nominatim. The query "Central Railway Building Chattogram" returned a valid record (way 1235189240). The full name is described differently in different sources (see GEOGRAPHIC_GAPS.md).

### 3.5 Government datasets (CDA, municipal, census)
- **Would supply:** planning zones, ward boundaries, land use, and possibly road classes. These are the most important sources for the official boundary and for vertical-slice verification.
- **Status:** not obtained. Searches (three, run for this review) found no official CDA Detailed Area Plan PDF. The only CDA plan references were Scribd and Google Books summaries of unclear provenance, which are not used. Candidate leads, all **untested for content**: the OCHA COD admin boundaries and geoBoundaries (both on HDX, both returned empty responses), the national GIS catalogue (`gis.gov.bd`, stale links), the GeoDASH upazila layer (proxy 502), and the Chittagong government file portal (proxy 502). Upazila and ADM3 boundaries are not city-ward boundaries, so they cannot replace the City Corporation boundary. Several third-party GitHub GeoJSON compilations and SimpleMaps (CC BY 4.0, per snippet) exist. They are not official and were not used.
- **Commons:** a Wikimedia Commons ward map exists, but it is user-made, is not an official publication, and must not be used as geometry.

### 3.6 Other sources considered
- **Wikipedia and Wikidata:** used only for secondary naming and for the ward-count discrepancy. Not geometry.
- **Commercial map providers and Google Maps:** not used for geometry. The owner's Google Maps screenshot is orientation only.
- **Satellite imagery:** none used. No licensed imagery has been obtained.

## 4. Failure classification (what the errors mean)

- **Egress tunnel closed (no HTTP response):** Geofabrik download and Overpass. The bare re-probe printed `[agent-proxy]` lines with `ws_closed_mid_exchange`, meaning the tunnel to the egress proxy closed before the exchange completed. The README classes this as a tunnel failure, not a policy denial (403 or 407). Whether the egress side or the origin caused it is not visible from the sandbox. The sandbox operator must check it. The earlier verbose trace showed the CONNECT succeeded.
- **Certificate verification failure (curl exit 60):** `ccc.gov.bd`, `cda.gov.bd`, `bbs.gov.bd`. curl does not validate these hosts even with the proxy CA bundle named in the README, but `openssl s_client` against the same bundle reports a successful chain for `ccc.gov.bd`. This is an **unresolved discrepancy**, not a proven sandbox trust failure. It must be reported to the operator. TLS verification was not disabled (no `-k`), and no workaround was applied.
- **Service unavailable (503) or server error (500):** `chittagong.gov.bd` and the Kumi Overpass mirror. These are origin-side and may recover. The 503 on `www.ccc.gov.bd` changed to a 301 on a later probe, so the origin is intermittent.
- **Proxy CONNECT failed (502):** `geodash.gov.bd` and `file-chittagong.portal.gov.bd`. The proxy returned 502 to the CONNECT request. The README does not list this code, so it is reported as found, not interpreted as a policy denial.
- **Empty success (HTTP 202, zero bytes):** `data.humdata.org` for both dataset pages. The status is not a content response, and no dataset was retrieved.
- **Server-side error page (HTTP 629 from Nominatim):** the guessed "Chittagong Railway Bazar" query. Its response is an HTML error page, not JSON. It is kept as `evidence/query_crb_chattogram_FAILED_http629.html` and was not used. A different query succeeded.

## 5. Recommendations

1. Keep Nominatim as the point source for landmarks, with the one-request-per-second rule.
2. Obtain a Bangladesh Geofabrik extract when the download host is reachable, verify its MD5, and record the file date, not the homepage date.
3. Ask the Owner or the sandbox operator to confirm the TLS trust for `ccc.gov.bd` and `cda.gov.bd`, or to supply the official files directly.
4. Do not use the Commons ward SVG, Wikidata ward lists, or any Google-derived content as geometry.
5. Re-run every test in this file before the first import, and update the dates.
