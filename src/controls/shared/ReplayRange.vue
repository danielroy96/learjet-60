<script setup>
// The replay clock owns the slider between layout changes. UInput keeps
// native range semantics, including valueAsNumber and touch interaction.
defineProps({id:String,label:String,min:Number,max:Number,value:Number})
</script>

<template>
 <UInput :id="id" type="range" variant="none" class="replay-range" :aria-label="label"
  :min="min" :max="max" step="1" :model-value="value"/>
</template>

<style>
.flight-ui .replay-range{display:block;width:100%}
.flight-ui .replay-range input{padding:0;border:0;box-shadow:none}
.flight-ui .replay-range input:focus-visible{outline:2px solid var(--amber);outline-offset:1px}
</style>
