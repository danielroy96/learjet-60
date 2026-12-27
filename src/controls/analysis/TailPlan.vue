<script setup>
import {computed,toRef,ref} from 'vue'
import {fmt} from '../../data.js'
import {tailCuts,tailSpeeds,tailBalance,tailSpacing,tailOutline,tailFit,tailRow} from '../../tailPlan.js'
import {trimSchedules} from '../../trimSignal.js'
import Segment from '../shared/Segment.vue'
import LinkRow from '../shared/LinkRow.vue'
import Reference from '../shared/Reference.vue'
import TextAction from '../shared/TextAction.vue'

const props=defineProps({plan:Object,fits:Array,settings:Object,utc:Boolean})
const cut=toRef(props.settings,'tailCut'),mach=toRef(props.settings,'tailSpeed')
const cg=toRef(props.settings,'tailBalance'),gap=toRef(props.settings,'tailSpacing')
const mode=toRef(props.settings,'tailSchedule')
const row=computed(()=>tailRow(props.plan,props.settings))
const outline=computed(()=>tailOutline(cut.value))
const fit=computed(()=>tailFit(props.fits,mode.value))
const index=ref(fit.value.fixed.findIndex(v=>v.test===.24))
const trial=computed(()=>fit.value.fixed[index.value])
const best=computed(()=>fit.value.fixed.reduce((a,b)=>a.adaptive<b.adaptive?a:b))
const signed=(v,n=2)=>fmt(v,n).replace('-','−')
const pts=a=>a.map(p=>p.join(',')).join(' ')
const x=v=>35+v/.5*406,y=v=>174-v*2.12
const path=computed(()=>fit.value.fixed.map(p=>[x(p.delta),y(p.adaptive)].join(',')).join(' '))
function step(n){
 index.value=Math.min(fit.value.fixed.length-1,Math.max(0,index.value+n))
}
function locate(e){
 if(e.type==='pointermove'&&!e.currentTarget.hasPointerCapture(e.pointerId))return
 if(e.type==='pointerdown')e.currentTarget.setPointerCapture(e.pointerId)
 const box=e.currentTarget.getBoundingClientRect()
 const u=460*(e.clientX-box.left)/box.width
 const d=fit.value.fixed.map(p=>Math.abs(x(p.test)-u))
 index.value=d.indexOf(Math.min(...d))
}
</script>

