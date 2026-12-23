<script setup>
import {deckCues} from '../cockpit.js'
import {clock,fmt} from '../data.js'
import {phases} from '../deckState.js'
import DeckViews from './DeckViews.vue'

const props=defineProps({settings:Object,reading:Object,command:Function,radio:Object})
defineEmits(['method'])
const options=[
 ['deckRoll','Modeled bank'],
 ['deckClouds','HRRR cloud illustration'],
 ['deckScreens','Displays and lights']
]
const angle=x=>fmt(x,1).replace('-','−')+'°'
const seat=right=>props.settings.deckRight===right
</script>

<template>
 <section class="deck-panel">
  <div class="section-title">
   <UIcon name="i-lucide-view" class="size-4"/>
   <h2>Pilot view</h2>
   <UButton size="xs" color="secondary" variant="link" label="Method" trailing-icon="i-lucide-info" @click="$emit('method',$event)"/>
  </div>
  <p>Estimated eye position and orientation. The flight displays follow the recorded track and modeled airspeed. No cockpit readings were available.</p>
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
  <div class="deck-read">
   <span id="deck-path">Slope {{angle(reading.slope)}}</span>
   <span id="deck-bank">{{reading.bank==null?'No roll':'Bank '+angle(Math.abs(reading.bank))+(reading.bank>=0?' R':' L')}}</span>
  </div>
  <div class="deck-typical">
   <div><span>Switches, lights and engines</span><UBadge color="warning" variant="subtle" size="sm" label="Typical"/></div>
   <p><b id="deck-phase">{{reading.phase}}</b> · {{reading.phase===phases.held?'No record shows how the systems changed in the descent, so they keep their earlier state.':'A normal state for this phase, not a record of this flight.'}}</p>
  </div>
  <div class="deck-selection">
   <USwitch v-for="[key,label] in options" :key="key" :id="'pilot-'+key" size="sm" color="secondary"
    :model-value="settings[key]" :label="label" class="flex-row-reverse items-center justify-between py-1.5"
    :ui="{label:'text-xs font-normal cursor-pointer'}" @update:model-value="command('option',key)"/>
  </div>
  <UButton data-radio-setup icon="i-lucide-radio" block color="secondary" variant="subtle" size="sm"
   :label="radio?.loading?'Loading ATC audio…':'ATC audio settings'" @click="command('radio-open',$event.currentTarget)"/>
  <div class="deck-section">
   <div class="section-title">
    <UIcon name="i-lucide-clock-3" class="size-4"/><h2>Flight events</h2>
    <UBadge color="neutral" variant="soft" size="sm">{{settings.utc?'UTC':'EST'}}</UBadge>
   </div>
   <div class="deck-cues">
    <UButton v-for="[at,label] in deckCues" :key="at" :data-pilot-time="at"
     :aria-current="reading.cue===at" :color="reading.cue===at?'primary':'neutral'" variant="subtle"
     @click="command('cue',at)">
     <time>{{clock(at,settings.utc,true)}}</time><span>{{label}}</span>
    </UButton>
   </div>
   <UButton icon="i-lucide-play" block variant="subtle" size="sm" data-pilot-play label="Play final 8 seconds at 1×" @click="command('play')"/>
  </div>
  <p class="fine">ATC markers use published times. The final archived height of 325 ft is 9.25 s earlier than the time in the preliminary report. The final 0.36 s are projected to nose contact.</p>
  <UButton color="secondary" variant="link" size="sm" trailing-icon="i-lucide-arrow-right" label="Orientation assumptions" @click="command('attitude')"/>
  <UButton color="secondary" variant="link" size="sm" trailing-icon="i-lucide-arrow-right" label="Calculation record" @click="command('methods')"/>
 </section>
</template>
