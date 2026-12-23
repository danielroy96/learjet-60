import * as T from 'three'
import {aftermathEnd} from './aftermath.js'
import {crater,deposit,relief,seededRandom,trails} from './craterProfile.js'
import {curve} from './dashcam.js'
import {sceneLight} from './sceneLight.js'

// The small fires left on the ground after the fireball. Each one is a separate
// volume, so it holds up close to the camera. A roadside video taken some minutes
// later shows where a few of them stood and how small they were. The others,
// and every flicker, are illustrative. See docs/light-and-fire.md.
//
// Metres east and south, half length, half width, height, and the turn of the
// long side from east. Placed by eye from the video.
export const seen=[
 [-1.35,-2.55,.42,.2,.52,.5],[-.75,-2.2,.3,.1,.24,-.3],[-.7,-1.62,.24,.17,.44,0],
 [-1.55,-4.05,.14,.1,.26,1],[-1.2,-4.6,.1,.08,.2,0],
 [1.05,-4.35,.2,.13,.42,.4],[1.75,-4.75,.62,.05,.13,.55],[2.45,-5.05,.4,.05,.17,.5],
 [-3.3,-2.75,.26,.17,.33,.2],[-3.75,-3.3,.12,.09,.16,0],
 [2.35,-1.75,.3,.06,.26,-.95],
 [-2.05,.75,.4,.28,.72,.3],[-2.75,1.35,.34,.2,.42,1.2],[-1.45,1.3,.18,.12,.3,0],[-3.5,2.15,.2,.12,.24,.6],
 [-6.9,-1.2,.16,.12,.24,0],[-9.6,-3.3,.2,.1,.3,.9]
]
const extra=56,lasting=1e6,firstFire=3.4
export const burstOf=t=>curve([[3.4,.4],[4.6,.85],[6,.78],[8,.55],[10,.38],[13,.25],[20,.13],[40,.05]],t)

// Fixed description of every fire: place, shape, seed, and when it starts and dies.
export function hearths(){
 const random=seededRandom(9127),list=seen.map(([x,z,a,b,h,turn])=>({x,z,a,b,h:1.2*h,turn,from:3.4+.5*random(),until:lasting,seed:random()}))
 // Spilled fuel burns in streaks, so the rest stand in uneven groups along the
 // trails of loose material. Each has a main fire and smaller ones beside it.
 let left=600
 while(list.length<seen.length+extra&&left-->0){
  const trail=trails[Math.min(trails.length-1,Math.floor(random()**1.7*trails.length))],k=random()**1.35*(trail.length-1),i=Math.floor(k),f=k-i
  const p=trail[i],q=trail[Math.min(trail.length-1,i+1)],wide=p[2]+f*(q[2]-p[2])
  const cx=p[0]+f*(q[0]-p[0])+(random()+random()-1)*wide*1.5,cz=p[1]+f*(q[1]-p[1])+(random()+random()-1)*wide*1.5
  if(deposit(cx,cz)<.08||list.some(o=>o.main&&Math.hypot(o.x-cx,o.z-cz)<1.9))continue
  const main=random()**1.6,along=Math.atan2(q[1]-p[1],q[0]-p[0])+(random()-.5)*2.4,members=1+Math.floor(1+6*main*random()+1.5*random())
  const until=8+30*main**.8*(.5+.5*random())
  for(let m=0;m<members&&list.length<seen.length+extra;m++){
   const size=m?main*(.12+.5*random()**2):main,away=m?(.28+.4*random()+.36*m)*(random()<.5?-1:1):0,aside=m?(random()-.5)*1.7:0
   const thin=random()<.35,a=.06+.40*size+.10*random()+(thin?.22:0)
   list.push({x:cx+away*Math.cos(along)-aside*Math.sin(along),z:cz+away*Math.sin(along)+aside*Math.cos(along),main:!m,
    a,b:thin?.045+.03*random():a*(.35+.5*random()),h:thin?.10+.12*random():.10+.52*size+.10*random(),turn:along+(random()-.5)*.7,
    from:3.5+1.4*random(),until:m?Math.min(until,6+(until-6)*(.35+.65*random())):until,seed:random()})
  }
 }
 return list
}
const ease=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
// Half length, half width and height at one moment, in metres. They were larger
// while the fireball burned above them.
export function hearthAt(o,t){
 const alive=ease(o.from,o.from+.9,t)*(1-ease(o.until-4,o.until,t))*(1-ease(aftermathEnd-5,aftermathEnd,t))
 const burst=burstOf(t),wide=(1+1.9*burst)*Math.sqrt(alive)
 return [o.a*wide,(o.b+.1*burst)*wide,o.h*(1+7*burst**1.5)*alive]
}

