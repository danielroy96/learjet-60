<script setup>
import {computed,toRef,ref,onMounted,onUnmounted} from 'vue'
import {clock,fmt} from '../../data.js'
import {liftAt,liftEnd,liftRows,liftStart,upsetModels} from '../../liftHistory.js'
import {exchanges} from '../../radioTimeline.js'
import ReplayRange from '../shared/ReplayRange.vue'
import TextAction from '../shared/TextAction.vue'
import Reference from '../shared/Reference.vue'
import LinkRow from '../shared/LinkRow.vue'

const props=defineProps({data:Object,settings:Object,utc:Boolean})
const time=toRef(props.settings,'liftTime')
const file=props.data['lift-history'],{summary}=file
const all=liftRows(file),rows=all.filter(p=>p.utc_s>=liftStart&&p.utc_s<=liftEnd)
const models=upsetModels(file)
const best=Math.min(...models.map(p=>p.score))
const joint=props.data['elevator-limits'].caps.find(c=>c.maxBeta===300)
const release=[joint.first,joint.last]
const now=computed(()=>liftAt(all,time.value))
const zone=computed(()=>props.utc?'UTC':'EST')
const stamp=(t,part=false)=>clock(t,props.utc,part)
const percent=v=>fmt(100*v)+'%'
const readback={start:exchanges[1].end-2.1,end:exchanges[1].end}
const calls=[[64109,'Mayday'],[64119,'Overspeed'],[64143,'60° bank']]
const screen=ref(null),pixels=ref(700)
let observer
onMounted(()=>{
 observer=new ResizeObserver(([e])=>{if(e.contentRect.width>0)pixels.value=Math.max(250,e.contentRect.width)})
 observer.observe(screen.value)
})
onUnmounted(()=>observer?.disconnect())
const left=44
const x=t=>left+(t-liftStart)/(liftEnd-liftStart)*(pixels.value-left-10)
const y=v=>28+150*(1.3-v)/1.3
const z=v=>214+62*(1-v)
const line=(f,scale)=>rows.map(p=>x(p.utc_s).toFixed(1)+','+scale(f(p)).toFixed(1)).join(' ')
const band=computed(()=>line(p=>p.high_95,y)+' '+[...rows].reverse().map(p=>x(p.utc_s).toFixed(1)+','+y(p.low_5).toFixed(1)).join(' '))
const ticks=computed(()=>pixels.value<430?[64080,64110,64140,64170]:[64080,64095,64110,64125,64140,64155,64170])
function locate(e){
 if(e.type==='pointermove'&&!e.currentTarget.hasPointerCapture(e.pointerId))return
 if(e.type==='pointerdown')e.currentTarget.setPointerCapture(e.pointerId)
 const rect=e.currentTarget.getBoundingClientRect()
 const f=((e.clientX-rect.left)*pixels.value/rect.width-left)/(pixels.value-left-10)
 time.value=Math.round(2*(liftStart+Math.max(0,Math.min(1,f))*(liftEnd-liftStart)))/2
}
const commit=()=>screen.value.dispatchEvent(new Event('change',{bubbles:true}))
</script>

