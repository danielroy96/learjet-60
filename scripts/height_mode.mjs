import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

const report = 'https://www.flyrealtraffic.com/analysis/?p=efff00115952b572d7409033'
const flight = 'a9ab17'

// Visit only the read-only report. Observe the two plot series the published
// page itself loads in a clean, signed-out browser. Do not call a feed API or
// request exports. No raw rows or browser state are saved.
export async function publishedSeries() {
 const browser = await chromium.launch({headless:true,channel:'chrome'})
 try {
  const page = await browser.newPage()
  const pairs = {}
  const ready = new Promise((resolve,reject) => {
   setTimeout(()=>reject(Error('No signed-out report data')),30000).unref()
   page.on('response',async response=>{
    if(new URL(response.url()).origin!==new URL(report).origin ||
       !(response.headers()['content-type']||'').includes('json'))return
    const row=await response.json().catch(()=>null)
    if(row?.meta?.hex?.toLowerCase()!==flight || !row.data?.ts)return
    if(row.meta.source==='RAW' && row.data.galt_m)pairs.raw=row
    if(row.meta.source==='FD' && row.data.balt)pairs.aggregate=row
    if(pairs.raw && pairs.aggregate)resolve(pairs)
   })
  })
  const [result]=await Promise.all([ready,page.goto(report,{waitUntil:'domcontentloaded'})])
  await page.getByText(/published analysis .*N722BD.*read-only/i).first().waitFor({timeout:15000})
  assert.match(result.raw.meta.notes,/galt_m.*GNSS height.*TC20-22/)
  return result
 } finally { await browser.close() }
}

function nonempty(x){return x!==null && x!==undefined && x!==''}

const archive=JSON.parse(readFileSync('public/data/a9ab17.json','utf8'))
const replay=archive.trace.filter(row=>row[0]>64140)
assert.equal(archive.icao,flight)
assert.equal(archive.timestamp,Date.parse('2026-11-01T00:00:00Z')/1000)
const round=(v,places)=>+v.toFixed(places)
const utc=t=>round((t>1e11?t/1000:t)-archive.timestamp,3)
const present=(a,key)=>a[key].map((x,i)=>nonempty(x)?i:-1).filter(i=>i>=0)
const counts=(a,keys)=>Object.fromEntries(keys.map(k=>[k,present(a,k).length]))

// Require one close coordinate within one second on the unshifted clocks.
// Height and integrity fields are checked only AFTER picking the match.
function match(t,lat,lon){
 const hits=[]
 for(const [archive,y,x] of replay){
  if(Math.abs(t-archive)>=1)continue
  const m=Math.hypot((lat-y)*110798,(lon-x)*99584)
  if(m<=2)hits.push({t,archive,separationM:round(m,3)})
 }
 assert.equal(hits.length,1,'Ambiguous or missing position at '+t)
 return hits[0]
}

// The published granular CSV uses plain unquoted comma-delimited fields.
// Reject a changed schema rather than interpreting a shifted column.
function granular(){
 const file=join(process.env.LJ_CACHE||'.cache','lj-gr')
 const csv=readFileSync(file,'utf8').trimEnd().split(/\r?\n/)
 assert.equal(csv.shift(),'Timestamp,icao24,latitude,longitude,altitude,squawk,callsign,vertical_rate,track,ground_speed')
 const rows=[]
 let firstLimit=null
 for(const line of csv){
  assert.ok(!line.includes('"'))
  const values=line.split(',')
  assert.equal(values.length,10)
  const [stamp,hex,lat,lon,alt,,,rate]=values
  if(!lat&&!lon&&rate!=='-32640')continue
  if(stamp<'2026-11-01T17:49:20'&&rate!=='-32640')continue
  assert.equal(hex.toLowerCase(),flight)
  const time=/^2026-11-01T17:49:(\d{2}\.\d+)Z$/.exec(stamp)
  assert.ok(time)
  const t=round(64140+Number(time[1]),6)
  if(rate==='-32640' && firstLimit==null)firstLimit=t
  if(!lat||!lon)continue
  rows.push({...match(t,+lat,+lon),alt})
 }
 const last=rows.findLastIndex(row=>nonempty(row.alt))
 let start=last
 while(start>0 && rows[start-1].alt===rows[last].alt)start--
 assert.ok(start>0)
 const fr24=rows.slice(start).map(({alt,...row})=>({...row,held:nonempty(alt)}))
 return {fr24,firstLimit,ft:Number(rows[last].alt)}
}

function rateSummary(r,name){
 const ids=present(r,name)
 const t=i=>utc(r.ts[i])
 const late=ids.filter(i=>t(i)>=64080)
 const clipped=late.filter(i=>r[name][i]===-32640)
 const lastLower=late.findLast(i=>r[name][i]!==-32640)
 const crest=[64092.95,64094.95].map(end=>{
  const rows=late.filter(i=>t(i)>end-2 && t(i)<=end && r.df[i]===17)
  const mean=rows.length?round(rows.reduce((sum,i)=>sum+r[name][i],0)/rows.length,2):null
  return {count:rows.length,mean}
 })
 return {count:ids.length,late:late.length,df17:late.filter(i=>r.df[i]===17).length,
         df18:late.filter(i=>r.df[i]===18).length,
         first:t(late[0]),last:t(late.at(-1)),atLimit:clipped.length,
         firstLimit:clipped.length?t(clipped[0]):null,
         lastUnsaturated:lastLower==null?null:t(lastLower),crest}
}

