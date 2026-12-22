<script setup>
import {alternatives} from '../../sequence.js'
import ActionButton from '../shared/ActionButton.vue'
defineProps({run:{type:String,required:true}})
</script>

<template>
 <UFieldGroup role="group" aria-label="Modelled release of elevator groups 1 and 5" class="order-switch">
  <ActionButton v-for="[id,short,full] in alternatives" :key="id" :data-alternative="id"
   :aria-pressed="run===id" :title="full">{{short}}</ActionButton>
 </UFieldGroup>
</template>
