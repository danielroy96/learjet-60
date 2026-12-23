<script setup>
import {computed} from 'vue'
import {clock} from '../../data.js'
import {comparingParts} from '../../partMap.js'
import ActionButton from '../shared/ActionButton.vue'
import Segment from '../shared/Segment.vue'
import UiIcon from '../shared/UiIcon.vue'
import FlightReferences from './FlightReferences.vue'

const {s,data,rows,lo,hi,zone}=defineProps({s:Object,data:Object,rows:Array,lo:Number,hi:Number,zone:String})
const compare=computed(()=>comparingParts(s))
const caption=computed(()=>s.partSpan==='focus'?'4 s around group '+s.piece:s.partSpan==='fit'?'Fit to releases':'Final 90 seconds')
const ticks=computed(()=>Array.from({length:5},(_,i)=>clock(lo+i*(hi-lo)/4,s.utc,true).slice(3)))
const spans=computed(()=>[
 ['fit','All 8',undefined,'Fit all eight groups'],
 ['focus','4 s',undefined,'Four seconds around group '+s.piece],
 ['90','90 s',undefined,'Final 90 seconds']
])
</script>

<template>
 <div class="pt-grid">
  <ActionButton class="pt-all" data-action="pairMap" icon="Map" :size="12"
   :title="compare?'Show the selected path only':'Compare all release positions and recovery markers on the landing map'">
   {{compare?'Group '+s.piece+' only':'Map all 8'}}
  </ActionButton>
  <div class="pt-axis" aria-hidden="true">
   <time v-for="(label,i) in ticks" :key="i" :style="{left:25*i+'%'}">{{label}}</time>
  </div>
  <ActionButton class="pt-zone" data-action="fixComparison" title="Compare release positions with archived aircraft fixes">
   Time · {{zone}}<UiIcon name="ArrowUpRight" :size="11"/>
  </ActionButton>
  <FlightReferences :s="s" :data="data" :lo="lo" :hi="hi"/>

  <div class="pt-names">
   <ActionButton v-for="row in rows" :key="row.id" class="pt-name" :data-lane-jump="row.id"
    :title="row.title" :aria-description="row.title" :aria-pressed="s.piece===row.id">
    <i>{{row.id}}</i><span>{{row.name}}</span><small>{{row.short}}</small>
   </ActionButton>
  </div>
  <div class="pt-lanes" role="slider" tabindex="0" aria-orientation="horizontal"
   :aria-label="'Scrub modelled separations · '+caption" :aria-valuemin="lo" :aria-valuemax="hi">
   <div v-for="row in rows" :key="row.id" :data-lane="row.id" :title="row.title">
    <em v-for="([left,width],i) in row.bands" :key="i" :style="{left:left+'%',width:width+'%'}"></em>
    <div class="pt-mark" :class="row.edge" :style="{left:row.at+'%'}" :data-pin="row.id">
     <UiIcon v-if="row.edge" :name="row.edge==='before'?'ChevronLeft':'ChevronRight'" :size="15"/>
     <i v-else></i>
    </div>
   </div>
   <div class="pt-cursor" aria-hidden="true"></div>
  </div>
  <div class="pt-clocks">
   <ActionButton v-for="row in rows" :key="row.id" class="pt-clock" :data-lane-jump="row.id"
    :title="row.title" :aria-description="'Go to '+row.title" tabindex="-1">
    <time><span>{{row.stamp.slice(0,3)}}</span>{{row.stamp.slice(3)}}</time>
   </ActionButton>
  </div>
 </div>
 <div class="pt-actions">
  <Segment :items="spans" field="part-span" :value="s.partSpan" aria-label="Separation timeline interval"/>
  <div class="pt-watch">
   <ActionButton :data-spread="s.piece" :title="'View timing ranges for group '+s.piece">Ranges</ActionButton>
   <ActionButton data-study="exposure" title="Compare dynamic pressure and Mach at the eight modelled separations">
    <span>Air</span> loads
   </ActionButton>
   <ActionButton :data-watch-jet="s.piece" :title="'Follow the jet as group '+s.piece+' separates'" icon="Plane" :size="13">
    <span>Stay with</span> jet
   </ActionButton>
   <ActionButton :data-watch="s.piece" :title="'Follow group '+s.piece+' as it separates'" icon="Play" :size="12">
    <span>Watch </span>group {{s.piece}}
   </ActionButton>
  </div>
 </div>
</template>
