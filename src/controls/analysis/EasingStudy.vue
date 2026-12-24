<script setup>
import {clock,fmt} from '../../data.js'
import {easingCases,easingFacts,easingFits,easingSeries} from '../../newStudies.js'
import FlightChart from '../story/FlightChart.vue'
import LinkRow from '../shared/LinkRow.vue'
import TextAction from '../shared/TextAction.vue'
import Reference from '../shared/Reference.vue'

const {file,utc}=defineProps({file:Object,utc:Boolean})
const zone=utc?'UTC':'EST',at=t=>clock(t,utc)
const f=easingFacts(file),cases=easingCases(file)
const longest=Math.max(...cases.map(c=>c.score))
const degrees=v=>fmt(v,1).replace('-','−')+'°'
const y={min:-4,max:0,ticks:[-4,-2,0],format:v=>degrees(v),read:v=>degrees(v)}
const lines=easingSeries(file).map((s,i)=>({...s,color:i?'#8aa0b8':'var(--amber)',dash:i>0}))
const method='https://github.com/danielroy96/learjet-60/blob/main/docs/pitch-recovery.md'
</script>

<template>
 <p><b>From about {{at(f.begin)}} {{zone}}, something reduced the nose-down effect by about {{f.percent}}%.</b> Rising speed and normal stability do not explain it. A nose-up elevator input, trim moving back or a sudden change at the tail would each fit about equally well.</p>
 <FlightChart title="Nose-down effect · degrees of balance angle" label="The nose-down effect is near minus 3 degrees at first and shrinks to near minus 1.2 degrees." :series="lines" :range="[64106,64128]" :y="y" :height="210" :step="5" :shade="{from:f.begin,to:f.end,label:''}" :utc="utc"/>
 <p class="fine">Estimated from the flight path. The balance angle is the angle of attack at which the aircraft would settle, compared with level flight. Dashed lines are the 5th and 95th percentiles.</p>
 <table class="easing-table">
  <caption>How closely each explanation fits · lower is closer</caption>
  <thead><tr><th scope="col">What happened next</th><th scope="col">Misfit</th></tr></thead>
  <tbody><tr v-for="c in cases" :key="c.name" :class="{fits:easingFits(c)}">
   <th scope="row">{{c.label}}<span>{{c.note}}</span></th>
   <td><div><i :style="{'--share':c.score/longest}"/><b>{{fmt(c.score)}}</b></div></td>
  </tr></tbody>
 </table>
 <p>Amber rows cannot be told apart. In a trial with known answers, wrong explanations scored about as well as the right one. These scores are not probabilities.</p>
 <h3>What this does not show</h3>
 <p>No control positions were recorded. This says nothing about what the crew did, or whether the aircraft could have been recovered. Trim rates are based on a Learjet 35A and the strength of the trim on a Learjet 55.</p>
 <LinkRow><TextAction data-study="pitch">What pushed the nose down first?</TextAction><TextAction :data-seek="f.begin" data-to="flight" icon="Play">Replay this moment</TextAction><Reference :href="method">Method and limits</Reference><Reference href="./data/pitch-recovery.json">Results</Reference></LinkRow>
</template>

<style>
.easing-table{width:100%;table-layout:fixed;border-collapse:collapse;font-size:12.5px;margin-top:22px}
.flight-ui .easing-table caption{white-space:normal}
.easing-table caption{text-align:start;font-size:13px;font-weight:560;color:var(--ui-text-highlighted);padding-bottom:6px}
.easing-table thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.easing-table tr{border-top:1px solid var(--ui-border)}
.easing-table tbody th{width:46%;padding:8px 14px 8px 0;text-align:start;font-weight:450;white-space:normal;color:var(--ui-text-highlighted)}
.easing-table th span{display:block;font-weight:400;color:var(--ui-text-muted)}
.easing-table td{padding:8px 0}
.easing-table td div{display:flex;align-items:center;gap:9px}
.flight-ui .easing-table i{flex:none;width:max(2px,calc((100% - 48px)*var(--share)));height:7px;border-radius:0 4px 4px 0;background:#5b7189}
.flight-ui .easing-table .fits i{background:var(--amber)}
.easing-table td b{font-weight:530;color:var(--ui-text);font-variant-numeric:tabular-nums}
</style>
