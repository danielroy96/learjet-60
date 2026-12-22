import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {climbAt,climbWindows,climbPairs,climbEnd} from '../src/climb.js'
import {readView,writeView} from '../src/view.js'

const json=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const d=json('climb-check'),raw=json('a9ab17').trace

test('local fits straddle the geometric crest, earlier than the pressure peak',()=>{
 const start=raw.findIndex(p=>p[0]===d.zero+d.gap[0])
 assert.equal(raw[start+1][0],d.zero+d.gap[1])
 const crest=raw.findIndex(p=>p[0]===d.zero+d.high)
 assert.deepEqual(raw.slice(crest-2,crest+1).map(r=>r[11]),[960,384,0])
 assert.equal(raw[crest][10],37325)
 assert.equal(d.offset,json('comparison').final[3])
 for(const seconds of climbWindows){
  const [rate,height]=d.windows[seconds]
  assert.ok(Math.abs(rate.zero-d.high)<.1)
  assert.ok(height.zero-rate.zero>1.4&&height.zero-rate.zero<1.9)
  for(const fit of [rate,height]){
   assert.equal(fit.values.length,1+climbEnd/d.step)
   const at=t=>climbAt(fit,t,d.step)
   assert.ok(at(fit.zero-.01)[0]>0&&at(fit.zero+.01)[0]<0)
   assert.ok(Math.abs(at(fit.zero)[0])<.01)
   assert.ok(at(d.high).every((n,i)=>Math.abs(n-fit.atHigh[i])<=.0011))
   assert.deepEqual(at(0),fit.values[0])
   assert.deepEqual(at(climbEnd),fit.values.at(-1))
  }
 }
})

test('the mean climb rate decreases in all 20 comparisons using only the selected clock through the high',()=>{
 assert.deepEqual(d.before[2][0].map(p=>[p.n,p.fpm]),[[4,1200],[4,496]])
 for(const width of climbPairs){
  assert.equal(d.before[width].length,4)
  for(const [a,b] of d.before[width]){
   assert.ok(a.n>=3&&b.n>=3)
   assert.ok(a.fpm>b.fpm&&b.fpm>0&&a.fpm<1600)
   assert.ok(a.center>d.high-2*width&&a.center<=d.high-width)
   assert.ok(b.center>d.high-width&&b.center<=d.high)
  }
 }
})

test('share links restore motion controls and guard their bounds',()=>{
 const s=readView('#view=analysis&section=crest&utc=1&climbTime=11.427&climbSpan=12&climbPair=5&climbShift=2')
 assert.deepEqual([s.section,s.climbTime,s.climbSpan,s.climbPair,s.climbShift],['crest',11.43,12,5,2])
 assert.deepEqual(readView(writeView(s)),s)
 const bad=readView('#view=analysis&section=crest&climbTime=-2&climbSpan=__proto__&climbPair=1.5&climbShift=4')
 assert.deepEqual([bad.climbTime,bad.climbSpan,bad.climbPair,bad.climbShift],[0,8,2,0])
})

test('the equal highs and first fix after the gap vary the pre-peak cutoff without changing rate fits',()=>{
 assert.deepEqual(d.cutoffs[13.81][2][0].map(v=>v.fpm),[1232,992])
 for(const [time,series] of Object.entries(d.cutoffs)){
  const pairs=Object.values(series).flat()
  assert.equal(pairs.length,20)
  assert.equal(pairs.filter(([a,b])=>a.fpm>b.fpm&&b.fpm>0).length,time==='13.34'?19:20)
  assert.ok(pairs.every(([a,b])=>a.fpm>=b.fpm&&b.center<=Number(time)&&a.center<b.center))
  const s=readView('#view=analysis&section=crest&climbCut='+time)
  assert.equal(s.climbCut,+time)
  assert.deepEqual(readView(writeView(s)),s)
 }
 assert.equal(readView('#view=analysis&section=crest&climbCut=15.5').climbCut,14.95)
})
