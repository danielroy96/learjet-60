<script setup>
import {computed} from 'vue'
import {inCockpit} from '../../cockpit.js'
import Segment from '../shared/Segment.vue'
import SwitchRow from '../shared/SwitchRow.vue'
import {layerChoices,layerGroups} from './options.js'

const {s,flat}=defineProps({s:Object,flat:Boolean})
const groups=computed(()=>{
 const choices=layerChoices(s,flat)
 return layerGroups.map(([title,keys])=>[title,choices.filter(([key])=>keys.includes(key))]).filter(([,rows])=>rows.length)
})
const maps=[['orbit','3D view'],['top','Top down']]
const weather=[['none','None'],['radar','Radar'],['infrared','Infrared'],['visible','Visible']]
const overlay=computed(()=>s.page==='flight'&&!inCockpit(s))
// Clouds are drawn in Follow only.
const shown=key=>key==='clouds'?s.clouds&&s.daylight&&s.cam==='follow':s[key]
</script>

<template>
 <h3 id="layer-menu-title">{{inCockpit(s)?'Pilot view':'Map layers'}}</h3>
 <Segment v-if="s.page==='site'&&!flat" :items="maps" field="cam" :value="s.cam" aria-label="Site camera"/>
 <section v-if="overlay" class="layer-overlay">
  <h4>Weather overlay</h4>
  <Segment :items="weather" field="layer" :value="s.layer" size="xs" aria-label="Weather overlay"/>
  <p v-if="s.layer!=='none'">Open Weather for the colour scale and scan times.</p>
 </section>
 <section v-for="[title,rows] in groups" :key="title">
  <h4 v-if="groups.length>1">{{title}}</h4>
  <SwitchRow v-for="[key,label] in rows" :key="key" :id="'layer-'+key" :label="label" :checked="shown(key)" :data-check="key"/>
 </section>
</template>
