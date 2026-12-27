import * as T from 'three'
import {clamp,rad} from './data.js'
import {aftermathEnd,sinceContact} from './aftermath.js'
import {smoother} from './arrival.js'
import {crater,craterScale,deposit,thrownBox,wingMark,relief,rimPoint,rimRatio,seededRandom,setRuler} from './craterProfile.js'
import {debrisScene} from './debrisScene.js'
import {g} from './debrisModel.js'
import {roadProfile,roadShader,surveyShader} from './terrainRoad.js'
import {coverShader,coverUniforms} from './streetSurface.js'
import {sunVector} from './sky.js'
import {linkShaders} from './readyShaders.js'
import {glowShader,glowUniforms} from './groundFire.js'
import {lightShader,lightUniforms} from './sceneLight.js'

// A detailed patch of ground in metres, set into the surveyed neighbourhood.
// It shares the flight scene's camera and depth, so poles, buildings and
// trees stand in front of it correctly and its edge blends into the survey.
const vertex=`
 #include <common>
 #include <shadowmap_pars_vertex>
 varying vec3 world;
 varying vec3 surfaceNormal;
 varying vec3 state;
 varying vec2 rest;
 attribute vec3 damage;
 attribute float lift;
 uniform float open;
 void main(){
  // Open the finished surface outwards from its centre, keeping the road
  // beyond it in place. At open=1 nothing is displaced.
  rest=position.xz-vec2(${crater.east},${crater.south.toFixed(3)});
  world=position;
  world.xz=position.xz-rest*(1.-mix(open,1.,smoothstep(8.,18.,length(rest))));
  world.y-=lift*(1.-open);
  surfaceNormal=normal;
  state=damage;
  vec3 transformedNormal=normalMatrix*normal;
  vec4 worldPosition=vec4(world,1.);
  #include <shadowmap_vertex>
  gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
 }`

// Volume noise keeps the same grain on the floor and the steep walls.
const grain=`
 float grainHash(vec3 p){
  p=fract(p*.1031);
  p+=dot(p,p.zyx+31.32);
  return fract((p.x+p.y)*p.z);
 }
 // Value noise in x, with its exact slope in yzw.
 vec4 grainNoise(vec3 p){
  vec3 i=floor(p),t=fract(p),u=t*t*(3.-2.*t),du=6.*t*(1.-t);
  float a=grainHash(i),b=grainHash(i+vec3(1,0,0)),c=grainHash(i+vec3(0,1,0)),d=grainHash(i+vec3(1,1,0));
  float e=grainHash(i+vec3(0,0,1)),f=grainHash(i+vec3(1,0,1)),g=grainHash(i+vec3(0,1,1)),h=grainHash(i+vec3(1));
  float xy=a-b-c+d,yz=a-c-e+g,zx=a-b-e+f,all=-a+b+c-d+e-f-g+h;
  return vec4(
   a-.5+(b-a)*u.x+(c-a)*u.y+(e-a)*u.z+xy*u.x*u.y+yz*u.y*u.z+zx*u.z*u.x+all*u.x*u.y*u.z,
   du*(vec3(b,c,e)-a+vec3(xy,yz,zx)*u.yzx+vec3(zx,xy,yz)*u.zxy+all*u.yzx*u.zxy));
 }
 // Turn each octave so that no direction repeats, and leave it out as it
 // becomes finer than a pixel.
 vec4 clods(vec3 p,float pixel){
  const mat3 turn=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
  mat3 m=turn;
  vec4 sum=vec4(0.);
  float weight=1.,f=2.3;
  for(int i=0;i<7;i++){
   float w=weight*(1.-smoothstep(.22,.75,pixel*f));
   if(w<=0.)break;
   vec4 n=grainNoise(m*p*f+float(i)*vec3(3.7,1.9,8.3));
   sum+=w*vec4(n.x,f*(n.yzw*m));
   m=turn*m;
   f*=2.17;weight*=.61;
  }
  return sum;
 }`
