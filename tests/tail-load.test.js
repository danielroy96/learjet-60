import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inputFor} from '../src/inputs.js'
import {readView,writeView} from '../src/view.js'
import {loadFields,loadCase,laterCurve,forceKeys} from '../src/tailLoad.js'

const read=name=>JSON.parse(readFileSync('./public/data/'+name+'.json'))
const load=read('tail-load'),forces=read('tail-forces'),later=read('tail-continue'),sites=read('tail-sites')
const data=Object.fromEntries(['tail-load','tail-forces','tail-continue','tail-sites'].map(k=>[k,inputFor(k,read(k))]))
const base=readView('#view=analysis&section=loss')
const close=(a,b,eps=1e-7)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b)

test('loss of downward tail force increases lift and gives a nose-down moment in the linked fits',()=>{
 assert.equal(load.fits.length,44)
 assert.equal(forces.length,6)
 for(const r of load.fits.concat(forces.flatMap(v=>Object.values(v.cases)))){
  const c=load[r.case==='deeper'?'deeper':'nominal']
  const [dl,dm]=c.transfer.map(([a,b])=>r.cl0*a+r.tail*b)
  close(r.change_m,dm)
  close(r.change_l,dl)
  close(dl,-r.params[49])
  close(dm,-r.start*r.params[12]*Math.PI/180)
  close(r.final,r.start+c.dCma)
  close(r.start*r.params[47],c.dCma)
  close(r.damping_change,r.case==='no_rate'?0:c.dCmq)
  close(r.adaptive,r.parts.reduce((a,b)=>a+b),.00016)
  if(r.case!=='light')assert.ok(dl>0&&dm<0)
 }
})

test('force refits use the same initial stability and loss assumptions under both schedules',()=>{
 for(const v of forces){
  assert.deepEqual(Object.keys(v.cases),forceKeys.map(([k])=>k))
  const result=loadCase(data,{loadMode:v.mode,loadChoice:v.start.toFixed(2)})
  close(v.cases.TWD.adaptive,result.scores.at(-1).score)
  for(const [k,r] of Object.entries(v.cases)){
   close(r.params[4],v.start)
   close(r.final,result.row.final)
   if(!k.includes('T'))close(r.params[36],0)
   if(!k.includes('W'))for(const i of [24,28])close(r.params[i],0)
   if(!k.includes('D'))assert.deepEqual(r.params.slice(40,43),[.4,.8,8])
  }
 }
 const main=loadCase(data,base)
 close(main.row.adaptive,5.22042)
 close(main.scores.at(-1).score,5.21148)
 assert.ok(main.row.final>0&&main.scores[0].score>48)
})

test('the twelve subsequent observations use the archive geometric fields, with no refitting',()=>{
 const rows=read('a9ab17').trace.filter(r=>r[0]>later.cut&&r[0]<=later.cut+10)
 assert.equal(rows.length,12)
 for(const [i,row] of rows.entries()){
  close(row[0],later.time[i])
  for(const [j,v] of [row[10]*.3048,row[4]*1852/3600,row[11]*.3048/60].entries())close(v,later.observed[i][j],.000001)
 }
 assert.equal(later.fits.length,28)
 for(const row of later.fits){
  assert.equal(row.predicted.length,12)
  for(const j of [0,1,2]){
   const delta=row.predicted.map((v,i)=>v[j]-later.observed[i][j])
   close(delta.at(-1),row.last[j],.000012)
   close(Math.sqrt(delta.reduce((a,d)=>a+d*d,0)/12),row.rms[j],.000012)
  }
  assert.ok(row.last[2]<0)
  assert.ok(row.tolerance[0]<.00004&&row.steps[1][0]<1.01)
 }
 const p=laterCurve(data['tail-continue'],base)
 close(p.fit-p.at,-67.29493,.000012)
 close(p.trim-p.at,-43.42911,.000012)
})

test('all 360 comparisons use normalized window means from the same four sets of draws',()=>{
 assert.deepEqual(sites.windows.slice(0,2),[[64088,64092],[64092,64172.75]])
 const scores=[]
 for(const m of Object.values(sites.models))for(const g of Object.values(m))for(const c of Object.values(g)){
  assert.equal(c.blocks.length,4)
  for(const [j,[m,n]] of sites.mixes.entries())for(const t of [0,1]){
   const mean=k=>c.blocks.reduce((s,b)=>{
    const v=b[t]
    return s+(1-m)*((1-n)*v[0][0][k]+n*v[0][1][k])+m*((1-n)*v[1][0][k]+n*v[1][1][k])
   },0)/4
   for(const [i,[a,b]] of sites.pairs.entries()){
    const ln=Math.log(mean(b)/mean(a))
    close(ln,c.values[j][t][i])
    scores.push(ln)
   }
  }
 }
 assert.equal(scores.length,360)
 close(Math.min(...scores),4.68,.005)
 close(data['tail-sites'].broad[0][0][0],6.63,.005)
})

test('the comparison controls survive sharing and use the selected time and bank alternatives',()=>{
 for(const [field,items] of Object.entries(loadFields)){
  assert.equal(readView('#view=analysis&section=loss&'+field+'=invalid')[field],base[field])
  for(const [id] of items){
   const s=readView(writeView({...base,[field]:id}))
   assert.equal(s[field],id)
   assert.equal(s.section,'loss')
   const p=laterCurve(data['tail-continue'],s)
   assert.equal(p.series[0].points.length,12)
   for(const v of p.series)for(const [t,y] of v.points)assert.ok(t>=p.range[0]&&t<=p.range[1]&&y>=p.y.min&&y<=p.y.max)
  }
 }
})

test('wind comparisons start no imposed disturbance before the initial state',()=>{
 const runs=read('tail-wind')
 assert.equal(runs.length,6)
 const condensed=inputFor('tail-wind',runs)
 const limits={calm:0,half:2.5,usual:5,double:10,lower:5,after:5}
 for(const batch of runs){
  const scores=condensed[batch.mode],j=[-.24,-.22,'trim'].indexOf(batch.key)
  for(const [i,[k,cap]] of Object.entries(limits).entries()){
   const row=batch.cases[k],p=row.params
   close(scores[i][j],row.adaptive)
   for(const m of [24,28])assert.ok(Math.abs(p[m])<=cap)
   for(const m of [25,29,37])assert.ok(p[11]+p[m]>=64080.9-1e-7&&(k!=='after'||p[m]>=0))
   if(k==='lower')assert.ok(p[6]<=.11&&p[36]<=0.)
  }
  assert.ok(scores[0][j]>scores[1][j]&&scores[1][j]>scores[2][j])
 }
})
