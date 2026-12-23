<script setup>
import {computed,ref} from 'vue'
import {END,clamp,clock,fmt} from '../../data.js'
import {dbz,reference} from '../../radar.js'
import ReplayRange from '../shared/ReplayRange.vue'
import Segment from '../shared/Segment.vue'
import Facts from '../shared/Facts.vue'
import LinkRow from '../shared/LinkRow.vue'
import Reference from '../shared/Reference.vue'
import TextAction from '../shared/TextAction.vue'
import {radarSummary} from './radarSummary.js'

const props=defineProps({state:Object,data:Object})
const archive=props.data['beam-check']
const crest=archive.events.crest.t
const picks=[[crest,'GNSS high'],[64109,'Mayday'],[64143,'Bank call'],[END,'Last fix']]
const initial=props.state.page==='weather'?clamp(props.state.t,archive.t0,END):crest
const time=ref(+initial.toFixed(2))
const sample=computed(()=>radarSummary(archive,props.data.rows,time.value))
const y=ft=>236-ft/50000*208
const flightY=computed(()=>y(sample.value.altitude))
</script>

<template>
 <div id="rays">
  <p>Compare the closest rays with nominal vertical coverage, including scans made after the aircraft passed. Each band spans the beam’s half-power limits in feet MSL.</p>
  <Segment :items="picks" field="radartime" :value="time" aria-label="Radar comparison event" @select="time=$event"/>
  <div id="ray-chart">
   <svg viewBox="0 0 600 280" class="ray-chart" role="img" aria-label="Geometric altitude above mean sea level and the vertical beams at the flight path">
    <template v-for="h in [0,10000,20000,30000,40000,50000]" :key="h">
     <path stroke="#304054" :d="'M70 '+y(h)+'H580'"/>
     <text x="6" :y="y(h)+5">{{h?h/1000+'k':'0'}}</text>
    </template>
    <g v-for="{id,name,ray,color,x} in sample.rays" :key="id">
     <rect :x="x" :y="y(ray.highFt)" width="200" :height="y(ray.lowFt)-y(ray.highFt)" :stroke="color" :fill="color+'60'" rx="3"/>
     <path :d="'M'+x+' '+y(ray.centerFt)+'h200'" :stroke="color" stroke-width="2"/>
     <text :x="x+100" y="260" text-anchor="middle">{{name}} · {{dbz(ray.dbz)}}</text>
    </g>
    <path :d="'M65 '+flightY+'H574'" stroke="#ffc26c" stroke-width="2.5"/>
    <circle v-for="{id,x} in sample.rays" :key="id" :cx="x+100" :cy="flightY" r="4" fill="#ffc26c" stroke="#132233"/>
   </svg>
  </div>
  <div class="graph-legend">
   <span class="swatch path" id="ray-alt">Aircraft ≈ {{fmt(sample.altitude)}} ft MSL</span>
   <span>Bars show beam depth</span>
  </div>
  <label class="slider">Track time · UTC <output for="ray-time" id="ray-at">{{clock(sample.t,true,true)}}</output>
   <ReplayRange id="ray-time" label="Radar comparison time" :min="archive.t0" :max="END" :step=".01"
    :value="time" :value-text="clock(sample.t,true,true)+' UTC'" @update:value="time=$event"/>
  </label>
  <div id="ray-cards">
   <section v-for="{id,name,summary,values,volume} in sample.rays" :key="id">
    <h3>{{name}} · {{id}}</h3>
    <p>{{summary}}</p>
    <Facts :rows="values"/>
    <p><Reference :href="volume.url">Level II · {{clock(volume.start,true)}}</Reference></p>
   </section>
  </div>
  <p class="fine">A beam that overlaps the aircraft’s altitude may still be displaced horizontally. A missing value can indicate a weak or invalid return. The local range uses gates within 3 km. These precipitation measurements cannot resolve a gust or establish icing.</p>
  <LinkRow id="ray-jump">
   <TextAction :data-seek="sample.t" data-to="weather" data-slice="1">View in 3D</TextAction>
   <Reference :href="reference">Beam geometry and limits</Reference>
   <Reference href="./data/beam-check.json">All ray comparisons</Reference>
  </LinkRow>
 </div>
</template>
