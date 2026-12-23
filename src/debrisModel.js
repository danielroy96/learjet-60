import {field,rad} from './data.js'
import {crater,seededRandom} from './craterProfile.js'

// How the main debris field could have formed. Every piece leaves the crater
// at contact and then moves under gravity, drag, the reported wind and the
// rising air of the fuel fire. Lengths are metres east, up and south of the
// crater centre. See docs/debris-field.md for sources, fits and limits.
export const air=1.17,g=9.80665
// Fastest pale sheet measured in the dashcam frames, and the surface wind of
// the nearest report with the radar wind at 300 m setting its growth.
export const observed=Object.freeze({front:215,windFrom:80,wind:8.23,gust:14.4,growth:.14})
// Set from published correlations and the video, because the outline cannot
// separate them. `mix` is the log spread of the ballistic coefficients, `lift`
// the speed of the rising air in m/s, and `round` the share thrown evenly in
// all directions.
export const assumed=Object.freeze({mix:1.6,lift:14,round:.05})
// Fitted to the outline. `aim` and `fan` are the middle and spread of the
// throw in degrees true, `slow` shapes the range of speeds below the front and
// `beta` is the median ballistic coefficient in kg/m².
export const fitted=Object.freeze({...assumed,aim:284,fan:30,slow:.65,beta:35})
// Middle of the crater in metres east and south of the reported coordinate,
// measured from aerial video. The outline is NTSB Figure 4, about this point.
export const centre=Object.freeze([crater.east,crater.south])
export const outline=field.map(([e,s])=>[e*1000-crater.east,s*1000-crater.south])

export function windAt(h,gust=[0,0],scale=1){
 const v=scale*observed.wind*Math.max(.5,Math.min(h,300)/10)**observed.growth
 const a=(observed.windFrom+180)*rad
 return [scale*gust[0]+v*Math.sin(a),scale*gust[1]-v*Math.cos(a)]
}
// Rising air above the burning fuel. The scale and duration follow published
// fireball correlations for about two tonnes of fuel. The strength is assumed.
export const fire=Object.freeze({radius:25,rise:13,burn:5.5,fade:3})
function updraft(p,t,lift){
 const on=t<fire.burn?Math.min(1,t/.4):Math.exp(-(t-fire.burn)/fire.fade)
 if(on<.02||p[1]>fire.rise*t+fire.radius*1.5)return 0
 // The column leans with the wind.
 const a=(observed.windFrom+180)*rad,d=.6*observed.wind*t
 const x=p[0]-d*Math.sin(a),z=p[2]+d*Math.cos(a)
 return lift*on*Math.exp(-(x*x+z*z)/fire.radius**2)
}

const normal=r=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r())
export function launches(n,o=fitted,seed=60){
 const r=seededRandom(seed)
 return Array.from({length:n},()=>{
  const even=r()<o.round,low=r()<.6
  const a=(even?360*r():o.aim+o.fan*normal(r))*rad
  // Two parts seen in the video, a sheet along the ground and a steep plume.
  const e=Math.max(2,Math.min(88,low?12+7*normal(r):55+13*normal(r)))*rad
  const v=observed.front*(low?1:.5)*Math.max(.02,r()**o.slow)
  const beta=Math.max(.4,Math.min(700,o.beta*Math.exp(o.mix*normal(r))))
  return {beta,low,v:[v*Math.cos(e)*Math.sin(a),v*Math.sin(e),-v*Math.cos(e)*Math.cos(a)],gust:[1.8*normal(r),1.8*normal(r)]}
 })
}

// Drag is treated implicitly, which stays stable for the lightest pieces.
// `ground(east,south)` gives the height of the surface a piece lands on.
export function fly({beta,v,gust},{lift=fitted.lift,wind=1,ground=()=>0,trace,fine=1}={}){
 const p=[0,.2,0],u=v.slice(),k=air/(2*beta)
 let t=0
 trace?.push([0,...p])
 while(t<150){
  const dt=(t<.6?.01:t<3?.03:.08)/fine
  const w=windAt(p[1],gust,wind),up=updraft(p,t,lift)
  const rel=[u[0]-w[0],u[1]-up,u[2]-w[1]],f=1/(1+k*Math.sqrt(rel[0]**2+rel[1]**2+rel[2]**2)*dt)
  const next=[w[0]+rel[0]*f,up+(rel[1]-g*dt)*f,w[1]+rel[2]*f]
  const q=p.map((x,i)=>x+.5*dt*(u[i]+next[i]))
  const floor=ground(q[0],q[2])
  if(q[1]<=floor&&next[1]<0){
   const s=Math.max(0,Math.min(1,(p[1]-floor)/(p[1]-q[1]||1)))
   for(let i=0;i<3;i++)p[i]+=(q[i]-p[i])*s
   t+=dt*s;p[1]=floor
   trace?.push([t,...p])
   return {t,p,speed:Math.hypot(...next)}
  }
  for(let i=0;i<3;i++){p[i]=q[i];u[i]=next[i]}
  t+=dt
  trace?.push([t,...p])
 }
 return {t,p,speed:Math.hypot(...u)}
}

export function withinField(x,z){
 let c=false
 for(let i=0,j=outline.length-1;i<outline.length;j=i++){
  const [a,b]=outline[i],[d,e]=outline[j]
  if((b>z)!==(e>z)&&x<(d-a)*(z-b)/(e-b)+a)c=!c
 }
 return c
}
// Overlap of the outline with the densest modelled ground that holds 90% of
// the pieces, as shared area over combined area on a smoothed 15 m grid.
const cell=15,x0=-900,z0=-600,nx=100,nz=80
let mask
export function fieldScore(landed,share=.9){
 mask??=Array.from({length:nx*nz},(_,i)=>withinField(x0+cell*(i%nx+.5),z0+cell*(Math.floor(i/nx)+.5)))
 let d=new Float64Array(nx*nz),within=0
 for(const {p} of landed){
  const i=Math.floor((p[0]-x0)/cell),j=Math.floor((p[2]-z0)/cell)
  if(i>=0&&i<nx&&j>=0&&j<nz)d[j*nx+i]++
  if(withinField(p[0],p[2]))within++
 }
 const kernel=[.06,.24,.4,.24,.06]
 for(const s of [1,nx,1,nx]){
  const e=new Float64Array(nx*nz)
  for(let i=2*s;i<d.length-2*s;i++)for(let k=-2;k<=2;k++)e[i]+=kernel[k+2]*d[i+k*s]
  d=e
 }
 let sum=0,both=0,n=0
 for(const i of [...d.keys()].sort((a,b)=>d[b]-d[a])){
  if(sum>=share*landed.length||d[i]<=0)break
  sum+=d[i];n++
  if(mask[i])both++
 }
 const area=mask.filter(Boolean).length
 return {overlap:both/(n+area-both),inside:within/landed.length,hectares:n*cell*cell/1e4,outlineHectares:area*cell*cell/1e4}
}
