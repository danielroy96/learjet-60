<script setup>
import {computed,toRef} from 'vue'
import {clock,fmt,local,sample} from '../../data.js'
import {siteTrial,siteEvents,siteCases,siteDistributions,siteMixtures,shares} from '../../elevatorSites.js'
import Segment from '../shared/Segment.vue'
import ReplayRange from '../shared/ReplayRange.vue'
import LinkRow from '../shared/LinkRow.vue'
import TextAction from '../shared/TextAction.vue'
import Reference from '../shared/Reference.vue'

const props=defineProps({data:Object,settings:Object,utc:Boolean})
const which=toRef(props.settings,'pairSite'),dist=toRef(props.settings,'pairDist'),event=toRef(props.settings,'pairEvent')
const middle=toRef(props.settings,'pairMiddle'),outboard=toRef(props.settings,'pairOutboard')
const preset=computed(()=>Object.keys(shares).find(id=>shares[id][0]===middle.value&&shares[id][1]===outboard.value)??'custom')
function apply(id){
 middle.value=shares[id][0]
 outboard.value=shares[id][1]
}
const input=props.data['elevator-sites']
const file=computed(()=>input[which.value])
const trial=computed(()=>siteTrial(file.value,dist.value,event.value,middle.value,outboard.value))
const other=computed(()=>siteDistributions.map(([k,label])=>({label,
 values:['equal','limited'].map(id=>siteTrial(file.value,k,event.value,...shares[id]).ratio)})))
const when=computed(()=>clock(trial.value.t,props.utc,true).replace(/\.00$/,'')+(props.utc?' UTC':' EST'))
const eventName=computed(()=>siteEvents.find(([id])=>id===event.value)[1])
const labels=['Both by this time','Middle only','Outboard only','Both later']
const doc='https://github.com/danielroy96/learjet-60/blob/main/docs/elevator-sites.md'
const x=v=>313+v*.023,y=v=>238-v*.023
function point(p){
 const [a,b]=local(p.lat,p.lon)
 return [x(a*1000),y(-b*1000)]
}
const path=props.data.rows.filter(p=>p.t>=64080.9).map(p=>point(p).join(',')).join(' ')
const aircraft=computed(()=>point(sample(props.data.rows,trial.value.t)))
</script>

