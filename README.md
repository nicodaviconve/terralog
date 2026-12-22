# Terralog Atlas v0.1
Open environmental data infrastructure prototype. Static HTML/CSS/JS, CesiumJS 1.124, GBIF and Open-Meteo. No API keys configured. Internet access required.

## Run locally
Run `python -m http.server 8000` in this directory and open http://localhost:8000.

## Deploy
Upload the files to a GitHub repository and import it into Vercel as an Other/static project, no build command.

## Limitations
Live API calls and browser rendering have not been tested in this environment. Open-Meteo free API is intended for non-commercial use; verify terms before production. GBIF licenses vary by record; follow source links and citation requirements. No persistent storage, login, uploads, backend, scientific predictions or continuous time slider yet. Date selection queries weather for one day and biodiversity from January 1 to that date. Search boxes near the antimeridian are clipped. Natural Earth imagery is a low-resolution basemap. Planned catalog entries are not connected. API requests may fail or be rate-limited.

## v0.2
Satellite (Esri), OSM and Natural Earth basemaps; basemap opacity; place search; optional soil, air and marine point queries. External service availability, usage terms and commercial rights require verification before production. OSM public tiles are for light interactive use only; no bulk downloading. Environmental results are point/grid-cell model values, not raster overlays. Terrain, metric scale, scientific raster legends and overlays remain planned. No API keys included. Browser integration not tested in this environment.

## v0.3
Adds manifesto.html, sources.html, experimental direct OBIS queries, configurable GBIF bounding-box radius and start date. GLEN is a reference only; no code or restricted aggregate copied. No browser/API live validation. GBIF bounding boxes are approximate and clipped at the antimeridian. Existing weather and air-quality endpoint behavior is unchanged.

## v0.4 Spatial selection
Point click, 700 ms hold/right click, Ctrl+click polygon, Enter to finish, Backspace undo, Escape clear. Toolbar supports touch. Radius mode uses center and edge (1 m–500 km), approximated with 64 vertices. Polygon export is GeoJSON. Area/perimeter are spherical estimates; crossing edges, polar and antimeridian polygons are not supported. GBIF/OBIS polygon queries return up to 100 observations per source. Area weather/raster statistics and GLEN remain unimplemented. Browser and external API acceptance testing required.

## v0.5 experimental raster overlays
Three candidate NASA GIBS WMS layers: MODIS land surface temperature, NDVI and sea surface temperature. Independent date, opacity and toggles. Base map switching preserves overlays. Provider legends are requested where supported; no invented color scale. Live layer identifiers, dates, CORS, legends and licensing have not been verified. No numeric area statistics are calculated from rendered imagery. GEBCO, WorldCover and CAMS raster integrations remain planned. Browser regression tests required.

### 0.6.1-dev — raster date diagnostics (2026-12-22)
- NASA GIBS WMS capabilities are queried once per page when a raster or image test is opened. The exact layer ID is matched and its date intervals are parsed; gaps are respected.
- By default a layer uses the latest published day on or before the selected date. Disable the checkbox for exact-date requests. The effective date and metadata source are displayed. If NASA capabilities cannot be read, a labeled 2026-12-22 snapshot is used, not an assumed current date.
- Each raster has a direct GetMap image test independent of the Cesium globe, plus a layer-specific NASA Worldview link. A received image is not proof of data coverage or successful globe rendering.
- Emissions/Population remain planned datasets, not switchable overlays. No changes to point observations or GeoJSON.
- Run date tests: `node --test tests/raster-dates.test.cjs`.

Verified direct GetMap sample images (2026-12-22): Terra LST, Australia, 2026-11-25; Terra NDVI, Australia, 2026-12-01; Aqua SST, Mediterranean, 2026-12-21. The LST request for 2026-12-02 returned a visually blank image in Australia and Europe despite the date being listed. Each layer has a tested-date button that changes the shared date, enables the selected overlay and requests its sample. The tested date does not guarantee local coverage or future provider availability.

### 0.6.1 — production release (2026-12-22)
Promote the approved 0.6.1-dev preview; only the displayed release label and this note have changed. Raster implementation is unchanged.

