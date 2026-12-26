<script setup>
import ActionButton from '../shared/ActionButton.vue'
import Segment from '../shared/Segment.vue'
import PanelTitle from '../shared/PanelTitle.vue'
import PanelNote from '../shared/PanelNote.vue'
import TextAction from '../shared/TextAction.vue'
import SwitchRow from '../shared/SwitchRow.vue'
import LinkRow from '../shared/LinkRow.vue'
import Reference from '../shared/Reference.vue'
import RoadMap from './RoadMap.vue'

defineProps({south:Boolean,dash:Boolean,points:String,lens:Object,flat:Boolean,bank:Boolean,separations:Array,scenario:String,zone:String})
const fields=[
 ['distance','Slant range'],['bearing','True bearing'],['elevation','Elevation angle'],['height','Height above site']
]
</script>

<template>
 <div class="scroll-pad road-panel">
  <PanelTitle icon="MapPin" title="South Military Trail"/>
  <p>Greenacres · 1 November 2026</p>
  <Segment field="road-south" :items="[[0,'150 m north'],[1,'160 m south'],[2,'Dashcam']]" :value="dash?2:Number(south)" aria-label="Sidewalk observer position"/>
  <RoadMap :points="points" :lens="lens"/>
  <div class="road-key"><span>{{dash?'Camera':'Observer'}}</span><span>Track</span><span>Impact site</span></div>
  <h3>{{dash?'Dashcam position':'Observer on west sidewalk'}}</h3>
  <div v-for="[key,label] in fields" :key="key" class="kv">
   <span>{{label}}</span><b><output :id="'road-'+key" :aria-label="label" aria-live="off"/></b>
  </div>
  <p id="road-accuracy"/>
  <template v-if="!flat">
   <SwitchRow data-action="roadRoll" label="Modelled bank" :checked="bank"/>
   <TextAction icon="Info" data-action="attitude">How is attitude estimated?</TextAction>
   <p v-if="dash">This view follows a dashcam recording. Its lens, path, utility poles and signs were fitted together. The camera looked back from a car driving north. Its speed before contact is assumed.</p>
   <p v-else>Eye height is fixed at 1.70 m above the sidewalk. Drag to change viewing direction. The level lens looks along the road. The jet enters that view near the last fix. The tracking lens follows the aircraft. The model dimensions are identical for all lenses. Brackets identify the aircraft at long range.</p>
  </template>
  <PanelNote>The last fix was about 122 m above the site. The model shifts up to 10.9 m horizontally after position containment became unknown, then projects 0.40 s to nose contact.</PanelNote>
  <LinkRow>
   <TextAction data-action="lastFix">Last fix</TextAction>
   <TextAction data-action="toImpact">Impact crater</TextAction>
   <TextAction data-study="gap">How the end is projected</TextAction>
   <TextAction data-action="videoEvidence">Compare video and simulated views</TextAction>
  </LinkRow>
  <template v-if="separations.length">
   <h3>Modelled separations · {{zone}}</h3>
   <p>{{scenario}}. Estimated times depend on the selected model. Individual fragments may be below display resolution.</p>
   <ActionButton v-for="p in separations" :key="p.id" class="select-row piece-row" :data-road-time="p.release">
    <i>{{p.id}}</i><span>{{p.name}}</span><time>{{p.time}}</time>
   </ActionButton>
  </template>
  <TextAction data-action="roadParts">All eight on the timeline</TextAction>
  <h3>About this view</h3>
  <p>The north and south viewpoints are simulated. The dashcam viewpoint is fitted to a recording. Terrain and structures represent earlier surveys. Light and fire follow the recording. Aircraft attitude and traffic at the time of the accident could not be determined.</p>
  <LinkRow>
   <TextAction data-close="true">Return to the impact site</TextAction>
   <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/observer.md">Reconstruction method</Reference>
   <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/light-and-fire.md">Light and fire</Reference>
  </LinkRow>
 </div>
</template>
