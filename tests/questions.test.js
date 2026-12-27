import test from 'node:test'
import assert from 'node:assert/strict'
import {chapters,questions,searchQuestions,sectionFor,studies} from '../src/questions.js'
import {readView,writeView} from '../src/view.js'

const keys=list=>list.flatMap(([,rows])=>rows.map(([key])=>key))
test('every chapter and study has one searchable question',()=>{
 const ids=keys(questions)
 const parents=chapters.map(([id])=>id)
 assert.deepEqual(ids.toSorted(),[...parents,...studies.keys()].toSorted())
 for(const parent of studies.values())assert.ok(parents.includes(parent))
 for(const id of ids){
  const s=readView('#view=analysis&section='+id)
  assert.equal(s.section,id)
  assert.equal(readView(writeView(s)).section,id)
 }
 assert.equal(readView('#view=analysis&section=toString').section,'')
})
test('links to retired sections open their replacements',()=>{
 for(const [old,next] of [['trace','heights'],['clock','final'],['forcechecks','forces']]){
  assert.equal(sectionFor(old),next)
  assert.equal(readView('#view=analysis&section='+old).section,next)
 }
})
test('questions match instrumentation, common spellings and compact evidence searches',()=>{
 const find=q=>keys(searchQuestions(q))
 assert.deepEqual(find(''),keys(questions))
 assert.ok(find('ads-b').includes('quality'))
 assert.ok(find('8,750').includes('heights'))
 assert.deepEqual(find('GLIDE elevator'),['sites','glide','duration','plate','turning','windfit','assembly','split'])
 assert.deepEqual(find('overspeed'),['speed','loads'])
 assert.deepEqual(find('dashcam wing'),['video'])
 assert.deepEqual(find('shutter elevator'),['silhouette'])
 assert.deepEqual(find('together fragments'),['groups'])
 assert.deepEqual(find('nonexistent1234'),[])
})
