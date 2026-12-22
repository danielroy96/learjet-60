<script setup>
import {inCockpit} from '../../cockpit.js'
import ActionButton from '../shared/ActionButton.vue'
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
   <ActionButton data-source="track" class="type" title="Sources and tracking quality"><span id="quality"/></ActionButton>
  </PanelTitle>
  <!-- The replay loop writes to these leaves at display frequency. -->
  <div class="metrics">
   <div v-for="[id,label,unit,icon] in metrics" :key="id">
    <label><UiIcon :name="icon" :size="14"/>{{label}}</label>
    <b :id="id"/> <small>{{unit}}</small>
   </div>
  </div>
  <ActionButton class="coords" data-action="sample" icon="Crosshair" :size="15" title="Inspect current position">
   <span id="coords"/><UiIcon name="ChevronRight" :size="14"/>
  </ActionButton>
  <div class="quality-note"/>
  <div class="flight-jumps">
   <ActionButton class="time-jump" data-action="records" icon="Clock3" :size="13">Go to time or fix</ActionButton>
   <ActionButton class="time-jump" data-action="sequence" :aria-pressed="s.compare"
    :icon="s.compare?'Radio':'ArrowUpDown'" :size="13">{{s.compare?'Event log':'Elevator timing'}}</ActionButton>
  </div>
 </div>
 <div v-if="inCockpit(s)" id="pilot-controls" class="flight-ui dark"/>
 <OrderPanel v-else-if="s.compare" :s="s" :data="data"/>
 <EventLog v-else :s="s" :data="data"/>
</template>
