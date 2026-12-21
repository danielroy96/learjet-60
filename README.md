# N722BD • Greenacres, Florida

Independent web reconstruction of the 1 November 2026 Learjet 60 accident. The [NTSB investigation ERA27MA026](https://www.ntsb.gov/investigations/Pages/ERA27MA026.aspx) remains preliminary. This project has no affiliation with the NTSB. Not for flight planning.

## Local development

Node 22.12+ and npm. Run `npm ci`, `npm run dev`. Build with `npm run build`, then serve `dist/` as a static directory. No secrets, remote tiles or server database required.

## Data and reuse

- [adsb.lol](https://www.adsb.lol/docs/open-data/historical), [1 November archive](https://github.com/adsblol/globe_history_2026/releases/tag/v2026.11.01-planes-readsb-prod-0), aircraft A9AB17. The trace and derived flight database are available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The original readsb record is included in `public/data/a9ab17.json`.
- [Flightradar24](https://www.flightradar24.com/blog/flight-tracking-news/major-incident/learjet-60-crashes-near-west-palm-beach-on-nov-1-2026/). Only aggregate comparisons are distributed here.
- Weather derived from NOAA/NWS Miami KAMX Level II via Unidata, GOES-19 GLM and ABI, and NOAA HRRR. Geography from USGS / USDA NAIP, The National Map and Natural Earth. The maps are for geographic reference. Aerial imagery is not contemporaneous.
- [Aircraft photograph](https://commons.wikimedia.org/wiki/File:N722BD_Sint_Maarten_(1).jpg) © Mike Illien, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), Wikimedia 960 px thumbnail, unchanged.
- NTSB preliminary report dated Dec 16, 2026, maps 1–4 and narrative. Recovery markers digitized from Fig. 4 and approximate. No probable cause assigned.

The optional Python 3.12 scripts use `scripts/requirements.txt`. To reacquire and process the public inputs in an isolated environment run `python scripts/fetch.py`, then `python scripts/maps.py`, `python scripts/weather.py`, and `python scripts/compare.py`. These are not required for a web build. Remote archives can change.
