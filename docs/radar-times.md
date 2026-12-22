# When did the radars look at the 11–12 km layer?

[Explore the beam heights and times](https://n722bd.danroy.uk/#view=analysis&section=rays) or [inspect the Miami reading after the second map](https://learjet60.danroy.uk/#view=analysis&section=rays&rayIndex=18).

**The two [MRMS mosaics](mrms.md) changed. None of the seven nearest-bearing rays checked between those product stamps overlapped 11–12 km under the nominal beam model.** This check covers [four Florida WSR‑88D stations](https://www.weather.gov/mfl/SLEPDec2016). It cannot time a change in the weather at N722BD.

On 1 November 2026 at 17:48:14.950 UTC the local geometric high was at 26.708450° N, 80.206466° W. We hold the nearest grid centre fixed at **26.705° N, 80.205° W**, 409 m away. There, 11 and 12 km MSL reflectivity rose from 16.5 and 14.5 dBZ at **17:46:37** to 27 and 20.5 dBZ at **17:48:37**. The [comparison at the aircraft coordinates](beam-check.md) samples different gates. For example, the 17:49:29.107 Miami ray read 26 dBZ at the grid column and 28.5 dBZ at the crest location.

## Nearest bearings in consecutive Level II volumes

Each entry is a ray time in UTC. For each height we keep the closest beam axis below and above it within each radar volume. One tilt can bracket both heights. **These are geometric candidates. Which inputs actually entered either mosaic is unknown.**

| Station | Range | Before 17:46:37 | After 17:48:37 |
| --- | ---: | --- | --- |
| KAMX Miami | 123 km | 17:44:01.800 · 17:44:14.733 · 17:44:27.657 | 17:49:16.173 · 17:49:29.107 · 17:49:42.033 |
| KMLB Melbourne | 162 km | 17:44:56.159 · 17:46:08.873 | 17:51:37.398 · 17:52:43.193 |
| KTBW Tampa Bay | 244 km | 17:44:52.439 · 17:45:36.089 · 17:45:55.948 | 17:50:49.503 · 17:51:35.032 · 17:51:53.593 |
| KBYX Key West | 278 km | 17:45:30.004 · 17:46:08.035 | 17:52:03.393 · 17:52:41.511 |

Seven other in-range primary reflectivity sweeps crossed the bearing between product stamps. Five had nominal upper edges at or below 9.01 km. Two had lower edges at or above 17.00 km. The Key West and Melbourne upper bracket sweeps finished at 17:46:21.372 and 17:46:19.610, only 15.628 and 17.390 seconds before the earlier stamp. The files give no receipt or quality-control times at the MRMS processor.

[NOAA training, pp. 14–15](https://training.weather.gov/wdtd/courses/rac/documentation/rac24-mrms.pdf#page=14) places the product timestamp at the start of processing accumulated data. [Smith et al., pp. 3–4](https://repository.library.noaa.gov/view/noaa/32168/noaa_32168_DS1.pdf#page=3) describe updates as tilts arrive, interpolation between tilts and weighting across sites. These explain how a mosaic can differ from an individual gate. We cannot reconstruct the operational weights, latency or accepted scans here. Each checked GRIB2 object carries one field with [reference time code 3](https://www.nco.ncep.noaa.gov/pmb/docs/grib2/grib2_doc/grib2_table1-2.shtml), [template 4.0](https://www.nco.ncep.noaa.gov/pmb/docs/grib2/grib2_doc/grib2_temp4-0.shtml), zero lead and no local section. No per-cell source or scan time appears in those files. The two-minute cadence alone cannot establish a centred time window.

## Reproduction and limits

Run `python scripts/radar_times.py` from the project root with [these dependencies](../scripts/requirements.txt), then `node --test tests/radarTimes.test.js tests/radarClock.test.js`. The [result](../public/data/radar-times.json) links eight original volumes and four national grids with SHA-256 hashes. Times are UTC seconds since midnight. Ray `start` and `end` bound the sweep. `t` is the nearest radial time.

* Use WGS84 bearing and range, nearest 250 m gate, observed tilt, [4/3 Earth radius and nominal 0.95° beamwidth](https://training.weather.gov/nwstc/NEXRAD/RADAR/Section1-2.html). `levelsKm` indicates bracketing. `angularOffsetDeg` includes bearing error at 11 and 12 km respectively. Even vertical overlap can miss the nominal 0.475° half-power radius. Beam gain falls gradually.
* Check dates, monotonic times and sweep boundaries. Use the primary half of split cuts and check omitted in-range halves between stamps fall below 11 km. Both KTBW volumes end after 16.7°, before the planned 19.5° tilt. MetPy reports unknown message 32. This extraction reads [Message 31, Table XVII and note 21](https://www.roc.noaa.gov/public-documents/icds/2620002AA.pdf#page=97).
* Keep below-threshold code 0 and range-folded code 1 separate from numeric reflectivity. A folded correlation coefficient (`rhoStatus`) can coexist with numeric reflectivity. Neither channel proves MRMS acceptance. Reflectivity cannot establish turbulence or loads on the aircraft.
