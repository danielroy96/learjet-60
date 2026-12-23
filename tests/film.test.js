import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {details} from '../src/questions.js'
import {film,chapters,chapterAt,chapterStudies,filmTime,lastFixCue,radioAt,resumeAt,skipRadio,stamp,toVTT,warningAt} from '../src/film.js'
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
 const cue=vtt.split('\n\n').find(c=>c.includes("We'll stop the replay here"))
 assert.ok(cue.startsWith('154\n00:'+stamp(lastFixCue)+'.335 -->'))
 assert.equal(lastFixCue,9*60+53.335)
 assert.equal(chapterStudies[chapterAt(lastFixCue)][0],'heights')
 assert.ok(!/\d\d:\d\d:\d\d,\d{3}/.test(vtt))
})

test('automatic skip applies from the warning through the end of the public recording only',()=>{
 assert.equal(stamp(radioAt),'03:50')
 assert.ok(radioAt+116.245<resumeAt)
 for(const [t,next] of [[0,0],[209.999,209.999],[warningAt,348],[radioAt,348],[347.999,348],[348,348],[800,800]]){
  assert.equal(filmTime(t,false),t)
  assert.equal(filmTime(t,true),next)
 }
})
test('all chapters lead to the current analysis and the stream matches the version in the film notes',()=>{
 const notes=read('video/README.md'),url=new URL(film.src)
 assert.equal(url.origin,'https://media.danroy.uk')
 assert.equal(url.searchParams.get('v'),notes.match(/[0-9a-f]{64}/)[0].slice(0,12))
 assert.ok(notes.includes(film.src))
 assert.equal(chapters.length,chapterStudies.length)
 for(const [id,title] of chapterStudies){
  assert.ok(id==='elevator'||details.has(id),id)
  assert.ok(title.trim().length)
 }
})
test('playback seeks only to skip the radio, even while the clock advances',()=>{
 const player=start=>{
  let t=start;const seeks=[]
  return {seeks,get currentTime(){return t+=.004},set currentTime(v){seeks.push(v);t=v}}
 }
 for(const [start,skip,seeks] of [
  [0,false,[]],[0,true,[]],[warningAt+5,false,[]],[warningAt+5,true,[resumeAt]],
  [resumeAt-.01,true,[]],[resumeAt+5,true,[]]
 ]){
  const el=player(start)
  for(let i=0;i<50;i++)skipRadio(el,skip)
  assert.deepEqual(el.seeks,seeks,`from ${start}, skip ${skip}`)
 }
})
