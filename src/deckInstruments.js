import {PEAK,clamp,local,rad,sample} from './data.js'
import {canvas,text,path,fill,outline,circle,arc,gradient} from './deckCanvas.js'
import {deckState,destination,flightAlerts,flightData,variation} from './deckState.js'

// Original graphics in the general arrangement of the Collins EFIS, the radio
// tuning units, the standby indicator and the sensor display unit. Position,
// pressure altitude and speed over the ground come from the archive. Airspeed,
// attitude and wind are modelled. Selections and frequencies are typical.
const cyan='#5fdcf2',green='#74f2a4',white='#edf3f4',magenta='#ee8df0',red='#ff4a3c',amber='#ffc04a',dim='#8b9ba6'
const W=512,H=630
const degree=x=>String((Math.round(x)%360+360)%360||360).padStart(3,'0')
const heading=['N','3','6','E','12','15','S','21','24','W','30','33']
const minus=x=>String(x).replace('-','−')

function tape(c,x,y,w,h,value,{step,minor,per,side,digits=v=>v,most,box=green,low=0}){
 c.save()
 c.beginPath();c.rect(x,y,w,h);c.clip()
 fill(c,x,y,w,h,'#0d1d2b')
 const middle=y+h/2,edge=side>0?x:x+w
 for(let v=Math.floor((value-h/2/per)/minor)*minor;v<=value+h/2/per+minor;v+=minor){
  if(v<low)continue
  const at=middle-(v-value)*per,long=Math.round(v/minor)%Math.round(step/minor)===0
  path(c,[[edge,at],[edge+side*(long?15:9),at]],white,2)
  if(long)text(c,side>0?edge+20:edge-20,at,digits(v),19,white,side>0?'left':'right')
 }
 if(most!=null){
  // Maximum operating speed: a striped pole above the limit.
  const at=Math.min(y+h,middle-(most-value)*per)
  if(at>y){
   fill(c,edge-7,y,7,at-y,white)
   for(let v=at;v>y-16;v-=16)fill(c,edge-7,v-8,7,8,red)
  }
 }
 c.restore()
 path(c,[[edge,y],[edge,y+h]],white,2)
 const bx=side>0?x+8:x-6
 fill(c,bx,middle-18,w-2,36,'#04090d',3)
 outline(c,bx,middle-18,w-2,36,box||white,2,3)
 return [side>0?x+7+w/2:x+w/2-7,middle+1]
}
function horizon(c,{cx,cy,w,h,r=6,px,bank,slope,numbers=17,chevrons=false}){
 c.save()
 c.beginPath();c.roundRect(cx-w/2,cy-h/2,w,h,r);c.clip()
 c.translate(cx,cy);c.rotate(-bank*rad)
 // Some of both colours always stays in view, so the nearer way up is clear.
 const shift=clamp(slope*px,-h*.42,h*.42)
 fill(c,-700,shift-1100,1400,1100,gradient(c,0,shift-260,260,['#1560c4','#2f86e6','#63b8f7']))
 fill(c,-700,shift,1400,1100,gradient(c,0,shift,260,['#b98536','#8f5f27','#6d471f']))
 path(c,[[-700,shift],[700,shift]],white,3)
 c.translate(0,slope*px)
 for(let i=-90;i<=90;i+=2.5)if(i&&Math.abs(i-slope)*px<h*.72){
  const y=-px*i,l=(i%10===0?46:i%5===0?25:11)*w/292
  path(c,[[-l,y],[l,y]],white,2)
  if(i%10===0&&numbers)for(const s of [-1,1])text(c,s*(l+17),y,Math.abs(i),numbers,white)
 }
 // Red chevrons point back to the horizon from an extreme attitude.
 if(chevrons)for(const i of [-65,-50,-35,40,55,70]){
  const y=-px*i,d=i>0?1:-1,k=w/292
  path(c,[[-34*k,y-13*d*k],[0,y+13*d*k],[34*k,y-13*d*k]],red,8*k)
 }
 c.restore()
}
function rose(c,r,at,{numbers=22,step=5,color=white}={}){
 c.save();c.rotate(-at*rad)
 for(let a=0;a<360;a+=step){
  c.save();c.rotate(a*rad)
  path(c,[[0,-r],[0,-r+(a%10?r*.05:r*.1)]],color,2)
  if(a%30===0&&numbers)text(c,0,-r+numbers*1.35+4,heading[a/30],numbers,color)
  c.restore()
 }
 c.restore()
}
function headingBox(c,cx,y,value){
 fill(c,cx-34,y-16,68,32,'#04090d',3);outline(c,cx-34,y-16,68,32,white,2,3)
 text(c,cx,y+1,degree(value),22,green)
}
function aircraft(c,x,y,k){
 path(c,[[x,y-20*k],[x,y+20*k]],white,3);path(c,[[x-19*k,y+2*k],[x+19*k,y+2*k]],white,3);path(c,[[x-8*k,y+17*k],[x+8*k,y+17*k]],white,3)
}

