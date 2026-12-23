import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {annunciator,placards,deckScreens} from './deckInstruments.js'
import {cockpitSurface} from './jetFuselage.js'
import {range,V,mix} from './jetMesh.js'

// The deck and the aircraft use identical meter coordinates. A second depth
// pass lets the seals and knobs retain millimeter detail while the terrain
// camera operates in kilometers over a much larger depth range.
export function pilotCamera(camera,jet,head){
 const {eye,pitch,yaw,fov}=head
 camera.position.fromArray(eye).multiplyScalar(.001).applyQuaternion(jet.quaternion).add(jet.position)
 camera.rotation.set(pitch,-yaw,0,'YXZ')
 camera.quaternion.premultiply(jet.quaternion)
 camera.fov=fov
 camera.near=.001
 camera.far=320
 camera.updateProjectionMatrix()
 camera.updateMatrixWorld()
}

function shapes(root){
 const batches=new Map()
 function add(geometry,material){
  if(!batches.has(material))batches.set(material,[])
  batches.get(material).push(geometry)
 }
 function batch(){
  for(const [material,list] of batches){
   // Keep meshes indexed only for single, unbatched pieces.
   const mesh=new T.Mesh(list.length===1?list[0]:mergeGeometries(list.map(g=>g.index?g.toNonIndexed():g)),material)
   root.add(mesh)
   if(list.length>1)list.forEach(g=>g.dispose())
  }
  batches.clear()
 }
 function box(x,y,z,w,h,d,m,r=0,tilt=0,heading=0){
  const g=r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d)
  g.rotateX(tilt).rotateY(heading).translate(x,y,z)
  add(g,m)
 }
 function face(x,y,z,w,h,m){
  add(new T.PlaneGeometry(w,h).translate(x,y,z),m)
 }
 function cylinder(x,y,z,r,h,m,r2=r,axis=1,count=24){
  add(new T.CylinderGeometry(r,r2,h,count).rotateX(axis*Math.PI/2).translate(x,y,z),m)
 }
 function pipe(list,r,m,n=8){
  const curve=new T.CatmullRomCurve3(list.map(p=>V(...p)))
  add(new T.TubeGeometry(curve,Math.max(6,list.length*2),r,n,false),m)
 }
 function sheet(countU,countV,sample,m){
  const mesh=new T.PlaneGeometry(1,1,countU,countV)
  const p=mesh.getAttribute('position')
  for(let i=0;i<p.count;i++){
   const u=(i%(countU+1))/countU,v=Math.floor(i/(countU+1))/countV
   p.setXYZ(i,...sample(u,v))
  }
  mesh.computeVertexNormals()
  add(mesh,m)
 }
 return {add,box,face,cylinder,pipe,sheet,batch}
}
function paint(color,shine=18,specular=0x262627,extra={}){
 const material=new T.MeshPhongMaterial({color,shininess:shine,specular,side:T.DoubleSide,...extra})
 // Surface grain uses rigid local coordinates so it remains stable under
 // pan and zoom. Baked shading accounts for the instrument hood, footwells
 // and trim recesses that are shielded from direct daylight.
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 seatLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nseatLocal=position;')
  shader.fragmentShader='varying vec3 seatLocal;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 p=seatLocal;
   vec3 cell=floor((p+vec3(0.,0.,6.))*940.);
   cell=fract(cell*.1031);
   cell+=dot(cell,cell.yzx+33.33);
   float grain=fract((cell.x+cell.y)*cell.z)-.5;
   float instrument=(1.-smoothstep(.015,.09,abs(p.z+6.232)))*(1.-smoothstep(.154,.2,p.y));
   float hood=1.-.47*smoothstep(.04,.19,p.y)*instrument;
   float bay=.40+.60*smoothstep(-.54,-.15,p.y);
   float side=.7+.30*smoothstep(-.1,.2,p.y)+.08*smoothstep(.21,.35,p.y);
   float ambient=mix(bay*.91,side,smoothstep(.63,.78,abs(p.x)));
   float front=.61+.39*smoothstep(-6.92,-6.22,p.z);
   float grainMix=1.-smoothstep(.002,.011,max(length(dFdx(p)),length(dFdy(p))));
   outgoingLight*=ambient*hood*front*(1.+.21*grain*grainMix);
   #include <opaque_fragment>
  `)
 }
 return material
}
function palette(){
 return {
  wool:paint(0xa49985,5,0x070706),shadow:paint(0x11151a,3,0x090909),rubber:paint(0x222529,8,0x19191a),
  leather:paint(0x242729,13,0x383839),top:paint(0x393c3f,8,0x19191a),
  rim:paint(0x3e4143,28,0x444342),lining:paint(0x85796b,14,0x191817),stitch:paint(0x696359,9,0x272623),
  cap:paint(0x393d40,12),edge:paint(0x61656a,32),panel:paint(0x40474e,14),
  silver:paint(0xabadac,46,0x90908d),switch:paint(0xdddcd5,24),red:paint(0x6f2019,24),
  glass:new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:`varying vec2 texCoord;void main(){texCoord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`
    varying vec2 texCoord;
    void main(){
     vec2 p=texCoord,q=min(p,1.-p);
     float rim=1.-smoothstep(.0,.085,min(q.x,q.y));
     float top=1.-smoothstep(.0,.2,p.y);
     float band=1.-smoothstep(.005,.045,abs(p.y-.84+.15*p.x*p.x));
     vec3 tint=mix(vec3(.28,.45,.55),vec3(.67,.77,.84),band);
     gl_FragColor=vec4(tint,.038+rim*.15+top*.085+band*.044);
    }`
  })
 }
}

