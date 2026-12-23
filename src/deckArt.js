import {canvas,engrave,text,path,fill,outline,circle,arc,gradient,tau} from './deckCanvas.js'
import {main,lower,bay,pedestal,quadrant,mid,dials} from './deckLayout.js'
import {breakers,breakerGroups} from './deckBreakers.js'
import {rad} from './data.js'

// Original artwork for the fixed panels. Needles, lamps, counters and switch
// levers belong to deckLive.js, so nothing here states a reading or a setting.
const slate='#62666f',ink='#d9dad5',pale='#b9bcbd',well='#0b0d10',green='#35a75c',amber='#c99326',red='#c23a2e'

function sheet([x,y,w,h],scale,base=slate){
 const [c,map]=canvas(Math.round(w*scale),Math.round(h*scale))
 c.scale(scale,scale)
 c.translate(-x,-y)
 fill(c,x,y,w,h,base)
 // Handling wear, kept very faint.
 for(let i=0;i<420;i++){
  const a=x+w*((i*.7548776662)%1),b=y+h*((i*.5698402910)%1),r=2+9*((i*.381966)%1)
  circle(c,a,b,r,null,0,i%2?'#ffffff05':'#00000007')
 }
 return [c,map]
}
function screw(c,x,y,r=2.6,turn=.6){
 circle(c,x+.3,y+.5,r+.5,null,0,'#0000005e')
 circle(c,x,y,r,'#23262c',.4,'#8b8f94')
 const a=r*.62*Math.cos(turn),b=r*.62*Math.sin(turn)
 path(c,[[x-a,y-b],[x+a,y+b]],'#26282c',.7)
 path(c,[[x+b,y-a],[x-b,y+a]],'#26282c',.7)
}
function inset(c,x,y,w,h,r=3,color=well){
 fill(c,x-w/2-.6,y-h/2-.6,w+1.2,h+1.2,'#00000066',r+.6)
 fill(c,x-w/2,y-h/2,w,h,color,r)
 outline(c,x-w/2,y-h/2,w,h,'#6b717b55',.5,r)
}
// An unlit legend cap.
function legend(c,x,y,w,h,str='',size=2.7){
 fill(c,x-w/2,y-h/2,w,h,'#050607',1)
 fill(c,x-w/2+.5,y-h/2+.5,w-1,h-1,gradient(c,x,y-h/2,h,['#24272c','#191b1f']),.8)
 if(str)engrave(c,x,y,str,size,'#777a7c')
}
function dial(c,x,y,r,{from=-215,to=15,max,step,minor=5,names,label,unit,bands=[],window,size=5}){
 circle(c,x,y,r+1.6,'#14161a',1.2,'#0d0f12')
 circle(c,x,y,r,null,0,'#090b0d')
 const at=v=>from+(to-from)*v/max
 for(const [a,b,color,w=1.9] of bands)arc(c,x,y,r-1.6,Math.min(at(a),at(b)),Math.max(at(a),at(b)),color,w)
 const count=Math.round(max/step)*minor
 for(let i=0;i<=count;i++){
  const a=at(i*step/minor)*rad,long=i%minor===0
  const p=d=>[x+d*Math.cos(a),y+d*Math.sin(a)]
  path(c,[p(r-2.8),p(r-(long?6.2:4.6))],ink,long?.7:.42)
 }
 for(const [v,str] of names??[]){
  const a=at(v)*rad
  engrave(c,x+(r-9.7)*Math.cos(a),y+(r-9.7)*Math.sin(a),str,size)
 }
 if(label)engrave(c,x,y-5.5,label,5.2)
 if(unit)engrave(c,x,y+1.4,unit,2.8,pale)
 if(window){
  fill(c,x-9.5,y+9,19,7.6,'#030405',.7)
  outline(c,x-9.5,y+9,19,7.6,'#4c5054',.5,.7)
 }
}
const numbers=(...list)=>list.map(v=>[v,String(v)])

