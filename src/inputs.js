import {forceInput,loadInput,continuationInput,tailSitesInput,gustInput} from './tailLoad.js'
import {assemblyPaths,assemblyFree,assemblyLimits} from './assembly.js'
import {sitesInput} from './elevatorSites.js'
import {sectionInput,rollInput,speedInput} from './sectionResponse.js'
import {trimInput} from './trimSignal.js'

// The browser build requests a single revision of the interdependent data.
// Developers can still edit any of the original files with the dev server on.
export const names=['a9ab17','profile','section','lightning','comparison','bounds','air','drift','elevator','observations','beam-check','local-sweeps','recovery-check','wind-check','glide-check','glide-sensitivity','glide-weather','elevator-limits','parent-check','cloud','load-check','separation-speed','optical','forecast-check','site-height','changing-drag','forecast-bound','pressure-check','group-releases','recovery-height','climb-check','receiver-gap','wing-mark','wing-rates','trim-signal','trim-startup','partial-plan','cut-reference','roll-track','direction-check','position-cells','section-response','speed-check','roll-response','tail-plan','tail-profile','tail-load','tail-forces','tail-wind','tail-sites','tail-continue','elevator-sites','mrms','nearby-flights','separation','climb-performance','glide-duration','turbulence-guidance','visible-clouds','motion-change','plate-glide','plate-replay','release-fixes','height-mode','radar-times','descent-profile','energy-check','airport-replay','bank-check','elevator-split','assembly-replay','assembly-paths','assembly-free','assembly-limits','turning-glide','wind-envelope','video-screen','elevator-image','debris-field','lift-history','velocity-timing','rate-sources','vertical-timing','pitch-adaptive','pitch-model','pitch-recovery','shared-release','shared-glide','combined-release','elevator-order','elevator-validation','first-elevator','debris-radar','wind-local','section-fall','release-spread']
export const sourcePath=k=>(k==='bounds'?'maps/':'data/')+k+'.json'
// Only the selected checks are needed for the dashboard. The complete
// sensitivity profiles remain available from the source links.
export function inputFor(key,d){
 if(key==='release-spread')return {cases:{'elevator apart':d.cases['elevator apart']}}
 if(key==='wing-mark')return d.map(({readings,readout,method,bank,limits,misfit,shown,nose,pitch})=>({readings,readout,method,bank,limits,misfit,shown,nose,pitch}))
 if(key==='wing-rates')return d.map(({readings,readout,locked,score,swing})=>({readings,readout,locked,score,swing}))
 if(key==='speed-check')return speedInput(d)
 if(key==='section-response')return sectionInput(d)
 if(key==='roll-response')return rollInput(d)
 if(key==='tail-load')return loadInput(d)
 if(key==='tail-forces')return forceInput(d)
 if(key==='tail-wind')return gustInput(d)
 if(key==='tail-continue')return continuationInput(d)
 if(key==='tail-sites')return tailSitesInput(d)
 if(key==='tail-plan')return {cg:d.cg,cases:d.cases}
 if(key==='tail-profile')return d.map(({mode,test,adaptive,delta})=>({mode,test,adaptive,delta}))
 if(key==='assembly-paths')return assemblyPaths(d)
 if(key==='assembly-free')return assemblyFree(d)
 if(key==='assembly-limits')return assemblyLimits(d)
 if(key==='elevator-sites')return sitesInput(d)
 if(key==='trim-startup')return d.map(({mode,case:id,loss,adaptive,timing})=>({mode,id,loss,adaptive,count:timing.count}))
 if(key==='trim-signal')return trimInput(d)
 if(key==='receiver-gap'){
  const {from,to,messages:{counts}}=d
  const result={from,to,df18:counts[18].late}
  for(const k of ['fr','rt','exchange']){
   const {clock,gap,sensitivity,control}=d[k]
   result[k]={clock,gap,sensitivity,control}
  }
  return result
 }
 if(key==='vertical-timing'){
  const {zero,horizontal,aligned,count}=d.granular[3].earlier
  return {granular:{3:{earlier:{zero,horizontal,aligned,count}}}}
 }
 return d
}
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))

export async function readInput(path,decode,request=fetch,wait=sleep){
 // Pages may briefly return the previous build or a fallback HTML document
 // for a new asset. Retry only failed requests, bypassing cached failures.
 for(const delay of [0,300,1000,2500,5000]){
  if(delay)await wait(delay)
  try{
   // A normal reload can still hit the same CDN cache key.
   const url='./'+path+(delay?'?retry='+Date.now()+'-'+delay:'')
   const r=await request(url,delay?{cache:'reload'}:{})
   if(!r.ok)throw new Error('HTTP '+r.status)
   return await decode(r)
  }catch(error){
   if(delay===5000)throw new Error('Could not load '+path,{cause:error})
  }
 }
}
export async function gridBytes(r){
 const grid=new Int8Array(await r.arrayBuffer())
 if(grid.length!==640*512)throw new Error('Incomplete weather grid')
 return grid
}
export async function coreData(r){
 const data=await r.json()
 if(!names.every(k=>data[k]!=null))throw new Error('Incomplete flight data')
 return data
}
export async function loadInputs(){
 if(import.meta.env.PROD)return readInput(__FLIGHT_DATA__,coreData)
 const entries=await Promise.all(names.map(async k=>[k,inputFor(k,await readInput(sourcePath(k),r=>r.json()))]))
 return Object.fromEntries(entries)
}
