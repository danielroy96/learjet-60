import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive,motion} from '../src/data.js'
import {energyState,energyChange,energySeries,gravity} from '../src/energy.js'
import {energyEnds,energyWidths} from '../src/studyMetrics.js'
import {readView,writeView} from '../src/view.js'

const read=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const data={rows:derive(read('a9ab17').trace),air:read('air')}
const near=(a,b,tol=.006)=>assert.ok(Math.abs(a-b)<tol,a+' differs from '+b)

test('a ballistic descent conserves specific energy and wind acts on all three components',()=>{
 const start={t:0,gs:3600/1852*125,track:90,geo:12000}
 const t=12,end={...start,geo:start.geo-.5*gravity*t*t/.3048,t}
 const rate=-gravity*t
 const a=energyState(start,0),b=energyState(end,rate)
 const change=energyChange(a,b)
 near(a.speed,125)
 near(change.change,0,1e-9)
 near(change.horizontal,0,1e-9)
 near(change.vertical,.5*gravity*t*t)
 near(change.dh,-change.vertical)
 const drift=energyState(end,rate,{east:25,north:-20,up:-10})
 near(drift.speed,Math.hypot(100,20,rate+10),1e-10)
 near(drift.total,drift.height+drift.speed**2/(2*gravity),1e-10)
 assert.equal(energyState({...end,geo:null},rate),null)
 assert.equal(energyState(end,null),null)
 assert.equal(energyChange(null,a),null)
})

test('three intervals keep vertical motion and identify effects of clipping and endpoint choice',()=>{
 const {states,intervals:[a,b,c]}=energySeries(data,5,'earth')
 assert.equal(states.length,96)
 assert.deepEqual([a.a.t,a.b.t,b.b.t,c.b.t],energyEnds)
 near(a.dh,-891.54)
 near(a.horizontal,413.49)
 near(a.vertical,525.42)
 near(a.change,47.38)
 near(a.perMass,.46)
 near(a.reported.change,-12.21)
 near(a.sensitivity.low,-9.10)
 near(a.sensitivity.high,111.11)
 near(b.dh,-3139.44)
 near(b.change,-2352.32)
 near(b.reported.change,-2413.65)
 near(b.dk/-b.dh,.251,.001)
 near(c.change,-2689.8)
 assert.equal(c.reported,null)
 assert.equal(states.find(s=>!s.measured).t,64144.08)
 assert.ok(states.find(s=>s.t===64143.46).measured)
 assert.throws(()=>energySeries(data,0,'earth'),RangeError)
 assert.throws(()=>energySeries(data,3,'cockpit'),RangeError)
 assert.throws(()=>energySeries({...data,rows:data.rows.filter(s=>s.t!==64143)},5,'earth'),RangeError)
 assert.throws(()=>energySeries({...data,air:data.air.slice(-2)},8,'air'),RangeError)
})

test('interval sensitivity is distinct from changing wind reference and derivative width',()=>{
 for(const [i,w] of energyWidths.entries()){
  const base=energySeries(data,w,'earth'),air=energySeries(data,w,'air')
  near(base.intervals[0].change,[33.27,47.38,24.09][i])
  near(air.intervals[0].change,[66.80,80.90,57.62][i])
  near(air.intervals[1].change,[-2325.06,-2146.64,-2046.37][i])
  for(const [j,leg] of base.intervals.entries()){
   const calc=t=>{
    const k=data.rows.findIndex(r=>r.t===t)
    return data.rows.slice(k-1,k+2).map(r=>r.geo*.3048+motion(data.rows,r.t,w).combined**2/(2*gravity))
   }
   const starts=calc(leg.a.t),ends=calc(leg.b.t)
   assert.equal(leg.sensitivity.count,9)
   near(leg.sensitivity.low,Math.min(...ends)-Math.max(...starts),1e-8)
   near(leg.sensitivity.high,Math.max(...ends)-Math.min(...starts),1e-8)
   assert.equal(leg.dh,air.intervals[j].dh)
   assert.ok(leg.sensitivity.low<0)
   if(j)assert.ok(leg.sensitivity.high<-2200)
   else assert.ok(leg.sensitivity.high>0)
  }
 }
})

test('velocity-only check uses the matched receiver offset and stops before saturated reports',()=>{
 const r=read('energy-check')
 assert.deepEqual(r.utc,energyEnds.slice(0,3))
 assert.equal(r.nominal,read('comparison').final[3])
 const [a,b]=r.trials.find(t=>t.shift===r.nominal).intervals
 assert.deepEqual([a.interior,b.interior],[44,54])
 near(a.change,41.61)
 near(b.change,-2433.1)
 assert.equal(r.trials[0].intervals[1],null)
 for(const trial of r.trials)for(const row of trial.intervals)if(row)near(row.height+row.kinetic,row.change,.011)
})

test('shared chart settings never seek outside the selected leg or between recorded fixes',()=>{
 const view=readView('#view=analysis&section=energy&energyLeg=2&energyFrame=air&energySpan=8&energyTime=64157.54&utc=1',data)
 assert.equal(view.section,'energy')
 assert.equal(view.energyTime,64157.54)
 assert.deepEqual(readView(writeView(view,data),data),view)
 for(const t of [64142.48,64157.55,64158.10,64158.62,NaN])assert.equal(readView('#energyLeg=2&energyTime='+t,data).energyTime,null)
 const invalid=readView('#energyLeg=3&energySpan=6&energyFrame=wind',data)
 assert.deepEqual([invalid.energyLeg,invalid.energySpan,invalid.energyFrame],[0,5,'earth'])
})
