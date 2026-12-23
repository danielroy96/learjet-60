<script setup>
import PilotPanel from './PilotPanel.vue'
import SeatPanel from './SeatPanel.vue'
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
  <Teleport v-if="state.panel" :key="'panel-'+state.epoch" :to="state.panel">
   <SeatPanel v-if="state.settings.parked" :settings="state.settings" :command="command" @method="method"/>
   <PilotPanel v-else :settings="state.settings" :radio="state.radio" :reading="state.reading" :command="command" @method="method"/>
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
    <p>The eye point is 0.388 m {{state.settings.deckRight?'right':'left'}} of the centreline and 3.45 m aft of the nose. This is an assumed position within the model. {{state.settings.parked?'The aircraft is level and at rest.':'The camera moves with the airframe.'}} Drag to look around, zoom with the wheel or pinch, and double-click to recentre.</p>
    <h3>2. Cockpit model</h3>
    <p>The arrangement follows photographs of this airframe, serial 271, under an earlier registration, photographs of serial 267, and the panel drawings in the Learjet 60 Pilot’s Manual. The drawings set the panel positions. Camera positions recovered from the photographs set the glareshield, windshield and seats. The geometry and graphics are original. Dimensions that no source shows are estimates.</p>
    <h3>3. Typical states</h3>
    <p>Switches, lights, levers, engine readings, fuel, cabin pressure and radio frequencies show what is normal for the phase of flight. They follow the checklists in the Airplane Flight Manual and typical figures for the type. None is a record of this aircraft or of anything the crew did.</p>
    <template v-if="state.settings.parked">
     <h3>4. Displays</h3>
     <p>The aircraft is shown ready to taxi: engines idling, parking brake set and pitot heat still off, which lights its annunciators. Flight replay fills the displays from the recorded track. Equipment and trim may have changed before the accident.</p>
    </template>
    <template v-else>
     <p>From the start of the descent at 12:48:17 EST these systems keep their earlier state, and the autopilot lights go out because its state is unknown. No system failure or stall warning is shown.</p>
     <h3>4. Orientation</h3>
     <p>The bank illustration uses the direction of the estimated normal specific force. It assumes negligible angle of attack, sideslip, and aerodynamic side force. The alternate reference keeps the wings level. The model uses this reference outside the final five minutes or when the force estimate is insufficient. During the last 0.36 s, the default site fit adjusts bank to match an assumed wing orientation. Motion only holds the final estimate. Camera tilt is independent of the path angle.</p>
     <h3>5. Displays and visibility</h3>
     <p>Altitude is the archived pressure altitude, estimated from geometric height after it froze. Airspeed, Mach number, wind and heading come from the track and the weather model. Before 12:44:33 EST, airspeed uses groundspeed alone, up to a typical cruise Mach number. Pitch is the path angle. The direct course to Freeport follows the reported clearance.</p>
     <p>The airspeed readout turns red and flashes where the modelled speed exceeds the operating limit. PULL UP and the master warning light appear where the modelled descent meets the ground proximity system’s sink rate limit, below 2,450 ft. These show how the equipment would be expected to respond. They do not reproduce what the pilots saw. The displays leave out weather radar and traffic.</p>
     <p>The cloud layer uses interpolated atmospheric analyses with illustrative small-scale structure. Visibility through the windshield, surface contamination, and the scene observed by either pilot could not be determined.</p>
    </template>
    <p><a href="https://aircraftexchange.com/jet-aircraft-for-sale/details/845/2004-bombardier-learjet-60" target="_blank" rel="noopener noreferrer">Serial 271 photographs</a> ·
     <a href="https://www.aircraft.com/aircraft/218513241/n722bd-2004-learjet-60" target="_blank" rel="noopener noreferrer">N722BD equipment listing</a> ·
     <a href="https://www.element-aviation.com/wp-content/uploads/2024/07/Learjet-60-267-Export_compressed.pdf#page=3" target="_blank" rel="noopener noreferrer">Serial 267, p. 3</a> ·
     <a href="https://sprinkle.com/aircraft/manuals/learjet-11/learjet-60-929/poh/learjet-60-pilots-manual-101425" target="_blank" rel="noopener noreferrer">Pilot’s Manual</a> ·
     <a href="https://github.com/danielroy96/learjet-60/blob/main/docs/cockpit.md" target="_blank" rel="noopener noreferrer">Geometry and references</a></p>
   </template>
  </UModal>
</template>
