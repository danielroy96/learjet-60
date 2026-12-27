<script setup>
import {clock,fmt} from '../../data.js'
import {glyph} from '../shared/glyph.js'
import {separationTests,causes,evidence,both,request,mayday,overspeed,bankCall,lastCall,strongestEcho,highPoint,earlyEnd,FREEZE,END} from '../../story.js'
import {investigation} from '../../investigation.js'
import {studyPages} from '../../studyMetrics.js'
import {loadEnd} from '../../operating.js'
import EvidenceBadge from './EvidenceBadge.vue'
import FlightChart from './FlightChart.vue'
import SwingBars from './SwingBars.vue'
import PairMap from './PairMap.vue'
import TextAction from '../shared/TextAction.vue'
import LinkRow from '../shared/LinkRow.vue'
import LinkList from '../shared/LinkList.vue'
import Reference from '../shared/Reference.vue'
import PanelNote from '../shared/PanelNote.vue'

const {state,data,facts:f,series,utc}=defineProps({state:Object,data:Object,facts:Object,series:Object,utc:Boolean})
const at=t=>clock(t,utc),about=t=>at(t).slice(0,5)
const chapters=[
 {slot:'weather',icon:glyph('CloudLightning'),when:about(63120)+' to '+about(request),kind:'recorded',title:'Storms lay across the route'},
 {slot:'climb',icon:glyph('PlaneTakeoff'),when:at(request),kind:'recorded',title:'The climb stopped '+fmt(f.shortfall)+' ft short'},
 {slot:'descent',icon:glyph('ArrowDownRight'),when:at(highPoint),kind:'recorded',title:'The aircraft fell before it turned'},
 {slot:'speed',icon:glyph('Gauge'),when:at(f.mach.crossed),kind:'estimated',title:'It passed its speed limit and rolled right'},
 {slot:'elevator',icon:glyph('SquareStack'),when:'Timing uncertain',kind:'modelled',title:'Parts of the left elevator separated in flight'},
 {slot:'final',icon:glyph('MapPin'),when:at(lastCall),kind:'recorded',title:'It never levelled off'},
 {slot:'cause',icon:glyph('Search'),when:'Assessment',kind:'open',title:'What could have started the descent?'},
 {slot:'unknown',icon:glyph('FileText'),when:'Next steps',title:'What evidence could settle it?'}
]
const feet={min:0,max:40000,ticks:[0,20000,40000],format:v=>fmt(v),read:v=>fmt(v)+' ft'}
const degrees={min:80,max:300,ticks:[100,200,300],format:v=>v+'°',read:v=>fmt(v,1)+'°'}
const mach={min:.5,max:1,ticks:[.5,.75,1],format:v=>v.toFixed(2)}
const lower={min:0,max:20000,ticks:[0,10000,20000],format:v=>fmt(v),read:v=>fmt(v)+' ft'}
const shade={from:highPoint,to:earlyEnd,label:'First '+fmt(f.early.dt)+' s'}
const tests=separationTests(f)
const testColumns=[{accessorKey:'test',header:'If we…'},{accessorKey:'result',header:'Then…'},{accessorKey:'later',header:'Separation fits'}]
const evidenceRows=evidence.map(([source,question])=>({source,question}))
const evidenceColumns=[{accessorKey:'source',header:'Evidence',meta:{class:{td:'story-source'}}},{accessorKey:'question',header:'Question it could answer'}]
const table={root:'story-table',thead:'bg-transparent',th:'px-3 py-2 text-xs font-medium text-muted',td:'px-3 py-2.5 whitespace-normal text-[13.5px] leading-normal text-default align-top'}
const briefing='https://www.youtube.com/watch?v=_7aLwIMptyc&t=531s'
const report=investigation.preliminary
const earlier='https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GenerateNewestReport/64960/pdf#page=2'
const further=[
 {icon:'FileText',label:'Full accident study',note:'Methods, tables, findings and references','data-study':'report'},
 {icon:'ChartNoAxesCombined',label:'Calculation record',note:'Every equation, with inputs you can change','data-study':'methods'},
 {icon:'Search',label:'Browse the individual tests',note:'Weather, radar, timing, gliding and more','data-action':'questions'}
]
</script>

