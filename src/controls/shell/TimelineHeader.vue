<script setup>
import {computed} from 'vue'
import {isMRMS} from '../../mrms.js'
import ActionButton from '../shared/ActionButton.vue'
import Segment from '../shared/Segment.vue'
import UiIcon from '../shared/UiIcon.vue'
import {chartChoices} from './options.js'

const {s}=defineProps({s:Object})
const weather=computed(()=>s.page==='weather')
const fragments=computed(()=>s.page==='fragments')
const detailed=computed(()=>Boolean(s.partSpan))
const options=computed(()=>chartChoices(s))
const selected=computed(()=>{
 if(detailed.value)return ''
 return fragments.value?(s.longFall?'long':'short'):s.range
})
</script>

<template>
 <div v-if="detailed" class="pt-title">
  <b>Modelled separations</b>
  <ActionButton data-study="groups" title="Cyan bars mark tested times with a landing within 500 m">
   <i></i>Fits within 500 m <UiIcon name="ArrowRight" :size="12"/>
  </ActionButton>
  <span id="drift-phase" hidden></span>
 </div>
 <div v-else-if="fragments" class="keys fragment-keys">
  <span class="swatch path">Aircraft</span><span class="swatch speed">Group {{s.piece}}</span>
  <span id="drift-phase"></span>
 </div>
 <div v-else class="keys">
  <b v-if="weather">{{isMRMS(s)?'MRMS':'Radar'}} section · dBZ</b>
  <ActionButton class="swatch path" :class="{off:!s.altLine&&!weather}" :aria-pressed="s.altLine||weather"
   data-check="altLine">GNSS <span>altitude</span> (ft)</ActionButton>
  <ActionButton v-if="!weather" class="swatch speed" :class="{off:!s.speedLine}" :aria-pressed="s.speedLine"
   data-check="speedLine">Groundspeed (kt)</ActionButton>
  <ActionButton class="swatch pressure" :class="{off:!s.pressure}" :aria-pressed="s.pressure"
   data-check="pressure">Baro <span>(ft)</span></ActionButton>
 </div>
 <Segment :items="options" :field="fragments?'span':'range'" :value="selected" aria-label="Replay interval">
  <ActionButton data-action="partTimes" class="pt-switch" :class="{active:detailed}" :aria-pressed="detailed"
   icon="SquareStack" :size="12" title="Show each modelled separation on its own timeline row">Part times</ActionButton>
 </Segment>
</template>