function flightDisplay(c,{f,s,bank,slope,alerts,beat}){
 fill(c,0,0,W,H,'#03070b')
 const cx=256,cy=212,extreme=alerts.attitude
 horizon(c,{cx,cy,w:292,h:260,px:5.1,bank,slope,chevrons:true})
 for(const a of [-60,-45,-30,-20,-10,0,10,20,30,45,60]){
  const t=(a-90)*rad,at=r=>[cx+r*Math.cos(t),cy+r*Math.sin(t)]
  path(c,[at(112),at(a%30?120:126)],white,a%30?2:3)
 }
 c.save();c.translate(cx,cy);c.rotate(-bank*rad)
 c.beginPath();c.moveTo(0,-111);c.lineTo(-9,-95);c.lineTo(9,-95);c.closePath();c.fillStyle=white;c.fill()
 fill(c,-10,-92,20,5,white);c.restore()
 // Command bars, centred while the autopilot holds the selected modes.
 if(s.modes.length)for(const k of [-1,1]){
  c.beginPath();c.moveTo(cx,cy-3);c.lineTo(cx+k*82,cy+20);c.lineTo(cx+k*82,cy+29);c.closePath();c.fillStyle=magenta;c.fill()
 }
 for(const k of [-1,1]){
  c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+k*76,cy+30);c.lineTo(cx+k*44,cy+30);c.closePath()
  c.fillStyle='#101316';c.fill();c.lineWidth=2.5;c.strokeStyle='#f6f2e2';c.stroke()
 }
 outline(c,110,82,292,260,'#8d989f',2,6)
 const fast=alerts.overspeed
 const [ix,iy]=tape(c,22,82,76,260,f.ias,{step:20,minor:10,per:2.4,side:-1,most:f.most,box:fast?red:white,low:40})
 if(!fast||beat)text(c,ix,iy,f.ias<40?'– –':Math.round(f.ias),23,fast?red:green)
 if(f.mach>=.4)text(c,58,362,'M'+f.mach.toFixed(2).replace(/^0/,''),20,fast?red:green)
 const [ax,ay]=tape(c,414,82,82,260,f.ft,{step:200,minor:100,per:.20,side:1,box:white,low:-1000})
 text(c,ax,ay,minus(Math.round(f.ft/10)*10),22,green)
 if(s.selected)text(c,496,58,s.selected,21,magenta,'right')
 text(c,496,362,s.ground||f.ft<18000&&s.phase!=='held'?'29.92 IN':'STD',17,cyan,'right')
 // Vertical speed, thousands of feet a minute.
 const reach=v=>cy-Math.sign(v)*Math.min(104,Math.abs(v)<=1000?Math.abs(v)*.045:45+(Math.min(4000,Math.abs(v))-1000)*.0197)
 for(const v of [-4000,-2000,-1000,0,1000,2000,4000])path(c,[[404,reach(v)],[410,reach(v)]],white,2)
 path(c,[[407,cy],[407,reach(f.vs)]],green,5)
 text(c,455,384,Math.abs(f.vs)<100?'':minus(Math.round(f.vs/100)*100),17,green)
 if(!extreme){
  if(s.modes.includes('AP'))text(c,122,58,'AP',19,green,'left')
  if(s.modes.includes('YD'))text(c,158,58,'YD',19,green,'left')
  const lateral=s.modes[2],vertical=s.modes[3]
  if(lateral)text(c,244,58,lateral,20,green)
  if(vertical)text(c,330,58,vertical==='FLC'?'FLC '+Math.round(f.ias/5)*5:vertical,20,green)
 }
 if(f.radio!=null)text(c,cx,324,Math.round(f.radio/10)*10,24,green)
 if(alerts.pullUp&&beat){fill(c,cx-60,96,120,34,'#3a0504',3);text(c,cx,114,'PULL UP',25,red)}
 // Lower compass sector, heading up.
 const oy=560,r=152
 c.save();c.beginPath();c.rect(60,380,392,H-380);c.clip()
 c.translate(cx,oy);circle(c,0,0,r,white,2);rose(c,r,f.heading)
 if(s.selected){
  c.save();c.rotate((s.bug-f.heading)*rad);fill(c,-13,-r-9,10,9,cyan);fill(c,3,-r-9,10,9,cyan);c.restore()
  // Course to the destination from the flight management system.
  c.save();c.rotate((f.leg.bearing-variation(f.lon)-f.heading)*rad);path(c,[[0,-104],[0,-46]],magenta,4);path(c,[[-9,-90],[0,-106],[9,-90]],magenta,4);path(c,[[0,46],[0,104]],magenta,4);c.restore()
 }
 c.restore()
 headingBox(c,cx,392,f.heading)
 text(c,24,420,'FMS1',18,magenta,'left');text(c,24,444,destination.id,17,white,'left')
 text(c,24,468,s.ground?'– –':f.leg.distance.toFixed(f.leg.distance<100?1:0)+' NM',17,white,'left')
 text(c,488,420,'HDG',16,cyan,'right');text(c,488,444,s.selected?degree(s.bug):'– –',19,cyan,'right')
 aircraft(c,cx,oy,1)
}
const clockText=t=>{const s=Math.floor(t);return [s/3600,s/60%60,s%60].map(v=>String(Math.floor(v)).padStart(2,'0')).join(':')}
const duration=h=>Number.isFinite(h)&&h<10?Math.floor(h)+':'+String(Math.floor(h*60)%60).padStart(2,'0'):'–:– –'
function navigationDisplay(c,{f,s,p,rows}){
 fill(c,0,0,W,H,'#02060a')
 fill(c,0,0,W,78,'#0d2350')
 const cells=[['TAS',f.tas<40?'– –':Math.round(f.tas)],['GS',Math.round(f.gs)],['SAT',minus(Math.round(f.sat))+'°'],['ISA',(f.isa>=0?'+':'−')+Math.abs(Math.round(f.isa))],['TTG',s.ground?'–:– –':duration(f.leg.distance/f.gs)]]
 cells.forEach(([a,b],i)=>{text(c,52+i*102,20,a,17,cyan);text(c,52+i*102,51,b,23,i===4?magenta:green);if(i)path(c,[[1+i*102,10],[1+i*102,68]],'#41608f',1.5)})
 path(c,[[0,78],[W,78]],'#7aa4d8',2)
 // The archive's track is true. This display is magnetic, heading up.
 const cx=256,cy=476,r=296,range=s.close?5:25,turn=variation(f.lon)
 c.save()
 c.beginPath();c.rect(0,80,W,H-80);c.clip()
 c.translate(cx,cy)
 arc(c,0,0,r,-150,-30,white,2.4)
 c.setLineDash([3,13]);arc(c,0,0,r/2,-180,0,white,2.4);c.setLineDash([])
 c.save();c.beginPath();c.moveTo(0,0);c.arc(0,0,r+2,-152*rad,-28*rad);c.closePath();c.clip();rose(c,r,f.heading);c.restore()
 c.rotate(-(f.heading+turn)*rad)
 const scale=r/(range*1.852)
 if(!s.ground){
  const b=f.leg.bearing*rad,to=f.leg.distance*1.852*scale,end=[to*Math.sin(b),-to*Math.cos(b)]
  path(c,[[0,0],end],magenta,3.5)
  if(to<r*1.2){c.save();c.translate(...end);c.rotate((f.heading+turn)*rad);path(c,[[0,-12],[10,6],[-10,6],[0,-12]],magenta,3);text(c,18,0,destination.id,19,magenta,'left');c.restore()}
 }
 if(p&&rows){
  const [x,z]=local(p.lat,p.lon),trace=[[0,0]]
  for(let i=p.i;i>=0;i--){
   const row=rows[i]
   if(p.t-row.t>900)break
   const [a,b]=local(row.lat,row.lon);trace.push([(a-x)*scale,(b-z)*scale])
  }
  c.setLineDash([7,7]);path(c,trace,'#9fb4c0',2.5);c.setLineDash([])
 }
 c.restore()
 c.save();c.translate(cx,cy);c.rotate((s.bug-f.heading)*rad);if(s.selected){fill(c,-13,-r-9,10,9,cyan);fill(c,3,-r-9,10,9,cyan)};c.restore()
 headingBox(c,cx,104,f.heading);path(c,[[cx,121],[cx-8,134]],white,3);path(c,[[cx,121],[cx+8,134]],white,3)
 aircraft(c,cx,cy,1.1)
 text(c,cx-r/2-4,cy-22,range/2,17,cyan,'right');text(c,20,104,range+' NM',18,cyan,'left')
 text(c,20,132,'FMS1',17,magenta,'left')
 if(f.wind){
  c.save();c.translate(476,124);c.rotate((f.wind.from+180-f.heading)*rad);path(c,[[0,15],[0,-15]],white,3);path(c,[[-7,-6],[0,-16],[7,-6]],white,3);c.restore()
  text(c,456,104,degree(f.wind.from)+'/'+String(Math.round(f.wind.speed)).padStart(2,'0'),17,white,'right')
 }
 ;['NAV','MAP','TERR','TFC','VOR','ENG'].forEach((n,i)=>text(c,46+i*84,H-15,n,16,i===1?green:white))
}
// The active leg on the two control display units.
const angle=(v,a,b)=>(v>=0?a:b)+' '+Math.floor(Math.abs(v))+'°'+(Math.abs(v)%1*60).toFixed(2).padStart(5,'0')
function unitDisplay(c,{f,s,beat}){
 fill(c,0,0,488,360,'#04070b')
 text(c,20,28,s.ground?'POS INIT':'NAV  1/3',24,cyan,'left')
 text(c,468,28,f.t==null?'READY':clockText(f.t)+'Z',21,white,'right')
 path(c,[[14,50],[474,50]],'#3c5566',2)
 const to=f.leg.bearing-variation(f.lon)
 const rows=s.ground?[['POSITION','GPS 1',green],[' ',angle(f.lat,'N','S'),green],[' ',angle(f.lon,'E','W'),green],['ALIGN','COMPLETE',green],['FPL','KAUS – '+destination.id,white]]:
  [['FR','KAUS',white],['TO',destination.id+'   '+degree(to)+'°',magenta],[' ',f.leg.distance.toFixed(1)+' NM   ETE '+duration(f.leg.distance/f.gs),magenta],['GS '+Math.round(f.gs),'TK '+degree(f.track)+'°',green],['WIND',f.wind?degree(f.wind.from)+'°/'+Math.round(f.wind.speed)+' KT':'– – –',green]]
 rows.forEach(([a,b,k],i)=>{text(c,20,82+i*49,a,23,i===3&&!s.ground?green:cyan,'left');text(c,468,82+i*49,b,25,k,'right')})
 text(c,20,336,s.ground?'':angle(f.lat,'N','S')+'  '+angle(f.lon,'E','W'),19,dim,'left')
 // Entry cursor.
 if(s.ground&&beat)fill(c,456,322,12,26,white)
}
const stations=[
 {com:['132.450','125.050'],nav:['113.20','110.30'],adf:'341.0',name:1},
 {com:['121.500','134.750'],nav:['115.70','109.10'],adf:'260.0',name:2}
]
function radioDisplay(c,which,{s,squawk,beat}){
 fill(c,0,0,300,294,'#030609')
 const {com,nav,adf,name}=stations[which],swap=!which&&s.tuned
 const active=swap?com[1]:com[0],standby=swap?com[0]:com[1]
 const cell=(x,y,w,h,title,rows)=>{outline(c,x+2,y+2,w-4,h-4,'#5b6b77',2,5);text(c,x+w/2,y+18,title,19,cyan);rows.forEach(([v,k,size=25],i)=>text(c,x+w/2,y+46+i*31,v,size,k))}
 cell(0,0,150,106,'COM'+name,[[active,green],[standby,white]])
 cell(150,0,150,106,'NAV'+name,[[nav[0],green],[nav[1],white]])
 cell(0,106,150,96,'ATC'+name,[[squawk??'2000',green],[s.ground?'STBY':which?'STBY':'ALT  '+(beat?'R':' '),s.ground||which?dim:green,20]])
 cell(150,106,150,96,'ADF'+name,[[adf,green],['ADF',dim,20]])
 cell(0,202,150,92,'TCAS',[[s.ground?'STBY':'TA/RA',s.ground?dim:green],['REL',dim,18]])
 cell(150,202,150,92,'DME'+name,[['AUTO',green],['HOLD OFF',dim,18]])
}
function standbyDisplay(c,{f,bank,slope,alerts,beat}){
 fill(c,0,0,290,300,'#03070b')
 horizon(c,{cx:145,cy:140,w:148,h:196,r:2,px:3.5,bank,slope,numbers:15,chevrons:true})
 path(c,[[96,140],[122,140],[122,150]],'#101316',8);path(c,[[96,140],[122,140],[122,150]],amber,4)
 path(c,[[194,140],[168,140],[168,150]],'#101316',8);path(c,[[194,140],[168,140],[168,150]],amber,4)
 fill(c,142,137,6,6,amber)
 const [ix,iy]=tape(c,10,42,56,196,f.ias,{step:20,minor:10,per:1.7,side:-1,most:f.most,box:white,low:40})
 if(!alerts.overspeed||beat)text(c,ix,iy,f.ias<40?'– –':Math.round(f.ias),20,alerts.overspeed?red:white)
 const [ax,ay]=tape(c,224,42,58,196,f.ft,{step:200,minor:100,per:.16,side:1,digits:v=>(v/100).toFixed(0),box:white,low:-1000})
 text(c,ax-1,ay,minus(Math.round(f.ft/10)*10),17,white)
 text(c,145,22,degree(f.heading)+'°',20,white);text(c,12,262,f.mach<.4?'':'M'+f.mach.toFixed(2).replace(/^0/,''),19,white,'left')
 text(c,280,262,f.ft<18000?'29.92':'STD',18,cyan,'right')
}
// The sensor display unit, a green compass with bearings to both systems.
function sensorDisplay(c,{f,s}){
 const g='#4dff7c'
 fill(c,0,0,300,300,'#021005')
 c.save();c.translate(150,150);rose(c,122,f.heading,{numbers:20,color:g});circle(c,0,0,122,g,1.5)
 const bearing=f.leg.bearing-variation(f.lon)-f.heading
 if(!s.ground){
  c.rotate(bearing*rad)
  path(c,[[0,-88],[0,-34]],g,3);path(c,[[-8,-72],[0,-88],[8,-72]],g,3);path(c,[[0,34],[0,88]],g,3)
  for(const x of [-5,5])path(c,[[x,40],[x,80]],g,1.5)
  c.rotate(-bearing*rad)
 }
 aircraft(c,0,0,.72)
 c.restore()
 path(c,[[150,14],[150,30]],g,4)
 fill(c,116,186,68,38,'#021005',4)
 text(c,150,196,'FMS 1',15,g);text(c,150,214,s.ground?'– –':f.leg.distance.toFixed(0)+' NM',15,g)
}

