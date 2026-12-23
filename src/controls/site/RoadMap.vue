<script setup>
import {computed} from 'vue'
import {contactCentre} from '../../impact.js'
import {observers} from '../../observer.js'
const props=defineProps({points:String,lens:Object})
const last=computed(()=>props.points.split(' ').at(-1).split(','))
</script>

<template>
 <svg viewBox="-164 -264 1230 528" class="road-map" role="img"
  aria-label="North-up map of the observer positions, aircraft ground track, and the reported impact coordinates">
  <image :href="'./terrain/approach.webp'" x="-12500" y="-12000" width="16000" height="16000" preserveAspectRatio="none" opacity=".7"/>
  <polyline :points="points" stroke="#172835" stroke-width="20" fill="none"/>
  <polyline :points="points" stroke="#ffbe62" stroke-width="10" fill="none"/>
  <line :x1="last[0]" :y1="last[1]" :x2="contactCentre.east" :y2="contactCentre.south" stroke="#92edfb" stroke-dasharray="9 6" stroke-width="10"/>
  <line id="road-sight" :x1="lens.x*1000" :y1="lens.z*1000" x2="0" y2="0" stroke="#7df0f2" stroke-width="9" stroke-dasharray="19 14"/>
  <circle cx="0" cy="0" r="16" fill="#f47e6a" stroke="#192139" stroke-width="7"/>
  <circle v-for="o in observers" :key="o.key" :cx="o.x*1000" :cy="o.z*1000" :r="o.key===lens.key?22:15"
   :fill="o.key===lens.key?'#7df0f2':'#adbfcc'" stroke="#17222e" stroke-width="8"/>
  <circle v-if="lens.key==='dash'" :cx="lens.x*1000" :cy="lens.z*1000" r="22" fill="#7df0f2" stroke="#17222e" stroke-width="8"/>
  <path d="M-121 -132l20 -58 20 58 -20 -10Z" fill="white"/>
  <text x="-120" y="-71">N</text>
  <g id="road-aircraft"><path d="M0 -36L24 25 0 16 -24 25Z" fill="#ffc266" stroke="#142132" stroke-width="9"/></g>
 </svg>
</template>
