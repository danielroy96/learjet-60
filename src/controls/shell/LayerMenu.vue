<script setup>
import {computed} from 'vue'
import {inCockpit} from '../../cockpit.js'
import Segment from '../shared/Segment.vue'
import SwitchRow from '../shared/SwitchRow.vue'
import {layerChoices} from './options.js'

const {s,flat}=defineProps({s:Object,flat:Boolean})
const options=computed(()=>layerChoices(s,flat))
const maps=[['orbit','3D view'],['top','Top down']]
const weather=[['none','Clear'],['radar','Radar'],['infrared','IR'],['visible','Visible']]
</script>

<template>
 <h3 id="layer-menu-title">{{inCockpit(s)?'Pilot view':'Map layers'}}</h3>
 <Segment v-if="s.page==='site'&&!flat" :items="maps" field="cam" :value="s.cam" aria-label="Site camera"/>
 <SwitchRow v-for="[key,label] in options" :key="key" :id="'layer-'+key" :label="label"
  :checked="s[key]" :data-check="key"/>
 <template v-if="s.page==='flight'&&!inCockpit(s)">
  <Segment :items="weather" field="layer" :value="s.layer" aria-label="Weather overlay"/>
  <p v-if="s.layer!=='none'">See Weather for scales and scan times.</p>
 </template>
</template>
