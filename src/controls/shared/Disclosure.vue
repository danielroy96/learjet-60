<script setup>
import {ref} from 'vue'
import {glyph} from './glyph.js'
defineProps({label:{type:String,required:true}})
const open=ref(false)
</script>

<template>
 <UCollapsible v-model:open="open" class="disclosure">
  <UButton type="button" color="neutral" variant="ghost" size="sm" block :trailing-icon="glyph('ChevronDown')"
   :ui="{base:'px-2.5',trailingIcon:'ms-auto size-4 text-muted transition-transform duration-200 '+(open?'rotate-180':'')}">{{label}}</UButton>
  <template #content><div class="disclosure-body"><slot/></div></template>
 </UCollapsible>
</template>

<style>
.flight-ui .disclosure{margin:12px 0;border:1px solid var(--ui-border);border-radius:8px;overflow:hidden}
.flight-ui .disclosure-body{padding:2px 12px 12px}
</style>
