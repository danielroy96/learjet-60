# Radio communications and time alignment

N722BD · November 1, 2026 · Independent reconstruction · Times in UTC

[Flight deck before the first excerpt](https://learjet60.danroy.uk/#view=flight&cam=cockpit&t=64079) · [Comparison of radio and track times](https://n722bd.danroy.uk/#view=analysis&section=offset)

**The source contains distressing air traffic control communications.** The first time you play Flight replay, including the cockpit view, choose **Play with ATC audio** or **Play muted**. Dismissing the warning leaves the simulation paused. The browser remembers your choice on this site when local storage is available. At 1× speed the four excerpts play automatically at their assigned times if sound is enabled.

Use **ATC audio** to change the setting at the current position or select a transmission to start 1 s before that event. Blue intervals on the 5-minute and 90-second charts identify periods with audio. The gold dots are separate event annotations. No cockpit voice recorder audio is included.

## 1. Source material

The [NTSB preliminary report, pp. 3–4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=3) provides the sequence of communications. The report places the overspeed call 10 s after the Mayday. The time assigned to that call is the sum of the two values. The other three event times were taken directly from the report.

The [public recording](https://commons.wikimedia.org/wiki/File:N722BD_crash_ATC_traffic.oga) is an edited secondary source. Wikimedia Commons credits the Federal Aviation Administration and Nathalia Gadelha Filgueiras. [Community caption revision 1295347587](https://commons.wikimedia.org/w/index.php?oldid=1295347587) supplies elapsed times. The original recorder timecode and completeness of the source could not be independently established.

The preliminary report and the clip differ in the spacing of transmissions. The report gives 29 s between the precipitation report and the Mayday. The corresponding caption starts differ by 16.4 s. The intervals between the remaining calls also differ. The [time comparison](time-check.md) shows the residual discrepancies when any single call is used to set the time.

## 2. Method

Let $T_i$ be the published event time in seconds after 00:00 UTC and $c_i$ the associated caption time in seconds from the start of the recording. For a sample at elapsed clip time $u$ within excerpt $i$, the assigned replay time $t_i$ is

$$
t_i(u)=T_i+(u-c_i),\qquad a_i\leq u<b_i.
\tag{1}
$$

The endpoints $a_i$ and $b_i$ were chosen from caption boundaries and local reductions in signal level to retain the beginnings and ends of exchanges. No speed adjustment or continuous offset was applied across the clip. Each second of audio occupies 1 s of replay time. The decimal places below identify the implemented cuts. They do not represent the accuracy of the time alignment.

| Exchange | $T_i$ (UTC) | $c_i$ (s) | $a_i$ (s) | $b_i$ (s) | Assigned interval (UTC) |
| --- | ---: | ---: | ---: | ---: | --- |
| Precipitation and climb request | 17:48:00 | 38.4 | 38.18 | 54.30 | 17:47:59.78–17:48:15.90 |
| Mayday | 17:48:29 | 54.8 | 54.36 | 59.96 | 17:48:28.56–17:48:34.16 |
| Overspeed and descent | 17:48:39 | 66.2 | 66.02 | 75.05 | 17:48:38.82–17:48:47.85 |
| Bank angle | 17:49:03 | 85.0 | 84.50 | 94.80 | 17:49:02.50–17:49:12.80 |

## 3. Interpretation

The assignments provide context for the flight path. They cannot identify the exact position of a spoken word or calibrate the aircraft attitude, the onset of a failure or the time of separation. The beginning of the excerpt could not be identified confidently with the initial icing report. The preliminary report does not identify the words in the final comment. Neither was assigned a playback interval. Gaps do not establish that the frequency was silent. The unresolved 9.25 s difference between the two last-position times remains in the [timing record](time-check.md).

## 4. Implementation and checks

The browser requests the recording directly from Wikimedia Commons when starting a replay with audio enabled or selecting a specific transmission. Starting the replay muted does not request the file. If the recording cannot be verified or loaded, automatic playback continues silently. It checks the SHA-256 digest against the reviewed Ogg file or its MPEG transcode, then decodes the audio locally. The check establishes file identity only. The repository does not contain the audio file. The player applies an 8 ms fade at each end to reduce clicks at the cuts.

At normal speed the display follows the Web Audio clock. A pause or time change cancels the scheduled sources. On resumption, equation (1) determines the source sample. Audio is silent at other playback rates. Muting leaves the timing intact. Leaving Flight replay or reloading releases the player. The saved volume, including mute, applies to the next playback on the same hostname. Shared URLs contain no audio permission.

[Alignment table](../src/radioTimeline.js) · [Player and source identifiers](../src/radioAudio.js) · [Numerical tests](../tests/radio.test.js) · [Browser checks](../scripts/radio-browser.mjs)
