# Flight path and timing of left elevator separation

**Independent engineering study** · N722BD, Learjet 60 · Greenacres, Florida · November 1, 2026

Evidence reviewed [December 27, 2026](evidence-review.md) · [NTSB investigation ERA27MA026](https://www.ntsb.gov/investigations/Pages/ERA27MA026.aspx)

[Accident study and references](https://learjet60.danroy.uk/#view=analysis&section=report) · [Calculation record](https://learjet60.danroy.uk/#view=analysis&section=methods) · [13-page PDF](../public/N722BD-study.pdf)

## Summary

The airplane entered a rapid descent during an attempted climb in convective weather. The increase in descent rate preceded a substantial right turn. The baseline model favors separation of the recovered elevator sections during the descent. **Confidence that they left after the descent began is moderate, and confidence in the exact times is low.** The [ratings](combined-release.md#how-sure-are-we) explain why. The [directed lift analysis](glide.md) also reproduced both recovery locations with an earlier release. A control malfunction or damage before separation cannot be excluded. The available evidence did not establish the initiating event. The NTSB investigation remains open.

The [individual-release study](elevator-order.md) allowed the middle section to leave independently of the two outboard pieces recovered at the second site. All 16 combinations of fragment assumptions, time bounds and velocity timing favored both groups separating after the inferred reduction in lift coefficient. The evidence against an early release of the middle section alone was weaker than the paired fit indicated. Which group separated first remains uncertain.

The [two-site calculation](elevator-sites.md) retained that preference when the six other recovery locations were omitted. The [sequence test](tail-load.md) found that early elevator loss could approximate the initial flight path for a small tail load, very weak initial stability and changes in other forces. That example and a continuous trim example both failed to reproduce the subsequent easing of the descent without further changes. The comparison cannot identify a particular crew action or rule out a later breakup of a larger detached assembly.

The [partial-loss calculation](partial-loss.md) allowed the inboard section to remain effective, and accounted for the mass and estimated moment arms of the departing material. In all 96 extrapolations the predicted descent rate at 17:48:42.96 exceeded the reported value. The [lateral comparison](rolling-moment.md) also found more right turn than observed if the model's rolling moment was left unopposed. The departure of the sections on its own does not explain the full path in these calculations. Neither result rules out damage or a control problem with material still attached.

## 1. Factual information and recorded flight path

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

The [lift and drag history](lift-history.md) follows the change continuously. Lift per unit of dynamic pressure began to fall at about 17:48:12 and reached about 26% of its level-flight value at 17:48:31. Weight is not needed for this ratio. Thrust and drag were nearly equal during the first 18 s, which does not fit a deep, lasting stall. The decline took too long for a sudden failure with a prompt pitch response. A sudden failure with a slow response, a trim change, a control input, ice or growing damage remain possible. A gust alone does not reproduce the record once pitch stability is included, as the [pitch model](pitch-model.md) shows.

The [pitch model](pitch-model.md) compared perturbations to the airplane's pitching moment. A gust or one sudden change with ordinary pitch stability reproduced the progression poorly. A gradual change, a series of changes or an abrupt transition to near-neutral pitch stability could each approximate the onset when other forces varied. A gradual change equivalent to roughly 1.4–3.0° of stabilizer movement was within the range of the [slow trim scenarios](trim-signal.md). There is no recorded evidence that the stabilizer moved.

Two different measures of the effect of an undeflected left elevator were examined. The [NASA transport wind-tunnel comparison](tail-damage.md) yielded approximately 5% of that model's tail contribution to static margin. A [wing and tail calculation using Learjet 60 geometry](tail-plan.md) gave approximately 10.5% of the tail contribution to the restoring moment slope, or a change of +0.241 rad⁻¹. Neither calculation measures the actual derivative of N722BD. The resulting motion depends on initial stability, load and any damage beyond the removed surface.

A strong, sustained downdraft has no support in the [radar and satellite records](pitch-model.md#is-there-evidence-of-a-strong-downdraft). A brief gust remains possible as a trigger. No sensor sampled the aircraft's position at that moment.

Before the climb the estimated Mach number fell from 0.78 to 0.71 in 99 s. The crew may have slowed for turbulence. Ice, thrust or an unmodeled wind change could also have contributed.

The loss began near Mach 0.74, below the published Mach limit, so the overspeed did not start it. Lift partly recovered by 17:48:43. It fell again fastest near 17:49:05, about 3 to 6 s before the shared elevator releases in the drag-only model. That match was noticed after examining the data.

The [transponder IDENT flag](receiver-check.md#the-ident-flag) changed from off to on by 17:48:49.82 and again by 17:49:15.53. The data cannot show whether either selection was deliberate.

The [four-second velocity comparisons](descent-profile.md) indicate that the flight path angle changed from −22.86° at 17:48:40 to −21.02° at 17:48:48, then to −28.23° at 17:48:58. Horizontal groundspeed increased during the first interval. The flight path continued downward throughout. Two of 25 short geometric-height slope comparisons gave a slight steepening instead. None of these measurements establishes a pilot input or sustained pitch authority.

The NTSB places the final 325 ft observation 9.25 seconds later than the archive. The [archive time fits better](last-position-time.md), but the reason for the difference is unknown. The [projection to first contact](final-gap.md) adds a modeled 0.4 s to the replay. The [image measurements](visual-evidence.md) do not identify the first fracture or provide an independent clock.

## 2. Evaluation of elevator separation

The [Learjet 60 training manual, chapter 15](https://www.scribd.com/document/416080191/Pilot-Training-Manual-FlightSafety-pdf) shows cables and linkages connecting the control columns to the elevators. The autopilot pitch servo can also move them. A separate actuator changes the angle of the horizontal stabilizer for trim. If damage reduced [downward force at the tail](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/trimmed-aircraft/), the nose would tend to drop. The effect depends on trim, how the tail was loaded and whether the remaining controls could move.

The [control system review](elevator-records.md) distinguishes the onset of damage, the first restriction in control and final detachment. A review of 105 selected reports among 794 Learjet 60 entries in the FAA annual Service Difficulty Report files found no documented in-flight elevator separation. Reports of pitch servo and trim problems on other airplanes supply no evidence that either occurred on this flight. The search provides no fleet failure rate.

In [LAX07TA051, p. 2](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GenerateNewestReport/64960/pdf#page=2), the NTSB documented a Learjet 36 loss of control followed by right elevator separation during the uncontrolled descent. An [equipment operator in the cabin](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GenerateNewestReport/64960/pdf#page=4) heard a bang and felt a large shudder during recovery. The pilots did not recall such a sound. The [response review](elevator-response.md) explains why neither the sound nor that aircraft’s recovery can establish the performance of N722BD. No verified Model 60 test was located that established the pitch response to the observed partial loss.

The [recovery map, figure 4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=6) identifies a middle section of the left elevator and two outboard pieces. At the 17:48:14.95 crest, the jet was about 11.4 km above ground. Those sites lay about 7.3 and 12.6 km away horizontally.

The [trajectory model](fragment-method.md) used the velocity at each assumed separation time and varied the drag parameter independently for each group. The table lists the minimum horizontal residuals in the baseline wind field without sustained lift.

| Assumed release, UTC | Middle section | Outboard pieces |
|---|---:|---:|
| 17:48:14.95 · geometric crest | 5,266 m | 10,777 m |
| 17:48:16.99 · end of pressure-altitude peak | 4,864 m | 10,392 m |
| 17:48:39 · descent underway | 2,094 m | 6,656 m |
| 17:49:08 · during turn | 127 m | 409 m |

In the [synchronised replay](https://learjet60.danroy.uk/#view=flight&compare=1), switch cases at the Mayday report. In both early cases the groups have been free for 14.05 s. In the later case the model keeps them on the tail for another 40.5 s. These are differences between the selected times on the replay clock. The call contains no observation of the elevator.

The [interactive map](https://learjet60.danroy.uk/#view=analysis&section=elevator) compares three alternatives for either group. It uses a finer integration step for the displayed trajectories than the initial search above. That changes rounded crest misses by about a metre. The later shared fit at 17:49:09.50 misses by approximately 142 and 138 m. The selection criterion was to minimize the larger of those two errors. The crest was selected independently from the altitude record.

The [drag sensitivity analysis](fragment-method.md#check-on-the-spacing-of-the-search) found that reducing the upper limit on β from 300 to 100 and 30 kg/m² moved the best shared time later by 3.25 s and 6.75 s. The corresponding larger residual increased from 142 m to 774 m and 1,491 m. With a finer search, the larger residuals were 142 m, 749 m and 1,462 m. The [plate calculation](control-surfaces.md#an-independent-check-on-drag) illustrates the high mass per face area implied by the 300 kg/m² fit under one tumbling assumption. The data do not establish the actual β or the time of first damage.

The [all-eight comparison](group-releases.md) can fit the two elevator groups both together in the base winds and separately in the alternate forecast, while limiting the model to three times and requiring a miss of at most 500 m at each marker. Both schedules put the elevator releases well into the descent. They reuse the same wind and drag assumptions as the individual calculations.

**Sensitivity to wind and lateral force.** Across 17 wind and force assumptions, even the best crest releases missed by 3.8 and 9.2 km. We [tested larger changes](../public/data/elevator.json) separately, using 500 m as an illustrative tolerance.

- Adding a constant wind towards 130° throughout the fall first brought the middle section within tolerance at 11 m/s and the outboard pieces at 18 m/s.
- With the original wind, a persistent side force scaled to 0.55 times drag before projection brought the middle section within tolerance. None of the tested factors up to 1.25 did so for the outboard pieces.

For common perturbations, the table shows the adjustments that minimised the larger of the two misses. All four point towards 130°. Each pair gives the middle section’s miss first.

| Assumed release | Wind adjustment · misses | Side force factor · misses |
|---|---:|---:|
| 17:48:14.95 | 16 m/s · 780 / 777 m | 1.25 · 601 / 1,426 m |
| 17:48:16.99 | 17 m/s · 699 / 613 m | 1.25 · 266 / 991 m |

**Comparison with Doppler velocity data.** In the [West Palm Beach radar comparison](wind-check.md), 128 of 135 selected height and scan combinations deviated from the model in the opposite direction. Some levels did favour it, including all five scans at 35,000 ft. Repeating the calculation with height-dependent average wind corrections changed the best shared release by one second and worsened the crest misses to 5.74 and 11.25 km. Local gusts could still differ from a whole radar ring.

**Timing constraints from aircraft motion.** A [local check of recorded motion](motion-change.md) compares smooth and abrupt changes around each later fit. No time consistently predicts omitted reports more closely across all four channels and three time spans. At the shared time the nearest reports are 0.54 s apart. A small or brief change can be hidden, and a real change could have other causes. The recovery model and this check use the same flight track.

**Balance weights and secondary separation.** An outboard piece carrying a [balance weight](control-surfaces.md) could retain more forward speed. Increasing the upper limit on mass per drag area from 300 to 10,000 kg/m² still leaves the outboard prediction 5.2 km away for release at the crest. A [two-stage split](fragment-method.md#what-if-one-section-split-later) of a freely falling parent section gives a similar result. The later pair fit needs two very different responses to drag. With both limited to 100 kg/m², no shared release fits both markers within 500 m. Individual fragment masses, area and motion remain unknown.

**Time-dependent drag.** A [check that permits arbitrary changes in drag](changing-drag.md) still excludes a landing within 2 km of the outboard marker for releases from 17:48:00 through 17:48:16.99. That holds in the hourly weather model and the [earlier forecast](forecast.md), assuming a fragment moves only under gravity and drag, inherits the jet’s motion, stays inside the weather volume and lands by 19 UTC. In the 1–300 kg/m² range, allowing one independent change in effective drag area widens the sampled common release interval within 500 m from 17:49:07.75–11.25 to 17:49:07.50–18.50. The checks favour a later detachment under these assumptions. They cannot place an earlier fracture or rule out lift.

**Velocity change at separation.** Allowing each group a [change of up to 30 m/s](separation-speed.md) in any sampled direction moves the earliest common release within 500 m from 17:49:07.75 to 17:49:07.00 in the original drag range. Much higher mass per drag area combined with large velocity changes admits an early fit. No release velocity or fragment mass has been established.

**Sustained directional lift.** A [separate model](glide.md) keeps the same wind field and adds sustained lift in a fixed vertical plane. The two groups can land about 139 and 117 m from their markers after release at the crest. In this fit they start gliding 15 s later, maintain L/D of 1.15 toward 130° true and glide for about 19 and 4 minutes. Shifting that direction by 5° moves both predicted landings roughly a kilometre from their targets. An early fit can also be found with the radar wind adjustment after refitting the glide and drag parameters.

**Glide duration.** [Refitting at shorter durations](glide-duration.md) lets each group have its own direction and aerodynamic properties. In the hourly winds with a 15 s delay, 165 s is the first tested allowance that brings both high-point releases within 500 m. At 150 s the closest outboard landing is still 1,186 m away. With the same options during the dive, both fit with drag alone. Substituting the 17 UTC forecast changes the first passing allowances to 180 and 60 s respectively. No measurements establish the lift the pieces could sustain.

**Sensitivity to orientation.** In a [coupled lift and drag test](plate-glide.md), we applied published experimental relationships to ideal plates. With tumbling outside the glide and the original β limit, none of the three plate models placed both early groups within 500 m using up to 165 seconds of lift. Low drag at angles under 1° allows a fit in 120 seconds if we remove that β limit. Assuming alignment before and after the glide instead also allows an early fit within the original limit. Unknown mass, balance, shape and aerodynamic stability prevent ranking these assumptions from the map.

**Changing direction.** The [turning model](turning-glide.md) omits a prescribed compass bearing. With up to 60 s of lift, 3 of 29 sampled release times put both groups within 500 m in the hourly analysis. The three were 17:49:07.50, 09.50 and 10.00. Raising the minimum horizontal airspeed during lift to 10 m/s removed those short-glide matches. With longer periods of lift and adjustable tilt, every tested time could match. The forecast gave the same first qualifying duration limit of 240 s at the geometric high and the later comparison time. Neither the minimum horizontal speed nor the duration is known.

**One set of properties in three wind fields.** A [seven-time comparison](wind-envelope.md) varied the initial tumbling time and held each candidate’s settings fixed across the hourly analysis, radar adjustment and earlier forecast. With lift capped at 60 s, the largest of six errors was 9.20 km at the geometric high and 0.87 km at the nominal bank report. Neither placed both groups within 500 m of both sites in all three fields. With longer glides, the emergency call, bank report and overspeed call gave 498, 523 and 549 m, respectively. Changing the map registration moved the emergency call example from 498 to 579 m and changed the ranking. The comparison is consistent with physical separation during the descent if sustained lift was limited. It does not date damage or identify a failure mechanism.

**Two stages of separation.** In a [separate calculation](elevator-split.md), an assembly released at the high point glided for 262.5 s after a 15 s delay. At the imposed division time, 277.5 s after release, the model gave an acceleration magnitude of 0.051 m/s² and dynamic pressure of 0.49 kPa. No increase in load explained the division. Miss distances of 338 and 327 m show that the assumed motion reproduced both locations approximately. With the same drag parameters after release, the direct later calculation gave 142 and 138 m. Those drag parameters were originally fitted to the later case.

Later separation fits with fewer assumptions about sustained flight. Actual pieces could have glided or tumbled. One alternative is that a larger section detached first and broke up later. A damaged hinge, crack or jam could have affected control long before detachment. [NTSB Member Thomas Chapman](https://www.youtube.com/watch?v=_7aLwIMptyc&t=265s) left this sequence unresolved. At [08:51 in the November 3 briefing](https://www.youtube.com/watch?v=_7aLwIMptyc&t=531s), he questioned whether the elevator would have been effective at that speed even if it had remained attached. The [available evidence](elevator-response.md#recovery-and-control-effectiveness) does not establish whether the crew could have recovered.

## 3. Meteorological and performance analysis

**Variation in vertical rate.** The [Flightradar24 granular data](https://www.flightradar24.com/blog/flight-tracking-news/major-incident/learjet-60-crashes-near-west-palm-beach-florida/) show widening vertical-rate swings before the climb.

| UTC interval, ending just before the second time | Rate observations | Range in ft/min |
|---|---:|---:|
| 17:44:09–17:46:09 | 241 | −320 to +448 |
| 17:46:09–17:47:09 | 120 | −640 to +768 |
| 17:47:09–17:48:00 | 105 | −1,088 to +1,280 |

All 462 pressure altitude entries span 34,925–35,075 ft. They do not reproduce the reported 600–700 ft excursions. Rates in ft/min measure a different quantity and can reflect manoeuvres. [Radar reflectivity](https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap7_section_1.html) locates precipitation but cannot measure the gust at the jet.

**Temporal resolution of wind measurements.** In a [check of individual Doppler measurements and native-level energy fields](turbulence-guidance.md), the Miami beams covering the high point were 240 s early and 74 s late. Velocity and spectrum width were range-folded at Melbourne. At the two crew reports of moderate turbulence, the nearest model columns show their lowest encoded turbulence energy in all eight fields. A local gust remains plausible and unmeasured.

**Vertical reflectivity profile.** In the [closest NOAA mosaic](mrms.md), the strongest signal in the climb-high column was 49.5 dBZ at 3.5–4.5 km MSL. The jet was near 11.4 km. The levels bracketing that height gave 27 and 20.5 dBZ. The 18 dBZ echo top rose from 10.786 to 12.714 km at that grid point across two product updates. The scans cannot time a crossing or measure the vertical gust at the jet.

**Nearby aircraft observations.** [A search of other flights and NOAA aircraft observations](nearby-flights.md) found no comparable-height automated weather report in that archive within 60 NM and 15 minutes either side of the climb high point. The closest turbulence report in a half-hour search either side was over 37 NM away and 23 minutes earlier. It cannot establish conditions at N722BD.

**Lightning.** [GOES-19 detected a flash](lightning.md) with a centre about 4.7 km from the moving aircraft, 2.82 seconds before its local geometric high. A satellite sees light spread through a cloud. It cannot place a lightning channel on the jet. Proximity supports the accounts of active storms. We have no independent evidence of a strike or associated damage.

**Estimated Mach number and dynamic pressure.** Subtraction of the [modeled wind](../public/data/air.json) from the three-dimensional ground-relative velocity yielded an estimate of true airspeed. The vertical component used a 5 s centered difference in geometric height.

$$
\mathbf{u} = \mathbf{v}_{\mathrm{g}} - \mathbf{W}, \qquad V_{\mathrm{a}} = \lVert \mathbf{u} \rVert
$$

$$
M = \frac{V_{\mathrm{a}}}{\sqrt{\kappa R T}}, \qquad q = \frac{1}{2}\rho V_{\mathrm{a}}^2
$$

Here $\mathbf{v}_{\mathrm{g}}$ is ground-relative velocity, $\mathbf{W}$ is wind velocity, and $V_{\mathrm{a}}$ is true airspeed, each in m/s. The calculation uses $\kappa=1.4$, $R=287.05\,\mathrm{J/(kg\,K)}$, absolute temperature $T$ in K, and air density $\rho$ in kg/m³. [Mach number](https://www.grc.nasa.gov/WWW/BGH/isentrop.html) is dimensionless. [Dynamic pressure](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/dynamic-pressure/) is in Pa. The table gives rounded results in kPa.

| UTC | Estimated Mach | Estimated dynamic pressure |
|---|---:|---:|
| 17:48:17 | 0.74 | 9 kPa |
| 17:48:39 | 0.88 | 15 kPa |
| 17:49:22 | 0.89 | 39 kPa |

At the first two pressure altitudes, the [Learjet 60 certificate, p. 10](https://www.easa.europa.eu/en/downloads/7238/en#page=10) shows a nominal Mach limit of 0.81. The estimated increase supports overspeed developing during the descent. At 17:48:39, changing the vertical-rate window to 3, 5, 8, 10 or 15 seconds gives Mach 0.864–0.876. An additional following wind of about 20 m/s along the flight path would bring the five-second estimate close to 0.81. The [3 km weather model](https://rapidrefresh.noaa.gov/hrrr/) cannot resolve individual gusts. Actual airspeed, structural loads and the instant of any [limit exceedance](https://www.law.cornell.edu/cfr/text/14/25.1505) remain unknown.

The [operating-speed comparison](airspeed.md) gives roughly 8.9 kPa at the early release and 28.4 kPa at the later shared release, around 3.2 times as much. With fixed area and aerodynamic coefficient, a factor of 3.2 in dynamic pressure would produce the same factor in aerodynamic force. Actual elevator deflection and local airflow are unknown. These calculations cannot distinguish overload from [flutter](https://www.faa.gov/documentLibrary/media/Advisory_Circular/AC_25.629-1C.pdf#page=16) or pre-existing damage.

**Geometric and pressure altitude.** The [model and balloon comparison](pressure.md) accounts for most of the apparent 1,875 ft gap at the climb peak. At the final fix those same sources suggest pressure altitudes near 250–305 ft, thousands of feet below the retained reading. An atmospheric difference is a plausible explanation at the crest. It is inadequate for the final plateau. These fields can share data and do not diagnose a cockpit instrument fault.

**Final descent.** While pressure altitude repeated 8,750 ft, geometric height fell from 9,475 to 325 ft. That argues against a level-off. An attempted recovery remains possible.

## 4. Alternative explanations and limitations

The [revised onset calculation](onset-timing.md) integrated the motion from 17:48:00.90, before the earliest allowed disturbance. With thrust, drag and wind variation, a gradual trim change and an abrupt change from a restoring to a slightly destabilizing pitch slope gave similar fits. A single step in pitching moment with stability retained gave a much larger error. The fitted trim and stability histories are hypothetical. No observation established either one.

- **A gust, stall or change in pitch control.** Each could contribute to rapid height loss. The [FAA’s high-altitude guidance](https://www.faa.gov/documentLibrary/media/advisory_circular/ac_61-107b.pdf#page=44) explains why buffet margins depend on weight and manoeuvring loads. The trace lacks angle of attack, control inputs and autopilot mode. A climb clearance alone cannot identify a stall or automatic flight-control response.
- **Ice on the airframe or instruments.** The crew described light clear ice at −46 to −47 °C. If representative of the surrounding air, those temperatures are colder than the usual [liquid-droplet icing limit near −40 °C](https://www.faa.gov/sites/faa.gov/files/FAA-H-8083-28A_FAA_Web.pdf#page=254). [Ice crystals can affect heated probes](https://ntrs.nasa.gov/citations/20240007205) by a different process. [GOES-19 and the HRRR analyses](cloud-data.md) support icy cloud tops and a very cold, probably frozen environment at altitude. They cannot establish what struck the jet, how much ice accumulated or whether any probe failed. The pressure-altitude plateau began well into the dive.
- **An aerodynamic change before detachment.** [Historical Learjet 60 FM-123, p. 4-3](https://archive.org/details/afm_20241222/page/n392/mode/1up) describes how stabilizer ice can affect trim and elevator forces. The reports do not establish where ice was present, how much formed or whether the jet experienced those effects. A control disturbance could precede separation.
- **An earlier mechanical failure.** Fracture surfaces, hinge and actuator examinations, maintenance records and synchronized video could establish whether damage preceded the upset. The [FAA registry](https://registry.faa.gov/aircraftinquiry/Search/NNumberResult?nNumberTxt=N722BD) identifies serial 271, outside the Model 60 serials listed in [spoiler directive 99-23-19](https://www.govinfo.gov/content/pkg/FR-1999-11-16/pdf/99-29470.pdf#page=2). The older [stabilizer anti-ice wiring directive](https://services.casa.gov.au/airworth/airwd/ADfiles/over/lj31/99-16-03.pdf#page=3) covers specified aircraft and arose from a Model 55 incident. Neither establishes a fault on this jet.

The aircraft had no installed flight data recorder. The preliminary report describes the damaged cockpit voice recorder as under evaluation. The [alert comparison](trim-signal.md) predicts a stabilizer movement indication during the Mayday call for all six continuous examples, subject to power, detector operation, configuration and delay. Intermittent movement could have occurred without a sustained alert. The edited radio recording cannot resolve this question. Any recovered cockpit audio would need to be assessed alongside the wreckage, flight path and weather.

## 5. Findings

1. During the 21.05 s after the local geometric maximum, the airplane lost 2,925 ft with a net change in true ground track of 0.6°. The pronounced right turn developed later. Lift relative to dynamic pressure fell over about 15 to 20 s, beginning before the overspeed.
2. Under the baseline assumptions of gravity, aerodynamic drag, and the modeled wind, separation during the descent yielded substantially smaller residuals than separation at the local geometric maximum. The time selected using the recovery locations was fitted to those data.
3. Sustained directional lift permitted an early release to reproduce both mapped locations. The fragment trajectories were not unique.
4. The increased estimated dynamic pressure was consistent with increased aerodynamic force at a fixed coefficient and area. The calculation did not establish the loading or failure strength of the left elevator.
5. The available information was insufficient to determine whether earlier control impairment contributed to the descent or whether the descent caused the subsequent separation. No determination of probable cause is made in this independent study.
