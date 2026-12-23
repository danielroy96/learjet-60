<script setup>
import {parts} from '../../data.js'
import ActionButton from '../shared/ActionButton.vue'
import PanelTitle from '../shared/PanelTitle.vue'
import TextAction from '../shared/TextAction.vue'
import SwitchRow from '../shared/SwitchRow.vue'
import Disclosure from '../shared/Disclosure.vue'
import LinkRow from '../shared/LinkRow.vue'
import Facts from '../shared/Facts.vue'
import Reference from '../shared/Reference.vue'

defineProps({selected:Object,survey:Array,scenario:String,comparison:Array,nearby:Boolean,show:Boolean})
</script>

<template>
 <div class="scroll-pad area-panel">
  <PanelTitle icon="MapPinned" title="Recovery area">
   <UBadge size="sm" color="neutral" variant="soft">Figure 4</UBadge>
  </PanelTitle>
  <div class="area-parts" role="group" aria-label="Select recovery group">
   <ActionButton v-for="p in parts" :key="p.id" :data-area="p.id" :title="p.name"
    :aria-label="p.id+' · '+p.name" :aria-pressed="p.id===selected.id">{{p.id}}</ActionButton>
  </div>
  <h3>{{selected.id}} · {{selected.name}}</h3>
  <p>{{selected.detail}}</p>
  <p>The white circle represents the printed map dot at this scale. The actual location uncertainty is unknown.</p>
  <Facts :rows="survey"/>
  <h3>Compare with the simulation</h3>
  <p>{{scenario}} · Group {{selected.id}}</p>
  <Facts :rows="comparison"/>
  <SwitchRow v-if="nearby" label="Show projected landing" data-check="siteFit" :checked="show"/>
  <p v-else>This landing falls beyond the close-up. Open the landing map to compare.</p>
  <p v-if="show">The cyan marker is the horizontal result of a fall to the impact-site elevation. It is drawn on this terrain for comparison. The calculation omits collisions with buildings and vegetation.</p>
  <LinkRow>
   <TextAction :data-map-trial="selected.id" data-landing="1">Open the landing map</TextAction>
   <TextAction :data-area-release="selected.id">Go to release in replay</TextAction>
  </LinkRow>
  <Disclosure label="Survey and limits">
   <p>The 2026 county photos and 2025 USGS elevations predate the accident. NAVD88 is the survey height reference. Terrain is at true scale. Roofs use laser returns with {{selected.id===1?'boundaries estimated from the photo':'county footprint polygons'}}. Tree shapes and façades are illustrative. Heights around the approximate dot describe bare ground. They cannot identify a roof, tree or parcel where a piece was recovered.</p>
   <LinkRow>
    <TextAction data-source="official">NTSB report and map</TextAction>
    <Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/terrain.md">Terrain method</Reference>
   </LinkRow>
  </Disclosure>
  <TextAction icon="ChevronLeft" leading data-close="false">All recovery locations</TextAction>
 </div>
</template>
