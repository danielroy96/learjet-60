import {END,FREEZE,PEAK,START,clamp,motion,rad,sample} from './data.js'
import {airAt,groundVector,performanceAt} from './performance.js'
import {calibratedFrom,operatingLimit} from './operating.js'

// What the instruments of a Learjet 60 would normally show at each moment of
// a flight. Three kinds of value meet here and stay apart:
//  flightData   follows the archived track and the weather model.
//  flightAlerts are the displays' own reactions to those values, such as an
//               overspeed readout or a ground proximity warning.
//  deckState    is a normal condition from the airplane flight manual FM-123,
//               chosen by phase. No record of this aircraft's switches, lights,
//               engines or systems exists, so none of it is evidence.
// Nothing shows how those systems changed in the descent. From the last
// pressure peak they hold their earlier state, and no failure is shown.
export const phases={
 parked:'Before taxi',takeoff:'Takeoff',climb:'Climb',cruise:'Cruise',descent:'Descent',
 weather:'Cruise in cloud',held:'Held since the climb'
}
// Seconds after the first archived fix, which is on the takeoff roll: gear up,
// the end of its travel, flaps up and the after-takeoff checklist.
const gearUp=16,gearTravel=7,flapsUp=34,flapTravel=9,cleaned=70
const cloudAhead=63600,reachedCruise=57648.48,leftCruise=63360,rainReported=64080
export function deckPhase(t){
 if(t==null)return 'parked'
 if(t>PEAK)return 'held'
 if(t>=cloudAhead)return 'weather'
 if(t>=leftCruise)return 'descent'
 if(t>=reachedCruise)return 'cruise'
 return t<START+cleaned?'takeoff':'climb'
}

// Standard atmosphere, continued above the tropopause.
export function standard(ft){
 const h=ft*.3048,low=Math.min(h,11000),temp=288.15-.0065*low
 return {temp,pressure:101325*(temp/288.15)**5.25588*Math.exp(-Math.max(0,h-11000)/6341.62)}
}
// Magnetic variation along the route, east positive. Interpolated between
// Austin and Palm Beach.
export const variation=lon=>2.6-9.8*clamp((lon+97.67)/17.55,0,1)
const degrees=x=>(x%360+360)%360

export const destination={id:'MYGF',lat:26.5587,lon:-78.6955}
export function leg(p,to=destination){
 const a=p.lat*rad,b=to.lat*rad,d=(to.lon-p.lon)*rad
 const arc=Math.acos(clamp(Math.sin(a)*Math.sin(b)+Math.cos(a)*Math.cos(b)*Math.cos(d),-1,1))
 const bearing=degrees(Math.atan2(Math.sin(d)*Math.cos(b),Math.cos(a)*Math.sin(b)-Math.sin(a)*Math.cos(b)*Math.cos(d))/rad)
 return {distance:arc/rad*60,bearing}
}

// The archive's heights are above the ellipsoid. Near the site mean sea level
// lies 93 ft below it, and the ground is 17 ft above sea level.
const sea=93,ground=17
// Air data in the form the displays use. Outside the weather model's window
// groundspeed stands in for true airspeed. It ignores wind there, so it stops
// at a typical cruise Mach number.
export function flightData(d,p){
 const rows=d?.rows
 if(!rows||!p)return null
 let ft=p.baro
 if(p.t>=FREEZE||ft==null){
  const last=sample(rows,Math.min(p.t,FREEZE-.01))
  const height=p.projected?p.height/.3048+ground-sea:p.geo
  ft=height!=null&&last.baro!=null?height*last.baro/last.geo:p.baro??0
 }
 const at=Math.min(p.t,END),move=p.projected?{vr:p.vr,vz:p.vr*.3048/60}:motion(rows,p.t),std=standard(ft)
 const air=d.air&&p.gs!=null&&airAt(d.air,at)?performanceAt(d,at):null
 const temp=air?air.temp:std.temp,sound=Math.sqrt(1.4*287.05*temp)*3600/1852
 const mach=air?Math.min(.99,air.mach):Math.min(.77,Math.hypot(p.gs,(move.vz??0)*3600/1852)/sound)
 const tas=mach*sound
 const limit=operatingLimit(clamp(ft,0,51000))
 const turn=variation(p.lon)
 let heading=p.track,wind=null
 if(air){
  const [e,n]=groundVector(rows,at)
  heading=degrees(Math.atan2(e-air.east,n-air.north)/rad)
  wind={from:degrees(Math.atan2(-air.east,-air.north)/rad-turn),speed:Math.hypot(air.east,air.north)*3600/1852}
 }
 return {ft,mach,tas,wind,sat:temp-273.15,isa:temp-std.temp,ias:calibratedFrom(mach,std.pressure),
  most:limit?limit.kias??calibratedFrom(limit.mach,std.pressure):null,
  vs:move.vr??p.grate??0,gs:p.gs,track:degrees(p.track-turn),heading:degrees(heading-turn),
  // Height above the flat ground near the site, within the instrument's range.
  radio:p.projected?p.height/.3048:p.geo!=null&&p.lon>-80.5&&p.geo+sea-ground<2500?Math.max(0,p.geo+sea-ground):null,
  leg:leg(p),lat:p.lat,lon:p.lon,t:p.t}
}

