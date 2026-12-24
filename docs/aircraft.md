# N722BD exterior model

The 3D model is an original illustration of the Learjet 60. Its measured mesh envelope is 17.90 m from nose to tail and 13.34 m across the winglets. The map converts every metre to 0.001 km. The close-up inset uses a separate camera. Landing gear is shown retracted, so the mesh height differs from the published aircraft height on its wheels.

## Sitting in the cockpit

Choose **Cockpit** in the Aircraft tab to [sit in either crew seat](https://learjet60.danroy.uk/#view=aircraft&cam=cockpit) with the aircraft level and at rest. Drag to look around. Switches, lights and instruments show a typical state before taxi, with both engines idling. **Same seat in the flight replay** opens the [pilot view](cockpit.md) at the current replay time. The cockpit document lists the references and limits of the interior model.

## Matching the aircraft to the map

The [magnified view](../src/inset.js) uses the same camera axes as the map and recentres the projected image on the aircraft. This keeps the nose aligned in north-up views even near a corner of the screen. The inset has its own scale. The main scene and the ground scale bar always use the physical model size.

For a camera facing along negative z, let the aircraft centre in camera coordinates be (x, y, −d). A local offset (u, v, w) then has screen displacement proportional to (u + xw/d, v + yw/d) divided by (1 − w/d). The inset applies this projection to the model in metres. It fits all of the original part bounds with one magnification and holds those bounds as the pieces come off. [Projection tests](../tests/inset.test.js) compare the centre, nose, wings and tail with the original map across viewing angles, screen sizes and distances.

## What informed the shape

- The [Business & Commercial Aviation Learjet 60 three-view, page 5](https://d16bsf97ryvc45.cloudfront.net/Media/2013/01/learjet_60.pdf#page=5) guided the proportions of the fuselage, nacelles, swept surfaces, T-tail, winglets and two fixed ventral fins.
- An [additional dimensioned three-view of the 60XR, page 5](https://9d34f34766b82f91ce87-fa905c8c11750b1ef1f5c9ae1c86dbf6.ssl.cf2.rackcdn.com/4749/pdf/B2h0gWBnZE344PlUN8KCiggAccNJfcYOTPvkAtNiXutvN.pdf#page=5) provided a cross-check on the planform and engine spacing. N722BD was a Learjet 60.
- [Mike Illien’s 2024 photograph of N722BD](https://commons.wikimedia.org/wiki/File:N722BD_Sint_Maarten_(1).jpg) shows the starboard side in its final paint. It fixed the stripes, the registration, the six starboard windows, the emergency exit, the fin and the starboard details of the nose and engine.
- [A sale listing for the same airframe, serial 271, as N954WS](https://aircraftexchange.com/jet-aircraft-for-sale/details/845/2004-bombardier-learjet-60) shows the port side in the same scheme. It fixed the main door, the five port windows and the port stripes. The registration on that side is taken from the starboard photograph.

The photograph of N722BD is credited in the aircraft panel. No photograph is stored in the model, which uses procedural geometry, paint and reflections.

We recovered the camera position for each photograph from known points on the airframe, then viewed the model from the same place. The points agree to about 10 pixels root mean square on the port image and 16 on the starboard image, where the aircraft spans nearly 3,000 pixels. That is roughly 6 and 10 cm on the airframe. It is not a survey, and the lens distortion of both cameras is unknown.

The drawings do not establish exact surface contours. Details such as engine internals, access panels, airfoil sections and the upper and lower surfaces are illustrative. The aerials, probes and static ports follow the photographs where they can be seen. The model cannot supply aerodynamic coefficients, structural loads or reliable fragment dimensions.

The cockpit windows have two outlines. The outer glass and its metal surround follow the photographs. The opening seen from the crew seats keeps the shape described in the [cockpit notes](cockpit.md), because the photographs do not show the inner trim.

Bright paint rolls off softly before it reaches white, so that the shape stays visible in full sun. The aircraft also casts shadows on itself from the direction of the sun used by the scene.

## What changes during a fragment trial

The [NTSB preliminary report, Figure 4 and pages 6–7](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=6) links labels to approximate recovery locations. A location can represent multiple pieces. It supplies no fracture outline or separation time for this model.

| Figure 4 label | Illustration |
|---|---|
| 1 | A mid-section of the left elevator |
| 5 | The left outboard elevator section, grouping two pieces found together |
| 2 and 7 | Illustrative skin patches on the right ventral fin. The fixed fin remains in place. |
| 3 and 4 | Aileron and ventral fin skins. Side is unspecified, so the model leaves those surfaces intact. |
| 6 and 8 | Insufficient information to select an attachment point |

The two fin panels and elevator cuts are visual examples. Their sizes and locations within those components are uncertain. Their mesh dimensions do not enter the fall calculation.

### Close-up surfaces

The [slow-motion view](separation.md) uses the same moving panels. Drag across zero to compare their installed positions and the first 100 ms of the selected model.

The [construction references](control-surfaces.md) describe aluminium elevator skins, a tip cover and bonded honeycomb delta fins. In the model, the elevator sections retain the airfoil taper. Narrow painted seams and a recessed, plain section at each cut help show which edge faces forward. The outboard illustration stays together as one group throughout the replay. The right-fin patches have a satin painted face, a thin edge and a muted pattern on the inner face to suggest the bond surface. The fixed fins remain attached.

These are rendering choices. The evidence does not establish the sheet thicknesses, seam locations, adhesive residue, fracture surfaces or retained internal structure of the recovered pieces. The model omits counterweights, fittings and torn edges. The [geometry check](../tests/detached-parts.test.js) verifies that each moving piece uses the same mesh as its installed counterpart and retains its original illustrated dimensions and release point.

