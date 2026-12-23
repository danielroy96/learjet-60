<script setup>
import {computed,ref,watch} from 'vue'
import {clock} from '../data.js'
import {audioEnd,exchanges,playbackStart} from '../radioTimeline.js'
import {prepareRadio} from '../radioAudio.js'
import {radioVolume,saveRadioVolume} from './radioPreference.js'

const {state,command}=defineProps({state:Object,command:Function})
const open=computed(()=>state.modal==='radio')
const warning=computed(()=>state.modal==='radio-warning')
const volume=ref(radioVolume.value||55),busy=ref(false),error=ref('')
const muted=ref(radioVolume.value===0)
const radio=computed(()=>state.radio?.loading?null:state.radio)
function choose(sound){
 if(!volume.value)volume.value=55
 muted.value=!sound
 close()
 command('radio-choice',sound?volume.value:0)
}
const current=computed(()=>exchanges[radio.value?.index])
const status=computed(()=>{
 const r=radio.value
 if(!r)return ''
 if(r.speed!==1)return 'Silent · select 1×'
 if(!current.value)return 'End of recording'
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
watch(warning,visible=>{
 if(visible)focusAfter=state.radioCaller
 else if(!open.value)state.radioCaller=null
},{immediate:true})
watch(open,visible=>{
 if(visible){error.value='';focusAfter=state.radioCaller}
 else{
  loading?.abort()
  loading=null
  busy.value=false
  if(!warning.value)state.radioCaller=null
 }
},{immediate:true})
function changeVolume(value){
 muted.value=false
 volume.value=value
 if(radioVolume.value!==null)saveRadioVolume(value)
 command('radio-volume',value)
}
function mute(){
 if(!volume.value){changeVolume(55);return}
 muted.value=!muted.value
 if(radioVolume.value!==null)saveRadioVolume(muted.value?0:volume.value)
 command('radio-volume',muted.value?0:volume.value)
}
function disable(){
 muted.value=true
 saveRadioVolume(0)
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
 saveRadioVolume(muted.value?0:volume.value)
 focusAfter=null
 close()
 command('radio-start',{player,t})
}
</script>

<template>
 <UModal :open="warning" title="Content warning" description="Air traffic control audio"
  :ui="{content:'pilot-notes radio-notes radio-prompt',overlay:'flight-shade'}"
  @update:open="!$event&&close()" @after:leave="restoreFocus">
  <template #body>
   <div class="radio-warning">
    <UIcon name="i-lucide-triangle-alert" class="size-5 shrink-0"/>
    <p>This replay includes real emergency radio calls from the crew of N722BD. <strong>Some listeners may find them distressing.</strong></p>
   </div>
   <p>At 1× speed, the full Wikimedia Commons recording plays, with each call at its approximate time. The controller’s last calls continue after the flight replay ends. This browser will remember your choice. You can change it under <strong>ATC audio</strong>.</p>
   <div class="radio-choices">
    <UButton color="secondary" icon="i-lucide-volume-2" label="Play with ATC audio" @click="choose(true)"/>
    <UButton color="neutral" variant="outline" icon="i-lucide-volume-x" label="Play muted" @click="choose(false)"/>
   </div>
  </template>
 </UModal>
 <Teleport v-if="state.radio?.loading&&state.settings.flight" to="#radio-controls">
  <div class="radio-strip">
   <span role="status">Loading ATC audio…</span>
   <UButton size="xs" variant="outline" color="neutral" label="Play muted" @click="choose(false)"/>
  </div>
 </Teleport>
 <Teleport v-if="radio&&state.settings.flight" to="#radio-controls">
  <div class="radio-strip" role="group" aria-label="ATC recording">
   <UButton size="xs" variant="ghost" color="secondary" id="radio-mute"
    :aria-pressed="muted||volume===0" :aria-label="muted||volume===0?'Unmute ATC':'Mute ATC'"
    :icon="muted||!volume?'i-lucide-volume-x':'i-lucide-volume-2'" @click="mute"/>
   <UButton size="xs" variant="ghost" color="neutral" id="radio-status" aria-haspopup="dialog"
    :data-playing="radio.within&&radio.playing&&radio.speed===1?radio.index:null"
    aria-description="ATC audio settings" @click="command('radio-open',$event.currentTarget)">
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
 <UModal :open="open" title="Air traffic control audio" description="Miami Center · 17:47–17:49 UTC"
  :ui="{content:'pilot-notes radio-notes',overlay:'flight-shade'}" @update:open="!$event&&close()" @after:leave="restoreFocus">
  <template #body>
   <div class="radio-warning">
    <UIcon name="i-lucide-triangle-alert" class="size-5 shrink-0"/>
    <p><strong>Distressing content.</strong> The recording includes the crew’s emergency transmissions. No cockpit voice recorder audio is used.</p>
   </div>
   <p>Each selection starts the flight replay at normal speed, one second before the call. The whole published clip plays, with the pauses that were edited out put back. Blue bars on the 5-minute and 90-second charts mark the calls.</p>
   <div class="radio-volume">
    <span>Volume</span>
    <USlider id="atc-volume" size="sm" color="secondary" aria-label="ATC volume" :model-value="muted?0:volume"
     :min="0" :max="100" :step="5" :disabled="busy" @update:model-value="changeVolume"/>
    <output>{{muted?0:volume}}%</output>
   </div>
   <UButton v-if="muted" size="sm" variant="soft" color="secondary" icon="i-lucide-volume-x"
    label="Muted · Restore volume" :disabled="busy" @click="mute"/>
   <div v-if="!radio" class="radio-choices">
    <UButton color="secondary" size="sm" icon="i-lucide-volume-2" label="Play with ATC audio" :disabled="busy" @click="choose(true)"/>
    <UButton color="neutral" variant="outline" size="sm" icon="i-lucide-volume-x" label="Play muted" :disabled="busy" @click="choose(false)"/>
   </div>
   <div class="radio-heading">
    <h3>Play at 1×</h3><UBadge color="neutral" variant="soft" size="sm">{{state.settings.utc?'UTC':'EST'}}</UBadge>
   </div>
   <p v-if="!radio" class="radio-transfer">Playing with audio or selecting a call loads the recording from Wikimedia Commons (about 1.9 MB).</p>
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
     :disabled="state.radioTime>=audioEnd" @click="play(state.radioTime)"/>
    <UButton v-if="radio" color="neutral" size="sm" variant="outline" label="Turn off audio" @click="disable"/>
   </div>
   <p class="radio-limit">One clock offset places the whole recording and fits the times in the preliminary report to about a second. The clip leaves out about 31 s: quiet intervals and a 12 s passage with calls to another flight. Those intervals are silent here. The controller’s last two calls play over the ground view.</p>
   <p class="radio-credit"><a href="https://commons.wikimedia.org/wiki/File:N722BD_crash_ATC_traffic.oga" target="_blank" rel="noopener noreferrer">Wikimedia Commons</a> credits the Federal Aviation Administration and Nathalia Gadelha Filgueiras.
    <a href="https://commons.wikimedia.org/w/index.php?oldid=1295347587" target="_blank" rel="noopener noreferrer">Captions</a> ·
    <a href="https://github.com/danielroy96/learjet-60/blob/main/docs/radio.md" target="_blank" rel="noopener noreferrer">Timing method</a>
   </p>
  </template>
 </UModal>
</template>
