import {Euler,Matrix4,Quaternion,Vector3} from 'three'
import {clamp,rad} from './data.js'

// The broad face of an elevator patch spans local X and Z. Align the
// nearest face with air-relative motion, preserving twist between samples.
// The solver has a step change in drag. This pose is illustrative only.
const Y=new Vector3(0,1,0)
export function broadsideFrames(a,release){
 const up=Y.clone().applyQuaternion(release)
 let q=release.clone()
 const frames=[]
 for(const [i,[e,n,u]] of a.relative.entries()){
  if(a.path[i][0]>a.switchDelay)break
  const target=new Vector3(-e,-u,n).normalize()
  if(target.dot(up)<0)target.negate()
  q=new Quaternion().setFromUnitVectors(up,target).multiply(q).normalize()
  frames.push(q)
  up.copy(target)
 }
 return frames
}
export function platePose(q,a,release,frames,dt){
 const t=clamp(dt,0,a.switchDelay)
 let hi=frames.length-1,lo=0
 while(hi-lo>1){
  const mid=(lo+hi)>>1
  if(a.path[mid][0]>t)hi=mid
  else lo=mid
 }
 const f=(t-a.path[lo][0])/(a.path[hi][0]-a.path[lo][0])
 const transition=1-clamp(t/Math.min(.18,a.switchDelay),0,1)
 q.slerpQuaternions(frames[lo],frames[hi],f)
 q.slerp(release,transition*transition*(3-2*transition))
 return Math.max(0,dt-a.switchDelay)
}

// Both cameras use the same illustrative rotation. Neither the numerical
// path nor the fit to a ground position can recover fragment attitude.
export const spinAxis=id=>new Vector3(.42+id%3,.11,id%2?.4:-.4).normalize()
export function rotateFragment(body,a,q,frames,spin,dt){
 body.quaternion.copy(q)
 const elapsed=frames?platePose(body.quaternion,a,q,frames,dt):a.ratio?Math.min(a.delay,dt):dt
 const tumbling=elapsed-.28*(1-Math.exp(-elapsed/.28))
 body.rotateOnAxis(spin,(1.8+a.id*.21)*tumbling)
 body.rotateY(.54*tumbling)
 if(a.flow){
  orientPlate(body,a,q,spin,dt)
  return
 }
 if(a.ratio&&dt>a.delay){
  const e=new Euler(-Math.atan(1/a.ratio),-a.toward*rad,0,'YXZ')
  const steady=new Quaternion().setFromEuler(e)
  const t=clamp((dt-a.delay)/2,0,1)
  body.quaternion.slerp(steady,t*t*(3-2*t))
  if(a.duration!=null&&dt>a.delay+a.duration){
   // Resume illustrative rotation continuously when the lift term ends.
   const after=dt-a.delay-a.duration
   const spinTime=after-.28*(1-Math.exp(-after/.28))
   body.rotateOnAxis(spin,(1.8+a.id*.21)*spinTime)
   body.rotateY(.54*spinTime)
  }
 }
}

// During a plate glide, local −Z is the chord direction. Use the air-relative
// velocity and the same perpendicular force axis as the integration. The
// assumed angle comes from a plate polar, not from the aircraft telemetry.
const blend=t=>{
 const f=clamp(t,0,1)
 return f*f*(3-2*f)
}
export function flowPose(a,dt,incidence){
 let i=0,j=a.path.length-1
 while(j-i>1){
  const k=(i+j)>>1
  if(a.path[k][0]<dt)i=k
  else j=k
 }
 const w=clamp((dt-a.path[i][0])/(a.path[j][0]-a.path[i][0]),0,1)
 const [e,n,u]=a.flow[i].map((v,k)=>v+w*(a.flow[j][k]-v))
 const forward=new Vector3(e,u,-n).normalize()
 let normal
 if(a.tilt!=null){
  // In scene axes (east, up, south), the right vector points along
  // (north, 0, east). Rotate the upward normal towards it by the tilt.
  const side=new Vector3(n,0,e).normalize()
  const phi=a.tilt*rad
  normal=new Vector3().crossVectors(side,forward).multiplyScalar(Math.cos(phi))
   .addScaledVector(side,Math.sin(phi)).normalize()
 }else{
  const east=Math.sin(a.toward*rad),north=Math.cos(a.toward*rad)
  normal=new Vector3(-u*east,e*east+n*north,u*north).normalize()
 }
 const right=new Vector3().crossVectors(forward,normal).normalize()
 const matrix=new Matrix4().makeBasis(right,normal,forward.negate())
 return new Quaternion().setFromRotationMatrix(matrix)
  .multiply(new Quaternion().setFromAxisAngle(new Vector3(1,0,0),incidence*rad))
}
function orientPlate(body,a,release,spin,dt){
 const start=a.delay,end=start+a.duration
 const angle=a.angle*blend((dt-start)/.25)
 if(a.aligned){
  const alpha=a.heightAtEnd>0?angle*(1-blend((dt-end)/.25)):angle
  body.quaternion.copy(release).slerp(flowPose(a,dt,alpha),blend(dt/.4))
  return
 }
 if(dt<=start)return
 const held=flowPose(a,Math.min(dt,end),angle)
 body.quaternion.slerp(held,blend((dt-start)/1.25))
 if(dt>end){
  const after=dt-end
  const spinTime=after-.28*(1-Math.exp(-after/.28))
  body.rotateOnAxis(spin,(1.8+a.id*.21)*spinTime)
  body.rotateY(.54*spinTime)
 }
}
