<script setup>
import {computed,toRef} from 'vue'
import {clock,fmt,rad} from '../../data.js'
import {bankCall,bankStart,bankEnd,bankProfile,bankValues,requiredChange} from '../../bank.js'
import Segment from '../shared/Segment.vue'
import ReplayRange from '../shared/ReplayRange.vue'
import TextAction from '../shared/TextAction.vue'
import Reference from '../shared/Reference.vue'

const props=defineProps({data:Object,settings:Object,utc:Boolean})
const time=toRef(props.settings,'bankTime'),angle=toRef(props.settings,'bankAngle')
const archive=toRef(props.settings,'bankArchive'),limit=toRef(props.settings,'bankLimit')
const stamp=t=>clock(t,props.utc,true),zone=computed(()=>props.utc?'UTC':'EST')
const file=props.data['bank-check'],{lateral,steady}=file
const profile=computed(()=>bankProfile(props.data))
const now=computed(()=>bankValues(props.data,time.value,angle.value))
const trial=computed(()=>steady.windows.find(p=>p.source===archive.value&&p.saturated===Boolean(limit.value)))
const rate=computed(()=>requiredChange(trial.value,true,steady.stressInputs.timeEach))
const degrees=v=>fmt(Math.abs(v),1)+'°'+(v<0?' left':v>0?' right':'')
const side=g=>Math.abs(g)<.005?'≈ 0 g':fmt(Math.abs(g),2)+' g '+(g<0?'left':'right')
const proj=computed(()=>[now.value.normal*Math.sin(angle.value*rad),-now.value.normal*Math.cos(angle.value*rad)])
const x=t=>39+378*(t-bankStart)/(bankEnd-bankStart)
const y=v=>161-(v-40)*2.55
const path=computed(()=>profile.value.samples.map(p=>x(p.t).toFixed(2)+','+y(p.tilt).toFixed(2)).join(' '))
function setTime(e){
 if(e.type==='pointermove'&&!e.currentTarget.hasPointerCapture(e.pointerId))return
 if(e.type==='pointerdown')e.currentTarget.setPointerCapture(e.pointerId)
 const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(e.currentTarget.getScreenCTM().inverse())
 const f=(point.x-39)/378
 time.value=Math.round(10*(bankStart+Math.max(0,Math.min(1,f))*(bankEnd-bankStart)))/10
}
const commit=e=>e.currentTarget.dispatchEvent(new Event('change',{bubbles:true}))
function reset(){time.value=bankCall;angle.value=60}
</script>