// Firelight and scorching on the ground, seen from above. Four groups of fires
// share the channels, so that they flicker and die at different times.
const box={east:-31,south:-23,width:40,height:32},perMetre=7
export const glowUniforms={glowMap:{value:null},scorchMap:{value:null},glowNow:{value:new T.Vector4()},scorched:{value:0}}
const groupOf=(o,i)=>o.until===lasting?i%2:o.until>22?2:3
function glowMaps(list){
 const w=box.width*perMetre,h=box.height*perMetre,glow=new Uint8Array(4*w*h),scorch=new Uint8Array(w*h)
 const inside=(x,z)=>Math.hypot((x-crater.east)*2/crater.major,(z-crater.south)*2/crater.minor)<.93
 const fires=list.map((o,i)=>({...o,group:groupOf(o,i),low:inside(o.x,o.z)}))
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const x=box.east+(i+.5)/perMetre,z=box.south+(j+.5)/perMetre,sum=[0,0,0,0],low=inside(x,z)
  let dark=0
  for(const o of fires){
   const dx=x-o.x,dz=z-o.z,d2=dx*dx+dz*dz
   if(d2>36)continue
   // The walls of the opening keep light in or out.
   sum[o.group]+=(low===o.low?1:.12)*o.h*(o.a+.1)*1.5/(d2+.05+.3*o.h*o.h)*(1-d2/36)**3/(1+d2)
   dark=Math.max(dark,1-Math.sqrt(d2)/(o.a*1.5+.22))
  }
  const k=j*w+i
  for(let g=0;g<4;g++)glow[4*k+g]=255*Math.sqrt(Math.min(1,sum[g]/4))
  scorch[k]=255*Math.max(0,dark)
 }
 const texture=(data,format)=>{
  const t=new T.DataTexture(data,w,h,format)
  t.unpackAlignment=1;t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true
  return t
 }
 glowUniforms.glowMap.value=texture(glow,T.RGBAFormat);glowUniforms.scorchMap.value=texture(scorch,T.RedFormat)
}
// Use after the weather. `at` is in metres and `albedo` is the plain colour.
export const glowShader=`
 uniform sampler2D glowMap,scorchMap;
 uniform vec4 glowNow;
 uniform float scorched;
 float glowAt(vec2 p){
  vec4 g=texture2D(glowMap,(p-vec2(${box.east}.,${box.south}.))/vec2(${box.width}.,${box.height}.));
  return 4.*dot(g*g,glowNow);
 }
 float scorchAt(vec2 p){return scorched*texture2D(scorchMap,(p-vec2(${box.east}.,${box.south}.))/vec2(${box.width}.,${box.height}.)).r;}
 vec3 firelit(vec3 color,vec3 albedo,vec3 at,vec3 n,vec3 view,float wet){
  if(dot(glowNow,vec4(1.))<=0.||at.x<${box.east}.||at.x>${box.east+box.width}.||at.z<${box.south}.||at.z>${box.south+box.height}.)return color;
  float g=glowAt(at.xz);
  if(g<.012)return color;
  // The light comes from the side where it is brighter.
  vec2 slope=vec2(glowAt(at.xz+vec2(.22,0.))-g,glowAt(at.xz+vec2(0.,.22))-g)/(g+.02);
  vec3 toward=normalize(vec3(slope.x*2.4,.55,slope.y*2.4));
  float face=.30+.95*max(0.,dot(n,toward));
  float shine=wet*pow(max(0.,dot(reflect(-view,n),toward)),9.);
  vec3 light=.34*g/(1.+.22*g)*vec3(1.,.44,.15);
  // Add the light before the display curve, so bright ground does not burn out.
  return sqrt(color*color+light*(albedo*albedo*face*1.7+.10*shine));
 }`

