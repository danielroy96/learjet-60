<script setup>
import {computed,ref,toRef,onMounted,onUnmounted,watch} from 'vue'
import {mapFrame} from '../../comparePaths.js'
import {clock,fmt,clamp} from '../../data.js'
import {recoveryModes as modes} from '../../recoveryView.js'
import {recoveryState} from '../../recoveryReplay.js'
import ActionButton from '../shared/ActionButton.vue'
import ReplayRange from '../shared/ReplayRange.vue'
import Segment from '../shared/Segment.vue'

const props=defineProps({model:Object,extent:Object,bounds:Array,utc:Boolean,id:String,settings:Object,initialAt:Number})
const m=computed(()=>props.model)
const zoom=computed(()=>Number(view.value)||0)
const map=computed(()=>mapFrame(zoom.value||1,!!zoom.value,props.bounds,props.extent))
const colors=['#7ce2ef','#f5a6c9']
const assembled='#ffd07c'
const view=toRef(props.settings,props.id+'View')
const timeField=props.id+'At'
const defaultTime=props.id==='split'?props.initialAt:m.value.start+65
const t=ref(clamp(props.settings[timeField]??defaultTime,m.value.start,m.value.stop))
// Snapshots read the current clock synchronously on a click or a completed
// scrub. The URL itself is never rewritten on individual animation frames.
watch(t,time=>{
 // Contact times from the staged model can fall between milliseconds.
 const contact=m.value.children.some(c=>c.touch===time)
 props.settings[timeField]=(contact?Math.ceil(time*1000-1e-6):Math.round(time*1000))/1000
},{flush:'sync'})
const current=computed(()=>recoveryState(m.value,t.value))
const stamp=time=>clock(time,props.utc,true)+(props.utc?' UTC':' EST')
const start=computed(()=>m.value.parent[0]||m.value.children[0].path[0])
const end=computed(()=>Math.ceil((m.value.stop-m.value.start)/60)*60)
const xt=seconds=>70+seconds/end.value*598
const yh=h=>480-h/12000*428
const horizontal=computed(()=>view.value!=='height')
const point=([dt,x,y,h])=>(horizontal.value?[map.value.x(x),map.value.y(y)]:[xt(dt+m.value.release-m.value.start),yh(h)]).map(n=>n.toFixed(2)).join(',')
const marker=p=>'translate('+point(p)+')'
const line=path=>path.map(point).join(' ')
const layers=computed(()=>{
 const a=m.value.children.map((p,i)=>({id:p.id,path:p.path,color:colors[i]}))
 if(m.value.parent.length)a.unshift({id:0,path:m.value.parent,color:assembled})
 return a.map(p=>({...p,line:line(p.path)}))
})
const trails=computed(()=>layers.value.map(layer=>{
 const pos=layer.id?current.value.parts.find(p=>p.id===layer.id).pos:
  current.value.t>=m.value.split?layer.path.at(-1):current.value.parent
 return {...layer,trail:pos?line([...layer.path.filter(p=>p[0]<pos[0]),pos]):'',
  dot:pos&&(layer.id||current.value.parent)?marker(pos):null}
}))
const marks=computed(()=>{
 const a=m.value
 return [['Release',a.release],...(a.lift?[['Glide',a.lift]]:[]),
  ...(a.parent.length?[['Split',a.split]]:[]),
  ...(a.liftEnd?[['Lift ends',a.liftEnd]]:[]),
  ...a.children.map(c=>['Group '+c.id+' down',c.touch]).sort((p,q)=>p[1]-q[1])]
})
const play=ref(false),host=ref()
let frame,last,details
function pause(){
 play.value=false
 cancelAnimationFrame(frame)
}
function move(time){
 pause()
 t.value=clamp(time,m.value.start,m.value.stop)
}
function tick(now){
 if(!play.value)return
 t.value=Math.min(m.value.end,t.value+Math.min(150,now-last)*.02)
 last=now
 if(t.value>=m.value.end)pause()
 else frame=requestAnimationFrame(tick)
}
function toggle(){
 if(play.value)return pause()
 if(t.value>=m.value.end)t.value=m.value.start
 play.value=true
 last=performance.now()
 frame=requestAnimationFrame(tick)
}
function onToggle(){if(!details.open)pause()}
onMounted(()=>{
 details=host.value.closest('details')
 details.addEventListener('toggle',onToggle)
 document.addEventListener('visibilitychange',pause)
})
onUnmounted(()=>{
 pause()
 details.removeEventListener('toggle',onToggle)
 document.removeEventListener('visibilitychange',pause)
})
watch(m,()=>move(t.value))
</script>

