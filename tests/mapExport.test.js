import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ORIGIN,derive,local,sample,events,START,END} from '../src/data.js'
import {casesFor,options,withGlides} from '../src/drift.js'
import {geoJSON,mapLayers} from '../src/mapExport.js'

const json=key=>JSON.parse(readFileSync('public/data/'+key+'.json'))
const d={a9ab17:json('a9ab17'),drift:json('drift'),'forecast-check':json('forecast-check'),'group-releases':json('group-releases'),elevator:withGlides(json('elevator'),json('glide-check'),json('changing-drag'),json('glide-duration'),json('plate-replay'),json('turning-glide')),optical:json('optical')}
d.rows=derive(d.a9ab17.trace)
const layers=mapLayers.map(a=>a[0])
const file=geoJSON(d,'main',0,layers)
const full=file.features
const get=(id,list=full)=>list.find(q=>q.id===id)
const count=(list,key)=>list.filter(p=>p.properties.layer===key).length
const metres=([x,y])=>local(y,x).map((v,i)=>v*(i?-1000:1000))
test('full GeoJSON preserves the original fixes, timing, airport reports and independent layers',()=>{
 assert.equal(file.type,'FeatureCollection')
 assert.equal(new Set(full.map(f=>f.id)).size,full.length)
 assert.deepEqual(layers.map(k=>count(full,k)),[1,833,195,events.length,10,24,47])
 assert.equal(file.metadata.start_filter_utc,'2026-11-01T15:37:11.330Z')
 assert.deepEqual(get('impact').geometry.coordinates,[ORIGIN[1],ORIGIN[0]])
 assert.equal(get('release-1').properties.release_to_recovery_m,4921)
 assert.equal(get('path-5').properties.release_to_recovery_deg_true,198)
 assert.equal(get('fix-0').properties.gnss_ft,null)
 assert.equal(get('fix-832').properties.last_nic,0)
 assert.equal(get('fix-832').properties.pressure_held,true)
 assert.equal(get('fix-832').properties.gnss_ft,325)
 const path=get('flight').geometry.coordinates
 assert.deepEqual(path,d.rows.map(p=>[p.lon,p.lat]))
 assert.deepEqual(path.at(-1),get('fix-832').geometry.coordinates)
 assert.notDeepEqual(path.at(-1),get('impact').geometry.coordinates)
 for(const [i,[t,lat,lon]] of d.a9ab17.trace.entries()){
  if(t>=START)break
  assert.deepEqual(get('ground-'+i).geometry.coordinates,[lon,lat])
 }
 for(const p of full){
  assert.equal(p.type,'Feature')
  assert.ok(p.properties.basis&&p.properties.source)
  const {coordinates:q,type}=p.geometry
  for(const xy of type==='Polygon'?q.flat():type==='Point'?[q]:q){
   assert.equal(xy.length,2)
   assert.ok(xy[0]<-70&&xy[0]>-104&&xy[1]>23&&xy[1]<34)
  }
 }
 const ring=get('field').geometry.coordinates[0]
 assert.deepEqual(ring[0],ring.at(-1))
 assert.ok(ring.slice(1).reduce((s,[x,y],i)=>s+ring[i][0]*y-ring[i][1]*x,0)>0)
 assert.equal(get('glm-19-47986').properties.jet_distance_m,4667.2)
})
test('map trimming keeps only in-range archived fixes and never joins gaps in surface data',()=>{
 for(const [range,start] of [[3,END-90],[2,END-300]]){
  const list=geoJSON(d,'main',range,layers).features
  assert.equal(count(list,'ground'),0)
  assert.equal(count(list,'fixes'),d.rows.filter(p=>p.t>=start).length)
  assert.equal(get('flight',list).geometry.coordinates.length,count(list,'fixes'))
  assert.equal(count(list,'model'),24)
  assert.ok(list.every(q=>q.properties.sec_utc==null||q.properties.sec_utc>=start))
 }
 const one=geoJSON(d,'latePair',3,['site'])
 assert.equal(one.features.length,10)
 assert.equal(one.metadata.scenario,null)
 assert.equal(geoJSON(d,'main',3,[]).features.length,0)
})
test('all mapped separations share the replay clock and path endpoints with the selected simulation',()=>{
 for(const [run] of options){
  const list=geoJSON(d,run,3,['model']).features
  for(const a of casesFor({run},d)){
   const start=get('release-'+a.id,list),path=get('path-'+a.id,list),end=get('landing-'+a.id,list)
   const props=path.properties,xy=path.geometry.coordinates
   assert.equal(props.scenario,run)
   assert.equal(props.beta_after_kg_m2,a.betaAfter??null)
   assert.equal(props.change_after_s,a.switchDelay??null)
   assert.equal(props.release_sec_utc,a.release)
   assert.equal(props.beta_glide_kg_m2,a.glideBeta??null)
   if(a.plate){
    assert.equal(props.plate_shape,a.plate)
    assert.equal(props.plate_incidence_degrees,a.angle)
    assert.equal(props.plate_loading_kg_m2,a.sigma)
    assert.equal(props.extra_cd,a.addedDrag)
    if(a.tilt!=null){
     assert.match(props.source,/turning-glide[.]md/)
     assert.equal(props.lift_tilt_deg,a.tilt)
     assert.equal(props.glide_true_deg,null)
    }else{
     assert.match(props.source,/plate-glide[.]md/)
     assert.equal(props.lift_tilt_deg,null)
    }
   }
   if(!a.ratio)assert.equal(props.glide_duration_s,null)
   else{
    assert.ok(Math.abs(props.glide_duration_s-Math.min(a.duration??Infinity,a.touch-a.release-a.delay))<.001)
    if(run==='glide165')assert.match(props.source,/glide-duration[.]md/)
   }
   assert.equal(props.elapsed_s.length,xy.length)
   assert.equal(props.path_above_site_m.length,xy.length)
   assert.equal(props.path_above_site_m.at(-1),0)
   assert.ok(Math.abs(a.touch-a.release-props.elapsed_s.at(-1))<.001)
   assert.deepEqual(xy[0],start.geometry.coordinates)
   assert.deepEqual(xy.at(-1),end.geometry.coordinates)
   const p=sample(d.rows,a.release)
   assert.ok(Math.hypot(p.lon-xy[0][0],p.lat-xy[0][1])<.000001)
   const [x,y]=metres(xy.at(-1)),[xr,yr]=metres(get('recovery-'+a.id).geometry.coordinates)
   assert.ok(Math.abs(Math.hypot(x-xr,y-yr)-a.miss)<.2)
  }
 }
})
