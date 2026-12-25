// Results of scripts/pitch_recovery.py, shared_release.py and shared_glide.py.
// See docs/pitch-recovery.md and docs/shared-release.md.
const easing={
 steady:['Steady nose-up change','Such as an elevator input'],
 'trim back 0.15':['Trim running back at 0.15°/s','Learjet 35A slow time over Learjet 60 travel'],
 'trim back 0.44':['Trim running back at 0.44°/s','Learjet 35A fast rate, not used at a cruise setting'],
 'follows Mach':['Nose-up effect that grows with speed','Usually works the other way'],
 sudden:['One sudden nose-up change','Such as a part failing or freeing'],
 'Mach trim':['Automatic Mach trim from the start','Works only with the autopilot off'],
 'two sudden':['Two sudden nose-up changes','Extra adjustable values'],
 'trim back 0.11':['Trim running back at 0.11°/s','Learjet 35A slow rate'],
 'fixed force':['Effect fades as air pressure rises','No new input'],
 'rising air':['Rising air','Up to 40 m/s'],
 'nothing changes':['Nothing changes','No new input']
}
export function easingCases(file){
 return file.cases.filter(c=>easing[c.name]).map(c=>({name:c.name,score:c.score,label:easing[c.name][0],note:easing[c.name][1]})).sort((a,b)=>a.score-b.score)
}
// The best cases are closer together than the trial with known answers can separate.
export const easingFits=c=>c.score<200
export function easingFacts(file){
 const at=t=>file.measured.series.find(r=>r[0]===t)[1]
 const from=at(64112),to=at(64123.5),share=1-to/from
 return {from,to,share,percent:10*Math.round(10*share),begin:64113,end:64122}
}
export const easingSeries=file=>['Estimate','5th percentile','95th percentile'].map((name,i)=>({name,points:file.measured.series.map(r=>[r[0],r[i+1]])}))

export const estimateModes=[
 ['doubts','Main estimate'],['sequence','One sequence'],['hrrr','Other winds'],['separate','Separate times'],['glide','Separate, gliding']
]
// The main estimate, with every doubt allowed at once, from public/data/combined-release.json. Seconds, low, middle and high.
export const allDoubts={first:[64128,64146,64158],last:[64161,64168,64172],pieces:{1:[64129,64148,64160],2:[64143,64158,64165],3:[64147,64160,64165],4:[64148,64160,64166],5:[64135,64151,64162],6:[64154,64165,64170],7:[64155,64166,64171],8:[64156,64166,64172]}}
// Whole seconds, as in the method note. Halves round down.
const second=t=>Math.ceil(t-.5)
export function estimateFor(mode,release,glide){
 const c={sequence:release.cases.main,hrrr:release.cases['HRRR wind'],separate:release.cases['separate times'],glide:glide.cases['ahead, separate times'],doubts:allDoubts}[mode]
 return {first:c.first.map(second),last:c.last.map(second),pieces:Object.entries(c.pieces).map(([id,range])=>{
  const [low,mid,high]=range.map(second)
  return {id:Number(id),low,mid,high}
 })}
}
// Share of random glides that come down within 1 km of the outboard site, and the shortest lift among them.
export function glideReach(file){
 return [64095,64109,64119,64129,64148].map(t=>{
  const [share,,lift]=file.elevators.reach[t]['any 5']
  return {t,share,lift}
 })
}
