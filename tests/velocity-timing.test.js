import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {derive,FREEZE,END} from '../src/data.js'
import {performanceAt} from '../src/performance.js'
import {approach,contactDelay} from '../src/impact.js'
import {pitchDrop} from '../src/pitchModel.js'
import {clockCheck} from '../src/timeCheck.js'

const file=k=>readFileSync(new URL('../public/data/'+k+'.json',import.meta.url))
const read=k=>JSON.parse(file(k))
const d={rows:derive(read('a9ab17').trace),air:read('air'),'velocity-timing':read('velocity-timing'),'vertical-timing':read('vertical-timing'),'rate-sources':read('rate-sources')}
const {sha256,archive,receiver,windows,travel,lift,projection:p,velocity,guard_3s:guard}=d['velocity-timing']
const near=(x,y,tol=1e-5)=>assert.ok(Math.abs(x-y)<tol,x+' vs '+y)

test('independent Python reconstruction matches archive heights and the three-dimensional airspeed calculation',()=>{
 for(const k of ['a9ab17','air'])assert.equal(createHash('sha256').update(file(k)).digest('hex'),sha256[k+'.json'])
 const {early,plateau}=archive
 const fixes=d.rows.filter(r=>r.t>=early.start&&r.t<=early.start+early.seconds)
 assert.equal(fixes.at(-1).t,64116)
 assert.equal(fixes.length,early.count)
 assert.equal(fixes[0].geo-fixes.at(-1).geo,early.height_loss_ft)
 const track=fixes.map(x=>x.track)
 assert.deepEqual([Math.min(...track),Math.max(...track)],early.track_deg)
 assert.equal(plateau.start,FREEZE)
 near(plateau.mean_fpm,plateau.gnss_drop_ft*60/(END-FREEZE),.5)
 near(archive.last_height_m,d.rows.at(-1).geo*.3048-read('site-height').result.t_z)
 for(const {utc,mach,q_kpa} of archive.air){
  const calc=performanceAt(d,utc)
  near(calc.q,q_kpa,.000051)
  near(calc.mach,mach)
 }
 for(const [w,m] of Object.entries(archive.overspeed_mach_window))near(m,performanceAt(d,64119,+w).mach)
})

test('the velocity timestamp fit transfers across the chosen boundary without shifting positions or calls',()=>{
 assert.equal(receiver.count,read('comparison').final[2])
 near(velocity.aligned_s,velocity.last_s+receiver.seconds[1],.000002)
 near(velocity.gap_s,END-velocity.aligned_s)
 assert.ok(velocity.same_track&&velocity.within_one_knot)
 for(const {fit,later} of [...Object.values(windows),guard])for(const k of ['trace','granular']){
  assert.equal(later[k].used_s,fit[k].best_s)
  assert.ok(later[k].median_used_m<later[k].median_zero_m)
  assert.ok(later[k].improved>later.count/2)
 }
 assert.equal(travel.elapsed_s,END-64143)
 for(const k of ['trace','granular'])near(travel[k].used_s,travel.elapsed_s,.06)
 for(const utc of [true,false]){
  const text=clockCheck({utc},d)
  assert.match(text,/29\.70–29\.73 s/)
  assert.ok(text.includes(utc?'17:49:03':'12:49:03'))
 }
})

test('the sensitivity baseline reproduces the published lift and pitch estimates',()=>{
 const ref=read('lift-history'),att=read('pitch-model')
 assert.equal(lift.length,4)
 assert.deepEqual(lift[0].first_min,ref.summary.minimum)
 assert.equal(lift[0].slope_seconds,ref.observed_seconds_90_to_40)
 near(lift[0].pitch_down_deg,pitchDrop(att).down)
 assert.deepEqual(lift[0].stabilizer_deg,att.equivalents.stabilizer_deg)
 for(const s of lift){
  near(s.pitch_down_deg,19,.5)
  assert.ok(s.slope_seconds>=14&&s.slope_seconds<=16)
 }
})

test('the old cubic site adjustment implied an artificial horizontal acceleration',()=>{
 const a=approach(d.rows),delta=Math.hypot(...a.miss)
 near(contactDelay,p.elapsed_s)
 near(delta,p.gap_m,.0001)
 near(6*delta/contactDelay**2/9.80665,p.cubic_peak_extra_g,.001)
 near(Math.hypot(a.vx+1.5*a.miss[0]/contactDelay,a.vz+1.5*a.miss[1]/contactDelay)*3600/1852,p.cubic_mid_kt,.01)
})
