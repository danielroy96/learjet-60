import {radarIndex,scanNames,scanTimes} from './data.js'
import {readInput,gridBytes} from './inputs.js'

const radar=scanNames.map((key,i)=>({key,time:scanTimes[i]}))
const infrared=[{key:'ir0',time:63677},{key:'ir1',time:63977}]

// The chart and map must always refer to the same scan. No imagery is
// displayed before the first available observation or while its file loads.
export function scanAt(s){
 if(s.page!=='flight'&&s.page!=='weather')return null
 if(s.layer==='radar')return radar[radarIndex(s.t)]??null
 if(s.layer==='infrared')return infrared.findLast(scan=>scan.time<=s.t)??null
 return null
}

export function prepareScan(data,s,redraw,load=readInput){
 const wanted=scanAt(s)
 if(!wanted){data.scan=null;return}
 if(data.scan?.key===wanted.key)return
 const cache=data.scans??=new Map()
 if(cache.has(wanted.key)){
  data.scan=cache.get(wanted.key)
  return
 }
 const scan={...wanted,values:null,failed:false}
 data.scan=scan
 cache.set(scan.key,scan)
 scan.ready=load('data/'+scan.key+'.bin',gridBytes)
  .then(values=>{scan.values=values},()=>{
   scan.failed=true
   cache.delete(scan.key)
  })
  .then(()=>{if(data.scan===scan)redraw()})
}
