<script setup>
import {computed,ref,toRef} from 'vue'
import {fmt} from '../../data.js'
import {measuredMotion,observerMotion,relativeAngle} from '../../videoProjection.js'
import Segment from '../shared/Segment.vue'
import TextAction from '../shared/TextAction.vue'
import Disclosure from '../shared/Disclosure.vue'
import Reference from '../shared/Reference.vue'

const props=defineProps({data:Object,settings:Object})
const record=props.data['video-screen']
const option=(k,fallback)=>props.settings?toRef(props.settings,k):ref(fallback)
const cut=option('videoCut',160),camera=option('videoView','clip'),level=option('videoLevel',0)
const clip=computed(()=>camera.value==='clip')
const samples=computed(()=>clip.value?measuredMotion(record,cut.value):observerMotion(props.data.rows,camera.value==='south',level.value===1))
const signed=n=>(n<0?'−':'+')+fmt(Math.abs(n),1)+' px'
// Centre each result using one scale for both axes. Preserve image slope
// without implying the displayed pixels are metres or matching video times.
const graph=computed(()=>{
 const {points,dx,dy}=samples.value
 const k=128/Math.max(Math.abs(dx),Math.abs(dy))
 return points.map(({x,y},i)=>({
  x:94+(x-points[0].x-dx/2)*k,y:85+(y-points[0].y-dy/2)*k,
  label:clip.value?'ABCD'[i]:String(i+1)
 }))
})
const outline=computed(()=>graph.value.map(p=>p.x+','+p.y).join(' '))
const cuts=record.cuts.map(c=>measuredMotion(record,c).angle)
const directed=computed(()=>samples.value.dx>0?'right':'left')
</script>

