import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive,clock,END,START} from '../src/data.js'
import {readView,writeView,nearestFix,parseClock,initialView} from '../src/view.js'
const rows=derive(JSON.parse(readFileSync('public/data/a9ab17.json')).trace)
test('exact times, local and UTC, map back to the same recorded positions',()=>{
 for(const p of rows){
  for(const utc of [true,false]){
   const parsed=parseClock(clock(p.t,utc,true),utc)
   assert.ok(Math.abs(parsed-p.t)<1e-6)
   assert.equal(nearestFix(rows,parsed),p)
  }
 }
 assert.equal(parseClock('12:49:32.75',false),END)
 assert.equal(parseClock('174932,75',true),END)
 assert.equal(parseClock('15:37:11.33',true),START)
 assert.equal(parseClock('12:49',false),64140)
 for(const stamp of ['12:60:10','23:59:60','14','12:12:12.123','<bad>'])assert.equal(parseClock(stamp,true),null)
})
test('links preserve the camera, overlays, clock, chart, layer and snap settings',()=>{
 assert.equal(readView('').daylight,true)
 for(const cfg of [
  {cam:'follow',roll:true,shedding:true,clouds:true,t:64149.5,run:'latePair',piece:5},
  {cam:'follow',t:END,points:true,inset:false,daylight:false,speed:.25,pressure:true,filter:'atc'},
  {page:'weather',cam:'orbit',layer:'infrared',flashes:false,utc:true,snap:true,curtain:false},
  {page:'site',cam:'top',close:true,siteTrack:false,part:4},
  {page:'aircraft',cam:'side',component:'fin'},
  {page:'fragments',cam:'top',run:'earlyPair',piece:5,t:64210.012,longFall:true,speed:30,showAll:false},
  {page:'fragments',cam:'follow',run:'fixed100',piece:2,t:64147.026},
  {page:'analysis',section:'weights'},
  {page:'analysis',section:'wind',utc:true},
  {page:'analysis'}]){
  const state={...initialView(),...cfg}
  assert.deepEqual(readView(writeView(state)),state)
 }
 assert.equal(readView('#t=56232&range=3').range,0)
 assert.equal(readView('#t=Infinity&view=constructor&cam=test').page,'flight')
 assert.equal(readView('#part=99').part,8)
})