export function mainPanel(){
 const [c,map]=sheet(main.art,2.8)
 // Engine instruments. Limits follow the airplane flight manual, FM-123.
 const spec={
  N1:{max:110,step:10,names:numbers(20,40,60,80,100),label:'N1',unit:'% RPM',bands:[[20,102,green],[101.4,102.8,red,3.6],[103.6,104.6,ink]],window:4},
  ITT:{max:10,step:1,minor:4,names:numbers(2,4,6,8,10),label:'ITT',unit:'°C x 100',bands:[[4,7.85,green],[7.8,7.95,red,3.6],[9.42,9.58,red,3.6]],window:3},
  N2:{max:110,step:10,names:numbers(20,40,60,80,100),label:'N2',unit:'% RPM',bands:[[52,102,green],[101.4,102.8,red,3.6]],window:4},
  FF:{max:3,step:.5,minor:5,names:[[0,'0'],[.5,'.5'],[1,'1.0'],[1.5,'1.5'],[2,'2.0'],[2.5,'2.5'],[3,'3']],label:'FF',unit:'PPH x 1000',window:3,size:4.2}
 }
 for(const x of main.engine.columns)for(const [name,y] of main.engine.rows){
  const r=main.engine.r-2
  for(const [a,b] of [[-1,1],[1,-1]])screw(c,x+a*20.5,y+b*20.5,2.4,a)
  if(name!=='OIL'){dial(c,x,y,r,spec[name]);continue}
  // Two half scales share the oil dial: temperature left, pressure right.
  dial(c,x,y,r,{from:-228,to:-108,max:150,step:50,minor:5,names:numbers(0,50,100,150),bands:[[10,135,green],[134,137,red,3.6]],size:4.2})
  const scale=v=>48-120*v/150
  for(const [a,b,k,w] of [[20,36,amber,1.9],[36,80,green,1.9],[19,21,red,3.6],[79,82,red,3.6]])arc(c,x,y,r-1.6,scale(b),scale(a),k,w)
  for(let v=0;v<=150;v+=10){
   const a=scale(v)*rad,q=d=>[x+d*Math.cos(a),y+d*Math.sin(a)]
   path(c,[q(r-2.8),q(r-(v%50?4.6:6.2))],ink,v%50?.42:.7)
   if(v%50===0)engrave(c,...q(r-9.7),v,4.2)
  }
  engrave(c,x,y-4,'ENG\nOIL',3.6)
  engrave(c,x-7,y+13,'°C',3.6);engrave(c,x+7,y+13,'PSI',3.6)
 }
 for(const [x,y] of main.angleOfAttack){
  dial(c,x,y,23,{from:130,to:-60,max:1,step:.2,minor:4,names:[[0,'0'],[.2,'.2'],[.4,'.4'],[.6,'.6'],[.8,'.8'],[1,'1.0']],bands:[[0,.6,green],[.6,.8,amber],[.8,1,red]],size:4.6})
  engrave(c,x-5,y-7,'ANGLE\nOF\nATTACK',3.2)
  for(const [a,b] of [[-1,1],[1,1]])screw(c,x+a*22,y+b*20)
 }
 for(const [x,y,name] of main.trim){
  const shape={PITCH:{from:125,to:330,max:10,step:2,minor:4,names:numbers(2,4,6,8),bands:[[5.7,8.75,green]]},
   AIL:{from:-150,to:-30,max:4,step:1,minor:2,names:[[0,'L'],[4,'R']]},RUD:{from:-150,to:-30,max:4,step:1,minor:2,names:[[0,'L'],[4,'R']]}}[name]
  dial(c,x,y,14.5,{...shape,size:3.6})
  engrave(c,x,y+7,{PITCH:'PITCH\nTRIM',AIL:'AILERON\nTRIM',RUD:'RUDDER\nTRIM'}[name],2.6)
 }
 // Displays: the frames are raised parts, with a dark recess behind them.
 for(const [x,y] of main.displays)inset(c,x,y,main.displayFrame[0]+2,main.displayFrame[1]+2,12,'#2a2f39')
 for(const [x,y,w,h] of main.reference){
  fill(c,x-w/2,y-h/2,w,h,'#52555e',5);outline(c,x-w/2+1.6,y-h/2+1.6,w-3.2,h-3.2,ink,.9,5)
  for(const [dx,name] of [[-44,'IAS   V SPEED'],[0,'BARO'],[43,'ALT SEL']])engrave(c,x+dx*(x<mid?1:1),y-14.5,name,3.3)
  engrave(c,x-11.5,y-8.5,'HP',3);engrave(c,x+11.5,y-8.5,'IN',3)
  for(const dx of [-22,21.5])legend(c,x+dx,y+6.5,11,8,dx<0?'PUSH':'TEMP',3)
 }
 for(const [x,y,w,h] of main.control){
  fill(c,x-w/2,y-h/2,w,h,'#52555e',3);outline(c,x-w/2+1.4,y-h/2+1.4,w-2.8,h-2.8,ink,.7,3)
  engrave(c,x-7,y-7,'DH',3);engrave(c,x+10,y-8,'RA TEST',2.8)
  circle(c,x+10,y+1,2.5,pale,.6,'#15171b')
  screw(c,x-44,y-6,1.7);screw(c,x+44,y+6,1.7)
 }
 const names=['MKR\nHI/LO','STALL\nWARN','AP\nDISC','PULL\nUP','GND\nPROX']
 main.indicators.forEach(([x,y,w,h],i)=>legend(c,x,y,w-1,h-1,names[i%5],3))
 for(const [x,y] of main.warnings){
  legend(c,x,y,17,18)
  engrave(c,x,y-4,'WARN',3.4,'#8c5550');engrave(c,x,y+4,'CAUT',3.4,'#8f7a4d')
 }
 // Centre instruments as photographed in serial 271.
 {
  const [x,y,w,h]=main.standby
  fill(c,x-w/2,y-h/2,w,h,'#0e1013',4)
  for(const [a,b] of [[-1,-1],[1,-1],[-1,1]])screw(c,x+a*36,y+b*37)
 }
 {
  const [x,y,w,h]=main.round
  fill(c,x-w/2,y-h/2,w,h,'#101215',6)
  circle(c,x,y,32,'#2f3338',1,'#050607')
  for(const a of [-1,1])for(const b of [-1,1])screw(c,x+a*32,y+b*32,2.9,a*b)
 }
 {
  const [x,y,w]=main.fuel
  fill(c,x-w/2,y-32-8,w,15,'#c9c9c2',1)
  engrave(c,x,y-37,'VARIABLE FUEL TOTAL  LBS',3.2,'#202225')
  engrave(c,x-24,y-30.5,'L WING',3,'#202225');engrave(c,x,y-30.5,'FUSELAGE',3,'#202225');engrave(c,x+24,y-30.5,'R WING',3,'#202225')
  engrave(c,x-21,y-8.5,'TOTAL',3.1);engrave(c,x+21,y-8.5,'FUEL',3.1)
  engrave(c,x-24,y+9.5,'L WING',2.8);engrave(c,x+24,y+9.5,'R WING',2.8);engrave(c,x,y+12.6,'FUSELAGE',2.8)
  fill(c,x-11,y-12,22,7.5,'#160506',1);fill(c,x-31,y-3,19,8,'#160506',1);fill(c,x+12,y-3,19,8,'#160506',1);fill(c,x-9,y+2.5,18,7,'#160506',1)
  for(const s of [-1,1])for(const b of [-1,1])screw(c,x+s*37.5,y+b*16,2.2)
 }
 {
  const [x,y,w,h]=main.selcal
  fill(c,x-w/2,y-h/2,w,h,'#4c4f58',6);outline(c,x-w/2+1.5,y-h/2+1.5,w-3,h-3,ink,.7,5)
  engrave(c,x,y-11,'SELCAL',3.6)
  ;['TEST','VHF','HF 1','HF 2'].forEach((s,i)=>legend(c,x-24+i*16,y+2,14.5,14,s,3.2))
 }
 fill(c,983-46,369.5,92,7,'#b9b9b2',.6);engrave(c,983,373,'MAINTAIN APPROVED FLIGHT MANUAL LIMITATIONS',3.1,'#23252a')
 circle(c,983,392-38,4.6,'#15171a',1.4,'#1d2025')
 fill(c,1068,387.5,34,6.5,'#15171b',.6);engrave(c,1085,391,'GND PROX  FLAP',3,'#8b8e90')
 fill(c,1232.5,372,56,14,'#c6c8bb',.8);engrave(c,1260.5,379,'SELCAL CODE',5.2,'#26282a')
 for(const [x,y] of main.radios){
  const [w,h]=main.radio
  fill(c,x-w/2,y-h/2,w,h,'#4f525b',5)
  outline(c,x-w/2+.8,y-h/2+.8,w-1.6,h-1.6,'#181b20',.9,5)
  for(let i=0;i<4;i++)legend(c,x-46,y-24+i*16,8.6,8,'',3)
  ;['TUNE','ID','1/2','DIM'].forEach((s,i)=>engrave(c,x+32,y-34+i*13,s,3))
  inset(c,x-8.5,y,61,60,2,'#050607')
 }
 {
  const [x,y,w,h]=main.test
  fill(c,x-w/2,y-h/2,w,h,'#4c4f58',4);outline(c,x-w/2+1.2,y-h/2+1.2,w-2.4,h-2.4,'#23262c',.7,4)
  fill(c,x-w/2+3,y-h/2-11,76,8,'#c6c6bf',.7);engrave(c,x,y-h/2-7,'PUSH TO TEST LAMPS',3.4,'#23252a')
  engrave(c,x,y-22.5,'SYSTEM TEST',3.6)
  ;[['LAMP',-90],['L STALL',-52],['R STALL',-25],['MACH TRIM',0],['TRIM OVSP',25],['SPOILER RESET',52],['OVSP',-128],['FIRE DET',-155],['GEAR',180],['OFF',155]].forEach(([s,a])=>{
   const u=Math.cos(a*rad),v=Math.sin(a*rad)
   path(c,[[x+12*u,y+3+12*v],[x+15.5*u,y+3+15.5*v]],ink,.6)
   engrave(c,x+17.5*u,y+3+(a===-90?16.5:17.5)*v,s,3,ink,Math.abs(u)<.2?'center':u>0?'left':'right')
  })
  screw(c,x+35,y-19,2.2);screw(c,x-35,y+20,2.2)
 }
 {
  const [x,y,w,h]=main.gear
  fill(c,x-w/2,y-h/2,w,h,'#4c4f58',5);outline(c,x-w/2+1.2,y-h/2+1.2,w-2.4,h-2.4,ink,.7,5)
  engrave(c,x-5,y-26.5,'LANDING GEAR',3.7)
  engrave(c,x-29,y-18,'MUTE',3);circle(c,x-29,y-10,5,'#1a1c20',1,'#5c4a1d')
  for(const [a,b,s] of [[-10,-11,'NOSE'],[-19,9,'LEFT'],[1,9,'RIGHT']]){
   legend(c,x+a,y+b-4.5,17,8.4,'UNSAFE',3);legend(c,x+a,y+b+4.5,17,8.4,'LOCKED DN',2.8)
   engrave(c,x+a,y+b+(s==='NOSE'?-11.5:12.5),s,3)
  }
  engrave(c,x+20,y-24,'UP',3.6);engrave(c,x+20,y+25,'DN',3.6)
  path(c,[[x+20,y-19],[x+20,y+20]],'#13151a',2.4)
 }
 for(const [x,y,w,h,name] of main.tapes){
  fill(c,x-w/2,y-h/2,w,h,'#4c4f58',3);outline(c,x-w/2+.8,y-h/2+.8,w-1.6,h-1.6,'#20232a',.8,3)
  fill(c,x-9,y-21,18,42,'#060708',1.2)
  const list=name==='FLAP'?[['UP',-16],['8',-5],['20',4],['DN',16]]:[['RET',-16],['10',-8],['20',0],['30',8],['EXT',16]]
  for(const [s,d] of list){path(c,[[x+3,y+d],[x+8,y+d]],ink,.7);engrave(c,x-3,y+d,s,3.3)}
  engrave(c,x-w/2+4.5,y,name==='FLAP'?'F\nL\nA\nP':'S\nP\nL\nR',3)
  for(const a of [-1,1])screw(c,x+a*(w/2-4),y-a*(h/2-4),2)
 }
 fill(c,961,656,54,13,'#101216',1);engrave(c,988,662.5,'N722BD',7.6)
 {
  const [x,y,w,h]=main.cabin
  fill(c,x-w/2,y-h/2,w,h,'#4c4f58',3);fill(c,x-42,y-23,84,46,'#07090a',11)
  // Cabin altitude runs from 1,000 ft below sea level to 20,000 ft.
  dial(c,x-21,y+1,17,{from:dials.cabinAltitude[0],to:dials.cabinAltitude[1],max:20,step:5,minor:5,names:numbers(0,5,10,15,20),size:3.6})
  dial(c,x+21,y+1,17,{from:-300,to:-60,max:4,step:1,minor:5,names:[[0,'2'],[1,'1'],[2,'0'],[3,'1'],[4,'2']],size:3.6})
  engrave(c,x-21,y+8.4,'CABIN\nALT',2.3);engrave(c,x+29,y+1,'CABIN\nRATE',2.3)
  fill(c,x-7,y-20,14,8,'#030405',.8);engrave(c,x,y-9.5,'DIFF',2.6)
  for(const a of [-1,1])for(const b of [-1,1])screw(c,x+a*51,y+b*17)
 }
 {
  const [x,y,w,h]=main.power
  fill(c,x-w/2,y-h/2,w,h,'#101216',8);outline(c,x-w/2+1.5,y-h/2+1.5,w-3,h-3,'#4a505b',.8,8)
  for(let j=0;j<3;j++){
   for(const a of [-1,1]){fill(c,x+a*20-11,y-14+j*9.6,22,8,'#170506',.8);}
   engrave(c,x,y-9.8+j*9.6,['VAC','VDC','AMP'][j],3.1)
  }
  for(const a of [-1,1])for(const b of [-1,1])screw(c,x+a*43,y+b*14)
 }
 fill(c,559,666,78,12.5,'#b4b5ae',.7)
 engrave(c,598,672.3,'OPERATE THIS AIRPLANE IN COMPLIANCE\nWITH THE APPROVED FLIGHT MANUAL',3.4,'#26282c')
 // Outboard panels.
 for(const s of [0,1]){
  const flip=s?x=>2*mid-x:x=>x
  path(c,[[flip(532),405],[flip(532),690]],'#15171c',1.6);path(c,[[flip(533.4),406],[flip(533.4),690]],'#7a828f55',.5)
  const [x,y]=main.clocks[s]
  circle(c,x,y,25.5,'#1b1d22',1.4,'#17191d')
  engrave(c,x,y-15.5,'CHRONOMETER',3);fill(c,x-19,y-10,38,15,'#130506',1.5)
  for(const [dx,name] of [[-11,'SELECT'],[11,'CONTROL']]){engrave(c,x+dx,y+9.5,name,2.7);fill(c,x+dx-5,y+12,10,5,'#2b2e34',1)}
  engrave(c,x,y+20.5,'ET  LT  FT  UT',2.5,pale)
  for(const a of [-1,1])for(const b of [-1,1])screw(c,x+a*22.5,y+b*21.5,2.2)
  const hx=x+(s?38:-37)
  for(let i=0;i<13;i++){const a=i*tau/12,r=i===12?0:i%2?5.2:2.8;circle(c,hx+r*Math.cos(a),y+r*Math.sin(a),.8,null,0,'#0a0c0e')}
  const [rx,ry]=main.reversion[s]
  fill(c,rx-49,ry-21.5,98,43,'#4c4f58',4);outline(c,rx-48,ry-20.5,96,41,'#23262d',.8,4)
  ;['AHS','ADC','CDU','ATC','REV\nRTU','RTU\nOFF','TUNE','SPARE'].forEach((n,i)=>{
   const bx=rx-27.5+(i%4)*18,by=ry+(i<4?-9:9.5)
   legend(c,bx,by,16.5,16.5);engrave(c,bx,by,n,3.2,'#83868a')
  })
  engrave(c,rx-42.5,ry,'E\nF\nI\nS',3.2);engrave(c,rx+42.5,ry,'S\nY\nS',3.2)
  const [ax,ay]=main.audio[s],[aw,ah]=main.audioFrame
  fill(c,ax-aw/2,ay-ah/2,aw,ah,'#50535c',4);outline(c,ax-aw/2+.8,ay-ah/2+.8,aw-1.6,ah-1.6,'#23262d',.8,4)
  for(const a of [-1,1])for(const b of [-1,1])screw(c,ax+a*(aw/2-6),ay+b*(ah/2-6),2.2)
  const tags=['INPH','PHONE','SPKR','PASS','VHF1','VHF2','HF1','HF2','NAV1','NAV2','ADF1','ADF2','DME1','DME2','MKR1','MKR2']
  main.audioKnobs.forEach(([dx,dy],i)=>engrave(c,ax+dx,ay+dy-8.4,tags[i],3))
  path(c,[[ax-51,ay-23],[ax-51,ay-21.5],[ax+22,ay-21.5],[ax+22,ay-23]],ink,.5);engrave(c,ax-14,ay-20,'MASTER VOLUME',2.8)
  engrave(c,ax+41,ay-36,'MIC SELECT',3.1);engrave(c,ax+43.5,ay+1,'NORM MIC  OXY',2.8)
  engrave(c,ax+16.5,ay+3,'BOTH',2.7);engrave(c,ax+16.5,ay+20.5,'IDENT',2.7);engrave(c,ax+16.5,ay+25,'HI',2.7);engrave(c,ax+16.5,ay+41.5,'LO',2.7)
  const [px,py]=main.pedals[s]
  c.beginPath();c.moveTo(px-23,py+26);c.lineTo(px-23,py+3);c.lineTo(px-7,py-25);c.lineTo(px+7,py-25);c.lineTo(px+23,py+3);c.lineTo(px+23,py+26);c.closePath()
  c.fillStyle='#50535c';c.fill();c.strokeStyle='#23262d';c.lineWidth=.8;c.stroke()
  engrave(c,px,py-8,'PEDAL ADJUST',3.1);engrave(c,px,py-2,'FWD',3);engrave(c,px,py+20,'AFT',3)
  for(const a of [-1,1]){screw(c,px+a*17,py+1,2);screw(c,px+a*17,py+20,2)}
 }
 c.beginPath();c.moveTo(477,484);c.lineTo(477,476);c.lineTo(500,451);c.lineTo(521,451);c.lineTo(521,484);c.closePath();c.fillStyle='#4c4f58';c.fill();c.strokeStyle='#23262d';c.lineWidth=.8;c.stroke()
 engrave(c,508,456,'PARK BRAKE',2.7);engrave(c,499,470.5,'ANTI-SKID',2.7)
 for(const [x,y] of [[507,462.5],[485,477.5],[495,477.5],[506,477.5],[515,477.5]])circle(c,x,y,2.6,'#1a1c20',.8,'#4b2320')
 for(const [x,y] of [[548,402],[1512,402],[640,684],[845,684],[1035,684],[1205,684],[1420,684],[330,684],[1728,684],[770,360],[1290,360],[925,357],[1210,395]])screw(c,x,y,2.8,x)
 return map
}

