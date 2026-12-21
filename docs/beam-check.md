# Two weather radars along the last 9 minutes 33 seconds

Miami (KAMX) and Melbourne (KMLB) sampled precipitation around the last climb and descent from different directions. **Neither radar measured the air at the Learjet’s position and height at the instant it crested.** The closest Miami ray at that height passed 74 seconds later. Melbourne sampled the edge of that height band about 3 minutes 20 seconds on either side of passage, with a substantial horizontal offset.

The comparison uses the [archived ADS-B trace](../public/data/a9ab17.json) to position a weather query. It does not detect or track the aircraft with NEXRAD. Reflectivity in dBZ describes the returned radar signal. It cannot tell us the vertical acceleration, turbulence, hail encounter, lightning attachment or structural load experienced by N722BD. The [FAA discussion of radar limitations](https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap7_section_1.html) is relevant when interpreting storm intensity.

## At the local crest

The highest geometric altitude in the final five minutes was 37,325 ft at **17:48:14.950 UTC on 1 November 2026**, at 26.708450° N, 80.206466° W. The comparison uses about 37,418 ft above mean sea level (MSL) after the replay’s approximate 93 ft datum adjustment. The two radars looked at this fixed location before and after passage. Each row below uses the actual radial time.

| Radar | UTC | Offset | Tilt | Beam center and nominal vertical limits, ft MSL | Nearest gate | Range within 3 km |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Miami | 17:44:14.733 | −240 s | 5.054° | 38,875 (35,488–42,267) | 15.5 dBZ | 5.5–20.5 dBZ |
| Miami | 17:49:29.107 | +74 s | 5.098° | 39,188 (35,801–42,582) | 28.5 dBZ | 13–37 dBZ |
| Melbourne | 17:44:56.159 | −199 s | 3.076° | 33,777 (29,355–38,205) | 21.5 dBZ | 10–29.5 dBZ |
| Melbourne | 17:51:37.398 | +202 s | 3.120° | 34,186 (29,764–38,614) | 20 dBZ | 7.5–34 dBZ |

**The strongest return in a column can be much lower.** The Miami volume beginning at 17:45:48 measured 47 dBZ near 11,681 ft at the crest location at 17:47:09.830. Its higher ray measured 28.5 dBZ near 39,188 ft over two minutes later. The two signals came from different heights at different times. The high ray’s nearby gates ranged over 24 dB. Gates 1 km nearer and farther along that ray read 20 and 32.5 dBZ. A single value obscures a sharp local gradient. Storm evolution, translation and small changes in scan geometry could all contribute to differences between volumes.

**Melbourne adds context with important limits.** The ground ranges were about 123.3 km from Miami and 161.8 km from Melbourne. The corresponding nominal beam diameters are about 2.05 and 2.69 km. The closest Miami gate center was 0.10 km from the crest in plan. Melbourne’s two centers were 1.36 and 1.38 km away. The vertical intervals reach 37,418 ft near their upper edges. Including the bearing offset gives angular separations of 0.618° and 0.598° from Melbourne’s beam axes, outside an ideal 0.475° half-power radius. Miami’s later ray is closer to the target at 0.249°. The gain falls gradually and antenna motion also affects sampling. The half-power limits are approximate.

The replay’s descent marker is 17:48:16.990, just after the geometric crest. At 17:48:17 the original Miami section uses index **497** from 17:40:00. It gives 28.5 dBZ at 39,189 ft. Index 477 corresponds to **17:47:57**, an earlier position with 25.5 dBZ at 39,187 ft and 56 dBZ at 8,943 ft. The timestamps in [the section](../public/data/section.json) are radial times in tenths of a second.

## Coverage and timing

| Across 574 route positions | Miami | Melbourne |
| --- | ---: | ---: |
| Nominal vertical overlap | 484 | 568 |
| Between sampled vertical bands | 87 | 0 |
| Below all sampled bands | 3 | 6 |
| Overlap and numerical center reflectivity | 480 | 430 |
| Overlap, numerical center and ray within 30 seconds | 70 | 84 |
| Median absolute offset among overlapping numerical returns | 97 s | 98 s |

