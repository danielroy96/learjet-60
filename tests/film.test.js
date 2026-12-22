import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {film,chapters,chapterAt,resumeAt,stamp,toVTT,warningAt} from '../src/film.js'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')

test('film chapters match the published description',()=>{
 const listed=[...read('video/YouTube-description.txt').matchAll(/^(\d\d:\d\d) (.+)$/gm)]
  .map(([,time,name])=>[time,name.replace('Resume here • ','')])
 assert.deepEqual(chapters.map(([t,name])=>[stamp(t),name]),listed)
 assert.equal(stamp(warningAt),'03:30');assert.equal(stamp(resumeAt),'05:48')
})
test('the current chapter changes at its start time',()=>{
 assert.equal(chapterAt(0),0);assert.equal(chapterAt(66.9),0);assert.equal(chapterAt(67),1)
 assert.equal(chapterAt(film.length),chapters.length-1)
})
test('site captions are the film captions in WebVTT form',()=>{
 const vtt=read('public/film/captions.vtt')
 assert.equal(vtt,toVTT(read('video/N722BD-The-Last-Climb.en.srt')))
 assert.ok(!/\d\d:\d\d:\d\d,\d{3}/.test(vtt))
})
