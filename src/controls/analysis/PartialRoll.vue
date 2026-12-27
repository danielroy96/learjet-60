<script setup>
import {computed} from 'vue'
import {clock,fmt} from '../../data.js'
import {cutRolls,rollTrial} from '../../sectionResponse.js'
import Segment from '../shared/Segment.vue'
import LinkRow from '../shared/LinkRow.vue'
import TextAction from '../shared/TextAction.vue'
import Reference from '../shared/Reference.vue'

const props=defineProps({data:Object,settings:Object,utc:Boolean})
const flight=computed(()=>rollTrial(props.data,props.settings))
const trial=computed(()=>flight.value.r)
const x=i=>53+97*i,y=m=>101-38*m/flight.value.interval
const line=row=>row.map((m,i)=>[x(i),y(m)].join(',')).join(' ')
const time=t=>clock(t,props.utc,true)
const deg=(x,n=2)=>Math.abs(x)<.5*10**(-n)?fmt(0,n)+'°':fmt(Math.abs(x),n)+'° '+(x<0?'left':'right')
const fix=props.data['roll-track']
</script>

<template>
 <div class="cut-roll">
  <h3>Comparison with the observed path</h3>
  <p>Between {{time(fix.t0)}} and {{time(fix.t1)}} {{utc?'UTC':'EST'}}, the mean direction changed about {{deg(flight.observed.local)}}. The model estimates the additional turn from an asymmetric loss. Comparing this increment with the observed turn assumes the aircraft would otherwise have flown straight.</p>
  <div class="roll-options">
   <div>
    <span>Opposition to the rolling moment</span>
    <Segment field="cut-roll" :items="cutRolls.slice(0,5)" :value="settings.cutRoll" aria-label="Opposing moment, no initial bank offset" @select="settings.cutRoll=$event"/>
   </div>
   <div>
    <span>Or a constant bank offset</span>
    <Segment field="cut-roll" :items="cutRolls.slice(5)" :value="settings.cutRoll" aria-label="Starting bank offset, no opposing moment" @select="settings.cutRoll=$event"/>
   </div>
  </div>
  <p class="fine" v-if="flight.turn">The full rolling moment acts on top of a constant {{deg(flight.turn,0)}} bank. The initial bank is unknown.</p>
  <p class="fine" v-else>An opposing moment cancels {{fmt((1-flight.scale)*100)}}% of the estimated change at each instant. The initial bank offset is zero. No control input was measured.</p>
  <div class="tail-pair">
   <figure>
    <svg viewBox="0 0 466 226" role="img" aria-label="Transverse displacement in meters from the straight line connecting each path’s endpoints. The horizontal scale is fractional distance.">
     <g v-for="i in [-2,-1,0,1,2]" :key="i">
      <path :d="'M53 '+y(i*flight.interval)+'h388'" :stroke="i?'#314255':'#849ab1'" :stroke-dasharray="i?'0':'4 4'"/>
      <text x="42" :y="y(i*flight.interval)+5" text-anchor="end">{{i*flight.interval}}</text>
     </g>
     <text v-for="i in [0,1,2,3,4]" :key="i" :x="x(i)" y="211" text-anchor="middle">{{i*25}}%</text>
     <text x="440" y="17" text-anchor="end">Right (+) · m</text>
     <g v-for="[key,color] in [['points','var(--amber)'],['reference','var(--cyan)']]" :key="key">
      <polyline :points="line(flight[key])" fill="none" :stroke="color" stroke-width="2.5"/>
      <circle v-for="(v,i) in flight[key]" :key="i" :cx="x(i)" :cy="y(v)" r="4" :fill="color"/>
     </g>
    </svg>
    <figcaption><b>Selected case</b> and <b>integrated archive velocities</b> relative to the line joining each path’s endpoints. The vertical scale adjusts to the selection. A right turn places the middle of the path left of this line.</figcaption>
   </figure>
   <div class="tail-facts" aria-live="polite">
    <span>Modeled change in mean track</span>
    <strong>{{deg(flight.delta)}}</strong>
    <dl>
     <dt>Observed change</dt><dd>{{deg(flight.observed.local)}}</dd>
     <dt>Model at midpoint</dt><dd>{{fmt(flight.points[2],1)}} m</dd>
     <dt>Velocity midpoint</dt><dd>{{fmt(flight.reference[2],1)}} m</dd>
     <dt>Modeled final bank</dt><dd>{{deg(flight.bank,1)}}</dd>
    </dl>
   </div>
  </div>
  <p v-if="flight.allowance!=null" class="cell-fit">After allowing a shift and a small change of direction, the modeled path <b>{{flight.allowance<=0?'crosses all 37 position cells':'requires '+fmt(flight.allowance,2)+' m of extra width on each side to reach all 37 position cells'}}</b> in the ADS-B Exchange record. The cells describe coordinate rounding only.</p>
  <p v-else>This path exceeds the range of directions used for the position cell comparison.</p>
  <p v-if="flight.linearWarning" class="roll-caution">The bank estimate exceeds the 20° screening threshold for this small-angle approximation. The magnitudes above are particularly uncertain.</p>
  <h3>What produces the unopposed turn?</h3>
  <div class="loss-summary">
   <div><span>Air load change</span><strong>{{deg(trial.air)}}</strong><small>At the original center</small></div>
   <div><span>Reference shift</span><strong>{{deg(trial.shift)}}</strong><small>Effect of mass loss</small></div>
   <div><span>Combined effect</span><strong>{{deg(trial.delta)}}</strong><small>With no opposition</small></div>
  </div>
  <p>With no opposing moment or initial bank offset, varying roll inertia and damping gave a track change from {{deg(trial.span[0])}} to {{deg(trial.span[1])}}. Including changes in flight path orientation gave {{deg(trial.adjusted)}} at the central settings.</p>
  <p class="fine">The roll calculation uses the fitted longitudinal motion without feeding the bank back into it. In the unopposed central case the estimated height effect from tilting the lift alone was {{fmt(trial.vertical,1)}} m. The model omits yaw dynamics, sideslip, gusts across the path and unknown control inputs. The results cannot establish a pilot response or date a fracture.</p>
  <LinkRow>
   <TextAction data-compare-pitch @click="settings.cutPage='motion'">Check the pitch fit</TextAction>
   <TextAction data-observed-turn @click="settings.cutPage='track'">Inspect the position cells</TextAction>
   <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/rolling-moment.md">Roll method and checks</Reference>
   <Reference href="./data/roll-response.json">All scenarios</Reference>
  </LinkRow>
 </div>
</template>

<style>
.roll-options{display:grid;gap:14px;color:var(--soft);font-size:13px;margin:18px 0}
.roll-options .seg{margin-top:4px}
.cut-roll .tail-pair svg{font-size:15px}
.cut-roll figcaption b:first-child,.roll-caution{color:var(--amber)}
.cut-roll figcaption b:nth-child(2){color:var(--cyan)}
.cut-roll .loss-summary strong{font-size:17px}
@container(max-width:410px){
 .cut-roll .tail-pair svg{font-size:17px}
 .flight-ui .partial-body .roll-options .seg button{flex-basis:44%}
}
</style>
