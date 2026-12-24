import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cameraGain,curve,dashcam,dashcamEye,dashcamFov,measuredUntil,outline,plume,skyFrom,skyRows,underside} from '../src/dashcam.js'
import {cloudDepth,depthAbove,gloomAt,transmission} from '../src/sceneLight.js'
import {cameraResponse,cloudBearing,dashcamFrom,dashcamShare,fireShare,fireState,placed} from '../src/fire.js'
import {IMPACT} from '../src/impact.js'
import {END} from '../src/data.js'
import {eastPoles,followers,lean,westPoles} from '../src/terrainPoles.js'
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
 // Places fitted to single frames of the recording, in metres.
 for(const [t,south] of [[-.18,-58.5],[0,-61.5],[2.52,-104.7],[4.82,-144],[7.22,-181.4],[11.8,-243.7]])near(dashcamEye(t).south,south,1)
 for(const t of [-9,0,2,11])near(dashcamEye(t).east+.036*dashcamEye(t).south,dashcam.across)
 // It never reverses, and keeps its speed through contact.
 for(let t=-9;t<dashcam.end;t+=.1)assert.ok(dashcamEye(t).south>dashcamEye(t+.1).south)
 near(dashcamEye(-.01).south-dashcamEye(0).south,dashcamEye(0).south-dashcamEye(.01).south,.001)
 assert.deepEqual(dashcamEye(dashcam.end+9),dashcamEye(dashcam.end))
 near(dashcamAt(IMPACT).z,dashcam.path[0]/1000,1e-6)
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

test('the cloud leans north of west without changing the dashcam picture',()=>{
 const slope=Math.tan((cloudBearing-270)*Math.PI/180)
 for(const t of [.2,.8,1.8,3.5,5.8,11.8,25]){
  const eye=dashcamFrom(t)
  for(const [x,y] of [[-60,20],[-30,5],[0,40],[8,0]]){
   const p=placed([x,y,0],eye)
   // It stands on the leaning plane, on the same line of sight.
   near(p[2],slope*p[0],1e-9)
   near((p[0]-eye[0])/(p[2]-eye[2]),(x-eye[0])/-eye[2],1e-9)
   near((p[1]-eye[1])/(p[2]-eye[2]),(y-eye[1])/-eye[2],1e-9)
   // West of the crater it was nearer, and so smaller, than it seemed.
   if(x<0)assert.ok(p[0]>x&&p[2]<0)
  }
  const {place,half}=fireState(t)
  assert.ok(place.half.every((v,i)=>v>0&&(t<.3||v<half[i])))
 }
})

test('the cloud agrees with the second camera',()=>{
 const {fit,cloud}=JSON.parse(readFileSync(new URL('../public/data/second-camera.json',import.meta.url)))
 for(const {t,top,west} of cloud){
  const {place:{centre:[x,y],half:[a,b]}}=fireState(t-fit.contact)
  assert.ok(Math.abs(y+b-top)<6,'top at '+t)
  // Compare its west edge at the same heights. The foreground hides the rest.
  const gaps=west.filter(([h])=>h<y+.9*b).map(([h,seen])=>a*Math.sqrt(1-(Math.max(0,h-y)/b)**2)-x-seen)
  assert.ok(Math.abs(gaps.reduce((sum,v)=>sum+v,0)/gaps.length)<12,'west at '+t+' '+gaps)
 }
})

test('the sky table covers the recorded part of the sky',()=>{
 assert.equal(skyRows.length,8)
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

// A direction in the dashcam's frame, as fractions of its focal length.
function seen([east,up,south],t){
 const eye=dashcamEye(t),look=dashcam.yaw*Math.PI/180+Math.atan(.036)
 const x=east-eye.east,z=south-eye.south,ahead=z*Math.cos(look)-x*Math.sin(look)
 return [(-x*Math.cos(look)-z*Math.sin(look))/ahead,(up-dashcam.height)/ahead]
}

test('the aircraft lines up with the poles as it did in the recording',()=>{
 // Frame 318 of the clip, just before contact: the nose was close to the line of
 // the tall pole behind it, and left of the four poles nearer the crater.
 const nose=seen([.3,0,-3.7],0),pole=p=>seen([p.at[0],0,p.at[1]],0)[0]
 const tall=westPoles.find(p=>p.at[1]===38.4)
 assert.ok(Math.abs(nose[0]-pole(tall))<.05)
 for(const p of westPoles.filter(p=>p.at[1]>-60&&p.at[1]<20))assert.ok(pole(p)>nose[0])
})

test('poles stand clear of the traffic lanes and only one leans',()=>{
 for(const {at:[east,south]} of westPoles)assert.ok(east+.036*south<-3)
 for(const {at:[east,south]} of eastPoles)assert.ok(east+.036*south>24.6)
 assert.equal([...westPoles,...eastPoles].filter(p=>p.struck).length,1)
 assert.equal(lean(-1),0);assert.equal(lean(0),0);near(lean(7.2),6,.01)
})

test('two cars follow the dashcam in one lane and never pass it',()=>{
 for(let t=-8;t<14;t+=.5){
  const cars=followers(t),eye=dashcamEye(t)
  assert.equal(cars.length,2)
  assert.ok(cars[0].south-eye.south>100&&cars[1].south-cars[0].south>25)
  for(const {east,south} of cars)near(east+.036*south,20.8)
 }
})

test('the longer second-camera copy gives the descent speed quoted on the page',()=>{
 const {readings,result,poles}=JSON.parse(readFileSync(new URL('../public/data/second-camera-descent.json',import.meta.url)))
 const air=readings.aircraft,time=n=>(n-Math.floor((n+2)/6))/25
 assert.equal(air.length,34)
 // Every sixth frame repeats the one before it and carries no reading.
 assert.ok(air.every(([n],i)=>n%6!==4&&(!i||n>air[i-1][0])))
 // Even steps between distinct frames mean that none is missing.
 const steps=air.slice(1).map(([n,,y],i)=>(y-air[i][2])/(time(n)-time(air[i][0])))
 assert.ok(steps.every(v=>v>85&&v<165),String(steps))
 assert.ok(readings.poles.every(([k])=>k in poles))
 const [low,,high]=result.range.down
 assert.deepEqual([low,result.best.down,high].map(Math.round),[267,283,296])
 assert.ok(result.missPixels<.5)
 const page=readFileSync(new URL('../src/gap.js',import.meta.url),'utf8')
 assert.match(page,/283 m\/s downward, with a range of 267 to 296/)
})
