import {clamp} from './data.js'
import {positionAt} from './drift.js'
import {mapFrame} from './comparePaths.js'
import {extentFor} from './recoveryReplay.js'
import {readInput} from './inputs.js'

export const windEvents={
 climb:'Climbing fix',high:'Geometric high',mayday:'Emergency call',overspeed:'Overspeed call',
 bank:'Bank report',later:'Fitted release',last:'Last call'
}
export const windNames=['Hourly analysis','Radar adjustment','Earlier forecast']
export const windColors=['#81e9ee','#ffbc6c','#dfacf9']
export const byWind=(candidate,site,wind)=>Math.hypot(...candidate.points[wind].map((v,i)=>v-site[i]))
export const worst=c=>Math.max(...c.pair.map(v=>v.error))
export const earlierMarkers=groups=>[1,5].map(id=>{
 const g=groups.find(p=>p.id===id)
 return [g.oldEastM,g.oldNorthM]
})
export function missAt(c,targets){
 return Math.max(...c.pair.flatMap((p,g)=>p.points.map((_,w)=>byWind(p,targets[g],w))))
}
export const windPath=name=>'data/wind-paths/'+name+'.json'

export function windExamples(d){
 const dataset=d['wind-envelope']
 const at=(name,j)=>dataset.records.find(r=>r.name===name).cases[0][j]
 const mayday=at('mayday',2)
 return {high:worst(at('high',0)),bank:worst(at('bank',0)),mayday:worst(mayday),
  shifted:missAt(mayday,earlierMarkers(d['recovery-check'].groups)),
  glide:mayday.pair.map(p=>Math.max(...p.lift))}
}

export function checkWindPaths(record,paths){
 if(paths?.length!==record.quality.paths)throw Error('Incomplete set of flight paths')
 // Reject a stale response if the selected study and precomputed trajectories
 // disagree about either contact time or position. readInput retries mismatches.
 for(const trial of record.cases.flat())for(const group of trial.pair){
  for(const [i,ref] of group.paths.entries()){
   const path=paths[ref]
   if(path?.[0]?.[0]!==0)throw Error('Missing release')
   const [end,x,y,z]=path.at(-1)
   if(z!==0||Math.abs(end-group.fall[i])>.1||Math.hypot(x-group.points[i][0],y-group.points[i][1])>1.1)
    throw Error('Path and calculation differ')
  }
 }
 return paths
}
export const fetchWindPaths=record=>readInput(windPath(record.name),async r=>checkWindPaths(record,await r.json()))

export function windTrails(trial,paths){
 return trial.pair.flatMap((group,g)=>group.paths.map((i,w)=>{
  const path=paths[i]
  return {key:g+'-'+w,g,w,path,color:windColors[w],release:0,touch:path.at(-1)[0]}
 }))
}
export function trailAt(trial,at){
 const pos=positionAt(trial,clamp(at,0,trial.touch))
 return {pos,trail:[...trial.path.filter(row=>row[0]<pos[0]),pos],down:at>=trial.touch}
}
export function windFrame(bounds,targets,trails,region,alternate=targets){
 // For each recovery view use an equal north/east scale and include every
 // modeled contact of that group, even when all three lie outside 500 m.
 const site=region==='1'?0:region==='5'?1:-1
 const group=site<0?trails:trails.filter(p=>p.g===site)
 let ext
 if(site<0)ext=extentFor([{targets:[...targets,...alternate],children:group,parent:[]}])
 else{
  const [x,y]=targets[site].map((v,i)=>(v+alternate[site][i])/2)
  const radius=Math.max(500+Math.hypot(targets[site][0]-x,targets[site][1]-y),...group.map(p=>Math.hypot(p.path.at(-1)[1]-x,p.path.at(-1)[2]-y)))
  const width=250*Math.ceil(radius*3.3/250)
  ext={width,left:x-width/2,top:y+width*265/700}
 }
 const scale=[100,200,500,1000,2000,5000,10000].findLast(v=>v<=ext.width*.24)
 return {...mapFrame(1,false,bounds,ext),scale,site,group}
}
