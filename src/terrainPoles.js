import * as T from 'three'
import {dashcam,dashcamEye,curve} from './dashcam.js'
import {vehicles} from './terrainVehicles.js'

// Poles, wires, signs and cars beside South Military Trail, in metres east,
// south and above the ground. Places and heights come from a joint fit of the
// dashcam's lens and the poles in 21 frames, or from pairs of frames for the
// signs. See docs/light-and-fire.md. None of them enters the flight or debris
// calculations. The signs are blank, because their words are not evidence.
//
// `T` poles have one arm towards the road with three upright insulators. `side`
// poles carry their wires on short brackets, one above the other. `steel` poles
// are tall and carry a high line. `light` is the height of a street light's arm.
export const westPoles=Object.freeze([
 {at:[.5,-155.5],height:11.6,kind:'T'},
 {at:[-.4,-128.9],height:24.2,kind:'steel',arm:13.8},
 {at:[-1.2,-105.8],height:11.4,kind:'T'},
 {at:[-1.9,-94.1],height:11.2,kind:'T',light:10.2},
 {at:[-3.2,-55.3],height:11.2,kind:'T'},
 {at:[-4.2,-22.1],height:11.1,kind:'T'},
 {at:[-5,-6.2],height:11.2,kind:'T',light:8.7,struck:true},
 {at:[-6.1,10.7],height:11,kind:'T'},
 {at:[-7,38.4],height:24.9,kind:'steel'},
 // Traced from the county's 2026 orthophoto, with heights assumed.
 {at:[-8.2,70.4],height:11.3,kind:'T',assumed:true},{at:[-9.9,127.9],height:11,kind:'T',assumed:true},
])
export const eastPoles=Object.freeze([
 {at:[32.6,-179.1],height:14.3,kind:'side',light:10.9},
 {at:[31.7,-162.7],height:14.2,kind:'side'},
 {at:[31.1,-140.6],height:14,kind:'side'},
 {at:[30.4,-124.3],height:14.3,kind:'side',light:11},
 {at:[29.4,-79.7],height:15.4,kind:'T',light:11.6},
 {at:[27.3,-23.7],height:13.9,kind:'T',light:9.4},
 {at:[27.1,-11.7],height:13.8,kind:'T',boxes:true},
 {at:[25.9,17.4],height:13.3,kind:'T',light:9.2,boxes:true},
 {at:[24.8,54.9],height:12.4,kind:'T',assumed:true},{at:[24.4,72.4],height:11.5,kind:'T',assumed:true},
 {at:[22.5,123.2],height:11.1,kind:'T',assumed:true},{at:[21,169],height:11.1,kind:'T',assumed:true},
])
// Short poles without arms, beside the main ones.
const stubs=[[27.1,-25.4,8.2],[27.3,-3.5,8.2]]
// Post, then panels as [middle across, bottom, top, width]. `turned` signs show
// their edge to the road.
export const signs=Object.freeze([
 {at:[12.3,-80],panels:[[0,2.5,3.6,.95]],tone:1},
 {at:[14.1,-80],panels:[[0,3.2,3.9,.6],[0,2,3.1,.6]],tone:.75,turned:true},
 {at:[13.8,-97],panels:[[-.05,3.5,4.4,.76],[-.05,1.9,3.4,.62]],tone:.55},
 {at:[15.6,-112.5],panels:[[0,2.7,3.75,.82]],tone:1.5},
 {at:[33.3,36],panels:[[0,6.8,8.7,3.7],[-.6,3.5,6.4,1.8]],tone:.34},
 {at:[33,-69],panels:[[0,3.4,4.6,2.7],[0,1.8,2.9,2.7]],tone:1.35},
 {at:[-9.5,-68.5],panels:[[0,2.9,5.6,2.6]],tone:.3},
 {at:[37.2,-145.6],panels:[[0,5.2,7.4,6],[0,7.6,9.1,4.2],[0,3.8,5,3]],tone:1.5},
])
// The pole beside the crater was pushed over within a tenth of a second of
// contact and still leaned about 6 degrees to the west when the recording ended.
const leaning=6
export const lean=t=>t<.04?0:leaning*(1-Math.exp(-(t-.04)/.09))

