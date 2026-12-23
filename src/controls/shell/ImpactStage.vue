<script setup>
import {computed} from 'vue'
import {aftermathEnd} from '../../aftermath.js'
import {lastFixTick,reviewTicks} from '../../impact.js'
import {glyph} from '../shared/glyph.js'
import ReplayRange from '../shared/ReplayRange.vue'
const props=defineProps({mode:String,flat:Boolean,measure:Boolean,tick:Number,debris:Boolean,watching:Boolean,elapsed:Number,flying:Boolean})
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
   <div v-if="debris" class="impact-title">
    <span>South Military Trail · Model</span>
    <h2>Debris field</h2>
    <p>≈ 610 × 360 m <span>· NTSB outline</span></p>
    <small>Modelled samples, enlarged</small>
   </div>
   <div v-else-if="watching" class="impact-title">
    <span>South Military Trail · Model</span>
    <h2>Impact and fire</h2>
    <p>Fitted to a dashcam recording</p>
    <small>Shape and detail illustrative</small>
   </div>
   <div v-else class="impact-title">
    <span>South Military Trail · {{flat?'Plan':'Reconstruction'}}</span>
    <h2>Impact crater</h2>
    <p>≈ 19 × 15 ft <span>· 5.8 × 4.6 m</span></p>
    <small>NTSB dimensions · {{flat?'placement approximate':'depth illustrative'}}</small>
   </div>
   <div v-if="measure" class="crater-axes" aria-hidden="true"><span>19 ft</span><span>15 ft</span></div>
  </template>
  <div v-else class="projected-tag" :class="{observed:review&&tick<=lastFixTick}">{{reading}}</div>
  <div class="impact-actions" :class="{inspection:review||debris}" role="group" aria-label="Review impact">
   <div v-if="review" class="impact-scrub" :style="{'--fix':lastFixTick/reviewTicks*100+'%'}">
    <span>−2 s</span>
    <ReplayRange id="impact-time" label="Final two seconds to modelled contact"
     :min="0" :max="reviewTicks" :value="tick" :value-text="tick===reviewTicks?'Modelled nose contact':fromContact+' seconds before modelled contact. '+reading"/>
    <span>0 s</span>
   </div>
   <template v-if="debris">
    <div class="impact-scrub debris-scrub">
     <span class="debris-clock">{{elapsed>=aftermathEnd?'At rest':'+'+elapsed.toFixed(1)+' s'}}</span>
     <ReplayRange id="debris-time" label="Seconds after modelled contact" :min="0" :max="aftermathEnd" :step=".1" :value="elapsed"
      :value-text="elapsed>=aftermathEnd?'Pieces at rest':elapsed.toFixed(1)+' seconds after modelled contact'"/>
     <span>{{aftermathEnd}} s</span>
    </div>
    <UButton type="button" color="primary" variant="soft" size="sm" data-action="debrisPlay" :icon="glyph(flying?'Pause':elapsed>=aftermathEnd?'RotateCcw':'Play')">{{flying?'Pause':elapsed>=aftermathEnd?'Replay':'Play'}}</UButton>
    <UButton type="button" color="neutral" variant="ghost" size="sm" data-action="debrisView">Crater</UButton>
    <UButton type="button" color="neutral" variant="ghost" size="sm" data-action="groundCompare">Evidence</UButton>
   </template>
   <template v-else>
   <UTooltip text="Replay the last two seconds at quarter speed" :content="{side:'top'}">
    <UButton type="button" color="primary" variant="soft" size="sm" data-action="impactReplay" :icon="glyph('RotateCcw')" aria-label="Replay last 2 s at quarter speed">Last 2 s</UButton>
   </UTooltip>
   <UButton v-if="watching" type="button" color="neutral" variant="ghost" size="sm" data-action="toImpact">Skip to crater</UButton>
   <UButton v-if="review" type="button" color="neutral" variant="ghost" size="sm" data-action="reviewFix">Last fix</UButton>
   <UButton v-if="!watching" type="button" color="neutral" variant="ghost" size="sm" data-action="impactView">{{mode==='site'?'At contact':'Crater'}}</UButton>
   <UButton v-if="mode==='site'&&!flat" type="button" color="neutral" variant="ghost" size="sm" data-action="impactMeasure" :aria-pressed="measure">{{measure?'3D view':'Measure'}}</UButton>
   <UButton v-if="mode==='site'&&!flat" type="button" color="neutral" variant="ghost" size="sm" data-action="debrisView">Debris</UButton>
   <UButton type="button" color="neutral" variant="ghost" size="sm" data-action="groundCompare">Evidence</UButton>
   </template>
  </div>
 </template>
</template>
