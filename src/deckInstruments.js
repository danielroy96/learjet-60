import * as T from 'three'
import {local,rad} from './data.js'

const tau=Math.PI*2
function canvas(w,h=w){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 return [c.getContext('2d'),map]
}
function text(c,x,y,str,size=12,color='#cdd2d5',align='center'){
 c.fillStyle=color;c.textAlign=align;c.textBaseline='middle'
 c.font='600 '+size+'px "IBM Plex Mono",monospace';c.fillText(str,x,y)
}
function path(c,pts,style='#c3cbd1',width=1.5){
 c.strokeStyle=style;c.lineWidth=width
 c.beginPath()
 pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
 c.stroke()
}
function fill(c,x,y,w,h,color,r=0){
 c.beginPath()
 c.fillStyle=color
 if(r)c.roundRect(x,y,w,h,r)
 else c.rect(x,y,w,h)
 c.fill()
}
function circle(c,x,y,r,stroke,w=1,paint){
 c.beginPath()
 c.arc(x,y,r,0,tau)
 if(paint){c.fillStyle=paint;c.fill()}
 if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}
}
function gradient(c,x,y,h,colors){
 const g=c.createLinearGradient(x,y,x,y+h)
 colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
 return g
}

// Static illustration of the panel. Dials have no needles, and the lamp
// lenses are unlit. Switch detents and engine readings are not known.
export function placards(){
 const [c,map]=canvas(3072,1024)
 c.scale(2,2)
 c.translate(768,0)
 fill(c,-768,0,1536,512,gradient(c,0,0,512,['#16191f','#45494a','#53595b','#454a4d','#25292c']))
 const recess=(x,y,w,h,r)=>{
  c.save()
  c.shadowColor='#0a0e12d1'
  c.shadowBlur=19
  c.shadowOffsetY=12
  fill(c,x,y,w,h,'#181d23',r)
  c.restore()
 }
 const plate=(x,y,w,h)=>{
  fill(c,x-w/2-1,y-1,w+2,h+3,'#25292c',5)
  fill(c,x-w/2,y,w,h,gradient(c,x,y,h,['#4c5154','#464b4d','#383b3f']),4)
 }
 const screw=(x,y)=>{
  circle(c,x,y+1,3.4,'#202224',1,'#878885')
  path(c,[[x-2,y-1],[x+2,y+1]],'#303335',1.6)
 }
 const backlit=(x,y,w,h,s,col='#c5c9c6')=>{
  fill(c,x-w/2,y-h/2,w,h,'#101316',2)
  fill(c,x-w/2+1,y-h/2+1,w-2,h-2,'#232729',1)
  if(s)text(c,x,y,s,6,col)
 }
 function dial(x,y,label,r=25){
  circle(c,x,y,r+3,'#262a2b',1,'#111314')
  circle(c,x,y,r,'#9c9b90',1.2,'#0a1417')
  for(let i=0;i<=40;i++){
   const a=(-225+270*i/40)*rad
   const line=d=>[x+(r-d)*Math.cos(a),y+(r-d)*Math.sin(a)]
   path(c,[line(2),line(i%5?4:7)],i>35?'#916752':'#b1bdb6',i%5?.8:1.4)
  }
  text(c,x,y+3,label,7,'#91b49e')
  circle(c,x,y,r-1,null,0,gradient(c,x,y-r,2*r,['#bfe9ff2b','#697d840b','#00000069']))
 }
 for(const s of [-1,1]){
  for(const center of [287,486]){
   plate(s*center,43,189,281)
   for(const a of [-86,86])for(const h of [51,316])screw(s*center+a,h)
   const x=s*center
   text(c,x,60,center===486?'EFIS':'MULTIFUNCTION',8)
   recess(x-91,66,182,230,10)
   for(let i=-3;i<=3;i++)backlit(x+i*18,302,13,10,['DIM','TST','−','SEL','+','TST','BRT'][i+3])
  }
  plate(s*668,42,138,282)
  recess(s*668-33,149,66,74,32)
  for(let j=-1;j<=1;j++)for(let i=0;i<3;i++)backlit(s*667+j*33,74+i*22,31,19,'')
  text(c,s*668,132,'INSTRUMENTS',7)
  dial(s*668,185,'',39)
  for(let j=0;j<3;j++)for(let i=0;i<3;i++)backlit(s*667+(j-1)*33,250+i*20,29,16,'')
  plate(s*447,332,547,168)
  for(let x=207;x<710;x+=45){
   screw(s*x,344)
   for(let i=0;i<2;i++){
    recess(s*x-11,372+68*i,22,24,5)
    for(let j=0;j<3;j++)fill(c,s*x-12,359+68*i+3*j,24-j*3,1.3,'#a7a9a4')
   }
   for(let j=0;j<2;j++){
    backlit(s*x,372+68*j,30,15,'')
    fill(c,s*x-18,383+68*j,36,2,'#828487')
   }
  }
  for(const x of [206,562,721])screw(s*x,489)
 }
 for(const s of [-1,1]){
  for(const [i,label] of ['N1','ITT','N2','FUEL','OIL'].entries())dial(-100+s*32,56+i*61,label,24)
 }
 for(const x of [-194,-10,180])for(let y=49;y<323;y+=54)screw(x,y)
 plate(86,33,165,280)
 dial(41,76,'',29)
 for(let i=0;i<5;i++)for(let j=0;j<3;j++)backlit(105+j*22,48+i*14,20,12,'')
 fill(c,86-70,125,140,113,'#171a1b',6)
 circle(c,86,179,46,'#777c79',3,'#091717')
 circle(c,86,179,37,'#284341',1.5)
 circle(c,86,179,23,'#284341',1)
 for(const x of [26,45,127,146])backlit(x,269,15,29,'')
 dial(86,274,'',20)
 for(let i=-3;i<=3;i++)backlit(i*46,350,40,23,'')
 for(let i=-3;i<=3;i++)backlit(i*46,417,40,22,'')
 for(const x of [-723,-556,555,722])for(const y of [49,270,333])screw(x,y)
 for(const s of [-1,1]){
  for(const x of [317,360,416,462,508,554])recess(s*x-14,29,28,25,12)
  for(const [j,name] of ['GEN','BAT','INV','BUS','PITOT','NAV','STROBE','BEACON','TAXI','LAND','FLOOD','LIGHT'].entries()){
   text(c,s*(212+j*45),351,name,6.5,'#bcbfba')
  }
 }
 // Baked shading beneath the lip and between the instruments.
 fill(c,-768,0,1536,115,gradient(c,0,0,115,['#05080beb','#0c101342','#05070b00']))
 return map
}

