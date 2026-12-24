# Radio communications and time alignment

N722BD · November 1, 2026 · Independent reconstruction · Times in UTC

[Flight deck before the first call](https://learjet60.danroy.uk/#view=flight&cam=cockpit&t=64041) · [Comparison of radio and track times](https://n722bd.danroy.uk/#view=analysis&section=offset)

**The source contains distressing air traffic control communications.** The first time you play Flight replay, including the cockpit view, choose **Play with ATC audio** or **Play muted**. Dismissing the warning leaves the simulation paused. The browser remembers your choice on this site when local storage is available. At 1× speed the whole recording plays with the replay if sound is enabled.

Use **ATC audio** to change the setting at the current position or select a call to start 1 s before it. Blue intervals on the 5-minute and 90-second charts mark the calls. The gold dots are separate event annotations. No cockpit voice recorder audio is included.

## 1. Source material

The [NTSB preliminary report, pp. 3–4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=3) provides the sequence of communications. The report places the overspeed call 10 s after the Mayday. The time assigned to that call is the sum of the two values. The other three event times were taken directly from the report.

The [public recording](https://commons.wikimedia.org/wiki/File:N722BD_crash_ATC_traffic.oga) lasts 116.2 s and is an edited secondary source. Wikimedia Commons credits the Federal Aviation Administration and Nathalia Gadelha Filgueiras. [Community caption revision 1295347587](https://commons.wikimedia.org/w/index.php?oldid=1295347587) supplies elapsed times.

[Método Crítico](https://metodocritico.com.ar/2026/11/01/murieron-nueve-personas-viajaban-learjet-estrello-barrio-condado-palm/) publishes a 146 s copy that it presents as uncut. It credits LiveATC, Miami Center sector 01, and gives the period as 17:47:21–17:49:47 UTC. We used this copy to measure what the Commons clip leaves out. We could not check it against the LiveATC archive. No reuse licence was found for it, so the app does not load it.

Longer compilations on YouTube include calls from about 17:36 onwards. They credit LiveATC, remove quiet intervals and carry the standard YouTube licence. They are not used here.

## 2. Method

**Restoring the removed time.** Both recordings were filtered to 300–3,000 Hz and compared by normalised cross-correlation. The Commons clip matches the longer copy in seven pieces, in the same order. Each piece matches to within 0.5 ms (correlation 0.83–0.97). Every join lies in digital silence. For clip time $u$ in piece $k$, the time in the longer copy is $u+d_k$.

| Piece | Clip time (s) | $d_k$ (s) | Removed before it (s) | Replay interval (UTC) |
| --- | ---: | ---: | ---: | --- |
| 1 | 0.00–54.35 | −0.224 | – | 17:47:22.08–17:48:16.43 |
| 2 | 54.35–75.00 | 12.201 | 12.43 | 17:48:28.85–17:48:49.50 |
| 3 | 75.00–80.80 | 16.041 | 3.84 | 17:48:53.34–17:48:59.14 |
| 4 | 80.97–105.60 | 15.874 | – | 17:48:59.14–17:49:23.77 |
| 5 | 105.60–108.60 | 20.271 | 4.40 | 17:49:28.17–17:49:31.17 |
| 6 | 108.60–112.95 | 25.446 | 5.18 | 17:49:36.35–17:49:40.70 |
| 7 | 112.95–116.24 | 30.834 | 5.39 | 17:49:46.08–17:49:49.37 |

The removed passages total about 31 s. The first contains the controller’s calls to another flight. The others are quiet apart from one burst shorter than half a second. No transmission by the N722BD crew was found in them. The replay leaves these intervals silent. Piece 4 begins 0.17 s late because the edit repeats that much silence.

**Placing the recording.** One offset sets the whole recording:

$$
t(u)=t_0+u+d_k,\qquad t_0=\text{17:47:22.3 UTC}.
\tag{1}
$$

The offset is the median from four transmissions whose beginnings are clear in the longer copy. The report gives whole seconds.

| Transmission | Report (UTC) | Start in longer copy (s) | Implied $t_0$ (UTC) |
| --- | ---: | ---: | ---: |
| Precipitation and climb request | 17:48:00 | 38.14 | 17:47:21.9 |
| Mayday | 17:48:29 | 66.70 | 17:47:22.3 |
| Bank angle | 17:49:03 | 100.46 | 17:47:22.5 |
| Final comment | 17:49:22 | 119.66 | 17:47:22.3 |

The four values span 0.7 s. The overspeed report was left out of the fit because the crew’s transmission opens with the emergency declaration. Its overspeed caption falls 1.7 s after the published time. The publisher’s own start time is 1.3 s earlier than $t_0$. No speed adjustment was applied.

## 3. Interpretation

The first transmission in the clip follows the controller’s request at about 17:47:09 to repeat the icing report. The report describes the reply, with altitude deviations of 600 to 700 ft, without giving its time. The replay places it at 17:47:23. The final comment in the report matches the second of the crew’s last two transmissions by time. The report does not quote its words.

The descent rates in two calls agree with the track. Geometric height in the archive fell at 10,600–11,400 ft/min over windows of 6 and 10 s about the Mayday, when the crew reported 10,000. It fell at 20,000–21,900 ft/min about the overspeed call, when they reported 20,000.

Expect an uncertainty of about 1 s for any call. The assignments provide context for the flight path. They cannot calibrate the aircraft attitude, the onset of a failure or the time of separation.

Two controller calls begin at 17:49:37 and 17:49:46, after the replay reaches the ground at 17:49:33.15. They play over the ground view while the flight clock stays at contact. The preliminary report puts the last position 9.25 s later than the archive used by the replay. This [unresolved difference](time-check.md) means the audio cannot establish the time of impact.

## 4. Implementation and checks

The browser requests the recording directly from Wikimedia Commons when starting a replay with audio enabled or selecting a specific transmission. Starting the replay muted does not request the file. If the recording cannot be verified or loaded, automatic playback continues silently. It checks the SHA-256 digest against the reviewed Ogg file or its MPEG transcode, then decodes the audio locally. The check establishes file identity only. The repository does not contain the audio file. The player applies an 8 ms fade at each end of a piece.

At normal speed the display follows the Web Audio clock. A pause or time change cancels the scheduled sources. On resumption, equation (1) determines the source sample. After contact the remaining audio runs on until it ends or the viewer pauses, seeks, changes speed or leaves the view. Audio is silent at other playback rates. Muting leaves the timing intact. Leaving Flight replay or reloading releases the player. The saved volume, including mute, applies to the next playback on the same hostname. Shared URLs contain no audio permission.

[Alignment table](../src/radioTimeline.js) · [Player and source identifiers](../src/radioAudio.js) · [Numerical tests](../tests/radio.test.js) · [Browser checks](../scripts/radio-browser.mjs)
