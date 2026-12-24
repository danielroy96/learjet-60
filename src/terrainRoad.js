import * as T from 'three'
import {vehicles} from './terrainVehicles.js'
import {bedCurbs,coverShader,plan,wheelStops} from './streetSurface.js'

// South Military Trail. In the county orthophoto a fixed lane center moves
// about 3.6 m west per 100 m south. Use s = east + .036 * south, in metres.
// Paired white dash centers read along the four bright pavement ridges.
const westDashes=[-146.6,-134.3,-122.2,-109.7,-97.8,-85.1,-72.8,-60.6,-48.3,-36.3,
  -23.8,-11.3,1,13.3,25.4,37.6,49.5,62.6,75.3,87.4,99.7,111.8,124.1,136.2,148.7,161.3]
const eastDashes=[-145.6,-133.9,-120.4,-108.6,-96.7,-84.4,-72.2,-59.8,-47.7,-35.1,
  -22.9,-11.2,.9,13,25.3,38.3,50.1,62.1,74.2,86.3,98.7,110.1,123.1,135.1,147.3,159.5]

// Traced median edges [south, west s, east s]. Two breaks in the raised
// median near the north end, and widening where the left-turn pockets end.
const islands=[
  [[-170,11.65,12.56],[-110,11.65,12.56],[-108.9,11.79,12.43],[-108.4,12.1,12.1]],
  [[-99.8,8.99,8.99],[-99.1,8.86,9.61],[-96.1,8.85,11.62],[-94.7,8.86,12.49],
    [-80.3,8.86,12.52],[-78,10.61,12.49],[-74.9,12.08,12.36],[-74.5,12.26,12.26]],
  [[-65,9.38,9.38],[-64.51,8.91,9.76],[-63.5,8.85,9.9],[-3,8.85,9.9],
    [1,8.85,10.02],[4,8.85,10.29],[9,8.85,11.03],[15,8.85,12.02],
    [19.5,8.85,12.48],[23,8.85,12.56],[80.6,8.85,12.56],[84,9.06,12.56],
    [87,9.63,12.56],[91.8,10.69,12.56],[96.6,11.49,12.56],[100.3,11.75,12.56],
    [156.5,11.75,12.56],[158.2,12.06,12.42],[159.1,12.21,12.21]],
]
const westAccess=[[-142,-135],[-78,-69],[-31,-21],[14.9,24.7]]
const eastAccess=[[-109,-93],[-19,-12.6],[18.5,29.1],[77.2,91.6],[161,174]]
function median(z){
  for(const rows of islands){
    if(z<rows[0][0]||z>rows.at(-1)[0])continue
    for(let i=1;i<rows.length;i++){
      const [a,l,r]=rows[i-1], [b,u,v]=rows[i]
      if(z<=b){
        const t=(z-a)/(b-a)
        return [l+(u-l)*t,r+(v-r)*t]
      }
    }
  }
  return [10.5,10.5]
}

// A small look-up table avoids re-evaluating the survey polylines and
// individual dash positions on every pixel. Linear sampling every 20 cm.
export function roadProfile(){
  const height=1800, pixels=new Uint8Array(8*height)
  const gap=(z,ranges)=>ranges.some(([a,b])=>z>=a&&z<=b)
  function dash(z,series){
    let d=3.9
    for(const k of series)d=Math.min(d,Math.abs(k-z))
    return Math.round(d*64)
  }
  for(let i=0;i<height;i++){
    const z=(i+.5)*.2-170
    const [l,r]=median(z)
    pixels.set([Math.round((l-8)*48),Math.round((r-8)*48),dash(z,westDashes),dash(z,eastDashes),
      gap(z,westAccess)?0:255, gap(z,eastAccess)?0:255,
      (z< -110||z>95)?255:0, z> -93&&z< -4?255:0],i*8)
  }
  const texture=new T.DataTexture(pixels,2,height)
  texture.magFilter=texture.minFilter=T.LinearFilter
  texture.needsUpdate=true
  return texture
}

