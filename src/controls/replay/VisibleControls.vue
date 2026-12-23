<script setup>
import {computed} from 'vue'
import {sectionStart} from '../../data.js'
import {gridPixel,heights} from '../../visible.js'
import {heightLabel,menuLabel} from '../../visiblePanel.js'
import ReplayRange from '../shared/ReplayRange.vue'
import ReplaySelect from '../shared/ReplaySelect.vue'
import TextAction from '../shared/TextAction.vue'

const props=defineProps({s:Object,data:Object})
const map=computed(()=>props.data['visible-clouds'])
const scans=computed(()=>[[-1,'Follow clock'],...map.value.frames.map((f,i)=>[i,menuLabel(f,props.s.utc)])])
const levels=heights.map(h=>[h,heightLabel(h)])
const events=[[63969,'Ice and turbulence'],[64094.95,'High point'],[64119,'Overspeed']]
const path=computed(()=>props.data.rows.filter(r=>r.t>=sectionStart).map(r=>{
 const {x,y}=gridPixel(map.value,r.lat,r.lon)
 return x.toFixed(2)+','+y.toFixed(2)
}).join(' '))
</script>

<template>
 <div class="mosaic-controls sunlit-controls">
  <ReplaySelect id="sun-frame" :label="'Scan · '+(s.utc?'UTC':'EST')" :items="scans" :value="s.visibleFrame"/>
  <ReplaySelect id="sun-height" label="Cloud height" :items="levels" :value="s.visibleHeight"/>
 </div>
 <label class="slider sun-slider">Map opacity<output id="sun-opacity-label" for="sun-opacity">{{s.visibleOpacity}}%</output>
  <ReplayRange id="sun-opacity" label="Map opacity" :min="15" :max="100" :step="5" :value="s.visibleOpacity" :value-text="s.visibleOpacity+'%'"/>
 </label>
 <div class="sun-jumps">
  <TextAction v-for="[time,label] in events" :key="time" icon="" :data-visible-time="time">{{label}}</TextAction>
 </div>
 <div id="sun-scan" class="fine" aria-live="polite"/>
 <!-- The live scan transform and aircraft and cloud symbols stay with
      showVisible(), which also samples the projected image. -->
 <div id="sun-inset" hidden>
  <svg viewBox="0 0 240 152" role="img" aria-label="Uncorrected visible image. Amber marks the ground position on the flight track. Cyan marks the apparent position of a cloud above it.">
   <image id="sun-image" x="-0.5" y="-0.5" :width="map.width" :height="map.height"/>
   <polyline :points="path" fill="none" stroke="#0d1c2a" stroke-width="3.7"/>
   <polyline :points="path" fill="none" stroke="#ffa532" stroke-width="1.65"/>
   <g id="sun-shift">
    <line id="sun-connector" stroke="#172131" stroke-width="1.5" stroke-dasharray="4 2"/>
    <circle id="sun-cloud" fill="#56f6ff" stroke="#0a283c" stroke-width="2" r="4.2"/>
   </g>
   <circle id="sun-plane" stroke="#201c12" fill="#ffb34e" stroke-width="2" r="4.2"/>
  </svg>
  <div class="sun-labels"><span>Flight track</span><span>Apparent cloud</span></div>
  <p class="fine">The inset shows the original image. Choose a cloud height to see the apparent displacement due to the viewing angle. The main map applies that height correction throughout the image.</p>
 </div>
</template>
