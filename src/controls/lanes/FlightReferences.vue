<script setup>
import {computed} from 'vue'
import {referenceMarkers} from '../../flightEvents.js'
import {fixMarkers} from '../../releaseFixes.js'
import ActionButton from '../shared/ActionButton.vue'
import UiIcon from '../shared/UiIcon.vue'

const {s,data,lo,hi}=defineProps({s:Object,data:Object,lo:Number,hi:Number})
const events=computed(()=>referenceMarkers(lo,hi,s.utc))
const fixes=computed(()=>fixMarkers(s,data,lo,hi))
</script>

<template>
 <!-- The empty spans hold the live event name, elapsed time and fix status.
      Their values change on the replay clock, independently of the buttons. -->
 <ActionButton class="pt-anchor" data-action="flightEvents">
  <span></span><UiIcon name="ArrowUpRight" :size="12"/>
 </ActionButton>
 <div class="pt-refs" :class="{single:events.length===1}">
  <ActionButton v-for="event in events" :key="event.t" :data-call-ref="event.t" :data-event="event.index"
   class="pt-ref" :class="[event.beside,{tight:event.compact},event.source==='ATC'?'pt-atc':'pt-fix']"
   :style="{left:event.at+'%'}" :aria-label="event.short+' · '+event.title" :title="event.title">
   <i></i><span>{{event.short}}</span>
  </ActionButton>
  <ActionButton v-if="!events.length" class="pt-other" data-action="flightEvents">Compare events</ActionButton>
 </div>
 <ActionButton class="pt-delta" data-action="flightEvents"><span></span></ActionButton>

 <template v-if="fixes">
  <ActionButton class="fix-name" data-action="fixComparison" title="Compare the fixes used to place each model release">
   ADS-B fixes <UiIcon name="ArrowUpRight" :size="12"/>
  </ActionButton>
  <div class="fix-ticks" role="group" aria-label="Aircraft fixes in this four-second window">
   <ActionButton v-for="fix in fixes" :key="fix.t" :data-fix-time="fix.t" class="fix-tick"
    :class="{direct:fix.direct}" :style="{left:fix.at+'%'}" :aria-label="fix.title" :title="fix.title"><i></i></ActionButton>
   <span aria-hidden="true"></span>
  </div>
  <ActionButton class="fix-state" data-action="fixComparison"><span></span></ActionButton>
 </template>
</template>
