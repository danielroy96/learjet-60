<script setup>
import {computed,toRef} from 'vue'
import {clock,fmt,END} from '../../data.js'
import {splitCases,splitModel,extentFor} from '../../recoveryReplay.js'
import ActionButton from '../shared/ActionButton.vue'
import TextAction from '../shared/TextAction.vue'
import Reference from '../shared/Reference.vue'
import RecoveryReplay from './RecoveryReplay.vue'

const props=defineProps({file:Object,bounds:Array,utc:Boolean,settings:Object})
const models=Object.fromEntries(splitCases.map(([k])=>[k,splitModel(props.file,k)]))
const extent=extentFor(Object.values(models))
const selected=toRef(props.settings,'splitCase')
const model=computed(()=>models[selected.value])
const description=computed(()=>splitCases.find(([key])=>key===selected.value)[2])
const stamp=t=>clock(t,props.utc,true)+(props.utc?' UTC':' EST')
const staged=models.staged
const control=props.file.cases
const errors=k=>control[k].children.map(c=>fmt(c.miss)).join(' and ')+' m'
</script>
<template>
 <p>Three pieces of the left elevator were recovered at two locations. The middle section and the two outboard pieces could have left the aircraft as one assembly. We tested whether a subsequent fracture could account for the separation between the recovery sites.</p>
 <p class="fine">This earlier example used a combined mass of 5.245 kg/m² of face area, below all estimates with the balance weight retained. <TextAction data-study="assembly">Repeat the test with matched masses and free rotation</TextAction></p>
 <div class="recovery-layout">
  <RecoveryReplay id="split" :model="model" :bounds="bounds" :utc="utc" :extent="extent" :settings="settings" :initial-at="staged.split"/>
  <section>
   <div class="recovery-options" role="group" aria-label="Breakup sequence and horizontal distance to the recovery markers">
    <span>Miss distance</span><span>1 · Middle</span><span>5 · Outer</span>
    <ActionButton v-for="[key,label] in splitCases" :key="key" :data-split-case="key" :aria-pressed="key===selected" @click="selected=key">
     <span>{{label}}</span>
     <span v-for="c in models[key].children" :key="c.id">{{fmt(c.miss)}} m</span>
    </ActionButton>
   </div>
   <p>{{description}}</p>
   <div class="recovery-meta">
    <div>Aircraft release <b>{{stamp(model.release)}}</b></div>
    <div>Dynamic pressure at release <b>{{fmt(model.qRelease,2)}} kPa</b></div>
    <template v-if="model.parent.length">
     <div>Assumed division <b>{{stamp(model.split)}}</b></div>
     <div>Height at division <b>{{fmt(model.heightAtSplit)}} m</b></div>
     <div>Dynamic pressure at division <b>{{fmt(model.qSplit,2)}} kPa</b></div>
    </template>
   </div>
   <p class="fine">Select a row to change the assumptions at the same clock time. The map scale is fixed. The archive ends at {{stamp(END)}}. Only simulated fragment paths continue beyond that time.</p>
  </section>
 </div>
 <h3>What would explain the second fracture?</h3>
 <p>With a {{fmt(staged.duration,1)}} s glide in a plane oriented {{fmt(staged.bearing,1)}}° true, a split at {{fmt(staged.split-staged.release,1)}} s gave misses of {{errors('staged')}}. The section was in nearly steady flight at that time. The model shows no sudden increase in load and provides no mechanism for the fracture. Prior damage, internal stresses and oscillation are unknown.</p>
 <p>The later direct release gave misses of {{errors('late')}} without sustained lift or a second fracture in flight. In both cases the middle section faces the air broadside after division and the outer group remains nearly edge-on. If both tumbled after the glide, the misses increased to {{errors('bothTumble')}}.</p>
 <p class="fine">The two drag parameters were fitted to the later release and held fixed for the direct early comparison. The early glide was fitted separately to the same markers. Times identify calculation steps. No piece was tracked after separation. The outboard pieces are represented by a single trajectory.</p>
 <p class="fine">Allowing 5 s for the middle section to reach its full drag coefficient increased its miss to {{fmt(control.turn5.children[0].miss)}} m in the glide example and {{fmt(control.lateTurn5.children[0].miss)}} m in the later direct example. These tests do not model the rotation of a damaged surface.</p>
 <p><Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/elevator-split.md">Assumptions and equations</Reference> · <Reference href="./data/elevator-split.json">Trajectory data</Reference></p>
 <TextAction data-action="sequence">Compare the aircraft at each release time</TextAction>
</template>
