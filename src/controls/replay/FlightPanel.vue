<script setup>
import {inCockpit} from '../../cockpit.js'
import ActionButton from '../shared/ActionButton.vue'
import {glyph} from '../shared/glyph.js'
import UiIcon from '../shared/UiIcon.vue'
import EventLog from './EventLog.vue'
import OrderPanel from './OrderPanel.vue'
import PanelTitle from '../shared/PanelTitle.vue'
import Segment from '../shared/Segment.vue'

defineProps({s:Object,data:Object})
const views=[['log','Event log','Radio'],['elevator','Elevator timing','ArrowUpDown']]
const metrics=[
 ['geo','GNSS altitude','ft','ArrowUpDown'],
 ['gs','Groundspeed','kt','Gauge'],
 ['vs','Vertical speed','ft/min','ArrowDownRight'],
 ['course','Ground track','°','Compass']
]
</script>

<template>
 <div class="telemetry">
  <PanelTitle icon="Activity" title="Flight data">
   <UTooltip text="Sources and tracking quality">
    <UButton type="button" size="xs" color="secondary" variant="subtle" data-source="track" class="quality-badge"><span id="quality"/></UButton>
   </UTooltip>
  </PanelTitle>
  <!-- The replay loop writes to these leaves at display frequency. -->
  <div class="metrics">
   <div v-for="[id,label,unit,icon] in metrics" :key="id">
    <label><UiIcon :name="icon" :size="14"/><span :id="id+'-label'">{{label}}</span></label>
    <b :id="id"/> <small>{{unit}}</small>
   </div>
  </div>
  <ActionButton class="coords" data-action="sample" icon="Crosshair" :size="15" title="Inspect current position">
   <span id="coords"/><UiIcon name="ChevronRight" :size="14"/>
  </ActionButton>
  <div class="quality-note"/>
  <div class="flight-jumps">
   <UButton type="button" size="sm" color="neutral" variant="soft" data-action="records" :icon="glyph('Clock3')">Go to time or fix</UButton>
   <UButton type="button" size="sm" color="neutral" variant="soft" data-action="toImpact" :icon="glyph('MapPin')">Go to impact</UButton>
  </div>
 </div>
 <div v-if="inCockpit(s)" id="pilot-controls" class="flight-ui dark"/>
 <template v-else>
  <div class="panel-tabs">
   <Segment :items="views" field="flight-panel" :value="s.compare?'elevator':'log'" aria-label="Below the flight data"/>
  </div>
  <OrderPanel v-if="s.compare" :s="s" :data="data"/>
  <EventLog v-else :s="s" :data="data"/>
 </template>
</template>

<style>
.flight-ui .flight-jumps>*{flex:1;justify-content:center}
.panel-tabs{padding:14px 22px 0}
.panel-tabs .seg{width:100%}
.panel-tabs .seg button{flex:1;justify-content:center}
@media(max-width:345px){.panel-tabs{padding-inline:13px}}
</style>
