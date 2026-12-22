<script setup>
import {computed,onBeforeUnmount,ref,watch} from 'vue'
import {film,chapters,chapterAt,chapterStudies,filmTime,radioAt,resumeAt,stamp,warningAt} from '../../film.js'
import ActionButton from '../shared/ActionButton.vue'
import TextAction from '../shared/TextAction.vue'
import UiIcon from '../shared/UiIcon.vue'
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
 const next=filmTime(el.currentTime,skip.value)
 if(next!==el.currentTime)el.currentTime=next
 time.value=next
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
 const head=el.closest('dialog').querySelector('.dialog-head').getBoundingClientRect()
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
   <div class="film-warning" id="film-notice">
    <div class="film-message">
     <UiIcon name="TriangleAlert" :size="17"/>
     <p><b>Distressing audio</b> · The ATC recording at {{stamp(radioAt)}} includes distress calls, screaming and strong language.</p>
    </div>
    <div class="film-choices">
     <UCheckbox id="film-omit" v-model="skip" size="md" class="film-omit" label="Skip ATC automatically"
      :aria-description="'Jump from '+stamp(warningAt)+' to '+stamp(resumeAt)+' during playback.'"/>
     <ActionButton class="text-link film-skip" @click="go(resumeAt)">Skip to {{stamp(resumeAt)}} <UiIcon name="SkipForward" :size="14"/></ActionButton>
    </div>
   </div>
   <video ref="video" class="film-player" controls playsinline preload="none" :src="film.src" :poster="film.poster"
    :aria-label="film.title+', film'" aria-describedby="film-notice" @play="started=true" @timeupdate="follow"
    @loadedmetadata="ready" @seeking="follow" @error="fail">
    <track kind="captions" srclang="en" label="English" :src="film.captions">
   </video>
   <div v-if="failed" role="alert" class="film-error">
    <span>The film could not load. The dashboard is still available.</span>
    <ActionButton class="text-link film-retry" @click="go(time)">Retry at {{stamp(time)}}</ActionButton>
    <Reference :href="film.src">Open MP4 · 872 MB</Reference>
   </div>
   <div class="film-context">
    <span v-if="current>=0"><b>{{stamp(chapters[current][0])}}</b> {{chapters[current][1]}}</span>
    <span v-else>Explore the reconstruction</span>
    <TextAction :data-study="study[0]">{{study[1]}}</TextAction>
   </div>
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
     <ActionButton :data-chapter="i" :class="{active:i===current}" :aria-current="i===current?'true':undefined"
      :disabled="skip&&start===warningAt" @click="go(start)">
      <time>{{stamp(start)}}</time>
      <span>{{start===warningAt&&skip?'ATC recording skipped':name}}</span>
     </ActionButton>
    </li>
   </ol>
  </div>
 </div>
</template>

<style>
dialog:has(.film-room){width:min(1150px,96vw);max-height:94dvh}
dialog:has(.film-room) .dialog-inner{max-height:93dvh}
dialog:has(.film-room) .dialog-head{padding:10px 0;margin-bottom:15px;z-index:4}
.film-room{display:grid;grid-template-columns:minmax(0,2.2fr) minmax(270px,1fr);gap:22px}
.film-byline,.film-choices,.film-message,.film-context,.film-error,.film-links,.film-index h3{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 14px}
.film-byline{font-size:13px;line-height:1.4;color:var(--text)}
.film-byline span:last-child{color:#acc1d6;font-size:12px}
.film-warning{border-radius:8px;background:#29231d;border:1px solid #604832;padding:10px 13px;margin:12px 0}
.film-message{flex-wrap:nowrap;align-items:start;gap:9px}
.film-message svg{flex-shrink:0;color:var(--amber);margin-top:2px}
.film-message p{color:#e8d8c7;font-size:13px;line-height:1.55;margin:0;flex:1}
.film-message b{font-weight:600;color:var(--amber)}
.film-choices{margin-top:5px;padding-left:26px;font-size:13px}
.film-choices .film-omit{min-height:30px;align-items:center;font-size:inherit}
.film-choices .film-omit [data-slot=base]{width:18px;height:18px;cursor:pointer}
.film-choices .film-omit [data-state=unchecked]{box-shadow:inset 0 0 0 1.5px #bdab95}
.film-choices .film-omit [data-slot=base]:focus-visible{outline:2px solid var(--amber);outline-offset:2px}
.film-choices .film-omit [data-slot=label]{cursor:pointer;font:inherit;color:#f8e6d0}
.film-choices .film-skip,.film-context button.text-link,.film-error button.text-link{display:inline-flex;gap:6px;margin:0;min-height:30px;font-size:13px}
.film-player{display:block;width:100%;aspect-ratio:16/9;object-fit:contain;background:#060b12;border-radius:8px;scroll-margin:65px 0 4px}
.film-player:focus-visible{outline:2px solid var(--amber);outline-offset:2px}
.film-error{justify-content:start;border:1px solid #754638;background:#33201f;color:#ffe0d8;padding:10px 12px;font-size:13px;margin-top:10px;border-radius:6px}
.film-context{font-size:13px;border-bottom:1px solid var(--edge);padding:8px 0}
.film-context b{color:var(--cyan);font:12px var(--mono);margin-right:6px}
.film-room .film-note{color:#b2c3d4;font-size:12px;margin:12px 0 6px}
.film-links{justify-content:flex-start;font-size:12px}
.film-links a{padding:4px 0}
.film-index{display:flex;flex-direction:column;min-height:0;position:relative}
.film-index h3{font-size:14px;border-bottom:1px solid var(--edge);margin:0;padding:0 7px 10px}
.film-index h3 span{font:12px var(--mono);color:var(--muted)}
.film-chapters{list-style:none;margin:0;padding:5px 0 0}
.film-chapters button{width:100%;min-height:39px;display:flex;align-items:baseline;justify-content:flex-start;gap:11px;padding:8px;border-left:2px solid transparent;border-radius:5px;text-align:left;font-size:13px;line-height:1.45;color:#c4cfdc;white-space:normal}
.film-chapters button:hover{background:var(--hover)}
.film-chapters button.active{background:#30281d;border-left-color:var(--amber)}
.film-chapters button.active,.film-chapters button.active time{color:var(--amber)}
.film-chapters time{color:var(--cyan);font:12px var(--mono)}
.film-chapters button:disabled{cursor:default;color:#97a9bc;opacity:1}
.film-chapters button:disabled time{color:inherit}
@media(min-width:881px){
 .film-index{border-left:1px solid var(--edge);padding-left:14px}
 .film-chapters{position:absolute;top:30px;left:14px;right:0;bottom:0;overflow:auto;overscroll-behavior:contain}
}
@media(max-width:880px){
 .film-room{grid-template-columns:minmax(0,1fr);gap:16px}
 .film-chapters{display:grid;grid-template-columns:1fr 1fr;gap:0 8px}
 .film-chapters button{min-height:44px}
 .film-index h3{padding-inline:0}
}
@media(max-width:620px){
 .film-chapters{grid-template-columns:1fr}
 .film-choices{padding-left:0}
 .film-warning{padding:10px}
 .film-message p,.film-choices .film-skip,.film-choices{font-size:12px}
 .film-context{padding:10px 0 6px}
}
</style>
