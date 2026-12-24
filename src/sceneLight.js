import * as T from 'three'
import {clamp} from './data.js'
import {skyFrom,skyRows} from './dashcam.js'

// One description of the light for every surface outdoors: thick cloud, a wet
// road, the fire, and the camera's response to it. Values are display levels,
// matched to the dashcam and to later phone video. See docs/light-and-fire.md.

// Share of the cloud above each height, from the HRRR column near the crest of
// the climb. GOES-19 gave an optical depth of about 120 for the whole column.
const above=[1,1,.995,.989,.976,.887,.75,.591,.421,.277,.183,.117,.067,.033,.011,.001,0]
export const cloudDepth=120
export function depthAbove(km){
 const h=clamp(km,0,above.length-1.001),i=Math.floor(h)
 return cloudDepth*(above[i]+(above[i+1]-above[i])*(h-i))
}
// Share of light let through by a deep cloud that absorbs none of it. This is
// the two-stream result with an asymmetry of 0.85.
export const transmission=depth=>1/(1+.1125*depth)
// 1 under the whole cloud, 0 above it. An eye or a camera adapts, so the display
// follows the logarithm of the light and not the light itself.
export const gloomAt=km=>Math.log(transmission(depthAbove(km)))/Math.log(transmission(cloudDepth))

export const sceneLight={
 overcast:{value:0},gloom:{value:1},
 camGain:{value:new T.Vector3(1,1,1)},
 fireBall:{value:new T.Vector4(0,0,0,1)},firePower:{value:new T.Vector3()},fireTone:{value:new T.Vector3()},
 lensIn:{value:new T.Vector4(1,1,0,0)},viewScale:{value:new T.Vector2(1,1)},viewTurn:{value:new T.Matrix3()}
}
// The crater is drawn in metres and the rest of the scene in kilometres.
export const lightUniforms=(metres=false)=>({...sceneLight,lightUnit:{value:metres?.001:1}})

export function aimLight(camera,width,height){
 const p=camera.projectionMatrix.elements
 sceneLight.lensIn.value.set(1/p[0],1/p[5],p[8],p[9])
 sceneLight.viewScale.value.set(2/width,2/height)
 sceneLight.viewTurn.value.setFromMatrix4(camera.matrixWorld)
}

// Broad brightness of the sky. Towards the south it is the dashcam's own
// measurement, smoothed between its samples. Other directions were not
// recorded and take the average tone of the deck.
const across=skyRows[0].length,upward=skyRows.length,finer=6
function skyImage(){
 const w=(across-1)*finer+1,h=(upward-1)*finer+1,out=new Uint8Array(w*h)
 const cell=(x,y)=>skyRows[clamp(y,0,upward-1)][clamp(x,0,across-1)]
 const spline=f=>[((2-f)*f-1)*f/2,((3*f-5)*f*f+2)/2,((4-3*f)*f+1)*f/2,(f-1)*f*f/2]
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const x=Math.floor(i/finer),y=Math.floor(j/finer),a=spline(i/finer-x),b=spline(j/finer-y)
  let v=0
  for(let q=0;q<4;q++)for(let p=0;p<4;p++)v+=a[p]*b[q]*cell(x+p-1,y+q-1)
  out[j*w+i]=clamp(Math.round(v),0,255)
 }
 const map=new T.DataTexture(out,w,h,T.RedFormat)
 map.minFilter=map.magFilter=T.LinearFilter;map.unpackAlignment=1;map.needsUpdate=true
 return map
}
sceneLight.skyMap={value:skyImage()}
export const averageDeck=.63
// The brightest cloud was fully white in the recording, so its true level is
// not in the table. As the camera darkened, that part stayed brighter by this
// much in red, green and blue.
const headroom=[1.36,1.12,1.07]
export const skyTone=`
 uniform float gloom;
 uniform vec3 camGain;
 vec3 whiteCloud(vec3 c){
  float dark=smoothstep(.95,.35,camGain.r)*smoothstep(.02,.12,camGain.r);
  return min(vec3(1.),c)*mix(vec3(1.),vec3(${headroom}),smoothstep(.76,.93,c.g)*dark);
 }
 uniform sampler2D skyMap;
 vec3 skyTone(vec3 d){
  float e=degrees(asin(clamp(d.y,-1.,1.))),a=degrees(atan(-d.x,d.z));
  vec2 at=vec2((a-(${skyFrom.east.toFixed(1)}))/${((across-1)*skyFrom.step).toFixed(1)},(e-${skyFrom.low.toFixed(1)})/${((upward-1)*skyFrom.rise).toFixed(1)});
  float deck=texture2D(skyMap,clamp(at,.004,.996)).r;
  // Past the edges of the recording, ease to the average.
  float beyond=max(max(-at.x,at.x-1.)*${((across-1)*skyFrom.step).toFixed(1)}/22.,(at.y-1.)*${((upward-1)*skyFrom.rise).toFixed(1)}/16.);
  deck=mix(deck,${averageDeck},smoothstep(0.,1.,beyond));
  return min(vec3(1.),deck*mix(1.36,1.,gloom)*vec3(.995,.997,1.008));
 }`
