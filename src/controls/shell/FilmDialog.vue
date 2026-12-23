<script setup>
import {computed,onBeforeUnmount,ref,watch} from 'vue'
import {film,chapters,chapterAt,chapterStudies,filmTime,lastFixCue,radioAt,resumeAt,skipRadio,stamp,warningAt} from '../../film.js'
import {contactDelay} from '../../impact.js'
import {glyph} from '../shared/glyph.js'
import TextAction from '../shared/TextAction.vue'
import Reference from '../shared/Reference.vue'

const video=ref(null),time=ref(0),started=ref(false),failed=ref(false),skip=ref(false)
const current=computed(()=>started.value?chapterAt(time.value):-1)
const study=computed(()=>chapterStudies[Math.max(0,current.value)])
const preference='n722bd.film.skipAtc'
try{skip.value=localStorage.getItem(preference)==='1'}catch{/* Keep the choice in memory when storage is disabled. */}
let pending=null,attempt=0,closed=false

function follow(){
 const el=video.value
 if(!el||closed||failed.value||pending!==null)return
 time.value=skipRadio(el,skip.value)
}
watch(skip,value=>{
 try{localStorage.setItem(preference,value?'1':'0')}catch{/* Playback still works without storage. */}
 if(pending!==null)pending=filmTime(pending,value)
 if(started.value)follow()
},{flush:'sync'})

function ready(){
 const el=video.value
 if(!el||pending===null)return
 const target=filmTime(pending,skip.value)
 pending=null
 if(Math.abs(el.currentTime-target)>.25)el.currentTime=target
 time.value=target
}
function fail(){
 if(!closed){
  time.value=pending??time.value
  pending=null
  failed.value=true
 }
}
function go(t){
 const el=video.value,token=++attempt
 if(!el||closed)return
 const target=filmTime(t,skip.value)
 const retry=failed.value||el.error
 failed.value=false
 started.value=true
 time.value=target
 pending=target
 // With preload disabled some engines only accept the first seek when
 // metadata arrives. Keep play() in this click to preserve user activation.
 if(retry)el.load()
 if(el.readyState>=1)ready()
 else try{el.currentTime=target}catch{/* loadedmetadata applies the pending seek. */}
 el.play().catch(e=>{
  if(token!==attempt||closed||e.name==='AbortError'||e.name==='NotAllowedError')return
  fail()
 })
 const head=el.closest('[role=dialog]').querySelector('[data-slot=header]').getBoundingClientRect()
 const box=el.getBoundingClientRect()
 if(box.top<head.bottom||box.bottom>innerHeight){
  el.scrollIntoView({block:'nearest'})
  el.focus({preventScroll:true})
 }
}
onBeforeUnmount(()=>{
 closed=true
 const el=video.value
 if(el){el.pause();el.removeAttribute('src');el.load()}
})
</script>

<template>
 <div class="film-room">
  <div class="film-main">
   <div class="film-byline">
    <span>Dan Roy and James Darvall</span>
    <span>{{stamp(film.length)}} · English captions</span>
   </div>
   <UAlert id="film-notice" class="film-warning" color="warning" variant="subtle" :icon="glyph('TriangleAlert')" title="Distressing audio"
    :description="'The ATC recording at '+stamp(radioAt)+' includes distress calls, screaming and strong language.'">
    <template #actions>
     <UCheckbox id="film-omit" v-model="skip" size="md" class="film-omit" label="Skip ATC automatically"
      :aria-description="'Jump from '+stamp(warningAt)+' to '+stamp(resumeAt)+' during playback.'"/>
     <TextAction class="film-skip" icon="SkipForward" @click="go(resumeAt)">Skip to {{stamp(resumeAt)}}</TextAction>
    </template>
   </UAlert>
   <video ref="video" class="film-player" controls playsinline preload="none" :src="film.src" :poster="film.poster"
    :aria-label="film.title+', film'" aria-describedby="film-notice film-boundary" @play="started=true" @timeupdate="follow"
    @loadedmetadata="ready" @seeking="follow" @error="fail">
    <track kind="captions" srclang="en" label="English" :src="film.captions">
   </video>
   <UAlert v-if="failed" role="alert" class="film-error" color="error" variant="subtle" :icon="glyph('TriangleAlert')"
    title="The film could not load" description="The dashboard is still available.">
    <template #actions>
     <UButton class="film-retry" size="sm" color="neutral" variant="outline" :leading-icon="glyph('RotateCcw')" @click="go(time)">Retry at {{stamp(time)}}</UButton>
     <Reference :href="film.src">Open MP4 · 872 MB</Reference>
    </template>
   </UAlert>
   <div class="film-context">
    <span v-if="current>=0"><b>{{stamp(chapters[current][0])}}</b> {{chapters[current][1]}}</span>
    <span v-else>Explore the reconstruction</span>
    <TextAction :data-study="study[0]">{{study[1]}}</TextAction>
   </div>
   <section class="film-boundary" :class="{relevant:current===chapterAt(lastFixCue)}" aria-label="Film and replay timing">
    <p id="film-boundary">At <b>{{stamp(lastFixCue)}}</b>, the film ends its flight reconstruction at the last archived ADS-B position. The current replay adds <b>{{contactDelay}} s</b> of modelled motion to nose contact. The actual impact time remains unknown.</p>
    <div>
     <TextAction icon="Play" leading @click="go(lastFixCue)">Film at {{stamp(lastFixCue)}}</TextAction>
     <TextAction data-inspect-end="fix" @click="video?.pause()">Last fix</TextAction>
     <TextAction data-inspect-end="contact" @click="video?.pause()">Modelled contact</TextAction>
    </div>
   </section>
   <p class="film-note">The film uses synthetic narration and reflects the preliminary evidence reviewed on December 22, 2026. Its public ATC recording was edited before release.</p>
   <div class="film-links">
    <Reference href="https://github.com/danielroy96/learjet-60/tree/main/video">Sources and credits</Reference>
    <a :href="film.captions" download="The-Last-Climb.en.vtt">Download captions</a>
   </div>
  </div>
  <div class="film-index">
   <h3 id="film-chapters">Chapters <span>{{chapters.length}}</span></h3>
   <ol class="film-chapters" aria-labelledby="film-chapters">
    <li v-for="([start,name],i) in chapters" :key="start">
     <UButton block size="sm" :color="i===current?'primary':'neutral'" :variant="i===current?'soft':'ghost'" :data-chapter="i"
      :class="{active:i===current}" :aria-current="i===current?'true':undefined" :disabled="skip&&start===warningAt" @click="go(start)">
      <time>{{stamp(start)}}</time>
      <span>{{start===warningAt&&skip?'ATC recording skipped':name}}</span>
     </UButton>
    </li>
   </ol>
  </div>
 </div>
