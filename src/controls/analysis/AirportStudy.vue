<script setup>
import {computed,toRef} from 'vue'
import {clock,fmt} from '../../data.js'
import {arrivalStudy} from '../../acoustics.js'
import Segment from '../shared/Segment.vue'
import ActionButton from '../shared/ActionButton.vue'
import Reference from '../shared/Reference.vue'
import TextAction from '../shared/TextAction.vue'

const props=defineProps({data:Object,settings:Object,utc:Boolean})
const wind=toRef(props.settings,'soundWind'),station=toRef(props.settings,'soundSite')
const file=props.data['airport-replay']
const observation=toRef(props.settings,'soundObs')
const model=computed(()=>arrivalStudy(props.data,wind.value,observation.value))
const selected=computed(()=>model.value.sites.find(s=>s.id===station.value))
const zone=computed(()=>props.utc?'UTC':'EST')
const stamp=t=>clock(t,props.utc)
const rounded=t=>clock(Math.round(t*10)/10,props.utc,true).slice(0,-1)
const rel=t=>stamp(file.reference+t)
const start=file.noiseTable.start,end=file.noiseTable.end
const at=t=>(100*(t-start)/(end-start))+'%'
const ticks=[-30,0,30,60,90,120,150]
const windChoices=computed(()=>[['calm','Calm'],['mean',model.value.record.windKt+' kt'],['gust',model.value.record.gustKt+' kt']])
const obsChoices=computed(()=>[['asos',stamp(file.reference).slice(0,5)+' ASOS'],['metar',stamp(64380).slice(0,5)+' METAR']])
const soundLabel=s=>s.id+', '+fmt(s.distance/1000,1)+' km. '+s.events.length+' displayed events. Estimated arrivals '+rounded(s.track)+' and '+rounded(s.report)+' '+zone.value
</script>

<template>
 <p><strong>No impact time could be identified.</strong> Palm Beach County’s public flight table showed no N722BD entry in 125 successive one-second samples from {{rel(file.flightTable.start)}} to {{rel(file.flightTable.end)}} {{zone}}. Ten noise monitors were listed. The display provides event summaries. It does not establish what produced each sound.</p>
 <div class="ac-layout">
  <div>
   <div class="ac-h"><span>Noise monitor · {{zone}}</span><span>{{rel(start)}} – {{rel(end)}}</span></div>
   <div class="ac-key">
    <span><i class="ac-blank"/>No flight ID</span><span><i class="ac-other"/>Other flight ID</span>
    <span><i class="ac-track"/>From archive time</span><span><i class="ac-official"/>From NTSB time</span>
   </div>
   <div class="ac-axis" aria-hidden="true"><div><span v-for="t in ticks" :key="t" :style="{left:at(t)}">{{rel(t).slice(3)}}</span></div></div>
   <div class="ac-sites" role="group" aria-label="Select a noise monitor">
    <ActionButton v-for="s in model.sites" :key="s.id" :data-sound-site="s.id" :aria-pressed="s.id===station" :aria-label="soundLabel(s)" @click="station=s.id">
     <span>{{s.id}}</span>
     <span class="ac-line" aria-hidden="true">
      <i v-for="tick in ticks" :key="tick" class="ac-grid" :style="{left:at(tick)}"/>
      <i v-for="[a,b,,id] in s.events" :key="a" :class="id?'ac-other':'ac-blank'" :style="{left:at(a),width:(b-a)*100/(end-start)+'%'}"/>
      <i class="ac-track" :style="{left:at(s.track-file.reference)}"/>
      <i class="ac-official" :style="{left:at(s.report-file.reference)}"/>
     </span>
    </ActionButton>
   </div>
   <p class="fine">The axis shows minutes and seconds. Bars span the first and last displayed samples. Both symbols show calculated arrival times for a hypothetical sound emitted at site elevation. Select a monitor for details.</p>
  </div>
  <div>
   <div class="ac-h"><b>{{selected.id}} · {{fmt(selected.distance/1000,1)}} km</b><span>{{fmt(selected.delay,1)}} s travel time</span></div>
   <div class="ac-controls">
    <span>KDJT · {{zone}}</span>
    <Segment field="sound-obs" :items="obsChoices" :value="observation" aria-label="Airport observation" @select="observation=$event"/>
   </div>
   <div class="ac-controls">
    <span>Wind</span>
    <Segment field="sound-wind" :items="windChoices" :value="wind" aria-label="Wind along sound path" @select="wind=$event"/>
   </div>
   <p class="fine">The model applies {{fmt(model.temperature,1)}} °C and <template v-if="model.speed">a {{model.speed}} kt {{wind==='gust'?'gust':'wind'}} from {{String(model.direction).padStart(3,'0')}}°</template><template v-else>calm conditions</template> to the entire path. The airport observations do not measure conditions along the full route.</p>
   <div class="ac-arrivals" aria-live="polite">
    <div><i class="ac-track"/>From archive time <b>{{rounded(selected.track)}}</b></div>
    <div><i class="ac-official"/>From NTSB time <b>{{rounded(selected.report)}}</b></div>
   </div>
   <h3>Public display · {{zone}}</h3>
   <div v-if="selected.events.length" class="ac-rows">
    <div v-for="[a,b,d,id,repeat] in selected.events" :key="a">
     <b>{{rel(a)}} – {{rel(b)}}</b>
     <div>{{id?'Another flight ID':'No flight ID'}} · {{d}} s listed</div>
     <div v-if="repeat!=null&&repeat!==a" class="fine">First seen at {{rel(repeat)}} on a second pass.</div>
    </div>
   </div>
   <p v-else>No event row appeared for this monitor during the sample. This cannot establish that the location was quiet.</p>
   <p class="fine">Event duration and time visible on screen can differ. An event already in progress was missing when replay began later.</p>
  </div>
 </div>
 <p>For each published time at 325 ft, the model adds {{fmt(model.duration,2)}} s to reach site elevation and the calculated sound travel time. A 52 s event at NMS01 spans the later estimate. Other stations show no corresponding sequence. The display lacks a verified source, synchronized waveform and calibrated timing for this comparison.</p>
 <p class="fine"><TextAction data-study="gap">Ground projection</TextAction> · <Reference :href="file.source">PublicVue</Reference> · <Reference href="./data/airport-replay.json">Display observations</Reference> · <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/airport-replay.md">Methods and limitations</Reference></p>
