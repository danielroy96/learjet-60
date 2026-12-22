# What most likely happened to N722BD?

Greenacres, Florida · 1 November 2026 · Evidence reviewed 22 December 2026

**We lean toward the descent starting before the recovered pieces of the left elevator broke away. Confidence is low.** A [sustained-glide test](glide.md) also fits both recovery locations with an early release. The jet appears to have lost control near the top of a short climb in convective weather. It accelerated downwards, turned sharply right and may have become harder to pull out of the dive as it shed parts. An earlier control problem remains possible. The trigger is unknown and the [NTSB investigation](https://www.ntsb.gov/investigations/Pages/ERA27MA026.aspx) remains open.

## The sequence that matters

The [preliminary report, pp. 1–4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf) documents precipitation advisories, reports of ice and moderate turbulence, and clearance to climb from FL350 to FL370. The crew subsequently reported a rapid descent, overspeed and a 60° bank. Video showed a steep nose-down descent.

Three positions in the [adsb.lol archive](../public/data/a9ab17.json) show how the descent developed. All times below use the archive’s UTC clock.

| Time | GNSS height | Pressure altitude | Ground track | Groundspeed |
|---|---:|---:|---:|---:|
| 17:48:14.95 | 37,325 ft | 35,450 ft | 99.3° | 444.9 kt |
| 17:48:25.85 | 36,700 ft | 34,900 ft | 99.6° | 462.5 kt |
| 17:48:36.00 | 34,400 ft | 32,775 ft | 99.9° | 478.1 kt |

[This aircraft crossed FL370 over Texas](climb-performance.md) earlier on the same flight. Over Florida, its local maximum of 35,450 pressure feet fell 1,550 ft short of FL370. Neither the 37,325 ft geometric reading nor the short climb rate can establish how much control margin remained. The [interactive comparison](https://learjet60.danroy.uk/#view=analysis&section=capability) keeps the two altitude channels separate.

The [climb timing study](climb.md) suggests the jet was climbing more slowly before reaching its local high. The final two consecutive two-second mean rates through 17:48:14.95 were 1,200 and 496 ft/min on the aligned Flightradar24 clock. A slowing climb by itself cannot identify when the crew lost control.

**The aircraft lost 2,925 ft of geometric height in 21.05 seconds.** All 18 ground tracks stayed between 99.2° and 99.9°. Average downward speed rose from 17.5 m/s in the first interval to 69.1 m/s in the second. A fully developed spiral is unlikely to explain that initial drop. A jet can roll before its ground track changes appreciably.

The [motion comparison](load-check.md) adds a timing constraint. During a 12.44-second gap in the public replay, two fits to Flightradar24 data put the average force perpendicular to the air path close to 1 g. In the following 21-second descent, seven fits give about 0.48–0.52 g with very little rightward component. Rightward acceleration strengthens later. The estimates can conceal brief excursions and cannot identify which control moved or when the first damage occurred.

The NTSB places the final 325 ft observation 9.25 seconds later than the archive. We leave that discrepancy unresolved.

## Could elevator loss have started the dive?

Yes, in principle. The [Learjet 60 training manual, chapter 15](https://www.scribd.com/document/416080191/Pilot-Training-Manual-FlightSafety-pdf) shows cables and linkages connecting the control columns to the elevators. The autopilot pitch servo can also move them. A separate actuator changes the angle of the horizontal stabilizer for trim. If damage reduced [downward force at the tail](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/trimmed-aircraft/), the nose would tend to drop. The effect depends on trim, how the tail was loaded and whether the remaining controls could move.

The [recovery map, figure 4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=6) identifies a middle section of the left elevator and two outboard pieces. At the 17:48:14.95 crest, the jet was about 11.4 km above ground. Those sites lay about 7.3 and 12.6 km away horizontally.

We [simulated releases](fragment-method.md) from the moving jet, varying drag for each group. These are the closest horizontal misses in the base wind field without sustained lift.

| Assumed release, UTC | Middle section | Outboard pieces |
|---|---:|---:|
| 17:48:14.95 · geometric crest | 5,266 m | 10,777 m |
| 17:48:16.99 · end of pressure-altitude peak | 4,864 m | 10,392 m |
| 17:48:39 · descent underway | 2,094 m | 6,656 m |
| 17:49:08 · during turn | 127 m | 409 m |

In the [synchronised replay](https://learjet60.danroy.uk/#view=flight&compare=1), switch cases at the Mayday report. In both early cases the groups have been free for 14.05 s. In the later case the model keeps them on the tail for another 40.5 s. These are differences between the selected times on the replay clock. The call contains no observation of the elevator.

The [interactive map](https://learjet60.danroy.uk/#view=analysis&section=elevator) compares three alternatives for either group. It uses a finer integration step for the displayed trajectories than the initial search above. That changes rounded crest misses by about a metre. The later shared fit at 17:49:09.50 misses by approximately 142 and 138 m. We selected this time to minimise the larger of those two errors. The crest was selected independently from the altitude record.

The [all-eight comparison](group-releases.md) can fit the two elevator groups both together in the base winds and separately in the alternate forecast, while limiting the model to three times and requiring a miss of at most 500 m at each marker. Both schedules put the elevator releases well into the descent. They reuse the same wind and drag assumptions as the individual calculations.

**How robust is this comparison?** Across 17 wind and force assumptions, even the best crest releases missed by 3.8 and 9.2 km. We [tested larger changes](../public/data/elevator.json) separately, using 500 m as an illustrative tolerance.

- Adding a constant wind towards 130° throughout the fall first brought the middle section within tolerance at 11 m/s and the outboard pieces at 18 m/s.
- With the original wind, a persistent side force scaled to 0.55 times drag before projection brought the middle section within tolerance. None of the tested factors up to 1.25 did so for the outboard pieces.

What if both groups experienced the same change? The table shows the adjustments that minimised the larger of the two misses. All four point towards 130°. Each pair gives the middle section’s miss first.

| Assumed release | Wind adjustment · misses | Side force factor · misses |
|---|---:|---:|
| 17:48:14.95 | 16 m/s · 780 / 777 m | 1.25 · 601 / 1,426 m |
| 17:48:16.99 | 17 m/s · 699 / 613 m | 1.25 · 266 / 991 m |

**Is there evidence of the sustained wind change?** In the [West Palm Beach radar comparison](wind-check.md), 128 of 135 selected height and scan combinations deviated from the model in the opposite direction. Some levels did favour it, including all five scans at 35,000 ft. Repeating the calculation with height-dependent average wind corrections changed the best shared release by one second and worsened the crest misses to 5.74 and 11.25 km. Local gusts could still differ from a whole radar ring.

**Can the flight path date the separation?** A [local check of recorded motion](motion-change.md) compares smooth and abrupt changes around each later fit. No time consistently predicts omitted reports more closely across all four channels and three time spans. At the shared time the nearest reports are 0.54 s apart. A small or brief change can be hidden, and a real change could have other causes. The recovery model and this check use the same flight track.

**Could the tip weights or a later split overturn that result?** An outboard piece carrying a [balance weight](control-surfaces.md) could retain more forward speed. Increasing the upper limit on mass per drag area from 300 to 10,000 kg/m² still leaves the outboard prediction 5.2 km away for release at the crest. A [two-stage split](fragment-method.md#what-if-one-section-split-later) of a freely falling parent section gives a similar result. The later pair fit needs two very different responses to drag. With both limited to 100 kg/m², no shared release fits both markers within 500 m. Individual fragment masses, area and motion remain unknown.

**Could changing drag rescue early separation?** A [check that permits arbitrary changes in drag](changing-drag.md) still excludes a landing within 2 km of the outboard marker for releases from 17:48:00 through 17:48:16.99. That holds in the hourly weather model and the [earlier forecast](forecast.md), assuming a fragment moves only under gravity and drag, inherits the jet’s motion, stays inside the weather volume and lands by 19 UTC. In the 1–300 kg/m² range, allowing one independent change in effective drag area widens the sampled common release interval within 500 m from 17:49:07.75–11.25 to 17:49:07.50–18.50. The checks favour a later detachment under these assumptions. They cannot place an earlier fracture or rule out lift.

**What if the breakup changed their initial velocities?** Allowing each group a [change of up to 30 m/s](separation-speed.md) in any sampled direction moves the earliest common release within 500 m from 17:49:07.75 to 17:49:07.00 in the original drag range. Much higher mass per drag area combined with large velocity changes admits an early fit. No release velocity or fragment mass has been established.

**An early release can fit if the pieces glide.** A [separate model](glide.md) keeps the same wind field and adds sustained lift in a fixed vertical plane. The two groups can land about 139 and 117 m from their markers after release at the crest. In this fit they start gliding 15 s later, maintain L/D of 1.15 toward 130° true and glide for about 19 and 4 minutes. Shifting that direction by 5° moves both predicted landings roughly a kilometre from their targets. An early fit can also be found with the radar wind adjustment after refitting the glide and drag parameters.

**The glide does not have to last to impact.** [Refitting at shorter durations](glide-duration.md) lets each group have its own direction and aerodynamic properties. In the hourly winds with a 15 s delay, 165 s is the first tested allowance that brings both high-point releases within 500 m. At 150 s the closest outboard landing is still 1,186 m away. With the same options during the dive, both fit with drag alone. Substituting the 17 UTC forecast changes the first passing allowances to 180 and 60 s respectively. No measurements establish the lift the pieces could sustain.

**The orientation outside the glide also matters.** In a [coupled lift and drag test](plate-glide.md), we applied published experimental relationships to ideal plates. With tumbling outside the glide and the original β limit, none of the three plate models placed both early groups within 500 m using up to 165 seconds of lift. Low drag at angles under 1° allows a fit in 120 seconds if we remove that β limit. Assuming alignment before and after the glide instead also allows an early fit within the original limit. Unknown mass, balance, shape and aerodynamic stability prevent ranking these assumptions from the map.

Later separation fits with fewer assumptions about sustained flight. Actual pieces could have glided or tumbled. One alternative is that a larger section detached first and broke up later. A damaged hinge, crack or jam could have affected control long before detachment. As [NTSB member Tom Chapman explained in November](https://apnews.com/article/13ef25e011bcf5762005838726ee05bf), finding the pieces alone cannot establish which came first.

## What do the weather and speeds tell us?

**Was the air already disturbing the flight?** The [Flightradar24 granular data](https://www.flightradar24.com/blog/flight-tracking-news/major-incident/learjet-60-crashes-near-west-palm-beach-florida/) show widening vertical-rate swings before the climb.

| UTC interval, ending just before the second time | Rate observations | Range in ft/min |
|---|---:|---:|
| 17:44:09–17:46:09 | 241 | −320 to +448 |
| 17:46:09–17:47:09 | 120 | −640 to +768 |
| 17:47:09–17:48:00 | 105 | −1,088 to +1,280 |

All 462 pressure altitude entries span 34,925–35,075 ft. They do not reproduce the reported 600–700 ft excursions. Rates in ft/min measure a different quantity and can reflect manoeuvres. [Radar reflectivity](https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap7_section_1.html) locates precipitation but cannot measure the gust at the jet.

**Can weather data identify a gust?** In a [check of individual Doppler measurements and native-level energy fields](turbulence-guidance.md), the Miami beams covering the high point were 240 s early and 74 s late. Velocity and spectrum width were range-folded at Melbourne. At the two crew reports of moderate turbulence, the nearest model columns show their lowest encoded turbulence energy in all eight fields. A local gust remains plausible and unmeasured.

**Was the strongest radar return at the aircraft?** In the [closest NOAA mosaic](mrms.md), the strongest signal in the climb-high column was 49.5 dBZ at 3.5–4.5 km MSL. The jet was near 11.4 km. The levels bracketing that height gave 27 and 20.5 dBZ. The 18 dBZ echo top rose from 10.786 to 12.714 km at that grid point across two product updates. The scans cannot time a crossing or measure the vertical gust at the jet.

**Did another aircraft measure turbulence there?** [A search of other flights and NOAA aircraft observations](nearby-flights.md) found no comparable-height automated weather report in that archive within 60 NM and 15 minutes either side of the climb high point. The closest turbulence report in a half-hour search either side was over 37 NM away and 23 minutes earlier. It cannot establish conditions at N722BD.

**Could lightning have played a part?** [GOES-19 detected a flash](lightning.md) with a centre about 4.7 km from the moving aircraft, 2.82 seconds before its local geometric high. A satellite sees light spread through a cloud. It cannot place a lightning channel on the jet. Proximity supports the accounts of active storms. We have no independent evidence of a strike or associated damage.

**Does the reported overspeed make sense?** We subtracted the [modelled wind](../public/data/air.json) from three-dimensional ground velocity, using the change in GNSS height over five seconds for vertical speed. For airspeed V in m/s, temperature T in kelvins and density ρ in kg/m³, [Mach number](https://www.grc.nasa.gov/WWW/BGH/isentrop.html) ≈ V / √(1.4 × 287.05 × T) and [dynamic pressure](https://www.nasa.gov/aeronautics/aeronautics-stem/bga/dynamic-pressure/) = ½ρV² in pascals.

| UTC | Estimated Mach | Estimated dynamic pressure |
|---|---:|---:|
| 17:48:17 | 0.74 | 9 kPa |
| 17:48:39 | 0.88 | 15 kPa |
| 17:49:22 | 0.89 | 39 kPa |

At the first two pressure altitudes, the [Learjet 60 certificate, p. 10](https://www.easa.europa.eu/en/downloads/7238/en#page=10) shows a nominal Mach limit of 0.81. The estimated increase supports overspeed developing during the descent. At 17:48:39, changing the vertical-rate window to 3, 5, 8, 10 or 15 seconds gives Mach 0.864–0.876. An additional following wind of about 20 m/s along the flight path would bring the five-second estimate close to 0.81. The [3 km weather model](https://rapidrefresh.noaa.gov/hrrr/) cannot resolve individual gusts. Actual airspeed, structural loads and the instant of any [limit exceedance](https://www.law.cornell.edu/cfr/text/14/25.1505) remain unknown.

The [operating-speed comparison](airspeed.md) gives roughly 8.9 kPa at the early release and 28.4 kPa at the later shared release, around 3.2 times as much. At fixed area and aerodynamic coefficient, quadrupling dynamic pressure quadruples force. Actual elevator deflection and local airflow are unknown. These calculations cannot distinguish overload from [flutter](https://www.faa.gov/documentLibrary/media/Advisory_Circular/AC_25.629-1C.pdf#page=16) or pre-existing damage.

**Was the large difference between altitude readings a warning?** The [model and balloon comparison](pressure.md) accounts for most of the apparent 1,875 ft gap at the climb peak. At the final fix those same sources suggest pressure altitudes near 250–305 ft, thousands of feet below the retained reading. An atmospheric difference is a plausible explanation at the crest. It is inadequate for the final plateau. These fields can share data and do not diagnose a cockpit instrument fault.

**Did the jet level off?** While pressure altitude repeated 8,750 ft, geometric height fell from 9,475 to 325 ft. That argues against a level-off. An attempted recovery remains possible.

## What could distinguish the triggers?

- **A gust, stall or change in pitch control.** Each could contribute to rapid height loss. The [FAA’s high-altitude guidance](https://www.faa.gov/documentLibrary/media/advisory_circular/ac_61-107b.pdf#page=44) explains why buffet margins depend on weight and manoeuvring loads. The trace lacks angle of attack, control inputs and autopilot mode. A climb clearance alone cannot identify a stall or automatic flight-control response.
- **Ice on the airframe or instruments.** The crew described light clear ice at −46 to −47 °C. If representative of the surrounding air, those temperatures are colder than the usual [liquid-droplet icing limit near −40 °C](https://www.faa.gov/sites/faa.gov/files/FAA-H-8083-28A_FAA_Web.pdf#page=254). [Ice crystals can affect heated probes](https://ntrs.nasa.gov/citations/20240007205) by a different process. [GOES-19 and the HRRR analyses](cloud-data.md) support icy cloud tops and a very cold, probably frozen environment at altitude. They cannot establish what struck the jet, how much ice accumulated or whether any probe failed. The pressure-altitude plateau began well into the dive.
- **An aerodynamic change before detachment.** [Historical Learjet 60 FM-123, p. 4-3](https://device.report/m/51868694713e7817646498a719dd58b5e7ca4ed92ba433c54dd36b8f11aaa1d8#:~:text=Ice%20accumulation%20on%20the%20stabilizer) describes how stabilizer ice can affect trim and elevator forces. The reports do not establish where ice was present, how much formed or whether the jet experienced those effects. A control disturbance could precede separation.
- **An earlier mechanical failure.** Fracture surfaces, hinge and actuator examinations, maintenance records and synchronized video could establish whether damage preceded the upset. The [FAA registry](https://registry.faa.gov/aircraftinquiry/Search/NNumberResult?nNumberTxt=N722BD) identifies serial 271, outside the Model 60 serials listed in [spoiler directive 99-23-19](https://www.govinfo.gov/content/pkg/FR-1999-11-16/pdf/99-29470.pdf#page=2). The older [stabilizer anti-ice wiring directive](https://services.casa.gov.au/airworth/airwd/ADfiles/over/lj31/99-16-03.pdf#page=3) covers specified aircraft and arose from a Model 55 incident. Neither establishes a fault on this jet.

The aircraft had no installed flight data recorder. The preliminary report describes the damaged cockpit voice recorder as under evaluation. Even recoverable audio would need to be assessed alongside the wreckage, flight path and weather.
