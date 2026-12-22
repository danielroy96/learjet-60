import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive,sample,END,NIC} from '../src/data.js'
import {positionDetails} from '../src/controls/replay/positionDetails.js'
import {accuracyFields,changes,qualityValues} from '../src/quality.js'
const json=key=>JSON.parse(readFileSync('public/data/'+key+'.json'))
const rows=derive(json('a9ab17').trace),result=json('comparison')
test('the most recent extended record has its own clock and never uses future information',()=>{
 assert.equal(rows.filter(p=>p.t===p.qualityTime).length,209)
 assert.ok(rows.every(p=>p.qualityTime<=p.t))
 assert.equal(sample(rows,NIC-.001).quality.nic,9)
 assert.equal(sample(rows,NIC).quality.nic,0)
 const p=sample(rows,END)
 assert.equal(p.qualityTime,64171.64)
 assert.equal(qualityValues(p).length,accuracyFields.length)
 assert.equal(p.quality.rc,0)
 assert.equal(p.quality.nac_p,10)
 const report=positionDetails({t:END,utc:true},{rows}).quality
 assert.equal(report.when,'17:49:31.64 UTC')
 assert.equal(report.age,'1.11 s')
 assert.deepEqual(changes(rows).map(r=>r.t),[64129.82,64151.47,64155.53,64159.77,64161.66,64165.64,64167.45])
})
test('rate sources, altitude plateau and position coverage remain distinct',()=>{
 assert.equal(rows.filter(p=>p.flags&4).length,142)
 assert.ok(rows.every(p=>!(p.flags&4)||p.rate===p.grate))
 assert.equal(result.pressure.n,462)
 assert.deepEqual(result.excursions.map(r=>[r.rate.n,r.rate.lo,r.rate.hi]),[[241,-320,448],[120,-640,768],[105,-1088,1280]])
 assert.equal(result.plateau.count,4)
 assert.equal(result.last.altitude,result.plateau.last)
 assert.ok(result.last.altitude<result.last.latitude&&result.last.latitude<result.last.ground_speed)
 assert.deepEqual(result.coverage[0].matches,result.full)
 assert.deepEqual(result.coverage.at(-1).matches,result.final)
 assert.equal(result.coverage[0].interpolated.n,14267)
 assert.ok(result.coverage.every(({interpolated:q})=>q.median<q.p95&&q.p95<=q.maximum))
})
