<script setup>
import {computed,ref} from 'vue'
import {clock,END,fmt} from '../../data.js'
import {siteGeometry,trueHeading,wmm} from '../../siteGeometry.js'
import ImpactEvidence from './ImpactEvidence.vue'
import Segment from '../shared/Segment.vue'
import Reference from '../shared/Reference.vue'

const {state,data,initial}=defineProps({state:Object,data:Object,initial:String})
const interval=ref(2.5)
const tab=ref(initial||(state.t>END?'site':'angles'))
const at=computed(()=>clock(END,state.utc,true)+' '+(state.utc?'UTC':'EST'))
const reading=computed(()=>siteGeometry(data.rows,interval.value))
// Use an equal scale in both directions, with a constant 142-unit drop.
const left=68
const right=computed(()=>left+142*reading.value.distance/reading.value.drop)
</script>

<template>
 <Segment field="site-review" size="sm" aria-label="Impact evidence" :items="[['site','Impact'],['video','Video'],['angles','Angles']]" :value="tab" @select="tab=$event"/>
 <ImpactEvidence v-if="tab!=='angles'" :mode="tab" :data="data"/>
 <article v-else class="site-check">
  <p>The last position was {{fmt(reading.fixDistance)}} m southeast of the NTSB coordinate. It was still above the road. The reported navigation integrity category had dropped to zero.</p>
  <div class="site-bearings">
   <svg viewBox="0 0 205 178" role="img" :aria-label="'Relative to true north, the last ground track was '+fmt(reading.track,1)+' degrees and the impact heading was approximately '+fmt(trueHeading)+' degrees.'">
    <circle cx="103" cy="90" r="68" fill="#0e1720" stroke="#36495d"/>
    <path v-for="i in 36" :key="i" :d="'M103 23v'+(i%9?4:8)" stroke="#70879d" :transform="'rotate('+(10*i)+' 103 90)'"/>
    <path d="M35 90H171 M103 22V158" stroke="#536478" stroke-dasharray="3,4"/>
    <text x="103" y="15">N</text><text x="183" y="95">E</text><text x="103" y="175">S</text><text x="23" y="95">W</text>
    <g v-for="[degrees,color] in [[reading.track,'#70dfe7'],[trueHeading,'#ffba60']]" :key="color" :transform="'rotate('+degrees+' 103 90)'">
     <path d="M103 90V42" :stroke="color" stroke-width="3"/><path d="M103 28l-7 18 7-3 7 3Z" :fill="color"/>
    </g>
    <circle cx="103" cy="90" r="4" fill="#fff"/>
   </svg>
   <section>
    <h3>Relative to true north</h3>
    <div class="swatch speed">Final ground track</div><strong>{{fmt(reading.track,1)}}°</strong>
    <div class="swatch path">Impact heading</div><strong>≈ {{fmt(trueHeading)}}°</strong>
   </section>
  </div>
  <p>The NTSB describes a right wing and winglet impression consistent with 011° magnetic. Local declination was about 7.5° west. The difference of about {{fmt(reading.delta)}}° compares an earlier direction of travel with an inferred heading at impact. It cannot establish a turn through that angle.</p>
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
