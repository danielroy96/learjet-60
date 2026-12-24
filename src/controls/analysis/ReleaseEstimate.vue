<script setup>
import {computed,ref} from 'vue'
import {clock,fmt,parts} from '../../data.js'
import {bankCall,lastCall,mayday} from '../../story.js'
import {estimateFor,estimateModes,glideReach} from '../../newStudies.js'
import Segment from '../shared/Segment.vue'
import LinkRow from '../shared/LinkRow.vue'
import TextAction from '../shared/TextAction.vue'
import Reference from '../shared/Reference.vue'

const {release,glide,utc}=defineProps({release:Object,glide:Object,utc:Boolean})
const zone=utc?'UTC':'EST',at=t=>clock(t,utc)
const mode=ref('sequence')
const view=computed(()=>estimateFor(mode.value,release,glide))
const main=estimateFor('sequence',release,glide),late=estimateFor('glide',release,glide)
const notes={
 sequence:'All eight left within one minute, and none glided. This is the main estimate.',
 hrrr:'As the main estimate, with the weather model’s winds in place of the airport radar’s.',
 separate:'Each piece may leave at its own time. None glided.',
 glide:'Each piece may leave at its own time, and may glide roughly straight ahead for any length of time.'
}
const start=64095,end=64175,x=t=>100*(t-start)/(end-start)+'%'
const marks=[[mayday,'Mayday'],[bankCall,'Bank call'],[lastCall,'Last call']]
const reach=glideReach(glide)
const percent=v=>fmt(100*v,v<.01?2:1)+'%'
// Middle estimate with the lead weight kept and simulated falls, from public/data/section-fall.json.
const weighed=64150
// First release with the wind measured over the fall area, from public/data/wind-local.json.
const measured=[64138.5,64150,64158.25]
const method='https://github.com/danielroy96/learjet-60/blob/main/docs/shared-release.md'
</script>

<template>
 <p><b>If the pieces fell without gliding, the first left at about {{at(main.first[1])}} {{zone}} and the last at about {{at(main.last[1])}}.</b> The likely ranges in the model are {{at(main.first[0])}} to {{at(main.first[2])}} and {{at(main.last[0])}} to {{at(main.last[2])}}. All eight recovery sites are fitted together, so a wind that suits one piece must suit the others too.</p>
 <Segment class="estimate-modes" field="estimate-mode" aria-label="Assumptions" :items="estimateModes" :value="mode" @select="mode=$event"/>
 <p class="estimate-note" aria-live="polite">{{notes[mode]}}</p>
 <div class="estimate" role="table" aria-label="Modelled release time of each group">
  <div class="estimate-marks" aria-hidden="true"><span/><div><em v-for="[t,name] in marks" :key="t" :style="{left:x(t)}">{{name}}</em></div><span/></div>
  <div v-for="p in view.pieces" :key="p.id" class="estimate-row" role="row">
   <span role="rowheader"><b>{{p.id}}</b>{{parts[p.id-1].name}}</span>
   <div role="cell" :aria-label="at(p.low)+' to '+at(p.high)">
    <i v-for="[t] in marks" :key="t" class="estimate-line" :style="{left:x(t)}"/>
    <i class="estimate-bar" :style="{left:x(p.low),width:'calc('+x(p.high)+' - '+x(p.low)+')'}"/><i class="estimate-dot" :style="{left:x(p.mid)}"/>
   </div>
   <time role="cell">{{at(p.mid)}}</time>
  </div>
 </div>
 <p class="fine">Bars hold the middle 90% of the model’s results and dots mark the centre. They describe the model under its assumptions, not the chance of what happened.</p>
 <p>Groups 6, 7 and 8 fit best as the last to leave. The order of the two elevator groups is not resolved. One shared instant fits less well, but it is not excluded.</p>
 <h3>Is the wind right?</h3>
 <p>The wind matters most, because light pieces drift for minutes. Radar scans over the fall area agree with the wind we used to about 2 m/s. <b>With those measurements instead, the first release is at about {{at(measured[1])}}, with a likely range of {{at(measured[0])}} to {{at(measured[2])}}.</b> Our range for the pieces’ drag also fits <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/wreckage-drag.md">published values for other wreckage</Reference>, though none are from a Learjet. We could not test how accurately their positions were plotted, or that they all left within a minute. <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/assumption-checks.md">What we checked</Reference></p>
 <h3>What did the elevator pieces weigh?</h3>
 <p>We found no published weights. From photographs and dealer listings of other Learjet 60 elevators, we estimate about 9 kg for a whole one, with about 3 kg of that in a lead weight at the tip. <b>With those weights, the first release moves only from {{at(main.first[1])}} to {{at(weighed)}}.</b></p>
 <p>We then simulated how each piece would turn as it fell. An outboard piece that kept its lead stayed edge-on, like a dart, in about two thirds of the falls. The middle section never did. That matters because a middle section flying edge-on could have left about 15 seconds earlier. The simulation is less reliable on how fast a tumbling piece falls.</p>
 <LinkRow><Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/elevator-mass.md">How we estimated the weights</Reference><Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/section-fall.md">How we simulated the falls</Reference></LinkRow>
 <h3>What if the elevator pieces glided?</h3>
 <p>Gliding changes little if everything came off in one sequence. If each piece could leave at its own time, the range for the first starts at {{at(late.first[0])}}, before the Mayday call. An early elevator release needs a rare glide, with minutes of steady lift in the right direction.</p>
 <table class="reach-table">
  <caption>Random glides that come down within 1 km of the outboard elevator site</caption>
  <thead><tr><th scope="col">Release · {{zone}}</th><th scope="col">Share</th><th scope="col">Shortest lift</th></tr></thead>
  <tbody><tr v-for="r in reach" :key="r.t"><th scope="row">{{at(r.t)}}</th><td>{{percent(r.share)}}</td><td>{{r.lift}} s</td></tr></tbody>
 </table>
 <p>Nothing available shows that any piece glided. The estimated weights make a long glide less likely, because the middle section is probably too light. Measured weights would help to settle it.</p>
 <LinkRow><TextAction data-study="releases">Elevator misses at seven times</TextAction><Reference :href="method">Method and limits</Reference><Reference href="./data/shared-release.json">Results</Reference><Reference href="./data/shared-glide.json">Glide results</Reference></LinkRow>
