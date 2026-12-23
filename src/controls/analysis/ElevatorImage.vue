<script setup>
import {computed} from 'vue'
import {fmt} from '../../data.js'
import atlas from '../site/elevator-image.png'
import ActionButton from '../shared/ActionButton.vue'
import Segment from '../shared/Segment.vue'
import TextAction from '../shared/TextAction.vue'
import Reference from '../shared/Reference.vue'
import PanelNote from '../shared/PanelNote.vue'

const {record,settings:s}=defineProps({record:Object,settings:Object})
const column=computed(()=>record.views.findIndex(v=>v.south===s.imageSouth&&v.level===s.imageLevel&&v.roll===s.imageRoll))
const row=computed(()=>record.shutter.indexOf(s.imageShutter))
const view=computed(()=>record.views[column.value])
const frame=computed(()=>view.value.frames[row.value])
const position=computed(()=>({
 backgroundPosition:column.value*100/(record.views.length-1)+'% '+row.value*100/(record.shutter.length-1)+'%',
 backgroundSize:record.views.length*100+'% '+record.shutter.length*100+'%',
 aspectRatio:(record.width*3)+' / '+record.height,backgroundImage:'url("'+atlas+'")'
}))
const exposures=record.shutter.map(n=>n?'1/'+n+' s':'Instant')
const peak=f=>fmt(f.peak*100,1)
const shifts=computed(()=>{
 const p=[frame.value.peak,...frame.value.shiftedPeaks]
 return [Math.min(...p),Math.max(...p)].map(x=>fmt(x*100,2))
})
const selection=computed(()=>[
 s.imageSouth?'South':'North',s.imageLevel?'level':'fixed',s.imageRoll?'modelled bank':'no bank',exposures[row.value]
].join(' · '))
const total=computed(()=>fmt(100*frame.value.loss/frame.value.area,2))
</script>

<template>
 <section class="outline-study">
  <PanelNote>Simulation only. The aircraft, lens and exposure are model inputs. The public recordings cannot be matched to these settings. This test asks how much of the outline two sections of the left elevator could occupy.</PanelNote>
  <div class="outline-grid">
   <div>
    <h3>Aircraft outline at the same instant</h3>
    <p>The first view retains both sections. The second omits the middle and outboard sections, recovery groups 1 and 5. All other parts remain in place in both tests.</p>
    <div class="outline-options">
     <div><span>Observer</span><Segment field="image-south" size="sm" aria-label="Model observer" :items="[[false,'North'],[true,'South']]" :value="s.imageSouth" @select="s.imageSouth=$event"/></div>
     <div><span>Aim</span><Segment field="image-level" size="sm" aria-label="Camera aim" :items="[[false,'Fixed'],[true,'Level']]" :value="s.imageLevel" @select="s.imageLevel=$event"/></div>
     <div><span>Bank</span><Segment field="image-roll" size="sm" aria-label="Assumed bank" :items="[[false,'0°'],[true,fmt(record.views[1].bank)+'°']]" :value="s.imageRoll" @select="s.imageRoll=$event"/></div>
    </div>
    <figure>
     <div class="outline-images" :style="position" role="img" :aria-label="selection+'. Removing both sections reduces silhouette area by '+total+' percent. Largest change in a pixel is '+peak(frame)+' percentage points.'"></div>
     <figcaption><span>Fitted</span><span>Removed</span><span>Change · 2×</span></figcaption>
    </figure>
    <p>Amber marks pixels where coverage changes by at least one percentage point. The third view magnifies the tail region. The highlighted area includes motion during exposure.</p>
    <TextAction :data-road-projection="s.imageSouth?'south':'north'" :data-level="Number(s.imageLevel)" :data-image-roll="Number(s.imageRoll)" icon="Eye">Open this camera in the 3D replay</TextAction>
   </div>
   <div>
    <h3>Effect of exposure time</h3>
    <p>Select an exposure. Travel is the movement of the model centre on the image. Peak change is the largest change in the fraction of one pixel covered by the aircraft, in percentage points (pp).</p>
    <div class="exposure-list" role="group" aria-label="Simulated exposure time">
     <div class="exposure-row"><span>Exposure</span><span>Travel</span><span>Peak change</span></div>
     <ActionButton v-for="(f,i) in view.frames" :key="i" class="exposure-row" :data-shutter="record.shutter[i]" :aria-pressed="row===i" @click="s.imageShutter=record.shutter[i]">
      <span>{{exposures[i]}}</span><span>{{fmt(f.travel,1)}} px</span>
      <span><i :style="{width:(100*f.peak)+'%'}"/><b>{{peak(f)}} pp</b></span>
     </ActionButton>
    </div>
    <div aria-live="polite" aria-atomic="true" class="outline-metrics">
     <span>{{selection}}</span>
     <p>Removal reduces the projected area by <strong>{{fmt(frame.loss,2)}} px²</strong> out of {{fmt(frame.area,1)}} px² ({{total}}%). Across four pixel grid alignments, peak change ranges from {{shifts[0]}} to {{shifts[1]}} pp.</p>
    </div>
    <p>A longer exposure can spread the same difference across more pixels. The test measures coverage in an ideal silhouette. It gives no probability of detection in a recording.</p>
   </div>
  </div>
  <h3>Interpretation</h3>
  <p>Across all 40 model cases, the two sections changed less than 1% of the projected area. Even with both wings fitted, their visibility changes with bank and viewing direction. A blurred outline cannot establish whether the elevator sections were attached in an earlier part of the flight. The wreckage evidence establishes pre-impact separation of part of the left elevator. Its timing relative to the initial loss of control remains unresolved.</p>
  <p>The exposures are centred 0.18 s after the final archived fix. The 1,920 × 1,080 px model uses a fixed camera, a uniform background and an opaque airframe. The bank options are illustrative. The 3D replay uses the selected fragment scenario and may omit other panels.</p>
  <div class="paper-actions"><TextAction data-study="video">Compare video measurements</TextAction><TextAction data-study="elevator">Review the sequence</TextAction></div>
  <p><Reference href="./data/elevator-image.json">Image calculations · JSON</Reference> · <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/elevator-image.md">Method and assumptions</Reference> · <Reference href="https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=6">NTSB recovery map</Reference></p>
 </section>
