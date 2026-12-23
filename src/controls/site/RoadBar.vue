<script setup>
import {END} from '../../data.js'
import {IMPACT} from '../../impact.js'
import {roadSpeeds,roadTicks} from '../../observer.js'
import ActionButton from '../shared/ActionButton.vue'
import Segment from '../shared/Segment.vue'
import {glyph} from '../shared/glyph.js'
import IconButton from '../shared/IconButton.vue'
import ReplaySelect from '../shared/ReplaySelect.vue'
import UiIcon from '../shared/UiIcon.vue'
import ReplayRange from '../shared/ReplayRange.vue'

defineProps({time:Number,speed:Number,south:Boolean,dash:Boolean,zone:String,ticks:Array})
</script>

<template>
 <div class="road-title">
  <b>Final descent</b><span id="road-phase"/>
  <ActionButton data-action="roadZone" title="Switch between local and UTC">
   <time id="road-clock"/> {{zone}} <UiIcon name="ChevronDown" :size="12"/>
  </ActionButton>
 </div>
 <div class="road-scrub">
  <div class="road-ticks" :style="{'--last-fix':ticks.at(-1)+'%'}" aria-hidden="true"><i v-for="x in ticks" :key="x" :style="{left:x+'%'}"/></div>
  <ReplayRange id="road-time" label="Final eight seconds of archived flight and modelled impact" :min="0" :max="roadTicks" :value="time"/>
  <div class="road-ruler">
   <ActionButton v-for="i in [8,6,4,2,0]" :key="i" :style="i&&i<8?{left:(8-i)*10000/roadTicks+'%'}:null" :data-road-time="i?END-i:IMPACT">{{i?'−'+i+' s':'Impact'}}</ActionButton>
  </div>
 </div>
 <div class="road-player">
  <IconButton data-action="roadBack" icon="SkipBack" side="top" label="Previous fix" :kbds="['shift','arrowleft']"/>
  <ActionButton v-once id="road-play" data-action="roadPlay"/>
  <IconButton data-action="roadNext" icon="SkipForward" side="top" label="Next fix or modelled impact" :kbds="['shift','arrowright']"/>
  <ReplaySelect id="road-speed" class="speed-control" size="xs" accessible-name="Road replay speed" :items="roadSpeeds.map(v=>[v,v+'×'])" :value="speed"/>
  <div class="road-switch">
   <Segment field="road-south" :items="[[0,'North'],[1,'South'],[2,'Dashcam']]" :value="dash?2:Number(south)" aria-label="Observer position"/>
  </div>
  <UTooltip text="Open this time in Flight replay" :content="{side:'top'}">
   <UButton type="button" size="sm" color="neutral" variant="outline" class="cut-return" data-action="roadFlight" :icon="glyph('Route')"
    aria-label="Open this time in Flight replay"><span>Flight replay</span></UButton>
  </UTooltip>
 </div>
</template>
