<script setup>
import {computed,toRef} from 'vue'
import {clock,fmt} from '../../data.js'
import Segment from '../shared/Segment.vue'
import ReplayRange from '../shared/ReplayRange.vue'
import TextAction from '../shared/TextAction.vue'

const props=defineProps({file:Object,utc:Boolean,settings:Object})
const scan=props.file.scan
const caps=scan[0].cases.map((a,i)=>[i,a.cap==null?'All tests':a.cap+' s'])
const rules=[['miss','Shared tilt'],['noTilt','Zero tilt'],['separate','Independent']]
const choice=toRef(props.settings,'scanCap'),rule=toRef(props.settings,'scanRule'),index=toRef(props.settings,'scanIndex')
const results=computed(()=>scan.map(row=>{
 const c=row.cases[choice.value]
 const miss=c[rule.value]
 return {t:row.t,c,miss,high:Math.max(...miss)}
}))
const row=computed(()=>results.value[index.value])
const passing=computed(()=>results.value.filter(r=>r.high<=500))
const stamp=time=>clock(time,props.utc,true)+(props.utc?' UTC':' EST')
const max=computed(()=>{
 const v=Math.max(...results.value.map(a=>a.high))
 return [1000,2000,4000,6000,10000,14000,18000].find(limit=>v<=limit)||20000
})
const x=t=>58+(t-scan[0].t)*610/(scan.at(-1).t-scan[0].t)
const y=v=>221-v/max.value*190
function select(e){
 const b=e.currentTarget.getBoundingClientRect()
 const point=(e.clientX-b.left)*700/b.width
 const deltas=scan.map(r=>Math.abs(point-x(r.t)))
 index.value=deltas.indexOf(Math.min(...deltas))
}
</script>
<template>
 <h3>How does the result depend on the release time?</h3>
 <p>Each bar shows the larger of the two horizontal misses after fitting both groups at the indicated time. The grid covers 29 possible releases in the hourly wind analysis. Each group may use a shorter glide than the selected limit, including no glide. Lift, if present, starts after 15 s.</p>
 <section class="turn-sensitivity scan" aria-label="Release time sensitivity">
  <div>
   <div class="scan-cap">
    <label>Maximum time under lift</label>
    <Segment :items="caps" field="scan-cap" aria-label="Maximum glide duration" :value="choice" @select="choice=$event"/>
   </div>
   <svg data-bookmark viewBox="0 0 700 270" role="img" aria-label="Larger miss in kilometres by release time. The dashed line marks 500 m. Use the slider below to inspect each bar." @click="select">
    <rect x="44" :y="y(500)" width="642" :height="221-y(500)" fill="#1b393b"/>
    <g v-for="f in [0,.5,1]" :key="f">
     <path :d="'M44 '+y(f*max)+'H686'" stroke="#435361"/>
     <text x="38" :y="y(f*max)+6" text-anchor="end">{{f*max/1000}}</text>
    </g>
    <text x="16" y="15">km</text>
    <g v-for="r in results" :key="r.t">
     <path :d="'M'+x(r.t)+' 221V'+y(r.high)" stroke-width="10" :stroke="r===row?'#ffc580':r.high<=500?'#70e6ef':'#8499b3'"/>
    </g>
    <path :d="'M44 '+y(500)+'H686'" stroke="#cdebea" stroke-width="1.6" stroke-dasharray="5 5"/>
    <circle :cx="x(row.t)" :cy="y(row.high)" r="7" fill="#ffc580" stroke="#0a121c" stroke-width="2"/>
    <text v-for="t in [64100,64120,64140,64160]" :key="t" :x="x(t)" y="253" text-anchor="middle">{{clock(t,utc).slice(3)}}</text>
   </svg>
   <div class="turn-readouts">
    <label for="scan-time">{{stamp(row.t)}}</label>
    <span>1 · {{fmt(row.miss[0])}} m</span><span>5 · {{fmt(row.miss[1])}} m</span>
   </div>
   <ReplayRange id="scan-time" label="Tested time of release" :min="0" :max="scan.length-1" :value="index" :aria-valuetext="stamp(row.t)" @update:value="index=$event"/>
  </div>
  <section>
   <div class="scan-cap">
    <label>Lift direction</label>
    <Segment field="scan-rule" aria-label="Tilt constraint" :items="rules" :value="rule" @select="rule=$event"/>
   </div>
   <p class="fine">{{rule==='miss'?'Both groups use the same tilt if gliding.':rule==='noTilt'?'Lift is confined to the vertical plane of air-relative motion.':'Each group can have a different tilt.'}} The horizontal line marks 500 m.</p>
   <div class="recovery-meta">
    <div>Both within 500 m <b>{{passing.length}} of {{scan.length}} times</b></div>
    <div v-if="passing.length">First matching sample <b>{{stamp(passing[0].t)}}</b></div>
    <template v-if="rule==='miss'">
     <div>Glide time, 1 / 5 <b>{{row.c.duration.map(v=>fmt(v)).join(' / ')}} s</b></div>
     <div v-if="row.c.tilt!=null">Lift tilt <b>{{fmt(row.c.tilt,2)}}°</b></div>
    </template>
   </div>
   <TextAction :data-seek="row.t">View aircraft at this time</TextAction>
  </section>
 </section>
 <p>We also tested release at {{stamp(file.vertical[0].t)}}, before a 12.44 s gap in the open archive. At that fix the reported geometric rate was +{{fmt(file.vertical[0].fpm)}} ft/min. With that rate and {{fmt(file.vertical[0].example[0].tilt,2)}}° of tilt, the fitted groups glided for {{fmt(file.vertical[0].example[0].duration)}} and {{fmt(file.vertical[0].example[1].duration)}} s. The outboard solution reached the upper limit for the glide drag parameter. This separate test does not establish a failure during the climb.</p>
 <p class="fine">Glide direction is sensitive to small horizontal speeds through the air. In a finer initial search, requiring at least 5 m/s of horizontal airspeed during lift retained three qualifying times at the 60 s limit. A 10 m/s requirement retained none. These are sensitivity tests. The motion of the actual fragments is unknown.</p>
 <p class="fine">The times are unevenly spaced. A count of matching samples is neither a duration nor a probability. “All tests” includes gliding to ground contact. This search limits mass per face area to 32 kg/m², so its tumbling model cannot reach the baseline drag parameter of 300 kg/m². No time met the 500 m criterion with tumbling alone under this limit.</p>
</template>
<style>
.turn-sensitivity.scan{align-items:start}
.scan-cap label{display:block;font-size:12px;color:var(--muted);margin:0 0 6px}
.scan .turn-readouts{gap:8px 13px}
.turn-sensitivity.scan svg[role=img]{padding-top:3px;overflow:visible}
.report .scan-cap .seg button{font-size:11px;padding:0 7px}
</style>