</template>

<style>
.flight-ui .evidence-dialog:has(.film-room){width:min(1150px,96vw);max-width:none;max-height:94dvh}
.film-room{display:grid;grid-template-columns:minmax(0,2.2fr) minmax(270px,1fr);gap:22px}
.film-byline,.film-context,.film-links,.film-index h3{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 14px}
.film-byline{font-size:13px;line-height:1.4;color:var(--text)}
.film-byline span:last-child{color:#acc1d6;font-size:12px}
.film-omit{min-height:30px;align-items:center;font-size:inherit}
.film-omit [data-slot=base]{width:18px;height:18px;cursor:pointer}
.film-omit [data-state=unchecked]{box-shadow:inset 0 0 0 1.5px #bdab95}
.film-omit [data-slot=base]:focus-visible{outline:2px solid var(--amber);outline-offset:2px}
.film-omit [data-slot=label]{cursor:pointer;font:inherit;color:#f8e6d0}
.film-player{display:block;width:100%;aspect-ratio:16/9;object-fit:contain;background:#060b12;border-radius:8px;scroll-margin:65px 0 4px}
.film-player:focus-visible{outline:2px solid var(--amber);outline-offset:2px}
.film-context{font-size:13px;border-bottom:1px solid var(--edge);padding:8px 0}
.film-context b{color:var(--cyan);font:12px var(--mono);margin-right:6px}
.film-boundary{padding:10px 12px 4px;margin-top:10px;background:#0d1722;border-left:2px solid #43586a;border-radius:3px}
.film-boundary.relevant{border-color:var(--cyan);background:#132832}
.film-room .film-boundary p{font-size:13px;line-height:1.55;color:#cfdeec;margin:0}
.film-boundary b{color:var(--cyan);font:500 12px var(--mono)}
.film-boundary>div{display:flex;gap:0 18px;flex-wrap:wrap}
.film-room .film-note{color:#b2c3d4;font-size:12px;margin:12px 0 6px}
.film-links{justify-content:flex-start;font-size:12px}
.film-links a{padding:4px 0}
.film-index{display:flex;flex-direction:column;min-height:0;position:relative}
.film-index h3{font-size:14px;border-bottom:1px solid var(--edge);margin:0;padding:0 7px 10px}
.film-index h3 span{font:12px var(--mono);color:var(--muted)}
.film-chapters{list-style:none;margin:0;padding:5px 0 0}
.flight-ui .film-chapters button{min-height:39px;align-items:baseline;justify-content:flex-start;gap:11px;text-align:left;white-space:normal}
.film-chapters button.active time{color:var(--amber)}
.film-chapters time{color:var(--cyan);font:12px var(--mono)}
.film-chapters button:disabled time{color:inherit}
@media(min-width:881px){
 .film-index{border-left:1px solid var(--edge);padding-left:14px}
 .film-chapters{position:absolute;top:30px;left:14px;right:0;bottom:0;overflow:auto;overscroll-behavior:contain}
}
.film-warning{margin:12px 0}
.film-error{margin-top:10px}
.film-warning [data-slot=actions]{justify-content:space-between;flex-wrap:wrap;gap:4px 14px}
@media(max-width:880px){
 .film-room{grid-template-columns:minmax(0,1fr);gap:16px}
 .film-chapters{display:grid;grid-template-columns:1fr 1fr;gap:0 8px}
 .flight-ui .film-chapters button{min-height:44px}
 .film-index h3{padding-inline:0}
}
@media(max-width:620px){
 .film-chapters{grid-template-columns:1fr}
 .film-context{padding:10px 0 6px}
}
</style>