// Reactions of the displays to the flight path. The ground proximity system
// works below 2,450 ft above ground (PM-123, section 5). Its pull-up boundary
// is the standard excessive sink rate curve.
export function flightAlerts(f,pose){
 if(!f)return {}
 return {
  overspeed:f.most!=null&&f.ias>f.most+3,
  pullUp:f.radio!=null&&f.radio<2450&&-f.vs>1482+2.3*f.radio,
  attitude:!!pose&&(Math.abs(pose.bank??0)>65||pose.slope<-20||pose.slope>30)
 }
}

// Cabin altitude held by a 9.2 psi schedule, never below sea level.
const psi=6894.76
export function cabin(ft){
 const outside=standard(ft).pressure,inside=Math.min(101325,outside+9.2*psi)
 const ceiling=(1-(inside/101325)**(1/5.25588))*288.15/.0065/.3048
 const altitude=Math.min(ceiling,Math.max(0,ft))
 return {altitude,difference:(standard(altitude).pressure-outside)/psi}
}

// Typical figures for each engine. The cruise flow agrees with 1,090 lb/h for
// both engines at FL430 in a published flight report.
const engine={
 idle:{n1:27.4,itt:438,n2:56.2,oil:76,psi:46},takeoff:{n1:96.2,itt:742,n2:97.1,oil:92,psi:66},
 climb:{n1:95.4,itt:724,n2:96.3,oil:98,psi:67},cruise:{n1:92.8,itt:672,n2:94.4,oil:94,psi:66},descent:{n1:74.6,itt:548,n2:87.3,oil:88,psi:63}
}
function flow(rating,ft){
 if(rating==='idle')return 230
 return 1750*(standard(ft).pressure/101325)**.6*{takeoff:1,climb:.97,cruise:.88,descent:.5}[rating]
}
// Used for the fuel total, which needs no transitions.
const ratingOf={takeoff:'takeoff',climb:'climb',cruise:'cruise',descent:'descent',weather:'cruise'}
// Fuel from full tanks, less the typical flow along the archived profile.
let burnt,burntFor
function used(rows,t){
 if(burntFor!==rows){
  burnt=[[rows[0].t,0]];burntFor=rows
  for(let i=1;i<rows.length;i++){
   const a=rows[i-1],b=rows[i],rate=2*flow(ratingOf[deckPhase(Math.min(a.t,PEAK))]??'cruise',a.baro??0)
   burnt.push([b.t,burnt[i-1][1]+rate*(b.t-a.t)/3600])
  }
 }
 const i=burnt.findLastIndex(([at])=>at<=t)
 return burnt[Math.max(0,i)][1]
}
export const fullFuel=7700
function tanks(total){
 // The fuselage tank keeps the wings topped up until it runs out.
 const wing=Math.min(1330,total/2),round=v=>Math.round(v/10)*10
 return {total:round(total),left:round(wing),right:round(wing),fuselage:round(total-2*wing)}
}

// Switches that differ from "down". 1 is up, 0 is the centre position.
const always={leftAvionics:1,rightAvionics:1,leftSlave:1,rightSlave:1,oxygen:0,battery1:1,battery2:1,emergency1:1,emergency2:1,
 inverterL:1,inverterR:1,generatorL:1,generatorR:1,computerL:1,computerR:1,computerTest:0,cabinAir:1,manualAltitude:0,
 bleedL:1,bleedR:1,crewAuto:1,cabinAuto:1,antiSkid:1,beacon:1,navLights:1,pitchTrim:1}
