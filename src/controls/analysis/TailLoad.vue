<script setup>
import {computed,toRef} from 'vue'
import {clock,fmt} from '../../data.js'
import {trimSchedules} from '../../trimSignal.js'
import {loadChoices,loadPages,loadChannels,siteMixes,tiltCases,loadCase,laterCurve,gustTrials} from '../../tailLoad.js'
import Segment from '../shared/Segment.vue'
import FlightChart from '../story/FlightChart.vue'
import LinkRow from '../shared/LinkRow.vue'
import TextAction from '../shared/TextAction.vue'
import Reference from '../shared/Reference.vue'

const props=defineProps({data:Object,settings:Object,utc:Boolean})
const page=toRef(props.settings,'loadPage'),choice=toRef(props.settings,'loadChoice'),mode=toRef(props.settings,'loadMode')
const field=toRef(props.settings,'loadChannel'),tilt=toRef(props.settings,'loadTilt'),mix=toRef(props.settings,'loadMix')
const trial=computed(()=>loadCase(props.data,props.settings))
const plot=computed(()=>laterCurve(props.data['tail-continue'],props.settings))
const zone=computed(()=>props.utc?'UTC':'EST')
const stamp=(v,dec=false)=>clock(v,props.utc,dec)
const signed=(v,n=1)=>fmt(v,n).replace('-','−')
const fs=v=>(v>0?'+':'')+signed(v,3)
const estimates=computed(()=>['broad','weighted'].flatMap(key=>props.data['tail-sites'][key][+mix.value]))
const comparisons=['Common departure time','Separate departure times']
const method='https://github.com/danielroy96/learjet-60/blob/main/docs/tail-load.md'
</script>

