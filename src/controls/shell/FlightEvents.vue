<script setup>
import {clock,parts} from '../../data.js'
import {casesFor,options} from '../../drift.js'
import {interval,offsetsAt} from '../../flightEvents.js'
import TextAction from '../shared/TextAction.vue'
import ActionButton from '../shared/ActionButton.vue'
import UiIcon from '../shared/UiIcon.vue'
import LinkRow from '../shared/LinkRow.vue'
import PanelNote from '../shared/PanelNote.vue'

const {state,data}=defineProps({state:Object,data:Object})
const group=casesFor(state,data)[state.piece-1]
const model=options.find(([key])=>state.run===key)?.[1]
const zone=state.utc?'UTC':'EST'
const events=offsetsAt(group.release)
</script>

<template>
 <article class="ref-card">
  <p>Model · {{model}}</p>
  <ActionButton class="ref-back" :data-ref-jump="group.release">
   <b>{{group.id}} · {{parts[group.id-1].name}}</b>
   <time>{{clock(group.release,state.utc,true)}} {{zone}}</time>
   <UiIcon name="LocateFixed" :size="15"/>
  </ActionButton>
  <p>Select an event to move the replay to its published time. The final column compares the modelled release of group {{group.id}} with each event.</p>
  <div class="ref-entry ref-header"><span>Event</span><span>{{zone}}</span><span>Group {{group.id}} release</span></div>
  <ActionButton v-for="event in events" :key="event.index" class="ref-entry" :data-ref-jump="event.t" :title="event.description">
   <span><b>{{event.label}}</b><small>{{event.source}}</small></span>
   <time>{{clock(event.t,state.utc,event.source==='ADS-B')}}</time>
   <span>{{interval(event.delta)}}</span><UiIcon name="ArrowUpRight" :size="14"/>
  </ActionButton>
  <p class="fine">The timeline shows seconds since the event named on the left. This table keeps the selected release fixed as the cursor moves.</p>
  <PanelNote>
   Radio call times follow the NTSB chronology. A call can follow the event it describes. The two clocks may differ, and no call confirms a separation time. The last archived fix was above ground.
  </PanelNote>
  <LinkRow>
   <TextAction data-action="fixComparison">Compare aircraft fixes near release</TextAction>
   <TextAction data-study="offset">Check the radio and tracking clocks</TextAction>
  </LinkRow>
 </article>
</template>
