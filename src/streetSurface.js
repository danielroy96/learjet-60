import * as T from 'three'
import plan from './streetPlan.json' with {type:'json'}

// Car parks, verges and planting beds around the impact, traced from the county
// photograph. Metres east and south. See docs/terrain.md.
export {plan}

// The ground without its parked cars, sun shadows and tree crowns, and the edge
// between paving and grass. See scripts/street_surface.py. Both apply under the
// cloud of the replay. The survey pages keep the original photograph.
export const coverUniforms=()=>({cleared:{value:null},edges:{value:null},covered:{value:0}})
// Include it after the road shader, which has the noise. Needs EDGE_REACH and
// COVER_SIZE in metres.
export const coverShader=`
  #if COVERED
  uniform sampler2D cleared;
  uniform sampler2D edges;
  uniform float covered;
  // Metres from the edge of the grass, positive on the grass.
  float grassDepth(vec2 uv){return (textureLod(edges,uv,0.).r*255.-128.)/127.*EDGE_REACH;}
  // The photograph blurs that edge. Take each side's colour from a little
  // farther in, so that the edge can be drawn sharply.
  vec3 clearedTone(vec2 uv,out float depth){
    vec2 cell=1./vec2(textureSize(edges,0));
    depth=grassDepth(uv);
    vec2 slope=vec2(grassDepth(uv+vec2(cell.x,0.))-grassDepth(uv-vec2(cell.x,0.)),
      grassDepth(uv+vec2(0.,cell.y))-grassDepth(uv-vec2(0.,cell.y)));
    float steep=length(slope);
    vec2 inward=steep>.001?slope/steep*(depth>0.?1.:-1.):vec2(0.);
    return textureGrad(cleared,uv+inward*max(0.,.6-abs(depth))/COVER_SIZE,dFdx(uv),dFdy(uv)).rgb;
  }
  float seenAt(float size,float px){return 1.-smoothstep(.25*size,.8*size,px);}
  // Mown Florida turf: broad tone, tufts, blades and thin sandy patches.
  vec3 lawnGrain(vec3 c,vec2 m,float depth,float px){
    vec2 q=mat2(.8,.6,-.6,.8)*m;
    float broad=pavementNoise(q*.31)-.5,patches=(pavementNoise(q*1.3+5.)-.5)*seenAt(.8,px);
    float tufts=(pavementNoise(q*6.7)-.5)*seenAt(.15,px),blades=(pavementNoise(m*vec2(43.,31.))-.5)*seenAt(.028,px);
    c*=1.+.16*broad+.15*patches+.34*tufts+.42*blades;
    c+=vec3(.028,.012,-.010)*(broad+patches);
    float sandy=smoothstep(.74,.92,pavementNoise(q*.83+17.)+.30*patches+.25*tufts);
    c=mix(c,vec3(.56,.51,.42)*(1.+.5*tufts+.4*blades),.22*sandy);
    // Longer and darker where the mower does not reach, along the edge.
    return c*mix(.78,1.,smoothstep(.0,.30,depth+.10*tufts));
  }
  // Old paving: stone chippings, worn patches, sealed cracks and oil.
  vec3 pavingGrain(vec3 c,vec2 m,float px){
    vec2 q=mat2(.6,.8,-.8,.6)*m;
    float stones=(pavementNoise(m*38.)-.5)*seenAt(.03,px),coarse=(pavementNoise(q*9.)-.5)*seenAt(.12,px);
    float worn=(pavementNoise(q*.9)-.5)*seenAt(1.2,px),broad=pavementNoise(q*.17)-.5;
    c*=1.+.20*stones+.09*coarse+.09*worn+.10*broad;
    vec2 bent=q*.21+.35*vec2(pavementNoise(m*.6),pavementNoise(m*.6+31.));
    float ridge_=abs(pavementNoise(bent)-.5);
    float crack=(1.-smoothstep(.0,.006+.05*px,ridge_))*seenAt(.35,px)*smoothstep(.45,.62,pavementNoise(m*.23+7.));
    float oil=smoothstep(.86,1.,pavementNoise(m*1.3+3.)+.12*coarse)*smoothstep(.45,.75,pavementNoise(m*.11+11.))*seenAt(.8,px);
    return c*(1.-.20*crack)*(1.-.15*oil);
  }
  vec3 groundCover(vec3 tone,float depth,vec2 m,float px){
    float wander=.09*(pavementNoise(m*2.7)-.5)*seenAt(.4,px)+.05*(pavementNoise(m*13.)-.5)*seenAt(.08,px);
    float edge=depth+wander,half_=.5*px+.008;
    float lawn=smoothstep(-half_,half_,edge);
    vec3 c=mix(pavingGrain(tone,m,px),lawnGrain(tone,m,depth,px),lawn);
    // A thin line of soil and shade where the two meet.
    float green=smoothstep(-.005,.03,tone.g-.5*(tone.r+tone.b));
    float seam=(1.-smoothstep(.02,.06+px,abs(edge-.025)))*seenAt(.16,px);
    return c*(1.-.20*seam*green);
  }
  #endif
`

