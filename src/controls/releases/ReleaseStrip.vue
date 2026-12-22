<script setup>
import {onMounted,onBeforeUnmount} from 'vue'
import ActionButton from '../shared/ActionButton.vue'
import UiIcon from '../shared/UiIcon.vue'
import ReleaseDetails from './ReleaseDetails.vue'
import ReleaseMarkers from './ReleaseMarkers.vue'

const props=defineProps({layout:Object,item:Object,pinned:Boolean})
const emit=defineEmits(['preview','choose','dismiss'])
function escape(e){
 if(e.key==='Escape'&&!e.defaultPrevented&&props.item&&!document.querySelector('dialog[open], [role="dialog"][data-state="open"]'))emit('dismiss')
}
onMounted(()=>document.addEventListener('keydown',escape))
onBeforeUnmount(()=>document.removeEventListener('keydown',escape))
</script>

<template>
 <template v-if="layout.overview">
  <ActionButton class="release-overview" :data-overview-release="layout.overview.id"
   :style="{right:layout.overview.right+'px'}" icon="Focus" :size="14"
   aria-label="Zoom to the first of eight modelled separations on the last 90 seconds">8 modelled separations · last 90 s</ActionButton>
  <svg class="release-guide" aria-hidden="true">
   <path :d="'M'+(layout.overview.window.x-12)+',15 L'+layout.overview.window.x+',35'"/>
   <rect class="overview-window" v-bind="layout.overview.window"/>
  </svg>
 </template>
 <template v-else>
  <ActionButton class="release-caption" data-study="groups" :style="layout.edge"
   aria-label="Modelled separations · compare all eight timing ranges">
   {{layout.caption}} <UiIcon name="ChartNoAxesCombined" :size="13"/>
  </ActionButton>
  <ReleaseDetails :item="item" :pinned="pinned" :layout="layout" @dismiss="emit('dismiss')"/>
  <ReleaseMarkers :items="layout.items" @preview="emit('preview',$event)" @choose="emit('choose')"/>
 </template>
</template>
