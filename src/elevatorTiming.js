// Group 1 is the middle section. Group 5 represents two pieces at one location.
// These are model comparisons on the archive clock, not observed event times.
export const timingSets=[['broad','Broad assumptions'],['weighted','Estimated masses']]
export const timingEvents=[[64092,'Lift decline'],[64095,'High point'],[64109,'Mayday'],[64119,'Overspeed'],[64143,'Bank call']]
export const trialStart=64063,trialEnd=64169
const relative=a=>{
 const best=Math.max(...a)
 return a.map(v=>Number((v-best).toFixed(4)))
}
const sectionKeys=['middle','outboard']
export function trialComparison(data,kind){
 const file=data['elevator-order'],trial=file[kind],joint=data['combined-release']
 const {times}=joint.pins
 const scores=kind==='broad'?joint.pins.all:joint.weights.pins['weights, fewer glides']
 const paired=relative(scores.score)
 return file.marks.map((t,i)=>({
  t,paired:paired[times.indexOf(t)],middle:trial.middle.relative[i],outboard:trial.outboard.relative[i]
 }))
}
export function timeProfiles(data,kind){
 const file=data['elevator-validation'],{marks}=file
 return sectionKeys.map((key,i)=>{
  const score=relative(file[kind][key].log_ratio)
  return {key,name:i?'Outboard · 5':'Middle · 1',dash:!!i,color:i?'var(--amber)':'var(--cyan)',
   peak:marks[score.indexOf(0)],points:marks.map((t,j)=>[t,score[j]])}
 })
}
export const trialAt=(series,t)=>series.map(s=>s.points.find(([x])=>x===t)?.[1])
// Preserve the distinction between a median of the minimum and the two marginal medians.
export function firstGroup(data,kind='broad'){
 const c=data['elevator-order'][kind]
 return {time:c.earlier.time,change:c.free_minus_paired}
}

export function earliestComparison(data,kind){
 const file=data['first-elevator']
 const [base,adjusted]=[file.baseline[kind].trials,file.adjusted[kind].trials]
 const scores=base.concat(adjusted).map(row=>row.log_later)
 const effect=base.flatMap((a,k)=>a.log_later.map((v,i)=>Math.abs(v-adjusted[k].log_later[i])))
 return {
  lead:file.adjusted.meta.lead_s,largest:Math.max(...effect),
  landmarks:file.landmarks.map((t,i)=>{
   const all=scores.map(row=>row[i])
   return {t,value:base[0].log_later[i],aligned:adjusted[0].log_later[i],low:Math.min(...all),high:Math.max(...all)}
  })
 }
}
