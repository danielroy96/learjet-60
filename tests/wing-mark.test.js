import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Euler,Vector3} from 'three'
import {derive,rad} from '../src/data.js'
import {contactVelocity,contactCentre,contactAttitude,trueHeading} from '../src/impact.js'
import {wingProjection} from '../src/siteGeometry.js'
import {wingLine,wingMark,wingMethods,wingPoint,wingFront,wingRear,wingCases,markFields} from '../src/wingMark.js'
import {readView,writeView} from '../src/view.js'
import {inputFor} from '../src/inputs.js'

const file=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const raw=file('wing-mark'),motions=file('wing-rates')
const near=(a,b,t=1e-7)=>assert.ok(Math.abs(a-b)<t,a+' vs '+b)

test('the shared 3D leading and trailing edges intersect the road along the actual replay velocity',()=>{
 const {slope,track,bank}=contactAttitude
 const orientation=new Euler(slope*rad,-track*rad,-bank*rad,'YXZ')
 const v=new Vector3(...contactVelocity(derive(file('a9ab17').trace)))
 for(const point of [...wingFront,...wingRear]){
  const {east,south,height}=contactCentre
  const expected=new Vector3(...point).applyEuler(orientation).add(new Vector3(east,height,south))
  const actual=wingPoint(point)
  near(actual.h,expected.y)
  expected.addScaledVector(v,actual.delay)
  near(expected.x,actual.east)
  near(expected.y,0)
  near(expected.z,actual.south)
 }
 const oldTip=wingPoint([...wingFront.at(-1).slice(0,2),0])
 const [e,s]=wingMark.at(-1)
 near(Math.hypot(oldTip.east-e,oldTip.south-s),.23,.015)
 near(wingLine('front').normal,5.146,.001)
 near(wingLine('tip').normal,354.127,.001)
 near(wingLine('plan').normal,wingProjection(contactAttitude).normal)
})

test('all five direction calculations agree across the JS and Python coordinate conventions',()=>{
 const methods=wingMethods.map(([k])=>k)
 assert.equal(raw.length,56)
 for(const v of raw){
  near(Object.values(v.parts).reduce((a,b)=>a+b,0),v.misfit,.00001)
  const key=v.method.replace(/10$/,'')
  if(!methods.includes(key))continue
  const [, , ,ve,vn]=v.vector
  const pose={track:v.nose,slope:-v.pitch,bank:v.bank}
  const path={track:Math.atan2(ve,vn)/rad,slope:-Math.atan2(284.4,Math.hypot(ve,vn))/rad,down:284.4}
  const normal=wingLine(key,pose,path).normal
  near(normal,v.normal)
  near(Math.hypot(1,((normal-trueHeading+540)%360-180)/(v.method.endsWith('10')?10:2))-1,v.parts.mark)
 }
})

test('the reported heading and the orientation inferred from the cameras are kept separate',()=>{
 const compact=inputFor('wing-mark',raw)
 assert.equal(motions.length,8)
 for(const readings of ['old','new'])for(const readout of [.02,0]){
  const list=motions.filter(r=>r.readings===readings&&r.readout===readout)
  const locked=list.find(r=>r.locked)
  near(locked.p[5],360+trueHeading)
  assert.ok(locked.score>list.find(r=>!r.locked).score)
  for(const r of list)near(r.score,Math.min(...r.starts))
  for(const method of ['front','rear']){
   const s=wingCases(compact,{markInput:readings,markScan:String(readout),markMethod:method})
   assert.ok(s.chosen.limits[0]<=60&&s.chosen.limits[1]>=60)
   assert.ok(s.chosen.shown-s.chosen.misfit<1.)
   near(s.literal.nose,trueHeading)
   assert.equal(s.literal.shown,null)
   assert.ok(s.literalFree.misfit>s.unbounded.misfit)
  }
 }
 const base=readView('#view=analysis&section=imprint')
 for(const [key,values] of Object.entries(markFields)){
  for(const [id] of values)assert.equal(readView(writeView({...base,[key]:id}))[key],id)
  assert.equal(readView('#section=imprint&'+key+'=xxx')[key],base[key])
 }
})