<template>
 <div class="sites-study">
  <p><strong>Both elevator groups fit a release during the descent better than an earlier release.</strong> This comparison uses only the two left elevator recovery sites. It gives the middle and outboard groups separate release times. The other six sites have no effect here.</p>
  <div class="sites-options">
   <span>Compare at</span>
   <Segment field="pair-event" aria-label="Reference event" :items="siteEvents" :value="event" @select="event=$event"/>
   <span>Locations</span>
   <Segment field="pair-site" aria-label="Location assumptions" :items="siteCases" :value="which" @select="which=$event"/>
   <span>Aerodynamics</span>
   <Segment field="pair-dist" aria-label="Aerodynamic distributions" :items="siteDistributions" :value="dist" @select="dist=$event"/>
  </div>
  <div class="sites-split">
   <div>
    <svg class="sites-map" viewBox="0 0 384 271" role="img" :aria-label="'Aircraft position at '+when+' relative to the two recovery sites. North is up.'">
     <g stroke="#283a4d" stroke-width=".9"><path v-for="v in 8" :key="v" :d="'M'+x((v-7)*2000)+' 15V250'"/><path v-for="v in 6" :key="v" :d="'M9 '+y((v-1)*2000)+'H372'"/></g>
     <polyline :points="path" fill="none" stroke="#7aceda" stroke-width="2.4"/>
     <circle :cx="aircraft[0]" :cy="aircraft[1]" r="5" fill="#81e6ef" stroke="#102132" stroke-width="2"/>
     <text :x="aircraft[0]" :y="aircraft[1]-13" text-anchor="middle" fill="#81e6ef">{{clock(trial.t,utc,true).replace(/\.00$/,'')}}</text>
     <g v-for="([east,north],j) in file.goals" :key="j">
      <circle v-if="which==='both'||(which==='outboard'&&j===1)" :cx="x(input.figure.goals[j][0])" :cy="y(input.figure.goals[j][1])" r="5" fill="none" stroke="#ffcb89" stroke-dasharray="3 2"/>
      <circle :cx="x(east)" :cy="y(north)" r="5" stroke="#18212d" stroke-width="1.6" fill="#ffb561"/>
      <text :x="x(east)-10" :y="y(north)+4" text-anchor="end" fill="#ffcb89">{{j?'5 · Outboard':'1 · Middle'}}</text>
     </g>
     <path d="M308 233l10 10m-10 0 10-10M19 235v6m0-3h46m0-3v6" stroke="currentColor" stroke-width="2"/>
     <text x="300" y="242" text-anchor="end">Impact</text><text x="42" y="226" text-anchor="middle">2 km</text>
     <path d="M354 35l6-16 6 16-6-3Z" fill="currentColor"/><text x="360" y="51" text-anchor="middle">N</text>
     <text x="20" y="87" fill="#81e6ef">Aircraft track</text>
    </svg>
    <p class="fine">Figure 4 places the two outboard pieces near 39° true. The NTSB narrative describes north-northeast. The alternate points use 22.5° for outboard and, under “Both bearings”, 337.5° for middle. The mapped and alternate outboard sites are about 604 m apart.</p>
   </div>
   <div class="sites-choice">
    <h3>Assumed share of sustained glide</h3>
    <Segment field="pair-preset" aria-label="Glide shares, middle then outboard" :items="siteMixtures" :value="preset" @select="apply"/>
    <label class="slider">Middle <output>{{middle}}%</output>
     <ReplayRange id="pair-middle" v-model:value="middle" :min="0" :max="100" label="Middle section glide share" :value-text="middle+'%'"/>
    </label>
    <label class="slider">Outboard <output>{{outboard}}%</output>
     <ReplayRange id="pair-outboard" v-model:value="outboard" :min="0" :max="100" label="Outboard group glide share" :value-text="outboard+'%'"/>
    </label>
    <p class="fine">These percentages weight the modeled trajectories. The true shares are unknown. <template v-if="dist==='broad'">The two groups share a broad distribution of mass per drag area.</template><template v-else>Estimated masses and simulated falls give each group its own distribution. Neither piece was weighed for this study.</template></p>
   </div>
  </div>
  <section class="sites-result" aria-live="polite">
   <h3>{{eventName}} · {{when}}</h3>
   <div class="sites-result-grid">
    <div>
     <p class="fine">Pieces released by this time · loss of fit</p>
     <div v-for="(v,i) in trial.penalty" :key="i" class="sites-score"><span>{{labels[i]}}</span><span><i :style="{width:100*v/Math.max(...trial.penalty)+'%'}"/></span><b>{{fmt(v,2)}}</b></div>
    </div>
    <div class="sites-ratio">
     <span>Both later vs. at least one earlier</span>
     <strong>{{fmt(trial.ratio,2)}}</strong>
     <span>Natural log ratio of mean likelihoods</span>
     <span>Time and velocity checks · {{fmt(trial.low,2)}} to {{fmt(trial.high,2)}}</span>
    </div>
   </div>
   <p class="fine">The bars show the loss in log mean likelihood relative to both groups separating later. A shorter bar indicates a closer fit. The combined comparison accounts for the time available to each sequence. Positive values favor both later. These values are not probabilities.</p>
  </section>
  <h3>Which assumption matters most?</h3>
  <table class="sites-table">
   <caption>Same event and locations, two fixed glide assumptions · middle / outboard</caption>
   <thead><tr><th scope="col">Drag model</th><th scope="col">50% / 50%</th><th scope="col">10% / 5%</th></tr></thead>
   <tbody><tr v-for="row in other" :key="row.label"><th scope="row">{{row.label}}</th><td v-for="(v,i) in row.values" :key="i">{{fmt(v,2)}}</td></tr></tbody>
  </table>
  <p>Changing the glide shares has a larger effect here than changing the mass and drag estimates. Even allowing a different mix of gliding and falling in each timing group, the lowest log ratio is {{fmt(trial.minimum,2)}} across the time and velocity checks for the selected sites, event and drag model.</p>
  <p class="fine">This test concerns physical separation. An attached elevator could have lost stiffness or control effectiveness earlier. The search area, actual fragment properties, wind errors and any intermediate breakup remain uncertain.</p>
  <LinkRow><TextAction data-study="separate">Include other recovery sites</TextAction><TextAction :data-seek="trial.t" icon="Plane">Replay this time</TextAction><Reference :href="doc">Method and assumptions</Reference><Reference href="./data/elevator-sites.json">Joint calculations</Reference></LinkRow>
 </div>