export function lowerPanel(){
 const [c,map]=sheet(lower.art,2.8)
 const [ax,ay,aw,ah]=lower.art
 for(const x of lower.seams){path(c,[[x,ay],[x,ay+ah]],'#101216',1.6);path(c,[[x+1.3,ay],[x+1.3,ay+ah]],'#8790a03d',.5)}
 for(const [x0,y0,x1,y1,name] of lower.groups){
  outline(c,x0,y0,x1-x0,y1-y0,ink,.75,4)
  const parts=name.split(/ {4,}/),n=parts.length
  parts.forEach((s,i)=>{
   const x=x0+(x1-x0)*(n===1?.5:i?.74:.3),w=s.length*2.3+4
   fill(c,x-w/2,y0-2,w,4,slate);engrave(c,x,y0,s,4)
  })
 }
 for(const [x,y,n] of lower.knobs){engrave(c,x,y-(n.includes('\n')?14:12.6),n,3);engrave(c,x-8,y+10.5,'OFF',2.6)}
 for(const [x,y,n] of [...lower.large,...lower.small])engrave(c,x,y-(lower.large.some(a=>a[0]===x&&a[1]===y)?17:n.includes('\n')?12.6:11.4),n,3)
 for(const [x,y,n] of lower.large){engrave(c,x-11,y+14,'COLD',2.8);engrave(c,x+11,y+14,'HOT',2.8)}
 for(const [x,y,,a,b] of lower.toggles){engrave(c,x,y-(a.includes('\n')?13.3:11.5),a,3);engrave(c,x,y+10.5,b??'',3)}
 for(const [x,y,n] of lower.buttons)engrave(c,x,y-12,n,3)
 for(const p of lower.screws)screw(c,...p,2.7,p[0])
 const [px,py]=lower.altitude
 fill(c,px-34,py-32,71,62,'#4c4f58',2);outline(c,px-34,py-32,71,62,'#22252b',.8,2)
 dial(c,px,py,24,{from:-225,to:45,max:14,step:2,minor:4,names:numbers(0,2,4,6,8,10,12,14),label:'',size:4.6})
 engrave(c,px,py-5,'LDG ALT',3.6);engrave(c,px,py+6,'1000 FT',3)
 for(const [x,y,a,b,k] of [[...lower.fault,'FAULT','MANUAL','#1d2025'],[...lower.dump,'EMER','DEPRESS','#5e1613']]){
  fill(c,x-10,y-9.5,20,19,'#0b0c0e',1.6);fill(c,x-8.5,y-8,17,16,k,1);engrave(c,x,y-3.4,a,3.2,'#8f9294');engrave(c,x,y+3.6,b,3.2,'#8f9294')
 }
 engrave(c,lower.fault[0],lower.fault[1]-13,'MODE',3);engrave(c,lower.dump[0],lower.dump[1]-13,'EMER DEPRESS',2.8)
 const tape=([x,y],w,columns)=>{
  fill(c,x-w/2,y-24.5,w,49,'#0a0b0d',1.4)
  const step=(w-3)/columns.length
  columns.forEach((bands,i)=>bands.forEach(([from,to,color])=>fill(c,x-w/2+2+i*step,y+21-42*to,step-1,42*(to-from),color)))
 }
 const white='#cfcfc6'
 tape(lower.wingTemp,25,[[[0,.32,'#2a57a5'],[.32,.68,'#2c9a4b'],[.68,1,'#c8382d']],[[0,1,white]]])
 engrave(c,lower.wingTemp[0],lower.wingTemp[1]-28,'WING TEMP',2.8)
 tape(lower.oxygen,22,[[[0,1,'#15171a']],[[0,.18,'#c8382d'],[.18,.36,'#cf9c2b'],[.36,1,'#2c9a4b']]])
 tape(lower.pressure,28,[[[0,.3,'#c8382d'],[.3,.5,'#cf9c2b'],[.5,.8,'#2c9a4b'],[.8,1,'#c8382d']],[[0,1,'#15171a']],[[0,.45,'#cf9c2b'],[.45,.85,'#2c9a4b'],[.85,1,'#c8382d']]])
 engrave(c,lower.oxygen[0],lower.oxygen[1]-28,'OXY PRESS',2.7);engrave(c,lower.pressure[0],lower.pressure[1]-28,'HYD  GEAR-BRK AIR',2.7)
 return map
}

