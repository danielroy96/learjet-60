<script setup>
import {computed,toRef,ref,onMounted,onUnmounted} from 'vue'
import {clock,fmt} from '../../data.js'
import {autopilotLimit,pitchAt,pitchCases,pitchCrossing,pitchEnd,pitchRows,pitchStart} from '../../pitchModel.js'
import ReplayRange from '../shared/ReplayRange.vue'
import TextAction from '../shared/TextAction.vue'
import Reference from '../shared/Reference.vue'
import LinkRow from '../shared/LinkRow.vue'

const props=defineProps({data:Object,settings:Object,utc:Boolean})
const time=toRef(props.settings,'pitchTime')
const file=props.data['pitch-model'],rows=pitchRows(file),cases=pitchCases(file)
const {equivalents:need,before}=file
const crossing=pitchCrossing(rows,autopilotLimit),lowest=pitchAt(rows,need.utc_s)
const now=computed(()=>pitchAt(rows,time.value))
const zone=computed(()=>props.utc?'UTC':'EST')
const stamp=(t,part=false)=>clock(t,props.utc,part)
const signed=(v,n=1)=>fmt(v,n).replace('-','−')+'°'
const range=a=>[a[1],a[2]].map(v=>fmt(Math.abs(v),1)).sort((p,q)=>p-q).join('–')+'°'
const calls=[[64109,'Mayday'],[64119,'Overspeed']]
const screen=ref(null),pixels=ref(700)
let observer
onMounted(()=>{
 observer=new ResizeObserver(([e])=>{if(e.contentRect.width>0)pixels.value=Math.max(250,e.contentRect.width)})
 observer.observe(screen.value)
})
onUnmounted(()=>observer?.disconnect())
const left=44
const x=t=>left+(t-pitchStart)/(pitchEnd-pitchStart)*(pixels.value-left-10)
const y=v=>28+150*(5-v)/45
const z=v=>222+66*(1-v)/5
const line=(k,scale)=>rows.map(p=>x(p.utc_s).toFixed(1)+','+scale(p[k]).toFixed(1)).join(' ')
const area=(k,scale)=>line(k+'_high_95',scale)+' '+[...rows].reverse().map(p=>x(p.utc_s).toFixed(1)+','+scale(p[k+'_low_5']).toFixed(1)).join(' ')
const ticks=computed(()=>pixels.value<430?[64080,64110,64140]:[64080,64095,64110,64125,64140])
function locate(e){
 if(e.type==='pointermove'&&!e.currentTarget.hasPointerCapture(e.pointerId))return
 if(e.type==='pointerdown')e.currentTarget.setPointerCapture(e.pointerId)
 const rect=e.currentTarget.getBoundingClientRect()
 const f=((e.clientX-rect.left)*pixels.value/rect.width-left)/(pixels.value-left-10)
 time.value=Math.round(2*(pitchStart+Math.max(0,Math.min(1,f))*(pitchEnd-pitchStart)))/2
}
const commit=()=>screen.value.dispatchEvent(new Event('change',{bubbles:true}))
</script>

