<script setup>
import {computed,ref} from 'vue'
import {shortNames} from '../../drift.js'
import TextAction from '../shared/TextAction.vue'
import ActionButton from '../shared/ActionButton.vue'
import ReplaySelect from '../shared/ReplaySelect.vue'
import Segment from '../shared/Segment.vue'
import {rangeChart,tolerances} from './ranges.js'

const {state,data,initial}=defineProps({state:Object,data:Object,initial:Number})
const selection=ref(initial??state.piece)
const threshold=ref('windows')
const chart=computed(()=>rangeChart(data,selection.value,threshold.value,state.utc))
</script>

<template>
 <article class="release-ranges">
  <p>Each bar shows the tested release times for which a simulated landing was within the selected distance of the recovery marker.
   The diamond marks the release time with the smallest horizontal error. A hollow diamond indicates that even this error exceeded the selected distance. Select a row to replay the case.</p>
  <TextAction data-study="groups" icon="">Compare all eight groups</TextAction>
  <ReplaySelect id="range-piece" label="Recovery group" size="md" :items="shortNames.map((title,i)=>[i+1,(i+1)+' · '+title])"
   :value="selection" :on-pick="value=>selection=Number(value)"/>
  <div class="section-title">
   <b>Landing within</b>
   <Segment :items="tolerances" field="tolerance" :value="threshold" @select="threshold=$event" aria-label="Distance from the recovery marker"/>
  </div>
  <div id="range-result">
   <p role="status">{{chart.note}}</p>
   <div class="range-run range-axis">
    <span>{{chart.hour}}</span>
    <div><small v-for="tick in chart.ticks" :key="tick.label" :style="{left:tick.left}">{{tick.label}}</small></div>
    <span>Closest</span>
   </div>
   <ActionButton v-for="row in chart.runs" :key="row.key" :data-range-run="row.key" class="range-run"
    :class="{fixed:row.key==='fixed5',chosen:row.key===state.run}" :aria-current="row.key===state.run?'true':null"
    :aria-label="row.label+' · '+row.detail" :title="row.detail">
    <span>{{row.name}}</span>
    <div>
     <i v-for="bar in row.bars" :key="bar.left" :style="bar"></i>
     <em :class="{fit:row.bars.length>0}" :style="{left:row.left}"></em>
    </div>
    <time>{{row.closest}}</time>
   </ActionButton>
  </div>
  <p class="fine">
   The standard cases used {{data.drift.sweep.betas}} values of the ballistic coefficient (β) at each release time under different winds or side forces.
   The count excludes the 17 UTC forecast, the three fixed β cases, and the elevator comparisons with assumed release times.
   The bars indicate sensitivity to the model assumptions. They do not represent probabilities.
  </p>
 </article>
</template>
