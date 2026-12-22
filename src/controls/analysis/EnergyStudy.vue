<script setup>
import {computed,toRef,ref,onMounted,onUnmounted} from 'vue'
import {clock,fmt} from '../../data.js'
import {energyChange,energySeries} from '../../energy.js'
import {energyWidths} from '../../studyMetrics.js'
import Segment from '../shared/Segment.vue'
import ReplayRange from '../shared/ReplayRange.vue'
import TextAction from '../shared/TextAction.vue'
import Reference from '../shared/Reference.vue'
import ActionButton from '../shared/ActionButton.vue'

const props=defineProps({data:Object,settings:Object,utc:Boolean})
const frame=toRef(props.settings,'energyFrame'),width=toRef(props.settings,'energySpan')
const phase=toRef(props.settings,'energyLeg'),cursor=toRef(props.settings,'energyTime')
const stamp=t=>clock(t,props.utc,true)
const zone=computed(()=>props.utc?'UTC':'EST')
const signed=(value,places=0)=>{
 const digits=fmt(Math.abs(value),places)
 return (digits===fmt(0,places)?'':value<0?'−':'+')+digits
}
const labels=['Initial descent','Right turn','Steeper descent']
const components=[['dh','Geometric height','var(--cyan)'],['dk','Speed term','var(--amber)'],['change','Sum','#f0f5ff']]
const data=computed(()=>energySeries(props.data,width.value,frame.value))
const leg=computed(()=>data.value.intervals[phase.value])
const samples=computed(()=>data.value.states.filter(p=>p.t>=leg.value.a.t&&p.t<=leg.value.b.t)
 .map(p=>({...p,...energyChange(leg.value.a,p)})))
const selected=computed(()=>{
 const index=samples.value.findIndex(p=>p.t===cursor.value)
 return index<0?samples.value.length-1:index
})
const now=computed(()=>samples.value[selected.value])
const file=props.data['energy-check']
const crossCheck=computed(()=>file.trials.find(r=>r.shift===file.nominal).intervals[phase.value])
const measured=computed(()=>energyChange(leg.value.a.measured,now.value.measured))
const screen=ref(null),pixels=ref(600)
let observer,redraw
onMounted(()=>{
 observer=new ResizeObserver(([e])=>{
  const w=e.contentRect.width
  cancelAnimationFrame(redraw)
  if(w>0)redraw=requestAnimationFrame(()=>{pixels.value=Math.max(245,w)})
 })
 observer.observe(screen.value)
})
onUnmounted(()=>{observer?.disconnect();cancelAnimationFrame(redraw)})
function pick(i){phase.value=i;cursor.value=null}
function set(i){cursor.value=i===samples.value.length-1?null:samples.value[i].t}
const x=t=>54+(t-leg.value.a.t)/leg.value.dt*(pixels.value-68)
const scale=computed(()=>{
 const values=samples.value.flatMap(p=>components.map(([key])=>p[key]))
 const k=phase.value===0?500:1000
 return {k,lo:k*Math.floor(Math.min(...values)/k),hi:k*Math.ceil(Math.max(...values)/k)}
})
const y=v=>16+192*(scale.value.hi-v)/(scale.value.hi-scale.value.lo)
const ticks=computed(()=>{
 const {lo,hi,k}=scale.value
 return Array.from({length:1+(hi-lo)/k},(_,i)=>lo+i*k)
})
const tickCount=computed(()=>pixels.value<390?3:5)
const points=key=>samples.value.map(p=>x(p.t).toFixed(1)+','+y(p[key]).toFixed(1)).join(' ')
function commit(){screen.value.dispatchEvent(new Event('change',{bubbles:true}))}
function locate(e){
 if(e.type==='pointermove'&&!e.currentTarget.hasPointerCapture(e.pointerId))return
 if(e.type==='pointerdown')e.currentTarget.setPointerCapture(e.pointerId)
 const rect=e.currentTarget.getBoundingClientRect(),u=(e.clientX-rect.left)*pixels.value/rect.width
 const d=p=>Math.abs(x(p.t)-u)
 set(samples.value.reduce((i,p,k)=>d(p)<d(samples.value[i])?k:i,0))
}
</script>

