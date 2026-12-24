import * as T from 'three'
import {plan} from './streetSurface.js'

// Roof colours without the trees and shadows that the photograph shows on them.
// See scripts/roof_tones.py. They apply under the cloud of the replay. The survey
// pages keep the photograph.
export function readTones(bytes,count){
  const tones=new Uint8Array(bytes)
  if(tones.length!==8*count)throw new Error('Incomplete roof colours')
  return tones
}

// `raw` is the photograph, `m` metres east and south and `slope` the roof normal.
// `ridge` holds the direction of the longest wall and whether the roof is pitched.
export const roofShader=`
  varying vec3 toneA;
  varying vec3 toneB;
  varying vec2 ridge;
  float roofSeen(float size,float px){return 1.-smoothstep(.22*size,.7*size,px);}
  vec3 roofing(vec3 raw,vec2 m,vec3 slope,float px){
    if(toneA.r<0.)return raw;
    float a=distance(raw,toneA),b=distance(raw,toneB);
    vec3 own=mix(toneA,toneB,smoothstep(-.13,.13,a-b));
    // Keep the photograph where it shows the roof itself.
    vec3 c=mix(own,raw,.75*(1.-smoothstep(.05,.13,distance(raw,own))));
    float flat_=1.-ridge.y;
    vec2 along=vec2(cos(ridge.x),sin(ridge.x));
    vec2 q=vec2(dot(m,along),dot(m,vec2(-along.y,along.x)));
    float grain=(wetNoise(m*31.)-.5)*roofSeen(.034,px),soft=(wetNoise(m*4.3)-.5)*roofSeen(.24,px),broad=wetNoise(q*vec2(.22,.6)+3.)-.5;
    // Flat roofs: sheets a metre wide with lapped seams, and faint tide marks.
    float sheet=abs(fract(q.y/1.02+.5)-.5)*1.02,end=abs(fract(q.x/9.1+wetHash(vec2(floor(q.y/1.02),7.)))-.5)*9.1;
    float seam=max(1.-smoothstep(.012,.03+px,sheet),1.-smoothstep(.012,.03+px,end))*roofSeen(.22,px);
    float pond=smoothstep(.60,.78,wetNoise(m*.33+19.))*roofSeen(3.,px);
    float level=1.+.09*broad+.10*soft+.13*grain-.13*seam-.07*pond;
    // Pitched roofs: courses of shingles across the fall, each with its own shade.
    // They run along or across the building, whichever way the plane falls.
    vec2 down=abs(dot(slope.xz,along))>.7*length(slope.xz)?along:vec2(-along.y,along.x);
    float run=dot(m,down),across=dot(m,vec2(-down.y,down.x)),row=floor(run/.145);
    float tab=wetHash(vec2(row,floor(across/.31+.5*mod(row,2.))))-.5;
    float lip=smoothstep(.80,.98,fract(run/.145));
    float course=1.+.10*broad+.08*soft+.12*grain+.15*tab*roofSeen(.3,px)-.20*lip*roofSeen(.145,px);
    return c*mix(course,level,flat_);
  }
`

// Air conditioners on the shop roofs, traced from the photograph. Their height is
// a typical one.
export function rooftopUnits(roof,uniforms,atmosphere,units=plan.units){
  const box=new T.BoxGeometry(1,1,1),mesh=new T.InstancedMesh(box,new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      varying vec3 at;
      varying vec3 n;
      void main(){
        at=position;n=normal;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      ${atmosphere}
      varying vec3 at;
      varying vec3 n;
      void main(){
        vec3 side=abs(n);
        vec3 c=vec3(.60,.61,.60)*(.62+.20*max(0.,dot(n,vec3(.39,.73,.56)))+.22*n.y);
        if(side.y>.5){
          // The fan under its round guard.
          float r=length(at.xz),w=fwidth(r);
          c*=1.-.62*(1.-smoothstep(.36-w,.36+w,r))*(.8+.2*cos(r*90.)*(1.-smoothstep(.01,.04,w)));
        }else{
          float w=fwidth(at.y);
          c*=1.-.34*step(-.36,at.y)*step(at.y,.34)*mix(.5,step(.5,fract(at.y*14.)),1.-smoothstep(.015,.05,w));
        }
        gl_FragColor=vec4(aerial(c*mix(.45,1.,natural),1.,n),1.);
      }`
  }),units.length)
  const place=new T.Matrix4()
  units.forEach(([x,z,size],i)=>{
    const y=roof(x*.001,z*.001)
    // Leave out any that miss their roof.
    const s=Number.isFinite(y)?.001:0
    place.makeScale(size*s,.95*s,size*s).setPosition(x*.001,s?y+.00047:0,z*.001)
    mesh.setMatrixAt(i,place)
  })
  mesh.computeBoundingSphere()
  return mesh
}
