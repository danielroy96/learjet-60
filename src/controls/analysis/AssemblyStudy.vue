<script setup>
import {computed,toRef} from 'vue'
import {clock,fmt} from '../../data.js'
import {assemblyCases,assemblyTrial,assemblyTimes,assemblyWeights,assemblyMiddles,assemblyTips} from '../../assembly.js'
import {assemblyModel,extentFor} from '../../recoveryReplay.js'
import ActionButton from '../shared/ActionButton.vue'
import TextAction from '../shared/TextAction.vue'
import LinkRow from '../shared/LinkRow.vue'
import Reference from '../shared/Reference.vue'
import Segment from '../shared/Segment.vue'
import RecoveryReplay from './RecoveryReplay.vue'

const props=defineProps({data:Object,utc:Boolean,settings:Object})
const models=Object.fromEntries(assemblyCases.map(([k])=>[k,assemblyModel(props.data['assembly-replay'],k)]))
const extent=extentFor(Object.values(models)),fit=models.fit
const selected=toRef(props.settings,'assemblyCase')
const model=computed(()=>models[selected.value])
const note=computed(()=>assemblyCases.find(([key])=>key===selected.value)[2])
const trial=computed(()=>assemblyTrial(props.data,props.settings))
const stamp=t=>clock(t,props.utc,true)+(props.utc?' UTC':' EST')
const ref=props.data['assembly-paths'].central
const free=props.data['assembly-free']
const trials=free.reduce((n,r)=>n+r.count,0)
const minimum=Math.min(...free.map(r=>r.best))
const options=[
 ['assemblyTime','assembly-time','Early release',assemblyTimes],
 ['assemblyWeight','assembly-weight','Balance weight',assemblyWeights],
 ['assemblyMiddle','assembly-middle','Site 1 · middle',assemblyMiddles],
 ['assemblyTip','assembly-tip','Site 5 · outer drag coefficient',assemblyTips]
]
const rows=computed(()=>{
 const {main,limit,late,free}=trial.value
 return [
  ['Separate from start',main.direct],
  ['Free rotation',free],
  ['Earlier settings',main.transfer],
  ['Fitted glide',main.distance],
  ...(limit?[['Lift / drag ≤ 5',limit.limited]]:[]),
  ['Later · separate',late.distance]
 ]
})
const comparison=computed(()=>[
 ['Selected construction',trial.value.main.distance,trial.value.main.distance],
 ...trial.value.variants
])
const method='https://github.com/danielroy96/learjet-60/blob/main/docs/assembly.md'
</script>

