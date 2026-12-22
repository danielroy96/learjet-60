# What GOES-19 saw in daylight over Greenacres

N722BD · 1 November 2026 · All times UTC

[Compare all four images](https://learjet60.danroy.uk/#view=analysis&section=visible). [See the visible layer at the climb crest](https://learjet60.danroy.uk/#view=weather&layer=visible&range=1&t=64094.95&visibleHeight=14700) or [compare the following scan](https://learjet60.danroy.uk/#view=weather&layer=visible&range=1&t=64094.95&visibleHeight=14700&visibleFrame=3).

**The scan spanning the crest shows a broad, bright cloud cover.** The next scan shows more local variation in brightness near the apparent position of the cloud tops above the crest. It began over three minutes after the jet reached its local high. The later feature cannot be dated back to the upset.

[Band 2](https://www.star.nesdis.noaa.gov/GOES/documents/ABIQuickGuide_Band02.pdf) records sunlight reflected at a wavelength of 0.64 µm. Each greyscale image uses this one visible red channel, with the same contrast curve across all four scans. It has no colour information from the other bands. Brightness depends on illumination and the reflecting material. Thick clouds hide lower layers and the ground. The image cannot establish what the crew saw, whether ice accumulated, or the air motion at flight level.

## When did the satellite look?

The aircraft reached its [local geometric high](../public/data/a9ab17.json) at **17:48:14.95**. The [NOAA scan mode](https://www.star.nesdis.noaa.gov/atmospheric-composition-training/satellite_data_abi_scan_modes.php) collects a continental image every five minutes, each over about 157 seconds. Whole-sector start and end times come from the files. [NOAA’s algorithm description, section 5.2](https://www.star.nesdis.noaa.gov/goesr/documents/ATBDs/Enterprise/ATBD_Enterprise_Cloud_and_Moisture_Imagery_Product_v4_2021-01-13.pdf#page=48) explains why there is no exact time for each pixel. The automatic replay switches at scan start. A displayed image can include observations made after the replay clock.

| Continental scan | File created | Usable native pixels | Local image | NOAA input |
|---|---|---:|---|---|
| 17:36:17.6–17:38:54.9 | 17:38:59.3 | 60,710 | [17:36](../public/visible/1736.png) | [NetCDF](https://noaa-goes19.s3.amazonaws.com/ABI-L2-CMIPC/2026/305/17/OR_ABI-L2-CMIPC-M6C02_G19_s20263051736176_e20263051738549_c20263051738593.nc) |
| 17:41:17.6–17:43:54.9 | 17:43:59.5 | 60,710 | [17:41](../public/visible/1741.png) | [NetCDF](https://noaa-goes19.s3.amazonaws.com/ABI-L2-CMIPC/2026/305/17/OR_ABI-L2-CMIPC-M6C02_G19_s20263051741176_e20263051743549_c20263051743595.nc) |
| 17:46:17.6–17:48:54.9 | 17:48:59.3 | 60,710 | [17:46](../public/visible/1746.png) | [NetCDF](https://noaa-goes19.s3.amazonaws.com/ABI-L2-CMIPC/2026/305/17/OR_ABI-L2-CMIPC-M6C02_G19_s20263051746176_e20263051748549_c20263051748593.nc) |
| 17:51:17.6–17:53:55.0 | 17:53:59.2 | 60,705 | [17:51](../public/visible/1751.png) | [NetCDF](https://noaa-goes19.s3.amazonaws.com/ABI-L2-CMIPC/2026/305/17/OR_ABI-L2-CMIPC-M6C02_G19_s20263051751176_e20263051753550_c20263051753592.nc) |

Neither faster regional sector covered Florida at 17:48. The [first](https://noaa-goes19.s3.amazonaws.com/ABI-L2-CMIPM/2026/305/17/OR_ABI-L2-CMIPM1-M6C02_G19_s20263051748255_e20263051748313_c20263051748345.nc) extended south only to 32.27° N. The [second](https://noaa-goes19.s3.amazonaws.com/ABI-L2-CMIPM/2026/305/17/OR_ABI-L2-CMIPM2-M6C02_G19_s20263051748555_e20263051749013_c20263051749052.nc) reached north only to 3.27° N.

## Reading the two maps

The inset in Weather keeps the uncorrected image. The orange point marks the flight’s ground position at the selected time. The cyan point shows the apparent position of a cloud directly above that location at the chosen height. The large map samples those apparent positions across the whole image, shifting high cloud back towards its assumed location. It is a surface overlay. The cloud height is an assumption for this entire layer. At zero height the maps coincide. The [volumetric cloud effect](cloud-render.md) in Follow uses the separate HRRR model.

**Follow clock** selects the last of these four scans that had started by the replay time. The data files can have later creation times. The app displays the scan interval and makes no claim of real-time availability. Selecting a fixed scan keeps it in view while changing the aircraft clock. The final frame is labelled as following the accident.

The [browser calculation](../src/visible.js) casts a ray from the satellite through a point at the chosen height and intersects it with the reference ellipsoid. It interpolates source coordinates within 16-pixel squares and picks the closest display cell. Missing and out-of-bounds pixels remain transparent. [Tests](../tests/visibleUi.test.js) check the exact projections at the high point, 4,324 display positions at each height and the scan timing rules. Circles in the image comparison use a local scale approximation. The statistics use native pixel centres.

## Why move the cloud layer?

The [ABI fixed grid](https://www.star.nesdis.noaa.gov/atmospheric-composition-training/satellite_data_goes_imager_projection.php) locates each line of sight where it meets the reference ellipsoid. A high cloud intercepts the ray sooner. This [parallax](https://repository.library.noaa.gov/view/noaa/52613) makes a cloud directly above the jet appear north-northwest of its ground track. The original images retain the surface coordinates. The height control moves the image on the map by tracing each ray back to a chosen height. It leaves the aircraft position unchanged. A single assumed height cannot align clouds at multiple heights and the ground at once.

At 26.708450° N, 80.206466° W the following positions use the nominal grid geometry. Pixel coordinates start at zero at the northwest pixel centre.

| Height assumed | Apparent latitude | Apparent longitude | Display column, row | Horizontal displacement |
|---|---:|---:|---:|---:|
| Reference surface | 26.70845° | −80.20647° | 477.59, 209.77 | 0 km |
| 11.4 km, approximate aircraft height | 26.77080° | −80.22056° | 471.71, 180.80 | 7.05 km |
| 14.7 km, illustrative cloud top | 26.78887° | −80.22465° | 470.00, 172.41 | 9.09 km |

The calculation uses the projection parameters in the files. The ellipsoid radii are 6,378,137 and 6,356,752.31414 m. The perspective point is 35,786,023 m above the equator at 75° W. In Earth-centred coordinates relative to that meridian, form the vector from the perspective point to the elevated position. Convert its direction to ABI scan angles and invert the geostationary projection at the surface. Repeating the geometry at the satellite’s nominal orbital longitude of 75.2° W moves the 11.4 km estimate by 54 m and the 14.7 km estimate by 70 m. These sensitivity checks do not account for uncertainty in cloud height or motion.

## How much did the image change?

The [separate cloud study](cloud-data.md) found a median top height of 14.69 km near the crest during the 17:46 scan. Holding 14.7 km fixed for comparison, we sampled the same 256 original pixel centres within 5 km of the apparent position in every scan. All passed the quality check. Values are the dimensionless [NOAA reflectance factor](https://www.star.nesdis.noaa.gov/goesr/product_cp_imagery.php) before display adjustment.

| Scan start | 10th percentile | Median | 90th percentile | Width of middle 80% |
|---|---:|---:|---:|---:|
| 17:36 | 0.668 | 0.699 | 0.735 | 0.067 |
| 17:41 | 0.663 | 0.690 | 0.718 | 0.055 |
| 17:46 | 0.644 | 0.684 | 0.720 | 0.076 |
| 17:51 | 0.627 | 0.693 | 0.773 | 0.146 |

The width nearly doubled around that point between the last two scans. Expanding the radius to 15 km reduces the difference to 0.071 versus 0.074. Using a 5 km radius around the unshifted ground position reverses the change, from 0.066 to 0.054. The comparison is sensitive to the chosen location and area. It describes the brightness pattern at fixed coordinates. Wind can carry different parts of a cloud through the area, and shadows or cloud development can change the pattern.

## Data and checks

Run `python scripts/visible_clouds.py` from the repository root with the [project dependencies](../scripts/requirements.txt). The [processor](../scripts/visible_clouds.py) fetches 271.2 MB from the [NOAA archive](https://registry.opendata.aws/noaa-goes/), caches the inputs in `LJ_CACHE` and checks their SHA-256 digests. It checks platform, band, sector, fixed grid, time bounds and data quality. The [manifest](../public/data/visible-clouds.json) contains the source links, hashes, scan times in seconds since midnight UTC, geometry, pixel counts and area statistics.

- The 640 × 512 [Weather grid](../scripts/weather.py) spans 81.35° W to 79.82° W and 27.16° N to 26.06° N, with the endpoints at pixel centres. Each display point uses the nearest coordinate on the original 10,000 × 6,000 scan grid. Neighbouring native centres near the crest are about 515 m apart across columns and 600 m across rows. The 500 m figure applies directly below the satellite.
- There are 60,712 distinct source pixels in each local frame. Only flag 0 is accepted. The rejected source pixels all have quality flag 2, out of range. Repeated display samples make 12, 12, 10 and 39 output pixels transparent. The files store 8-bit grey and alpha. We linearly map reflectance factors 0, 0.45, 0.82 and 1.30 to grey levels 0, 26, 238 and 255, rounding after interpolation.
- At each assumed height, `crestReflectance` uses the nearest original pixel. `displayReflectance` first rounds to a Weather grid point. At 12 km those choices differ by one native column. Area statistics count unique native centres using WGS84 ground distances, excluding any rejected returns.
- Run `node --test tests/visibleClouds.test.js tests/visibleUi.test.js`. The [data tests](../tests/visibleClouds.test.js) decode the PNGs, independently map the complete output grid to native cells and verify the masks and brightness samples. The [display tests](../tests/visibleUi.test.js) compare the ray intersection against the projected positions and check the replay’s frame selection.
