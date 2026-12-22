import {clamp,rad} from './data.js'

// A local fit used only to illustrate attitude. It never supplies a position
// or velocity to the performance, load, fragment or impact calculations.
const heightRadius=8,velocityRadius=4
const valid=p=>p.nic!==0&&Number.isFinite(p.geo)&&Number.isFinite(p.gs)&&Number.isFinite(p.track)
const connected=(a,b)=>b.t>a.t&&b.t-a.t<=3&&valid(a)&&valid(b)
function ease(value){
 const x=clamp(value,0,1)
 return x*x*(3-2*x)
}
function horizontal(p){
 const speed=p.gs*1852/3600
 return [speed*Math.sin(p.track*rad),speed*Math.cos(p.track*rad)]
}

export function fitPoseMotion(rows,t){
 // Locate the contiguous interval about t. Do not fit across the long gap
 // in the climb, the integrity change or a missing geometric observation.
 let left=0,right=rows.length-1
 if(right<1||t<rows[left].t||t>rows[right].t)return null
 while(right-left>1){
  const i=(left+right)>>1
  if(rows[i].t>t)right=i
  else left=i
 }
 if(!connected(rows[left],rows[right]))return null
 while(left>0&&t-rows[left].t<heightRadius&&connected(rows[left-1],rows[left]))left--
 while(right+1<rows.length&&rows[right].t-t<heightRadius&&connected(rows[right],rows[right+1]))right++
 const extent=Math.min(t-rows[left].t,rows[right].t-t)
 if(extent<=6)return null
 // Preserve the time support of the original two stages of differencing.
 // The height calculation uses a second derivative, the velocities a first.
 const height=fit(rows,left,right,t,heightRadius,p=>[(p.geo-rows[left].geo)*.3048])
 if(!height)return null
 const speed=fit(rows,left,right,t,velocityRadius,horizontal)
 if(!speed)return null
 const [[ve,ae],[vn,an]]=speed.coefficients
 const [[,vu,au]]=height.coefficients
 const weight=ease((extent-6)/2)*height.weight*speed.weight
 return {velocity:[ve,vn,vu],acceleration:[ae,an,au],weight}
}

// Weighted least squares on [1,u,u²], u in (-1,1), with tricube weights.
function fit(rows,left,right,t,radius,observations){
 const moments=[0,0,0,0,0]
 let targets
 for(let i=left;i<=right;i++){
  const p=rows[i]
  const u=(p.t-t)/radius
  if(Math.abs(u)>=1)continue
  const y=observations(p)
  targets??=y.map(()=>[0,0,0])
  let w=(1-Math.abs(u)**3)**3
  for(let k=0;k<5;k++,w*=u){
   moments[k]+=w
   if(k<3)for(let j=0;j<y.length;j++)targets[j][k]+=y[j]*w
  }
 }
 // The integral of the tricube over [-1,1] is 81/70. Keep the reference
 // calculation at low report density. Blend smoothly at 1–1.5 fixes/s and
 // at 6–8 seconds of usable observations on each side.
 const [s0,s1,s2,s3,s4]=moments
 const density=s0/(radius*81/70)
 const weight=ease((density-1)/.5)
 if(!weight)return null
 // Eliminate the intercept. Solve the remaining symmetric 2x2 system
 // using centered products of u and u² and guard against rank loss.
 const a=s2-s1*s1/s0,b=s3-s1*s2/s0,c=s4-s2*s2/s0
 const det=a*c-b*b
 if(!(det>1e-10*s0*s0))return null
 function solve([r0,r1,r2]){
  const y=r1-r0*s1/s0,z=r2-r0*s2/s0
  const linear=(c*y-b*z)/det,quadratic=(a*z-b*y)/det
  return [(r0-linear*s1-quadratic*s2)/s0,linear/radius,2*quadratic/radius**2]
 }
 return {coefficients:targets.map(solve),weight}
}
