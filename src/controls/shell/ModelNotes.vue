<script setup>
import {fmt} from '../../data.js'
import ActionButton from '../shared/ActionButton.vue'
import UiIcon from '../shared/UiIcon.vue'
import PanelNote from '../shared/PanelNote.vue'

const {data}=defineProps({data:Object})
const {sweep,joint,limits}=data.drift
const standard=Object.entries(joint).filter(([key])=>!key.startsWith('fixed'))
const comparisons=[
 ['Base weather, gravity and drag',joint.main.all.minimax],
 ['Best of '+standard.length+' shared conditions',Math.min(...standard.map(([,trial])=>trial.all.minimax))],
 ['Separate side-force directions, same weather',limits.varyLift.minimax],
 ['Separate side-force directions and wind cases',limits.varyAll.minimax]
]
const documents='https://github.com/danielroy96/learjet-60/blob/main/docs/'
</script>

<template>
 <article class="model-notes">
  <PanelNote>
   This independent simulation estimates possible release times. The NTSB preliminary report does not establish the sequence of component separations or the probable cause of the accident.
  </PanelNote>
  <ActionButton class="text-link" data-study="groups">
   Compare simultaneous and separate releases <UiIcon name="ArrowRight" :size="14"/>
  </ActionButton>

  <h3>Recovery locations</h3>
  <p>
   The eight reference locations correspond to the recovery markers in figure 4 of the NTSB preliminary report.
   The two outboard left elevator pieces share marker 5. Their proximity at recovery does not establish a common release time.
   The mapped locations are approximate and may differ from the points of first ground contact.
  </p>
  <ActionButton class="text-link" data-source="official">Recovery sources <UiIcon name="ArrowRight" :size="14"/></ActionButton>

  <h3>Trajectory calculation</h3>
  <p>
   The base model assigned each fragment the aircraft’s position and velocity at release and assumed no separation impulse.
   The calculation included gravity and aerodynamic drag relative to the moving air. Wind, temperature and density varied with time, position and altitude using NOAA High-Resolution Rapid Refresh analyses.
  </p>
  <p>
   For fragment mass <i>m</i>, drag coefficient <i>C</i><sub>D</sub>, and reference area <i>A</i>, the ballistic coefficient <i>β</i> is expressed in kg/m².
   A lower value produces greater deceleration at the same air density and relative speed.
  </p>
  <math display="block" aria-label="Ballistic coefficient equals mass divided by the product of drag coefficient and reference area">
   <mi>β</mi><mo>=</mo>
   <mfrac><mi>m</mi><mrow><msub><mi>C</mi><mi mathvariant="normal">D</mi></msub><mi>A</mi></mrow></mfrac>
  </math>
  <p>
   The search covered {{sweep.times}} release times in the last 5 minutes of the archived track and {{sweep.betas}} logarithmically spaced values of <i>β</i> from 1 to 300 kg/m².
   For each group the base replay uses the combination that minimized the horizontal distance between the calculated landing point and the recovery marker.
   The replay retains the calculated endpoint.
  </p>
  <p>
   The release times and ballistic coefficients were both fitted to the two horizontal coordinates. Several combinations can produce similar results.
   The fitted coefficient for group 5 reached the upper search limit. That estimate is particularly sensitive to the assumed range.
   The 500 m comparison distance has no statistical confidence level.
  </p>
  <ActionButton class="text-link" data-study="methods">Equations and worked example <UiIcon name="ArrowRight" :size="14"/></ActionButton>

  <h3>Common release time</h3>
  <p>
   A separate calculation assigned all eight groups the same release time and allowed each group its own ballistic coefficient.
   At each tested time the largest of the eight horizontal distances was recorded. The table gives the minimum of these values for each set of assumptions.
  </p>
  <table>
   <thead><tr><th scope="col">Model assumptions</th><th scope="col">Minimum largest distance (m)</th></tr></thead>
   <tbody>
    <tr v-for="[label,miss] in comparisons" :key="label">
     <th scope="row">{{label}}</th><td>{{fmt(miss)}}</td>
    </tr>
   </tbody>
  </table>
  <p>
   The final case combines mutually inconsistent wind conditions. It illustrates sensitivity to the assumptions.
   The available recovery data do not exclude a common release followed by further fragmentation.
  </p>

  <h3>Effect of sustained lift</h3>
  <p>
   The early-release trials applied lift perpendicular to the relative airflow in a vertical plane of fixed azimuth.
   With sustained lift, both elevator groups could reach the vicinity of their recovery markers after an earlier release.
   The available observations do not establish whether either section sustained such a glide.
  </p>
  <p>
   Three plate calculations held mass per unit face area constant and varied drag during the glide.
   The square plate model assumed tumbling outside that interval. The rectangular plate model imposed alignment with the airflow.
   No measured orientation history was available.
  </p>
  <ActionButton class="text-link" data-study="plate">Plate assumptions and results <UiIcon name="ArrowRight" :size="14"/></ActionButton>

  <details>
   <summary>Reading the replay</summary>
   <p>
    Cyan markers follow the simulated trajectories. Gold targets mark approximate recovery locations.
    The aircraft disappears at the last archived fix. In <b>Fragments</b>, the calculation continues to the local ground plane.
    The outlines, fracture locations and rotations are illustrative. Components of unknown shape or side use schematic geometry.
   </p>
   <p>
    Select <b>Part times</b> to display one row per group. Select a name or diamond to move to its modeled release.
    The <b>4 s</b> view separates closely spaced times. Pieces in one group share a modeled time.
   </p>
   <p>
    Hover over or touch a timeline number to highlight the tested release intervals within the 500 m criterion.
    A cyan segment on the route corresponds to the shaded chart interval. A ring and dashed line mark the selected release and its ground projection in the 3D and overhead views.
    Select a number to compare intervals or watch the release at quarter speed.
   </p>
   <p>
    In <b>Flight replay</b>, choose <b>Stay with jet</b> or enable <b>Animate fragments</b> in <b>Map layers</b>.
    The camera follows the aircraft and hides future paths. Turning the layer off restores the intact model.
    <b>Watch separation</b> follows the selected piece.
   </p>
   <p>
    <b>Slow motion</b> on markers 1, 2, 5 and 7 shows the first 0.1 s relative to an aircraft moving in a straight line.
    <a :href="documents+'separation.md'" target="_blank" rel="noopener noreferrer">Close-up method <UiIcon name="ArrowUpRight" :size="14"/></a>
   </p>
  </details>
  <p>
   <a :href="documents+'fragment-method.md'" target="_blank" rel="noopener noreferrer">Method, inputs and validation <UiIcon name="ArrowUpRight" :size="14"/></a> ·
   <a href="./data/drift.json" target="_blank" rel="noopener noreferrer">Trajectory data <UiIcon name="ArrowUpRight" :size="14"/></a>
  </p>
 </article>
</template>

<style scoped>
math{font-family:'STIX Two Math',math;font-size:1.13rem;margin-block:1rem}
table{white-space:normal}
th,td{padding:8px}
th[scope="row"]{font-size:inherit;color:inherit}
th:last-child,td{text-align:right}
td{font-family:var(--mono);font-variant-numeric:tabular-nums}
</style>