const fragment=`
 #include <common>
 #include <packing>
 #include <lights_pars_begin>
 #include <shadowmap_pars_fragment>
 #include <shadowmask_pars_fragment>
 uniform sampler2D survey;
 uniform sampler2D scars;
 uniform sampler2D thrownMap;
 uniform float after;
 uniform bool ready;
 uniform float open;
 uniform float reveal;
 uniform vec3 sun;
 varying vec2 rest;
 varying vec3 world;
 varying vec3 surfaceNormal;
 varying vec3 state;
 ${lightShader}
 ${roadShader}
 ${coverShader}
 ${grain}
 ${surveyShader}
 ${glowShader}
 void main(){
  vec2 p=world.xz,q=p-vec2(${crater.east},${crater.south.toFixed(3)});
  float away=length(q);
  // The surroundings of the opening arrive with it. The edge then settles
  // into the survey of the same road.
  float alpha=smoothstep(0.,.4,open)*(1.-smoothstep(mix(5.5,23.,reveal),mix(13.,31.,reveal),away));
  if(alpha<.004)discard;
  vec2 uv=(p+vec2(130.,170.))/vec2(280.,360.);
  uv.y=1.-uv.y;
  float s=p.x+.036*p.y;
  vec3 raw=texture2D(survey,uv).rgb;
  raw=clamp(raw+.5*clamp(raw-texture2D(survey,uv,1.35).rgb,-.105,.105),0.,1.);
  float pixel=sqrt(length(dFdx(world))*length(dFdy(world))),finished=covered*overcast;
  raw=clearSurvey(raw,survey,uv,p*.001,280.);
  if(finished>0.){
   float depth;
   vec3 tone=clearSurvey(clearedTone(uv,depth),cleared,uv,p*.001,280.);
   raw=mix(raw,groundCover(tone,depth,p,max(.002,pixel)),finished);
  }
  if(!ready)raw=s< -5.1?vec3(.27,.31,.18):vec3(.55);
  // Outside the reach of the damage this is the same road as the terrain.
  vec3 road=pavement(raw,p*.001,finished);
  vec4 coarse=clods(world,pixel),small=clods(world*7.3+4.1,pixel*7.3);
  float clod=coarse.x,fine=small.x;
  float d=state.x+.05*clod;
  float hood=between(s,-2.68,8.68,pixel);
  float lawn=1.-smoothstep(-5.2,-5.05,s);
  // Stone chippings in the wearing course and a brushed concrete path.
  road*=1.+(hood*.15+(1.-hood)*(1.-lawn)*.07)*fine;
  road*=1.+.07*clod*(1.-lawn);
  float scar=mix(1.,texture2D(scars,rest/20.+.5).r,1.-smoothstep(9.3,9.9,max(abs(rest.x),abs(rest.y))));

  float earth=clamp(state.y*1.5+.55*clod*step(.02,state.y)+1.-smoothstep(-.03,.07,d),0.,1.);
  float band=world.y+.16*clod;
  // An NTSB photograph shows pale limestone fill over damp grey sand.
  vec3 soil=mix(vec3(.40,.385,.355),vec3(.655,.63,.575),smoothstep(-1.02,-.02,band));
  soil=mix(soil,vec3(.765,.735,.67),.55*smoothstep(.1,.55,state.y+.6*clod));
  soil*=1.+.46*clod+.42*fine;
  soil=mix(soil,soil*vec3(.76,.745,.72),earth>0.?smoothstep(.05,.42,grainNoise(world*1.7+9.).x):0.);
  // A broken dark wearing course above the granular base at the road edge.
  float layer=smoothstep(-.15,-.08,band)*(1.-smoothstep(.03,.09,d));
  float base=smoothstep(-.42,-.3,band)*(1.-smoothstep(-.15,-.08,band))*(1.-smoothstep(.03,.09,d));
  soil=mix(soil,vec3(.53,.51,.475)*(1.+.8*fine+.3*clod),base*hood*.7);
  soil=mix(soil,vec3(.185,.178,.172)*(1.+1.1*fine),layer*hood*.92);
  vec3 color=mix(road*scar,soil,earth);
  // Loose earth thins out across the road, path and grass.
  float thrown=1.-smoothstep(.0,1.5,d+.9*clod+.5*fine);
  color=mix(color,vec3(.66,.63,.565)*(1.+.7*fine),thrown*(1.-earth)*.62);
  // Pale fill along the trails seen from the air. It lands from the crater out.
  float cover=texture2D(thrownMap,(p-vec2(${thrownBox.east}.,${thrownBox.south}.))/vec2(${thrownBox.width}.,${thrownBox.height}.)).r;
  cover*=smoothstep(0.,.6,after-.05-away/28.);
  float broken=.7*clod+1.05*fine;
  float strewn=smoothstep(.42,.72,cover+broken*smoothstep(0.,.25,cover));
  strewn=max(strewn,.3*cover*cover);
  vec3 fill=mix(vec3(.58,.545,.495),vec3(.90,.865,.81),clamp(.62+1.*clod+1.1*fine,0.,1.));
  color=mix(color,fill,strewn*(1.-earth)*.9);

  float bare=max(earth,max(.6*thrown,.8*strewn));
  vec3 slope=coarse.yzw*mix(.02*lawn,.085,bare)+7.3*small.yzw*mix(mix(.0022,.03,lawn),.016,bare);
  vec3 normal=normalize(surfaceNormal);
  slope-=normal*dot(slope,normal);
  normal=normalize(normal-slope*(1.-smoothstep(9.,14.,away)));
  // A level surface has a brightness of one, as in the surrounding survey.
  // The nearest weather report gave an overcast ceiling, so most of the light
  // is diffuse. The strength of the direct part is a display choice.
  float sunlight=max(dot(normal,sun),0.)/sun.y;
  float shadow=mix(1.,getShadowMask(),open*smoothstep(.8,2.2,after)*(1.-smoothstep(9.,10.8,away)));
  float cavity=1.-.44*state.z*smoothstep(.1,-1.,world.y);
  float light=cavity*(.80*(.5+.5*normal.y)+.03*bare*(1.-normal.y))+.20*min(sunlight,1.6)*shadow;
  color*=light;
  vec3 ray=normalize(cameraPosition-world);
  float sheen=pow(1.-max(0.,dot(normal,ray)),4.);
  color+=vec3(.11,.12,.135)*sheen*hood*(1.-earth)*(1.-smoothstep(9.,14.,away));
  // Soot around each fire, with a few embers in it.
  float charred=scorched>0.?scorchAt(p+.16*vec2(clod,fine)):0.;
  float soot=smoothstep(.08,.75,charred+.35*clod+.2*fine)*step(.001,charred);
  color=mix(color,color*vec3(.24,.225,.215),soot*.86);
  vec3 lit=underCloud(max(vec3(.02),color),normalize(mix(vec3(0.,1.,0.),vec3(.35,.92,0.),bare)));
  lit=firelit(lit,color,world,normal,ray,.35+.65*hood*(1.-earth));
  if(charred>.7){
   float ember=smoothstep(.24,.5,clods(world*27.,pixel*27.).x+.5*fine)*smoothstep(.72,.98,charred)*min(1.,glowAt(p)*.25);
   lit=max(lit,ember*vec3(.62,.19,.06));
  }
  gl_FragColor=vec4(lit,alpha);
 }`

