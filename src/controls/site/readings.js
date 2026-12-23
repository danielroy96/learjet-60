// These snapshots contain only the values needed on a layout change.
// Per-frame camera, map and clock updates stay in the replay engine.
import {clock,END,fmt,local,parts,sample} from '../../data.js'
import {casesFor,options,shortNames} from '../../drift.js'
import {roadStart,roadTicks,viewpoint} from '../../observer.js'
import {recoveryArea} from '../../recoveryArea.js'
import {endMs,measures,metres,surfaces} from '../../separation.js'

const zone=s=>s.utc?'UTC':'EST'
const releaseTime=(s,t)=>clock(t,s.utc,true)+' '+zone(s)
const scenario=s=>options.find(([key])=>s.run===key)[1]
const group=(s,{id,release})=>({id,release,name:shortNames[id-1],time:clock(release,s.utc,true)})

export function siteReadings(s,d){
 const i=s.part-1,point=d['recovery-check'].groups[i]
 // The overview links to the base scenario. The close-up below always
 // compares the recovery with the selected trial.
 return {
  close:s.close,selected:parts[i],bearing:point.bearingDeg,delta:point.deltaM,
  release:releaseTime(s,d.drift.scenarios.main[i].release)
 }
}

export function areaReadings(s,d){
 const {p,h,a,show,close}=recoveryArea(s,d)
 const bearing=d['recovery-check'].groups[p.id-1].bearingDeg
 return {
  selected:p,scenario:scenario(s),show,nearby:close,
  survey:[
   ['Approx. position',p.lat.toFixed(3)+'° N, '+(-p.lon).toFixed(3)+'° W'],
   ['From impact',fmt(p.mi,2)+' mi · '+fmt(bearing)+'° true'],
   ['Elevation at dot',fmt(h.height,1)+' m NAVD88'],
   ['Ground within 35 m',fmt(h.low,1)+'–'+fmt(h.high,1)+' m']
  ],
  comparison:[
   ['Model release',releaseTime(s,a.release)],
   ['Landing miss',fmt(a.miss)+' m']
  ]
 }
}

export function roadReadings(s,d){
 const points=[sample(d.rows,roadStart),...d.rows.filter(p=>p.t>roadStart)]
  .map(p=>local(p.lat,p.lon).map(k=>Math.round(k*1000)).join(',')).join(' ')
 const separations=casesFor(s,d).filter(a=>a.release>=roadStart&&a.release<=END)
  .sort((a,b)=>a.release-b.release||a.id-b.id).map(a=>group(s,a))
 return {
  points,separations,lens:viewpoint(s,s.t),south:s.south,dash:!!s.dash,bank:s.roll,
  zone:zone(s),scenario:scenario(s)
 }
}

export function roadClock(s,d){
 return {
  zone:zone(s),south:s.south,dash:!!s.dash,speed:s.speed,time:Math.round(100*(s.t-roadStart)),
  ticks:d.rows.filter(p=>p.t>=roadStart).map(p=>(p.t-roadStart)*10000/roadTicks)
 }
}

const surfaceNotes={
 1:'Illustrative boundaries on the left elevator.',
 5:'Two pieces found together, shown as one.',
 2:'Right fin skin. The upper face is an illustration.',
 7:'Lower skin of the right fin. The outline is illustrative.'
}
export function cutReadings(s,d){
 const cases=casesFor(s,d),p=cases[s.cut-1]
 const other=surfaces.filter(id=>id!==s.cut&&cases[id-1].release===p.release)
 let note=surfaceNotes[s.cut]
 if(other.length)note+=' The same model releases '+(other.length===1?'group ':'groups ')+other.join(', ')+' at this instant too.'
 if(p.edge)note+=' This fit reached a boundary of the drag search.'
 return {
  selected:parts[s.cut-1],run:s.run,zone:zone(s),note,highlight:s.cutHighlight,bank:s.fragmentRoll,
  surfaces:surfaces.map(id=>group(s,cases[id-1])),
  reference:[
   ['Model release',releaseTime(s,p.release)],
   ['Initial β',fmt(p.beta,2)+' kg/m²'],
   ['Travel in 0.1 s',metres(measures(d,s,endMs))]
  ]
 }
}
