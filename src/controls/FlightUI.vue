<script setup>
import RadioPanel from './RadioPanel.vue'
import PilotPanel from './PilotPanel.vue'
import DeckViews from './DeckViews.vue'
const {state,command}=defineProps({state:Object,command:Function})
let caller
function method(event){
 caller=event?.currentTarget
 command('pause')
 state.modal='method'
}
function focusCaller(){
 if(caller?.isConnected)caller.focus({preventScroll:true})
 caller=null
}
</script>

<template>
 <UApp :toaster="null" portal="#flight-controls" :scroll-body="false">
  <RadioPanel :state="state" :command="command"/>
  <Teleport v-if="state.panel" :key="'panel-'+state.epoch" :to="state.panel">
   <PilotPanel :settings="state.settings" :radio="state.radio" :reading="state.reading" :command="command" @method="method"/>
  </Teleport>
  <Teleport v-if="state.legend" :key="'legend-'+state.epoch" :to="state.legend">
   <UButton size="xs" icon="i-lucide-info" color="neutral" variant="outline" class="deck-label" @click="method">
    {{state.settings.deckRight?'Right':'Left'}} seat · Illustration
   </UButton>
   <DeckViews :value="state.settings.deckView" @select="command('preset',$event)"/>
  </Teleport>
  <UModal :open="state.modal==='method'" @after:leave="focusCaller" title="Pilot view" description="Method and limitations of the reconstruction"
   :ui="{content:'pilot-notes',overlay:'flight-shade'}" @update:open="state.modal=$event?'method':''">
   <template #body>
    <p>The cockpit is an independent illustration. No cockpit video, recorded attitude, instrument indications, or control movements were available for this view.</p>
    <h3>1. Viewpoint</h3>
    <p>The eye point is 0.388 m {{state.settings.deckRight?'right':'left'}} of the centerline and 3.35 m aft of the nose. This is an assumed position within the model. The camera moves with the airframe. Drag to look around, zoom with the wheel or pinch, and double-click to recenter.</p>
    <h3>2. Orientation</h3>
    <p>The bank illustration uses the direction of the estimated normal specific force. It assumes negligible angle of attack, sideslip, and aerodynamic side force. The alternate reference keeps the wings level. The model uses this reference outside the final five minutes or when the force estimate is insufficient. Camera tilt is independent of the path angle.</p>
    <h3>3. Panel and visibility</h3>
    <p>A historical N722BD listing identified four Collins 871 displays. Panel proportions follow a comparable Learjet 60. The flight display depicts the selected path angle and bank, groundspeed in knots, and geometric height in feet. The navigation display shows true ground track and the preceding path. The graphics are original. Dark annunciators or screens do not represent an observed power state.</p>
    <p>The cloud layer uses interpolated atmospheric analyses with illustrative small-scale structure. Visibility through the windshield, surface contamination, and the scene observed by either pilot could not be determined. The control and switch positions are illustrative.</p>
    <p><a href="https://www.aircraft.com/aircraft/218513241/n722bd-2004-learjet-60" target="_blank" rel="noopener noreferrer">N722BD equipment listing</a> ·
     <a href="https://www.element-aviation.com/wp-content/uploads/2024/07/Learjet-60-267-Export_compressed.pdf#page=3" target="_blank" rel="noopener noreferrer">Serial 267, p. 3</a> ·
     <a href="https://github.com/danielroy96/learjet-60/blob/main/docs/cockpit.md" target="_blank" rel="noopener noreferrer">Camera geometry</a></p>
   </template>
  </UModal>
 </UApp>
</template>
