import {$,$$,icon} from './ui.js'
import {sections} from './view.js'

// The same links work in the scrolling desktop pane and the mobile document.
export function guide(){
 return `<div class="guide" role="navigation" aria-label="Analysis sections">
  <button class="guide-top" title="Top of analysis" aria-label="Top of analysis" data-section="">${icon('ArrowRight',16)}</button>
  <select aria-label="Go to analysis section">${sections.map(([key,title])=>'<option value="'+key+'">'+title+'</option>').join('')}</select>
  <div class="guide-links">${sections.map(([key,title])=>'<button data-section="'+key+'">'+title+'</button>').join('')}</div>
  <button class="guide-link" title="Copy link to this section" aria-label="Copy link to this section" data-action="share">${icon('Share2',15)}</button>
 </div>`
}
const ids=new Map(sections.map(([k,,id])=>[k,id]))
const target=k=>ids.has(k)?$(ids.get(k)):null
const detailIds={crest:'#climb-test',groups:'#groups-test',pressure:'#pressure-test',drag:'#drag-test',gap:'#gap-test',forecast:'#forecast-test',lightning:'#optical-test',impulse:'#impulse-test',glide:'#glide-test',weights:'.limits-check:not(#glide-test)',quality:'#receiver-check',offset:'#clock-check'}
let detach=()=>{}
export function currentSection(){
 const g=$('.guide')
 if(!g||$('#analysis').hidden)return ''
 const y=g.getBoundingClientRect().bottom+32
 for(const k of Object.keys(detailIds)){
  const el=$(detailIds[k])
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
 const el=target(k)||$(detailIds[k]||'.report')
 if(!el)return
 if(detailIds[k])el.open=true
 el.scrollIntoView({block:'start'})
 if(!k){
  $('#analysis').scrollTop=0
  window.scrollTo(0,0)
 }
 el.setAttribute('tabindex','-1')
 el.focus({preventScroll:true})
}
export function bindGuide(s){
 detach()
 const g=$('.guide')
 const sel=g.querySelector('select')
 const buttons=$$('.guide-links button')
 const observer=new AbortController()
 detach=()=>observer.abort()
 let prev=null,frame=0
 const update=()=>{
  frame=0
  if(!g.isConnected||$('#analysis').hidden)return
  const key=currentSection()
  const name=({crest:'forces',groups:'sequence',pressure:'clock',drag:'elevator',gap:'clock',forecast:'wind',lightning:'weather',impulse:'elevator',glide:'elevator',weights:'elevator',quality:'clock',offset:'clock'})[key]||key||sections[0][0]
  if(name===prev)return
  prev=name;sel.value=name
  buttons.forEach(b=>{
   if(b.dataset.section===name)b.setAttribute('aria-current','location')
   else b.removeAttribute('aria-current')
  })
 }
 g.onclick=e=>{
  const b=e.target.closest('button[data-section]')
  if(b)goSection(b.dataset.section)
 }
 sel.onchange=()=>goSection(sel.value)
 const onscroll=()=>{if(!frame)frame=requestAnimationFrame(update)}
 window.addEventListener('scroll',onscroll,{capture:true,passive:true,signal:observer.signal})
 window.addEventListener('resize',onscroll,{passive:true,signal:observer.signal})
 if(s.section)goSection(s.section)
 update()
}
