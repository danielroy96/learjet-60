// Keep WebGL allocation and Three.js downloads out of the data-only views.
// A lost or blocked GPU switches to the same georeferenced map used to inspect
// a fragment. The timeline, selection and playback clock stay in place.
import {releaseOverlay} from './releaseOverlay.js'
export function renderView(container,data,s,request,layout){
 const overlay=releaseOverlay(container)
 let three,plan,mode='',noGL=false,lost=false
 let active
 const loading=container.querySelector('#loading')
 const redraw=()=>{if(s.page!=='analysis')layout()}
 async function start3D(context){
  try{
   const {createScene}=await import('./scene.js')
   three=createScene(container,data,s,request,context)
   context.canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    lost=true
    redraw()
   })
   context.canvas.addEventListener('webglcontextrestored',()=>{
    lost=false
    redraw()
   })
  }catch(error){
   noGL=true
   console.warn('3D unavailable. Using the map.',error)
  }
  redraw()
 }
 async function startPlan(){
  try{
   const {createPlan}=await import('./plan.js')
   plan=createPlan(container,data,s,request)
  }catch(error){
   console.warn('Could not load the map.',error)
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
  const flat=noGL||lost||s.cam==='map'
  if(flat&&!mapStarted){mapStarted=true;startPlan()}
  const next=flat?'map':'3d'
  active=flat?plan:three
  container.classList.toggle('is-plan',flat)
  container.classList.toggle('no-webgl',noGL||lost)
  loading.hidden=!!active
  if(!active)loading.textContent=flat?'Preparing map…':'Preparing 3D view…'
  if(next!==mode)active?.reset()
  mode=next
 }
 return {enter,get unavailable(){return noGL||lost},get flat(){return mode==='map'},
  draw(focus){
   active?.draw(focus)
   overlay(focus,active?.project,s)
  },reset:()=>active?.reset(),magnify:k=>active?.magnify(k),north:()=>active?.north()}
}
