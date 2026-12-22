import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {derive,sample,END,sectionStart,wxBounds} from '../src/data.js'
import {readView,writeView} from '../src/view.js'
import {releaseColumns,cellAt,column,levelAt,indexAt,neighbours,flightHeight,readCell,NO_COVERAGE,NO_RETURN,
 mosaicPixels,mosaicCells,decodeMRMS} from '../src/mrms.js'

const json=path=>JSON.parse(readFileSync('public/'+path+'.json'))
const rows=derive(json('data/a9ab17').trace),m=json('data/mrms')
const grids=await Promise.all(m.frames.map(f=>decodeMRMS(m,new Response(readFileSync('public/mrms/'+f.file)))))
const peak=sample(rows,64094.95)
test('all 252 national MRMS grids have dated source records and seven complete local cubes',async()=>{
 const source=json('mrms/sources')
 assert.equal(source.files.length,252)
 assert.equal(source.files.reduce((n,f)=>n+f[1],0),215613797)
 assert.equal(new Set(source.files.map(f=>f[0])).size,252)
 assert.equal(m.frames.length,7)
 assert.equal(m.levels.length,33)
 assert.equal(m.height,110)
 assert.equal(m.width,153)
 for(const [i,f] of m.frames.entries()){
  assert.equal(f.times.length,36)
  const grid=grids[i]
  const hash=createHash('sha256').update(new Uint8Array(grid.buffer)).digest('hex').slice(0,16)
  assert.equal(f.file,'volume-'+hash+'.bin')
  assert.equal(grid.length,m.width*m.height*f.times.length)
  assert.equal(f.t,Math.min(...f.times))
  assert.equal(Math.max(...f.times)-f.t,i===6?5:0)
  for(const [j,t] of f.times.entries()){
   const [key,,sha]=source.files[i*36+j]
   const clock=new Date(t*1000).toISOString().slice(11,19).replaceAll(':','')
   const name=j<33?'MergedReflectivityQC_'+m.levels[j].toFixed(2).padStart(5,'0'):'EchoTop_'+m.thresholds[j-33]+'_00.50'
   assert.equal(key,'CONUS/'+name+'/20261101/MRMS_'+name+'_20261101-'+clock+'.grib2.gz')
   assert.match(sha,/^[0-9a-f]{64}$/)
  }
 }
 await assert.rejects(decodeMRMS(m,new Response('incomplete')),/Incomplete/)
})
test('the 0.01° grid covers the weather replay and matches the local high and the earlier volume',()=>{
 const [w,s,e,n]=wxBounds
 assert.equal(w,m.west);assert.equal(n,m.north)
 assert.ok(Math.abs(w+m.step*m.width-e)<1e-7&&Math.abs(n-m.step*m.height-s)<1e-7)
 for(let t=sectionStart;t<=END;t++)assert.ok(cellAt(m,sample(rows,t))>=0)
 const k=cellAt(m,peak)
 assert.equal(k,45*m.width+114)
 assert.ok(Math.abs(flightHeight(peak)-11.405)<.001)
 const i=indexAt(m,peak.t)
 assert.equal(i,5);assert.equal(m.frames[i].t,64117)
 const j=levelAt(m,peak)
 assert.equal(m.levels[j],11)
 const c=column(m,grids[i],k)
 assert.deepEqual(c.profile.slice(j,j+2),[270,205])
 assert.deepEqual(c.tops,[12714,10500,-1000])
 assert.equal(c.max,495)
 assert.deepEqual(m.levels.filter((_,i)=>c.profile[i]===c.max),[3.5,4,4.5])
 const local=neighbours(m,grids[i],k,j)
 assert.deepEqual([local.length,Math.min(...local),Math.max(...local)],[9,22.5,27.5])
 assert.ok(neighbours(m,grids[i],0,j).length<=4)
 assert.equal(column(m,grids[4],k).tops[0],10786)
 assert.equal(readCell(m,grids[4],k,j),165)
 assert.equal(readCell(m,grids[i],k,0),NO_COVERAGE)
 assert.equal(readCell(m,grids[i],k,32),NO_RETURN)
})
test('weather layers distinguish absent returns from missing coverage, and never extend the grid to ground',()=>{
 const grid=grids[5]
 const img=level=>mosaicPixels(m,{grid,level})
 assert.equal(img(24).length,153*110*4)
 assert.ok(img(24)[4*cellAt(m,peak)+3]>0)
 assert.ok(img(0).some((v,i)=>i%4===3&&v===97))
 assert.equal(img(32)[4*cellAt(m,peak)+3],0)
 assert.equal(readCell(m,grid,cellAt(m,rows.at(-1)),0),NO_COVERAGE)
 const cells=mosaicCells({rows,mrms:m,mosaic:{grid}},END-90)
 assert.ok(cells.length>100)
 for(const v of cells)assert.ok(v.z>=10&&v.y0>=.4948&&v.y1>v.y0&&v.y1<=19)
})
test('fixed height and time survive links without leaking into the replay layer',()=>{
 const v=readView('#view=weather&t=64094.95&layer=mrms&mosaicFrame=5&mosaicLevel=24')
 assert.equal(v.layer,'mrms')
 assert.equal(v.mosaicLevel,24);assert.equal(v.mosaicFrame,5)
 assert.deepEqual(readView(writeView(v)),v)
 const bad=readView('#view=flight&layer=mrms&mosaicLevel=33&mosaicFrame=7')
 assert.equal(bad.layer,'none')
 assert.equal(bad.mosaicLevel,-1);assert.equal(bad.mosaicFrame,-1)
})

test('weather links and the radar comparison use the actual model release clocks at the nearest height',()=>{
 const d={mrms:m,rows,drift:json('data/drift'),mosaic:{level:11,grid:grids[5],frame:m.frames[5]}}
 const cols=releaseColumns(d,d.drift.scenarios.main)
 assert.deepEqual(cols.map(a=>a.id),[1,5,2,4,3,8,6,7])
 assert.deepEqual(cols.map(a=>a.value),[170,175,200,210,210,225,225,225])
 assert.deepEqual(cols.map(a=>a.height),[6.5,6,4.5,4,4,2,2,2])
 assert.ok(cols.every(a=>a.stamp===64117))
 for(const c of cols){
  const v=readView('#view=weather&layer=mrms&release='+c.id+'&mosaicLevel=11&range=1&releases=0',d)
  assert.equal(v.t,c.release)
  assert.equal(v.weatherParts,true)
  assert.equal(v.releases,false)
  const hash=writeView(v,d)
  assert.match(hash,new RegExp('release='+c.id))
  assert.deepEqual(readView(hash,d),v)
  v.weatherParts=false
  assert.doesNotMatch(writeView(v,d),/[?&]release=/)
 }
 assert.deepEqual(releaseColumns({...d,mosaic:null},d.drift.scenarios.main),[])
})