function thrownTexture(){
 const n=8,w=thrownBox.width*n,h=thrownBox.height*n,data=new Uint8Array(w*h)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++)
  data[j*w+i]=255*deposit(thrownBox.east+(i+.5)/n,thrownBox.south+(j+.5)/n)
 const t=new T.DataTexture(data,w,h,T.RedFormat)
 t.unpackAlignment=1
 t.magFilter=t.minFilter=T.LinearFilter
 t.needsUpdate=true
 return t
}

function roadGeometry(field){
 // Five-centimetre spacing near the opening, graded out to the edge.
 const axis=Array.from({length:289},(_,i)=>{
  const d=Math.abs(i-144)
  return Math.sign(i-144)*(.05*d+Math.max(0,d-96)**3*.00024)
 })
 const n=axis.length,pos=new Float32Array(n*n*3),damage=new Float32Array(n*n*3),lift=new Float32Array(n*n)
 const index=new Uint32Array(6*(n-1)**2)
 let at=0
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=j*n+i,x=axis[i]+crater.east,z=axis[j]+crater.south
  const [y,d,w,c]=relief(x,z)
  pos.set([x,field(x,z)+y,z],k*3)
  damage.set([d,w,c],k*3)
  lift[k]=y
  if(i&&j){
   index.set([k-n-1,k-1,k-n,k-n,k-1,k],at)
   at+=6
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(pos,3))
 g.setAttribute('damage',new T.BufferAttribute(damage,3))
 g.setAttribute('lift',new T.BufferAttribute(lift,1))
 g.setIndex(new T.BufferAttribute(index,1))
 g.computeVertexNormals()
 return g
}

