<script setup>
import {fromRoad} from '../../observer.js'
import {inCockpit} from '../../cockpit.js'
import {focused} from '../../recoveryArea.js'
import {isMRMS} from '../../mrms.js'
import {cutActive} from '../../separation.js'
import {visibleLayer} from '../../visible.js'
import ActionButton from '../shared/ActionButton.vue'
import UiIcon from '../shared/UiIcon.vue'
import ScanReadout from '../replay/ScanReadout.vue'
defineProps({s:Object,flat:Boolean,landing:Boolean})
const components={elevator:'Left elevator',aileron:'Ailerons',fin:'Right fin below tail'}
</script>

<template>
 <template v-if="fromRoad(s)">
  <template v-if="flat"><span>Blue · Observer</span><span>Gold · Aircraft</span></template>
  <template v-else>
   <span><UiIcon name="Eye" :size="13"/> Simulated view · {{s.dash?'Dashcam':s.south?'South':'North'}}</span>
   <span id="road-fov"></span>
   <ActionButton v-if="s.levelRoad" data-action="lastFix" title="Jump to the last ADS-B fix">Last fix</ActionButton>
  </template>
 </template>
 <div v-else-if="inCockpit(s)&&!flat" id="pilot-views" class="flight-ui dark"></div>
 <span v-else-if="cutActive(s)">{{flat?'Model · displacement from reference':'Constant velocity · fixed attitude'}}</span>
 <template v-else-if="s.page==='aircraft'">
  <span v-if="flat">Plan illustration · {{components[s.component]??'17.90 × 13.34 m'}}</span>
  <span v-else>Drag to rotate · Scroll to zoom</span>
 </template>
 <template v-else-if="focused(s)">
  <span>White ring · size of map dot</span>
  <span v-if="landing" class="swatch speed">Model landing</span>
 </template>
 <template v-else-if="s.page==='site'">
  <template v-if="s.close">
   <span class="swatch field">Main debris field</span><span>Approximate extent</span>
  </template>
  <template v-else>
   <span class="swatch parts">Recovered part</span><span class="swatch site">Impact</span>
  </template>
  <span v-if="s.siteTrack" class="swatch speed">Ground track</span>
 </template>
 <template v-else-if="s.page==='fragments'">
  <span v-if="s.cam==='follow'&&!flat" class="swatch speed" id="follow-caption"></span>
  <template v-else>
   <span class="swatch path">Aircraft</span>
   <span v-if="s.cam==='map'&&s.mapAll" class="release-symbol">Model release</span>
   <span v-else class="swatch speed">Modelled</span>
   <span class="swatch target">Recovery</span>
   <span v-if="s.cam==='map'&&s.mapAll" class="swatch site">Impact</span>
   <span v-else-if="s.cam==='map'" hidden class="map-key">White ring · size of map dot</span>
  </template>
 </template>
 <span v-else-if="visibleLayer(s)" id="sun-stamp"></span>
 <template v-else>
  <span class="swatch path">Flight path</span>
  <span v-if="isMRMS(s)" id="mosaic-stamp"></span>
  <ScanReadout v-else-if="s.page==='flight'&&(s.layer==='radar'||s.layer==='infrared')" compact :layer="s.layer"/>
  <ActionButton v-else-if="!flat&&s.page==='weather'&&s.layer==='radar'&&s.cam==='orbit'&&s.curtain"
   class="slice-info" data-action="rays">KAMX · 17:45:48 UTC <UiIcon name="Info" :size="13"/></ActionButton>
  <template v-else>
   <span class="swatch site">Impact site</span>
   <span v-if="flat">Position symbol</span>
   <ActionButton v-else data-action="attitude">1:1 aircraft · illustrative attitude <UiIcon name="Info" :size="13"/></ActionButton>
  </template>
 </template>
</template>