function windscreen(shape,m){
 const {box,pipe,sheet,cylinder}=shape
 const mix3=(p,q,t)=>p.map((x,i)=>mix(x,q[i],t))
 for(const side of [-1,1]){
  const point=(x,y,z)=>[side*x,y,z]
  for(const quarter of [false,true]){
   const sample=(u,v,depth=-.028)=>cockpitSurface(side,u,v,quarter,depth)
   const along=quarter?12:34
   sheet(along,16,(u,v)=>sample(u,v,-.015),m.glass)
   for(const v of [0,1]){
    const edge=(u,z)=>sample(u,v,z)
    const lip=range(along,u=>edge(u,-.032))
    pipe(lip,.024,m.rubber)
    pipe(range(along,u=>edge(u,-.057)),.006,m.rim)
    pipe(range(along,u=>sample(u,v?.964:.038,-.024)),.006,m.shadow)
    // Curved headliner above the top rail. Below the opening a dark
    // anti-glare shelf follows the actual sill of the exterior mesh.
    sheet(along,10,(u,t)=>{
     const a=edge(u,-.048)
     return mix3(a,v?point(1.12*u,.94,-5.07):[a[0]*.98,-.53,a[2]+.09],t)
    },v?m.lining:m.shadow)
    if(v){
     for(const t of [.11,.19]){
      pipe(range(along,u=>mix3(edge(u,-.048),point(1.12*u,.94,-5.07),t)),.0036,m.stitch)
     }
    }else{
     sheet(along,10,(u,t)=>{
      const a=edge(u,-.04),b=[a[0]*.92,.198-.028*u*u,-6.128+.52*u**4]
      return mix3(a,b,t)
     },m.top)
     pipe(range(along,u=>[edge(u,-.04)[0]*.92,.198-.028*u*u,-6.128+.52*u**4]),.013,m.leather)
    }
   }
   for(const u of [0,1]){
    pipe(range(16,v=>sample(u,v,-.046)),.024,m.leather,10)
    pipe(range(16,v=>sample(u?.979:.021,v,-.028)),.008,m.shadow)
   }
  }
  const centerline=t=>cockpitSurface(side,0,t,false,-.044)
  // The center post closes the gap between the window halves.
  sheet(6,24,(u,t)=>[centerline(t)[0]*u,...centerline(t).slice(1)],m.cap)
  pipe(range(24,centerline),.022,m.rubber)
  pipe(range(24,t=>cockpitSurface(side,0,t,false,-.065)),.006,m.rim)
  const seam=(t,a)=>mix3(cockpitSurface(side,1,t,false,-.045),cockpitSurface(side,0,t,true,-.054),a)
  sheet(5,12,(u,v)=>seam(v,u),m.lining)
  for(const y of [.14,.5,.86]){
   const [x,h,z]=centerline(y)
   cylinder(x*.7,h-.02,z+.014,.0044,.006,m.edge,.0044,1,10)
  }
  // Sill, side trim and forward equipment console.
  box(side*.79,-.127,-5.766,.18,.54,1.2,m.lining,.044,0,-.10*side)
  box(side*.785,.158,-5.766,.155,.048,1.05,m.leather,.02,0,-.10*side)
  box(side*.686,-.156,-5.56,.17,.084,.68,m.panel,.017,.20,-.09*side)
  box(side*.65,-.33,-5.74,.18,.35,.70,m.shadow,.05)
  for(let j=0;j<7;j++)for(let i=0;i<3;i++)cylinder(side*(.649+i*.037),-.064-j*.017,-5.81+j*.077,.011,.022,m.rubber,.013,0,12)
 }
 const top=(side,t)=>cockpitSurface(side,0,t,false,-.059)
 sheet(1,10,(u,t)=>mix3(top(-1,t),top(1,t),u),m.rubber)
 // Padded upper trim and a standby compass housing, without a heading.
 box(0,.763,-5.605,.17,.113,.74,m.lining,.028)
 box(0,.672,-6.056,.095,.086,.126,m.rubber,.019,.19)
 cylinder(0,.67,-5.988,.041,.012,m.cap)
 cylinder(0,.67,-5.98,.036,.009,m.shadow)
 for(let i=-3;i<=3;i++)box(i*.008,.674,-5.974,.0015,i%2?.008:.016,.002,m.switch)
 box(0,.659,-5.973,.002,.018,.002,m.silver)
}

