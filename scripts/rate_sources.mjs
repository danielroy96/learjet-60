// Check rate identity using only timestamps after position-based alignment.
// Retain summary statistics, no third-party rows.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {checkPublicReport} from './height_mode.mjs'

const read=file=>JSON.parse(readFileSync('public/data/'+file+'.json','utf8'))
const raw=readFileSync(join(process.env.LJ_CACHE||'.cache','lj-gr'))
const timing=read('velocity-timing')
assert.equal(createHash('sha256').update(raw).digest('hex'),timing.sha256['lj-gr'])
const mid=read('a9ab17').timestamp
const present=x=>x!=null&&x!==''
const round=v=>Number(v.toFixed(6))

function unique(a,b,close){
 const matches=a.map(v=>b.filter(r=>close(v,r)))
 const counts=new Map()
 for(const r of matches.flat())counts.set(r,(counts.get(r)||0)+1)
 return matches.flatMap((rows,i)=>rows.length===1&&counts.get(rows[0])===1?[[a[i],rows[0]]]:[])
}
function quantile(a,p){
 const v=[...a].sort((x,y)=>x-y)
 const j=(v.length-1)*p,k=Math.floor(j)
 return round(v[k]+(v[k+1]-v[k])*(j-k))
}

const positions=[],rates=[]
for(const line of raw.toString('utf8').trim().split(/\r?\n/).slice(1)){
 const [stamp,icao,lat,lon,,,,rate]=line.split(',')
 if(!stamp.startsWith('2026-11-01T17:'))continue
 const [,minute,sec]=/T17:(\d\d):(\d\d\.\d+)Z$/.exec(stamp)
 const t=round(17*3600+Number(minute)*60+Number(sec))
 if(t<64078||t>64146)continue
 assert.equal(icao.toLowerCase(),'a9ab17')
 if(lat&&lon)positions.push({t,lat:+lat,lon:+lon})
 if(rate)rates.push({t,rate:Number(rate)})
}
const r=await checkPublicReport()
const chart=r.ts.map((v,i)=>({t:round((v>1e11?v/1000:v)-mid),i})).filter(p=>p.t>=64078&&p.t<=64146)
const pos=chart.filter(p=>present(r.lat[p.i])&&present(r.lon[p.i]))
const align=unique(positions,pos,({t,lat,lon},p)=>Math.abs(t-p.t)<1&&Math.hypot((r.lat[p.i]-lat)*110798,(r.lon[p.i]-lon)*99584)<=2)
const offsets=align.filter(([p])=>p.t>=64080&&p.t<=64143).map(([p,q])=>q.t-p.t)
assert.ok(offsets.length>20)
const percentiles=[.05,.5,.95].map(p=>quantile(offsets,p))
const dt=percentiles[1]
const results={
 alignment:{n:offsets.length,seconds:percentiles,reference:'RealTraffic minus Flightradar24'},
 ranges:{onset:[64090,64113],extended:[64080.9,64113],turn:[64116,64143],all:[64080.9,64143]},
 cases:{}
}
for(const [id,tolerance,shift] of [['main',.2,dt],['tight',.1,dt],['raw',.2,0]]){
 const test={tolerance,shift}
 for(const [key,field,format] of [['geometric','vs_gnss',17],['pressure','vs_baro',18]]){
  const reports=chart.filter(v=>present(r[field][v.i]))
  const matches=unique(rates,reports,(p,q)=>Math.abs(p.t+shift-q.t)<=tolerance+1e-8)
  test[key]={}
  for(const [label,[a,b]] of Object.entries(results.ranges)){
   // Membership is fixed on the position-aligned archive clock for all tests.
   const inside=t=>t+timing.receiver.seconds[1]>=a&&t+timing.receiver.seconds[1]<=b
   const fr=rates.filter(v=>inside(v.t))
   const rt=reports.filter(v=>inside(v.t-dt))
   const pairs=matches.filter(([p])=>inside(p.t))
   const same=pairs.filter(([p,q])=>p.rate===r[field][q.i]).length
   test[key][label]={granular:fr.length,chart:rt.length,pairs:pairs.length,equal:same,
    unmatched:fr.length-pairs.length,format,expectedFormat:pairs.filter(([,q])=>r.df[q.i]===format).length}
  }
 }
 console.log(id,percentiles,...['geometric','pressure'].map(k=>Object.values(test[k]).map(v=>v.equal+'/'+v.pairs+' of '+v.granular)))
 results.cases[id]=test
}
const file='public/data/rate-sources.json',json=JSON.stringify(results)+'\n'
if(process.argv.includes('--check'))assert.equal(readFileSync(file,'utf8'),json)
else writeFileSync(file,json)
