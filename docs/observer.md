# South Military Trail observer geometry

**Independent reconstruction · Greenacres, Florida · November 1, 2026**

N722BD · Learjet 60 · NTSB investigation ERA27MA026

[Fixed view, north](https://learjet60.danroy.uk/#view=site&cam=ground) · [Tracking view, south](https://n722bd.danroy.uk/#view=site&cam=ground&south=1&trackJet=1)

## 1. Factual information

The [NTSB preliminary report, p. 4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4), described a steep, nose-down descent in video recordings. The report identified the sidewalk and westernmost traffic lane as the initial impact area. The reference coordinates were 26.632833° N, 80.113077° W (p. 7).

The [archived automatic dependent surveillance–broadcast (ADS-B) data](../public/data/a9ab17.json) contained 16 position reports from 12:49:24.75 through 12:49:32.75 eastern standard time (EST). The initial position at 12:49:24.75 was interpolated between two reports. The last report indicated a geometric height of 325 ft. Its navigation integrity category (NIC) was 0. The archive provided no horizontal containment radius for that position.

The preliminary report assigned 12:49:42 EST to the 325 ft observation. The [difference of 9.25 s](time-check.md) remains unresolved. The last observation ends the measured track. The [projection to first contact](final-gap.md) adds 0.4 s to the replay. During this interval the display identifies the line of sight to the model reference point and reports nose clearance separately. The subsequent crater view uses a different inspection camera in the same surveyed scene.

## 2. Method of reconstruction

### 2.1 Observer locations

The two locations were selected on the modeled west sidewalk to provide unobstructed lines of sight. Neither position represents a known witness or camera. A third view follows a [dashcam whose lens and position were fitted to a recording](light-and-fire.md#the-dashcam). It moves with that car, so table 1 and the results below do not apply to it. The eye height was assumed to be 1.70 m above the [local terrain](terrain.md). Elevations were interpolated from the road grid, relative to the 5.18 m North American Vertical Datum of 1988 (NAVD 88) surface at the reference point. Coordinate precision in table 1 is provided for reproducibility.

**Table 1. Assumed observer locations relative to the reference point.**

| Station | Latitude (° N) | Longitude (° W) | East (m) | North (m) | Eye elevation relative to site (m) |
| --- | ---: | ---: | ---: | ---: | ---: |
| North | 26.634187 | 80.113063 | 1.40 | 150.00 | 1.706 |
| South | 26.631389 | 80.113175 | −9.76 | −160.00 | 1.532 |

### 2.2 Coordinate transformation

Let $\lambda$ and $\phi$ denote east-positive longitude and north-positive latitude in degrees. The subscript $0$ denotes the reference point. The local scale factors are 99,584 m/° east and 110,798 m/° north. The aircraft height $h$ is the reported geometric height in feet. The adopted local geoid separation is $N_g \approx -93$ ft. The reference ground elevation $H_0$ is approximately 17 ft above mean sea level. These approximations do not constitute a surveyed transformation between height datums.

$$
E=99\,584(\lambda-\lambda_0),\quad
N=110\,798(\phi-\phi_0),\quad
U=0.3048(h-N_g-H_0). \tag{1}
$$

All three components are in meters. For the final observation,

$$
U=0.3048[325-(-93)-17]\ \mathrm{m}=122.22\ \mathrm{m}\approx 401\ \mathrm{ft}. \tag{2}
$$

The displayed height is relative to the elevation at the reference point. It does not account for the height of buildings, trees, or utility lines directly beneath the aircraft.

### 2.3 Line of sight

Let $\Delta E$, $\Delta N$, and $\Delta U$ denote the aircraft coordinates minus the observer coordinates. The horizontal distance $D$, slant range $R$, true bearing $\beta$ measured clockwise from north, and elevation angle $\epsilon$ are

$$
D=\sqrt{\Delta E^2+\Delta N^2},\qquad R=\sqrt{D^2+\Delta U^2}. \tag{3}
$$

$$
\beta=\operatorname{atan2}(\Delta E,\Delta N) \bmod 2\pi,\qquad
\epsilon=\operatorname{atan2}(\Delta U,D). \tag{4}
$$

The angles are converted from radians to degrees for display. At the northern station, the unadjusted final archive position gives

$$
R=\sqrt{(38.73\ \mathrm{m})^2+(-167.51\ \mathrm{m})^2+(120.52\ \mathrm{m})^2}\approx210\ \mathrm{m}. \tag{5}
$$

### 2.4 Image projection

Let $\alpha$ denote the azimuth of the optical axis clockwise from true north, and $\eta$ its elevation. The relative position from section 2.3 has horizontal components across and along the viewing direction,

$$
X=\Delta E\cos\alpha-\Delta N\sin\alpha,\qquad
F=\Delta E\sin\alpha+\Delta N\cos\alpha. \tag{6}
$$

Resolving the remaining components into height above the optical axis and depth gives

$$
Y=\Delta U\cos\eta-F\sin\eta,\qquad
Z=F\cos\eta+\Delta U\sin\eta. \tag{7}
$$

For a viewport $W$ pixels wide and $H$ pixels high, vertical field of view $\psi$ and positive depth $Z$, the pinhole projection is

$$
f=\frac{H}{2\tan(\psi/2)},\qquad
x=\frac{W}{2}+f\frac{X}{Z},\qquad
y=\frac{H}{2}-f\frac{Y}{Z}. \tag{8}
$$

The origin is at the upper left. The [interactive video comparison](https://learjet60.danroy.uk/#view=analysis&section=video) uses $W=1920$, $H=1080$ and $\psi=99^\circ$. In the wide fixed view, the northern observer looks along 142° true and the southern observer along 038° true, both at 37° elevation for this viewport. The [level view](https://n722bd.danroy.uk/#view=site&cam=ground&levelRoad=1&t=64172.75) uses zero elevation and follows the sidewalk alignment. Its azimuth is $180^\circ+\arctan(0.036)$ from the north station and $\arctan(0.036)$ from the south station. The [comparison](visual-evidence.md#comparison-with-the-observer-model) uses these assumed directions without fitting a camera to any recording.

## 3. Results and limitations

The [registration used in the replay](final-gap.md#horizontal-registration) offsets the model 10.39 m east and 3.39 m north at the last archive time. The sightline display uses this modeled position. Aircraft records retain the original coordinates.

**Table 2. Calculated sightlines at 12:49:32.75 EST.**

| Station | Slant range (m) | Bearing (° true) | Elevation angle (°) |
| --- | ---: | ---: | ---: |
| North, archive | 210 | 167.0 | 35.0 |
| North, displayed | 209 | 163.3 | 35.1 |
| South, archive | 193 | 19.3 | 38.6 |
| South, displayed | 199 | 22.5 | 37.4 |

The apparent elevation angle varied with observer location. Neither elevation angle represents aircraft pitch or flightpath angle. During the last 2 s, the geometric height decreased approximately 591 m over a horizontal displacement of 242 m. The [mean path inclination](visual-evidence.md) was about 68° below horizontal.

At a given station all three views use the same eye position. The wide fixed and level views share a field of view that accommodates the display dimensions. The tracking view uses a nominal 14° vertical field of view. The aircraft and terrain retain their physical dimensions. The scale bar represents a plane perpendicular to the viewing axis at the depth of the aircraft.

Aircraft attitude, component separation, cloud appearance, and ground conditions are illustrative. The default [roll estimate](orientation.md) depends on a kinematic model. With **Modelled bank** off, the reference pose aligns the longitudinal axis with the flightpath and sets roll to zero. The selected [fragment model](fragment-method.md) determines the illustrated condition of the tail. Survey imagery predates the accident. Vehicles from the survey are hidden in these views. Actual visibility, aircraft attitude, and precise position at impact could not be established from the available data.

[Geometry implementation](../src/observer.js) · [Verification tests](../tests/observer.test.js) · [Survey input](../public/terrain/road.bin)