<template>
 <div class="assembly">
  <p><b>A later release placed both groups within 500 m of the recovery sites without a glide.</b> An earlier release could also fit if the joined sections maintained a directed glide for several minutes before dividing. The model supplied no explanation for a fracture at the required time.</p>
  <div class="recovery-layout">
   <RecoveryReplay id="assembly" :model="model" :bounds="data.bounds.area" :utc="utc" :extent="extent" :settings="settings" :initial-at="fit.split"/>
   <section>
    <div class="recovery-options" role="group" aria-label="Compared release scenarios and distances to mapped sites in meters">
     <span>Miss distance</span><span>1 · Middle</span><span>5 · Outer</span>
     <ActionButton v-for="[key,label] in assemblyCases" :key="key" :data-assembly-case="key" :aria-pressed="key===selected" @click="selected=key">
      <span>{{label}}</span>
      <span v-for="c in models[key].children" :key="c.id">{{fmt(c.miss)}} m</span>
     </ActionButton>
    </div>
    <p>{{note}}</p>
    <div class="recovery-meta">
     <div>Release <b>{{stamp(model.release)}}</b></div>
     <template v-if="model.lift">
      <div>Glide duration <b>{{fmt(model.duration,1)}} s</b></div>
      <div>Incidence · lift plane <b>{{fmt(model.angle,2)}}° · {{fmt(model.bearing,1)}}° true</b></div>
     </template>
     <template v-if="model.parent.length">
      <div>Assumed division <b>{{stamp(model.split)}}</b></div>
      <div>Height above site <b>{{fmt(model.heightAtSplit)}} m</b></div>
      <div>Horizontal travel relative to air <b>{{fmt(model.air/1000,2)}} km</b></div>
      <div>Dynamic pressure at division <b>{{fmt(model.qSplit,2)}} kPa</b></div>
     </template>
    </div>
    <p class="fine">Select a row to compare the paths at the same time and scale. Crosses mark the recovery sites. No public record tracks the pieces after release.</p>
   </section>
  </div>
  <p>The five replays use the same estimated masses of {{fmt(ref.masses[0],2)}} and {{fmt(ref.masses[1],2)}} kg. The outboard group retains a balance weight. After division the middle section falls broadside and the two outer pieces travel as one low-drag group. The assumed outboard ballistic coefficient of {{fmt(ref.values[1]/0.04)}} kg/m² exceeds the 300 kg/m² ceiling in the earlier drag study. This example was selected because both early and late fits were possible with those assumptions.</p>
  <p>For the fitted glide the aerodynamic force peaked at {{fmt(fit.peak[2],2)}} times the weight, {{fmt(fit.peak[0],1)}} s after release. During the last 5 s before division it was {{fmt(fit.force[0],3)}}–{{fmt(fit.force[1],3)}} times the weight. This calculation cannot resolve local stress, vibration or damage.</p>

  <h3>What changes the result?</h3>
  <p>These controls apply to the comparison below. Each row gives the larger of the two distances to the mapped recovery positions. The 500 m guide is an exploratory comparison distance. It has no measured confidence level.</p>
  <div class="assembly-grid">
   <div class="assembly-filters">
    <div v-for="[key,field,title,items] in options" :key="key">
     <span>{{title}}</span>
     <Segment :field="field" :items="items" :value="settings[key]" :aria-label="title" @select="settings[key]=$event"/>
    </div>
   </div>
   <div>
    <div class="recovery-meta">
     <div>Early release <b>{{stamp(trial.main.release)}}</b></div>
     <div>Combined mass per area <b>{{fmt(trial.main.mass[0],2)}} kg/m²</b></div>
     <div>Drag coefficients · 1 / 5 <b>{{fmt(trial.cd[0],3)}} / {{fmt(trial.cd[1],3)}}</b></div>
     <div>Ballistic coefficients · 1 / 5 <b>{{fmt(trial.main.mass[1]/trial.cd[0],1)}} / {{fmt(trial.main.mass[2]/trial.cd[1],1)}} kg/m²</b></div>
     <div>Closest later release <b>{{stamp(trial.late.time)}}</b></div>
    </div>
    <div class="assembly-distances" role="group" aria-label="Larger miss distance, linear scale up to 16 kilometers">
     <div v-for="[label,value] in rows" :key="label" class="assembly-distance">
      <span>{{label}}</span><span class="assembly-track"><i v-if="value!=null" :style="{width:100*Math.min(1,value/16000)+'%'}"/></span>
      <b>{{value==null?'—':fmt(value)+' m'}}</b>
     </div>
     <div class="assembly-distance assembly-key"><span>Guide · 500 m</span><span class="assembly-scale"><span>0</span><span>16 km</span></span></div>
    </div>
   </div>
  </div>
  <p><b>Free rotation.</b> The closest result shown here was selected across {{trial.count}} flights with varied mass, shape and initial spin. Of these, {{trial.underway}} remained airborne at the earlier study’s division time of 277.5 s. Across all {{fmt(trials)}} flights the smallest larger miss was {{fmt(minimum/1000,2)}} km. The free-rotation replay above separately holds the construction fixed.</p>
  <p><b>Prescribed glide.</b> After 15 s of tumbling, the fitted glide lasted {{fmt(trial.main.duration,1)}} s at a lift-to-drag ratio of {{fmt(trial.main.ratio,2)}}. <template v-if="trial.limit?.shorter">A separate search for the shortest glide found a duration of {{fmt(trial.limit.shorter,1)}} s that placed both groups within 500 m. This search allowed the full range of lift-to-drag ratios. </template>Matching the sites by specifying the motion cannot establish that the motion occurred.</p>
  <table class="assembly-table">
   <caption>Larger miss, m · same glide settings versus refitting</caption>
   <thead><tr><th scope="col">Change</th><th scope="col">Fixed</th><th scope="col">Refitted</th></tr></thead>
   <tbody><tr v-for="[label,fixed,adjusted] in comparison" :key="label"><th scope="row">{{label}}</th><td>{{fmt(fixed)}}</td><td>{{fmt(adjusted)}}</td></tr></tbody>
  </table>
  <p class="fine">Each change is applied separately to the selected early case. Refitting adjusts the angle to the air, lift-plane bearing and duration. The high-point comparison covers the mass changes only. A dash indicates ground contact or departure from the modeled air volume before the specified path was complete.</p>
  <p>The onset time comes from a fit assuming a loss of effectiveness of the entire left elevator. The trajectories here include only the recovered groups. An inboard portion could have remained attached. No public measurement establishes how much control remained or when the first damage occurred.</p>
  <LinkRow><TextAction data-study="partial">Extent of separation</TextAction><TextAction data-study="loss">Aircraft response</TextAction><TextAction data-study="split">Earlier glide example</TextAction><TextAction data-study="sites">Separate release times</TextAction><Reference :href="method">Methods and checks</Reference><Reference href="./data/assembly-replay.json">Replay data</Reference></LinkRow>
 </div>
