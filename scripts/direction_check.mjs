// Compare the small direction change near the crest. No proprietary raw rows exported.
import {join} from 'node:path'
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {checkPublicReport} from './height_mode.mjs'

const data=f=>JSON.parse(readFileSync('public/data/'+f+'.json'))
const input=f=>readFileSync(join(process.env.LJ_CACHE||'.cache',f))
const gap=data('receiver-gap')
const archive=data('a9ab17')
const dir=data('roll-track')
const origin=64080, degrees=Math.PI/180, kt=1852/3600
const grid=[7,10,12.65,15.60]
const widths=[1,1.5,2]
const offsets=[-.3,0,.3]
const round=(n,d=6)=>+n.toFixed(d)
const within=r=>r.t>=-1&&r.t<=35
const range=q=>[Math.min(...q),Math.max(...q)].map(x=>round(x))
const diff=v=>v.slice(1).map((x,i)=>round(x-v[i]))
// The trace formatter uses printf with the default round-to-nearest,
// ties-to-even. JS toFixed would print 99.25 as 99.3 instead of 99.2.
function nearest(x){
 const i=Math.floor(x)
 return x-i===.5?i+(i%2):Math.round(x)
}
const direct=d=>nearest(d*10)/10
const correct=d=>direct(Math.fround(nearest(100*d)/100))

export function integers(speed,track,reported=correct){
 // Test the polar reconstruction against the precision of the published
 // trace. Enumerate a wider box than ±0.05 kt and ±0.055 degree allow.
 const east=Math.round(speed*Math.sin(track*degrees))
 const north=Math.round(speed*Math.cos(track*degrees))
 const found=[]
 for(let e=east-2;e<=east+2;e++)for(let n=north-2;n<=north+2;n++){
  const g=Math.fround(Math.sqrt(e*e+n*n+.5))
  const a=Math.atan2(e,n)/degrees
  const decoder=Math.fround(Math.fround(Math.fround(Math.atan2(e,n))*180)/Math.fround(Math.PI))
  if(direct(g)===speed&&reported(decoder)===track){
   const edge=[-.5,.5].flatMap(x=>[-.5,.5].map(y=>Math.atan2(e+x,n+y)/degrees))
   found.push({east:e,north:n,direction:a,low:Math.min(...edge),high:Math.max(...edge)})
  }
 }
 return found
}

export function weighted(rows,lo,hi,get=r=>r.track){
 assert.ok(lo<hi&&rows[0].t<=lo&&rows.at(-1).t>=hi)
 let total=0,weights=0
 for(let i=1;i<rows.length;i++){
  const a=rows[i-1],b=rows[i]
  const x=Math.max(lo,a.t),y=Math.min(hi,b.t)
  if(x>=y)continue
  const u=(.5*(x+y)-a.t)/(b.t-a.t)
  total+=((1-u)*get(a)+u*get(b))*(y-x)
  weights+=y-x
 }
 assert.ok(Math.abs(weights-hi+lo)<1e-8)
 return total/(hi-lo)
}

function profile(rows,width=1.5,dt=0){
 const integrate=get=>grid.map(c=>weighted(rows,c+dt-.5*width,c+dt+.5*width,get))
 const v=integrate(r=>r.track)
 const side=integrate(r=>kt*r.speed*Math.sin((r.track-99.3)*degrees))
 return {means:v.map(x=>round(x)),change:diff(v),transverse:diff(side)}
}

export function sweep(rows){
 const sims=widths.flatMap(w=>offsets.map(o=>profile(rows,w,o)))
 const envelope=i=>range(sims.map(s=>s.change[i]))
 const gaps=rows.slice(1).map((r,i)=>r.t>=5&&rows[i].t<=17?r.t-rows[i].t:0)
 return {...profile(rows),sensitivity:[0,1,2].map(envelope),largestGap:round(Math.max(...gaps)),
  samples:rows.filter(r=>r.t>=5&&r.t<=17).length}
}