// Ready to taxi at Austin, the departure airport. Level, still and at the
// standard temperature, on the heading of the first archived fix.
function resting(){
 const p={lat:30.1945,lon:-97.6699,gs:0,baro:540,geo:540,track:357.2,t:0}
 return {...flightData({rows:[p,{...p,t:1}]},p),t:null}
}

export function deckScreens(make){
 const screen=(w,h,options)=>{
  const [ctx,map]=canvas(w,h)
  return {ctx,map,w,h,material:make({roughness:.16,env:.85,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.95,...options})}
 }
 const units={flight:screen(W,H),nav:screen(W,H),unit:screen(488,360),radio1:screen(300,294),radio2:screen(300,294),standby:screen(290,300),sensor:screen(300,300)}
 const drawn={}
 let rest,held
 // Everything the deck shows at one moment. `beat` is the lit half of a flash.
 function read(p,pose,data,enabled,beat){
  const f=p?flightData(data,p):rest??=resting()
  const t=p?p.t:null,s=deckState(t,data?.rows)
  const alerts=p?flightAlerts(f,pose):{}
  // The heading bug follows steady flight and stays put in the descent.
  if(t>PEAK)held??=flightData(data,sample(data.rows,PEAK)).heading
  s.bug=Math.round((t>PEAK?held:f.heading)/5)*5
  s.close=t!=null&&t>PEAK
  return {f,s,alerts,p,pose,bank:pose?.bank??0,slope:pose?.slope??0,beat,enabled:!!enabled,rows:data?.rows,squawk:p?.squawk}
 }
 function draw(name,key,paint){
  const item=units[name]
  if(drawn[name]===key)return
  drawn[name]=key
  if(key==='off')fill(item.ctx,0,0,item.w,item.h,'#000')
  else paint(item.ctx)
  item.map.needsUpdate=true
 }
 function update(view,playing){
  const {f,s,alerts,p,bank,slope,beat,enabled}=view
  // The displays refresh at fixed rates while time runs, on staggered beats so
  // that no frame redraws them all. A paused deck shows the exact moment.
  const now=performance.now()/1000,still=[p?p.t:'rest',bank,slope].join('/')
  const at=(rate,beat=0)=>playing?'~'+Math.floor(now*rate+beat):still
  const off=key=>enabled?key:'off'
  const flash=on=>on?+beat:''
  const alerting=flash(alerts.overspeed||alerts.pullUp)
  draw('flight',off([at(20),alerting].join('/')),c=>flightDisplay(c,view))
  draw('standby',off([at(10,.25),flash(alerts.overspeed)].join('/')),c=>standbyDisplay(c,view))
  draw('nav',off(at(5,.625)),c=>navigationDisplay(c,view))
  draw('unit',off([p?Math.floor(p.t):'rest',flash(s.ground)].join('/')),c=>unitDisplay(c,view))
  draw('sensor',off([Math.round(f.heading*2),Math.round(f.leg.distance),s.ground].join('/')),c=>sensorDisplay(c,view))
  for(const i of [0,1])draw('radio'+(i+1),off([s.ground,s.tuned,view.squawk,i||s.ground?'':+beat].join('/')),c=>radioDisplay(c,i,view))
 }
 return {...Object.fromEntries(Object.entries(units).map(([k,v])=>[k,v.material])),read,update}
}
