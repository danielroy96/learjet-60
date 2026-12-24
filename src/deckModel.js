import * as T from 'three'
import {shapes,board} from './deckShapes.js'
import {material,palette,pileLayers} from './deckMaterials.js'
import {linkShaders,rest} from './readyShaders.js'
import {createWindowLight} from './deckLight.js'
import {mainPanel,lowerPanel,annunciatorPanel,breakerPanel,breakerArt,breakerAt,pedestalPanel,quadrantPanel,deviationCard,keypad} from './deckArt.js'
import {deckScreens} from './deckInstruments.js'
import {compassDrum,counterSheet,lampMap,movingParts,paintBay,paintLower,paintMain} from './deckLive.js'
import {breakers} from './deckBreakers.js'
import {main,lower,bay,pedestal,quadrant,mid,panelScale,pedestalScale} from './deckLayout.js'
import {text as write} from './deckCanvas.js'
import {cockpitSurface} from './jetFuselage.js'
import {range,V,mix} from './jetMesh.js'

// The deck and the aircraft use identical meter coordinates. A second depth
// pass lets the seals and knobs retain millimeter detail while the terrain
// camera operates in kilometers over a much larger depth range.
// `unit` is the length of a metre in the outer scene.
export function pilotCamera(camera,jet,head,unit=.001){
 const {eye,pitch,yaw,fov}=head
 camera.position.fromArray(eye).multiplyScalar(unit).applyQuaternion(jet.quaternion).add(jet.position)
 camera.rotation.set(pitch,-yaw,0,'YXZ')
 camera.quaternion.premultiply(jet.quaternion)
 camera.fov=fov
 camera.near=unit===1?.05:.001
 camera.far=320
 camera.updateProjectionMatrix()
 camera.updateMatrixWorld()
}

// Interior stations are measured from the joint between the instrument panel
// and the switch panel below it: x to starboard, y up, z towards the seats.
const face=-6.23
const P=(x,y,z)=>[x,y,face+z]
const lerp=(p,q,t)=>p.map((v,i)=>mix(v,q[i],t))
const ease=t=>t*t*(3-2*t)
const curveOf=points=>{
 const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)),false,'centripetal')
 return t=>curve.getPoint(Math.min(1,Math.max(0,t))).toArray()
}

// Half of the glareshield's edge. The brow over the annunciators steps down to
// a seam in front of each pilot, then a wing sweeps out and down to the wall.
const browPoints=[P(0,.409,.273),P(.12,.409,.273),P(.225,.408,.273),P(.248,.402,.277),P(.264,.380,.286),P(.281,.357,.298),P(.31,.346,.316),P(.355,.347,.339),P(.408,.354,.360)]
const wingPoints=[P(.408,.354,.360),P(.455,.342,.370),P(.505,.318,.377),P(.56,.276,.380),P(.61,.226,.377),P(.65,.182,.370),P(.684,.128,.363),P(.704,.090,.359)]
const brow=curveOf(browPoints),wing=curveOf(wingPoints)

function glareshield(shape,m){
 const {sheet,pipe}=shape
 const edge=main.edge.map(([px,py])=>P((mid-px)*panelScale,(690-py)*panelScale,.001)).reverse()
 const panelTop=curveOf(edge)
 const panelHeight=x=>{
  const i=Math.max(1,edge.findIndex(p=>p[0]>=x)),a=edge[i-1],b=edge[i]
  return mix(a[1],b[1],T.MathUtils.clamp((x-a[0])/(b[0]-a[0]),0,1))
 }
 for(const s of [-1,1]){
  const flip=([x,y,z])=>[s*x,y,z]
  for(const [line,from,to,count] of [[brow,0,.42,44],[wing,.42,.92,34]]){
   const crest=t=>flip(line(t))
   const outer=t=>{
    const u=mix(from,to,t),a=cockpitSurface(s,u,0,false,-.035),y=crest(t)[1]
    return [u?a[0]:0,Math.min(a[1]-.006,y+.01),a[2]]
   }
   // Upper surface, forward to the foot of the windshield. It stays level
   // until it has cleared the instruments at the top of the panel.
   const above=(t,v)=>{
    const p=lerp(crest(t),outer(t),v),z=p[2]-face,x=Math.abs(p[0])
    p[1]+=.030*Math.sin(Math.PI*v)*(1-.75*mix(from,to,t))+.0105*Math.min(1,v*30)
    const w=T.MathUtils.smoothstep(-z,-.36,-.21)*(1-T.MathUtils.smoothstep(-z,.02,.24))
    if(x<.66)p[1]=mix(p[1],Math.max(p[1],panelHeight(x)+.014),w)
    return p
   }
   sheet(count,30,above,m.hide)
   // Padded roll with a double line of stitches behind it.
   pipe(range(count,crest),.0125,m.hide,12,2)
   for(const v of [.040,.052])pipe(range(count*2,t=>{const p=above(t,v);p[1]+=.0006;return p}),.0007,m.stitch,4,2)
  }
  // A seam between the brow and the wing.
  {const [x,y,z]=wing(.002);shape.add(new T.TorusGeometry(.0127,.0014,6,28).rotateY(s*1.35).translate(s*x,y,z),m.black)}
  // The inner faces run from the edge down to the top of the panel.
  sheet(24,10,(t,v)=>{
   const a=flip(brow(.55+.45*t)),b=flip(panelTop(.21+.27*t))
   const p=lerp(a,b,v);p[1]-=.012*Math.sin(Math.PI*v);return p
  },m.hideSoft)
  sheet(40,14,(t,v)=>{
   const a=flip(wing(t)),b=flip(panelTop(.48+.22*t))
   const p=lerp(a,b,v),sag=Math.sin(Math.PI*v);p[0]+=s*.022*sag;p[1]+=.006*sag;return p
  },m.hideSoft)
  // Pen and chart pocket on the inner face.
  const lip=t=>{const a=flip(wing(.12+.42*t)),b=flip(panelTop(.52+.10*t));return lerp(a,b,.36+.10*Math.sin(Math.PI*t))}
  pipe(range(18,t=>{const p=lip(t);p[1]-=.004;p[2]+=.006;return p}),.0042,m.hide,8,2)
  sheet(18,6,(t,v)=>{const p=lip(t),a=flip(wing(.12+.42*t)),b=flip(panelTop(.52+.10*t)),q=lerp(a,b,.80);const r=lerp(p,q,v);r[2]+=.008*Math.cos(v*Math.PI/2);r[1]-=.002;return r},m.hide)
 }
 // Three pen loops outboard of each chart pocket.
 for(const s of [-1,1])for(let i=0;i<3;i++){
  const at=(t,v)=>{const a=wing(t),b=panelTop(.48+.22*t),p=lerp([s*a[0],a[1],a[2]],[s*b[0],b[1],b[2]],v);p[0]-=s*.004;p[2]+=.007;return p}
  const [from,middle,to]=[[.485,.36],[.445,.45],[.405,.54]].map(([t,v])=>at(t+.055*i,v+.035*i))
  pipe([from,middle,to],.0052,m.hide,10,4)
  for(const end of [from,to])shape.ball(...end,.0052,m.hide,1,1,1,10)
 }
 // Lip over the annunciator bay, and the shelf from the bay to the panel.
 sheet(30,3,(t,v)=>lerp(P(mix(-.240,.240,t),.398,.268),P(mix(-.236,.236,t),.404,.196),v),m.hideSoft)
 sheet(20,4,(t,v)=>lerp(P(mix(-.306,.306,t),.331,.219),P(mix(-.29,.29,t),.352,.002),v),m.black)
 for(let i=0;i<5;i++)shape.box(0,.334+i*.0035,face+.19-i*.036,.52,.004,.006,m.rubber)
}

function controls(b,m,live){
 const unit=b.scale
 // Selector pointers stay in one position. Their settings are not modeled.
 function knob(x,y,r=6.6,h=.0145,cap=m.knob){
  b.turned(x,y,[[r*1.3,0],[r*1.3,.0022],[r*1.06,.0034],[r,.004],[r*.93,h-.0016],[r*.80,h],[0,h]],cap,18)
  b.block(x,y-r*.42,r*.13,r*.66,h+.0004,{from:h-.0004,bevel:0,m:m.white})
 }
 function fluted(x,y,r,h,cap=m.knob){
  b.turned(x,y,[[r*1.22,0],[r*1.22,.002],[r,.003],[r,h-.001],[r*.88,h],[0,h]],cap,24)
  for(let i=0;i<14;i++){
   const a=i*Math.PI/7
   b.rod([x+r*Math.cos(a),y+r*Math.sin(a),.003],[x+r*.97*Math.cos(a),y+r*.97*Math.sin(a),h-.001],r*.085,cap,r*.07,5)
  }
 }
 // The lever itself moves. `name` is a switch in deckState, or its position.
 function toggle(x,y,name=0,cap,r=1){
  b.turned(x,y,[[4.6*r,0],[4.6*r,.0014],[3.9*r,.0018],[3.6*r,.0052],[2.6*r,.006],[0,.006]],m.steel,12)
  live.toggle(b,x,y,name,cap,r)
 }
 const cap=(x,y,w,h,d=.0035)=>b.block(x,y,w,h,d,{bevel:.7})
 const ring=(x,y,r,h=.0042,ringOf=m.black)=>b.turned(x,y,[[r+3.2,0],[r+3.0,h*.7],[r+1.6,h],[r+.2,h*.72],[r-.4,.0004]],ringOf,36)
 return {knob,fluted,toggle,cap,ring,unit}
}