// Synthetic pavement cracks and ambient occlusion. This is a render texture,
// not a road-mark survey. Only the few large slabs named below have places
// taken from the aerial video.
function fragments(field){
 const random=seededRandom(722)
 const layer=document.createElement('canvas')
 layer.width=layer.height=1536
 const c=layer.getContext('2d')
 c.fillStyle='white';c.fillRect(0,0,layer.width,layer.height)
 c.translate(layer.width/2,layer.height/2)
 c.scale(layer.width/20,layer.height/20)
 c.translate(-crater.east,-crater.south)
 c.lineJoin='bevel'
 const positions=[],colors=[]
 function crack(x,z,a,len,width,branch){
  const n=Math.ceil(len/.17)
  for(let i=0;i<n;i++){
   const angle=a+(random()-.5)*1.5
   const dx=Math.cos(angle)*len/n,dz=Math.sin(angle)*len/n
   c.lineWidth=width*(1-.81*i/n)
   c.strokeStyle='rgba(0,0,0,.86)'
   c.beginPath();c.moveTo(x,z);c.lineTo(x+=dx,z+=dz);c.stroke()
   if(branch&&random()<.11)crack(x,z,a+(random()<.5?1:-1),random()*.9+.22,width*.46,false)
  }
 }
 // The wing and winglet impression, scored lightly into the surfacing.
 for(let i=0;i<66*(wingMark.length-1);i++){
  const k=random()*(wingMark.length-1),j=Math.min(Math.floor(k),wingMark.length-2),f=k-j
  const [p,q]=[wingMark[j],wingMark[j+1]],long=Math.hypot(q[0]-p[0],q[1]-p[1])
  if(random()>long/3)continue
  const ux=(q[0]-p[0])/long,uz=(q[1]-p[1])/long
  const off=(random()+random()-1)*(j<3?.15:j<5?.09:.05),r=Math.min(long*.5,.1+random()*.5)
  const x=p[0]+f*(q[0]-p[0])-uz*off,z=p[1]+f*(q[1]-p[1])+ux*off
  c.lineWidth=.012+random()*.04
  c.strokeStyle='rgba(0,0,0,'+(.10+.16*random())+')'
  c.beginPath();c.moveTo(x-ux*r,z-uz*r)
  c.lineTo(x+(random()-.5)*.05,z+(random()-.5)*.05);c.lineTo(x+ux*r,z+uz*r);c.stroke()
 }
 c.lineWidth=.15;c.strokeStyle='rgba(0,0,0,.17)'
 c.beginPath();for(const p of wingMark)c.lineTo(...p)
 c.stroke()
 for(let i=0;i<21;i++){
  const a=i*2*Math.PI/21
  const p=rimPoint(a,rimRatio(a)-.026)
  crack(...p,a+(random()-.5)*.51,.39+random()**2*3.1,.013+random()**2*.062,true)
 }
 const shade=c.createRadialGradient(0,0,0,0,0,1)
 shade.addColorStop(0,'rgba(0,0,0,.68)')
 shade.addColorStop(.57,'rgba(0,0,0,.34)')
 shade.addColorStop(1,'rgba(0,0,0,0)')
 c.fillStyle=shade
 function plate(x,z,r,angle,thick,rise,color,dark=1){
  const [h,d]=relief(x,z),ground=h+field(x,z)
  const y=ground+thick*.42
  const ca=Math.cos(angle),sa=Math.sin(angle),f=.48+.43*random()
  c.save();c.globalAlpha=dark;c.translate(x+.04*r,z-.12*r);c.rotate(angle)
  c.scale(r*1.52,r*f*1.59);c.fillRect(-1,-1,2,2);c.restore()
  const n=4+Math.floor(4*random()),ring=[]
  for(let i=0;i<n;i++){
   const a=2*Math.PI*(i+.37*random())/n,scale=r*(.73+.34*random())
   const u=scale*Math.cos(a),v=scale*Math.sin(a)*f
   const px=x+u*ca-v*sa,pz=z+u*sa+v*ca
   const py=y-u/r*rise+(random()-.5)*thick*.26
   // The lower faces extend down through the irregular terrain.
   ring.push([[px,py,pz],[px,Math.min(py-thick,ground-.03,field(px,pz)+relief(px,pz)[0]-.02),pz]])
  }
  const top=[x,y+thick*.26,z],col=new T.Color(color).multiplyScalar((.77+.35*random())*(d<-.24?.64:1))
  function face(a,b,e,light){
   positions.push(...a,...b,...e)
   for(let j=0;j<3;j++)colors.push(col.r*light,col.g*light,col.b*light)
  }
  for(let i=0;i<n;i++){
   const [p,b]=ring[i],[q,d]=ring[(i+1)%n]
   face(top,q,p,.86+.22*random())
   face(p,q,d,.62);face(d,b,p,.69)
  }
 }
 // Large sections of uplifted surfacing and curb at the perimeter.
 for(let i=0;i<30;i++){
  const a=i*2*Math.PI/30
  if(Math.cos(a)<-.4||random()<.23)continue
  const p=rimPoint(a,rimRatio(a)+.065)
  plate(...p,.21+random()*.27,a,.08+random()*.08,.03+random()*.105,p[0]<-2.63?0xbbb3a3:0x77716f)
 }
 // Smaller pieces of broken surfacing, tilted against the rim.
 for(let i=0;i<150;i++){
  const a=random()*2*Math.PI
  if(Math.cos(a)<-.5)continue
  const p=rimPoint(a,.98+random()**2*.62)
  plate(...p,.035+random()**2*.13,a+random()*3,.03+random()*.05,.01+random()*.05,p[0]<-2.63?0xada597:0x5f5b58)
 }
 // Slabs that stand out in the aerial video, as [east, south, radius].
 for(const [x,z,r] of [[-14.5,1.4,.85],[-1.1,-10.7,.8],[-2.6,-9.4,.7],[-.4,5.1,.55],[.9,3.4,.5],[-6.6,-8.7,.5]])
  plate(x,z,r,random()*3,.12,.06+.12*random(),x<-2.63?0xc4beb1:0x8b8680,.4)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.computeVertexNormals()
 const material=gritty(new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.96,side:T.DoubleSide}))
 const texture=new T.CanvasTexture(layer)
 texture.flipY=false
 texture.anisotropy=4
 return {mesh:new T.Mesh(g,material),texture}
}

