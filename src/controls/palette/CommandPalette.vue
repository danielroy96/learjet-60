<script setup>
import {computed,ref,watch,nextTick} from 'vue'
import {glyph} from '../shared/glyph.js'
import {commandGroups} from './commands.js'
import {openShortcuts,palette} from './state.js'
import {useFocusHandoff} from '../shared/focusHandoff.js'

const focus=useFocusHandoff(()=>palette.open)
const term=ref('')
// Rebuilt on opening, so times, the current view and the play state are live.
const groups=computed(()=>palette.open?commandGroups(palette.context):[])
const fuse={fuseOptions:{keys:['label','suffix','terms'],ignoreLocation:true,threshold:.25,minMatchCharLength:1,useTokenSearch:true,tokenMatch:'all'},resultLimit:40,matchAllWhenSearchEmpty:true}
watch(()=>palette.open,open=>{if(open)term.value=''})
function select(item){
 if(!item)return
 palette.open=false
 // The page regains focus and its key handlers before the view changes.
 nextTick(()=>palette.context.run(item.command))
}
function help(){
 palette.open=false
 openShortcuts()
}
</script>

<template>
 <UModal v-model:open="palette.open" :content="focus" title="Search the reconstruction" description="Jump to a view, moment, fragment or question"
  :ui="{content:'command-dialog',overlay:'flight-shade'}">
  <template #content>
   <UCommandPalette :key="palette.session" v-model:search-term="term" :groups="groups" :fuse="fuse" :icon="glyph('Search')" close
    placeholder="Search views, moments, fragments, questions…" class="h-[min(520px,78dvh)]"
    @update:open="palette.open=$event" @update:model-value="select">
    <template #empty>
     <UEmpty :icon="glyph('Search')" title="Nothing matches" description="Try a time, a part or a topic such as radar, elevator or radio." variant="naked" size="sm"/>
    </template>
    <template #footer>
     <div class="palette-foot">
      <span><UKbd value="arrowup" size="sm"/><UKbd value="arrowdown" size="sm"/> Move</span>
      <span><UKbd value="enter" size="sm"/> Open</span>
      <span><UKbd value="escape" size="sm"/> Close</span>
      <UButton size="xs" color="neutral" variant="ghost" label="All shortcuts" class="ms-auto" @click="help"/>
     </div>
    </template>
   </UCommandPalette>
  </template>
 </UModal>
</template>

<style>
.flight-ui .command-dialog{width:min(660px,94vw);max-width:none;z-index:99}
.palette-foot{display:flex;align-items:center;gap:16px;font-size:12px;color:var(--ui-text-muted)}
.palette-foot span{display:inline-flex;align-items:center;gap:4px}
@media(pointer:coarse){.palette-foot{display:none}}
</style>
