// A block has one fitted time and a separate drag parameter for each member.
// The eight independent fits keep their existing scenario and share links.
export const groupRun=(weather,n)=>n===8?weather:(weather==='forecast'?'forecast':'base')+'Group'+n
export const groupChoices=['main','forecast'].flatMap(weather=>Array.from({length:7},(_,i)=>[
 groupRun(weather,i+1),(i+1)+(i?' release times':' release time')+' · '+(weather==='forecast'?'17 UTC forecast':'base winds'),weather,i+1
]))

export function overlap(windows){
 return windows.reduce((a,b)=>a.flatMap(([start,end])=>b
  .map(([lo,hi])=>[Math.max(start,lo),Math.min(end,hi)])
  .filter(([lo,hi])=>lo<=hi)))
}

const cache=new WeakMap()
export function groupedPaths(data,run){
 const file=data['group-releases']
 if(!file)return null
 if(!cache.has(data))cache.set(data,new Map())
 const known=cache.get(data)
 if(known.has(run))return known.get(run)
 const choice=groupChoices.find(([key])=>key===run)
 if(!choice)return null
 const [,,weather,n]=choice
 const tracks=weather==='forecast'?data['forecast-check'].trials:data.drift.scenarios.main
 const chosen=file.models[weather][n-1]
 const paths=chosen.blocks.flatMap(({ids,t})=>{
  const ranges=Object.fromEntries(['near','windows','wide'].map(key=>[key,overlap(ids.map(id=>tracks[id-1][key]))]))
  return ids.map(id=>({
   id,release:t,...file.paths[weather][t][id],...ranges,shared:ids,weather,limit:n
  }))
 }).sort((a,b)=>a.id-b.id)
 known.set(run,paths)
 return paths
}
export function minimumTimes(curve,i){
 const n=curve.findIndex(b=>b.fits[i])
 return n<0?null:n+1
}

