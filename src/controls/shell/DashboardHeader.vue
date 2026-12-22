<script setup>
import {pages} from '../../ui.js'
import ActionButton from '../shared/ActionButton.vue'
defineProps({page:String})
const mark='./mark.svg'
</script>

<template>
 <div class="brand">
  <img :src="mark" alt="">
  <div><strong>N722BD</strong><span>Learjet 60</span></div>
 </div>
 <nav aria-label="Dashboard">
  <ActionButton v-for="[id,name,icon] in pages" :key="id" :data-page="id"
   :class="{active:id===page}" :aria-current="id===page?'page':undefined" :icon="icon" :size="17">{{name}}</ActionButton>
 </nav>
 <div class="utilities">
  <ActionButton class="status" data-source="official"><i aria-hidden="true"></i>Preliminary</ActionButton>
  <ActionButton class="film-open" data-action="film" icon="Clapperboard" :size="16" aria-label="Film" aria-haspopup="dialog" title="Watch The Last Climb · 19:48"><span>Film</span></ActionButton>
  <ActionButton class="sources" data-source="all" icon="BookOpen" :size="16" aria-label="Sources"><span>Sources</span></ActionButton>
  <ActionButton class="square" data-action="share" icon="Share2" :size="17"
   title="Copy link to this view" aria-label="Copy link to this view"/>
 </div>
</template>