<template>
 <section ref="host" class="recovery-play" :id="id+'-replay'" aria-label="Fragment trajectories">
  <div class="recovery-head">
   <Segment :items="modes" :value="view" :field="id+'-view'" aria-label="Trajectory projection" @select="view=$event"/>
   <time>{{stamp(current.t)}}</time>
  </div>
  <div class="recovery-canvas">
   <svg viewBox="0 0 700 530" role="img" :aria-label="horizontal?'Modelled paths from release to ground, north up. Crosses indicate recovery markers.':'Height above the site plotted against elapsed minutes. The lines below give the current heights.'">
    <g v-if="horizontal">
     <image :href="map.image.href" :x="map.image.x" :y="map.image.y" :width="map.image.w" :height="map.image.h" preserveAspectRatio="none" opacity=".52"/>
     <g transform="translate(30 491)"><path :d="'M0 -7V7M0 0h'+map.px*(zoom?100:2000)+'v7v-14'" stroke="white" stroke-width="3" fill="none"/><text y="-15">{{zoom?'100 m':'2 km'}}</text></g>
     <g transform="translate(664 40)"><path d="M0 -20L-10 9 0 4 10 9Z" fill="white"/><text y="36" text-anchor="middle">N</text></g>
    </g>
    <g v-else>
     <g v-for="km in [0,3,6,9,12]" :key="km" :transform="'translate(70 '+yh(km*1000)+')'">
      <text x="-14" y="6" text-anchor="end">{{km}}</text><path d="M0 0H598" stroke="#425267"/>
     </g>
     <text x="20" y="27">km</text>
     <g v-for="n in [0,.25,.5,.75,1]" :key="n" :transform="'translate('+xt(n*end)+' 480)'">
      <path d="M0 0V-428" stroke="#425267" stroke-dasharray="4 7"/>
      <text y="32" text-anchor="middle">{{fmt(n*end/60,n*end%60?2:0)}}</text>
     </g>
     <text x="667" y="30" text-anchor="end">Minutes from high point</text>
     <path :d="'M'+xt(current.t-m.start)+' 52v428'" stroke="#fff" stroke-width="2"/>
    </g>
    <g v-for="layer in trails" :key="layer.id" fill="none" :stroke="layer.color" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
     <polyline :points="layer.line" opacity=".54" stroke-dasharray="5 10"/>
     <polyline :points="layer.trail"/>
    </g>
    <g :transform="marker(start)">
     <circle r="8" stroke="#fff" stroke-width="3" fill="#0d1a28"/>
     <text x="18" y="-12">Release</text>
    </g>
    <g v-if="m.parent.length" :transform="marker(m.parent.at(-1))">
     <path d="M0 -10L10 0 0 10 -10 0Z" fill="#13212e" :stroke="assembled" stroke-width="4"/>
     <text x="0" y="-23" text-anchor="middle">Split</text>
    </g>
    <g v-if="horizontal">
     <g v-for="([east,north],i) in m.targets" :key="i" :transform="marker([0,east,north,0])">
      <circle :r="zoom?35*map.px:15" stroke="#fff" fill="#101b27" fill-opacity=".6" stroke-width="3"/>
      <path d="M-8 0H8 M0 -8V8" fill="none" stroke="#fff" stroke-width="3"/>
      <text :x="i?-36:36" :y="i?24:4" :text-anchor="i?'end':'start'">Site {{i?5:1}}</text>
     </g>
    </g>
    <template v-for="layer in trails" :key="'dot'+layer.id">
     <circle v-if="layer.dot" :transform="layer.dot" r="10" :fill="layer.color" stroke="#0c1622" stroke-width="3"/>
    </template>
   </svg>
   <small v-if="horizontal">USGS / USDA · NAIP</small>
  </div>
  <div class="recovery-bar">
   <ActionButton :icon="play?'Pause':'Play'" :aria-label="play?'Pause model':'Play model at 20 times speed'" :data-animate="id" @click="toggle">20×</ActionButton>
   <ReplayRange :id="id+'-clock'" :min="0" :max="Math.ceil((m.stop-m.start)*1000)" :value="Math.round((current.t-m.start)*1000)" :label="'Elapsed time, '+id+' model'" :aria-valuetext="stamp(current.t)" @update:value="move(m.start+$event/1000)"/>
  </div>
  <UFieldGroup class="recovery-jumps" role="group" aria-label="Model events">
   <ActionButton v-for="[label,time] in marks" :key="label" :title="stamp(time)" :data-recovery-event="label" :aria-current="Math.abs(time-current.t)<.001?'time':undefined" @click="move(time)">{{label}}</ActionButton>
  </UFieldGroup>
  <div class="recovery-state">
   <span>{{current.phase}}</span>
   <b v-if="current.parent">{{fmt(current.parent[3])}} m</b>
   <template v-else>
    <span v-for="(p,i) in current.parts" :key="p.id" :style="{color:colors[i]}">{{p.id}} · {{p.pos?fmt(p.pos[3])+' m':'Attached'}}</span>
   </template>
  </div>
  <slot name="moment" :time="current.t"/>
  <div v-if="zoom" class="recovery-caption">Site {{zoom}} · 1 km across. The circle represents the printed marker (about 35 m radius). Paths outside this area are clipped.</div>
  <div class="recovery-caption">Height above the site · Dashed lines show remaining paths<span v-if="horizontal"> · ⊕ Recovery point</span></div>
 </section>
