<script setup>
import {computed,ref,watch} from 'vue'
import {clock} from '../data.js'
import {exchanges,playbackStart} from '../radioTimeline.js'
import {prepareRadio} from '../radioAudio.js'

const {state,command}=defineProps({state:Object,command:Function})
const open=computed(()=>state.modal==='radio')
const volume=ref(55),busy=ref(false),error=ref('')
const muted=ref(false)
const radio=computed(()=>state.radio)
const current=computed(()=>exchanges[radio.value?.index])
const status=computed(()=>{
 const r=radio.value
 if(!r)return ''
 if(r.speed!==1)return 'Silent · select 1×'
 if(!current.value)return 'End of excerpts'
 if(r.within||r.queued)return current.value.label+(r.playing?'':' · Paused')
 return 'Next · '+current.value.label
})
const nextCall=computed(()=>{
 const r=radio.value
 if(!r)return null
 const index=r.within||r.queued?r.index+1:r.index
 return exchanges[index]??exchanges[0]
})
let loading,focusAfter
function close(){
 loading?.abort()
 loading=null
 busy.value=false
 state.modal=''
}
function restoreFocus(){
 const target=focusAfter
 focusAfter=null
 if(target?.isConnected&&target.getClientRects().length)target.focus({preventScroll:true})
}
watch(open,visible=>{
 if(visible){error.value='';focusAfter=state.radioCaller}
 else{
  loading?.abort()
  loading=null
  busy.value=false
  state.radioCaller=null
 }
},{immediate:true})
function changeVolume(value){
 muted.value=false
 volume.value=value
 command('radio-volume',value)
}
function mute(){
 if(!volume.value){changeVolume(55);return}
 muted.value=!muted.value
 command('radio-volume',muted.value?0:volume.value)
}
function disable(){
 close()
 command('radio-off')
}
async function play(t){
 if(busy.value)return
 error.value=''
 let player
 if(!radio.value){
  const controller=new AbortController()
  loading=controller
  busy.value=true
  const limit=setTimeout(()=>controller.abort(),25000)
  try{
   player=await prepareRadio(muted.value?0:volume.value,controller.signal)
   if(controller!==loading||document.hidden||!open.value){player.close();return}
  }catch(e){
   if(controller===loading)error.value=controller.signal.aborted?
    'The recording did not load in time. Select an exchange to retry.':e.message
   return
  }finally{
   clearTimeout(limit)
   if(controller===loading){loading=null;busy.value=false}
  }
 }
 focusAfter=null
 close()
 command('radio-start',{player,t})
}
</script>