// One irregular boulder shape per seed. Vertices on a shared corner move
// together, so each stone stays closed.
function rock(seed,detail){
 const g=new T.IcosahedronGeometry(1,detail),p=g.attributes.position,v=new T.Vector3()
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i)
  const k=1+.17*Math.sin(v.x*3.1+seed)+.14*Math.sin(v.y*4.3+seed*2.1)+.13*Math.sin(v.z*5.2+seed*3.7)
  p.setXYZ(i,v.x*k,v.y*k*.72,v.z*k*.88)
 }
 g.computeVertexNormals()
 return g
}
// Add a fine surface grain to the plain colours of the slabs and stones.
function gritty(material,after){
 material.onBeforeCompile=shader=>{
  if(after)shader.uniforms.after=after
  Object.assign(shader.uniforms,lightUniforms(true),glowUniforms)
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 grit;\nvarying vec3 gritWorld;'+(after?'\nuniform float after;\nattribute vec4 thrown;':''))
   .replace('#include <project_vertex>',after?`
    // A stone thrown out of the opening moves along its arc to its resting
    // place. The offset from that place is zero once it has landed.
    vec4 mvPosition=instanceMatrix*vec4(transformed,1.);
    grit=mvPosition.xyz;
    float t=min(after,thrown.w);
    mvPosition.xyz+=thrown.xyz*(t-thrown.w)-vec3(0.,${(g/2).toFixed(3)}*(t*t-thrown.w*thrown.w),0.);
    gritWorld=(modelMatrix*mvPosition).xyz;
    mvPosition=modelViewMatrix*mvPosition;
    gl_Position=projectionMatrix*mvPosition;`:'#include <project_vertex>\n grit=position;\n gritWorld=(modelMatrix*vec4(transformed,1.)).xyz;')
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 grit;\nvarying vec3 gritWorld;\n'+grain+lightShader+glowShader)
   .replace('#include <dithering_fragment>','#include <dithering_fragment>\n vec3 plain=gl_FragColor.rgb;\n vec3 facing=inverseTransformDirection(normal,viewMatrix);\n gl_FragColor.rgb=firelit(underCloud(plain,vec3(0.,.92,.39)),plain,gritWorld,facing,normalize(cameraPosition-gritWorld),.3);')
   .replace('#include <color_fragment>',`#include <color_fragment>
    float gritPixel=max(length(dFdx(grit)),length(dFdy(grit)));
    diffuseColor.rgb*=1.+.5*clods(grit*3.,gritPixel*3.).x+.75*clods(grit*17.,gritPixel*17.).x;`)
 }
 return material
}
function rubble(after){
 const random=seededRandom(1911),group=new T.Group()
 const material=gritty(new T.MeshStandardMaterial({roughness:.97,flatShading:true}),after)
 const shapes=[rock(1,1),rock(2.6,1),rock(4.4,0),rock(5.7,0)]
 const lists=shapes.map(()=>[])
 const obj=new T.Object3D(),colour=new T.Color()
 function stone(x,z,size,shade,i){
  const [y,d]=relief(x,z)
  obj.position.set(x,y+size*.3,z)
  obj.rotation.set(random()*3,random()*6.3,random()*3)
  obj.scale.setScalar(size)
  obj.updateMatrix()
  colour.set(shade).multiplyScalar((.72+.5*random())*(d<-.3?.66:1))
  // The launch that lands here. Drag matters little to a stone this close.
  const dx=x-crater.east,dz=z-crater.south,away=Math.hypot(dx,dz),e=(20+34*random())*rad
  const speed=Math.sqrt(g*away/Math.sin(2*e)),time=away/(speed*Math.cos(e))||0
  lists[size>.03?i%2:2+i%2].push([obj.matrix.clone(),colour.clone(),[dx/time||0,speed*Math.sin(e)||0,dz/time||0,time]])
 }
 const pale=()=>random()<.5?0xc9c2b2:random()<.6?0xa49c8d:0xdcd6c8
 for(let i=0;i<4200;i++){
  const a=random()*2*Math.PI,west=Math.cos(a)<-.45
  // Most of the loose material lies on the spoil to the west.
  if(!west&&random()<.34)continue
  const r=.35+(west?.72:.69)+random()**2.4*(west?1.5:1.35)-.16*random()
  const [x,z]=rimPoint(a,r)
  // Gather the stones into uneven drifts, with few of any size.
  if(random()>.5+.5*Math.sin(2.3*x+1.1*z)*Math.sin(1.7*z-.9*x+2))continue
  stone(x,z,.006+random()**11*(west?.15:.1),!west&&x>-2.7&&random()<.56?0x4a4846:pale(),i)
 }
 // Broken pavement and fill along the trails seen from the air.
 for(let i=0;i<19000;i++){
  const x=thrownBox.east+random()*thrownBox.width,z=thrownBox.south+random()*thrownBox.height,cover=deposit(x,z)
  if(random()>cover**1.4||relief(x,z)[1]<.05)continue
  stone(x,z,.018+random()**7*.17,random()<.16?0x4a4744:pale(),i)
 }
 // A thin scatter over the lawn and road between them.
 for(let i=0;i<900;i++){
  const a=random()*2*Math.PI,r=4+24*random()**1.3,x=crater.east+r*Math.cos(a),z=crater.south+r*Math.sin(a)
  if(random()>(x<-3?.9:.35)||relief(x,z)[1]<.05)continue
  stone(x,z,.02+random()**6*.09,random()<.35?0x4a4744:pale(),i)
 }
 lists.forEach((list,k)=>{
  const mesh=new T.InstancedMesh(shapes[k],material,list.length)
  list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
  mesh.geometry.setAttribute('thrown',new T.InstancedBufferAttribute(new Float32Array(list.flatMap(l=>l[2])),4))
  mesh.frustumCulled=false
  mesh.castShadow=mesh.receiveShadow=true
  group.add(mesh)
 })
 return group
}

