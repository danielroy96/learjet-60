<script setup>
import {fmt,clock} from '../../data.js'
import {flightMarks,both,request,END} from '../../story.js'
import EvidenceBadge from './EvidenceBadge.vue'
import FlightChart from './FlightChart.vue'

const {facts:f,series,utc}=defineProps({facts:Object,series:Object,utc:Boolean})
const zone=utc?'UTC':'EST'
const findings=[
 {kind:'recorded',to:'descent',title:'It fell before it turned',value:fmt(-f.early.dh)+' ft',
  text:'lost in the first '+fmt(f.early.dt)+' seconds, while its direction of travel changed by only '+fmt(f.early.change,1)+'°.'},
 {kind:'modelled',to:'elevator',title:'Elevator parts came off in flight',value:clock(f.release,utc),
  text:'is the closest match, during the descent. Pieces released then land within '+fmt(Math.max(...f.misses.later))+' m of where they were found. From the high point they miss by '+both(f.misses.high,'km')+'.'},
 {kind:'open',to:'cause',title:'The cause is not known',value:'No FDR installed',
  text:'The flight data recorder was no longer installed. The available evidence does not establish the control positions. The NTSB investigation is ongoing.'}
]
const thousands={min:0,max:40000,ticks:[0,10000,20000,30000,40000],format:v=>fmt(v),read:v=>fmt(v)+' ft'}
</script>

<template>
 <div class="eyebrow">Independent analysis · Preliminary evidence</div>
 <h1 id="story-summary">What happened to N722BD</h1>
 <p class="lead">On 1 November 2026 a Learjet 60 with nine people on board fell {{fmt(-f.fall.dh)}} ft in {{fmt(f.fall.dt)}} seconds and crashed near Greenacres, Florida. Everyone on board was killed and two people on the ground had minor injuries. This page follows the flight in order and marks what was recorded, estimated or modelled.</p>
 <div class="story-findings">
  <UCard v-for="c in findings" :key="c.to" variant="subtle" :ui="{root:'story-finding',header:'!border-0 p-4 sm:p-5 !pb-0',body:'p-4 sm:p-5 !pt-3'}">
   <template #header><EvidenceBadge :kind="c.kind"/><h2>{{c.title}}</h2></template>
   <p><strong>{{c.value}}</strong> {{c.text}}</p>
  </UCard>
 </div>
 <UCard variant="subtle" :ui="{body:'p-4 sm:p-5'}">
  <FlightChart title="The last 93 seconds · height in feet" :label="'Satellite-derived height from the climb request to the last position. It rises to '+fmt(f.high.geo)+' feet, then falls to '+fmt(f.last.geo)+' feet.'"
   :series="[{name:'Height',color:'var(--amber)',points:series.flight}]" :range="[request,END]" :y="thousands" :height="310" :marks="flightMarks(f,utc)" :utc="utc"/>
  <p class="story-note">Times are {{zone}}. Radio calls use the NTSB’s clock and heights use a public tracking archive. The two differ by 9.25 seconds at the last position.</p>
 </UCard>
</template>

<style>
.flight-ui .story-findings{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin:26px 0 14px}
.story-finding h2{font-size:16px;line-height:1.35;font-weight:590;letter-spacing:-.01em;margin-top:12px;color:var(--ui-text-highlighted)}
.story-finding p{font-size:13.5px;line-height:1.6;color:var(--ui-text-muted)}
.story-finding strong{display:block;font-size:26px;line-height:1.2;font-weight:560;letter-spacing:-.025em;color:var(--ui-text-highlighted);margin-bottom:5px}
.flight-ui :is(.story-finding p,.story-note){margin-bottom:0}
.flight-ui .story-note{font-size:12px;line-height:1.55;color:var(--ui-text-muted);margin-top:10px}
@media(max-width:820px){.flight-ui .story-findings{grid-template-columns:minmax(0,1fr);gap:10px}}
</style>
