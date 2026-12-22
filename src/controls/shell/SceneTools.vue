<script setup>
import ActionButton from '../shared/ActionButton.vue'
defineProps({model:Boolean,road:Boolean,expandOnly:Boolean,expanded:Boolean})
</script>

<template>
 <template v-if="!expandOnly">
  <span v-if="road" class="north" hidden></span>
  <template v-else>
   <ActionButton class="square compass" data-action="north" :hidden="model" title="Face north" aria-label="Face north">
    <span class="north" aria-hidden="true"><b>N</b><i></i></span>
   </ActionButton>
   <ActionButton v-if="!model" class="square" data-action="layers" icon="Layers" :size="17" aria-controls="layer-menu" aria-expanded="false"
    title="Map layers" aria-label="Map layers"/>
  </template>
  <UFieldGroup class="zoom app-group" orientation="vertical" role="group" aria-label="Zoom">
   <ActionButton class="square" data-action="in" icon="Plus" :size="17" title="Zoom in" aria-label="Zoom in"/>
   <ActionButton class="square" data-action="out" icon="Minus" :size="17" title="Zoom out" aria-label="Zoom out"/>
  </UFieldGroup>
  <ActionButton class="square" data-action="reset" icon="RotateCcw" :size="17" title="Reset view" aria-label="Reset view"/>
 </template>
 <ActionButton class="square" data-action="expand" :icon="expanded?'Minimize':'Maximize'" :size="17"
  :aria-pressed="expanded" title="Toggle wide view" aria-label="Toggle wide view"/>
</template>