const wind=new T.Vector2(-.24,.06)
const steps={compact:22,full:56}
const flameVertex=`
 attribute vec4 place,form;
 attribute float seed;
 attribute vec2 tilt;
 uniform float steps;
 uniform vec3 eye;
 uniform vec2 wind;
 varying vec3 local;
 flat varying vec3 eyeAt,size;
 flat varying vec2 lean;
 flat varying float id;
 flat varying float count;
 void main(){
  float c=cos(place.w),s=sin(place.w);
  mat2 spin=mat2(c,-s,s,c);
  size=form.xyz;id=seed;
  lean=spin*wind;
  vec3 room=vec3(size.x+.42*size.z,size.z*1.38,size.y+.42*size.z);
  local=vec3(position.x*room.x,position.y*room.y,position.z*room.z);
  local.xz+=lean*size.z*.6*step(.5,position.y);
  vec2 flatAt=local.xz*spin;
  vec3 world=place.xyz+vec3(flatAt.x,local.y+dot(tilt,flatAt),flatAt.y);
  vec3 d=eye-place.xyz;
  // Lean the base with the slope of the ground, while the flame stays upright.
  eyeAt=vec3(spin*d.xz,d.y-dot(tilt,d.xz)).xzy;
  // Nearer and larger flames need finer steps.
  count=clamp(steps*(.5+3.*size.z/max(.3,distance(world,eye))),12.,steps);
  gl_Position=size.z<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(world*.001,1.);
 }`
const flameFragment=`
 varying vec3 local;
 flat varying vec3 eyeAt,size;
 flat varying vec2 lean;
 flat varying float id;
 flat varying float count;
 uniform highp sampler3D noise3;
 uniform float t;
 uniform vec2 depthTerms;
 uniform vec3 forward;
 float tex(vec3 p){return textureLod(noise3,p,0.).x;}
 float dither(vec2 p){return fract(52.9829189*fract(dot(floor(p),vec2(.06711056,.00583715))));}
 void main(){
  vec3 ray=normalize(local-eyeAt),inv=1./(ray+vec3(1e-6));
  float H=size.z;
  vec2 reach=size.xy+.42*H,drift=lean*H*.6;
  vec3 lo=vec3(-reach+min(drift,0.),0.).xzy,hi=vec3(reach+max(drift,0.),H*1.38).xzy;
  vec3 a=(lo-eyeAt)*inv,b=(hi-eyeAt)*inv,c=min(a,b),d=max(a,b);
  float near=max(.02,max(c.x,max(c.y,c.z))),far=min(d.x,min(d.y,d.z));
  if(far<=near)discard;
  float ds=(far-near)/count,at=near+ds*dither(gl_FragCoord.xy);
  // Tongues grow with the flame, but more slowly than its height.
  float s=.21*pow(H,.75)+.03,rise=(.75+1.55*sqrt(H))*.25/(s*2.1),sum=0.,mean=0.;
  float deep=.34*(size.y+.10*H)+.02,core=7.*deep;
  vec3 offset=vec3(id,id*7.3,id*3.1);
  float puff=.12*sin(6.2832*(1.5/sqrt(size.x*2.+.1)*t+id*9.));
  for(int i=0;i<58;i++){
   if(at>=far)break;
   vec3 p=eyeAt+ray*at;
   float h=p.y/H,k=clamp(h,0.,1.4);
   p.xz-=lean*H*k*sqrt(k);
   // Read the noise only where the flame can reach.
   vec2 room=size.xy*1.5+s*1.15*k+.02+vec2(0.,.2*size.x*smoothstep(.5,2.5,size.x/size.y));
   if(h>0.&&h<1.36&&dot(p.xz/room,p.xz/room)<1.){
    vec3 q=vec3(p.x,p.y/2.1,p.z)*(.25/s);
    q.y-=rise*t;q+=offset;
    // The flame snakes more and more as it rises.
    vec2 turn=vec2(tex(q*.62),tex(q.zyx*.62+.37))-.46;
    p.xz+=turn*s*3.4*k;
    // The burning edge is not straight. It wanders and has gaps.
    p.z+=size.x*.55*(tex(vec3(p.x*.13/size.x,id,.3))-.46)*2.*smoothstep(.5,2.5,size.x/size.y);
    float e=length(p.xz/size.xy);
    if(e<1.9){
     // Neighbouring tongues reach different heights, and each one pulses.
     vec3 foot=vec3(p.x*.17/s,t*(.16+.10/(H+.4)),p.z*.17/s)+offset.zxy;
     float tall=(.20+1.30*smoothstep(.26,.70,tex(foot)))*(1.-.42*min(1.,e*e))+puff;
     float y=h/max(tall,.06);
     float n=.62*tex(q*1.55+turn.xyx*.35)+.38*tex(q*3.9);
     float shape=1.-.92*e-pow(y,1.25)+(n-.47)*(.55+2.3*k);
     float f=smoothstep(0.,.46,shape);
     // Brighter sheets inside, with a clear foot just above the fuel.
     float hot=f*f*(1.2-.62*k)*(.45+1.25*smoothstep(.34,.62,n))*mix(.25,1.,smoothstep(0.,.14,h));
     sum+=hot*ds;mean+=hot*ds*at;
    }
    // The core is already white, so nothing behind it shows.
    if(sum>core)break;
   }
   at+=ds;
  }
  if(sum<1e-4)discard;
  mean/=sum;
  float glow=sum/deep;
  if(glow<.012)discard;
  // Soot glows from red through orange to yellow-white where the flame is thick.
  vec3 color=1.-exp(-glow*vec3(3.,1.35,.56));
  float cover=1.-exp(-1.5*glow),close=smoothstep(.15,.7,mean);
  // Stones and soil inside the flame should not cut a hard hole in it.
  float z=max(.0003,max(near,mean-.5*size.y-.10*H-.04)*FORWARD*.001);
  gl_FragDepth=clamp(.5+.5*(depthTerms.y-depthTerms.x*z)/z,0.,1.);
  gl_FragColor=vec4(color,cover*.78)*close;
 }`
