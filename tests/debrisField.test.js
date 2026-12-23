import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {advanceAftermath,aftermathEnd,sinceContact,startAftermath} from '../src/aftermath.js'
import {field} from '../src/data.js'
import {crater,deposit,relief,wingMark} from '../src/craterProfile.js'
import {assumed,fieldScore,fitted,fly,g,launches,observed,outline,windAt,withinField} from '../src/debrisModel.js'
import {sampleTrace} from '../src/debrisScene.js'
import {roofHeights} from '../src/terrain.js'
import {IMPACT} from '../src/impact.js'
import {readView,writeView} from '../src/view.js'

const near=(a,b,tolerance=1e-6)=>assert.ok(Math.abs(a-b)<=tolerance,a+' vs '+b)
const study=JSON.parse(readFileSync('public/data/debris-field.json'))
const still={lift:0,wind:0}

test('a dense piece follows the vacuum parabola and a light one falls at terminal speed',()=>{
 const v=[30,40,0],heavy=fly({beta:1e7,v,gust:[0,0]},still)
 const time=(40+Math.sqrt(1600+2*g*.2))/g
 near(heavy.t,time,.02);near(heavy.p[0],30*time,.7)
 const beta=5,path=[],light=fly({beta,v:[0,900,0],gust:[0,0]},{...still,trace:path})
 near(light.speed,Math.sqrt(2*beta*g/1.17),.03)
 assert.ok(light.t<heavy.t)
 // Halving the steps leaves both landing points in place.
 for(const l of launches(60,fitted,5)){
  const a=fly(l),b=fly(l,{fine:3})
  assert.ok(Math.hypot(a.p[0]-b.p[0],a.p[2]-b.p[2])<.03*Math.hypot(b.p[0],b.p[2])+2)
 }
})

test('the wind blows from the reported bearing and carries light pieces that way',()=>{
 const [east,south]=windAt(10)
 near(Math.hypot(east,south),observed.wind,1e-9)
 assert.ok(east<0&&south>0)
 near((Math.atan2(east,-south)*180/Math.PI+360)%360,observed.windFrom+180,1e-6)
 const l={beta:2,v:[0,40,0],gust:[0,0]},p=fly(l,{lift:0}).p
 assert.ok(p[0]<-5);near(p[2]/-p[0],Math.tan(10*Math.PI/180),1e-3)
})

test('the outline, the fit and its comparisons agree with the published results',()=>{
 assert.equal(outline.length,field.length)
 assert.ok(withinField(0,0)&&withinField(-400,0)&&!withinField(120,0)&&!withinField(-300,260))
 assert.deepEqual(study.fitted,{...fitted});assert.deepEqual(study.assumed,{...assumed})
 assert.deepEqual(study.centre,[crater.east,crater.south])
 for(const key of ['aim','fan','slow','beta']){
  const all=study.fits.map(f=>f[key])
  assert.ok(fitted[key]>=Math.min(...all)&&fitted[key]<=Math.max(...all),key)
 }
 const score=(o,opt)=>fieldScore(launches(8000,o,77).map(l=>fly(l,{lift:o.lift,...opt})))
 for(const [name,o] of [['Reference',fitted],['Thrown evenly in every direction',{...fitted,round:1}]]){
  const s=score(o),saved=study.cases.find(c=>c.name===name)
  near(s.overlap,saved.overlap,.006);near(s.inside,saved.inside,.006)
 }
 const [main,calm]=study.cases,even=study.cases.find(c=>c.name.includes('evenly'))
 assert.ok(even.overlap<main.overlap/2&&Math.abs(calm.overlap-main.overlap)<.03)
})

test('nearly every sample is down before the second clock ends, and traces keep their ends',()=>{
 const list=launches(600,fitted,2611).map(l=>{const trace=[];return {end:fly(l,{trace}),trace}})
 assert.ok(list.every(({end})=>end.t<aftermathEnd))
 const out=new Float32Array(72*3)
 for(const {end,trace} of list.slice(0,80)){
  sampleTrace(trace,out,0)
  near(out[0],0);near(out[1],.2,1e-5)
  for(let j=0;j<3;j++)near(out[71*3+j],end.p[j],1e-2)
 }
})

test('thrown fill follows the trails measured from the air',()=>{
 // [east, south] in metres on and between the trails.
 for(const p of [[-14.4,-4.7],[-19.3,-4.9],[-12.2,-15],[-16.8,-17.1],[-14.9,1.3]])assert.ok(deposit(...p)>.4,p)
 for(const p of [[-18,-10.5],[-22,8],[6,6],[8,-12],[-30,-20]])assert.ok(deposit(...p)<.05,p)
 // The pole north of the crater still stood on solid ground.
 assert.ok(relief(-5.1,-6.9)[1]>0)
 near(wingMark[2][0],7.5,.3);near((wingMark[0][1]+wingMark[2][1])/2,-2.8,.3)
})

test('the second clock carries on at the replay rate, eases to real time and ends at rest',()=>{
 const a=startAftermath(.25,.01)
 advanceAftermath(a,1,true)
 near(a.t,.26);near(a.rate,.25)
 for(let i=0;i<200;i++)advanceAftermath(a,.02)
 near(a.rate,1,.01)
 a.playing=false
 const held=a.t
 assert.equal(advanceAftermath(a,5),true);assert.equal(a.t,held)
 a.playing=true
 assert.equal(advanceAftermath(a,60),false);assert.equal(a.t,aftermathEnd)
 assert.equal(sinceContact({}),aftermathEnd);assert.equal(sinceContact({after:a}),aftermathEnd)
})

test('a link opens the whole field at contact only',()=>{
 const s=readView('#view=flight&cam=follow&debrisView=1&t='+IMPACT)
 assert.equal(s.debrisView,true)
 assert.deepEqual(readView(writeView(s)),s)
 assert.equal(readView('#view=flight&cam=follow&debrisView=1&t='+(IMPACT-1)).debrisView,false)
})

test('roof heights cover a building and nothing beside it',()=>{
 const positions=[-.1,.006,-.1, -.08,.006,-.1, -.08,.008,-.08, -.1,.008,-.08]
 const geometry={attributes:{position:{getX:i=>positions[3*i],getY:i=>positions[3*i+1],getZ:i=>positions[3*i+2]}},
  index:{count:6,getX:i=>[0,1,2,0,2,3][i]}}
 const roof=roofHeights(geometry)
 near(roof(-.09,-.09),.007,.0002)
 assert.equal(roof(-.05,-.09),-Infinity);assert.equal(roof(3,3),-Infinity)
})
