<script setup>
import {computed} from 'vue'
import {clock,fmt,END,NIC} from '../../data.js'
import {useRoll,orientationAt,flightPose} from '../../performance.js'
import Segment from '../shared/Segment.vue'
import Reference from '../shared/Reference.vue'
import PanelNote from '../shared/PanelNote.vue'
import TextAction from '../shared/TextAction.vue'

const props=defineProps({state:Object,data:Object})
const modes=[['track','Flight path'],['roll','Modelled bank']]
const t=computed(()=>Math.min(props.state.t,END))
const zone=computed(()=>props.state.utc?'UTC':'EST')
const est=computed(()=>orientationAt(props.data,t.value))
const path=computed(()=>flightPose(props.data,t.value,false))
const direction=n=>n==null?'—':fmt(Math.abs(n))+'°'+(Math.abs(n)<.5?'':n>=0?' right':' left')
const bank=(time,interval)=>direction(orientationAt(props.data,time,interval)?.bank)
const angles=pose=>fmt(pose.track,1)+'° / '+fmt(pose.slope,1)+'°'
</script>

<template>
 <article class="pose-method">
  <PanelNote>The archive contains no measured roll, heading or body pitch. Both orientations are illustrative. The aircraft and its route use the same physical scale.</PanelNote>
  <Segment field="pose" :items="modes" :value="useRoll(state)?'roll':'track'" aria-label="Aircraft orientation"/>
  <p><b>Flight path</b> aligns the nose with the ground track and geometric path angle. The wings remain level as a visual reference.</p>
  <p><b>Modelled bank</b> aligns the nose with the estimated velocity through the air. The model estimates bank from the specific force perpendicular to that velocity. It assumes negligible sideslip, angle of attack and side force. These assumptions are particularly uncertain during a loss of control.</p>
  <template v-if="est">
   <h3>{{clock(t,state.utc,true)}} {{zone}}</h3>
   <div class="kv"><span>Ground track / path angle</span><b>{{angles(path)}}</b></div>
   <div class="kv"><span>Model air track / slope</span><b>{{angles(est)}}</b></div>
   <div class="kv"><span>Force direction · 8 s</span><b>{{direction(est.bank)}}</b></div>
   <div class="kv"><span>3 s / 12 s comparison</span><b>{{bank(t,3)}} / {{bank(t,12)}}</b></div>
   <p v-if="est.magnitude<=1">The estimated specific force in the normal plane is 1 m/s² or less. At this time the model uses the level-wing reference.</p>
   <PanelNote v-if="est.shortened||t>=NIC">Time intervals shorten near the end of the trace. The final position integrity category is zero. The estimates for the last few seconds have additional uncertainty.</PanelNote>
  </template>
  <p v-else>Local wind data cover only the final five minutes. The model uses the flight path where an estimate is unavailable.</p>
  <h3>Compare the radio call</h3>
  <p>The crew reported a 60° bank at {{clock(64143,state.utc)}} {{zone}}. The 8 s model gives {{bank(64143,8)}}. A 3 s interval gives {{bank(64143,3)}}. A computed direction past 90° does not establish that the aircraft rolled inverted. The model cannot determine load direction relative to the airframe.</p>
  <p>Changing the orientation leaves the ADS-B positions, separation times and calculated landings unchanged. Top down shows the ground-track projection.</p>
  <p>
   <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/orientation.md">Method and checks</Reference>
   · <TextAction data-source="physics" icon="ArrowUpRight">References</TextAction>
  </p>
 </article>
</template>
