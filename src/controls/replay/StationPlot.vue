<script setup>
import {computed} from 'vue'
import {clamp} from '../../data.js'
import {pad} from '../../observations.js'

const props=defineProps({readings:Array,index:Number})
const emit=defineEmits(['select'])
const last=computed(()=>props.readings.length-1)
const x=i=>25+577*i/last.value
const y=v=>120-v*2.8
const points=key=>computed(()=>props.readings.map((r,i)=>x(i)+','+y(r[key])).join(' '))
const gusts=points('gustKt'),wind=points('windKt')
const reference=computed(()=>props.readings.findIndex(r=>r.t===64140))
function select(e){
 const rect=e.currentTarget.getBoundingClientRect()
 const pixel=(e.clientX-rect.left)/rect.width*634
 emit('select',clamp(Math.round((pixel-25)/577*last.value),0,last.value))
}
</script>

<template>
 <div class="graph-legend">
  <span class="swatch path">Wind · kt</span><span class="swatch speed">5 s gust · kt</span><span class="swatch site">17:49 UTC</span>
 </div>
 <svg viewBox="0 0 634 150" role="img" aria-label="KDJT wind and five-second gust in knots" id="surface-plot" @click="select">
  <template v-for="v in [0,10,20,30,40]" :key="v">
   <path :d="'M25 '+y(v)+'H602'" stroke="#314154" stroke-dasharray="3,4"/>
   <text x="3" :y="y(v)+4">{{v}}</text>
  </template>
  <text v-for="i in [0,30,60,90,120,last]" :key="i" :x="x(i)" y="142" text-anchor="middle">{{pad(readings[i].t)}}</text>
  <polyline :points="gusts" fill="none" stroke="#75d7db" stroke-width="2"/>
  <polyline :points="wind" fill="none" stroke="#ffb65c" stroke-width="2"/>
  <path v-if="reference>=0" :d="'M'+x(reference)+' 8V120'" stroke="#ff7163" stroke-dasharray="4,3"/>
  <path id="station-cursor" d="M0 8V120" stroke="#f1f5ff" :transform="'translate('+x(index)+')'"/>
 </svg>
</template>
