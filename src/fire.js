import * as T from 'three'
import {billows,growBillows} from './clouds.js'
import {aftermathEnd} from './aftermath.js'
import {crater,seededRandom} from './craterProfile.js'
import {cameraGain,curve,dashcam,dashcamEye,dustFront,outline,plume,underside} from './dashcam.js'
import {rad} from './data.js'
import {createGroundFire} from './groundFire.js'
import {sceneLight} from './sceneLight.js'

// The fire and smoke after contact, in metres from the crater centre. The size,
// colour and timing follow the dashcam for 11.8 s. The direction of the cloud
// and the smoke on its far side follow a second camera, from the south. Single
// lobes, embers, the rest of the depth and everything later are modelled.
// See docs/light-and-fire.md.
// Brightness of the flames, and the share of the cloud that is still alight.
// Both are matched to the spread of colours in the recording.
const heat=[[.02,0],[.05,2],[.083,2.6],[.117,5],[.15,7],[.217,5.5],[.284,6],[.45,8],[.8,12],[1.3,2.9],[1.8,3.1],[2.5,3.1],[3.5,2.6],[4.1,3.1],[4.8,5.2],[5.8,3.2],[7,.6],[8.5,0]]
const burning=[[.8,1.3],[1.2,1.0],[1.8,.88],[2.6,.88],[3.5,.84],[4.2,.77],[5,.63],[6,.60],[7.2,.18],[8.5,0]]
// Light on the surroundings as the dashcam recorded it, over the daylight 47 m
// from the fire, with its green and blue as shares of the red.
const power=[[.03,0,.2,.1],[.12,.32,.25,.12],[.32,4,.30,.18],[.5,3,.42,.3],[.8,1.1,.5,.38],[1.3,.8,.48,.38],[1.8,.8,.24,.13],[2.5,.9,.17,.09],[3.5,.42,.17,.09],[4.5,.16,.17,.08],[6,.10,.16,.07],[8,.07,.15,.05],[14,.05,.15,.05],[40,.03,.15,.05]]
// The first fire ran low along the ground, narrower than the smoke and dust above
// it. Middle, in metres west and up, then half its width and height.
const burst=[[0,0,.6,.5,.5],[.05,-1.5,1.2,.8,.8],[.083,.8,2,4,1.2],[.117,-.2,1.8,2.6,2.1],[.15,.2,2.6,3.8,3.3],[.217,4.5,4.4,10,5.4],[.284,8,8.5,15.5,11],[.384,18.2,10.8,24.8,16.2]]
// Light thrown over the ground and the wet glass by the flash.
const veil=[[.1,0],[.15,.02],[.217,.06],[.284,.27],[.384,.55],[.517,.24],[.65,.12],[.8,.02],[1,0]]
// Colour of the fire as the wet road mirrors it, and the strength of the haze of
// light around the flash in the recording.
const mirrored=[[.04,0,0,0],[.083,.45,.22,.15],[.15,.5,.32,.22],[.217,.44,.27,.19],[.284,.72,.50,.38],[.384,.86,.76,.58],[.517,.66,.50,.40],[.8,.7,.60,.54],[1.3,1,.86,.78],[1.8,.95,.52,.41],[2.5,.60,.25,.19],[3.5,.38,.18,.14],[4.1,.40,.20,.16],[4.8,.18,.10,.08],[6,.10,.06,.04],[9,.08,.04,.02],[40,.04,.02,.01]]
const haze=[[.1,0],[.2,.09],[.32,.66],[.45,.46],[.8,.17],[1.3,.13],[1.8,.09],[2.5,.06],[3.5,.03],[4.8,0]]
// Height in metres and cover of the ground flame under the fireball. The separate
// fires in groundFire.js take over from it as the fireball burns out.
const flames=[[.4,0],[1.5,3],[4,4.6],[5.4,3],[6.4,.6],[7,0]]
const alight=[[.4,0],[2,.52],[4,.42],[5.2,.3],[6.6,0]]
// The view clears the smoke at the end so that the crater can be inspected.
const present=t=>1-Math.min(1,Math.max(0,(t-aftermathEnd+5)/5))