// The survey was flown on a sunny day with traffic. Thick cloud casts no hard
// shadows, and those cars were not there. In natural light, soften the shadows and
// return the lanes to the tone of the pavement, which is the same along the whole
// of the surveyed road. Use after the light shader. `metres` is the image width.
export const surveyShader=`
  vec3 clearSurvey(vec3 raw,sampler2D map,vec2 uv,vec2 xz,float metres){
    if(overcast<=0.)return raw;
    const vec3 grey=vec3(.299,.587,.114),lane=vec3(.737,.733,.712);
    float level=log2(float(textureSize(map,0).x)/metres);
    float v=dot(raw,grey),around=dot(textureLod(map,uv,max(0.,level+1.6)).rgb,grey);
    vec3 c=raw*(v<around?mix(v,around,.45)/max(.02,v):1.);
    // Clear sky lit those shadows blue. Under cloud they take the neutral
    // colour of the ground around them.
    float blue=c.b-max(c.r,c.g);
    float tinge=smoothstep(-.01,.03,blue)*(1.-smoothstep(.40,.56,v));
    c=mix(c,dot(c,grey)*vec3(1.01,1.,.965),.9*tinge);
    float s=1000.*(xz.x+.036*xz.y);
    float inside=smoothstep(-2.6,-2.2,s)*(1.-smoothstep(24.1,24.5,s))*(1.-smoothstep(8.4,8.7,s)*(1.-smoothstep(12.7,13.,s)));
    if(inside>0.){
      float wide=dot(textureLod(map,uv,max(0.,level+.7)).rgb,grey);
      float odd=max(smoothstep(.045,.09,abs(wide-.733)),smoothstep(.06,.13,.733-v));
      c=mix(c,lane,odd*inside);
    }
    return mix(raw,c,overcast);
  }`