### 0.7-dev — atmosphere and human activity (2026-12-22)
- Adds daily Sentinel-5P / TROPOMI tropospheric NO₂ column imagery (molecules/cm², not ground-level concentration). An exact layer-specific WMS time catalog is used alongside the existing three raster overlays; the fallback snapshot is based on the provider capabilities read on 2026-12-22. Tested direct GetMap image: Europe, 2026-12-15.
- Adds GPWv4 UN-adjusted population density (CIESIN / NASA SEDAC, imagery via NASA GIBS), persons/km² at 30 arc-second resolution. Five fixed reference layers: 2000, 2005, 2010, 2015, 2020, default 2020. Population year is independent from satellite and point observation dates; no TIME parameter is sent. No current population estimates are implied. Direct GetMap image for Europe (2020) visually verified.
- Both new overlays have opacity, official NASA legends and layer-specific Worldview links; GPW has an independent image test. Existing map and spatial-analysis logic unchanged. WorldPop newer series, EDGAR CO₂, land cover, fires and night lights remain planned.
- Visual images are not numerical values or complete coverage. Globe collaudo is separate from direct imagery tests. Run `node --test tests/*.test.cjs`.

### 0.7-dev — research mission and scientific integrity (2026-12-22)
- The [Manifesto](manifesto.html) now documents the six-phase scientific roadmap and proposed dataset/analysis acceptance protocol, including provenance, uncertainty, license, numerical validation, reproducibility and AI limits.
- FAIR, OGC STAC, OGC API Features, GeoJSON and NetCDF/CF are design references, not claims of compliance. Atlas is in development; Analytics, Correlation, Simulation, Research and Infrastructure remain planned.
- Documentation and scoped editorial styling only. No layer behavior or production release changes.

### 0.8-dev — numerical Analytics (2026-12-22)
- New Analytics page: enter a rectangle or open the exact selected polygon/radius from Atlas. Historical dates (1940 onward, up to 31 days; at least 7 days before current date). Choose ERA5 and/or GBIF. No data loaded until Run analysis.
- Climate: 0.25-degree regular grid centres inside polygon, ordered by latitude then longitude and deterministically downsampled to 25 by evenly spaced ranks. Request explicit ERA5 via Open-Meteo with nearest grid cell, no elevation downscaling, UTC, Celsius and mm. Match returned coordinates to requested centres; reject duplicates, invalid units, timestamps and malformed payloads. Small areas with zero centres get no climate values; no neighbouring point substituted. Spatial average is unweighted over samples, not a zonal mean; coverage counts are valid cell-days, not geographic coverage. Period mean temperature and mean accumulated precipitation depths require all requested values for each metric; incomplete daily values are shown with coverage counts. No rainfall volume or satellite colour-derived values.
- Biodiversity: GBIF count search with counter-clockwise WKT and eventDate, limit 0, hasCoordinate true; record counts are not abundance or species counts. No assumption of index completeness.
- JSON report includes exact geometry, approximate spherical area, provider URLs, source details, UTC retrieval timestamps, raw returned data, method, daily summaries and explicit availability; CSV contains daily climate summaries and sample counts (missing values blank). Provider vintages can be revised, uncertainty not available via these APIs. All numerical outputs experimental, no independent scientific certification.
- Open-Meteo non-commercial API terms apply (https://open-meteo.com/en/terms); no paid integration enabled. Source data attribution links are in UI/report.
- Direct live test on 2026-12-22: ERA5 date range 2024-06-01–03 for two northern Italy points returned temperature and precipitation; ERA5-Land returned null precipitation, so excluded. GBIF exact rectangle 11.8–11.9 E and 45.4–45.5 N, 2024 calendar year, returned count 1411 at retrieval (live index can change). These are endpoint tests, not independent validation. Run node --test tests/*.test.cjs.

## 0.9-dev — WorldPop, NDVI and printable research report
- WorldPop API v3 POST /trend: annual polygon population estimates, provider-area density, 2015–2025, including missing-year handling and endpoint change. Anonymous limits and coverage apply. Model estimates, not census counts.
- MODIS ORNL DAAC MOD13Q1 numeric subset: up to five deterministic interior points, one historical 16-day composite, reliability 0 only, raw integer NDVI scaled by 0.0001, duplicate pixels counted once. Sample statistics, not an area-weighted zonal mean. No interpolation or raster image color extraction.
- JSON v2 includes exact geometry, original requests, raw provider responses, methods and timestamps; climate CSV remains available. Print / Save PDF opens the browser print dialog; print layout includes source links, data tables, metadata and limitations. No server PDF generation.
- New sources opt-in. Actual independent WorldPop API response and MODIS sample checked on 2026-12-22; full integrated browser collaudo pending. Preview only, no production promotion.
