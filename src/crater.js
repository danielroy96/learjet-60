import * as T from 'three'
import {clamp,rad} from './data.js'
import {crater,craterScale,relief,rimPoint,rimRatio,seededRandom,setRuler,siteScale} from './craterProfile.js'
import {roadProfile,roadShader} from './terrainRoad.js'

// Independent metre-scale camera. Reuse the county road survey from the
// flight view, without modifying the intact surface for earlier frames.
const vertex=`
 varying vec3 world;
 varying vec3 surfaceNormal;
 varying vec3 state;
 varying vec2 rest;
 attribute vec3 damage;
 attribute float lift;
 uniform float open;
 void main(){
  // Open the finished surface outwards from first contact at the origin,
  // keeping the road beyond it in place. At open=1 nothing is displaced.
  rest=position.xz-vec2(${crater.east},0.);
  world=position;
  world.xz*=mix(open,1.,smoothstep(8.,18.,length(rest)));
  world.y-=lift*(1.-open);
  surfaceNormal=normal;
  state=damage;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
 }`
const fragment=`
 uniform sampler2D survey;
 uniform sampler2D scars;
 uniform bool ready;
 uniform float open;
 uniform float reveal;
 varying vec2 rest;
 varying vec3 world;
 varying vec3 surfaceNormal;
 varying vec3 state;
 ${roadShader}
 void main(){
  vec2 p=world.xz;
  vec2 uv=(p+vec2(130.,170.))/vec2(280.,360.);
  float s=p.x+.036*p.y;
  vec3 raw=texture2D(survey,vec2(uv.x,1.-uv.y)).rgb;
  if(!ready)raw=s< -5.1?vec3(.27,.31,.18):vec3(.55);
  vec3 asphalt=pavement(raw,p*.001);
  vec2 q=p-vec2(${crater.east},0.);
  float fade=1.-smoothstep(6.,15.,length(q));
  float pixel=max(fwidth(p.x),fwidth(p.y));
  float fine=1.-smoothstep(.014,.055,pixel);
  vec2 stone=mix(p,p+vec2(.59,-.93)*world.y,1.-smoothstep(-.12,.12,state.x));
  float aggregate=(pavementNoise(stone*91.)-.5)*fine;
  float coarse=pavementNoise(stone*24.8)-.5;
  float shade=pavementNoise(stone*3.5)-.5;
  float mottled=pavementNoise(stone*9.5)-.5;
  float grit=aggregate*.22+coarse*.11+shade*.047+mottled*.045;
  float d=state.x+.033*coarse+.04*shade;
  float west=state.y;
  float cavity=state.z;
  vec3 normal=normalize(surfaceNormal);
  float cliff=1.-max(normal.y,0.);
  float hood=between(s,-2.68,8.68,pixel);
  float verge=between(s,-5.13,-2.69,pixel);
  float asphaltLuma=dot(asphalt,vec3(.299,.587,.114));
  // Retain surveyed paint, kerb offsets and slab joints. Fine rendering
  // detail is synthetic. Dark pavement has a mild sheen in the rain.
  vec3 road=mix(asphalt,vec3(.382,.38,.378)+(asphaltLuma-.47)*.78,hood*.79*fade);
  road+=grit*(.59+.24*verge)*fade;
  road+=verge*.018;
  float fresnel=pow(1.-max(0.,dot(normal,normalize(cameraPosition-world))),4.);
  road+=vec3(.22,.24,.28)*fresnel*hood*(.85+shade);
  float grass=(1.-smoothstep(-5.15,-5.05,s))*fade;
  road=mix(road,vec3(.315,.347,.206)+.54*(raw-.35)+grit*1.15,grass*.74);
  float scar=texture2D(scars,rest/20.+.5).r;
  float earth=clamp(west*(1.32+shade*.56)+1.-smoothstep(-.027,.088,d),0.,1.);
  float band=world.y-.135*mottled-.065*coarse;
  vec3 soil=mix(vec3(.56,.441,.331),vec3(.79,.681,.545),
   smoothstep(-.84,-.1,band+shade*.42));
  soil+=shade*.13+mottled*.105+coarse*.16+aggregate*.27;
  // A broken dark wearing course above the granular base at the road edge.
  float layer=smoothstep(-.135,-.065,band)*(1.-smoothstep(.032,.092,d));
  soil=mix(soil,vec3(.225,.207,.189)+grit*1.2,layer*hood*.89);
  soil*=1.-.22*cavity-.09*cliff;
  vec3 color=mix(road,soil,earth);
  float dust=(1.-smoothstep(.02,.66,d+shade*.35+coarse*.24))*(1.-earth);
  color=mix(color,vec3(.73,.60,.49)+grit,dust*.49);
  vec3 light=normalize(vec3(-.4,.84,.37));
  float diffuse=max(dot(normal,light),0.);
  float shadow=clamp(.71+.36*diffuse+.064*normal.y,.42,1.1);
  color*=shadow*(.87+.13*normal.y);
  color*=mix(1.,scar,1.-smoothstep(8.,9.7,max(abs(rest.x),abs(rest.y))));
  color=mix(color,vec3(.63,.68,.71),smoothstep(16.,62.,length(q))*.48);
  // The immediate surroundings arrive with the opening. The rest of the
  // road then takes over from the flight scene along a wide, soft edge.
  float near=smoothstep(0.,.4,open)*(1.-smoothstep(5.5,13.,length(q)));
  float spread=reveal>0.?1.-smoothstep(reveal*.3,reveal,length(q)):0.;
  gl_FragColor=vec4(max(vec3(.025),color),max(near,spread));
 }`

