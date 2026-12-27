import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {investigation as i} from '../src/investigation.js'
import {groups} from '../src/sources.js'

test('the public evidence date and the date of the preliminary report are separate',()=>{
 const [, ,notes,refs]=groups.find(([k])=>k==='official')
 assert.ok(Date.parse(i.checked)>Date.parse(i.published))
 assert.ok(notes.includes(i.checked)&&notes.includes(i.published))
 assert.equal(new URL(i.docket).searchParams.get('NTSBNumber'),i.id)
 for(const href of [i.page,i.docket,i.latest,i.preliminary,i.review])assert.ok(refs.some(r=>r[1]===href),href)
 assert.doesNotMatch(JSON.stringify(refs),/returned HTTP 403/)
 const file=readFileSync('docs/evidence-review.md','utf8')
 for(const href of [i.page,i.docket,i.latest,i.preliminary])assert.ok(file.includes(href))
})
