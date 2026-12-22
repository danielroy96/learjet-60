<script setup>
import {computed,ref,watch,nextTick} from 'vue'
import {searchQuestions} from '../../questions.js'
import {glyph} from '../shared/glyph.js'
import ActionButton from '../shared/ActionButton.vue'
import UiIcon from '../shared/UiIcon.vue'
defineProps({selected:String})
const query=ref(''),search=ref(null),box=ref(null)
const groups=computed(()=>searchQuestions(query.value))
const total=computed(()=>groups.value.reduce((n,[,items])=>n+items.length,0))
const focusSearch=()=>search.value?.inputRef?.focus({preventScroll:true})
function keydown(e){
 const first=box.value.querySelector('button[data-study]')
 if(!first||!['Enter','ArrowDown'].includes(e.key))return
 e.preventDefault()
 if(e.key==='Enter')first.click()
 else first.focus()
}
watch(query,()=>{
 box.value.scrollTop=0
 box.value.closest('.dialog-inner').scrollTop=0
})
if(matchMedia('(pointer:fine)').matches)nextTick(focusSearch)
</script>

<template>
 <div class="question-tools">
   <UInput id="question-query" ref="search" v-model="query" type="search" size="lg" :icon="glyph('Search')" class="question-search"
    name="question-search" aria-label="Search questions" aria-controls="question-results"
    placeholder="Try elevator, climb, radar…" autocomplete="off" spellcheck="false" @keydown="keydown"/>
  <span class="fine" id="question-count" role="status">{{total}} {{total===1?'question':'questions'}}</span>
 </div>
 <div ref="box" id="question-results">
  <section v-for="[name,list] in groups" :key="name">
   <h3>{{name}}</h3>
   <ActionButton v-for="[id,question,answer] in list" :key="id" :data-study="id"
    :aria-current="selected===id?'location':undefined">
    <span><b>{{question}}</b><small>{{answer}}</small></span><UiIcon name="ArrowRight"/>
   </ActionButton>
  </section>
  <template v-if="!total">
   <UEmpty variant="naked" :icon="glyph('Search')" title="No matching questions" description="Try a shorter search, or one topic such as wind or radio.">
    <template #actions><UButton id="all-questions" type="button" size="sm" color="neutral" variant="outline" @click="query='';focusSearch()">Show all questions</UButton></template>
   </UEmpty>
  </template>
 </div>
</template>

<style>
.question-search{min-width:0;flex:1}
</style>
