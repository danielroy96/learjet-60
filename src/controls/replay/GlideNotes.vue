<script setup>
import {computed} from 'vue'
import {fmt} from '../../data.js'
import TextAction from '../shared/TextAction.vue'

const props=defineProps({a:Object})
const stops=computed(()=>props.a.duration!=null&&props.a.heightAtEnd>0)
const turning=computed(()=>props.a.tilt!=null)
const plateType=computed(()=>turning.value?'Turning plate model':props.a.aligned?'Aligned rectangular plate':props.a.addedDrag?'Square plate with added drag':'Low-drag square plate')
</script>

<template>
 <p v-if="a.plate"><b>{{plateType}}.</b> The model uses {{fmt(a.sigma,1)}} kg per m² of face area. During lift at
  {{fmt(a.angle,3)}}°, β changes to {{fmt(a.glideBeta,1)}} kg/m². Outside that interval the piece
  {{a.aligned?'stays aligned with the airflow.':'tumbles.'}} The orientation is illustrative.</p>
 <p v-if="turning"><b>Airflow and lift.</b> After {{a.delay}} s, the model applies a lift-to-drag ratio of {{fmt(a.ratio,2)}} {{stops?'for '+fmt(a.duration)+' s':'until ground contact'}}.
  {{a.tilt?'Lift tilts '+fmt(a.tilt,2)+'° to the right of the upward normal.':'Lift stays in the vertical plane of air-relative motion.'}}
  The direction follows the changing airflow. Stable flight is assumed.
  <template v-if="stops">The group returns to tumbling {{fmt(a.heightAtEnd)}} m above the site.</template></p>
 <p v-else><b>Early-glide test.</b> {{a.delay?'After '+a.delay+' s':'From release'}} the model applies a lift-to-drag ratio of
  {{fmt(a.ratio,2)}} toward {{a.toward}}° true {{stops?'for '+fmt(a.duration)+' s':'until landing'}}.
  <template v-if="stops">Gravity and drag alone act below {{fmt(a.heightAtEnd)}} m above the site. </template>
  Direction and motion are illustrative.</p>
 <div class="pressure-jumps">
  <UButton type="button" size="sm" color="secondary" variant="soft" data-lift-boundary="0">Glide starts</UButton>
  <UButton type="button" size="sm" color="secondary" variant="soft" data-lift-boundary="1">{{stops?'Lift ends':'Glide to landing'}}</UButton>
 </div>
 <p class="fine">The green line on the timeline marks the modelled glide.</p>
 <TextAction :data-study="turning?'turning':a.plate?'plate':a.duration!=null?'duration':'glide'">Test that assumption</TextAction>
</template>
