import {Euler,Quaternion,Vector3} from 'three'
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
