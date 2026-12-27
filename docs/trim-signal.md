# Stabilizer movement and possible recorder evidence

N722BD · Greenacres, Florida · 1 November 2026 · Times UTC · Independent analysis, 27 December 2026

[Compare the histories](https://learjet60.danroy.uk/#view=analysis&section=trim&utc=1) · [Protocol](evidence-review.md#2-stabilizer-and-recorder-evidence) · [Pitch model](onset-timing.md) · [Radio timeline](radio.md)

## Finding

**In the six continuous examples the predicted indication overlapped from 17:48:10.47 to 17:48:31.06.** The reported Mayday at 17:48:29 was inside this interval. This is the intersection of conditional model results. It is neither an observed sound nor an estimate of when damage began.

Repeated short movements gave similar trajectory fits, including some with no predicted indication. The shortest examples required frequent motor starts and were sensitive to the assumed response. The ability of the installed actuator to execute them is unknown. The motion data do not identify a trim input, an initiating malfunction, or the origin of a command. Either type of movement could also be a response to another event.

### Recorded and missing evidence

The [preliminary report, pp. 4 and 7](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4) gives the radio time and describes impact damage to the cockpit voice recorder (CVR). No recorder specialist's report was located in the [27 December review](evidence-review.md). No readable model or part number was identified in the four public [NTSB photographs](additional-records.md#which-older-records-match-the-aircraft). Historical listings disagree on the model. The nominal recording duration in a manual cannot resolve the installation on serial 271.

The Learjet 60 [pilot's manual PM-123, p. 5-15](https://cdn.sprinkle.com/library/pdfs/gap-filler/929-poh-8e4d3a6328a8.pdf#page=156) describes a detector sensing actuator motion through a potentiometer. Under the stated conditions the headsets and cockpit speakers receive a series of clicks after about 0.25 s of continuous movement. [FM-123, Change 37, pp. 2-13–2-14](https://archive.org/details/afm_20241222/page/n155/mode/1up) uses about 1 s from initiating pitch trim in a cockpit check. It also describes a 1–3 s Mach-trim check in which the clicker may remain silent. The two times have different reference events. They are treated as separate assumptions, with no inference of a measured sensor delay. Both descriptions specify inhibition with flap extension beyond 3°.

The [radio microphone](https://cdn.sprinkle.com/library/pdfs/gap-filler/929-poh-8e4d3a6328a8.pdf#page=188) and the [CVR area microphone and audio inputs](https://cdn.sprinkle.com/library/pdfs/gap-filler/929-poh-8e4d3a6328a8.pdf#page=208) have different functions. A speaker indication could reach an open radio microphone acoustically, depending on microphone, level and other sounds. The public radio recording cannot establish that an alert was absent in the cockpit. Even the CVR would require a usable channel and evidence that the sound would be detectable.

## Method

The [two earlier-start schedules](onset-timing.md) use individual Flightradar24 velocity messages from 17:48:00.90 through 17:48:33. The second advances the velocity observations by 0.21 s. Neither moves the archive positions or NTSB calls. The calculation includes all three sets of force assumptions, including the poorly fitting reference with no additional variation. Three optimizer seeds, the same parameter limits, a 12.5 ms integration step and an independent adaptive solver were used.

For a fitted onset $t_0$, movement duration $a$, pause $b$ and cumulative movement limit $D$, the start of movement $j$ is $s_j=t_0+j(a+b)$. The end is $e_j=\\min(s_j+a, s_j+D-ja, t_{\\rm end})$, retaining only positive intervals. A continuous run consists of one interval of length $D$, truncated at the same cutoff. The conditional signal duration for a delay $d$ is

$$
T_d=\\sum_j\\max(0,e_j-s_j-d).
$$

This calculation assumes immediate reset on stopping, no indication after motion ceases, operating power and equipment and flaps at or below 3°. It does not predict individual clicks, their cadence or audibility. Closely spaced movements might sustain the indication if the real detector has a longer reset time.

The earlier study listed some total programmed travel beyond the observations. The new calculation counts only motion through the cutoff. For slope $C_{L_\\alpha}$ per radian and fitted balance change $B$ in degrees, the identified product is $K=|B|(\\pi/180)C_{L_\\alpha}/D$. Any movement rate $r$ and effectiveness $E$ with $rE=K$ give the same forcing in this model. For cumulative movement time $M$, the displayed range of travel is $Mr$, with

$$
\\max(0.109,K/0.22) \\le r \\le \\min(0.169,K/0.09,4.7/M).
$$

The rate limits are in degrees per second, effectiveness is the change in equilibrium lift coefficient per degree, and 4.7° is an assumed available travel. These are [bounds transferred from other evidence](pitch-model.md). They are not measured Learjet 60 actuator characteristics.

## Results

The table uses the widest permitted variation in thrust, drag and wind. The score is the dimensionless weighted sum of squared residuals under independent adaptive integration. Smaller values indicate closer agreement within a schedule. The two schedules have different observations and are compared separately. Scores are not probabilities. Differences of a few hundredths are comparable to numerical and optimization sensitivity.

| Movement and pause limits (s) | Score, aligned | Score, earlier velocities | Movements, aligned | Time moving (s) | Indication at 0.25 s / 1 s delay (s), aligned |
|---|---:|---:|---:|---:|---:|
| Continuous | 4.89 | 6.92 | 1 | 21.58 | 21.33 / 20.58 |
| 0.3–3, 0.3–3 | 4.91 | 6.82 | 12 | 12.38 | 9.38 / 0.38 |
| 0.3–0.9, 0.3–3 | 4.92 | 6.87 | 24 | 12.26 | 6.45 / 0.00 |
| 0.1–0.2, 0.3–3 | 4.92 | 6.86 | 48 | 8.93 | 0.00 / 0.00 |
| 0.1–0.2, 0.1–0.3 | 4.91 | 6.85 | 56 | 10.24 | 0.00 / 0.00 |

The six continuous examples include two with appreciably larger residuals (37.91 and 41.94). Removing those two leaves the common interval unchanged. With the aligned observations and full variation, the continuous example required approximately 2.35–3.41° of travel in the fitted interval. Under the shorter-delay assumption its possible indication overlaps 8.91 s of the retained clip. The edit removes 12.425 s between about 17:48:16.43 and 17:48:28.85. The portions retained include other transmissions and pauses. The [radio comparison](radio.md) gives a 0.7 s spread in offsets at the four reference calls. A ±1 s check is a sensitivity test. It does not account for every possible common time offset.

### Motor response

For the examples allowing 0.1–0.2 s of movement and pauses of 0.3–3 s, the two selected fits required 99.52% and 99.14% of the maximum assumed rate–effectiveness product. Both required 48 movements. As a follow-up, the model removed a fixed time from each command and added it to the stationary interval, conserving the cycle period. The same models were refitted independently. This is a sensitivity to lost motion. No specific acceleration, brake or electrical time constant is inferred.

| Time lost at each start (ms) | 0.3–3 s pause, aligned / earlier | 0.1–0.3 s pause, aligned / earlier | Movements with shorter pauses, aligned / earlier |
|---:|---:|---:|---:|
| 0 | 4.92 / 6.86 | 4.91 / 6.85 | 56 / 61 |
| 25 | 5.10 / 7.25 | 4.91 / 6.92 | 61 / 63 |
| 50 | 5.65 / 10.45 | 5.11 / 6.88 | 62 / 70 |
| 75 | 28.93 / 37.82 | 4.92 / 6.86 | 83 / 73 |

In the 75 ms test with the longer pauses, maximum possible duty fell from 0.40 to 0.25. With shorter pauses it could still reach 0.417. The improvement when the pause limit was reduced indicates sensitivity to the amount of motion per unit time. It does not establish that either cycling rate was physically attainable.

### Evidence that could distinguish the cases

A synchronized cockpit recording could be compared with the two pilot channels, the area microphone, known radio transmissions and other alerts. A sustained indication in the modeled interval would warrant examination of stabilizer position, actuator and screw condition, power, autopilot and Mach-trim circuits. Determining a direction or command source requires additional evidence. For a negative result to be informative, establish audio routing, response, detector state and detectability under comparable conditions first. A mechanical comparison also needs the minimum effective pulse, acceleration, stopping time and detector reset characteristics of the actual installation. An indication of stabilizer motion alone cannot date elevator damage or separation.

### Reproduction

Use the [existing Python environment and input CSV](onset-timing.md) and run the following from the repository root.

```sh
python3 scripts/trim_signal.py --fit
python3 scripts/trim_signal.py --check
python3 scripts/trim_startup.py
node --test tests/trim-signal.test.js
```

The [30 fitted histories](../public/data/trim-signal.json) and [12 startup checks](../public/data/trim-startup.json) include the parameters, solver comparisons and score components. The [dashboard calculation](../src/trimSignal.js) independently reconstructs the timing from the parameters. The maximum absolute fixed-step to adaptive score difference was 0.096 in the first 30 and 0.164 in the additional 12. No cockpit or ATC sound was generated or identified.
