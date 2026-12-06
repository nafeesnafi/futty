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
| Geofabrik download (`download.geofabrik.de/asia/bangladesh-latest.osm.pbf` and `.md5`, `/asia/bangladesh.html`) | Regional OSM extract for Bangladesh | 3 requests | No HTTP response. Verbose trace: proxy CONNECT returned `200 Connection Established`, then TLS was reset by peer (curl exit 35). No `[agent-proxy]` lines were printed | No | UNREACHABLE (tunnel reset). Cause not determinable from here |
| Geofabrik homepage (`www.geofabrik.de`) | Provider information and licence | 1 request | HTTP 200 | Homepage only | REACHABLE (homepage). Does not establish dataset access |
| OSM copyright page (`www.openstreetmap.org/copyright`) | Licence and attribution text | 1 request | HTTP 200 | Yes (saved in `evidence/source_pages/`) | REACHABLE |
| OSM wiki (`wiki.openstreetmap.org`) | Tagging and licence background | 1 request | HTTP 200 | Homepage only | REACHABLE |
| Open Data Commons ODbL 1.0 page (`opendatacommons.org/licenses/odbl/1-0/`) | Licence text | 1 request | HTTP 200 | Yes (saved in `evidence/source_pages/`) | REACHABLE |
| Chattogram City Corporation (`ccc.gov.bd`, `www.ccc.gov.bd`) | Official municipal boundary, wards | HTTPS, HTTP and redirect follow | Two plain-HTTP probes of `http://www.ccc.gov.bd/` gave HTTP 503 first and HTTP 301 on the second attempt, redirecting to `https://ccc.gov.bd/`. The HTTPS handshake then failed certificate verification (curl exit 60, `ssl_verify_result=20`, unable to get local issuer), including with the proxy CA bundle | No | Answers at network level, but TLS not validated. Boundary dataset not obtained |
| Legacy city site (`chittagong.gov.bd`) | Older municipal site address listed in Wikidata | 1 request | HTTP 503 | No | UNREACHABLE (service unavailable) |
| Bangladesh Bureau of Statistics (`bbs.gov.bd`) | Census and statistical data, possible small-area references | HTTPS | No HTTP response (curl exit 60: certificate verification) | No | UNREACHABLE (TLS). Survey of Bangladesh was not tested |
| CDA (`cda.gov.bd`, `planning.cda.gov.bd`) | Chattogram Development Authority planning information | HTTP and HTTPS | `cda.gov.bd` HTTP answered 308 to HTTPS, HTTPS failed certificate verification (curl exit 60). `planning.cda.gov.bd` no HTTP response (exit 56) | No | UNREACHABLE for data. Planning data NOT obtained |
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
- **Status:** not obtained. The city corporation and CDA hosts failed TLS validation, and the planning host did not respond. Bangladesh government open data (`data.gov.bd`) was reachable as a homepage but no Chattogram geometry dataset was identified. A Wikimedia Commons ward map exists, but it is user-made, is not an official publication, and must not be used as geometry.

### 3.6 Other sources considered
- **Wikipedia and Wikidata:** used only for secondary naming and for the ward-count discrepancy. Not geometry.
- **Commercial map providers and Google Maps:** not used for geometry. The owner's Google Maps screenshot is orientation only.
- **Satellite imagery:** none used. No licensed imagery has been obtained.

## 4. Failure classification (what the errors mean)

- **Transport reset (no HTTP response):** Geofabrik download and Overpass. The proxy accepted the tunnel (CONNECT 200 for Geofabrik) and the connection was then reset. The `[agent-proxy]` lines that would name the reason did not appear. The record therefore cannot say whether the cause is a sandbox egress policy or an origin outage. Both are plausible, and the record does not claim either.
- **Certificate verification failure (curl exit 60):** `ccc.gov.bd`, `cda.gov.bd`, `bbs.gov.bd`. The sandbox cannot build a trusted chain for these hosts, even with the proxy CA bundle. This was **not** worked around with `-k`. The fix is for the sandbox operator or the Owner to confirm the trust store and proxy CA.
- **Service unavailable (503) or server error (500):** `chittagong.gov.bd` and the Kumi Overpass mirror. These are origin-side and may recover.
- **Server-side error page (HTTP 629 from Nominatim):** the guessed "Chittagong Railway Bazar" query. Its response is an HTML error page, not JSON. It is kept as `evidence/query_crb_chattogram_FAILED_http629.html` and was not used. A different query succeeded.

## 5. Recommendations

1. Keep Nominatim as the point source for landmarks, with the one-request-per-second rule.
2. Obtain a Bangladesh Geofabrik extract when the download host is reachable, verify its MD5, and record the file date, not the homepage date.
3. Ask the Owner or the sandbox operator to confirm the TLS trust for `ccc.gov.bd` and `cda.gov.bd`, or to supply the official files directly.
4. Do not use the Commons ward SVG, Wikidata ward lists, or any Google-derived content as geometry.
5. Re-run every test in this file before the first import, and update the dates.
