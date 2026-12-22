# Could N722BD climb to FL370?

**The requested altitude was within the Learjet 60’s published capability under normal conditions.** This aircraft had already climbed through FL370 on the same flight. Over Florida it gained height briefly, then descended with another **1,550 pressure feet** to go. The available record cannot show whether the crew could have sustained that climb in the weather they encountered.

All times are UTC on 1 November 2026. The [NTSB preliminary account](https://www.ntsb.gov/investigations/Pages/ERA27MA026.aspx) places the request for FL370 at about 17:48:00, followed by clearance and acknowledgement. It gives no precise time of a power change or climb selection. The crew had reported ice, altitude excursions and moderate turbulence. [Flight levels](https://www.law.cornell.edu/cfr/text/14/1.1) follow pressure. The geometric high of 37,325 ft was only 35,450 ft on the pressure scale. The [comparison with local atmospheric profiles](pressure.md) explains most of that difference.

## What the aircraft did earlier

The jet was already climbing over Texas and continued to FL410. These are pressure crossings interpolated between consecutive [adsb.lol fixes](../public/data/a9ab17.json). The times in the two outside columns are observations. The middle time is an estimate.

| Earlier fix · UTC and ft | Pressure level | Estimated crossing · UTC | Later fix · UTC and ft |
|---|---:|---:|---|
| 15:55:11.44 · 34,725 | 35,000 | 15:55:24.99 | 15:55:26.22 · 35,025 |
| 15:55:41.08 · 35,325 | 35,450 | 15:55:47.06 | 15:55:55.43 · 35,625 |
| 15:56:52.61 · 36,825 | 37,000 | 15:57:00.86 | 15:57:06.76 · 37,125 |

For each pair, take the fraction of the altitude step needed to reach the target and apply it to the elapsed time. Before rounding, the two flight levels are **95.88 s apart**, equivalent to **1,252 pressure ft/min** on average. Using just the brackets and assuming monotonic ascent gives 86.39–115.32 s. As a separate check, the [Flightradar24 granular file](https://www.flightradar24.com/blog/wp-content/uploads/2026/11/Flightradar24_N722BD_Granular_Data.csv) gives 95.95 s between the first reports at those exact levels during 15:55–15:58, or 95.93 s between the last reports. Both archives can receive the same broadcasts.

## What the short Florida interval shows

| Open fix · UTC | Pressure ft | Geometric ft | Reported geometric ft/min |
|---|---:|---:|---:|
| 17:47:50.21 | 34,975 | 36,925 | −512 |
| 17:47:56.25 | 35,000 | 36,950 | +1,280 |
| 17:48:00.90 | 35,075 | 37,025 | +1,344 |
| 17:48:13.34 | 35,400 | 37,300 | +960 |
| 17:48:14.95 | 35,450 | 37,325 | 0 |
| 17:48:16.99 | 35,450 | 37,300 | −704 |

Upward motion preceded the reported request on these clocks. From the first open fix after the request to the geometric high, 375 pressure feet in 14.05 s gives about 1,600 ft/min. Starting instead at 17:47:56.25 gives 450 ft in 18.70 s, about 1,440 ft/min. A 12.44 s gap occupies most of the shorter interval. The instantaneous rate columns can change before a stored altitude changes. See the [higher-rate check](climb.md) and [clock uncertainties](time-check.md).

These intervals show a positive average rate followed by a substantial slowdown. Neither average looks unusually low beside the earlier passage. A continuous ascent and a brief rise in turbulent air answer different questions. The latter cannot establish climb thrust, a stall, a performance shortfall or the instant of a control failure.

## How comparable was the air?

The [NOAA HRRR analyses](https://registry.opendata.aws/noaa-hrrr-pds/) put the temperatures close together at the same pressure altitude. The winds and airspeeds differed. Rounded model values below do not resolve gusts or ice on the aircraft.

| Location · pressure ft | Temperature | Above standard | Groundspeed | Tailwind along track | Horizontal airspeed |
|---|---:|---:|---:|---:|---:|
| Texas · 35,000 | −47.8 °C | 6.5 °C | 493 kt | 41 kt | 453 kt |
| Texas · 35,450 | −48.9 °C | 6.3 °C | 495 kt | 43 kt | 453 kt |
| Texas · 37,000 | −52.7 °C | 3.8 °C | 495 kt | 48 kt | 449 kt |
| Florida · 35,450 | −48.8 °C | 6.5 °C | 445 kt | 14 kt | 432 kt |

One comparison needs no assumed aircraft weight. For two hypothetical steady, level points at the same weight and Mach, [lift](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/lift-equation/) equals weight and [dynamic pressure](https://www.grc.nasa.gov/www/k-12/airplane/isentrop.html) is 0.7 × static pressure × Mach². The required lift coefficient would therefore rise by 238.42 / 216.63 − 1, or **about 10%**, from FL350 to FL370. This is the change in lift coefficient needed under fixed assumptions. The [buffet margin](https://www.faa.gov/documentLibrary/media/Advisory_Circular/AC_61-107B_CHG_1.pdf#page=46) depends on weight, loads and aircraft condition. Its value here is unknown.

## What the manuals support

The [FAA register](https://registry.faa.gov/aircraftinquiry/Search/NNumberResult?nNumberTxt=N722BD) identifies serial 271. The [EASA type sheet, p. 7](https://www.easa.europa.eu/en/downloads/7238/en#page=7) identifies the Model 60 and its two PW305A engines. [Page 15](https://www.easa.europa.eu/en/downloads/7238/en#page=15) lists manual FM-123 for the Model 60 and a different manual for the 60XR.

- [Australia’s Civil Aviation Safety Authority, Annex C, pp. C1–C2](https://www.casa.gov.au/sites/default/files/2021-08/caap-234-1-annex-c-sample-fuel-calculations-multi-engine-turbojet-aeroplane.pdf) quotes the Learjet 60 Pilot’s Manual §VIII, p. 8-23. At standard temperature, two engines and a planning weight rounded up to 22,000 lb, it gives 15.6 minutes and 597 lb of fuel from sea level to FL410. That whole climb includes low altitude performance. It cannot predict a rate at FL350. The en route gradient chart in [FM-123](https://device.report/m/51868694713e7817646498a719dd58b5e7ca4ed92ba433c54dd36b8f11aaa1d8) §V instead assumes one operating engine.
- The [historical FM-123, Change 37, pp. 1-12 and 4-79](https://device.report/m/51868694713e7817646498a719dd58b5e7ca4ed92ba433c54dd36b8f11aaa1d8#:~:text=For%20turbulence%20of%20the%20same%20intensity) gives a maximum pressure altitude of 51,000 ft. Its turbulence discussion explains the advantage of lower altitude for buffet margin under comparable conditions. Maximum altitude alone cannot establish suitability in a storm.
- [FM-123, p. 4-3](https://device.report/m/51868694713e7817646498a719dd58b5e7ca4ed92ba433c54dd36b8f11aaa1d8#:~:text=Ice%20accumulation%20on%20the%20stabilizer) describes changes in trim and elevator forces with stabilizer icing. Tests found that control-column oscillations could intensify as power increased. Page 3-25 separately describes buffet beyond the maximum operating Mach. These are different possible mechanisms. Neither identifies when a component separated. The report does not establish tail ice, a thrust increase or column oscillations. This 2009 copy does not establish the exact manual revision or configuration carried aboard N722BD.

### Weight uncertainty

We checked the [public copy of FAA type sheet A10CE Rev. 69](https://openairdocs.org/files/sha256/87/08/8708c9528b545749c9f7ca7d05c3c0d490bfb7f1a01e8d69e81e39e7575a8d2d#page=25) because the [FAA DRS link](https://drs.faa.gov/browse/excelExternalWindow/DRSDOCID196537233720260710142246.0001) was unavailable during review. Page 25 and notes 37 and 39 give 22,750 lb as standard maximum takeoff weight, with 23,100 and 23,500 lb options. These limits give conditional upper bounds for a compliant departure. We could not verify the installed option, dispatch fuel, payload, burn or centre of gravity.

The zero-fuel entries also disagree. The linked FAA copy prints 6,500 lb, an apparent discrepancy. The [generic EASA table, p. 13](https://www.easa.europa.eu/en/downloads/7238/en#page=13) gives 16,500 lb. [FM-123, p. 1-2](https://device.report/m/51868694713e7817646498a719dd58b5e7ca4ed92ba433c54dd36b8f11aaa1d8#:~:text=MAXIMUM%20ZERO%20FUEL%20WEIGHT) lists 17,000 lb for 60-049 onward. None establishes actual loading. No mass has been fitted from the climb.

## Reproduction

Run `python scripts/climb_performance.py` from the project root with the [analysis dependencies](../scripts/requirements.txt). Set `LJ_CACHE` to reuse downloaded NOAA ranges. The [script](../scripts/climb_performance.py) writes the [comparison data](../public/data/climb-performance.json) with UTC seconds since midnight. Both arrays of fixes preserve [adsb.lol](https://github.com/adsblol/globe_history_2026/releases/tag/v2026.11.01-planes-readsb-prod-0) values under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The weather calculations and pressure crossings are separate.

At each target, convert pressure altitude to static pressure with the [standard atmosphere layers](https://ntrs.nasa.gov/api/citations/20050207438/downloads/20050207438.pdf?attachment=true#page=39). Interpolate the [200, 225 and 250 hPa fields](https://www.nco.ncep.noaa.gov/pmb/products/hrrr/hrrr.t00z.wrfprsf00.grib2.shtml) by pressure, between adjacent hours and bilinearly on the [3 km Lambert grid](https://www.emc.ncep.noaa.gov/mmb/namgrids/hrrrspecs.html). Rotate [grid-relative winds](https://www.cpc.ncep.noaa.gov/products/tools/wgrib2/new_grid_winds.html) at each node before averaging. Subtract the horizontal wind vector from ground velocity. The [separate airspeed study](airspeed.md) also includes vertical motion and samples the air by geometric height, which gives slightly different results.