// Compare only matched heights so a change in timebase is the sole
// difference. Positive rates represent descent. No interpolation here.
function descent(direct){
 const heights=direct.map(x=>replay.find(p=>p[0]===x.archive)[10]+x.heightDeltaFt)
 const lossFt=heights[0]-heights.at(-1)
 function measure(key){
  const seconds=direct.map(x=>x[key]-direct[0][key])
  const elapsed=seconds.at(-1)
  const mean=seconds.reduce((s,x)=>s+x,0)/seconds.length
  const dt=seconds.map(x=>x-mean)
  const rate=-dt.reduce((s,x,i)=>s+x*heights[i],0)/dt.reduce((s,x)=>s+x*x,0)
  return {elapsed:round(elapsed,3),downMps:round(lossFt*.3048/elapsed,2),
          fitMps:round(rate*.3048,2)}
 }
 return {lossFt,report:measure('t'),archive:measure('archive')}
}

function build({raw:{meta,data:r},aggregate},{fr24,firstLimit,ft}){
 const t=i=>utc(r.ts[i])
 const pressureIds=present(r,'alt')
 const lastPressure=pressureIds.at(-1)
 const pressureTail=pressureIds.slice(1+pressureIds.findLastIndex(i=>r.alt[i]!==r.alt[lastPressure]))
 assert.equal(r.alt[lastPressure],ft)
 const pressure={first:t(pressureTail[0]),last:t(lastPressure),ft:r.alt[lastPressure],
                 count:pressureTail.length,lastNic:r.nic[lastPressure],
                 matches:pressureTail.map(i=>{
                  assert.equal(r.df[i],17)
                  return {...match(t(i),r.lat[i],r.lon[i]),nic:r.nic[i]}
                 })}
 const j=present(r,'galt').at(-1)
 assert.equal(j,present(r,'gbd').at(-1))
 const derived={last:t(j),ft:r.galt[j],offsetFt:r.gbd[j]}
 assert.equal(derived.ft,pressure.ft+derived.offsetFt)
 const directIds=present(r,'galt_m')
 assert.ok(directIds.length>=2 && t(directIds[0])>derived.last)
 assert.deepEqual(present(r,'lat').filter(i=>t(i)>pressure.last),directIds)
 const direct=directIds.map(i=>{
  assert.equal(r.df[i],17)
  assert.ok(r.alt[i]==null && r.galt[i]==null && r.gbd[i]==null)
  const hit=match(t(i),r.lat[i],r.lon[i])
  const p=replay.find(x=>x[0]===hit.archive)
  return {...hit,heightDeltaFt:r.galt_m[i]-p[10],nic:r.nic[i]}
 })
 const status=present(r,'gva').find(i=>t(i)>direct[0].t)
 const quality={t:t(status),nacp:r.nacp[status],gva:r.gva[status],
                positiveRadiusRows:directIds.filter(i=>r.rc[i]>0).length}
 const common=['ias','tas','mach','roll','trr','mhdg','amcp','afms','nqnh','nhdg','nmod']
 const extra=['gs_cb','trk_cb','vs_baro60','vs_inert60','ra','ra_ara','ra_threat',
              'metsrc','ws44','wd44','sat44','p44','turb44','hum44']
 const fields={
  messages:meta.n,positions:meta.n_pos,derived:present(r,'galt').length,
  commB:meta.n_commb,advisories:meta.n_ra,aggregates:aggregate.meta.n,
  raw:counts(r,[...common,...extra]),merged:counts(aggregate.data,common),
  baroRate:rateSummary(r,'vs_baro'),geometricRate:rateSummary(r,'vs_gnss')
 }
 fields.firstLimit={fr24:firstLimit,report:fields.geometricRate.firstLimit,
                    archiveGeometric:archive.trace.find(r=>r[11]===-32640)[0],
                    archiveBaro:archive.trace.find(r=>r[7]===-32640 && !(r[6]&4))[0]}
 assert.equal(fields.messages,r.ts.length)
 assert.equal(fields.positions,present(r,'lat').length)
 assert.equal(fields.aggregates,aggregate.data.ts.length)
 return {report,pressure,derived,quality,direct,fr24,fields,descent:descent(direct)}
}

export async function checkPublicReport(check=true){
 const other=granular()
 const series=await publishedSeries()
 const result=build(series,other)
 const json=JSON.stringify(result,null,1)+'\n'
 if(check){
  assert.equal(readFileSync('public/data/height-mode.json','utf8'),json)
  console.log('Published chart comparisons agree with height-mode.json')
 }else{
  writeFileSync('public/data/height-mode.json',json)
  console.log('Matched',result.fr24.length,'Flightradar24 positions and',result.direct.length,'direct heights')
 }
 return series.raw.data
}

if(process.argv[1]===fileURLToPath(import.meta.url))await checkPublicReport(process.argv.includes('--check'))
