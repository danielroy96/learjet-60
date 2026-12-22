<script setup>
import UiIcon from './UiIcon.vue'
</script>

<template>
 <UAlert role="note" color="neutral" variant="soft" class="warn" :ui="{description:'text-xs leading-relaxed'}">
  <template #leading><UiIcon name="Info" :size="13"/></template>
  <template #description><slot/></template>
 </UAlert>
</template>
