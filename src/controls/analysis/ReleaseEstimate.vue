<script setup>
import {computed,ref} from 'vue'
import {clock,fmt,parts} from '../../data.js'
import {bankCall,lastCall,mayday} from '../../story.js'
import {estimateFor,estimateModes,glideReach,releaseChecks} from '../../newStudies.js'
import Segment from '../shared/Segment.vue'
import LinkRow from '../shared/LinkRow.vue'
import TextAction from '../shared/TextAction.vue'
import Reference from '../shared/Reference.vue'
import RatingList from '../shared/RatingList.vue'

const {data,utc}=defineProps({data:Object,utc:Boolean})
const zone=utc?'UTC':'EST',at=t=>clock(t,utc)
const mode=ref('doubts')
const view=computed(()=>estimateFor(mode.value,data))
const main=estimateFor('doubts',data),simple=estimateFor('sequence',data),late=estimateFor('glide',data)
const notes={
 sequence:'One release sequence lasting up to a minute, with no sustained glide.',
 hrrr:'As one sequence, with the weather model’s winds in place of the airport radar’s.',
 separate:'Each group may separate at a different time. Sustained glide is excluded.',
 glide:'Each group has an independent release time and may glide approximately along its initial track.',
 doubts:'The two elevator groups share one release interval. The other six groups share another. Wind, map positions, drag, side force and gliding vary in the fit.'
}
const start=64095,end=64175,x=t=>100*(t-start)/(end-start)+'%'
const marks=[[mayday,'Mayday'],[bankCall,'Bank call'],[lastCall,'Last call']]
const reach=glideReach(data['shared-glide'])
const percent=v=>fmt(100*v,v<.01?2:1)+'%'
const weighed=releaseChecks.weighed(data),heavy=releaseChecks.heavy(data)
const measured=releaseChecks.measured(data),apart=releaseChecks.apart(data)
const radar=data['debris-radar']

const method='https://github.com/danielroy96/learjet-60/blob/main/docs/shared-release.md'
</script>

<template>
 <p><b>The main model places the first release at about {{at(main.first[1])}} {{zone}} and the last at about {{at(main.last[1])}}.</b> The middle 90% of fitted times span {{at(main.first[0])}} to {{at(main.first[2])}} and {{at(main.last[0])}} to {{at(main.last[2])}}, respectively. Wind errors are shared across all eight recovery locations.</p>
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
 <p class="fine">Bars show the middle 90% of model results and dots mark the median. Their interpretation depends on the selected assumptions.</p>
 <p>Groups 6, 7 and 8 have the latest median release times in the main model. The order of the two elevator groups remains unresolved. A separate calculation allows either elevator group to leave early.</p>
 <LinkRow><TextAction data-study="separate">Test one elevator group at a time</TextAction><TextAction data-study="groups">Compare release sequences</TextAction></LinkRow>
 <h3>Confidence in the sequence</h3>
 <RatingList/>
 <p>Restricting both elevator groups to the six seconds around {{at(64119)}} gives a substantially poorer fit than restricting only the middle section. Earlier damage to an attached component remains possible. <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/combined-release.md">Joint estimation method</Reference></p>
 <p><b>The radar search was inconclusive.</b> No reliable debris return was identified. The search detected {{fmt(100*radar.hidden['1.0'].seen,1)}}% of simulated examples under the assumed radar filtering. <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/debris-radar.md">Radar sensitivity</Reference></p>
 <p>The initial model gave a median first release of {{at(simple.first[1])}} and a central 90% range of {{at(simple.first[0])}} to {{at(simple.first[2])}}. It excluded sustained glide and required all releases within one minute. The checks below vary those assumptions.</p>

 <h3>Wind and recovery positions</h3>
 <p>Wind differences affect light fragments over several minutes. The typical difference between the reference winds and local radar estimates was approximately 2 m/s. Substituting the local estimates in the initial model gave a median first release of {{at(measured[1])}} (central 90% interval {{at(measured[0])}}–{{at(measured[2])}}). Translating the entire recovery map by 500 m changed the median by up to about 3 s. Survey coordinates were unavailable. <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/assumption-checks.md">Sensitivity checks</Reference></p>
 <h3>Duration of separation</h3>
 <p>For a single sequence without gliding, increasing the maximum duration from 30 to 110 s had little effect on the median. Allowing a separate interval for the elevator gave {{at(apart[1])}} ({{at(apart[0])}}–{{at(apart[2])}}).</p>
 <p>Simulated early releases with sustained gliding sometimes produced fits similar to the observed locations. This occurred in 4 of 160 trials at {{at(64124)}} or {{at(64129)}} and 14 of 80 at {{at(64134)}}. The results depended on the assumed drag. These counts measure the method’s ability to distinguish simulated cases. <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/release-spread.md">Simulation checks</Reference></p>
 <h3>Mass, balance and drag</h3>
 <p>Photographs and parts listings suggest a mass of approximately 9 kg for a complete elevator, including a 3 kg tip weight. The mass of each recovered piece is unknown. Using estimated masses in the main model gave a median first release of {{at(heavy[1])}} ({{at(heavy[0])}}–{{at(heavy[2])}}).</p>
 <p>The outboard section with the tip weight sustained edge-on motion in 62% of the simulated falls. The middle section did so in none of 800 trials. In the initial model, adding estimated masses and fall behavior shifted the median from {{at(simple.first[1])}} to {{at(weighed)}}.</p>
 <p>Calibration against published plate drop tests indicated that a steadily tumbling middle section could descend at about half the speed of an oscillating section. The main model assigns equal weight to these two possibilities. The drag properties of the recovered sections have not been measured.</p>
 <LinkRow><Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/elevator-mass.md">Estimated masses</Reference><Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/section-fall.md">Simulated attitude</Reference><Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/tumbling.md">Tumbling tests</Reference><Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/wreckage-drag.md">Other wreckage</Reference></LinkRow>
 <h3>Sustained lift</h3>
 <p>Gliding had little effect when the model required one release sequence. With fully independent times and gliding, the lower endpoint for first release moved to {{at(late.first[0])}}, before the nominal Mayday time. The table shows how often the simulated outboard group approached its recovery location.</p>

 <table class="reach-table">
  <caption>Simulated glides ending within 1 km of the outboard elevator site</caption>
  <thead><tr><th scope="col">Release · {{zone}}</th><th scope="col">Share</th><th scope="col">Shortest lift</th></tr></thead>
  <tbody><tr v-for="r in reach" :key="r.t"><th scope="row">{{at(r.t)}}</th><td>{{percent(r.share)}}</td><td>{{r.lift}} s</td></tr></tbody>
 </table>
 <p>Some early trajectories required minutes of sustained lift. The ability of the recovered sections to maintain such a glide is unknown.</p>
 <LinkRow><TextAction data-study="releases">Elevator misses at seven times</TextAction><Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/combined-release.md">Main estimate</Reference><Reference href="./data/combined-release.json">Its results</Reference><Reference :href="method">Simpler version</Reference><Reference href="./data/shared-release.json">Its results</Reference><Reference href="./data/shared-glide.json">Glide results</Reference></LinkRow>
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