<template>
 <p>In the 21.05 s following the local geometric high, the airplane lost 892 m of height. The increase in speed was equivalent to a gain of 939 m. Over the next 27 s, the gain offset about one quarter of the height loss. Both comparisons use ground-relative velocity and a 5 s vertical speed estimate.</p>
 <div class="en-controls">
  <div><span>Velocity reference</span>
   <Segment field="energy-frame" :items="[['earth','Ground'],['air','Air · HRRR']]" :value="frame" aria-label="Velocity reference" @select="frame=$event"/>
  </div>
  <div><span>Vertical speed interval</span>
   <Segment field="energy-span" :items="energyWidths.map(w=>[w,w+' s'])" :value="width" aria-label="Vertical speed interval" @select="width=$event"/>
  </div>
 </div>
 <div class="en-layout">
  <div>
   <div class="en-heading"><span>Interval · {{zone}}</span><span>Net change</span></div>
   <div class="en-legs" role="group" aria-label="Energy height intervals">
    <ActionButton v-for="(r,i) in data.intervals" :key="i" :data-energy-leg="i" :aria-pressed="i===phase" @click="pick(i)">
     <span>{{labels[i]}}<time>{{stamp(r.a.t)}} – {{stamp(r.b.t)}}</time></span>
     <strong>{{signed(r.change)}} m</strong>
    </ActionButton>
   </div>
   <p class="fine">Energy height is the sum of geometric height and <i>V</i>²/(2<i>g</i>), where <i>V</i> is three-dimensional speed and <i>g</i> is standard gravity. Select an interval, then drag the chart to inspect individual fixes.</p>
   <p v-if="frame==='air'" class="fine">Air-relative speed uses three wind components from the hourly HRRR analyses. Changes in wind affect this quantity. Local gusts are unresolved.</p>
   <p v-else class="fine">Ground-relative speed includes vertical motion. The calculation requires no wind estimate. The result does not represent indicated airspeed.</p>
  </div>
  <div class="en-plot" ref="screen">
   <div class="en-heading"><span>Change from {{stamp(leg.a.t)}} · m</span><b>{{signed(now.change)}} m</b></div>
   <svg class="energy-chart" :viewBox="'0 0 '+pixels+' 242'" role="img"
    :aria-label="labels[phase]+'. Change in geometric height '+signed(leg.dh)+' m, speed term '+signed(leg.dk)+' m and sum '+signed(leg.change)+' m.'"
    @pointerdown="locate" @pointermove="locate" @pointerup="commit">
    <g v-for="v in ticks" :key="v">
     <line x1="54" :x2="pixels-14" :y1="y(v)" :y2="y(v)" :stroke="v===0?'#667789':'#283748'"/>
     <text x="47" :y="y(v)+4" text-anchor="end">{{signed(v)}}</text>
    </g>
    <g v-for="i in tickCount" :key="i" :transform="'translate('+x(leg.a.t+leg.dt*(i-1)/(tickCount-1))+',0)'">
     <path d="M0 210v4" stroke="#728196"/>
     <text y="231" :text-anchor="i===1?'start':i===tickCount?'end':'middle'">{{fmt(leg.dt*(i-1)/(tickCount-1),i===1?0:2)}} s</text>
    </g>
    <line :x1="x(now.t)" :x2="x(now.t)" y1="12" y2="212" stroke="#a0b2c6" stroke-dasharray="3 4"/>
    <g v-for="[key,,color] in components" :key="key">
     <polyline :points="points(key)" :stroke="color" fill="none" stroke-width="2" stroke-linejoin="round" :stroke-dasharray="key==='change'?'6 3':null"/>
     <circle :cx="x(now.t)" :cy="y(now[key])" r="4" :fill="color" stroke="#111923" stroke-width="1.5"/>
    </g>
   </svg>
   <div class="en-values">
    <span v-for="[key,label,color] in components" :key="key">{{label}}<b :style="{color}">{{signed(now[key])}} m</b></span>
   </div>
   <ReplayRange id="energy-fix" label="Aircraft fix in the selected interval" :min="0" :max="samples.length-1" :value="selected" @update:value="set"/>
   <div class="en-now">
    <time>{{stamp(now.t)}} {{zone}}</time>
    <TextAction :data-seek="now.t">View flight</TextAction>
   </div>
  </div>
 </div>
 <div class="en-check">
  <div>
   <h3>Horizontal and vertical motion</h3>
   <p>At {{stamp(now.t)}}, the change in the horizontal speed term was <b>{{signed(now.horizontal)}} m</b>. The change in the vertical term was <b>{{signed(now.vertical)}} m</b>. The net change in specific energy was <b>{{signed(now.perMass,2)}} kJ/kg</b>.</p>
   <p v-if="measured">Substituting the archived geometric vertical rates at the two fixes gives a net change of <b>{{signed(measured.change)}} m</b>.</p>
   <p v-else>The reported geometric rate reached its encoding limit. No energy comparison uses a clipped rate as an exact measurement.</p>
  </div>
  <div>
   <h3>Velocity messages · full interval</h3>
   <p v-if="crossCheck">For the full {{fmt(leg.dt,2)}} s, integrating the Flightradar24 vertical rates gives a height change of <b>{{signed(crossCheck.height)}} m</b>. The speed term changed by <b>{{signed(crossCheck.kinetic)}} m</b>, giving <b>{{signed(crossCheck.change)}} m</b> net in the ground frame.</p>
   <p v-else>Clipping prevents a comparison over this interval. The height-based series ends before the repeated pressure-altitude value and the subsequent change to direct geometric height reports.</p>
   <p class="fine"><template v-if="crossCheck">The comparison uses a +{{file.nominal}} s clock adjustment and no height samples. </template>The receivers can share transmissions.</p>
  </div>
 </div>
 <p class="en-range"><strong>Interval sensitivity.</strong> Using the selected fixes and their immediate neighbours at both ends gives {{leg.sensitivity.count}} combinations. The net change ranges from <b>{{signed(leg.sensitivity.low)}} m</b> to <b>{{signed(leg.sensitivity.high)}} m</b>.<template v-if="leg.sensitivity.low<0&&leg.sensitivity.high>0"> The sign depends on which fixes are used.</template></p>
 <p>These changes cannot isolate drag, engine thrust or the effect of damaged surfaces. The interval boundaries do not identify a fracture time.</p>
 <p class="fine"><Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/energy.md">Calculation and sensitivity</Reference> ·
  <Reference href="./data/energy-check.json">Velocity check</Reference> ·
  <TextAction data-study="exposure">Dynamic pressure at release</TextAction>
 </p>
