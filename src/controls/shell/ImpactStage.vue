<script setup>
import {computed} from 'vue'
import {lastFixTick,reviewTicks} from '../../impact.js'
import {glyph} from '../shared/glyph.js'
import ReplayRange from '../shared/ReplayRange.vue'
const props=defineProps({mode:String,flat:Boolean,measure:Boolean,tick:Number})
const review=computed(()=>props.tick!=null)
const reading=computed(()=>{
 if(!review.value||props.tick===reviewTicks)return 'Nose contact · model · +0.36 s'
 if(props.tick===lastFixTick)return 'Last ADS-B fix · 0.00 s'
 const after=props.tick>lastFixTick
 const seconds=(Math.abs(props.tick-lastFixTick)/100).toFixed(2)
 return (after?'Model · ':'Replay · ')+seconds+' s '+(after?'after':'before')+' last fix'
})
const fromContact=computed(()=>((reviewTicks-props.tick)/100).toFixed(2))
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
  <div v-else class="projected-tag" :class="{observed:review&&tick<=lastFixTick}">{{reading}}</div>
  <div class="impact-actions" :class="{inspection:review}" role="group" aria-label="Review impact">
   <div v-if="review" class="impact-scrub" :style="{'--fix':lastFixTick/reviewTicks*100+'%'}">
    <span>−2 s</span>
    <ReplayRange id="impact-time" label="Final two seconds to modelled contact"
     :min="0" :max="reviewTicks" :value="tick" :value-text="tick===reviewTicks?'Modelled nose contact':fromContact+' seconds before modelled contact. '+reading"/>
    <span>0 s</span>
   </div>
   <UButton type="button" color="primary" variant="soft" size="sm" data-action="impactReplay" :icon="glyph('RotateCcw')" aria-label="2 s · ¼× — Replay final two seconds at quarter speed">2 s · ¼×</UButton>
   <UButton v-if="review" type="button" color="neutral" variant="ghost" size="sm" data-action="reviewFix">Last fix</UButton>
   <UButton type="button" color="neutral" variant="ghost" size="sm" data-action="impactView">{{mode==='site'?'At contact':'Crater'}}</UButton>
   <UButton v-if="mode==='site'&&!flat" type="button" color="neutral" variant="ghost" size="sm" data-action="impactMeasure" :aria-pressed="measure">{{measure?'3D view':'Measure'}}</UButton>
   <UButton type="button" color="neutral" variant="ghost" size="sm" data-action="groundCompare">Evidence</UButton>
  </div>
 </template>
</template>
