// Reproduce the checks in docs/evidence-review.md. No commercial rows exported.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {checkPublicReport} from './height_mode.mjs'
import {derive,sample,rad} from '../src/data.js'

const data='public/data/'
const input=f=>readFileSync(join(process.env.LJ_CACHE||'.cache',f))
const hash=v=>createHash('sha256').update(v).digest('hex')
const round=(x,d=3)=>+x.toFixed(d)
const present=x=>x!=null&&x!==''
const archive=JSON.parse(readFileSync(data+'a9ab17.json'))
const all=derive(archive.trace)
const begin=63480, onset=64080, start=64080.9, stop=64093.34
const gap=all.filter(r=>r.t>=start&&r.t<=stop)
assert.deepEqual(gap.map(x=>x.t),[start,stop])
const fixes=all.filter(v=>v.t>=begin)
const q=(a,p=.5)=>{
 const v=[...a].sort((x,y)=>x-y),j=(v.length-1)*p,i=Math.floor(j)
 assert.ok(a.length)
 return v[i]+(v[Math.min(i+1,v.length-1)]-v[i])*(j-i)
}
const spread=(a,d=3)=>[.05,.5,.95].map(p=>round(q(a,p),d))
const errorStats=a=>({median:round(q(a)),p95:round(q(a,.95)),max:round(Math.max(...a))})

const fieldKeys={position:'lat',pressure:'alt',difference:'gbd',direct:'galt_m',geometricRate:'vs_gnss',pressureRate:'vs_baro',speed:'gs',track:'trk'}
function formatCounts(r){
 const times=r.ts.map(t=>round((t>1e11?t/1000:t)-archive.timestamp))
 const counts={}
 for(const fmt of [...new Set(r.df)].sort((a,b)=>a-b)){
  const rows=r.df.flatMap((df,i)=>df===fmt?[i]:[])
  const late=rows.filter(i=>times[i]>=onset)
  function count(ids){
   const fields={messages:ids.length}
   for(const [name,field] of Object.entries(fieldKeys)){
    const hits=ids.filter(i=>present(r[field][i])&&(field!=='lat'||present(r.lon[i])))
    fields[name]={n:hits.length,end:hits.length?Math.max(...hits.map(i=>times[i])):null}
   }
   return fields
  }
  counts[fmt]={full:count(rows),late:count(late)}
 }
 return {start:Math.min(...times),stop:Math.max(...times),from:onset,counts}
}

// Equirectangular residual around the midpoint, with WGS 84 radii of curvature.
function scales(phi){
 const e2=.0066943799901413165,a=6378137,d=1-e2*Math.sin(phi*rad)**2
 return [rad*a*Math.cos(phi*rad)/Math.sqrt(d),rad*a*(1-e2)/d**1.5]
}
const diff=(p,o,[dx,dy])=>[(p.lon-o.lon)*dx,(p.lat-o.lat)*dy]
const speed=p=>[Math.sin(p.track*rad),Math.cos(p.track*rad)].map(x=>x*p.gs*1852/3600)
export function clockShift(rows,ref){
 const matches=ref.map(p=>rows.filter(r=>Math.abs(p.t-r.t)<1&&Math.hypot(...diff(r,p,scales(p.lat)))<=2))
 const counts=new Map()
 for(const r of matches.flat())counts.set(r,(counts.get(r)||0)+1)
 const offsets=matches.flatMap((v,i)=>v.length===1&&counts.get(v[0])===1?[ref[i].t-v[0].t]:[])
 assert.ok(offsets.length>=20)
 return {n:offsets.length,possible:ref.length,seconds:spread(offsets,6)}
}
export function compare(a,b,r,t=r.t){
 const dt=b.t-a.t,u=(t-a.t)/dt
 assert.ok(dt>0&&u>=0&&u<=1)
 const scalesHere=scales((a.lat+b.lat)/2)
 const chord=diff(b,a,scalesHere),length=Math.hypot(...chord)
 const v0=speed(a),v1=speed(b)
 const linear=sample([a,b],t)
 const err=diff(r,linear,scalesHere)
 // Hermite curve minus the straight chord, expressed in local metres.
 const delta=chord.map((s,i)=>u*(1-u)*((1-u)*(dt*v0[i]-s)-u*(dt*v1[i]-s)))
 const components=([x,y])=>({distance:Math.hypot(x,y),along:(x*chord[0]+y*chord[1])/length,
  right:(x*chord[1]-y*chord[0])/length})
 const result={linear:components(err),cubic:components(err.map((z,i)=>z-delta[i])),correction:Math.hypot(...delta)}
 for(const [key,rate] of [['baro','rate'],['geo','grate']]){
  if([a,b].every(p=>Number.isFinite(p[key])&&Number.isFinite(p[rate]))&&Number.isFinite(r[key])){
   const d=b[key]-a[key]
   const shift=u*(1-u)*((1-u)*(dt*a[rate]/60-d)-u*(dt*b[rate]/60-d))
   result.linear[key]=r[key]-linear[key]
   result.cubic[key]=result.linear[key]-shift
  }
 }
 return result
}