// Short blades on the surveyed lawn. Colour and presence come from the
// aerial photo at the root. Individual blades are illustrative.
function lawn(uniforms){
 const random=seededRandom(407),blades=6
 const position=[],index=[],along=[]
 for(let b=0;b<blades;b++){
  const a=random()*6.28,r=.085*Math.sqrt(random()),x=r*Math.cos(a),z=r*Math.sin(a)
  const lean=a+random()*2-1,bend=.035+.05*random(),h=.055+.055*random()
  const c=Math.cos(lean),s=Math.sin(lean),start=along.length/3
  for(const [t,w] of [[0,1],[.55,.8],[1,0]])for(const side of w?[-1,1]:[0]){
   position.push(x+c*bend*t*t,h*t,z+s*bend*t*t)
   along.push(t,-s*side*w,c*side*w)
  }
  index.push(start,start+1,start+2,start+1,start+3,start+2,start+2,start+3,start+4)
 }
 const geometry=new T.InstancedBufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(position,3))
 geometry.setAttribute('along',new T.Float32BufferAttribute(along,3))
 geometry.setIndex(index)
 const root=[]
 for(let i=0;i<38000;i++){
  const a=random()*2*Math.PI,r=2.6+random()**1.55*25
  const x=crater.east+r*Math.cos(a),z=crater.south+r*Math.sin(a),s=x+.036*z
  if(s>-5.18-.05*random()||random()<deposit(x,z)*1.15)continue
  const [,d,mound]=relief(x,z)
  if(d<.12||mound>.05+random()*.3)continue
  root.push(x,relief(x,z)[0],z,random())
 }
 geometry.setAttribute('root',new T.InstancedBufferAttribute(new Float32Array(root),4))
 geometry.instanceCount=root.length/4
 const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
  uniforms,side:T.DoubleSide,
  vertexShader:`
   attribute vec3 along;
   attribute vec4 root;
   uniform sampler2D survey;
   uniform sampler2D cleared;
   uniform float covered;
   uniform float reveal;
   uniform float pixelAngle;
   uniform vec3 sun;
   varying vec3 tint;
   varying vec3 blade;
   void main(){
    vec2 uv=(root.xz+vec2(130.,170.))/vec2(280.,360.);
    vec3 photo=covered>0.?textureLod(cleared,vec2(uv.x,1.-uv.y),0.).rgb:textureLod(survey,vec2(uv.x,1.-uv.y),0.).rgb;
    float green=smoothstep(.005,.05,photo.g-.5*(photo.r+photo.b));
    float turn=root.w*6.2832,c=cos(turn),s=sin(turn);
    mat2 spin=mat2(c,s,-s,c);
    float away=distance(cameraPosition,root.xyz);
    float size=green*reveal*(.7+.6*fract(root.w*17.3))
     *(1.-smoothstep(17.,27.,length(root.xz-vec2(${crater.east},${crater.south.toFixed(3)}))))*(1.-smoothstep(28.,52.,away));
    vec3 p=position*size;
    p.xz=spin*p.xz;
    // Keep a blade close to half a pixel wide so that it does not sparkle.
    float width=max(.0042,.42*pixelAngle*away)*size;
    p.xz+=spin*along.yz*width;
    float shade=.7+.4*along.x+.26*(fract(root.w*71.7)-.5);
    tint=photo*shade*mix(vec3(1.),vec3(1.1,1.04,.8),step(.86,fract(root.w*37.1)));
    blade=root.xyz+p;
    gl_Position=size<.02?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(blade,1.);
   }`,
  fragmentShader:'varying vec3 tint,blade;'+lightShader+glowShader+'void main(){vec3 c=tint*(1.-.7*scorchAt(blade.xz));gl_FragColor=vec4(firelit(underCloud(c,vec3(0.,1.,0.)),c,blade,vec3(0.,1.,0.),vec3(0.,1.,0.),0.),1.);}'
 }))
 mesh.frustumCulled=false
 return mesh
}