function instrumentPanel(shape,m,light,screens,live,sheet,lit){
 const art=material(light,0xffffff,{map:mainPanel(),emissive:0xffffff,emissiveMap:lit.main.map,roughness:.6,surface:'wrinkle',env:.35})
 const b=board(shape,{scale:panelScale,anchor:[mid,690],origin:P(0,0,0),art:main.art,material:art})
 const {knob,fluted,toggle,cap,ring}=controls(b,m,live)
 const outline=[...main.edge,...main.edge.slice(0,-1).reverse().map(([x,y])=>[2*mid-x,y])]
 b.plate(outline,0,art,.02)
 const [fw,fh]=main.displayFrame,[gw,gh]=main.displayGlass
 for(const [x,y,kind] of main.displays){
  b.face(x,y-0,gw+3,gh+3,.0022,kind==='flight'?screens.flight:screens.nav)
  b.frame(x,y,fw,fh,gw+14,gh+12,.0085,{r:7,ir:9,bevel:1.6,sink:.002,m:m.slate})
  b.frame(x,y,gw+15,gh+13,gw,gh,.0062,{r:9,ir:6,bevel:2.4,sink:.002,m:m.black})
  for(const a of [-1,1])for(const c of [-1,1])b.turned(x+a*67.5,y+c*80,[[2.7,.0082],[2.5,.0093],[0,.0093]],m.steel,10)
  if(kind==='nav'){
   for(const a of [-1,1])for(let i=0;i<6;i++)b.block(x+a*67,y-48.5+i*19.2,6.6,4.4,.0105,{from:.008,bevel:.6,m:m.knob})
   for(let i=0;i<6;i++)b.block(x-43.7+i*17.5,y+77.4,4.4,6.6,.0105,{from:.008,bevel:.6,m:m.knob})
  }
 }
 instruments(b,m,live,sheet)
 for(const x of main.engine.columns)for(const [,y] of main.engine.rows)ring(x,y,main.engine.r-1.6)
 for(const [x,y] of main.angleOfAttack)ring(x,y,23)
 for(const [x,y] of main.trim)ring(x,y,14.8,.0036)
 for(const [x,y] of main.clocks){ring(x,y,24.4,.005);for(const s of [-1,1])b.block(x+s*11,y+14.5,9,4.4,.003,{bevel:.6,m:m.knob})}
 for(const [x,y,w,h] of main.reference)b.frame(x,y,w,h,w-5,h-5,.0022,{r:6,ir:4,bevel:.8,m:m.slate})
 for(const [x,y] of main.referenceKnobs)fluted(x,y,7.6,.017)
 for(const [x,y] of main.referenceKeys)cap(x,y,11,8,.0032)
 for(const [x,y] of main.controlKnobs)fluted(x,y,6.4,.014)
 for(const [x,y] of main.controlKnobs.filter((_,i)=>i%2===0))toggle(x+(x<mid?21:-21),y,0,null,.62)
 for(const [x,y,w,h] of main.indicators)cap(x,y,w-1,h-1,.004)
 for(const [x,y] of main.warnings)cap(x,y,17,18,.0045)
 {
  // Integrated standby instrument, radio tuning units and the round display.
  const [x,y,w,h]=main.standby
  b.frame(x,y,w,h,58,60,.009,{r:4,ir:3,bevel:1.6,m:m.black});b.face(x,y,59,61,.004,screens.standby)
  fluted(x+30.5,y+32.5,5.6,.019)
  const [rx,ry,rw,rh]=main.round
  b.frame(rx,ry,rw,rh,62,62,.0062,{r:8,ir:30.8,bevel:1.4,m:m.black});b.face(rx,ry,62,62,.0034,screens.sensor)
  for(const a of [-1,1])for(const c of [-1,1])b.turned(rx+a*32,ry+c*32,[[3,.006],[2.8,.0072],[0,.0072]],m.steel,10)
  const [sx,sy,sw,sh]=main.selcal
  b.frame(sx,sy,sw,sh,sw-6,sh-6,.0032,{r:6,ir:4,bevel:.9,m:m.slate})
  for(let i=0;i<4;i++)cap(sx-24+i*16,sy+2,14,13.5,.004)
 }
 {
  const [x,y,w,h]=main.fuel
  const eight=(w,h,k)=>[[x-w/2+k,y+h/2],[x+w/2-k,y+h/2],[x+w/2,y+h/2-k],[x+w/2,y-h/2+k],[x+w/2-k,y-h/2],[x-w/2+k,y-h/2],[x-w/2,y-h/2+k],[x-w/2,y+h/2-k]]
  b.plate(eight(w-2,h-3,9),.0026,art,.0026)
 }
 const [rw,rh]=main.radio
 for(const [i,[x,y]] of main.radios.entries()){
  b.frame(x,y,rw,rh,rw-7,rh-7,.0052,{r:6,ir:4,bevel:1.2,m:m.slate})
  b.frame(x-8.5,y,68,67,60,59,.0062,{r:4,ir:2,bevel:1.2,m:m.black});b.face(x-8.5,y,61,60,.0026,i?screens.radio2:screens.radio1)
  for(let i=0;i<4;i++)cap(x-46,y-24+i*16,8.6,8,.0044)
  for(let i=0;i<3;i++)fluted(x+38,y-29+i*14.5,4.8,.013,m.lever)
  fluted(x+36,y+23,10.5,.021,m.lever)
 }
 {
  const [x,y]=main.test;fluted(x,y+3,9.6,.012);b.block(x,y+3,4.4,19,.021,{from:.011,bevel:1,m:m.knob})
  const [gx,gy]=main.gear
  for(const [a,c] of [[-10,-11],[-19,9],[1,9]])for(const d of [-4.5,4.5])cap(gx+a,gy+c+d,17,8.4,.0042)
  // The gear lever has a wheel-shaped grip.
  live.part(part=>{
   const q=at=>b.at(gx+27,gy+2+at,.026)
   part.rod(b.at(gx+20,gy+2,.001),b.at(gx+27,gy+2,.021),2.1*b.scale,m.steel)
   part.rod(q(-16),q(16),.0098,m.white,.0098,24)
   for(const t of [.2,.5,.8])part.rod(lerp(q(-16),q(16),t-.02),lerp(q(-16),q(16),t+.02),.0101,m.lever,.0101,24)
  },({s})=>s.gearLever?0:1,(group,up)=>group.position.y=mix(-7,9,up)*b.scale)
  for(const [tx,ty,w,h] of main.tapes)b.frame(tx,ty,w,h,19,43,.0036,{r:3,ir:1.2,bevel:.9,m:m.slate})
  const [cx,cy,cw,ch]=main.cabin
  b.frame(cx,cy,cw-24,ch-3,84,45,.0052,{r:13,ir:11,bevel:1.2,m:m.black})
  const [ex,ey,ew,eh]=main.power
  b.frame(ex,ey,ew,eh,ew-7,eh-6,.0042,{r:9,ir:7,bevel:1,m:m.black})
 }
 main.audio.forEach(([x,y],s)=>{
  b.block(x,y,...main.audioFrame,.0016,{r:4,bevel:.6})
  for(const [dx,dy] of main.audioKnobs)knob(x+dx,y+dy,4.5,.0125)
  main.audioSwitches.forEach(([dx,dy],i)=>toggle(x+dx,y+dy,i?-1:0,null,.72))
  main.audioSelect.forEach(([dx,dy,r])=>{fluted(x+dx,y+dy,r,.009);b.block(x+dx,y+dy,r*.5,r*1.9,.0165,{from:.008,bevel:r*.1,m:m.knob})})
  const [ax,ay]=main.reversion[s]
  for(let i=0;i<8;i++)cap(ax-27.5+(i%4)*18,ay+(i<4?-9:9.5),16.5,16.5,.0046)
  toggle(main.pedals[s][0],main.pedals[s][1]+9,0,null,.9)
 })

 // Canted switch panel along the lower edge.
 const tilt=20*Math.PI/180
 const lowerArt=material(light,0xffffff,{map:lowerPanel(),emissive:0xffffff,emissiveMap:lit.lower.map,roughness:.6,surface:'wrinkle',env:.35})
 const l=board(shape,{scale:panelScale,anchor:[mid,690],origin:P(0,-.0015,.002),up:[0,Math.cos(tilt),-Math.sin(tilt)],art:lower.art,material:lowerArt})
 const c=controls(l,m,live)
 l.plate([[309,771],[1751,771],[1751,690],[309,690]],0,lowerArt,.018)
 for(const [x,y] of lower.knobs)c.knob(x,y,6.2,.0145)
 for(const [x,y] of lower.large){c.fluted(x,y,11,.010);l.block(x,y,5.4,21,.019,{from:.009,bevel:1.1,m:m.knob})}
 for(const [x,y] of lower.small)c.knob(x,y,6,.012)
 for(const [x,y,name,,,kind] of lower.toggles)c.toggle(x,y,name,kind)
 // Pointers of the three vertical gauges, as heights on their scales.
 const mark=([x,y],dx,read)=>live.marker(l,x+dx,view=>y+21-42*read(view.s),2.4,.0016,-1)
 live.needle(l,...lower.altitude,20,'landing',()=>0)
 mark(lower.wingTemp,2.6,s=>s.wingTemp);mark(lower.oxygen,-1.4,()=>.84);mark(lower.pressure,-5.4,()=>.66);mark(lower.pressure,2.6,()=>.70)
 for(const [x,y] of lower.buttons)l.turned(x,y,[[5.6,0],[5.4,.0018],[4.2,.0024],[4.1,.0072],[3.4,.0078],[0,.0078]],m.knob,16)
 c.ring(...lower.altitude,24,.006);c.knob(lower.altitude[0]-24,lower.altitude[1]+22,5.6,.011)
 c.cap(...lower.fault,17,16,.005)
 l.frame(...lower.dump,20,19,15,14,.0085,{r:2,ir:1.4,bevel:1,m:m.red});c.cap(...lower.dump,14.5,13.5,.0045)
 for(const [p,w] of [[lower.wingTemp,25],[lower.oxygen,22],[lower.pressure,28]])l.frame(...p,w+4,53,w-1,48,.0036,{r:2,ir:1.2,bevel:1,m:m.slateDark})

 // Annunciators and the flight control panel under the brow.
 const lean=15*Math.PI/180
 const bayArt=material(light,0xffffff,{map:annunciatorPanel(),emissive:0xffffff,emissiveMap:lit.bay.map,roughness:.5,env:.35})
 const a=board(shape,{scale:panelScale,anchor:[mid,354],origin:P(0,.331,.2205),up:[0,Math.cos(lean),-Math.sin(lean)],art:bay.art,material:bayArt})
 const k=controls(a,m,live)
 a.plate([[734,355],[1326,355],[1326,327],[1290,323],[1262,285],[798,285],[770,323],[734,327]],0,bayArt,.012)
 const [cw,ch]=bay.cap
 for(const y of bay.rows)for(const x of bay.columns)k.cap(x,y,cw,ch,.0032)
 for(const x of [...bay.left,...bay.right])for(const y of bay.blockRows)k.cap(x,y,cw,ch,.0032)
 a.block(...bay.plate,.004,{r:1.5,bevel:.7})
 const key=(x,y)=>a.block(x,y,11.4,8.4,.0078,{from:.004,bevel:.7})
 for(const x of [...bay.keys,...bay.keysRight])for(const y of bay.keyRows)key(x,y)
 for(const x of bay.centreKeys)key(x,bay.keyRows[1])
 for(const [x,y] of bay.handles)a.block(x,y,50,16.6,.021,{r:4,bevel:1.6})
 for(const [x,y] of bay.bottles)k.cap(x,y,20,14,.005)
 for(const [x,y] of bay.tests)a.turned(x,y,[[5.6,0],[5.2,.002],[3.6,.0024],[3.5,.007],[0,.007]],m.knob,14)
}