function instrumentPanel(shape,m,screens){
 const {box,cylinder,pipe,face,sheet}=shape
 // Four display bezels, the central engine instruments, and an unlit
 // annunciator assembly. No switch or lamp indicates an aircraft state.
 box(0,-.086,-6.333,1.456,.504,.19,m.shadow,.05)
 const artwork=paint(0xffffff,8,0x151719,{map:placards(),emissive:0x222324})
 face(0,-.076,-6.234,1.433,.478,artwork)
 const rounded=x=>.193-.026*Math.max(0,(Math.abs(x)-.47)/.234)**1.6
 const brow=t=>{const x=mix(-.735,.735,t);return [x,rounded(x),-6.132+.025*Math.abs(x)]}
 // Sewn glare shield, with a small overhang at the main panel face.
 sheet(82,9,(u,v)=>{const [x,y,z]=brow(u);return [x,y+.016-.04*v,z-v*.38]},m.leather)
 sheet(82,6,(u,v)=>{const [x,y,z]=brow(u);return [x,y+.017-.047*v,z-.032*v]},m.shadow)
 pipe(range(82,brow),.021,m.leather,12)
 pipe(range(82,t=>{const [x,y,z]=brow(t);return [x,y+.015,z+.014]}),.002,m.rim)
 pipe(range(82,t=>{const [x,y,z]=brow(t);return [x,y-.016,z+.012]}),.0017,m.cap)
 box(0,.225,-6.165,.591,.085,.145,m.rubber,.018)
 box(0,.225,-6.091,.581,.073,.022,m.shadow,.008)
 face(0,.225,-6.078,.565,.061,paint(0xd1d3d5,10,0x242424,{map:annunciator(),emissive:0x111111}))
 function knob(x,y,z,r=.013){
  cylinder(x,y,z,r*1.37,.007,m.shadow)
  cylinder(x,y,z+.011,r,.023,m.rubber,r*1.04,1,16)
  cylinder(x,y,z+.023,r*.89,.004,m.cap)
  box(x,y+r*.52,z+.026,.0017,r*.72,.001,m.switch)
 }
 for(const s of [-1,1]){
  for(const x0 of [.454,.267]){
   const x=s*x0,y=.01,z=-6.217
   box(x,y,z,.171,.216,.032,m.shadow,.009)
   box(x,y,z+.013,.166,.209,.016,m.cap,.007)
   box(x,y,z+.021,.158,.196,.012,m.rubber,.007)
   box(x,y,z+.027,.153,.172,.011,m.shadow,.008)
   face(x,y,z+.033,.142,.156,x0>.4?screens.flight:screens.nav)
   knob(x-.066,y-.088,z+.028,.008)
   knob(x+.066,y-.088,z+.028,.008)
   for(let j=-3;j<=3;j++)box(x+j*.015,y-.088,z+.028,.011,.006,.007,m.rim,.001)
   for(const a of [-1,1])for(const b of [-1,1]){
    cylinder(x+a*.076,y+b*.097,z+.023,.0027,.004,m.silver,.0027,1,10)
   }
  }
  for(const x of [.295,.335,.388,.431,.475,.518])knob(s*x,.136,-6.222,.011)
  for(let i=0;i<5;i++)knob(s*(.206+i*.092),-.195,-6.225,.012)
  for(let i=0;i<5;i++)for(let j=0;j<2;j++){
   const x=s*(.244+i*.092),y=-.194-j*.064
   cylinder(x,y,-6.223,.01,.022,m.shadow)
   cylinder(x,y,-6.203,.004,.028,m.silver)
   cylinder(x,y,-6.189,.005,.006,m.switch)
  }
  knob(s*.62,-.067,-6.225,.019)
  box(s*.597,.145,-6.16,.101,.029,.027,m.rubber,.006)
 }
 // Reference-only standby instrument rims. No needles are drawn.
 for(const s of [-1,1])for(let j=0;j<5;j++){
  const g=new T.TorusGeometry(.025,.0018,5,24)
  g.translate(-.0933+s*.0298,.111-j*.0569,-6.232)
  shape.add(g,m.cap)
 }
 knob(.066,-.107,-6.223)
 knob(-.092,-.167,-6.223)
}

