<script setup>
import {computed} from 'vue'
import {eventRows} from '../../eventLog.js'
import {clock} from '../../data.js'
import ActionButton from '../shared/ActionButton.vue'
import Segment from '../shared/Segment.vue'
import UiIcon from '../shared/UiIcon.vue'
import ModelLink from './ModelLink.vue'
import PanelTitle from '../shared/PanelTitle.vue'

const props=defineProps({s:Object,data:Object})
const filters=[['all','All'],['atc','ATC']]
const entries=computed(()=>eventRows(props.s,props.data))
</script>

<template>
 <div class="feed-head">
  <PanelTitle icon="Radio" title="Event log">
   <Segment aria-label="Event sources" :items="filters" field="filter" :value="s.filter"/>
   <ActionButton class="log-parts" data-action="logParts" :aria-pressed="s.shedding"
    title="Toggle modelled separations in the log and 3D replay" :icon="s.shedding?'Check':'Plus'" :size="13">Parts</ActionButton>
  </PanelTitle>
  <ModelLink v-if="s.shedding" :run="s.run"/>
 </div>
 <!-- The active-row marker and scroll position belong to highlightEvents.
      Reset its cursor whenever the chronology changes. -->
 <div :key="[s.filter,s.shedding,s.run].join('/')" class="log">
  <ActionButton v-for="e in entries" :key="e.id?'group-'+e.id:e.index" class="event"
   :data-log-time="e.time" :data-log-release="e.id" :data-event="e.index">
   <i aria-hidden="true"/><div>
    <div class="ev-meta">
     <time>{{e.approx||e.id?'≈ ':''}}{{clock(e.time,s.utc,!!e.id||e.source==='ADS-B')}}</time>
     <span>{{e.source}}</span>
    </div>
    <b>{{e.title}}</b><p>{{e.desc}}</p>
   </div>
  </ActionButton>
 </div>
 <ActionButton class="panel-link" data-source="track" icon="Info" :size="14">
  Timing &amp; data limits <UiIcon name="ChevronRight" :size="14"/>
 </ActionButton>
</template>
