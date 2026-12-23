<script setup>
import {defineAsyncComponent,onMounted} from 'vue'
import {useToast} from '@nuxt/ui/composables'
import {ControlContext} from './render.js'
import {dialog,closeDialog} from './dialog.js'
import {palette} from './palette/state.js'
import {load} from '../loadModule.js'

const {state,command}=defineProps({state:Object,command:Function})
const panel=(loader,close)=>defineAsyncComponent({
 loader,
 onError(error,retry,fail){
  close?.()
  state.notify({title:'This panel could not load',description:'Reload the page to try again.',icon:'i-lucide-triangle-alert',color:'error'})
  fail(error)
 }
})
const PilotControls=panel(()=>load(()=>import('./PilotControls.vue')))
const RadioPanel=panel(()=>load(()=>import('./RadioPanel.vue')))
const EvidenceDialog=panel(()=>load(()=>import('./EvidenceDialog.vue')),closeDialog)
const loadPalette=()=>load(()=>import('./palette/CommandPalette.vue'))
const loadShortcuts=()=>load(()=>import('./palette/ShortcutHelp.vue'))
const CommandPalette=panel(loadPalette)
const ShortcutHelp=panel(loadShortcuts)
// Fetch search once the replay is up, so the first keystrokes after the
// shortcut are not lost while its code loads.
onMounted(()=>setTimeout(()=>Promise.all([loadPalette(),loadShortcuts()]).catch(()=>{}),2500))
state.notify=useToast().add
const toaster={position:'bottom-center',duration:3200,progress:false,max:2}
const tooltip={delayDuration:350,skipDelayDuration:250}
</script>

<template>
 <UApp :toaster="toaster" :tooltip="tooltip" portal="#flight-controls" :scroll-body="false">
  <ControlContext/>
  <PilotControls v-if="state.panel||state.legend" :state="state" :command="command"/>
  <RadioPanel v-if="state.radioOpened" :state="state" :command="command"/>
  <EvidenceDialog v-if="dialog.used"/>
  <CommandPalette v-if="palette.used"/>
  <ShortcutHelp v-if="palette.helpUsed"/>
 </UApp>
</template>