const rowA=['L OIL\nPRESS','L FUEL\nPRESS','L ENG\nCMPTR','L NAC\nHT','L PITOT\nHT','CUR\nLIM','ENTRY\nDOOR','EXT\nDOORS','L\nSTALL','T.O.\nTRIM','PITCH\nTRIM','MACH\nTRIM','SPLR\nMON','PARK\nBRAKE','ANTI-\nSKID','HYDR\nPRESS','CABIN\nALT HI','CABIN\nFIRE','BLEED\nAIR L','BLEED\nAIR R','EMER\nPRESS','DUCT\nOV HT','LOW\nFUEL','FUEL\nSYS','R PITOT\nHT','R NAC\nHT','R ENG\nCMPTR','R OIL\nPRESS']
const rowB=['L GEN','L ENG\nCHIP','L ENG\nVIB','WS\nDEFOG','WSHLD\nHT','WSHLD\nOV HT','WING\nHT','STAB\nHT','ICE\nDET','ALC\nLOW','STEER\nON','SPLR\nEXT','SPLR\nARM','VENT\nOPEN','PRESS\nSYS','CABIN\nAIR','ELEC\nPWR','INV','EDS\nFAULT','ENG\nSYNC','GND\nIDLE','ENG\nFILTERS','AFT CAB\nDOOR','NAC HT\nON','','R ENG\nVIB','R ENG\nCHIP','R GEN']
const block=['TR\nUNLOCK','TR\nARM','TR\nDEPLOY','APR\nARM','APR\nON','']
export const annunciatorRows=[rowA,rowB],annunciatorBlock=block
export function annunciatorPanel(){
 const [c,map]=sheet(bay.art,4,'#23272f')
 const [w,h]=bay.cap
 bay.columns.forEach((x,i)=>{legend(c,x,bay.rows[0],w,h,rowA[i],2.9);legend(c,x,bay.rows[1],w,h,rowB[i],2.9)})
 for(const side of [bay.left,bay.right])side.forEach((x,i)=>bay.blockRows.forEach((y,j)=>legend(c,x,y,w,h,block[i+3*j],2.9)))
 // Flight control panel.
 const [px,py,pw,ph]=bay.plate
 fill(c,px-pw/2,py-ph/2,pw,ph,'#5b5f68',1.5);outline(c,px-pw/2,py-ph/2,pw,ph,'#14161b',.9,1.5)
 for(const s of [-1,1])path(c,[[px+s*37,py-ph/2],[px+s*37,py+ph/2]],'#14161b',.9)
 const [dx,dy,dw,dh]=bay.display
 fill(c,dx-dw/2,dy-dh/2,dw,dh,'#050607',2)
 const top=['HDG','1/2\nBANK','FLC','ALT','DES'],low=['NAV','APPR','VNAV','VS','SPD']
 const key=(x,y,s)=>{fill(c,x-3.5,y-9.2,7,2,'#15181c',.4);legend(c,x,y,11.4,8.4);engrave(c,x,y,s,3.1,'#d2d3cf')}
 for(const keys of [bay.keys,bay.keysRight]){
  keys.forEach((x,i)=>{key(x,bay.keyRows[0],top[i]);key(x,bay.keyRows[1],low[i])})
  path(c,[[keys[1]+7.2,py-ph/2],[keys[1]+7.2,py+ph/2]],pale,.4)
 }
 bay.centreKeys.forEach((x,i)=>key(x,bay.keyRows[1],['TURB','YD','AP','AP\nXFR'][i]))
 bay.handles.forEach(([x,y])=>{
  fill(c,x-25,y-8.3,50,16.6,'#8f2420',3);outline(c,x-23,y-6.5,46,13,'#d9c9c2',.6,2);engrave(c,x,y,'ENG FIRE\nPULL',5.2,'#ead9d2')
 })
 bay.bottles.forEach(([x,y])=>{legend(c,x,y,20,14);engrave(c,x,y,'BTL SW\nARMED',3.2,'#8b8e90')})
 bay.tests.forEach(([x,y])=>{engrave(c,x,y-7.5,'TEST',2.9);circle(c,x,y,4,'#0b0c0e',1,'#3c4046')})
 for(const x of [766,1287])circle(c,x,335,1.7,'#0b0c0e',.6,'#bfae7a')
 return map
}

