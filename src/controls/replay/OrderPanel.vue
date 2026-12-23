<script setup>
import {computed} from 'vue'
import {clock,fmt} from '../../data.js'
import {performanceAt} from '../../performance.js'
import {alternatives,chapters} from '../../sequence.js'
import ActionButton from '../shared/ActionButton.vue'
import UiIcon from '../shared/UiIcon.vue'
import OrderSwitcher from './OrderSwitcher.vue'
import {glyph} from '../shared/glyph.js'
import LinkList from '../shared/LinkList.vue'
import TextAction from '../shared/TextAction.vue'

const props=defineProps({s:Object,data:Object})
const studies=[
 {icon:'FileText',label:'Elevator evidence',note:'What the recovery and records support','data-study':'elevator'},
 {icon:'Activity',label:'Motion at release',note:'Did the jet change course near the modelled time?','data-study':'motion'},
 {icon:'Gauge',label:'Air loads',note:'Dynamic pressure through the climb and dive','data-study':'loads'},
 {icon:'Timer',label:'Glide duration',note:'How long an early piece would need lift','data-study':'duration'},
 {icon:'SquareStack',label:'Later fracture',note:'One panel that divides during the fall','data-study':'split'},
 {icon:'Compass',label:'Turning glides',note:'Lift tilted away from the vertical','data-study':'turning'}
]
const profile=computed(()=>props.data['descent-profile'])
const pair=computed(()=>props.data.elevator.pair[props.s.run])
const choice=computed(()=>alternatives.find(([id])=>props.s.run===id))
const release=computed(()=>pair.value[0].release)
const pressure=computed(()=>performanceAt(props.data,release.value).q)
const stamp=t=>clock(t,props.s.utc,true)+(props.s.utc?' UTC':' EST')
</script>

<template>
 <section id="order-panel">
  <h2 class="sr-only">Elevator timing</h2>
  <p class="order-intro">When could the two left elevator groups, 1 and 5, have come off? Choose a case to replay it.</p>
  <OrderSwitcher :run="s.run"/>
  <div class="order-summary">
   <b>{{choice[2]}}</b>
   <ActionButton class="order-release" :data-moment="release" title="Jump to the selected model release">
    <span>{{stamp(release)}}</span><span>{{fmt(pressure,1)}} kPa</span><UiIcon name="LocateFixed" :size="14"/>
   </ActionButton>
   <div id="order-state"/>
   <div class="order-table">
    <span>Group</span><span>Above site</span><span>Miss</span>
    <template v-for="a in pair" :key="a.id">
     <ActionButton :data-release-pair="a.id" :aria-description="'Select model release of group '+a.id">
      {{a.id}} · {{a.id===1?'Middle':'Outer'}}
     </ActionButton>
     <span :id="'order-height-'+a.id"/><span>{{fmt(a.miss)}} m</span>
    </template>
   </div>
   <p>{{choice[3]}}</p>
  </div>
  <div class="order-head"><b id="order-now"/><span id="order-load"/></div>
  <div class="order-steps">
   <ActionButton v-for="([time,label],i) in chapters" :key="time" :data-moment="time" :data-chapter="i"
    :title="stamp(time)">{{label}}</ActionButton>
  </div>
  <p :key="s.utc" id="order-note"/>
  <div class="order-actions">
   <UButton type="button" size="sm" color="primary" variant="subtle" data-action="sequencePlay" :icon="glyph('Play')">Play from climb</UButton>
   <UButton type="button" size="sm" color="neutral" variant="outline" data-watch-jet="1" :icon="glyph('Focus')">Watch tail</UButton>
  </div>
  <div class="order-profile">
   <div class="order-head">
    <b>Descent angle</b>
    <TextAction data-study="profile" :size="12">Compare data</TextAction>
   </div>
   <UFieldGroup class="app-group order-angles" role="group" aria-label="Trajectory below horizontal, 4-second intervals">
    <ActionButton v-for="(t,i) in profile.centers" :key="t" :data-moment="t" :data-interval="i"
     :title="'Replay interval centred on '+stamp(t)">
     <time>{{clock(t,s.utc).slice(3)}}</time>
     <b>{{fmt(-profile.channels.geo.windows[4][i].angle,1)}}°</b>
    </ActionButton>
   </UFieldGroup>
   <p class="fine">Angles below horizontal from 4 s of ADS-B velocities. The path briefly became less steep. Aircraft pitch is unknown.</p>
  </div>
  <p class="order-conclusion"><b>Assessment · Low confidence</b>The baseline model favours separation during the descent. Earlier damage or a control malfunction remains possible. All cases use the same recorded flight path.</p>
  <p class="fine">Dynamic pressure uses a 5 s height difference and modelled winds. Miss distance is the horizontal residual at the mapped marker. Radio and tracking times may differ.</p>
  <LinkList title="Test the assumptions" :items="studies"/>
  <UButton type="button" size="sm" block color="neutral" variant="outline" class="order-return" data-action="baseLog" :icon="glyph('RotateCcw')">Return to separate fits for all eight</UButton>
 </section>
</template>

<style>
.order-profile{border-top:1px solid var(--edge);margin-top:11px;padding-top:7px}
.order-profile .order-head b{color:#d9e7f4;font:500 12px 'Inter Variable',sans-serif}
.order-profile .link-action{font-family:inherit}
.order-angles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin-top:5px}
.order-angles button{display:grid;gap:3px;background:#182636;color:#bdd0e4;border-radius:6px;padding:7px 0}
.order-angles button time{font:11px var(--mono)}
.order-angles button b{font:500 12px var(--mono);color:var(--cyan)}
.order-angles button:is(:nth-child(2),:nth-child(3)) b{color:#ffcc84}
.order-angles button:hover{background:#223d55}
.order-angles button[aria-current]{box-shadow:inset 0 0 0 1px var(--amber);background:#36291b}
</style>
