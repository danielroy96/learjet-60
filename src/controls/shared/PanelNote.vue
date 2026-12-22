<script setup>
import {glyph} from './glyph.js'
defineProps({icon:{type:String,default:'Info'},color:{type:String,default:'primary'}})
</script>

<template>
 <UAlert role="note" :color="color" variant="subtle" class="panel-note" :icon="glyph(icon)"
  :ui="{root:'gap-2 p-3',icon:'size-4 mt-px',description:'text-xs leading-relaxed opacity-100'}">
  <template #description><slot/></template>
 </UAlert>
</template>

<style>
.flight-ui .panel-note{margin-block:14px}
</style>
