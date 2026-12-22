# N722BD bank report and flight path

November 1, 2026 · Times in UTC on the [archive clock](time-check.md)

The [NTSB preliminary report, page 4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4) describes a crew report of a 60° bank at 17:49:03. The narrative gives neither the direction nor the duration of the bank. A right bank was assumed for comparison because the airplane was turning right.

**The motion was difficult to reconcile with a sustained 60° right bank under the assumptions used to orient the aircraft in the replay.** The crew could have observed an attitude that lasted only briefly. The data contain no measured roll, angle of attack or sideslip. Neither calculation below identifies a control input, an elevator failure or a separation time.

## 1. Direction of specific force

The [replay fit](pose-fit.md) used horizontal velocity within 4 s on each side of the report and geometric height within 8 s. In a local frame, remove gravity from the ground acceleration to obtain specific force. Resolve it perpendicular to the estimated velocity through the air, along the [horizontal right and upward normal axes](orientation.md#calculation). Call the components $f_R$ and $f_U$. The tilt of their resultant and the residual rightward component for an assumed rotation $\mu$ about the air path are

$$
\mu_*=\operatorname{atan2}(f_R,f_U),\qquad
Y_\mu=f_R\cos\mu-f_U\sin\mu.
$$

At the report time, $f_R=1.407\,g$ and $f_U=0.191\,g$. The resultant tilted **82.3° right**. If the nose followed the air path and the airplane banked 60° right, the net force would have required a rightward component of **0.54 g** along the aircraft's lateral axis. With the same velocity and horizontal acceleration, eliminating that component would have required an upward acceleration of 1.15 m/s². The fitted acceleration was 6.21 m/s² downward. These are conditional calculations of net force per unit mass. They do not measure the load on a particular structure.

| Horizontal input | Vertical input | Tilt right | Right component at 60° |
|---|---|---:|---:|
| Open velocity | Geometric height | 82.3° | 0.54 g |
| Flightradar24 velocity | Geometric height | 81.8° | 0.51 g |
| Open coordinates | Geometric height | 82.8° | 0.50 g |
| Flightradar24 coordinates | Geometric height | 82.6° | 0.49 g |
| Open velocity | Pressure altitude | 92.4° | 0.76 g |
| Flightradar24 velocity | Pressure altitude | 92.7° | 0.73 g |

Coordinate fits used positions within 8 s on either side and excluded velocity reports. All geometric heights came from the [open archive](../public/data/a9ab17.json). Atmospheric pressure can affect the pressure altitude estimates. A calculated angle above 90° cannot establish inversion.

Varying the two fit radii from 3 through 5 s and 6 through 10 s in 1 s steps, and the time by up to 2 s in 0.5 s steps, gave 74.5°–89.0° across 135 overlapping open-data fits. A separate calculation used only unsaturated velocity reports in the preceding 2 through 8 s. Linear fits evaluated at each interval's mean report time gave 75.0°–77.5° with Flightradar24. The preceding second alone contained only two reports and gave 66.8°.

Aircraft roll can differ from rotation about the air path. Holding [Euler roll](https://ntrs.nasa.gov/api/citations/19870020066/downloads/19870020066.pdf#page=13) at 60°, we varied angle of attack and sideslip independently from −10° to +10° in 2° steps. Solving the [wind-to-body transformation](https://ntrs.nasa.gov/api/citations/19870020066/downloads/19870020066.pdf#page=24) for the corresponding rotation about the air path gave lateral components of 0.34–0.68 g. The chosen angles are illustrative. They do not bound the airplane's attitude.

## 2. Could the force direction have remained at 60°?

This separate test uses velocity reports without fitting acceleration. Assume steady uniform wind, no unobserved complete turns and a constant 60° right tilt of the force perpendicular to the air path. Let $V$ be airspeed, $H=V\cos\gamma$ its horizontal component, $v_z$ its upward component and $\chi$ the air path azimuth increasing clockwise. Differentiating the velocity vector gives $f_R=H\dot\chi$ and $f_U=V\dot\gamma+g_0\cos\gamma$, with $g_0=9.80665$ m/s². See [Snyder et al., equation 41](https://ntrs.nasa.gov/api/citations/20210017601/downloads/main%20accepted%20manuscript.pdf#page=19).

For $Y_{60}=0$ throughout, divide $f_U=f_R\cot60^\circ$ by $H$ and integrate. With the azimuth change in radians, the required harmonic mean airspeed is

$$
D=\cot60^\circ\,\Delta\chi-\Delta\operatorname{asinh}(v_z/H)
=g_0\int_{t_1}^{t_2}\frac{dt}{V(t)},\qquad
V_\mathrm{harmonic}=\frac{g_0(t_2-t_1)}{D}.
$$

The [highest vertical rate code](height-mode.md#checking-the-speed-of-descent) represents a descent exceeding 32,608 ft/min. To favor the hypothesis, increase the initial reported descent speed by one 64 ft/min step and decrease the final one by the same amount. If the final code is saturated, use only its lower limit. A faster final descent would reduce the required mean further.

| Five consecutive reports ending at | Elapsed | Upper bound on required harmonic mean | Lower bound on speed at each report |
|---|---:|---:|---:|
| Flightradar24, first saturated | 2.037 s | 183.8 m/s | 290.4 m/s |
| Flightradar24, last unsaturated | 2.091 s | 184.5 m/s | 289.5 m/s |
| Open archive, first saturated | 2.090 s | 187.9 m/s | 290.8 m/s |
| Open archive, last unsaturated | 2.000 s | 176.0 m/s | 289.9 m/s |

The first interval spanned 17:49:01.669–03.706. The air path turned 6.42° right. A harmonic mean cannot be lower than the minimum speed during the interval. Meeting the first result would require the speed to fall below 184 m/s between reports no more than 0.577 s apart. The horizontal speed alone exceeded 242 m/s at all five reports.

The baseline held the [modeled wind](../public/data/air.json) at its value at 17:49:03. We repeated each test with 435 constant winds, adding horizontal vectors of 0, 10 and 20 m/s at 5° intervals and vertical offsets of −20, 0 and +20 m/s. We allowed ±1 kt, ±0.1° and ±0.05 s at each report. The first interval's upper bound remained below 230.5 m/s and the sampled speeds above 262.1 m/s. With only the final two reports in that interval, the bounds overlapped in 404 of 435 cases. These stress tests give no probabilities or bounds on actual sensor errors. Rapid changes in wind, force direction or attitude and unequal delays between reported fields can invalidate the assumptions.

### How fast would the speed have to change?

Let $V_s$ be a lower bound on speed at all five reports, $V_h$ the upper bound on the harmonic mean and $\Delta t_{\max}$ the largest gap between successive reports. When $V_s>V_h$, continuity requires at least one minimum no greater than $V_h$ within a gap. The nearer endpoint of that gap lies at most $\Delta t_{\max}/2$ away. By the mean value theorem, differentiable airspeed would have to satisfy

$$
\max_t \left|\frac{dV}{dt}\right|\ \geq\
\frac{2(V_s-V_h)}{\Delta t_{\max}}.
$$

For the first five-report interval, the bound is 370 m/s². Combining the most favorable bounds from the entire sensitivity grid, even if they correspond to different wind cases, reduces it to 93 m/s² rounded down. The largest allowed time gap increases from 0.5761 s to 0.6761 s when the endpoints are shifted independently by 0.05 s. These are minimum rates of change of scalar speed required by the hypothesis. They do not represent recorded accelerations or structural loads.

The [interactive diagram](https://learjet60.danroy.uk/#view=analysis&section=bank&utc=1) shows a separate calculation at 0.1 s intervals. The fitted tilt first reached 60° within the displayed window at 17:48:51.4, about 12 s before the radio report. The smoothing intervals overlap. Agreement at that point cannot date the observation, calibrate the radio clock or establish the direction of roll.

## Timing and reproduction

We added [0.099 s](receiver-check.md) to [Flightradar24 granular](https://www.flightradar24.com/blog/flight-tracking-news/major-incident/learjet-60-crashes-near-west-palm-beach-florida/) timestamps. Each of the eight complete velocity reports before saturation and the first at the limit matched one open snapshot within 1 s, 1 kt and 0.1°. All eight earlier rates agreed with the geometric field and one also agreed with the barometric field. Snapshot times were 0.277–0.402 s later. Both networks can receive the same transmissions. The CSV does not identify the [vertical rate source](https://www.faa.gov/documentlibrary/media/advisory_circular/ac_20-165b.pdf#page=38).

Save the granular file as lj-gr in the directory specified by LJ_CACHE, or in .cache by default. With Python 3.11 or later and NumPy, run the [generator](../scripts/bank_check.py) from the repository root to verify the [published summaries](../public/data/bank-check.json). The script checks a known level turn and a synthetic descending turn with changing speed and irregular sample times.

~~~sh
python3 scripts/bank_check.py --check
~~~
