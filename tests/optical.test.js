import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive,sample,START,END,rad} from '../src/data.js'
import {opticalList} from '../src/optical.js'
import {readView} from '../src/view.js'

const file=key=>JSON.parse(readFileSync('public/data/'+key+'.json','utf8'))
const track=derive(file('a9ab17').trace)
const files=file('optical-files')
const d=file('optical')
const all=opticalList(d)

test('two uninterrupted sets of GLM files cover the airborne replay',()=>{
 assert.deepEqual([d.date,d.start,d.end,d.radius],['2026-11-01',START,END,30000])
 assert.equal(new Set(all.map(f=>f.key)).size,47)
 for(const {satellite,files:n,flashes,counts} of d.scans){
  const inv=files[satellite]
  assert.equal(inv.length,399)
  assert.equal(n,inv.length)
  for(const [i,[t,url,hash]] of inv.entries()){
   assert.equal(t,56220+20*i)
   assert.ok(url.startsWith('https://noaa-goes'+satellite+'.s3.amazonaws.com/GLM-L2-LCFA/2026/305/'))
   assert.match(hash,/^[a-f0-9]{64}$/)
  }
  const countsNear=[flashes.length,flashes.filter(f=>f.distance<=d.radius).length,flashes.flatMap(f=>f.groups).length,flashes.flatMap(f=>f.events).length]
  assert.deepEqual(countsNear,satellite===19?[38,25,738,1851]:[9,9,162,396])
  assert.equal(counts.boundary,0)
  for(const f of flashes)assert.equal(inv.find(([t])=>t===f.file)[1],f.url)
 }
})

// Independent local WGS84 check, using the curvature radii at the mean
// latitude. The extraction uses ellipsoidal geodesics on unrounded coordinates.
function approx(t,lat,lon){
 const jet=sample(track,t)
 const mid=(jet.lat+lat)*rad/2
 const e2=0.00669437999,w=Math.sqrt(1-e2*Math.sin(mid)**2)
 return 6378137*rad*Math.hypot((lon-jet.lon)*Math.cos(mid)/w,(lat-jet.lat)*(1-e2)/w**3)
}

test('each moving-jet distance uses the correct detection instant and group',()=>{
 for(const f of all){
  assert.ok(f.firstFix<=f.start&&f.start<f.nextFix&&f.start<=f.end)
  assert.ok(f.start>=START&&f.end<=END)
  assert.ok(Math.abs(approx(f.start,f.lat,f.lon)-f.distance)<0.5)
  assert.ok(Math.min(f.pixel,f.distance)<=d.radius)
  assert.equal(new Set(f.events.map(e=>e[4])).size,f.groups.length)
  for(const [t,lat,lon,energy,g,metres] of f.events){
   assert.ok(t>=f.start&&t<=f.end&&energy>=0)
   assert.ok(Math.abs(f.groups[g][0]-t)<.001)
   assert.ok(Math.abs(approx(t,lat,lon)-metres)<1)
  }
 }
})
test('centres of flashes and individual pixels give different nearest reports',()=>{
 const close=all.filter(f=>f.distance<10000)
 assert.equal(close.length,5)
 assert.ok(close.every(f=>f.satellite===19))
 const a=all.toSorted((a,b)=>a.distance-b.distance)[0]
 const b=all.toSorted((a,b)=>a.pixel-b.pixel)[0]
 assert.deepEqual([a.key,a.start,a.distance,a.frDistance,a.pixel,a.groups.length,a.events.length],['19-47986',64092.12978,4667.2,4673.6,3499.9,10,12])
 assert.deepEqual([b.key,b.distance,b.pixel],['18-42512',20705.1,1017.2])
 assert.equal((64094.95-a.start).toFixed(2),'2.82')
 assert.equal((a.nextFix-a.firstFix).toFixed(2),'12.44')
})
test('two views within 1 ms can be kilometres apart and remain distinct records',()=>{
 const pairs=all.filter(f=>f.match)
 assert.equal(pairs.length,10)
 for(const f of pairs){
  const twin=all.find(p=>p.key===f.match.key)
  assert.notEqual(twin.satellite,f.satellite)
  assert.ok(Math.abs(twin.start-f.start)<=.001)
  assert.ok(f.match.separation>3000)
  assert.deepEqual(twin.match,{key:f.key,separation:f.match.separation})
 }
 const s=readView('#view=analysis&section=lightning&flashId=19-53642&optStep=7')
 assert.deepEqual([s.section,s.flashId,s.optStep],['lightning','19-53642',7])
})
