import {renderControls,clearControls} from './controls/render.js'
import GuideLinks from './controls/analysis/GuideLinks.vue'
import {$} from './ui.js'
import {chapters,isChapter} from './questions.js'

const heading=key=>$(key==='sequence'?'#story-summary':'#story-'+key)
let anchor=null
export const openStudy=()=>$('#analysis [data-analysis-study]')?.dataset.analysisStudy??''
// The chapter in view, or the study that is open. The summary has no key, so
// a link copied from the top of the page stays short.
export function currentSection(){
 const pane=$('#analysis')
 if(pane.hidden)return ''
 const waiting=$('#analysis [data-pending-section]')
 if(waiting)return waiting.dataset.pendingSection
 const study=openStudy()
 if(study)return study
 const guide=$('.guide')
 if(!guide)return ''
 // Near the bottom several chapters can share the last scroll position. Keep
 // the one the reader chose until they scroll away from it.
 if(anchor?.el.isConnected&&Math.abs(anchor.el.getBoundingClientRect().top-anchor.top)<1)return anchor.key
 anchor=null
 const line=guide.getBoundingClientRect().bottom+32
 const key=chapters.findLast(([id])=>heading(id)?.getBoundingClientRect().top<=line)?.[0]
 return key&&key!=='sequence'?key:''
}
function goSection(raw=''){
 const key=raw==='sequence'?'':raw
 const el=heading(key||'sequence')
 if(!el)return
 if(key)el.scrollIntoView({block:'start'})
 else{
  $('#analysis').scrollTop=0
  window.scrollTo(0,0)
 }
 el.setAttribute('tabindex','-1')
 el.focus({preventScroll:true})
 anchor={el,key,top:el.getBoundingClientRect().top}
}
// True when the chapter is on the page already, so nothing needs rebuilding.
export function showChapter(key){
 if(!isChapter(key)||!$('.guide'))return false
 goSection(key)
 return true
}
export function unbindGuide(){
 clearControls($('.guide'))
 anchor=null
}
export function bindGuide(s){
 renderControls($('.guide'),GuideLinks,{initial:s.section,current:currentSection,jump:goSection})
}
