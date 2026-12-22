import {$,$$,icon} from './ui.js'
import {details,searchQuestions} from './questions.js'
import {sections} from './view.js'

// The same links work in the scrolling desktop pane and the mobile document.
export function guide(){
 return `<div class="guide" role="navigation" aria-label="Analysis sections">
  <button class="guide-top" title="Top of analysis" aria-label="Top of analysis" data-section="">${icon('ArrowRight',16)}</button>
  <button class="guide-questions" aria-label="Browse all analysis questions" title="Browse all analysis questions" data-action="questions">${icon('Search',15)}<span>Questions</span></button>
  <select aria-label="Go to analysis section">${sections.map(([key,title])=>'<option value="'+key+'">'+title+'</option>').join('')}</select>
  <div class="guide-links">${sections.map(([key,title])=>'<button data-section="'+key+'">'+title+'</button>').join('')}</div>
  <button class="guide-link" title="Copy link to this section" aria-label="Copy link to this section" data-action="share">${icon('Share2',15)}</button>
 </div>`
}
const ids=new Map(sections.map(([k,,id])=>[k,id]))
const target=k=>ids.has(k)?$(ids.get(k)):null
let detach=()=>{},anchor=null
export function currentSection(){
 const g=$('.guide')
 if(!g||$('#analysis').hidden)return ''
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
export function bindGuide(s){
 detach()
 anchor=null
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
  const name=details.get(key)?.[1]||key||sections[0][0]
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

export function questionDialog(dialog){
 dialog('Explore the evidence',`<div class="question-tools">
  <label>${icon('Search',17)}<input aria-label="Search questions" id="question-query" type="search" placeholder="Try elevator, climb, radar…" autocomplete="off" spellcheck="false"></label>
  <span class="fine" id="question-count" role="status"></span></div>
  <div id="question-results"></div>`)
 const input=$('#question-query'),box=$('#question-results')
 const selected=currentSection()
 const show=()=>{
  const groups=searchQuestions(input.value)
  const n=groups.reduce((total,[,list])=>total+list.length,0)
  $('#question-count').textContent=n+' question'+(n===1?'':'s')
  box.innerHTML=groups.map(([title,list])=>`<section><h3>${title}</h3>${list.map(([id,q,a])=>
   `<button data-study="${id}"${id===selected?' aria-current="location"':''}><span><b>${q}</b><small>${a}</small></span>${icon('ArrowRight',16)}</button>`).join('')}</section>`
  ).join('')||'<p>No matching questions. Try a shorter search.</p><button class="text-link" id="all-questions">Show all questions</button>'
  if(!n)$('#all-questions').onclick=()=>{input.value='';show();input.focus()}
  $('.dialog-inner').scrollTop=0
 }
 input.oninput=show
 input.onkeydown=e=>{
  const first=box.querySelector('button[data-study]')
  if(first&&e.key==='Enter'){e.preventDefault();first.click()}
  if(first&&e.key==='ArrowDown'){e.preventDefault();first.focus()}
 }
 show()
 if(matchMedia('(pointer:fine)').matches)input.focus({preventScroll:true})
}