<template>
 <p><b>The nose went down over about 17 seconds, not in a single jolt.</b> It dropped about {{fmt(-lowest.pitch_deg)}}° by {{stamp(need.utc_s)}} {{zone}}. A stable aircraft would have resisted a single gust. The disturbance itself was small, equal to about {{fmt(need.stabilizer_deg[0],1)}}° of stabiliser trim. Several causes could supply it.</p>
 <div ref="screen" class="pm-plot">
  <div class="pm-now"><time>{{stamp(now.utc_s,true)}} {{zone}}</time><span>Pitch change <b class="pm-pitch">{{signed(now.pitch_deg)}}</b></span><span>Trim change needed <b class="pm-need">{{signed(now.needed_deg)}}</b></span></div>
  <svg class="pm-chart" :viewBox="'0 0 '+pixels+' 322'" role="img" :aria-label="'Estimated pitch change and the trim change needed to cause it. At '+stamp(now.utc_s)+' the nose had moved '+signed(now.pitch_deg)+'.'"
   @pointerdown="locate" @pointermove="locate" @pointerup="commit">
   <g v-for="v in [0,-10,-20,-30]" :key="v">
    <line :x1="left" :x2="pixels-10" :y1="y(v)" :y2="y(v)" :stroke="v===autopilotLimit?'#bd9cff':'#283748'" :stroke-dasharray="v===autopilotLimit?'5 4':null"/>
    <text :x="left-6" :y="y(v)+4" text-anchor="end">{{signed(v,0)}}</text>
   </g>
   <text :x="pixels-12" :y="y(autopilotLimit)-6" text-anchor="end" class="pm-call">Autopilot limit</text>
   <g v-for="v in [0,-2,-4]" :key="'n'+v">
    <line :x1="left" :x2="pixels-10" :y1="z(v)" :y2="z(v)" stroke="#283748"/>
    <text :x="left-6" :y="z(v)+4" text-anchor="end">{{signed(v,0)}}</text>
   </g>
   <text :x="left" y="14" class="pm-title">Change in pitch attitude</text>
   <text :x="left" y="214" class="pm-title">{{pixels<430?'Trim change needed':'Change in trimmed angle of attack needed'}}</text>
   <g v-for="[t,name] in calls" :key="t">
    <line :x1="x(t)" :x2="x(t)" y1="24" y2="292" stroke="#667789" stroke-dasharray="3 4"/>
    <text v-if="pixels>=520" :x="x(t)+4" y="34">{{name}}</text>
   </g>
   <polygon :points="area('pitch',y)" fill="#64dce0" opacity=".25"/>
   <polyline :points="line('pitch_deg',y)" stroke="var(--cyan)" stroke-width="2.3" fill="none"/>
   <polygon :points="area('needed',z)" fill="#ffb657" opacity=".2"/>
   <polyline :points="line('needed_deg',z)" stroke="var(--amber)" stroke-width="2.3" fill="none"/>
   <text v-for="t in ticks" :key="t" :x="x(t)" y="312" :text-anchor="t===64140?'end':'middle'">{{stamp(t).slice(pixels<430?3:0)}}</text>
   <line :x1="x(now.utc_s)" :x2="x(now.utc_s)" y1="20" y2="294" stroke="#ecf5ff"/>
   <circle :cx="x(now.utc_s)" :cy="y(now.pitch_deg)" r="4.5" fill="var(--cyan)" stroke="#111923" stroke-width="1.5"/>
  </svg>
  <ReplayRange id="pitch-time" v-model:value="time" :min="pitchStart" :max="pitchEnd" :step=".5" label="Archive time, seconds since midnight UTC" :value-text="stamp(now.utc_s,true)"/>
  <div class="pm-jumps">
   <UButton type="button" size="xs" color="neutral" variant="soft" data-pitch-time="limit" @click="time=Math.round(2*crossing)/2">Past 10° down</UButton>
   <UButton type="button" size="xs" color="neutral" variant="soft" data-pitch-time="largest" @click="time=need.utc_s">Largest change</UButton>
   <TextAction :data-seek="now.utc_s">View flight</TextAction>
  </div>
  <p class="fine">These are estimates from the flight path, with no measured attitude. They assume still vertical air and wings close to level, which becomes less reliable after {{stamp(64116)}} as the turn begins. Bands cover the 5th to 95th percentiles.</p>
 </div>
 <div class="pm-pair">
  <div>
   <h3>Which disturbance fits the first 23 seconds?</h3>
   <div class="pm-table" tabindex="0" role="region" aria-label="Fit of each disturbance">
    <table><thead><tr><th>Disturbance</th><th>Height error</th><th>Misfit</th></tr></thead>
     <tbody><tr v-for="p in cases" :key="p.name" :class="{'pm-best':p.score<2*cases[1].score}"><td>{{p.label}}</td><td>{{fmt(p.rms[0])}} m</td><td>{{fmt(p.score)}}</td></tr></tbody>
    </table>
   </div>
   <p class="fine">Amber rows fit about equally well or better. Lower is closer, and scores are not probabilities. We found no published Learjet 60 trim rate. Its flight manual says trim in cruise runs at about a quarter of the takeoff rate, the same ratio as here. The slow and fast rates come from Learjet 35A maintenance limits, and the autopilot rate from a Learjet 23. The rising-air case has two extra adjustable values and asks for a gust of 20 m/s, the most we allowed.</p>
  </div>
  <div>
   <h3>What this means</h3>
   <ul>
    <li><b>Losing the left elevator from a neutral position looks too weak.</b> It would shift trim by about {{range(need.left_elevator_lost_deg)}}, against the {{fmt(-need.trim_change_deg)}}° needed. In a NASA wind-tunnel test of another aircraft, one elevator was only about 5% of the tail’s steadying effect. The nose would need to lose about a quarter or more to drift down by itself. A jam, or an elevator already holding a load, could do more.</li>
    <li><b>A continuous trim run at the slow rate would fit.</b> It takes about {{range(need.stabilizer_deg)}} of stabiliser movement, based on Bombardier figures for the Learjet 55. The fast rate and a Learjet 23 autopilot rate fit poorly. This does not show that the trim moved.</li>
    <li><b>The cockpit recording could test it.</b> The Learjet 60 clicks in the headsets and speakers when the stabiliser has moved for up to a second with the flaps up. About {{range(need.both_elevators_deg)}} of elevator would have the same effect without the clicks.</li>
    <li><b>A slow change alone does not fit closely.</b> Some lost thrust or added drag from about {{stamp(64101)}} would close the gap, and the data cannot show which. Rising air of 20 m/s or more would too, but the climb suggests only about 5 m/s.</li>
    <li><b>Several explanations remain.</b> With that help, a slow trim run, short trim movements, a slowly moving elevator or at least three separate steps could each fit. So could one sudden loss of the aircraft’s pitch stability, because the nose would then drift down slowly by itself. The flight data cannot tell these apart.</li>
    <li><b>An autopilot working normally should not have commanded all of it.</b> Its nose-down limit is 10°, passed at about {{stamp(crossing)}} if the aircraft started near level.</li>
    <li><b>No strong downdraft shows in radar or satellite data.</b> The nearest scan was 45 s earlier and 1.8 km higher, so a brief gust could have been missed.</li>
    <li><b>A gust does not remove the need for a slow change at the aircraft.</b> We tried the two together. Some rising air near the start fits best, but the flight data cannot show how strong any gust was.</li>
    <li><b>The aircraft was slower before the climb.</b> Estimated Mach fell from {{fmt(before.speeds[0][2],2)}} to {{fmt(before.speeds[1][2],2)}} in {{fmt(before.speeds[1][0]-before.speeds[0][0])}} s. That is close to the Mach 0.73 turbulence speed, so it may have been deliberate. Ice or a change in wind could also explain it.</li>
   </ul>
   <LinkRow>
    <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/pitch-model.md">Method and limits</Reference>
    <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/slow-change.md">Slow causes we tested</Reference>
    <Reference href="./data/pitch-model.json">Results</Reference>
    <TextAction data-study="lift">Lift and drag</TextAction>
   </LinkRow>
  </div>
 </div>
