<script setup>
import IconButton from '../shared/IconButton.vue'
import {glyph} from '../shared/glyph.js'
defineProps({model:Boolean,road:Boolean,expandOnly:Boolean,expanded:Boolean})
</script>

<template>
 <template v-if="!expandOnly">
  <span v-if="road" class="north" hidden></span>
  <template v-else>
   <UTooltip text="Face north" :content="{side:'left'}">
    <UButton type="button" class="compass" color="neutral" variant="outline" data-action="north" :hidden="model" aria-label="Face north">
     <span class="north" aria-hidden="true"><b>N</b><i></i></span>
    </UButton>
   </UTooltip>
   <IconButton v-if="!model" icon="Layers" label="Map layers" side="left" variant="outline" data-action="layers"
    aria-controls="layer-menu" aria-expanded="false"/>
  </template>
  <UFieldGroup class="zoom" orientation="vertical" role="group" aria-label="Zoom">
   <IconButton icon="Plus" label="Zoom in" side="left" variant="outline" data-action="in"/>
   <IconButton icon="Minus" label="Zoom out" side="left" variant="outline" data-action="out"/>
  </UFieldGroup>
  <IconButton icon="RotateCcw" label="Reset view" side="left" variant="outline" data-action="reset"/>
 </template>
 <UTooltip :text="expanded?'Show the side panel':'Hide the side panel'" :content="{side:'left'}">
  <UButton type="button" square color="neutral" variant="outline" data-action="expand" :icon="glyph(expanded?'Minimize':'Maximize')"
   :aria-pressed="expanded" aria-label="Toggle wide view"/>
 </UTooltip>
</template>
