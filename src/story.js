import {END,FREEZE,clock,fmt,sample} from './data.js'
import {highPoint,earlyEnd,interval,studyMetrics} from './studyMetrics.js'
import {loadProfile,airComparison} from './operating.js'
import {opticalList} from './optical.js'
import {approach} from './impact.js'
import {identChanges} from './liftHistory.js'
import {pitchDrop} from './pitchModel.js'
import {easingFacts,estimateFor} from './newStudies.js'

export const request=64080,mayday=64109,overspeed=64119,bankCall=64143,lastCall=64162
// Read from the MRMS volume stamped 17:48:37 UTC. See docs/mrms.md.
export const strongestEcho={dbz:49.5,feet:'11,500 to 14,800'}
// Counts from public/data/elevator-records.json, which the report links to.
export const faaRecords={entries:794,reviewed:105}

// Measured and modelled figures on the analysis page. Text and charts read these,
// so a change in the data cannot leave an old number behind in a sentence.
export function storyFacts(d){
 const rows=d.rows,m=studyMetrics(d)
 const high=sample(rows,highPoint),last=sample(rows,END)
 const fall=interval(rows,highPoint,END)
 const load=d['load-check'].bins[1]
 const profile=loadProfile(d)
 const pair=k=>d.elevator.pair[k].map(p=>p.miss)
 const caps=set=>max=>set.caps.find(c=>c.maxBeta===max).shared
 const drag=caps(d['elevator-limits']),fine=caps(d['elevator-limits'].fine)
 const wind=d['wind-check'].tests,at=list=>list.find(p=>p.maxBeta===300)
 const {scan}=d['turning-glide'],glides=scan.filter(p=>Math.max(...p.cases.find(c=>c.cap===60).miss)<=500)
 const duration=d['glide-duration'],long=duration.rows.find(r=>r.launch==='crest'&&r.wait===15&&r.cap===300&&r.wind==='analysis')
 const climb=d['climb-check'].before['2'][0].map(p=>p.fpm)
 const pitch=d['pitch-model'],need=pitch.equivalents
 const flash=opticalList(d.optical).filter(f=>f.satellite===19).toSorted((a,b)=>a.distance-b.distance)[0]
 const echo=d['radar-times'].productFields.find(p=>p.t===64117&&p.levelKm===11).dbz
 return {
  nose:{...pitchDrop(pitch),trim:need.stabilizer_deg[0]},
  easing:easingFacts(d['pitch-recovery']),
  estimate:estimateFor('doubts',d),
  ident:identChanges(rows,64000).filter(c=>c.on).map(c=>c.by),
  high,last,fall,early:m.early,final:m.final,load,profile,climb,echo,
  shortfall:d['climb-performance'].florida.shortfallFt,
  flash:{km:flash.distance/1000,before:highPoint-flash.start},
  swings:d.comparison.excursions,altitudeRange:d.comparison.pressure.hi-d.comparison.pressure.lo,
  mach:{high:profile[0].mach,call:airComparison(d,overspeed).mach,limit:.81,crossed:profile.find(p=>p.mach>=p.reference).t},
  pressure:{early:m.q1,later:m.q2,ratio:m.ratio},
  release:m.later,misses:{high:pair('earlyPair'),later:pair('latePair')},
  slope:approach(rows).slope,siteHeight:last.geo*.3048-Number(d['site-height'].result.t_z),
  tests:{
   suite:d.elevator.fixed[0].suite,
   wind:{shift:at(wind.adjusted).t-at(wind.base).t,high:at(wind.adjusted).crest},
   drag:{shift:drag(30)[0].t-drag(300)[0].t,miss:Math.max(...fine(30).map(p=>p.miss))},
   short:{count:glides.length,total:scan.length,first:glides[0].t,last:glides.at(-1).t},
   long:duration.durations[long.firstIndex],
   split:d['elevator-split'].cases.staged.children.map(p=>p.miss)
  }
 }
}
const km=m=>fmt(m/1000,1)
export const both=(list,unit)=>unit==='km'?km(list[0])+' and '+km(list[1])+' km':fmt(list[0])+' and '+fmt(list[1])+' m'