function residuals(rows,[a,b],shift,margin=.2){
 return rows.filter(r=>r.t+shift>a.t+margin&&r.t+shift<b.t-margin)
   .map(r=>compare(a,b,r,r.t+shift))
}
function summary(results){
 const output={n:results.length}
 for(const kind of ['linear','cubic']){
  const values=results.map(r=>r[kind])
  const row={distance:errorStats(values.map(v=>v.distance))}
  for(const key of ['along','right','geo','baro']){
   const v=values.map(r=>r[key]).filter(Number.isFinite)
   if(v.length)row[key]={n:v.length,bias:round(q(v)),...errorStats(v.map(Math.abs))}
  }
  output[kind]=row
 }
 return output
}
// Non-overlapping controls chosen on the replay alone. Omit any intervening
// fixes, then evaluate the chord and the end-velocity curve on the same reports.
function controls(){
 const candidates=fixes.filter(p=>p.t<onset&&Number.isFinite(p.track)&&Number.isFinite(p.gs))
 const windows=[]
 for(let j=0;j<candidates.length;j++){
  const a=candidates[j]
  const k=candidates.findIndex(b=>b.t-a.t>=10&&b.t-a.t<=15)
  if(k<0)continue
  windows.push([a,candidates[k]])
  j=k
 }
 return windows
}

function check(rows){
 const ref=fixes.filter(p=>p.t>stop)
 const clock=clockShift(rows,ref)
 const shift=clock.seconds[1]
 const primary=residuals(rows,gap,shift)
 const sensitivity=[-.1,-.05,0,.05,.1].map(by=>{
  const result=residuals(rows,gap,shift+by)
  return {by,n:result.length,linear:round(q(result.map(v=>v.linear.distance))),cubic:round(q(result.map(v=>v.cubic.distance)))}
 })
 const calibration=clockShift(rows,fixes.filter(p=>p.t<onset))
 const held=controls().map(pair=>{
  const results=residuals(rows,pair,calibration.seconds[1])
  if(results.length<5)return null
  const [a,b]=pair
  return {turn:Math.abs((b.track-a.track+540)%360-180),results}
 }).filter(Boolean)
 const control={clock:calibration}
 for(const [label,ws] of [['all',held],['straight',held.filter(w=>w.turn<2)],['turning',held.filter(w=>w.turn>=2)]]){
  const medians=ws.map(w=>['linear','cubic'].map(type=>q(w.results.map(e=>e[type].distance))))
  if(!medians.length)continue
  control[label]={intervals:ws.length,n:ws.reduce((n,w)=>n+w.results.length,0),wins:medians.filter(([x,y])=>y<x).length,
   linear:round(q(medians.map(v=>v[0]))),cubic:round(q(medians.map(v=>v[1])))}
 }
 const late=rows.filter(p=>p.t>=64163)
 const steps=late.slice(1).map((p,j)=>Math.hypot(...diff(p,late[j],scales(p.lat))))
 return {clock,gap:summary(primary),sensitivity,control,late:{n:late.length,last:round(late.at(-1).t,6),
  repeats:steps.filter(m=>m<=2).length,minimum:round(Math.min(...steps))}}
}

