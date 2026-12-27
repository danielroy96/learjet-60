<script setup>
import {computed,toRef} from 'vue'
import {clock,fmt} from '../../data.js'
import {timingSets,timingEvents,trialStart,trialEnd,trialComparison,timeProfiles,trialAt,firstGroup,earliestComparison} from '../../elevatorTiming.js'
import FlightChart from '../story/FlightChart.vue'
import Segment from '../shared/Segment.vue'
import ReplayRange from '../shared/ReplayRange.vue'
import TextAction from '../shared/TextAction.vue'
import Reference from '../shared/Reference.vue'
import LinkRow from '../shared/LinkRow.vue'

const props=defineProps({data:Object,settings:Object,utc:Boolean})
const time=toRef(props.settings,'trialTime'),kind=toRef(props.settings,'trialMass')
const zone=computed(()=>props.utc?'UTC':'EST')
const stamp=t=>clock(t,props.utc),timeText=t=>clock(t,props.utc,true).replace(/\.00$/,'').replace(/(\.\d)0$/,'$1')
const signed=(v,d=2)=>v<=-.5*10**(-d)?'−'+fmt(-v,d):fmt(Math.max(v,0),d)
const y={min:-12,max:0,ticks:[0,-3,-6,-9,-12],format:v=>signed(v,0),read:signed}
const half=props.data['elevator-validation'].half_width
const series=computed(()=>timeProfiles(props.data,kind.value))
const now=computed(()=>trialAt(series.value,time.value))
const selected=computed(()=>stamp(time.value-half)+' – '+stamp(time.value+half)+' '+zone.value)
const first=computed(()=>firstGroup(props.data,kind.value).time)
const earliest=computed(()=>earliestComparison(props.data,kind.value))
const table=computed(()=>trialComparison(props.data,kind.value).filter(r=>timingEvents.some(([t])=>t===r.t)))
const label=t=>timingEvents.find(([v])=>v===t)?.[1]
const marker=computed(()=>({from:time.value-half,to:time.value+half}))
const doc='https://github.com/danielroy96/learjet-60/blob/main/docs/elevator-order.md'
</script>

<template>
 <div class="timing-study">
  <p><b>Later separation fits both recovery locations better.</b> The evidence against an early release is weaker for the middle section. The two outboard pieces share one reported location. These data cannot date their individual fractures.</p>
  <Segment class="timing-kinds" field="trial-kind" aria-label="Fragment assumptions" :items="timingSets" :value="kind" @select="kind=$event"/>
  <p class="fine" v-if="kind==='broad'">Both groups use a broad range of drag values. The model assigns equal weight to gliding and falling without sustained lift.</p>
  <p class="fine" v-else>Mass and drag estimates come from comparable components and simulated falls. The assumed shares of gliding are 10% for the middle and 5% for the outboard group. None was measured on this aircraft.</p>
  <div class="timing-panel">
   <FlightChart title="Fit of each six-second interval" :utc="utc" :series="series" :range="[trialStart-half,trialEnd+half]" :height="212" :y="y"
    label="Change in log likelihood from the best interval for each group. Higher values indicate a closer fit." :shade="marker" :cursor="time" @choose="time=$event"/>
   <div class="timing-clock"><label for="trial-time">Trial interval</label><time>{{selected}}</time></div>
   <ReplayRange id="trial-time" v-model:value="time" :min="trialStart" :max="trialEnd" label="Center of the six-second release interval" :value-text="selected"/>
   <Segment class="timing-steps" field="trial-event" aria-label="Center the interval on an event" :items="timingEvents" :value="time" @select="time=$event" size="xs" bare/>
   <dl class="timing-reading" aria-live="polite">
    <div v-for="(s,i) in series" :key="s.key">
     <dt>{{s.name}}</dt><dd :data-trial-score="s.key" :style="{color:s.color}">{{signed(now[i])}}</dd>
     <dd><TextAction :data-trial-peak="s.key" icon="" @click="time=s.peak">Peak {{stamp(s.peak)}}</TextAction></dd>
    </div>
   </dl>
  </div>
  <p class="fine">Each curve tests one group in the shaded interval. The other can leave at any time in the model. Zero is each curve’s best fit. Negative values show the decrease in natural log likelihood. Compare times within each curve. These scores do not give the probability of a cause.</p>
  <LinkRow><TextAction :data-seek="time" icon="Plane">View aircraft at {{stamp(time)}}</TextAction><Reference href="./data/elevator-validation.json">One-second scan</Reference></LinkRow>
  <h3>What changes when both groups must leave close together?</h3>
  <p>At the high point, requiring both groups to leave within six seconds gives a larger loss of fit than restricting either group alone. All three tests use the same eight recovery locations.</p>
  <table class="timing-table">
   <caption>Change in log likelihood from the best of 13 specified intervals in each column</caption>
   <thead><tr><th scope="col">Center · {{zone}}</th><th scope="col">Both</th><th scope="col">Middle</th><th scope="col">Outboard</th></tr></thead>
   <tbody><tr v-for="r in table" :key="r.t" :class="{current:r.t===time}">
    <th scope="row">{{label(r.t)}}<time>{{stamp(r.t)}}</time></th>
    <td>{{signed(r.paired)}}</td><td>{{signed(r.middle)}}</td><td>{{signed(r.outboard)}}</td>
   </tr></tbody>
  </table>
  <p class="fine">The original 13 intervals ended with a center at {{stamp(data['elevator-order'].marks.at(-1))}}. The outboard curve peaked there. The chart extends the search in one-second steps using a second integration method, so its values differ slightly.</p>
  <h3>When did the first group separate?</h3>
  <p>With both times free, the median of the earlier time was <b>{{timeText(first[1])}} {{zone}}</b>. The middle 90% of fitted times extended from {{timeText(first[0])}} to {{timeText(first[2])}}. This interval depends on the assumed fall behavior and the limits of the time search.</p>
  <h3>Was either group already detached?</h3>
  <p>For each event, the model compares two possibilities. Both groups separated later, or at least one had already separated. A positive value favors both separating later. This comparison accounts for the time available on each side of the event.</p>
  <table class="timing-table timing-early">
   <caption>Natural log ratio of mean likelihoods, later versus earlier</caption>
   <thead><tr><th scope="col">Event · {{zone}}</th><th scope="col">Original</th><th scope="col">Shifted</th><th scope="col">Range</th></tr></thead>
   <tbody><tr v-for="r in earliest.landmarks" :key="r.t">
    <th scope="row">{{label(Math.round(r.t))}}<time>{{timeText(r.t)}}</time></th>
    <td>{{fmt(r.value,2)}}</td><td>{{fmt(r.aligned,2)}}</td><td>{{fmt(r.low,1)}}–{{fmt(r.high,1)}}</td>
   </tr></tbody>
  </table>
  <p class="fine">The shifted case assigns horizontal velocities to times {{fmt(earliest.lead,2)}} s earlier. The range spans both velocity cases and four choices of time limits. The lift decline is inferred from the flight path. Radio times are compared as published. The two clocks may differ.</p>
  <p>Damage to a section that remained attached could have affected control before any recovered piece separated. The recovery sites alone cannot resolve that sequence.</p>
  <LinkRow><TextAction data-study="sites">Use only the elevator sites</TextAction><TextAction data-study="estimate">All eight recovery groups</TextAction><TextAction data-study="pitch">Pitch response</TextAction><Reference :href="doc">Method and checks</Reference><Reference href="./data/elevator-order.json">Original fits</Reference><Reference href="./data/first-elevator.json">First separation test</Reference></LinkRow>
 </div>