const nearest=2.2,farthest=900,reach=320
// A pose for the whole field. The aim is the middle of the NTSB outline, in
// metres from the crater. `across` and `deep` are half its size with a margin.
const whole={dx:-265,dz:-31,across:365,deep:245,az:.14,el:1.02}
export function impactScene(container,renderer,state,terrain,request){
 const scene=new T.Scene()
 const lens=41,flatLens=.8
 const uniforms=T.UniformsUtils.merge([T.UniformsLib.lights,{
  streetProfile:{value:null},survey:{value:null},ready:{value:false},scars:{value:null},thrownMap:{value:null},after:{value:aftermathEnd},
  open:{value:1},reveal:{value:1},pixelAngle:{value:.001},sun:{value:sunVector()}
 }])
 uniforms.streetProfile.value=roadProfile()
 Object.assign(uniforms,lightUniforms(true),glowUniforms,coverUniforms())
 const material=new T.ShaderMaterial({transparent:true,lights:true,defines:{STREET:1,COVERED:1,EDGE_REACH:'1.',COVER_SIZE:'vec2(280.,360.)'},uniforms,vertexShader:vertex,fragmentShader:fragment,
  extensions:{derivatives:true}})
 material.shadowSide=T.DoubleSide
 const key=new T.DirectionalLight(0xfffaf2,1.15)
 key.position.copy(sunVector()).multiplyScalar(20).add(new T.Vector3(crater.east,0,crater.south))
 key.target.position.set(crater.east,0,crater.south)
 key.castShadow=true
 key.shadow.mapSize.set(2048,2048)
 Object.assign(key.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:3,far:38})
 Object.assign(key.shadow,{bias:-.0006,normalBias:.018,radius:3})
 // Nothing else in the app casts a shadow. The sun and ground are fixed, so
 // one shadow map serves every later frame.
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false
 scene.add(key,key.target,new T.HemisphereLight(0xe8eef4,0x8b867c,2.75))
 const empty=()=>0
 const ground=new T.Mesh(roadGeometry(empty),material)
 ground.castShadow=ground.receiveShadow=true
 const slabs=fragments(empty)
 uniforms.scars.value=slabs.texture
 uniforms.thrownMap.value=thrownTexture()
 slabs.mesh.castShadow=slabs.mesh.receiveShadow=true
 const stones=rubble(uniforms.after),grass=lawn(uniforms)
 const debris=debrisScene(terrain,sunVector(),request)
 const loose=new T.Group()
 loose.add(slabs.mesh)
 scene.add(ground,loose,stones,grass,debris.group)
 let az,el,zoom,dx,dz,distance=13,pixels=50,framed=false,glide=null
 const still=matchMedia('(prefers-reduced-motion: reduce)')
 function reset(){
  framed=!!state.debrisView;glide=null
  if(framed)({dx,dz,az,el}=whole)
  else{az=.97;el=.844;dx=dz=0}
  zoom=1
  request()
 }
 reset()
 const compactOffset=h=>h<410?12:16
 const fit=(w,h)=>{
  if(framed){
   const slope=Math.tan(lens*rad/2)
   return clamp(Math.max(whole.across*h/w,whole.deep)/slope,300,1700)
  }
  const scale=craterScale(w,h)*(state.measureCrater?1:1.03)
  return h/(2*scale*Math.tan((state.measureCrater?flatLens:lens)*rad/2))
 }
 let normal=13
 function magnify(f){
  glide=null
  zoom=state.measureCrater?clamp(zoom*f,.2,6):clamp(zoom*f,normal/Math.max(farthest,1.3*normal),normal/nearest)
  request()
 }
 function move(x,y,pan){
  glide=null
  if(pan||state.measureCrater){
   const a=state.measureCrater?0:az,k=state.measureCrater?1:Math.max(.3,Math.sin(el))
   dx-=(x*Math.cos(a)+y*Math.sin(a)/k)/pixels
   dz+=(x*Math.sin(a)-y*Math.cos(a)/k)/pixels
   const limit=state.measureCrater?14:framed?640:reach,r=Math.hypot(dx,dz)
   if(r>limit){dx*=limit/r;dz*=limit/r}
  }else{
   az-=x*.007
   el=clamp(el+y*.007,.03,Math.PI/2-.001)
  }
  request()
 }
 let base=0,stale=true
 renderer.domElement.addEventListener('webglcontextrestored',()=>{stale=true;request()})
 function drape(){
  // The cleared photograph can arrive after the road does.
  const cover=terrain.roadSurvey().cleared
  if(cover)for(const key of ['cleared','edges','covered'])uniforms[key].value=cover[key].value
  if(!uniforms.ready.value){
   const {elevation,texture}=terrain.roadSurvey()
   if(elevation&&texture){
    // Set the patch on the shared, pre-impact survey once it arrives.
    const height=(x,z)=>1000*elevation(x/1000,z/1000)
    for(const obj of [ground,slabs.mesh]){
     const pos=obj.geometry.attributes.position
     for(let i=0;i<pos.count;i++)pos.setY(i,pos.getY(i)+height(pos.getX(i),pos.getZ(i)))
     pos.needsUpdate=true
     obj.geometry.computeVertexNormals()
     obj.geometry.computeBoundingSphere()
    }
    for(const mesh of stones.children){
     const m=mesh.instanceMatrix.array
     for(let i=0;i<m.length;i+=16)m[i+13]+=height(m[i+12],m[i+14])
     mesh.instanceMatrix.needsUpdate=true
     mesh.computeBoundingSphere()
    }
    const root=grass.geometry.attributes.root
    for(let i=0;i<root.count;i++)root.setY(i,root.getY(i)+height(root.getX(i),root.getZ(i)))
    root.needsUpdate=true
    uniforms.ready.value=true
    uniforms.survey.value=texture
    base=height(crater.east,crater.south)
    stale=true
   }
  }
  return uniforms.ready.value
 }
 function open(k){
  uniforms.open.value=k
  loose.visible=k>0
  stones.visible=k>0
  loose.scale.setScalar(Math.max(k,.001))
  loose.position.set(crater.east,base,crater.south).multiplyScalar(1-k)
 }
 const surfaceAt=(x,z)=>1000*terrain.height(x/1000,z/1000)
 // The inspection pose in metres. The arrival ends here. Measurement uses a
 // long lens from straight above, which is orthographic to within 0.2%.
 function pose(w,h){
  const flat=state.measureCrater
  if(framed!==!!state.debrisView){
   // Travel between the crater and the whole field.
   const from={dx,dz,az,el,distance}
   reset()
   if(!still.matches)glide={from,start:performance.now()}
  }
  normal=fit(w,h)
  distance=normal/zoom
  const fov=flat?flatLens:lens
  pixels=h/(2*distance*Math.tan(fov*rad/2))
  let x0=dx,z0=dz,turn=az,tilt=flat?Math.PI/2:el
  if(glide){
   const u=smoother((performance.now()-glide.start)/1500),{from}=glide,to=distance
   distance=from.distance*Math.pow(to/from.distance,u)
   // Move sideways as the height changes, so the crater stays in view.
   const f=Math.abs(to/from.distance-1)>.02?(distance-from.distance)/(to-from.distance):u
   x0=from.dx+(dx-from.dx)*f;z0=from.dz+(dz-from.dz)*f
   turn=from.az+Math.atan2(Math.sin(az-from.az),Math.cos(az-from.az))*u
   if(!flat)tilt=from.el+(el-from.el)*u
   if(u>=1)glide=null
   else request()
  }
  const east=crater.east+x0,south=crater.south+z0
  const aim=[east,-.085+surfaceAt(east,south)-surfaceAt(crater.east,crater.south),south]
  if(!flat){
   // Lift the camera just clear of the ground and the spoil, and above the
   // trees and roofs once it is back among them.
   const room=clamp((distance-18)/52,0,1),above=.3+15*room*room*(3-2*room)
   const clear=()=>{
    const x=aim[0]+Math.sin(turn)*Math.cos(tilt)*distance,z=aim[2]+Math.cos(turn)*Math.cos(tilt)*distance
    return aim[1]+Math.sin(tilt)*distance-surfaceAt(x,z)-Math.max(0,relief(x,z)[0])
   }
   while(clear()<above&&tilt<1.5)tilt+=.01
  }
  return {aim,az:flat?0:turn,el:tilt,fov,offset:compactOffset(h),distance,flat}
 }
 function ruler(w,h){
  if(state.measureCrater)setRuler(container,pixels,w/2-dx*pixels,h/2+compactOffset(h)-dz*pixels)
 }
 // Draw over a finished frame of the kilometre-scale scene with the same
 // camera. Scaling the near and far planes too keeps the depth values equal.
 const shared=new T.PerspectiveCamera()
 function overlay(camera,frame,height){
  open(frame.open)
  uniforms.reveal.value=frame.reveal
  uniforms.after.value=sinceContact(state)
  uniforms.pixelAngle.value=2*Math.tan(camera.fov*rad/2)/height
  grass.visible=uniforms.ready.value&&frame.reveal>0&&!state.measureCrater&&distance<80
  debris.group.visible=!state.measureCrater
  debris.update(uniforms.after.value,uniforms.pixelAngle.value,framed)
  shared.copy(camera)
  shared.position.multiplyScalar(1000)
  shared.near=camera.near*1000;shared.far=camera.far*1000
  shared.updateProjectionMatrix();shared.updateMatrixWorld()
  const clear=renderer.autoClear
  try{renderer.autoClear=false;renderer.render(scene,shared)}
  finally{renderer.autoClear=clear}
 }
 // Compile the shaders and upload the meshes ahead of the arrival.
 const view=new T.PerspectiveCamera(lens,1,.1,200)
 view.position.set(6,10,8+crater.south);view.lookAt(crater.east,0,crater.south)
 async function prepare(){
  drape()
  debris.prepare()
  await linkShaders(renderer,scene,view,scene,{shadows:true})
 }
 return {drape,pose,ruler,debris,overlay,prepare,reset,magnify,move,north(){az=0;request()},
  // Record the shadows of the finished crater. The next frame clears this one.
  prime(){
   drape()
   open(1);uniforms.reveal.value=1;uniforms.after.value=aftermathEnd
   renderer.shadowMap.needsUpdate=stale
   renderer.render(scene,view)
   stale=false
  },
  get stale(){drape();return stale},
  approach(heading){reset();az=heading}}
}
