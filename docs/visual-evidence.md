# N722BD · What the video and ground evidence can establish

Reviewed 21 December 2026. **Part of the left elevator separated before impact.** The public evidence does not time the first fracture or show whether the middle and outboard sections came away together.

## The final descent

The [NTSB preliminary report, pp. 4–5](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4) says the recordings show a fast, steep nose-down descent consistent with ADS-B. Video analysis was continuing. We could not verify a public camera recording with a calibrated clock and a visible, identifiable part detaching. [WPBF’s account of the released 911 calls](https://www.wpbf.com/article/florida-greenacres-learjet-plane-crash-911-calls/74362590) describes reports of sound, smoke and sparks after the crash. They cannot resolve the [9.25-second discrepancy](time-check.md) between the last published positions.

How steep was the path? Using [adsb.lol positions](../public/data/a9ab17.json) ending at 17:49:32.75 UTC, we compared geometric height lost with the straight horizontal distance between the endpoints of each interval.

| Interval ending at last fix | Height lost | Horizontal distance | Angle below horizontal |
|---|---:|---:|---:|
| 2 s | 591 m | 242 m | 67.7° |
| 2.5 s | 719 m | 298 m | 67.5° |
| 3 s | 851 m | 352 m | 67.5° |
| 5 s | 1,447 m | 586 m | 67.9° |

We interpolated the starting fixes linearly, used the [local map scale](fragment-method.md) and took the arctangent of height lost divided by horizontal distance. These are slopes across a curving path. The final navigation integrity category was zero. **The data support a steep descent but give no precise pitch or bank at impact.**

## Two directions at the site

An impression of the right wing and winglet beside the crater was consistent with **011° magnetic** at impact, according to the [NTSB, p. 4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4). The [British Geological Survey WMM2025 calculation](https://geomag.bgs.ac.uk/web_service/GMModels/wmm/2025/?latitude=26.632833&longitude=-80.113077&altitude=0&date=2026-11-01&format=json) for 1 November at 26.632833° N, 80.113077° W and approximately sea level gives declination −7.534°. [Adding this signed value](https://www.ncei.noaa.gov/products/magnetic-declination) gives an orientation about **3° east of true north**.

The last recorded ground track was **289.9° true**. The roughly 74° difference compares the direction of motion at an earlier instant with a heading inferred from a mark on the ground. It cannot establish a sudden turn or justify rotating the [model](orientation.md) through that angle.

## Which components left the aircraft in flight?

The [3 November NTSB briefing](https://www.youtube.com/watch?v=_7aLwIMptyc&t=270s) addressed pre-impact separation. [AAP](https://aap.com.au/factcheck/flight-data-debunks-baseless-florida-jet-crash-conspiracy/) locates that statement 4 minutes 30 seconds into the briefing. [Aviation International News](https://www.ainonline.com/aviation-news/business-aviation/2026-11-04/damaged-elevator-secured-learjet-crash-investigation) reports the investigator’s confirmation about the left elevator. The [December recovery map](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=6) places the three pieces at two locations. Neither a playback offset nor a recovery location supplies a release time.

The [NTSB’s November updates](https://www.ntsb.gov/investigations/Pages/era27ma026.aspx), also recorded by the [Boca Post](https://bocapost.com/palm-beach-county-news/ntsb-clears-areas-around-military-trail-learjet-crash-site-as-crater-excavation-continues/), describe an engine fragment recovered during excavation and debris on nearby roofs. By 8 November investigators had identified material from both engines and wings, the cockpit, both stabilisers, the left elevator, ailerons and several flap tracks. That inventory gives no part-by-part coordinates or failure order. The [fragment trials](fragment-method.md) therefore use only the numbered recovery groups.