</template>

<style>
#energy-test{container-type:inline-size}
#energy-test .en-controls,#energy-test .en-controls>div,.en-heading,.en-values,.en-now{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
#energy-test .en-controls{justify-content:flex-start;gap:10px 32px;font-size:13px;color:var(--muted);margin:18px 0}
.en-layout,.en-check{display:grid;grid-template-columns:minmax(290px,1fr) minmax(0,1.8fr);gap:28px;align-items:start}
.en-heading{font-size:12px;color:#acbfd3;padding:6px 0 10px}
.en-heading b,.en-values b,.en-now time{font:13px var(--mono);color:var(--text)}
.en-legs{display:grid;border-top:1px solid var(--edge)}
#energy-test .en-legs button{justify-content:space-between;padding:11px 8px 11px 12px;border-radius:0;border-bottom:1px solid var(--edge);border-left:3px solid transparent;text-align:left;font-size:13px}
#energy-test .en-legs button:hover{background:#1b2736}
#energy-test .en-legs button[aria-pressed=true]{background:#252621;border-left-color:var(--amber)}
.en-legs strong{font:13px var(--mono);white-space:nowrap}
.en-legs button[aria-pressed=true] strong{color:var(--amber)}
.en-legs time{display:block;font:11px var(--mono);margin-top:5px;color:#abbed4}
#energy-test .en-plot{min-width:0}
#energy-test .energy-chart{display:block;width:100%;height:242px;touch-action:pan-y;cursor:crosshair;overflow:visible}
#energy-test .energy-chart text{font:11px var(--mono);fill:#b1c4d9}
#energy-test .en-values{flex-wrap:nowrap;font-size:12px;color:#b4c7da;margin:8px 0 10px;align-items:start}
.en-values b{display:block;margin-top:3px}
.en-values span:last-child{text-align:right}
.en-check{grid-template-columns:1fr 1fr;border-top:1px solid var(--edge);margin-top:16px}
#energy-test .en-range{border-top:1px solid var(--edge);padding-top:14px}
#energy-test #energy-fix{margin:0}
#energy-test .en-now{padding-top:4px}
#energy-test .en-now button{min-height:32px}
#energy-test .en-check h3{margin:15px 0 6px}
#energy-test .en-check p{margin:6px 0}
@container (max-width:700px){
 .en-layout,.en-check{grid-template-columns:1fr;gap:10px}
 #energy-test .en-controls{gap:10px 18px}
}
@container (max-width:349px){
 #energy-test .en-controls>div{align-items:start;flex-direction:column}
 #energy-test .en-values{font-size:11px}
 #energy-test .en-legs button{padding:9px 3px 9px 6px}
 .en-legs time{font-size:10px}
 .en-legs strong,.en-values b{font-size:12px}
}
</style>