export const lightShader=`
 uniform float overcast;
 uniform float lightUnit;
 uniform vec4 fireBall;
 uniform vec3 firePower;
 uniform vec3 fireTone;
 uniform vec4 lensIn;
 uniform vec2 viewScale;
 uniform mat3 viewTurn;
 ${skyTone}
 float wetHash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
 }
 float wetNoise(vec2 p){
  vec2 k=floor(p),s=fract(p);
  s=s*s*(3.-2.*s);
  return mix(mix(wetHash(k),wetHash(k+vec2(1,0)),s.x),mix(wetHash(k+vec2(0,1)),wetHash(k+vec2(1,1)),s.x),s.y);
 }
 // The camera scales what it records, and loses the darkest tones first.
 vec3 recorded(vec3 c){return max(vec3(0.),c*camGain-.15*(1.-camGain.g));}
 vec3 inWeather(vec3 color,vec3 at,vec3 ray,vec3 n){
  // Take the sunshine out of the survey photographs, then darken what is left.
  float v=dot(color,vec3(.299,.587,.114));
  float spread=max(color.r,max(color.g,color.b))-min(color.r,min(color.g,color.b));
  // Dark blue areas are mostly the sharp shadows of a sunny day.
  float shadow=smoothstep(.0,.09,color.b-color.r)*(1.-smoothstep(.20,.40,v));
  vec3 c=mix(vec3(v),color,(.64-.48*shadow)*(1.-.4*smoothstep(.25,.6,spread)))*(1.+.75*shadow);
  c=pow(max(c,vec3(0.)),vec3(1.22))*vec3(.87,.88,.895)*mix(1.3,1.,gloom)*(.46+.54*smoothstep(-.3,1.,n.y));
  // Hard, level surfaces were wet. Their reflections strengthen at low angles.
  float level=smoothstep(.93,.995,n.y);
  float hard=level*(1.-smoothstep(.07,.17,spread))*smoothstep(.16,.34,v)*gloom;
  float grazing=1.-max(0.,-ray.y);
  float mirror=0.,shine=0.;
  c*=1.-.12*smoothstep(.5,.95,grazing);
  vec3 bounce=vec3(ray.x,abs(ray.y),ray.z);
  if(hard>.01){
   float g5=grazing*grazing;g5*=g5*grazing;
   // Wet asphalt is dark. The survey shows dry pavement in several tones, so
   // bring them closer together and lower them, most of all at a low angle.
   float low=smoothstep(.45,.93,grazing);
   c*=mix(1.,pow(.30/max(.30,v),.55)*(1.-.48*low),hard);
   // Water lay in the wheel tracks, which run along Military Trail.
   vec2 lane=vec2(at.x+.036*at.z,at.z);
   float tracks=.55*wetNoise(lane*vec2(1100.,16.))+.45*wetNoise(lane*vec2(380.,60.)+9.);
   mirror=hard*(.05+.62*g5)*mix(.8,.62+.68*smoothstep(.36,.66,tracks),low);
   shine=hard*(.04+.85*g5)*mix(.5,.40+.85*smoothstep(.36,.66,tracks),low);
   // Trees and buildings beside the road hide the low sky from it.
   float side=abs(bounce.x+.036*bounce.z)/max(.01,length(bounce.xz));
   float open_=1.-.26*smoothstep(.10,.34,side)*(1.-smoothstep(.12,.30,bounce.y));
   vec3 above=skyTone(normalize(bounce+vec3(0.,.05,0.)))*open_;
   c=mix(c,above*mix(vec3(1.),above,low)*.92,mirror);
  }
  if(firePower.r>.001){
   vec3 to=fireBall.xyz-at;
   float d2=dot(to,to);
   vec3 toward=to/sqrt(d2);
   float reach=2.785e-3/(d2+fireBall.w*fireBall.w);
   vec3 warm=firePower*reach*(.3+.7*max(0.,.25+.75*dot(n,toward)));
   // The strength of the fire is already as the camera recorded it.
   vec3 lit=max(vec3(0.),sqrt(c*c*(camGain*camGain+warm))-.15*(1.-camGain.g));
   // The wet road mirrors the fire itself, in a long streak.
   vec2 flatRay=normalize(bounce.xz),flatFire=normalize(to.xz);
   float aside=abs(flatRay.x*flatFire.y-flatRay.y*flatFire.x);
   float broad=fireBall.w/sqrt(d2)+.02;
   float streak=dot(flatRay,flatFire)>0.?exp(-1.7*pow(aside/broad,2.))*(1.-smoothstep(1.,3.5,bounce.y/(abs(toward.y)+broad))):0.;
   return max(lit,mix(lit,fireTone,min(.96,shine*streak*2.3)));
  }
  return recorded(c);
 }
 vec3 lightRay(){return viewTurn*vec3((gl_FragCoord.xy*viewScale-1.+lensIn.zw)*lensIn.xy,-1.);}
 vec3 underCloud(vec3 color){
  if(overcast<=0.)return color;
  vec3 reach=lightRay()*(lightUnit/gl_FragCoord.w);
  vec3 n=cross(dFdx(reach),dFdy(reach));
  float size=length(n);
  n=size>0.?n/size:vec3(0.,1.,0.);
  if(dot(n,reach)>0.)n=-n;
  return mix(color,inWeather(color,cameraPosition*lightUnit+reach,normalize(reach),n),overcast);
 }
 vec3 underCloud(vec3 color,vec3 n){
  if(overcast<=0.)return color;
  vec3 reach=lightRay()*(lightUnit/gl_FragCoord.w);
  return mix(color,inWeather(color,cameraPosition*lightUnit+reach,normalize(reach),n),overcast);
 }
 // Views from above mix in the dark tone of the maps. Close to the horizon the
 // haze must match the sky in full at any camera angle, or a line shows there.
 float hazeLevel(float horizon){
  if(overcast<=0.||horizon<=0.)return horizon;
  return mix(horizon,1.,overcast*smoothstep(-.10,-.01,normalize(lightRay()).y));
 }
 // Distant ground fades into the sky at the horizon behind it.
 vec3 farTone(vec3 clear){
  if(overcast<=0.)return clear;
  vec3 ray=normalize(lightRay());
  // Use the same black level as the sky, or a line shows along the horizon.
  vec3 sky=whiteCloud(skyTone(normalize(vec3(ray.x,.035*length(ray.xz),ray.z))))*camGain-.03*(1.-camGain.g);
  return mix(clear,max(vec3(0.),sky),overcast);
 }`
