<script setup>
import DeckViews from './DeckViews.vue'
import Facts from './shared/Facts.vue'

const props=defineProps({settings:Object,command:Function})
defineEmits(['method'])
const seat=right=>props.settings.deckRight===right
const equipment=[
 ['Flight displays','2 × Collins EFD-871'],['Navigation displays','2 × Collins MFD-871'],
 ['Flight management','2 × Universal UNS-1E'],['Radio tuning','2 × Collins RTU-4220']
]
</script>

<template>
 <section class="deck-panel seat-panel">
  <div class="section-title">
   <UIcon name="i-lucide-view" class="size-4"/>
   <h2>Cockpit</h2>
   <UButton size="xs" color="secondary" variant="link" label="Method" trailing-icon="i-lucide-info" @click="$emit('method',$event)"/>
  </div>
  <p>Illustrated from photographs of this airframe and the type’s manual. Switches, lights and instruments show a typical state before taxi, with both engines idling.</p>
  <div class="deck-prefs">
   <div><span>Seat</span>
    <UFieldGroup size="xs" role="group" aria-label="Pilot seat">
     <UButton v-for="right in [false,true]" :key="String(right)" :aria-pressed="seat(right)" :data-seat="right?'right':'left'"
      :color="seat(right)?'primary':'neutral'" :variant="seat(right)?'subtle':'outline'" :label="right?'Right':'Left'"
      @click="command('seat',right)"/>
    </UFieldGroup>
   </div>
   <div><span>View</span><DeckViews :value="settings.deckView" @select="command('preset',$event)"/></div>
  </div>
  <USwitch id="seat-deckScreens" size="sm" color="secondary" :model-value="settings.deckScreens" label="Displays and lights"
   class="flex-row-reverse items-center justify-between py-1.5" :ui="{label:'text-xs font-normal cursor-pointer'}"
   @update:model-value="command('option','deckScreens')"/>
  <Facts :rows="equipment"/>
  <UButton icon="i-lucide-play" block variant="subtle" size="sm" data-seat-flight label="Same seat in the flight replay" @click="command('flight')"/>
 </section>
</template>
