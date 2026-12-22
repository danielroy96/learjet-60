import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gridPixel,heights,displacement,sampleMap,remapPixels,visibleIndex} from '../src/visible.js'
import {cloudRegion} from '../src/visibleStudy.js'
import {surfaceKey,weatherImage} from '../src/baseMap.js'
import {END,wxBounds} from '../src/data.js'
import {readView,writeView} from '../src/view.js'
const m=JSON.parse(readFileSync('public/data/visible-clouds.json'))
const d={'visible-clouds':m}
test('earth intersection agrees with the independent fixed-grid and geodesic projections',()=>{
 const {lat,lon,positions}=m.crest
 assert.deepEqual(m.bbox,wxBounds)
 for(const p of positions){
  const q=displacement(m,lat,lon,p.assumedM)
  assert.ok(Math.hypot(q.x-p.x,q.y-p.y)<1e-5)
  assert.ok(Math.abs(q.shiftM-p.shiftM)<.02)
  if(p.assumedM!==0)assert.ok(q.north>0&&q.east<0)
 }
 const r=JSON.parse(readFileSync('public/data/cloud.json')).satellite.at(-1)
 for(const {assumedM,shiftM} of r.parallax){
  assert.ok(Math.abs(displacement(m,lat,lon,assumedM).shiftM-shiftM)<.55)
 }
})
test('nearest-cell reprojection preserves the mask, never wraps a scan and agrees across the map',()=>{
 const [w,s,e,n]=m.bbox,W=m.width,H=m.height
 for(const h of heights){
  const map=sampleMap(m,h)
  for(let y=0;y<H;y+=11)for(let x=0;x<W;x+=7){
   const p=gridPixel(m,n-y*(n-s)/(H-1),w+x*(e-w)/(W-1),h)
   assert.equal(map[y*W+x],p.inside?Math.round(p.y)*W+Math.round(p.x):-1)
  }
 }
 const source=Uint8Array.from([0,0,0,0,125,125,125,255,12,12,12,255])
 assert.equal(remapPixels(source,null),source)
 const result=remapPixels(source,[2,0,-1,1])
 assert.deepEqual([...result],[12,12,12,255,0,0,0,0,0,0,0,0,125,125,125,255])
})
test('the automatic map cannot show a scan starting after the replay clock',()=>{
 for(const [i,frame] of m.frames.entries()){
  assert.equal(visibleIndex(m,frame.start-.001),i-1)
  assert.equal(visibleIndex(m,frame.start),i)
 }
 assert.equal(visibleIndex(m,END),2)
 assert.equal(visibleIndex(m,m.crest.t),2)
 assert.equal(visibleIndex(m,m.crest.t,3),3)
 const view=readView('#view=weather&layer=visible&t=64094.95&visibleHeight=14700&visibleFrame=3&visibleOpacity=45')
 assert.deepEqual(readView(writeView(view)),view)
 assert.equal(view.visibleFrame,3)
 assert.equal(view.visibleHeight,14700)
 assert.equal(view.visibleOpacity,45)
 assert.equal(surfaceKey(view,d),null)
 d.sunlit={key:'visible/3/14700',buf:new Uint8Array(4)}
 assert.equal(surfaceKey(view,d),d.sunlit.key)
 assert.deepEqual(weatherImage(d,view,d.sunlit.key),{width:640,height:512,buf:d.sunlit.buf})
 const bad=readView('#view=weather&layer=visible&visibleHeight=19000&visibleFrame=8&visibleOpacity=3')
 assert.deepEqual([bad.visibleFrame,bad.visibleHeight,bad.visibleOpacity],[-1,0,100])
})

test('all daylight regions use the same location at the specified height and radius',()=>{
 for(const h of heights)for(const radius of [5,10,15]){
  const view=readView('#view=analysis&section=visible&cloudHeight='+h+'&cloudRadius='+radius)
  assert.deepEqual(readView(writeView(view)),view)
  assert.equal(view.cloudHeight,h)
  const {observations,rx,ry,top,ground}=cloudRegion(m,h,radius)
  assert.equal(observations.length,4)
  for(const a of observations){
   assert.equal(a.assumedM,h)
   assert.equal(a.radiusKm,radius)
   assert.ok(a.p10>.4&&a.p90<1)
   assert.ok(a.p10<=a.median&&a.p90>=a.median)
  }
  assert.ok(Math.abs(top.x-ground.x)+rx<104)
  assert.ok(ground.y-108<top.y-ry&&ground.y+70>top.y+ry)
 }
})
