import {releaseLayout} from '../../releases.js'
import {renderControls,clearControls} from '../render.js'
import ReleaseStrip from './ReleaseStrip.vue'

// Mount on a change of model, geometry or time scale. Tick the eight cached
// elements directly during playback. The scene reads the popup dimensions in
// the same animation frame, so detail changes must render synchronously.
export function releases(data,state,highlight){
 const bar=document.querySelector('.release-strip')
 let key='',layout,markers=[]
 let active=0,hover=0,closed=0,shown=null,pinned=false

 function render(){
  renderControls(bar,ReleaseStrip,{
   key,layout,item:shown,pinned,onPreview,onDismiss,onChoose
  })
 }
 function detail(){
  // A jump from the event log may scroll another marker under the pointer.
  // Keep the selected release pinned until dismissed, played or changed.
  const pin=active!==0&&closed!==active
  const item=layout.items.find(m=>m.id===(pin?active:hover))??null
  if(shown===item&&pinned===pin)return
  shown=item
  pinned=pin
  render()
  for(const {model,guide} of markers)guide.classList.toggle('compare',model===item)
  highlight(item?.location??null)
 }
 function onPreview(id){
  hover=id
  detail()
 }
 function onChoose(){
  // A second click on a dismissed point should reopen the same release.
  // main.js handles the seek before the next chart update.
  closed=active=0
 }
 function onDismiss(){
  if(bar.querySelector('.release-tip')?.contains(document.activeElement)){
   markers.find(m=>m.model===shown)?.button.focus({preventScroll:true})
  }
  closed=active
  hover=0
  detail()
 }
 function clear(){
  bar.hidden=true
  if(!key)return
  clearControls(bar)
  key=''
  markers=[]
  layout=shown=null
  hover=active=closed=0
  pinned=false
  highlight(null)
 }
 function update(bounds){
  const visible=state.page==='fragments'||state.page==='weather'&&state.weatherParts||state.page==='flight'&&state.releases
  if(!visible)return clear()
  bar.hidden=false
  const {w,h,top,base,left,right}=bounds
  const view=[state.page,state.cam,state.range,w,h,top,base,left,right,state.run,state.utc,state.longFall,state.altLine].join('/')
  if(key!==view){
   key=view
   closed=active=hover=0
   shown=null
   pinned=false
   highlight(null)
   layout=releaseLayout(data,state,bounds)
   layout.bottom=38+document.querySelector('.chart-head').offsetHeight
   render()
   markers=layout.items.map(model=>({
    model,
    button:bar.querySelector('[data-release="'+model.id+'"]'),
    guide:bar.querySelector('[data-release-guide="'+model.id+'"]')
   }))
  }
  let selected=0
  for(const marker of markers){
   const {model,button,guide}=marker
   const past=state.t>=model.release,atTime=Math.abs(state.t-model.release)<.001
   const current=atTime&&model.id===state.piece
   if(current&&!state.playing&&state.cam!=='map')selected=model.id
   if(marker.past!==past){
    marker.past=past
    button.classList.toggle('past',past)
   }
   if(marker.atTime!==atTime){
    marker.atTime=atTime
    button.classList.toggle('active',atTime)
    guide.classList.toggle('current',atTime)
    guide.style.zIndex=atTime?'1':''
   }
   if(marker.current!==current){
    marker.current=current
    button.setAttribute('aria-pressed',String(current))
   }
  }
  if(closed!==selected)closed=0
  if(active!==selected){
   active=selected
   detail()
  }
 }
 update.clear=clear
 return update
}
