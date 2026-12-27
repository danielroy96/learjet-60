<script setup>
import {ref,computed} from 'vue'
import {glyph} from '../shared/glyph.js'
import {investigation} from '../../investigation.js'
import {groups} from '../../sources.js'
import TextAction from '../shared/TextAction.vue'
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
const items=computed(()=>results.value.filter(x=>x.visible).map(x=>({...x,label:x.title,value:x.id})))
// A search opens every match. Otherwise the reader's own choice stands.
const chosen=ref([initial==='all'?'official':initial])
const open=computed({
 get:()=>terms.value?results.value.filter(x=>x.opened).map(x=>x.id):chosen.value,
 set:value=>{if(!terms.value)chosen.value=value}
})
</script>

<template>
 <div class="source-summary">
  <p>Independent reconstruction · NTSB record checked {{investigation.checked}} · Preliminary, subject to revision.</p>
  <p>
   <a target="_blank" rel="noopener noreferrer" href="https://github.com/danielroy96/learjet-60">Source code &amp; data processing<UiIcon name="ArrowUpRight" :size="14"/></a> ·
   <TextAction data-action="records" icon="">Browse flight records</TextAction> ·
   <TextAction data-action="csv" icon="Download">Download replay CSV</TextAction> ·
   <TextAction data-action="mapExport" icon="Map">Download map data</TextAction>
  </p>
  <UInput v-model="search" type="search" class="source-search" name="sources" size="lg" :icon="glyph('Search')"
   placeholder="Search sources and methods" aria-label="Search sources and methods"/>
 </div>
 <UAccordion v-if="matches" v-model="open" type="multiple" :items="items" :ui="{trigger:'py-3',label:'text-sm font-medium'}">
  <template #trailing="{item,open:expanded}">
   <span class="source-count"><UBadge color="neutral" variant="soft" size="sm">{{item.list.length}}</UBadge>
    <UIcon :name="glyph('ChevronDown')" :class="['size-4 transition-transform duration-200',expanded?'rotate-180':'']"/></span>
  </template>
  <template #body="{item}">
   <div :data-source-group="item.id">
    <div class="notes" v-html="item.notes"/>
    <div v-for="([name,href,desc],i) in item.list" :key="href+i" class="source">
     <a target="_blank" rel="noopener noreferrer" :href="href">{{name}}<UiIcon name="ArrowUpRight" :size="14"/></a>
     <p>{{desc}}</p>
    </div>
   </div>
  </template>
 </UAccordion>
 <div role="status"><UEmpty v-if="!matches" id="nomatch" variant="naked" :icon="glyph('Search')" title="No sources matched" description="Try an agency, a data product or a method."/></div>
 <p class="fine"><a href="./third-party-notices.txt" target="_blank" rel="noopener noreferrer">Software, icon and font licences<UiIcon name="ArrowUpRight" :size="14"/></a></p>
 <p class="fine">Coverage is limited to verifiable public evidence. No independent primary radar series, complete FAA surveillance file, original cockpit radar display or recorder transcript could be verified. Later docket releases may change this account.</p>
</template>

<style>
.flight-ui .source-search{display:flex;width:100%;margin:14px 0 8px}
.source-count{display:inline-flex;align-items:center;gap:8px;margin-inline-start:auto}
</style>
