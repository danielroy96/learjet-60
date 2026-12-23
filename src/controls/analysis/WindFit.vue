<script setup>
import {computed,ref,shallowRef,toRef,watch,onMounted,onUnmounted} from 'vue'
import {clock,clamp,fmt} from '../../data.js'
import {windNames,windColors,windEvents,windPath,worst,earlierMarkers,missAt,byWind,windTrails,trailAt,windFrame,fetchWindPaths} from '../../windComparison.js'
import ActionButton from '../shared/ActionButton.vue'
import ReplayRange from '../shared/ReplayRange.vue'
import Segment from '../shared/Segment.vue'
import Reference from '../shared/Reference.vue'
import TextAction from '../shared/TextAction.vue'

const props=defineProps({file:Object,markers:Array,bounds:Array,utc:Boolean,settings:Object})
const {file}=props
const name=toRef(props.settings,'windCase'),limit=toRef(props.settings,'windLimit')
const minimum=toRef(props.settings,'windMinimum'),view=toRef(props.settings,'windView')
const elapsed=toRef(props.settings,'windElapsed')
const limits=[[60,'60 s'],[165,'165 s'],[4500,'All durations']]
const floors=[[.25,'0.25 m/s'],[10,'10 m/s']]
const regions=[['map','Whole path'],['1','Site 1'],['5','Site 5']]
const markers=toRef(props.settings,'windMarkers')
const methods=[['registered','Aerial fit'],['fixed','Fixed scale']]
const earlier=earlierMarkers(props.markers)
const targets=computed(()=>markers.value==='fixed'?earlier:file.targets)
const other=computed(()=>markers.value==='fixed'?file.targets:earlier)
const zone=computed(()=>props.utc?'UTC':'EST')
const stamp=t=>clock(t,props.utc,true)
const records=computed(()=>file.records.map(r=>{
 const c=r.cases[file.floors.indexOf(minimum.value)][file.caps.indexOf(limit.value)]
 return {r,c,score:missAt(c,targets.value)}
}))
const selected=computed(()=>records.value.find(d=>d.r.name===name.value))
const record=computed(()=>selected.value.r)
const trial=computed(()=>selected.value.c)
const max=computed(()=>Math.ceil(Math.max(...records.value.map(v=>v.score))/500)*500)
const smallest=computed(()=>records.value.reduce((a,b)=>b.score<a.score?b:a))
const field=computed(()=>windNames.map((label,i)=>({
 label,color:windColors[i],miss:trial.value.pair.map((p,g)=>byWind(p,targets.value[g],i))
})))
const fixed=computed(()=>trial.value.grid.map((error,i)=>({delay:file.delays[i],error})))
const seconds=v=>v>0&&v<.005?'under 0.01 s':fmt(v,2)+' s'
const flightLimit=computed(()=>Math.max(...trial.value.pair.flatMap(p=>p.fall)))
const now=computed(()=>clamp(elapsed.value??flightLimit.value,0,flightLimit.value))
const stampNow=computed(()=>stamp(record.value.t+now.value)+' '+zone.value)
const paths=shallowRef(null),failed=ref(false),host=ref(null),playing=ref(false)
const stored=new Map()
let request=0,details,frame,previous
const trails=computed(()=>paths.value?windTrails(trial.value,paths.value):[])
const chart=computed(()=>paths.value?windFrame(props.bounds,file.targets,trails.value,view.value,earlier):null)
const x=v=>chart.value.x(v).toFixed(2),y=v=>chart.value.y(v).toFixed(2)
const xy=p=>x(p[1])+','+y(p[2])
const pathLine=path=>path.map(xy).join(' ')
const layout=computed(()=>chart.value?.group.map(d=>({...d,line:pathLine(d.path)}))??[])
const current=computed(()=>layout.value.map(d=>{
 const p=trailAt(d,now.value)
 return {...d,pos:p.pos,travelled:pathLine(p.trail),down:p.down}
}))
const nearby=computed(()=>targets.value.map(([e,n],i)=>({i,e,n,old:other.value[i]})).filter(t=>view.value==='map'||t.i===chart.value?.site))
const heights=computed(()=>[0,1].map(g=>{
 const z=trails.value.filter(v=>v.g===g).map(v=>Math.round(trailAt(v,now.value).pos[3]))
 return Math.min(...z)===Math.max(...z)?fmt(z[0])+' m':fmt(Math.min(...z))+'–'+fmt(Math.max(...z))+' m'
}))
const liftEnd=computed(()=>Math.min(flightLimit.value,trial.value.delay+Math.max(...trial.value.pair.flatMap(p=>p.lift))))
const startLabel=computed(()=>now.value===0?'At release':now.value>=flightLimit.value?'All on ground':'+'+seconds(now.value))

