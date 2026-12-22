import {scanNames} from './data.js'

// The browser build requests a single revision of the interdependent data.
// Developers can still edit any of the original files with the dev server on.
export const names=['a9ab17','profile','section','lightning','comparison','bounds','air','drift','elevator','observations','beam-check','local-sweeps','recovery-check','wind-check','glide-check','glide-sensitivity','glide-weather','elevator-limits','parent-check','cloud','load-check','separation-speed','optical','forecast-check','site-height','changing-drag','forecast-bound','pressure-check','group-releases','recovery-height','climb-check','mrms','nearby-flights','separation','climb-performance','glide-duration','turbulence-guidance','visible-clouds','motion-change','plate-glide','plate-replay','release-fixes','height-mode','radar-times']
export const sourcePath=k=>(k==='bounds'?'maps/':'data/')+k+'.json'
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
async function inputs(){
 if(import.meta.env.PROD)return readInput(__FLIGHT_DATA__,coreData)
 const entries=await Promise.all(names.map(async k=>[k,await readInput(sourcePath(k),r=>r.json())]))
 return Object.fromEntries(entries)
}
export async function loadInputs(){
 const [data,grids]=await Promise.all([inputs(),Promise.all([...scanNames,'ir0','ir1'].map(async k=>[k,await readInput('data/'+k+'.bin',gridBytes)]))])
 return {...data,grids:Object.fromEntries(grids)}
}