// The cars behind the dashcam, in the outer northbound lane. Metres behind it at
// times after contact, from the spacing of their headlights.
const following=[
 [[-9,116],[0,116],[11.8,116]],
 [[-9,147],[0,147],[4.1,174],[5.8,203],[7.2,220],[11.8,226]],
]
const lane=20.8
export function followers(t){
 const u=Math.min(t,dashcam.end),{south}=dashcamEye(u)
 return following.map(rows=>{const z=south+curve(rows,u);return {east:lane-.036*z,south:z}})
}

function builder(ground){
 const position=[],normal=[],tint=[],bend=[],index=[]
 // A round or square bar between two points, wider at one end if asked.
 function bar(a,b,ra,rb,colour,sides=6,weight=0){
  const axis=new T.Vector3().subVectors(b,a).normalize()
  const u=new T.Vector3().crossVectors(axis,Math.abs(axis.y)>.8?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize(),v=new T.Vector3().crossVectors(axis,u)
  const start=position.length/3
  for(const [p,r] of [[a,ra],[b,rb]])for(let k=0;k<=sides;k++){
   const w=2*Math.PI*(k+.5)/sides,n=u.clone().multiplyScalar(Math.cos(w)).addScaledVector(v,Math.sin(w))
   position.push(p.x+n.x*r,p.y+n.y*r,p.z+n.z*r);normal.push(n.x,n.y,n.z);tint.push(...colour);bend.push(weight?Math.max(0,p.y-weight):0)
  }
  for(let k=0;k<sides;k++){const i=start+k,j=i+sides+1;index.push(i,j,i+1,i+1,j,j+1)}
 }
 function panel(x,y,z,w,h,d,colour){
  const start=position.length/3,box=new T.BoxGeometry(w,h,d)
  const p=box.attributes.position,n=box.attributes.normal
  for(let k=0;k<p.count;k++){position.push(p.getX(k)+x,p.getY(k)+y,p.getZ(k)+z);normal.push(n.getX(k),n.getY(k),n.getZ(k));tint.push(...colour);bend.push(0)}
  for(const i of box.index.array)index.push(start+i)
  box.dispose()
 }
 return {bar,panel,base:(x,z)=>ground(x*.001,z*.001)*1000,mesh(material){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(position,3));g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  g.setAttribute('tint',new T.Float32BufferAttribute(tint,3));g.setAttribute('bend',new T.Float32BufferAttribute(bend,1));g.setIndex(index)
  return new T.Mesh(g,material)
 }}
}
const V=(x,y,z)=>new T.Vector3(x,y,z)
// Upright surfaces lose half their light under the cloud, so these are light.
const concrete=[.92,.89,.84],metal=[.55,.56,.57],glass=[.3,.29,.29],steel=[.42,.41,.41]

