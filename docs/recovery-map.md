# Where are the eight recovery locations in Figure 4?

N722BD · Greenacres, Florida · 1 November 2026

**The two left elevator markers are about 5.55 km apart.** Matching the map to aerial imagery moves the middle section’s target about 108 m, mostly south, and the outboard target about 35 m southwest. The original scale-bar reading put them 5.62 km apart. Neither distance tells us when the pieces separated.

## Reading the map

We measured the small dot at the end of each leader in [NTSB Figure 4, page 6](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=6). The coordinate origin is the [reported impact position, page 7](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=7), 26.632833° N, 80.113077° W. The registered positions come from aligning the background imagery. The flight path, distances in the report and fragment simulations played no part in the fit.

Offsets are in the dashboard’s local coordinate system. Negative east means west. The last column gives the distance from the original scale-only estimate, calculated before rounding. Whole metres make the calculation reproducible. The report gives no surveyed coordinates for these groups.

| Group | Marker | Pixel x, y | East, m | North, m | Change, m |
|---|---|---:|---:|---:|---:|
| 1 | Left elevator, middle | 546.0, 275.0 | −2,604 | 5,538 | 108 |
| 2 | Delta fin skin | 331.6, 351.9 | −4,458 | 4,881 | 97 |
| 3 | Aileron skin | 558.0, 555.8 | −2,501 | 3,141 | 62 |
| 4 | Delta fin skin | 631.0, 580.9 | −1,870 | 2,926 | 58 |
| 5 | Left elevator, two outboard pieces | 997.6, 736.9 | 1,300 | 1,594 | 35 |
| 6 | Skin | 688.0, 863.4 | −1,378 | 513 | 10 |
| 7 | Right delta fin, lower skin | 690.2, 869.9 | −1,358 | 457 | 12 |
| 8 | Unidentified part | 825.1, 893.1 | −192 | 260 | 1 |

From the impact point, group 1 lies 3.80 statute miles away at 335° true. Group 5 is 1.28 miles away at 39° true. The distances agree with the preliminary report’s rounded 3.8 and 1.3 miles. The text describes group 5 as north-northeast. The plotted direction is closer to northeast. Group 2 measures 4.11 miles northwest, compared with about 4.2 miles for the distant right delta fin skin in the narrative. We retained the plotted locations.

## Do the north arrows and scale bars hold?

Both panels are effectively north-up. Their vertical axes differ from true north by about 0.02° on the overview and 0.03° on the inset. Their scales differ slightly by direction.

| Panel | Metres per pixel east / north at impact | Tick separation | Ground length from imagery | Label |
|---|---:|---:|---:|---:|
| Overview | 8.646 / 8.543 | 184.42 px | 1,594.5 m | 1 mile, 1,609.3 m |
| Inset | 1.216 / 1.204 | 148.72 px | 180.9 m | 600 ft, 182.9 m |

The original method used 185 pixels per mile in both directions, about 8.70 m per pixel. Group 1 is nearly 650 pixels north of the accident marker. A difference of 0.16 m per pixel accumulates to just over 100 m there. For a fixed simulated landing point, the change in miss distance cannot exceed the distance the target moved. A fresh search can still favour a different release time or drag setting.

## Impact and nearby debris

The overview impact dot at (846.72, 923.50) maps about 5.5 m west and 0.2 m south of the published coordinates. The independent inset dot at (972.95, 1265.48) maps about 4.2 m west and 1.8 m north. We keep the published origin. It lies inside the inset’s shaded outline, which spans roughly 607 m east–west and 359 m north–south.

The existing 18-vertex trace follows the yellow line closely. At 213 places along it we searched perpendicular to the trace for the strongest yellow border. The median difference was one inset pixel, the 95th percentile three pixels (about 3.6 m) and the largest ten pixels. Labels and leader lines can interfere. Registering the inset to the aerial view shifted the original vertices by at most 5.8 m. The shading represents the approximate area containing most wreckage. It cannot identify the resting place of any specific piece. We use it to [test a model of how the field formed](debris-field.md).

## How reliable is the alignment?