export function annunciator(){
 const [c,map]=canvas(1536,164)
 const background=gradient(c,0,0,164,['#101115','#33383c','#1b2025'])
 fill(c,0,0,1536,164,background)
 for(const side of [-1,1]){
  const center=768+side*670
  fill(c,center-59,15,118,134,'#0f1214',12)
  fill(c,center-51,23,102,67,gradient(c,0,23,67,['#622420','#431c19','#2b0f0e']),5)
  text(c,center,57,side<0?'L ENG':'R ENG',17,'#94645c')
  text(c,center,119,'FIRE',21,'#c0beb7')
  for(const x of [-64,64])for(const y of [11,151])circle(c,center+x,y,5,'#1b1e21',1,'#85888a')
 }
 for(let i=0;i<18;i++)for(let j=0;j<4;j++){
  const x=768+(i-8.5)*63,y=10+36*j
  fill(c,x-30,y,60,33,'#090d11',3)
  fill(c,x-27,y+3,54,27,gradient(c,x,y,27,['#2c3031','#141719']),2)
  path(c,[[x-15,y+15],[x+15,y+15]],'#383e40',3)
  path(c,[[x-12,y+20],[x+12,y+20]],'#363d40',2)
 }
 return map
}

const cyan='#69ecf1',green='#84f6bc',white='#ebf4f5'
const degree=x=>String(Math.round(x)%360).padStart(3,'0')+'°'
function flightDisplay(c,pose,p){
 const {bank,slope}=pose
 c.save()
 fill(c,0,0,400,440,'#06121d')
 c.beginPath();c.roundRect(10,43,380,315,12);c.clip()
 c.translate(200,201)
 c.rotate(-bank*rad)
 c.translate(0,slope*4)
 fill(c,-400,-700,800,700,gradient(c,0,-190,190,['#094faf','#297dec','#57c4fd']))
 fill(c,-400,0,800,710,gradient(c,0,0,240,['#af6e32','#7c441c','#55341f']))
 path(c,[[-340,0],[340,0]],white,3)
 for(let i=-90;i<=90;i+=5)if(i){
  const y=-4*i,l=i%10?24:51
  path(c,[[-l,y],[l,y]],white,2)
  if(!(i%10)){
   text(c,-72,y,Math.abs(i),17,white)
   text(c,72,y,Math.abs(i),17,white)
  }
 }
 c.restore()
 for(let i=-60;i<=60;i+=10){
  const a=(i-90)*rad
  const pt=r=>[200+Math.cos(a)*r,201+Math.sin(a)*r]
  path(c,[pt(148),pt(i%30?139:129)],white,3)
 }
 for(const s of [-1,1]){
  const line=[[200+s*62,201],[200+s*26,201],[200+s*26,212]]
  path(c,line,'#24272b',10)
  path(c,line,'#ffe490',5)
 }
 circle(c,200,201,4,'#15181b',2,'#ffe6a2')
 fill(c,7,161,82,78,'#081b32de',6)
 fill(c,302,161,91,78,'#081b32de',6)
 text(c,48,182,'GS KT',17,cyan)
 text(c,348,182,'GNSS FT',17,cyan)
 text(c,48,213,Math.round(p.gs),27,white)
 text(c,348,213,p.geo==null?'—':Math.round(p.geo),24,white)
 text(c,200,23,'MODEL   /   FLIGHT PATH',19,cyan)
 text(c,15,391,'SLOPE',17,cyan,'left')
 text(c,15,420,slope.toFixed(1)+'°',21,green,'left')
 text(c,385,391,'BANK',17,cyan,'right')
 text(c,385,420,Math.round(Math.abs(bank))+'° '+(bank>=0?'R':'L'),21,green,'right')
 text(c,200,405,degree(p.track),24,white)
}
function navigationDisplay(c,p,rows){
 fill(c,0,0,400,440,'#05141e')
 const ox=200,oy=249
 c.save()
 c.translate(ox,oy)
 c.beginPath();c.arc(0,0,175,0,tau);c.clip()
 c.rotate(-p.track*rad)
 for(const r of [44,88,132,173])circle(c,0,0,r,r<155?'#46808f':'#acf1f9',r<155?1.5:3)
 for(let i=0;i<360;i+=5){
  c.save()
  c.rotate(i*rad)
  path(c,[[0,-172],[0,i%10?-164:-156]],white,2)
  if(i%30===0)text(c,0,-143,['N','','','E','','','S','','','W'][i/30]||i/10,17,white)
  c.restore()
 }
 const [x,z]=local(p.lat,p.lon)
 const trace=[]
 for(let i=p.i;i>=0;i--){
  const r=rows[i]
  if(p.t-r.t>40)break
  const [a,b]=local(r.lat,r.lon)
  trace.push([(a-x)*46.7,(b-z)*46.7])
 }
 path(c,[[0,0],...trace],'#e287e8',5)
 c.restore()
 path(c,[[ox,oy],[ox,oy-122]],'#c5ecf5',2)
 path(c,[[ox-12,oy],[ox,oy-19],[ox+12,oy],[ox,oy-5],[ox-12,oy]],white,4)
 text(c,14,23,'TRK TRUE',17,cyan,'left')
 text(c,14,49,degree(p.track),25,green,'left')
 text(c,386,23,'ADS-B',17,cyan,'right')
 text(c,386,49,'2 NM',22,white,'right')
 text(c,200,65,'▼',17,white)
}

// Original replay instruments. Only the surveyed flight path, derived
// geometry and chosen orientation are represented. No ILS, FD or AP flags.
export function deckScreens(){
 const make=()=>{
  const [ctx,map]=canvas(400,440)
  const material=new T.MeshBasicMaterial({map,toneMapped:false})
  return {ctx,map,material}
 }
 const flight=make(),nav=make()
 let stamp=''
 function update(p,pose,data,enabled,playing){
  const key=[enabled,playing?Math.round(p.t*20):p.t,pose.estimated].join('-')
  if(stamp===key)return
  stamp=key
  for(const screen of [flight,nav]){
   const c=screen.ctx
   if(!enabled)fill(c,0,0,400,440,'#0d171e')
   else if(screen===flight)flightDisplay(c,pose,p)
   else navigationDisplay(c,p,data.rows)
   fill(c,0,0,400,440,gradient(c,0,0,440,['#b8d2df37','#98c2df0c','#1826310a','#0f163237']))
   for(let y=1;y<440;y+=4)fill(c,0,y,400,1,'#010d1429')
   screen.map.needsUpdate=true
  }
 }
 return {flight:flight.material,nav:nav.material,update}
}
