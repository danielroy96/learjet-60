import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive,sample} from '../src/data.js'
import {decodeMRMS,NO_RETURN,NO_COVERAGE,cellAt} from '../src/mrms.js'
import {areaGrid,areaSample,mostAfterShift} from '../src/radarArea.js'
import {readView,writeView} from '../src/view.js'

const json=name=>JSON.parse(readFileSync('public/data/'+name+'.json'))
const m=json('mrms'),peak=sample(derive(json('a9ab17').trace),64094.95)
const frames=await Promise.all(m.frames.map(f=>decodeMRMS(m,new Response(readFileSync('public/mrms/'+f.file)))))
const fixed=areaGrid(m,peak)
test('all 283 translations keep every sampled MRMS grid centre inside the 20 km disc',()=>{
 assert.deepEqual([fixed.inner.length,fixed.centres.length,fixed.moves.length],[282,1140,283])
 const indices=new Set(fixed.centres.map(p=>p.i))
 assert.equal(new Set(fixed.moves).size,283)
 assert.ok(fixed.moves.includes(0))
 for(const shift of fixed.moves)for(const k of fixed.inner)assert.ok(indices.has(k-shift))
})
test('seven volume stamps with complete coverage at ten, eleven and twelve kilometres',()=>{
 for(const [height,counts,expected] of [
  [10,[16,41,45,46,80,118,121],[57,46,50,51,84,123,127]],
  [11,[0,16,29,29,46,73,73],[8,16,33,32,49,74,74]],
  [12,[0,6,19,19,31,45,45],[0,6,22,22,31,45,45]]
 ]){
  const level=m.levels.indexOf(height)
  assert.deepEqual(m.frames.map(f=>f.times[level]),[63519,63640,63760,63876,63997,64117,64243])
  for(const [j,g] of frames.entries()){
   const a=areaSample(m,fixed,g,level,18)
   assert.equal(a.missing,0)
   assert.equal(a.count,counts[j])
   assert.equal(mostAfterShift(m,fixed,g,level,18),expected[j])
   assert.ok(a.count<=expected[j]&&expected[j]<=a.outer)
  }
 }
 const b=areaSample(m,fixed,frames[4],24,18),c=areaSample(m,fixed,frames[5],24,18)
 assert.deepEqual([b.outer,c.outer,b.peak,c.peak],[49,74,27,27.5])
 assert.deepEqual([b.nearest.toFixed(1),c.nearest.toFixed(1)],['1.2','0.4'])
})
test('raising the threshold can reverse the change, even between the same two volume stamps',()=>{
 for(const [height,dbz,earlier,later] of [[12,25,1,0],[11,25,4,13],[11,30,0,0],[10,30,0,13]]){
  const k=m.levels.indexOf(height)
  assert.deepEqual([4,5].map(j=>areaSample(m,fixed,frames[j],k,dbz).count),[earlier,later])
 }
})
test('a shifted synthetic echo can enter the small disc while missing values remain distinct',()=>{
 const g=new Int16Array(frames[0].length)
 const idx=cellAt(m,peak),base=24*m.width*m.height
 g[base+idx+11]=180
 g[base+idx+12]=181
 g[base+idx+13]=179
 g[base+idx+3]=NO_RETURN
 g[base+idx-2]=NO_COVERAGE
 const a=areaSample(m,fixed,g,24,18)
 assert.deepEqual([a.count,a.outer,a.missing,mostAfterShift(m,fixed,g,24,18)],[0,2,2,2])
 assert.equal(areaSample(m,fixed,g,24,30).nearest,Infinity)
})
test('the selected MRMS interval and layer are independent of the replay clock, chart and map',()=>{
 const view=hash=>readView('#view=analysis&section=area&'+hash)
 const props=s=>[s.section,s.areaFrame,s.areaHeight,s.areaDbz,s.mosaicFrame,s.mosaicLevel]
 const s=view('areaFrame=6&areaHeight=12&areaDbz=25&mosaicFrame=4&mosaicLevel=23')
 assert.deepEqual(props(s),['area',6,12,25,4,23])
 assert.deepEqual(props(readView(writeView(s))),props(s))
 assert.deepEqual(props(view('areaFrame=0&areaHeight=3&areaDbz=35')),['area',5,11,18,-1,-1])
})

