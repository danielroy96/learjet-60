<script setup>
import {inCockpit} from '../../cockpit.js'
import ActionButton from '../shared/ActionButton.vue'
import {glyph} from '../shared/glyph.js'
import UiIcon from '../shared/UiIcon.vue'
import EventLog from './EventLog.vue'
import OrderPanel from './OrderPanel.vue'
import PanelTitle from '../shared/PanelTitle.vue'

defineProps({s:Object,data:Object})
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
  <div class="impact-links">
   <div class="quality-note"/>
   <UButton type="button" size="xs" color="primary" variant="link" data-action="toImpact" :trailing-icon="glyph('ChevronRight')">Impact</UButton>
  </div>
  <div class="flight-jumps">
   <UButton type="button" size="sm" color="neutral" variant="soft" data-action="records" :icon="glyph('Clock3')">Go to time or fix</UButton>
   <UButton type="button" size="sm" color="secondary" variant="soft" data-action="sequence" :aria-pressed="s.compare"
    :icon="glyph(s.compare?'Radio':'ArrowUpDown')">{{s.compare?'Event log':'Elevator timing'}}</UButton>
  </div>
 </div>
 <div v-if="inCockpit(s)" id="pilot-controls" class="flight-ui dark"/>
 <OrderPanel v-else-if="s.compare" :s="s" :data="data"/>
 <EventLog v-else :s="s" :data="data"/>
</template>
