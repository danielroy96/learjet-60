# Lightning along the flight

[Explore the satellite observations](https://learjet60.danroy.uk/#view=analysis&section=lightning&utc=1) · [Event data](../public/data/optical.json) · [Source URLs and checksums](../public/data/optical-files.json)

**Was there lightning close to the jet when it began to descend?** Yes. The closest flash centre was about 4.7 km away horizontally. It appeared 2.82 seconds before the highest geometric altitude of the final climb. Neither the timing nor the location establishes that lightning struck the aircraft.

## What the satellites saw

[NOAA’s Geostationary Lightning Mapper](https://www.goes-r.gov/spacesegment/glm.html) registers light from lightning within clouds and between clouds and the ground. A bright pixel can be several kilometres across. Light can scatter through a cloud. [NOAA’s guide](https://www.star.nesdis.noaa.gov/GOES/documents/GLM_Quick_Guides_May_2019.pdf) explains how the instrument reports an event at a pixel centre, groups neighbouring detections in a frame, then combines groups into a flash. A flash centre is weighted by radiance. A channel can extend far from that centre.

All five flash centres within 10 km of the moving aircraft came from GOES-19. Times are for the first optical event of each flash on 1 November 2026. Distances use the aircraft position at the corresponding instant. The last column considers each event at its own time.

| GOES-19 ID | UTC | EST | Centre to jet | Nearest pixel centre to jet |
|---|---|---|---:|---:|
| 45813 | 17:47:16.49 | 12:47:16.49 | 9.91 km | 3.81 km |
| 46400 | 17:47:31.59 | 12:47:31.59 | 9.21 km | 8.67 km |
| 46978 | 17:47:46.13 | 12:47:46.13 | 5.56 km | 5.83 km |
| 47986 | 17:48:12.13 | 12:48:12.13 | 4.67 km | 3.50 km |
| 48712 | 17:48:31.39 | 12:48:31.39 | 6.80 km | 5.33 km |

For [flash 47986](https://noaa-goes19.s3.amazonaws.com/GLM-L2-LCFA/2026/305/17/OR_GLM-L2-LCFA_G19_s20263051748000_e20263051748200_c20263051748217.nc), GOES-19 recorded 12 events in 10 groups over 173 ms. Its reported area was about 200 km². The aircraft position is interpolated between fixes 12.44 seconds apart. Using [Flightradar24’s denser series](receiver-check.md) on its own clock changes the calculated distance by about 6 m. The sources share broadcasts. Their agreement says little about the accuracy of the optical location.

The [nearest individual pixel centre](https://learjet60.danroy.uk/#view=analysis&section=lightning&flashId=18-42512&optStep=39&utc=1) came from a different flash much earlier. At 16:59:00.84 UTC a GOES-18 event lay 1.02 km from the route, while its parent flash centre lay 20.71 km away at first detection. The nominal optical sampling spans roughly 8–14 km depending on viewing angle. Numerical precision here helps reproduce the comparison. No pixel supplies the height or location of a lightning attachment.

## How the comparison works

1. Read the 20-second GLM Level 2 LCFA products from GOES-19 and GOES-18 for 15:37:00–17:50:00 UTC. Check every product time and byte count. The [inventory](../public/data/optical-files.json) lists start second, original NOAA URL and SHA-256 for each file. Each satellite has 399 consecutive files. The last interval also allows for flashes beginning before a file boundary.
2. Read time offsets relative to the origin encoded in each NetCDF. Check both flash first events and individual events during the [airborne trace](../public/data/a9ab17.json), 15:37:11.33–17:49:32.75 UTC. Interpolate latitude and longitude between adjacent archive fixes. Compute WGS84 surface distances to the published coordinates. No additional cloud-height or parallax correction is applied.
3. Retain a flash if its centre or any event in a good group is within 30 km. Require a zero quality flag for the flash and keep only zero-flag groups. This excludes one candidate on GOES-19. Include the full set of retained events, even when some lie outside the threshold. Each satellite has its own field of view and detection limits.
4. Look for pairs whose first events differ by at most 1 ms. Five pairs qualify between 17:20 and 17:24 UTC. Their centres differ by 3.08–10.02 km. [Switch between the views](https://learjet60.danroy.uk/#view=analysis&section=lightning&flashId=19-53642&utc=1) to see the difference. Timing alone cannot establish identity. The offsets are not absolute errors. Keep both reports.

| Sensor | All flash starts in replay time across its view | Reports near route | By centre alone | Good groups in reports | Events in groups |
|---|---:|---:|---:|---:|---:|
| GOES-19 | 131,667 | 38 | 25 | 738 | 1,851 |
| GOES-18 | 12,986 | 9 | 9 | 162 | 396 |

The 47 reports can include two views of one discharge. The Weather map uses GOES-19 only, for a rolling minute at the current position. The Storm summary counts centres around a **fixed** point for five minutes. The moving comparison asks where the aircraft was at each detection. Those counts answer different questions.

Individual [NLDN ground-network records](https://www.ncei.noaa.gov/access/metadata/landing-page/bin/iso?id=gov.noaa.ncdc%3AC00989) are restricted. We have no verified electrical-damage finding or time-stamped evidence of attachment. The optical data establish active convection in the vicinity. They do not distinguish the [possible failure sequences](hypotheses.md).

## Reproduction

Use the [Python environment and cache instructions](../README.md#rebuild-the-data-separately) and run from the repository root.

```sh
python scripts/fetch.py
python scripts/flash_archive.py
python scripts/lightning_path.py
npm test
```

In `optical.json`, times are seconds since UTC midnight. Flash and group areas are km² and energies are femtojoules. Groups contain time, latitude, longitude, energy and area. Events contain time, latitude, longitude, energy, zero-based group index and distance to the moving aircraft in metres. Flash distances use the first event. Repeated pixels can overlap on the map. The white cross stays at the full-flash centre as you step through the groups.