export function roadside(ground,uniforms,atmosphere){
 const group=new T.Group(),{bar,panel,base,mesh}=builder(ground)
 const wire=[],wireBend=[]
 // `a` and `b` are [point, lean weight].
 function span(a,b,sag){
  const at=t=>[...a[0].clone().lerp(b[0],t).add(V(0,-4*sag*t*(1-t),0)).toArray(),a[1]+(b[1]-a[1])*t]
  const n=Math.max(6,Math.min(16,Math.round(a[0].distanceTo(b[0])/6)))
  for(let k=0;k<n;k++)for(const t of [k/n,(k+1)/n]){const [x,y,z,w]=at(t);wire.push(x,y,z);wireBend.push(w)}
 }
 for(const [line,road] of [[westPoles,1],[eastPoles,-1]]){
  let last,high
  for(const {at:[x,z],height:h,kind,light,boxes,arm,struck} of line){
   const y=base(x,z),w=struck?y:0,leans=v=>struck?v.y-y:0
   const tall=kind==='steel',top=V(x,y+h,z),hold=[]
   bar(V(x,y-.2,z),top,tall?.34:.21,tall?.17:.13,tall?steel:concrete,8,w)
   const crossarm=height=>{
    bar(V(x-.12*road,y+height,z),V(x+2.5*road,y+height,z),.075,.075,metal,4,w)
    for(const k of [.35,1.4,2.45]){
     const p=V(x+k*road,y+height,z),q=V(x+k*road,y+height+.55,z)
     bar(p,q,.045,.07,glass,6,w);hold.push(q)
    }
   }
   if(kind==='T')crossarm(h-.12)
   if(arm)crossarm(arm)
   if(tall){
    const brackets=[1.7,3.8,5.9].map(k=>{const q=V(x+1.5*road,y+h-k+.12,z);bar(V(x,y+h-k,z),q,.05,.085,glass,6);return q})
    if(high)brackets.forEach((q,k)=>span([high[k],0],[q,0],2.6))
    high=brackets
    if(!arm)for(const k of [.35,1.4,2.45])hold.push(V(x+k*road*.35,y+11.4+.2*k,z))
   }
   if(kind==='side')for(const k of [.05,1,1.95]){const q=V(x+.45*road,y+h-k+.15,z);bar(V(x,y+h-k,z),q,.04,.07,glass,6);hold.push(q)}
   if(light){
    // The arm rises from the pole and carries a flat lamp over the lane.
    const foot=V(x,y+light,z),knee=V(x+1.3*road,y+light+.75,z),end=V(x+2.5*road,y+light+.95,z)
    bar(foot,knee,.045,.04,metal,5,w);bar(knee,end,.04,.035,metal,5,w);bar(end,V(x+3.1*road,y+light+.92,z),.13,.09,metal,6,w)
   }
   if(boxes)for(const side of [-1,1]){
    bar(V(x,y+h-1.35,z),V(x+.8*side,y+h-1.3,z),.05,.05,metal,4)
    for(const k of [.45,.8])bar(V(x+k*side,y+h-1.75,z),V(x+k*side,y+h-1.1,z),.07,.09,glass,6)
   }
   if(last){
    const far=z-last.z,sag=Math.min(1.1,far*.014)
    hold.forEach((q,k)=>span([last.hold[k],last.leans(last.hold[k])],[q,leans(q)],sag))
    // Cables for telephone and television hang lower on the same poles.
    for(const k of [7.6,7,5.7]){const p=V(last.x,last.y+k,last.z),q=V(x,y+k,z);span([p,last.leans(p)],[q,leans(q)],Math.min(1.3,far*.018))}
   }
   last={x,y,z,hold,leans}
  }
 }
 for(const [x,z,h] of stubs)bar(V(x,base(x,z)-.2,z),V(x,base(x,z)+h,z),.24,.21,concrete,8)
 // Two pairs of wires cross the road, beyond the site and to the north of it.
 for(const [a,b,heights] of [[[25.9,17.4],[-6.1,10.7],[10.5,9.6]],[[49,24],[25.9,17.4],[10.5,9.6]],[[31.1,-140.6],[-.4,-128.9],[8.7,7.9]]])
  for(const h of heights)span([V(a[0],base(...a)+h,a[1]),0],[V(b[0],base(...b)+h,b[1]),0],.45)
 for(const {at:[x,z],panels,tone,turned} of signs){
  const y=base(x,z),c=[tone,tone,tone*.98],top=Math.max(...panels.map(p=>p[2])),wide=Math.max(...panels.map(p=>p[3]))
  for(const k of wide>2.5?[-.4*wide,.4*wide]:[0])bar(V(x+(turned?0:k),y-.1,z+.06),V(x+(turned?0:k),y+top,z+.06),wide>2.5?.12:.045,wide>2.5?.12:.045,metal,6)
  for(const [k,a,b,w] of panels){
   const h=b-a,mid=y+(a+b)/2,big=wide>2.5,deep=big?.34:.045
   if(turned){panel(x+k,mid,z,.04,h,w,c);continue}
   if(!big){panel(x+k,mid,z,w,h,deep,c);for(const side of [-1,1])panel(x+k,mid+side*h*.3,z+.05,w*.9,.05,.03,metal);continue}
   // A cabinet sign: a metal case with blank faces set back inside its rim, in
   // panes no wider than about two metres.
   const rim=Math.min(.12,h*.08),panes=Math.max(1,Math.round((w-2*rim)/2.1)),step=(w-2*rim)/panes
   panel(x+k,mid,z,w-.02,h-.02,deep-.10,metal)
   for(const side of [-1,1]){
    panel(x+k,mid+side*(h-rim)/2,z,w,rim,deep,metal)
    panel(x+k+side*(w-rim)/2,mid,z,rim,h,deep,metal)
    for(let i=0;i<panes;i++)panel(x+k+(i-(panes-1)/2)*step,mid,z+side*(deep/2-.045),step-.03,h-2*rim-.02,.01,c)
   }
  }
 }
 // A pale guard rail along a ditch behind the east sidewalk. The flash lit it up.
 const kerb=Math.max(...[-42,-31,-20].map(z=>base(27,z)))
 const rail=z=>V(28.7-.036*(z+40),kerb,z),pale=[1.4,1.38,1.33]
 for(let z=-42;z<=-20;z+=2.75){
  const p=rail(z);bar(p.clone().add(V(0,-.9,0)),p.clone().add(V(0,1.15,0)),.06,.06,pale,4)
  if(z+2.75<=-20)for(const h of [.15,1.05])bar(p.clone().add(V(0,h,0)),rail(z+2.75).add(V(0,h,0)),.05,.05,pale,4)
 }
 const tilt={value:0},shared={...uniforms,tilt}
 // Lean the struck pole and its wires to the west, about its foot.
 const lean_='attribute float bend;uniform float tilt;vec3 leant(vec3 p){return p+vec3(-sin(tilt)*bend,(cos(tilt)-1.)*bend,0.);}'
 const solids=mesh(new T.ShaderMaterial({uniforms:shared,side:T.DoubleSide,
  vertexShader:`attribute vec3 tint;varying vec3 paint;${lean_}
   void main(){paint=tint*(.86+.12*dot(normal,vec3(.39,.73,.56)));gl_Position=projectionMatrix*modelViewMatrix*vec4(leant(position),1.);}`,
  fragmentShader:`${atmosphere} varying vec3 paint;void main(){gl_FragColor=vec4(aerial(mix(paint*vec3(.26,.35,.45),paint,natural),1.),1.);}`}))
 const spans=new T.BufferGeometry()
 spans.setAttribute('position',new T.Float32BufferAttribute(wire,3));spans.setAttribute('bend',new T.Float32BufferAttribute(wireBend,1))
 const conductors=new T.LineSegments(spans,new T.ShaderMaterial({uniforms:shared,transparent:true,depthWrite:false,
  vertexShader:`${lean_} varying vec3 at;varying float away;
   void main(){vec4 p=modelMatrix*vec4(leant(position),1.);at=p.xyz;vec4 v=viewMatrix*p;away=-v.z;gl_Position=projectionMatrix*v;}`,
  // The bright metal glints white in the flash, as in the recording.
  fragmentShader:`uniform vec4 fireBall;uniform vec3 firePower;uniform vec3 camGain;varying vec3 at;varying float away;
   void main(){
    vec3 to=fireBall.xyz-at;float lit=min(1.,firePower.r*.8*2.785e-3/(dot(to,to)+fireBall.w*fireBall.w));
    vec3 c=max(vec3(.13,.14,.15)*camGain,vec3(1.,.86,.78)*lit);
    gl_FragColor=vec4(c,mix(.62,.16,smoothstep(.02,.2,away))*(1.-.7*smoothstep(.2,.5,away))+.3*lit);
   }`}))
 group.scale.setScalar(.001)
 group.add(solids,conductors)
 group.userData.lean=t=>{tilt.value=lean(t)*Math.PI/180}
 return group
}

