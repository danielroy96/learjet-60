# Reading the cloud view

**HRRR clouds** are on from the start in the natural-colour Follow camera and can be switched off. The sky illustrates where two hourly weather analyses place airborne water and ice. It cannot show the actual cockpit view, resolve a cloud boundary at the time of a particular ADS-B report, or establish icing, turbulence, system failures or a cause. **The aircraft and fragment calculations do not read the rendered clouds.**

The [weather data notes](cloud-data.md) explain the source fields, uncertainty, and a separate GOES-19 check. The volume uses the 1 November 2026 [17:00 UTC](https://noaa-hrrr-bdp-pds.s3.amazonaws.com/hrrr.20261101/conus/hrrr.t17z.wrfprsf00.grib2.idx) and [18:00 UTC](https://noaa-hrrr-bdp-pds.s3.amazonaws.com/hrrr.20261101/conus/hrrr.t18z.wrfprsf00.grib2.idx) NOAA HRRR analyses. GOES and radar imagery remain separate. The replay does not move a modelled cloud to fit a radar return.

## How to interpret the picture

- The model grid covers the approaching aircraft from about 17:41 UTC. The camera must be inside the local volume. The effect fades at the margins and when zooming out to two kilometres from the subject. Outside coverage the underlying scenery and general sky remain available. A clear view there says nothing about the weather.
- Inside the grid, higher concentrations can obscure the terrain. Each hourly field covers many kilometres per original weather column. Exact gaps between clouds, their lighting, apparent thickness and the instant the ground becomes visible are illustrative.
- A depth test deliberately keeps the aircraft and nearby parts visible. The effect begins beyond a plane at least 90 metres in front of the observer and always beyond the subject distance. Analytical overlays remain legible even when distant terrain is obscured. No visibility distance should be inferred from this view.

## Rendering method

[The renderer](../src/clouds.js) loads the [metadata](../public/data/cloud.json) and [binary volume](../public/data/cloud.bin) on demand. The scene uses kilometres east, up and south. It adds 17 ft to site-relative height to approximate mean sea level. Half-texel offsets align samples with the centres of the stored points. No vertical exaggeration is applied.

The application decodes the four concentrations in g/m³ **before** interpolation. For each hour it stores two display weights in a half-precision texture. The first is 115 times the cloud-water concentration plus 25 times cloud ice plus 3.7 times combined snow and graupel. The second is 0.85 times rain. These are adjustable visual coefficients. The source fields cannot specify the size distribution or optical properties of the particles the aircraft actually encountered. Rain adds a smoother veil to avoid turning a shaft of rain into a low cloud deck.

The shader interpolates these weights in three dimensions and linearly between the two hours. A fixed, seeded pattern at several scales varies the first weight in world coordinates and leaves empty cells empty. Within five kilometres of the camera, a finest scale adds wisps a few metres across. It is decoration, far below the resolution of the model. This gives consistent perspective when orbiting or reversing playback. There is no attempt to reconstruct cloud motion between scans, microphysics or local turbulence.

The renderer samples each line of sight from near to far and accumulates light with exponential attenuation. Short samples towards the Sun suggest self-shadow. Light also falls with the amount of cloud above, scaled to the [satellite optical depth](light-and-fire.md#sky-and-road), and turns grey deep in the cloud. Longer samples use the coarse field. The simulation approximates ground clipping using the site elevation, fades the upper 400 metres of the volume and stops by 34 km along any ray. It also samples the field towards the Sun at 500 m intervals to soften direct illumination on the aircraft without flicker from the fine texture.

To limit rendering cost, the cloud pass runs below screen resolution. Four neighbouring rays sample staggered depths. The compositor blends each point with its neighbours, giving the four depths equal weight. The aircraft, terrain and annotations retain their usual resolution. A paused or stationary camera gets one higher-quality pass. If a download fails, the scene remains usable and switching the cloud control off and on retries the request.
