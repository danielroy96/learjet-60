# N722BD · Greenacres, Florida

An independent, interactive reconstruction of the Learjet 60 accident on 1 November 2026. Open [learjet60.danroy.uk](https://learjet60.danroy.uk/) or [n722bd.danroy.uk](https://n722bd.danroy.uk/). Both addresses serve the same Cloudflare Pages project.

The [NTSB investigation, ERA27MA026](https://www.ntsb.gov/investigations/Pages/ERA27MA026.aspx), remains open. The [16 December preliminary report](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf) may change. This project is independent of the NTSB. Do not use it for navigation or operational decisions.

## Watch the film

[The Last Climb](video/README.md) presents the 22 December study in 19 minutes 48 seconds. Choose **Film** in the dashboard header for English captions, 13 chapters and links to the current analysis.

**The public ATC recording contains distress calls, screaming and strong language.** The warning begins at 03:30 and the recording at 03:50. Select **Skip ATC automatically** to go from the warning to 05:48, including when seeking into that interval. The browser remembers this choice for the film on that site. Flight replay has a separate audio setting.

The master is 872 MB, above the 25 MiB file limit for Cloudflare Pages, so the dashboard streams it from the R2 bucket `learjet-60-media` at `media.danroy.uk`. The [poster and captions](public/film) ship with the site. Site builds use the Git LFS pointer. To [replace the master](video/README.md#files-and-playback), verify the new file on R2, then update the SHA-256 prefix in the playback URL, [chapter times and links](src/film.js), captions and film notes. `npm test` compares them with the files in `video/`.

## Independent accident study

[27 December evidence review](docs/evidence-review.md) · [Partial separation](docs/partial-loss.md) · [Groundspeed and descent rate](docs/speed-check.md) · [Initial ground track](docs/rolling-moment.md) · [Five matched elevator trajectories](docs/assembly.md) · [Early elevator loss and the subsequent descent](docs/tail-load.md) · [Wing and tail model](docs/tail-plan.md) · [Right wing impression](docs/wing-mark.md) · [Recorder and trim timing](docs/trim-signal.md) · [Elevator locations in isolation](docs/elevator-sites.md) · [26 December review and research plan](docs/research-review.md) · [Investigation docket](https://web.ntsb.gov/Docket/?NTSBNumber=ERA27MA026)

[Report](https://learjet60.danroy.uk/#view=analysis&section=report) · [Interactive calculation record](https://n722bd.danroy.uk/#view=analysis&section=methods) · [Study and calculations, PDF](public/N722BD-study.pdf)

The report separates factual information, analysis, findings and limitations. The calculation record shows the height samples, time interval, aircraft motion, estimated wind, airspeed and dynamic pressure at the selected time. It also documents the fragment model, observer geometry, a reference level turn, pitch response to a change in tail force, turning glides, staged separation and wind sensitivity. Choose **Print this section** to print the current time and interval. The video comparison shows how camera direction changes the apparent descent. The 14-page PDF uses EST and the default example.

After a report revision, build the site, run `node scripts/study-pdf.mjs` with local Chrome, check the thirteen pages, then build again to include the updated PDF. Run `node scripts/visual.mjs --study` and `node scripts/visual.mjs --webkit --study` to check the interactive layouts.

## Explore the evidence

| Question | Open in the dashboard | How it works |
| --- | --- | --- |
| What did the receivers record? | [Flight replay](https://learjet60.danroy.uk/#view=flight) | Drag the chart. Click the clock to jump to a time or find a fix. Open the coordinates to distinguish a broadcast from an interpolated position. |
| Could early loss of the left elevator explain the sequence? | [Test the onset and the next ten seconds](https://learjet60.danroy.uk/#view=analysis&section=loss&utc=1) | Compare the initial fit, wind limits, later rates and two recovery locations. |
| How much stability might have been lost? | [Wing and tail geometry](https://learjet60.danroy.uk/#view=analysis&section=stability&utc=1) | Change the cut, tail height, moment reference and Mach number. |
| Would trim movement have been audible? | [Trim alert timing](https://learjet60.danroy.uk/#view=analysis&section=trim&utc=1) | Compare continuous and intermittent movement with the Mayday call and recording gaps. |
| Which direction did the wing trace on the road? | [Wing projection and camera fits](https://learjet60.danroy.uk/#view=analysis&section=imprint&utc=1) | Compare the leading edge, the winglet and the reported heading. |
| Could a sudden failure explain the descent? | [Compare motion at 17 archive times](https://learjet60.danroy.uk/#view=analysis&section=onset&utc=1) | Change the observations and permitted forces, then select a model to compare with gradual trim. [Timing and solver checks](docs/onset-timing.md) |
| What changes when mass leaves the tail? | [Pitch fit and next 12 reports](https://learjet60.danroy.uk/#view=analysis&section=partial&cutPage=motion&utc=1) · [Roll and ground track](https://n722bd.danroy.uk/#view=analysis&section=partial&cutPage=roll&utc=1) | Compare effects of the same assumed cut on vertical rate and lateral displacement, with and without a balance weight. |
| Could one elevator section have separated before the descent? | [Test the two locations independently](https://learjet60.danroy.uk/#view=analysis&section=separate&utc=1) | Drag the six-second interval or select a call. Compare the fit with and without estimated masses. [Method and sensitivity](docs/elevator-order.md) |
| How much of the elevator may have separated? | [Compare two estimates of the missing area](https://learjet60.danroy.uk/#view=analysis&section=partial&utc=1) | Vary construction and balance weight, then examine the shift in the center of gravity and the [observed track](https://learjet60.danroy.uk/#view=analysis&section=partial&cutPage=track&utc=1). |
| Could both groups have left together? | [Compare free rotation, a directed glide and later release](https://learjet60.danroy.uk/#view=analysis&section=assembly&utc=1) | Scrub five cases on one clock, then vary the balance weight, drag and release time. |
| When did each group separate in the model? | [All eight estimated releases](https://learjet60.danroy.uk/#view=flight&partSpan=fit&release=1) or [four seconds around group 6](https://n722bd.danroy.uk/#view=flight&partSpan=focus&release=6) | Choose **Separations**, then select a group or drag the cursor. The diamonds show the model times, including simultaneous releases. **4 s** frames the selected part of the flight and keeps a diamond at the release while the piece moves. [Top down](https://learjet60.danroy.uk/#view=flight&partSpan=focus&cam=top&release=1) shows the ground below the release with one-metre county photography. |
| Is there a recorded position at the model time? | [Aircraft fixes around group 6](https://learjet60.danroy.uk/#view=flight&partSpan=focus&release=6) | Select a blue tick to visit a fix. **ADS-B fixes** compares all eight release times with the original positions and the [granular Flightradar24 data](docs/receiver-check.md#at-the-simulated-release-times). |
| Had the crew already reported trouble? | [Reported calls and the eight modelled releases](https://learjet60.danroy.uk/#view=flight&partSpan=90&release=1) and [radio clip timing](https://n722bd.danroy.uk/#view=analysis&section=offset) | Select the event name at the top of **Separations** to compare the chosen group with each report. Select a dot to visit the call or fix. |
| Where might the pieces have come off? | [First marker in the base model](https://learjet60.danroy.uk/#view=flight&release=1) | Select a numbered marker to locate the release in 3D. Cyan highlights the flight segment that can fit the recovery within 500 m. Wider views group all eight into a shortcut to the last 90 seconds. **Watch separation** follows one group at quarter speed. **Stay with jet** keeps the aircraft in view. Use **+ Separations** in the event log to put the estimates alongside the recorded events and animate the selected scenario. |
| Where on the jet could those pieces have come from? | [Left elevator in slow motion](https://learjet60.danroy.uk/#view=aircraft&cut=1&ms=20) | Choose **Slow motion** on markers 1, 2, 5 or 7. Drag through release at 0.01× and compare the fitted examples. The cuts and rotation are illustrative. |
| How did the air loads change as parts separated? | [Dynamic pressure at each release](https://learjet60.danroy.uk/#view=analysis&section=exposure&piece=6) | From **Separations**, choose **Air loads**. Select an elevator scenario and compare alternative release times and vertical speeds. The free-stream pressure cannot establish a hinge load or failure threshold. |
| Can a ground monitor establish impact time? | [Airport noise](https://n722bd.danroy.uk/#view=analysis&section=airport&utc=1) | Compare two clock references with the public display at ten stations. Select a site and vary the wind. |
| Why did pressure altitude stay at 8,750 ft? | [Five direct GNSS heights](https://n722bd.danroy.uk/#view=analysis&section=heights) | Drag through the final 20 fixes. Cyan circles on the four-second timeline mark positions that match direct geometric heights in the RealTraffic message data. |
| What was the radar showing near each modelled separation? | [Releases on the weather timeline](https://learjet60.danroy.uk/#view=weather&cam=orbit&layer=mrms&release=1) | Select **Radar** on a release marker. In Weather, **+ Separations** toggles markers. The eight-row comparison uses the nearest height for each group within one volume. |
| Which pieces could have left together? | [All eight timing ranges](https://learjet60.danroy.uk/#view=analysis&section=groups) | Compare one to eight release times under two weather fields. Tap any row to inspect that moment or [open the three-time example](https://n722bd.danroy.uk/#view=flight&run=baseGroup3&release=5&shedding=1). |
| How far did each piece travel from its estimated release? | [All eight paths and recovery dots](https://n722bd.danroy.uk/#view=fragments&cam=map&mapAll=1&partSpan=fit&release=1) | Choose **Map all 8** on the separation timeline. Select a cyan or gold number to jump to that release and compare the path with the dot on the NTSB map. The distance shown is a straight line on the ground. |
| Where did each group end up? | [Landing map](https://learjet60.danroy.uk/#view=fragments&cam=map&release=5) | Compare the estimated release and drift with the mapped recovery. **Compare landing** enlarges the endpoint. Choose **Recovery** for the NTSB map or **Landing** for the simulated arrival time. |
| How close to each mapped dot did the model land? | [Inspect a recovery area](https://learjet60.danroy.uk/#view=site&part=5&area=1&siteFit=1) | Select a recovery number. Compare terrain with the original map symbol at scale and the selected model’s projected landing. Return to the corresponding release from the same panel. |
| Did descent precede elevator loss? | [Elevator timing in Flight replay](https://learjet60.danroy.uk/#view=flight&compare=1) | Pause at a call or a fix. Switch **Later**, **Early**, **Early glide** or **Turning** to move both markers on one clock. The aircraft path stays fixed as each model changes the state of the tail. |
| Do the same fragments fit three wind fields? | [Seven release times](https://learjet60.danroy.uk/#view=analysis&section=windfit&windCase=bank&utc=1) | Play the six trajectories, limit lift duration and compare two readings of the recovery markers. The [calculation record](docs/wind-envelope.md) includes the sensitivity tests. |
| What if the pieces changed direction? | [Turning flight and 29 release times](https://learjet60.danroy.uk/#view=analysis&section=turning) | Compare four paired trajectories. Vary the wind, duration and lift tilt to see when both recovery sites can be matched. |
| Could the middle and outer pieces have left together? | [Release followed by division](https://learjet60.danroy.uk/#view=analysis&section=split) | Change the assumptions at a fixed instant. Follow the model on a map or a height plot, or zoom to either recovery marker. |
| How does the drag limit affect the elevator fits? | [Original grid at 100 kg/m²](https://learjet60.danroy.uk/#view=analysis&section=weights&tipCap=100) · [Finer grid](https://n722bd.danroy.uk/#view=analysis&section=weights&tipCap=100&tipFine=1) | Table 3 compares both recovery locations. The [finer search](docs/fragment-method.md#check-on-the-spacing-of-the-search) includes 709,578 trajectories. |
| Could the aircraft have sustained the reported 60° bank? | [Bank and force direction](https://learjet60.danroy.uk/#view=analysis&section=bank&utc=1) | Compare an assumed bank with the fitted direction of force and test five velocity reports under steady wind. The public data do not measure roll. |
| How did the speed increase compare with the height loss? | [Energy height](https://learjet60.danroy.uk/#view=analysis&section=energy&utc=1) | Drag across 96 aircraft fixes in three intervals. Compare ground and air references, the effects of moving either endpoint and a check using only velocity reports. |
| Did the descent steepen continuously? | [Trajectory angle during the right turn](https://learjet60.danroy.uk/#view=analysis&section=profile) | Compare five ways of estimating vertical motion. Open the four illustrated times in replay. See the [methods and sensitivity checks](docs/descent-profile.md). |
| Did the jet behave differently at separation? | [Motion around the model times](https://learjet60.danroy.uk/#view=analysis&section=motion) | Move the split point, compare four measurements and test three time spans. See [method and limitations](docs/motion-change.md). |
| How does the orientation of a falling piece change its landing? | [Three paths through the same air](https://learjet60.danroy.uk/#view=analysis&section=plate) | Move the shared clock. In [3D](https://n722bd.danroy.uk/#view=fragments&run=plate120&piece=5&cam=follow&t=64229.95&longFall=1&showAll=0&speed=5), compare the 120 s glide with extra drag and alignment. See the [mass and angle assumptions](docs/plate-glide.md). |
| How much gliding would an early release require? | [Limit time under lift](https://learjet60.danroy.uk/#view=analysis&section=duration) | Refit each direction in three wind fields. Follow the [outboard example](https://n722bd.danroy.uk/#view=fragments&run=glide165&piece=5&longFall=1&showAll=0&cam=follow&t=64274.95&speed=5) as the green glide segment ends. |
| Did elevator loss initiate the descent? | [Compare three paths](https://learjet60.danroy.uk/#view=analysis&section=elevator) | Switch between the middle and outboard groups, scrub a shared clock and zoom to an approximate recovery location. Compare a [later release](https://learjet60.danroy.uk/#view=fragments&run=latePair&release=5) with an [early glide](https://learjet60.danroy.uk/#view=fragments&run=glide15&release=1). |
| Could changing drag alter the order? | [Drag comparison](https://learjet60.danroy.uk/#view=analysis&section=drag) | Compare a fixed drag parameter with a change in effective area. [Follow the paired example](https://learjet60.danroy.uk/#view=fragments&run=change&release=5&cam=follow) to see the modelled change from broadside to tumbling. |
| Was the aircraft capable of reaching FL370? | [Two climbs on one flight](https://learjet60.danroy.uk/#view=analysis&section=capability) | Compare pressure and GNSS heights in Florida and Texas. Switch between locations at the same pressure altitude. |
| Was the climb already slowing? | [Top of the climb](https://learjet60.danroy.uk/#view=analysis&section=crest) | Scrub the vertical rates, compare two ways of locating the peak and test the change using earlier reports alone. |
| How did the motion change? | [Motion](https://learjet60.danroy.uk/#view=analysis&section=forces) and [air loads](https://learjet60.danroy.uk/#view=analysis&section=loads) | Compare trajectory fits, wind sensitivity, computed dynamic pressure and speed limits. |
| Was the strongest radar echo at flight height? | [NOAA radar mosaics](https://learjet60.danroy.uk/#view=weather&cam=orbit&layer=mrms&t=64094.95) | Choose a volume and height, then compare the column peak and echo tops with the jet. Open the [earlier volume](https://learjet60.danroy.uk/#view=weather&cam=orbit&layer=mrms&t=64094.95&mosaicFrame=4) at the same position. |
| Was a high echo already nearby? | [Compare two radar maps](https://learjet60.danroy.uk/#view=analysis&section=area) | Compare the same 10 km circle in seven NOAA volumes. See how many samples could arrive by moving the earlier pattern across the map. Select either image to open that volume in Weather. |
| When did radar actually scan 11–12 km? | [Inspect 27 beams](https://n722bd.danroy.uk/#view=analysis&section=rays) or [Miami’s 26 dBZ reading](https://learjet60.danroy.uk/#view=analysis&section=rays&rayIndex=18) | Drag along the chart to compare the time and height of each beam at the grid column closest to the aircraft’s high point. Select a map time to open the corresponding volume. |
| How close were the stronger radar returns? | [3D radar surfaces](https://learjet60.danroy.uk/#view=weather&cam=orbit&layer=mrms&t=64094.95&echo=30) | Select 18, 30, 40 or 50 dBZ. The white dot marks the nearest qualifying grid centre. The surface is interpolated. |
| What did the satellite see in daylight? | [Four visible scans](https://learjet60.danroy.uk/#view=analysis&section=visible) | Compare fixed cloud-top heights, then put the [GOES-19 image over the route](https://n722bd.danroy.uk/#view=weather&layer=visible&range=1&t=64094.95&visibleHeight=14700). Only manual selection displays the post-accident scan. |
| Could radar and weather models detect a gust? | [Turbulence comparison](https://learjet60.danroy.uk/#view=analysis&section=guidance) | Compare crew reports and the end of the climb with the exact times of Miami and Melbourne radar rays and eight model fields. |
| Could other aircraft confirm the turbulence? | [Nearby reports](https://learjet60.danroy.uk/#view=analysis&section=nearby) | Compare aircraft positions, winds and turbulence reports within 60 NM over four time windows. |
| What was the weather? | [Radar section](https://learjet60.danroy.uk/#view=weather&cam=orbit&t=64094.95), [airport radar](https://learjet60.danroy.uk/#view=analysis&section=sweeps) and [clouds](https://learjet60.danroy.uk/#view=flight&cam=follow&clouds=1&t=64094.95) | Check actual radar beam times and heights. The cloud view is an interpretation of forecast-model analyses. |
| Why are the two altitude readings so different? | [Pressure and geometric height](https://learjet60.danroy.uk/#view=analysis&section=pressure) | Compare every fix in the last five minutes with HRRR and two Miami balloon profiles. Shift the comparison clock to see how sensitive it is to timing. |
| How close is the last fix to the impact site? | [Final gap](https://learjet60.danroy.uk/#view=analysis&section=gap) | Scrub the last two positions, then compare three short projections to the surveyed site elevation. The dashed paths are hypothetical. |
| What did the crew report during the descent? | [Cockpit before the first call](https://learjet60.danroy.uk/#view=flight&cam=cockpit&t=64079) or [radio and track clocks](https://n722bd.danroy.uk/#view=analysis&section=offset) | **Distressing content.** On first play, choose **Play with ATC audio** for four timed exchanges at 1× or **Play muted**. Change the setting under **ATC audio**. The public recording is edited. The [alignment record](docs/radio.md) shows each time assignment and the intervals without audio. |
| What did the cockpit look like? | [Either seat, in the Aircraft tab](https://learjet60.danroy.uk/#view=aircraft&cam=cockpit) | Drag to look around, then compare the [references and limits](docs/cockpit.md). Switches and lights show a typical state before taxi, not a record. |
| How does the trajectory appear from either pilot seat? | [Pilot view, final eight seconds](https://learjet60.danroy.uk/#view=flight&cam=cockpit&t=64164.75) or [right seat at the bank report](https://n722bd.danroy.uk/#view=flight&cam=cockpit&t=64143&deckRight=1&deckView=forward) | Compare forward, wide and panel views. Drag to look around. Select **Method** for [camera geometry and assumptions](docs/cockpit.md). Attitude, instruments and visibility are illustrative. |
| Would the elevator sections be visible in a frame? | [Silhouette and exposure test](https://learjet60.danroy.uk/#view=analysis&section=silhouette) · [Banked example](https://n722bd.danroy.uk/#view=analysis&section=silhouette&imageRoll=1&imageShutter=0) | Compare the same model with and without the two mapped sections. Select an exposure and change the camera or bank. [Method and regeneration](docs/elevator-image.md) |
| How does camera angle affect the apparent descent? | [Video evidence](https://learjet60.danroy.uk/#view=analysis&section=video) · [Virtual north camera](https://n722bd.danroy.uk/#view=analysis&section=video&videoView=north&videoLevel=1) | Examine [displayed positions](public/data/video-screen.json) in the WPEC edit. Compare them with two independent virtual viewpoints. The broadcast footage is linked separately with a content advisory. |
| How does bank affect the wing direction at impact? | [Modelled bank](https://learjet60.danroy.uk/#view=flight&cam=follow&t=64173.15&contact=1) · [Zero roll](https://n722bd.danroy.uk/#view=flight&cam=follow&t=64173.15&contact=1&roll=0) | Choose **Evidence → Angles** to compare the model nose, projected wing span and [heading inferred from the pavement impression](docs/visual-evidence.md#two-directions-at-the-site). |
| Where does recorded motion end? | [Last ADS-B fix](https://learjet60.danroy.uk/#view=flight&cam=follow&t=64172.75) · [Modelled contact](https://learjet60.danroy.uk/#view=flight&cam=follow&t=64173.15&contact=1) · [Crater](https://n722bd.danroy.uk/#view=flight&cam=follow&t=64173.15) | The [contact model](docs/final-gap.md) holds attitude over the final 0.4 s. Use **Measure** for the reported footprint and **Evidence** for the [video and site assessment](docs/visual-evidence.md). |
| How could the debris field have formed? | [Modelled debris field](https://learjet60.danroy.uk/#view=flight&cam=follow&t=64173.15&debrisView=1) | Play or drag the 40 s after contact and compare the samples with the NTSB outline. The paths are a [model](docs/debris-field.md), not a recording. Choose **Evidence** for the tests. |
| What did the impact look like from the road? | [Dashcam view](https://learjet60.danroy.uk/#view=site&cam=ground&dash=1) | Play through contact from the fitted position of a recording. The outline and colour of the fire are [measured](docs/light-and-fire.md). Detail inside it is illustrative. |
| What was the line of sight from South Military Trail? | [Fixed roadside view](https://learjet60.danroy.uk/#view=site&cam=ground) or [tracking lens](https://n722bd.danroy.uk/#view=site&cam=ground&south=1&trackJet=1) | Select the north or south observer, then drag the timeline across eight seconds of data and the projected 0.4 s or press Play. The [observer study](docs/observer.md) defines the virtual eye positions, viewing angles, and range calculations. |
| What did the aircraft and site look like? | [Aircraft](https://learjet60.danroy.uk/#view=aircraft), [recovery map](https://learjet60.danroy.uk/#view=site) and [South Military Trail](https://learjet60.danroy.uk/#view=site&cam=street&close=1) | Orbit and zoom. Terrain and jet share a scale of 1 km per world unit. The jet measures 17.90 m by 13.34 m. A separate inset magnifies it. |

Space plays or pauses when the replay has focus. Left and right move one second. Shift with an arrow steps between fixes or fragment events. Back and Forward return to the tab, time and comparison settings you left. The share button copies a link to the current view. The default clock is EST, five hours behind UTC on this date. Natural colour is on by default.

**Analysis** tells the story of the flight in order, from the weather on the route to the open questions. Each chapter states whether its finding was recorded, estimated or modelled, and links to the studies behind it. A study opens on its own, with a button that returns to its chapter. **Questions** opens a searchable guide to every chapter and study. On small screens use the magnifying glass beside the chapter picker. The share button copies a link to the chapter or study in view.

**Sources** searches the evidence library and links to the downloadable inputs. Choose **Download map data** to [export selected layers as GeoJSON](docs/map-export.md), including the current model and the separate NTSB recovery markers. The replay CSV contains the 833 positions from the first numeric altitude onward. The Fragments export includes estimated release and landing positions alongside the mapped recovery points. The [raw trace](public/data/a9ab17.json) also contains 195 earlier surface records.

## Interpretation and limits

The airplane lost 2,925 ft of geometric height over 21.05 s with 0.6° of net ground track change. The pronounced right turn developed later. The [baseline analysis](docs/hypotheses.md) favors subsequent separation of the recovered left elevator sections. Confidence in this sequence is low. With directed aerodynamic lift, early release also reproduced both mapped locations. The evidence did not resolve the onset of damage, the reason for the initial descent, or probable cause.

- Geometric height, pressure altitude, vertical rate, ground speed and airspeed have different meanings. A frozen pressure reading and reduced position integrity affect the final seconds. The last archived fix is 9.25 s earlier than the time in the preliminary report. The model projects a further 0.4 s to nose contact. The site view follows at the same clock reading. An independent fragment simulation can continue beyond it.
- No verified public FAA primary radar track, time-stamped image of separation, flight recorder series or cockpit audio is included. The NTSB reports that the flight data recorder had been removed. The public docket listing was found, but the linked document page was inaccessible during review.
- The eight groups are approximate dots on Figure 4. Their numbers identify places. Their order of separation remains uncertain. The simulation fits release time and drag to those locations. The fits are conditional on winds and aerodynamics. The displayed times and ranges carry no probability. Orientation, lighting, part shapes and cloud appearance are illustrative.

## Technical notes

| Topic | Methods and checks |
| --- | --- |
| Tracking | [December receiver comparison](docs/evidence-review.md#position-comparison), [Receiver comparison](docs/receiver-check.md), [direct and derived heights](docs/height-mode.md), [other trackers and equipment](docs/tracking-review.md), [airport flight and noise replay](docs/airport-replay.md), [FAA records and RealTraffic](docs/additional-records.md), [clock offset](docs/time-check.md), [the last position's time](docs/last-position-time.md), [pressure and weather balloons](docs/pressure.md), [final gap](docs/final-gap.md), [video and impact geometry](docs/visual-evidence.md) |
| Pitch control | [Sequence tests](docs/tail-load.md), [trim alerts](docs/trim-signal.md), [wing and tail](docs/tail-plan.md), [Service reports](docs/elevator-records.md), [response to damage](docs/elevator-response.md), [motion in the descent](docs/descent-profile.md), [lift and drag history](docs/lift-history.md), [pitch model](docs/pitch-model.md), [gusts and changes together](docs/combined-upset.md), [candidate causes](docs/slow-change.md), [tail damage](docs/tail-damage.md), [after 17:48:31](docs/pitch-recovery.md), [energy height](docs/energy.md), [bank report](docs/bank-check.md), [two-stage fracture](docs/elevator-split.md), [turning glides](docs/turning-glide.md) |
| Aircraft | [3D model](docs/aircraft.md), [orientation](docs/orientation.md), [local attitude fit](docs/pose-fit.md), [bank at contact](docs/zoom-bank.md), [last half second](docs/final-roll.md), [controls and balance weights](docs/control-surfaces.md), [weight of the elevator sections](docs/elevator-mass.md), [how they would fall](docs/section-fall.md), [how fast they tumble down](docs/tumbling.md), [glides that stall](docs/stall-drag.md), [airspeed](docs/airspeed.md), [force estimates](docs/load-check.md), [climb timing](docs/climb.md), [two climbs](docs/climb-performance.md) |
| Site and fragments | [Wing impression](docs/wing-mark.md), [two elevator sites](docs/elevator-sites.md), [Terrain](docs/terrain.md), [map registration](docs/recovery-map.md), [debris field](docs/debris-field.md), [radar search](docs/debris-radar.md), [light and fire](docs/light-and-fire.md), [trajectory solver](docs/fragment-method.md), [slow motion](docs/separation.md), [shared release times](docs/group-releases.md), [which assumptions hold up](docs/assumption-checks.md), [wreckage drag](docs/wreckage-drag.md), [main release estimate](docs/combined-release.md), [first release estimate](docs/shared-release.md), [did they leave within a minute](docs/release-spread.md), [errors in the recovery map](docs/position-error.md), [glide tests](docs/glide.md), [shorter glides](docs/glide-duration.md), [velocity at separation](docs/separation-speed.md), [changes in drag](docs/changing-drag.md) |
| Meteorology | [Reports and advisories](docs/weather-observations.md), [nearby aircraft](docs/nearby-flights.md), [turbulence coverage](docs/turbulence-guidance.md), [visible imagery](docs/visible-clouds.md), [radar beams](docs/beam-check.md), [multi-radar mosaics](docs/mrms.md), [four-station timing](docs/radar-times.md), [TDJT sweeps](docs/local-sweeps.md), [wind profiles](docs/wind-check.md), [forecast comparison](docs/forecast.md), [optical lightning](docs/lightning.md), [cloud data](docs/cloud-data.md), [cloud rendering](docs/cloud-render.md), [playback speed](docs/playback-speed.md) |

## Run locally

Use Node.js 22.12 or later and npm. The checked-in [Node version](.node-version) matches the Pages build. WebGL 2 enables the 3D views. If WebGL is unavailable, a north-up map keeps the timeline, weather, flight and fragment tracks interactive. In that view a position arrow marks the ground track, and a separate diagram shows the aircraft plan. The Analysis page and Part map can open without downloading the 3D engine. The flight data, fonts and textures are served locally. The film streams from `media.danroy.uk` after the reader presses play. The browser requests ATC audio from Wikimedia Commons when starting Flight replay with sound enabled or selecting a call. It remembers the playback choice locally for each hostname. The replay also works with audio disabled or unavailable. A site build needs no API keys, database or Python environment.

```sh
npm ci
npm test
npm run dev
```

The dashboard uses [Nuxt UI for Vue](https://ui.nuxt.com/docs/getting-started/installation/vue) with Vite. One [Vue application](src/controls/mount.js) supplies the [navigation and playback controls](src/controls/shell), [replay panels](src/controls/replay), [aircraft and site views](src/controls/site) and [analysis navigation](src/controls/analysis). [Shared components](src/controls/shared) keep actions, switches and form fields consistent across views. The analysis workspace, evidence dialogs, cockpit controls and ATC panel load when requested.

The simulation owns the clock, numerical methods, charts and Three.js scene. [Control rendering](src/controls/render.js) shares Vue's application context and passes a snapshot of the view settings to each panel. Large data tables and the scene stay outside the reactive state. Menus, switches, dialogs and tooltips come from Nuxt UI. Sliders keep the browser’s native range input for precise keyboard steps and touch control. Press Command or Control and K to search views, moments, fragments and studies. Shared links still use the existing URL hash.

[Analysis controls](src/controls/analysis/fields.js) put those same choices, menus and sliders alongside the scientific plots. Each chart declares a named `data-control` placeholder, passes the available values and its callback to the shared renderer, then updates its own axes and measurements. See [the interface notes](docs/interface.md) for the playback clock, keyboard conventions and browser checks.

For a production build and local preview, use `npm run build` and `npm run preview`. Serve the resulting `dist/` directory over HTTP. The [Vite build](vite.config.js) bundles related JSON inputs into a single versioned file. The individual [data files](public/data) remain available for inspection and download. The map loads [radar and infrared scans](src/scans.js) on demand and retains them for the current session. A failed weather request can be retried without restarting the replay.

Pushing to `main` triggers the GitHub-connected Cloudflare Pages project `learjet-60`. Pages runs `npm run build` at the repository root and publishes `dist/` to both custom domains and [learjet-60.pages.dev](https://learjet-60.pages.dev/). No additional deploy job or token is needed.

After a deployment completes, run `node scripts/verify-pages.mjs` from the matching local build. It checks that the new homepage has reached all three hosts before requesting the versioned files, then verifies every published file against the build. The dashboard uses URL fragments for navigation. [A custom 404 page](public/404.html) keeps a missing script from returning the homepage during a rollout. If a file for the 3D view or a panel is still missing, the page [asks for it again](src/loadModule.js) for about four seconds. For the 3D view or the map, it then reloads once with the same view and time. If that also fails, the map opens and says that the 3D view did not load. [Cloudflare documents how this works](https://developers.cloudflare.com/pages/configuration/serving-pages/).

For optional browser checks, build first. The local `--radio` and `--film` checks simulate media failures. Use `node scripts/visual.mjs --film-stream` or `node scripts/live.mjs --film-stream` to check seeking, captions and the automatic ATC skip on the real film with muted output. `node scripts/visual.mjs --radio-stream` and `node scripts/live.mjs --radio-stream` each exercise the reviewed recording with muted output and require network access. The default uses an installed Google Chrome. For WebKit, install the matching browser with `npx playwright-core install webkit` and add `--webkit`. The visual tests start an isolated loopback preview and save screenshots in `/tmp`.

```sh
node scripts/accessibility.mjs
node scripts/visual.mjs --forms --layers --guide --analysis-load --scans
node scripts/visual.mjs --impact --cockpit --roadside --study --radio --film
node scripts/visual.mjs --compare --guide
node scripts/visual.mjs --questions --history --nearby --guidance --duration --order --visible --change --plate --lanes --anchors --framing --surveys --fixes
node scripts/visual.mjs --optical --export
node scripts/visual.mjs --plan --nogl --glreset --pairmap
node scripts/visual.mjs --releases --jet --ranges --cuts
node scripts/visual.mjs --webkit --flow
node scripts/visual.mjs --groups --releases --locator
node scripts/visual.mjs --areas --nogl
node scripts/visual.mjs --relief
node scripts/visual.mjs --crest --pressure --capability --airport --energy --lift --pitch --estimate --bank --descent-profile --split --turning --wind-fit
node scripts/visual.mjs --mrms --radar --echo-area
node scripts/visual.mjs --exposure --anchors --fixes
node scripts/visual.mjs --delivery --weather-parts --echo
node scripts/terrain_smoke.mjs
```

After Pages deploys, `node scripts/live.mjs` and `node scripts/live.mjs --webkit` check both production addresses, their matching scripts, data and controls.

## Rebuild the data separately

The optional research pipeline uses Python 3.12, the [requirements file](scripts/requirements.txt), curl, Node, a C++17 compiler and a little-endian host. The map registration also uses Poppler. Large external archives can change. Preserve the checked-in files if exact reproducibility matters. Reprocessing writes to `public/`. The general cache defaults to `.cache/` and honours `LJ_CACHE`. The terrain pipeline uses `LJ_TERRAIN_CACHE`.

```sh
python3.12 -m venv .cache/venv
source .cache/venv/bin/activate
python -m pip install -r scripts/requirements.txt
python scripts/fetch.py
python scripts/maps.py
python scripts/recovery_views.py
python scripts/recovery_detail.py
python scripts/weather.py
python scripts/nearby_flights.py --download
python scripts/turbulence_guidance.py
python scripts/mrms.py --download
python scripts/mrms.py
python scripts/radar_times.py
python scripts/compare.py
python scripts/flash_archive.py
python scripts/lightning_path.py
python scripts/hrdata.py
python scripts/local_air.py
python scripts/export_drift.py
python scripts/elevator_check.py
python scripts/elevator_limits.py
python scripts/parent_check.py
python scripts/separation_speed.py
python scripts/beam_check.py
python scripts/local_sweeps.py
python scripts/wind_check.py
python scripts/wind_check.py --context
python scripts/forecast_field.py
python scripts/forecast_check.py
python scripts/group_releases.py
python scripts/forecast_bound.py
python scripts/changing_drag.py
python scripts/changing_drag_bound.py --verify
python scripts/site_height.py
python scripts/pressure_check.py
python scripts/glide_check.py
python scripts/glide_sensitivity.py
python scripts/glide_check.py --radar
python scripts/glide_duration.py
python scripts/plate_glide.py
python scripts/plate_replay.py
python scripts/turning_glide.py
python scripts/wind_replay.py
python scripts/elevator_split.py
python scripts/release_fixes.py
python scripts/separation.py
python scripts/cloud_data.py
python scripts/visible_clouds.py
python scripts/load_check.py
python scripts/motion_change.py
python scripts/descent_profile.py
python scripts/energy_check.py
python scripts/bank_check.py --check
python scripts/climb_check.py
python scripts/climb_performance.py
npm test
```

Use `node scripts/pose_check.mjs` to check the bank model against withheld observations. The [FAA records review](docs/elevator-records.md) is a separate check. Run `python3 scripts/elevator_records.py --directory PATH` with annual files in that folder, or `python3 scripts/elevator_records.py --download` to compare the current annual archives (about 1 GB).

The [direct height comparison](docs/height-mode.md) has an additional check. With the granular CSV cached and Chrome installed, run `node scripts/height_mode.mjs --check` to compare the public RealTraffic viewer with the saved summary. The production dashboard makes no live requests to that service.

Use the separate [map registration instructions](docs/recovery-map.md#reproduce-the-measurement) for the Figure 4 JPEG and [terrain instructions](docs/terrain.md#reproducing-the-data) for elevation, aerial exports, lidar and buildings. The weather observations are a curated [archive](public/data/observations.json) with source URLs and [selection notes](docs/weather-observations.md). The published event log and aircraft surfaces were interpreted manually from the cited sources.

## Data and reuse

- [adsb.lol](https://www.adsb.lol/docs/open-data/historical) supplied the [1 November archive](https://github.com/adsblol/globe_history_2026/releases/tag/v2026.11.01-planes-readsb-prod-0), aircraft A9AB17. The original trace and derived flight database are available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- [Flightradar24](https://www.flightradar24.com/blog/flight-tracking-news/major-incident/learjet-60-crashes-near-west-palm-beach-florida/) supplied a separate comparison. This project distributes aggregate results and links to the original downloads.
- Weather sources include NOAA HRRR, GOES-18 and GOES-19 GLM, GOES-19 ABI, KAMX and KMLB NEXRAD, TDJT terminal radar and the Iowa Environmental Mesonet. Geographic sources include USGS 3DEP, USDA NAIP, Natural Earth, the British Geological Survey World Magnetic Model and Palm Beach County GIS imagery and footprints. See the linked methods for product dates, terms and limitations. The county supplies its data as is. Aerial images show survey conditions.
- [N722BD in Sint Maarten](https://commons.wikimedia.org/wiki/File:N722BD_Sint_Maarten_(1).jpg) © Mike Illien, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), unchanged 960 px Wikimedia thumbnail.
- [Third-party notices](public/third-party-notices.txt) cover bundled JavaScript, icons and fonts, including Nuxt UI, Vue and STIX Two Math. Refresh them with `node scripts/notices.mjs` after dependency upgrades.
