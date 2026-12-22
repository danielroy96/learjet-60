<script setup>
import {shortNames} from '../../drift.js'
import {startMs,endMs} from '../../separation.js'
import ActionButton from '../shared/ActionButton.vue'
import ReplayRange from '../shared/ReplayRange.vue'

defineProps({selected:Number,time:Number})
</script>

<template>
 <div class="cut-read">
  <b>Group {{selected}} · {{shortNames[selected-1]}}</b>
  <output id="cut-elapsed"/>
  <span id="cut-shift" title="Distance from the constant-velocity reference" aria-label="Distance from the constant-velocity reference"/>
 </div>
 <div class="cut-scrub">
  <div class="cut-marks">
   <span>−40 ms</span>
   <ActionButton data-cut-time="0">Release · 0</ActionButton>
   <span>+50</span><span>+100 ms</span>
  </div>
  <ReplayRange id="cut-time" label="Milliseconds from modelled separation" :min="startMs" :max="endMs" :value="time"/>
 </div>
 <div class="cut-buttons">
  <ActionButton class="square" icon="SkipBack" :size="17" data-action="cutBack"
   title="Step back 5 milliseconds" aria-label="Step back 5 milliseconds"/>
  <ActionButton v-once id="cut-play" data-action="cutPlay"/>
  <ActionButton class="square" icon="SkipForward" :size="17" data-action="cutNext"
   title="Step forward 5 milliseconds" aria-label="Step forward 5 milliseconds"/>
  <span>0.01×</span>
  <ActionButton class="cut-reset" data-cut-time="0" icon="LocateFixed" :size="15">At release</ActionButton>
  <ActionButton class="cut-return" :data-cut-jump="selected" icon="Route" :size="15">Timeline</ActionButton>
 </div>
</template>
