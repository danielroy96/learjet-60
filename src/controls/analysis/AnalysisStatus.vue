<script setup>
import ActionButton from '../shared/ActionButton.vue'
defineProps({failed:Boolean,section:String})
const reload=()=>window.location.reload()
</script>

<template>
 <div class="analysis-status" :data-pending-section="section" :role="failed?'alert':'status'">
  <template v-if="failed">
   <h2>Analysis could not load</h2>
   <p>Reload to try again, or download the study and calculation record.</p>
   <ActionButton class="text-link" icon="RotateCcw" @click="reload">Reload</ActionButton>
   <a class="text-link" href="./N722BD-study.pdf" download="N722BD-study.pdf">Study PDF · 7 pages</a>
  </template>
  <p v-else>Loading analysis and calculations…</p>
 </div>
</template>

<style>
.analysis-status{max-width:640px;margin:clamp(36px,12vh,150px) auto;padding:24px;line-height:1.6;color:var(--soft)}
.analysis-status .text-link{margin-right:22px}
</style>
