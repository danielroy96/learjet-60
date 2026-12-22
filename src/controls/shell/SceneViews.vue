<script setup>
import {computed} from 'vue'
import {inCockpit} from '../../cockpit.js'
import {fromRoad} from '../../observer.js'
import {cutActive} from '../../separation.js'
import {focused} from '../../recoveryArea.js'
import {useRoll} from '../../performance.js'
import ActionButton from '../shared/ActionButton.vue'
import Segment from '../shared/Segment.vue'
import OrderSwitcher from '../replay/OrderSwitcher.vue'
import {cameraChoices} from './options.js'

const {s,flat,unavailable,miss}=defineProps({s:Object,flat:Boolean,unavailable:Boolean,miss:String})
const choices=computed(()=>cameraChoices(s,unavailable))
const locations=computed(()=>s.page==='site'&&!focused(s))
const camera=computed(()=>unavailable&&(s.cam==='orbit'||focused(s))?'top':s.cam)
const replay=computed(()=>['flight','weather','fragments'].includes(s.page))
const fragments=computed(()=>s.page==='fragments')
const partMap=computed(()=>fragments.value&&s.cam==='map')
const shedding=computed(()=>s.page==='flight'&&s.shedding)
const cloud=computed(()=>!flat&&(s.cam==='follow'||inCockpit(s)))
const pose=computed(()=>!flat&&s.cam!=='top'&&(cloud.value||useRoll(s)))
const siteCameras=[['orbit','3D'],['top','Overhead'],['street','Road view']]
const lenses=[[0,'Fixed'],[1,'Track jet']]
</script>

<template>
 <div v-if="fromRoad(s)" class="road-views">
  <ActionButton class="model-badge" data-close="true" icon="ChevronLeft" :size="14">Site</ActionButton>
  <template v-if="!flat">
   <Segment :items="lenses" field="road-track" :value="Number(s.trackJet)" aria-label="Roadside camera"/>
   <ActionButton class="model-badge" data-action="roadLocate" :aria-pressed="s.locateJet" icon="Crosshair" :size="15"
    aria-label="Locate aircraft" title="Show brackets around the jet at a distance"/>
  </template>
 </div>
 <template v-else>
  <Segment v-if="choices.length" :items="choices" :field="locations?'close':'cam'"
   :value="locations?String(s.close):camera" :aria-label="locations?'Recovery area':'Camera'">
   <ActionButton v-if="s.page==='flight'&&!unavailable" data-action="roadside" icon="Eye" :size="15"
    title="View the last eight seconds from South Military Trail">Roadside</ActionButton>
  </Segment>
  <Segment v-if="s.page==='site'&&s.close&&!unavailable" :items="siteCameras" field="cam" :value="s.cam" aria-label="Impact site camera"/>

  <div v-if="cutActive(s)" class="scene-badges">
   <ActionButton class="model-badge" data-component="" icon="ChevronLeft" :size="13">Full aircraft</ActionButton>
   <span class="model-badge">Model · Group {{s.cut}}</span>
  </div>
  <div v-else-if="focused(s)" class="scene-badges">
   <ActionButton class="model-badge" data-close="false" icon="ChevronLeft" :size="13">All locations</ActionButton>
   <span class="model-badge">Group {{s.part}}</span>
  </div>
  <template v-else-if="replay">
   <div v-if="fragments||shedding||pose||cloud" class="scene-badges">
    <template v-if="partMap">
     <ActionButton class="model-badge" data-action="modelNotes" icon="Info" :size="13">
      {{s.mapAll?'Model · '+miss+' km to dot':'Model · group '+s.piece}}
     </ActionButton>
     <ActionButton class="model-badge" data-action="pairMap" :aria-pressed="s.mapAll" icon="Map" :size="13">
      {{s.mapAll?'Group '+s.piece+' only':'All 8'}}
     </ActionButton>
     <ActionButton v-if="!s.mapAll" class="model-badge" data-action="mapEnd" :icon="s.mapEnd?'Route':'LocateFixed'" :size="13">
      {{s.mapEnd?'Full path':'Compare landing'}}
     </ActionButton>
    </template>
    <ActionButton v-else-if="fragments" class="model-badge" data-action="modelNotes" icon="Info" :size="13">
     Simulation · timing uncertain
    </ActionButton>
    <div v-else-if="shedding" class="cloud-control">
     <ActionButton class="model-badge" data-action="modelNotes" icon="Info" :size="13"><span id="release-count"></span></ActionButton>
     <ActionButton class="model-badge" data-check="shedding" icon="X" :size="13"
      aria-label="Hide simulated fragments" title="Hide simulated fragments"/>
    </div>
    <!-- The scene updates the orientation, release and cloud readouts as it renders. -->
    <ActionButton v-if="pose" id="pose-mode" class="model-badge" data-action="attitude" title="Compare orientation assumptions"
     icon="Plane" :size="13"><span></span></ActionButton>
    <div v-if="cloud" class="cloud-control">
     <ActionButton class="model-badge" data-action="toggleCloud" icon="CloudRain" :size="14"
      title="Toggle illustrative HRRR cloud and precipitation" :aria-pressed="(inCockpit(s)?s.deckClouds:s.clouds)&&s.daylight">
      <span id="cloud-state"></span>
     </ActionButton>
     <ActionButton class="model-badge" data-study="clouds" icon="Info" :size="14"
      aria-label="How are clouds estimated?" title="How are clouds estimated?"/>
    </div>
   </div>
   <OrderSwitcher v-if="s.compare" :run="s.run"/>
  </template>
 </template>
 <ActionButton v-if="unavailable" class="model-badge flat-note" data-action="planInfo" :icon="fromRoad(s)?undefined:'Info'" :size="12">
  2D · WebGL unavailable
 </ActionButton>
</template>
