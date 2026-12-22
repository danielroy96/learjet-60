<script setup>
import {computed,onMounted} from 'vue'
import {dialog,closeDialog} from './dialog.js'
import {topics} from './topics.js'
import {useFocusHandoff} from './shared/focusHandoff.js'

onMounted(()=>{dialog.ready=true})
const focus=useFocusHandoff(()=>dialog.open)
const topic=computed(()=>topics[dialog.id])
</script>

<template>
 <UModal :content="focus" :open="dialog.open" :title="topic[0]" :description="topic[1]"
  :ui="{content:'evidence-dialog',overlay:'flight-shade',body:'dialog-inner',close:'top-3.5 end-3.5'}"
  @update:open="!$event&&closeDialog()">
  <template #body>
   <component :is="topic[2]" :key="dialog.session" v-bind="dialog.options"/>
  </template>
 </UModal>
</template>