// The outline is measured on a plane through the crater, across the dashcam's
// view. The second camera showed that the cloud leaned north of west,
// towards the dashcam, and so was nearer to it and smaller than it seemed. Each
// part moves along the dashcam's line of sight to an upright plane on this
// bearing. The dashcam's picture stays the same. See docs/light-and-fire.md.
export const cloudBearing=290
const turn=Math.tan((cloudBearing-270)*rad)
// The dashcam in metres from the crater centre. After its last clear frame, let
// it drive on, so that the cloud keeps the same proportions.
export function dashcamFrom(t){
 const {east,south}=dashcamEye(t)
 return [east-crater.east,dashcam.height,south-crater.south-14*Math.max(0,t-dashcam.end)]
}
// How much smaller something is than it seemed on the measured plane.
const reduced=(x,[ex,,ez])=>(turn*ex-ez)/(-ez-turn*(x-ex))
// A point on the measured plane, with its depth, and its place in the scene.
export function placed([x,y,z],eye){
 const k=reduced(x,eye),east=eye[0]+(x-eye[0])*k
 return [east,eye[1]+(y-eye[1])*k,turn*east+z*k]
}
function placeCloud(centre,[a,b,c],eye){
 const [x,y,z]=centre,k=reduced(x,eye),[west,,far]=placed([x-a,y,z],eye),[east,,near]=placed([x+a,y,z],eye)
 return {centre:placed(centre,eye),half:[(east-west)/2,b*k,c*k],lean:Math.abs(near-far)/2}
}

export function fireState(t){
 const top=curve(outline,t,1),west=curve(outline,t,2),east=curve(outline,t,3),low=curve(underside,t)
 const wide=(west+east)/2,early=t<.384&&[1,2,3,4].map(k=>curve(burst,t,k)),centre=early?[-early[0],early[1],0]:[(east-west)/2,low?(top+low)/2:top*.40,.12*Math.max(0,(west-east)/2-22)]
 const half=early?[early[2],early[3],Math.min(early[2],early[3]*1.3)]:[wide,low?(top-low)/2:top*.60,Math.min(wide,wide*.82)]
 const eye=dashcamFrom(t)
 return {top,west,east,low,centre,half,eye,place:placeCloud(centre,half,eye),heat:curve(heat,t),haze:curve(haze,t),veil:curve(veil,t),light:[2,3].map(k=>curve(power,t,k)),mirrored:[1,2,3].map(k=>curve(mirrored,t,k)),burning:curve(burning,t),power:curve(power,t),
  flames:curve(flames,t),alight:curve(alight,t),present:present(t),
  // A grey sheet of dust and spray ran low along the ground to the west. Its
  // front was measured until 0.22 s.
  sheet:[curve(dustFront,t),Math.min(6,20*t),1.3+23*Math.min(.2,t)+3*Math.min(1,t/1.5),Math.max(0,1-t/3.2)],
  // A dark plume rose to the west at about 40 degrees, ahead of the fire.
  jet:[Math.min(15.5,98*t),t<.04?0:t<.22?1:Math.max(0,1-(t-.22)/.1)],
  small:[2,1,3].map((k,i)=>(i?1:-1)*curve(plume,t,k))}
}

// Share of a picture that the fire fills. The eye is in kilometres, and `up` and
// `across` are half the picture in tangents.
export function fireShare(s,t,eye,forward,up,across){
 const calm=Math.min(1,Math.max(0,(t-6)/4)),{centre,half}=s.place,r=half[0]*(1-calm)+20*calm
 const to=[(centre[0]*(1-calm)-4*calm+crater.east)/1000-eye[0],(centre[1]*(1-calm)+1.5*calm)/1000-eye[1],(centre[2]*(1-calm)+crater.south)/1000-eye[2]]
 const d=Math.hypot(...to),facing=Math.acos(Math.min(1,Math.max(-1,to.reduce((a,v,i)=>a+v*forward[i],0)/d)))
 const inside=1-T.MathUtils.smoothstep(facing,Math.atan(across)*.8,Math.atan(across)*1.2+Math.atan(r/1000/d))
 return Math.PI*Math.min(3,r*Math.min(r,half[1]*1.3)/1e6/(d*d))/(4*up*across)*inside
}
const look=dashcam.yaw*rad+Math.atan(.036),lens=[Math.tan(dashcam.tall*rad/2),Math.tan(dashcam.wide*rad/2)]
export function dashcamShare(s,t){
 const {east,south}=dashcamEye(t)
 return fireShare(s,t,[east/1000,dashcam.height/1000,south/1000],[-Math.sin(look),0,Math.cos(look)],...lens)
}
// The camera darkened by the measured amount where the fire fills as much of
// the frame as it did in the dashcam at that moment. Less has less effect.
export function cameraResponse(t,part){
 const weight=Math.min(1,Math.max(0,part)/.7)**1.2
 return [1,2,3].map(k=>1-weight*(1-curve(cameraGain,t,k)))
}

const vertex=`
 varying vec3 direction;
 void main(){
  // Keep an offset principal point, as in the crater view.
  vec3 ray=vec3((position.x+projectionMatrix[2][0])/projectionMatrix[0][0],(position.y+projectionMatrix[2][1])/projectionMatrix[1][1],-1.);
  direction=ray*mat3(viewMatrix);
  gl_Position=vec4(position.xy,0.,1.);
 }`
