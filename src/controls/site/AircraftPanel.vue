<script setup>
import ActionButton from '../shared/ActionButton.vue'
import {glyph} from '../shared/glyph.js'
import UiIcon from '../shared/UiIcon.vue'
import PanelTitle from '../shared/PanelTitle.vue'
import TextAction from '../shared/TextAction.vue'
import LinkRow from '../shared/LinkRow.vue'
import Facts from '../shared/Facts.vue'
import Reference from '../shared/Reference.vue'

const {component}=defineProps({component:String,seated:Boolean})
const components=[
 ['', 'Complete airframe'],
 ['elevator','Left elevator'],
 ['aileron','Ailerons'],
 ['fin','Right delta fin']
]
const descriptions={
 elevator:'The elevator controls pitch. Three pieces of the left elevator were recovered at two locations.',
 aileron:'Ailerons control roll. The NTSB map identifies a skin fragment without specifying a side.',
 fin:'The delta fins are fixed surfaces beneath the aft fuselage. Right fin skin was recovered northwest of impact.',
 fins:'The NTSB map identifies a ventral fin skin fragment in group 4. Its side was unspecified.'
}
const group={elevator:1,fin:2,aileron:3,fins:4}
const specifications=[
 ['Wingspan','13.34 m'],['Overall length','17.9 m'],['Height on gear','4.48 m'],
 ['Engines','2 × PW305A'],['Static takeoff thrust','4,600 lbf each'],['Standard MTOW','22,750 lb'],
 ['Published maxima','M 0.81 · 340 KIAS'],['Certified ceiling','51,000 ft']
]
const flight=[
 ['Registered owner','LR60271 LLC'],['Operator','Aurora Aviation'],['Trading as','Upper Jets'],
 ['Flight rules','IFR · Part 135'],['Mode S','A9AB17'],['Route','AUS → MYEH']
]
</script>

<template>
 <div class="scroll-pad">
  <PanelTitle icon="Plane" title="Learjet 60">
   <UBadge color="neutral" variant="soft" size="sm">60-271</UBadge>
  </PanelTitle>
  <p>Built in 2004 · Registration N722BD</p>
  <img class="photo" :src="'./n722bd.jpg'" alt="N722BD with navy tail, gold registration and white fuselage">
  <small class="attribution">
   <Reference href="https://commons.wikimedia.org/wiki/File:N722BD_Sint_Maarten_(1).jpg">Mike Illien</Reference> ·
   <Reference href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</Reference>
  </small>
  <div v-if="seated" id="seat-controls" class="flight-ui dark"/>
  <h3>Inspect a component</h3>
  <ActionButton v-for="[key,label] of components" :key="key" :data-component="key" :aria-pressed="!seated&&component===key"
   class="select-row" :class="{active:!seated&&component===key}">
   {{label}}<UiIcon :name="!seated&&component===key?'Check':'ChevronRight'" :size="15"/>
  </ActionButton>
  <p>{{descriptions[component]||'Original exterior model based on type dimensions and photographs. The intact geometry does not establish the condition of the aircraft in the descent.'}}</p>
  <TextAction v-if="group[component]" :data-part="group[component]">Show on recovery map</TextAction>
  <h3>Slow motion · first 0.1 seconds</h3>
  <div class="cut-choices">
   <UButton type="button" size="sm" color="secondary" variant="subtle" data-cut-part="1" :icon="glyph('Focus')">Left elevator</UButton>
   <UButton type="button" size="sm" color="secondary" variant="subtle" data-cut-part="2" :icon="glyph('Focus')">Right fin</UButton>
  </div>
  <h3>Type specifications</h3>
  <Facts :rows="specifications"/>
  <p>These reference specifications include the standard maximum takeoff weight. Optional limits of 23,100 and 23,500 lb exist. Actual loading, configuration and the applicable speed schedule remain unverified.</p>
  <h3>Accident flight</h3>
  <Facts :rows="flight"/>
  <p>The flight data recorder was no longer installed. The damaged cockpit voice recorder was under evaluation when the preliminary report appeared.</p>
  <h3>Earlier records · serial 271</h3>
  <p>Records under earlier registrations include a 2012 engine fastener finding and a likely 2019 bird strike involving the wing and fuselage. Neither establishes a link to this accident. The matched FAA service reports contain no elevator finding. The maintenance history is incomplete.</p>
  <LinkRow>
   <TextAction data-source="aircraft">Sources &amp; method</TextAction>
   <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/additional-records.md">Review the records and limits</Reference>
  </LinkRow>
 </div>
</template>
