# Did the descent steepen before the turn?

N722BD · 1 November 2026 · UTC on the [adsb.lol archive clock](time-check.md)

**Yes. For about 21 seconds, the jet accelerated downwards with little change in ground track.** A smooth fit to this interval gives a net force per unit mass perpendicular to the air path of about **0.5 g**, compared with about **1 g** before the short climb. A substantial rightward component appears later.

These numbers describe the curvature of the fitted path. They cannot tell us the load on the occupants, wings or elevator. An interval can have a small net change in velocity even if large, rapidly changing forces act in opposite directions.

## How much changed?

The [open trace](../public/data/a9ab17.json) shows 625 ft of geometric height lost over 10.90 seconds from 17:48:14.95, followed by 2,300 ft over 10.15 seconds. The two mean descent speeds differ by 51.6 m/s. Dividing by the 10.525 seconds between the interval midpoints gives about 4.9 m/s² downwards, roughly half of gravity. All 18 ground tracks lie between 99.2° and 99.9°.

The table uses every available fix within each stated window. The normal column gives the magnitude perpendicular to the estimated direction of travel through the air. Right is the horizontal component to the right of that direction. It already contributes to the normal magnitude. The range compares input choices. It gives no statistical confidence level.

| Window | Fixes | First and last track | Normal | Right | Normal across checks |
|---|---:|---|---:|---:|---:|
| 17:47:30–17:48:00 | 9 | 81.2° → 97.6° | 1.01 g | 0.23 g | 1.01–1.03 g |
| 17:48:14.95–17:48:36 | 18 | 99.3° → 99.9° | 0.48 g | 0.01 g | 0.48–0.52 g |
| 17:48:38–17:48:48 | 15 | 101.1° → 115.0° | 1.23 g | 0.65 g | 1.19–1.25 g |
| 17:48:48–17:49:03 | 31 | 115.9° → 154.4° | 1.27 g | 1.21 g | 1.27–1.32 g |
| 17:49:03–17:49:18 | 30 | 154.4° → 193.1° | 0.93 g | 0.93 g | 0.91–0.94 g |

These windows summarise different stages. Their boundaries do not date a manoeuvre. The last window omits rate-based checks because those fields reach −32,640 ft/min. The study stops before the late [pressure-altitude and integrity issues](receiver-check.md).

## What about the short climb?

