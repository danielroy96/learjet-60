<script setup>
import {computed,toRef} from 'vue'
import {fmt} from '../../data.js'
import {trueHeading,contactAttitude} from '../../impact.js'
import {wingLine,wingMethods,markInputs,markScans,wingCases,bend} from '../../wingMark.js'
import {crater} from '../../craterProfile.js'
import Segment from '../shared/Segment.vue'
import LinkRow from '../shared/LinkRow.vue'
import TextAction from '../shared/TextAction.vue'
import Reference from '../shared/Reference.vue'

const props=defineProps({raw:Array,rates:Array,settings:Object})
const method=toRef(props.settings,'markMethod'),input=toRef(props.settings,'markInput'),scan=toRef(props.settings,'markScan')
const line=computed(()=>wingLine(method.value))
const rows=computed(()=>wingCases(props.raw,props.settings))
const moving=computed(()=>props.rates.filter(v=>v.readings===input.value&&v.readout===+scan.value))
const free=computed(()=>moving.value.find(v=>!v.locked)),fixed=computed(()=>moving.value.find(v=>v.locked))
const shift=computed(()=>Math.abs((line.value.normal-trueHeading+540)%360-180))
const x=e=>65+e*39,y=s=>276+s*39
const points=a=>a.map(([e,s])=>[x(e),y(s)].join(',')).join(' ')
const current=computed(()=>points([line.value.a,line.value.b]))
const front=computed(()=>points(line.value.front.map(v=>[v.east,v.south])))
const back=computed(()=>points(line.value.rear.map(v=>[v.east,v.south])))
const air=computed(()=>points(line.value.front.map(v=>[v.e,v.s])))
const bearing=v=>fmt(v,1).padStart(5,'0')+'°'
const bounds=r=>r.limits.map(v=>fmt(v,1).replace('.0','')+'°').join('–')
const descriptions={
 plan:'A vertical view of the lateral axis at nose contact. Both wings are still above the road.',
 span:'The lateral axis projected in the direction of travel to road level.',
 front:'The leading edge of the main wing projected to the road, inboard point to start of tip bend.',
 rear:'The corresponding trailing edge projected to the road.',
 tip:'A straight line from the inboard leading edge to the top of the winglet. The projected wing is curved near the tip.'
}
const links='https://github.com/danielroy96/learjet-60/blob/main/docs/'
</script>

