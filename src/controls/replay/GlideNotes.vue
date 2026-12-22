<script setup>
import {computed} from 'vue'
import {fmt} from '../../data.js'
import ActionButton from '../shared/ActionButton.vue'
import TextAction from '../shared/TextAction.vue'

const props=defineProps({a:Object})
const stops=computed(()=>props.a.duration!=null&&props.a.heightAtEnd>0)
const plateType=computed(()=>props.a.aligned?'Aligned rectangular plate':props.a.addedDrag?'Square plate with added drag':'Low-drag square plate')
</script>

<template>
 <p v-if="a.plate"><b>{{plateType}}.</b> The model uses {{fmt(a.sigma,1)}} kg per m² of face area. During lift at
  {{fmt(a.angle,3)}}°, β changes to {{fmt(a.glideBeta,1)}} kg/m². Outside that interval the piece
  {{a.aligned?'stays aligned with the airflow.':'tumbles.'}} The orientation is illustrative.</p>
 <p><b>Early-glide test.</b> {{a.delay?'After '+a.delay+' s':'From release'}} the model applies a lift-to-drag ratio of
  {{fmt(a.ratio,2)}} toward {{a.toward}}° true {{stops?'for '+fmt(a.duration)+' s':'until landing'}}.
  <template v-if="stops">Gravity and drag alone act below {{fmt(a.heightAtEnd)}} m above the site. </template>
  Direction and motion are illustrative.</p>
 <div class="pressure-jumps">
  <ActionButton data-lift-boundary="0">Glide starts</ActionButton>
  <ActionButton data-lift-boundary="1">{{stops?'Lift ends':'Glide to landing'}}</ActionButton>
 </div>
 <p class="fine">The green line on the timeline marks the modeled glide.</p>
 <TextAction :data-study="a.plate?'plate':a.duration!=null?'duration':'glide'">Test that assumption</TextAction>
</template>
