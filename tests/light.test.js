import test from 'node:test'
import assert from 'node:assert/strict'
import {cameraGain,curve,dashcam,dashcamEye,dashcamFov,measuredUntil,outline,plume,skyFrom,skyRows,underside} from '../src/dashcam.js'
import {cloudDepth,depthAbove,gloomAt,transmission} from '../src/sceneLight.js'
import {cameraResponse,dashcamShare,fireShare,fireState} from '../src/fire.js'
import {IMPACT} from '../src/impact.js'
import {END} from '../src/data.js'
import {dashcamAt,roadFrame,viewpoint} from '../src/observer.js'
import {readView,writeView} from '../src/view.js'
import {aftermathEnd} from '../src/aftermath.js'

const near=(a,b,tolerance=1e-9)=>assert.ok(Math.abs(a-b)<tolerance,a+' vs '+b)

test('measured curves run forward in time and meet their rows',()=>{
 for(const rows of [cameraGain,outline,underside,plume]){
  assert.ok(rows.every((r,i)=>!i||r[0]>rows[i-1][0]))
  for(const r of rows)for(let k=1;k<r.length;k++)near(curve(rows,r[0],k),r[k])
  near(curve(rows,-5),rows[0][1]);near(curve(rows,900),rows.at(-1)[1])
 }
 assert.ok(outline.some(r=>r[0]===measuredUntil.top)&&outline.some(r=>r[0]===measuredUntil.edges))
})

test('the dashcam drives north along the road and stops with the last clear frame',()=>{
 const a=dashcamEye(0),b=dashcamEye(2)
 near(a.south-b.south,2*dashcam.speed)
 for(const {east,south} of [a,b])near(east+.036*south,dashcam.across)
 assert.deepEqual(dashcamEye(dashcam.end+9),dashcamEye(dashcam.end))
 near(dashcamAt(IMPACT).z,dashcam.south/1000,1e-6)
 // The whole width of the recording fits in a frame of any shape.
 for(const aspect of [.6,1,1.74,2.4]){
  const wide=2*Math.atan(Math.tan(dashcamFov(aspect)*Math.PI/360)*aspect)*180/Math.PI
  assert.ok(wide>dashcam.wide-1e-6)
 }
})

test('a link keeps the dashcam view and clears the sidewalk lenses',()=>{
 const s=readView('#view=site&cam=ground&dash=1&south=1&trackJet=1&t='+END)
 assert.ok(s.dash&&!s.south&&!s.trackJet&&!s.levelRoad)
 assert.deepEqual(readView(writeView(s)),s)
 assert.equal('dash' in readView('#view=site&cam=ground'),false)
 assert.equal(viewpoint(s,IMPACT).key,'dash')
 const p={t:IMPACT,lat:26.632833,lon:-80.113077,alt:0,geom:0}
 // It looks back to the south, close to level, with no lens change.
 const f=roadFrame(s,p,1.74)
 near(f.az,Math.PI,.05);near(f.el,dashcam.pitch*Math.PI/180,1e-9)
})

test('cloud light falls steadily from the tops to the ground',()=>{
 near(depthAbove(0),cloudDepth);assert.ok(depthAbove(16)<.1)
 near(gloomAt(0),1);assert.ok(gloomAt(16)<.01)
 let last=2
 for(let km=0;km<=16;km+=.25){const g=gloomAt(km);assert.ok(g<=last+1e-12);last=g}
 near(transmission(0),1);near(transmission(120),.069,.001)
})

test('the fire follows the measured outline and goes out',()=>{
 for(const [t,top,west,east] of outline){
  const f=fireState(t)
  near(f.top,top);near(f.west,west);near(f.east,east)
 }
 assert.ok(fireState(.8).power>fireState(2.5).power&&fireState(2.5).power>fireState(5).power)
 for(let t=0;t<=aftermathEnd;t+=.1)assert.ok([fireState(t).top,fireState(t).power,...fireState(t).half].every(v=>Number.isFinite(v)&&v>=0))
 // Nothing is drawn once the second clock has ended.
 near(fireState(aftermathEnd).present,0,1e-6)
})

test('the sky table covers the recorded part of the sky',()=>{
 assert.equal(skyRows.length,10)
 for(const row of skyRows)assert.ok(row.length===21&&row.every(v=>v>=0&&v<=255))
 // The table is centred on south, and the brightest cloud is low.
 near(skyFrom.east+(skyRows[0].length-1)*skyFrom.step/2,0)
 const mean=row=>row.reduce((a,b)=>a+b)/row.length
 assert.ok(Math.max(...skyRows.slice(0,5).map(mean))>Math.max(...skyRows.slice(-3).map(mean)))
})

test('the camera response depends on how much of the picture is fire',()=>{
 const t=1.1,s=fireState(t),share=dashcamShare(s,t)
 assert.ok(share>.01&&share<1)
 const eye=[0,.002,-.2],up=.5,across=.9
 const ahead=fireShare(s,t,eye,[0,0,1],up,across)
 assert.ok(ahead>0);near(fireShare(s,t,eye,[0,0,-1],up,across),0)
 // The same fire twice as far away fills less, and the picture darkens less.
 const far=fireShare(s,t,[0,.002,-.4],[0,0,1],up,across)
 assert.ok(far<ahead/2)
 assert.ok(cameraResponse(t,.05)[0]>cameraResponse(t,.5)[0])
})

test('the camera only darkens when the fire fills enough of the picture',()=>{
 assert.deepEqual(cameraResponse(1.2,0),[1,1,1])
 cameraResponse(1.12,1).forEach((v,i)=>near(v,cameraGain.find(r=>r[0]===1.12)[i+1]))
 cameraResponse(30,1).forEach(v=>near(v,1))
})