const puffs=6
const wispVertex=`
 attribute vec4 place;
 attribute vec4 form;
 uniform vec3 eye,right,up;
 uniform vec2 wind;
 uniform float t;
 varying vec2 at;
 varying float strength;
 flat varying float id;
 void main(){
  float life=2.4+1.7*fract(place.w*5.7),phase=t/life+form.w,age=fract(phase);
  id=fract(place.w*3.7+floor(phase)*.377+form.w);
  at=position.xy;
  float H=form.z,h=age*life*(.75+.5*sqrt(H));
  vec3 p=place.xyz+vec3(0.,H*.75+h,0.);
  p.xz+=wind*(H+1.9*h)+h*.22*vec2(sin(id*40.),cos(id*31.));
  float wide=(.16+.42*H)*(1.+3.2*age);
  strength=smoothstep(0.,.14,age)*pow(1.-age,1.4)*smoothstep(.08,.4,H)*smoothstep(1.,4.,distance(eye,p)-wide);
  p+=(right*position.x+up*position.y*1.35)*wide;
  gl_Position=strength<.004?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p*.001,1.);
 }`
const wispFragment=`
 varying vec2 at;
 varying float strength;
 flat varying float id;
 uniform highp sampler3D noise3;
 uniform float t;
 uniform vec3 camGain;
 void main(){
  float r=length(at);
  if(r>1.)discard;
  vec3 q=vec3(at*.13+id,id*5.+t*.03);
  float n=.6*texture(noise3,q).x+.4*texture(noise3,q*2.7+.2).x;
  float d=smoothstep(.0,.62,1.-r+(n-.5)*1.7)*(1.-r*r);
  float a=.5*d*strength;
  gl_FragColor=vec4(vec3(.165,.168,.178)*camGain*(.7+.7*n)*a,a);
 }`