<template>
 <UTimeline :items="chapters" size="md" :ui="{root:'story-timeline',item:'gap-4 sm:gap-6',indicator:'story-dot',separator:'bg-accented',wrapper:'story-chapter min-w-0'}">
  <template v-for="c in chapters" :key="c.slot" #[`${c.slot}-wrapper`]>
   <section :id="'story-'+c.slot" :aria-labelledby="'title-'+c.slot">
    <div class="story-when"><time>{{c.when}}</time><EvidenceBadge v-if="c.kind" :kind="c.kind"/></div>
    <h2 :id="'title-'+c.slot">{{c.title}}</h2>

    <template v-if="c.slot==='weather'">
     <p>Controllers warned of moderate to extreme rain ahead, and the crew asked to turn left around it at {{about(63578)}}. From {{about(63849)}} they reported light ice, then moderate turbulence twice. At {{about(64029)}} they reported altitude swings of 600 to 700 ft.</p>
     <SwingBars :rows="f.swings" :utc="utc"/>
     <dl class="story-stats">
      <div><dt>Closest lightning</dt><dd>{{fmt(f.flash.km,1)}} km</dd><dd class="story-stat-note">{{fmt(f.flash.before)}} s before the high point</dd></div>
      <div><dt>Radar echo at flight height</dt><dd>{{fmt(f.echo)}} dBZ</dd><dd class="story-stat-note">stronger below, {{strongestEcho.dbz}} dBZ at {{strongestEcho.feet}} ft</dd></div>
      <div><dt>Reported temperature</dt><dd>−46 to −47 °C</dd><dd class="story-stat-note">with light clear ice</dd></div>
     </dl>
     <p>The swings in vertical speed grew, but the recorded altitude moved by only {{fmt(f.altitudeRange)}} ft. The tracking data does not show swings as large as the crew reported.</p>
     <p>No instrument measured how rough the air was at the aircraft. The nearest turbulence reading at a similar height was 69 km away and 23 minutes earlier.</p>
     <LinkRow><TextAction data-study="lightning">Lightning along the flight</TextAction><TextAction data-study="guidance">Radar and turbulence timing</TextAction><TextAction data-seek="64077" data-to="weather" icon="Play">See the storm in 3D</TextAction></LinkRow>
    </template>

    <template v-else-if="c.slot==='climb'">
     <p>The crew asked to climb from 35,000 to 37,000 ft. The aircraft gained height for about 15 seconds, reached {{fmt(f.high.baro)}} ft and then began to descend. Over its last four seconds the climb slowed from {{fmt(f.climb[0])}} to {{fmt(f.climb[1])}} ft/min.</p>
     <p>The same aircraft had climbed through 37,000 ft over Texas earlier in the flight. How much margin it had over Florida is unknown.</p>
     <PanelNote color="neutral">Aircraft are assigned altitudes by air pressure. The satellite-derived height on the charts read {{fmt(f.high.geo)}} ft at the same moment. The difference is mostly explained by the weather that day.</PanelNote>
     <LinkRow><TextAction data-study="capability">Compare the two climbs</TextAction><TextAction data-study="crest">Look closely at the end of the climb</TextAction></LinkRow>
    </template>

    <template v-else-if="c.slot==='descent'">
     <p>In {{fmt(f.early.dt)}} seconds the aircraft lost {{fmt(-f.early.dh)}} ft while its direction of travel changed by {{fmt(f.early.change,1)}}°. The first officer declared an emergency during this time, at {{at(mayday)}}. The marked right turn came later, so a developed spiral dive is an unlikely start. The aircraft could still have begun to roll before its direction changed.</p>
     <div class="story-pair">
      <FlightChart title="Height · ft" label="Height falls from the start." :series="[{name:'Height',color:'var(--amber)',points:series.height}]" :range="[highPoint,END]" :y="feet" :height="190" :shade="shade" :step="20" :utc="utc"/>
      <FlightChart title="Direction of travel · ° true" label="Direction stays near 100 degrees for 21 seconds, then turns right." :series="[{name:'Direction',color:'var(--cyan)',points:series.track}]" :range="[highPoint,END]" :y="degrees" :height="190" :shade="{...shade,label:''}" :step="20" :utc="utc"/>
     </div>
     <p>The estimated specific force perpendicular to the air path fell to {{f.load.range.map(n=>fmt(n,2)).join(' to ')}} g. From {{at(f.nose.start)}} to {{at(f.nose.end)}}, the modeled pitch decreased by about {{fmt(f.nose.down)}}°. The archive contains no measured pitch.</p>
     <p><b>A gust alone with normal pitch stability and a deep, sustained stall both fit the observations poorly.</b> The modeled change in pitching moment was equivalent to about {{fmt(f.nose.trim,1)}}° of stabilizer movement. A control input, trim movement or damage could also change that moment. The motion alone cannot identify a cause.</p>
     <LinkRow><TextAction data-study="pitch">What could have pushed the nose down?</TextAction><TextAction data-study="onset">Sudden or gradual?</TextAction><TextAction data-study="stability">Elevator loss and pitch stability</TextAction><TextAction data-study="trim">Trim and the cockpit recorder</TextAction><TextAction data-study="lift">Did the wing stall?</TextAction><TextAction data-study="forces">How the force was estimated</TextAction><TextAction :data-seek="highPoint" data-to="flight" icon="Play">Replay from the high point</TextAction></LinkRow>
    </template>

    <template v-else-if="c.slot==='speed'">
     <p>The estimated Mach number passed the Mach {{f.mach.limit}} operating limit around {{at(f.mach.crossed)}}, after the descent began. It was about {{fmt(f.mach.call,2)}} at the published time of the overspeed call, {{at(overspeed)}}. The turn to the right tightened. A crew member reported a 60° bank at {{at(bankCall)}}.</p>
     <FlightChart title="Estimated speed against the operating limit · Mach" label="Estimated Mach rises from 0.74 to above 0.9 and passes the operating limit." :series="[{name:'Estimated speed',color:'var(--cyan)',points:series.mach},{name:'Operating limit',color:'var(--amber)',points:series.limit,dash:true}]" :range="[highPoint,loadEnd]" :y="mach" :height="200" :utc="utc"/>
     <p>Estimated dynamic pressure rose from {{fmt(f.pressure.early,1)}} to {{fmt(f.pressure.later,1)}} kPa between the high point and {{at(f.release)}}, a factor of {{fmt(f.pressure.ratio,1)}}. At a fixed area and aerodynamic coefficient, the load would increase in the same proportion. The actual tail load, control deflections and remaining strength are unknown.</p>
     <p>From about {{at(f.easing.begin)}}, something reduced the nose-down effect by about {{f.easing.percent}}%. A nose-up elevator input, trim moving back or a sudden change at the tail would each fit. This does not show what the crew did, or whether the aircraft could have been recovered.</p>
     <p>The transponder’s identification signal came on by {{at(f.ident[0])}} and again by {{at(f.ident[1])}}. The data cannot show whether that was deliberate.</p>
     <LinkRow><TextAction data-study="easing">What reduced the nose-down effect?</TextAction><TextAction data-study="loads">Test the speed estimate</TextAction><TextAction data-study="bank">Check the reported bank</TextAction></LinkRow>
    </template>

    <template v-else-if="c.slot==='elevator'">
     <p>Three pieces of the left elevator were found at two places, about 6.1 km north-northwest and 2.1 km north-northeast of the crash. Skin from a delta fin and an aileron was recovered too. We simulated the fall of the elevator pieces from different moments, to find the release time that best matches where they landed.</p>
     <p><b>With gravity and drag alone, the closest shared release is {{clock(f.release,utc,true)}}. The outboard fit reaches the upper limit of 300 kg/m² for the ballistic coefficient. Pieces released then land {{both(f.misses.later)}} from the two sites. From the high point they miss by {{both(f.misses.high,'km')}}.</b></p>
     <PairMap :state="state" :data="data"/>
     <p>A second estimate fits all eight recovery sites at once. It allows for gliding, and for errors in the wind, the positions and the drag. It puts the first piece off at about {{at(f.estimate.first[1])}}, with a range of {{at(f.estimate.first[0])}} to {{at(f.estimate.first[2])}}, and the last at about {{at(f.estimate.last[1])}}. The order of the elevator pieces is not resolved.</p>
     <h3>Does the answer hold if the assumptions change?</h3>
     <UTable :data="tests" :columns="testColumns" caption="Six tests of the separation time. A match is a landing within 500 m of both sites." :ui="table">
      <template #test-cell="{row}"><TextAction :data-study="row.original.study" class="story-test">{{row.original.test}}</TextAction></template>
      <template #later-cell="{row}"><UBadge size="sm" :color="row.original.later?'secondary':'primary'" variant="subtle" class="whitespace-nowrap">{{row.original.later?'During the descent':'Early is possible'}}</UBadge></template>
     </UTable>
     <p>Could the two groups have flown together? With the same estimated masses, a fitted glide of {{fmt(data['assembly-replay'].cases.fit.duration)}} s placed both groups within 500 m. The closest free-rotation trial still missed one site by {{fmt(Math.max(...data['assembly-replay'].cases.free.children.map(p=>p.miss))/1000,2)}} km. No published observation identifies a second fracture in flight.</p>
     <p>Allowing the middle section to separate early while the outboard group remains free to separate later reduces the mismatch. Both groups still fit better during the descent. The result persisted when the six other sites were omitted. Changing the assumed share of sustained glide had more effect than changing the section mass estimates. These tests cannot determine when damage first affected pitch control.</p>
     <LinkRow><TextAction data-action="sequence" icon="Play">Compare early and late in the replay</TextAction><TextAction data-study="assembly">Compare free rotation with a directed glide</TextAction><TextAction data-study="sites">Use only the two elevator sites</TextAction><TextAction data-study="separate">Test one elevator group at a time</TextAction><TextAction data-study="estimate">Release intervals for all eight groups</TextAction><TextAction data-study="groups">Which pieces left together?</TextAction><TextAction data-study="motion">Does the flight path show a separation?</TextAction></LinkRow>
    </template>

    <template v-else-if="c.slot==='final'">
     <p>The crew’s last call came at {{at(lastCall)}}. Near the end the reported pressure altitude froze at {{fmt(f.last.baro)}} ft, which can look like a level-off. The satellite-derived height kept falling, by {{fmt(-f.final.dh)}} ft in {{fmt(f.final.dt,1)}} seconds. That is about {{fmt(Math.round(-f.final.rate/1000)*1000)}} ft/min.</p>
     <FlightChart title="The altitude that froze · ft" label="Pressure altitude stays at 8,750 feet while satellite-derived height falls to 325 feet." :series="[{name:'Satellite-derived height',color:'var(--amber)',points:series.finalGeo},{name:'Pressure altitude',color:'#bd9cff',points:series.finalBaro}]" :range="[lastCall-8,END]" :step="5" :y="lower" :height="190" :shade="{from:FREEZE,to:END,label:''}" :utc="utc"/>
     <p>The last geometric height was {{fmt(f.last.geo)}} ft above the WGS 84 ellipsoid, approximately {{fmt(f.siteHeight/.3048)}} ft ({{fmt(f.siteHeight)}} m) above the site. The projected path was about {{fmt(-f.slope)}}° below horizontal. The video shows a steep descent. The NTSB described a crater about 19 by 15 ft across the sidewalk and westernmost lane of South Military Trail. The right wing and winglet impression was consistent with a heading of 011° magnetic.</p>
     <p>The NTSB places the 325 ft observation 9.25 seconds later than the archive. Allowing for the age of reported speeds, the estimated travel time agrees with the archive interval. The absolute time of impact remains unresolved.</p>
     <LinkRow><TextAction data-page="site" icon="MapPin">Visit the impact site</TextAction><TextAction data-study="heights">Why the altitude froze</TextAction><TextAction data-study="video">What the video shows</TextAction><TextAction data-study="imprint">The right wing impression</TextAction><TextAction data-study="offset">Compare the clocks</TextAction></LinkRow>
    </template>

    <template v-else-if="c.slot==='cause'">
     <p>Three explanations fit parts of the evidence. More than one could have played a part, and none is proven.</p>
     <div class="story-causes">
      <UCard v-for="cause in causes(f)" :key="cause.title" variant="subtle" :ui="{header:'!border-0 p-4 !pb-0',body:'p-4 !pt-2'}">
       <template #header><h3><UIcon :name="glyph(cause.icon)"/>{{cause.title}}</h3></template>
       <dl><dt>For</dt><dd>{{cause.support}}</dd><dt>Missing</dt><dd>{{cause.missing}}</dd></dl>
      </UCard>
     </div>
     <h3>Which came first, and could the crew have recovered?</h3>
     <p>Neither question is settled. NTSB Member Thomas Chapman left open whether losing the elevator contributed to the loss of control or resulted from it. He also <Reference :href="briefing">questioned whether an attached elevator would have worked</Reference> at that speed. In an earlier <Reference :href="earlier">Learjet 36 accident</Reference>, the crew discovered the missing right elevator after landing. A cabin occupant heard a bang during the recovery. The separation time remained uncertain. A model of N722BD with unusually weak initial pitch stability reproduced much of the onset after losing the left elevator. It missed the subsequent easing of the descent. Both elevator recovery locations favored a later separation. The loss could still have made recovery harder.</p>
     <LinkRow><TextAction data-study="loss">Test an early elevator loss</TextAction><TextAction data-study="stability">How much stability could be lost?</TextAction><TextAction data-study="clouds">Ice and cloud at flight height</TextAction><TextAction data-study="report">The evidence in full</TextAction></LinkRow>
    </template>

    <template v-else>
     <p>These records and examinations could answer the questions this study cannot.</p>
     <UTable :data="evidenceRows" :columns="evidenceColumns" caption="Evidence that could settle the open questions" :ui="table"/>
     <LinkList title="Read further" :items="further"/>
     <p class="story-note">Independent analysis of preliminary evidence. The NTSB record was checked on {{investigation.checked}}. No probable cause has been determined. <Reference :href="investigation.review">Evidence review</Reference> · <Reference href="./N722BD-study.pdf">Study PDF, {{studyPages}} pages</Reference> · <Reference :href="report">NTSB preliminary report</Reference></p>
    </template>
   </section>
  </template>
 </UTimeline>
