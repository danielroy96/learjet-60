# Weather records around N722BD

Greenacres, Florida · 1 November 2026 · All times UTC · Retrieved 21 December 2026

**A convective warning covered the final flight path.** An archived pilot report also describes light clear ice at FL350. The two records answer different questions. The warning describes a large area, and the pilot report may be a relay of the accident crew’s own observation.

## Which warnings applied?

[Convective SIGMET 45E](https://iem.weather.im/api/1/nwstext/202611011655-KKCI-WSUS31-SIGE) was issued at 16:55 for Florida and nearby coastal waters. The Aviation Weather Center described slow-moving thunderstorms with tops above FL450. That is an area-wide hazard forecast. It does not establish the cloud top or air motion at the jet, or show what the crew saw.

The bulletin prints an expiry of 18:55. Under the [FAA’s hourly replacement rule, chapter 26](https://www.faa.gov/documentLibrary/media/Order/FAA-H-8083-28_Order_8083.28.pdf#page=382), 45E superseded [42E](https://iem.weather.im/api/1/nwstext/202611011555-KKCI-WSUS31-SIGE) and was itself superseded at 17:55 by [48E](https://iem.weather.im/api/1/nwstext/202611011755-KKCI-WSUS31-SIGE), after the accident. This distinction matters when comparing overlapping printed times.

We compared [archived warning polygons](https://iem.weather.im/cgi-bin/request/gis/sigmets.py?year1=2026&month1=11&day1=1&hour1=14&minute1=0&year2=2026&month2=11&day2=1&hour2=19&minute2=0&format=kml) with the [ADS-B track](../public/data/a9ab17.json) from 17:44:09 to its last point and the [NTSB impact coordinates, p. 7](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=7). The entire segment and the site were inside 45E. The polygons are Iowa Environmental Mesonet (IEM) reconstructions from navigation references.

We also checked [SIG bulletins issued 13:40–18:15](https://iem.weather.im/cgi-bin/afos/retrieve.py?fmt=text&order=asc&limit=500&pil=SIG&sdate=2026-11-01T13:40Z&edate=2026-11-01T18:15Z), [G-AIRMET polygons issued 10:00–19:00](https://iem.weather.im/cgi-bin/request/gis/awc_gairmets.py?year1=2026&month1=11&day1=1&hour1=10&minute1=0&year2=2026&month2=11&day2=1&hour2=19&minute2=0&format=kml) and [Center Weather Advisory polygons issued 14:00–19:00](https://iem.weather.im/cgi-bin/request/gis/cwas.py?year1=2026&month1=11&day1=1&hour1=14&minute1=0&year2=2026&month2=11&day2=1&hour2=19&minute2=0&format=kml). We found no additional warning covering the segment or site at 17:49 in these products. Archive gaps or decoding errors remain possible. The absence of a separate icing or turbulence polygon cannot exclude either hazard.

## Could the 17:45 pilot report be from N722BD?

The [original pilot-report bulletin](https://iem.weather.im/cgi-bin/afos/retrieve.py?fmt=text&order=asc&limit=500&pil=PIREP&sdate=2026-11-01T17:00Z&edate=2026-11-01T18:00Z&matches=LJ60) contains a Learjet 60 at FL350, reporting light clear ice at −46 °C. These details match the [NTSB account of the crew’s 17:44:09 radio exchange, pp. 2–3](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=2). The bulletin has no registration.

The [coded location](https://aviationweather.gov/help/data/) is the PBI 270° radial at 25 nautical miles. IEM places it at 26.6800° N, 80.5564° W, about 9.5 NM from the interpolated aircraft position at 17:45 and 6.1 NM from the nearest point on the track. Report time is given to the minute. The navigation reference and its conversion to coordinates are approximate. Treat the match as possible, with no independent confirmation of ice accumulation on N722BD.

The [Miami Center archive](https://iem.weather.im/cgi-bin/request/gis/pireps.py?year1=2026&month1=11&day1=1&hour1=15&minute1=0&year2=2026&month2=11&day2=1&hour2=19&minute2=0&fmt=csv&artcc=ZMA) yielded 16 reports within 60 NM of impact between 16:00 inclusive and 18:30 exclusive. We used IEM coordinates and WGS84 geodesic distances. The two urgent Boca Raton reports describe low-level wind shear near runway 5, well below the Learjet’s cruise altitude.

## What happened at the surface?

The [airport archive](https://iem.weather.im/cgi-bin/request/asos.py?station=DJT&station=PBI&station=LNA&station=F45&data=metar&year1=2026&month1=11&day1=1&year2=2026&month2=11&day2=2&tz=Etc%2FUTC&format=onlycomma&report_type=3&report_type=4) returned 20 reports in that same interval. [IEM station metadata](https://iem.weather.im/geojson/network/FL_ASOS.geojson) identifies DJT as the successor to PBI. We queried both codes. The records appear under KDJT. Distances from the impact site are 3.2 NM to KDJT, 2.9 NM to KLNA and 14.0 NM to KF45.

- At 17:35 KLNA and KF45 reported thunderstorms nearby and visibility of 3 and 4 statute miles respectively.
- At 17:49 the [KDJT one-minute ASOS record](https://iem.weather.im/cgi-bin/request/asos1min.py?station=DJT&sts=2026-11-01T16:00Z&ets=2026-11-01T18:30Z&sample=1min&what=download&tz=UTC&vars=tmpf&vars=dwpf&vars=sknt&vars=drct&vars=gust_drct&vars=gust_sknt&vars=precip&vars=pres1&vars=pres2&vars=pres3) gives wind from 086° at 17 kt and a gust from 083° at 20 kt.
- At 17:53 the KDJT observation cited by the NTSB reported light rain, 10 statute miles visibility and a 6,000 ft ceiling. Its peak wind of 33 kt occurred at 17:30. The one-minute series confirms the time.

These are airport measurements. They cannot resolve the wind at the road or the gusts aloft. Both terminal forecasts are included separately. The [17:37 forecast](https://iem.weather.im/api/1/nwstext/202611011737-KMFL-FTUS42-TAFDJT) began at 18:00.

## Reading the data

In [observations.json](../public/data/observations.json), times are seconds since midnight UTC. Forecast and advisory `t` means issue time. Advisory `end` means replacement time and `expires` preserves the printed expiry. Polygons use longitude then latitude. Airport ceilings are feet above the station. [One-minute fields](https://iem.weather.im/request/asos/1min.phtml) include the archive’s five-second gust, Fahrenheit temperatures, precipitation in inches and three station pressures in inches of mercury. These pressures differ from the altimeter setting. Source links point to archived records or the matching bulk query.
