import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {descentProfile,descentValues} from '../src/descentProfile.js'

const read=k=>JSON.parse(readFileSync('public/data/'+k+'.json','utf8'))
const d=read('descent-profile'),raw=read('a9ab17').trace
const trace=raw.filter(r=>r[0]>64105&&r[0]<=64143)
const near=(a,b)=>assert.ok(Math.abs(a-b)<.0000051,a+' vs '+b)
const sum=xs=>xs.reduce((a,b)=>a+b,0)
const mean=xs=>sum(xs)/xs.length
const angle=(v,gs)=>Math.atan(v*60*.3048/(gs*1852))*180/Math.PI

// Pairwise differences give an independent least-squares slope, without
// subtracting local mean heights or using precomputed interpolation.
function estimate(rows,center,width,key){
 const fixes=rows.filter(r=>r[0]>center-width/2&&r[0]<=center+width/2)
 assert.ok(fixes.length>=2)
 const kt=mean(fixes.map(r=>r[4])),track=mean(fixes.map(r=>r[5]))
 let fpm
 if(key==='height'||key==='pressure'){
  const k=key==='height'?10:3
  let xy=0,xx=0
  for(const a of fixes)for(const b of fixes)if(b[0]>a[0]){
   const dt=b[0]-a[0]
   xy+=dt*(b[k]-a[k])
   xx+=dt*dt
  }
  fpm=60*xy/xx
 }else fpm=mean(fixes.map(r=>r[key==='baro'?7:11]))
 return {n:fixes.length,kt,track,fpm,angle:angle(fpm,kt)}
}

function checkChannel(rows,key){
 const {windows,sensitivity:q}=d.channels[key]
 const derived=key==='height'||key==='pressure'
 assert.deepEqual(q.widths,derived?[4,5,6,7,8]:[2,3,4,5,6,7,8])
 for(const w of d.widths){
  assert.equal(windows[w].length,4)
  d.centers.forEach((center,i)=>{
   const row=estimate(rows,center,w,key)
   for(const [field,value] of Object.entries(row))near(windows[w][i][field],value)
  })
 }
 const angles=[],rates=[],stress=[],exceptions=[]
 for(const width of q.widths)for(const shift of d.shifts){
  const [a,b]=d.centers.slice(1,3).map(t=>estimate(rows,t+shift,width,key))
  const delta=b.angle-a.angle
  angles.push(delta)
  rates.push(b.fpm-a.fpm)
  if(delta<=0)exceptions.push({width,shift,angle:+delta.toFixed(5)})
  stress.push(angle(b.fpm-64,b.kt-1)-angle(a.fpm+64,a.kt+1))
 }
 assert.equal(q.comparisons,angles.length)
 assert.equal(q.lessSteep,angles.filter(x=>x>0).length)
 assert.equal(q.slower,rates.filter(x=>x>0).length)
 assert.deepEqual(q.exceptions,exceptions)
 for(const [range,values] of [[q.angleRange,angles],[q.rateRange,rates]]){
  near(range[0],Math.min(...values))
  near(range[1],Math.max(...values))
 }
 if(key==='fr24'||key==='geo')near(q.perturbedMinimum,Math.min(...stress))
}

test('all open rate and height estimates reproduce from unflagged fixes before saturation',()=>{
 assert.deepEqual(d.centers,[64110,64120,64128,64138])
 assert.deepEqual(d.widths,[4,6,8])
 assert.deepEqual(d.shifts,[-1,-.5,0,.5,1])
 assert.equal(trace.length,58)
 assert.ok(trace.every(r=>r[6]===0&&r[9]==='adsb_icao'&&r[11]>-32640&&r[7]>-32640))
 const releases=read('drift').scenarios.main.filter(x=>[1,5].includes(x.id))
 assert.equal(releases.length,2)
 assert.ok(releases.every(x=>x.release>d.centers.at(-1)+4))
 for(const key of ['geo','baro','height','pressure'])checkChannel(trace,key)
 // Preserve the contrary geometric-height fits and the barometric-rate exception.
 const q=d.channels.height.sensitivity
 assert.equal(q.lessSteep,23)
 assert.deepEqual(q.exceptions.map(x=>[x.width,x.shift]),[[4,1],[5,1]])
 assert.equal(d.channels.baro.sensitivity.slower,24)
})