// One line per sensitivity study. `later` marks a result that still favours
// separation during the descent. Each row opens the study behind it.
export function separationTests(f){
 const {suite,wind,drag,short,long,split}=f.tests
 const whole=n=>fmt(Math.abs(n),Number.isInteger(n)?0:2)
 return [
  {study:'releases',test:'Vary the wind and add small side forces',result:'Across 17 cases, pieces released at the high point still land at least '+both(suite,'km')+' away.',later:true},
  {study:'wind',test:'Use winds measured by the airport radar',result:'The best time moves by '+whole(wind.shift)+' s. Pieces released at the high point miss by more, '+both(wind.high,'km')+'.',later:true},
  {study:'weights',test:'Give the pieces more drag',result:'The best time moves '+whole(drag.shift)+' s later, with a looser match of about '+fmt(drag.miss/1000,1)+' km.',later:true},
  {study:'turning',test:'Let the pieces glide for up to 60 s',result:short.count+' of '+short.total+' release times match both sites. All '+short.count+' are during the descent.',later:true},
  {study:'duration',test:'Let the pieces glide for longer',result:'Released at the high point, the pieces can match both sites if they glide for up to '+long+' s.',later:false},
  {study:'split',test:'One larger piece comes off early, then breaks up',result:'Released at the high point, the two parts land '+both(split)+' from the sites.',later:false}
 ]
}

export const causes=f=>[
 {title:'Turbulence or loss of lift',icon:'Wind',
  support:'The crew reported moderate turbulence. A brief gust could have triggered the descent.',
  missing:'A gust alone with normal stability and a sustained high-drag stall fit poorly in the tested models. Local vertical wind was unmeasured.'},
 {title:'Ice',icon:'CloudRain',
  support:'The crew reported light clear ice. The flight manual says ice on the stabiliser can change trim and elevator forces.',
  missing:'At the reported −46 to −47 °C, ordinary icing from liquid droplets is unlikely. Nothing shows ice on the tail.'},
 {title:'Damage or a fault in pitch control',icon:'Settings2',
  support:'In the model, sustained trim movement or a change in elevator force could explain the motion. Damage could affect control before a section separated.',
  missing:'No public data establish the control positions. Early loss fit part of the descent with unusually weak pitch stability and changes in other forces. The two recovery sites favored later release. None of the '+faaRecords.reviewed+' FAA service reports we reviewed describes a Learjet 60 losing an elevator in flight.'}
]
export const evidence=[
 ['Fracture surfaces and hinges of the elevator','Did any damage exist before the descent?'],
 ['Elevator linkages, pitch servo and stabiliser actuator','Was pitch control impaired before the pieces came off?'],
 ['Cockpit voice recorder, if the audio is usable','Are there crew observations, a shudder or sustained trim clicks? Short trim inputs can be silent.'],
 ['Weight and shape of the recovered pieces','Could they have glided? The answer would narrow down when they separated.'],
 ['FAA radar and ground station records','Which clock is right, and when did the aircraft hit the ground?']
]

// Marks on the altitude chart. Radio calls use the NTSB's times.
export const flightMarks=(f,utc)=>[
 {t:request,label:'Climb requested',short:'',place:'above'},
 {t:highPoint,label:'High point · '+fmt(f.high.geo)+' ft',place:'above'},
 {t:mayday,label:'Mayday call',place:'right'},
 {t:overspeed,label:'Overspeed call',place:'right'},
 {t:bankCall,label:'60° bank call',place:'right'},
 {t:f.release,label:'Elevator parts separate (modelled)',short:'Elevator (modelled)',place:'left',model:true},
 {t:lastCall,label:'Last radio call',place:'left'},
 {t:END,label:'Last position · '+fmt(f.last.geo)+' ft',place:'low'}
].map(m=>({...m,time:clock(m.t,utc)}))

const between=(rows,a,b,get)=>rows.filter(p=>p.t>=a&&p.t<=b&&get(p)!=null).map(p=>[p.t,get(p)])
export function storySeries(d,f){
 const rows=d.rows,geo=p=>p.geo,baro=p=>p.baro
 return {
  flight:between(rows,request,END,geo),
  height:between(rows,highPoint,END,geo),
  track:between(rows,highPoint,END,p=>p.track),
  mach:f.profile.map(p=>[p.t,p.mach]),
  limit:f.profile.map(p=>[p.t,p.reference]),
  finalGeo:between(rows,lastCall-8,END,geo),
  finalBaro:between(rows,lastCall-8,END,baro)
 }
}
export {highPoint,earlyEnd,FREEZE,END}
