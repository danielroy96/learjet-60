<script setup>
import {computed} from 'vue'
import {inCockpit} from '../../cockpit.js'
import {fromRoad} from '../../observer.js'
import {cutActive} from '../../separation.js'
import {focused} from '../../recoveryArea.js'
import {useRoll} from '../../performance.js'
import {glyph} from '../shared/glyph.js'
import SceneBadge from '../shared/SceneBadge.vue'
import Segment from '../shared/Segment.vue'
import OrderSwitcher from '../replay/OrderSwitcher.vue'
import {cameraChoices} from './options.js'

const {s,flat,unavailable,miss}=defineProps({s:Object,flat:Boolean,unavailable:String,miss:String})
const choices=computed(()=>cameraChoices(s,unavailable))
const locations=computed(()=>s.page==='site'&&!focused(s))
const camera=computed(()=>unavailable&&(s.cam==='orbit'||focused(s))?'top':s.cam)
const replay=computed(()=>['flight','weather','fragments'].includes(s.page))
const fragments=computed(()=>s.page==='fragments')
const partMap=computed(()=>fragments.value&&s.cam==='map')
const shedding=computed(()=>s.page==='flight'&&s.shedding)
const cloud=computed(()=>!flat&&(s.cam==='follow'||inCockpit(s)))
const pose=computed(()=>!flat&&s.cam!=='top'&&(cloud.value||useRoll(s)))
const siteCameras=[['orbit','3D'],['top','Overhead'],['street','Roadside']]
const lenses=[[0,'Fixed',null,'Wide view of the approach'],[2,'Level',null,'Look along the road at the horizon'],[1,'Track jet']]
</script>

<template>
 <div v-if="fromRoad(s)" class="road-views">
  <SceneBadge data-close="true" icon="ChevronLeft">Site</SceneBadge>
  <template v-if="!flat">
   <Segment v-if="!s.dash" :items="lenses" field="road-track" :value="s.levelRoad?2:Number(s.trackJet)" aria-label="Roadside camera"/>
   <SceneBadge data-action="roadLocate" :aria-pressed="s.locateJet" icon="Crosshair"
    aria-label="Locate aircraft" hint="Show brackets around the jet at a distance"/>
  </template>
 </div>
 <template v-else>
  <Segment v-if="choices.length" :items="choices" :field="locations?'close':'cam'"
   :value="locations?String(s.close):camera" :aria-label="locations?'Recovery area':'Camera'">
   <UTooltip v-if="s.page==='flight'&&!unavailable" text="View the last eight seconds from South Military Trail">
    <UButton type="button" color="neutral" variant="ghost" data-action="roadside" :icon="glyph('Eye')">Roadside</UButton>
   </UTooltip>
  </Segment>
  <Segment v-if="s.page==='site'&&s.close&&!unavailable" :items="siteCameras" field="cam" :value="s.cam" aria-label="Impact site camera"/>

  <div v-if="cutActive(s)" class="scene-badges">
   <SceneBadge data-component="" icon="ChevronLeft">Full aircraft</SceneBadge>
   <UBadge color="neutral" variant="outline" class="model-badge">Model · Group {{s.cut}}</UBadge>
  </div>
  <div v-else-if="focused(s)" class="scene-badges">
   <SceneBadge data-close="false" icon="ChevronLeft">All locations</SceneBadge>
   <UBadge color="neutral" variant="outline" class="model-badge">Group {{s.part}}</UBadge>
  </div>
  <template v-else-if="replay">
   <div v-if="fragments||shedding||pose||cloud" class="scene-badges">
    <template v-if="partMap">
     <SceneBadge data-action="modelNotes" icon="Info">
      {{s.mapAll?'Model · lands '+miss+' km from marker':'Model · group '+s.piece}}
     </SceneBadge>
     <SceneBadge data-action="pairMap" :aria-pressed="s.mapAll" icon="Map">
      {{s.mapAll?'Group '+s.piece+' only':'All 8 groups'}}
     </SceneBadge>
     <SceneBadge v-if="!s.mapAll" data-action="mapEnd" :icon="s.mapEnd?'Route':'LocateFixed'">
      {{s.mapEnd?'Full path':'Compare landing'}}
     </SceneBadge>
    </template>
    <SceneBadge v-else-if="fragments" data-action="modelNotes" icon="Info">
     Simulation · timing uncertain
    </SceneBadge>
    <div v-else-if="shedding" class="cloud-control">
     <SceneBadge data-action="modelNotes" icon="Info"><span id="release-count"></span></SceneBadge>
     <SceneBadge data-check="shedding" icon="X"
      aria-label="Hide simulated fragments" hint="Hide simulated fragments"/>
    </div>
    <!-- The scene updates the orientation, release and cloud readouts as it renders. -->
    <SceneBadge v-if="pose" id="pose-mode" data-action="attitude" hint="Compare orientation assumptions"
     icon="Plane"><span></span></SceneBadge>
    <div v-if="cloud" class="cloud-control">
     <SceneBadge data-action="toggleCloud" icon="CloudRain"
      hint="Show or hide clouds and rain drawn from the HRRR weather model" :aria-pressed="(inCockpit(s)?s.deckClouds:s.clouds)&&s.daylight">
      <span id="cloud-state"></span>
     </SceneBadge>
     <SceneBadge data-study="clouds" icon="Info"
      aria-label="How are clouds estimated?" hint="How are clouds estimated?"/>
    </div>
   </div>
   <OrderSwitcher v-if="s.compare" :run="s.run"/>
  </template>
 </template>
 <SceneBadge v-if="unavailable" class="flat-note" data-action="planInfo" :icon="fromRoad(s)?undefined:'Info'">
  {{unavailable==='files'?'2D · 3D view did not load':'2D · WebGL unavailable'}}
 </SceneBadge>
</template>
