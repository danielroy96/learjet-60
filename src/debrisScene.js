import * as T from 'three'
import {aftermathEnd} from './aftermath.js'
import {crater,relief,seededRandom} from './craterProfile.js'
import {fitted,fly,launches,outline} from './debrisModel.js'
import {lightShader,lightUniforms} from './sceneLight.js'

// The modelled pieces and dust, in metres. Every path comes from
// debrisModel.js. The number, shapes, sizes and colours of the pieces are
// illustrative, and none of them stands for an identified part. The fire and
// its smoke are drawn by fire.js.
export const pieceCount=2400
const dustCount=130,knots=72
// Closely spaced at first, when the pieces move fastest.
const knotTime=k=>aftermathEnd*(k/(knots-1))**2.4
const knotAt=t=>(Math.min(t,aftermathEnd)/aftermathEnd)**(1/2.4)*(knots-1)

export function sampleTrace(trace,out,offset){
 let i=0
 for(let k=0;k<knots;k++){
  const t=knotTime(k)
  while(i<trace.length-2&&trace[i+1][0]<t)i++
  const a=trace[i],b=trace[i+1]??a,f=b[0]>a[0]?Math.min(1,Math.max(0,(t-a[0])/(b[0]-a[0]))):1
  for(let j=0;j<3;j++)out[offset+3*k+j]=a[j+1]+f*(b[j+1]-a[j+1])
 }
}

const pieceVertex=`
 attribute vec3 place;
 attribute vec4 form;
 attribute vec2 fall;
 uniform float after;
 uniform float pixelAngle;
 uniform vec3 sun;
 uniform float mark;
 varying vec3 tint;
 vec3 turn(vec3 p,vec3 k,float a){return p*cos(a)+cross(k,p)*sin(a)+k*dot(k,p)*(1.-cos(a));}
 void main(){
  float away=distance(cameraPosition,place);
  // Hold a piece at a pixel or more so that it stays visible from afar. The
  // view of the whole field shows larger marks in one colour.
  float size=max(form.x,mix(1.5,3.6,mark)*pixelAngle*away);
  float small=mark*smoothstep(.6,1.6,pixelAngle*away/form.x);
  vec3 p=position*vec3(1.,1.,mix(form.y,1.,mark))*size,n=normal;
  vec3 axis=normalize(vec3(cos(fall.y*6.28),.35,sin(fall.y*6.28)));
  // Tumble in the air, and lie nearly flat on the ground.
  float angle=after<fall.x?fall.y*40.+after*(4.+9.*fract(fall.y*13.7)):.25*(fract(fall.y*7.3)-.5);
  p=turn(p,axis,angle);n=turn(n,axis,angle);
  p=turn(p,vec3(0.,1.,0.),fall.y*31.);n=turn(n,vec3(0.,1.,0.),fall.y*31.);
  tint=form.z*vec3(1.,.985,.955)*(.62+.38*abs(dot(normalize(n),sun)));
  tint=mix(tint,vec3(1.,.86,.56)*(.72+.28*form.z),small);
  // Dust hides the pieces at first, and they move too fast to be seen.
  size*=smoothstep(.12,.6,after);p*=smoothstep(.12,.6,after);
  gl_Position=form.w<.5||after<.12?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(place+p+vec3(0.,.02+.12*size,0.),1.);
 }`
// The outline is a ribbon of constant width on the screen.
const edgeVertex=`
 attribute vec3 side;
 uniform float pixelAngle;
 void main(){
  vec3 p=position+side*pixelAngle*distance(cameraPosition,position)*1.3;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`
