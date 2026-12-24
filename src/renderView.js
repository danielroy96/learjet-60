// Keep WebGL allocation and Three.js downloads out of the data-only views.
// A lost or blocked GPU switches to the same georeferenced map used to inspect
// a fragment. The timeline, selection and playback clock stay in place.
import {releaseOverlay} from './releaseOverlay.js'
import {load,restart} from './loadModule.js'
import {bookmark} from './history.js'
export function renderView(container,data,s,request,layout){
 const overlay=releaseOverlay(container)
 let three,plan,mode='',noGL=false,lost=false,failed=false
 let active
 const loading=container.querySelector('#loading')
 const redraw=()=>{if(s.page!=='analysis')layout()}
 async function start3D(context){
  let createScene
  try{({createScene}=await load(()=>import('./scene.js')))}
  catch(error){
   console.warn('The 3D view did not load.',error)
   if(await restart(bookmark(s,data)))return
   failed=true
   redraw()
   return
  }
  try{
   const made=createScene(container,data,s,request,context)
   context.canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    lost=true
    redraw()
   })
   context.canvas.addEventListener('webglcontextrestored',()=>{
    lost=false
    redraw()
   })
   await made.ready()
   three=made
  }catch(error){
   noGL=true
   console.warn('3D unavailable. Using the map.',error)
  }
  redraw()
 }
 async function startPlan(){
  try{
   const {createPlan}=await load(()=>import('./plan.js'))
   plan=createPlan(container,data,s,request)
  }catch(error){
   console.warn('Could not load the map.',error)
   if(mode==='map'&&await restart(bookmark(s,data)))return
   if(mode==='map'){
    loading.hidden=false
    loading.textContent='The map could not load. Reload to retry.'
   }
   return
  }
  redraw()
 }
 let started=false,mapStarted=false
 function enter(){
  if(!started&&s.cam!=='map'){
   started=true
   const context=document.createElement('canvas').getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'})
   if(context)start3D(context)
   else noGL=true
  }
  const flat=noGL||lost||failed||s.cam==='map'
  if(flat&&!mapStarted){mapStarted=true;startPlan()}
  const next=flat?'map':'3d'
  active=flat?plan:three
  container.classList.toggle('is-plan',flat)
  container.classList.toggle('no-webgl',noGL||lost||failed)
  loading.hidden=!!active
  if(!active)loading.textContent=flat?'Preparing map…':'Preparing 3D view…'
  if(next!==mode)active?.reset()
  mode=next
 }
 // Say why there is no 3D view. A missing file is not a fault of the browser.
 return {enter,get unavailable(){return noGL||lost?'webgl':failed?'files':''},get flat(){return mode==='map'},
  draw(focus){
   active?.draw(focus)
   overlay(focus,active?.project,s)
  },reset:()=>active?.reset(),magnify:k=>active?.magnify(k),north:()=>active?.north()}
}