<template>
 <Teleport v-if="radio&&state.settings.flight" to="#radio-controls">
  <div class="radio-strip" role="group" aria-label="ATC recording">
   <UButton size="xs" variant="ghost" color="secondary" id="radio-mute"
    :aria-pressed="muted||volume===0" :aria-label="muted||volume===0?'Unmute ATC':'Mute ATC'"
    :icon="muted||!volume?'i-lucide-volume-x':'i-lucide-volume-2'" @click="mute"/>
   <UButton size="xs" variant="ghost" color="neutral" id="radio-status" aria-haspopup="dialog"
    :data-playing="radio.within&&radio.playing&&radio.speed===1?radio.index:null"
    :aria-label="'ATC audio settings. '+status" @click="command('radio-open',$event.currentTarget)">
    <strong>ATC</strong><span>{{status}}</span>
    <time v-if="current&&radio.speed===1&&!radio.within&&!radio.queued">{{clock(current.time,state.settings.utc)}}</time>
   </UButton>
   <span v-if="current&&radio.speed===1&&radio.within" class="radio-duration">{{radio.remaining}} s left</span>
   <span class="radio-caption">Blue bars · approximate audio timing</span>
   <UButton size="xs" variant="ghost" color="secondary" id="radio-skip"
    :aria-label="'Play '+nextCall.label" :title="'Play '+nextCall.label"
    :icon="nextCall.index===0?'i-lucide-rotate-ccw':'i-lucide-skip-forward'" @click="play(playbackStart(nextCall))"/>
   <UButton size="xs" variant="ghost" color="neutral" id="radio-off" icon="i-lucide-x"
    aria-label="Turn off ATC audio" title="Turn off ATC audio" @click="disable"/>
  </div>
 </Teleport>
 <UModal :open="open" title="Air traffic control audio" description="Miami Center · Selected radio exchanges"
  :ui="{content:'pilot-notes radio-notes',overlay:'flight-shade'}" @update:open="!$event&&close()" @after:leave="restoreFocus">
  <template #body>
   <div class="radio-warning">
    <UIcon name="i-lucide-triangle-alert" class="size-5 shrink-0"/>
    <p><strong>Distressing content.</strong> The recording includes the crew’s emergency transmissions. No cockpit voice recorder audio is used.</p>
   </div>
   <p>Each selection starts the flight replay at normal speed, one second before the published event. Each excerpt from the edited recording is aligned separately. Blue bars on the 5-minute and 90-second charts mark the excerpts. Gaps do not establish radio silence.</p>
   <div class="radio-volume">
    <span>Volume</span>
    <USlider id="atc-volume" size="sm" color="secondary" aria-label="ATC volume" :model-value="muted?0:volume"
     :min="0" :max="100" :step="5" :disabled="busy" @update:model-value="changeVolume"/>
    <output>{{muted?0:volume}}%</output>
   </div>
   <UButton v-if="muted" size="sm" variant="soft" color="secondary" icon="i-lucide-volume-x"
    label="Muted · Restore volume" @click="mute"/>
   <div class="radio-heading">
    <h3>Play at 1×</h3><UBadge color="neutral" variant="soft" size="sm">{{state.settings.utc?'UTC':'EST'}}</UBadge>
   </div>
   <p v-if="!radio" class="radio-transfer">Selecting a call loads the recording from Wikimedia Commons (about 1.9 MB).</p>
   <div class="radio-calls">
    <UButton v-for="x in exchanges" :key="x.index" :disabled="busy" :data-atc-play="x.index"
     variant="outline" color="neutral" size="sm" icon="i-lucide-play" @click="play(playbackStart(x))">
     <span>{{x.label}}</span><time>{{clock(x.time,state.settings.utc)}}</time>
    </UButton>
   </div>
   <div class="radio-action" v-if="busy||error||radio">
    <p role="status" v-if="busy">Loading and verifying recording…</p>
    <UButton v-if="busy" size="sm" color="neutral" variant="outline" label="Cancel" @click="close"/>
    <p role="alert" v-if="error">{{error}}</p>
    <UButton v-if="radio" color="secondary" size="sm" variant="subtle" label="Continue at 1×" icon="i-lucide-play"
     :disabled="state.radioTime>=exchanges.at(-1).end" @click="play(state.radioTime)"/>
    <UButton v-if="radio" color="neutral" size="sm" variant="outline" label="Turn off audio" @click="disable"/>
   </div>
   <p class="radio-limit">The caption interval from precipitation to Mayday was 16.4 s. The preliminary report gives 29 s. No absolute timecode was verified. No audio is assigned to the final comment or to impact.</p>
   <p class="radio-credit"><a href="https://commons.wikimedia.org/wiki/File:N722BD_crash_ATC_traffic.oga" target="_blank" rel="noopener noreferrer">Wikimedia Commons</a> credits the Federal Aviation Administration and Nathalia Gadelha Filgueiras.
    <a href="https://commons.wikimedia.org/w/index.php?oldid=1295347587" target="_blank" rel="noopener noreferrer">Captions</a> ·
    <a href="https://github.com/danielroy96/learjet-60/blob/main/docs/radio.md" target="_blank" rel="noopener noreferrer">Timing method</a>
   </p>
  </template>
 </UModal>
</template>