<template>
 <div class="loss-study">
  <p><b>Early elevator loss could reproduce part of the motion under restrictive assumptions.</b> The close fits required weak initial pitch stability, a small tail load and changes in other forces. They missed the subsequent easing of the descent. The two recovery sites favored later separation.</p>
  <Segment field="load-page" aria-label="Evidence to compare" :items="loadPages" :value="page" @select="page=$event"/>
  <div v-if="page!=='sites'" class="loss-options">
   <template v-if="page!=='wind'">
   <span>Initial slope (rad⁻¹)</span>
   <Segment field="load-choice" aria-label="Initial pitching moment derivative per radian" :items="loadChoices" :value="choice" @select="choice=$event"/>
   </template>
   <span>Velocity timing for fit</span>
   <Segment field="load-mode" aria-label="Velocity timing" :items="trimSchedules" :value="mode" @select="mode=$event"/>
  </div>
  <template v-if="page==='motion'">
   <p>This calculation removes the aerodynamic effect of the entire left elevator while holding aircraft mass and center of gravity fixed. The change in lift and pitching moment depends on the load the surface carried. Pitch stability and damping change together.</p>
   <div class="loss-summary" aria-live="polite">
    <div><span>Resulting slope</span><strong>{{fs(trial.row.final)}} rad⁻¹</strong><small>{{trial.row.final>0?'Statically unstable':'Statically stable'}}</small></div>
    <div><span>Tail lift coefficient</span><strong>{{signed(trial.row.tail,3)}}</strong><small>Allowed from −0.10 to −0.02</small></div>
    <div><span>Fitted onset · {{zone}}</span><strong>{{stamp(Math.round(trial.row.onset))}}</strong><small>Rounded to one second</small></div>
   </div>
   <p class="fine">Negative initial slopes describe a restoring moment. Values closer to zero indicate weaker stability. The earlier study used −0.40 rad⁻¹ as its least stable starting point. The two weaker cases test that assumption. No measured value was available for N722BD.</p>
   <h3>Which additional changes improve the fit?</h3>
   <div class="loss-bars">
    <div v-for="v in trial.scores" :key="v.id" class="loss-score">
     <span>{{v.label}}</span><span><i :style="{width:100*v.score/trial.max+'%'}"/></span><b>{{fmt(v.score,2)}}</b>
    </div>
   </div>
   <p class="fine">Each row uses the same assumed elevator loss and initial stability. The eight refits allow different combinations of thrust change, wind disturbances up to 5 m/s per component and changes in the assumed drag law. Lower scores indicate closer agreement. They do not give the probability of a failure.</p>
   <p>In the refit with all three adjustments, thrust decreased from {{fmt(100*trial.thrust,1)}}% to {{fmt(100*Math.max(0,trial.thrust+trial.change),1)}}% of aircraft weight. The two wind changes reached about 5 m/s each. The earlier fit above and this refit can have different thrust histories despite their similar scores. The actual thrust and wind changes are unknown.</p>
   <LinkRow><TextAction data-wind-fit @click="page='wind'">Change the wind limits</TextAction></LinkRow>
   <UButton type="button" color="primary" variant="subtle" data-continue-fit @click="page='later'">Check the following ten seconds</UButton>
  </template>
  <template v-else-if="page==='wind'">
   <p>In the closest early loss fits, the modeled wind changes reached the limits of the search. The following tests varied those limits along the flight path and vertically. The two elevator-loss columns identify the assumed initial pitch stability in rad⁻¹. The trim model uses the earlier range of stable initial conditions.</p>
   <table class="loss-table loss-wind">
    <caption>Discrepancy score by wind allowance · lower is closer</caption>
    <thead><tr><th>Per component</th><th>−0.24</th><th>−0.22</th><th>Trim</th></tr></thead>
    <tbody>
     <tr v-for="([key,name],i) in gustTrials" :key="key"><th scope="row">{{name}}</th><td v-for="(score,j) in data['tail-wind'][mode][i]" :key="j">{{fmt(score,2)}}</td></tr>
    </tbody>
   </table>
   <p class="fine">All rows allow changes to thrust and the drag law. The lower thrust test caps initial thrust at 11% of weight and permits only a reduction. The last row places all changes to wind and thrust at or after the modeled pitch disturbance. The other rows allow an earlier change within the simulation.</p>
   <p><b>The early elevator-loss cases were more sensitive to wind than the trim comparison.</b> The measured trajectory does not resolve the wind at the aircraft or establish that the stabilizer moved.</p>
   <UButton type="button" color="primary" variant="subtle" @click="page='later'">Check the following ten seconds</UButton>
  </template>
  <template v-else-if="page==='later'">
   <p>At {{stamp(64113)}} {{zone}}, the fitted parameters were frozen. The comparison uses the next 12 archive reports. The dots show archive observations at their reported times. The two lines continue the original elevator-loss and gradual-trim fits without a new intervention.</p>
   <div class="loss-options">
    <span>Compare</span>
    <Segment field="load-channel" aria-label="Recorded channel" :items="loadChannels" :value="field" @select="field=$event"/>
    <span>After the cutoff</span>
    <Segment field="load-tilt" aria-label="Assumed bank after the cutoff" :items="tiltCases" :value="tilt" @select="tilt=$event"/>
   </div>
   <FlightChart :series="plot.series" :range="plot.range" :step="2" :y="plot.y" :utc="utc" :height="220"
    :title="plot.label+' ('+plot.unit+')'" :label="plot.label+' after the cutoff. Archive points and projections without further control or aerodynamic changes.'"/>
   <div class="loss-summary" aria-live="polite">
    <div><span>Archive · {{stamp(plot.last,true)}}</span><strong>{{signed(plot.at)}} {{plot.unit}}</strong><small>{{zone}} · {{field==='speed'?'horizontal speed':'geometric reference'}}</small></div>
    <div><span>Elevator loss</span><strong>{{signed(plot.fit)}} {{plot.unit}}</strong><small>Difference {{signed(plot.fit-plot.at)}} {{plot.unit}}</small></div>
    <div><span>Gradual trim</span><strong>{{signed(plot.trim)}} {{plot.unit}}</strong><small>Difference {{signed(plot.trim-plot.at)}} {{plot.unit}}</small></div>
   </div>
   <p><b>Both projections missed the easing of the descent.</b> The later motion could reflect an additional control or aerodynamic change, a change in external forces or limitations in the model. The aircraft was accelerating beyond its operating limit.</p>
   <p class="fine">The bank option uses a force estimate from the subsequent flight path. Both options use the same atmospheric reconstruction. These data have been studied previously. This comparison tests extrapolation with the original parameters held fixed.</p>
   <UButton type="button" color="primary" variant="subtle" data-check-locations @click="page='sites'">Check the two recovery sites</UButton>
  </template>
  <template v-else>
   <p>With the weaker initial stability assumptions, several onset fits placed the modeled change near {{stamp(64090)}} {{zone}}. If the material separated and began flying in two groups at that time, how well would the predicted landing positions match the two reported locations?</p>
   <div class="loss-summary loss-times">
    <div><span>Early window · {{zone}}</span><strong>{{stamp(64088)}}–{{stamp(64092)}}</strong><small>Centered on the fitted change</small></div>
    <div><span>Later window · {{zone}}</span><strong>{{stamp(64092)}}–{{stamp(64172.75,true)}}</strong><small>Through the final archived position</small></div>
   </div>
   <div class="loss-options">
    <span>Assumed glide shares</span>
    <Segment field="load-mix" aria-label="Sustained glide for middle and outboard groups" :items="siteMixes" :value="mix" @select="mix=$event"/>
   </div>
   <p class="fine">The middle section is listed first and the outboard pieces second. The calculation tries both a broad distribution of mass and drag and one based on the estimated construction of each section.</p>
   <table class="loss-table">
    <caption>Natural log ratio of mean likelihoods, later to early</caption>
    <thead><tr><th>Release within each window</th><th>Broad</th><th>By section</th></tr></thead>
    <tbody>
     <tr v-for="(name,i) in comparisons" :key="name"><th scope="row">{{name}}</th><td>{{fmt(estimates[i][0],2)}}</td><td>{{fmt(estimates[i+2][0],2)}}</td></tr>
    </tbody>
   </table>
   <p><b>Positive values favor the later interval.</b> The calculation averages over each interval, allowing for the difference in their durations. It uses only the two elevator sites. This score has a different definition from the motion score.</p>
   <p>A detached assembly that stayed together and broke apart later would have followed a different path. Damage to a surface while still attached could also predate these release times.</p>
   <LinkRow><TextAction data-study="sites">Allow either piece to separate early</TextAction><TextAction data-study="assembly">Test a delayed breakup with free rotation</TextAction></LinkRow>
  </template>
  <LinkRow><TextAction data-study="partial">Partial separation and mass shift</TextAction><TextAction data-study="stability">Tail geometry</TextAction><TextAction data-study="onset">Other onset models</TextAction><Reference :href="method">Methods and tables</Reference><Reference :href="'./data/'+({motion:'tail-forces',wind:'tail-wind',later:'tail-continue',sites:'tail-sites'})[page]+'.json'">Numerical results</Reference></LinkRow>
 </div>