const light=(names,color)=>Object.fromEntries(names.map(name=>[name,color]))
// Engine ratings in order, each reached over several seconds.
const ratings=[[START,'takeoff'],[START+cleaned,'climb'],[reachedCruise+40,'cruise'],[leftCruise,'descent'],[63730,'cruise'],[rainReported,'climb']]
const levers={idle:0,descent:.42,cruise:.68,climb:.74,takeoff:1}
const ease=x=>{const u=clamp(x,0,1);return u*u*(3-2*u)}
function engines(t,ft){
 const values=name=>({...engine[name],flow:flow(name,ft),lever:levers[name]})
 if(t==null)return values('idle')
 const i=Math.max(0,ratings.findLastIndex(([at])=>at<=t)),now=values(ratings[i][1])
 if(!i)return now
 const before=values(ratings[i-1][1]),k=ease((t-ratings[i][0])/14)
 for(const key in now)now[key]=before[key]+(now[key]-before[key])*k
 return now
}
// Small steady movement in the last digit, repeatable at any replay time.
const wander=(t,k)=>t==null?0:.6*Math.sin(t*.37+k*2.1)+.4*Math.sin(t*.83+k*5.3)
export function deckState(t,rows){
 const phase=deckPhase(t),at=t==null?null:Math.min(t,PEAK),live=phase==='held'?'weather':phase
 const ground=phase==='parked',takeoff=phase==='takeoff',ft=ground?0:sample(rows,at).baro??0
 const climbing=live==='climb'||live==='weather'&&at>=rainReported
 const ice=live==='weather',rain=ice&&at>=rainReported,low=!ground&&ft<10000
 const run=takeoff?at-START:null,travel=run!=null&&run>=gearUp&&run<gearUp+gearTravel
 const gear=ground||takeoff&&run<gearUp?1:travel?1-(run-gearUp)/gearTravel:0
 const flaps=ground||takeoff?8*(1-clamp(((run??0)-flapsUp)/flapTravel,0,1)):0
 const e=engines(at,ft),w=k=>wander(t,k)
 const total=fullFuel-(ground?0:used(rows,at))
 const pressure=ground?{altitude:0,difference:0}:cabin(ft)
 const switches={...always,
  cabinAir:ground?-1:1,pitotL:ground?-1:1,pitotR:ground?-1:1,
  ignitionL:takeoff||rain?1:-1,ignitionR:takeoff||rain?1:-1,
  nacelleL:ice?1:-1,nacelleR:ice?1:-1,wingHeat:ice?1:-1,windshieldHeat:ice?1:-1,defog:ft>18000?1:-1,
  recognition:!ground&&ft<18000?1:-1,landingL:takeoff?1:-1,landingR:takeoff?1:-1,signs:ground||takeoff||low||ice?1:-1,apr:takeoff?1:-1
 }
 const annunciators={
  ...light(ground?['L PITOT HT','R PITOT HT']:[],'amber'),...light(ground?['PARK BRAKE']:[],'red'),...light(ground?['CABIN AIR']:[],'white'),
  ...light(ground?['TR ARM']:takeoff?['SPLR ARM','APR ARM',...run<9?['STEER ON']:[]]:[],'green'),
  ...light(ice?['NAC HT ON','STAB HT','WSHLD HT']:[],'green')
 }
 // Autopilot modes in steady flight. Their state in the descent is unknown,
 // so the lights and the mode line are left out there.
 const modes=ground||takeoff||phase==='held'?[]:['AP','YD',
  ...live==='climb'?['NAV','FLC']:live==='descent'?['HDG','VS']:live==='weather'?['HDG',climbing?'FLC':'ALT']:['NAV','ALT']]
 return {phase,ground,switches,annunciators,modes,
  selected:at==null?null:at<leftCruise?41000:at<rainReported?35000:37000,
  engine:{n1:[e.n1+.09*w(1),e.n1+.2+.09*w(2)],itt:[e.itt+1.6*w(3),e.itt+9+1.6*w(4)],n2:[e.n2+.07*w(5),e.n2-.3+.07*w(6)],
   flow:[e.flow+6*w(7),e.flow*1.01+6*w(8)].map(v=>Math.round(v/10)*10),oil:[e.oil,e.oil+2],pressure:[e.psi,e.psi-1]},
  fuel:tanks(total),cabin:{...pressure,rate:ground?0:climbing&&live!=='weather'?450:live==='descent'?-300:35*w(9)},
  power:{ac:[115,115],volts:[28.1,28.1],amps:[ice?232:ground?118:168,ice?224:ground?112:161].map((v,i)=>Math.round(v+1.4*w(10+i)))},
  attack:ground?0:takeoff?.12:climbing?.34:.28,trim:{pitch:ground||takeoff?7:6.2,roll:2,yaw:2},
  wingTemp:ice?.56:.44,flaps,gear,moving:travel,gearLever:ground||takeoff&&run<gearUp,flapLever:ground||takeoff&&run<flapsUp?8:0,
  thrust:e.lever,
  // The handoff to Miami Center is reported. Its frequency is a stand-in.
  tuned:at!=null&&at>=62340?1:0}
}
