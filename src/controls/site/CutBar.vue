<script setup>
import {shortNames} from '../../drift.js'
import {startMs,endMs} from '../../separation.js'
import {glyph} from '../shared/glyph.js'
import IconButton from '../shared/IconButton.vue'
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
  <IconButton icon="SkipBack" side="top" data-action="cutBack" label="Step back 5 milliseconds" :kbds="['arrowleft']"/>
  <ActionButton v-once id="cut-play" data-action="cutPlay"/>
  <IconButton icon="SkipForward" side="top" data-action="cutNext" label="Step forward 5 milliseconds" :kbds="['arrowright']"/>
  <span>0.01×</span>
  <UButton type="button" size="sm" color="neutral" variant="outline" class="cut-reset" data-cut-time="0" :icon="glyph('LocateFixed')">At release</UButton>
  <UButton type="button" size="sm" color="neutral" variant="outline" class="cut-return" :data-cut-jump="selected" :icon="glyph('Route')">Timeline</UButton>
 </div>
</template>
