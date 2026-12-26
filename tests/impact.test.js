import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Euler,Vector3} from 'three'
import {clock,derive,END,NIC,local,sample,sceneHeight} from '../src/data.js'
import {IMPACT,contactAttitude,contactPath,trueHeading,approach,contactCentre,contactDelay,replayEnd,replayPoint,recordPoint,siteRegistration,showCrater} from '../src/impact.js'
import {positionDetails} from '../src/controls/replay/positionDetails.js'
import {flightPose} from '../src/performance.js'
import {learjet,setFlightPose} from '../src/aircraft.js'
import {interpolator} from '../src/terrain.js'
import {crater,rimPoint,relief,wingFront,wingMark} from '../src/craterProfile.js'
import {limitImpactView,reviewTick,reviewTime,lastFixTick,reviewTicks,reviewStart} from '../src/impact.js'
import {wingProjection} from '../src/siteGeometry.js'
import {siteModel} from '../src/site.js'
import {readView,writeView} from '../src/view.js'

const read=name=>JSON.parse(readFileSync('public/data/'+name+'.json'))
const rows=derive(read('a9ab17').trace)
const d={rows,air:read('air')}
const near=(a,b,tolerance=1e-6)=>assert.ok(Math.abs(a-b)<tolerance,a+' vs '+b)

test('the continuation has no ADS-B, pressure or receiver observations',()=>{
 assert.equal(rows.length,833)
 const before=structuredClone(rows.at(-1))
 for(const p of rows)assert.equal(recordPoint(rows,p.t),p)
 assert.deepEqual(recordPoint(rows,END-.02),sample(rows,END-.02))
 const a=approach(rows)
 near(a.down,283);near(a.recent,314.96);near(a.height,122.2248)
 near(Math.hypot(a.east,a.south),43.784,.004)
 near(a.run,40.958,.001)
 // The measured and displayed frames are offset by about 11 metres.
 assert.ok(Math.hypot(...a.miss)<11&&Math.hypot(...a.miss)/a.speed<.09)
 near(a.duration,.4020,.0001)
 assert.equal(Math.round(a.duration*100)/100,contactDelay)
 assert.equal(clock(IMPACT,true,true),'17:49:33.15')
 const middle=replayPoint(rows,END+.2)
 near(middle.height,(a.height+contactCentre.height)/2)
 near(middle.clearance,a.drop/2)
 const [x,z]=local(middle.lat,middle.lon)
 near(x*1000,contactCentre.east-.2*a.vx)
 near(z*1000,contactCentre.south-.2*a.vz)
 const contact=replayPoint(rows,IMPACT)
 assert.equal(contact.clearance,0)
 assert.equal(contact.exact,false)
 assert.equal(contact.projected,true)
 assert.deepEqual([contact.geo,contact.baro,contact.quality,contact.nic],[null,null,undefined,undefined])
 assert.deepEqual(replayPoint(rows,IMPACT+20),contact)
 near(sceneHeight(contact)*1000,contactCentre.height)
 const details=positionDetails({t:IMPACT},d)
 assert.equal(details.quality,null)
 assert.match(details.record,/model/)
 assert.ok(details.values.every(([name])=>!name.includes('GNSS')))
 assert.deepEqual(rows.at(-1),before)
 assert.equal(rows.at(-1).t,END)
})

