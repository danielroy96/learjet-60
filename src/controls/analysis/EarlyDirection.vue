<script setup>
import {computed} from 'vue'
import {clock,fmt} from '../../data.js'
import {cellPaths,turnFeeds,cellCheck} from '../../partialLoss.js'
import Segment from '../shared/Segment.vue'
import LinkRow from '../shared/LinkRow.vue'
import Reference from '../shared/Reference.vue'

const props=defineProps({data:Object,settings:Object,utc:Boolean})
const d=props.data['direction-check']
const positions=props.data['position-cells']
const profile=computed(()=>d.profiles[props.settings.turnFeed])
const cells=computed(()=>cellCheck(positions,props.settings.cellPath))
const x=t=>64+37*(t-7),y=a=>172-(a-98.9)*249
const label=s=>clock(d.origin+s,props.utc,true)
const side=v=>fmt(Math.abs(v),2)+'° '+(v<0?'left':'right')
const captions=['ADS-B Exchange · near top','ADS-B Exchange · descent','adsb.lol · descent']
</script>

<template>
 <section class="early-direction">
  <h3>Did the positions confirm a brief turn near the top of the climb?</h3>
  <p>Four velocity series showed a small change to the left, followed by a change back to the right. They may include the same transmissions. The two RealTraffic series are grouped by downlink format (DF).</p>
  <div class="tail-controls">
   <span>Velocity series</span>
   <Segment field="turn-feed" :items="turnFeeds" aria-label="Velocity series near the top of the climb" :value="settings.turnFeed" @select="settings.turnFeed=$event"/>
  </div>
  <div class="tail-pair">
   <figure>
    <svg viewBox="0 0 426 226" role="img" :aria-label="'Four means of true direction in degrees, '+profile.means.map(v=>fmt(v,2)).join(', ')">
     <g v-for="a in [99,99.2,99.4]" :key="a">
      <path :d="'M46 '+y(a)+'h367'" stroke="#314255"/>
      <text x="40" :y="y(a)+5" text-anchor="end">{{fmt(a,1)}}</text>
     </g>
     <text x="50" y="17">Mean track · ° true</text>
     <g v-for="(s,i) in d.grid" :key="s">
      <path :d="'M'+x(s)+' 176V'+y(profile.means[i])" stroke="#52677d" stroke-dasharray="3 3"/>
      <rect :x="x(s)-27.75" :y="y(profile.means[i])-2" width="55.5" height="4" rx="2" fill="var(--cyan)"/>
      <text :x="x(s)" :y="y(profile.means[i])-11" fill="var(--cyan)" text-anchor="middle">{{fmt(profile.means[i],2)}}</text>
      <text :x="x(s)" y="191" text-anchor="middle">{{s}}</text>
     </g>
     <text x="222" y="217" text-anchor="middle">Seconds after {{label(0).slice(0,8)}} {{utc?'UTC':'EST'}}</text>
    </svg>
    <figcaption>Each bar represents a 1.5 s mean. The time below it marks the middle of the interval. The scale is expanded to show small differences.</figcaption>
   </figure>
   <div class="tail-facts" aria-live="polite">
    <span>From {{label(d.grid[1])}} to {{label(d.grid[2])}}</span>
    <strong>{{side(profile.change[1])}}</strong>
    <dl>
     <dt>Transverse change</dt><dd>{{fmt(Math.abs(profile.transverse[1]),2)}} m/s left</dd>
     <dt>Next change</dt><dd>{{side(profile.change[2])}}</dd>
     <dt>Largest report gap</dt><dd>{{fmt(profile.largestGap,2)}} s</dd>
    </dl>
   </div>
  </div>
  <p>The small reversal persisted after accounting for rounding. Its magnitude was below the 3 m/s threshold of the reported velocity accuracy category. The actual navigation errors are unknown.</p>
  <h3>Which paths pass through the position cells?</h3>
  <p>Each reported position is rounded to a grid. A cell represents the area that rounds to one point. This test allows the path to shift sideways and change its overall direction slightly. The result gives the extra width needed on each side for a single path to pass through every cell.</p>
  <Segment field="cell-path" :items="cellPaths" aria-label="Assumed path through reported position cells" :value="settings.cellPath" @select="settings.cellPath=$event"/>
  <p class="fine" v-if="settings.cellPath==='integral'">This curve uses the integrated Flightradar24 velocities at their aligned times. The source selector above applies only to the four means.</p>
  <div class="cell-readout" aria-live="polite">
   <div v-for="(v,i) in cells" :key="i">
    <span>{{captions[i]}}<small>{{v.cells}} positions · {{fmt(v.span/1000,2)}} km</small></span>
    <b :class="{pass:v.ok}">{{v.ok?'Fits all cells':fmt(v.allowance,2)+' m extra'}}</b>
   </div>
  </div>
  <p>Between {{label(5)}} and {{label(17)}}, a straight line also fit all 24 cells. During the next comparison from {{label(14.95)}} to {{label(32.98)}}, less than 1 m of extra transverse allowance admitted a straight line for both feeds. <b>These positions cannot resolve the cause of the small direction changes.</b></p>
  <LinkRow>
   <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/direction-check.md">Velocity and position methods</Reference>
   <Reference href="./data/direction-check.json">Direction data</Reference>
   <Reference href="./data/position-cells.json">Position tests</Reference>
  </LinkRow>
 </section>
</template>

<style>
.early-direction{border-top:1px solid var(--ui-border);margin-top:22px;padding-top:6px}
.early-direction .tail-pair svg{font-size:14px}
.cell-readout{margin:16px 0;font-size:13px}
.cell-readout>div{display:flex;gap:6px 14px;flex-wrap:wrap;justify-content:space-between;align-items:center;border-bottom:1px solid var(--ui-border);padding:10px 0}
.cell-readout small{display:block;color:var(--soft);font-size:12px;margin-top:3px}
.cell-readout b{color:var(--amber)}
.cell-readout .pass{color:var(--cyan)}
@container(max-width:400px){
 .early-direction .tail-pair svg{font-size:16px}
 .flight-ui .early-direction .tail-controls .seg{display:grid;grid-template-columns:1fr 1fr}
 .early-direction .tail-controls .seg button{width:100%}
 .early-direction>.seg{display:flex;flex-wrap:wrap}
}
</style>
