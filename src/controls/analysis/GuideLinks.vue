<script setup>
import {onMounted,onBeforeUnmount,ref} from 'vue'
import {sections} from '../../view.js'
import {details} from '../../questions.js'
import {glyph} from '../shared/glyph.js'
import IconButton from '../shared/IconButton.vue'
import ReplaySelect from '../shared/ReplaySelect.vue'

const {current,jump,initial}=defineProps({current:Function,jump:Function,initial:String})
const active=ref(sections[0][0])
let frame
function update(){
 frame=0
 if(document.getElementById('analysis').hidden)return
 const key=current()
 active.value=details.get(key)?.[1]||key||sections[0][0]
}
function go(key){jump(key);update()}
function schedule(){if(!frame)frame=requestAnimationFrame(update)}
onMounted(()=>{
 window.addEventListener('scroll',schedule,{capture:true,passive:true})
 window.addEventListener('resize',schedule,{passive:true})
 if(initial)go(initial)
 else update()
})
onBeforeUnmount(()=>{
 cancelAnimationFrame(frame)
 window.removeEventListener('scroll',schedule,true)
 window.removeEventListener('resize',schedule)
})
</script>

<template>
 <IconButton class="guide-top" size="sm" icon="ArrowRight" label="Top of analysis" data-section="" @click="go('')"/>
 <UTooltip text="Browse all analysis questions">
  <UButton type="button" size="sm" color="secondary" variant="subtle" class="guide-questions" aria-label="Browse all analysis questions"
   data-action="questions" :icon="glyph('Search')"><span>Questions</span></UButton>
 </UTooltip>
 <ReplaySelect id="guide-section" class="guide-section" accessible-name="Go to analysis section" size="md"
  :items="sections.map(([key,title])=>[key,title])" :value="active" :on-pick="go"/>
 <div class="guide-links">
  <UButton v-for="[key,title] of sections" :key="key" type="button" size="xs" :data-section="key"
   :color="active===key?'primary':'neutral'" :variant="active===key?'soft':'ghost'"
   :aria-current="active===key?'location':undefined" @click="go(key)">{{title}}</UButton>
 </div>
 <IconButton class="guide-link" size="sm" icon="Share2" label="Copy link to this section" data-action="share"/>
</template>

<style>
.flight-ui .guide-section{display:none}
@media(max-width:1120px){.flight-ui .guide-section{display:block;flex:1}}
</style>
