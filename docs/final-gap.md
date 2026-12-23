# The short gap between the archive and ground level

[Move the marker through the gap](https://learjet60.danroy.uk/#view=analysis&section=gap). The purpose is to check the geometry of two different sources. **No point after the final fix has been measured in this reconstruction.** The ADS-B track and its CSV and GeoJSON exports end at the last archived fix. The replay includes a short, explicitly modelled interval to first contact. The separate analysis below projects a reference point to the surveyed site elevation without forcing a match.

## Height and position

The last [adsb.lol entry](../public/data/a9ab17.json) at 17:49:32.75 UTC gives 26.632675° N, 80.112674° W and 325 ft geometric height. Relative to the [NTSB site coordinate](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf), the offset is about 40.1 m east and 17.5 m south, or 43.8 m horizontally. The chord toward the site points about 294° true. The last recorded ground track is 289.9° true at 238.2 kt.

The [FAA explains geometric altitude](https://www.faa.gov/air_traffic/technology/equipadsb/resources/faq) as height above an ellipsoid. A simple subtraction of the road's height above a sea-level datum from 325 ft would mix reference surfaces.

1. The [USGS road cell](terrain.md) is 5.18 m NAVD88 at the site coordinate.
2. The [NOAA VDatum service](https://vdatum.noaa.gov/docs/services.html) converts it to −22.515 m ellipsoidal height using GEOID18 and a local NAD83(2011) source at epoch 2010.0. We use ITRF2014 at epoch 2026.83 as a metre-scale proxy for WGS 84. The [NGA describes the alignment](https://earth-info.nga.mil/?action=wgs84&dir=wgs84). We keep the NTSB latitude and longitude as the horizontal origin, using the conversion only to estimate the local vertical reference. See the [query and result](../public/data/site-height.json). The quoted conversion uncertainty covers neither the airborne record nor the choice of road cell.
3. The last height estimate is 325 × 0.3048 − (−22.515) = 121.575 m above site elevation. We describe this as **about 122 m**. The larger replay scene and preceding trajectory solver use the regional approximation (325 + 93 − 17) × 0.3048 = 122.225 m. The 0.65 m difference is small compared with a 25 ft step in the archive.

## First contact in the replay

[Last observation](https://learjet60.danroy.uk/#view=flight&cam=follow&t=64172.75) · [Nose contact](https://learjet60.danroy.uk/#view=flight&cam=follow&t=64173.11&contact=1) · [Site after impact](https://n722bd.danroy.uk/#view=flight&cam=follow&t=64173.11)

Select **At contact** in the Flight replay inspection view to scrub the final 2 s. Select **Last fix** to position the slider at the archive boundary. The amber portion covers the recorded track and interpolation between fixes. Cyan identifies the [projection](https://learjet60.danroy.uk/#view=flight&cam=follow&t=64172.93&contact=1). With focus on the slider, the arrow keys advance or retreat by 0.01 s. This increment controls the presentation clock only.

The replay assumes that the reported aircraft position corresponds to the reference point in the [aircraft model](aircraft.md). With **Flight path**, the final orientation is held constant over the remaining interval. With **Modelled bank**, the aircraft turns from the last estimate, 59.2° right, to [66.1° right](visual-evidence.md#two-directions-at-the-site) with its nose along the projected path. That attitude agrees with the wing impression in the NTSB report. It is a constraint on the picture and not an estimate from the track. With either attitude option, the lowest part of the model is the nose, approximately 8.55 m below that reference point. This construction permits first contact while the reference point is still above the surface.

Let $h_0$ denote height above site elevation, $h_c$ the reference height at contact, and $w$ the magnitude of the mean vertical velocity over the last second of archived geometric heights. The nominal time to contact is

$$
\Delta t=\frac{h_0-h_c}{w}
=\frac{122.225\ \mathrm{m}-8.55\ \mathrm{m}}{314.96\ \mathrm{m\,s^{-1}}}
=0.361\ \mathrm{s}\approx 0.36\ \mathrm{s}.
$$

For local coordinates east, south and up in metres, the initial point is $\mathbf r_0=(40.13,17.51,122.22)$. The selected endpoint is $\mathbf r_c=(3.87,-2.36,8.55)$. This offsets the centre so that the model’s right wing meets the road along the [wing mark seen in aerial video](debris-field.md#measurements-from-above). The nose then arrives inside the crater, about 3.5 m from the report coordinate. For elapsed time $\tau$ over the rounded interval $T=0.36\ \mathrm{s}$, the display position is

$$
\mathbf r(\tau)=\mathbf r_0+\frac{\tau}{T}(\mathbf r_c-\mathbf r_0),
\qquad 0\leq\tau\leq T.
$$

The implied horizontal displacement is 41.35 m, or about 223 kt at 299° true, with a path 70.0° below horizontal. The last reported groundspeed and track were 238.2 kt and 289.9° true. The straight segment constrains the endpoint without enforcing velocity continuity. The change in displayed velocity provides no evidence of a manoeuvre. Neither the antenna position, body attitude nor first point of contact is known to this precision. The model clock reads approximately 17:49:33.11 UTC at contact. This is a presentation time on the archive clock.

The [mesh test](../tests/impact.test.js) compares transformed vertices with the elevation grid for both attitude settings. It checks internal geometry only. The view then carries on to the [crater](visual-evidence.md) without advancing the clock. During playback this is [one continuous shot](../src/arrival.js). The aircraft continues along the same line at the same speed until the road hides it, the finished crater opens outwards from the contact point over 0.16 s of replay time, and the camera draws back to watch the [fire](light-and-fire.md) for 8.4 s before it moves in to the crater over 3.4 s. The slower replay speeds apply to the first 0.6 s after contact. The clock then eases to real time. The dashcam view keeps to the path of that car. **The camera movements are a display choice.** The aircraft stays rigid and the opening time is a display choice. A separate clock then runs for 40 s while [modelled debris](debris-field.md) lands. The [fire](light-and-fire.md) follows a recording. The sequence of structural collapse is not modelled. Seeking to contact, or a system setting for reduced motion, shows the crater and the resting debris directly. The following free projections, the observations, the fragment calculations and the audio reference times remain independent of this display choice.

## Projecting a point

The cyan segment joins the last two archive positions, 0.45 s apart. We interpolate linearly between them. The dashed amber segment begins at the last fix. Its appearance does not imply an observed impact. The orthophoto is a historical [Palm Beach County survey](terrain.md). On the profile, positive distance runs forward along the horizontal path, with the same scale for height.

Let H be the estimated height above site elevation and D the positive average rate of descent over the selected trailing interval, using the geometric channel. Its earlier endpoint can be interpolated. We calculate the time to H = 0 as H / D under a constant descent rate. The gravity-only vertical test uses 2H / (D + √(D² + 2gH)), with g = 9.80665 m/s², following the [constant acceleration equations](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/ballistic-flight-equations/). No aerodynamic forces are estimated for that vertical test. Height offsets shift the whole geometric series equally so D stays unchanged. They do not represent an error bound.

We compare three horizontal motions over the projected interval.

- **Last speed and track** continues the final ground velocity vector.
- **Continue the turn** uses the same speed and the mean change in ground track per second over the selected interval. For arc length L and signed turn angle A in radians, the displacement has length L × sin(A/2)/(A/2), bearing halfway between the initial and final tracks. Use L at zero angle.
- **Recent positions** continues the velocity obtained from the horizontal displacement between the two interval endpoints.

| Trailing interval | Downward speed (m/s) | Time to site elevation (s) | Last vector offset (m) | Continued turn offset (m) | Recent positions offset (m) |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 s | 315 | 0.386 | 4.6 | 3.9 | 4.0 |
| 2 s | 295 | 0.412 | 7.3 | 6.9 | 8.3 |
| 2.5 s | 287 | 0.423 | 8.6 | 8.2 | 10.0 |
| 3 s | 284 | 0.429 | 9.3 | 8.9 | 11.1 |
| 5 s | 289 | 0.420 | 8.3 | 7.9 | 16.8 |

The table holds the vertical rate fixed and uses zero height offset. The default 2.5 s interval matches the available half of the replay's five-second window at the end of the trace. The endpoints were calculated without a target constraint. All three methods give horizontal displacements of a similar order to the distance remaining.

## Why this cannot assign an impact time

- The last available [integrity snapshot](receiver-check.md) shows NIC 0. The position, height and velocity fields can update at different times. At the last horizontal speed, only 0.1 s corresponds to 12.3 m. A shared position or timing error can affect multiple receivers.
- The last two geometric values alone imply an unusually large downward speed of about 389 m/s. Using the preceding one to five seconds smooths short update steps. No chosen interval gives the exact instantaneous velocity.
- The point reporting a position, the first structural contact and the site coordinate can all differ. The Learjet was about 18 m long. [Ground marks](visual-evidence.md) describe an inferred body heading. Ground track describes motion. Neither establishes the attitude of the jet at the last fix.
- The [9.25 s time discrepancy](time-check.md) compares two clock readings at 325 ft. It is not a measurement of time left in flight.

Run `python scripts/site_height.py` to repeat the NOAA request. The [calculation](../src/gap.js) runs locally. The [tests](../tests/site.test.js) check 150 settings including sign, trajectory continuity, turn radius, offsets and termination at the reference elevation.