// The followers, with their headlights and the reflections on the wet road.
export function traffic(ground,uniforms,atmosphere){
 const group=new T.Group(),cars=[]
 for(const [paint,height] of [[0x3a3f45,1.5],[0x8d9296,1.62]]){
  const car=new T.Group()
  car.add(vehicles(()=>0,uniforms,atmosphere,[[0,0,-2.06,paint,4.7,1.86,height]]))
  const glow=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{gain:uniforms.camGain},
   vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   // Two lamps at .68 m, and under each a long smear on the road.
   fragmentShader:`uniform vec3 gain;varying vec2 q;void main(){vec2 p=vec2(abs(q.x)*2.2-.66,(q.y+1.)*2.);
    float lamp=exp(-dot(p-vec2(0.,2.),p-vec2(0.,2.))*13.),smear=exp(-p.x*p.x*22.)*smoothstep(1.55,.9,p.y)*smoothstep(0.,.8,p.y)*.55;
    gl_FragColor=vec4(vec3(1.,.97,.9)*min(1.,(1.7*lamp+smear)*mix(.75,1.,gain.g)),1.);}`}))
  glow.scale.set(.0044,.004,1);glow.position.set(0,.00068,-.00245);glow.rotation.y=Math.PI
  car.add(glow);cars.push(car);group.add(car)
 }
 group.userData.move=t=>followers(t).forEach(({east,south},i)=>cars[i].position.set(east*.001,ground(east*.001,south*.001),south*.001))
 return group
}