function stop(){
 playing.value=false
 cancelAnimationFrame(frame)
}
function jump(v){
 stop()
 elapsed.value=v>=flightLimit.value?null:Math.max(0,Number(v.toFixed(3)))
}
function next(t){
 if(!playing.value)return
 const v=now.value+Math.min(150,t-previous)*.02
 previous=t
 if(v>=flightLimit.value){jump(flightLimit.value);host.value.dispatchEvent(new Event('change',{bubbles:true}));return}
 elapsed.value=Number(v.toFixed(3))
 frame=requestAnimationFrame(next)
}
function toggle(){
 if(playing.value)return stop()
 if(now.value>=flightLimit.value)jump(0)
 playing.value=true
 previous=performance.now()
 frame=requestAnimationFrame(next)
}
async function load(){
 stop()
 const token=++request,r=record.value
 failed.value=false
 paths.value=stored.get(r.name)??null
 if(paths.value||!details?.open)return
 try{
  const data=await fetchWindPaths(r)
  stored.set(r.name,data)
  if(token===request)paths.value=data
 }catch{if(token===request)failed.value=true}
}
function onToggle(){if(details.open)load();else stop()}
watch(name,load,{flush:'sync'})
watch([minimum,limit,name],()=>jump(now.value),{flush:'sync'})
onMounted(()=>{
 details=host.value.closest('details')
 details.addEventListener('toggle',onToggle)
 document.addEventListener('visibilitychange',stop)
 if(details.open)load()
})
onUnmounted(()=>{
 stop()
 ++request
 details.removeEventListener('toggle',onToggle)
 document.removeEventListener('visibilitychange',stop)
})
</script>

