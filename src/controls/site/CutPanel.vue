<script setup>
import {options} from '../../drift.js'
import ActionButton from '../shared/ActionButton.vue'
import PanelTitle from '../shared/PanelTitle.vue'
import {modelGroup} from '../shared/modelGroups.js'
import LinkList from '../shared/LinkList.vue'
import LinkRow from '../shared/LinkRow.vue'
import ReplaySelect from '../shared/ReplaySelect.vue'
import TextAction from '../shared/TextAction.vue'
import SwitchRow from '../shared/SwitchRow.vue'
import Facts from '../shared/Facts.vue'
import Reference from '../shared/Reference.vue'

defineProps({
 selected:Object,run:String,zone:String,surfaces:Array,reference:Array,
 note:String,flat:Boolean,highlight:Boolean,bank:Boolean
})
</script>

<template>
 <div class="scroll-pad cut-panel">
  <PanelTitle icon="Focus" title="Separation close-up">
   <UBadge color="secondary" variant="subtle" size="sm">Model</UBadge>
  </PanelTitle>
  <p>The clock runs at one hundredth of normal speed. Drag across zero to see the illustrated part leave the aircraft.</p>
  <ReplaySelect id="cut-model" class="sim-select" label="Model assumptions" :group="modelGroup" :items="options" :value="run"/>
  <h3>Identifiable surfaces · {{zone}}</h3>
  <ActionButton v-for="p in surfaces" :key="p.id" :data-cut-part="p.id" :aria-pressed="selected.id===p.id"
   class="select-row piece-row" :class="{active:selected.id===p.id}">
   <i>{{p.id}}</i><span>{{p.name}}</span><time>{{p.time}}</time>
  </ActionButton>
  <div class="cut-data">
   <h3>{{selected.id}} · {{selected.name}}</h3>
   <Facts :rows="reference"/>
   <p>{{note}} The ballistic coefficient β is the mass divided by the product of drag coefficient and reference area. Smaller values generally correspond to greater deceleration.</p>
  </div>
  <template v-if="!flat">
   <SwitchRow data-check="cutHighlight" label="Highlight selected part" :checked="highlight"/>
   <SwitchRow data-check="fragmentRoll" label="Estimate bank at release" :checked="bank"/>
  </template>
  <LinkList :title="'Group '+selected.id+' in other views'" :items="[
   {icon:'Route',label:'Show on flight timeline',note:'The same moment in the flight replay','data-cut-jump':selected.id},
   {icon:'Focus',label:'Follow the falling fragment',note:'Camera on the fragment at quarter speed','data-watch':selected.id},
   {icon:'Map',label:'Compare the landing',note:'Predicted endpoint against the recovery marker','data-map-trial':selected.id}
  ]"/>
  <h3>What the distance means</h3>
  <p>The view moves at the jet’s estimated release velocity with the airframe held in its initial orientation. The distance compares the centre of the part with where it would be if still attached to this straight-moving reference.</p>
  <p>Each 5 ms sample comes from the selected flight-to-ground model. The camera widens as the gap grows. The aircraft and parts always share a scale. A fine amber line traces any hidden edges of the selected part.</p>
  <p>Release times, cuts and rotation are illustrative. No timed close-up was available. The calculation omits the jet’s wake, contact, airframe rotation and flex. Surfaces can overlap as a result. Groups 3, 4, 6 and 8 have no confirmed side or mounting point, so the close-up omits them.</p>
  <LinkRow>
   <TextAction icon="Plane" leading data-component="">Complete aircraft</TextAction>
   <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/separation.md">Method and checks</Reference>
  </LinkRow>
 </div>
</template>
