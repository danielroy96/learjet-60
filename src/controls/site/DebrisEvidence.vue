<script setup>
import {computed,ref} from 'vue'
import {fitted,fly,launches,outline} from '../../debrisModel.js'
import {fmt} from '../../data.js'
import PanelNote from '../shared/PanelNote.vue'
import Reference from '../shared/Reference.vue'
import Segment from '../shared/Segment.vue'

const {study}=defineProps({study:Object})
// The same launches for every option, so that only the named change shows.
const options=[
 ['main','Reference','Reference',{}],
 ['calm','No wind','No wind',{wind:0}],
 ['even','All directions','Thrown evenly in every direction',{round:1}],
]
const choice=ref('main')
const current=computed(()=>options.find(([id])=>id===choice.value))
const landed=computed(()=>{
 const {wind=1,...change}=current.value[3],o={...fitted,...change}
 return launches(700,o,2611).map(l=>fly(l,{lift:o.lift,wind}).p)
})
const result=computed(()=>study.cases.find(c=>c.name===current.value[2]))
const others=computed(()=>study.cases.filter(c=>c.name!=='Reference'))
const range=key=>{const v=study.fits.map(f=>f[key]);return [Math.min(...v),Math.max(...v)]}
const [from,to]=range('aim')
const points=outline.map(p=>p.map(v=>v.toFixed(0)).join(',')).join(' ')
const method='https://github.com/danielroy96/learjet-60/blob/main/docs/debris-field.md'
</script>

<template>
 <article class="debris-evidence">
  <h3>What the evidence shows</h3>
  <p>The NTSB mapped most of the wreckage inside an outline of about 610 by 360 m that points west from the crater. Its report puts fragments in the canal, on the roadway, at businesses, in a manufactured home community and at a school. Investigators later described debris on roofs and said that most of it was small.</p>
  <p>Aerial video from the days after the accident shows pale fill and broken pavement thrown west, in one broad trail and two narrower ones. A dashcam recorded a low, pale sheet that ran about 39 m west in the first 0.22 s, and a darker plume rising at roughly 50°.</p>
  <h3>A model of how it formed</h3>
  <p>Each sample leaves the crater at contact, slowed by drag and moved by the reported wind and the rising air of the fire. We fitted four numbers to the outline: the direction, the spread, the range of speeds and the typical weight for size.</p>
  <Segment field="debris-case" size="xs" aria-label="Debris model" :items="options.map(([id,label])=>[id,label])" :value="choice" @select="choice=$event"/>
  <svg class="debris-plan" viewBox="-660 -330 800 560" role="img" :aria-label="'Modelled samples and the NTSB outline, north up. '+current[2]">
   <polygon :points="points" fill="#ffb44c24" stroke="#ffb44c" stroke-width="3.5"/>
   <circle v-for="(p,i) in landed" :key="i" :cx="p[0]" :cy="p[2]" r="3" fill="#dfeaf5" opacity=".72"/>
   <circle r="8" fill="#ff654d"/>
   <path d="M-630 200h200" stroke="#fff" stroke-width="4"/><text x="-630" y="188">200 m</text>
   <path d="M110 -250v-52m-14 16l14-18 14 18" stroke="#fff" stroke-width="4" fill="none"/><text x="100" y="-226">N</text>
  </svg>
  <p aria-live="polite"><b>{{fmt(100*result.inside)}}%</b> of the samples land inside the outline. The densest ground that holds 90% of them covers {{fmt(result.hectares,1)}} hectares. Its overlap with the outline is {{fmt(result.overlap,2)}}, where 1 is a perfect match.</p>
  <h3>What the tests suggest</h3>
  <p>The direction of the throw matters most. Four separate fits put its middle between {{fmt(from)}}° and {{fmt(to)}}° true. The last recorded ground track was 289.9°. An even throw in all directions fits far worse. The wind blew the same way and moved a typical sample about 30 m farther west, and the lightest ones by 150 m, but the fit without wind is almost as good.</p>
  <table>
   <thead><tr><th>Change to the model</th><th>Overlap</th><th>Inside</th></tr></thead>
   <tbody>
    <tr><td>Reference</td><td>{{fmt(study.cases[0].overlap,2)}}</td><td>{{fmt(100*study.cases[0].inside)}}%</td></tr>
    <tr v-for="c in others" :key="c.name"><td>{{c.name}}</td><td>{{fmt(c.overlap,2)}}</td><td>{{fmt(100*c.inside)}}%</td></tr>
   </tbody>
  </table>
  <PanelNote>A good match cannot prove this account. The outline shows where most pieces lay, not how many or how heavy. Light pieces shed in the last seconds of flight could also have lengthened the field to the west. The samples are not real parts, and their number, size and colour are illustrative. The fire and smoke are a separate model, matched to a dashcam recording.</PanelNote>
  <p><Reference href="https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=6">NTSB · Figure 4</Reference> · <Reference href="https://www.youtube.com/watch?v=9utTZTQbKz8&t=830">NTSB briefing</Reference> · <Reference href="https://www.youtube.com/watch?v=OFGF2Zkn8jg&t=45">Palm Beach Post aerial video</Reference> · <Reference :href="method">Method and limitations</Reference></p>
 </article>
</template>

<style>
.debris-evidence h3{color:var(--text);margin:18px 0 6px}
.debris-plan{display:block;width:100%;max-height:420px;background:#0e1720;border-radius:8px;margin:10px 0}
.debris-plan text{fill:#fff;font:600 22px var(--mono)}
.debris-evidence table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
.debris-evidence :is(td,th){padding:5px 8px 5px 0;text-align:left;border-bottom:1px solid #2c3d4e}
.debris-evidence :is(td,th):not(:first-child){text-align:right}
</style>