</template>

<style>
.flight-ui .story-timeline{margin-top:30px}
.flight-ui .story-dot{background:#1b2a3a;color:var(--amber);border:1px solid #3a4d63}
.flight-ui .story-chapter{padding-bottom:44px}
.story-chapter section{scroll-margin-top:72px}
.story-when{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;min-height:32px}
.story-when time{font:13px var(--mono);color:var(--amber)}
.report .story-chapter h2{font-size:clamp(20px,2vw,25px);line-height:1.25;font-weight:590;letter-spacing:-.025em;margin:6px 0 12px;color:var(--ui-text-highlighted)}
.story-chapter h3{font-size:15px;font-weight:580;color:var(--ui-text-highlighted);margin:26px 0 6px}
.story-chapter section>p{font-size:15px;line-height:1.7;max-width:72ch;margin:12px 0;color:var(--ui-text)}
.story-chapter p b{font-weight:580;color:var(--ui-text-highlighted)}
.flight-ui .story-chapter :is(.flight-chart,.swing-bars,.story-pair){margin:20px 0}
.flight-ui .story-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 30px}
.flight-ui .story-pair .flight-chart{margin:0}
.story-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;margin:22px 0}
.story-stats>div{border-left:2px solid #3f546c;padding-left:13px}
.story-stats dd,.story-causes dd{margin:0}
.story-stats dd{font-size:21px;line-height:1.4;font-weight:550;letter-spacing:-.02em;color:var(--ui-text-highlighted)}
.story-stats dt,.story-stats dd.story-stat-note{font-size:12px;line-height:1.45;font-weight:400;letter-spacing:0;color:var(--ui-text-muted)}
.flight-ui .story-table{margin:10px 0 14px;border-block:1px solid var(--ui-border)}
.story-table caption{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.story-table tr:hover{background:none}
.flight-ui .story-table .story-test{white-space:normal;font-size:13.5px;padding-block:0;font-weight:530}
.flight-ui .story-table .story-source{color:var(--ui-text-highlighted);font-weight:530}
.story-causes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:18px 0}
.flight-ui .story-causes h3{display:flex;align-items:center;gap:9px;margin:0;font-size:14px;line-height:1.35}
.story-causes h3 svg{color:var(--cyan)}
.story-causes dl{font-size:13px;line-height:1.55;margin:0}
.story-causes dt{font-size:11.5px;font-weight:560;color:var(--ui-text-muted);margin-top:8px}
.flight-ui .story-chapter .link-list{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px 12px;margin-top:26px}
.flight-ui .story-chapter .link-list h3{grid-column:1/-1}
@media(max-width:820px){
 .story-causes,.flight-ui .story-pair,.flight-ui .story-chapter .link-list{grid-template-columns:minmax(0,1fr)}
 .flight-ui .story-chapter{padding-bottom:40px}
 .story-chapter section>p{font-size:14.5px}
}
@media(max-width:640px){
 .flight-ui .story-timeline [data-slot=item]{gap:0}
 .flight-ui .story-timeline [data-slot=container]{display:none}
 .story-stats{grid-template-columns:1fr;gap:12px}
 .story-stats>div{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:14px;align-items:center}
 .story-stats dd:not(.story-stat-note){grid-area:1/2/3/3}
 .story-table :is(table,tbody,tr,td){display:block}
 .story-table thead{display:none}
 .story-table tr{padding:11px 0;border-bottom:1px solid var(--ui-border)}
 .story-table tr:last-child{border:0}
 .flight-ui .story-table td{padding:2px 0;border:0}
}
</style>
