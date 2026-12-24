import * as T from 'three'
import {rad,ORIGIN,END} from './data.js'
import {sceneLight,skyTone} from './sceneLight.js'

// NOAA Global Monitoring Laboratory solar approximation, 1 Nov 2026 (day 305).
// Local frame is east, up, south. We use this only for lighting direction.
export function sunVector(t=END,lat=ORIGIN[0],lon=ORIGIN[1]){
 const {sin,cos}=Math
 const g=2*Math.PI/365*(304+(t/3600-12)/24)
 const eq=229.18*(.000075+.001868*cos(g)-.032077*sin(g)-.014615*cos(2*g)-.040849*sin(2*g))
 const dec=.006918-.399912*cos(g)+.070257*sin(g)-.006758*cos(2*g)+.000907*sin(2*g)-.002697*cos(3*g)+.00148*sin(3*g)
 const ha=((t/60+eq)/4+lon-180)*rad,phi=lat*rad
 return new T.Vector3(-cos(dec)*sin(ha),sin(phi)*sin(dec)+cos(phi)*cos(dec)*cos(ha),
   sin(phi)*cos(dec)*cos(ha)-cos(phi)*sin(dec))
}

// Overcast sky. Its broad brightness follows the dashcam where that camera
// looked. The texture is illustrative, and no cloud cells or visibility
// distances are inferred from it. Radar and satellite products stay separate.
export function horizonSky(){
 const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:{sun:{value:sunVector()},clearDay:{value:0},gloom:sceneLight.gloom,skyMap:sceneLight.skyMap,camGain:sceneLight.camGain},
  vertexShader:`
   varying vec3 direction;
   void main(){
    vec3 ray=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
    direction=ray*mat3(viewMatrix);
    gl_Position=vec4(position.xy,1.,1.);
   }`,
  fragmentShader:`
   uniform vec3 sun;
   uniform float clearDay;
   varying vec3 direction;
   ${skyTone}
   float hash(vec2 p){
    vec3 p3=fract(vec3(p.xyx)*.1031);
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
   }
   float noise(vec2 p){
    vec2 k=floor(p),s=fract(p);
    s=s*s*(3.-2.*s);
    return mix(mix(hash(k),hash(k+vec2(1,0)),s.x),mix(hash(k+vec2(0,1)),hash(k+vec2(1,1)),s.x),s.y);
   }
   void main(){
    vec3 dir=normalize(direction);
    float elevation=max(0.,dir.y);
    vec2 xy=dir.xz/(.08+elevation);
    // A broken overcast with high-frequency structure in narrow lenses.
    // Keep the detail fixed to world direction for pans and playback.
    vec2 p=xy*2.37;
    p+=.43*vec2(noise(p*.92+4.63),noise(p*.74-1.74));
    float cloud=0.,strength=.427;
    for(int i=0;i<8;i++){
     cloud+=strength*noise(p);
     p=mat2(1.47,-1.35,1.35,1.47)*p+vec2(2.85,1.17);
     strength*=.575;
    }
    vec3 color=skyTone(dir);
    float texture=smoothstep(.10,.74,cloud)-.5;
    // The deck closes up with distance. Below the horizon there is only haze.
    color*=1.+texture*mix(.05*smoothstep(.0,.07,elevation),.24,smoothstep(.02,.30,elevation));
    // The Sun shows through only above most of the cloud.
    color+=(1.-gloom)*vec3(.22,.20,.165)*pow(max(dot(dir,sun),0.),4.);
    color=max(vec3(0.),whiteCloud(color)*camGain-.03*(1.-camGain.g));
    // The survey pages keep the daylight of their aerial photographs, so their
    // sky is plain haze that matches the far edge of the ground.
    if(clearDay>0.){
     vec3 far=mix(vec3(.065,.135,.205),vec3(.70,.765,.79),clearDay);
     color=mix(far,far*vec3(.62,.79,.97),smoothstep(.0,.42,dir.y));
    }
    gl_FragColor=vec4(color,1.);
   }`,
  depthWrite:false,depthTest:false
 }))
 sky.frustumCulled=false;sky.renderOrder=-50
 return sky
}
