<script setup>
import {computed,ref} from 'vue'
import {clock,fmt,parts} from '../../data.js'
import {bankCall,lastCall,mayday} from '../../story.js'
import {estimateFor,estimateModes,glideReach} from '../../newStudies.js'
import Segment from '../shared/Segment.vue'
import LinkRow from '../shared/LinkRow.vue'
import TextAction from '../shared/TextAction.vue'
import Reference from '../shared/Reference.vue'
import RatingList from '../shared/RatingList.vue'

const {release,glide,utc}=defineProps({release:Object,glide:Object,utc:Boolean})
const zone=utc?'UTC':'EST',at=t=>clock(t,utc)
const mode=ref('doubts')
const view=computed(()=>estimateFor(mode.value,release,glide))
const main=estimateFor('doubts',release,glide),simple=estimateFor('sequence',release,glide),late=estimateFor('glide',release,glide)
const notes={
 sequence:'All eight left within one minute, and none glided. This is the simpler version that we published first.',
 hrrr:'As one sequence, with the weather model’s winds in place of the airport radar’s.',
 separate:'Each piece may leave at its own time. None glided.',
 glide:'Each piece may leave at its own time, and may glide roughly straight ahead for any length of time.',
 doubts:'Allows every known doubt at once. The elevator may leave apart from the rest. Pieces may glide, and the wind, positions, drag and side force may all be further out.'
}
const start=64095,end=64175,x=t=>100*(t-start)/(end-start)+'%'
const marks=[[mayday,'Mayday'],[bankCall,'Bank call'],[lastCall,'Last call']]
const reach=glideReach(glide)
const percent=v=>fmt(100*v,v<.01?2:1)+'%'
// Middle estimate with the lead weight kept and simulated falls, from public/data/section-fall.json.
const weighed=64153
// The same weights in the main estimate, from public/data/combined-release.json.
const heavy=[64130,64148,64157]
// First release with the wind measured over the fall area, from public/data/wind-local.json.
const measured=[64138.5,64150,64158.25]
// First release when the elevator groups may leave apart from the rest, from public/data/release-spread.json.
const apart=[64138,64149.5,64157]
const method='https://github.com/danielroy96/learjet-60/blob/main/docs/shared-release.md'
</script>

<template>
 <p><b>The first piece left at about {{at(main.first[1])}} {{zone}} and the last at about {{at(main.last[1])}}, by our main estimate.</b> The likely ranges in the model are {{at(main.first[0])}} to {{at(main.first[2])}} and {{at(main.last[0])}} to {{at(main.last[2])}}. All eight recovery sites are fitted together, so a wind that suits one piece must suit the others too.</p>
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
 <h3>How sure is this?</h3>
 <RatingList/>
 <p>An elevator release at {{at(64134)}} is quite possible. One at {{at(64119)}} or earlier fits much worse than a late one. <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/combined-release.md">How we combined the doubts</Reference></p>
 <p>We also searched the airport weather radar for the falling pieces. <b>It shows nothing, but that tells us little.</b> The radar filters out small targets, and the same search found made-up pieces only about 3% of the time. <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/debris-radar.md">How we searched</Reference></p>
 <p><b>We first published {{at(simple.first[1])}}, with a range of {{at(simple.first[0])}} to {{at(simple.first[2])}}.</b> That simpler version assumes that nothing glided and that everything left within a minute. It tested most doubts one at a time, so its range was too narrow. The checks below each change one thing in that version.</p>
 <h3>Is the wind right?</h3>
 <p>The wind matters because light pieces drift for minutes. Radar scans over the fall area agree with the wind we used to about 2 m/s. <b>With those measurements instead, the first release is at about {{at(measured[1])}}, with a likely range of {{at(measured[0])}} to {{at(measured[2])}}.</b> Our range for the pieces’ drag also fits <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/wreckage-drag.md">published values for other wreckage</Reference>, though none are from a Learjet. We could not check how accurately their positions were plotted, but it matters little. If the whole map were 500 metres out, the first release would move by about three seconds at most. <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/assumption-checks.md">What we checked</Reference></p>
 <h3>Did everything leave within a minute?</h3>
 <p>The simpler version assumes so. Changing that limit to anything from 30 to 110 seconds makes no real difference. <b>If the elevator pieces could leave separately from the rest, the first release is at about {{at(apart[1])}}, with a likely range of {{at(apart[0])}} to {{at(apart[2])}}.</b> If they also glided roughly straight ahead, it is about four seconds earlier still.</p>
 <p>We also made up landing sites for elevators that left early, some falling and some gliding for minutes. The simpler version often missed the true time. The fit usually improved clearly once the elevator could leave separately and glide. With the real sites it hardly changes. <b>A long glide could still hide an early release:</b> 1 in 40 did when we started them at {{at(64124)}} or {{at(64129)}}, and about 1 in 6 at {{at(64134)}}. Letting the glides turn, or their lift change, or both, did not hide more of them. Pieces that glided with very little drag hid about twice as many. <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/release-spread.md">How we tested this</Reference></p>
 <h3>What did the elevator pieces weigh?</h3>
 <p>We found no published weights. From photographs and dealer listings of other Learjet 60 elevators, we estimate about 9 kg for a whole one, with about 3 kg of that in a lead weight at the tip. <b>With those weights in the main estimate, the first release is at about {{at(heavy[1])}}, with a likely range of {{at(heavy[0])}} to {{at(heavy[2])}}.</b> The simpler version moves from {{at(simple.first[1])}} to {{at(weighed)}}.</p>
 <p>We then simulated how each piece would turn as it fell. An outboard piece that kept its lead stayed edge-on, like a dart, in about six in ten falls. The middle section never did. That matters because a middle section flying edge-on could have left about 15 seconds earlier.</p>
 <p><b>A tumbling piece can fall at about half the speed we first assumed.</b> Published drop tests show that a plate spinning steadily has about four times the drag of one that wobbles in our model. We do not know which the middle section did, so our estimate gives each half the weight. Slower falls point to a slightly later release, not an earlier one.</p>
 <LinkRow><Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/elevator-mass.md">How we estimated the weights</Reference><Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/section-fall.md">How we simulated the falls</Reference><Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/tumbling.md">How fast tumbling pieces fall</Reference></LinkRow>
 <h3>What if the elevator pieces glided?</h3>
 <p>Gliding changes little if everything came off in one sequence. If each piece could leave at its own time, the range for the first starts at {{at(late.first[0])}}, before the Mayday call. An early elevator release needs a rare glide, with minutes of steady lift in the right direction.</p>
 <table class="reach-table">
  <caption>Random glides that come down within 1 km of the outboard elevator site</caption>
  <thead><tr><th scope="col">Release · {{zone}}</th><th scope="col">Share</th><th scope="col">Shortest lift</th></tr></thead>
  <tbody><tr v-for="r in reach" :key="r.t"><th scope="row">{{at(r.t)}}</th><td>{{percent(r.share)}}</td><td>{{r.lift}} s</td></tr></tbody>
 </table>
 <p>Nothing available shows that any piece glided. The estimated weights make a long glide less likely, because the middle section is probably too light. Measured weights would help to settle it.</p>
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
