<script setup>
import {computed,ref} from 'vue'
import {fmt} from '../../data.js'
import {options} from '../../drift.js'
import {geoJSON,mapLayers} from '../../mapExport.js'
import {glyph} from '../shared/glyph.js'
import ReplaySelect from '../shared/ReplaySelect.vue'
import Reference from '../shared/Reference.vue'

const {state,data}=defineProps({state:Object,data:Object})
const scenario=computed(()=>options.find(([id])=>id===state.run)[1])
const range=ref(3)
const periods=[[3,'Last 90 seconds'],[2,'Last 5 minutes'],[0,'Full flight from Austin']]
const initial=['route','events','site','model']
const selected=ref(Object.fromEntries(mapLayers.map(([key])=>[key,initial.includes(key)])))
const layers=computed(()=>mapLayers.filter(([id])=>id!=='ground'||range.value===0))

// The summary and the download use exactly the same serialized GeoJSON.
// Keep the ground choice when switching coverage but skip it outside Austin.
const file=computed(()=>{
 const enabled=layers.value.filter(([id])=>selected.value[id]).map(([id])=>id)
 if(!enabled.length)return null
 const dataSet=geoJSON(data,state.run,range.value,enabled)
 const n=dataSet.features.length
 if(!n)return null
 const blob=new Blob([JSON.stringify(dataSet)],{type:'application/geo+json'})
 const period=range.value===0?'full':range.value===2?'5min':'90s'
 const name='N722BD-20261101-'+period+'-'+state.run+'.geojson'
 const summary=fmt(n)+(n===1?' feature':' features')+' · '+fmt(blob.size/1000,1)+' kB'
 return {name,summary,blob}
})
function save(){
 if(!file.value)return
 const anchor=document.createElement('a')
 anchor.download=file.value.name
 anchor.href=URL.createObjectURL(file.value.blob)
 anchor.click()
 setTimeout(()=>URL.revokeObjectURL(anchor.href),3000)
}
</script>

<template>
 <div class="geo-export">
  <p>Choose layers for one GeoJSON file. The model uses <b>{{scenario}}</b>. To change the assumptions, open Fragments.</p>
  <ReplaySelect id="geo-period" label="Flight and weather coverage" size="md" :items="periods" :value="range" :on-pick="value=>range=Number(value)"/>
  <fieldset>
   <legend>Map layers</legend>
   <UCheckbox v-for="[id,label,hint] in layers" :key="id" :id="'geo-layer-'+id"
    v-model="selected[id]" :data-geo-layer="id" class="snap-option" color="primary" size="sm"
    :label="label" :aria-describedby="'geo-note-'+id" icon="i-lucide-check">
    <template #description><span :id="'geo-note-'+id">{{hint}}</span></template>
   </UCheckbox>
  </fieldset>
  <p class="fine">All fragment paths extend to modelled landing. Coordinates are WGS84 longitude and latitude. Height fields use separate units and reference levels. <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/map-export.md">Field guide</Reference></p>
  <div>
   <output id="geo-count" aria-live="polite">{{file?.summary??'Select a layer'}}</output>
   <UButton id="geo-save" type="button" :icon="glyph('Download')" :disabled="!file" @click="save">Download GeoJSON</UButton>
  </div>
 </div>
</template>

<style>
.flight-ui .geo-export fieldset{min-width:0}
.flight-ui .geo-export [data-slot=description]{display:block;margin:1px 0 0;font-size:12px;color:#9baec5}
.flight-ui .geo-export [data-slot=label]{font-size:13px;cursor:pointer}
.flight-ui .geo-export [role=checkbox]{gap:0}
</style>
