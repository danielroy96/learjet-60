<script setup>
import {ref,computed} from 'vue'
import {groups} from '../../sources.js'
import ActionButton from '../shared/ActionButton.vue'
import UiIcon from '../shared/UiIcon.vue'
const {initial}=defineProps({initial:String})
const search=ref('')
const terms=computed(()=>search.value.trim().toLowerCase())
const sections=groups.map(([id,title,notes,refs])=>{
 // Notes are static publication markup from sources.js. Index the
 // displayed text only, excluding the URLs and inline icon paths.
 const el=document.createElement('template')
 el.innerHTML=notes
 return {id,title,notes,body:el.content.textContent.toLowerCase(),refs}
})
const results=computed(()=>sections.map(({id,title,notes,body,refs})=>{
 const all=title.toLowerCase().includes(terms.value)
 const list=all?refs:refs.filter(([name,,desc])=>(name+' '+desc).toLowerCase().includes(terms.value))
 const visible=all||body.includes(terms.value)||!!list.length
 const opened=!!terms.value?visible:initial===id||initial==='all'&&id==='official'
 return {id,title,notes,list,visible,opened}
}))
const matches=computed(()=>results.value.some(x=>x.visible))
</script>

<template>
 <div class="source-summary">
  <p>Independent reconstruction · Evidence checked 22 December 2026. Preliminary, subject to revision.</p>
  <p>
   <a target="_blank" rel="noopener noreferrer" href="https://github.com/danielroy96/learjet-60">Source code &amp; data processing<UiIcon name="ArrowUpRight" :size="14"/></a> ·
   <ActionButton class="text-link" data-action="records">Browse flight records</ActionButton> ·
   <ActionButton class="text-link" data-action="csv">Download replay CSV <UiIcon name="Download" :size="14"/></ActionButton> ·
   <ActionButton class="text-link" data-action="mapExport">Download map data <UiIcon name="Map" :size="14"/></ActionButton>
  </p>
  <UInput v-model="search" type="search" class="source-search" variant="none" name="sources"
   placeholder="Search sources and methods" aria-label="Search sources and methods"/>
 </div>
 <details v-for="item in results" :key="item.id" :hidden="!item.visible" :open="item.opened" class="source-group">
  <summary>{{item.title}} <span>{{item.list.length}}</span></summary>
  <div class="notes" v-html="item.notes"/>
  <div v-for="([name,href,desc],i) in item.list" :key="href+i" class="source">
   <a target="_blank" rel="noopener noreferrer" :href="href">{{name}}<UiIcon name="ArrowUpRight" :size="14"/></a>
   <p>{{desc}}</p>
  </div>
 </details>
 <p id="nomatch" :hidden="matches" role="status">No sources matched.</p>
 <p class="fine"><a href="./third-party-notices.txt" target="_blank" rel="noopener noreferrer">Software, icon and font licences<UiIcon name="ArrowUpRight" :size="14"/></a></p>
 <p class="fine">Coverage is limited to verifiable public evidence. No independent primary radar series, complete FAA surveillance file, original cockpit radar display or recorder transcript could be verified. Later docket releases may change this account.</p>
</template>

<style>
.source-search{display:flex;width:100%}
.source-search input:focus-visible{outline:2px solid var(--cyan)}
</style>
