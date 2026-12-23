<script setup>
import {glyph} from './shared/glyph.js'
defineProps({link:String,missing:Boolean})
const reload=()=>window.location.reload()
</script>

<template>
 <UInput v-if="link" class="w-full" readonly :model-value="link" aria-label="Link to this view" @focus="$event.target.select()"/>
 <template v-else>
  <p v-if="missing">Some files for the 3D view did not load. This can happen for a moment after an update, or on a weak connection. The map, observations and timeline use the same data as the 3D replay.</p>
  <p v-else>The browser did not provide a WebGL 2 graphics context. The map, observations and timeline use the same data as the 3D replay.</p>
  <p>Drag to pan and use the zoom controls, pinch or scroll. The arrow marks position and ground track. Its size is symbolic. On the Landing map, select the predicted landing to jump to that moment. Select Recovery to open the approximate NTSB location.</p>
  <UButton v-if="missing" type="button" size="sm" :icon="glyph('RotateCcw')" @click="reload">Reload</UButton>
  <p v-else>To try 3D again, check hardware acceleration and reload in a WebGL 2 browser.</p>
 </template>
</template>
