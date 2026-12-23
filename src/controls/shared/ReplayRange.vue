<script setup>
// The replay clock owns the slider between layout changes. UInput keeps
// native range semantics, including valueAsNumber and touch interaction.
defineProps({id:String,label:String,valueText:String,min:Number,max:Number,value:Number,step:{type:Number,default:1}})
const emit=defineEmits(['update:value'])
</script>

<template>
 <UInput :id="id" type="range" variant="none" class="replay-range" :aria-label="label" :aria-valuetext="valueText"
  :min="min" :max="max" :step="step" :model-value="value"
  @input="emit('update:value',$event.target.valueAsNumber)"/>
</template>

<style>
.flight-ui .replay-range{display:block;width:100%}
.flight-ui .replay-range input{padding:0;border:0;box-shadow:none}
/* Preserve the platform's progress fill and thumb for numerical controls.
   The roadside and separation clocks have their own time scales. */
.flight-ui :is(.slider,.sun-slider) .replay-range input,
.report .flight-ui .replay-range input{appearance:auto;accent-color:var(--amber);height:18px;cursor:pointer}
.flight-ui .replay-range input:focus-visible{outline:2px solid var(--amber);outline-offset:1px}
</style>
