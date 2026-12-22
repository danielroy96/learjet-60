<script setup>
import {computed} from 'vue'
import {fmt} from '../../data.js'
import {product} from '../../mosaicPanel.js'
import Segment from '../shared/Segment.vue'
import ReplaySelect from '../shared/ReplaySelect.vue'

const props=defineProps({s:Object,mosaic:Object,webgl:Boolean})
const modes=[[0,'Section'],[18,'18'],[30,'30'],[40,'40'],[50,'50']]
const volumes=computed(()=>[[-1,'Nearest time'],...props.mosaic.frames.map((f,i)=>[i,product(props.s,f)])])
const levels=computed(()=>[[-1,'Nearest height'],...props.mosaic.levels.map((z,i)=>[i,z+' km · '+fmt(z/.0003048)+' ft'])])
const orbit=computed(()=>props.s.cam==='orbit'&&props.s.curtain&&props.webgl)
</script>

<template>
 <div class="mosaic-controls">
  <ReplaySelect id="mosaic-frame" :label="'Volume · '+(s.utc?'UTC':'EST')" :items="volumes" :value="s.mosaicFrame"/>
  <ReplaySelect id="mosaic-level" label="Map level · MSL" :items="levels" :value="s.mosaicLevel"/>
 </div>
 <div v-if="webgl" class="echo-controls">
  <span>3D radar · echo surface in dBZ</span>
  <Segment :items="modes" field="echo" aria-label="Radar reflectivity threshold in dBZ" :value="orbit?s.echo:-1"/>
  <p class="fine" v-if="orbit&&s.echo">The surface represents the selected reflectivity. Lines mark 2 km height increments. Gaps can reflect missing measurements.</p>
 </div>
</template>