</template>

<style>
#pitch-test{container-type:inline-size}
.pm-plot{padding-inline:4px}
.pm-now,.pm-jumps{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;font-size:12px;color:#acbfd3}
.pm-now b,.pm-now time{font:13px var(--mono);color:var(--text)}
.pm-now .pm-pitch{color:var(--cyan)}
.pm-now .pm-need{color:var(--amber)}
#pitch-test .pm-chart{display:block;width:100%;height:322px;touch-action:pan-y;cursor:crosshair;margin-top:8px}
#pitch-test .pm-chart text{font:11px var(--mono);fill:#b1c4d9}
#pitch-test .pm-chart .pm-title{font:12px var(--sans,inherit);fill:#d5e1ee}
#pitch-test .pm-chart .pm-call{fill:#cdb6ff}
.pm-jumps{margin-top:8px;gap:8px}
.pm-pair{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:28px;border-top:1px solid var(--edge);margin-top:14px;padding-top:6px}
#pitch-test .pm-pair ul{padding-left:18px;margin:8px 0}
#pitch-test .pm-pair li{margin:7px 0}
#pitch-test .pm-table{overflow:auto}
#pitch-test th,#pitch-test td:first-child{white-space:normal;vertical-align:bottom}
#pitch-test td:not(:first-child),#pitch-test th:not(:first-child){text-align:right}
#pitch-test td:not(:first-child){white-space:nowrap}
#pitch-test .pm-best td{color:var(--amber)}
@container (max-width:760px){.pm-pair{grid-template-columns:minmax(0,1fr);gap:6px}}
@container (max-width:420px){.pm-now{gap:4px 12px}#pitch-test td,#pitch-test th{padding-inline:4px;font-size:12px}}
</style>
