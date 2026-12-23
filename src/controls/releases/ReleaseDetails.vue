<script setup>
import {surfaces} from '../../separation.js'
import ActionButton from '../shared/ActionButton.vue'
import {glyph} from '../shared/glyph.js'
import UiIcon from '../shared/UiIcon.vue'

defineProps({item:Object,pinned:Boolean,layout:Object})
defineEmits(['dismiss'])
</script>

<template>
 <!-- releaseOverlay may move the card away from the aircraft marker and
      map labels. The data-aim attribute retains the original alignment. -->
 <div class="release-tip" :hidden="!item" :data-id="item?.id" :data-selected="pinned" :data-aim="item?.aim"
  :style="item?{left:item.aim+'px',bottom:layout.bottom+'px'}:null">
  <template v-if="item">
   <b>{{item.id}} · {{item.name}}</b>
   <span>Model · {{item.when}} · {{item.height}}</span>
   <span>≈ {{item.place}}</span>
   <span v-if="item.together">Same time as {{item.together}}</span>
   <span class="window-note" title="The cyan route segment and chart shading mark the tested time range for a landing within 500 m of the recovery.">{{item.range}}</span>
   <template v-if="pinned">
    <ActionButton class="release-hide" aria-label="Dismiss separation details" icon="X" :size="13" @click="$emit('dismiss')"/>
    <div class="release-watch">
     <UTooltip text="Follow this fragment at quarter speed"><UButton type="button" size="xs" color="primary" variant="subtle" :data-watch="item.id" :icon="glyph('Play')">Watch separation</UButton></UTooltip>
     <UTooltip text="Keep the camera on the jet as pieces fall away"><UButton type="button" size="xs" color="neutral" variant="soft" :data-watch-jet="item.id">Stay with jet</UButton></UTooltip>
    </div>
    <div class="release-options">
     <ActionButton :data-spread="item.id">Timing ranges <UiIcon name="ArrowRight" :size="12"/></ActionButton>
     <ActionButton v-if="!layout.weather" :data-release-weather="item.id" title="Inspect NOAA radar near this modelled release">Radar</ActionButton>
     <ActionButton v-if="!layout.map" :data-map-trial="item.id" icon="Map" :size="12">Landing map</ActionButton>
    </div>
    <ActionButton v-if="surfaces.includes(item.id)" class="text-link inspect-cut" :data-cut-part="item.id" icon="Focus" :size="14">
     Slow motion · 0.01× <UiIcon name="ArrowRight" :size="13"/>
    </ActionButton>
   </template>
  </template>
 </div>
</template>