<template>
 <p>At {{clock(bankCall,utc)}} {{zone}}, the second in command reported a 60° bank. The <Reference href="https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4">preliminary report</Reference> gives no direction or duration. The aircraft was turning right. The public tracking data contain no roll measurement.</p>
 <p><b>The turn was difficult to reconcile with a sustained 60° right bank</b> if the nose followed the air path and lateral force was negligible. A momentary 60° bank remains possible.</p>
 <div class="bk-pair">
  <div class="bk-fit">
   <h3>Direction of specific force</h3>
   <p class="fine">Drag the trace to compare the fitted tilt with the reported angle. The dashed line marks 60° right.</p>
   <div class="bk-label"><span>Fitted tilt</span><b>{{degrees(now.tilt)}}</b></div>
   <svg viewBox="0 0 432 202" class="bk-chart" role="img" :aria-label="'Force tilt '+degrees(now.tilt)+' at '+stamp(time)+'. Time relative to the bank report.'"
    @pointerdown="setTime" @pointermove="setTime" @pointerup="commit">
    <g v-for="v in [40,50,60,70,80,90]" :key="v">
     <line x1="39" :y1="y(v)" x2="417" :y2="y(v)" :stroke="v===60?'var(--amber)':'#29394c'" :stroke-dasharray="v===60?'5 4':null"/>
     <text x="32" :y="y(v)+4" text-anchor="end" :class="{'bk-ref':v===60}">{{v}}°</text>
    </g>
    <g v-for="s in [-15,-10,-5,0,5]" :key="s">
     <line :x1="x(bankCall+s)" y1="22" :x2="x(bankCall+s)" y2="166" :stroke="s===0?'#b6c2d4':'#233145'" :stroke-dasharray="s===0?'3 4':null"/>
     <text :x="x(bankCall+s)" y="187" :text-anchor="s===-15?'start':'middle'">{{s===0?'Call':(s>0?'+':'−')+Math.abs(s)+' s'}}</text>
    </g>
    <polyline :points="path" stroke="var(--cyan)" stroke-width="2.5" fill="none"/>
    <line :x1="x(time)" y1="16" :x2="x(time)" y2="163" stroke="var(--cyan)"/>
    <circle :cx="x(time)" :cy="y(now.tilt)" r="5" fill="var(--cyan)" stroke="#07101b" stroke-width="1.5"/>
   </svg>
   <div class="bk-label"><label for="bank-time">Archive time · {{zone}}</label><time>{{stamp(time)}}</time></div>
   <ReplayRange id="bank-time" v-model:value="time" :min="bankStart" :max="bankEnd" :step=".1" label="Archive time, seconds since midnight UTC"/>
   <div class="bk-jumps">
    <UButton type="button" size="xs" color="neutral" variant="soft" data-bank-moment="crossing" @click="time=profile.crossing">First 60°</UButton>
    <UButton type="button" size="xs" color="neutral" variant="soft" data-bank-moment="call" @click="reset">Bank report</UButton>
    <TextAction :data-seek="time">View flight</TextAction>
   </div>
  </div>
  <div>
   <h3>What would the bank require?</h3>
   <p class="fine">View from behind, looking along the air path. Assume the nose follows the path. Change the angle to resolve the force along the aircraft axes.</p>
   <div class="bk-label"><span>Required lateral force per unit mass</span><b class="bk-side">{{side(now.residual)}}</b></div>
   <svg class="bk-diagram" viewBox="-132 -98 264 198" role="img" :aria-label="'Assumed bank '+degrees(angle)+'. Lateral component '+side(now.residual)">
    <defs>
     <marker id="bk-tip" orient="auto" markerWidth="4" markerHeight="4" refX="3" refY="2"><path d="M0 0L4 2 0 4Z" fill="var(--cyan)"/></marker>
     <marker id="bk-side" orient="auto" markerWidth="4" markerHeight="4" refX="3" refY="2"><path d="M0 0L4 2 0 4Z" fill="#ff9d87"/></marker>
    </defs>
    <circle r="83" stroke="#2f4054" fill="none"/>
    <path d="M-119 0H119M0 -88V88" stroke="#52647a" stroke-dasharray="3 4"/>
    <text x="-123" y="-6">L</text><text x="123" y="-6" text-anchor="end">R</text>
    <g :transform="'rotate('+angle+')'" fill="#8297b3" stroke="#b3c4da" stroke-width=".9">
     <path d="M-9 2L-78 -3 -82 -13 -81 -1 -9 8H9L81 -1 82 -13 78 -3 9 2Z"/>
     <path d="M-3 0L-2 -33 -30 -34 -30 -35 0 -37 30 -35 30 -34 2 -33 3 0Z"/>
     <path d="M-22 -6L22 -6" stroke-width="3"/>
     <circle r="10" fill="#455870"/><circle v-for="i in [-1,1]" :key="i" :cx="18*i" cy="-7" r="5" fill="#1b2b40"/>
    </g>
    <line :x2="56*proj[0]" :y2="56*proj[1]" stroke="var(--amber)" stroke-width="2.5" stroke-dasharray="4 2"/>
    <line :x2="56*now.right" :y2="-56*now.up" stroke="var(--cyan)" stroke-width="2.4" marker-end="url(#bk-tip)"/>
    <line v-if="Math.abs(now.residual)>.05" :x1="56*proj[0]" :y1="56*proj[1]" :x2="56*now.right" :y2="-56*now.up" stroke="#ff9d87" stroke-width="2.2" marker-end="url(#bk-side)"/>
    <circle r="2.5" fill="white"/>
   </svg>
   <div class="bk-legend"><span>Resultant</span><span>Normal</span><span>Lateral</span></div>
   <div class="bk-label"><label for="bank-assume">Assumed bank</label><time>{{degrees(angle)}}</time></div>
   <ReplayRange id="bank-assume" v-model:value="angle" :min="-90" :max="110" :step=".1" label="Assumed bank in degrees, positive to the right"/>
   <div class="bk-jumps">
    <UButton type="button" size="xs" color="neutral" variant="soft" data-bank-assume="left" @click="angle=-60">60° left</UButton>
    <UButton type="button" size="xs" color="neutral" variant="soft" data-bank-assume="right" @click="angle=60">60° right</UButton>
    <UButton type="button" size="xs" color="neutral" variant="soft" data-bank-assume="fit" @click="angle=Math.round(now.tilt*10)/10">Match tilt</UButton>
   </div>
  </div>
 </div>
 <p>At {{stamp(time)}}, the specific force perpendicular to the estimated air path had components of <b>{{fmt(now.right,2)}} g right</b> and <b>{{fmt(now.up,2)}} g up</b>. Their resultant indicates bank only if the alignment and zero lateral force assumptions hold. The angle control changes this diagram only.</p>
 <p class="fine">At the report, the fitted tilt was {{fmt(lateral.app.tiltDeg,1)}}° right. Varying the fit duration and moving the comparison time by up to 2 s gave {{lateral.fitRange.tiltDeg.map(v=>fmt(v,1)).join('–')}}° across {{lateral.fitRange.count}} overlapping fits. With 60° right roll and sample angles of attack and sideslip from −10° to +10°, the rightward component ranged from {{lateral.bodyRange.bodyRightG.map(v=>fmt(v,2)).join('–')}} g. The ranges show sensitivity to the stated assumptions.</p>
 <div class="bk-test">
  <h3>Could the force have stayed at 60° right?</h3>
  <p>This separate test holds the force direction at 60° right in steady wind. It compares five consecutive velocity reports near the call, without fitting acceleration. Choose which archive and whether to include the first descent rate at the encoding limit.</p>
  <div class="bk-jumps">
   <Segment field="bank-archive" :items="[['fr24','Flightradar24'],['open','adsb.lol']]" :value="archive" aria-label="Velocity archive" @select="archive=$event"/>
   <Segment field="bank-limit" :items="[[0,'Before limit'],[1,'Include limit']]" :value="limit" aria-label="Last rate message" @select="limit=$event"/>
  </div>
  <div class="bk-compare">
   <div>
    <div class="bk-span">{{stamp(trial.start)}} – {{stamp(trial.end)}} {{zone}}</div>
    <div v-for="([key,label,sign],i) in [['harmonicMax','Required harmonic mean','≤'],['sampleMin','Speed at every report','≥']]" :key="key" class="bk-speed">
     <div class="bk-label"><span>{{label}}</span><b>{{sign}} {{fmt(i?Math.floor(trial[key]*10)/10:Math.ceil(trial[key]*10)/10,1)}} m/s</b></div>
     <div aria-hidden="true"><i :style="{width:trial[key]/3.2+'%'}"></i></div>
    </div>
    <p>In {{fmt(trial.duration,3)}} s, the estimated air path turned {{fmt(trial.turnDeg,2)}}° right. A sustained 60° tilt would require airspeed to fall by at least {{Math.floor(trial.sampleMin-trial.harmonicMax)}} m/s and recover between reports at most {{fmt(Math.ceil(trial.maxGap*1000)/1000,3)}} s apart.</p>
   </div>
   <div>
    <h4>Wind and reporting errors</h4>
    <p>Across {{trial.stress.count}} steady winds, allowing ±1 kt, ±0.1° and ±0.05 s, the five reports still require a speed change of at least <b>{{Math.floor(rate.deficit)}} m/s</b> within a gap of at most {{fmt(Math.ceil(rate.gap*1000)/1000,3)}} s. The magnitude of the rate of change of speed would have to reach at least {{Math.floor(rate.minRate)}} m/s² somewhere in the gap.</p>
    <p>For the last two reports alone, the speed bounds overlapped in <b>{{trial.singleGapStress.overlap}} of {{trial.singleGapStress.count}}</b> wind cases. These counts give no probability of a particular bank.</p>
   </div>
  </div>
 </div>
 <p class="fine">The harmonic mean is the reciprocal of the average of reciprocal airspeed. It cannot be less than the minimum speed. The tests allow a 64 ft/min step at each rate and treat a saturated value as a bound. Both archives can contain the same transmissions. Changes in wind, mismatched report times or changing force direction can affect this comparison.</p>
 <p>Neither test establishes an aircraft roll history, a structural load limit or when an elevator piece separated.</p>
 <p class="fine"><Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/bank-check.md">Equations and assumptions</Reference> ·
  <Reference href="./data/bank-check.json">Calculated values</Reference> ·
  <TextAction data-study="heights">Check the reported rates</TextAction>
 </p>
