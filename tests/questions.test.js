import test from 'node:test'
import assert from 'node:assert/strict'
import {details,questions,searchQuestions} from '../src/questions.js'
import {readView,sections,writeView} from '../src/view.js'

const keys=list=>list.flatMap(([,rows])=>rows.map(([key])=>key))
test('every analysis section and deep link has one searchable question',()=>{
 const ids=keys(questions)
 const parents=sections.map(([id])=>id)
 assert.deepEqual(ids.toSorted(),[...parents,...details.keys()].toSorted())
 for(const [,parent] of details.values())assert.ok(parents.includes(parent))
 for(const id of ids){
  const s=readView('#view=analysis&section='+id)
  assert.equal(s.section,id)
  assert.equal(readView(writeView(s)).section,id)
 }
 assert.equal(readView('#view=analysis&section=toString').section,'')
})
test('questions match instrumentation, common spellings and compact evidence searches',()=>{
 const find=q=>keys(searchQuestions(q))
 assert.deepEqual(find(''),keys(questions))
 assert.ok(find('ads-b').includes('quality'))
 assert.ok(find('8,750').includes('trace'))
 assert.deepEqual(find('GLIDE elevator'),['glide','duration','plate','turning','windfit','split'])
 assert.deepEqual(find('overspeed'),['loads'])
 assert.deepEqual(find('dashcam wing'),['video'])
 assert.deepEqual(find('shutter elevator'),['silhouette'])
 assert.deepEqual(find('together fragments'),['groups'])
 assert.deepEqual(find('nonexistent1234'),[])
})
