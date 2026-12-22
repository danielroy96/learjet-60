<script setup>
import {computed,nextTick,onMounted,ref,watch} from 'vue'
import {clamp,clock,fmt,sample,START,END} from '../../data.js'
import ActionButton from '../shared/ActionButton.vue'
import UiIcon from '../shared/UiIcon.vue'
import {lookupTime,recordCells,surfaceRecords,surfaceXY} from './archive.js'

const {state,data,onSeek}=defineProps({state:Object,data:Object,onSeek:Function})
const ground=surfaceRecords(data)
const groundPath=ground.map(p=>surfaceXY(p).map(n=>n.toFixed(1)).join(',')).join(' ')
const zone=state.utc?'UTC':'EST'
const stamp=t=>clock(t,state.utc,true)
const start=sample(data.rows,state.t).t
const modes=[['replay','Flight · '+data.rows.length],['ground','Ground · '+ground.length]]
const archiveCount=data.a9ab17.trace.length.toLocaleString('en-US')

const mode=ref('replay')
const input=ref(stamp(start))
const snap=ref(state.snap)
const scroller=ref(null)
const flight=computed(()=>mode.value==='replay')
const rows=computed(()=>flight.value?data.rows:ground)
const head=computed(()=>flight.value?['GNSS ft','Baro ft','GS kt','Track °','Rate ft/min']:['GS kt','Latitude','Longitude'])
const formatted=computed(()=>recordCells(rows.value,flight.value,state.utc))
const result=computed(()=>lookupTime(input.value,rows.value,state.utc,snap.value||!flight.value))
// Keep the previous marker visible while the next time is incomplete.
const current=computed(previous=>result.value.row??previous)
const marker=computed(()=>surfaceXY(current.value))

function selectMode(id){
 mode.value=id
 input.value=stamp(id==='replay'?start:ground.at(-1).t)
}
function setSnap(value){
 snap.value=value
 state.snap=value
}
function scrollToSelection(){
 const container=scroller.value
 const row=container?.querySelector('tbody').rows[current.value.i]
 if(row)container.scrollTop=row.offsetTop-(container.clientHeight-row.offsetHeight)/2
}
onMounted(()=>nextTick(scrollToSelection))
watch(current,scrollToSelection,{flush:'post'})

function go(t){
 if(t==null)return
 if(!flight.value){input.value=stamp(t);return}
 scroller.value.closest('dialog').close()
 onSeek(clamp(t,START,END))
}
function selectRecord(event){
 const row=event.target.closest('tr')
 if(row)go(rows.value[row.sectionRowIndex].t)
}
</script>

<template>
 <div class="records">
  <div class="records-mode">
   <UFieldGroup role="group" class="seg app-group" aria-label="Record type">
    <ActionButton v-for="[id,label] in modes" :key="id" :data-mode="id" :aria-pressed="id===mode"
     :class="{active:id===mode}" @click="selectMode(id)">{{label}}</ActionButton>
   </UFieldGroup>
   <span>1 Nov 2026 · {{zone}}</span>
  </div>
  <form id="jump" @submit.prevent="go(result.time)">
   <label for="go-time">Time · {{zone}}</label>
   <UInput v-model="input" id="go-time" type="text" spellcheck="false" maxlength="11" placeholder="HH:MM:SS.ss"
    autocomplete="off" class="records-input" :aria-label="'Time · '+zone" aria-describedby="jump-note"
    :aria-invalid="result.time==null" @focus="$event.target.select()"/>
   <UButton type="submit" class="app-action" :disabled="result.time==null">
    {{flight?'Go to time':'Find fix'}} <UiIcon name="ArrowRight" :size="14"/>
   </UButton>
  </form>
  <div id="jump-note" role="status" :class="{error:result.time==null}">{{result.note}}</div>
  <UCheckbox v-if="flight" id="snap" :model-value="snap" class="snap-option" size="sm"
   label="Snap the timeline to recorded fixes while dragging" @update:model-value="setSnap"/>
  <div v-else class="ground-preview">
   <svg viewBox="0 0 170 180" role="img" aria-label="Ground reports at Austin-Bergstrom, north up">
    <path stroke="#314052" d="M10 45h150M10 90h150M10 135h150M42 10v160M85 10v160M128 10v160"/>
    <polyline :points="groundPath" stroke="#ffb454" stroke-width="1.7" stroke-linejoin="round" fill="none"/>
    <path d="M21 135V100" stroke="#b9c7de"/><path d="M21 95l-4 10 4-2 4 2Z" fill="#b9c7de"/>
    <text x="18" y="89">N</text><path d="M14 156v3h43v-3" fill="none" stroke="#b9c7de"/><text x="18" y="153">250 m</text>
    <circle id="ground-mark" :cx="marker[0]" :cy="marker[1]" r="4" fill="#fff" stroke="#18212b" stroke-width="1.6"/>
   </svg>
   <div>
    <h3>Austin · AUS</h3>
    <div id="ground-read">{{stamp(current.t)}} · {{current.gs==null?'Speed unknown':fmt(current.gs,1)+' kt'}}</div>
    <p>Surface reports only. The line joins records in time order. Gaps reach almost 18 minutes.</p>
   </div>
  </div>
  <div ref="scroller" class="records-table">
   <table :aria-label="flight?'Flight records':'Ground records'">
    <thead><tr><th scope="col">{{zone}}</th><th v-for="h in head" :key="h" scope="col">{{h}}</th></tr></thead>
    <tbody @click="selectRecord">
     <tr v-for="row in formatted" :key="row.i" v-memo="[mode,row.i===current.i]" :class="{current:row.i===current.i}">
      <td><button type="button" :data-row="row.i" :aria-current="row.i===current.i?'true':undefined">{{row.time}}</button></td>
      <td v-for="(value,i) in row.cells" :key="i">{{value}}</td>
     </tr>
    </tbody>
   </table>
  </div>
  <div class="records-foot">
   <a href="./data/a9ab17.json" target="_blank" rel="noopener noreferrer">All {{archiveCount}} records · JSON <UiIcon name="ArrowUpRight" :size="14"/></a>
   <ActionButton class="text-link" data-action="csv">Flight · CSV <UiIcon name="Download" :size="14"/></ActionButton>
  </div>
 </div>
</template>

<style>
#jump .records-input{flex:1;min-width:114px}
#jump .records-input input{width:100%}
#jump .records-input input:focus-visible{outline:2px solid var(--amber);outline-offset:-2px}
.records .snap-option [data-slot=label]{cursor:pointer;font:inherit;color:inherit}
</style>
