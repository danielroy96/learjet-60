import {clamp,rad} from './data.js'
import {contactAttitude,contactCentre,contactPath} from './impact.js'

// The NTSB describes an approximate 19 ft by 15 ft opening. Its centre and
// long axis come from aerial video, matched to lane markings in the county
// survey. Relief, surface damage and single stones are illustrative. Axes are
// east and south in metres, as in terrainRoad.js. See docs/debris-field.md.
export const crater=Object.freeze({east:.3,south:-3.7,major:19*.3048,minor:15*.3048,depth:1.2})
// Broken path and ground beside the opening, to the west, in the same video.
export const breach=Object.freeze({east:-4.7,south:-4.7,major:5.4,minor:3.1,depth:.42})
// The report describes an impression of the right wing and winglet on the road
// beside the crater, without a drawing. Trace the front of the model's right
// wing, in metres outboard and above its reference point, along the projected
// path to the road. The result is [east, south] at the aircraft's own scale.
export const wingFront=[[2.1,-.625],[3.26,-.589],[6.076,-.51],[6.354,-.475],[6.474,-.186],[6.656,.55]]
export const wingMark=(()=>{
 const {track,slope,bank}=contactAttitude,{sin,cos}=Math
 const [a,b,c]=[track*rad,slope*rad,bank*rad]
 // East, up and south components of the aircraft's axes.
 const level=[cos(a),0,sin(a)],top=[-sin(b)*sin(a),cos(b),sin(b)*cos(a)]
 // The nose need not point along the path.
 const [d,e]=[contactPath.track*rad,contactPath.slope*rad]
 const path=[cos(e)*sin(d),sin(e),-cos(e)*cos(d)]
 const right=level.map((v,i)=>v*cos(c)-top[i]*sin(c)),up=level.map((v,i)=>v*sin(c)+top[i]*cos(c))
 const centre=[contactCentre.east,contactCentre.height,contactCentre.south]
 return wingFront.map(([x,y])=>{
  const p=centre.map((v,i)=>v+x*right[i]+y*up[i])
  return [0,2].map(i=>p[i]-path[i]*p[1]/path[1])
 })
})()
export const rimPoint=(theta,ratio=1)=>[crater.east+Math.cos(theta)*crater.major/2*ratio,
 crater.south+Math.sin(theta)*crater.minor/2*ratio]

// Pale fill and broken pavement on the ground, traced from the same video.
// Each trail is a line of [east, south, half width, cover].
export const trails=[
 [[-4,-4.2,4.2,1],[-10,-4.5,3.2,.85],[-16,-4.8,2.3,.62],[-22,-5.1,1.6,.42],[-29,-5.4,1,.12]],
 [[-3.5,-10.5,2,.95],[-8.3,-12.6,1.2,.85],[-12.2,-15,.9,.75],[-16.8,-17.1,.6,.6],[-20.5,-18.6,.4,.15]],
 [[-4,0,2.3,.85],[-10,.8,1.6,.55],[-14.9,1.3,1.1,.5],[-20,2,.7,.12]],
 [[-2.5,-8,2,.85],[-2,-12.5,1.2,.3]],
 [[-2,0,2,.85],[-2.6,6,1.1,.25]],
]
export const thrownBox=Object.freeze({east:-34,south:-24,width:44,height:38})
// Share of the ground hidden by thrown material, from 0 to 1.
export function deposit(x,z){
 let most=0
 for(const trail of trails)for(let i=1;i<trail.length;i++){
  const [p,q]=[trail[i-1],trail[i]],dx=q[0]-p[0],dz=q[1]-p[1]
  const f=clamp(((x-p[0])*dx+(z-p[1])*dz)/(dx*dx+dz*dz),0,1)
  const away=Math.hypot(x-p[0]-f*dx,z-p[1]-f*dz)/(p[2]+f*(q[2]-p[2]))
  most=Math.max(most,(p[3]+f*(q[3]-p[3]))*(1-step(.15,1.75,away)))
 }
 return most
}

