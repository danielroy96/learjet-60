import test from 'node:test'
import assert from 'node:assert/strict'
import {burstOf,hearthAt,hearths,seen} from '../src/groundFire.js'
import {deposit} from '../src/craterProfile.js'
import {aftermathEnd} from '../src/aftermath.js'

const list=hearths(),moments=Array.from({length:401},(_,i)=>i/10)

test('the small fires are the same on every visit and differ from each other',()=>{
 assert.deepEqual(hearths(),list)
 assert.ok(list.length>seen.length+30)
 assert.equal(new Set(list.map(o=>o.seed)).size,list.length)
 const heights=list.map(o=>o.h).sort((a,b)=>a-b)
 assert.ok(heights.at(-1)>4*heights[0])
 assert.ok(list.every(o=>Object.values(o).every(v=>typeof v==='boolean'||Number.isFinite(v))))
})

test('each group of fires starts from loose material thrown out of the crater',()=>{
 for(const o of list.filter(o=>o.main))assert.ok(deposit(o.x,o.z)>=.08)
})

test('the small fires wait for the fireball to fade, shrink and go out',()=>{
 const total=t=>list.reduce((sum,o)=>sum+hearthAt(o,t)[2],0)
 for(const t of moments)for(const o of list)assert.ok(hearthAt(o,t).every(v=>Number.isFinite(v)&&v>=0))
 assert.equal(total(3.4),0);assert.equal(total(aftermathEnd),0)
 assert.ok(total(6)>total(12)&&total(12)>total(24)&&total(24)>0)
 assert.ok(burstOf(20)<burstOf(8))
 // The few fires placed from the video are still alight when the smoke clears.
 for(const o of list.slice(0,seen.length))assert.ok(hearthAt(o,aftermathEnd-5)[2]>.1)
})

test('fires stay small once the view is close to the crater',()=>{
 for(const o of list)for(const t of [12,20,30])assert.ok(hearthAt(o,t)[2]<2.2,String(hearthAt(o,t)[2]))
})