// Needles, counters and glass of the round instruments.
function instruments(b,m,live,sheet){
 const {r}=main.engine,pane=(x,y,radius,depth=.0040)=>b.turned(x,y,[[radius,depth],[0,depth]],m.pane,28)
 const engine={N1:['n1',1],ITT:['itt',0],N2:['n2',1],FF:['flow',0]}
 main.engine.columns.forEach((x,i)=>{
  for(const [name,y] of main.engine.rows){
   pane(x,y,r-1.8)
   if(name==='OIL'){
    live.needle(b,x,y,(r-3)*.92,'oil',({s})=>s.engine.oil[i]);live.needle(b,x,y,(r-3)*.92,'pressure',({s})=>s.engine.pressure[i],.0031)
    continue
   }
   const [key,places]=engine[name],value=({s})=>s.engine[key][i]
   live.needle(b,x,y,r-3,key,value)
   b.face(x,y+12.8,18.6,7.2,.0012,sheet.material,sheet.add(18.6,7.2,view=>key==='flow'?(value(view)/1000).toFixed(2):value(view).toFixed(places),(c,v)=>write(c,17.6,3.9,v,7,'#e8f4ec','right')))
  }
 })
 main.angleOfAttack.forEach(([x,y])=>{live.needle(b,x,y,20,'attack',({s})=>s.attack);pane(x,y,22.6)})
 for(const [x,y,name] of main.trim){
  const key={PITCH:'pitch',AIL:'roll',RUD:'yaw'}[name]
  live.needle(b,x,y,12.6,key,({s})=>s.trim[key]);pane(x,y,14.6,.0034)
 }
 for(const [x,y] of main.clocks){
  // Hours and minutes UTC, with a colon that beats once a second.
  b.face(x,y-2.5,38,15,.0012,sheet.material,sheet.add(38,15,({p,beat})=>(p?new Date(p.t*1000).toISOString().slice(11,16):'00:00').replace(':',beat?':':' '),(c,v)=>write(c,19,8.2,v,12.5,'#ff7440')))
 }
 {
  const [x,y]=main.fuel,cell=(dx,dy,w,h,size,read)=>b.face(x+dx,y+dy,w,h,.0032,sheet.material,sheet.add(w,h,({s})=>read(s.fuel),(c,v)=>write(c,w/2,h/2+.3,v,size,'#ff7c46')))
  cell(0,-8.25,21.4,7,6.6,f=>f.total);cell(-21.5,1,18.4,7.4,6.6,f=>f.left);cell(21.5,1,18.4,7.4,6.6,f=>f.right);cell(0,6,17.4,6.4,6,f=>f.fuselage)
 }
 {
  const [x,y]=main.power
  for(let j=0;j<3;j++)for(const a of [0,1])b.face(x+(a?20:-20),y-10+j*9.6,21.4,7.6,.0014,sheet.material,
   sheet.add(21.4,7.6,({s})=>j===0?s.power.ac[a]:j===1?s.power.volts[a].toFixed(1):s.power.amps[a],(c,v)=>write(c,20,4.1,v,7,'#eaf3a4','right')))
 }
 {
  const [x,y]=main.cabin
  live.needle(b,x-21,y+1,14.5,'cabinAltitude',({s})=>s.cabin.altitude);live.needle(b,x+21,y+1,14.5,'cabinRate',({s})=>s.cabin.rate)
  b.face(x,y-16,13.4,7.4,.0014,sheet.material,sheet.add(13.4,7.4,({s})=>s.cabin.difference.toFixed(1),(c,v)=>write(c,6.7,4,v,6.6,'#e8f4ec')))
  pane(x-21,y+1,17);pane(x+21,y+1,17)
 }
 const [[sx,sy],[fx,fy]]=main.tapes
 live.marker(b,sx+7,()=>sy-16,3)
 live.marker(b,fx+7,({s})=>fy+[[0,-16],[8,-5]].reduce(([a,p],[c,q])=>[s.flaps,p+(q-p)*s.flaps/8])[1],3)
}

