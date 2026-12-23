<script setup>
import {END,parts,fmt} from '../../data.js'
import ActionButton from '../shared/ActionButton.vue'
import UiIcon from '../shared/UiIcon.vue'
import PanelTitle from '../shared/PanelTitle.vue'
import PanelNote from '../shared/PanelNote.vue'
import TextAction from '../shared/TextAction.vue'
import Disclosure from '../shared/Disclosure.vue'
import LinkList from '../shared/LinkList.vue'
import LinkRow from '../shared/LinkRow.vue'
import Facts from '../shared/Facts.vue'
import Reference from '../shared/Reference.vue'

defineProps({close:Boolean,selected:Object,bearing:Number,delta:Number,release:String})
const impact=[
 ['NTSB latitude','26.632833° N'],['NTSB longitude','80.113077° W'],
 ['Crater','≈ 19 × 15 ft'],['Inferred heading','011° magnetic · ≈ 003.5° true']
]
</script>

<template>
 <div class="scroll-pad">
  <PanelTitle icon="MapPinned" :title="close?'Impact site':'Recovery locations'"/>
  <p>Greenacres, Florida · 1 November 2026</p>
  <h3 v-if="close">South Military Trail</h3>
  <ActionButton v-else class="select-row" data-close="true" icon="Crosshair">
   Primary impact &amp; debris field <UiIcon name="ChevronRight" :size="16"/>
  </ActionButton>
  <ActionButton class="select-row road-open" data-action="roadside" icon="Eye">
   Roadside replay · last 8 s <UiIcon name="ChevronRight" :size="14"/>
  </ActionButton>
  <template v-if="close">
   <p>The initial impact crossed the sidewalk and westernmost lane. Soil was displaced west. The right wing and winglet left an adjacent impression consistent with the heading below.</p>
   <Facts :rows="impact"/>
   <TextAction data-action="groundCompare" icon="Compass" :size="15">Ground marks, angles and video</TextAction>
   <p>The last archived position projects about 44 m southeast of the reported site coordinate. The trace ends above the ground with NIC 0, so the final position is uncertain.</p>
   <LinkRow>
    <TextAction data-action="toImpact">Inspect the impact crater</TextAction>
    <TextAction :data-seek="END">Open the last fix</TextAction>
    <TextAction data-study="gap">Test the final gap</TextAction>
   </LinkRow>
   <p>The shaded area marks where most wreckage was found. Fragments reached the canal, school grounds, manufactured homes, roadway, field and nearby businesses. The cockpit voice recorder came from the crater.</p>
   <PanelNote>The site uses county aerial imagery and LiDAR-derived elevations. Traffic and shadows in the imagery belong to the aerial survey. Buildings and trees are approximations. The debris boundary was traced from Figure 4. The crater ellipse shows the reported size. Its placement and orientation are approximate. The location pin marks the NTSB coordinate.</PanelNote>
   <TextAction data-close="false">All recovery locations</TextAction>
  </template>
  <template v-else>
   <ActionButton v-for="p in parts" :key="p.id" class="select-row" :data-part="p.id"
    :class="{active:p.id===selected.id}" :aria-pressed="p.id===selected.id">
    <i>{{p.id}}</i>{{p.name}}<UiIcon name="ChevronRight" :size="14"/>
   </ActionButton>
   <h3>{{selected.name}}</h3>
   <TextAction :data-area="selected.id" leading icon="LocateFixed">Inspect recovery area</TextAction>
   <p>{{selected.detail}}</p>
   <p class="mono">≈ {{selected.lat.toFixed(3)}}° N, {{(-selected.lon).toFixed(3)}}° W</p>
   <p>About {{fmt(selected.mi,2)}} mi from the impact point, bearing {{fmt(bearing)}}° true.</p>
   <Disclosure class="registered" label="How the marker was located">
    <p>The NTSB map was aligned to aerial landmarks. This point is {{fmt(delta)}} m from a simpler estimate using the printed scale bar. The original dot is approximate. It could mark recovery after a piece moved on the ground.</p>
    <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/recovery-map.md">Map checks</Reference> ·
    <Reference href="./data/recovery-check.json">Coordinates</Reference>
   </Disclosure>
   <PanelNote>Positions were estimated from NTSB Figure 4. Recovery locations alone cannot establish when or where pieces separated.</PanelNote>
  </template>
  <LinkList :title="close?'Continue':'Group '+selected.id+' in other views'" :items="[
   ...close?[]:[{icon:'Clock3',label:'Model release',note:release+' · estimate','data-jump-release':selected.id}],
   {icon:'SquareStack',label:'Model the fragment’s fall',note:'Simulated path to the recovery marker','data-sim':selected.id},
   ...!close&&selected.component?[{icon:'Plane',label:'Identify on aircraft',note:'The matching control surface','data-component':selected.component}]:[],
   {icon:'BookOpen',label:'NTSB report and map method','data-source':'official'}
  ]"/>
 </div>
</template>