</template>

<style>
.flight-ui .estimate-note{font-size:13px;color:var(--ui-text-muted);margin:10px 0 14px}
.estimate{font-size:12.5px}
.estimate-row,.estimate-marks{display:grid;grid-template-columns:minmax(0,210px) minmax(0,1fr) 66px;gap:14px;align-items:center}
.estimate-row{border-top:1px solid var(--ui-border);min-height:38px}
.estimate-row>span b{display:inline-block;width:20px;color:var(--amber);font-weight:560}
.estimate-row>div,.estimate-marks>div{position:relative;height:100%;min-height:22px}
.flight-ui .estimate i{position:absolute;display:block}
.flight-ui .estimate-line{top:0;bottom:0;border-left:1px dashed #4a5f77}
.flight-ui .estimate-bar{top:calc(50% - 4px);height:8px;border-radius:4px;background:var(--cyan);opacity:.45;transition:left .18s,width .18s}
.flight-ui .estimate-dot{top:calc(50% - 6px);width:12px;height:12px;margin-left:-6px;border-radius:50%;background:var(--cyan);border:2px solid var(--ui-bg);transition:left .18s}
.estimate-marks em{position:absolute;bottom:3px;transform:translateX(-50%);font-style:normal;font-size:11.5px;color:var(--ui-text-muted);white-space:nowrap}
.estimate-row time{font:12.5px var(--mono);color:var(--ui-text-highlighted);text-align:end}
.reach-table{width:100%;max-width:520px;border-collapse:collapse;font-size:12.5px}
.flight-ui .reach-table :is(caption,th,td){white-space:normal}
.reach-table caption{text-align:start;font-size:13px;font-weight:560;color:var(--ui-text-highlighted);padding-bottom:6px}
.reach-table :is(th,td){padding:7px 0;text-align:end;font-variant-numeric:tabular-nums}
.reach-table th:first-child{text-align:start;font-weight:450}
.reach-table tbody tr{border-top:1px solid var(--ui-border)}
@media(max-width:620px){
 .flight-ui .estimate-modes{display:grid;grid-template-columns:1fr 1fr}
 .flight-ui .estimate-modes button{width:100%;justify-content:center}
 .flight-ui .reach-table{table-layout:fixed;max-width:100%}
 .estimate-row{grid-template-columns:minmax(0,1fr) 66px;gap:2px 10px;padding:7px 0}
 .estimate-row>div{grid-area:2/1/3/3;height:20px;min-height:20px}
 .estimate-marks{grid-template-columns:minmax(0,1fr)}
 .estimate-marks>span{display:none}
}
</style>