</template>

<style>
.timing-study{container-type:inline-size}
.flight-ui .timing-panel{border:1px solid var(--ui-border);background:var(--ui-bg-muted);padding:16px;border-radius:12px;margin:14px 0 10px}
.flight-ui .timing-panel .chart-host{cursor:crosshair}
.timing-clock,.timing-steps{display:flex;flex-wrap:wrap;gap:4px 10px;justify-content:space-between;align-items:center}
.timing-clock{margin:12px 0 6px;color:var(--ui-text-muted);font-size:13px}
.timing-clock time{font:13px var(--mono);color:var(--ui-text-highlighted)}
.flight-ui .timing-panel .replay-range input{height:28px;appearance:auto;cursor:pointer;accent-color:var(--amber)}
.flight-ui .timing-steps{gap:3px;justify-content:flex-start;margin:5px 0 10px}
.flight-ui .timing-steps button{border-radius:5px}
.timing-reading{display:grid;grid-template-columns:1fr 1fr;border-top:1px solid var(--ui-border);margin:12px 0 0;padding-top:12px}
.timing-reading>div{text-align:center}
.timing-reading>div+div{border-left:1px solid var(--ui-border)}
.timing-reading dt{font-size:12px;color:var(--ui-text-muted)}
.timing-reading dd{margin:3px 0 0}
.timing-reading dd:first-of-type{font:22px var(--mono)}
.flight-ui .timing-reading .link-action{font-size:12px;line-height:1.5;white-space:normal;text-align:center}
.flight-ui .timing-table{border-collapse:collapse;width:100%;max-width:650px;font-size:13px;line-height:1.45}
.flight-ui .timing-table caption{white-space:normal;line-height:1.5;color:var(--ui-text-muted);text-align:start;padding-bottom:8px}
.flight-ui .timing-table :is(th,td){padding:8px 4px;text-align:right;font-variant-numeric:tabular-nums;white-space:normal}
.flight-ui .timing-table th{font-weight:540}
.flight-ui .timing-table th:first-child{padding-left:0;text-align:left}
.timing-table tbody tr{border-top:1px solid var(--ui-border)}
.timing-table .current{background:var(--ui-bg-muted);color:var(--ui-text-highlighted)}
.timing-table time{display:block;color:var(--ui-text-muted);font:12px var(--mono)}
@container (max-width:445px){
 .flight-ui .timing-panel{padding:11px 8px}
 .flight-ui .timing-kinds{display:flex;flex-wrap:wrap;gap:2px}
 .flight-ui .timing-kinds button{white-space:normal;width:calc(50% - 1px);justify-content:center}
 .flight-ui .timing-table{font-size:11.5px;max-width:100%;table-layout:fixed}
 .flight-ui .timing-table th:first-child{width:30%}
 .flight-ui .timing-table th:last-child{width:26%}
 .flight-ui .timing-table :is(th,td){padding-inline:2px}
 .timing-table time{font-size:11px}
 .flight-ui .timing-panel .timing-steps{display:flex;justify-content:center;gap:4px;flex-wrap:wrap}
 .flight-ui .timing-panel .timing-steps button{flex:0 1 calc(33% - 6px);justify-content:center;min-width:max-content}
}
</style>