function controlColumns(shape,m){
 const {box,rod,ball,pipe}=shape
 for(const side of [-1,1]){
  const cx=side*.395
  // The column leans forward to the floor.
  rod(P(cx,-.70,-.045),P(cx,.028,.176),.043,m.rubber,.036,28)
  rod(P(cx,-.70,-.045),P(cx,-.60,-.015),.075,m.black,.05,24)
  box(cx,.040,face+.196,.104,.078,.062,m.grip,.022,-.15)
  rod(P(cx,.040,.196),P(cx,.046,.245),.031,m.black,.029,20)
  // Chart holder with a lamp housing along its upper edge.
  box(cx,.047,face+.262,.108,.104,.010,m.board,.0035,-.08)
  rod(P(cx-.060,.101,.268),P(cx+.060,.101,.268),.0118,m.grip,.0118,20)
  // The bracket above it narrows towards the knob that clamps the chart.
  const bracket=new T.Shape([[-.058,0],[.058,0],[.054,.008],[.015,.031],[-.015,.031],[-.054,.008]].map(p=>new T.Vector2(...p)))
  shape.add(new T.ExtrudeGeometry(bracket,{depth:.018,bevelSize:.0025,bevelThickness:.0025,bevelSegments:3}).rotateX(-.1).translate(cx,.106,face+.242),m.grip)
  rod(P(cx,.121,.262),P(cx,.121,.281),.0085,m.knob,.0075,16)
  for(const s of [-1,1])rod(P(cx+s*.044,.008,.266),P(cx+s*.044,.008,.2695),.0026,m.steel,.0026,10)
  rod(P(cx+.056,.004,.264),P(cx+.056,.092,.266),.0022,m.steel,.0022,8)
  for(const s of [-1,1]){
   const at=(dx,y,z)=>P(cx+s*dx,y,z),outboard=s===side
   // Each horn leaves the hub low, turns up and leans back to the grip.
   pipe([at(.040,.022,.212),at(.078,.010,.222),at(.112,.010,.236),at(.134,.030,.246),at(.139,.064,.252),at(.136,.096,.258),at(.122,.124,.262)],
    t=>.0150+.0022*Math.sin(t*Math.PI)+.0022*Math.max(0,t-.6),m.grip,16,6)
   pipe([at(.128,.114,.259),at(.112,.139,.258),at(.088,.146,.250),at(.064,.136,.238)],t=>.0185-.0065*t,m.grip,14,6)
   ball(...at(.066,.137,.239),.0118,m.grip)
   // Finger rests on the inner side of each grip.
   for(let i=0;i<4;i++)ball(...at(.1235,.046+i*.0135,.251),.0066,m.grip,1.1,.82,1,10)
   if(outboard){
    // Pitch and roll trim switch with the red master switch button.
    rod(at(.124,.136,.268),at(.149,.141,.282),.0135,m.knob,.0115,18)
    rod(at(.147,.1405,.281),at(.1525,.1415,.284),.0122,m.steel,.0112,24)
    ball(...at(.1535,.1418,.2845),.0080,m.knob)
    rod(at(.139,.104,.266),at(.141,.104,.2795),.0088,m.black,.0082,18)
    rod(at(.141,.104,.279),at(.1415,.104,.2835),.0058,m.red,.0052,16)
   }else{
    box(cx+s*.121,.138,face+.272,.030,.032,.018,m.grip,.007,-.25)
    rod(at(.121,.139,.279),at(.121,.141,.288),.0074,m.knob,.0066,16)
    box(cx+s*.128,.106,face+.268,.024,.026,.018,m.grip,.006,-.2)
    rod(at(.128,.106,.275),at(.128,.107,.284),.0066,m.knob,.006,16)
   }
  }
  // Hand microphone, its holder and a coiled cord on the inboard side.
  const mx=cx-side*.052
  box(mx,-.118,face+.176,.056,.092,.020,m.black,.006,-.28)
  box(mx,-.130,face+.202,.050,.062,.034,m.rubber,.009,-.22)
  box(mx,-.176,face+.196,.060,.030,.052,m.black,.010,-.18)
  for(let i=0;i<4;i++)box(mx-.006+i*.005,-.128,face+.2205,.0018,.018,.001,m.void,0,-.22,0,.6)
  pipe(range(150,t=>{
   const a=t*Math.PI*2*19,hang=.020*Math.sin(Math.PI*t)
   return [mx-side*.010+.0065*Math.cos(a),mix(-.196,-.47,t),face+mix(.186,.10,t)+hang+.0065*Math.sin(a)]
  }),.0021,m.rubber,5,2)
 }
}

function prism(shape,profile,half,m){
 // profile: [y,z] pairs around the section, z from the panel face.
 const outline=profile.map(([y,z])=>new T.Vector2(z,y))
 const g=new T.ExtrudeGeometry(new T.Shape(outline),{depth:2*half,bevelEnabled:false})
 // Shape x becomes aft and shape y becomes up.
 g.applyMatrix4(new T.Matrix4().makeBasis(V(0,0,1),V(0,1,0),V(-1,0,0)).setPosition(half,0,face))
 shape.add(g,m)
}