</template>

<style>
.loss-study{container-type:inline-size}
.loss-options{display:grid;grid-template-columns:165px 1fr;align-items:center;gap:10px;margin:18px 0;color:var(--soft);font-size:13px}
.flight-ui .loss-study .seg{display:flex;flex-wrap:wrap;gap:2px;justify-self:start;margin-inline:0}
.loss-summary{display:grid;grid-template-columns:repeat(3,1fr);background:var(--ui-bg-muted);border:1px solid var(--ui-border);border-radius:10px;font-size:13px;color:var(--soft);margin:15px 0;font-variant-numeric:tabular-nums}
.loss-summary>div{padding:12px}
.loss-summary strong,.loss-summary small{display:block;margin-top:3px}
.loss-summary strong{font-size:19px;color:#ecf5ff}
.loss-summary small{font-size:12px}
.loss-summary>div:nth-child(2) strong{color:var(--amber)}
.loss-summary>div:nth-child(3) strong{color:var(--cyan)}
.loss-times{grid-template-columns:1fr 1fr}
.loss-times strong{font-size:16px}
.loss-bars{max-width:690px;margin:12px 0}
.loss-score{display:grid;grid-template-columns:142px minmax(0,1fr) 52px;gap:10px;align-items:center;margin:9px 0;font-size:13px;font-variant-numeric:tabular-nums}
.loss-score b{text-align:right}
.loss-score span:nth-child(2){background:var(--ui-bg-muted)}
.loss-score i{display:block;height:9px;background:#7caccb;border-radius:2px}
.loss-score:last-child{color:var(--cyan)}
.loss-score:last-child i{background:var(--cyan)}
.loss-table{width:100%;max-width:675px;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:13px}
.flight-ui .loss-table :is(th,td,caption){padding:8px 5px;white-space:normal;text-align:right}
.flight-ui .loss-table :is(th:first-child,caption){text-align:left}
.loss-wind th:first-child{width:44%}
.loss-table tbody tr{border-top:1px solid var(--ui-border)}
@container(max-width:660px){
 .loss-options{display:flex;flex-direction:column;align-items:stretch;gap:6px}
 .flight-ui .loss-study .seg button{flex:1;justify-content:center;white-space:normal;font-size:12px}
 .loss-summary{grid-template-columns:1fr}
 .loss-summary>div{padding:10px;display:grid;grid-template-columns:1fr auto;align-items:center;gap:3px}
 .loss-summary>div+div{border-top:1px solid var(--ui-border)}
 .loss-summary strong{font-size:16px;margin:0}
 .loss-summary small{grid-column:1/-1}
 .loss-times>div{display:block}
 .loss-score{font-size:12px;grid-template-columns:116px minmax(0,1fr) 44px;gap:6px}
 .loss-table{font-size:12px}
 .flight-ui .loss-table :is(th,td,caption){padding-inline:3px}
}
</style>