<template>
 <div ref="host" class="wind-fit">
  <p>Limiting lift to 60 s favoured release during the descent. Allowing longer glides with a 0.25 m/s minimum horizontal airspeed placed the three lowest scores within 51 m of each other. The choice of map scale changed their order.</p>
  <p>Each row tests a release time. For that row, the middle section and the outboard group each keep the same physical properties and lift schedule in all three wind fields. The score is the largest of the six distances from calculated landing to mapped recovery. A smaller score indicates closer agreement.</p>
  <div class="wf-conditions">
   <div>Figure 4 recovery markers
    <Segment :items="methods" :value="markers" field="wind-markers" aria-label="Mapping of recovery locations" @select="markers=$event"/>
   </div>
   <div>Maximum time under lift
    <Segment :items="limits" :value="limit" field="wind-limit" aria-label="Maximum time under lift" @select="limit=$event"/>
   </div>
   <div>Minimum horizontal airspeed during lift
    <Segment :items="floors" :value="minimum" field="wind-minimum" aria-label="Minimum horizontal airspeed during lift" @select="minimum=$event"/>
   </div>
  </div>
  <div class="recovery-layout">
   <div class="wf-scores">
    <div class="wf-heading"><span>Assumed release · {{zone}}</span><span>Largest miss</span></div>
    <div class="wf-rows" role="group" aria-label="Trial release times and largest horizontal miss">
     <ActionButton v-for="v in records" :key="v.r.name" :aria-pressed="name===v.r.name" :data-wind-case="v.r.name" @click="name=v.r.name">
      <span>{{windEvents[v.r.name]}}</span>
      <time>{{stamp(v.r.t)}}</time>
      <b>{{fmt(v.score)}} m</b>
      <i aria-hidden="true"><span :style="{width:v.score/max*100+'%'}"/><em :style="{left:500/max*100+'%'}"/></i>
     </ActionButton>
    </div>
    <p class="fine">The vertical marks show 500 m. The smallest of the seven scores is <b>{{fmt(smallest.score)}} m</b> at {{stamp(smallest.r.t)}} {{zone}}. This comparison does not assign probabilities.</p>
    <div class="wf-registration">
     <div>Same paths · largest miss</div>
     <span :class="{chosen:markers==='registered'}">Aerial fit <b>{{fmt(worst(trial))}} m</b></span>
     <span :class="{chosen:markers==='fixed'}">Fixed scale <b>{{fmt(missAt(trial,earlier))}} m</b></span>
    </div>
    <p class="fine">Matching Figure 4 to aerial imagery shifted sites 1 and 5 by 108 and 35 m from the earlier fixed scale. The switch moves the reference markers without refitting the trajectories.</p>
    <TextAction :data-seek="record.t" data-to="flight">Aircraft at {{stamp(record.t)}}</TextAction>
   </div>
   <div class="recovery-play wf-replay">
    <div class="recovery-head">
     <Segment :items="regions" :value="view" field="wind-view" aria-label="Map area" @select="view=$event"/>
     <time>{{stampNow}}</time>
    </div>
    <div v-if="chart" class="recovery-canvas">
     <svg viewBox="0 0 700 530" role="img" aria-label="Modelled paths in three wind fields. Circles mark the middle section and squares mark the outboard group. Rings extend 500 metres around each recovery site.">
      <image :href="chart.image.href" :x="chart.image.x" :y="chart.image.y" :width="chart.image.w" :height="chart.image.h" preserveAspectRatio="none" opacity=".44"/>
      <g v-for="site in nearby" :key="site.i" :transform="'translate('+x(site.e)+','+y(site.n)+')'">
       <path v-if="view!=='map'" :transform="'translate('+(site.old[0]-site.e)*chart.px+','+(site.n-site.old[1])*chart.px+')'" d="M-7 -7L7 7 M7 -7L-7 7" stroke="#b1bfce" stroke-width="2.5" fill="none"/>
       <circle :r="500*chart.px" stroke="white" stroke-dasharray="6 4" stroke-width="2.3" fill="#13212e" fill-opacity=".25"/>
       <path d="M-10 0H10 M0 -10V10" stroke="white" stroke-width="3"/>
       <text :x="chart.x(site.e)>575?-14:14" :text-anchor="chart.x(site.e)>575?'end':'start'" y="-16">Site {{file.groups[site.i]}}</text>
      </g>
      <polyline v-for="v in layout" :key="'all'+v.key" :points="v.line" :stroke="v.color" stroke-dasharray="5 6" stroke-width="2.5" opacity=".82" fill="none"/>
      <polyline v-for="v in current" :key="'now'+v.key" :points="v.travelled" :stroke="v.color" stroke-width="3" fill="none"/>
      <g v-for="v in current" :key="v.key" :transform="'translate('+xy(v.pos)+')'" stroke="#101822" stroke-width="2.5" :fill="v.color">
       <circle v-if="v.g===0" r="8.6"/><rect v-else x="-8" y="-8" width="16" height="16"/>
      </g>
      <g v-if="view==='map'" :transform="'translate('+xy(trails[0].path[0])+')'">
       <circle r="11" fill="none" stroke="white" stroke-width="2.4"/>
       <text :x="chart.x(trails[0].path[0][1])>575?-15:15" :text-anchor="chart.x(trails[0].path[0][1])>575?'end':'start'" y="-15">Release</text>
      </g>
      <g transform="translate(30 495)">
       <path :d="'M0 -7V7M0 0h'+chart.px*chart.scale+'v7v-14'" stroke="white" stroke-width="3" fill="none"/>
       <text y="-15">{{chart.scale>=1000?chart.scale/1000+' km':chart.scale+' m'}}</text>
      </g>
      <text x="650" y="42" text-anchor="middle">N ↑</text>
     </svg>
     <small>USGS / USDA · NAIP</small>
    </div>
    <div v-else class="wf-wait" role="status">
     <template v-if="failed">The paths could not be loaded.<TextAction @click="load">Try again</TextAction></template>
     <template v-else>Loading calculated paths…</template>
    </div>
    <div class="recovery-bar">
     <ActionButton :icon="playing?'Pause':'Play'" :aria-label="playing?'Pause wind replay':'Play wind replay at 20 times speed'" data-animate="wind" :disabled="!chart" @click="toggle">20×</ActionButton>
     <ReplayRange id="wind-clock" :min="0" :max="Math.round(flightLimit*1000)" :value="Math.round(now*1000)" label="Elapsed time after modelled release" :aria-valuetext="stampNow" @update:value="jump($event/1000)"/>
    </div>
    <UFieldGroup class="recovery-jumps" role="group" aria-label="Wind comparison events">
     <ActionButton data-wind-event="start" @click="jump(0)">Release</ActionButton>
     <ActionButton v-if="trial.delay>.005" data-wind-event="lift" @click="jump(trial.delay)">Lift starts</ActionButton>
     <ActionButton v-if="liftEnd<flightLimit-.005" data-wind-event="end" @click="jump(liftEnd)">Lift ends</ActionButton>
     <ActionButton data-wind-event="down" @click="jump(flightLimit)">All down</ActionButton>
    </UFieldGroup>
    <div class="recovery-state"><b>{{startLabel}}</b><span>● Middle</span><span>■ Outboard</span></div>
    <div v-if="chart&&now<flightLimit" class="recovery-caption wf-z">Height above site across winds · Middle {{heights[0]}} · Outboard {{heights[1]}}</div>
    <div class="recovery-caption">Dashed lines show remaining paths. Rings mark 500 m around each site.<template v-if="view!=='map'"> The grey × is the other map reading.</template> Map scale varies by trial.</div>
    <div class="wf-misses">
     <span>Final distance</span><span>Middle</span><span>Outboard</span>
     <template v-for="v in field" :key="v.label">
      <span :style="{color:v.color}">{{v.label}}</span>
      <span v-for="(distance,i) in v.miss" :key="i">{{fmt(distance)}} m</span>
     </template>
    </div>
   </div>
  </div>
  <h3>Parameters for the selected release</h3>
  <p>Both groups were released at {{stamp(record.t)}} {{zone}}. Lift, when present, began {{trial.delay<.005?'at release':seconds(trial.delay)+' later'}}. Both groups used a common tilt of {{fmt(trial.tilt,2)}}°. Their masses per unit area, incidence angles and lift durations were allowed to differ. Ground contact ends the flight in each wind field.</p>
  <div class="wf-parameters">
   <div v-for="(p,g) in trial.pair" :key="g" class="recovery-meta">
    <b>{{g?'5 · Outboard':'1 · Middle'}}</b>
    <div>Mass per area <b>{{fmt(p.sigma,2)}} kg/m²</b></div>
    <div>Incidence <b>{{p.duration>.005?fmt(p.angle,2)+'°':'—'}}</b></div>
    <div>Time under lift¹ <b>{{p.duration>.005?seconds(Math.max(...p.lift)):p.duration?'Under 0.01 s':'None'}}</b></div>
    <div>Lift-to-drag ratio <b>{{p.duration>.005?fmt(p.ratio,2):'—'}}</b></div>
    <div>Lowest horizontal airspeed <b>{{p.duration>.005?fmt(p.hMin,2)+' m/s':'—'}}</b></div>
   </div>
  </div>
  <p v-if="trial.pair.some(p=>p.duration>.005&&p.hMin<10)" class="fine"><b>Direction sensitivity.</b> At least one glide approached vertical flight relative to the air. Small wind changes can then change the direction of lift substantially. Select 10 m/s to exclude these trajectories.</p>
  <p class="fine">¹ Longest of the three flights under lift for that group. The displayed pair comes from {{trial.continuous?'a local search between sampled values':'the discrete grid'}}. For the aerial fit, the smallest maximum miss at the seven fixed delays was {{fmt(Math.min(...trial.grid))}} m. The search cannot establish a unique solution.</p>
  <div class="wf-grid" role="group" aria-label="Largest miss on the discrete grid for each assumed delay">
   <div v-for="f in fixed" :key="f.delay"><span>{{f.delay}} s</span><b>{{fmt(f.error)}} m</b></div>
  </div>
  <p class="fine">The hourly analysis, radar adjustment and earlier forecast share a weather model. They are sensitivity tests. The airspeed criterion applies only while generating lift. Call times are nominal comparisons on the archive clock. Neither the calls nor the fitted time establish when a fracture occurred.</p>
  <div class="turn-links">
   <TextAction data-study="turning">Single wind field</TextAction>
   <TextAction data-study="offset">Compare clocks</TextAction>
   <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/wind-envelope.md">Calculations</Reference>
   <Reference href="./data/wind-trials.json">Trial data</Reference>
   <Reference :href="'./'+windPath(record.name)">Selected paths</Reference>
  </div>
 </div>