function columnAndPedestal(shape,m){
 const {box,cylinder,pipe}=shape
 box(0,-.361,-5.692,.355,.199,1.14,m.panel,.027,-.055)
 box(0,-.267,-5.667,.323,.041,1.11,m.rubber,.013,-.055)
 box(0,-.215,-6.008,.255,.077,.317,m.edge,.026)
 for(const side of [-1,1]){
  const x=side*.436
  const wheel=(dx,y,z=-5.975)=>[x+dx,y,z]
  pipe([wheel(0,-.468,-6.137),wheel(0,-.349,-6.067),wheel(0,-.165,-5.99),wheel(0,-.085)],.034,m.shadow,18)
  cylinder(x,-.123,-5.967,.058,.084,m.rubber)
  for(const s of [-1,1]){
   const handle=[wheel(0,-.126),wheel(.085*s,-.131),wheel(.153*s,-.123),wheel(.162*s,-.082,-5.966),wheel(.152*s,-.026,-5.976),wheel(.134*s,-.002,-5.989)]
   pipe(handle,.019,m.leather,12)
   box(x+.144*s,-.011,-5.988,.054,.048,.063,m.rubber,.016)
   cylinder(x+.135*s,-.009,-5.952,.012,.012,m.cap)
   cylinder(x+.146*s,.014,-5.987,.008,.01,m.red,.008,0)
   box(x+.165*s,-.023,-5.97,.007,.032,.018,m.cap,.002)
  }
  box(x,-.115,-5.924,.168,.119,.045,m.shadow,.015)
  box(x,-.115,-5.896,.143,.101,.013,m.cap,.009)
  box(x,-.119,-5.888,.132,.084,.009,m.rubber,.005)
  box(x,-.07,-5.884,.117,.009,.012,m.silver,.002)
  box(side*.043,-.168,-6.017,.018,.027,.215,m.shadow,.008)
  box(side*.043,-.128,-5.991,.017,.121,.02,m.silver,.004,.18)
  box(side*.049,-.062,-5.976,.078,.037,.058,m.edge,.014)
  box(side*.11,-.239,-5.651,.116,.044,.237,m.shadow,.009)
  for(let i=-1;i<2;i++)for(let j=0;j<5;j++){
   box(side*.11+i*.028,-.218,-5.691+j*.032,.022,.012,.023,m.cap,.003)
  }
  cylinder(side*.122,-.214,-5.841,.027,.035,m.shadow,.032,0)
 }
}

