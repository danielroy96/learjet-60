<script setup>
import {computed} from 'vue'
import {colors,irColors} from '../../data.js'
import {satelliteLayer,visibleLayer} from '../../visible.js'
import {isMRMS} from '../../mrms.js'
import {glyph} from '../shared/glyph.js'
import LinkList from '../shared/LinkList.vue'
import LinkRow from '../shared/LinkRow.vue'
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
const studies=[
 {icon:'RadioTower',label:'Compare Miami and Melbourne',note:'Nearest beams at flight height','data-action':'rays'},
 {icon:'CloudLightning',label:'Satellite lightning along the flight',note:'GOES-19 flashes near the track','data-study':'lightning'},
 {icon:'CloudRain',label:'Cloud ice at flight height',note:'HRRR analysis along the route','data-study':'clouds'},
 {icon:'Activity',label:'Turbulence and radar timing',note:'Guidance products and scan delay','data-study':'guidance'},
 {icon:'PlaneTakeoff',label:'Traffic and turbulence reports',note:'Other aircraft in the area','data-study':'nearby'},
 {icon:'MapPin',label:'Palm Beach radar at the site',note:'Terminal radar sweeps','data-study':'sweeps'},
 {icon:'Wind',label:'Compare radar and model winds',note:'Velocity volumes against HRRR','data-study':'wind'}
]
const records=[
 {icon:'Gauge',label:'Explore airport observations',note:'Minute data and METARs','data-observations':'minutes'},
 {icon:'MessageSquare',label:'Pilot reports and warnings',note:'PIREPs, SIGMETs and forecasts','data-observations':'reports'},
 {icon:'BookOpen',label:'Weather sources and method','data-source':'weather'}
]
const mrms=computed(()=>isMRMS(props.s))
const satellite=computed(()=>satelliteLayer(props.s))
const infrared=computed(()=>props.s.layer==='infrared')
const labels=computed(()=>infrared.value?['−80 °C','−40','0']:['10 dBZ','26','42','58','74+'])
</script>

<template>
 <div class="scroll-pad">
  <PanelTitle icon="CloudLightning" :title="satellite?'Satellite':'Weather radar'">
   <UTooltip text="Show or hide modelled separations on the weather timeline">
    <UButton type="button" size="xs" class="log-parts" data-check="weatherParts" :aria-pressed="s.weatherParts"
     :color="s.weatherParts?'secondary':'neutral'" :variant="s.weatherParts?'subtle':'outline'" :icon="glyph(s.weatherParts?'Check':'Plus')">Separations</UButton>
   </UTooltip>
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
  <LinkRow v-if="mrms" class="mosaic-links">
   <TextAction data-mosaic-jump="64094.95">Inspect the climb high point</TextAction>
   <TextAction data-study="area">Compare two radar maps</TextAction>
   <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/mrms.md">How to read the mosaic</Reference>
  </LinkRow>
  <SwitchRow id="lightning-layer" label="Lightning · last 60 s" icon="CloudLightning" :checked="s.flashes" data-check="flashes"/>
  <div class="rule"/><h3>Radar near flight height</h3>
  <div id="ray-panel"/>
  <div class="rule"/><h3>{{mrms?'Single radar':'Vertical section'}} · Miami</h3>
  <TextAction v-if="webgl&&s.cam!=='orbit'&&!satellite" :data-seek="s.t" data-to="weather" data-slice="1">Open 3D section</TextAction>
  <p>{{mrms?'These separate values come from a':'The chart and 3D section use a'}} single volume starting at 17:45:48 UTC. Bands extend halfway between beam centres. The comparison above uses the closest ray in time across four volumes from each radar.</p>
  <div id="beam"/>
  <div class="rule"/><h3>Convective SIGMET 45E</h3>
  <p>The warning covered the final flight path. Storm tops above FL450 were forecast within the region.</p>
  <div id="weather-records"/>
  <PanelNote>Reflectivity measures returned energy. It cannot establish turbulence intensity, icing or what appeared on the cockpit display.</PanelNote>
  <LinkList title="Weather studies" :items="studies"/>
  <LinkList title="Records and sources" :items="records"/>
 </div>
</template>