</template>

<style>
.outline-study .outline-grid{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:0 32px}
.outline-study h3{color:var(--text);font-size:16px;margin:18px 0 8px}
.outline-options{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:14px 0 12px}
.outline-options>div>span{display:block;color:#b4cadd;font-size:12px;margin:0 0 4px}
.outline-study figure{margin:14px auto 0;max-width:528px;background:#0b1724;border:1px solid #34465a;border-radius:10px;overflow:hidden}
.outline-study figcaption{display:grid;grid-template-columns:repeat(3,1fr);color:#d3e3f0;text-align:center;font:12px var(--mono);margin:0;padding:8px 0 10px}
.outline-study figcaption span:last-child{color:var(--amber)}
.outline-images{position:relative;image-rendering:pixelated;background-repeat:no-repeat}
.outline-images::after{content:"";position:absolute;inset:0 33.3333%;border-inline:1px solid #2b4056}
.outline-study .exposure-list{margin:18px 0 12px;font:13px/1.5 var(--mono)}
.outline-study .exposure-row{display:grid;grid-template-columns:25% 24% 1fr;gap:0;align-items:center;width:100%;padding:8px 10px;min-height:41px;font:inherit;color:#d8e6f5;background:none;border-radius:7px;border:1px solid transparent;text-align:start}
.outline-study .exposure-row>span:nth-child(2){text-align:right;padding-inline-end:18px}
.outline-study .exposure-row>span:last-child{position:relative;text-align:right}
.outline-study .exposure-row i{position:absolute;left:0;top:0;bottom:0;background:#7be1f63b;border-right:2px solid #70d9eb}
.outline-study .exposure-row b{position:relative;font-weight:500;color:white;text-shadow:0 1px 4px #162534}
.outline-study div.exposure-row{min-height:0;padding-block:4px;font:12px 'Inter Variable',sans-serif;color:#adc2d8}
.outline-study button.exposure-row:hover{background:#213244}
.outline-study .exposure-row[aria-pressed=true]{background:#f9b55212;border-color:#966836;color:#ffcf8e}
.outline-study .exposure-row[aria-pressed=true] i{background:#f9b55240;border-color:var(--amber)}
.outline-metrics{background:#0d1b2b;padding:12px 15px;border-radius:9px;border:1px solid #36495d}
.outline-study .outline-metrics p{color:#e2edf8;margin:6px 0 0}
.outline-metrics>span{color:var(--cyan);font:500 12px var(--mono)}
.outline-study .link-action{white-space:normal}
@media(max-width:900px){.outline-study .outline-grid{grid-template-columns:minmax(0,1fr)}}
@media(max-width:490px){
 .outline-study .outline-options{display:grid;grid-template-columns:1fr;gap:6px}
 .outline-options>div{display:flex;align-items:center;justify-content:space-between}
 .outline-options>div>span{margin-bottom:0}
 .outline-study figcaption{font-size:10px}
 .outline-study .exposure-row{font-size:11.5px;min-height:38px;padding-inline:5px}
 .outline-study .exposure-row>span:nth-child(2){padding-inline-end:7px}
}
</style>
