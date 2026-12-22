<script setup>
import {glyph} from './glyph.js'
// Compact actions drawn over the map. The backdrop keeps them legible.
defineOptions({inheritAttrs:false})
defineProps({icon:String,hint:String})
</script>

<template>
 <UTooltip :text="hint" :disabled="!hint">
  <UButton v-bind="$attrs" type="button" size="xs" color="neutral" variant="outline" class="model-badge" :icon="glyph(icon)"><slot/></UButton>
 </UTooltip>
</template>
