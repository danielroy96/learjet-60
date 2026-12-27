<script setup>
import {computed,toRef} from 'vue'
import {clock,fmt} from '../../data.js'
import {cutPages,cutProfiles,cutTypes,cutMasses,cutWeights,cutFeeds,cutDelays,cutGeometry,directionChecks} from '../../partialLoss.js'
import {tailOutline} from '../../tailPlan.js'
import PartialMotion from './PartialMotion.vue'
import EarlyDirection from './EarlyDirection.vue'
import TailDiagram from './TailDiagram.vue'
import Segment from '../shared/Segment.vue'
import LinkRow from '../shared/LinkRow.vue'
import Reference from '../shared/Reference.vue'
import TextAction from '../shared/TextAction.vue'

const props=defineProps({data:Object,settings:Object,utc:Boolean})
const page=toRef(props.settings,'cutPage')
const plan=computed(()=>cutGeometry(props.data,props.settings))
const drawing=computed(()=>tailOutline('outer',plan.value.plan.station))
const field=props.data['roll-track']
const track=computed(()=>directionChecks(field,props.settings))
const time=t=>clock(t,props.utc,true)
const selections=[
 ['cutProfile','cut-profile','Mass per area',cutProfiles],
 ['cutMatch','cut-match','Match drawings',cutTypes],
 ['cutWeight','cut-weight','Balance weight',cutWeights],
 ['cutMass','cut-mass','Aircraft mass',cutMasses]
]
const x=i=>45+99*i,y=m=>101-19*m
const line=row=>row.map((m,i)=>[x(i),y(m)].join(',')).join(' ')
const signed=(n,d=2)=>fmt(n,d).replace('-','−')
const root='https://github.com/danielroy96/learjet-60/blob/main/docs/'
</script>

