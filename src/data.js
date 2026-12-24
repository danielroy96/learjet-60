export const ORIGIN=[26.632833,-80.113077], END=64172.75, START=56231.33, PEAK=64096.99, FREEZE=64163.06, NIC=64165.64, MAXRATE=64145.39
export const windows=[['Full flight',START],['Florida',62100],['5 min',END-300],['90 sec',END-90]]
export const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi))
export const rad=Math.PI/180, fmt=(x,d=0)=>x==null?'—':typeof x==='number'?(formats[d]??=new Intl.NumberFormat('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})).format(x):x.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})
const formats=[]
export const zones=['EST','UTC']
export function clock(t,utc=false,fraction=false){
 const ms=Math.round(t*1000)-(utc?0:18000000)
 return new Date(ms).toISOString().slice(11,fraction?22:19)
}
// USGS EPQS site 17 ft MSL. Near Palm Beach the WGS84 ellipsoid is
// approximately 93 ft above MSL. Apply this correction throughout the local
// weather volume (west edge 81.02° W), then taper west of that volume.
export function sceneHeight(p){
 if(p.projected)return p.height/1000
 const delta=clamp((p.lon+81.85)/.8,0,1)*(93-17)
 return ((p.geo??p.baro)+delta)*.0003048
}
export const scaleLabel=km=>km<.001?fmt(km*100000)+' cm':km<1?fmt(km*1000)+' m':fmt(km)+' km'
export const local=(lat,lon)=>[(lon-ORIGIN[1])*99.584,(ORIGIN[0]-lat)*110.798]
export function derive(trace){
 let nic=null,squawk=null,quality=null,qualityTime=null
 return trace.filter(p=>p[0]>=START).map((p,i)=>{
  if(p[8]){quality=p[8];qualityTime=p[0]}
  nic=p[8]?.nic??nic;squawk=p[8]?.squawk??squawk
  const [t,lat,lon,baro,gs,track,flags,rate]=p
  return {i,t,lat,lon,baro,gs,track,flags,rate,geo:p[10],grate:p[11],nic,squawk,quality,qualityTime,exact:true,gap:0}
 })
}
export function sample(rows,t){
 t=clamp(t,rows[0].t,rows.at(-1).t)
 let lo=0,hi=rows.length-1
 while(hi-lo>1){let mid=(hi+lo)>>1;if(rows[mid].t>t)hi=mid;else lo=mid}
 const a=rows[lo],b=rows[hi]
 if(Math.abs(t-a.t)<.00001)return a
 if(Math.abs(b.t-t)<.00001)return b
 const f=(t-a.t)/(b.t-a.t),p={...a,t,gap:b.t-a.t,exact:false}
 for(const k of ['lat','lon','gs','baro','geo','track']){
  if(a[k]==null||b[k]==null){p[k]=null;continue}
  let delta=b[k]-a[k]
  if(k==='track')delta=((delta+540)%360)-180
  p[k]=a[k]+delta*f
  if(k==='track')p[k]=(p[k]+360)%360
 }
 return p
}
// Geometric finite difference, shortened at the ends. No barometric substitution.
export function motion(rows,t,seconds=5){
 const a=sample(rows,t-seconds/2),b=sample(rows,t+seconds/2)
 const vr=a.geo==null||b.geo==null?null:(b.geo-a.geo)*60/(b.t-a.t)
 const gs=sample(rows,t).gs, vz=vr==null?null:vr*.3048/60
 return {vr,vz,slope:vz==null?null:Math.atan2(vz,gs*1852/3600)/rad,combined:vz==null?null:Math.hypot(vz,gs*1852/3600)}
}
export function turn(phi,loss=0){
 let load=1/Math.cos(phi*rad)
 return {load,stall:Math.sqrt(load/(1-loss/100))}
}
export function atmosphere(profile,height,gs,track){
 const i=profile.findIndex(row=>row[1]>=height)
 if(i<1)return null
 let a=profile[i-1],b=profile[i],f=(height-a[1])/(b[1]-a[1])
 const [mb,,temp,rh,e,n]=a.map((v,k)=>v+(b[k]-v)*f)
 const tas=Math.hypot(gs*Math.sin(track*rad)-e,gs*Math.cos(track*rad)-n)
 return {mb,temp,rh,e,n,tas,mach:tas*1852/3600/Math.sqrt(1.4*287.05*(temp+273.15))}
}
export const events=[
 [START,'AUS','Departure from Austin','First numeric altitude in the archive. The aircraft was still accelerating on the runway.'],
 [57648.48,'ADS-B','Cruise level reached','First 41,000 ft pressure reading in this trace.'],
 [62100,'ATC','Deviation approved','The captain requested a course change west-southwest of Clearwater.',true],
 [62340,'ATC','Miami Center handoff','Communications moved to the next controller.',true],
 [63120,'ATC','Freeport request','ATC approved the direct route and warned of moderate to extreme precipitation 25 miles ahead.',true],
 [63360,'ATC','Descent to FL350','ATC cleared a descent from FL410. The track turned east-northeast after 12:37 EST.',true],
 [63578,'ATC','Weather deviation','The captain requested a 20° turn to the left.'],
 [63600,'ATC','Precipitation advisory','ATC described 70 miles of moderate to heavy precipitation ahead.',true],
 [63660,'ATC','Northeast track','The track was consistent with the requested deviation.',true],
 [63849,'ATC','Ice reported','The first officer reported light clear ice and −46 °C near FL350. The crew indicated they were managing it.'],
 [63969,'ATC','Moderate turbulence','The captain reported moderate turbulence with altitude changes of about ±300 ft and asked about conditions at lower altitudes.'],
 [64003,'ATC','Direct Freeport announced','The aircraft initially continued northeast.'],
 [64029,'ATC','Altitude excursions','The first officer reported moderate turbulence and light clear ice, then 600–700 ft deviations and −47 °C.'],
 [64080,'ATC','Climb requested','The crew reported precipitation. ATC approved FL370 with a traffic restriction on further right turns.'],
 [64094.95,'ADS-B','Local GNSS high','37,325 ft during the attempted climb to FL370. Pressure altitude remained at 35,450 ft.'],
 [PEAK,'ADS-B','Pressure peak ends','Last local high of 35,450 ft pressure altitude. Geometric altitude was already 25 ft below the local high.'],
 [64109,'ATC','Mayday declared','The first officer reported descent rates of 8,000 then 10,000 ft/min.'],
 [64119,'ATC','Overspeed reported','The first officer reported an overspeed and a descent of 20,000 ft/min.'],
 [64128.85,'ADS-B','Peak groundspeed','506.7 kt in the final descent. Groundspeed excludes the vertical component.'],
 [64129.82,'ADS-B','Transponder IDENT on','The identification flag reads on at this fix. It was off 1.85 s earlier. No request for it appears in the public recording. A button on each control wheel can select it, so it could be deliberate or accidental.'],
 [64143,'ATC','60° bank reported','The first officer reported a 60° bank. The archive contains no measured roll.'],
 [MAXRATE,'ADS-B','Barometric rate at limit','This rate field first shows −32,640 ft/min. The geometric rate field had reached its limit 1.31 seconds earlier.'],
 [64155.53,'ADS-B','Transponder IDENT on again','The flag had read off at 12:49:11.47 and 12:49:13.52 EST. It stays on through the last record that carries it.'],
 [64162,'ATC','Last transmission','The final crew communication was followed by unanswered calls from ATC.'],
 [FREEZE,'ADS-B','Pressure altitude freezes','8,750 ft repeated to the end of the archive. The geometric channel kept updating.'],
 [64165.18,'ADS-B','Direct geometric height','This 7,450 ft fix matches the first of five direct heights identified in the RealTraffic message data. Its pressure field is blank.'],
 [NIC,'ADS-B','Position integrity drops','First NIC 0 snapshot in this archive. Horizontal containment is unknown. A change in the height format could explain the code.'],
 [END,'ADS-B','Last archived position','325 ft geometric. NTSB gives 12:49:42 EST for the same altitude, 9.25 s later. Impact time remains unresolved.']
]
// Figure 4 registered to the reference imagery. Metres east and north of
// the official impact coordinate. See public/data/recovery-check.json.
export const field=[[-568.6,8.5],[-561.3,36.1],[-513.9,68.6],[-403.2,113.2],[-286.5,151.7],[-186.7,197.4],[-93.1,214.3],[-54.2,202.2],[1.8,139.6],[38.4,-57.8],[28.7,-83.1],[-22.4,-118.0],[-92.9,-144.5],[-172.0,-131.3],[-367.8,-89.1],[-420.2,-66.2],[-530.9,-32.5],[-560.1,-16.8]].map(([e,n])=>[e/1000,-n/1000])
export const parts=[
 [-2604,5538,'Left elevator · mid-section','One piece about 3.8 statute miles NNW, per the narrative.','elevator'],
 [-4458,4881,'Right delta fin · skin','The report describes right delta fin skin about 4.2 statute miles NW. This is the farthest mapped recovery.','fin'],
 [-2501,3141,'Aileron skin','The side of the aircraft is unspecified. Both ailerons are shown for reference.','aileron'],
 [-1870,2926,'Delta fin skin · side unknown','The figure identifies a ventral fin skin fragment without specifying the side.','fins'],
 [1300,1594,'Left elevator · outboard','Two fragments at a shared location. The report describes it as 1.3 statute miles NNE. The registered map point is closer to northeast.','elevator'],
 [-1378,513,'Skin fragment','Skin without a more specific component identification.',''],
 [-1358,457,'Right delta fin · lower skin','Recovered near the other skin fragment west-northwest of the crater.','fin'],
 [-192,260,'Unidentified aircraft part','The nearest numbered point to the primary impact in Figure 4.','']
].map(([e,n,name,detail,component],i)=>{
 const x=e/1000,z=-n/1000
 return {id:i+1,x,z,name,detail,component,lat:ORIGIN[0]-z/110.798,lon:ORIGIN[1]+x/99.584,mi:Math.hypot(x,z)/1.609344}
})
export const colors=['#447ba8','#34b0b4','#47cd8d','#c9d95a','#ffbc49','#fa714a','#eb406e','#cd85ef']
export const irColors=['#eaebff','#e2a4ff','#8760b7','#535ba0','#4b83a7','#475f77','#354d68','#263945']
export function radarIndex(t){return t<62990?-1:t<63307?0:t<63632?1:t<63948?2:3}
export const sectionStart=63600
export const rangeStart=s=>s.page==='weather'&&s.range===1?sectionStart:windows[s.range][1]
export function radarSection(section,t){
 if(t<sectionStart||t>END)return null
 return section[Math.min(section.length-1,Math.round(t)-sectionStart)]
}
export const scanNames=['extra','early','prior','radar']
export const scanTimes=[62990,63307,63632,63948]
export const inWeather=t=>t>=63600
export const wxBounds=[-81.35,26.06,-79.82,27.16]
export function wxValue(grid,lat,lon){
 const [w,s,e,n]=wxBounds
 const x=Math.round((lon-w)*639/(e-w)),y=Math.round((n-lat)*511/(n-s))
 return x<0||x>=640||y<0||y>=512||!grid?null:grid[y*640+x]
}