<template>
 <p><b>The wing lost lift over many seconds, without the large drag of a deep stall.</b> Lift per unit of dynamic pressure fell from its level-flight value to about {{percent(summary.minimum[1])}} of it by {{stamp(summary.minimum[0])}} {{zone}}. It partly recovered to {{percent(summary.recovered[1])}}, then fell again as the aircraft rolled. The estimate needs no aircraft weight.</p>
 <div ref="screen" class="lf-plot">
  <div class="lf-now"><time>{{stamp(now.utc_s,true)}} {{zone}}</time><span>Lift <b class="lf-lift">{{percent(now.lift_ratio)}}</b></span><span>Load <b>{{fmt(now.load_g,2)}} g</b></span><span>Drag less thrust <b class="lf-drag">{{fmt(-now.along_g,2).replace('-','−')}} g</b></span><span>Mach <b>{{fmt(now.mach,2)}}</b></span></div>
  <svg class="lf-chart" :viewBox="'0 0 '+pixels+' 318'" role="img" :aria-label="'Lift relative to level flight, and drag less thrust per unit weight. At '+stamp(now.utc_s)+' lift was '+percent(now.lift_ratio)+' of the level value.'"
   @pointerdown="locate" @pointermove="locate" @pointerup="commit">
   <rect :x="x(release[0])" y="24" :width="Math.max(2,x(release[1])-x(release[0]))" height="264" fill="#64dce0" opacity=".16"/>
   <rect :x="x(readback.start)" y="24" :width="x(readback.end)-x(readback.start)" height="264" fill="#bd9cff" opacity=".22"/>
   <g v-for="v in [0,.5,1]" :key="v">
    <line :x1="left" :x2="pixels-10" :y1="y(v)" :y2="y(v)" :stroke="v===1?'#667789':'#283748'"/>
    <text :x="left-6" :y="y(v)+4" text-anchor="end">{{100*v}}%</text>
   </g>
   <g v-for="v in [0,1]" :key="'d'+v">
    <line :x1="left" :x2="pixels-10" :y1="z(v)" :y2="z(v)" stroke="#283748"/>
    <text :x="left-6" :y="z(v)+4" text-anchor="end">{{v}} g</text>
   </g>
   <text :x="left" y="14" class="lf-title">Lift compared with level flight</text>
   <text :x="left" y="206" class="lf-title">{{pixels<430?'Drag less thrust':'Drag less thrust, per unit weight'}}</text>
   <g v-for="[t,name] in calls" :key="t">
    <line :x1="x(t)" :x2="x(t)" y1="24" y2="288" stroke="#bd9cff" stroke-dasharray="3 4"/>
    <text v-if="pixels>=520" :x="x(t)+4" y="36" class="lf-call">{{name}}</text>
   </g>
   <polygon :points="band" fill="#ffb657" opacity=".2"/>
   <polyline :points="line(p=>p.lift_ratio,y)" stroke="var(--amber)" stroke-width="2.3" fill="none"/>
   <polyline :points="line(p=>-p.along_g,z)" stroke="#ff9d87" stroke-width="2" fill="none"/>
   <text v-for="t in ticks" :key="t" :x="x(t)" y="308" :text-anchor="t===64170?'end':'middle'">{{stamp(t).slice(pixels<430?3:0)}}</text>
   <line :x1="x(now.utc_s)" :x2="x(now.utc_s)" y1="20" y2="290" stroke="#ecf5ff"/>
   <circle :cx="x(now.utc_s)" :cy="y(now.lift_ratio)" r="4.5" fill="var(--amber)" stroke="#111923" stroke-width="1.5"/>
  </svg>
  <ReplayRange id="lift-time" v-model:value="time" :min="liftStart" :max="liftEnd" :step=".5" label="Archive time, seconds since midnight UTC" :value-text="stamp(now.utc_s,true)"/>
  <div class="lf-jumps">
   <UButton type="button" size="xs" color="neutral" variant="soft" data-lift-time="readback" @click="time=64094.5">Climb readback</UButton>
   <UButton type="button" size="xs" color="neutral" variant="soft" data-lift-time="low" @click="time=summary.minimum[0]">Lowest lift</UButton>
   <UButton type="button" size="xs" color="neutral" variant="soft" data-lift-time="second" @click="time=summary.steepest_second_loss[1][1]">Second loss</UButton>
   <TextAction :data-seek="now.utc_s">View flight</TextAction>
  </div>
  <p class="fine">Violet block: the crew read back the climb clearance, placed to about 1 s. Dashed lines: reported calls. Cyan block: release times at which both elevator groups land within 500 m in the drag-only model. The amber band covers 5th to 95th percentiles, including assumed wind and density errors. Single drag values carry about ±0.1 g, so averages over many seconds are more reliable. An error common to both receiver networks is not included.</p>
 </div>
 <div class="lf-pair">
  <div>
   <h3>Which upset fits the first 23 seconds?</h3>
   <div class="lf-table" tabindex="0" role="region" aria-label="Fit of each upset model">
    <table><thead><tr><th>Model</th><th>Height error</th><th>Climb rate error</th><th>Misfit</th></tr></thead>
     <tbody><tr v-for="p in models" :key="p.name" :class="{'lf-best':p.score===best}"><td>{{p.label}}</td><td>{{fmt(p.height)}} m</td><td>{{fmt(p.climb,1)}} m/s</td><td>{{fmt(p.score)}}</td></tr></tbody>
    </table>
   </div>
   <p class="fine">Each model was refitted to height, groundspeed and vertical rate at {{file.scenarios[0].reports/3}} fixes. Errors are root mean squares. Misfit is a relative score with assumed measurement errors. It gives no probability.</p>
  </div>
  <div>
   <h3>What this supports</h3>
   <ul>
    <li><b>A deep, lasting stall is unlikely.</b> Tripling the cruise drag does not fit. A brief or mild stall at the start cannot be excluded.</li>
    <li><b>The aircraft did not pitch over at once.</b> Lift took about 15 to 20 s to fall. A sudden failure fits only if the aircraft then responded slowly, as it would after losing its pitch stability. Trim movement, a control input, ice or growing damage could also act over that time.</li>
    <li><b>A gust alone does not explain it.</b> The vertical wind would have to change by about 40 m/s here, and this model leaves out the way a stable aircraft turns into a gust. With that included, no gust alone fits.</li>
    <li><b>Something raised the nose again</b> between {{stamp(summary.minimum[0])}} and {{stamp(summary.recovered[0])}}. That is compatible with some pitch control remaining. It is not proof of it.</li>
    <li><b>The second loss was fastest near {{stamp(summary.steepest_second_loss[1][1])}}</b>, about 3 to 6 s before the modelled elevator releases. The match was found after looking at the data.</li>
   </ul>
   <LinkRow>
    <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/lift-history.md">Method and limits</Reference>
    <Reference href="./data/lift-history.json">Results</Reference>
    <TextAction data-study="energy">Energy check</TextAction>
   </LinkRow>
  </div>
 </div>