// Paint on the car parks: flat quads just above the ground, whose edges the
// shader draws at the width of the paint and no thinner than a pixel can show.
export const paintWidth=.1
export function bayLines({rows}=plan){
 const lines=[]
 for(const [[x0,z0],[x1,z1],n,[dx,dz],head] of rows){
  for(let i=0;i<n;i++){
   const t=n>1?i/(n-1):0,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t
   lines.push([x,z,x+dx,z+dz])
  }
  if(head)lines.push([x0,z0,x1,z1])
 }
 return lines
}
// Diagonal bars across a hatched bay, parallel to its first side.
export function hatchLines({hatch}=plan){
 const lines=[]
 for(const [a,b,c,d] of hatch){
  const mix=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t],n=Math.round(Math.hypot(d[0]-a[0],d[1]-a[1])/.75)
  for(let i=1;i<=n;i++)lines.push([...mix(a,d,i/n),...mix(b,c,Math.max(0,(i-1.6)/n))])
  lines.push([...a,...d],[...b,...c])
 }
 return lines
}
export function baysPainted(elevation,uniforms,atmosphere){
 const position=[],across=[],index=[],reach=.32
 for(const [x0,z0,x1,z1,width=paintWidth] of [...bayLines(),...hatchLines(),...plan.strokes]){
  const length=Math.hypot(x1-x0,z1-z0),ux=(x1-x0)/length,uz=(z1-z0)/length,n=Math.max(1,Math.ceil(length/2)),start=position.length/3
  for(let i=0;i<=n;i++)for(const side of [-1,1]){
   const t=i/n,x=x0+(x1-x0)*t-uz*side*reach,z=z0+(z1-z0)*t+ux*side*reach
   position.push(.001*x,elevation(.001*x,.001*z)+.000006,.001*z);across.push(side*reach,t*length,length,width)
  }
  for(let i=0;i<n;i++){const k=start+2*i;index.push(k,k+1,k+2,k+1,k+3,k+2)}
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(position,3))
 geometry.setAttribute('paint',new T.Float32BufferAttribute(across,4))
 geometry.setIndex(index)
 const mesh=new T.Mesh(geometry,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`attribute vec4 paint;varying vec4 q;varying vec2 at;
   void main(){q=paint;at=position.xz*1000.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`${atmosphere}
   varying vec4 q;varying vec2 at;
   float grit(vec2 p){vec2 k=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(wetHash(k),wetHash(k+vec2(1.,0.)),f.x),mix(wetHash(k+vec2(0.,1.)),wetHash(k+1.),f.x),f.y);}
   void main(){
    float dx=max(fwidth(q.x),.004),dz=max(fwidth(q.y),.004),w=.5*q.w;
    float line=(1.-smoothstep(max(0.,w-.5*dx),w+.5*dx,abs(q.x)))*min(1.,2.*q.w/dx);
    line*=smoothstep(-.5*dz,.5*dz,q.y)*(1.-smoothstep(q.z-.5*dz,q.z+.5*dz,q.y));
    // Tyres and sun wear paint away in flakes and along each line.
    float worn=mix(1.,smoothstep(.16,.52,grit(at*9.)*.6+grit(at*1.1)*.55),.45*(1.-smoothstep(.05,.3,dx)));
    vec3 eye=cameraPosition;float high=eye.y/length(vec3(eye.xz-at*.001,eye.y));
    float alpha=line*worn*mix(.9,mix(.5,.84,smoothstep(.08,.4,high)),overcast);
    if(alpha<.01)discard;
    gl_FragColor=vec4(aerial(vec3(.90,.895,.865)*mix(.5,1.,natural),0.,vec3(0.,1.,0.)),alpha);
   }`}))
 mesh.renderOrder=-11.6
 return mesh
}

// Round off a traced outline by cutting its corners twice.
export function rounded(outline){
 let points=outline
 for(let pass=0;pass<2;pass++)points=points.flatMap((p,i)=>{
  const q=points[(i+1)%points.length],d=Math.hypot(q[0]-p[0],q[1]-p[1]),t=Math.min(.25,.6/Math.max(d,.01))
  return [[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t],[q[0]+(p[0]-q[0])*t,q[1]+(p[1]-q[1])*t]]
 })
 return points
}
const area=points=>points.reduce((sum,[x,z],i)=>{const [u,v]=points[(i+1)%points.length];return sum+x*v-u*z},0)/2
// Offset into the bed and height above the paving in metres, then the tone. A
// tone of two stands for the turf inside the curb.
const curb=[[-.02,-.03,.50],[0,.115,.66],[.03,.15,.89],[.145,.15,.86],[.165,.125,2]]
export function bedCurbs(elevation){
 const position=[],tone=[],index=[]
 for(const bed of plan.beds){
  let points=rounded(bed)
  if(area(points)<0)points=points.reverse()
  // Follow the ground along the long sides.
  points=points.flatMap((p,i)=>{
   const q=points[(i+1)%points.length],n=Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/1.6))
   return Array.from({length:n},(_,k)=>[p[0]+(q[0]-p[0])*k/n,p[1]+(q[1]-p[1])*k/n])
  })
  const count=points.length,start=position.length/3
  points.forEach((p,i)=>{
   const a=points[(i+count-1)%count],b=points[(i+1)%count],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l
   const foot=elevation(.001*(p[0]-.25*nx),.001*(p[1]-.25*nz))
   for(const [inset,rise,shade] of curb){
    position.push(.001*(p[0]+nx*inset),foot+.001*rise,.001*(p[1]+nz*inset));tone.push(shade)
   }
  })
  const m=curb.length
  for(let i=0;i<count;i++)for(let k=0;k+1<m;k++){
   const a=start+i*m+k,b=start+((i+1)%count)*m+k
   index.push(a,b,b+1,a,b+1,a+1)
  }
  // The turf spans the bed between its inner edges.
  const inner=points.map((_,i)=>start+i*m+m-1)
  for(const face of T.ShapeUtils.triangulateShape(inner.map(k=>new T.Vector2(position[3*k],position[3*k+2])),[]))index.push(...face.map(i=>inner[i]))
 }
 return {position,tone,index}
}
// Concrete wheel stops at the heads of the bays that show them.
export function wheelStops(elevation){
 const position=[],tone=[],index=[]
 for(const [[x0,z0],[x1,z1],n,[dx,dz],,stops] of plan.rows){
  if(!stops)continue
  const depth=Math.hypot(dx,dz)
  for(let i=0;i+1<n;i++){
   const t=(i+.5)/(n-1),x=x0+(x1-x0)*t+dx/depth*.55,z=z0+(z1-z0)*t+dz/depth*.55
   const l=Math.hypot(x1-x0,z1-z0),ux=(x1-x0)/l,uz=(z1-z0)/l,y=elevation(.001*x,.001*z),start=position.length/3
   for(const end of [-1,1])for(const [w,h,shade] of [[-.085,-.02,.56],[-.055,.12,.80],[.055,.12,.80],[.085,-.02,.56]]){
    const u=end*.9
    position.push(.001*(x+ux*u-uz*w),y+.001*h,.001*(z+uz*u+ux*w));tone.push(shade)
   }
   for(let k=0;k<3;k++)index.push(start+k,start+k+4,start+k+5,start+k,start+k+5,start+k+1)
   index.push(start,start+1,start+2,start,start+2,start+3,start+4,start+6,start+5,start+4,start+7,start+6)
  }
 }
 return {position,tone,index}
}