function roadGeometry(field){
 // Five-centimetre spacing near the opening, graded out to the background.
 const axis=Array.from({length:289},(_,i)=>{
  const d=Math.abs(i-144)
  return Math.sign(i-144)*(.05*d+Math.max(0,d-96)**3*.00074)
 })
 const n=axis.length,pos=new Float32Array(n*n*3),damage=new Float32Array(n*n*3),lift=new Float32Array(n*n)
 const index=new Uint32Array(6*(n-1)**2)
 let at=0
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=j*n+i,x=axis[i]+crater.east,z=axis[j]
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
// not a road-mark survey. No vehicle or aircraft fragments are located here.
function fragments(field){
 const random=seededRandom(722)
 const layer=document.createElement('canvas')
 layer.width=layer.height=1536
 const c=layer.getContext('2d')
 c.fillStyle='white';c.fillRect(0,0,layer.width,layer.height)
 c.translate(layer.width/2,layer.height/2)
 c.scale(layer.width/20,layer.height/20)
 c.translate(-crater.east,0)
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
 function plate(x,z,r,angle,thick,rise,color){
  const [h,d]=relief(x,z),ground=h+field(x,z)
  const y=ground+thick*.42
  const ca=Math.cos(angle),sa=Math.sin(angle),f=.48+.43*random()
  c.save();c.translate(x+.04*r,z-.12*r);c.rotate(angle)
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
  if(Math.cos(a)<-.62||random()<.23)continue
  const p=rimPoint(a,rimRatio(a)+.065)
  plate(...p,.21+random()*.27,a,.08+random()*.08,.03+random()*.105,p[0]<-2.63?0xbbb3a3:0x77716f)
 }
 for(let i=0;i<1220;i++){
  const a=random()*2*Math.PI
  const west=Math.cos(a)<-.5
  const r=1+(random()-.31)*random()*(west?3.25:2.25)
  const [x,z]=rimPoint(a,r)
  const size=.009+random()**5*(west?.142:.093)
  const stone=random()<.51||west
  plate(x,z,size,a+random()*3,.66*size,.21*size,stone?(random()<.55?0xb4977d:0x887360):random()<.42?0x444040:0xb4aa95)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.computeVertexNormals()
 const material=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.96,side:T.DoubleSide})
 const texture=new T.CanvasTexture(layer)
 texture.flipY=false
 texture.anisotropy=4
 return {mesh:new T.Mesh(g,material),texture}
}

// Beyond the corners of the patch even at the inner, opaque radius.
const everywhere=1000

