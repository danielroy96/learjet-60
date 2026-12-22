<script setup>
import {computed,toRef} from 'vue'
import {clock,fmt} from '../../data.js'
import {turnCases,turningModel,extentFor} from '../../recoveryReplay.js'
import ActionButton from '../shared/ActionButton.vue'
import Reference from '../shared/Reference.vue'
import Segment from '../shared/Segment.vue'
import TextAction from '../shared/TextAction.vue'
import ReplayRange from '../shared/ReplayRange.vue'
import RecoveryReplay from './RecoveryReplay.vue'
import ReleaseScan from './ReleaseScan.vue'

const props=defineProps({file:Object,bounds:Array,utc:Boolean,settings:Object})
const models=Object.fromEntries(turnCases.map(([k])=>[k,turningModel(props.file,k)]))
const extent=extentFor(Object.values(models))
const selected=toRef(props.settings,'turnCase')
const model=computed(()=>models[selected.value])
const pair=computed(()=>model.value.children)
const later=computed(()=>selected.value==='turnLater')
const base=models.turnGlide.children
const winds=[['analysis','Analysis'],['radar','Radar adjustment'],['forecast','Forecast']]
const wind=toRef(props.settings,'turnWind'),tilt=toRef(props.settings,'turnTilt')
const fixed=computed(()=>props.file.sensitivity.filter(p=>p.wind===wind.value&&p.wait===15&&!p.offset))
const chosen=computed(()=>fixed.value.find(p=>p.tilt===tilt.value))
const stamp=time=>clock(time,props.utc,true)+(props.utc?' UTC':' EST')
const px=v=>34+(6+v)*52
const py=m=>208-m/100
const graph=i=>fixed.value.map(p=>[px(p.tilt),py(p.miss[i])].join(',')).join(' ')
const norm=c=>Math.max(...c.pair.map(p=>p.miss))
const fit=stage=>props.file.tests[stage+'-'+wind.value].cases.find(c=>norm(c)<=500)
function seekTilt(e){
 const b=e.currentTarget.getBoundingClientRect()
 const raw=(e.clientX-b.left)*700/b.width
 tilt.value=Math.min(6,Math.max(-6,Math.round((raw-34)/13-24)*.25))
}
</script>
<template>
 <p>In the first three simulations, both groups leave the airplane at the geometric high. They tumble for 15 s and glide for about four minutes. Neither has an assigned compass heading. The direction of lift changes with the local airflow. Both groups have the same assumed tilt of the lift vector. In the later trial, only the outboard group glides.</p>
 <div class="recovery-layout">
  <RecoveryReplay id="turning" :model="model" :bounds="bounds" :utc="utc" :extent="extent" :settings="settings">
   <template #moment="{time}">
    <div class="turn-links turn-moment">
     <span>At this time in 3D</span>
     <TextAction v-for="c in pair" :key="c.id" :data-plate-run="selected" :data-lift-moment="c.id" :data-model-at="time" :aria-label="'Group '+c.id+' in 3D at '+stamp(time)" icon="ArrowRight">Group {{c.id}}</TextAction>
    </div>
   </template>
  </RecoveryReplay>
  <section>
   <div class="recovery-options" role="group" aria-label="Lift tilt and distance to the recovery markers">
    <span>Case · miss</span><span>1 · Middle</span><span>5 · Outer</span>
    <ActionButton v-for="[key,label] in turnCases" :key="key" :data-turn-case="key" :aria-pressed="key===selected" @click="selected=key">
     <span>{{label}}</span>
     <span v-for="c in models[key].children" :key="c.id">{{fmt(c.miss)}} m</span>
    </ActionButton>
   </div>
   <div class="recovery-meta">
    <div>Assumed release <b>{{stamp(model.release)}}</b></div>
    <div>Lift tilt, {{later?'group 5':'both groups'}} <b>{{fmt(pair[1].tilt,2)}}°</b></div>
    <div>Mass per face area, 1 / 5 <b>{{fmt(pair[0].sigma,2)}} / {{fmt(pair[1].sigma,2)}} kg/m²</b></div>
    <div>Incidence, 1 / 5 <b>{{later?'—':fmt(pair[0].angle,3)+'°'}} / {{fmt(pair[1].angle,3)}}°</b></div>
    <div>Lift-to-drag ratio, 1 / 5 <b>{{fmt(pair[0].ratio??0,2)}} / {{fmt(pair[1].ratio,2)}}</b></div>
    <div>Time gliding, 1 / 5 <b>{{fmt(pair[0].duration??0)}} / {{fmt(pair[1].duration)}} s</b></div>
   </div>
   <p v-if="later" class="fine">The aerodynamic parameters were refitted at the later time. Group 1 tumbles throughout. Group 5 glides from +15 to +75 s. Its air-relative horizontal speed briefly reaches just 1.5 m/s, making the initial direction sensitive to wind.</p>
   <p v-else class="fine">Tilt is measured from the upward normal in the vertical plane of air-relative motion. Positive values direct lift to the right. At zero tilt the plate still produces lift. Ground velocity includes local wind.</p>
   <div class="turn-links">
    <TextAction v-for="c in pair" :key="c.id" :data-plate-run="selected" :data-lift-replay="c.id" leading icon="Play">Replay {{c.id}} from release</TextAction>
   </div>
  </section>
 </div>
 <h3>How sensitive is the early fit?</h3>
 <p>The following calculation holds the masses and incidence angles fixed. Changing the tilt from 1.75° to 2° increased both misses to about 800 m in the hourly analysis. Changing the winds alone also displaced the landing points.</p>
 <div class="turn-sensitivity">
  <div>
   <Segment field="turn-wind" aria-label="Wind field for sensitivity calculation" :items="winds" :value="wind" @select="wind=$event"/>
   <svg data-bookmark viewBox="0 0 700 254" role="img" aria-label="Miss distance versus lift tilt in degrees. Use the slider below to read the values for each group." @click="seekTilt">
    <g v-for="km in [0,5,10,15,20]" :key="km">
     <path :d="'M34 '+py(km*1000)+'H658'" stroke="#394a5c"/>
     <text x="26" :y="py(km*1000)+6" text-anchor="end">{{km}}</text>
    </g>
    <text transform="translate(685 104) rotate(-90)" text-anchor="middle">Miss · km</text>
    <text v-for="n in [-6,-4,-2,0,2,4,6]" :key="n" :x="px(n)" y="237" text-anchor="middle">{{n}}°</text>
    <path :d="'M'+px(tilt)+' 6V210'" stroke="#f4bb6a" stroke-width="2"/>
    <g v-for="(color,i) in ['#7ce2ef','#f5a6c9']" :key="i">
     <polyline :points="graph(i)" :stroke="color" fill="none" stroke-width="3.5" stroke-linejoin="round" :stroke-dasharray="i?'9 4':'none'"/>
     <circle :cx="px(tilt)" :cy="py(chosen.miss[i])" :fill="color" r="6"/>
    </g>
   </svg>
   <div class="turn-readouts">
    <label for="turn-tilt">Lift tilt {{fmt(tilt,2)}}°</label>
    <span v-for="(v,i) in chosen.miss" :key="i">{{i?'5':'1'}} · {{fmt(v)}} m</span>
   </div>
   <ReplayRange id="turn-tilt" label="Lift tilt in degrees" :min="-6" :max="6" :step=".25" :value="tilt" :aria-valuetext="fmt(tilt,2)+' degrees'" @update:value="tilt=$event"/>
  </div>
  <section>
   <h4>Effect of allowing a shorter glide</h4>
   <p class="fine">In a separate search, both groups could stop producing lift before landing. Mass, tilt, incidence and duration were refitted for each release and wind field. The following limits are the shortest tested that put both groups within 500 m of their respective sites.</p>
   <div class="recovery-meta">
    <div>From the geometric high <b>{{fit('high').cap}} s</b></div>
    <div>From the later time <b>{{fit('later').cap}} s</b></div>
   </div>
   <p class="fine">The later release at {{stamp(file.starts[1][0])}} was selected in the earlier drag study. Each fit uses the same approximate recovery markers. The 500 m criterion is illustrative. The radar adjustment modifies the wind estimate using radar wind profiles. Radar did not track these pieces.</p>
  </section>
 </div>
 <ReleaseScan v-if="file.scan" :file="file" :utc="utc" :settings="settings"/>
 <h3>Could the pieces maintain this orientation?</h3>
 <p>There are no measurements of the mass distribution, orientation or stability of the recovered sections in flight. The model imposes constant incidence and tilt. It does not solve for the rotation of an irregular fragment. The aerodynamic coefficients describe ideal plates under laboratory conditions. For the early case, in a two-dimensional steady-glide approximation, the aerodynamic force acts at {{fmt(100*base[0].cpChord,1)}}% and {{fmt(100*base[1].cpChord,1)}}% of the chord from the leading edge. A freely gliding plate with negligible buoyancy would need its center of mass near that line of action to balance the pitching moment. This calculation cannot establish stability in a turn.</p>
 <p><Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/turning-glide.md">Equations and tests</Reference> · <Reference href="./data/turning-glide.json">Model inputs and results</Reference></p>
 <div class="turn-links">
  <TextAction data-study="plate">Compare plate shapes</TextAction>
  <TextAction data-study="windfit">Hold properties fixed across winds</TextAction>
  <TextAction data-study="split">Test a second fracture</TextAction>
 </div>