<template>
 <section class="video-motion">
  <h3>Motion across the image</h3>
  <Segment field="screen-view" size="sm" aria-label="Image source" :items="[['clip','WPEC'],['north','North model'],['south','South model']]" :value="camera" @select="camera=$event"/>
  <div class="image-measure">
   <svg viewBox="0 0 188 170" role="img" :aria-label="'Motion down and to the '+directed+' at '+fmt(samples.angle,1)+' degrees below image horizontal'">
    <path v-for="i in 7" :key="i" :d="'M'+(i*22-2)+' 9v152M9 '+(i*22-3)+'h170'" stroke="#263849" stroke-width=".7"/>
    <path :d="'M'+graph[0].x+' '+graph[0].y+'H'+graph[3].x+'V'+graph[3].y" stroke="#a1b3c6" stroke-dasharray="4 3" stroke-width="1.2" fill="none"/>
    <polyline :points="outline" fill="none" :stroke="clip?'#ffbb62':'#86e6ee'" stroke-width="2.4"/>
    <g v-for="p in graph" :key="p.label" :transform="'translate('+p.x+' '+p.y+')'">
     <circle r="4.2" fill="#132536" :stroke="clip?'#ffbb62':'#86e6ee'" stroke-width="2.2"/>
     <text :x="samples.dx>0?-14:14" y="4.5">{{p.label}}</text>
    </g>
   </svg>
   <div aria-live="polite" aria-atomic="true">
    <span>{{clip?'Video copy':'Simulated'}}</span>
    <strong>{{fmt(samples.angle,1)}}°</strong>
    <span>below image horizontal</span>
    <div>Δx {{signed(samples.dx)}}<br>Δy {{signed(samples.dy)}}</div>
   </div>
  </div>
  <template v-if="clip">
   <div class="image-settings"><span>Luma threshold</span>
    <Segment field="luma" size="xs" aria-label="Luma threshold out of 255" :items="record.cuts.map(n=>[n,String(n)])" :value="cut" @select="cut=$event"/>
   </div>
   <p>The aircraft moves down and to the left. Changing the pixel brightness threshold gives {{fmt(Math.min(...cuts),1)}}° to {{fmt(Math.max(...cuts),1)}}°. This range tests contrast alone. One position repeats in the edited sequence. The player times cannot establish speed.</p>
   <Disclosure label="Measurements and uncertainty">
    <p>The WPEC player image was 363 × 645 px. Values are measured from the top left, positive right and down. Each point is the centre of the pixels darker than the selected threshold in a fixed area of sky. The next image touches the crop boundary near the caption and was excluded. Times are player offsets.</p>
    <table>
     <thead><tr><th>Image</th><th>Time (s)</th><th>x (px)</th><th>y (px)</th></tr></thead>
     <tbody><tr v-for="(p,i) in record.samples" :key="p.offset"><td>{{'ABCCD'[i]}}</td><td>{{fmt(p.offset,3)}}</td><td>{{fmt(p.masks[cut].x,1)}}</td><td>{{fmt(p.masks[cut].y,1)}}</td></tr></tbody>
    </table>
    <p>For A to D, the angle below image horizontal is θ = atan2(Δy, |Δx|). Camera motion contributes to both displacements.</p>
    <h4>Effect of the reference point</h4>
    <p>Three patches around roadside poles shift by different amounts. The last column gives the angle after subtracting each patch’s displacement from the aircraft’s displacement.</p>
    <table>
     <thead><tr><th>Patch</th><th>Δx (px)</th><th>Δy (px)</th><th>Angle</th></tr></thead>
     <tbody><tr v-for="p in record.background.patches" :key="p.name"><td>{{p.name}}</td><td>{{p.dx}}</td><td>{{p.dy}}</td><td>{{fmt(relativeAngle(samples,p),1)}}°</td></tr></tbody>
    </table>
    <p>No single patch provides a reliable camera correction. Perspective, tilt and editing remain uncontrolled.</p>
    <Reference href="./data/video-screen.json">Pixel measurements · JSON</Reference>
   </Disclosure>
  </template>
  <template v-else>
   <div class="image-settings"><span>Camera aim</span>
    <Segment field="screen-level" size="xs" aria-label="Simulated camera aim" :items="[[0,'Wide fixed'],[1,'Level']]" :value="level" @select="level=$event"/>
   </div>
   <p>Both cameras show the same modelled 0.36 s segment. The four positions sample the aircraft centre every 0.12 s. Changing the viewing direction changes the apparent slope. The diagram uses a 1,920 × 1,080 px simulation. Its points have no time correspondence with the video. The rendering adjusts the field of view on smaller screens.</p>
   <TextAction class="projection-link" :data-road-projection="camera" :data-level="level">Open {{camera}} observer at last fix</TextAction>
  </template>
 </section>
</template>

<style>
.video-motion .image-measure{display:grid;grid-template-columns:minmax(0,1.12fr) minmax(100px,1fr);align-items:center;background:#0b1724;border:1px solid #2c3b4c;border-radius:10px;gap:10px;margin:13px 0;padding:9px}
.video-motion .image-measure svg{width:100%;max-height:193px}
.video-motion .image-measure text{fill:#edf4ff;text-anchor:middle;font:13px var(--mono)}
.video-motion .image-measure strong{display:block;font:500 clamp(24px,4vw,32px) var(--mono);color:#fff;line-height:1.3}
.video-motion .image-measure span{color:#b3c8dc;font-size:12px;line-height:1.3;display:block}
.video-motion .image-measure div div{font:12px/1.6 var(--mono);margin-top:10px;color:#e1ebf7}
.video-motion .image-settings{display:flex;align-items:center;justify-content:space-between;gap:7px;flex-wrap:wrap;font-size:12px}
.video-motion h4{font-weight:600;color:var(--text);margin-top:14px}
.video-motion table{width:100%;border-collapse:collapse;color:#c9d9ea;text-align:right;font:12px/1.9 var(--mono)}
.video-motion td,.video-motion th{border-block-end:1px solid #35465b;text-align:right}
.video-motion td:first-child,.video-motion th:first-child{text-align:left}
@media(max-width:399px){.video-motion table,.video-motion table th,.video-motion table td{font-size:10.5px;padding-inline:1px}.video-motion .seg button{padding-inline:7px;font-size:11px}.video-motion .image-measure strong{font-size:22px}}
</style>