// Occluded toe bays, pedestals and trim keep off-axis sightlines inside the
// aircraft. No occupants or personal effects are represented.
function cabin(shape,m){
 const {box,pipe,cylinder,sheet}=shape
 box(0,-.811,-5.27,2,.14,2.66,m.shadow)
 box(0,-.475,-6.381,1.68,.59,.21,m.shadow)
 box(0,-.596,-5.708,.34,.56,1.39,m.rubber,.05)
 box(0,.959,-5.366,2.1,.126,1.98,m.lining)
 box(0,.482,-4.542,2.1,1.18,.152,m.lining)
 box(0,-.44,-4.542,2.1,.97,.152,m.shadow)
 for(const s of [-1,1]){
  // Side window rear jamb and the joining headliner.
  const end=v=>cockpitSurface(s,1,v,true,-.028)
  sheet(5,12,(u,v)=>{
   const p=end(v)
   return [mix(p[0],s*.914,u),p[1],mix(p[2],-4.4,u)]
  },m.lining)
  sheet(6,8,(u,v)=>{
   const [x,y,z]=end(1)
   return [mix(x,s*.914,u),mix(y,.96,v),mix(z,-4.4,u)]
  },m.lining)
  box(s*.866,-.097,-4.94,.108,.762,1.05,m.lining,.038)
  box(s*.914,-.424,-5.443,.12,.707,1.82,m.shadow,.024)
  box(s*.855,.385,-5.139,.17,.600,.088,m.lining,.035)
  const edge=v=>cockpitSurface(s,1,v,false,-.052)
  sheet(10,12,(t,u)=>{
   const a=edge(1),b=end(1)
   return [mix(mix(a[0],b[0],u),s*1.03,t),mix(mix(a[1],b[1],u),.94,t),mix(a[2],b[2],u)]
  },m.lining)
  // Cushions and footrests are indicative stationary geometry.
  const x=s*.413
  box(x,-.43,-5.507,.433,.238,.538,m.shadow,.06)
  box(x,-.288,-5.523,.436,.125,.544,m.wool,.061)
  box(x,.013,-5.188,.458,.791,.15,m.wool,.075,.12)
  box(x,.424,-5.147,.264,.195,.142,m.lining,.056,.08)
  for(const j of [-1,1]){
   const offset=x+.094*j
   box(offset,-.615,-6.223,.12,.217,.025,m.cap,.012,-.29)
   for(let i=0;i<5;i++)box(offset,-.67+.032*i,-6.185-.009*i,.109,.009,.012,m.shadow,.003)
   box(offset,-.714,-6.073,.13,.012,.37,m.rubber,.003)
  }
  pipe([[s*.773,.074,-6.32],[s*.73,.071,-5.975],[s*.714,.073,-5.716],[s*.738,.08,-5.33]],.0048,m.stitch)
  pipe([[s*.771,.058,-6.32],[s*.73,.055,-5.975],[s*.714,.057,-5.716],[s*.738,.064,-5.33]],.0014,m.rim)
  box(s*.746,-.079,-5.86,.035,.118,.22,m.cap,.017)
  box(s*.727,-.074,-5.853,.018,.074,.158,m.shadow,.005)
  box(s*.713,-.075,-5.848,.022,.027,.142,m.rim,.009)
  // Three rows of recessed side-console switches and trim rings.
  for(let j=0;j<7;j++)for(let i=0;i<3;i++){
   const px=s*(.649+i*.037),py=-.052-j*.017,pz=-5.81+j*.077
   cylinder(px,py,pz,.008,.006,m.edge,.01,0,12)
   if(i===1)cylinder(px,py+.008,pz,.0035,.012,m.silver,.004,0,8)
  }
  const mx=s*.077
  box(mx,-.235,-5.428,.132,.052,.145,m.panel,.011)
  for(let i=0;i<3;i++)for(let j=-1;j<=1;j++)box(mx+j*.03,-.203,-5.464+i*.036,.022,.012,.022,m.cap,.003)
  for(const z of [-5.266,-5.342])cylinder(mx,-.229,z,.029,.025,m.cap,.037,0)
 }
}


export function createDeck(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(72,1,.009,5)
 const shape=shapes(scene),material=palette(),screens=deckScreens()
 cabin(shape,material)
 windscreen(shape,material)
 instrumentPanel(shape,material,screens)
 columnAndPedestal(shape,material)
 shape.batch()
 const sky=new T.HemisphereLight(0xe4f3ff,0x8e7f72,1.4)
 const sun=new T.DirectionalLight(0xfff5df,1.15)
 const lamp=new T.DirectionalLight(0xd5e6fe,.77)
 lamp.position.set(-.5,.8,1)
 scene.add(sky,sun,lamp)
 function render(renderer,worldCamera,jet,head,pose,p,data,s,worldSun,shade){
  camera.position.fromArray(head.eye)
  camera.rotation.set(head.pitch,-head.yaw,0,'YXZ')
  camera.fov=worldCamera.fov
  camera.aspect=worldCamera.aspect
  camera.updateProjectionMatrix()
  sun.position.copy(worldSun).applyQuaternion(jet.quaternion.clone().invert())
  sun.intensity=1.19*(1-shade*.94)
  sky.intensity=1.53-.68*shade
  lamp.intensity=.77-.3*shade
  screens.update(p,pose,data,s.deckScreens,s.playing)
  const clear=renderer.autoClear
  try{
   renderer.autoClear=false
   renderer.clearDepth()
   renderer.render(scene,camera)
  }finally{renderer.autoClear=clear}
 }
 return {render,scene,camera}
}