Only **45 route positions** meet the 30-second test at both stations. All lie between 17:44:10 and 17:44:56. This is an illustrative timing test. Positions include interpolation and reuse the same gates, so counting positions does not count independent measurements. At the last archived position the selected low beams have bottom half-power heights of about 2,812 ft from Miami and 5,983 ft from Melbourne. Both are far above the approximate aircraft height of 418 ft MSL.

Some beams barely reach the target altitude. A slightly different elevation on the next sweep can move the target outside the nominal interval. At 17:49:27 the closest Melbourne sweep with vertical overlap was about 448 seconds earlier. The comparison exposes ray times and avoids filling either temporal or vertical gaps with invented radar values.

## Radar data and geometry

The [NOAA Radar Operations Center](https://www.roc.noaa.gov/level-two-data-types.php) describes Level II observations. The [NSF Unidata archive](https://www.unidata.ucar.edu/comment/21) supplies all eight source files. The [Miami index](https://unidata-nexrad-level2.s3.amazonaws.com/?list-type=2&prefix=2026/11/01/KAMX/KAMX20261101_17) and [Melbourne index](https://unidata-nexrad-level2.s3.amazonaws.com/?list-type=2&prefix=2026/11/01/KMLB/KMLB20261101_17) list surrounding volumes. Links in this table download the original files.

| Station | Volume starts, UTC | Scan pattern | Antenna above MSL |
| --- | --- | --- | ---: |
| KAMX | [17:35:07](https://unidata-nexrad-level2.s3.amazonaws.com/2026/11/01/KAMX/KAMX20261101_173507_V06) · [17:40:32](https://unidata-nexrad-level2.s3.amazonaws.com/2026/11/01/KAMX/KAMX20261101_174032_V06) · [17:45:48](https://unidata-nexrad-level2.s3.amazonaws.com/2026/11/01/KAMX/KAMX20261101_174548_V06) · [17:51:04](https://unidata-nexrad-level2.s3.amazonaws.com/2026/11/01/KAMX/KAMX20261101_175104_V06) | VCP 212 | 33 m |
| KMLB | [17:34:54](https://unidata-nexrad-level2.s3.amazonaws.com/2026/11/01/KMLB/KMLB20261101_173454_V06) · [17:41:31](https://unidata-nexrad-level2.s3.amazonaws.com/2026/11/01/KMLB/KMLB20261101_174131_V06) · [17:48:35](https://unidata-nexrad-level2.s3.amazonaws.com/2026/11/01/KMLB/KMLB20261101_174835_V06) · [17:55:13](https://unidata-nexrad-level2.s3.amazonaws.com/2026/11/01/KMLB/KMLB20261101_175513_V06) | VCP 215 | 45 m |

1. Interpolate latitude, longitude and geometric height linearly at whole seconds from 17:40:00 through 17:49:32, then retain the actual final time of 17:49:32.750. The longest gap in the trace here is 19.68 seconds, from 17:44:32.890 to 17:44:52.570. Position quality deteriorates near the end. See the [tracking review](tracking-review.md). Add 93 ft to geometric height for an approximate MSL reference, consistent with the original radar section.
2. Compute WGS84 geodesic ground range and initial bearing from each radar. Read the azimuth, time and elevation of each radial from Message 31. Retain primary surveillance scans, supplemental low sweeps and higher reflectivity sweeps. Omit the Doppler half of a low split cut. Use the closest bearing with circular wraparound, then round the calculated slant range to the nearest gate center. The first center is 2.125 km from the radar, spacing is 250 m and radial sampling is 0.5° or 1°. Discard out-of-range gates. For example, Miami’s 10° sweep ends at 116.875 km slant range, short of the crest.
3. Apply the [standard atmosphere approximation and nominal 0.95° beamwidth](https://training.weather.gov/nwstc/NEXRAD/RADAR/Section1-2.html). With effective radius `R = 6371 × 4/3 km`, ground range `d`, angle `a = d/R` and observed elevation `e`, slant range is `R sin(a) / cos(e + a)`. Height above the antenna at the target ground range is `R cos(e) / cos(e + a) − R`. Add the antenna altitude. Evaluate the vertical limits at `e ± 0.475°`. As an illustrative sensitivity test, changing the radius factor to 1.2 or 1.5 shifts the selected crest center by about 330 ft for Miami and 570 ft for Melbourne. These cases are sensitivity checks without a measured refractivity profile.
4. Among sweeps covering the estimated MSL height, choose the smallest absolute difference between actual radial time and passage. Preserve the selected gate even if it has no numerical return. Where no vertical interval covers the target, find the nearest nominal tilt by center height, then its closest ray in time. Mark these contextual readings separately. The original Miami map and section keep their fixed-volume selection. The comparison can use later observations and does not simulate what the crew saw.
5. For each selected sweep, find all gate centers within 3 km horizontally of the target, using each ray’s own elevation to convert slant range to ground range. Retain the minimum and maximum numerical dBZ and event sample counts. The neighborhood measures spatial variation. It does not measure uncertainty statistically or account for storm motion between sweeps.

## Quality controls

The [Message 31 specification, Table XVII and note 21](https://www.roc.noaa.gov/public-documents/icds/2620002W.pdf) reserves value 0 for below-threshold returns and 1 for range folding. The script preserves the distinction. Both are excluded from numeric comparisons. The selected central reflectivity gate is below threshold in 7 Miami and 138 Melbourne rows. No selected central reflectivity gate has the folded code. The nearest numeric values lie within the source encoding range and are used without display clipping.

At the crest, Miami’s co-polar correlation coefficient is 0.978 before and 0.992 after passage. Melbourne’s corresponding correlation channel carries the folded code on both sweeps. The separate reflectivity channels contain numeric data. Their 162.375 km gate exceeds the radial header unambiguous range of 162 km before and 117 km after. The [batch waveform description](https://www.roc.noaa.gov/public-documents/wsr88d/NOAA_Radar_Functional_Requirements_Final_Sept_2015.pdf#page=32) explains how slower pulses can supply reflectivity when the faster Doppler sequence is ambiguous. We retain those published reflectivities with the quality caveat. No independent Melbourne correlation check is possible at these gates.

## Reproduction and data layout

Run `python scripts/beam_check.py` from the repository root after installing the project dependencies. The first run fetches about 107 MB if the NOAA files are absent. Set `LJ_CACHE` to reuse a previously downloaded cache. The tested stack used Python 3.12, MetPy 1.7.1, NumPy 2.5.5, SciPy 1.18.1 and pyproj 3.8.0. MetPy can emit an unknown message 32 warning. The [Archive II specification, sections 7.6.8–9](https://www.roc.noaa.gov/public-documents/icds/2620010J.pdf#page=18) identifies this as pulse repetition metadata. The calculation reads the scan pattern from Message 5 and the digital radar data from Message 31. It checks the first eight primary tilts of all 573 original Miami section columns against the existing height, dBZ and radial time triples.

The [result](../public/data/beam-check.json) contains raw volume URLs, hashes, actual start and end times, coverage counts and a row array for each radar. `columns` defines the row order. Heights are feet MSL, times are seconds since midnight UTC and `rangeKm` is horizontal ground range. The last array entry uses the exact final time in `end`. `coverage` classifies vertical overlap only. Missing central reflectivity is `null`. The brief event records preserve the closest eligible rays before and after passage plus the selected volume’s in-range profile. Event `neighborDbz` lists the preceding and following radials at the same gate, followed by the same radial 1 km nearer and farther. All gate, sweep, volume and radial indices start at zero.
