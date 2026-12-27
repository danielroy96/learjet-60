<script setup>
import {computed,toRef} from 'vue'
import {fmt,clock} from '../../data.js'
import {onsetChannels,onsetEffects,onsetInputs,onsetPlot,onsetRows} from '../../onset.js'
import FlightChart from '../story/FlightChart.vue'
import LinkRow from '../shared/LinkRow.vue'
import Reference from '../shared/Reference.vue'
import TextAction from '../shared/TextAction.vue'
import Segment from '../shared/Segment.vue'

const props=defineProps({data:Object,settings:Object,utc:Boolean})
const mode=toRef(props.settings,'onsetMode'),effect=toRef(props.settings,'onsetEffect')
const selected=toRef(props.settings,'onsetCase'),field=toRef(props.settings,'onsetField')
const file=props.data['pitch-adaptive']
const rows=computed(()=>onsetRows(file,mode.value,effect.value))
const plot=computed(()=>onsetPlot(props.data,rows.value,selected.value,field.value))
const name=computed(()=>onsetChannels.find(c=>field.value===c[0])[1])
const count=computed(()=>file.counts[mode.value])
const at=t=>clock(t,props.utc,true).replace(/\.00$/,'')
const slope=v=>v==null?'—':(v>0?'+':'')+fmt(v,3).replace('-','−')
const method='https://github.com/danielroy96/learjet-60/blob/main/docs/onset-timing.md'
</script>

<template>
 <div class="onset-study">
  <p><b>One abrupt change with pitch stability retained fit the descent poorly.</b> A gradual change and an abrupt loss of stability both reproduced much of the motion when other forces could vary. The lowest scores for abrupt loss occurred with slight instability. A separate check found that near-neutral stability also reproduced much of the motion. The data do not identify the initiating event.</p>
  <div class="onset-controls">
   <span>Observations</span>
   <Segment aria-label="Observations" field="onset-mode" :items="onsetInputs" :value="mode" @select="mode=$event"/>
   <span>Other changes</span>
   <Segment aria-label="Other changes" field="onset-effect" :items="onsetEffects" :value="effect" @select="effect=$event"/>
  </div>
  <p class="fine">The model starts at {{at(mode==='rows'?64090:64080.9)}} {{utc?'UTC':'EST'}} and uses {{count[0]}} heights, {{count[1]}} groundspeeds and {{count[2]}} vertical rates.
   <template v-if="mode==='rows'">The original fit begins inside a 12.44 s gap in archive positions. Some fitted disturbances began before this starting time.</template>
   <template v-else>Flightradar24 velocity messages cover the gap between archive positions. <template v-if="mode==='gap_advanced'">Both velocity channels are advanced by 0.21 s as a sensitivity test.</template></template>
  </p>
  <div class="onset-panel">
   <Segment aria-label="Plotted measurement" field="onset-field" :items="onsetChannels" :value="field" @select="field=$event" size="xs" bare/>
   <FlightChart :series="plot.series" :title="name+' ('+plot.unit+')'" :range="plot.range" :y="plot.y" :step="4" :height="210" :utc="utc"
    :label="name+' at 17 archive times, compared with the independently integrated responses.'"/>
   <p class="fine">Dots show the 17 archive observations from {{at(file.archive_s[0])}} to {{at(file.archive_s.at(-1))}}. Lines join model predictions at the same times. The scores include all three measurements.</p>
   <p class="onset-description" aria-live="polite"><b>{{plot.active.label}}.</b> {{plot.active.detail}} <span v-if="plot.active.initial!==plot.active.final">The fitted pitching moment slope changed from {{slope(plot.active.initial)}} to {{slope(plot.active.final)}} per radian.</span></p>
  </div>
  <table>
   <caption>Select a model to compare it with gradual trim. Lower scores indicate a closer fit.</caption>
   <thead><tr><th scope="col">Model</th><th scope="col">50 ms</th><th scope="col">12.5 ms</th><th scope="col">Adaptive</th></tr></thead>
   <tbody><tr v-for="row in rows" :key="row.id" :class="{current:selected===row.id}">
    <th scope="row"><button type="button" :data-onset-case="row.id" :aria-pressed="selected===row.id" @click="selected=row.id">{{row.label}}</button></th>
    <td>{{fmt(row.coarse,1)}}</td><td>{{fmt(row.refined,1)}}</td><td>{{fmt(row.adaptive,1)}}</td>
   </tr></tbody>
  </table>
  <p class="fine">The first two columns show separate fits at different integration steps. The final column checks the 12.5 ms fit with an independent adaptive solver, using the same parameters. The dimensionless score is a weighted sum of squared residuals. Compare models within one setting. Allowing more adjustments can improve the fit.</p>
  <p>These calculations cannot determine whether the stabilizer moved, whether the elevator remained effective or when a fracture occurred. A loss of control effectiveness could precede physical separation.</p>
  <LinkRow><TextAction data-study="stability">Test the Learjet tail outline</TextAction><TextAction data-study="trim">Trim and the recorder</TextAction><TextAction data-study="separate">Elevator locations</TextAction><TextAction data-study="pitch">Pitch estimates</TextAction><TextAction data-study="offset">Clock comparison</TextAction><Reference :href="method">Methods and limits</Reference><Reference href="./data/pitch-adaptive.json">Numerical results</Reference></LinkRow>
 </div>
</template>

<style>
.onset-study{container-type:inline-size}
.onset-controls{display:grid;grid-template-columns:max-content 1fr;align-items:center;justify-items:start;gap:8px 14px;font-size:13px;color:var(--ui-text-muted)}
.flight-ui .onset-panel{background:var(--ui-bg-muted);border:1px solid var(--ui-border);padding:15px;border-radius:12px;margin:16px 0}
.onset-panel .flight-chart{margin:10px 0}
.flight-ui .onset-description{font-size:13px;border-top:1px solid var(--ui-border);padding-top:10px;margin:10px 0 0}
.flight-ui .onset-study table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums;font-size:13px}
.flight-ui .onset-study :is(caption,th,td){white-space:normal;line-height:1.4;text-align:end;padding:6px}
.flight-ui .onset-study caption,.flight-ui .onset-study th:first-child{text-align:start;padding-left:0}
.flight-ui .onset-study tbody tr{border-top:1px solid var(--ui-border)}
.flight-ui .onset-study tbody th{padding-block:0}
.flight-ui .onset-study button[data-onset-case]{text-align:start;padding:9px 4px;color:var(--cyan);width:100%;cursor:pointer;font-weight:500}
.flight-ui .onset-study button[data-onset-case][aria-pressed=true]{color:var(--amber);font-weight:630}
.flight-ui .onset-study .current{background:var(--ui-bg-muted)}
@container(max-width:600px){
 .onset-controls{display:flex;flex-direction:column;align-items:stretch;gap:5px}
 .flight-ui .onset-panel{padding:10px 8px}
 .flight-ui .onset-study :is(.seg,.bare-options){display:flex;flex-wrap:wrap;gap:2px}
 .flight-ui .onset-study :is(.seg,.bare-options) button{flex:1;justify-content:center;white-space:normal;font-size:12px}
 .flight-ui .onset-study table{font-size:12px}
 .flight-ui .onset-study :is(th,td){padding-inline:3px}
 .flight-ui .onset-study caption{font-size:13px}
}
</style>
