# What did the weather radar see near the altitude of the jet?

[Explore the 3D section](https://learjet60.danroy.uk/#view=weather&cam=orbit&layer=mrms&t=64094.95) · N722BD · 1 November 2026 · UTC in this note

**The strongest echoes near the top of the climb were well below the aircraft.** At 17:48:14.95 the geometric altitude was 37,325 ft, approximately 11.41 km above mean sea level. In the nearest NOAA Multi-Radar Multi-Sensor (MRMS) volume, the nearest grid column reached 49.5 dBZ at heights from 3.5 to 4.5 km. It gave 27 dBZ at 11 km and 20.5 dBZ at 12 km. The 11 km values across the surrounding 3 × 3 cells ranged from 22.5 to 27.5 dBZ. These fields describe reflected radar energy. They cannot measure the gust, precipitation type at the jet, ice accumulation or structural loading.

## Comparing the same geographic cell

The aircraft’s local geometric high occurred at 26.708450° N, 80.206466° W. The nearest grid centre is 26.705° N, 80.205° W, about 409 m away. This comparison keeps the cell fixed and changes the radar volume. It does not follow a parcel of air.

| Product stamp, UTC | Return at 11 km | 18 dBZ echo top | 30 dBZ echo top | Highest return |
| --- | ---: | ---: | ---: | ---: |
| 17:38:39 | 12 dBZ | 7.000 km | 3.500 km | 40 dBZ |
| 17:40:40 | 13.5 dBZ | 8.250 km | 5.125 km | 42 dBZ |
| 17:42:40 | 13.5 dBZ | 8.500 km | 5.200 km | 44.5 dBZ |
| 17:44:36 | 13.5 dBZ | 8.750 km | 5.583 km | 46.5 dBZ |
| [17:46:37](https://learjet60.danroy.uk/#view=weather&cam=orbit&layer=mrms&t=64094.95&mosaicFrame=4) | 16.5 dBZ | 10.786 km | 8.929 km | 49 dBZ |
| [17:48:37](https://learjet60.danroy.uk/#view=weather&cam=orbit&layer=mrms&t=64094.95&mosaicFrame=5) | 27 dBZ | 12.714 km | 10.500 km | 49.5 dBZ |
| 17:50:38–43 | 27 dBZ | 12.714 km | 10.500 km | 45 dBZ |

The highest altitude of the 18 dBZ echo changed from below to above the aircraft’s crest altitude between the two highlighted mosaics. The first product stamp preceded passage by 97.95 s and the next followed by 22.05 s. **The two stamps cannot locate a crossing in time.** Weather motion, changes in intensity, sampling, interpolation and the reuse of older rays can change the product. An echo top is a threshold in the radar field. The visible cloud boundary can be elsewhere. The decimals identify product values and exceed their physical resolution.

[NOAA’s training material](https://training.weather.gov/wdtd/courses/rac/documentation/rac24-mrms.pdf) explains how the 3D reflectivity grid is assembled from scans taken at different times and how latency and quality control affect the result. The mosaic may use the same scans as the [Miami and Melbourne comparison](beam-check.md). The product timestamp gives neither the time a particular ray passed the jet nor when that information could have been available to the pilots.

## Reading the controls

- **Volume** chooses the nearest product time or holds one product while the jet moves. The automatic setting can select a time after the clock. For the final product its 36 grids have stamps five seconds apart. We use the earliest for automatic selection and the actual selected level stamp for its displayed offset.
- **Map level** follows the nearest of 33 constant heights from 0.5 to 19 km MSL or stays at a fixed height. This is a plan projection onto the map. Below 0.5 km the closest layer stays at 0.5 km, with the mismatch called out. A coarse radar grid cannot locate hazardous air at an airframe.
- **Profile** shows the column at the plan position of the aircraft. The orange line is approximate aircraft height. The white outline is the selected grid level. A peak spanning several heights displays its lowest level. The 3 × 3 range uses available values in the central cell and its eight neighbours. The count excludes cells outside coverage and missing returns.
- **Vertical section** samples one selected volume at one-second geographic positions throughout the selected portion of the route. Every column uses that same volume. Echo bands extend to the midpoint between adjacent levels, stopping at the first and last centres. Colours on the map and section start at 10 dBZ. Uncoloured regions can include weak or filtered returns. Grey hatching on the map and profile and grey shading on the time chart denote absent radar coverage.
- **3D radar** offers a vertical section or a surface for 18, 30, 40 or 50 dBZ. Thin stripes indicate 2 km steps above sea level. Drag to rotate. The white dot marks the nearest sampled grid centre at or above the selected threshold. Its height and return can differ from the map layer under the aircraft.
- The map is a regular latitude–longitude grid. The readouts use the original cell values. The aircraft comparison adds approximately 93 ft to geometric altitude for MSL. The chart subtracts that offset from the radar heights for display against the original GNSS line. The 3D section subtracts the 17 ft site elevation. The replay positions use the [same trace as the other studies](receiver-check.md).
- **Echo tops** display the separate MRMS 18, 30 and 50 dBZ products. A missing threshold is distinct from a radar with no coverage. At the final archived aircraft position, the nearest 0.5 km level is outside coverage in the closest volume.

## How close were the stronger returns?

[Rotate the 30 dBZ view](https://learjet60.danroy.uk/#view=weather&cam=orbit&layer=mrms&t=64094.95&echo=30). The white dot is the nearest qualifying cell centre anywhere within the loaded volume. The aircraft is placed using the track and estimated height above sea level. Distances are three-dimensional and include height. These readings describe one location at 17:48:14.95 UTC using the earlier and later product stamps.

| Volume | Threshold | Nearest return | Height | Plan distance | 3D distance |
| --- | ---: | ---: | ---: | ---: | ---: |
| 17:46:37 | 30 dBZ | 33 dBZ | 8.5 km | 0.4 km | 2.9 km |
| 17:48:37 | 30 dBZ | 33 dBZ | 10 km | 0.4 km | 1.5 km |
| 17:48:37 | 40 dBZ | 41 dBZ | 8 km | 0.4 km | 3.4 km |
| 17:48:37 | 50 dBZ | 50.5 dBZ | 5.5 km | 1.5 km | 6.1 km |

The 30 dBZ sample is above the strongest return in the local column but still below the aircraft’s height. The 17:48:37 product came later than the aircraft. Changing coverage, asynchronous scans, storm development and movement all affect the apparent distance. Horizontal grid spacing here is about 1 km and vertical spacing reaches 1 km at flight height. The dot can lie inside the drawn surface. Even if an aircraft is inside a strong echo, the nearest grid centre may be some distance away. These distances do not measure clearance or encounters with a cloud, hail or turbulence.

The [surface renderer](../src/echoMesh.js) uses the topology tables from [Three.js Marching Cubes](https://threejs.org/docs/pages/MarchingCubes.html). It interpolates in dBZ along the edges between eight valid grid centres with the native uneven vertical spacing. Cubes containing missing values or the no-return flag are omitted, leaving gaps. The shading is illustrative. This is an interpolated display of the NOAA grids. The separate NOAA echo-top products use their own method. The [distance calculation](../src/mrms.js) works on the original cell values. [Tests](../tests/echo.test.js) compare it with an exhaustive search and test the geometry on synthetic data.

## Reproduction and checks

Use [NOAA’s AWS archive](https://registry.opendata.aws/noaa-mrms-pds/) and [NSSL’s operational GRIB tables](https://www.nssl.noaa.gov/projects/mrms/operational/tables.php). From the project root, run `python scripts/mrms.py --download`, then `python scripts/mrms.py` in the analysis environment. The first command caches the 252 compressed inputs, about 216 MB, in `$LJ_CACHE/ljmrms` or `.cache/ljmrms`. The [manifest](../public/mrms/sources.json) contains the archive base, object names, byte counts and SHA-256 digests. The [extractor](../scripts/mrms.py) checks dates, timestamps, levels, scanning order, grid geometry, product codes and value precision.

The land area and nearby Atlantic are cropped to columns 4865–5017 and rows 2784–2893 of the national grid, zero-based and inclusive. Each file in [the frame index](../public/data/mrms.json) is gzip compressed. On decoding, the array has dimensions 36 × 110 × 153, signed 16-bit little-endian, north to south and west to east. Pixel centres start at 27.155° N and 81.345° W with a spacing of 0.01°. Field timestamps are seconds after UTC midnight.

- Layers 0–32 hold MergedReflectivityQC, GRIB discipline 209, category 9, parameter 0, in tenths of a dBZ. Codes −990 and −9990 mean missing and no coverage.
- Layers 33–35 hold EchoTop_18, EchoTop_30 and EchoTop_50, category 3, parameters 44–46, in metres MSL. Codes −1000 and −3000 mean missing and no coverage.
- [Tests](../tests/mrms.test.js) check the cropped grid coordinates, hashes, all original filenames, reference cells and rendering conventions. The application loads individual frames on demand.

## What did the radar see near each possible separation?

Open [the weather timeline](https://learjet60.danroy.uk/#view=weather&cam=orbit&layer=mrms&release=1) or select **Radar** on a numbered marker in Flight replay. In Weather, **+ Parts** toggles the numbers. Select a row under **Radar near modelled separations** to move the aircraft and set the map to the nearest height. The table uses the currently displayed volume, even if its time is fixed and the map layer has been set to a different height.

Here the default model fits each recovery group separately. All eight use the 17:48:37 UTC volume. The grid times precede the modelled releases by 31.5 to 49.5 seconds. The nine-cell range describes nearby grid points at the chosen height.

| Recovery group | Modelled UTC | Level, km MSL | dBZ | Nearby dBZ |
| --- | --- | ---: | ---: | ---: |
| 1 · Mid left elevator | 17:49:08.50 | 6.5 | 17 | 17–18 |
| 5 · Outboard left elevator | 17:49:10.25 | 6 | 17.5 | 17.5–18.5 |
| 2 | 17:49:16.50 | 4.5 | 20 | 18.5–23 |
| 4 | 17:49:18.25 | 4 | 21 | 19.5–24.5 |
| 3 | 17:49:18.75 | 4 | 21 | 19.5–24.5 |
| 8 | 17:49:26.00 | 2 | 22.5 | 20–26 |
| 6 | 17:49:26.25 | 2 | 22.5 | 20–26 |
| 7 | 17:49:26.50 | 2 | 22.5 | 20–26 |

Several groups occupy the same radar cell at the same grid level. The identical values cannot be used to infer common release times. In the [shared late elevator case](https://learjet60.danroy.uk/#view=weather&layer=mrms&run=latePair&release=5&utc=1) both pieces leave at 17:49:09.50 with 17.5 dBZ at the nearest level. The [early case](https://learjet60.danroy.uk/#view=weather&layer=mrms&run=earlyPair&release=5&utc=1) uses the climb high point with 27 dBZ. These are different positions, heights and offsets from the radar clock. A weaker return gives no assurance of benign air or lower airframe loads. Radar cannot date the separation or resolve which came first.
