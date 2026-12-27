import {sectionFields} from './sectionResponse.js'

export const cutPages=[['plan','Extent of loss'],['motion','Pitch response'],['roll','Roll response'],['track','Ground track']]
export const cutProfiles=[['central','Central'],['light','Lower'],['heavy','Higher']]
export const cutTypes=[['Span','By span'],['Area','By area']]
export const cutMasses=[['8000','8,000 kg'],['8750','8,750 kg'],['9500','9,500 kg']]
export const cutWeights=[['loaded','Retained'],['bare','Absent']]
export const cutFeeds=[['archive','adsb.lol'],['granular','Flightradar24']]
export const cutDelays=[['0','Aligned'],['1','Advance velocity']]
export const turnFeeds=[['granular','Flightradar24'],['exchange','ADS-B Exchange'],['df17','DF17'],['df18','DF18']]
export const cellPaths=[['line','Straight'],['quad','Quadratic'],['integral','From velocities']]
export const partialFields={...sectionFields,turnFeed:turnFeeds,cellPath:cellPaths,cutPage:cutPages,cutProfile:cutProfiles,cutMatch:cutTypes,cutWeight:cutWeights,cutMass:cutMasses,cutFeed:cutFeeds,cutDelay:cutDelays}

export function cutGeometry(d,s){
 const k=s.cutProfile+s.cutMatch
 const plan=d['partial-plan'][k],whole=d['partial-plan'].complete.grids[1]
 const {mac,span,cuts}=d['cut-reference']
 const {body}=cuts[k][s.cutWeight]
 const mass=+s.cutMass
 const frac=body.mass/(mass-body.mass)
 const [forward,right,down]=[body.aft,body.left,body.high].map(x=>1000*x*frac)
 const grid=plan.grids[1]
 return {plan,grid,whole,body,forward,right,down,loading:body.mass/plan.face,macPercent:forward/(10*mac),
  span:span*(1-plan.station)/2,areaShare:grid.area/whole.area,momentShare:grid.dCma/whole.dCma,
  range:[Math.min(...plan.grids.map(g=>g.dCma)),Math.max(...plan.grids.map(g=>g.dCma))]}
}

export function directionChecks(file,s){
 const values=file.feeds[s.cutFeed]
 const row=values[+s.cutDelay]
 return {row,range:file.ranges[s.cutFeed],count:file.starts.length*file.ends.length,
  dots:[0,...row.cross,0],integrated:[0,...row.byVelocity,0]}
}

export function cellCheck(file,path){
 const {exchange,archive}=file.feeds
 return [exchange.cases.early,exchange.cases.later,archive.cases.later].map(c=>{
  const allowance={line:c.line,quad:c.quad.error,integral:c.integral[0]}[path]
  return {cells:c.count,allowance,span:c.span,ok:allowance<=0}
 })
}
