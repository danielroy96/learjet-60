<script setup>
import {glyph} from '../shared/glyph.js'
import {studyPages} from '../../studyMetrics.js'
defineProps({failed:Boolean,section:String})
const reload=()=>window.location.reload()
</script>

<template>
 <div class="analysis-status" :data-pending-section="section" :role="failed?'alert':'status'">
  <UEmpty v-if="failed" :icon="glyph('TriangleAlert')" title="Analysis could not load"
   description="Reload to try again, or download the study and calculation record.">
   <template #actions>
    <UButton type="button" size="sm" :icon="glyph('RotateCcw')" @click="reload">Reload</UButton>
    <UButton size="sm" color="neutral" variant="outline" :icon="glyph('FileText')" href="./N722BD-study.pdf" external download="N722BD-study.pdf">Study PDF · {{studyPages}} pages</UButton>
   </template>
  </UEmpty>
  <template v-else>
   <p>Loading analysis and calculations…</p>
   <UProgress size="xs" animation="carousel" aria-label="Loading analysis"/>
   <div aria-hidden="true"><USkeleton class="h-7 w-3/5"/><USkeleton class="h-4 w-full"/><USkeleton class="h-4 w-4/5"/><USkeleton class="h-44 w-full"/></div>
  </template>
 </div>
</template>

<style>
.analysis-status{max-width:760px;margin:clamp(24px,8vh,90px) auto;padding:24px;line-height:1.6;color:var(--soft)}
.analysis-status>p{margin-bottom:12px}
.analysis-status>[aria-hidden]{display:grid;gap:14px;margin-top:34px}
</style>
