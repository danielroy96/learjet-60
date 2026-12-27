<script setup>
import {computed} from 'vue'
import {clock,fmt} from '../../data.js'
import {cutModels,responseMenus,sectionTrial} from '../../sectionResponse.js'
import {loadChannels,tiltCases} from '../../tailLoad.js'
import Segment from '../shared/Segment.vue'
import FlightChart from '../story/FlightChart.vue'
import LinkRow from '../shared/LinkRow.vue'
import TextAction from '../shared/TextAction.vue'
import Reference from '../shared/Reference.vue'
import PartialRoll from './PartialRoll.vue'

const props=defineProps({data:Object,settings:Object,utc:Boolean})
const study=computed(()=>sectionTrial(props.data,props.settings))
const active=computed(()=>study.value.active)
const plot=computed(()=>study.value.plot)
const speed=computed(()=>props.data['speed-check'])
const profile=computed(()=>speed.value.modes[props.settings.cutSchedule])
const motion=computed(()=>props.settings.cutPage==='motion')
const variable=computed(()=>['positive','adjusted'].includes(props.settings.cutLevel))
const sign=(x,d=3)=>Math.abs(x)<.5*10**(-d)?fmt(0,d):(x>0?'+':'')+fmt(x,d).replace('-','−')
const zone=computed(()=>props.utc?'UTC':'EST')
const stamp=(x,frac=false)=>clock(x,props.utc,frac)
const link='https://github.com/danielroy96/learjet-60/blob/main/docs/partial-loss.md'
</script>

