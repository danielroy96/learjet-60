<script setup>
import {ref,watch} from 'vue'
import UiIcon from './UiIcon.vue'

// Keep the data-action or data-check attribute on the actual switch button.
// The replay parent handles this same click by delegation. A few settings
// update the 3D scene without rebuilding the panel, so mirror them locally.
defineOptions({inheritAttrs:false})
const props=defineProps({label:String,checked:Boolean,id:String,icon:String})
const value=ref(props.checked)
watch(()=>props.checked,checked=>{value.value=checked})
</script>

<template>
 <USwitch v-bind="$attrs" :id="id" v-model="value" size="sm" :aria-pressed="value"
  class="check-row switch-row" :ui="{wrapper:'flex-1',label:'cursor-pointer'}"
  @keydown.enter.capture.stop.prevent="$event.currentTarget.click()">
  <template #label>
   <UiIcon v-if="icon" :name="icon" :size="16"/>{{label}}
  </template>
 </USwitch>
</template>

<style>
.flight-ui .switch-row{display:flex;align-items:center;flex-direction:row-reverse}
.flight-ui .switch-row [data-slot=label]{display:flex;align-items:center;gap:8px;font:inherit;color:inherit;cursor:pointer}
.flight-ui .switch-row [role=switch]{display:inline-flex;align-items:center;justify-content:flex-start;gap:0}
</style>
