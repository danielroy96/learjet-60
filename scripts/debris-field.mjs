// Fit the direction and speeds of the modelled debris to the outline in NTSB
// Figure 4, then remove one mechanism at a time. Writes the summary used by the app.
// Run: node scripts/debris-field.mjs
import {writeFileSync} from 'node:fs'
import {isMainThread,parentPort,Worker,workerData} from 'node:worker_threads'
import {launches,fly,fitted,assumed,fieldScore,centre} from '../src/debrisModel.js'
import {seededRandom} from '../src/craterProfile.js'

const run=(o,n,opt={},seed=60)=>launches(n,o,seed).map(l=>fly(l,{lift:o.lift,...opt}))
const keys=['aim','fan','slow','beta'],low=[255,8,.5,5],high=[305,70,3,60]
const make=v=>({...assumed,...Object.fromEntries(keys.map((k,i)=>[k,v[i]]))})
function search(seed){
 const r=seededRandom(seed*7919)
 for(let i=0;i<20;i++)r()
 const value=v=>{const s=fieldScore(run(make(v),1100));return s.overlap-.5*Math.max(0,.85-s.inside)}
 const pop=Array.from({length:16},()=>keys.map((_,i)=>low[i]+(high[i]-low[i])*r())),f=pop.map(value)
 for(let n=0;n<14;n++)for(let i=0;i<pop.length;i++){
  const pick=()=>pop[Math.floor(r()*pop.length)],best=pop[f.indexOf(Math.max(...f))]
  const base=r()<.5?best:pick(),b=pick(),c=pick()
  const v=keys.map((_,k)=>r()<.85?Math.min(high[k],Math.max(low[k],base[k]+.65*(b[k]-c[k]))):pop[i][k])
  const y=value(v)
  if(y>f[i]){f[i]=y;pop[i]=v}
 }
 return pop[f.indexOf(Math.max(...f))]
}
// Reach of the low sheet at the exposures measured in the dashcam video, as
// seconds after contact and metres west. The clip shows the front, so compare
// it with the farthest hundredth of the modelled low pieces.
const video=[[.05,10.7],[.083,13.6],[.117,17.3],[.15,22],[.183,26.5]]
function sheet(o){
 const traces=launches(3000,o,77).filter(l=>l.low).map(l=>{const trace=[];fly(l,{lift:o.lift,trace});return trace})
 return video.map(([t,seen])=>{
  const west=traces.map(p=>{const i=p.findIndex(q=>q[0]>=t);return -(i<0?p.at(-1):p[i])[1]})
  return {t,seen,model:+quantile(west,.99).toFixed(1)}
 })
}
const quantile=(list,q)=>list.slice().sort((a,b)=>a-b)[Math.floor(q*(list.length-1))]
function report(name,o,opt){
 const list=run(o,8000,opt,77),s=fieldScore(list)
 const e=list.map(l=>l.p[0]),z=list.map(l=>l.p[2])
 return {name,overlap:+s.overlap.toFixed(2),inside:+s.inside.toFixed(2),hectares:+s.hectares.toFixed(1),
  span:[e,z].map(v=>Math.round(quantile(v,.99)-quantile(v,.01))),west:Math.round(-quantile(e,.01)),
  landed:[.5,.9,.99].map(q=>+quantile(list.map(l=>l.t),q).toFixed(1))}
}
if(!isMainThread)parentPort.postMessage(search(workerData))
else{
 const fits=await Promise.all([1,2,3,4].map(workerData=>new Promise((done,fail)=>
  new Worker(new URL(import.meta.url),{workerData}).once('message',done).once('error',fail))))
 const print=fits.map(v=>Object.fromEntries(keys.map((k,i)=>[k,+v[i].toFixed(2)])))
 const scored=print.map(p=>report('',{...assumed,...p}).overlap)
 const cases=[
  report('Reference',fitted),
  report('No wind',fitted,{wind:0}),
  report('Gust speed throughout',fitted,{wind:1.75}),
  report('No rising air',fitted,{lift:0}),
  report('Half the weight for size',{...fitted,beta:fitted.beta/2}),
  report('Twice the weight for size',{...fitted,beta:fitted.beta*2}),
  report('Thrown evenly in every direction',{...fitted,round:1}),
  report('Thrown along the last ground track',{...fitted,aim:289.9}),
 ]
 writeFileSync('public/data/debris-field.json',JSON.stringify({centre,assumed,fitted,fits:print.map((p,i)=>({...p,overlap:scored[i]})),cases,sheet:sheet(fitted)})+'\n')
 console.table(print.map((p,i)=>({...p,overlap:scored[i]})));console.table(sheet(fitted));console.table(cases.map(c=>({...c,span:c.span.join('×'),landed:c.landed.join('/')})))
}