</template>

<style>
.assembly-grid{display:grid;grid-template-columns:minmax(245px,.82fr) minmax(0,1.18fr);gap:12px 28px;align-items:start;margin:18px 0}
.assembly-grid .recovery-meta{margin:0 0 17px}
.assembly-filters{display:grid;gap:13px;justify-items:start}
.assembly-filters>div{max-width:100%;min-width:0}
.assembly-filters>div>span{display:block;color:#adbed0;font-size:12px;margin-bottom:5px}
.assembly-filters .seg{max-width:100%}
.assembly-filters .seg button{padding-inline:9px;font-size:12px}
.assembly-distances{font-size:12px}
.assembly-distance{display:grid;align-items:center;grid-template-columns:124px minmax(0,1fr) 70px;gap:9px;margin:9px 0;line-height:1.35;color:#d7e4ec}
.assembly-distance b{font:12px var(--mono);text-align:right;font-variant-numeric:tabular-nums}
.assembly-track{display:block;position:relative;height:9px;background:#263848;border-radius:2px}
.assembly-track i{display:block;height:100%;background:#7ce2ef;border-radius:2px}
.assembly-track::after{content:"";position:absolute;left:3.125%;top:-2px;bottom:-2px;width:1px;background:#ffc679}
.assembly-scale{display:flex;justify-content:space-between;align-items:center;font:11px var(--mono);color:#adbed0}
.assembly .assembly-key{color:#ffd07c;font-size:11px}
.assembly-table{font-size:13px;width:100%}
.assembly-table caption,.assembly-table th:first-child{text-align:left}
.assembly-table :is(td,th):not(:first-child){text-align:right;font-variant-numeric:tabular-nums}
.assembly-table td{font-family:var(--mono)}
@media(max-width:780px){
 .assembly-grid{grid-template-columns:minmax(0,1fr)}
 .assembly-filters{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:655px){
 .assembly-filters{grid-template-columns:minmax(0,1fr)}
 .assembly .seg button{padding-inline:7px;font-size:11px}
 .assembly-distance{grid-template-columns:101px minmax(0,1fr) 64px;gap:5px;font-size:11px}
 .assembly-distance b,.assembly-table{font-size:11px}
 .flight-ui .assembly-table{table-layout:fixed}
 .flight-ui .assembly-table :is(td,th,caption){padding-inline:4px;white-space:normal;overflow-wrap:anywhere}
 .flight-ui .assembly-table th:first-child{width:51%}
 .assembly .recovery-options{grid-template-columns:1fr 68px 73px}
}
</style>
