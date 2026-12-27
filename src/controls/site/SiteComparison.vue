<script setup>
import {computed,ref} from 'vue'
import {clock,END,fmt} from '../../data.js'
import {contactOrientation,siteGeometry,trueHeading,wmm} from '../../siteGeometry.js'
import {IMPACT} from '../../impact.js'
import {useRoll} from '../../performance.js'
import DebrisEvidence from './DebrisEvidence.vue'
import ImpactEvidence from './ImpactEvidence.vue'
import Segment from '../shared/Segment.vue'
import Reference from '../shared/Reference.vue'
import TextAction from '../shared/TextAction.vue'

const {state,data,initial}=defineProps({state:Object,data:Object,initial:String})
const interval=ref(2.5)
const tab=ref(initial||(state.t>END?'site':'angles'))
const at=computed(()=>clock(END,state.utc,true)+' '+(state.utc?'UTC':'EST'))
const reading=computed(()=>siteGeometry(data.rows,interval.value))
const mode=ref(!useRoll(state)?'level':state.wingFit?'site':'motion')
const roll=computed(()=>mode.value!=='level')
const pose=computed(()=>contactOrientation(data,roll.value,IMPACT,mode.value==='site'))
// The estimate from motion alone, before the replay uses the ground and video evidence.
const motionOnly=contactOrientation(data,true,END)
const rotate=degrees=>'rotate('+degrees+' 103 90)'
const bearing=degrees=>fmt(degrees,1).padStart(5,'0')+'°'
// Use an equal scale in both directions, with a constant 142-unit drop.
const left=68
const right=computed(()=>left+142*reading.value.distance/reading.value.drop)
</script>