test('velocity differences use mean sample times and average vectors before taking magnitudes',()=>{
 const vectors=d.centers.map(t=>{
  const r=trace.filter(x=>x[0]>t-2&&x[0]<=t+2)
  return [mean(r.map(x=>x[0])),mean(r.map(x=>x[11]))*.3048/60,
   ...[Math.sin,Math.cos].map(f=>mean(r.map(x=>x[4]*f(x[5]*Math.PI/180)))*1852/3600)]
 })
 d.channels.geo.components4s.forEach(({dt,up,horizontal},i)=>{
  const [seconds,dz,dx,dy]=vectors[i+1].map((x,k)=>x-vectors[i][k])
  near(dt,seconds)
  near(up,(9.80665*seconds+dz)/(9.80665*seconds))
  near(horizontal,Math.hypot(dx,dy)/(9.80665*seconds))
 })
 const unique=trace.filter((r,i)=>!i||[11,4,5].some(k=>r[k]!==trace[i-1][k]))
 const [a,b]=[64120,64128].map(t=>estimate(unique,t,4,'geo'))
 const check=d.checks.noRepeats
 assert.deepEqual(check.n,[a.n,b.n])
 near(check.angle,b.angle-a.angle)
 near(check.rate,b.fpm-a.fpm)
})

test('comparison text distinguishes a less steep trajectory from a lower rate of descent',()=>{
 for(const key of Object.keys(d.channels))for(const w of d.widths){
  const {rows,angle,speed,track}=descentValues(d,key,w)
  assert.ok(rows.every(p=>p.angle<0&&p.fpm<0))
  assert.ok(rows[1].angle<rows[0].angle&&angle>0&&rows[3].angle<rows[2].angle)
  assert.ok(speed>0&&track>0)
 }
 const baseline=descentValues(d,'geo',4)
 assert.equal(baseline.angle.toFixed(2),'1.83')
 near(baseline.rate,1172.8)
 const baro=descentValues(d,'baro',8)
 assert.equal(baro.angle.toFixed(2),'0.53')
 near(baro.rate,-32)
 for(const [utc,label] of [[false,'12:48:48 EST'],[true,'17:48:48 UTC']]){
  const html=descentProfile({utc},{'descent-profile':d})
  assert.ok(html.includes(label))
 }
})

test('the second receiver check preserves complete velocity row counts and shifted-clock comparisons',()=>{
 assert.equal(d.frOffset,read('comparison').final[3])
 const {rows,sensitivity:q}=descentValues(d,'fr24',4)
 assert.deepEqual(rows.map(p=>p.n),[8,9,8,8])
 assert.deepEqual([q.comparisons,q.lessSteep,q.slower],[35,35,35])
 assert.ok(q.perturbedMinimum>.58)
 assert.deepEqual(d.checks.frClock.map(x=>x.offset),[0,-.401,.099,.599])
 assert.ok(d.checks.frClock.every(x=>x.angle>1.58&&x.rate>1038))
})

// Optional local check against the source CSV without redistributing it.
const granular=join(process.env.LJ_CACHE||'.cache','lj-gr')
if(existsSync(granular))test('Flightradar24 interval estimates match the source CSV',()=>{
 const rows=[]
 for(const line of readFileSync(granular,'utf8').split(/\r?\n/)){
  const [stamp,hex,,,,,,rate,track,speed]=line.split(',')
  if(!stamp.startsWith('2026-11-01T17:4')||!rate||!track||!speed)continue
  const t=17*3600+Number(stamp.slice(14,16))*60+Number(stamp.slice(17,-1))
  if(t<64104||t>64144)continue
  assert.equal(hex.toLowerCase(),'a9ab17')
  const r=[t+d.frOffset]
  r[11]=+rate;r[4]=+speed;r[5]=+track
  rows.push(r)
 }
 checkChannel(rows,'fr24')
 for(const check of d.checks.frClock){
  const [a,b]=[64120,64128].map(t=>estimate(rows,t+d.frOffset-check.offset,4,'fr24'))
  assert.deepEqual(check.n,[a.n,b.n])
  near(check.angle,b.angle-a.angle)
  near(check.rate,b.fpm-a.fpm)
 }
})