<template>
 <div class="stability-study">
  <p><b>At the assumed initial slope of −0.40 rad⁻¹, removing the left elevator left the model statically stable.</b> An abrupt change fit the descent best when the aircraft had lost nearly all of its tendency to return to the initial angle of attack. The initial stability of N722BD is unknown. <TextAction data-study="loss">Test weaker starting values</TextAction></p>
  <div class="tail-controls">
   <span>Removed area</span>
   <Segment field="tail-cut" aria-label="Removed area" :items="tailCuts" :value="cut" @select="cut=$event"/>
   <span>Flow model</span>
   <Segment field="tail-speed" aria-label="Flow model" :items="tailSpeeds" :value="mach" @select="mach=$event"/>
   <span>Center of gravity</span>
   <Segment field="tail-balance" aria-label="Percent of mean aerodynamic chord" :items="tailBalance" :value="cg" @select="cg=$event"/>
   <span>Tail above wing</span>
   <Segment field="tail-spacing" aria-label="Tail above wing" :items="tailSpacing" :value="gap" @select="gap=$event"/>
  </div>
  <div class="tail-pair">
   <figure>
    <svg viewBox="-309 -70 618 403" role="img" :aria-label="'Learjet 60 horizontal tail in plan view. Shaded cut of '+fmt(row.area,2)+' square meters.'">
     <defs>
      <pattern id="tail-cut-lines" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
       <rect width="10" height="10" fill="#674624"/><path d="M0 0V10" stroke="var(--amber)" stroke-width="3"/>
      </pattern>
     </defs>
     <path d="M-276 -22V-42H276V-22" stroke="#7d98b1" fill="none"/>
     <text y="-17" text-anchor="middle">4.48 m</text>
     <polygon v-for="id in ['intact','left']" :key="id" :points="pts(outline[id])" stroke="#adcdda" fill="#284559" stroke-width="2"/>
     <polyline :points="pts(outline.original)" fill="none" stroke="#a6c3ce" stroke-width="2"/>
     <polyline :points="pts(outline.original.map(([s,t])=>[-s,t]))" fill="none" stroke="#a6c3ce" stroke-dasharray="5 3" stroke-width="2"/>
     <polygon :points="pts(outline.piece)" fill="url(#tail-cut-lines)" stroke="var(--amber)" stroke-width="3"/>
     <path d="M0 0V245" stroke="#b2cada" stroke-dasharray="7 8"/>
     <text x="-148" y="306" text-anchor="middle" fill="var(--amber)">Left</text>
     <text x="148" y="306" text-anchor="middle">Right</text>
    </svg>
    <figcaption>View from above, nose up. Hatching shows the modeled cut. The dashed seam marks the estimated elevator boundary.</figcaption>
   </figure>
   <div class="tail-facts" aria-live="polite">
    <span>Reduction in restoring slope</span>
    <strong>{{fmt(row.loss,3)}} rad⁻¹</strong>
    <dl>
     <dt>Area removed</dt><dd>{{fmt(row.area,2)}} m²</dd>
     <dt>Share of tail area</dt><dd>{{fmt(row.areaShare*100,1)}}%</dd>
     <dt>Share of tail effect lost</dt><dd>{{fmt(row.share*100,1)}}%</dd>
     <dt>Assumed initial slope</dt><dd>−0.40 rad⁻¹</dd>
     <dt>Resulting slope</dt><dd>{{signed(row.after,3)}} rad⁻¹</dd>
    </dl>
   </div>
  </div>
  <p class="fine">The center of gravity is expressed as a percentage of mean aerodynamic chord. The initial slope is a weak restoring value chosen for this test. A negative slope indicates static stability. The calculation represents a rigid wing and tail in attached flow. The cut shapes are assumptions. Shock waves, structural vibration, hinge motion and control inputs are outside this calculation.</p>

  <h3>What change best reproduces the observed descent?</h3>
  <p>Each dot represents a separate fit to height, speed and vertical rate through {{utc?'17:48:33 UTC':'12:48:33 EST'}}. The change reached its full value in 0.5 s and persisted. The calculation also allowed the balance angle, thrust, wind and drag to vary. Lower scores indicate closer agreement. Scores do not give event probabilities.</p>
  <div class="tail-controls">
   <span>Velocity timing</span>
   <Segment field="tail-schedule" aria-label="Velocity timing" :items="trimSchedules" :value="mode" @select="mode=$event"/>
  </div>
  <div class="tail-pair tail-results">
   <div>
    <svg viewBox="0 0 460 222" class="tail-curve" id="tail-point" role="slider" tabindex="0" aria-label="Fitted reduction in restoring slope" aria-valuemin="0" aria-valuemax="0.46" :aria-valuenow="trial.delta" :aria-valuetext="signed(trial.delta,3)+' per radian, score '+fmt(trial.adaptive,2)" @keydown.right.prevent="step(1)" @keydown.up.prevent="step(1)" @keydown.down.prevent="step(-1)" @keydown.left.prevent="step(-1)" @keydown.home.prevent="step(-100)" @keydown.end.prevent="step(100)" @pointerdown="locate" @pointermove="locate">
     <g v-for="v in [0,20,40,60]" :key="v">
      <path :d="'M35 '+y(v)+'h406'" stroke="#304158"/>
      <text :y="y(v)+4" x="27" text-anchor="end">{{v}}</text>
     </g>
     <text x="8" y="16">Score</text>
     <rect :x="x(.4)" width="81.2" y="20" height="154" fill="#ffbb5b" opacity=".07"/>
     <path :d="'M'+x(.4)+' 20V174'" stroke="#e3eaf2" stroke-dasharray="5 5"/>
     <text :x="x(.4)" y="15" text-anchor="middle">Neutral</text>
     <path :d="'M'+x(row.loss)+' 24V174'" stroke="var(--amber)" stroke-width="2"/>
     <polyline :points="path" stroke="var(--cyan)" stroke-width="1.7" fill="none"/>
     <circle v-for="p in fit.fixed" :key="p.test" :cx="x(p.test)" :cy="y(p.adaptive)" r="3.2" fill="var(--cyan)"/>
     <circle :cx="x(trial.delta)" :cy="y(trial.adaptive)" r="6.5" stroke="white" stroke-width="2.5" fill="#0b1421"/>
     <text v-for="v in [0,.1,.2,.3,.4,.5]" :key="v" :x="x(v)" y="191" text-anchor="middle">{{v.toFixed(1)}}</text>
     <text x="237" y="214" text-anchor="middle">Reduction in restoring slope (rad⁻¹)</text>
    </svg>
    <div class="tail-step">
     <UButton type="button" size="sm" variant="soft" color="neutral" :disabled="index===0" @click="step(-1)">Previous</UButton>
     <span>{{fmt(trial.delta,3)}} rad⁻¹</span>
     <UButton type="button" size="sm" variant="soft" color="neutral" :disabled="index===fit.fixed.length-1" @click="step(1)">Next</UButton>
    </div>
    <p class="fine"><span class="tail-legend">Amber line</span> · estimate for the selected cut. Drag across the curve to inspect the fitted cases.</p>
   </div>
   <div class="tail-facts tail-readout" aria-live="polite">
    <span>Selected fit · score</span>
    <strong>{{fmt(trial.adaptive,2)}}</strong>
    <dl>
     <dt>Tested reduction</dt><dd>{{fmt(trial.delta,3)}} rad⁻¹</dd>
     <dt>Resulting slope</dt><dd>{{signed(trial.delta-.4,3)}} rad⁻¹</dd>
     <dt>Lowest score</dt><dd>{{fmt(best.adaptive,2)}}</dd>
     <dt>Reduction at minimum</dt><dd>{{fmt(best.delta,3)}} rad⁻¹</dd>
    </dl>
   </div>
  </div>
  <p>With the full left elevator removed, the reference estimate was 0.24 rad⁻¹. The fit at this value scored {{fmt(fit.example.adaptive,2)}}. When the reduction was allowed to vary up to 0.32 rad⁻¹ the best score was {{fmt(fit.best.adaptive,2)}}. The geometry changes the amber reference line. The motion fits are independent of those choices.</p>
  <p><b>The result addresses one mechanism.</b> Damage could have affected the controls while the surface remained attached. Neither the actual stability derivative nor the time of fracture can be determined from this comparison.</p>
  <LinkRow><TextAction data-study="onset">Compare pitch responses</TextAction><TextAction data-study="sites">Two elevator recovery sites</TextAction><Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/tail-plan.md">Geometry and equations</Reference><Reference href="./data/tail-plan.json">Aerodynamic results</Reference><Reference href="./data/tail-profile.json">Flight-path fits</Reference></LinkRow>
 </div>