<template>
 <div class="mark-study">
  <p>The <Reference href="https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4">NTSB preliminary report</Reference> described a right wing and winglet impression consistent with a heading of <b>011° magnetic</b>, approximately <b>{{bearing(trueHeading)}} true</b>. The published report gives no surveyed outline or calculation method.</p>
  <h3>One replay attitude, five geometric comparisons</h3>
  <p>The replay uses a nose azimuth of {{bearing(contactAttitude.track)}} true, 67° nose down and 60° right bank. The aircraft was moving along a different line. During a steep descent the span seen from above and the trace of a moving wing on a road can point in different directions.</p>
  <Segment field="mark-method" :items="wingMethods" aria-label="Line used to estimate orientation" :value="method" @select="method=$event"/>
  <div class="mark-pair">
   <figure>
    <svg viewBox="0 0 540 318" role="img" aria-label="Plan, north up. The wing is displaced west toward the crater between the instant of nose contact and the projected crossing of road level.">
     <path v-for="i in 13" :key="'g'+i" :d="'M'+x(i-2)+' 0v318'" stroke="#192b3b"/>
     <path v-for="i in 8" :key="i" :d="'M0 '+y(i-8)+'h540'" stroke="#192b3b"/>
     <ellipse :cx="x(crater.east)" :cy="y(crater.south)" :rx="39*crater.major/2" :ry="39*crater.minor/2" stroke="#a49b92" stroke-dasharray="5 4" fill="#453e36"/>
     <text :x="x(crater.east)" :y="y(crater.south)" text-anchor="middle">Crater</text>
     <path d="M501 74V31l-7 15m7-15 7 15" stroke="currentColor" fill="none" stroke-width="2"/>
     <text x="501" y="23" text-anchor="middle">N</text>
     <polyline v-for="p in [line.front[bend],line.front.at(-1)]" :key="p.e" :points="points([[p.e,p.s],[p.east,p.south]])" fill="none" stroke="#628da2" stroke-width="1.5" stroke-dasharray="4 5"/>
     <polyline :points="air" fill="none" stroke="#a9bdc8" stroke-width="3" stroke-dasharray="5 4"/>
     <polyline :points="back" fill="none" stroke="#72dce0" stroke-width="2" opacity=".55"/>
     <polyline :points="front" fill="none" stroke="#72dce0" stroke-width="4" stroke-linejoin="round"/>
     <polyline :points="current" stroke="var(--amber)" stroke-width="3.5" fill="none"/>
     <circle v-for="p in [line.a,line.b]" :key="p[0]" :cx="x(p[0])" :cy="y(p[1])" r="5" fill="var(--amber)"/>
     <g :transform="'translate('+x(line.a[0])+' '+y(line.a[1])+')'">
      <path d="M0 0V-79l-6 13m6-13 6 13" stroke="var(--amber)" stroke-width="2.5" fill="none" :transform="'rotate('+line.normal+')'"/>
      <path d="M0 0V-102" fill="none" stroke="white" stroke-width="2" stroke-dasharray="3 4" :transform="'rotate('+trueHeading+')'"/>
     </g>
     <path d="M24 278v8h78v-8" stroke="#a9bdc8" stroke-width="2" fill="none"/>
     <text x="63" y="307" text-anchor="middle">2 m</text>
     <text x="516" y="284" text-anchor="end" fill="#72dce0">Projected wing</text>
     <text x="516" y="306" text-anchor="end" fill="#a9bdc8">Dashed · at nose contact</text>
    </svg>
    <figcaption>North up. Amber shows the selected line and its perpendicular. The white dotted line indicates the NTSB heading. The gray dashed outline is the leading edge at nose contact. Positions are illustrative.</figcaption>
   </figure>
   <div class="mark-card" aria-live="polite">
    <span>Perpendicular, true</span>
    <strong>{{bearing(line.normal)}}</strong>
    <span>Difference from reported heading</span>
    <b>{{fmt(shift,1)}}°</b>
    <p>{{descriptions[method]}}</p>
   </div>
  </div>
  <p class="fine">The calculation carries a rigid wing along the terminal velocity to a level surface. The main wing near the tip bend would reach this plane about {{fmt(1000*line.front[bend].delay)}} ms after nose contact. The effect of impact forces, breakup and surface deformation is unknown.</p>

  <h3>How the interpretation affects the camera fit</h3>
  <p>Each fit compares the two camera views with the last reported track. Selecting a new line changes the assumed relation between the wing impression and the reported heading. The replay remains fixed for comparison.</p>
  <div class="mark-options">
   <span>First camera landmarks</span>
   <Segment field="mark-input" :items="markInputs" aria-label="First camera landmark measurements" :value="input" @select="input=$event"/>
   <span>Assumed camera readout</span>
   <Segment field="mark-scan" :items="markScans" aria-label="Assumed first camera readout time" :value="scan" @select="scan=$event"/>
  </div>
  <table class="mark-fit">
   <caption>Fixed attitude, with the nose initially assumed near the path</caption>
   <thead><tr><th>Heading constraint</th><th>Best bank</th><th>Range</th><th>Score</th></tr></thead>
   <tbody>
    <tr v-for="[label,v] in [[wingMethods.find(([id])=>id===method)[1],rows.chosen],['Looser weight',rows.looser],['No heading',rows.without],['Nose held at 003.5°',rows.literal]].filter(a=>a[1])" :key="label">
     <th scope="row">{{label}}</th><td>{{fmt(v.bank,1)}}°</td><td>{{bounds(v)}}</td><td>{{fmt(v.misfit,1)}}</td>
    </tr>
   </tbody>
  </table>
  <p class="fine">Values are right bank. The first row uses an assumed angular scale of 2° for the heading comparison. A looser setting uses 10°. Ranges include fits less than two score units above each minimum. These are sensitivity intervals. A lower score indicates less disagreement under the selected assumptions. Removing a constraint can itself lower the score.</p>
  <p><b>The 60° replay lies within the range for either main wing edge.</b> A line to the winglet tip favors a greater bank. The replay’s close agreement with the perpendicular to the overhead span follows from the way the attitude was selected.</p>
  <h3>What if 011° magnetic fixes the nose direction?</h3>
  <p>With the constraint keeping the nose near the path removed, holding the nose at {{bearing(trueHeading)}} true increased the fixed-attitude score from {{fmt(rows.unbounded.misfit,1)}} to {{fmt(rows.literalFree.misfit,1)}}. Allowing all three attitude angles to vary linearly gave scores of {{fmt(free.score,1)}} and {{fmt(fixed.score,1)}}. In the latter fit the nose would have moved through {{fmt(fixed.swing,1)}}° in 0.2 s.</p>
  <p><b>The difference remains unresolved.</b> The videos are compressed and the camera calibration is approximate. The model cannot establish the actual heading, the shape of the impression or how investigators interpreted it.</p>
  <LinkRow><TextAction data-page="site" icon="MapPin">Impact site</TextAction><TextAction data-study="video">Camera evidence</TextAction><Reference :href="links+'wing-mark.md'">Methods and assumptions</Reference><Reference href="./data/wing-mark.json">Fixed attitudes</Reference><Reference href="./data/wing-rates.json">Rotation tests</Reference></LinkRow>
 </div>
