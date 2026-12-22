<script setup>
import UiIcon from './UiIcon.vue'
defineProps({href:String})
</script>

<template>
 <ULink :to="href" target="_blank" rel="noopener noreferrer" class="site-reference">
  <slot/><UiIcon name="ArrowUpRight" :size="14"/>
 </ULink>
</template>

<style>
.flight-ui .site-reference{color:var(--amber)}
.flight-ui .site-reference:hover{color:white}
.flight-ui .attribution .site-reference{color:var(--soft)}
</style>