</template>

<style>
.sites-study{container-type:inline-size}
.sites-options{display:grid;grid-template-columns:max-content max-content;gap:9px 14px;align-items:center;font-size:13px;color:var(--ui-text-muted)}
.sites-split,.sites-result-grid{display:grid;grid-template-columns:1fr 1fr;min-width:0;gap:24px;margin:16px 0}
.sites-split>div,.sites-result-grid>div{min-width:0}
.sites-map{display:block;width:100%;border-radius:9px;background:#0a131f;fill:currentColor;font-size:13px;font-variant-numeric:tabular-nums}
.flight-ui .sites-choice{padding-top:4px}
.flight-ui .sites-choice h3,.flight-ui .sites-result h3{margin-top:0}
.flight-ui .sites-choice .seg,.flight-ui .sites-options .seg{display:flex;flex-wrap:wrap;gap:2px;justify-self:start;margin-inline:0}
.flight-ui .sites-choice label.slider{margin:17px 0 5px;display:grid;gap:6px;grid-template-columns:1fr auto;align-items:center}
.sites-choice .slider .replay-range{grid-column:1/-1}
.sites-choice output{font-variant-numeric:tabular-nums;color:var(--amber)}
.flight-ui .sites-result{background:var(--ui-bg-muted);border:1px solid var(--ui-border);padding:16px;border-radius:12px}
.flight-ui .sites-result p.fine{margin:7px 0}
.sites-score{display:grid;grid-template-columns:minmax(106px,auto) 1fr 44px;gap:9px;align-items:center;margin:9px 0;font-size:13px;font-variant-numeric:tabular-nums}
.sites-score b{text-align:right}
.sites-score span:nth-child(2){background:var(--ui-bg);border-radius:2px;overflow:hidden}
.sites-score i{display:block;height:9px;background:#7caccb;border-radius:2px}
.sites-score:last-child{color:var(--cyan)}
.sites-ratio{display:flex;flex-direction:column;justify-content:center;gap:4px;font-size:13px;font-variant-numeric:tabular-nums}
.sites-ratio strong{font-size:31px;color:var(--cyan)}
.sites-ratio span:nth-child(n+3){color:var(--soft);font-size:12px}
.sites-table{width:100%;max-width:700px;font-size:13px;border-collapse:collapse;font-variant-numeric:tabular-nums}
.flight-ui .sites-table :is(th,td,caption){padding:8px 4px;text-align:right;white-space:normal}
.flight-ui .sites-table th:first-child,.flight-ui .sites-table caption{text-align:left}
.sites-table tbody tr{border-top:1px solid var(--ui-border)}
@container(max-width:720px){
 .sites-options{display:flex;flex-direction:column;align-items:stretch;gap:6px}
 .flight-ui .sites-study .seg button{flex:1;justify-content:center;white-space:normal;font-size:12px}
 .sites-split,.sites-result-grid{grid-template-columns:1fr;gap:9px}
 .flight-ui .sites-result{padding:12px 9px}
 .sites-map{max-width:500px;margin:auto;font-size:15px}
 .sites-score{font-size:12px;grid-template-columns:99px 1fr 36px;gap:5px}
 .sites-table{font-size:12px}
}
</style>
