<script setup>
import {onMounted,onBeforeUnmount,ref} from 'vue'
import {sections} from '../../view.js'
import {details} from '../../questions.js'
import ActionButton from '../shared/ActionButton.vue'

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
 <ActionButton class="guide-top" title="Top of analysis" aria-label="Top of analysis" data-section=""
  icon="ArrowRight" @click="go('')"/>
 <ActionButton class="guide-questions" aria-label="Browse all analysis questions" title="Browse all analysis questions"
  data-action="questions" icon="Search" :size="15"><span>Questions</span></ActionButton>
 <select aria-label="Go to analysis section" :value="active" @change="go($event.target.value)">
  <option v-for="[key,title] of sections" :key="key" :value="key">{{title}}</option>
 </select>
 <div class="guide-links">
  <ActionButton v-for="[key,title] of sections" :key="key" :data-section="key"
   :aria-current="active===key?'location':undefined" @click="go(key)">{{title}}</ActionButton>
 </div>
 <ActionButton class="guide-link" title="Copy link to this section" aria-label="Copy link to this section"
  data-action="share" icon="Share2" :size="15"/>
</template>