const dustVertex=`
 attribute vec3 place;
 attribute vec3 form;
 uniform float after;
 varying vec2 q;
 varying vec4 tint;
 void main(){
  q=position.xy;
  float t=after*form.z;
  float size=form.x*(.5+4.2*(1.-exp(-t/.8))+.75*t);
  vec3 c=place+vec3(0.,.35*size,0.);
  vec4 view=viewMatrix*vec4(c,1.);
  view.xy+=position.xy*size;
  tint=vec4(mix(vec3(.47,.44,.39),vec3(.70,.68,.63),form.y),.3*smoothstep(0.,.05,after)*(1.-smoothstep(.6,8.,t)));
  gl_Position=tint.a<.002?vec4(2.,2.,2.,1.):projectionMatrix*view;
 }`

function instanced(shape,index,count){
 const g=new T.InstancedBufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(shape,3))
 g.setIndex(index)
 g.instanceCount=count
 g.setAttribute('place',new T.InstancedBufferAttribute(new Float32Array(3*count),3).setUsage(T.DynamicDrawUsage))
 return g
}

export function debrisScene(terrain,sun,request){
 const group=new T.Group()
 const uniforms={after:{value:aftermathEnd},pixelAngle:{value:.001},mark:{value:0},sun:{value:sun},...lightUniforms(true)}
 // A bent scrap of sheet with an uneven outline.
 const scrap=instanced([-.5,0,-.38, .12,.09,-.5, .55,0,-.05, .3,-.04,.45, -.42,.06,.4],[0,4,1,1,4,3,1,3,2],pieceCount)
 scrap.computeVertexNormals()
 const cloud=instanced([-1,-1,0,1,-1,0,1,1,0,-1,1,0],[0,1,2,0,2,3],dustCount)
 const pieces=new T.Mesh(scrap,new T.ShaderMaterial({uniforms,vertexShader:pieceVertex,side:T.DoubleSide,
  fragmentShader:'varying vec3 tint;uniform float mark;'+lightShader+'void main(){gl_FragColor=vec4(mix(underCloud(tint),tint,mark),1.);}'}))
 const dust=new T.Mesh(cloud,new T.ShaderMaterial({uniforms,vertexShader:dustVertex,transparent:true,depthWrite:false,
  fragmentShader:`varying vec2 q;varying vec4 tint;
   ${lightShader}
   void main(){float r=dot(q,q);if(r>1.)discard;gl_FragColor=vec4(underCloud(tint.rgb,vec3(0.,1.,0.)),tint.a*(1.-r)*(1.-r));}`}))
 const border=new T.Mesh(new T.BufferGeometry(),new T.ShaderMaterial({uniforms,vertexShader:edgeVertex,transparent:true,depthTest:false,side:T.DoubleSide,
  fragmentShader:'void main(){gl_FragColor=vec4(1.,.706,.298,.9);}'}))
 pieces.frustumCulled=dust.frustumCulled=border.frustumCulled=false
 dust.renderOrder=3;border.renderOrder=2
 group.add(pieces,dust,border)

 const random=seededRandom(9117),normal=()=>Math.sqrt(-2*Math.log(1-random()))*Math.cos(2*Math.PI*random())
 const list=launches(pieceCount,fitted,2611).map(launch=>({launch,dust:false}))
 // Dust starts with the same two parts, stops almost at once in the air and
 // then drifts with the wind.
 const haze=launches(dustCount,{...fitted,beta:2.2,mix:.45,slow:.8},77).map(launch=>({launch,dust:true}))
 const all=[...haze,...list],traces=new Float32Array(all.length*knots*3)
 const form=new Float32Array(4*pieceCount),fall=new Float32Array(2*pieceCount),puff=new Float32Array(3*dustCount)
 haze.forEach(({launch},i)=>puff.set([.75+.6*random(),launch.low?1:.25*random(),.8+.5*random()],3*i))
 for(let i=0;i<pieceCount;i++){
  const size=Math.min(.95,Math.max(.06,.16*Math.exp(.5*normal()))),k=random()
  form.set([size,.35+.65*random(),k<.36?.17+.12*random():k<.7?.5+.2*random():.82+.14*random(),1],4*i)
  fall.set([aftermathEnd,random()],2*i)
 }
 scrap.setAttribute('form',new T.InstancedBufferAttribute(form,4))
 scrap.setAttribute('fall',new T.InstancedBufferAttribute(fall,2))
 cloud.setAttribute('form',new T.InstancedBufferAttribute(puff,3))

 // Height of the ground, roofs and crater about the level at its centre.
 let base=0
 const surface=(x,z)=>{
  const east=x+crater.east,south=z+crater.south
  return 1000*terrain.cover(east/1000,south/1000)-base+(x*x+z*z<150?relief(east,south)[0]:0)
 }
 let next=0,shown=-1,busy=false
 function drape(){
  const points=[],sides=[],index=[],ring=[]
  outline.forEach((a,i)=>{
   const b=outline[(i+1)%outline.length],long=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(long/5)
   for(let k=0;k<=n;k++)ring.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n,(a[1]-b[1])/long,(b[0]-a[0])/long])
  })
  ring.forEach(([x,z,nx,nz],i)=>{
   const y=1000*terrain.height((x+crater.east)/1000,(z+crater.south)/1000)+.4,j=2*((i+1)%ring.length)
   for(const k of [-1,1]){points.push(x+crater.east,y,z+crater.south);sides.push(k*nx,0,k*nz)}
   index.push(2*i,2*i+1,j,j,2*i+1,j+1)
  })
  border.geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  border.geometry.setAttribute('side',new T.Float32BufferAttribute(sides,3))
  border.geometry.setIndex(index)
 }
 // Follow the paths a few at a time, once the ground and roofs are known.
 function work(limit=3){
  if(next>=all.length||!terrain.surveyed())return next>=all.length
  if(!next){base=1000*terrain.height(crater.east/1000,crater.south/1000);drape()}
  const stop=performance.now()+limit
  while(next<all.length&&performance.now()<stop){
   const {launch,dust}=all[next],trace=[],end=fly(launch,{lift:dust?.5*fitted.lift:fitted.lift,ground:surface,trace})
   sampleTrace(trace,traces,next*knots*3)
   if(!dust){
    const i=next-dustCount
    fall[2*i]=end.t
    // Pieces that fall back into the opening are out of sight in it.
    if(Math.hypot(end.p[0]*2/crater.major,end.p[2]*2/crater.minor)<1)form[4*i+3]=0
   }
   next++
  }
  if(next<all.length)return false
  scrap.attributes.form.needsUpdate=scrap.attributes.fall.needsUpdate=true
  shown=-1
  return true
 }
 function prepare(){
  if(busy||next>=all.length)return
  busy=true
  const step=()=>{
   if(!terrain.surveyed()){busy=false;return}
   if(work()){busy=false;request()}else setTimeout(step,12)
  }
  step()
 }
 function place(geometry,first,count,t){
  const at=geometry.attributes.place,k=Math.min(knots-1.001,knotAt(t)),i=Math.floor(k),
   f=(t-knotTime(i))/(knotTime(i+1)-knotTime(i)),out=at.array
  for(let n=0;n<count;n++){
   const p=((first+n)*knots+i)*3
   for(let j=0;j<3;j++)out[3*n+j]=traces[p+j]+f*(traces[p+3+j]-traces[p+j])
   out[3*n]+=crater.east;out[3*n+1]+=base;out[3*n+2]+=crater.south
  }
  at.needsUpdate=true
 }
 function update(t,pixelAngle,whole){
  const ready=next>=all.length
  if(!ready)prepare()
  pieces.visible=ready&&t>0
  dust.visible=ready&&t>0&&t<14
  border.visible=whole&&!!border.geometry.attributes.position
  uniforms.after.value=t
  uniforms.pixelAngle.value=pixelAngle
  uniforms.mark.value=whole?1:0
  if(!ready||t===shown)return
  shown=t
  place(cloud,0,dustCount,t)
  place(scrap,dustCount,pieceCount,t)
 }
 return {group,prepare,update,get ready(){return next>=all.length}}
}
