import {writeView} from './view.js'
import {currentSection,openStudy} from './guide.js'
import {closeDialog} from './controls/dialog.js'

// Buttons and finished scrubs update a bookmark. Only changing tabs or opening
// a study should add to browser history. Playback must never write a new entry
// per frame.
export function bookmark(s,d){
 return writeView(s.page==='analysis'?{...s,section:currentSection()}:s,d)
}
export function bindHistory(s,d,restore){
 const pane=document.querySelector('#analysis')
 history.scrollRestoration='manual'
 const capture=()=>{
  // A loading panel has no report position to restore. Keep its section
  // link, then let the section itself supply the position on return.
  const analysis=s.page==='analysis',waiting=analysis&&pane.querySelector('[data-pending-section]')
  return {
   page:s.page,study:analysis?openStudy():'',url:bookmark(s,d),width:innerWidth,
   scroll:waiting?null:analysis?pane.scrollTop:0,top:waiting?null:window.scrollY
  }
 }
 const remember=(after=false,snapshot=capture())=>{
  if(!after&&snapshot.url===location.hash&&history.state?.position?.top===snapshot.top&&
   history.state.position.scroll===snapshot.scroll)return
  const data={position:snapshot}
  try{
   if(after)history.pushState(data,'',snapshot.url)
   else history.replaceState(data,'',snapshot.url)
  }catch(err){
   // Some embedded browsers limit navigation calls even for hash changes.
   if(err.name!=='SecurityError')throw err
  }
 }
 const visited=before=>{
  remember(false,before)
  remember(true)
 }
 const moved=before=>before.page!==s.page||s.page==='analysis'&&before.study!==openStudy()
 // A command without a button of its own, such as a search result.
 const track=run=>{
  const before=capture()
  run()
  if(moved(before))visited(before)
  else remember()
 }
 const origins=new WeakMap()
 document.addEventListener('click',event=>{
  if(event.target.closest('button,[data-bookmark]')){
   origins.set(event,capture())
  }
 },true)
 document.addEventListener('click',event=>{
  const before=origins.get(event)
  if(!before)return
  if(moved(before))visited(before)
  else if(!event.target.closest('[role=dialog]')||event.target.closest('button[data-study],button[data-road-projection],button[data-pose],button[data-contact-roll],button[data-inspect-end]'))remember()
 })
 document.addEventListener('change',event=>{
  if(!event.target.closest('[role=dialog]')){
   remember()
  }
 })
 document.querySelector('#chart').addEventListener('pointerup',()=>remember())
 window.addEventListener('keyup',e=>{
  if(['ArrowLeft','ArrowRight','Home','End','Space'].includes(e.code)&&!e.target.closest('input,select,[role=combobox],[role=listbox],[role=dialog]'))remember()
 })
 window.addEventListener('hashchange',()=>{
  const pos=history.state?.position
  closeDialog()
  pane.scrollTop=0
  window.scrollTo(0,0)
  restore()
  // A changed viewport gets the section anchor instead of a stale pixel offset.
  if(pos?.url===location.hash&&pos.width===innerWidth&&pos.scroll!=null){
   pane.scrollTop=pos.scroll
   window.scrollTo(0,pos.top)
  }
 })
 return {remember,track}
}
