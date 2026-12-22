import {renderControls,clearControls} from './controls/render.js'
import GuideLinks from './controls/analysis/GuideLinks.vue'
import {$} from './ui.js'
import {details} from './questions.js'
import {sections} from './view.js'

const ids=new Map(sections.map(([k,,id])=>[k,id]))
const target=k=>ids.has(k)?$(ids.get(k)):null
let anchor=null
// A phone can display an entire control while the heading above it still
// belongs to the previous section. Prefer the panel the reader just used.
// The anchor expires on scroll, as with an explicit jump from the guide.
export function markStudyControl(control){
 const el=control.closest('details[open]')
 if(!el?.isConnected||!el.closest('#analysis'))return
 for(const [key,[selector]] of details){
  if(el.matches(selector)){
   anchor={el,key,top:el.getBoundingClientRect().top}
   return
  }
 }
}
export function currentSection(){
 const g=$('.guide')
 if($('#analysis').hidden)return ''
 if(!g)return $('#analysis [data-pending-section]')?.dataset.pendingSection??''
 // At the bottom several sections can share the last scroll position.
 // Keep an explicitly selected link until the reader moves away from it.
 if(anchor?.el.isConnected&&Math.abs(anchor.el.getBoundingClientRect().top-anchor.top)<1&&
    (!details.has(anchor.key)||anchor.el.open))return anchor.key
 anchor=null
 const y=g.getBoundingClientRect().bottom+32
 for(const [k,[selector]] of details){
  const el=$(selector)
  if(!el?.open)continue
  const b=el.getBoundingClientRect()
  if(b.top<=y&&b.bottom>y)return k
 }
 return sections.findLast(([key])=>{
  const t=target(key)
  return t&&t.getBoundingClientRect().top<=y
 })?.[0]??''
}
export function goSection(raw){
 const k=raw??''
 const el=target(k)||$(details.get(k)?.[0]||'.report')
 if(!el)return
 if(details.has(k))el.open=true
 el.scrollIntoView({block:'start'})
 if(!k){
  $('#analysis').scrollTop=0
  window.scrollTo(0,0)
 }
 el.setAttribute('tabindex','-1')
 el.focus({preventScroll:true})
 anchor={el,key:k,top:el.getBoundingClientRect().top}
}
export function unbindGuide(){
 clearControls($('.guide'))
 anchor=null
}
export function bindGuide(s){
 renderControls($('.guide'),GuideLinks,{initial:s.section,current:currentSection,jump:goSection})
}
