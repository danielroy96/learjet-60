# Local surveillance and airport noise monitors

[Interactive comparison](https://learjet60.danroy.uk/#view=analysis&section=airport&utc=1) · [Observation log](../public/data/airport-replay.json) · Reviewed December 22, 2026

**The public airport display did not establish an impact time.** No entry with the registration N722BD was identified in the sampled flight table. One extended noise event covered a conditional arrival time at one station. No corresponding sequence was evident at the other nine stations. The display provides no verified association between any of these events and the accident.

All times below are UTC on November 1, 2026. The public player was set to local time in Florida, five hours earlier.

## 1. Surveillance coverage

[Palm Beach County](https://discover.pbc.gov/Airports/pages/anoms.aspx) describes a combination of surveillance sources, processed flight information and separate noise monitors. The county applies thresholds to candidate noise events and subsequently compares them with nearby traffic. Absence from the public flight list does not establish that a surveillance sensor failed to detect the airplane.

Using the [airport portal](https://www.pbia.org/noise/noise-comments/) and [PASSUR PublicVue](https://app2.symphonycdm.com/MobileVue/?acc=PBI&nologo=true), select Replay, November 1, 2026, 12:48 PM EST and 1× speed. Open Layout Control, then Flights. Inspect the registration field without a search filter.

| Display and time covered | Observation |
|---|---|
| Flights, 17:48:01–17:50:05 | 125 successive clock seconds. The table grew from 23 to 45 rows, with 45 distinct nonempty tail fields across the observation period. No N722BD match. |
| Flights, 17:49:03–17:49:51, expanded columns | No match to the tail, A9AB17, AUS or KAUS, MYEH or LJ60 in the displayed flight identification, airport and type fields. Fields could be empty. |
| Noise, 17:48:03–17:51:40 | 218 consecutive clock seconds. Ten monitor rows appeared at each sample. Nine event records were visible at some point. |
| Noise, 17:49:02–17:50:10, restarted at 12:49 PM | The 51 s event at NMS01 was absent in this run. The first displayed seconds for NMS07 and the 52 s NMS01 event differed by 1 s between runs. |

The sample counted visible IFR and VFR table entries. It cannot recover a suppressed, unidentified or filtered track. The separate [LNA display](https://app2.symphonycdm.com/MobileVue/index.html?acc=LNA) reported a replay loading error for the selected time. A 12:48 PM retry did not produce a usable replay. [Boca Raton Airport](https://bocaairport.com/pilots/flight-tracking/) describes another processed public display. No target reports from that service were used in the reconstruction.

## 2. Event observations

These times bound consecutive samples for which an event remained visible. The player can retain the duration and exposure fields after the instantaneous level disappears. The displayed duration and the first-to-last time difference therefore need not agree. A missing flight identifier gives no information about the origin of a sound.

| Monitor | First to last display | Listed duration | Flight identifier |
|---|---|---:|---|
| NMS22 | 17:48:22–17:48:26 | 5 s | Blank |
| NMS01 | 17:48:43–17:49:33 | 51 s | Blank |
| NMS11 | 17:49:29–17:49:43 | 14 s | Other flight |
| NMS07 | 17:49:32–17:49:42 | 9 s | Other flight |
| NMS01 | 17:49:41–17:49:47 | 6 s | Blank |
| NMS01 | 17:50:02–17:50:54 | 52 s | Blank |
| NMS11 | 17:50:17–17:50:27 | 9 s | Blank |
| P1B | 17:51:01–17:51:08 | 6 s | Blank |
| NMS22 | 17:51:32–17:51:37 | 5 s | Blank |

The log contains only summary observations. The level displayed on the map is not an acoustic waveform. A record that began before the replay was started could be missed. No negative inference about sound levels can be made from a blank row.

## 3. Conditional travel times

For each public marker, recover its approximate map position from the center of its icon and a common [OpenStreetMap tile](https://wiki.openstreetmap.org/wiki/Slippy_map_tilenames). At zoom 13, register tile (2276, 3467) at pixel (1381, 866) in the 1420 × 1010 viewport. At zoom 16, an independent reading of the NMS01 marker at (977, 495), relative to tile (18197, 27726) at (1372, 882), agreed within 10 m. This checks the map reading only. The public icon may differ from the sensor's physical location. Use the same local coordinate scale as the [site study](final-gap.md). Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

Assume a point source at the site coordinate, with no delay between reaching site elevation and emitting a signal. Add the [reference projection](final-gap.md) of 0.423 s to each of the following times for the last 325 ft report.

- The [open archive](../public/data/a9ab17.json) ends at 17:49:32.75.
- The [NTSB preliminary report, page 4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4) gives 17:49:42. This is an alternative time for the same calculation. Neither time records contact with the ground.

Treat the air as dry and uniform over the straight horizontal path. Let $\mathbf r$ be the displacement to the monitor, $d=\lVert\mathbf r\rVert$, and $\mathbf w$ the wind velocity. Resolve the wind along and across $\mathbf r$ into $w_{\parallel}$ and $w_\perp$. The direct ray has to reach a stationary receiver. For sound speed $c$ and travel time $\tau$, solve $\lVert\mathbf r-\mathbf w\tau\rVert=c\tau$ for the positive root.

$$
c=\sqrt{\gamma R T},\qquad
\tau=\frac{d}{w_{\parallel}+\sqrt{c^2-w_\perp^2}},\qquad
t_{\rm arrival}=t_{325}+\Delta t_{\rm projection}+\tau .
$$

Use $\gamma=1.4$, $R=287.05\ \mathrm{J\,kg^{-1}\,K^{-1}}$ and absolute temperature $T$ in kelvin following the [NASA sound speed relation](https://www.nasa.gov/aeronautics/aeronautics-stem/bga/speed-of-sound-interactive/). The [17:49 KDJT one-minute observation](https://iem.weather.im/cgi-bin/request/asos1min.py?station=DJT&sts=2026-11-01T16:00Z&ets=2026-11-01T18:30Z&sample=1min&what=download&tz=UTC&vars=tmpf&vars=dwpf&vars=sknt&vars=drct&vars=gust_drct&vars=gust_sknt&vars=precip&vars=pres1&vars=pres2&vars=pres3) gives 79 °F, wind from 086° at 17 kt, and a gust from 083° at 20 kt. Compare calm air, the wind and the gust at that time and in the [17:53 METAR](weather-observations.md). The resulting six calculations are sensitivity cases. Holding a gust constant over several kilometres is an assumption.

| Monitor | Distance | Delay at 17 kt | From archive time | From report time |
|---|---:|---:|---|---|
| NMS07 | 5.2 km | 15.3 s | 17:49:48.5 | 17:49:57.8 |
| NMS11 | 6.1 km | 17.4 s | 17:49:50.6 | 17:49:59.9 |
| NMS01 | 8.5 km | 25.1 s | 17:49:58.3 | 17:50:07.5 |
| NMS22 | 23.0 km | 66.1 s | 17:50:39.2 | 17:50:48.5 |

Display to tenths of a second shows the calculation's sensitivity. The observations lack that timing accuracy. At NMS01 travel times ranged from 24.6 to 25.5 s. The six-second event ended before either predicted arrival. The 52 s event at that station spanned the later estimate and began several seconds before it. None of the other eight intervals overlapped an expected arrival at its own monitor in these calculations. A long interval at a single station has little discriminatory value.

## 4. Limits

The calculation does not address sound from the airplane while airborne, delayed secondary events, detectability, reflections, terrain, wind gradients, humidity or atmospheric refraction. The ground elevation projection also carries position, height and clock uncertainties. Establishing an origin would require accurately located microphones, time-calibrated recordings, a recognizable common transient at several stations and a propagation model appropriate to the conditions. No time shift has been applied to the flight, radio or fragment timelines on the basis of these observations.

[Calculation](../src/acoustics.js) · [Tests](../tests/acoustics.test.js) · [Receiver comparison](receiver-check.md) · [Position and time comparison](time-check.md)