const march=`
 varying vec3 direction;
 uniform highp sampler3D noise3;
 uniform vec3 eye,lower,upper,centre,halfSize,camGain;
 uniform vec4 sheet;
 uniform vec2 jet;
 uniform vec3 small,seen;
 uniform float turn,t,heat,burning,low,flames,alight,present,clearing,steps,power;
 float tex(vec3 p){return textureLod(noise3,p,0.).x;}
 // The place on the dashcam's plane of a point in the scene, with its depth.
 vec3 onPlane(vec3 p){
  float k=max(.25,1.-turn*p.x/seen.z);
  return vec3(seen.xy+(p.xy-seen.xy)/k,(p.z-turn*p.x)/k);
 }
 // Density in x, flame in y, and the shade of the smoke in z. The dust and the
 // flames along the ground keep their own places.
 vec3 field(vec3 place,vec3 p,float away){
  vec3 w=(p-centre)/halfSize;
  // Its east side sloped back from the road for the first second.
  w.x+=.36*w.y*smoothstep(.28,.40,t)*(1.-smoothstep(.8,1.4,t));
  // It was widest at the ground until the cap lifted clear.
  vec3 pattern=w;
  if(t>.25&&w.y<0.)w.y*=mix(1.,mix(.40,1.,smoothstep(2.6,3.8,t)),smoothstep(.25,.40,t));
  float r=length(w);
  // The overexposed flash looked square-shouldered.
  r=mix(r,pow(dot(abs(w*w*w),vec3(1.)),.3333),smoothstep(.40,.50,t)*(1.-smoothstep(.62,1.,t)));
  // The first flame climbs to the west.
  if(t<.12)w.y+=.55*w.x*halfSize.x/halfSize.y*smoothstep(.05,.075,t)*smoothstep(.117,.09,t),r=length(w);
  vec3 q=vec3(0.);
  float clear=smoothstep(clearing*.35,clearing+.01,away);
  if(r<1.62){
   // The pattern grows and rolls over with the cloud.
   vec3 u=vec3(pattern.xy,w.z);
   // It swelled in separate rounded lobes, with creases between them. Small
   // ones ride on large ones.
   float lobed=smoothstep(.22,.42,t);
   vec3 roll=u+vec3(0.,-.10*t,0.);
   float big=tex(roll*.31+vec3(.21,.13,.52)),mid=tex(roll.zxy*.72+vec3(.12,.41-.035*t,.23+.03*t)+(big-.46)*.35),tiny=tex(roll.yzx*1.7+vec3(.6-.07*t,.27,.08+.05*t)+(mid-.46)*.25);
   float lobe=.52*big+.31*mid+.17*tiny-.50;
   float ring=length(w.xy);
   r-=lobed*.95*lobe;
   vec3 s=u*vec3(.35,.31,.35)+vec3(.013*t+.43,-.045*t+.05*r*r+.18,.77);
   // Fold the pattern over itself, so that it billows and does not speckle.
   float turn=tex(s*1.5+vec3(.37,.02*t,.11));
   s+=(turn-.46)*vec3(.12,-.11,.11);
   float a=tex(s),b=tex(s.yzx*2.3+vec3(.2,.02*t,.7)),c=tex(s.zxy*5.9+vec3(.6,.1,-.05*t));
   float n=.46*a+.31*b+.23*c;
   float edge=1.-r+(n-.46)*mix(mix(1.35,.55,lobed),3.2,smoothstep(.24,.12,t));
   // A rising cap tucks in below.
   edge-=low>0.?.30*smoothstep(-.2,-1.,w.y):0.;
   float d=smoothstep(0.,mix(.15,.12,lobed),edge);
   // The outline cools as the dashcam saw it. The face towards it stays hot.
   // Broad lobes stay hot inside. Soot closes in from the rim, and last of
   // all the flames show only near the crown.
   float m=clamp((.60*a+.28*b+.12*c-.29)/.34,0.,1.);
   float late=1.-smoothstep(.35,.85,burning);
   // They lasted longest on the east side as the dashcam saw it, and on the
   // west side as the second camera did.
   float last=mix(-.45,.42,smoothstep(.25,-.25,w.z));
   float hot=burning*1.45-.42-1.05*(m-.40)*smoothstep(1.25,.95,burning)-.42*max(0.,r-.55)-1.9*max(0.,ring-3.*lobe-.80)*smoothstep(1.1,1.7,t)*(1.-smoothstep(3.6,4.4,t))-late*1.35*max(0.,length(vec3(u.xy,-abs(w.z))-vec3(last,mix(.38,.30,smoothstep(4.8,5.8,t)),-.45))-.46);
   float sooty=smoothstep(3.6,4.7,t)*smoothstep(.45,1.1,abs(w.x-last)+.8*(mid-.46));
   hot-=1.1*sooty;
   // Bright and dull lobes churn through the whole of it.
   hot+=(2.6*lobe+1.5*(.42*a+.32*b+.26*c-.50)+.06)*smoothstep(1.,1.7,t)*(1.-.4*smoothstep(3.6,4.8,t));
   // The crown cools first, over a base that stays white.
   hot-=.16*smoothstep(-.15,.75,w.y)*smoothstep(.9,1.2,t)*(1.-smoothstep(2.2,3.4,t));
   // The first burst is white in the middle and red at the rim.
   float first=smoothstep(.24,.12,t);
   hot+=first*(.45-.75*r+1.6*(n-.46));
   // An orange rim surrounds it as it reaches full size.
   hot-=1.5*smoothstep(.20,.27,t)*(1.-smoothstep(.42,.56,t))*max(0.,r-.45);
   hot+=mix(.30,.12,smoothstep(1.4,3.,t))*(1.-late)*smoothstep(.35,-.5,w.y);
   // The creases still glow a deep red until soot covers them.
   hot=max(hot,(.42+.9*lobe+.5*(n-.46)-.35*max(0.,w.y-.2)-.42*sooty)*smoothstep(1.,1.6,t)*(1.-smoothstep(3.6,4.7,t)));
   float f=heat*pow(clamp(hot*1.35,0.,1.),2.1);
   float thick=mix(.55,.045,smoothstep(6.,40.,t));
   q=vec3(d*thick*clear,f,.075+.27*clamp((n-.36)*3.2,0.,1.)*(1.-.45*m)+.12*smoothstep(6.,20.,t));
  }
  // Smoke and dust between the ground and the cap. By 4.8 s it was nearly as
  // wide as the cap and joined to it.
  if(low>0.||t>2.2){
   float h=clamp(p.y/max(4.,centre.y),0.,1.),late=smoothstep(3.9,4.8,t);
   vec2 axis=mix(vec2(min(-20.,centre.x*.62),0.),centre.xz,mix(h,.72+.28*h,late));
   float radius=mix((20.+.2*t)*smoothstep(1.8,3.7,t),halfSize.x*(.60+.26*smoothstep(0.,.45,h)),late)+.01;
   axis.x+=2.*late;
   vec2 side=(p.xz-axis)*vec2(1.,1.1)/radius;
   float g=length(side);
   if(g<1.6&&p.y<centre.y){
    float n=.6*tex(vec3(p.x,p.y-5.*t,p.z)*.021)+.4*tex(vec3(p.z,p.y-6.*t,p.x)*.056);
    float lump=tex(vec3(p.x,p.y-3.*t,p.z)*.017+.3),thin=smoothstep(5.8,8.,t);
    float d=smoothstep(0.,mix(.35,.25,late),1.-g+(n-.46)*1.7+(lump-.46)*1.2*late)*mix(.30,.16,thin)*mix(1.,smoothstep(-.05,.55,h+(lump-.46)*.9),thin)*smoothstep(1.8,3.7,t)*(1.-.86*smoothstep(7.,24.,t))*(1.-.85*late*smoothstep(.62,.92,h))*clear;
    // Dark from the south. The side towards the dashcam had paler dust in it,
    // low down and in the middle.
    float pale=smoothstep(.15,-.5,side.y)*(1.-smoothstep(.45,.95,h+(lump-.46)*.8))*(1.-smoothstep(.40,.85,abs(side.x-.12)));
    vec3 v=vec3(p.z,p.y-4.*t,p.x)*.019+(lump-.46)*vec3(.55,-.6,.5)+(n-.46)*vec3(-.12,.2,.14);
    float fold=.7*tex(v+.6)+.3*tex(v.yzx*2.7+.2);
    float dust=mix(.10,(.115+.19*smoothstep(.36,.60,.85*fold+.15*n))*(1.+.7*pale)+(.21+.07*smoothstep(5.6,4.8,t))*pale,smoothstep(3.6,4.7,t));
    // Until the cap lifts clear, the column under it glows as well.
    float ember=heat*.85*pow(clamp(1.62-1.5*n-.55*g*g,0.,1.),2.)*(1.-smoothstep(3.8,4.9,t));
    // Seen from the south, a dull red lingered for another half second.
    ember=max(ember,(.02+.38*smoothstep(.36,.60,fold))*smoothstep(-.1,.4,side.y)*smoothstep(3.9,4.5,t)*(1.-smoothstep(4.7,5.6,t)));
    if(d>q.x)q=vec3(d,max(ember,q.y*q.x/max(d,.001)),max(.05,dust));
   }
  }
  // Fire in the crater, with its own thin column of black smoke.
  if(t>.7){
   float h=clamp(p.y/small.y,0.,1.);
   vec3 c=p-vec3(small.x*h,0.,0.),ball=(p-vec3(small.xy,0.))/small.z;
   float n=.6*tex(vec3(c.x,p.y-4.*t,c.z)*.04)+.4*tex(vec3(c.z,p.y-5.*t,c.x)*.10);
   float g=min(length(ball),length(c.xz)/(1.8+.42*small.z*h)+step(small.y,p.y)*9.);
   if(g<1.7){
    float d=smoothstep(0.,.3,1.15-g+(n-.46)*2.6),alive=1.-smoothstep(3.3,4.6,t);
    float soot=d*.6*mix(1.,.10,smoothstep(8.,38.,t))*mix(1.-.96*smoothstep(3.6,5.2,t),1.,smoothstep(.5,.9,h))*clear;
    float f=alive*heat*pow(clamp(1.25-1.1*n-.35*g,0.,1.),2.);
    if(soot>q.x*.6)q=vec3(max(soot,q.x),max(f,q.y*step(soot,q.x)),.075);
   }
   // Flame over the opening itself.
   float tall=.35+flames*.6,out_=length(p.xz*vec2(.35,.45));
   if(alight>0.&&p.y<tall*2.-.7&&out_<1.1){
    float patch_=tex(vec3(p.xz*.16,.7)),lick=tex(vec3(p.x*.42,p.y*.17-1.1*t,p.z*.42)/max(.36,flames*.6));
    float h=(p.y+.7)/tall,fire=smoothstep(1.,.75,out_)*smoothstep(1.02-alight*1.6,1.14-alight*1.6,patch_+.24)*smoothstep(0.,.45,(lick-.44)*5.5+.25-1.15*h);
    if(fire>.02)q=vec3(max(q.x,2.*fire),max(q.y,(3.4*max(0.,1.-h)+.35)*fire),.05);
   }
  }
  // Burning fuel along the ground to the west.
  p=place;
  if(alight>0.&&p.y<flames*2.&&p.x<3.&&p.x>-46.&&abs(p.z)<11.){
   float where=tex(vec3(p.xz*.075,.37));
   float tongue=tex(vec3(p.x*.42,p.y*.17-1.1*t,p.z*.42)/max(.36,flames*.6));
   float lit=smoothstep(1.-alight,1.12-alight,where+.23)*(1.-smoothstep(4.,11.,abs(p.z)))*smoothstep(-46.,-24.,p.x)*smoothstep(3.,0.,p.x);
   float h=p.y/flames,fire=lit*smoothstep(0.,.45,(tongue-.44)*5.5+.25-1.15*h);
   if(fire>.02)q=vec3(max(q.x,1.7*fire),max(q.y,(3.4*max(0.,1.-h)+.35)*fire),.05);
  }
  if(sheet.w>0.&&t<3.2){
   // It starts clear of the first flames, on the west side of them.
   float from=min(2.5,.5*sheet.x)*(1.-smoothstep(.2,.35,t));
   vec3 u=(p-vec3(-.5*(sheet.x+from),0.,0.))/vec3(.5*(sheet.x-from)+1.,sheet.z,5.+sheet.x*.24);
   float n=tex(p*.045+vec3(.9*t,0.,.2));
   float d=smoothstep(0.,.4,1.-length(u)+(n-.46)*1.1+(tex(p*.13+vec3(1.3*t,.4,.2))-.46)*mix(1.5,.5,smoothstep(.2,.6,t)))*sheet.w*mix(.95,.34,smoothstep(.2,.6,t));
   if(d>q.x&&(q.y<.4||t>.24))q=vec3(d,q.y*q.x/max(d,.001),mix(.60,.80,smoothstep(.2,.6,t))*(.72+.5*clamp(p.y/sheet.z,0.,1.)));
  }
  if(jet.y>0.){
   p=onPlane(place);
   vec3 up=vec3(-.77,.64,0.);
   float s=clamp(dot(p,up),0.,jet.x);
   float g2=length(p-s*up)/(1.3+.23*s);
   float n=.6*tex(p*.06+vec3(.4,-t,.1))+.4*tex(p.zxy*.17+vec3(.1,.3,-t));
   float d=smoothstep(0.,.35,1.-g2+(n-.46)*3.4)*.7*jet.y;
   // Brown smoke, lit red from below.
   if(d>q.x)q=vec3(d,max(min(.8,q.y*.3),.5*heat*pow(max(0.,1.-s/max(4.,jet.x)),2.)*n*n+smoothstep(.13,.21,t)*(.2+4.6*n*n*n)),.13+.22*n);
  }
  q.x*=present;
  return q;
 }
 float dither(vec2 p){return fract(52.9829189*fract(dot(floor(p),vec2(.06711056,.00583715))));}
 void main(){
  vec3 ray=normalize(direction),inv=1./(ray+vec3(1e-6));
  vec3 a=(lower-eye)*inv,b=(upper-eye)*inv,c=min(a,b),d=max(a,b);
  float near=max(0.,max(c.x,max(c.y,c.z))),far=min(d.x,min(d.y,d.z));
  if(far<=near){gl_FragColor=vec4(0.);return;}
  float ds=(far-near)/steps,at=near+ds*dither(gl_FragCoord.xy);
  vec3 sum=vec3(0.);
  float left=1.;
  for(int i=0;i<170;i++){
   if(at>=far||left<.012)break;
   vec3 place=eye+ray*at,p=onPlane(place);
   vec3 q=field(place,p,at);
   if(q.x>.0005){
    float hide=1.-exp(-q.x*ds);
    float high=clamp((p.y-centre.y)/halfSize.y,-1.,1.);
    vec3 smoke=q.z*mix(vec3(1.,.97,.945),vec3(1.,.80,.72),smoothstep(.4,.2,t)*smoothstep(.45,.3,q.z))*(.86+.22*high);
    // Smoke near the flames takes some of their colour.
    float glow=power*.14*exp(-length((p-centre)/halfSize)*.8);
    smoke=smoke*camGain+vec3(.62,.20,.14)*min(1.,glow)*(.35+q.z);
    // Red, green and blue rise together as in the recording: salmon, then white.
    float x=2.3*q.y;
    vec3 flame=1.-exp(-vec3(x,.13*x+.085*x*x,.17*x+.022*x*x));
    vec3 color=mix(smoke,max(flame,smoke),smoothstep(.02,.5,q.y));
    sum+=left*hide*color;
    left*=1.-hide;
   }
   at+=ds;
  }
  gl_FragColor=vec4(sum,1.-left);
 }`

