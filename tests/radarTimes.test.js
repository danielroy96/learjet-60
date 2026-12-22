import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {gunzipSync} from 'node:zlib'

const json=file=>JSON.parse(readFileSync('public/'+file+'.json'))
const {date,crest,cell,stamps,levelsKm,productFields,stations,beamDeg}=json('data/radar-times')
const near=(n,target,tolerance)=>assert.ok(Math.abs(n-target)<tolerance,`${n} vs ${target}`)
const radians=Math.PI/180

test('the same four national fields agree with the local MRMS column at the geometric high',()=>{
 const grid=json('data/mrms'),src=json('mrms/sources')
 const trace=json('data/a9ab17').trace
 const fix=trace.filter(q=>q[0]>=trace.at(-1)[0]-300).reduce((p,q)=>p[10]>=q[10]?p:q)
 assert.equal(date,'2026-11-01')
 assert.deepEqual(crest,{t:fix[0],lat:fix[1],lon:fix[2],geometricFt:fix[10]})
 assert.equal(crest.t,64094.95)
 assert.deepEqual(stamps,[63997,64117])
 assert.deepEqual(levelsKm,[11,12])
 assert.deepEqual(cell,{lat:26.705,lon:-80.205,distanceM:409,row:45,col:114})
 assert.equal(Math.floor((grid.north-crest.lat)/grid.step),cell.row)
 assert.equal(Math.floor((crest.lon-grid.west)/grid.step),cell.col)
 near(grid.north-grid.step*(cell.row+.5),cell.lat,1e-8)
 near(grid.west+grid.step*(cell.col+.5),cell.lon,1e-8)
 assert.deepEqual(productFields.map(f=>[f.t,f.levelKm,f.dbz]),
  [[63997,11,16.5],[63997,12,14.5],[64117,11,27],[64117,12,20.5]])
 for(const f of productFields){
  const z=grid.levels.indexOf(f.levelKm),i=grid.frames.findIndex(frame=>frame.times[z]===f.t)
  const frame=grid.frames[i],[path,,sha]=src.files[i*frame.times.length+z]
  assert.equal(f.url,src.base+path)
  assert.equal(f.sha256,sha)
  const data=gunzipSync(readFileSync('public/mrms/'+frame.file))
  assert.equal(data.readInt16LE(2*((z*grid.height+cell.row)*grid.width+cell.col))/10,f.dbz)
 }
})

test('each volume has a lower and upper tilt for each height, separate from intervening rays',()=>{
 const reference=json('data/beam-check')
 assert.deepEqual(stations.map(s=>[s.id,s.rangeKm,s.rays.length,s.between.length]),
  [['KAMX',122.961,6,4],['KMLB',162.238,4,1],['KTBW',244.246,6,0],['KBYX',277.733,4,2]])
 for(const s of stations){
  if(reference[s.id])assert.deepEqual(s.volumes,reference[s.id].volumes.slice(1,3))
  assert.equal(s.volumes.length,2)
  assert.ok(s.volumes[0].end<s.volumes[1].start)
  for(const [i,volume] of s.volumes.entries()){
   assert.equal(volume.url,'https://unidata-nexrad-level2.s3.amazonaws.com/2026/11/01/'+s.id+'/'+volume.id)
   assert.match(volume.sha256,/^[0-9a-f]{64}$/)
   for(const z of levelsKm){
    const pair=s.rays.filter(p=>p.volumeIndex===i&&p.levelsKm.includes(z))
    assert.equal(pair.length,2)
    assert.ok(pair[0].centerKm<z&&pair[1].centerKm>z)
    assert.ok(pair.every(p=>i?p.start>stamps[1]:p.end<stamps[0]))
   }
  }
  for(const p of s.between){
   assert.deepEqual(p.levelsKm,[])
   assert.ok(p.t>stamps[0]&&p.t<stamps[1])
   assert.ok(p.highKm<11||p.lowKm>12)
  }
  for(const list of [s.rays,s.between])for(const [i,p] of list.entries()){
   const volume=s.volumes[p.volumeIndex]
   assert.ok(i===0||list[i-1].t<p.t)
   assert.ok(volume.start<=p.start&&p.start<=p.t&&p.t<=p.end&&p.end<=volume.end)
   assert.ok(p.sweepIndex>=0&&p.sweepIndex<volume.sweeps)
   assert.ok(p.radialIndex>=0&&p.radialIndex<720)
   assert.equal(p.slantKm,2.125+.25*p.gateIndex)
   assert.equal(p.status,p.dbz===null?'missing':'valid')
   if(p.dbz!==null)assert.ok(Number.isInteger(2*p.dbz)&&p.dbz>=-32&&p.dbz<=94.5)
  }
 }
})

test('the 4/3-Earth model reproduces axis and vertical limits separately from pointing error',()=>{
 assert.equal(beamDeg,.95)
 const R=6371*4/3
 for(const s of stations){
  const arc=s.rangeKm/R
  for(const p of [...s.rays,...s.between]){
   const el=p.tiltDeg*radians
   const height=tilt=>R*Math.cos(tilt)/Math.cos(tilt+arc)-R+s.antennaM/1000
   near(height(el),p.centerKm,.001)
   near(height(el-radians*beamDeg/2),p.lowKm,.001)
   near(height(el+radians*beamDeg/2),p.highKm,.001)
   near(R*Math.sin(arc)/Math.cos(el+arc),p.slantKm,.126)
   const gate=R*Math.atan2(p.slantKm*Math.cos(el),R+p.slantKm*Math.sin(el))
   const az=p.azErrorDeg*radians
   near(Math.hypot(gate*Math.cos(az)-s.rangeKm,gate*Math.sin(az)),p.offsetKm,.0011)
   for(const [i,z] of levelsKm.entries()){
    const r=R+z-s.antennaM/1000
    const target=Math.atan2(r*Math.cos(arc)-R,r*Math.sin(arc))
    const a=Math.sin((target-el)/2)**2+Math.cos(el)*Math.cos(target)*Math.sin(az/2)**2
    near(2*Math.asin(Math.sqrt(a))/radians,p.angularOffsetDeg[i],.00012)
   }
  }
 }
})

test('time checks distinguish sweep completion, geometry, gate position and channel quality',()=>{
 const [miami,melbourne,tampa,keys]=stations
 assert.deepEqual(miami.rays.filter(p=>p.levelsKm.length===2).map(p=>[p.t,p.dbz]),
  [[63854.733,13],[64169.107,26]])
 const crestGate=json('data/beam-check').events.crest.KAMX.after
 assert.equal(crestGate.rayUtc,miami.rays[4].t)
 assert.notEqual(crestGate.gateIndex,miami.rays[4].gateIndex)
 assert.equal(crestGate.dbz,28.5)
 assert.deepEqual([melbourne.rays[1].t,melbourne.rays[1].end],[63968.873,63979.61])
 assert.deepEqual([keys.rays[1].t,keys.rays[1].end],[63968.035,63981.372])
 assert.ok(melbourne.rays[0].highKm>11&&melbourne.rays[0].angularOffsetDeg[0]>beamDeg/2)
 assert.equal(tampa.rays[1].rhoStatus,'folded')
 assert.equal(tampa.rays[1].dbz,28.5)
 assert.equal(tampa.rays[2].dbz,null)
})
