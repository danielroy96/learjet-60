import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {contactAttitude} from '../src/impact.js'

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const file=JSON.parse(read('public/data/zoom-bank.json')),{view,image,joint}=file
// REPLAY is the pose the replay had before this test.
const REPLAY=[289.9,66.7,74.8],OTHER=[310,64,55],rad=Math.PI/180

// Where the right wing and the nose point in the picture, worked out again from the attitude.
function seen([az,pitch,bank]){
 const [a,p,b]=[az*rad,pitch*rad,bank*rad],{sin,cos}=Math
 const f=[sin(a)*cos(p),cos(a)*cos(p),-sin(p)],s=[cos(a),-sin(a),0]
 const u=[s[1]*f[2]-s[2]*f[1],s[2]*f[0]-s[0]*f[2],s[0]*f[1]-s[1]*f[0]]
 const wing=s.map((v,i)=>cos(b)*v-sin(b)*u[i]),J=[0,1].map(r=>view[0][r].map((v,i)=>(v+5*(view[6][r][i]-v)/6)/2.92))
 const flat=v=>J.map(r=>r.reduce((t,x,i)=>t+x*v[i],0))
 return [...flat(wing),...flat(f)]
}
const misfit=(q,{reading,whiten})=>whiten.reduce((t,row)=>t+row.reduce((v,w,i)=>v+w*(q[i]-reading[i]),0)**2,0)/2

test('the two attitudes look almost the same from this camera',()=>{
 const a=seen(REPLAY),b=seen(OTHER)
 a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<.03))
 assert.ok(image.replay_or_other.told_apart<.7)
 for(const [k,q] of [['replay',a],['other',b]])assert.ok(Math.abs(misfit(q,image.all)-image.replay_or_other.real[k])<.1,k)
})
test('films of known attitudes are read back without a large bias',()=>{
 for(const k of ['replay','other'])image.known[k].reading.forEach((v,i)=>assert.ok(Math.abs(v-seen(k==='replay'?REPLAY:OTHER)[i])<.04))
 image.all.bias.forEach(v=>assert.ok(Math.abs(v)<.01))
 assert.ok(image.all.unlike<image.all.unlike_films[1])            // the real pictures resemble the films
})
test('the clip rules out little on its own, and no roll is measured',()=>{
 const {range,misfit:m}=image.bank_on_path
 assert.ok(range[0]<45&&range[1]>100&&m[20]>m[50]+2)
 image.roll.change.forEach((v,i)=>assert.ok(Math.abs(v)<2*image.roll.still_films[i]))
})
test('the joint fit allows both attitudes, prefers the smaller bank, and hardly depends on the clip',()=>{
 for(const c of Object.values(joint)){
  const all=c['all four'],off=c['without zoomed clip'],rise=(q,k)=>q.poses[k]-q.misfit
  assert.ok(rise(all,'replay')<4&&rise(all,'other')<.5&&rise(all,'between')<.3)
  assert.ok(rise(all,'replay')>rise(all,'other')+1.5&&rise(c['without nose on path'],'replay')>3.5)
  assert.ok(all.at_replay.misfit-all.misfit<2&&all.range[0]<55&&all.range[1]>74.8)
  assert.ok(Math.abs((all.at_replay.misfit-all.misfit)-(off.at_replay.misfit-off.misfit))<1)
  assert.ok(c['without nose on path'].at_replay.misfit-c['without nose on path'].misfit>2)
  assert.ok(c['without first dashcam'].at_replay.misfit-c['without first dashcam'].misfit<.5)
 }
})
test('the replay uses the pose that fits best with either reading of the first dashcam',()=>{
 assert.deepEqual([contactAttitude.track,-contactAttitude.slope,contactAttitude.bank],[305,67,60])
 for(const c of Object.values(joint)){
  const {poses,range}=c['all four']
  assert.equal(Math.min(...Object.values(poses)),poses.between)
  assert.ok(contactAttitude.bank>range[0]&&contactAttitude.bank<range[1])
 }
})
test('the file holds no imagery and the page quotes the stored results',()=>{
 assert.ok(JSON.stringify(file).length<20000&&!/data:image|base64/.test(JSON.stringify(file)))
 const doc=read('docs/zoom-bank.md')
 for(const [k,name] of [['20 ms','20 ms scan'],['instant','whole frame at once']]){
  const r=joint[k]['all four'];assert.ok(doc.includes(`| ${name} | ${Math.round(r.bank)}° (${r.range[0]}–${r.range[1]}) |`),name)
 }
 assert.ok(doc.includes(`${image.bank_on_path.range[0]}–${image.bank_on_path.range[1]}°`))
 assert.ok(doc.includes(`${Math.round(image.replay_or_other.told_apart*100)}% of the time`))
 for(const k of ['replay','other'])assert.ok(doc.includes(`${Math.round(image.outline.known[k].as_low*100)}%`),k)
})