export function createGroundFire({ground}){
 const list=hearths(),n=list.length
 const instanced=(base,count,sizes)=>{
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',base.attributes.position);g.setIndex(base.index);g.instanceCount=count
  for(const [k,size] of Object.entries(sizes))g.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(count*size),size).setUsage(T.DynamicDrawUsage))
  return g
 }
 const uniforms={noise3:{value:null},t:{value:0},eye:{value:new T.Vector3()},wind:{value:wind},steps:{value:steps.full},
  depthTerms:{value:new T.Vector2()},forward:{value:new T.Vector3()},right:{value:new T.Vector3()},up:{value:new T.Vector3()},camGain:sceneLight.camGain}
 const blend={transparent:true,premultipliedAlpha:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,depthTest:true,depthWrite:false}
 const flames=new T.Mesh(instanced(new T.BoxGeometry(2,1,2).translate(0,.5,0),n,{place:4,form:4,seed:1,tilt:2}),new T.ShaderMaterial({uniforms,side:T.BackSide,...blend,
  vertexShader:flameVertex.replace(' flat varying float id;',' flat varying float id;\n varying float ahead;\n uniform vec3 forward;')
   .replace('gl_Position=','ahead=dot(world-eye,forward)/distance(local,eyeAt);\n  gl_Position='),
  fragmentShader:flameFragment.replace('uniform vec3 forward;','varying float ahead;').replace('FORWARD','ahead')}))
 const wisps=new T.Mesh(instanced(new T.PlaneGeometry(2,2),n*puffs,{place:4,form:4}),new T.ShaderMaterial({uniforms,...blend,vertexShader:wispVertex,fragmentShader:wispFragment}))
 flames.frustumCulled=wisps.frustumCulled=false
 wisps.renderOrder=1;flames.renderOrder=2
 let placed=false,lit=false
 function light(t){
  const on=t>firstFire&&t<aftermathEnd,now=glowUniforms.glowNow.value
  if(!on||!lit){now.set(0,0,0,0);glowUniforms.scorched.value=0;return}
  const sum=[0,0,0,0],full=[0,0,0,0]
  list.forEach((o,i)=>{const k=groupOf(o,i),[a,,h]=hearthAt(o,t);sum[k]+=h*a;full[k]+=o.h*o.a})
  // Firelight wavers at a few cycles a second.
  now.fromArray(sum.map((s,k)=>Math.min(5,s/full[k])*(1+.13*Math.sin(t*13.1+k*2)+.10*Math.sin(t*21.7+k*5)+.08*Math.sin(t*7.3+k))))
  glowUniforms.scorched.value=ease(2,8,t)*(1-ease(aftermathEnd-5,aftermathEnd,t))
 }
 function update(camera,t,compact){
  const e=uniforms.eye.value.copy(camera.position).multiplyScalar(1000)
  if(!placed){
   const height=ground()
   const at=(x,z)=>relief(x,z)[0]+(height?height(x,z):0)
   for(const o of list){
    const d=Math.max(.12,.7*o.a),limit=v=>Math.max(-1.1,Math.min(1.1,v))
    o.y=(at(o.x,o.z)+at(o.x+d,o.z)+at(o.x-d,o.z)+at(o.x,o.z+d)+at(o.x,o.z-d))/5-.03
    o.tilt=[limit((at(o.x+d,o.z)-at(o.x-d,o.z))/(2*d)),limit((at(o.x,o.z+d)-at(o.x,o.z-d))/(2*d))]
   }
   placed=!!height
  }
  const order=list.map(o=>[(o.x-e.x)**2+(o.y-e.y)**2+(o.z-e.z)**2,o]).sort((a,b)=>b[0]-a[0])
  const at=flames.geometry.attributes,to=wisps.geometry.attributes
  order.forEach(([,o],i)=>{
   const [a,b,h]=hearthAt(o,t)
   at.place.setXYZW(i,o.x,o.y,o.z,o.turn);at.form.setXYZW(i,a,b,h,0);at.seed.setX(i,o.seed);at.tilt.setXY(i,...o.tilt)
   for(let k=0;k<puffs;k++){
    to.place.setXYZW(i*puffs+k,o.x,o.y,o.z,o.seed)
    to.form.setXYZW(i*puffs+k,a,b,h,(k+.6*((o.seed*(k+3)*7.7)%1))/puffs)
   }
  })
  for(const g of [at,to])for(const k of ['place','form','seed','tilt'])if(g[k])g[k].needsUpdate=true
  uniforms.t.value=t;uniforms.steps.value=compact?steps.compact:steps.full
  const p=camera.projectionMatrix.elements,m=camera.matrixWorld.elements
  uniforms.depthTerms.value.set(p[10],p[14]);camera.getWorldDirection(uniforms.forward.value)
  uniforms.right.value.set(m[0],m[1],m[2]);uniforms.up.value.set(m[4],m[5],m[6])
  flames.visible=wisps.visible=t>firstFire&&t<aftermathEnd
 }
 return {objects:[wisps,flames],light,update,prepare(noise){uniforms.noise3.value=noise;if(!lit){glowMaps(list);lit=true}}}
}