function centrePedestal(shape,m,light,screens,live,sheet){
 const {rod,box}=shape
 const k=pedestalScale
 // Section through the pedestal, from the quadrant to the rear console.
 const lowerLean=7*Math.PI/180,upperLean=30*Math.PI/180
 const foot=[-.287,.236],knee=[foot[0]+179*k*Math.cos(lowerLean),foot[1]-179*k*Math.sin(lowerLean)]
 const head=[knee[0]+112*k*Math.cos(upperLean),knee[1]-112*k*Math.sin(upperLean)]
 const console0=[-.290,.228],console1=[-.335,.311]
 const console2=[console1[0]-257*k*Math.sin(.305),console1[1]+257*k*Math.cos(.305)]
 const console3=[console2[0]-184*k*Math.sin(.17),console2[1]+184*k*Math.cos(.17)]
 const under=([y,z],d=.0012)=>[y-d,z-d]
 prism(shape,[under(head),under(knee),under(foot),[-.70,foot[1]],[-.70,-.10],[-.16,-.10],[head[0]-.002,.06]],97*k,m.slate)
 prism(shape,[under(console0),under(console1),under(console2),under(console3),[console3[0]-.01,console3[1]+.012],[-.70,console3[1]+.012],[-.70,.19],[-.30,.19]],181*k,m.slateDark)
 // Quadrant faces. The upper one leans forward with the lever travel.
 const face1=material(light,0xffffff,{map:quadrantPanel(),roughness:.52,surface:'wrinkle',env:.5})
 const q=board(shape,{scale:k,anchor:[428,612],origin:P(0,...foot),up:[0,Math.cos(lowerLean),-Math.sin(lowerLean)],art:quadrant.art,material:face1})
 const u=board(shape,{scale:k,anchor:[428,433],origin:P(0,...knee),up:[0,Math.cos(upperLean),-Math.sin(upperLean)],art:quadrant.art,material:face1})
 q.plate([[331.5,611],[524.5,611],[524.5,433],[331.5,433]],0)
 u.plate([[331.5,433],[524.5,433],[524.5,321],[331.5,321]],0)
 const cu=controls(u,m,live)
 // Thrust levers turn about an axis below the quadrant. They are built at idle.
 const pivot=V(...u.at(428,365,-.16))
 live.part(part=>{
  const {rod}=part
  for(const s of [-1,1]){
   const arm=428+s*25.5,from=u.at(arm,392,-.02),grip=u.at(arm,394,.047)
   rod(from,grip,.0062,m.steel,.0062,12)
   const c=V(...grip),up=V(...u.at(arm,294,.047)).sub(c)
   const across=(x,p=c)=>[x,p.y,p.z]
   rod(across(s*.0035),across(s*.0135),.0205,m.lever,.0205,30)
   rod(across(s*.0135),across(s*.0285),.0192,m.steel,.0192,30)
   rod(across(s*.0285),across(s*.0610),.0205,m.lever,.0205,30)
   rod(across(s*.0610),across(s*.0625),.0205,m.lever,.0185,30)
   // Reverser levers ride on the front of the thrust levers.
   const top=c.clone().addScaledVector(up,1.0).add(V(0,.004,-.012))
   part.pipe([[s*.021,c.y+.004,c.z+.017],[s*.021,mix(c.y,top.y,.4),mix(c.z,top.z,.4)+.014],[s*.021,top.y,top.z+.004]],.0045,m.steel,8,4)
   rod(across(s*.004,top),across(s*.050,top),.0118,m.lever,.0118,26)
   rod(across(s*.0215,top),across(s*.0225,top),.0121,m.slateDark,.0121,26)
  }
 },({s})=>s.thrust,(group,at)=>{
  group.rotation.x=-.256*at
  group.position.copy(pivot).sub(pivot.clone().applyEuler(group.rotation))
 })
 for(const s of [-1,1]){
  // Fresh air outlets beside the quadrant.
  const vent=[s*.112,-.262,face+.247],axis=[0,.55,.835]
  const along=d=>vent.map((v,i)=>v+axis[i]*d)
  rod(along(-.05),along(.012),.031,m.black,.030,28)
  rod(along(.011),along(.0165),.030,m.knob,.0265,28)
  rod(along(.0166),along(.0168),.022,m.void,.022,24)
  rod(along(.0166),along(.0210),.0085,m.knob,.0075,16)
 }
 // Spoiler lever in the retracted position.
 const slot=u.at(357.5,328,0),paddle=u.at(349,262,.026)
 rod(slot,paddle,.0034,m.steel,.0034,10)
 box(paddle[0]-.008,paddle[1]+.002,paddle[2],.030,.064,.0095,m.spoiler,.0042,-.45,0,.62)
 u.block(490,338,32,36,.0008,{bevel:.2,m:m.black});cu.toggle(490,338,'apr')
 // Emergency brake, engine synchronizer, parking brake and flap selector.
 u.block(350.6,407,14,28,.021,{r:2.4,bevel:2,m:m.red})
 q.polygon([q.corners(421,486,72,78,0),[[385,525,.009],[457,525,.009],[457,447,.022],[385,447,.022]].map(p=>[...p]),[[387,523,.0095],[455,523,.0095],[455,449,.0225],[387,449,.0225]]])
 for(const x of [409,433])q.rod([x,469,.017],[x,471,.030],1.5,m.steel,2.2)
 q.block(426,536.5,78,25,.024,{r:3,bevel:1.4,from:.010});q.rod([426,546,.001],[426,540,.016],10,m.knob)
 const notch=V(...q.at(494,499,0)).sub(V(...q.at(494,461,0)))
 live.part(({rod})=>{
  const flap=q.at(494,462,.030)
  rod(q.at(494,474,-.004),q.at(494,464,.030),4.2*k,m.steel)
  rod([flap[0]-.0205,flap[1],flap[2]],[flap[0]+.0205,flap[1],flap[2]],.0128,m.chrome,.0128,28)
  for(let i=0;i<9;i++){const a=i*Math.PI*2/9;rod([flap[0]-.0205,flap[1]+.0125*Math.cos(a),flap[2]+.0125*Math.sin(a)],[flap[0]+.0205,flap[1]+.0125*Math.cos(a),flap[2]+.0125*Math.sin(a)],.0014,m.steel,.0014,6)}
 },({s})=>s.flapLever/8,(group,at)=>group.position.copy(notch).multiplyScalar(at))

 // Rear console, folded along two lines across the same artwork.
 const art=material(light,0xffffff,{map:pedestalPanel(),roughness:.58,surface:'wrinkle',env:.4})
 const facet=(y0,y1,[ya,za],[yb,zb])=>board(shape,{scale:k,anchor:[431,y1],origin:P(0,yb,zb),up:[0,ya-yb,za-zb],art:pedestal.art,material:art})
 const a=facet(607,721,console0,console1),b=facet(721,978,console1,console2),d=facet(978,1162,console2,console3)
 a.plate([[250,721],[612,721],[612,628],[606,614],[592,607],[270,607],[256,614],[250,628]],0,art,.004)
 b.plate([[250,978],[612,978],[612,721],[250,721]],0);d.plate([[250,1162],[612,1162],[612,978],[250,978]],0,art,.004)
 const cd=controls(d,m,live)
 a.block(423,682,214,42,.0045,{r:4,bevel:1})
 for(const [x,y] of pedestal.knobs)a.turned(x,y,[[8.4,.0045],[8.2,.012],[7.4,.0125],[7.2,.026],[6.2,.0275],[0,.0275]],m.knob,20)
 for(const [x,y,w,h] of pedestal.keys)a.block(x,y,w,h,.0068,{bevel:1.4})
 {
  const [x,y]=pedestal.joystick
  a.turned(x,y,[[9.5,.0045],[8,.009],[4.4,.0125],[0,.0125]],m.rubber,18);a.rod([x,y,.010],[x,y,.030],2,m.knob,3.6)
  a.turned(...pedestal.jack,[[10,0],[10,.004],[8,.0062],[4.4,.0062],[4,.001],[0,.001]],m.steel,22)
 }
 const [w,h]=pedestal.cduFrame,[sw,sh]=pedestal.screen
 for(const [x,y] of pedestal.cdu){
  b.block(x,y,w-1.5,h-1.5,.0032,{r:2,bevel:.8})
  b.frame(x,y+pedestal.screenAt,sw+12,sh+10,sw,sh,.0062,{r:6,ir:4,bevel:1.6,from:.003,sink:.0033,m:m.slateDark})
  b.face(x,y+pedestal.screenAt,sw+1,sh+1,.0036,screens.unit)
  for(const s of [-1,1])for(let i=0;i<5;i++)b.block(x+s*76,y-96+i*16.4,12,8.4,.0066,{from:.003,bevel:1})
  for(const [dx,dy,kw,kh] of keypad())b.block(x+dx,y+dy,kw,kh,.0062,{from:.003,bevel:1.2})
 }
 for(const [x,y] of pedestal.selector){d.turned(x,y,[[9.4,0],[9,.004],[7.4,.005],[7,.018],[6,.0195],[0,.0195]],m.knob,20);d.turned(x,y,[[4.4,.0195],[4,.026],[0,.026]],m.knob,16)}
 for(const x of [341,523])for(let i=0;i<6;i++)d.block(x-46+i*18.4,997,15,14,.005,{bevel:1.2})
 pedestal.trims.forEach(([x,y],i)=>cd.toggle(x,y,i?0:1,null,1.35))
 d.face(307,1089,77,13,.0006,sheet.material,sheet.add(40,7,()=>'8891.0 USB',(c,v)=>write(c,20,3.8,v,5.8,'#ff7440')))
 d.turned(...pedestal.rudder,[[10,0],[9.6,.004],[0,.004]],m.knob,20);d.block(pedestal.rudder[0],pedestal.rudder[1],7,22,.020,{from:.003,r:2,bevel:1.4,m:m.knob})
 for(const [x,y] of pedestal.radioKnobs)cd.knob(x,y,5.4,.013)
 cd.fluted(...pedestal.brief,9.6,.013)
 for(const [x,y] of [[484,1058],[562,1058],[523,1058],[465,1074],[581,1074],[501,1100],[545,1100],[499,1130],[523,1130],[547,1130],[462,1106],[584,1106]])d.block(x,y,19.5,18,.0048,{bevel:1.2})
 // Padded rest behind the console.
 box(0,console3[0]-.012,face+console3[1]+.125,.27,.050,.21,m.hide,.022,.06)
 prism(shape,[[console3[0]-.03,console3[1]+.01],[console3[0]-.045,console3[1]+.23],[-.70,console3[1]+.23],[-.70,console3[1]+.01]],.128,m.black)
}

function breakerPanels(shape,m,light){
 const {rod,pipe,box,sheet}=shape
 const scale=.00035
 for(const s of [-1,1]){
  const flip=([x,y,z])=>P(s*x,y,z)
  // Front corners from the photographs. The panel falls towards the rear.
  const aft=V(.055,-.34,.94).normalize(),up=V(.12,.259,.055)
  up.addScaledVector(aft,-up.dot(aft)).normalize()
  const dir=v=>[s*v.x,v.y,v.z]
  const art=material(light,0xffffff,{map:breakerPanel(s),roughness:.58,surface:'wrinkle',env:.35})
  const [,,w,h]=breakerArt
  const b=board(shape,{scale,anchor:[s>0?0:w,0],origin:flip([.742,-.012,.205]),right:dir(aft).map(v=>v*s),up:dir(up),art:breakerArt,material:art})
  b.plate([[4,h],[w-4,h],[w,h-4],[w,4],[w-4,0],[4,0],[0,4],[0,h-4]],0,art,.030)
  breakers[s>0?'right':'left'].forEach((row,j)=>row.forEach(({kind},i)=>{
   if(kind==='blank')return
   const [x0,y]=breakerAt(j,i),x=s>0?x0:w-x0
   b.turned(x,y,[[12.5,0],[12.5,.0026],[10.5,.0032],[10.2,.0084],[8.6,.0096],[0,.0096]],m.knob,10)
  }))
  if(s>0){
   // Speaker, warning horn and a small panel on the starboard side.
   for(const x of [250,430,620]){
    b.turned(x,78,[[50,0],[49,.004],[42,.005],[39,.0015],[0,.0015]],m.black,28)
    for(const r of [30,20,10])b.turned(x,78,[[r+3,.0015],[r+2,.0035],[r-2,.0035],[r-3,.0015]],m.steel,24)
   }
   b.block(930,78,210,92,.006,{bevel:3,m:m.slateDark});b.block(930,58,86,34,.0085,{from:.005,bevel:2,m:m.white});b.turned(860,98,[[13,.006],[12,.013],[0,.013]],m.red,14);b.turned(1000,98,[[13,.006],[12,.013],[0,.013]],m.red,14)
  }
  const low=(t,d=0)=>b.at(s>0?t*w:w-t*w,h,-.004-d)
  sheet(10,3,(t,v)=>{const p=low(t);return [mix(p[0],s*.66,v),mix(p[1],-.70,v),p[2]]},m.void)
  // Closing face between the panel and the side of the instrument panel.
  const f0=b.at(s>0?0:w,0,-.03),f1=b.at(s>0?0:w,h,-.03)
  sheet(2,2,(u,v)=>{const p=lerp(f0,f1,v);return [p[0]+s*.12*u*(1+v),p[1]-.02*u,p[2]-.01*u]},m.void)
  // Cup holder with a bright rim ahead of the panel.
  const cup=P(s*.690,-.090,.135),axis=[-s*.10,1,.16]
  const along=d=>cup.map((v,i)=>v+axis[i]*d)
  rod(along(-.078),along(0),.038,m.black,.043,28,true);rod(along(-.079),along(-.074),.038,m.void,.038,24)
  shape.add(new T.TorusGeometry(.0432,.0030,8,36).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,0,1),V(...axis).normalize())).translate(...cup),m.chrome)
  box(s*.752,-.13,face+.135,.075,.09,.075,m.black,.012)
  // Map light on a flexible stalk along the side rail.
  rod(P(s*.752,.128,.170),P(s*.744,.108,.206),.017,m.black,.014,18)
  rod(P(s*.744,.108,.206),P(s*.743,.098,.222),.0205,m.black,.0205,18)
  pipe([P(s*.744,.102,.216),P(s*.752,.086,.262),P(s*.764,.074,.315),P(s*.772,.067,.368)],.0052,m.rubber,10,8)
  box(s*.776,.062,face+.408,.026,.024,.084,m.black,.007,.08,-s*.12)
 }
}

