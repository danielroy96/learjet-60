<script setup>
import {computed} from 'vue'
import Disclosure from '../shared/Disclosure.vue'
import Facts from '../shared/Facts.vue'
import Reference from '../shared/Reference.vue'
import {positionDetails} from './positionDetails.js'
import PanelNote from '../shared/PanelNote.vue'
import TextAction from '../shared/TextAction.vue'

const props=defineProps({state:Object,data:Object})
const details=computed(()=>positionDetails(props.state,props.data))
const quality=computed(()=>details.value.quality)
</script>

<template>
 <div class="readout">
  <p>{{details.when}} · {{details.record}}</p>
  <Facts :rows="details.values"/>
  <Disclosure v-if="quality" class="quality-details" :label="'Receiver fields · '+quality.when">
   <p>Latest extended record, {{quality.age}} before the selected time. The receiver combines asynchronous messages. A dash indicates a missing field.</p>
   <Facts :rows="quality.values"/>
   <p>NIC 0 means no assured containment. A zero radius cannot establish perfect accuracy. NACp is a separate category. The radio call and the transponder emergency field are different records.</p>
   <p>
    <Reference href="https://github.com/wiedehopf/readsb/blob/dev/README-json.md#trace-jsons">readsb field definitions</Reference>
    · <Reference href="./data/a9ab17.json">Raw archive</Reference>
   </p>
  </Disclosure>
  <PanelNote v-if="details.projected">The line joins the last fix to an assumed nose contact at the site. Aircraft attitude is held fixed. Times and speeds describe that line. The archive contains no observations in this interval.</PanelNote>
  <PanelNote v-else>Decimal places preserve the source values or interpolation. They do not imply survey accuracy. Flight-path angle and body pitch can differ.</PanelNote>
  <div class="records-foot">
   <TextAction leading icon="Clock3" data-action="records">Find a time or fix</TextAction>
   <TextAction icon="ArrowUpRight" data-source="track">Sources &amp; method</TextAction>
  </div>
 </div>
</template>
