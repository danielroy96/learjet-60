<script setup>
import {computed} from 'vue'
import {ORIGIN} from '../../data.js'
import {ident,pad} from '../../observations.js'
import {mapProjection} from './observationSummary.js'

const props=defineProps({data:Object,kind:String,record:Object})
const map=computed(()=>mapProjection(props.kind,props.data))
const marker=computed(()=>props.record.lat!=null?props.record:
 props.data.observations.observations.find(r=>r.station===props.record.station))
const flight=computed(()=>map.value.flightAt(props.record.t))
const polygon=computed(()=>props.record.polygon?.map(([x,y])=>map.value.x(x)+','+map.value.y(y)).join(' '))
</script>

<template>
 <svg viewBox="0 0 636 246" class="weather-map" aria-label="Report location compared with the final flight path, north up" role="img">
  <image :href="'./maps/gulf.webp'" v-bind="map.frame" preserveAspectRatio="none"/>
  <polygon v-if="polygon" :points="polygon" stroke-width="2" stroke="#5ad9e4" fill="#42c7e32d"/>
  <g v-if="kind==='reports'" fill="#87a8be" stroke="#05141f" stroke-width="1.6">
   <circle v-for="r in data.observations.reports" :key="r.t" :cx="map.x(r.lon)" :cy="map.y(r.lat)" r="3.5"/>
  </g>
  <polyline :points="map.track" stroke="#ffc161" stroke-width="2.4" fill="none"/>
  <circle :cx="map.x(ORIGIN[1])" :cy="map.y(ORIGIN[0])" r="5.5" fill="#ff7766" stroke="#05141f" stroke-width="1.6"/>
  <g v-if="marker" :transform="'translate('+map.x(marker.lon)+' '+map.y(marker.lat)+')'">
   <circle r="9" fill="#103941" stroke="#69e8f8" stroke-width="1.6"/>
   <circle r="4" fill="#69e8f8"/>
  </g>
  <circle v-if="flight" :cx="map.x(flight.lon)" :cy="map.y(flight.lat)" r="5" fill="#ffc161" stroke="#fff" stroke-width="1.6"/>
  <text v-bind="map.labelAt(marker)" text-anchor="middle">{{ident(record)}}</text>
  <path :d="'M18 225v5h'+(map.scaleKm*map.scale)+'v-5'" stroke="#d5e1ea" stroke-width="1.5" fill="none"/>
  <text x="18" y="218">{{map.scaleKm}} km</text><text x="604" y="25">N ↑</text>
 </svg>
 <div class="obs-legend">
  <span>{{map.description}}</span><span>Impact</span><span>Flight path{{flight?' · dot at '+pad(flight.t)+' UTC':''}}</span>
 </div>
</template>