function footwells(shape,m){
 const {box,rod,sheet}=shape
 box(0,-.715,face+.62,1.9,.03,2.3,m.carpet)
 box(0,-.36,face-.48,1.42,.92,.03,m.void);box(0,-.45,face-.47,1.9,.62,.03,m.void)
 // The shadowed structure behind and below the panel.
 box(0,.02,face-.27,1.50,.16,.42,m.void)
 for(const s of [-1,1]){
  box(s*.13,-.44,face-.17,.012,.56,.60,m.void)
  sheet(8,6,(u,v)=>P(s*mix(.86,.78,ease(v)),mix(-.10,-.70,v),mix(-.48,1.7,u)),m.void)
  for(const x of [.262,.530]){
   const px=s*x
   // Ribbed rudder pedals hang from arms below the panel.
   box(px,-.262,face-.085,.122,.082,.018,m.rubber,.006,-.42)
   for(let i=0;i<4;i++)box(px,-.236-i*.017,face-.067-i*.0072,.116,.006,.007,m.black,.002,-.42)
   box(px,-.306,face-.062,.128,.017,.030,m.black,.005,-.42)
   for(const a of [-1,1])rod([px+a*.044,-.235,face-.10],[px+a*.044,-.06,face-.20],.0085,m.black,.0085,10)
   box(px,-.690,face+.03,.14,.012,.40,m.rubber,.004)
  }
 }
}

function seats(shape,m){
 const {pad,box,rod,sheet}=shape
 // Webbing: a flat strip along a curve, widened across the given direction.
 const strap=(points,across,width)=>{
  // It presses into the pile, so it lies a little above the pad itself.
  const line=curveOf(points.map(p=>P(...p))),k=width/2/Math.hypot(...across)
  sheet(4,36,(u,t)=>{const q=line(t),r=line(t+(t<1?.02:-.02)).map((v,i)=>(v-q[i])*(t<1?1:-1)),n=V(...r).cross(V(...across)).normalize()
   if(n.z*.7-n.y>0)n.negate()
   return q.map((v,i)=>v+across[i]*k*(2*u-1)+n.getComponent(i)*.0125)},m.belt)
 }
 for(const s of [-1,1]){
  const cx=s*.386
  // Two thigh pads ahead of the main cushion leave room for the column.
  for(const a of [-1,1])pad(cx+a*.149,-.300,face+.325,.146,.125,.290,.055,m.wool,{tilt:.10,detail:26})
  pad(cx,-.312,face+.610,.446,.125,.440,.058,m.wool,{tilt:.02,detail:26})
  box(cx,-.405,face+.545,.420,.115,.560,m.hideSoft,.035,.03)
  box(cx,-.575,face+.600,.330,.26,.420,m.void,.02)
  for(const a of [-1,1])box(cx+a*.17,-.690,face+.62,.030,.022,.80,m.steel,.006)
  pad(cx,.075,face+.965,.446,.680,.120,.056,m.wool,{tilt:.17,detail:26})
  box(cx,.065,face+1.020,.420,.68,.09,m.hide,.035,.17)
  pad(cx,.505,face+1.050,.290,.185,.105,.048,m.wool,{tilt:.12,detail:26})
  // Harness over the back and across the cushion.
  const front=y=>.965+(y-.075)*Math.tan(.17)-.070
  for(const a of [-1,1]){
   strap([[cx+a*.050,.405,front(.405)+.012],[cx+a*.075,.30,front(.30)],[cx+a*.098,.10,front(.10)],[cx+a*.098,-.10,front(-.10)],[cx+a*.075,-.215,front(-.20)-.012],[cx+a*.030,-.240,.80]],[1,0,0],.044)
   strap([[cx+a*.226,-.275,.86],[cx+a*.205,-.243,.83],[cx+a*.13,-.239,.79],[cx+a*.03,-.236,.755]],[a*.42,0,.9],.044)
  }
  rod(P(cx,-.232,.768),P(cx,-.210,.768),.027,m.steel,.025,24)
  rod(P(cx,-.210,.768),P(cx,-.207,.768),.017,m.black,.016,20)
  // Inboard armrest, folded back.
  box(cx-s*.250,-.02,face+.930,.040,.30,.055,m.hide,.018,.17)
 }
}

