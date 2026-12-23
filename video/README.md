# The Last Climb | Learjet 60 N722BD

**Content warning** — Real air traffic control audio begins at **03:50**. The recording includes distress calls, screaming and strong language. A spoken and on-screen warning begins at 03:30. **Skip to 05:48** to continue with the weather analysis.

[![The Last Climb, an illustrated Learjet 60 flight reconstruction](N722BD-The-Last-Climb.jpg)](N722BD-The-Last-Climb.mp4)

[Open the MP4 on R2](https://media.danroy.uk/N722BD-The-Last-Climb.mp4?v=43b43ddccf8c) · [English captions](N722BD-The-Last-Climb.en.srt) · [Thumbnail](N722BD-The-Last-Climb.jpg) · [YouTube description, chapters and credits](YouTube-description.txt)

**Film and flight dashboard by Dan Roy and James Darvall**

The film follows the November 1, 2026 charter from Austin toward North Eleuthera and reconstructs the final descent over Greenacres, Florida. It pairs the [NTSB preliminary report](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf) with the [independent dashboard](https://learjet60.danroy.uk/). The analysis reflects the [December 22 study revision](https://github.com/danielroy96/learjet-60/tree/e7b207b79966625ba79b0af16e8f46c72a33cae8). The [NTSB investigation](https://www.ntsb.gov/investigations/Pages/ERA27MA026.aspx) was ongoing at the time of production.

At **09:53** the film stops the illustrated flight at the [last archived position](https://learjet60.danroy.uk/#view=flight&cam=follow&t=64172.75&contact=1). The current dashboard continues for [0.36 s to modelled nose contact](https://learjet60.danroy.uk/#view=flight&cam=follow&t=64173.11&contact=1). This [projection](../docs/final-gap.md) uses the archive clock. It provides no new observation of the aircraft and leaves the 9.25 s discrepancy with the preliminary report unresolved.

## What the model can tell us

The dashboard uses the recorded aircraft path as an input. It calculates fragment motion through the modeled atmosphere, then measures the horizontal distance between the predicted landing and the mapped recovery location. The two outboard pieces found together share one modeled path.

| Trial release, EST | Motion after release | Middle section miss | Outboard pair miss |
| --- | --- | ---: | ---: |
| 12:48:14.95 | Gravity and drag | 5,267 m | 10,778 m |
| 12:49:09.50 | Gravity and drag | 142 m | 138 m |
| 12:48:14.95 | Tumbling, then sustained glide | 139 m | 117 m |

With little sustained lift, the later example fits better. The search selected that time using both targets and reached the maximum allowed ballistic coefficient for the outboard group. Changes to the wind or glide assumptions can change the result. Confidence in the order of events is low. The timing of initial damage and the reason for the descent remain open.

Explore the [pair comparison](https://github.com/danielroy96/learjet-60/blob/e7b207b79966625ba79b0af16e8f46c72a33cae8/docs/hypotheses.md), [wind and timing for all eight groups](https://github.com/danielroy96/learjet-60/blob/e7b207b79966625ba79b0af16e8f46c72a33cae8/docs/group-releases.md), [turning glides](https://github.com/danielroy96/learjet-60/blob/e7b207b79966625ba79b0af16e8f46c72a33cae8/docs/turning-glide.md) and [staged split](https://github.com/danielroy96/learjet-60/blob/e7b207b79966625ba79b0af16e8f46c72a33cae8/docs/elevator-split.md).

## Recording and reconstruction

The film includes all 116.245 seconds of the [public ATC clip](https://commons.wikimedia.org/wiki/File:N722BD_crash_ATC_traffic.oga) at its original speed with the playback level adjusted. The source was already edited. It contains no cockpit voice recorder audio. [Radio timing notes](https://github.com/danielroy96/learjet-60/blob/e7b207b79966625ba79b0af16e8f46c72a33cae8/docs/radio.md) explain why the crew calls use published event times. The [last-position clock difference](https://github.com/danielroy96/learjet-60/blob/e7b207b79966625ba79b0af16e8f46c72a33cae8/docs/time-check.md) remains unresolved.

The voice-over is synthetic. The aircraft views use the dashboard’s Learjet model. The illustrated cuts, spacing, attitude and cloud appearance are approximate. The film includes an unchanged [photograph by Mike Illien](https://commons.wikimedia.org/wiki/File:N722BD_Sint_Maarten_(1).jpg) licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The [adsb.lol flight database](https://github.com/danielroy96/learjet-60/blob/e7b207b79966625ba79b0af16e8f46c72a33cae8/public/data/a9ab17.json) is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See the [full credits](YouTube-description.txt) for the complete source list.

## Files and playback

The 19:48 MP4 uses H.264 High, 1920 × 1080, progressive 24 fps, Rec. 709, 48 kHz stereo AAC and 13 embedded chapters. The separate UTF-8 SRT covers narration and radio traffic. The radio is also captioned on screen. The 1920 × 1080 JPEG is the YouTube thumbnail.

The master is archived in Git LFS. [The repository setting](../.lfsconfig) leaves this one file as a small text pointer during a normal checkout so site builds can skip the 872 MB transfer. To work on the master locally, run `git lfs pull --include="video/N722BD-The-Last-Climb.mp4" --exclude=""` with Git LFS installed. You can also [open the archive on GitHub](N722BD-The-Last-Climb.mp4) and choose **Download raw file**.

The master contains 871,654,752 bytes. Its SHA-256 digest is `43b43ddccf8c4ec7911d998f0441cf2df03979ea1bff30e3b4831ef13a1b8634`.