function reconstruct(rows){
 const enriched=rows.map(r=>({...r,list:integers(r.speed,r.track),plain:integers(r.speed,r.track,direct)}))
 const unique=enriched.filter(r=>r.list.length===1)
 assert.equal(unique.length,rows.length)
 const recovered=unique.map(r=>({...r,...r.list[0],track:r.list[0].direction}))
 const extra=unique.filter(r=>r.extra!=null)
 const audit={samples:rows.length,unique:unique.length,absent:enriched.filter(r=>!r.list.length).length,
  simple:enriched.filter(r=>r.plain.length===1).length,extra:extra.length,
  extraMatches:extra.filter(r=>Math.abs(r.extra-r.list[0].direction)<.0051).length,
  nacv:[...new Set(rows.map(r=>r.nacv).filter(x=>x!=null))],
  nacvCount:rows.filter(r=>r.nacv!=null).length}
 // Outward-rounded component cells conditional on correct component
 // selection. No allowance for navigation or receiver errors.
 const width=1.5
 if(rows.some(r=>r.t>5&&r.t<8)){
  const averages=key=>grid.map(c=>weighted(recovered,c-width/2,c+width/2,r=>r[key]))
  const low=averages('low'),high=averages('high')
  audit.bounds=grid.slice(1).map((_,i)=>[round(low[i+1]-high[i]),round(high[i+1]-low[i])])
  audit.vector=sweep(recovered)
  audit.components=['east','north'].map(k=>averages(k).map(x=>round(x)))
 }
 const t0=dir.t0-origin,t1=dir.t1-origin
 const delta=get=>weighted(recovered,t1-dir.window,t1,get)-weighted(recovered,t0,t0+dir.window,get)
 audit.later=round(delta(r=>r.track))
 audit.cell=[round(weighted(recovered,t1-dir.window,t1,r=>r.low)-weighted(recovered,t0,t0+dir.window,r=>r.high)),
  round(weighted(recovered,t1-dir.window,t1,r=>r.high)-weighted(recovered,t0,t0+dir.window,r=>r.low))]
 return audit
}

function feeds(chart){
 const ex=input(process.env.LJ_EXCHANGE||'exchange26.json')
 const fr=input('lj-gr')
 for(const [k,raw] of [['exchange',ex],['lj-gr',fr]])
  assert.equal(createHash('sha256').update(raw).digest('hex'),gap.sha256[k])
 const tr=(rows,offset)=>rows.map(r=>({t:r[0]-origin+offset,speed:r[4],track:r[5],extra:r[8]?.track,
  nacv:r[8]?.nac_v})).filter(within)
 const adsb=tr(archive.trace,0.)
 const exchange=tr(JSON.parse(ex).trace,gap.exchange.clock.seconds[1])
 const granular=[]
 for(const row of fr.toString().trim().split(/\r?\n/).slice(1)){
  const [stamp,,,,,,,,a,s]=row.split(',')
  if(!a||!s||!stamp.startsWith('2026-11-01T17:4'))continue
  const t=Number(stamp.slice(14,16))*60+Number(stamp.slice(17,-1))-48*60+gap.fr.clock.seconds[1]
  if(within({t}))granular.push({t,speed:+s,track:+a})
 }
 const raw=fmt=>chart.ts.flatMap((ts,i)=>{
  const t=round((ts>1e11?ts/1000:ts)-archive.timestamp)-origin+gap.rt.clock.seconds[1]
  if(chart.df[i]!==fmt||!within({t})||!chart.gs[i]||chart.trk[i]==null)return []
  return [{t,track:chart.trk[i],speed:chart.gs[i],nacv:chart.nacv[i]}]
 }).sort((a,b)=>a.t-b.t)
 const df17=raw(17),df18=raw(18)
 for(const v of [adsb,exchange,granular,df17,df18])assert.ok(v.length>=8)
 const counts={}
 for(const k of ['roll','trr','mhdg','gs_cb','trk_cb','amcp','afms','nhdg','ias','tas','mach','ws44','wd44'])
  counts[k]=chart[k].filter(x=>x!=null&&x!=='').length
 return {origin,grid,widths,offsets,reference:99.3,chart:{total:chart.ts.length,counts},
  profiles:{exchange:sweep(exchange),granular:sweep(granular),df17:sweep(df17),df18:sweep(df18)},
  reconstruction:{exchange:reconstruct(exchange),archive:reconstruct(adsb)}}
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
 const results=feeds(await checkPublicReport())
 const file='public/data/direction-check.json'
 console.log(JSON.stringify(results))
 if(process.argv.includes('--check'))assert.deepEqual(results,data('direction-check'))
 else writeFileSync(file,JSON.stringify(results,null,1)+'\n')
}
