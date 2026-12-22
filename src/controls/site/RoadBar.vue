<script setup>
import {END} from '../../data.js'
import {roadSpeeds} from '../../observer.js'
import ActionButton from '../shared/ActionButton.vue'
import Segment from '../shared/Segment.vue'
import UiIcon from '../shared/UiIcon.vue'
import ReplayRange from '../shared/ReplayRange.vue'

defineProps({time:Number,speed:Number,south:Boolean,zone:String,ticks:Array})
</script>

<template>
 <div class="road-title">
  <b>Final 8 seconds</b><span id="road-phase"/>
  <ActionButton data-action="roadZone" title="Switch between local and UTC">
   <time id="road-clock"/> {{zone}} <UiIcon name="ChevronDown" :size="12"/>
  </ActionButton>
 </div>
 <div class="road-scrub">
  <div class="road-ticks" aria-hidden="true"><i v-for="x in ticks" :key="x" :style="{left:x+'%'}"/></div>
  <ReplayRange id="road-time" label="Final eight seconds of archived flight" :min="0" :max="800" :value="time"/>
  <div class="road-ruler">
   <ActionButton v-for="i in [8,6,4,2,0]" :key="i" :data-road-time="END-i">{{i?'−'+i+' s':'Last fix'}}</ActionButton>
  </div>
 </div>
 <div class="road-player">
  <ActionButton class="square" data-action="roadBack" icon="SkipBack" :size="17" title="Previous fix" aria-label="Previous fix"/>
  <ActionButton v-once id="road-play" data-action="roadPlay"/>
  <ActionButton class="square" data-action="roadNext" icon="SkipForward" :size="17" title="Next fix" aria-label="Next fix"/>
  <label class="speed-control">
   <select id="road-speed" :value="speed" aria-label="Road replay speed">
    <option v-for="v in roadSpeeds" :key="v" :value="v">{{v}}×</option>
   </select>
   <UiIcon name="ChevronDown" :size="12"/>
  </label>
  <div class="road-switch">
   <Segment field="road-south" :items="[[0,'North'],[1,'South']]" :value="Number(south)" aria-label="Observer position"/>
  </div>
  <ActionButton class="cut-return" data-action="roadFlight" icon="Route" :size="15"
   aria-label="Open this time in Flight replay" title="Open this time in Flight replay">
   <span>Flight replay</span>
  </ActionButton>
 </div>
</template>
