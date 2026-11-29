# Terralog Atlas v0.1
Open environmental data infrastructure prototype. Static HTML/CSS/JS, CesiumJS 1.124, GBIF and Open-Meteo. No API keys configured. Internet access required.

## Run locally
Run `python -m http.server 8000` in this directory and open http://localhost:8000.

## Deploy
Upload the files to a GitHub repository and import it into Vercel as an Other/static project, no build command.

## Limitations
Live API calls and browser rendering have not been tested in this environment. Open-Meteo free API is intended for non-commercial use; verify terms before production. GBIF licenses vary by record; follow source links and citation requirements. No persistent storage, login, uploads, backend, scientific predictions or continuous time slider yet. Date selection queries weather for one day and biodiversity from January 1 to that date. Search boxes near the antimeridian are clipped. Natural Earth imagery is a low-resolution basemap. Planned catalog entries are not connected. API requests may fail or be rate-limited.