export const breakerArt=[0,0,1382,824]
export const breakerAt=(row,column)=>[82+column*45.18,216+row*133]
export function breakerPanel(side){
 const [c,map]=sheet(breakerArt,1.9)
 // Columns run forward to aft: left to right on the copilot's side.
 const x=column=>side>0?breakerAt(0,column)[0]:1382-breakerAt(0,column)[0]
 for(const {rows:[a,b],groups} of breakerGroups[side>0?'right':'left']){
  const top=breakerAt(a,0)[1]-86,bottom=breakerAt(b,0)[1]+42
  path(c,[[18,bottom],[1364,bottom]],ink,2)
  groups.forEach(([start,name])=>{
   const at=side>0?x(start)-22.6:x(start)+22.6
   if(start)path(c,[[at,top],[at,bottom]],ink,2)
   c.save();c.translate(start?at:side>0?24:1358,(top+bottom)/2);c.rotate(-side*Math.PI/2)
   const w=name.length*7.4+14
   fill(c,-w/2,-8,w,16,'#d4d5d0',1.5);engrave(c,0,.5,name,12.5,'#20242c');c.restore()
  })
 }
 breakers[side>0?'right':'left'].forEach((row,j)=>row.forEach(({kind,name},i)=>{
  const px=x(i),py=breakerAt(j,i)[1]
  circle(c,px,py+3,16,null,0,'#0000003d')
  if(kind==='blank'){circle(c,px,py,14,'#23272e',1.6,'#59606d');return}
  if(kind!=='dc')circle(c,px,py,17.4,kind==='ac'?'#d9dad5':'#c9281f',5)
  circle(c,px,py,13.5,null,0,'#0e1012')
  c.save();c.translate(px,py-47);c.rotate(-side*Math.PI/2);engrave(c,0,0,name,11.2);c.restore()
 }))
 for(const a of [16,1366])for(const y of [16,300,560,808])screw(c,a,y,6.5)
 if(side<0)for(const a of [240,440])circle(c,a,70,38,'#2b303a',3,'#4e5566')
 return map
}