// The survey image supplies the road texture, shadows, patches and median
// planting. Reinstate small features lost to foreshortening and mipmapping.
// Include it after the light shader, which declares `overcast`.
export const roadShader=`
  #ifndef COVERED
  #define COVERED 0
  #endif
  #if STREET||COVERED
  float ridge(float d,float width,float px) {
    return (1.-smoothstep(max(0.,width-.53*px),width+.53*px,abs(d)))*
      min(1.,2.25*width/px);
  }
  float between(float p,float lo,float hi,float px){
    return smoothstep(lo-px,lo+px,p)*(1.-smoothstep(hi-px,hi+px,p));
  }
  float pavementHash(vec2 p){
    vec3 q=fract(vec3(floor(p).xyx)*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float pavementNoise(vec2 p){
    vec2 f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(pavementHash(p),pavementHash(p+vec2(1.,0.)),f.x),
      mix(pavementHash(p+vec2(0.,1.)),pavementHash(p+1.),f.x),f.y);
  }
  // Grain about zero. Where it is too small to see, do not compute it.
  float grain(vec2 p,float seen){return seen>0.?(pavementNoise(p)-.5)*seen:0.;}
  #endif
  // How much of the paint the film of water hides at a place in kilometres.
  float paintLost(vec2 xz){
    vec3 eye=cameraPosition*lightUnit;
    float high=eye.y/length(vec3(eye.xz-xz,eye.y));
    return mix(.58,.22,smoothstep(.10,.45,high));
  }
  #if STREET
  uniform sampler2D streetProfile;
  float segmentDistance(vec2 p,vec2 a,vec2 b){
    vec2 v=b-a;
    return length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.,1.));
  }
  float turnArrow(vec2 p,float px){
    float d=segmentDistance(p,vec2(.26,1.21),vec2(.26,-.48));
    d=min(d,segmentDistance(p,vec2(.26,-.48),vec2(-.91,-.48)));
    d=min(d,segmentDistance(vec2(p.x,abs(p.y+.48)),vec2(-.91,0.),vec2(-.36,.53)));
    return ridge(d,.108,px);
  }
  // Mown grass is finer than the aerial photo. Vary its brightness where
  // the photo is green, dropping each scale as it falls below a pixel.
  vec3 turf(vec3 c,vec2 m,float px){
    float green=smoothstep(.004,.045,c.g-.5*(c.r+c.b));
    if(green<=0.)return c;
    vec2 q=mat2(.8,.6,-.6,.8)*m;
    float patches=grain(q*1.1,1.-smoothstep(.3,.9,px));
    float tufts=grain(q*6.7,1.-smoothstep(.05,.16,px));
    float blades=grain(m*vec2(41.,29.),1.-smoothstep(.01,.034,px));
    c*=1.+green*(.17*patches+.27*tufts+.34*blades);
    return c+green*patches*vec3(.030,.014,-.012);
  }
  // The last value is one where the ground already has its finer grain.
  vec3 pavement(vec3 image,vec2 xz,float finished){
    float z=xz.y*1000.;
    float s=xz.x*1000.+.036*z;
    float dx=max(fwidth(s),.012),dz=max(fwidth(z),.012);
    float px=1000.*sqrt(length(dFdx(xz))*length(dFdy(xz)));
    if(finished<1.)image=mix(turf(image,xz*1000.,px),image,finished);
    if(s< -5.38||s>27.12)return image;
    float v=(z+170.)/360.;
    vec4 data=texture2D(streetProfile,vec2(.25,v))*255.;
    vec4 edge=texture2D(streetProfile,vec2(.75,v));
    float left=8.+data.x/48.,right=8.+data.y/48.;
    float island=smoothstep(.07,.65,right-left);
    float mid=between(s,left,right,dx)*island;
    float intensity=dot(image,vec3(.299,.587,.114));
    float light=clamp(intensity*1.57,.21,1.);
    vec3 c=image;
    float asphalt=between(s,-2.66,24.53,dx)*(1.-mid);
    float grit=grain(xz*17200.,1.-smoothstep(.04,.21,max(dx,dz)));
    float shade=grain(mat2(.6,.8,-.8,.6)*xz*3490.,1.-smoothstep(.25,.77,max(dx,dz)));
    vec3 pavementTone=clamp(image*vec3(.845,.853,.868)-.048+grit*.052+shade*.023,0.,1.);
    c=mix(c,pavementTone,asphalt);
    // Concrete footpaths, narrow gutter joint and chamfer at either curb.
    float path=between(s,-5.08,-3.25,dx)*edge.x+between(s,25.11,26.91,dx)*edge.y;
    float seam=ridge(mod(z-.036*s+1.4,1.86)-.93,.019,dz);
    // Brushed concrete is paler than the old asphalt beside it.
    c=mix(c,vec3(.93,.915,.87)*(1.+.05*grit+.07*shade),.8*path*finished);
    c*=1.-path*(.045+.28*seam);
    float curbW=(s+2.79),curbE=24.67-s;
    float outer=ridge(curbW,.155,dx)*edge.x+ridge(curbE,.155,dx)*edge.y;
    float medianEdge=min(abs(s-left),abs(s-right));
    float lip=outer+island*ridge(medianEdge,.14,dx);
    c=mix(c,vec3(.858,.848,.804)*light,clamp(lip,0.,1.)*.78*(1.-.45*overcast));
    float joint=ridge(curbW-.2,.044,dx)*edge.x+ridge(curbE-.2,.044,dx)*edge.y;
    joint+=max(ridge(s-left+.18,.045,dx),ridge(s-right-.18,.045,dx))*island;
    c*=1.-.45*joint;
    // Shoulder paint and bright dashed boundaries between the traffic lanes.
    float westDash=1.-smoothstep(1.53-.52*dz,1.53+.52*dz,data.z/64.);
    float eastDash=1.-smoothstep(1.53-.52*dz,1.53+.52*dz,data.w/64.);
    float white=max(ridge(s+1.26,.075,dx),ridge(s-23.13,.075,dx));
    white=max(white,westDash*max(ridge(s-2.02,.074,dx),ridge(s-5.29,.074,dx)));
    white=max(white,eastDash*max(ridge(s-16.54,.074,dx),ridge(s-19.81,.074,dx)));
    white=max(white,max(ridge(s-8.53,.076,dx)*edge.z,ridge(s-13.32,.076,dx)*edge.w));
    if(s>10.4&&s<13.1&&z< -6.&&z> -58.){
      float a=z< -44.?-55.:z< -20.?-33.5:-9.05;
      white=max(white,turnArrow(vec2(s-11.49,z-a),max(dx,dz*.46)));
    }
    float yellow=max(ridge(s-left+.33,.07,dx),ridge(s-right-.33,.07,dx))*island;
    // A film of water hides most of the paint from a low angle.
    float fade=(1.-smoothstep(.7,2.6,dz))*(1.-overcast*paintLost(xz));
    c=mix(c,vec3(.973,.971,.938)*light,white*.93*fade);
    c=mix(c,vec3(.953,.80,.392)*light,yellow*.85*fade);
    return c;
  }
  #endif
`


// Vehicles in the survey photograph. Coordinates are metres east and south.
// Outlines, load beds and shadow lengths there tell the box trucks, vans, pickups
// and taller cars from the saloons. The traffic on the road belongs to the day of
// the photograph, so the views of the accident leave it out.
export const surveyTraffic=(elevation,uniforms,atmosphere)=>vehicles(elevation,uniforms,atmosphere,plan.traffic)
export const parkedCars=(elevation,uniforms,atmosphere)=>vehicles(elevation,uniforms,atmosphere,[...plan.parked,...plan.trailers])
export const distantCars=(elevation,uniforms,atmosphere)=>vehicles(elevation,uniforms,atmosphere,plan.distant)
export const outerCars=(elevation,uniforms,atmosphere)=>vehicles(elevation,uniforms,atmosphere,plan.outer)

