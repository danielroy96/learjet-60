# Greenacres ground model

The site uses historical survey data. It shows where streets, buildings and vegetation stood around the reported impact point. Cars, shadows and surface conditions in the imagery belong to the aerial survey. The yellow area traces the approximate debris field in [NTSB preliminary report ERA27MA026, Figure 4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=6). Neither that boundary nor the crater symbol is a site survey.

## Sources

- [Palm Beach County OTI GIS, 2026 aerial photography](https://www.arcgis.com/home/item.html?id=da7ddb916edd4befb3c7cf0dd4c0c4c3) supplied the local and recovery-area textures. The county published the [map](https://www.arcgis.com/home/item.html?id=9360c5534fd24ff281a447ce273c6e19) on 6 July 2026. The [image service](https://gis.pbcgov.org/image/rest/services/Aerialphotgraphy_2026_WebMercator/ImageServer) has a nominal 0.1524 m pixel. The county supplies these data as is, with no warranty of accuracy or fitness for a particular use.
- [Palm Beach County GIS, Building Footprints](https://maps.co.palm-beach.fl.us/arcgis/rest/services/Ags/3/MapServer/51) supplied plan outlines, including manufactured homes. The layer does not give building heights. Its update dates can differ from both the imagery and LiDAR.
- [USGS 3DEP, 2025 Palm Beach County survey](https://www.fisheries.noaa.gov/inport/item/80560) supplied the half-metre bare-earth grids and airborne laser returns. Woolpert collected the survey between 16 April and 26 July 2025, in NAD83 (2011) UTM zone 17N, with NAVD88 heights in metres. Project `FL_PalmBeach_1_B25` covers this area. The four local tiles are `17RNK870450`, `17RNK870460`, `17RNK880450` and `17RNK880460`. USGS publishes [ground raster links](https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/OPR/Projects/FL_PalmBeach_B25/FL_PalmBeach_1_B25/0_file_download_links.txt) and [point cloud links](https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/LPC/Projects/FL_PalmBeach_B25/FL_PalmBeach_1_B25/0_file_download_links.txt).
- [USGS 3DEP dynamic elevation](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer) supplied a 28 km regional elevation grid. Its endpoint accepts a floating-point GeoTIFF export with the raster function set to None. The [USGS point query](https://epqs.nationalmap.gov/v1/json?x=-80.113077&y=26.632833&wkid=4326&units=Feet&includeDate=true) independently reads about 17 feet at the reference coordinate from the same national programme.

## Scale and coverage

The origin is 26.632833° N, 80.113077° W, the coordinate in the NTSB preliminary report. The corresponding 0.5 m terrain cell is 5.18 m above NAVD88. East maps to positive X, south to positive Z and elevation to positive Y. One world unit represents one kilometre in **every** direction. The same local approximation as the trajectory uses 99,584 metres per degree of longitude and 110,798 metres per degree of latitude. The survey grid uses a coordinate transformation into EPSG 6346 before sampling.

| Area | Working elevation spacing | Display texture spacing | Use |
| --- | ---: | ---: | --- |
| 28 km regional square | 87.5 m | USGS / USDA regional imagery | Wider geography |
| 16 km turn area | Regional interpolation | 5.33 m | Final turn and recovery map |
| Nine flight windows, 2.4–3.3 km across | 9.38–12.89 m | 1 m | Close views of estimated release positions and the final dive |
| 1.8 km neighbourhood | 5.63 m | 0.69 m | Buildings, trees and streets |
| Six 1.6 km surrounds | Regional interpolation | 1 m | Oblique views of outlying groups |
| Six 500 m recovery areas | 2 m | 0.25 m | Outlying groups 1–7 |
| 700 m impact area | 2.73 m | 0.20 m | Close-up of the reported impact area |
| 280 × 360 m road view | 1.09 × 1.41 m | 0.14 m | Turn lanes, median, shoulders and canal crossing |

The displayed 700 m grid ranges from 3.15 to 7.76 m NAVD88. The entire vertical range there is only about one quarter of the aircraft’s length. Most apparent depth at close range comes from structures, the canal and tree canopies. The low regional relief has no vertical exaggeration. Aerial imagery and approximate surfaces may have small horizontal and vertical alignment errors. The outer basemaps beyond the survey are geographic context.

## Terrain below the releases

In [the four seconds around group 1](https://learjet60.danroy.uk/#view=flight&partSpan=focus&cam=top&release=1), the aircraft and the ground are drawn at the same horizontal scale. The top view projects flight positions onto the map. In the oblique view, the aircraft retains its estimated height and the camera can look several kilometres beyond the release point. The terrain layer follows the part of the ground the camera is aimed at. The labelled inset is a separate enlarged view.

Nine [photographs and elevation windows](../public/data/flight-survey.json) cover specific sections of the route. Six lie below every four-second release segment in the 45 replay scenarios. The other three, to the west, north-west and south of the impact area, continue the detail across the ground in view during the final dive. A broader photograph covers the gaps. The county supplied the original JPEGs with one pixel per metre in the model coordinates. The USGS export uses a separate 513 × 513 floating-point grid per window. A Gaussian filter with standard deviation 0.8 source pixels precedes bilinear sampling at 257 × 257 mesh vertices, with the edge values extended to the boundary. This spacing describes the display mesh. The effective resolution of the elevation service can vary.

At close range the renderer chooses the frame that gives the central sightline the most room before reaching an edge. From the cockpit and the Follow camera, below about 5 km, it samples the ground across the whole view instead. It draws the frame under most of that ground and the one that best continues it. A new frame fades in over the old one once it has loaded. Wider views use the regional survey. Ground colour and relief do not enter the release or trajectory fits. The aerial photographs show the pre-accident landscape and cannot confirm where any fragment separated.

## Comparing the recovery areas

[Inspect group 5](https://learjet60.danroy.uk/#view=site&area=1&part=5&siteFit=1) or choose **Inspect recovery area** for any group. Six additional 500 m frames use the [same imagery as the part map](../scripts/recovery_detail.py). Groups 6 and 7 share one. Group 8 is covered by the main impact-area layer. Each new elevation mesh has 251 × 251 samples, in centimetres relative to the 5.18 m NAVD88 road cell. It uses bilinear interpolation of the 0.5 m bare-earth raster in [USGS survey FL_PalmBeach_1_B25](https://www.fisheries.noaa.gov/inport/item/80560/full-list). The [height readout](../public/data/recovery-height.json) uses the source raster directly at each approximate dot and on a 0.5 m lattice within 35 m. Tiles required for the extra meshes are 830500, 830510, 840500, 840510, 850480, 850490, 850510, 860460, 860480, 860490, 870460 and 890470 in grid 17RNK.

The [outer survey extraction](../scripts/recovery_terrain.py) uses 22 selections from 12 point-cloud files, each containing 58 chunks of 50,000 returns. That is 63.8 million records before removing noise, withheld points and data beyond the frames. Some chunks overlap the main survey. Treat the counts separately. Within each frame, a central square about 400 m wide contains modelled structures. The photo extends beyond those structures and blends into a wider 1.6 km aerial view.

| Recovery frame | Modelled roofs | Canopy clusters |
| --- | ---: | ---: |
| 1 | 4 | 176 |
| 2 | 14 | 553 |
| 3 | 27 | 555 |
| 4 | 112 | 499 |
| 5 | 49 | 374 |
| 6 and 7 | 63 | 302 |
| Total | 269 | 2,459 |

For frames 2–6 we used the same footprint checks and roof fitting as in the main neighbourhood, on the selected blocks. Many homes in frame 4 have a raised middle storey, which is drawn as a separate section. Four large rectangular roofs in frame 1 appear in the survey and orthophoto but have no matching footprint in the county response. We measured their shared orientation from the aerial image, about 8 m north per kilometre east. Within four manually selected windows, the method retains bright pixels above 175 on an 8-bit greyscale where laser returns are 6–19 m above bare ground. Each shape spans the central 99% of these pixels along its two axes. The middle 80% of height samples in each window span less than half a metre. The model uses those approximate rectangles and survey returns. Wall panels and loading bays illustrate scale. The locations of individual bays are unknown.

The white ring shows the radius of the [printed dot](recovery-map.md) at the current scale. Its outline is visible through objects as a graphical overlay. No positional confidence radius can be inferred from the symbol size. Nothing identifies a particular building, tree or property as a recovery location. Bare-ground heights at the dots range from 3.97 to 5.62 m NAVD88. Neither the recovery locations nor the soil surfaces establish first contact.

**Show projected landing** retains the east and north coordinates of the selected simulation. Its cyan marker is projected onto the displayed surface for horizontal comparison. The fall solver still stops at the common site elevation. No ground movement or obstruction by roofs, vegetation or wires was added. For a distant landing, the panel offers the part map so the fit remains at its own location.

## How the surfaces were inferred

1. Each compressed point-cloud file includes an index of spatially ordered blocks. The preprocessing script selects 58 complete blocks from each of four quadrants in each of four tiles. This reduces the duplicate flight-line coverage while retaining 46,382,399 returns after excluding withheld points and high and low noise. At least one sampled return lies in about 98.4% of the 1 m cells across the 2 km survey square. Gaps can occur over water, narrow structures and poorly sampled surfaces.
2. The highest return in each 1 m cell is compared with bare ground. The county outlines are checked against that surface without translating the map to force agreement. The script omits small, overlapping or boundary-crossing polygons and rejects poorly supported or ambiguous outlines. It keeps 1,813 county outlines. An outline needs returns over at least half its cells, with more than half rising at least 1.85 m. Trimmed interior heights and sampled vertices limit vegetation and rooftop equipment outliers.
   - The [roof fitter](../scripts/roof_shapes.py) then replaces those rough surfaces, using the complete point clouds instead of the sampled blocks. In half-metre cells it takes the last return of each pulse, which passes through most foliage. It fits flat, gabled and hipped shapes to each outline and keeps the measured surface where none of them agrees. Where a roof steps up to a second storey, it cuts the outline there and fits each section with its own walls. The typical difference from the returns is about 8 cm. Small blocks whose earlier height came from an overhanging branch are lowered to the roof beneath. It leaves out 26 small outlines whose returns are tall and show no level roof beneath, which leaves 1,787. The photograph shows tree crowns over most of them, and small sheds at three.
   - The county layer has no outlines for the high school north-west of the crater. The fitter traces 31 roof levels there from smooth raised areas in the laser returns and squares up their edges, for a total of 1,818 roofs, drawn as 1,971 sections. The photograph draws tall roofs slightly west of where they stand, so its colours are shifted by up to a few metres to match. The grandstand and some covered walks stay flat, as they did not give a clean outline. Wall colours and window bands at the school are illustrative.
3. Canopy estimates use peaks in the height field outside the building outlines, checked against colour in the county orthophoto. At least five cells within a 5 × 5 m window must be elevated by over 2.7 m. This removes many isolated posts. The nearest footprint limits crown width. The [canopy review](../scripts/canopy-review.mjs) then removes 151 clusters that the photograph shows on bare roofs, mostly at the school. The roof fitter drops more that stand on the new school roofs, along with 22 floodlight masts around the sports fields that had been read as palms. Those are now [drawn as masts](../src/floodlights.js) at their surveyed positions and heights, with generic lamps. Where the returns show a wide crown, a cluster takes its measured width, up to 5.6 m. The remaining 7,868 clusters are visual approximations. They can miss trees, split large crowns or include other elevated objects. Trunks, leaf shapes, wall finishes, doors and windows are illustrative. Individual species, building storeys, occupancy and conditions during the accident cannot be established from these meshes.
4. The road view uses a separate image export at near-native sampling. Its output pixel spacing does not increase the resolving power of the aerial survey. Visible trees in the median correspond to both aerial colour and elevated returns. Utility poles and signs near the crater are [placed from the dashcam recording](light-and-fire.md#poles-signs-and-cars). Six poles farther south are tracings from the orthophoto, with assumed heights. The sag of the wires is illustrative. No contact with these objects is inferred. An angle-dependent reflection follows low ground along the canal. It conveys the shape of the watercourse without asserting a water level on the accident date.
5. The map drapes imagery on the elevation meshes and blends layer edges. The recovery polygon follows the same local surface. The site-map ellipse illustrates the approximately 19 by 15 ft opening. The separate [end view](visual-evidence.md) uses the same dimensions on the county road grid, with illustrative damage and relief. The evidence layers are independent of any reconstruction of fragment motion. The renderer does not use the local scenery to infer a landing point or collision time.

## Rendering the neighbourhood

The [foliage model](../src/terrainFoliage.js) uses the surveyed canopy clusters as anchors. Each broad crown is built from seven overlapping clusters of tilted leaf sprays, darker where the clusters press together, and no two instances share an outline. The sprays carry leaves in pairs along short twigs, and their edges are smoothed. Under the thick cloud of the replay the crowns are lit evenly from above. Narrower crowns use curved fronds. Farther away, the geometry simplifies while retaining those anchors. The distinction is based on the shape of a cluster. It cannot identify a species.

**Photographs load ahead of use.** The [photo loader](../src/photoTexture.js) decodes aerial photographs away from the main thread. Shaders for new scenery are linked in the background, and photographs go to the graphics card one at a time before they are shown. This shortens the pauses when a descending view reaches more detailed ground.

**The survey pages have a plain hazy sky.** Their ground keeps the daylight of the aerial photographs, so an overcast sky above it would contradict the shadows on the ground. The replay and the roadside recording views keep the modelled cloud.

The [facade renderer](../src/terrainFacade.js) groups nearly straight sections of each outline before spacing the windows. This prevents artificial seams at survey vertices. The walls follow the footprint and fitted roof elevations. Pitched roofs overhang their walls by up to 36 cm, and flat ones stop behind a parapet of 28 or 60 cm. Those sizes are typical ones, since the survey does not resolve them. Broad or nearly flat roofs up to about 8 m high get the plain stucco, piers and shopfronts common along the road, facing Military Trail where it is close. Sign boards stay blank. Siding, openings, trim and the illustrative entrance on a long outer wall cannot establish actual building details.

A [contact shading layer](../src/terrainShade.js) follows those outlines and plants, adding soft darkening at their bases. The layer switches off with the 3D structures. Distant haze, light response and leaf colours help convey depth. They provide no measurement of visibility or the light during the accident. Atmospheric shading and level-of-detail changes do not enter any elevation sample, trajectory or recovery calculation.

## South Military Trail at close range

**The parked cars come from the aerial survey.** It was flown on another day, so they show the scale and usual use of the car parks and not who was there on 1 November. The [street plan](../src/streetPlan.json) holds 174 cars and 33 trailers traced near the crater. Farther out, 720 bays were traced by row, and the photograph decides which were occupied and in what colour. That gives 661 cars, along with 48 boats and 15 trailers. Beyond the site photograph, a [second script](../scripts/outer_cars.py) follows traced rows in the shopping plaza, school, apartment and shop car parks on the half-metre photograph, and finds 1,170 more. Some of those are uncertain, most of all in shade. Cars on private driveways out there stay flat, because the photograph cannot separate them reliably from sheds and shadows. The [vehicle models](../src/terrainVehicles.js) are generic shapes for each class: saloon, taller car, pickup, van, box truck, trailer and boat. They show no make or model. Lamps, glass, wheels and the soft shadow under each vehicle are illustrative. A car that is small on the screen uses a simpler body.

- **Replay, crater and roadside views:** the parked cars are shown. The nine cars that the survey caught on Military Trail are not, because they belong to the day of the photograph. The dashcam view adds [two generic cars](light-and-fire.md#poles-signs-and-cars) that followed the camera.
- **Natural-colour site view:** all of them are shown, including those on the road. Switching off 3D buildings removes them.

**Under cloud, the ground is drawn without what the sunny photograph left on it.** A [script](../scripts/street_surface.py) removes parked cars, sun shadows, tree crowns and roofs from the photograph. It fills each gap from the same kind of surface close by, so those patches are estimates. It also writes a map of the distance to the edge between paving and grass. The [surface renderer](../src/streetSurface.js) uses that map to draw a sharp edge, turf on one side and worn paving on the other. The grain, cracks, stains and thin soil line are illustrative. The survey pages keep the original photograph.

Between the homes west of the crater, trees and shadows hide most of the ground. The streets and driveways there are traced by hand, and the rest is drawn as yard. Edges under the trees are interpolated. In the half-metre photograph only the parked cars are covered, with the paving around them. Tree shadows remain there.

**Roofs keep their own colours but lose the trees and shadows.** For each building a [script](../scripts/roof_tones.py) finds one or two colours in the sunlit part of the roof. Under cloud, the [roof renderer](../src/terrainRoofs.js) keeps the photograph where it agrees with those colours and uses them elsewhere. A roof wholly in shade keeps its shaded tone. The sheets, seams and shingle courses are illustrative. The air conditioners on the two shop buildings beside the road stand where the photograph shows them, with a typical height.

**Bay lines, planting beds and wheel stops are traced.** Lines follow the visible rows in the photograph, with even spacing between the first and last. The 35 curbed beds have a typical curb 15 cm high, since the survey does not resolve it there. Small beds hidden by trees are interpolated.

The [road renderer](../src/terrainRoad.js) contains the coordinates used to retrace fine features that blur at a grazing camera angle. In the cached 2,800 × 3,600 image, pixel centres correspond to `east = (column + 0.5) / 10 − 130` and `south = (row + 0.5) / 10 − 170` metres. A lane line runs about 3.6 m west per 100 m south. Along the corrected cross-road axis `s = east + 0.036 × south`, bright stripes recur at roughly 2.02, 5.29, 16.54 and 19.81 m. Local brightness peaks along those stripes locate the paired dashes, about 3 m long at intervals near 12.2 m. Occlusions by trees, cars and shadows require interpolation. The renderer also follows the visible turn arrows, tapered medians, access gaps and shoulder edges.

The original half-metre elevation profiles show a change of roughly 10–15 cm at the outer curb lines and around the median. Narrow bevelled strips follow that relief where the coarser display grid smooths it away. Line widths, pavement grain, concrete joints, curb profiles and paint colours approximate the survey appearance. These features cannot establish individual tyre tracks, road conditions or the exact extent of impact damage.

## Reproducing the data

The built site serves compact assets from `public/terrain/` and makes no browser requests to the county or USGS. Reprocessing is optional. Use an isolated Python 3.12 environment with the repository requirements, plus rasterio, laspy, lazrs and Shapely 2.1 or later. The tested additional versions were rasterio 1.5.2, laspy 2.7.0 and lazrs 0.9.0. Run from the repository root.

```sh
python -m pip install -r scripts/requirements.txt rasterio laspy lazrs 'shapely>=2.1'
python scripts/terrain_fetch.py
python scripts/terrain_fetch.py --cloud
python scripts/terrain.py --ground
python scripts/flight_survey.py --publish
python scripts/terrain_features.py --refresh
python scripts/recovery_detail.py
python scripts/recovery_terrain_fetch.py
python scripts/recovery_terrain.py
python scripts/recovery_terrain_fetch.py --cloud
python scripts/recovery_terrain.py --cloud
node scripts/canopy-review.mjs
python scripts/roof_shapes.py main --school
python scripts/roof_shapes.py 2 3 4 5 6
python scripts/outer_cars.py
python scripts/street_surface.py
python scripts/roof_tones.py
```

The default cache is `.cache/terrain`. Set `LJ_TERRAIN_CACHE` to use another location. The cloud steps select about 257 MB of point blocks for the impact area and 357 MB for the additional frames. The cache reuses matching blocks. The roof fitter also needs the four complete local tiles, about 734 MB, saved in the cache as `870450.laz`, `870460.laz`, `880450.laz` and `880460.laz`. The original surveys remain outside the web build. External services can change, so a future regeneration may vary. Elevation buffers are signed little-endian centimetres relative to the reference cell. Building and canopy buffers use signed decimetres in plan and centimetres vertically, with canopy heights and radii in decimetres.

Run `node scripts/visual.mjs --relief` after `npm run build` to check every recovery frame, including low angles and the buildings toggle. Append `--webkit` for WebKit.

To exercise seven local camera and layer states after installing the Node dependencies, use `node scripts/terrain_smoke.mjs` with Chrome or `node scripts/terrain_smoke.mjs --webkit` with Playwright WebKit installed. The test uses a loopback server and writes screenshots into the system temporary directory under `ljterrain`.
