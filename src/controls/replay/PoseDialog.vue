<script setup>
import {computed} from 'vue'
import {clock,fmt,END,NIC} from '../../data.js'
import {useRoll,orientationAt,modelOrientationAt,flightPose} from '../../performance.js'
import {minus} from '../../ui.js'
import Segment from '../shared/Segment.vue'
import LinkRow from '../shared/LinkRow.vue'
import Reference from '../shared/Reference.vue'
import PanelNote from '../shared/PanelNote.vue'
import TextAction from '../shared/TextAction.vue'

const props=defineProps({state:Object,data:Object})
const modes=[['track','Flight path'],['roll','Modelled bank']]
const t=computed(()=>Math.min(props.state.t,END))
const zone=computed(()=>props.state.utc?'UTC':'EST')
const est=computed(()=>modelOrientationAt(props.data,t.value))
const path=computed(()=>flightPose(props.data,t.value,false))
const direction=n=>n==null?'—':fmt(Math.abs(n))+'°'+(Math.abs(n)<.5?'':n>=0?' right':' left')
const bank=(time,interval)=>direction(orientationAt(props.data,time,interval)?.bank)
const angles=pose=>fmt(pose.track,1)+'° / '+minus(fmt(pose.slope,1))+'°'
</script>

<template>
 <article class="pose-method">
  <PanelNote>The archive contains no measured roll, heading or body pitch. Both orientations are illustrative. The aircraft and its route use the same physical scale.</PanelNote>
  <Segment field="pose" :items="modes" :value="useRoll(state)?'roll':'track'" aria-label="Aircraft orientation"/>
  <p><b>Flight path</b> aligns the nose with the ground track and geometric path angle. The wings remain level as a visual reference.</p>
  <p><b>Modelled bank</b> is the default in 3D. The nose follows the estimated velocity through the air. The model estimates bank from the specific force perpendicular to that velocity. It assumes negligible sideslip, angle of attack and side force. These assumptions are particularly uncertain during a loss of control.</p>
  <p>During the 0.4 s projection to contact, <b>Site fit</b> turns the aircraft to the attitude that best fits both dashcams, the wing impression and the last track. That is a 60° right bank, with a range of about 48° to 80°. It is an estimate, not a measurement. <b>Motion only</b> holds the last force estimate. <b>Flight path</b> holds its level-wing reference.</p>
  <TextAction data-action="wingCompare" icon="Compass">Compare the wing projection with the site evidence</TextAction>
  <template v-if="est">
   <h3>{{state.t>END?'Last fix · ':''}}{{clock(t,state.utc,true)}} {{zone}}</h3>
   <div class="kv"><span>Ground track / path angle</span><b>{{angles(path)}}</b></div>
   <div class="kv"><span>Model air track / slope</span><b>{{angles(est)}}</b></div>
   <div class="kv"><span>Modelled bank</span><b>{{direction(est.bank)}}</b></div>
   <PanelNote v-if="est.fitWeight">The model {{est.fitWeight===1?'uses a local quadratic fit':'blends a local quadratic fit with the 8 s estimate'}}. Closer reports carry more weight, within ±4 s for horizontal velocity and ±8 s for height.</PanelNote>
   <PanelNote v-else>The model uses the 8 s estimate where reports are sparse or near a gap in coverage.</PanelNote>
   <div class="kv"><span>Force direction · 8 s</span><b>{{bank(t,8)}}</b></div>
   <div class="kv"><span>3 s / 12 s comparison</span><b>{{bank(t,3)}} / {{bank(t,12)}}</b></div>
   <p v-if="est.magnitude<=1">The estimated specific force in the normal plane is 1 m/s² or less. At this time the model uses the level-wing reference.</p>
   <PanelNote v-if="est.shortened||t>=NIC">Time intervals shorten near the end of the trace. The final position integrity category is zero. The estimates for the last few seconds have additional uncertainty.</PanelNote>
  </template>
  <p v-else>Local wind data cover only the final five minutes. The model uses the flight path where an estimate is unavailable.</p>
  <h3>Compare the radio call</h3>
  <p>The crew reported a 60° bank at {{clock(64143,state.utc)}} {{zone}}. At this time the replay model gives {{direction(modelOrientationAt(data,64143)?.bank)}}. A 3 s interval gives {{bank(64143,3)}}. The radio and tracking clocks may differ. A computed direction past 90° does not establish that the aircraft rolled inverted. The model cannot determine load direction relative to the airframe.</p>
  <p>Changing the orientation leaves the ADS-B positions, separation times and calculated landings unchanged. Top down shows the ground-track projection.</p>
  <LinkRow>
   <TextAction data-study="bank">Test the reported bank</TextAction>
   <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/orientation.md">Method and checks</Reference>
   <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/pose-fit.md">Local fit</Reference>
   <TextAction data-source="physics">References</TextAction>
  </LinkRow>
 </article>
</template>