function windowFrames(shape,m){
 const {pipe,sheet,rod,box}=shape
 // Lower edge of the padded trim over the windshield, then the curtain rail.
 // Both follow the photographs. The headliner rises behind the rail.
 const lipLine=curveOf([P(0,.617,.300),P(.12,.620,.300),P(.235,.621,.308),P(.345,.616,.332),P(.44,.607,.370),P(.56,.588,.436),P(.66,.556,.527),P(.715,.538,.610),P(.728,.548,.700)])
 const barLine=curveOf([P(0,.587,.400),P(.11,.594,.392),P(.21,.605,.382),P(.33,.614,.384),P(.43,.617,.405),P(.55,.610,.457),P(.65,.583,.540),P(.708,.562,.612),P(.727,.560,.705)])
 // Towards the side window both close up to the head of the windshield.
 const gather=(line,depth,drop)=>u=>{
  const a=cockpitSurface(1,u,1,false,depth);a[1]-=drop
  return lerp(line(u),a,T.MathUtils.smoothstep(u,.50,.92))
 }
 const lip=gather(lipLine,-.072,.016),bar=gather(barLine,-.100,.010)
 const flipped=(side,p)=>[side*p[0],p[1],p[2]]
 const rail=(side,u)=>flipped(side,bar(u))
 const ceiling=(side,u,t)=>{
  const a=rail(side,u),b=[side*Math.min(.90,Math.abs(a[0])*1.22),.83-.15*(Math.abs(a[0])/.72)**3,-5.02]
  const p=lerp(a,b,t);p[1]=mix(a[1],b[1],Math.sin(t*Math.PI/2))
  // Behind the rail the lining steps up over the corner of the window heads.
  p[1]+=.040*T.MathUtils.smoothstep(u,.5,.92)*T.MathUtils.smoothstep(t,0,.045)*(1-T.MathUtils.smoothstep(t,.4,1))
  if(!u)p[0]=-side*.003
  return p
 }
 for(const side of [-1,1]){
  const flip=([x,y,z])=>[side*x,y,z]
  for(const quarter of [false,true]){
   const count=quarter?14:40
   const at=(u,v,depth)=>cockpitSurface(side,u,v,quarter,depth)
   sheet(count,18,(u,v)=>at(u,v,-.014),m.glass)
   for(const v of [0,1]){
    pipe(range(count,u=>at(u,v,-.022)),.0085,m.rubber,8,2)
    // Reveal between the seal and the trim.
    sheet(count,3,(u,t)=>at(mix(quarter?-.03*t:0,1+(quarter?.03:.012)*t,u),v+(v?1:-1)*.012*t,mix(-.026,-.056,t)),m.cream)
   }
   for(const u of [0,1]){
    if(!quarter&&u===0)continue
    pipe(range(18,v=>at(u,v,-.022)),.0085,m.rubber,8,2)
    sheet(3,18,(t,v)=>at(u+(u?1:-1)*(quarter?.03:.012)*t,mix(-.012*t,1+.012*t,v),mix(-.026,-.056,t)),m.cream)
   }
  }
  // Windshield head to rail, then rail to ceiling.
  sheet(40,8,(u,t)=>{const p=lerp(cockpitSurface(side,u,1.01,false,-.05),flipped(side,lip(u)),t);if(!u)p[0]=-side*.002;p[1]+=.018*Math.sin(Math.PI*t);return p},m.cream)
  sheet(40,6,(u,t)=>{const p=lerp(flipped(side,lip(u)),rail(side,u),t);p[1]-=.006*Math.sin(Math.PI*t);return p},m.cream)
  pipe(range(40,u=>flipped(side,lip(u))),.0045,m.cream,8,2)
  const crown=(u,t)=>ceiling(side,u,t)
  sheet(48,26,(u,t)=>crown(u,t**1.6),m.liner)
  sheet(48,4,(u,t)=>{const p=crown(u,1);return [p[0],p[1],mix(-5.02,-4.46,t)]},m.liner)
  {
   const p=rail(side,.20)
   box(p[0],p[1]+.012,p[2]+.012,.020,.016,.026,m.steel,.003,.35,-side*.2)
  }
  // Post between the windshield and side window, and the rear jamb.
  sheet(6,18,(t,v)=>{const w=mix(-.09,1.09,v);return lerp(cockpitSurface(side,1.012,w,false,-.056),cockpitSurface(side,-.03,w,true,-.056),t)},m.cream)
  const rear=v=>cockpitSurface(side,1.03,v,true,-.056)
  sheet(8,14,(t,v)=>{const p=rear(v);return [mix(p[0],side*.86,ease(t)),p[1],mix(p[2],-4.46,t)]},m.cream)
  // Trim from the head of the side window up to the ceiling.
  const window0=.735,window1=1.052,end=1.77
  const head=z=>{
   if(z<window0)return lerp(flipped(side,lip(1)),cockpitSurface(side,-.03,1.012,true,-.056),(z-.70)/(window0-.70))
   if(z<window1)return cockpitSurface(side,(z-window0)/(window1-window0),1.012,true,-.056)
   const p=rear(1),t=(z-window1)/(end-window1);return [mix(p[0],side*.86,ease(t)),p[1]-.004,mix(p[2],face+end,t)]
  }
  const corner=rail(side,1),start=corner[2]-face-.004
  sheet(56,8,(t,v)=>{
   const z=mix(start,end,t),a=head(z),b=crown(1,T.MathUtils.clamp((face+z-corner[2])/(-5.02-corner[2]),0,1)),p=lerp(a,b,v)
   p[1]+=.006*v;p[2]=face+z+(1-v)*(a[2]-face-z);return p
  },m.cream)

  // Side wall: sill, rounded ledge, piping and the panel below it.
  const sill=t=>{
   if(t<.42)return cockpitSurface(side,mix(.50,1.012,t/.42),-.012,false,-.056)
   if(t<.46)return lerp(cockpitSurface(side,1.012,-.012,false,-.056),cockpitSurface(side,-.03,-.012,true,-.056),(t-.42)/.04)
   if(t<.80)return cockpitSurface(side,(t-.46)/.34,-.012,true,-.056)
   return lerp(cockpitSurface(side,1.03,-.012,true,-.056),[side*.86,.262,-4.46],(t-.80)/.20)
  }
  const wall=(t,v)=>{
   const a=sill(t),grow=ease(Math.min(1,Math.max(0,(a[2]-face+.12)/.42)))
   const points=[[0,0],[-.032,-.040],[-.052,-.080],[-.060,-.120],[-.056,-.160],[-.050,-.185],[-.020,-.215],[.010,-.300],[.012,-.46]]
   const i=Math.min(points.length-2,Math.floor(v*(points.length-1))),f=v*(points.length-1)-i
   const [dx,dy]=lerp(points[i],points[i+1],ease(f)*.35+f*.65)
   return [a[0]+side*dx*mix(.55,1.35,grow),a[1]+dy,a[2]]
  }
  sheet(72,28,wall,m.cream)
  // Piping and stitches run straight past the step in the sill at the post.
  const along=range(72,t=>mix(.16,1,t)).filter(t=>t<.37||t>.51)
  pipe(along.map(t=>{const p=wall(t,.535);p[0]-=side*.0030;return p}),.0042,m.piping,8,3)
  pipe(along.map(t=>{const p=wall(t,.300);p[0]-=side*.0014;return p}),.0009,m.seam,4,3)
  // Chart stowage behind the breaker panel, below a padded armrest.
  const stow=z=>side*(.772+.012*z)
  sheet(16,4,(u,v)=>{const z=mix(.255,.86,u);return [stow(z),mix(.036-.050*u,-.16-.22*u,v),face+z]},m.void)
  pipe([[stow(.24),-.05,face+.235],[stow(.24),.018,face+.244],[stow(.27)-side*.006,.040,face+.275],[stow(.45)-side*.010,.034,face+.45],[stow(.7)-side*.012,.016,face+.70],[stow(1)-side*.012,-.004,face+1.0]],.0125,m.cream,12,6)
 }
 pipe(range(120,t=>{const p=rail(t<.5?-1:1,Math.abs(2*t-1));p[1]-=.006;return p}),.0042,m.chrome,10,2)
 // Welt along the middle of the headliner.
 pipe(range(26,t=>{const p=ceiling(1,0,t);return [0,p[1]-.0008,p[2]]}),.0032,m.liner,8,2)
 // Compass post. Its face leans back from the brow to the headliner.
 const postFace=t=>P(0,mix(.500,.628,t),mix(.228,.291,t))
 const width=t=>mix(.0395,.0410,t)
 const glass=t=>cockpitSurface(1,0,mix(.36,1,t),false,-.030)
 const {box:b2}=shape
 for(const s of [-1,1])sheet(6,20,(u,t)=>{const a=postFace(t),g=glass(t);return [s*mix(width(t),.020,u),mix(a[1],g[1],u),mix(a[2],g[2],u)]},m.post)
 sheet(12,20,(u,t)=>{const a=postFace(t),x=u*2-1;return [x*width(t),a[1],a[2]+.006*(1-x*x)]},m.post)
 // Rounded lower end, below the compass.
 sheet(12,8,(u,v)=>{const a=postFace(0),g=glass(0),x=u*2-1,r=Math.sqrt(Math.max(0,1-x*x));return [x*width(0),mix(a[1]-.040*r,g[1]-.01,v),mix(a[2]+.006*(1-x*x),g[2],v)]},m.post)
 sheet(12,4,(u,v)=>{const a=postFace(0),x=u*2-1,r=Math.sqrt(Math.max(0,1-x*x));return [x*width(0),a[1]-.040*r*v,a[2]+.006*(1-x*x)]},m.post)
 const lean=Math.atan2(.063,.128)
 const compass=postFace(.02),normal=[0,-Math.sin(lean),Math.cos(lean)]
 const off=(p,d)=>p.map((v,i)=>v+normal[i]*d)
 rod(off(compass,0),off(compass,.012),.0325,m.black,.0315,32);rod(off(compass,.012),off(compass,.0155),.0315,m.black,.0275,32)
 // The card behind its window reads the aircraft's magnetic heading.
 rod(off(compass,.0156),off(compass,.0159),.0265,m.black,.0262,32)
 shape.add(new T.PlaneGeometry(.040,.0205).rotateX(lean).translate(...off(compass,.0163)),m.compass)
 b2(...off(compass,.0168),.0010,.0205,.0006,m.white,0,lean)
 for(const s of [-1,1]){const q=off(compass,.0156);b2(q[0]+s*.007,q[1]+.0185*Math.cos(lean),q[2]+.0185*Math.sin(lean),.008,.005,.003,m.knob,.001,lean)}
 const card=off(postFace(.45),.0075)
 b2(...card,.050,.040,.003,m.slateDark,.001,lean)
 const plane=new T.PlaneGeometry(.046,.036).rotateX(lean).translate(...off(card,.0018));shape.add(plane,m.card)
 // Defogging tubes on both sides, and the fitting at the top of the post.
 for(const s of [-1,1]){
  rod(P(s*.050,.405,.150),P(s*.060,.612,.262),.0040,m.post,.0040,10)
  b2(s*.068,.616,face+.276,.034,.014,.022,m.post,.004)
 }
 b2(0,.606,face+.385,.034,.024,.030,m.steel,.004,lean)
 rod([0,.600,face+.415],[0,.70,face+.62],.0032,m.cream,.0042,8)
}

