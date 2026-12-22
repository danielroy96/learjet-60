# N722BD exterior model

The 3D model is an original illustration of the Learjet 60. Its measured mesh envelope is 17.90 m from nose to tail and 13.34 m across the winglets. The map converts every metre to 0.001 km. The close-up inset uses a separate camera. Landing gear is shown retracted, so the mesh height differs from the published aircraft height on its wheels.

## What informed the shape

- The [Business & Commercial Aviation Learjet 60 three-view, page 5](https://d16bsf97ryvc45.cloudfront.net/Media/2013/01/learjet_60.pdf#page=5) guided the proportions of the fuselage, nacelles, swept surfaces, T-tail, winglets and two fixed ventral fins.
- An [additional dimensioned three-view of the 60XR, page 5](https://9d34f34766b82f91ce87-fa905c8c11750b1ef1f5c9ae1c86dbf6.ssl.cf2.rackcdn.com/4749/pdf/B2h0gWBnZE344PlUN8KCiggAccNJfcYOTPvkAtNiXutvN.pdf#page=5) provided a cross-check on the planform and engine spacing. N722BD was a Learjet 60.
- [Mike Illien’s 2024 photograph of N722BD](https://commons.wikimedia.org/wiki/File:N722BD_Sint_Maarten_(1).jpg) informed the paint colours, registration and port-side cabin details. The photograph is credited separately in the aircraft panel. The model uses procedural geometry, paint and reflections.

The drawings do not establish exact surface contours. Details such as engine internals, access panels, antenna placement, airfoil sections and the unseen side of the livery are illustrative. The model cannot supply aerodynamic coefficients, structural loads or reliable fragment dimensions.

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