</template>

<style>
#lift-test{container-type:inline-size}
.lf-now,.lf-jumps{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;font-size:12px;color:#acbfd3}
.lf-now b,.lf-now time{font:13px var(--mono);color:var(--text)}
.lf-now .lf-lift{color:var(--amber)}
.lf-now .lf-drag{color:#ff9d87}
#lift-test .lf-chart{display:block;width:100%;height:318px;touch-action:pan-y;cursor:crosshair;margin-top:8px}
#lift-test .lf-chart text{font:11px var(--mono);fill:#b1c4d9}
#lift-test .lf-chart .lf-title{font:12px var(--sans,inherit);fill:#d5e1ee}
#lift-test .lf-chart .lf-call{fill:#cdb6ff}
.lf-jumps{margin-top:8px;gap:8px}
.lf-plot{padding-inline:4px}
.lf-pair{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:28px;border-top:1px solid var(--edge);margin-top:14px;padding-top:6px}
#lift-test .lf-pair ul{padding-left:18px;margin:8px 0}
#lift-test .lf-pair li{margin:7px 0}
#lift-test td:not(:first-child),#lift-test th:not(:first-child){text-align:right}
#lift-test td:not(:first-child){white-space:nowrap}
#lift-test .lf-table{overflow:auto}
#lift-test th{white-space:normal;vertical-align:bottom}
#lift-test .lf-best td{color:var(--amber)}
@container (max-width:760px){.lf-pair{grid-template-columns:minmax(0,1fr);gap:6px}}
@container (max-width:420px){.lf-now{gap:4px 12px}#lift-test td,#lift-test th{padding-inline:4px;font-size:12px}}
</style>
