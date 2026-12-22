<script setup>
import {computed} from 'vue'
import {clock,fmt} from '../../data.js'
import {performanceAt} from '../../performance.js'
import {alternatives,chapters} from '../../sequence.js'
import ActionButton from '../shared/ActionButton.vue'
import UiIcon from '../shared/UiIcon.vue'
import OrderSwitcher from './OrderSwitcher.vue'
import PanelTitle from '../shared/PanelTitle.vue'
import TextAction from '../shared/TextAction.vue'

const props=defineProps({s:Object,data:Object})
const profile=computed(()=>props.data['descent-profile'])
const pair=computed(()=>props.data.elevator.pair[props.s.run])
const choice=computed(()=>alternatives.find(([id])=>props.s.run===id))
const release=computed(()=>pair.value[0].release)
const pressure=computed(()=>performanceAt(props.data,release.value).q)
const stamp=t=>clock(t,props.s.utc,true)+(props.s.utc?' UTC':' EST')
</script>

<template>
 <section id="order-panel">
  <PanelTitle icon="ArrowUpDown" :size="16" title="Elevator timing"><span>Model · 1 &amp; 5</span></PanelTitle>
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
   <TextAction leading data-action="sequencePlay" icon="Play" :size="13">Play from climb</TextAction>
   <TextAction leading data-watch-jet="1" icon="Focus" :size="13">Watch tail</TextAction>
  </div>
  <div class="order-profile">
   <div class="order-head">
    <b>Descent angle</b>
    <TextAction data-study="profile" :size="12">Compare data</TextAction>
   </div>
   <UFieldGroup class="app-group order-angles" role="group" aria-label="Trajectory below horizontal, 4-second intervals">
    <ActionButton v-for="(t,i) in profile.centers" :key="t" :data-moment="t" :data-interval="i"
     :title="'Replay interval centered on '+stamp(t)">
     <time>{{clock(t,s.utc).slice(3)}}</time>
     <b>{{fmt(-profile.channels.geo.windows[4][i].angle,1)}}°</b>
    </ActionButton>
   </UFieldGroup>
   <p class="fine">Angles below horizontal from 4 s of ADS-B velocities. The path briefly became less steep. Aircraft pitch is unknown.</p>
  </div>
  <p class="order-conclusion"><b>Assessment · Low confidence</b>The baseline model favors separation during the descent. Earlier damage or a control malfunction remains possible. All cases use the same recorded flight path.</p>
  <p class="fine">Dynamic pressure uses a 5 s height difference and modeled winds. Miss distance is the horizontal residual at the mapped marker. Radio and tracking times may differ.</p>
  <div class="order-actions">
   <TextAction data-study="elevator" :size="13">Evidence</TextAction>
   <TextAction data-study="duration" :size="13">Glide test</TextAction>
   <TextAction data-study="loads" :size="13">Air loads</TextAction>
  </div>
  <div class="order-actions">
   <TextAction data-study="split" :size="13">Later fracture</TextAction>
   <TextAction data-study="turning" :size="13">Turning glides</TextAction>
  </div>
  <TextAction class="order-return" data-study="motion" :size="13">Check motion at release</TextAction>
  <TextAction leading class="order-return" data-action="baseLog" icon="RotateCcw" :size="13">Return to separate fits for all eight</TextAction>
 </section>
</template>

<style>
.order-profile{border-top:1px solid var(--edge);margin-top:11px;padding-top:7px}
.order-profile .order-head b{color:#d9e7f4;font:500 12px 'Inter Variable',sans-serif}
.order-angles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin-top:5px}
.order-angles button{display:grid;gap:3px;background:#182636;color:#bdd0e4;border-radius:6px;padding:7px 0}
.order-angles button time{font:11px var(--mono)}
.order-angles button b{font:500 12px var(--mono);color:var(--cyan)}
.order-angles button:is(:nth-child(2),:nth-child(3)) b{color:#ffcc84}
.order-angles button:hover{background:#223d55}
.order-angles button[aria-current]{box-shadow:inset 0 0 0 1px var(--amber);background:#36291b}
</style>