export function impactScene(container,renderer,state,terrain,request){
 const scene=new T.Scene()
 const view=new T.PerspectiveCamera(41,1,.06,190)
 const plan=new T.OrthographicCamera(-1,1,1,-1,.05,150)
 plan.up.set(0,0,-1)
 const scale=container.querySelector('.scale'),credit=container.querySelector('.credit')
 const uniforms={streetProfile:{value:roadProfile()},survey:{value:null},ready:{value:false},scars:{value:null},open:{value:1},reveal:{value:everywhere}}
 const material=new T.ShaderMaterial({transparent:true,defines:{STREET:1},uniforms,vertexShader:vertex,fragmentShader:fragment})
 const key=new T.DirectionalLight(0xfff9eb,1.45)
 key.position.set(-.4,.84,.37)
 scene.add(key,new T.HemisphereLight(0xe9f3ff,0xa28f80,1.85))
 const empty=()=>0
 const ground=new T.Mesh(roadGeometry(empty),material)
 const debris=fragments(empty)
 uniforms.scars.value=debris.texture
 scene.add(ground,debris.mesh)
 const aim=new T.Vector3()
 let az,el,zoom,dx,dz,pixels
 function reset(){az=.97;el=.844;zoom=1;dx=dz=0;request()}
 reset()
 function magnify(f){
  zoom=clamp(zoom*f,.62,3.2)
  request()
 }
 function move(x,y,pan){
  if(pan||state.measureCrater){
   const a=state.measureCrater?0:az,k=state.measureCrater?1:Math.sin(el)
   dx=clamp(dx-(x*Math.cos(a)+y*Math.sin(a)/k)/pixels,-6,6)
   dz=clamp(dz+(x*Math.sin(a)-y*Math.cos(a)/k)/pixels,-6,6)
  }else{
   az-=x*.008
   el=clamp(el+y*.007,.58,Math.PI/2-.001)
  }
  request()
 }
 let base=0
 function drape(){
  if(!uniforms.ready.value){
   const {elevation,texture}=terrain.roadSurvey()
   if(elevation&&texture){
    // Drape the detailed patch once the shared, pre-impact survey arrives.
    for(const obj of [ground,debris.mesh]){
     const pos=obj.geometry.attributes.position
     for(let i=0;i<pos.count;i++)pos.setY(i,pos.getY(i)+1000*elevation(pos.getX(i)/1000,pos.getZ(i)/1000))
     pos.needsUpdate=true
     obj.geometry.computeVertexNormals()
     obj.geometry.computeBoundingSphere()
    }
    uniforms.ready.value=true
    uniforms.survey.value=texture
    base=1000*elevation(0,0)
   }
  }
  return uniforms.ready.value
 }
 function open(k){
  uniforms.open.value=k
  debris.mesh.visible=k>0
  debris.mesh.scale.setScalar(Math.max(k,.001))
  debris.mesh.position.y=base*(1-k)
 }
 // The perspective inspection pose in metres. The arrival ends here.
 function pose(w,h){
  pixels=zoom*craterScale(w,h)*1.03
  return {aim:[crater.east+dx,-.085,dz],az,el,fov:view.fov,offset:h<410?12:16,
   distance:h/(2*pixels*Math.tan(view.fov*rad/2))}
 }
 // Draw over a finished frame of the kilometre-scale scene with the same
 // camera. The road survey is shared, so the two surfaces coincide.
 const shared=new T.PerspectiveCamera()
 function overlay(camera,frame){
  drape()
  open(frame.open)
  uniforms.reveal.value=frame.reveal
  shared.copy(camera)
  shared.position.multiplyScalar(1000)
  shared.near=camera.near*1000;shared.far=camera.far*1000
  shared.updateProjectionMatrix();shared.updateMatrixWorld()
  const clear=renderer.autoClear
  try{
   renderer.autoClear=false
   renderer.clearDepth()
   renderer.render(scene,shared)
  }finally{renderer.autoClear=clear}
 }
 function draw(w,h){
  drape()
  open(1)
  uniforms.reveal.value=everywhere
  const overhead=state.measureCrater
  const a=overhead?0:az
  const {aim:at,distance,offset}=pose(w,h)
  // Leave room for title and controls while keeping the crater centred.
  if(overhead){
   pixels=zoom*craterScale(w,h)
   const halfW=w/(2*pixels),halfH=h/(2*pixels)
   Object.assign(plan,{left:-halfW,right:halfW,top:halfH,bottom:-halfH})
   plan.position.set(crater.east+dx,24,dz-offset/pixels)
   plan.lookAt(plan.position.x,0,plan.position.z)
   plan.updateProjectionMatrix()
   setRuler(container,pixels,w/2-dx*pixels,h/2+offset-dz*pixels)
  }else{
   const length=Math.cos(el)*distance
   aim.fromArray(at)
   view.position.set(Math.sin(a)*length,Math.sin(el)*distance,Math.cos(a)*length).add(aim)
   view.aspect=w/h
   view.lookAt(aim)
   view.setViewOffset(w,h,0,-offset,w,h)
  }
  container.querySelector('.north').style.transform='rotate('+(-a/rad)+'deg)'
  credit.textContent=uniforms.ready.value?'Palm Beach County GIS · NTSB':'NTSB · illustrative road'
  siteScale(scale,pixels,overhead)
  renderer.render(scene,overhead?plan:view)
 }
 // Compile the shaders and upload both meshes ahead of the arrival.
 async function prepare(){
  drape()
  await renderer.compileAsync(scene,view)
 }
 return {draw,drape,pose,overlay,prepare,reset,magnify,move,north(){az=0;request()},
  prime(){renderer.render(scene,view)},
  approach(heading){reset();az=heading}}
}