</template>

<style>
#airport-test{container-type:inline-size;--ac-offset:72px}
.ac-layout{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(302px,1fr);align-items:start;gap:30px;margin:20px 0 12px}
.ac-h,.ac-controls,.ac-key,.ac-key span,.ac-arrivals>div{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.ac-h,.ac-controls,.ac-rows,.ac-key,.ac-arrivals{font-size:13px;color:#c3d2e2}
.ac-h{line-height:1.5;padding-bottom:8px;border-bottom:1px solid var(--edge);font:13px var(--mono)}
.ac-h b{color:var(--text)}
.ac-key{font-size:12px;gap:8px 15px;justify-content:flex-start;margin:14px 0 16px}
.ac-layout i{display:inline-block;flex-shrink:0}
.ac-blank,.ac-other{height:14px;width:16px;border-radius:2px}
.ac-blank{background:#708499}
.ac-other{background:repeating-linear-gradient(135deg,#798ca1,#798ca1 2px,#303e50 2px,#303e50 4px)}
.ac-track,.ac-official{width:10px;height:10px;box-shadow:0 0 0 1.5px #111923;z-index:1}
.ac-track{background:var(--cyan);border-radius:50%}
.ac-official{background:var(--amber);transform:rotate(45deg)}
.ac-axis{font:11px var(--mono);color:#a1b3c7;height:20px;margin-left:var(--ac-offset)}
.ac-axis>div{position:relative;margin-right:8px}
.ac-axis span{position:absolute;transform:translateX(-50%)}
#airport-test .ac-sites button{width:100%;display:grid;grid-template-columns:var(--ac-offset) minmax(0,1fr);padding:0 7px 0 0;gap:0;font:12px var(--mono);height:34px;border-left:2px solid transparent;border-radius:0;border-bottom:1px solid var(--edge);text-align:left}
#airport-test .ac-sites button>span:first-child{padding-left:7px}
#airport-test .ac-sites button:hover{background:#1b2736}
#airport-test .ac-sites button[aria-pressed=true]{background:#252621;border-left-color:var(--amber);color:var(--amber)}
.ac-line{position:relative;height:34px}
.ac-line i{position:absolute;top:10px}
.ac-line .ac-grid{width:1px;top:0;bottom:0;background:#2b3b4a}
.ac-line .ac-track,.ac-line .ac-official{margin-left:-5px;top:12px}
.ac-controls{margin:14px 0 6px}
.ac-controls>span{font-size:12px;color:#b0c3d7}
.ac-arrivals>div{padding:9px 0;border-top:1px solid var(--edge);justify-content:start}
.ac-arrivals b{margin-left:auto;font:13px var(--mono);color:var(--text)}
#airport-test .ac-layout h3{margin:12px 0}
.ac-rows>div{padding:8px 0;border-top:1px solid var(--edge);line-height:1.6}
.ac-rows b{color:var(--text);font:13px var(--mono)}
@container(max-width:801px){
 .ac-layout{grid-template-columns:minmax(0,1fr);gap:12px}
}
@container(max-width:465px){
 .ac-axis span:nth-child(odd){display:none}
 .ac-h{font-size:12px}
 .ac-key{display:grid;grid-template-columns:auto auto;font-size:11px;gap:8px 10px}
 .ac-key span{justify-content:flex-start}
 .ac-key .ac-other,.ac-key .ac-blank{width:11px;height:11px}
 .ac-layout{--ac-offset:58px}
 #airport-test .ac-sites button>span:first-child{padding-left:4px}
 #airport-test .ac-sites button{font-size:11px;height:38px}
 .ac-arrivals>div{font-size:12px}
 .ac-line .ac-track,.ac-line .ac-official{width:8px;height:8px;margin-left:-4px}
 .ac-line .ac-track{top:8px}
 .ac-line .ac-official{top:18px}
}
</style>
