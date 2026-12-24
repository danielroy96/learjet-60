<script setup>
import {computed} from 'vue'
import {pages} from '../../ui.js'
import {modifier} from '../palette/state.js'
import {glyph} from '../shared/glyph.js'
import IconButton from '../shared/IconButton.vue'

const props=defineProps({page:String})
const mark='./mark.svg'
// The replay controller handles data-page on the rendered buttons.
const items=computed(()=>pages.map(([id,label,icon])=>({label,icon:glyph(icon),value:id,active:id===props.page,class:id===props.page?'active':undefined,'data-page':id})))
</script>

<template>
 <div class="brand">
  <img :src="mark" alt="">
  <div><strong>N722BD</strong><span>Learjet 60</span></div>
 </div>
 <UNavigationMenu aria-label="Dashboard" class="views" :items="items" highlight color="primary" variant="link"/>
 <div class="utilities">
  <UTooltip text="The NTSB has published a preliminary report. Read the sources.">
   <UButton class="status" type="button" size="xs" color="primary" variant="subtle" data-source="official"><i aria-hidden="true"/>Preliminary</UButton>
  </UTooltip>
  <UTooltip text="Search everything" :kbds="[modifier,'K']">
   <UButton class="find" type="button" size="sm" color="neutral" variant="outline" :icon="glyph('Search')" data-action="palette"
    aria-description="Find a view, moment, fragment or question" aria-haspopup="dialog">
    <span>Search</span><i class="find-keys" aria-hidden="true"><UKbd :value="modifier" size="sm"/><UKbd value="K" size="sm"/></i>
   </UButton>
  </UTooltip>
  <UTooltip text="Watch The Last Climb · 19:48">
   <UButton class="film-open" type="button" size="sm" color="neutral" variant="outline" :icon="glyph('Clapperboard')" data-action="film"
    aria-label="Film" aria-haspopup="dialog"><span>Film</span></UButton>
  </UTooltip>
  <UTooltip text="Sources and methods">
   <UButton class="sources" type="button" size="sm" color="neutral" variant="outline" :icon="glyph('BookOpen')" data-source="all"
    aria-label="Sources"><span>Sources</span></UButton>
  </UTooltip>
  <IconButton icon="Share2" label="Copy link to this view" variant="outline" size="sm" data-action="share"/>
 </div>
</template>

<style>
/* None of the views opens a menu. The empty layer for one would cover the top
   of the page on narrow screens and catch its clicks. */
.flight-ui .views [data-slot=viewportWrapper]{display:none}
.find-keys{display:inline-flex;gap:3px;font-style:normal}
@media(max-width:1370px){.flight-ui .status{display:none}}
/* The word stays in the page as the button's name when only the icon shows. */
@media(max-width:620px),(min-width:931px) and (max-width:1050px){
 .flight-ui .find span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
}
@media(max-width:1240px){.flight-ui .find-keys{display:none}}
@media(max-width:1050px){
 .flight-ui .sources span{display:none}
 .flight-ui .views li>*{font-size:12px;gap:5px}
}
@media(min-width:931px) and (max-width:990px){
 .flight-ui .views li>*{padding-inline:4px}
 .flight-ui .utilities{gap:5px}
 header:has(>.utilities),header .flight-ui:has(>.utilities){gap:10px}
}
/* Below this width the views take a row of their own, so the names fit again. */
@media(max-width:930px){
 .flight-ui .views ul{width:100%;justify-content:space-around;gap:0}
 .flight-ui .views li>*{font-size:13px}
 .flight-ui .sources span{display:inline}
 .flight-ui .status{display:inline-flex}
}
@media(max-width:620px){
 .flight-ui .status,.flight-ui .sources span{display:none}
 .flight-ui .views li>*{flex-direction:column;justify-content:center;gap:3px;padding:0 1px 4px;font-size:10.5px}
 .flight-ui .utilities{gap:7px}
 .flight-ui .utilities button{min-width:34px;min-height:34px;justify-content:center}
}
@media(max-width:370px){
 .flight-ui .views li>*{font-size:9.5px}
 .flight-ui .utilities{gap:3px}
 .flight-ui .utilities button{min-width:32px}
}
</style>