const lettersOf=['ABCDEFG','HIJKLMN','OPQRST','UVWXYZ']
export function keypad(){
 // Key centres and labels relative to the centre of one control display unit.
 const keys=[]
 const functions=[['DATA','NAV','VNAV','DTO','LIST','PREV'],['FUEL','FPL','PERF','TUNE','MENU','NEXT']]
 functions.forEach((row,j)=>row.forEach((s,i)=>keys.push([-77+i*18.6,-3+j*20,15.5,14,s])))
 const digits=[['1','2','3'],['4','5','6'],['7','8','9'],['BACK','0','MSG']]
 digits.forEach((row,j)=>row.forEach((s,i)=>keys.push([40+i*18.4,-3+j*20,15.5,14,s])))
 keys.push([40,77,15.5,14,'ON/OFF\nDIM'],[58.4,77,15.5,14,'±'],[49.2,99,33,15,'ENTER'])
 lettersOf.forEach((row,j)=>[...row].forEach((s,i)=>keys.push([(j>1?-66:-80)+i*15.9,39+j*20.4,13.2,14.5,s])))
 return keys
}
export function pedestalPanel(){
 const [c,map]=sheet(pedestal.art,3.6)
 outline(c,316,661,214,42,ink,.9,4)
 outline(c,319,664,28,36,ink,.7,4);outline(c,355,664,172,36,ink,.7,4)
 pedestal.knobs.forEach(([x,y],i)=>engrave(c,x,y-13.5,['CRS 1','HDG','CRS 2'][i],3.6))
 for(const [x,y,w,h,s] of pedestal.keys){legend(c,x,y,w,h);engrave(c,x,y,s,3.6,'#b9bbb8')}
 circle(c,...pedestal.jack,11,'#1a1c20',1,'#a7a9ac');engrave(c,pedestal.jack[0],pedestal.jack[1]+14.5,'CVR HEADPHONE',2.6)
 const [w,h]=pedestal.cduFrame,[sw,sh]=pedestal.screen
 for(const [x,y] of pedestal.cdu){
  outline(c,x-w/2,y-h/2,w,h,'#14161b',1.4,3)
  engrave(c,x,y-h/2+7,'UNIVERSAL',3.6)
  inset(c,x,y+pedestal.screenAt,sw+6,sh+6,4,'#050607')
  for(const s of [-1,1])for(let i=0;i<5;i++)legend(c,x+s*76,y-96+i*16.4,12,8.4)
  for(const [dx,dy,kw,kh,s] of keypad()){
   legend(c,x+dx,y+dy,kw,kh);engrave(c,x+dx,y+dy,s,s.length>3?s.length>6?3.4:4:7.4,'#d2d3cf')
  }
  for(const s of [-1,1])for(const dy of [-118,-30,100])screw(c,x+s*(w/2-6),y+dy,4)
 }
 // Display selector strip aft of the control display units, as on serial 271.
 for(const x of [341,523]){
  outline(c,x-w/2,980.5,w,28,'#14161b',1.2,2)
  for(let i=0;i<6;i++){engrave(c,x-46+i*18.4,984.6,['MSG','MAP','BRG','TERR','RDR','REF'][i],3.2);legend(c,x-46+i*18.4,997,15,14)}
 }
 const plate=(x,y,pw,ph)=>{fill(c,x-pw/2,y-ph/2,pw,ph,'#5b5f68',2);outline(c,x-pw/2,y-ph/2,pw,ph,'#14161b',1.2,2)
  for(const a of [-1,1])for(const b of ph>60?[-1,1]:[0])screw(c,x+a*(pw/2-6),y+b*(ph/2-8),3.8)}
 plate(341,1043,178,61);plate(341,1101,178,51);plate(341,1141.5,178,27);plate(523,1084.5,178,142)
 engrave(c,316,1020,'PITCH TRIM',4.2);engrave(c,384,1020,'RUDDER TRIM',4.2)
 for(const [x,y,a,b] of pedestal.trims){engrave(c,x,y-16,a,3.6);engrave(c,x,y+17,b,3.6)}
 engrave(c,367,1034,'NOSE\nLEFT',3.2);engrave(c,401,1034,'NOSE\nRIGHT',3.2)
 fill(c,268,1082,78,14,'#150607',1.5);engrave(c,386,1084,'HF',4.4)
 pedestal.radioKnobs.forEach(([x,y],i)=>engrave(c,x,y+10.5,['CLARIFIER','SQUELCH','VOLUME','STO'][i],3))
 ;['TAKEOFF','LANDING','TURBULENCE','OPTION'].forEach((s,i)=>engrave(c,313,1131.5+i*6.4,s,3.4,ink,'left'));circle(c,382,1141,6,'#14161b',1.2,'#2a2d33');engrave(c,382,1131,'READ',3.2)
 // Fuel system schematic.
 engrave(c,523,1021,'FUEL SYSTEM',5)
 const line=(...pts)=>path(c,pts,'#d2d3cd',1.5)
 line([462,1062],[462,1112],[462,1124]);line([584,1062],[584,1124]);line([462,1062],[584,1062]);line([505,1062],[505,1100]);line([541,1062],[541,1100])
 outline(c,484,1084,78,64,ink,.8,1);engrave(c,488,1036,'L WING',3.8);engrave(c,558,1036,'R WING',3.8);engrave(c,523,1151.5,'FUSELAGE',3.6)
 for(const [x,y,s] of [[484,1058,'STBY\nPUMP'],[562,1058,'STBY\nPUMP'],[523,1058,'XFLO\nVALVE'],[465,1074,'JET\nPUMP'],[581,1074,'JET\nPUMP'],[501,1100,'NORM\nXFER'],[545,1100,'AUX\nXFER'],[499,1130,'GRVTY\nXFLO'],[523,1130,'FUS\nEMPTY'],[547,1130,'FILL'],[462,1106,'LO FUEL\nPRESS'],[584,1106,'LO FUEL\nPRESS']]){
  legend(c,x,y,19.5,18);engrave(c,x,y,s,3.6,'#b9bbb8')
 }
 for(const p of pedestal.screws)screw(c,...p,5)
 return map
}