// Put the finished picture into the scene at one depth for each ray, so that
// poles, trees and buildings in front of the fire stand out against it.
const place=`
 varying vec3 direction;
 varying vec2 at;
 uniform sampler2D image;
 uniform vec3 eye,centre,halfSize;
 uniform vec3 forward;
 uniform vec2 depthTerms;
 uniform float clearing;
 void main(){
  vec4 c=texture2D(image,at);
  if(c.a<.003)discard;
  vec3 ray=normalize(direction);
  vec3 o=(eye-centre)/(halfSize*1.22),v=ray/(halfSize*1.22);
  float a=dot(v,v),b=dot(o,v),k=b*b-a*(dot(o,o)-1.);
  float hit=k>0.?(-b-sqrt(k))/a:-1.;
  vec2 flatRay=ray.xz;
  float run=max(1e-4,dot(flatRay,flatRay));
  float axis=dot(-eye.xz,flatRay)/run-2./sqrt(run);
  float t=hit>0.?min(hit,axis>0.?axis:hit):axis;
  // Close above the crater the flames simply lie on top.
  t=min(t,mix(1e5,.6,step(20.,clearing)));
  float z=max(.0003,t*dot(ray,forward)*.001);
  gl_FragDepth=clamp(.5+.5*(depthTerms.y-depthTerms.x*z)/z,0.,1.);
  gl_FragColor=c;
 }`

