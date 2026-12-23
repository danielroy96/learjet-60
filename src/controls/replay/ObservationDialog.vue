<script setup>
import {computed,ref} from 'vue'
import {END,sectionStart} from '../../data.js'
import {ident,pad,wind} from '../../observations.js'
import IconButton from '../shared/IconButton.vue'
import ReplayRange from '../shared/ReplayRange.vue'
import ReplaySelect from '../shared/ReplaySelect.vue'
import Segment from '../shared/Segment.vue'
import Facts from '../shared/Facts.vue'
import Reference from '../shared/Reference.vue'
import {categories,initialRecord,weatherValues} from './observationSummary.js'
import ObservationMap from './ObservationMap.vue'
import PanelNote from '../shared/PanelNote.vue'
import StationPlot from './StationPlot.vue'
import TextAction from '../shared/TextAction.vue'

const props=defineProps({state:Object,data:Object,initial:{type:String,default:'reports'}})
const kind=ref('reports'),index=ref(0)
const list=computed(()=>props.data.observations[kind.value])
const choices=computed(()=>list.value.map(r=>pad(r.t)+' · '+ident(r)+' · '+(r.summary||wind(r))))
const record=computed(()=>list.value[index.value])
const metrics=computed(()=>weatherValues(kind.value,record.value))
const jump=computed(()=>record.value.t>=sectionStart&&record.value.t<=END&&kind.value!=='forecasts')
function choose(key){
 kind.value=categories.some(([id])=>id===key)?key:'reports'
 const t=props.state.page==='weather'?Math.min(props.state.t,END):END
 index.value=initialRecord(kind.value,list.value,t)
}
choose(props.initial)
</script>

<template>
 <div id="wx-browser">
  <p class="fine">1 November 2026 · All times UTC · Archived observations and bulletins</p>
  <Segment :items="categories" field="weather-type" :value="kind" aria-label="Record type" @select="choose"/>
  <div class="obs-control">
   <IconButton data-action="prevObservation" icon="ChevronLeft" variant="outline" label="Previous record" :disabled="index===0" @click="index--"/>
   <ReplaySelect id="obs-record" accessible-name="Choose a weather record" size="md" :items="choices.map((label,i)=>[i,label])" :value="index"
    :on-pick="value=>index=Number(value)"/>
   <IconButton data-action="nextObservation" icon="ChevronRight" variant="outline" label="Next record" :disabled="index===list.length-1" @click="index++"/>
  </div>
  <div id="weather-content">
   <template v-if="kind==='minutes'">
    <h3>KDJT · Surface wind and gusts</h3>
    <StationPlot :readings="list" :index="index" @select="index=$event"/>
    <label class="slider">Reading at <output for="station-time">{{pad(record.t)}} UTC</output>
     <ReplayRange id="station-time" label="Airport observation minute" :min="0" :max="list.length-1" :value="index" :value-text="pad(record.t)+' UTC'" @update:value="index=$event"/>
    </label>
   </template>
   <template v-else>
    <h3>{{ident(record)}} · {{pad(record.t)}} UTC</h3><p>{{record.summary}}</p>
    <ObservationMap :kind="kind" :record="record" :data="data"/>
   </template>
   <div :id="kind==='minutes'?'station-metrics':undefined">
    <Facts :rows="metrics"/>
   </div>
   <p v-if="kind==='minutes'">The station is 3.2 NM from the impact site. Its three pressure sensors report station pressure. The METAR uses a different pressure reference.</p>
   <template v-else-if="kind==='reports'">
    <PanelNote v-if="record.aircraft==='LJ60'">The report has no registration. Its estimated position is 9.5 NM from N722BD at 17:45. It may relay the same crew call, so it cannot provide independent confirmation.</PanelNote>
    <p v-else>Coordinates are approximate. The radio navigation reference and report time can be rounded.</p>
   </template>
   <p v-else-if="kind==='advisories'">Area forecasts describe potential hazards over a region. Local conditions can differ. The polygons use IEM’s interpretation of the navigation references.</p>
   <p v-else-if="kind==='forecasts'">Terminal forecasts cover an airport and its vicinity. Actual weather can differ.</p>
   <pre v-if="record.raw" class="wx-raw">{{record.raw}}</pre>
   <div class="obs-links">
    <Reference :href="record.bulletinUrl||record.url">Original archive</Reference>
    <TextAction v-if="jump" :data-seek="record.t" data-to="weather">Compare with flight</TextAction>
   </div>
  </div>
  <div class="records-foot">
   <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/weather-observations.md">Sources &amp; coverage</Reference>
   <Reference href="./data/observations.json">Download all data</Reference>
  </div>
 </div>
</template>
