<script setup>
import {glyph} from '../shared/glyph.js'
defineProps({mode:String,flat:Boolean,measure:Boolean})
</script>

<template>
 <div v-if="mode==='projection'" class="projected-tag" role="status">Modelled descent · last 0.36 s</div>
 <template v-else-if="mode">
  <template v-if="mode==='site'">
   <div class="impact-title">
    <span>South Military Trail · {{flat?'Plan':'Reconstruction'}}</span>
    <h2>Impact crater</h2>
    <p>≈ 19 × 15 ft <span>· 5.8 × 4.6 m</span></p>
    <small>NTSB dimensions · {{flat?'placement approximate':'depth illustrative'}}</small>
   </div>
   <div v-if="measure" class="crater-axes" aria-hidden="true"><span>19 ft</span><span>15 ft</span></div>
  </template>
  <div v-else class="projected-tag" role="status">Nose contact · model · +0.36 s</div>
  <div class="impact-actions" role="group" aria-label="Review impact">
   <UButton type="button" color="primary" variant="soft" size="sm" data-action="impactReplay" :icon="glyph('RotateCcw')" aria-label="2 s · ¼× — Replay final two seconds at quarter speed">2 s · ¼×</UButton>
   <UButton type="button" color="neutral" variant="ghost" size="sm" data-action="impactView">{{mode==='site'?'At contact':'Crater'}}</UButton>
   <UButton v-if="mode==='site'&&!flat" type="button" color="neutral" variant="ghost" size="sm" data-action="impactMeasure" :aria-pressed="measure">{{measure?'3D view':'Measure'}}</UButton>
   <UButton type="button" color="neutral" variant="ghost" size="sm" data-action="groundCompare">Evidence</UButton>
  </div>
 </template>
</template>
