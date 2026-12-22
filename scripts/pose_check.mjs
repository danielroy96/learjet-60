// Read-only comparison of the two orientation estimates. Run from the root.
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {derive,rad} from '../src/data.js'
import {groundVector,orientationAt,modelOrientationAt} from '../src/performance.js'
import {fitPoseMotion} from '../src/pose.js'

const data=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length
const rms=a=>Math.sqrt(mean(a.map(x=>x*x)))
const maximum=a=>Math.max(...a.map(Math.abs))
const delta=a=>a.slice(1).map((v,i)=>v-a[i])
const grid=(lo,hi,hz)=>Array.from({length:Math.round((hi-lo)*hz)+1},(_,i)=>lo+i/hz)
const compare=(d,t)=>[orientationAt(d,t),modelOrientationAt(d,t)]
const methods=['difference','display']

function variation(samples,hz){
 const result={}
 for(const [j,key] of methods.entries()){
  const bank=samples.map(pair=>pair[j].bank)
  const steps=delta(bank)
  const second=delta(steps).map(x=>x*hz**2)
  result[key]={secondRms:rms(second),secondMax:maximum(second),stepMax:maximum(steps)}
 }
 return result
}

// Evaluate the same vector blending as the display, without projecting
// away information about the vertical component.
function residuals(d,p){
 const raw=groundVector(d.rows,p.t,8)
 const fit=fitPoseMotion(d.rows,p.t)
 const displayed=fit?raw.map((v,i)=>v+fit.weight*(fit.velocity[i]-v)):raw
 const speed=p.gs*1852/3600
 return [raw,displayed].map(([e,n,u])=>({
  vertical:u-p.grate*.3048/60,
  horizontal:Math.hypot(e-speed*Math.sin(p.track*rad),n-speed*Math.cos(p.track*rad))
 }))
}

function omissions(d){
 const rows=d.rows.filter(p=>p.t>=64102&&p.t<=64158)
 const omitted=rows.map(p=>{
  const fewer={...d,rows:d.rows.filter(q=>q!==p)}
  const full=compare(d,p.t),less=compare(fewer,p.t)
  return {t:p.t,bank:less.map((q,j)=>q.bank-full[j].bank),
   inSample:residuals(d,p),heldOut:residuals(fewer,p)}
 })
 const rates=omitted.filter(p=>p.t<=64143) // Stop before either rate saturates.
 const result={count:rows.length,rateCount:rates.length}
 for(const [j,key] of methods.entries()){
  const changes=omitted.map(x=>x.bank[j])
  result[key]={bankRms:rms(changes),bankMax:maximum(changes),
   rateRms:rms(rates.map(x=>x.inSample[j].vertical)),
   withheldRateRms:rms(rates.map(x=>x.heldOut[j].vertical)),
   withheldHorizontalRms:rms(omitted.map(x=>x.heldOut[j].horizontal))}
 }
 return result
}

function changes(d,lo,hi,hz){
 const times=grid(lo,hi,hz)
 const pairs=times.map(t=>compare(d,t))
 const result={count:times.length}
 for(const key of ['bank','track','slope','magnitude']){
  const values=pairs.map(([a,b])=>b[key]-a[key])
  result[key]={mean:mean(values),max:maximum(values)}
  if(key==='bank')result.bank.peakTime=times[values.map(Math.abs).indexOf(result.bank.max)]
 }
 return result
}

export function poseCheck(){
 const d={rows:derive(data('a9ab17').trace),air:data('air')}
 const main=data('drift').scenarios.main
 const degrees=t=>compare(d,t).map(p=>p.bank)
 const variationAt=hz=>variation(grid(64102,64158,hz).map(t=>compare(d,t)),hz)
 return {
  omissions:omissions(d),
  variation:Object.fromEntries([5,10,20].map(hz=>[hz,variationAt(hz)])),
  early:changes(d,64094.95,64116,20),
  interval:changes(d,64102,64158,10),
  crewCall:[64141,64142,64143,64144,64145].map(t=>({t,bank:degrees(t)})),
  releases:main.filter(p=>[1,5].includes(p.id)).map(p=>({id:p.id,t:p.release,bank:degrees(p.release)}))
 }
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
 console.log(JSON.stringify(poseCheck(),(k,v)=>typeof v==='number'?+v.toFixed(5):v,2))
