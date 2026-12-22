import test from 'node:test'
import assert from 'node:assert/strict'
import {options} from '../src/drift.js'
import {modelGroup} from '../src/controls/shared/modelGroups.js'

test('every fragment case belongs to a named group, and each group is contiguous',()=>{
 const groups=options.map(([id])=>modelGroup(id))
 assert.deepEqual(options.filter(([id])=>modelGroup(id)==='Other cases'),[])
 const runs=groups.filter((name,i)=>name!==groups[i-1])
 assert.equal(runs.length,new Set(runs).size,runs.join(' | '))
})
