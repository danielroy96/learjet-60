<script setup>
import {defineAsyncComponent,getCurrentInstance} from 'vue'
import {setControlContext} from './render.js'

const PilotControls=defineAsyncComponent(()=>import('./PilotControls.vue'))
const RadioPanel=defineAsyncComponent(()=>import('./RadioPanel.vue'))
setControlContext(getCurrentInstance().appContext)
const {state,command}=defineProps({state:Object,command:Function})
</script>

<template>
 <UApp :toaster="null" portal="#flight-controls" :scroll-body="false">
  <PilotControls v-if="state.panel||state.legend" :state="state" :command="command"/>
  <RadioPanel v-if="state.radioOpened" :state="state" :command="command"/>
 </UApp>
</template>