</template>

<style>
.mark-study{container-type:inline-size}
.flight-ui .mark-study .seg{display:flex;gap:2px;flex-wrap:wrap;justify-self:start;margin-inline:0}
.mark-pair{display:grid;grid-template-columns:1.7fr 1fr;gap:20px;margin:18px 0;align-items:center}
.mark-pair figure{margin:0}
.mark-pair svg{display:block;width:100%;max-width:560px;background:#0a131f;border-radius:10px;fill:currentColor;font-size:16px}
.mark-pair figcaption{font-size:12px;color:var(--soft);margin-top:6px}
.mark-card{padding:16px;background:var(--ui-bg-muted);border:1px solid var(--ui-border);border-radius:12px;font-variant-numeric:tabular-nums;font-size:13px}
.mark-card span{color:var(--soft)}
.mark-card strong,.mark-card b{display:block;color:var(--amber);font-size:26px;margin:3px 0 11px}
.mark-card b{font-size:18px}
.flight-ui .mark-card p{font-size:13px;margin:0}
.mark-options{display:grid;grid-template-columns:185px 1fr;align-items:center;gap:8px;font-size:13px;color:var(--soft);margin:16px 0}
.mark-fit{width:100%;font-size:13px;font-variant-numeric:tabular-nums;border-collapse:collapse;max-width:700px}
.flight-ui .mark-fit :is(th,td,caption){padding:8px 5px;text-align:right}
.flight-ui .mark-fit th:first-child,.flight-ui .mark-fit caption{text-align:left;white-space:normal}
.mark-fit tbody tr{border-top:1px solid var(--ui-border)}
.mark-fit tbody tr:first-child{color:var(--amber)}
@container(max-width:690px){
 .mark-pair{grid-template-columns:1fr;gap:10px}
 .mark-options{display:flex;flex-direction:column;align-items:stretch;gap:6px}
 .mark-pair svg{margin:auto;font-size:20px}
 .flight-ui .mark-study .seg button{font-size:12px;flex:1;justify-content:center;white-space:normal}
 .flight-ui .mark-card{padding:11px}
 .flight-ui .mark-fit{font-size:12px}
 .flight-ui .mark-fit :is(th,td,caption){padding-inline:2px}
}
@container(max-width:360px){
 .flight-ui .mark-fit thead th{white-space:normal}
 .flight-ui .mark-fit{font-size:11.5px}
}
</style>
