# The short gap between the archive and ground level

[Move the marker through the gap](https://learjet60.danroy.uk/#view=analysis&section=gap). The purpose is to check the geometry of two different sources. **No point after the final fix has been measured in this reconstruction.** The flight replay, CSV and GeoJSON end the aircraft track at the last archived fix. The separate study projects a reference point only to the surveyed site elevation.

## Height and position

The last [adsb.lol entry](../public/data/a9ab17.json) at 17:49:32.75 UTC gives 26.632675° N, 80.112674° W and 325 ft geometric height. Relative to the [NTSB site coordinate](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf), the offset is about 40.1 m east and 17.5 m south, or 43.8 m horizontally. The chord toward the site points about 294° true. The last recorded ground track is 289.9° true at 238.2 kt.

The [FAA explains geometric altitude](https://www.faa.gov/air_traffic/technology/equipadsb/resources/faq) as height above an ellipsoid. A simple subtraction of the road's height above a sea-level datum from 325 ft would mix reference surfaces.

1. The [USGS road cell](terrain.md) is 5.18 m NAVD88 at the site coordinate.
2. The [NOAA VDatum service](https://vdatum.noaa.gov/docs/services.html) converts it to −22.515 m ellipsoidal height using GEOID18 and a local NAD83(2011) source at epoch 2010.0. We use ITRF2014 at epoch 2026.83 as a metre-scale proxy for WGS 84. The [NGA describes the alignment](https://earth-info.nga.mil/?action=wgs84&dir=wgs84). We keep the NTSB latitude and longitude as the horizontal origin, using the conversion only to estimate the local vertical reference. See the [query and result](../public/data/site-height.json). The quoted conversion uncertainty covers neither the airborne record nor the choice of road cell.
3. The last height estimate is 325 × 0.3048 − (−22.515) = 121.575 m above site elevation. We describe this as **about 122 m**. The larger replay scene and preceding trajectory solver use the regional approximation (325 + 93 − 17) × 0.3048 = 122.225 m. The 0.65 m difference is small compared with a 25 ft step in the archive.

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
