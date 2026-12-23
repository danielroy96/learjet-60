<script setup>
import {computed} from 'vue'
import {eventRows} from '../../eventLog.js'
import {IMPACT} from '../../impact.js'
import {clock} from '../../data.js'
import ActionButton from '../shared/ActionButton.vue'
import Segment from '../shared/Segment.vue'
import {glyph} from '../shared/glyph.js'
import ModelLink from './ModelLink.vue'

const props=defineProps({s:Object,data:Object})
const filters=[['all','All events'],['atc','ATC calls']]
// Radio calls carry the reported emergency, so they stand apart from track
// and model rows in the same feed.
const tones={ATC:'primary','ADS-B':'info',AUS:'info'}
const entries=computed(()=>eventRows(props.s,props.data))
</script>

<template>
 <div class="feed-head">
  <h2 class="sr-only">Event log</h2>
  <div class="feed-tools">
   <Segment aria-label="Event sources" :items="filters" field="filter" size="xs" :value="s.filter"/>
   <UTooltip text="Add the modelled separations to the log and the 3D replay">
    <UButton type="button" size="xs" class="log-parts" data-action="logParts" :aria-pressed="s.shedding"
     :color="s.shedding?'secondary':'neutral'" :variant="s.shedding?'subtle':'outline'" :icon="glyph(s.shedding?'Check':'Plus')">Separations</UButton>
   </UTooltip>
  </div>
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
     <UBadge size="sm" variant="subtle" :color="tones[e.source]??(e.id?'secondary':'neutral')">{{e.source}}</UBadge>
    </div>
    <b>{{e.title}}</b><p>{{e.desc}}</p>
   </div>
  </ActionButton>
  <ActionButton v-if="s.filter==='all'" class="event" :data-log-time="IMPACT" data-action="toImpact">
   <i aria-hidden="true"/><div>
    <div class="ev-meta"><time>≈ {{clock(IMPACT,s.utc,true)}}</time><UBadge size="sm" variant="subtle" color="secondary">Model</UBadge></div>
    <b>Ground impact</b><p>Projected nose contact 0.36 s after the last fix. Inspect the crater and the limits of the video evidence.</p>
   </div>
  </ActionButton>
 </div>
 <UButton type="button" block color="neutral" variant="ghost" class="panel-link" data-source="track"
  :leading-icon="glyph('Info')" :trailing-icon="glyph('ChevronRight')" :ui="{trailingIcon:'ms-auto'}">Timing &amp; data limits</UButton>
</template>

<style>
.feed-tools{display:flex;align-items:center;justify-content:space-between;gap:8px}
.feed-head .feed-tools .seg{margin-left:0}
</style>
