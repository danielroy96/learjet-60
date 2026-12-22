<script setup>
import {computed} from 'vue'
import {clock,END,FREEZE} from '../../data.js'
import {highPoint,earlyEnd,calculationStart,calculationSpans} from '../../studyMetrics.js'
import ActionButton from '../shared/ActionButton.vue'
import ReplayRange from '../shared/ReplayRange.vue'

const props=defineProps({time:Number,span:Number,later:Number,utc:Boolean})
const emit=defineEmits(['evaluate'])
const stamp=computed(()=>clock(props.time,props.utc,true)+(props.utc?' UTC':' EST'))
const presets=computed(()=>[
 [highPoint,'Geometric high'],[earlyEnd,'Initial descent'],[64119,'Overspeed call'],
 [props.later,'Later fit'],[FREEZE,'Held pressure'],[END,'Last position']
])
</script>

<template>
 <label class="slider" for="worksheet-time">Evaluation time
  <output id="worksheet-label" for="worksheet-time">{{stamp}}</output>
  <ReplayRange id="worksheet-time" label="Evaluation time" :aria-valuetext="stamp"
   :min="calculationStart" :max="END" :step="0.01" :value="time" @update:value="emit('evaluate',$event,span)"/>
 </label>
 <UFieldGroup class="app-group" role="group" aria-label="Evaluation time presets">
  <ActionButton v-for="[at,label] in presets" :key="at" :data-calc-at="at" :aria-pressed="at===time"
   @click="emit('evaluate',at,span)">{{label}}</ActionButton>
 </UFieldGroup>
 <UFieldGroup class="app-group" role="group" aria-label="Vertical speed interval">
  <span>Difference interval</span>
  <ActionButton v-for="dt in calculationSpans" :key="dt" :data-calc-span="dt" :aria-pressed="dt===span"
   @click="emit('evaluate',time,dt)">{{dt}} s</ActionButton>
 </UFieldGroup>
</template>