export function quadrantPanel(){
 const [c,map]=sheet(quadrant.art,5)
 for(const [i,s] of [...'SPOILER'].entries())engrave(c,340,322+i*5,s,4.4)
 fill(c,353,321,9.5,44,'#0a0b0d',1);engrave(c,342,360,'EXT',3.8);outline(c,337,357,11,6,ink,.5)
 engrave(c,346,376,'EMER\nBRAKE',3.8)
 fill(c,348.6,386,5,196,'#07080a',1.4)
 // Thrust lever slots and detents.
 for(const x of [406.5,449.5])fill(c,x-5.8,318,11.6,98,'#0a0b0d',1)
 for(const [y,s] of [[325,'APR'],[333,'T.O.'],[341,'MCT'],[355,'MCR'],[397,'IDLE'],[412,'CUT\nOFF']]){outline(c,418.5,y-3.4-(s.includes('\n')?2:0),19,6.8+(s.includes('\n')?4:0),ink,.5,.6);engrave(c,428,y,s,4)}
 fill(c,474,319,32,38,'#22262f',2);engrave(c,490,362,'APR',4.2);engrave(c,511,353,'OFF',3.6)
 path(c,[[366,428],[522,428]],'#1b1e24',1)
 // Engine synchronizer.
 fill(c,385,447,72,38,'#30353f',2);engrave(c,421,451.5,'ENG SYNC',4)
 engrave(c,409,459,'SYNC',3.4);engrave(c,433,459,'N2',3.4);engrave(c,409,479.5,'OFF',3.4);engrave(c,433,479.5,'N1',3.4)
 // Flap slot.
 fill(c,486,470,16,98,'#08090b',1.2)
 path(c,[[466.5,435],[466.5,578]],'#9a978a',3.2);path(c,[[519.5,435],[519.5,578]],'#9a978a',3.2)
 for(const [y,s] of [[461,'UP'],[499,'8'],[537,'20'],[573,'DN']]){path(c,[[468,y],[473,y]],ink,.8);engrave(c,478,y,s,4.2)}
 fill(c,414,549,26,58,'#2c313b',1)
 fill(c,385,485,72,40,'#2b303a',2)
 fill(c,387,524,78,25,'#121418',2);engrave(c,426,536.5,'PARKING BRAKE',6.4,'#c9cac5')
 for(const [x,y] of [[373,420],[490,420],[340,600],[395,600],[436,600],[516,600]])screw(c,x,y,3.6,x)
 return map
}

export function deviationCard(){
 const [c,map]=canvas(256,200)
 fill(c,0,0,256,200,'#c9cac5')
 engrave(c,128,18,'FOR',15,'#25272b')
 for(let i=0;i<5;i++)path(c,[[8,34+i*34],[248,34+i*34]],'#55585c',1.6)
 for(let i=0;i<5;i++)path(c,[[8+i*60,34],[8+i*60,170]],'#55585c',1.6)
 engrave(c,38,50,'N',14,'#25272b');engrave(c,38,84,'E',14,'#25272b');engrave(c,38,118,'S',14,'#25272b');engrave(c,38,152,'W',14,'#25272b')
 return map
}