</template>

<style>
#bank-test{container-type:inline-size}
#bank-model .bk-pair,#bank-model .bk-compare{display:grid;grid-template-columns:1fr 1fr;gap:28px;border-top:1px solid var(--edge);margin:17px 0;padding:0}
#bank-model .bk-pair>div,#bank-model .bk-compare>div{min-width:0}
#bank-model h3,#bank-model h4{margin:14px 0 7px}
#bank-model .bk-pair .fine{margin:0 0 6px;line-height:1.55;min-height:4.65em}
.bk-label,.bk-jumps,.bk-legend{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 12px}
.bk-label,.bk-legend{font-size:12px;color:#b5c6d9}
#bank-model .bk-label b,.bk-label time,.bk-span{color:var(--cyan);font:13px var(--mono)}
.bk-label time,.bk-span{color:var(--text)}
#bank-model .bk-label .bk-side{color:#ffad9b}
#bank-model svg.bk-chart,#bank-model svg.bk-diagram{display:block;width:100%;height:210px;margin:8px 0}
#bank-model svg.bk-chart{touch-action:pan-y;cursor:crosshair}
#bank-model .bk-chart text,#bank-model .bk-diagram text{fill:#adbed3;font:12px var(--mono)}
#bank-model .bk-chart text.bk-ref{fill:var(--amber)}
#bank-model svg.bk-diagram{height:182px}
#bank-model .bk-legend{justify-content:center;font-size:11px;min-height:28px;margin-top:-8px;margin-bottom:8px}
.bk-legend span{display:flex;gap:4px;align-items:center}
.bk-legend span:before{content:'';width:12px;border-top:2px solid var(--cyan)}
.bk-legend span:nth-child(2):before{border-top:2px dashed var(--amber)}
.bk-legend span:nth-child(3):before{border-color:#ff9d87}
#bank-model .replay-range{margin:5px 0}
#bank-model .replay-range input{margin:0}
#bank-model .bk-test .seg{flex:0 0 auto}
#bank-model .bk-jumps{justify-content:flex-start;gap:6px 8px;margin-top:8px}
#bank-model .bk-jumps .seg{margin-inline:0}
.bk-test{border-top:1px solid var(--edge);margin:14px 0}
#bank-model .bk-test>.bk-jumps{gap:12px 26px;margin:14px 0}
#bank-model .bk-compare p{margin:10px 0}
#bank-model .bk-compare h4{font-weight:600;font-size:14px}
.bk-span{margin:16px 0}
.bk-speed{margin:12px 0}
.bk-speed>div+div{background:#263545;margin-top:6px}
.bk-speed i{display:block;background:var(--cyan);height:7px}
.bk-speed:nth-child(2) i{background:var(--amber)}
#bank-model .bk-speed:nth-child(2) b{color:var(--amber)}
@container (max-width:750px){
 #bank-model .bk-pair,#bank-model .bk-compare{grid-template-columns:minmax(0,1fr);gap:4px}
 #bank-model .bk-pair .fine{min-height:auto}
 #bank-model .bk-compare h4{margin-top:6px}
 #bank-model svg.bk-chart{height:auto;max-height:240px}
 #bank-model .bk-jumps{gap:5px 8px}
}
@container (max-width:360px){
 #bank-model .bk-chart text{font-size:16px}
 #bank-model .bk-legend{gap:6px}
 #bank-model .bk-jumps .seg button{padding:0 7px}
 .bk-label b,.bk-label time,.bk-span{font-size:12px}
}
</style>