export function rimRatio(a){
 return 1+.035*Math.sin(5*a)+.028*Math.cos(9*a-.5)+.021*Math.sin(17*a)+.014*Math.cos(31*a)
}
function step(a,b,x){
 const t=clamp((x-a)/(b-a),0,1)
 return t*t*(3-2*t)
}
export function seededRandom(seed){
 return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
}

// Repeatable value noise in [-1, 1], summed over four scales of loose soil.
function lattice(i,j){
 const n=Math.sin(i*127.1+j*311.7)*43758.5453
 return n-Math.floor(n)
}
function lumps(x,z){
 let sum=0,weight=.56,f=1.7
 for(let k=0;k<4;k++){
  const u=x*f+k*7.3,v=z*f-k*3.9,i=Math.floor(u),j=Math.floor(v)
  const a=(u-i)**2*(3-2*(u-i)),b=(v-j)**2*(3-2*(v-j))
  const top=lattice(i,j)*(1-a)+lattice(i+1,j)*a,low=lattice(i,j+1)*(1-a)+lattice(i+1,j+1)*a
  sum+=weight*(2*(top*(1-b)+low*b)-1)
  weight*=.55;f*=2.07
 }
 return sum
}

// A continuous surface, so a low camera can see inside the opening. The
// western shoulder has the greater spoil deposit. The bottom is a rendering
// convention. No excavation depth or impact energy is inferred from it.
export function relief(x,z){
 const u=(x-crater.east)*2/crater.major,v=(z-crater.south)*2/crater.minor
 const s=x+.036*z
 const curb=.115*(1-step(-2.76,-2.64,s))*step(-5.6,-5.0,s)
 const r=Math.sqrt(u*u+v*v)
 if(r>4.2)return [curb,5,0,0]
 const a=Math.atan2(v,u)
 const west=1-step(-1,.05,u)
 const jagged=.008*Math.sin(x*15-z*6)*Math.sin(z*33+x*7)
 // The outline is broken at the rim and rounds off lower in the bowl.
 const d=r-1-(rimRatio(a)-1)*step(.35,.95,r)+jagged
 const mound=west*step(-.31,.12,d)*(1-step(.19,1.74+.26*Math.cos(7*a),d))
 const hollow=1-step(-.74,.055,d)
 const edge=step(-.24,0,d)*(1-step(0,.29,d))
 const rough=lumps(x,z)
 const wall=step(-.7,-.25,d)*(1-step(-.04,.23,d))
 const floor=crater.depth*hollow
 const lip=edge*(.09+.23*west+.065*Math.sin(8*a)+rough*.065)
 const soil=mound*(.3+.2*rough)
 const side=Math.hypot((x-breach.east)*2/breach.major,(z-breach.south)*2/breach.minor)-1
 const cut=(1-step(-.6,.1,side+.09*rough))*(1-hollow)
 const height=curb*(1-hollow)*(1-cut)-floor+lip+soil*(1-.7*cut)+rough*(.13*hollow+.1*wall+.12*cut)-breach.depth*cut
 return [height,Math.min(d,side+.1),mound,hollow]
}

// Screen dimensions in a north-up orthographic view. Do not attach a
// metre ruler to a perspective image of the bowl.
export function craterScale(width,height){
 const compact=width<600||height<410
 return Math.min((width-(compact?93:152))/7.3,Math.max(80,height-(compact?119:189))/6.7)
}
export function setRuler(container,scale,x,y){
 const css=container.style
 css.setProperty('--rim-x',x+'px')
 css.setProperty('--rim-y',y+'px')
 css.setProperty('--major-axis',crater.major*scale+'px')
 css.setProperty('--minor-axis',crater.minor*scale+'px')
}
export function siteScale(bar,pixels,plan){
 const metres=[.25,.5,1,2,5,10,20].find(m=>m*pixels>=46)??20
 bar.hidden=false
 bar.dataset.focus=plan?'On ground':'At crater'
 bar.style.width=metres*pixels+'px'
 bar.textContent=metres+' m'
}