// The coarser road mesh rounds off narrow curb edges. Trace the lip over
// its local grade using the rise seen in the original 0.5 m ground profiles.
export function surveyCurbs(elevation,uniforms,atmosphere){
  const vertices=[],indices=[],tones=[]
  function run(z0,z1,direction,edge){
    let previous
    const n=Math.ceil((z1-z0)/.72)
    for(let j=0;j<=n;j++){
      const z=z0+(z1-z0)*j/n
      const s=edge(z)
      if(s==null){
        previous=null
        continue
      }
      const x=s-.036*z
      const sample=offset=>elevation(.001*(x+offset*direction),.001*z)
      const bottom=sample(-.36)
      const rise=Math.min(.000149,Math.max(.000092,sample(.57)-bottom))
      const start=tones.length
      for(const [offset,fraction,brightness] of [
        [-.131,.01,.51],[-.084,.82,.643],[-.051,1,.884],[.123,1,.844],[.162,.84,.612]]){
        // Stay just above the ground where its survey climbs more steeply.
        vertices.push(.001*(x+offset*direction),Math.max(bottom+fraction*rise,fraction>.5?sample(offset)+.000012*fraction:-1),.001*z)
        tones.push(brightness)
      }
      if(previous!=null){
        for(let i=0;i<4;i++){
          const a=previous+i,b=start+i
          indices.push(a,b,b+1,a,b+1,a+1)
        }
      }
      previous=start
    }
  }
  run(-149,167,-1,z=>westAccess.some(([a,b])=>z>a&&z<b)?null:-2.79)
  run(-149,167,1,z=>eastAccess.some(([a,b])=>z>a&&z<b)?null:24.67)
  for(const rows of islands){
    const a=Math.max(-149,rows[0][0]),b=Math.min(167,rows.at(-1)[0])
    for(const side of [0,1])run(a,b,side?-1:1,z=>median(z)[side])
  }
  for(const {position,tone,index} of [bedCurbs(elevation),wheelStops(elevation)]){
    const start=tones.length
    for(const v of position)vertices.push(v)
    // The sign marks the curbs that the sunny photograph already shows.
    for(const v of tone)tones.push(-v)
    for(const i of index)indices.push(start+i)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('tone',new T.Float32BufferAttribute(tones,1))
  geometry.setIndex(indices)
  const material=new T.ShaderMaterial({
    defines:{COVERED:1,STREET:0,EDGE_REACH:'1.',COVER_SIZE:'vec2(280.,360.)'},
    uniforms:{...uniforms,cleared:uniforms.roadCleared,edges:uniforms.roadEdges,covered:uniforms.roadCovered},
    vertexShader:`
      attribute float tone;
      varying float shade;
      varying float traced;
      varying vec2 coords;
      varying vec2 spot;
      void main(){
        shade=abs(tone);
        traced=step(tone,0.);
        spot=position.xz;
        coords=(position.xz-vec2(-.13,.19))/vec2(.28,-.36);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        // The ground around the crater has a coarser mesh, which would cover a
        // curb this low. Test the depth of a point 35 cm nearer to the camera.
        vec3 nearer=position+normalize(cameraPosition-position)*min(.00035,.2*distance(cameraPosition,position));
        vec4 front=projectionMatrix*modelViewMatrix*vec4(nearer,1.);
        gl_Position.z=front.z/front.w*gl_Position.w;
      }`,
    fragmentShader:`
      uniform sampler2D roadAtlas;
      varying float shade;
      varying float traced;
      varying vec2 coords;
      varying vec2 spot;
      uniform vec3 opening;
      ${atmosphere}
      ${roadShader}
      ${coverShader}
      void main(){
        // The crater model includes its own broken length of kerb.
        if(distance(spot,opening.xy)<opening.z)discard;
        float light=clamp(texture2D(roadAtlas,coords).g*1.48,.22,1.);
        vec3 c=shade*light*mix(vec3(.34,.47,.56),vec3(1.,.981,.928),natural)*(1.-.28*overcast);
        if(covered>0.&&overcast>0.){
          // Even light on every length of curb, with joints, and turf behind it.
          vec2 m=spot*1000.;
          float depth,px=max(.004,sqrt(length(dFdx(m))*length(dFdy(m))));
          vec3 turf=lawnGrain(clearedTone(coords,depth),m,max(.3,depth),px);
          float stain=.90+.16*wetNoise(m*1.7);
          c=mix(c,mix(min(shade,.89)*vec3(.90,.885,.84)*stain,turf,smoothstep(1.1,1.7,shade)),overcast);
        }else if(traced>.5)discard;
        gl_FragColor=vec4(aerial(c,1.,vec3(0.,.9,0.)),1.);
      }`,
    side:T.DoubleSide,
  })
  return new T.Mesh(geometry,material)
}