<template>
 <div class="section-response">
  <h3>{{motion?'Could an early separation reproduce the descent?':'How much would the unequal loading have turned the aircraft?'}}</h3>
  <p v-if="motion"><b>The closer early fits required very weak restoring moments.</b> Cases that better predicted the later height could still miss the vertical rate. The estimates below use the central construction and allow changes in wind, thrust and drag.</p>
  <p v-else>The same pitch fits also predict an unequal load on the two sides. The ground track provides a separate check. An aircraft already turning or subject to opposing forces could follow a different path.</p>
  <div class="tail-controls">
   <template v-for="[key,field,label,items] in responseMenus" :key="key">
    <span>{{label}}</span><Segment :field="field" :items="items" :value="settings[key]" :aria-label="label" @select="settings[key]=$event"/>
   </template>
  </div>
  <p class="fine" v-if="settings.cutShape==='complete'">The entire left elevator loses effectiveness. The inboard portion remains aboard. Only the two recovered groups can leave the aircraft in these mass estimates.</p>
  <p class="fine" v-else>The {{settings.cutShape==='centralSpan'?'span':'area'}} match retains a fixed inboard section carrying lift. The setting uses the central construction. The actual fracture and remaining control authority are unknown.</p>
  <p class="fine" v-if="variable">The initial slope is chosen to give a final slope near +0.02 rad⁻¹ {{settings.cutLevel==='positive'?'before allowing for the shift in the center of gravity':'after an approximate correction for the shift in the center of gravity'}}. The fitted aircraft mass and loads change that estimate.</p>
  <p class="fine" v-else>Negative pitching moment slopes are restoring. Closer to zero, the restoring effect is weaker. The initial value for N722BD has not been measured publicly.</p>
  <h3>What leaves the airplane?</h3>
  <Segment field="cut-model" aria-label="Mass carried away" :items="cutModels" :value="settings.cutModel" @select="settings.cutModel=$event"/>
  <p v-if="settings.cutModel==='fixed'">The affected section loses its aerodynamic contribution while its mass remains aboard. This control case isolates the change in air loads.</p>
  <p v-else>The two recovered groups leave {{settings.cutModel==='loaded'?'with the balance weight':'without the balance weight'}}. The resulting loss of {{fmt(study.mass,2)}} kg from a fitted mass of {{fmt(active.mass)}} kg moves the center of gravity {{fmt(active.shift,2)}} mm forward. These masses are estimates.</p>
  <template v-if="motion">
   <table class="loss-table cut-scores">
    <caption>Initial descent through {{stamp(64113)}} {{zone}}. Each row was fitted separately.</caption>
    <thead><tr><th>Mass case</th><th>Initial slope</th><th>Final slope</th><th>Score</th></tr></thead>
    <tbody><tr v-for="r in study.rows" :key="r.model" :class="{current:r.model===settings.cutModel}">
     <th scope="row">{{r.label}}</th><td>{{sign(r.initial)}}</td><td>{{sign(r.final)}}</td><td>{{fmt(r.score,2)}}</td>
    </tr></tbody>
   </table>
   <p class="fine">Slopes are per radian at the reference condition. The score sums squared, scaled differences in geometric height, groundspeed and vertical rate. Lower scores indicate closer agreement. A score is not a probability.</p>
   <div class="loss-summary cut-state" aria-live="polite">
    <div><span>Fitted onset · {{zone}}</span><strong>{{stamp(Math.round(active.trigger))}}</strong><small>Nearest second</small></div>
    <div><span>Tail lift coefficient</span><strong>{{sign(active.tail,4)}}</strong><small>At the initial condition</small></div>
    <div><span>Wind changes · m/s</span><strong>{{sign(active.wind[0],1)}} / {{sign(active.wind[1],1)}}</strong><small>Vertical / along track</small></div>
   </div>
   <p class="fine">The wind changes were fitted within ±5 m/s per component. The time marks the start of a modeled half-second transition. Neither the wind changes nor a failure at that time were observed.</p>
   <template v-if="plot">
    <h3>How well did the next 12 reports agree?</h3>
    <p>The model continued with the same settings through {{stamp(plot.stop,true)}} {{zone}}. A separate fit with gradual stabilizer movement is shown for comparison. The later reports were excluded from the fit.</p>
    <div class="tail-controls">
     <span>Quantity</span><Segment field="cut-channel" aria-label="Quantity to compare" :items="loadChannels" :value="settings.cutChannel" @select="settings.cutChannel=$event"/>
     <span>After the fit</span><Segment field="cut-tilt" aria-label="Bank after fit interval" :items="tiltCases" :value="settings.cutTilt" @select="settings.cutTilt=$event"/>
    </div>
    <FlightChart :series="plot.series" :range="plot.range" :step="2" :y="plot.y" :utc="utc" :height="212"
     :title="plot.label+' ('+plot.unit+')'" :label="plot.label+' in the following ten seconds. Reported points and unchanged simulations.'"/>
    <table class="loss-table cut-errors">
     <caption>Selected case minus observations. Negative vertical rate errors indicate a faster descent.</caption>
     <thead><tr><th>Quantity</th><th>Last error</th><th>RMS error</th></tr></thead>
     <tbody><tr v-for="([name,unit],i) in [['Height','m'],['Groundspeed','m/s'],['Vertical rate','m/s']]" :key="name">
      <th scope="row">{{name}} ({{unit}})</th><td>{{sign(plot.lastError[i],1)}}</td><td>{{fmt(plot.rms[i],1)}}</td>
     </tr></tbody>
    </table>
    <p class="fine">The root mean square (RMS) error uses all 12 reports. Inferred bank uses the direction of force estimated from the later flight path. It is separate from the roll response test.</p>
    <h3>Could a groundspeed error explain the faster descent?</h3>
    <p><b>The vertical-rate error increased in all {{speed.count}} cases.</b> Each retained its state at {{stamp(64113)}} {{zone}}. The test then added enough force to match the change in groundspeed estimated from {{profile.n}} Flightradar24 speed reports. The later heights and vertical rates were excluded from that estimate.</p>
    <table class="loss-table cut-speed">
     <caption>Selected case at {{stamp(plot.stop,true)}} {{zone}}. Errors in m/s are modeled minus reported values.</caption>
     <thead><tr><th>Added force</th><th>Speed error</th><th>Rate error</th><th>Rate RMS</th></tr></thead>
     <tbody><tr v-for="row in study.corrected" :key="row.axis">
      <th scope="row">{{row.axis}}</th><td>{{sign(row.speed,1)}}</td><td>{{sign(row.rate,1)}}</td><td>{{fmt(row.rms,1)}}</td>
     </tr></tbody>
    </table>
    <p class="fine">The air path follows motion relative to the air. Along that path, the added force averaged {{fmt(study.corrected[1].accel,2)}} m/s² of acceleration. A forward force in a dive can also act downward. The test imposed no engine limit. It cannot identify the actual thrust, control inputs or damage.</p>
    <LinkRow>
     <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/speed-check.md">Force calculation and checks</Reference>
     <Reference href="./data/speed-check.json">Speed comparisons</Reference>
    </LinkRow>
   </template>
   <p v-else>The −0.40 rad⁻¹ comparison was confined to the initial descent. Select another slope to check the following ten seconds.</p>
   <LinkRow>
    <TextAction data-compare-roll @click="settings.cutPage='roll'">Test this case against the ground track</TextAction>
    <TextAction data-study="assembly">Check both recovery sites</TextAction>
    <Reference :href="link">Equations and limitations</Reference>
    <Reference href="./data/section-response.json">Full fits and forecasts</Reference>
   </LinkRow>
  </template>
  <PartialRoll v-else :data="data" :settings="settings" :utc="utc"/>
 </div>
</template>

<style>
.flight-ui .partial-body .section-response .seg{display:flex;flex-wrap:wrap;gap:2px;justify-self:start;margin-inline:0}
.section-response .cut-scores .current{color:var(--amber);background:var(--ui-bg-muted)}
.section-response .loss-table{max-width:780px}
.section-response .loss-table th{font-weight:500}
.section-response .loss-table caption{color:var(--soft);font-size:12px}
.section-response .cut-state>div{min-width:0}
@container(max-width:530px){
 .flight-ui .partial-body .section-response .seg button{font-size:12px;flex:1 0 auto;justify-content:center;padding:5px 7px}
 .flight-ui .partial-body .section-response .seg{justify-self:stretch}
 .flight-ui .section-response .loss-table{font-size:12px;min-width:0}
 .flight-ui .section-response .loss-table :is(th,td){padding:7px 4px}
 .section-response .cut-state{grid-template-columns:1fr}
 .section-response .cut-state>div{padding:9px 11px}
 .section-response .cut-state strong{font-size:17px}
}
</style>
