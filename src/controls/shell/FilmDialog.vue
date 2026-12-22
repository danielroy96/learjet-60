<script setup>
import {computed,onBeforeUnmount,ref} from 'vue'
import {film,chapters,chapterAt,resumeAt,stamp,warningAt} from '../../film.js'
import ActionButton from '../shared/ActionButton.vue'
import UiIcon from '../shared/UiIcon.vue'
const video=ref(null),time=ref(0),started=ref(false),failed=ref(false)
const current=computed(()=>started.value?chapterAt(time.value):-1)
function go(t){
 const el=video.value
 failed.value=false;started.value=true;time.value=t
 el.currentTime=t
 el.play().catch(()=>{/* The native controls remain available. */})
}
onBeforeUnmount(()=>{
 // Stop the download as well as the sound when the dialog closes.
 const el=video.value
 if(el){el.pause();el.removeAttribute('src');el.load()}
})
</script>

<template>
 <p>A 20-minute film of this reconstruction by Dan Roy and James Darvall. The narration is synthetic, and the findings reflect the preliminary evidence of 22 December 2026.</p>
 <div class="warn film-warning">
  <UiIcon name="TriangleAlert" :size="16"/>
  <div><strong>Distressing content.</strong> Real emergency radio calls, screaming and strong language follow a warning at {{stamp(warningAt)}}.
   <ActionButton class="text-link film-skip" @click="go(resumeAt)">Skip to {{stamp(resumeAt)}}</ActionButton></div>
 </div>
 <video ref="video" class="film-player" controls playsinline preload="none" :src="film.src" :poster="film.poster"
  :aria-label="film.title+', film'" @play="started=true" @timeupdate="time=$event.target.currentTime"
  @seeking="time=$event.target.currentTime" @error="failed=true">
  <track kind="captions" srclang="en" label="English" :src="film.captions">
 </video>
 <p v-if="failed" role="alert" class="film-error">The film could not load. <a :href="film.src" target="_blank" rel="noopener noreferrer">Open the video file<UiIcon name="ArrowUpRight" :size="14"/></a></p>
 <h3 id="film-chapters">Chapters</h3>
 <ol class="film-chapters" aria-labelledby="film-chapters">
  <li v-for="([start,name],i) in chapters" :key="start">
   <button type="button" :class="{active:i===current}" :aria-current="i===current?'true':undefined" @click="go(start)">
    <time>{{stamp(start)}}</time><span>{{name}}</span>
   </button>
  </li>
 </ol>
 <p class="fine"><a href="https://github.com/danielroy96/learjet-60/tree/main/video" target="_blank" rel="noopener noreferrer">Film notes, sources and credits<UiIcon name="ArrowUpRight" :size="14"/></a></p>
</template>

<style>
.film-player{display:block;width:100%;aspect-ratio:16/9;background:#060b12;border-radius:8px}
.film-player:focus-visible{outline:2px solid var(--amber);outline-offset:2px}
.film-warning .film-skip{display:inline-flex;margin:0 0 0 4px;vertical-align:baseline}
.film-chapters{list-style:none;margin:8px 0 14px;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:2px 14px}
.film-chapters button{width:100%;min-height:36px;display:flex;align-items:baseline;justify-content:flex-start;gap:11px;padding:8px;border-radius:6px;text-align:left;font-size:12.5px;line-height:1.45;color:#c4cfdc}
.film-chapters button:hover{background:var(--hover)}
.film-chapters button.active,.film-chapters button.active time{color:var(--amber)}
.film-chapters time{color:var(--cyan);font-size:12px}
@media(max-width:620px){.film-chapters{grid-template-columns:1fr}}
</style>