Between 17:48:00.90 and 17:48:13.34 the open archive has only two endpoints. The [Flightradar24 granular file](https://www.flightradar24.com/blog/wp-content/uploads/2026/11/Flightradar24_N722BD_Granular_Data.csv) covers this 12.44-second gap. We added the [median receiver offset of 0.099 s](receiver-check.md) to its timestamps for a separate comparison. These observations do not change the replay.

**The broad fit during the climb is close to 1 g.** Using 24 horizontal velocity and 24 vertical rate reports gives 0.98 g normal and 0.03 g right. Replacing the rate fit with a quadratic through 26 pressure altitudes gives 0.99 g normal. Applying no time correction, or changing the offset by ±0.5 s and reselecting the reports, keeps both fits between 0.97 and 1.02 g. Integrating the rates by trapezoids gives a climb of about 285 ft. The two archive geometric heights differ by 275 ft. Pressure altitude rises about 324 ft. We interpolated the rate and pressure series at the two boundaries.

The [interactive climb comparison](climb.md) adds a sliding, centrally weighted fit and a separate check restricted to reports through the geometric high. The time windows below give equal weight to all observations inside them.

**The transition time is less clear.** We repeated both fits across 6, 8, 10 and 12 seconds centred on each time below. These windows include observations after their centre and extend beyond the gap.

| Centre | Normal from reported rate | Normal from pressure height |
|---|---:|---:|
| 17:48:13 | 0.83–0.86 g | 0.89–1.11 g |
| 17:48:15 | 0.78–0.80 g | 0.62–0.84 g |
| 17:48:19 | 0.65–0.68 g | 0.57–0.63 g |

In the fits centred on 17:48:15, the fitted vertical speed passes through zero around 17:48:14.3–15.0 using reported rates and 17:48:16.5–17.0 using pressure height. This estimates the crest in each channel. Downward acceleration can begin while the aircraft is still climbing. Pressure changes, 25 ft altitude increments, source filtering and [asynchronous delays](https://www.faa.gov/documentlibrary/media/advisory_circular/ac_20-165b.pdf#page=95) can shift these estimates. We cannot isolate sensor latency from these differences or date a loss of control from either crossing.

## What this says about the elevator

The initial motion fits a loss of upward support better than an explanation in which a strong, sustained horizontal turn was already underway. An aircraft can roll before much turning is visible, particularly if the net force perpendicular to the path is small. The data cannot establish attitude, a stall, a particular control input or whether damage had already occurred.

The [NTSB preliminary report, pp. 4–7](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4) places the overspeed report at 17:48:39 and a 60° bank report at 17:49:03. The aircraft had no installed flight data recorder. **The trajectory alone cannot distinguish early elevator damage from parts coming off during the accelerating descent.** That comparison also depends on [where the fragments landed and how they fell](hypotheses.md).

## Calculation

1. For each window, use east, north and up coordinates in a local approximation with constant gravity. Fit the reported [groundspeed and true track](https://github.com/wiedehopf/readsb/blob/dev/README-json.md#trace-jsons) as two horizontal velocity components linear in time. Fit geometric height as a quadratic. Use the original sample times with equal weight per observation. With time τ relative to the window midpoint, the vertical equation is h = h₀ + vτ + ½aτ².
2. Combine the midpoint velocity estimates into V and the fitted derivatives into A. Following [the definition of specific force, appendix B](https://ntrs.nasa.gov/api/citations/19870020663/downloads/19870020663.pdf#page=90), form F = A / 9.80665 + (0, 0, 1) in standard g. This removes the downward contribution of gravity. Constant level velocity gives 1 g upwards and ideal ballistic motion gives zero. Local changes in gravity, Earth rotation and curvature are neglected.
3. Subtract [model wind](../public/data/air.json) from V only to define [motion relative to the air](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/relative-velocity/). Call the unit vector along it T. Find the horizontal rightward unit vector R by normalising (T north, −T east, 0). The direction U = R × T points upwards perpendicular to T. Project F on R and U, then combine these two components by the Pythagorean theorem. This [force decomposition](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/forces-in-a-climb/) needs no assumed bank or pitch. Thrust, drag and other contributions cannot be separated here.
4. Compare the baseline with a quadratic fit to horizontal coordinates, then separately repeat with pressure altitude, geometric vertical rate or reported barometric rate. For a rate, fit a line. Also use the [Flightradar24 granular file](https://www.flightradar24.com/blog/flight-tracking-news/major-incident/learjet-60-crashes-near-west-palm-beach-florida/) with its horizontal velocity and either pressure altitude or vertical rate, retaining each message time plus the [0.099 s receiver offset](receiver-check.md). The receivers can capture the same transmissions. Pressure altitude need not follow true height. [FAA AC 20-165B, §3.9](https://www.faa.gov/documentlibrary/media/advisory_circular/ac_20-165b.pdf#page=36) describes several possible vertical-rate sources and filtering.

For the 21.05-second interval, the fit gives A ≈ (0.79, −0.23, −5.13) m/s². The resulting F has magnitude 0.484 g and is nearly perpendicular to the air path. Using horizontal coordinates in place of reported velocities also gives 0.484 g. Using just the two endpoint ground velocities and geometric rates, dividing their difference by elapsed time and projecting relative to the mean endpoint velocity minus wind gives 0.543 g.

## How sensitive is the initial result?

| Change | Result |
|---|---|
| Vary window length about the same centre using 12, 16, 18, 20, 21.05 and 24 s | 0.455–0.562 g |
| Shift the entire 21.05 s window from two seconds earlier to two seconds later in one-second steps | 0.431–0.576 g |
| Split at 17:48:25.85 | First part 0.64 g, second 0.26 g. The second spans 0.12–0.38 g across channels, too wide to establish a minimum. |
| Omit each fix in turn | 0.452–0.494 g |
| Retain the 18 states but substitute matched Flightradar24 position times | 0.479 g. The raw receiver offsets span 0.067–0.155 s. |
| Compress or stretch the same samples uniformly by one second in total | 0.432 or 0.529 g. An illustrative stress test. A constant change of time origin leaves derivatives unchanged. |
| Use calm air, the [first TDJT profile at 35,000 ft](wind-check.md) with zero vertical wind, or adjust one model wind component by ±20 m/s | 0.482–0.484 g. The rightward term ranges from −0.001 to 0.013 g. |

The wind test rotates the reference directions while keeping the observed path fixed. It cannot test what a gust did to the aircraft. The geometric heights fall on 25 ft increments. If rounding alone displaced each by up to 12.5 ft, the largest possible change in the fitted vertical coefficient is 0.18 m/s², computed from the sum of the absolute regression weights. The height fit has a 14 m root mean square residual. Real curvature changes, asynchronous fields, sensor errors and processing can all contribute. The tests cannot bound those errors or reveal momentary peaks.

## Reproduction

From the repository root, use Python 3.12 with NumPy. Put the [granular CSV](https://www.flightradar24.com/blog/wp-content/uploads/2026/11/Flightradar24_N722BD_Granular_Data.csv) in `.cache/lj-gr` or set `LJ_CACHE` to its containing directory with that filename. Run `python scripts/load_check.py`. The [script](../scripts/load_check.py) checks synthetic level, ballistic and rightward motion before writing [load-check.json](../public/data/load-check.json). The five main windows are in `bins`. The separate `climb` summary includes both fits, offsets in seconds and the transition checks. Its fitted zero-crossing times use seconds since midnight UTC. No individual Flightradar24 observations are redistributed.