</template>
<style>
.turn-links,.turn-readouts{display:flex;flex-wrap:wrap;align-items:center;gap:8px 20px}
.turn-moment{padding-top:7px;font-size:12px;color:#beccdc;column-gap:14px}
.turn-readouts{justify-content:space-between;font:12px var(--mono);padding:2px 0 9px;color:var(--amber)}
.turn-readouts span:nth-of-type(1){color:#7ce2ef}
.turn-readouts span:nth-of-type(2){color:#f5a6c9}
.turn-sensitivity{background:#0a121c;padding:15px;border-radius:10px;border:1px solid #273747;display:grid;grid-template-columns:1.55fr 1fr;gap:22px;align-items:center}
.turn-sensitivity svg[role=img]{display:block;cursor:crosshair;width:100%;margin:14px 0 3px}
.turn-sensitivity text{fill:#b8c9dc;font:18px var(--mono)}
.report .turn-sensitivity .seg,.report .scan-cap .seg{display:flex;flex-wrap:wrap;margin:0;width:fit-content}
.report .turn-sensitivity button,.report .scan-cap .seg button{height:30px;padding:0 10px;flex:auto}
.turn-sensitivity h4{font-weight:550;color:#d3deeb;font-size:15px;margin:0}
.report article .turn-sensitivity p.fine{font-size:12px}
@media(max-width:850px){.turn-sensitivity{grid-template-columns:1fr}}
@media(max-width:560px){
 .turn-sensitivity{padding:10px;gap:14px}
 .report .turn-sensitivity .seg,.report .scan-cap .seg{width:100%}
 .report .turn-sensitivity .seg button,.report .scan-cap .seg button{padding:0 5px;font-size:11px}
 .turn-readouts{font-size:11px;column-gap:6px}
 .turn-readouts label{width:100%}
 .turn-sensitivity text{font-size:22px}
}
</style>