We compared the two panels separately with the [USGS aerial imagery](https://www.usgs.gov/faqs/what-are-urls-imagery-services-national-map-and-are-they-cached-or-dynamic) in the dashboard. The [overview](https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer/exportImage?bbox=-80.325,26.527,-80.005,26.813&bboxSR=4326&imageSR=3857&size=3600,3600&format=jpg&f=json) and [inset](https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer/exportImage?bbox=-80.123,26.625,-80.105,26.641&bboxSR=4326&imageSR=3857&size=2400,2400&format=jpg&f=json) service extents agree with the saved [bounds](../public/maps/bounds.json). The initial scales and impact dots only set the search windows.

We matched non-overlapping greyscale patches using local contrast, excluded patches touching the dots and kept correlations of at least 0.65. Every third qualifying match was reserved for checking. The table gives the 95th percentile distance between predicted and matched positions on those reserved patches.

| Panel | Fitting / reserved patches | One scale plus rotation | Affine, separate axes | Projective, allows perspective |
|---|---:|---:|---:|---:|
| Overview | 310 / 155 | 18.09 m | 4.81 m | 4.78 m |
| Inset | 151 / 76 | 2.30 m | 2.28 m | 2.21 m |

We chose the affine fit. Allowing perspective made little difference. Leaving out each quarter of the map in turn shifted the estimated marker positions by at most 2.2 m on the overview and the outline vertices by at most 0.7 m on the inset. Moving the initial search centres by up to four pixels per axis and changing the initial scales by up to 1% shifted results by less than 0.3 m in three additional trials.

These checks measure agreement between images. [USGS describes its NAIP imagery](https://www.usgs.gov/faqs/how-accurate-are-us-topo-maps-and-why-dont-they-have-accuracy-statement) as accurate to about 6 m or better. A one-pixel change in reading a dot moves a target about 9 m. The drawn dots themselves have radii of about 35 m on the ground. The precision with which investigators placed them is unknown. Treat differences of a few tens of metres with caution. There is no defensible confidence interval for the original recoveries from the graphic alone.

## Reproduce the measurement

Use the [preliminary report](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf), the project’s [Python dependencies](../scripts/requirements.txt) and Poppler. From the repository root, extract the JPEG without resizing it. The [script](../scripts/check_recovery.py) checks its digest, fits the maps and writes [the measurements](../public/data/recovery-check.json).

```sh
pdfimages -f 6 -l 6 -j report.pdf /tmp/recov
python scripts/check_recovery.py /tmp/recov-000.jpg
python scripts/recovery_views.py
```

The second Python script downloads two unchanged north-up USGS / USDA NAIP reference images. Each frame spans 1,000 × 757 m centred on a registered elevator dot. These additional layers provide context when zooming in the [three-path comparison](https://learjet60.danroy.uk/#view=analysis&section=elevator&pairZoom=1). They do not contribute to fitting the dots. The circle in that view shows the approximate size of the printed marker and carries no statistical interpretation.

The original JPEG is 1,300 × 1,460 pixels. Pixel (0, 0) is the centre of the top-left pixel. The script estimates dot centres from the brightness drop around the inner edge of each rim. The two fitted matrices map image coordinates to local Web Mercator metres east and south, scaled at the reported latitude. After inverse projection, the dashboard uses 99,584 m per degree longitude and 110,798 m per degree latitude. Distances and bearings in the narrative use WGS84 geodesics.

## Comparing the projected landing with a recovery

The [Landing map](https://learjet60.danroy.uk/#view=fragments&cam=map&release=1&mapEnd=1) plots the model path without moving it to the recovery dot. A dashed yellow line connects the landing to that dot. The white ring at high magnification shows the printed symbol at the scale of the map. Its radius is about 35 m. The NTSB has not provided an error distribution for these points. A particular building, property or street within the ring cannot be identified as a recovery site from this comparison.

At close range the map uses [Palm Beach County's 2026 orthophotography](https://gis.pbcgov.org/image/rest/services/Aerialphotgraphy_2026_WebMercator/ImageServer). The [export script](../scripts/recovery_detail.py) asks the county for 500 m squares on the local grid in WGS84. It verifies the returned extent and preserves the supplied 2,000 × 2,000 JPEG. Groups 6 and 7 share one image centred on group 6. Each output pixel spans about 25 cm. The photography shows the survey date. It supplies geographic context only. The county provides the imagery as is. The points do not depend on the new photographs.

At wider scales the map uses the same regional imagery as the 3D scene. Local distances follow the [fragment model](fragment-method.md). All heights remain available on the timeline and in the side panel. A map symbol shows the aircraft position and direction, independently of scale.
