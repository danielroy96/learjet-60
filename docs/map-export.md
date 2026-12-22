# Map data

Choose **Sources → Download map data** or open the link below a [fragment trial](https://learjet60.danroy.uk/#view=fragments&release=1). Choose the layers and flight interval, then download the GeoJSON file. A local export is generated from the same inputs as the replay. Changing the trial in Fragments changes the model layer. A simultaneous release produces two separate features at the same position.

## Comparing all the groups

[Map all 8](https://learjet60.danroy.uk/#view=fragments&cam=map&mapAll=1&partSpan=fit&release=1) connects the clock to the same coordinates that appear in the export. Cyan diamonds show the release positions in the chosen model. Gold rings show approximate recovery locations registered from the NTSB map. Numbers may move to keep the labels apart. Their leader lines return to the original positions. One diamond can represent multiple groups.

Choose either number in a pair to set the clock to the release. The bright trail follows the calculated motion as you scrub. The dashed continuation shows the model's future path. To compare its endpoint with the mapped location, select **Group only**, then **Compare landing**.

`release_to_recovery_m` is horizontal displacement in the replay's local coordinates from the simulated release to the approximate recovery point. `release_to_recovery_deg_true` gives the bearing from the former to the latter, clockwise from north. In the base run, groups 1 and 5 give about 4.92 km at 302° and 0.96 km at 198°. The two recovery locations stay fixed when a scenario moves the release points. These distances cannot identify a release time. The separate `landing_miss_m` compares the end of the calculation with the dot.

## Reading the map

- The file contains a GeoJSON FeatureCollection. Filter by `layer`, and within the site and model layers by `kind`. A GIS may present point, line and polygon features separately.
- Coordinates are WGS84 longitude and latitude in decimal degrees. Every geometry is two-dimensional. Numerical precision helps reproduce calculations. It cannot establish how accurately a position was observed or plotted.
- Absolute times are UTC on 1 November 2026. Subtract five hours for local EST. Numeric UTC seconds count from midnight. UTC strings are rounded to milliseconds. Satellite timestamps retain higher precision in `sec_utc`. [The last timestamp differs between sources](time-check.md).
- The time filter applies to aircraft observations, events and lightning. The model layer always contains all eight trajectories through their respective ground crossings. Recovery and impact features remain available for all periods.

## Layers

| Layer | Meaning |
|---|---|
| `route` | Line between archived [adsb.lol](https://github.com/adsblol/globe_history_2026/releases/tag/v2026.11.01-planes-readsb-prod-0) fixes within the chosen interval. The last vertex is the final archived position. There is no invented segment to the crater. |
| `fixes` | Up to 833 aircraft positions. `gnss_ft` is geometric height in feet above the ellipsoid, with a null where absent. `pressure_ft` is pressure altitude. Read the [data quality note](receiver-check.md) before using retained fields, including `last_nic`, `last_squawk` and the repeated 8,750 ft. |
| `ground` | 195 earlier surface reports at Austin. This option appears for the full flight. Gaps are left open. |
| `events` | The [NTSB chronology](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf) and track milestones. ATC points place the aircraft on the replay at the published time. The `resolution`, `position` and `gap_s` fields show the time precision, sampling method and interpolation interval. |
| `site` | One reported impact point, one approximate debris polygon and eight [recovery markers](recovery-map.md). The numbers are Figure 4 identifiers. Marker 5 refers to two pieces at one location. |
| `model` | Estimated `release`, `trajectory` and `landing` for each group. `release_basis` distinguishes a fixed-time experiment from a fit. `landing_miss_m` is the horizontal distance between model endpoint and recovery marker. Release time and drag can both be fitted to location. The miss alone cannot validate the model. |
| `flashes` | Up to 47 [optical flash centres](lightning.md). `jet_distance_m` uses the first detection. The closest constituent pixel has its own time and distance. The satellites can see the same flash. |

The model records `elapsed_s` and `path_above_site_m` as parallel arrays, one value per line vertex. The point features have a scalar `above_site_m`. Model heights are metres above the reference plane at the reported site. They are distinct from geometric ellipsoid height and pressure altitude. The [trajectory CSV](fragment-method.md) is also available from the download button below the Fragments timeline. GIS software can hide arrays on import.

In the [turning cases](turning-glide.md), `lift_tilt_deg` is the angle of the lift vector toward the fragment’s right from the upward normal to air-relative motion. Zero means no tilt. The fixed-bearing field is empty because the plane rotates with the local air path. The four pairs are `turnGlide`, `turnZero`, `turnPlus` and `turnLater`. The later example gives only the outer group a glide interval. The value `li` in `plate_shape` identifies the Li et al. ideal plate model.

For the [plate experiments](plate-glide.md), `beta_kg_m2` applies outside the lift interval. During lift use `beta_glide_kg_m2`. The model records the assumed shape, loading per unit area, angle of attack, alignment outside the glide and added drag coefficient. The GeoJSON and CSV exports preserve these inputs.

To compare predicted and reported locations, join `landing` to `recovery` using the integer `group` property. Both the prediction and the location used for fitting are shown. Groups 1 and 5 refer to the left elevator. Try the [later common release](https://learjet60.danroy.uk/#view=fragments&run=latePair&release=5) and the [early glide experiment](https://learjet60.danroy.uk/#view=fragments&run=glide15&release=5) and compare the required assumptions.

Flight data and derived flight database from [adsb.lol](https://www.adsb.lol/docs/open-data/historical) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Source and method links travel with the features and metadata. The [implementation](../src/mapExport.js) and [checks](../tests/mapExport.test.js) are available in this repository.
