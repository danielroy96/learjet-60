// Numeric fits are run offline. Keep both velocity regimes separate and
// keep each selection paired by release time, weight and post-split drag.
export const assemblyCases=[
 ['fit','Fitted glide','The bearing, angle to the airflow and duration were adjusted to match both recovery sites. The model imposes the glide.'],
 ['free','Free rotation','Closest of 512 trials with the same construction. Rotation and the resulting forces were calculated. The time of division was selected after comparing the landings.'],
 ['transfer','Earlier glide settings','The earlier study’s glide settings were applied at the new release time with the same masses and final drag as the other four cases.'],
 ['early','Early · separate','The two groups flew separately from the early release, with drag and gravity acting throughout.'],
 ['late','Later · separate','The two groups flew separately during the dive. Release time was selected from 324 trials at 0.25 s intervals.']
]
export const assemblyTimes=[['onset','Onset fit'],['high','High point']]
export const assemblyWeights=[['loaded','Retained'],['bare','Absent']]
export const assemblyMiddles=[['0','Broadside'],['1','Tumbling']]
export const assemblyTips=[['0','0.015'],['1','0.04'],['2','0.10'],['3','Tumbling']]
export const assemblyFields={
 assemblyCase:assemblyCases,assemblyTime:assemblyTimes,assemblyWeight:assemblyWeights,
 assemblyMiddle:assemblyMiddles,assemblyTip:assemblyTips
}
export const assemblyVariations=[
 ['light','Lighter construction'],['heavy','Heavier construction'],
 ['rectangular','Rectangular plate'],['higher','Minimum drag 0.03'],['high','Minimum drag 0.06'],
 ['stall','Li et al. plate'],['radar','Radar-adjusted wind'],['forecast','17 UTC forecast'],
 ['moved','Site 5 from text'],['directions','Both sites from text'],['timing','Velocity +0.56 s']
]
const far=v=>v&&Math.max(...v.miss)
export function assemblyPaths(d){
 const rows=d.rows.flatMap((v,id)=>{
  if(v.name!=='main')return []
  const {parent,child,release}=v.config
  return [{id,parent,child,release,ratio:v.best.ratio,duration:v.best.setting[2],
   distance:far(v.best),direct:far(v.direct),transfer:far(v.transfer),mass:v.best.mass,
   variants:d.rows.filter(s=>s.name!=='main'&&s.config.parent===parent&&s.config.child===child&&s.config.release===release)
    .map(s=>[s.name,far(s.fixed),far(s.best)])}]
 })
 const later=d.later.filter(v=>v.profile==='central').map(v=>({parent:v.parent,child:v.child,time:v.best.split[0],distance:far(v.best)}))
 return {rows,later,times:[...new Set(rows.map(r=>r.release))],options:d.options,central:d.draws.selected.central}
}
export function assemblyFree(d){
 return d.runs.filter(v=>v.fine===1).map(({release,mass,rotating:r})=>({
  release,mass,count:r.count,underway:r.underway,best:r.all.best,life:r.life[1],
  cases:r.cases.flat().map(c=>c.best)
 }))
}
export function assemblyLimits(d){
 return d.bounded.map(v=>{
  const timing=d.duration.find(r=>r.index===v.index)
  return {id:v.index,limited:Math.min(...v.branches.map(far)),
   shorter:timing?.short.setting[2]??null,changes:timing?.changes.map(x=>Math.max(...x))??null}
 })
}
export function assemblyTrial(data,s){
 const {rows,later,times,options}=data['assembly-paths']
 const release=times[s.assemblyTime==='high'?1:0]
 const child=+s.assemblyMiddle*4+Number(s.assemblyTip),parent=s.assemblyWeight
 const match=v=>v.parent===parent&&v.child===child
 const main=rows.find(v=>match(v)&&release===v.release)
 const limit=data['assembly-limits'].find(v=>v.id===main.id)
 const runs=data['assembly-free'].filter(r=>r.release===release&&r.mass===parent)
 const sum=k=>runs.reduce((n,r)=>n+r[k],0)
 const variants=main.variants.map(([k,fixed,fit])=>[assemblyVariations.find(x=>x[0]===k)[1],fixed,fit])
 return {main,limit,late:later.find(match),count:sum('count'),underway:sum('underway'),variants,
  free:Math.min(...runs.map(r=>r.cases[child])),cd:options[child]}
}