</template>
<style>
.wf-conditions,.wf-parameters{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 18px}
.wf-parameters .recovery-meta>div{flex-wrap:wrap;gap:3px 10px}
.wf-registration{display:grid;grid-template-columns:1fr 1fr;gap:7px 15px;font-size:12px;color:#bacadb;background:#0a121c;border:1px solid #2a3a4b;padding:10px 12px;border-radius:8px}
.wf-registration div{grid-column:1/-1}
.wf-registration .chosen{color:#80e4ee}
.wf-registration b{display:block;font:14px var(--mono);margin-top:3px}
.wf-conditions{grid-template-columns:auto auto auto;justify-content:space-between;padding:13px 14px;background:#0c1521;border:1px solid #29394a;border-radius:9px;margin:0 0 16px;color:#cad8e6;font-size:12px}
.report .wf-conditions .seg{margin:7px 0 0;display:flex;flex-wrap:wrap;width:fit-content}
.report .wf-conditions .seg button{font-size:12px;padding:6px 13px;flex:auto}
.wind-fit .recovery-layout{grid-template-columns:minmax(0,.92fr) minmax(0,1.15fr)}
.wf-heading{display:flex;justify-content:space-between;font:12px var(--mono);color:#b1c5d5;margin:6px 0 10px}
.wf-rows{display:grid;gap:5px}
.wf-rows .app-action{display:grid;grid-template-columns:1fr auto auto;gap:9px 10px;color:#d4e2ed;padding:11px 10px;border:1px solid #26394a;background:#101c2b;border-radius:7px;text-align:left;font-size:13px}
.wf-rows .app-action:hover{background:#1e3043}
.wf-rows .app-action[aria-pressed=true]{border-color:#78dfe6;background:#172d3b;color:#f0fcff}
.wf-rows time,.wf-rows b{font:12px var(--mono)}
.wf-rows b{min-width:68px;text-align:right;color:#f4e2c2}
.wf-rows i{position:relative;background:#2d4155;height:6px;grid-column:1/-1;border-radius:2px}
.wf-rows em{position:absolute;top:-2px;height:10px;border-left:1.5px solid white}
.wf-rows i span{display:block;height:100%;background:#7695b1;border-radius:2px}
.wf-rows [aria-pressed=true] i span{background:#70e0e9}
.wf-wait{display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:center;color:#c7d7e6;aspect-ratio:700/530}
.wf-replay .recovery-state span{color:#c7d6e6}
.wf-z{font-variant-numeric:tabular-nums;color:#d4e1ec}
.wf-replay .replay-range input{margin:0}
.wf-misses{display:grid;grid-template-columns:1fr auto auto;align-items:center;gap:7px 15px;font:12px var(--mono);padding:11px 12px 13px;color:#dbe9f7;text-align:right;border-top:1px solid #27354a}
.wf-misses span:nth-child(3n+1){font:12px 'Inter Variable',sans-serif;text-align:left}
.wf-misses span:nth-child(-n+3){color:#b5c8da}
.wf-grid{display:flex;flex-wrap:wrap;gap:4px;margin:12px 0}
.wf-grid div{flex:1 0 85px;font:12px var(--mono);background:#132131;border-radius:6px;text-align:center;padding:9px 3px;display:grid;gap:7px;color:#aabed1}
.wf-grid b{color:#e1eaf4;font-weight:500}
.wind-fit .recovery-meta>b{display:block;margin-bottom:7px}
.report article .wind-fit p.fine{font-size:12px}
@media(max-width:1160px){
 .wf-conditions{gap:10px}
 .report .wf-conditions .seg button{padding-inline:7px}
 .wf-rows .app-action{grid-template-columns:1fr auto;gap:4px 8px}
 .wf-rows time{grid-row:2;color:#b6c9df}
 .wf-rows b{grid-area:1/2/3/3}
 .wf-rows i{margin-top:4px}
}
@media(max-width:930px){
 .wf-conditions{grid-template-columns:minmax(0,1fr)}
}
@media(max-width:805px){
 .wind-fit .recovery-layout,.wf-parameters,.wf-conditions{grid-template-columns:minmax(0,1fr)}
 .wf-rows .app-action{grid-template-columns:1fr auto auto;gap:6px;font-size:12px;padding:8px}
 .wf-rows time,.wf-rows b{grid-area:auto;font-size:11px}
 .wf-rows i{margin:0}
 .report .wf-conditions .seg{width:100%}
 .report .wf-conditions .seg button{padding:6px 7px}
}
@media(max-width:445px){
 .wf-conditions{padding:10px 7px}
 .wf-rows .app-action{grid-template-columns:1fr auto;gap:4px 9px}
 .wf-rows time{grid-row:2}
 .wf-rows b{grid-area:1/2/3/3}
 .wf-misses,.wf-misses span:nth-child(3n+1){font-size:11px}
 .wf-misses{padding:9px 8px;gap:8px}
}
</style>
