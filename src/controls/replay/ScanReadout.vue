<script setup>
import {computed} from 'vue'
import {reading} from './scanReading.js'
import Facts from '../shared/Facts.vue'
import ActionButton from '../shared/ActionButton.vue'

const props=defineProps({compact:Boolean,layer:String})
const infrared=computed(()=>props.layer==='infrared')
const name=computed(()=>infrared.value?'Infrared':'KAMX')
const status=computed(()=>reading.layer===props.layer?reading.status:'pending')
const message=computed(()=>status.value==='absent'?'No scan at this time.':
 status.value==='failed'?name.value+' map unavailable':
 status.value!=='ready'?'Loading '+name.value+' map…':name.value+' · '+reading.stamp+' UTC')
const rows=computed(()=>{
 const v=reading.value
 return [
  ['Map scan start · UTC',reading.stamp],
  [infrared.value?'Brightness temp.':'Column maximum',infrared.value?(v===127?'—':v+' °C'):(v<=-100?'No echo':v/2+' dBZ')],
  ['Flashes · 10 km / 60 s',reading.flashes],
  ['Model air temp. · 18Z',reading.temperature]
 ]
})
</script>

<template>
 <component :is="compact?'span':'div'" :id="compact?'scan-stamp':'wxdata'" :data-ready="status==='ready'?1:0">
  <template v-if="compact||status!=='ready'">
   <span role="status">{{message}}</span>
   <ActionButton v-if="status==='failed'" data-action="retryScan" class="text-link" icon="RotateCcw" :size="13">Retry</ActionButton>
  </template>
  <p v-else-if="reading.value==null">No scan at this time or location.</p>
  <template v-else>
   <Facts :rows="rows"/>
   <p v-if="infrared">GOES-19 band 13. Cloud tops may appear displaced by parallax.</p>
   <p v-else>Column maximum spans multiple heights and scan times. See the section for the nearest beam.</p>
  </template>
 </component>
</template>

<style>
#scan-stamp{display:inline-flex;align-items:center;gap:7px}
#scan-stamp .text-link{font-size:inherit}
#wxdata [data-action=retryScan]{margin-left:9px}
</style>