// Out-of-period check on actual gaps before the ten-minute control segment.
// The shift estimated after the climb is deliberately kept fixed.
function outside(rows,shift){
 const fixes=all.filter(p=>p.t<begin)
 const samples=[]
 for(let i=1;i<fixes.length;i++){
  const a=fixes[i-1],b=fixes[i],dt=b.t-a.t
  if(dt<2||![a,b].every(p=>Number.isFinite(p.gs)&&Number.isFinite(p.track)))continue
  const results=residuals(rows,[a,b],shift)
  if(results.length<3)continue
  const med=kind=>q(results.map(r=>r[kind].distance))
  samples.push({dt,turn:Math.abs((b.track-a.track+540)%360-180),results,x:med('linear'),y:med('cubic')})
 }
 const out={}
 for(const [key,subset] of [['turning',samples.filter(s=>s.turn>=2)],['straight',samples.filter(s=>s.turn<2)]]){
  out[key]={intervals:subset.length,wins:subset.filter(s=>s.y<s.x).length,
   linear:errorStats(subset.map(s=>s.x)),cubic:errorStats(subset.map(s=>s.y)),
   maxIncrease:round(Math.max(...subset.map(s=>s.y-s.x))),n:subset.reduce((n,s)=>n+s.results.length,0)}
 }
 return out
}

function sources(chart){
 const granular=input('lj-gr')
 const reference=JSON.parse(readFileSync(data+'velocity-timing.json')).sha256
 assert.equal(hash(granular),reference['lj-gr'])
 const csv=granular.toString().trim().split(/\r?\n/).slice(1)
 const fr=[]
 for(const line of csv){
  const [stamp,hex,lat,lon,alt]=line.split(',')
  if(!lat||!lon||!stamp.startsWith('2026-11-01T'))continue
  const [,hr,mm,ss]=/T(\d\d):(\d\d):(\d\d\.\d+)Z$/.exec(stamp)
  const t=round(Number(hr)*3600+Number(mm)*60+Number(ss),6)
  if(t<all[0].t-1)continue
  assert.equal(hex.toLowerCase(),archive.icao)
  fr.push({t,lat:+lat,lon:+lon,baro:alt?+alt:null})
 }
 const rt=chart.ts.flatMap((ts,i)=>{
  const t=round((ts>1e11?ts/1000:ts)-archive.timestamp)
  if(t<begin-1||!present(chart.lat[i])||!present(chart.lon[i])||chart.df[i]!==17)return []
  return [{t,lat:chart.lat[i],lon:chart.lon[i],baro:chart.alt[i]}]
 })
 const raw=input(process.env.LJ_EXCHANGE||'exchange26.json'),x=JSON.parse(raw)
 assert.equal(x.icao,archive.icao)
 assert.equal(x.timestamp,archive.timestamp)
 const exchange=derive(x.trace)
 const result={from:start,to:stop,margin:.2,controlStart:begin,controlEnd:onset,controlWindows:controls().length,
  sha256:{'lj-gr':hash(granular),exchange:hash(raw)},messages:formatCounts(chart)}
 for(const [name,rows] of Object.entries({fr,rt,exchange})){
  rows.sort((a,b)=>a.t-b.t)
  const checkResult=check(rows.filter(p=>p.t>=begin-1))
  if(name!=='rt')checkResult.outside=outside(rows,checkResult.clock.seconds[1])
  result[name]=checkResult
  const {gap:g,control:c}=checkResult
  console.log(name,g.n,'median errors in m',g.linear.distance.median,g.cubic.distance.median,'controls',c.all)
 }
 return result
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
 const result=sources(await checkPublicReport())
 const filename=data+'receiver-gap.json',json=JSON.stringify(result,null,1)+'\n'
 if(process.argv.includes('--check'))assert.equal(readFileSync(filename,'utf8'),json)
 else writeFileSync(filename,json)
}