function cabinEnd(shape,m){
 const {box}=shape
 // Partition behind the crew, with the passage to the cabin.
 for(const s of [-1,1])box(s*.62,.10,-4.50,.72,1.80,.06,m.liner,.02)
 box(0,.79,-4.50,.56,.42,.06,m.liner,.02)
 box(0,-.05,-4.20,1.5,1.7,.04,m.void)
}

// Opaque walls outside the trim. They stay invisible, yet stop light from
// entering through anything other than the windows.
function hull(shape,m){
 const {box}=shape
 box(0,-.80,-5.70,2.2,.03,3.0,m);box(0,1.02,-4.86,2.2,.03,.92,m);box(0,.10,-4.16,2.2,2.0,.03,m)
 for(const s of [-1,1]){box(s*1.04,-.34,-5.70,.03,.96,3.0,m);box(s*1.02,.45,-4.70,.03,1.4,.9,m)}
 box(0,-.36,-7.02,2.2,.9,.03,m)
}

export function createDeck(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(72,1,.009,6)
 const light=createWindowLight()
 const dark=options=>material(light.uniforms,0x06080b,options)
 const shape=shapes(scene),m=palette(light.uniforms),screens=deckScreens(dark)
 // Instanced and single meshes need different shaders. Sharing a material would
 // make the renderer look both up again in every frame.
 const live=movingParts(scene,palette(light.uniforms)),counters=counterSheet(dark),drum=compassDrum()
 const lit={main:lampMap(main.art,2.2,paintMain),lower:lampMap(lower.art,2.2,paintLower),bay:lampMap(bay.art,4,paintBay)}
 m.card=material(light.uniforms,0xffffff,{map:deviationCard(),roughness:.7,env:.2})
 m.compass=material(light.uniforms,0xffffff,{map:drum.map,roughness:.3,env:.5})
 m.glass=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{strength:{value:1}},
  vertexShader:`varying vec2 texCoord;void main(){texCoord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
   uniform float strength;varying vec2 texCoord;
   void main(){
    // A green cast at the seals and a faint sheen off the inner ply.
    vec2 p=texCoord,q=min(p,1.-p);
    float rim=1.-smoothstep(0.,.05,min(q.x*1.6,q.y));
    float sheen=smoothstep(.55,.0,abs(p.y-.42+.35*p.x))*.5;
    gl_FragColor=vec4(mix(vec3(.55,.66,.66),vec3(.75,.84,.88),sheen)*strength,.018+.07*rim+.022*sheen);
    #include <colorspace_fragment>
   }`
 })
 const outside=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide})
 glareshield(shape,m)
 instrumentPanel(shape,m,light.uniforms,screens,live,counters,lit)
 controlColumns(shape,m)
 centrePedestal(shape,m,light.uniforms,screens,live,counters)
 breakerPanels(shape,m,light.uniforms)
 footwells(shape,m)
 seats(shape,m)
 windowFrames(shape,m)
 cabinEnd(shape,m)
 hull(shape,outside)
 live.finish()
 const meshes=shape.batch(),glass=meshes.get(m.glass),panes=meshes.get(m.pane)
 for(const mesh of [glass,panes])mesh.castShadow=mesh.receiveShadow=false
 panes.renderOrder=4;glass.renderOrder=5
 // Layers of pile over the sheepskin pads.
 const fleece=new T.InstancedMesh(meshes.get(m.wool).geometry,m.fleece,pileLayers)
 for(let i=0;i<pileLayers;i++)fleece.setMatrixAt(i,new T.Matrix4())
 fleece.receiveShadow=true
 scene.add(fleece)
 const sun=new T.DirectionalLight(0xfff1dc,2.2)
 sun.castShadow=true
 sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-1.55,right:1.55,top:1.55,bottom:-1.55,near:.2,far:6.4})
 sun.shadow.bias=-.0006;sun.shadow.normalBias=.004;sun.shadow.radius=2.2
 sun.target.position.set(0,.05,-5.75)
 scene.add(sun,sun.target)
 const cast=V(0,0,0)
 let baked=false,stale=true,shaded=0
 function render(renderer,worldCamera,jet,head,pose,p,data,s,worldSun,shade){
  camera.position.fromArray(head.eye)
  camera.rotation.set(head.pitch,-head.yaw,0,'YXZ')
  camera.fov=worldCamera.fov
  camera.aspect=worldCamera.aspect
  camera.updateProjectionMatrix()
  const direction=V(...worldSun.toArray()).applyQuaternion(jet.quaternion.clone().invert()).normalize()
  sun.position.copy(sun.target.position).addScaledVector(direction,3.2)
  sun.intensity=2.9*(1-shade)**1.4
  light.uniforms.daylight.value.setRGB(4.7,4.8,4.9).multiplyScalar(1-.5*shade)
  m.glass.uniforms.strength.value=1-.5*shade
  // A flash is lit for the first half of each second. It stays lit where the
  // reader prefers less motion.
  const steady=matchMedia('(prefers-reduced-motion: reduce)').matches
  const view=screens.read(p,pose,data,s.deckScreens,steady||performance.now()%1000<500)
  screens.update(view,s.playing);counters.update(view);drum.update(view.f.heading)
  lit.main.update([view.enabled,view.s.gear===1,view.s.moving,view.alerts.pullUp,view.alerts.pullUp&&view.beat].join(),view)
  lit.lower.update([view.enabled,view.s.switches.ignitionL].join(),view)
  lit.bay.update([view.enabled,view.s.ground,view.s.modes,Object.keys(view.s.annunciators)].join(),view)
  const moved=live.update(view)
  const {autoClear,shadowMap:map}=renderer
  const saved=[map.enabled,map.type,map.autoUpdate,map.needsUpdate]
  while(!baked)baked=baking(renderer).next().done
  try{
   renderer.autoClear=false
   map.enabled=true;map.type=T.PCFSoftShadowMap;map.autoUpdate=false
   // The aircraft turns under the sun. Redraw its shadows only when it has.
   // Twenty times a second is enough while time runs, and none under thick cloud.
   stale||=moved||direction.distanceToSquared(cast)>1e-6
   const now=performance.now()
   map.needsUpdate=stale&&(!s.playing||now-shaded>=48)&&sun.intensity>.004
   if(map.needsUpdate){cast.copy(direction);shaded=now;stale=false}
   renderer.clearDepth()
   renderer.render(scene,camera)
  }finally{
   renderer.autoClear=autoClear
   ;[map.enabled,map.type,map.autoUpdate,map.needsUpdate]=saved
  }
  // Milliseconds until something on the deck changes while time stands still.
  return !s.deckScreens||steady?0:500-performance.now()%500
 }
 let bakes
 const baking=renderer=>bakes??=light.bake(renderer,scene,[glass,panes,fleece])
 function shadowed(renderer,cast,draw){
  const map=renderer.shadowMap,saved=[map.enabled,map.type,map.autoUpdate,map.needsUpdate]
  map.enabled=true;map.type=T.PCFSoftShadowMap;map.autoUpdate=false;map.needsUpdate=cast
  try{draw()}finally{[map.enabled,map.type,map.autoUpdate,map.needsUpdate]=saved}
 }
 // Compile the shaders in the background and send the artwork one sheet at a time.
 async function prepare(renderer){
  await linkShaders(renderer,scene,camera,scene,{shadows:true})
  for(const [object,lights,target] of baking(renderer).next().value)await linkShaders(renderer,object,camera,lights,{target})
  const maps=new Set()
  scene.traverse(({material})=>{for(const v of Object.values(material??{}))if(v?.isTexture&&v.image&&!v.isRenderTargetTexture)maps.add(v)})
  for(const map of maps){await rest(12);renderer.initTexture(map)}
 }
 // The first use of each part costs time as well. Draw a few in each frame,
 // under the picture that follows. Returns whether all are done.
 let primed=0
 function prime(renderer){
  if(!baked){baked=baking(renderer).next().done;return false}
  const all=[];scene.traverse(o=>{if(o.isMesh)all.push(o)})
  const shown=all.map(o=>o.visible),from=primed
  primed+=6
  all.forEach((o,i)=>o.visible=shown[i]&&i>=from&&i<primed)
  try{shadowed(renderer,true,()=>renderer.render(scene,camera))}
  finally{all.forEach((o,i)=>o.visible=shown[i])}
  return primed>=all.length
 }
 return {render,prepare,prime,scene,camera}
}