test('the lowest aircraft vertices reach the intact road in all three attitude models',()=>{
 const bytes=readFileSync('public/terrain/road.bin')
 const road=interpolator('road',bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
 const jet=learjet(()=>({getContext:()=>null}))
 for(const [roll,wingFit] of [[false,true],[true,false],[true,true]]){
  const pose=flightPose(d,IMPACT,roll,false,wingFit)
  const last=flightPose(d,END,roll)
  if(!roll||!wingFit)assert.deepEqual(pose,last)
  else{
   // The turn starts and ends smoothly and leaves the observed flight alone.
   assert.equal(last.constrained,undefined)
   for(const k of ['track','slope','bank']){
    near(pose[k],contactAttitude[k])
    near(flightPose(d,END+1e-4,true)[k],last[k],1e-3)
    near(flightPose(d,IMPACT-1e-4,true)[k],pose[k],1e-3)
   }
  }
  for(const time of [IMPACT-.01,IMPACT]){
   const p=replayPoint(rows,time),[x,z]=local(p.lat,p.lon)
   const current=flightPose(d,time,roll,false,wingFit)
   setFlightPose(jet,new Vector3(x,sceneHeight(p),z),current.track,current.slope,current.bank)
   jet.updateMatrixWorld(true)
   const v=new Vector3(),nose=new Vector3()
   let lowest=Infinity
   jet.traverse(o=>{
    if(!o.isMesh)return
    const pos=o.geometry.attributes.position
    for(let i=0;i<pos.count;i++){
     v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld)
     const clearance=(v.y-road(v.x,v.z))*1000
     if(clearance<lowest){lowest=clearance;nose.copy(v)}
    }
   })
   // One clock tick is 2.85 m of descent. The path suits the default attitude.
   // The other two may meet the road up to 1 ms early.
   const fitted=roll&&wingFit
   if(time<IMPACT)assert.ok(lowest>2.5)
   else{
    near(lowest,0,fitted?.02:.15)
    assert.ok(Math.hypot(nose.x*1000-1.58,nose.z*1000+3.96)<(fitted?.05:.8))
    assert.ok(relief(nose.x*1000,nose.z*1000)[1]<0)
   }
  }
 }
})

test('contact and site share a clock and support links, independent of the fragment and weather views',()=>{
 for(const view of ['flight&cam=follow','flight&cam=cockpit','site&cam=ground']){
  const s=readView('#view='+view+'&t='+IMPACT+'&measureCrater=1')
  assert.equal(replayEnd(s),IMPACT);assert.ok(showCrater(s))
  assert.equal(showCrater({...s,t:END}),false)
  assert.deepEqual(readView(writeView(s)),s)
  s.contact=true
  assert.equal(showCrater(s),false)
  assert.deepEqual(readView(writeView(s)),s)
 }
 for(const page of ['weather','site','analysis']){
  const s=readView('#view='+page+'&t='+IMPACT+'&contact=1')
  assert.equal(s.t,END)
  assert.equal(s.contact,false)
  assert.equal(showCrater(s),false)
 }
 const drift=readView('#view=fragments&t='+(IMPACT+20))
 assert.equal(drift.longFall,true)
 assert.equal(showCrater(drift),false)
})

test('links shared with the earlier contact time still open the crater',()=>{
 for(const extra of ['','&debrisView=1','&measureCrater=1']){
  const s=readView('#view=flight&cam=follow&t=64173.11'+extra)
  assert.equal(s.t,IMPACT);assert.ok(showCrater(s))
 }
 assert.equal(readView('#view=flight&cam=follow&t=64173.11&contact=1').t,64173.11)
})

test('the rim lies in the outside lane, with a broken sidewalk and displaced soil to the west',()=>{
 near(rimPoint(0)[0]-rimPoint(Math.PI)[0],19*.3048)
 near(rimPoint(Math.PI/2)[1]-rimPoint(-Math.PI/2)[1],15*.3048)
 // It crosses the lane edge and the kerb. The sidewalk beyond is broken.
 assert.ok(rimPoint(0)[0]>-1.26&&rimPoint(Math.PI)[0]<-2.5)
 assert.ok(relief(-4.4,-4.7)[1]<0&&relief(-4.4,-4.7)[0]<relief(-4.4,8)[0])
 assert.ok(relief(crater.east,crater.south)[0]<-1)
 assert.ok(relief(...rimPoint(Math.PI,1.33))[2]>.35)
 assert.equal(relief(...rimPoint(0,1.33))[2],0)
})

test('the site fit keeps the wings square to the reported heading, near the path, with a separate illustrative wing mark',()=>{
 const a=approach(rows)
 near(contactPath.track,a.track,.05);near(contactPath.slope,a.slope,.05)
 assert.ok(wingProjection(contactAttitude).offset<1)
 const along=({track,slope})=>new Vector3(0,0,-1).applyEuler(new Euler(slope*Math.PI/180,-track*Math.PI/180,0,'YXZ'))
 near(along(contactAttitude).angleTo(along(contactPath))*180/Math.PI,5.9,.1)
 // The mark leaves the rim on the road, heads roughly across 003.5° true and has
 // the span of the aircraft. The winglet lies to the north at its end.
 const [inner,tip]=[wingMark[0],wingMark[2]],end=wingMark.at(-1)
 assert.ok(inner[0]>rimPoint(0)[0]&&inner[0]-rimPoint(0)[0]<.5)
 near(Math.atan2(tip[0]-inner[0],inner[1]-tip[1])*180/Math.PI,trueHeading+90,2)
 const length=Math.hypot(tip[0]-inner[0],tip[1]-inner[1]),span=wingFront[2][0]-wingFront[0][0]
 assert.ok(length>span*.9&&length<span*1.1)
 assert.ok(end[1]<tip[1]-.8)
})

