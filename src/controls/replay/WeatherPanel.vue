<script setup>
import {computed} from 'vue'
import {colors,irColors} from '../../data.js'
import {satelliteLayer,visibleLayer} from '../../visible.js'
import {isMRMS} from '../../mrms.js'
import ActionButton from '../shared/ActionButton.vue'
import Segment from '../shared/Segment.vue'
import Reference from '../shared/Reference.vue'
import SwitchRow from '../shared/SwitchRow.vue'
import ModelLink from './ModelLink.vue'
import MosaicControls from './MosaicControls.vue'
import PanelNote from '../shared/PanelNote.vue'
import PanelTitle from '../shared/PanelTitle.vue'
import TextAction from '../shared/TextAction.vue'
import VisibleControls from './VisibleControls.vue'
import ScanReadout from './ScanReadout.vue'

const props=defineProps({s:Object,data:Object,webgl:Boolean})
const layers=[['radar','Miami'],['mrms','MRMS'],['infrared','Infrared'],['visible','Visible']]
const sources={
 radar:'Miami KAMX · NEXRAD Level II',
 mrms:'NOAA · Multi-Radar Multi-Sensor',
 infrared:'GOES-19 · Band 13',
 visible:'GOES-19 · Visible red band · 0.64 µm'
}
const comparisons=[
 ['guidance','Turbulence and radar timing'],
 ['nearby','Traffic and turbulence reports'],
 ['sweeps','Palm Beach radar at the site'],
 ['wind','Compare radar and model winds']
]
const mrms=computed(()=>isMRMS(props.s))
const satellite=computed(()=>satelliteLayer(props.s))
const infrared=computed(()=>props.s.layer==='infrared')
const labels=computed(()=>infrared.value?['−80 °C','−40','0']:['10 dBZ','26','42','58','74+'])
</script>

<template>
 <div class="scroll-pad">
  <PanelTitle icon="CloudLightning" :title="satellite?'Satellite':'Weather radar'">
   <ActionButton class="log-parts" data-check="weatherParts" :aria-pressed="s.weatherParts"
    title="Show or hide modelled separations on the weather timeline" :icon="s.weatherParts?'Check':'Plus'" :size="13">Parts</ActionButton>
  </PanelTitle>
  <template v-if="s.weatherParts">
   <ModelLink :run="s.run"/>
   <div id="weather-release"/>
  </template>
  <p>{{sources[s.layer]}}</p>
  <div class="weather-switch">
   <Segment :items="layers" field="layer" aria-label="Weather layer" :value="s.layer"/>
  </div>
  <MosaicControls v-if="mrms" :s="s" :mosaic="data.mrms" :webgl="webgl"/>
  <VisibleControls v-if="visibleLayer(s)" :s="s" :data="data"/>
  <div v-else class="wx-legend">
   <div class="palette"><i v-for="(background,i) in infrared?irColors:colors" :key="i" :style="{background}"/></div>
   <div class="units"><span v-for="label in labels" :key="label">{{label}}</span></div>
  </div>
  <!-- Layer renderers own the changing measurements, diagram and release table.
       Discard their per-layer update caches when changing products. -->
  <ScanReadout v-if="!mrms&&!visibleLayer(s)" :layer="s.layer"/>
  <div v-else id="wxdata" :key="[s.layer,s.t,s.utc,s.mosaicFrame,s.mosaicLevel,s.visibleFrame,s.visibleHeight].join('/')"/>
  <div v-if="s.weatherParts&&mrms" class="release-echo"/>
  <div v-if="mrms" class="mosaic-links">
   <TextAction data-mosaic-jump="64094.95">Inspect the climb high point</TextAction><br>
   <TextAction data-study="area">Compare two radar maps</TextAction><br>
   <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/mrms.md">How to read the mosaic</Reference>
  </div>
  <SwitchRow id="lightning-layer" label="Lightning · last 60 s" icon="CloudLightning" :checked="s.flashes" data-check="flashes"/>
  <TextAction data-study="lightning">Satellite lightning along the flight</TextAction><br>
  <TextAction data-study="clouds">Cloud ice at flight height</TextAction>
  <div class="rule"/><h3>Radar near flight height</h3>
  <div id="ray-panel"/>
  <TextAction data-action="rays">Compare Miami and Melbourne</TextAction>
  <template v-for="[id,label] in comparisons" :key="id">
   <br><TextAction :data-study="id">{{label}}</TextAction>
  </template>
  <div class="rule"/><h3>{{mrms?'Single radar':'Vertical section'}} · Miami</h3>
  <TextAction v-if="webgl&&s.cam!=='orbit'&&!satellite" :data-seek="s.t" data-to="weather" data-slice="1">Open 3D section</TextAction>
  <p>{{mrms?'These separate values come from a':'The chart and 3D section use a'}} single volume starting at 17:45:48 UTC. Bands extend halfway between beam centers. The comparison above uses the closest ray in time across four volumes from each radar.</p>
  <div id="beam"/>
  <div class="rule"/><h3>Convective SIGMET 45E</h3>
  <p>The warning covered the final flight path. Storm tops above FL450 were forecast within the region.</p>
  <div id="weather-records"/>
  <TextAction data-observations="minutes">Explore airport observations</TextAction><br>
  <TextAction data-observations="reports">Pilot reports &amp; warnings</TextAction>
  <PanelNote>Reflectivity measures returned energy. It cannot establish turbulence intensity, icing or what appeared on the cockpit display.</PanelNote>
  <TextAction data-source="weather" icon="ArrowUpRight">Weather sources &amp; method</TextAction>
 </div>
</template>