const emberCount=420
function embers(){
 const random=seededRandom(4021),start=new Float32Array(3*emberCount),kick=new Float32Array(4*emberCount)
 for(let i=0;i<emberCount;i++){
  const a=random()*2*Math.PI,speed=9+30*random()**1.6
  const x=4-38*random()
  start.set([x,1+13*random(),12*(random()-.5)+turn*x],3*i)
  kick.set([Math.cos(a)*speed*.8-6,speed*(.55+.7*random()),Math.sin(a)*speed*.7-6*turn,.12+2.6*random()**1.5],4*i)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(start,3))
 g.setAttribute('kick',new T.BufferAttribute(kick,4))
 return g
}

export function createFire({renderer,request,ground}){
 const target=new T.WebGLRenderTarget(1,1,{depthBuffer:false,stencilBuffer:false})
 const quad=new T.PlaneGeometry(2,2),view=new T.PerspectiveCamera()
 const eye={value:new T.Vector3()},cloud=()=>({centre:{value:new T.Vector3()},halfSize:{value:new T.Vector3(1,1,1)}})
 const seen=cloud(),scene=cloud()
 const uniforms={eye,...seen,seen:{value:new T.Vector3()},turn:{value:turn},noise3:{value:null},lower:{value:new T.Vector3()},upper:{value:new T.Vector3()},
  camGain:sceneLight.camGain,sheet:{value:new T.Vector4()},jet:{value:new T.Vector2()},small:{value:new T.Vector3()},steps:{value:44},
  ...Object.fromEntries(['t','heat','burning','low','flames','alight','present','clearing','power'].map(k=>[k,{value:0}]))}
 const over={depthTest:false,depthWrite:false}
 const volume=new T.Mesh(quad,new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:march,...over}))
 const picture=new T.Mesh(quad,new T.ShaderMaterial({
  uniforms:{eye,...scene,clearing:uniforms.clearing,image:{value:target.texture},forward:{value:new T.Vector3()},depthTerms:{value:new T.Vector2()}},
  vertexShader:vertex.replace('varying vec3 direction;','varying vec3 direction;\n varying vec2 at;').replace('gl_Position','at=uv;\n  gl_Position'),
  fragmentShader:place,transparent:true,premultipliedAlpha:true,blending:T.CustomBlending,
  blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,depthTest:true,depthWrite:false}))
 const sparks=new T.Points(embers(),new T.ShaderMaterial({
  uniforms:{t:uniforms.t,size:{value:2}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   attribute vec4 kick;
   uniform float t,size;
   varying vec3 tint;
   void main(){
    float age=t-kick.w,life=1.1+3.*fract(kick.x*7.31),drag=.9;
    float run=(1.-exp(-drag*max(0.,age)))/drag;
    vec3 p=position+kick.xyz*run+vec3(-8.*max(0.,age-run),-3.2*age*age*.5,0.);
    float left=1.-age/life;
    tint=mix(vec3(1.,.30,.06),vec3(1.,.80,.45),smoothstep(.4,1.,left))*smoothstep(0.,.35,left);
    vec3 q=p+vec3(${crater.east},0.,${crater.south});
    gl_Position=age<0.||left<0.||p.y<0.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(q*.001,1.);
    gl_PointSize=size*(.6+.8*fract(kick.y*3.7));
   }`,
  fragmentShader:'varying vec3 tint;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(tint*(1.-smoothstep(.2,.5,r)),1.);}'}))
 volume.frustumCulled=picture.frustumCulled=sparks.frustumCulled=false
 sparks.renderOrder=1
 // Light scattered in the lens and the wet glass around the flash.
 const flare=new T.Mesh(quad,new T.ShaderMaterial({
  uniforms:{middle:{value:new T.Vector3()},frame:{value:new T.Vector4()},strength:{value:0},veil:{value:0},level:{value:0},tint:{value:new T.Vector3()}},
  transparent:true,blending:T.AdditiveBlending,...over,
  vertexShader:'uniform vec4 frame;varying vec2 ray;void main(){ray=(position.xy+frame.zw)*frame.xy;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'uniform vec3 middle,tint;uniform float strength,veil,level;varying vec2 ray;void main(){float low=smoothstep(.10,-.04,ray.y-level),under=mix(.6,1.2,low);float far=length((ray-middle.xy)*vec2(1.,1.15))/middle.z;vec3 ground=vec3(1.,.64,.49)*veil*low;gl_FragColor=vec4(tint*strength*under*exp(-1.9*max(0.,far-.75))*smoothstep(.2,1.,far)+ground,1.);}'
 }))
 flare.frustumCulled=false;flare.renderOrder=2
 const pass=new T.Scene(),layer=new T.Scene()
 const low=createGroundFire({ground})
 sparks.renderOrder=3;flare.renderOrder=4
 pass.add(volume);layer.add(picture,...low.objects,sparks,flare)
 let key='',timer=0,refined=false,active=false,part=0
 function prepare(){
  if(uniforms.noise3.value)return
  low.prepare(uniforms.noise3.value=billows())
 }
 // Set the light for this moment. Call it before drawing the scene.
 function light(camera,t){
  active=t<aftermathEnd
  low.light(t)
  const gain=sceneLight.camGain.value,power=sceneLight.firePower.value
  if(!active){gain.set(1,1,1);power.set(0,0,0);return}
  const s=fireState(t),[x,y,z]=s.place.centre,calm=Math.min(1,Math.max(0,(t-6)/4))
  // The light comes from the cloud of flame, and later from fires on the ground.
  const at=[x*(1-calm)-4*calm,y*(1-calm)+1.5*calm,z*(1-calm)],r=s.place.half[0]*(1-calm)+20*calm
  sceneLight.fireBall.value.set((at[0]+crater.east)/1000,at[1]/1000,(at[2]+crater.south)/1000,r/1000)
  power.set(1,...s.light).multiplyScalar(s.power*s.present)
  sceneLight.fireTone.value.fromArray(s.mirrored).multiplyScalar(s.present)
  const up=Math.tan(camera.fov*Math.PI/360),forward=camera.getWorldDirection(new T.Vector3()).toArray()
  part=fireShare(s,t,camera.position.toArray(),forward,up,up*camera.aspect)/dashcamShare(s,t)
  gain.fromArray(cameraResponse(t,part))
 }
 // `share` is below one where the screen draws fewer pixels to keep up.
 function draw(camera,t,width,height,clearing,playing,share=1){
  if(!active||t<=0)return
  prepare()
  const s=fireState(t)
  eye.value.copy(camera.position).multiplyScalar(1000).sub(new T.Vector3(crater.east,0,crater.south))
  seen.centre.value.fromArray(s.centre);seen.halfSize.value.fromArray(s.half)
  scene.centre.value.fromArray(s.place.centre);scene.halfSize.value.fromArray(s.place.half)
  uniforms.seen.value.fromArray(s.eye)
  const [a,b,c]=s.place.half,[x,y,z]=s.place.centre,deep=c+s.place.lean
  uniforms.lower.value.set(Math.min(x-a*1.45,-48),0,Math.min(z-deep*1.45,-17))
  uniforms.upper.value.set(Math.max(x+a*1.45,11),Math.max(y+b*1.4,30),Math.max(z+deep*1.45,17))
  for(const k of ['heat','burning','low','flames','alight','present','power'])uniforms[k].value=s[k]
  uniforms.t.value=t;uniforms.clearing.value=clearing
  uniforms.sheet.value.fromArray(s.sheet);uniforms.jet.value.fromArray(s.jet);uniforms.small.value.fromArray(s.small)
  const stamp=[t,width,height,clearing,camera.fov,...camera.matrixWorld.elements].join()
  if(stamp!==key){
   key=stamp;refined=false
   clearTimeout(timer)
   if(!playing)timer=setTimeout(()=>{timer=0;request()},160)
  }else if(!refined&&!timer)refined=null
  if(refined!==true){
   const compact=width<620||matchMedia('(pointer:coarse)').matches,fine=refined===null
   const budget=(compact?52000:170000)*(fine?2.4:Math.max(.4,share*share)),ratio=Math.min(1,Math.sqrt(budget/(width*height)))
   target.setSize(Math.max(2,Math.round(width*ratio)),Math.max(2,Math.round(height*ratio)))
   uniforms.steps.value=fine?110:compact?40:72
   const previous=renderer.getRenderTarget(),clear=renderer.autoClear
   try{renderer.autoClear=true;renderer.setRenderTarget(target);renderer.render(pass,camera)}
   finally{renderer.setRenderTarget(previous);renderer.autoClear=clear}
   refined=fine
  }
  low.update(camera,t,width<620||matchMedia('(pointer:coarse)').matches)
  const p=camera.projectionMatrix.elements,m=picture.material.uniforms
  camera.getWorldDirection(m.forward.value)
  m.depthTerms.value.set(p[10],p[14])
  sparks.material.uniforms.size.value=Math.max(1.6,height*renderer.getPixelRatio()/420)
  sparks.visible=t<8
  const f=flare.material.uniforms,mid=new T.Vector3(x+crater.east,y,z+crater.south).multiplyScalar(.001).applyMatrix4(camera.matrixWorldInverse)
  flare.visible=s.haze+s.veil>0&&mid.z<-.004
  if(flare.visible){
   f.middle.value.set(-mid.x/mid.z,-mid.y/mid.z,-Math.max(a,b)*.001/mid.z)
   f.frame.value.set(1/p[0],1/p[5],p[8],p[9])
   f.strength.value=s.haze*Math.min(1,Math.max(0,part)/.7)
   f.veil.value=s.veil*Math.min(1,Math.max(0,part)/.7)
   f.level.value=-m.forward.value.y/Math.hypot(m.forward.value.x,m.forward.value.z)
   f.tint.value.set(1,.47,.33)
  }
  const clear=renderer.autoClear
  try{renderer.autoClear=false;renderer.render(layer,camera)}
  finally{renderer.autoClear=clear}
 }
 async function warm(){
  await growBillows()
  prepare()
  // The flames are first drawn into a texture. A shader linked for the screen
  // would have to be linked again for it.
  const previous=renderer.getRenderTarget()
  renderer.setRenderTarget(target)
  const flames=renderer.compileAsync(pass,view)
  renderer.setRenderTarget(previous)
  await Promise.all([flames,renderer.compileAsync(layer,view)])
 }
 // The first use of each shader waits for the graphics process. Do that ahead
 // of contact. The ordinary frame that follows clears this one.
 function prime(){
  if(active||!uniforms.noise3.value)return
  const previous=renderer.getRenderTarget(),clear=renderer.autoClear
  target.setSize(8,8)
  low.update(view,1,true)
  for(const o of layer.children)o.visible=true
  try{
   renderer.setRenderTarget(target);renderer.render(pass,view)
   renderer.setRenderTarget(previous);renderer.autoClear=false;renderer.render(layer,view)
  }finally{renderer.setRenderTarget(previous);renderer.autoClear=clear}
  key=''
 }
 return {light,draw,warm,prime}
}
