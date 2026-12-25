import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {contactAttitude} from '../src/impact.js'

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const file=JSON.parse(read('public/data/final-roll.json')),old=JSON.parse(read('public/data/dashcam-descent.json')),zoom=JSON.parse(read('public/data/zoom-bank.json'))
const doc=read('docs/final-roll.md'),near=(a,b,d,m)=>assert.ok(Math.abs(a-b)<=d,`${m}: ${a} against ${b}`)
const SCANS=['20 ms','instant']

// Work out one landmark again from the stored text: view position, back to the player picture.
function positions(name){
 const views={},out=[]
 for(const l of file.fixed.split('\n')){
  const p=l.trim().split(/\s+/)
  if(p.length===8&&/^[345]$/.test(p[1])&&/^[abcdrl]/.test(p[0]))views[p[0]]=p.slice(1).map(Number)
  else if(p.length===6&&views[p[0]]&&p[1]===name){
   const [k,cx,cy,z,mirror,ox,oy]=views[p[0]];out.push([k+49,(p[2]-ox)/(mirror?-z:z)+cx,(p[3]-oy)/z+cy])
  }
 }
 return out
}
test('the fixed readings are unchanged and hold no imagery',()=>{
 assert.equal(createHash('sha256').update(file.fixed).digest('hex'),file.sha256)
 assert.ok(doc.includes(file.sha256.slice(0,16)))
 assert.ok(JSON.stringify(file).length<80000&&!/data:image|base64/.test(JSON.stringify(file)))
})
test('repeat readings of one point agree, although each view was moved by an unknown amount',()=>{
 for(const [n,name,reads] of [[52,'nose',4],[53,'fin',4],[54,'tipB',6]]){
  const q=positions(name).filter(p=>p[0]===n);assert.equal(q.length,reads)
  for(const i of [1,2]){const v=q.map(p=>p[i]);assert.ok(Math.max(...v)-Math.min(...v)<8,name)}
 }
})
test('the poles tie the two copies together, and the old and new readings agree',()=>{
 file.link.miss.forEach(v=>assert.ok(v<1));near(file.link.size,1,.03,'size')
 assert.deepEqual(file.compare.map(c=>[c.frame,c.mark]),old.readings.map(r=>r.slice(0,2)))
 file.compare.forEach((c,i)=>{assert.deepEqual(c.old,old.readings[i].slice(2));assert.ok(c.sigmas<2)})
 for(const s of Object.values(file.shake))assert.ok(s.before<1)
})
test('the old readings give back the published fits, so the method is the same',()=>{
 for(const k of ['down','bank','nose']){
  near(file.fits.old.instant[k],old.result.tests.instant[k],.2,k);near(file.fits.old['20 ms'][k],old.result.tests['readout 20 ms'][k],.2,k)
 }
 for(const s of SCANS)for(const [c,q] of Object.entries(file.joint.old[s])){near(q.bank,zoom.joint[s][c].bank,.2,c);assert.deepEqual(q.range,zoom.joint[s][c].range)}
})
test('the replay attitude stays within what every set of readings allows, and near the best',()=>{
 for(const k of ['old','new','both'])for(const s of SCANS){
  const q=file.joint[k][s]['all four'];assert.ok(q.range[0]<contactAttitude.bank&&q.range[1]>contactAttitude.bank)
  near(q.bank,contactAttitude.bank,8,k);assert.ok(q.poses.between-q.misfit<1,k)
 }
})
test('no roll is detected, and the made-up readings show how large a rate could hide',()=>{
 for(const k of ['old','new','both'])for(const s of SCANS){
  const q=file.roll[k][s]['all four'];near(q.bank.fall,q.fixed.misfit-q.bank.misfit,.02,k)
  assert.ok(q.bank.fall<file.made_up['all four'].limit);assert.ok(q.bank.rate_range[0]<0&&q.bank.rate_range[1]>0)
 }
 for(const m of Object.values(file.made_up)){
  for(const r of [-200,-120,120,200])assert.ok(m.rates[r].found>.9,`${r}`)
  for(const r of [-60,60])assert.ok(m.rates[r].found<.9,`${r}`)
 }
})
test('the two leans come from the wing mark and the first dashcam, not from the second camera',()=>{
 const {'wing mark and nose on path':a,'the same with zoomed clip':b,'first dashcam alone':c,'first dashcam and zoomed clip':d}=file.lean
 for(const s of SCANS){near(a[s].bank,b[s].bank,3,s);near(c[s].bank,d[s].bank,3,s);assert.ok(a[s].bank-c[s].bank>20)}
 for(const k of Object.keys(file.when))assert.ok(file.when[k]<-.2&&file.when[k]>-.55,k)
})
test('the page quotes the stored results',()=>{
 for(const s of SCANS)for(const k of ['old','new','both']){
  const q=file.joint[k][s]['all four'];assert.ok(doc.includes(`${Math.round(q.bank)}° (${q.range[0]}–${q.range[1]})`),`${k} ${s}`)
 }
})
