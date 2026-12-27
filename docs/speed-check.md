# Groundspeed and the easing of the descent

**Independent analysis · N722BD · December 27, 2026**

All flight times are UTC on November 1, 2026, using the archive clock.

[Interactive comparison](https://learjet60.danroy.uk/#view=analysis&section=partial&cutPage=motion&utc=1) · [Investigation record](evidence-review.md#speed-error-and-the-subsequent-easing-of-the-descent) · [Initial response](partial-loss.md) · [Results](../public/data/speed-check.json)

## Finding

All 96 selected early-loss cases underestimated groundspeed and overestimated the rate of descent at 17:48:42.96. Imposing the subsequent increase in groundspeed with an additional force along the air path reduced the final speed discrepancy in every case. **It increased the final vertical-rate discrepancy in every case.** Neither this correction nor a force along the modeled thrust axis reproduced the observed easing of the descent.

This test addresses a possible error in the net forward force while keeping the early model and its pitch response. It does not establish the timing of a separation, the state of the controls, the available thrust or the cause of the later change in motion. A change in thrust or drag that also generated a substantial pitching moment would be a different test.

## Observations and calculation

The [earlier fit](partial-loss.md#3-response-to-an-early-change) ended at 17:48:33.00. The same initial states, winds, pitch parameters, mass and inertia assumptions were retained. The subsequent [12 archive reports](../public/data/tail-continue.json) ended at 17:48:42.96 at a geometric height of 9,753.6 m, a groundspeed of 256.60 m/s and a vertical rate of −104.36 m/s. The speed discrepancy prompted this test after the observations had been examined.

A least-squares polynomial fitted to [Flightradar24 speeds](https://www.flightradar24.com/blog/wp-content/uploads/2026/11/Flightradar24_N722BD_Granular_Data.csv) between 17:48:33 and 17:48:43 supplied a smooth change of speed. Two schedules used the earlier [position-based alignment](velocity-timing.md) of +0.098696 s and the same alignment with a 0.21 s advance. The numbers of messages differed because the endpoints remained fixed. The archive comparison used the original timestamps. The receivers could observe the same transmissions.

**Table 1. Speed estimates.** RMS is the root mean square deviation of reported groundspeeds from the curve. Gain is the change from 17:48:33.00 to 17:48:42.96. The machine-readable file additionally gives the gain at the full 10 s.

| Source | Fit | Reports | RMS (m/s) | Gain (m/s) |
|---|---|---:|---:|---:|
| Granular, aligned | Cubic | 22 | 0.290 | 14.04 |
| Granular, advanced | Cubic | 21 | 0.282 | 14.46 |
| Granular, aligned | Linear | 22 | 0.326 | 13.85 |
| Granular, advanced | Linear | 21 | 0.311 | 14.01 |
| Archive | Cubic | 12 | 0.335 | 15.31 |

Let $u$ denote horizontal groundspeed and $w$ vertical velocity, positive upward. Let $P(t)$ be the fitted speed at elapsed time $t$ after 17:48:33. Imposing only the change in speed preserves each model's initial error and avoids a discontinuity. Thus

$$
u(t) = u(0)+P(t)-P(0).
$$

At each integration stage let $a_x$ and $a_z$ be the current horizontal and vertical accelerations before the extra force, including gravity. For a signed force $F$ in a direction $\chi$ above horizontal, and current aircraft mass $m$,

$$
\frac{F}{m}=\frac{P'(t)-a_x}{\cos\chi},\qquad
\dot w=a_z+[P'(t)-a_x]\tan\chi .
$$

The primary direction was the air-relative flight path. Alternatives were the modeled thrust axis and the horizontal. A positive forward force along a descending path has a downward component. Even the horizontal case changes airspeed, path angle, incidence and aerodynamic forces. Each integration recomputed these quantities from the evolving state.

The added force passed through the current center of gravity. Two further tests applied the air-path and thrust-axis forces through the original center. With modeled pitch $\theta$ and [reference shifts](partial-loss.md) $\Delta x$ forward and $\Delta z$ down, the additional nose-up moment was

$$
\Delta M_y = -F[\Delta x\sin(\chi-\theta)+\Delta z\cos(\chi-\theta)] .
$$

No subsequent heights or vertical rates were fitted. One projection used the force tilt estimated from the later flight path, so that comparison has information about the subsequent motion. A separate calculation assumed zero tilt. The earlier fit and this diagnostic both use an atmospheric profile derived along the archived path. Neither is a blind forecast.

## Results

**Table 2. Span mapping, departure of 8.142 kg with the balance weight, initial pitching moment slope −0.22 rad⁻¹.** Aligned granular cubic and inferred force tilt. Errors are prediction minus observation. RMS values use all 12 reports. Acceleration is the signed average of $F/m$ along the prescribed axis over 9.96 s.

| Added force | Final height error (m) | Final speed error (m/s) | Final rate error (m/s) | Height RMS (m) | Speed RMS (m/s) | Rate RMS (m/s) | Acceleration (m/s²) |
|---|---:|---:|---:|---:|---:|---:|---:|
| None | +36.2 | −4.32 | −16.9 | 68.1 | 2.10 | 8.68 | 0 |
| Air path | +28.3 | +1.30 | −19.1 | 65.3 | 1.60 | 9.46 | 0.72 |
| Thrust axis | +27.8 | +1.30 | −19.2 | 65.1 | 1.60 | 9.51 | 0.73 |
| Horizontal | +33.2 | +1.30 | −17.6 | 67.0 | 1.60 | 8.93 | 0.71 |
| Air path, original center | +27.2 | +1.30 | −19.4 | 64.9 | 1.60 | 9.58 | 0.73 |
| Thrust axis, original center | +26.8 | +1.30 | −19.5 | 64.8 | 1.60 | 9.63 | 0.74 |

With the granular cubic and the force along the air path, the final speed error was within 1.76 m/s across both projections. RMS speed error fell in 186 of 192 comparisons and RMS height error fell in 48. RMS vertical-rate error rose in all 192. The mean extra acceleration ranged from 0.57 to 6.60 m/s². The calculation placed no upper limit on the force. Large corrections can be physically unrealistic. They indicate the scale of disagreement with the assumed dynamics.

Across the 96 settings, two force projections, three speed curves per schedule and five force applications, every corrected final rate was more negative than its uncorrected counterpart. Even the smallest final discrepancy was 15.68 m/s. The comparisons share data and assumptions. Some of the 96 settings converged to the same parameters. The counts are neither independent trials nor probabilities.

Three [earlier alternatives](tail-load.md#3-continuation-to-174843) were evaluated separately. For the aligned schedule with inferred force tilt, the air-path correction changed the final rate error from −43.4 to −46.6 m/s for gradual trim, −35.9 to −39.3 m/s for a change in three stages and −88.8 to −129.3 m/s for abrupt loss of stability. The purely horizontal correction reduced the final discrepancy in some gradual and staged cases by up to 1.95 m/s. None of the three alternatives came within 31 m/s of the final rate across the tests.

## Numerical checks and limitations

A fourth-order Runge–Kutta calculation advanced the early and later states. Without additional force, the 5 ms solution agreed with the previous adaptive solutions to 0.00073 m in height and 0.00005 m/s in vertical rate. Halving the step from 10 to 5 ms changed the reported heights by at most 0.0038 m and vertical rates by at most 0.00046 m/s across all variants. The accumulated speed change agreed with the polynomial difference to within $3\times10^{-11}$ m/s.

A second method substituted the prescribed speed directly into the adaptive equations and integrated the remaining four states. It checked the reference case, an advanced-time area case without the weight and the aligned gradual trim case. The greatest difference was below 0.00016 m in height and 0.00001 m/s in vertical rate. These are numerical comparisons. The actual uncertainty includes changes in aerodynamic coefficients at high Mach number, wind, damaged geometry, control authority and the approximate force projection.

Run `python3 scripts/speed_check.py --check` with the [existing solver environment](tail-load.md) and the cached granular input. The check verifies the saved histories and summary values, including cases where the correction made the agreement worse.
