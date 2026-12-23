import {fromRoad} from './observer.js'
import {groupChoices,groupedPaths} from './grouping.js'
import {IMPACT} from './impact.js'
import {END,clamp} from './data.js'

export const options=[
 ['main','Variable drag · local winds'],
 ['earlyPair','Elevator pair · at GNSS high'],
 ['latePair','Elevator pair · during dive'],
 ['change','Elevator pair · changing drag'],
 ['glide165','Early release · up to 165 s of lift'],
 ['turnGlide','Turning glide · 1.75° tilt'],
 ['turnZero','Turning glide · no tilt'],
 ['turnPlus','Turning glide · 2° tilt'],
 ['turnLater','Later release · outer glide for 60 s'],
 ['plate120','Square plate · 120 s glide'],
 ['plateDrag','Same glide · extra drag'],
 ['plateAligned','Rectangle · aligned with airflow'],
 ['glide15','Early release · glide after 15 s'],
 ['glide0','Early release · immediate glide'],
 ['glide60','Early release · glide after 60 s'],
 ...groupChoices.map(([key,name])=>[key,name]),
 ['fixed5','Fixed β · 5 kg/m²'],
 ['fixed20','Fixed β · 20 kg/m²'],
 ['fixed100','Fixed β · 100 kg/m²'],
 ['forecast','17 UTC forecast'],
 ['h17','Freeze weather at 17 UTC'],
 ['h18','Freeze weather at 18 UTC'],
 ['east','Wind +5 m/s east'],['west','Wind +5 m/s west'],
 ['north','Wind +5 m/s north'],['south','Wind +5 m/s south'],
 ['up','Updraft +2 m/s'],['down','Downdraft 2 m/s'],
 ...['N','NE','E','SE','S','SW','W','NW'].map((d,i)=>['lift'+i,'Side force toward '+d+' · ≤15% of drag'])
]
export function withGlides(elevator,glides,changingDrag,duration,plates,turning){
 const pair={...elevator.pair,...plates,...turning?.replays}
 for(const trial of glides.tests)pair['glide'+trial.delay]=trial.pair.map(p=>({...p,delay:trial.delay}))
 if(changingDrag)pair.change=changingDrag.switch.trial
 if(duration)pair.glide165=duration.rows.find(r=>r.launch==='crest'&&r.wait===15&&r.cap===300&&r.wind==='analysis').example
 return {...elevator,pair}
}
export const showParts=s=>fromRoad(s)||s.page==='fragments'||s.page==='flight'&&s.cam!=='cockpit'&&s.shedding
export const simStart=END-90
export const casesFor=(s,d)=>{
 if(s.run==='forecast'&&d['forecast-check'])return d['forecast-check'].trials
 if(s.run?.includes('Group')){
  const paths=groupedPaths(d,s.run)
  if(paths)return paths
 }
 const pair=d.elevator?.pair?.[s.run]
 return pair?d.drift.scenarios.main.map(a=>pair.find(p=>p.id===a.id)||a):d.drift.scenarios[s.run]||d.drift.scenarios.main
}
export const simEnd=(s,d)=>Math.max(...casesFor(s,d).map(p=>p.touch))
export const simRange=(s,d)=>s.longFall?simEnd(s,d):IMPACT
export const seconds=v=>v>=60?Math.floor(Math.round(v)/60)+' min '+(Math.round(v)%60)+' s':v.toFixed(1)+' s'
export const shortNames=['Elevator · mid','Right fin skin','Aileron skin','Delta fin skin','Elevator · outer','Skin fragment','Lower right fin','Unidentified']
export function positionAt(trial,t){
 if(t<trial.release)return null
 const a=trial.path,dt=t-trial.release
 if(t>=trial.touch)return a.at(-1)
 let lo=0,hi=a.length-1
 while(hi>lo+1){
  let mid=(hi+lo)>>1
  if(a[mid][0]>dt)hi=mid
  else lo=mid
 }
 let p=a[lo],q=a[hi]
 const f=clamp((dt-p[0])/(q[0]-p[0]),0,1)
 return p.map((v,i)=>v+(q[i]-v)*f)
}
export function liftBounds(a){
 if(!a.ratio)return []
 const on=a.release+a.delay
 return [on,a.duration==null?a.touch:Math.min(a.touch,+(on+a.duration).toFixed(3))]
}
export function liftPhase(a,t){
 if(!a.ratio||t<a.release||t>=a.touch)return ''
 const [on,off]=liftBounds(a)
 return t<on?'Before glide':t<off?'Gliding':'Lift ended'
}
export function steps(s,data){
 return [...new Set([simStart,...casesFor(s,data).flatMap(a=>a.switchDelay!=null?[a.release,a.release+a.switchDelay,a.touch]:[a.release,...liftBounds(a),a.touch]),END,IMPACT])].sort((a,b)=>a-b)
}
export function trialSpread(data,index,key='windows'){
 const trials=Object.entries(data.drift.scenarios).filter(([k])=>!k.startsWith('fixed')).map(([,t])=>t[index])
 const windows=trials.flatMap(t=>t[key])
 const first=Math.min(...windows.map(w=>w[0]))
 const last=Math.max(...windows.map(w=>w[1]))
 return {first,last,count:trials.filter(t=>t[key].length).length,total:trials.length}
}
