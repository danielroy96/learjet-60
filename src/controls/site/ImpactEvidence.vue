<script setup>
import {computed} from 'vue'
import {approach,contactDelay} from '../../impact.js'
import {fmt} from '../../data.js'
import {crater} from '../../craterProfile.js'
import VideoMotion from './VideoMotion.vue'
import Reference from '../shared/Reference.vue'
import TextAction from '../shared/TextAction.vue'
import PanelNote from '../shared/PanelNote.vue'

const props=defineProps({mode:String,data:Object,settings:Object})
const a=computed(()=>approach(props.data.rows))
const report='https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4'
const method='https://github.com/danielroy96/learjet-60/blob/main/docs/'
</script>

<template>
 <div class="impact-evidence" :class="{'video-study':settings}">
  <template v-if="mode==='site'">
   <h3>Site examination</h3>
   <p>The NTSB documented an elliptical crater about 19 by 15 ft (5.8 by 4.6 m) across the sidewalk and westernmost lane of South Military Trail. Soil was displaced westward. A right wing and winglet impression lay beside the crater.</p>
   <TextAction data-action="wingCompare" icon="Compass">Compare the three attitudes at contact</TextAction>
   <PanelNote>We placed the crater, its long axis and the main trails of loose material by matching <Reference href="https://www.youtube.com/watch?v=OFGF2Zkn8jg&t=45">aerial video</Reference> to lane markings in the county survey. The {{crater.depth}} m depth, pavement fractures and single stones are illustrative. The reported dimensions describe the opening. Pale fill and grey sand follow an <Reference href="https://commons.wikimedia.org/wiki/File:ERA27MA026-img1.jpg">NTSB photograph</Reference>. The wing mark is the model’s right wing and winglet at true size, placed on the mark seen in the video. It stays fixed for all three comparisons. The report gives no drawing of it.</PanelNote>
   <TextAction data-study="imprint">Compare wing contact projections</TextAction>
   <h3>How the replay ends</h3>
   <p>The last archived position was approximately {{fmt(a.height)}} m above site elevation. The replay projects the nose to the impact area. The default site fit uses 60° right bank. With a plan view of the span as the reference, both dashcams and the last track allowed about 48° to 80°. The range depends on how the impression is interpreted. At contact the reference point is still about 8.5 m above the road.</p>
   <div class="impact-calc" role="math" aria-label="Estimated time to first contact">
    <span>Δt ≈</span><span><span>{{fmt(a.drop,2)}} m</span><span>{{fmt(a.down,2)}} m/s</span></span><span>≈ {{contactDelay}} s</span>
   </div>
   <p>The denominator is the downward speed measured from the second dashcam. The last second of ADS-B heights gives {{fmt(a.recent)}} m/s, which we used until 24 December 2026. The aircraft covers {{fmt(a.run,1)}} m horizontally at its last reported speed and track. The end of the path is constrained to the site. The first dashcam gives 279 or 293 m/s, and a slope within 1° of this one. Neither the exact time nor the first point of contact was observed in the archive.</p>
   <p>At contact the replay clock stops. The crater opens and modelled debris flies out over the next 40 s, on its own clock. The recovery operations and subsequent excavation are left out.</p>
   <h3>Fire, light and weather</h3>
   <p>A <Reference href="https://www.youtube.com/watch?v=F3XYRpe90sw">dashcam recording</Reference> gives the outline, colour and timing of the fire, and the way the camera darkened the scene around it. The top of the fire leaves the frame after 3.6 s. A <Reference href="https://www.youtube.com/watch?v=J87iMlvpYTM">second camera</Reference>, about 800 m to the south, shows that the cloud leaned towards about 290°, close to the aircraft’s last track. It also supports the height of the cloud until 5 s, and shows the dark smoke on the far side. Later heights are an estimate. Shapes inside the outline and single flames are illustrative.</p>
   <p>The dark sky follows the same recording, satellite measurements of very thick cloud and sunlight sensors nearby. The road was wet, but no falling rain can be seen in the footage, so none is drawn.</p>
   <TextAction data-study="gap">Compare unconstrained projections</TextAction>
  </template>
  <template v-else>
   <PanelNote>The NTSB reported a rapid, steep nose-down descent consistent with ADS-B. A camera records apparent motion in two dimensions. That angle alone cannot determine body pitch, bank or the order of structural failures.</PanelNote>
   <VideoMotion :data="data" :settings="settings"/>
   <div class="video-claims">
   <h3>Ordering of events</h3>
   <p>In the dashcam video credited to Aki Kuusisto, the aircraft crosses the frame in a few blurred images. A disturbance appears at road level before the bright area expands. If the nose pointed along the path, those images give a right bank of about 59°, with a range of 44 to 78°. At the replay’s speed they fit about 50° best. The replay uses 60°, which also takes in the wing mark, a second camera and the last track. Until 24 December 2026 it used 74.8°, from the wing mark alone. We first published 68–84°, which was too narrow. The recording does not establish an airborne ignition or the exact instant of contact.</p>
   <h3>Apparent damage</h3>
   <p>The visibility of the wings changes between adjacent images. A widely shared enhanced still differs from the sequence. It was excluded from the model. The remaining images do not establish loss of a complete wing, an engine cowling or the tail.</p>
   <p>A comparison with a utility pole also depends on distance and viewing angle. The simulated aircraft retains its 17.90 m overall length in every camera.</p>
   <PanelNote>Part of the left elevator separated before impact. The reviewed recordings do not resolve the first fracture. They cannot establish whether loss of control preceded that fracture or resulted from it.</PanelNote>
   <TextAction data-study="silhouette">Test the elevator outline at five exposures</TextAction>
   <TextAction data-study="elevator">Review the elevator evidence</TextAction>
   <TextAction v-if="settings" data-action="toImpact" icon="MapPin">Inspect the impact crater</TextAction>
   <TextAction v-else data-study="video" icon="BookOpen">Open in Analysis</TextAction>
   <p>External footage shows a fatal accident. No video opens automatically.</p>
   <p><Reference href="https://www.youtube.com/watch?v=NGWC0Rm7Ohs&t=10">10 Tampa Bay · Aki Kuusisto</Reference> · <Reference href="https://www.youtube.com/watch?v=4rOrvv-g5vg">WPEC · PalmBeachGremlins</Reference> · <Reference href="https://www.youtube.com/watch?v=8z_ip_KqB_M&t=8">Roadside view of crater</Reference></p>
   <p><Reference href="https://hoax-alert.leadstories.com/2026/11/fact-check-florida-learjet-crash-sharp-photo-wing-engine-cowling-tail.html">Lead Stories · enhanced still</Reference> · <Reference href="https://www.aap.com.au/factcheck/flight-data-debunks-baseless-florida-jet-crash-conspiracy/">AAP · scale and identity</Reference></p>
   </div>
  </template>
  <p><Reference :href="report">NTSB preliminary report</Reference> · <Reference :href="method+(mode==='site'?'final-gap':'visual-evidence')+'.md'">Method and limitations</Reference> · <Reference :href="method+'light-and-fire.md'">Light and fire</Reference></p>
 </div>
</template>

<style>
.video-study{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:30px}
.video-study>.panel-note,.video-study>p{grid-column:1/-1}
.video-study .video-motion,.video-study .video-claims{min-width:0}
.video-study .video-claims .link-action{display:flex;max-width:100%;text-align:left;white-space:normal}
@media(max-width:890px){.video-study{display:block}}
.impact-evidence h3{color:var(--text);margin:18px 0 6px}
.impact-calc{font:19px "STIX Two Math",serif;display:flex;justify-content:center;align-items:center;gap:12px;padding:15px;background:#101a25;border-radius:8px;color:#f2f7fc}
.impact-calc span span{display:block;text-align:center;padding:2px 6px}
.impact-calc span span:first-child{border-bottom:1px solid}
</style>