</template>

<style>
.stability-study{container-type:inline-size}
.tail-controls{display:grid;grid-template-columns:142px 1fr;align-items:center;gap:10px;font-size:13px;color:var(--soft);margin:15px 0}
.flight-ui .tail-controls .seg{display:flex;flex-wrap:wrap;gap:2px;justify-self:start;margin-inline:0}
.tail-pair{display:grid;grid-template-columns:1.35fr 1fr;align-items:center;gap:20px;margin:18px 0;font-size:13px}
.tail-pair figure{margin:0}
.tail-pair figcaption{color:var(--soft);font-size:12px;line-height:1.5;margin-top:6px}
.tail-pair svg{display:block;width:100%;max-height:302px;border-radius:10px;background:#0a131f;fill:currentColor;font-size:21px;font-variant-numeric:tabular-nums}
.tail-pair .tail-curve{font-size:14px;touch-action:pan-y;cursor:crosshair;margin-bottom:9px}
.tail-facts{background:var(--ui-bg-muted);border:1px solid var(--ui-border);padding:16px;border-radius:12px;font-variant-numeric:tabular-nums}
.tail-step{display:flex;gap:6px;align-items:center;justify-content:space-between;font-variant-numeric:tabular-nums}
.tail-curve:focus-visible{outline:2px solid var(--amber);outline-offset:2px}
.tail-legend,.tail-facts strong{color:var(--amber)}
.tail-readout strong{color:var(--cyan)}
.tail-facts strong{display:block;font-size:27px;margin:4px 0 10px}
.tail-facts dl{display:grid;grid-template-columns:auto auto;gap:7px;margin:0}
.tail-facts dt{color:var(--soft)}
.tail-facts dd{margin:0;text-align:right;white-space:nowrap}
@container(max-width:740px){
 .tail-controls{display:flex;flex-direction:column;align-items:stretch;gap:6px}
 .flight-ui .tail-controls .seg button{flex:1;justify-content:center;white-space:normal;font-size:12px}
 .tail-pair{grid-template-columns:1fr;gap:10px}
 .tail-pair svg{max-height:none;max-width:500px;margin-inline:auto}
 .tail-facts{padding:12px}
}
@container(max-width:410px){
 .tail-pair svg{font-size:25px}
 .tail-pair .tail-curve{font-size:17px}
 .tail-facts{font-size:12px;padding:10px 8px}
 .tail-facts dl{gap:6px 3px}
}
</style>