<template>
 <div class="partial-body">
  <p>The middle and two outboard pieces recovered away from the impact site may represent only part of the left elevator. The public record does not establish where the initial fracture occurred or whether any remaining section was effective.</p>
  <Segment field="cut-page" :items="cutPages" aria-label="Evidence to examine" :value="page" @select="page=$event"/>
  <div v-if="page==='plan'" class="cut-geometry">
   <div class="tail-controls">
    <template v-for="[key,fieldName,label,items] in selections" :key="key">
     <span>{{label}}</span>
     <Segment :field="fieldName" :items="items" :value="settings[key]" :aria-label="label" @select="settings[key]=$event"/>
    </template>
   </div>
   <div class="tail-pair">
    <figure>
     <TailDiagram :outline="drawing" :area="plan.grid.area" :body="plan.body"/>
     <figcaption>View from above, nose up. Hatching indicates the assumed loss. The white cross marks the estimated center of mass of the departing section. Neither location was measured.<template v-if="plan.body.arm>0"> The weight at the tip can place the center of mass ahead of the hinge.</template></figcaption>
    </figure>
    <div class="tail-facts" aria-live="polite">
     <span>Reduction in restoring slope</span>
     <strong>{{fmt(plan.grid.dCma,3)}} rad⁻¹</strong>
     <dl>
      <dt>Cut from centerline</dt><dd>{{fmt(plan.plan.station*2.24,2)}} m</dd>
      <dt>Span removed</dt><dd>{{fmt(plan.span,2)}} m</dd>
      <dt>Plan area removed</dt><dd>{{fmt(plan.grid.area,3)}} m²</dd>
      <dt>Share of left elevator</dt><dd>{{fmt(plan.areaShare*100,1)}}%</dd>
      <dt>Complete loss reference</dt><dd>{{fmt(plan.whole.dCma,3)}} rad⁻¹</dd>
     </dl>
    </div>
   </div>
   <p><b>The assumed partial loss removed {{fmt(plan.momentShare*100)}}% of the restoring effect attributed to the whole left elevator.</b> The central estimate depends on how the photograph of a replacement part is scaled to the aircraft drawing. Matching the span preserves the relative cut position. Matching the area instead preserves the estimated {{fmt(plan.plan.face,3)}} m² of the recovered groups.</p>
   <p class="fine">Mach 0.74, tail 3.1 m above the wing, center of gravity at 15% of mean aerodynamic chord. Three panel densities gave {{fmt(plan.range[0],3)}}–{{fmt(plan.range[1],3)}} rad⁻¹. The calculation assumes the inboard section remains fixed and effective. The weight controls affect the mass calculation below.</p>

   <h3>Shift of the center of gravity</h3>
   <div class="cut-shift" aria-live="polite">
    <div v-for="[label,value] in [['Forward',plan.forward],['Right',plan.right],['Down',plan.down]]" :key="label">
     <span>{{label}}</span><strong>{{fmt(value,2)}} mm</strong>
    </div>
   </div>
   <p>The combined section has an assumed mass of {{fmt(plan.body.mass,2)}} kg and a balance point {{fmt(plan.body.aft,2)}} m aft and {{fmt(plan.body.left,2)}} m left of the reference center. Removing that mass moves the center forward by {{fmt(plan.macPercent,3)}}% of the mean aerodynamic chord. This adds a nose-down moment for an upward normal force. The size of the effect depends on air loads and aircraft weight.</p>
   <p class="fine">The construction examples were chosen by mass per unit area. A higher value can correspond to a smaller or lighter section. The estimated loading here is {{fmt(plan.loading,2)}} kg/m². The balance weight is either present on the departing section or absent before release.</p>
   <LinkRow><TextAction data-study="assembly">Compare the flight of these groups</TextAction><TextAction data-study="stability">Complete elevator model</TextAction><Reference :href="root+'partial-loss.md'">Geometry and equations</Reference><Reference href="./data/cut-reference.json">Mass estimates</Reference></LinkRow>
  </div>
  <PartialMotion v-else-if="page==='motion'||page==='roll'" :settings="settings" :data="data" :utc="utc"/>
  <div v-else class="cut-direction">
   <h3>How straight was the initial descent?</h3>
   <p>Between {{time(field.t0)}} and {{time(field.t1)}} {{utc?'UTC':'EST'}}, compare the mean direction of travel during the first and last {{field.window}} seconds. The local comparison accounts for the small change in the direction of true north over this distance.</p>
   <div class="tail-controls">
    <span>Tracking source</span><Segment field="cut-feed" :items="cutFeeds" aria-label="Tracking source" :value="settings.cutFeed" @select="settings.cutFeed=$event"/>
    <span>Velocity timing</span><Segment field="cut-delay" :items="cutDelays" aria-label="Velocity timing" :value="settings.cutDelay" @select="settings.cutDelay=$event"/>
   </div>
   <div class="tail-pair">
    <figure>
     <svg viewBox="0 0 466 226" role="img" aria-label="Deviation from the straight line between endpoints, in meters, at quarter distances. Negative values are to the left. The vertical scale is expanded.">
      <g v-for="v in [-4,-2,0,2,4]" :key="v">
       <path :d="'M45 '+y(v)+'h396'" :stroke="v?'#314255':'#849ab1'" :stroke-dasharray="v?'0':'4 4'"/>
       <text x="34" :y="y(v)+5" text-anchor="end">{{v}}</text>
      </g>
      <g v-for="i in [0,1,2,3,4]" :key="i">
       <text :x="x(i)" y="211" text-anchor="middle">{{i*25}}%</text>
      </g>
      <text x="440" y="17" text-anchor="end">Right (+) · m</text>
      <g v-for="[key,color] in [['dots','var(--amber)'],['integrated','var(--cyan)']]" :key="key">
       <polyline :points="line(track[key])" fill="none" :stroke="color" stroke-width="2.5"/>
       <circle v-for="(v,i) in track[key]" :key="i" :cx="x(i)" :cy="y(v)" r="4" :fill="color"/>
      </g>
     </svg>
     <figcaption><b>Positions</b> and <b>integrated velocities</b> relative to the line joining their respective endpoints. Distance along the line runs from 0 to 100%. The vertical scale is greatly expanded.</figcaption>
    </figure>
    <div class="tail-facts" aria-live="polite">
     <span>Change in local ground track</span>
     <strong>{{fmt(track.row.local,3)}}° right</strong>
     <dl>
      <dt>First mean · true</dt><dd>{{fmt(track.row.first,2)}}°</dd>
      <dt>Last mean · true</dt><dd>{{fmt(track.row.last,2)}}°</dd>
      <dt>Velocity advanced</dt><dd>{{fmt(track.row.velocity,2)}} s</dd>
      <dt>Endpoint distance</dt><dd>{{fmt(track.row.span/1000,3)}} km</dd>
      <dt>Midpoint · position</dt><dd>{{signed(track.row.cross[1])}} m</dd>
      <dt>Midpoint · velocity</dt><dd>{{signed(track.row.byVelocity[1])}} m</dd>
     </dl>
    </div>
   </div>
   <p>Moving the start and end among {{track.count}} pairs of nearby fixes gave a local direction change of {{fmt(track.range.local[0],2)}}–{{fmt(track.range.local[2],2)}}° right at the aligned times. The midpoint derived from positions ranged from {{signed(track.range.mid[0],1)}} to {{signed(track.range.mid[2],1)}} m. The inferred displacement is sensitive to meter-scale position differences.</p>
   <p><b>These measurements describe ground motion.</b> They cannot separate the effects of rolling moment, wind, sideslip, an existing turn and crew or automatic inputs. Both feeds may contain the same transmissions.</p>
   <LinkRow><TextAction data-study="crest">Position gap</TextAction><TextAction data-study="bank">Later report of bank</TextAction><Reference :href="root+'rolling-moment.md'">Method and limitations</Reference><Reference href="./data/roll-track.json">Direction measurements</Reference></LinkRow>
   <EarlyDirection :settings="settings" :utc="utc" :data="data" />
  </div>
 </div>
</template>

<style>
.partial-body{container-type:inline-size;font-variant-numeric:tabular-nums}
.flight-ui .partial-body>.seg{display:flex;flex-wrap:wrap;width:fit-content}
@container(max-width:510px){
 .flight-ui .partial-body>.seg{display:grid;grid-template-columns:1fr 1fr;width:100%}
 .flight-ui .partial-body>.seg button{font-size:12px;justify-content:center;white-space:normal}
}
@container(min-width:850px){
 .cut-geometry .tail-controls{grid-template-columns:136px 1fr 136px 1fr}
}
.cut-shift{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:16px 0}
.cut-shift>div{background:#142331;border:1px solid #2b4153;border-radius:8px;padding:14px}
.cut-shift span{font-size:13px;color:var(--soft)}
.cut-shift strong{display:block;font:500 20px var(--mono);margin-top:4px}
.cut-direction .tail-pair svg{font-size:15px}
.cut-direction figcaption b:first-child{color:var(--amber)}
.cut-direction figcaption b:nth-child(2){color:var(--cyan)}
@media(max-width:565px){
 .cut-shift{grid-template-columns:1fr;gap:5px}
 .cut-shift>div{padding:9px 12px;display:flex;align-items:center;justify-content:space-between}
 .cut-shift strong{font-size:15px;margin:0}
 .cut-direction .tail-pair svg{font-size:17px}
}
</style>