test('review scrubbing hits the last observation exactly and never extends the clock past contact',()=>{
 assert.equal(reviewTime(lastFixTick),END)
 assert.equal(reviewTime(reviewTicks),IMPACT)
 assert.equal(reviewTime(reviewTicks+1),IMPACT)
 assert.equal(reviewTime(-1),reviewStart)
 near(IMPACT-reviewStart,2)
 for(let i=0;i<=reviewTicks;i++){
  const t=reviewTime(i)
  assert.equal(reviewTick(t),i)
  const s=readView('#view=flight&cam=follow&t='+t+'&contact=1')
  assert.ok(s.contact)
  assert.equal(showCrater(s),false)
  assert.equal(readView(writeView(s)).t,t)
  assert.equal(!!replayPoint(rows,t).projected,i>lastFixTick)
 }
 for(const view of ['flight','site&cam=ground','aircraft','weather','fragments']){
  const s=readView('#view='+view+'&t='+(reviewStart-.01)+'&contact=1')
  assert.equal(s.contact,false)
 }
 const s={page:'flight',t:END,contact:true,playing:true}
 limitImpactView(s)
 assert.equal(s.contact,false)
})

test('the recovery overlay uses the same nominal footprint and a separate site origin',()=>{
 const map=siteModel()
 const ellipse=map.children.find(o=>o.geometry.type==='CircleGeometry')
 map.userData.drape(x=>x*.02)
 near(ellipse.position.x*1000,crater.east)
 near(ellipse.position.z*1000,crater.south)
 near(ellipse.position.y,ellipse.position.x*.02+.00016)
 near(ellipse.geometry.parameters.radius*ellipse.scale.x*2000,crater.major)
 near(ellipse.geometry.parameters.radius*ellipse.scale.y*2000,crater.minor)
})

test('registration affects only the display after NIC 0 and holds the reported velocity throughout the projection',()=>{
 const a=approach(rows)
 const delta=Math.hypot(...a.miss)
 const v=replayPoint(rows,END),last=rows.at(-1)
 assert.equal(v.source,last)
 assert.equal(v.exact,false)
 near(v.offset,delta)
 assert.equal(recordPoint(rows,END),last)
 const info=positionDetails({t:END,utc:true},{rows})
 assert.equal(info.offset,'10.9 m')
 assert.equal(info.values[0][1],last.lat.toFixed(6)+'° N')
 assert.equal(info.values[1][1],(-last.lon).toFixed(6)+'° W')
 for(const row of rows){
  const p=replayPoint(rows,row.t)
  if(row.t<=NIC)assert.equal(p,row)
  else{
   assert.equal(p.source,row)
   assert.equal(row.nic,0)
   near(p.geo,row.geo)
   near(p.offset,delta*siteRegistration(row.t))
  }
 }
 // Check the correction separately from any noise in the archived fixes.
 const dt=.01
 let peak=0,lastOffset=0
 for(let i=-1;i<=715;i++){
  const t=NIC+i*dt,f=siteRegistration(t)
  assert.ok(f>=lastOffset-1e-10&&f<=1+1e-10)
  peak=Math.max(peak,Math.abs(siteRegistration(t+dt)+siteRegistration(t-dt)-2*f)*delta/dt**2)
  lastOffset=f
 }
 assert.ok(peak<1.26&&peak>1.24)
 for(let i=0;i<=40;i++){
  const p=replayPoint(rows,END+i*dt)
  const [x,z]=local(p.lat,p.lon)
  near(x*1000,contactCentre.east-a.vx*(contactDelay-i*dt))
  near(z*1000,contactCentre.south-a.vz*(contactDelay-i*dt))
  near(p.gs,last.gs);near(p.track,last.track)
 }
})