</template>

<style>
.recovery-play{min-width:0;background:#0a121c;border:1px solid #2a3a4b;border-radius:10px;overflow:hidden}
.recovery-head,.recovery-bar,.recovery-state,.recovery-jumps{display:flex;align-items:center;gap:7px 11px;padding:10px 12px}
.recovery-head{flex-wrap:wrap;justify-content:space-between}
.recovery-head time,.recovery-state{font:12px var(--mono)}
.recovery-head time{color:var(--cyan)}
.report .recovery-head .seg{margin:0}
.report .recovery-head .seg button{padding:0 9px;height:26px}
.recovery-canvas{position:relative;background:#111c29}
.recovery-canvas svg{display:block;width:100%}
.recovery-canvas text{fill:white;stroke:#0e1825;stroke-width:6px;paint-order:stroke;font:500 21px 'Inter Variable',sans-serif}
.recovery-canvas small{background:#101927df;position:absolute;top:6px;left:6px;color:#c3d4e3;padding:1px 4px;font-size:10px}
.recovery-bar .app-action,.recovery-jumps .app-action{flex:none;color:var(--amber);background:#1b2b3c;border-radius:6px;font-size:12px;padding:6px 9px}
.recovery-bar .replay-range{min-width:0}
.recovery-jumps{padding-top:0;gap:5px;flex-wrap:wrap}
.recovery-jumps .app-action{flex:auto;font-size:11px;color:#d3deeb}
.recovery-jumps .app-action[aria-current]{color:#ffcb8d;background:#3b2f25}
.recovery-jumps .app-action:hover,.recovery-bar .app-action:hover{background:#34475c}
.recovery-state{border-top:1px solid #243342;flex-wrap:wrap;justify-content:space-between;color:var(--amber)}
.recovery-caption{font-size:11px;color:#a6b9c9;padding:0 12px 10px;line-height:1.5}
.recovery-layout{display:grid;grid-template-columns:1.14fr 1fr;gap:18px;align-items:start}
.recovery-layout>section{min-width:0}
.recovery-options{display:grid;gap:5px;grid-template-columns:1fr repeat(2,minmax(74px,.44fr));align-items:center;font-size:12px;text-align:right;color:#aec1d4}
.recovery-options>*:first-child{text-align:left}
.recovery-options .app-action{grid-column:1/-1;display:grid;grid-template-columns:subgrid;gap:inherit;padding:11px 0;border-radius:6px;background:#182634;color:#d7e3ef;white-space:normal;text-align:right;font:12px var(--mono);box-shadow:inset 0 0 0 1px #344556}
.recovery-options .app-action>span:first-child{padding-left:10px;font:500 12px 'Inter Variable',sans-serif;text-align:left}
.recovery-options .app-action>span:last-child{padding-right:10px}
.recovery-options .app-action:hover{background:#20364a}
.recovery-options .app-action[aria-pressed=true]{background:#1b303c;box-shadow:inset 0 0 0 1px #7ce2ef}
.recovery-options span:nth-child(2){color:#7ce2ef}
.recovery-options span:nth-child(3){color:#f5a6c9;padding-right:9px}
.recovery-options .app-action span{justify-self:stretch}
.recovery-options .app-action[aria-pressed=true] span:first-child{color:white}
.report article .recovery-layout .fine{font-size:12px}
.recovery-meta{border-block:1px solid #2c3b4c;margin:12px 0 8px;padding:7px 0}
.recovery-meta div{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:4px;padding:5px 0;color:#b4c9d7;font-size:12px}
.recovery-meta b{font:12px var(--mono)}
@media(max-width:850px){.recovery-layout{grid-template-columns:1fr}.recovery-play{max-width:590px;width:100%;margin:auto}}
@media(max-width:510px){
 .recovery-canvas text{font-size:25px}
 .recovery-head,.recovery-state,.recovery-bar,.recovery-jumps{padding-left:8px;padding-right:8px}
 .recovery-head time{font-size:11px}
 .report .recovery-head .seg{width:100%}
 .report .recovery-head .seg button{padding:0 4px;flex:auto;font-size:11px}
 .recovery-options{grid-template-columns:1fr 66px 72px}
 .recovery-options .app-action{font-size:11px}
 .recovery-options .app-action>span:first-child{font-size:11px;padding-left:7px}
 .recovery-options .app-action>span:last-child{padding-right:7px}
 .recovery-state span:first-child{width:100%}
}
</style>