<template>
 <Segment field="site-review" size="sm" aria-label="Impact evidence" :items="[['site','Impact'],['debris','Debris'],['video','Video'],['angles','Angles']]" :value="tab" @select="tab=$event"/>
 <DebrisEvidence v-if="tab==='debris'" :study="data['debris-field']"/>
 <ImpactEvidence v-else-if="tab!=='angles'" :mode="tab" :data="data"/>
 <article v-else class="site-check">
  <h3>What does the wing impression tell us?</h3>
  <p>The <Reference href="https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4">NTSB</Reference> described a right wing and winglet impression consistent with a heading of 011° magnetic. With 7.5° west declination, that is about {{bearing(trueHeading)}} true. The last recorded ground track was {{bearing(reading.track)}} true. The {{fmt(reading.delta,1)}}° difference alone cannot establish a turn.</p>
  <div class="section-title">
   <h3>Plan view at modelled contact</h3>
   <Segment field="wing-pose" size="xs" aria-label="Compare attitudes at contact" :items="[['site','Site fit'],['motion','Motion only'],['level','No roll']]" :value="mode" @select="mode=$event"/>
  </div>
  <div class="site-bearings" aria-live="polite">
   <svg viewBox="0 0 205 178" role="img" aria-label="Bearings from true north. The white line joins the wingtips in plan view. The dot identifies the right wing.">
    <circle cx="103" cy="90" r="68" fill="#0e1720" stroke="#36495d"/>
    <path v-for="i in 36" :key="i" :d="'M103 23v'+(i%9?4:8)" stroke="#70879d" :transform="'rotate('+(10*i)+' 103 90)'"/>
    <path d="M35 90H171 M103 22V158" stroke="#536478" stroke-dasharray="3,4"/>
    <text x="103" y="15">N</text><text x="183" y="95">E</text><text x="103" y="175">S</text><text x="23" y="95">W</text>
    <g :transform="rotate(pose.span)">
     <path d="M103 36V144" stroke="#d2dbeb" stroke-width="2"/><circle cx="103" cy="36" r="3.6" fill="#fff"/>
    </g>
    <g v-for="[degrees,color] in [[pose.track,'#70dfe7'],[trueHeading,'#ffba60']]" :key="color" :transform="rotate(degrees)">
     <path d="M103 90V42" :stroke="color" stroke-width="3"/><path d="M103 30l-5 14 5-2 5 2Z" :fill="color"/>
    </g>
    <path d="M103 90V38" :transform="rotate(pose.normal)" stroke="#bd9cff" stroke-width="2.5" stroke-dasharray="4 3"/>
    <circle cx="103" cy="90" r="4" fill="#fff"/>
   </svg>
   <section>
    <div class="swatch path">NTSB inferred heading</div><strong>≈ {{bearing(trueHeading)}}</strong>
    <div class="swatch speed">Model nose</div><strong>{{bearing(pose.track)}}</strong>
    <div class="swatch span-axis">Span toward right tip</div><strong>{{bearing(pose.span)}}</strong>
    <div class="swatch pressure">Perpendicular to span</div><strong>{{bearing(pose.normal)}}</strong>
   </section>
  </div>
  <p aria-live="polite">At {{fmt(-pose.slope,1)}}° nose down and {{pose.estimated?fmt(pose.bank,1)+'° right bank':'zero bank'}}, the line perpendicular to the projected span differs from the NTSB heading by <b>{{fmt(pose.offset,1)}}°</b>. {{pose.estimated?'The right wing is lower. In a steep dive this perpendicular can differ considerably from the nose direction.':'With the wings level this perpendicular coincides with the nose direction.'}}</p>
  <p v-if="pose.constrained"><b>The fit uses this heading, so the agreement is no test of it.</b> It also uses both dashcams and the last track, and allows banks of about 48° to 80°. Motion alone gave {{fmt(motionOnly.bank,1)}}° right bank at the last fix, with the perpendicular at {{bearing(motionOnly.normal)}}, or {{fmt(motionOnly.offset,1)}}° from the NTSB heading. The default replay turns the nose by about 5° over the final 0.4 s to reach the fitted attitude.</p>
  <p v-else-if="roll"><b>Motion only</b> holds the last estimated attitude for 0.4 s. The estimate uses velocity, acceleration and wind. It assumes negligible sideslip, angle of attack and aerodynamic side force. The site heading plays no part in this estimate.</p>
  <p v-else><b>No roll</b> holds the last ground track and path angle for 0.4 s. This is a reference for comparison.</p>
  <p>Bearings are relative to true north. The white line joins corresponding wingtips. The dotted line is a geometric comparison only. The preliminary report gives neither a surveyed outline nor the method used to infer heading. The wings are still above the road at modelled nose contact.</p>
  <TextAction data-study="imprint">Compare possible interpretations of the impression</TextAction>
  <TextAction :data-contact-roll="Number(roll)" :data-wing-fit="Number(mode==='site')">Inspect this attitude in the replay</TextAction>
  <p>The last position was {{fmt(reading.fixDistance)}} m southeast of the NTSB coordinate. It was still above the road. The reported navigation integrity category had dropped to zero.</p>
  <div class="section-title">
   <h3>Interval ending at {{at}}</h3>
   <Segment field="slope-time" size="xs" aria-label="Time interval for descent angle" :items="[2,2.5,3,5].map(t=>[t,t+' s'])" :value="interval" @select="interval=$event"/>
  </div>
  <div id="ground-slope" aria-live="polite">
   <svg viewBox="0 0 330 195" role="img"
    :aria-label="'Height lost '+fmt(reading.drop)+' m over '+fmt(reading.distance)+' m horizontally, '+fmt(reading.angle,1)+' degrees below horizontal.'">
    <path :d="'M'+left+' 27H'+right+'V169H'+left+'Z'" fill="#1d3040" stroke="#596c81" stroke-dasharray="3 4"/>
    <path :d="'M'+left+' 27L'+right+' 169'" stroke="#ffbd61" stroke-width="2.6"/>
    <circle :cx="left" cy="27" r="3" fill="#ffc66e"/><circle :cx="right" cy="169" r="4" fill="#fff"/>
    <text :x="(left+right)/2" y="16">{{fmt(reading.distance)}} m</text><text x="33" y="103">{{fmt(reading.drop)}} m</text>
    <text x="228" y="93" class="angle">{{fmt(reading.angle,1)}}°</text>
    <text x="228" y="111">below horizontal</text><text :x="right" y="188">Last fix</text>
   </svg>
  </div>
  <p>These are straight-line slopes between two positions on a curving descent. They cannot determine body pitch or bank. The final approach to the ground is unrecorded here.</p>
  <p><Reference :href="wmm">Site declination</Reference> · <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/visual-evidence.md">Ground and video evidence</Reference></p>
 </article>
</template>
