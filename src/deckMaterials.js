import * as T from 'three'
import {finish} from './jetMesh.js'

// Surface relief in local coordinates. It stays fixed to the part under pan
// and zoom, and fades before it becomes finer than a pixel.
const relief={
 // `pebble` is the grain below, worked out once for each pixel.
 plain:'0.',
 // Stitched hide on the glareshield and the control wheels.
 leather:'(lattice(p*620.)*.6+lattice(p*1330.)*.4)*.00019',
 // Padded vinyl trim: a soft unevenness of the padding under a pebble grain.
 trim:'pebble*.00020+lattice(p*17.)*.0021+lattice(p*41.)*.0006',
 // The headliner is stretched taut, with a much finer grain.
 liner:'pebble*.00004+lattice(p*9.)*.0007',
 // Fine wrinkle finish on instrument panels and knobs.
 wrinkle:'lattice(p*2100.)*.00006',
 cloth:'(lattice(p*vec3(900.,900.,300.))+.5*lattice(p*420.))*.00016',
 carpet:'(lattice(p*390.)+.5*lattice(p*810.))*.0014'
}
const mottle={
 carpet:'.55+.75*lattice(p*520.)',
 // Darker creases between the pebbles, and faint handling marks.
 trim:'(.90+.13*pebble*near+.10*(1.-near)*.62)*(.93+.12*lattice(p*7.)*lattice(p*23.+4.))',
 liner:'(.96+.045*pebble*near+.045*(1.-near)*.62)*(.95+.09*lattice(p*6.))'
}
const pebbles={trim:'grain(p)',liner:'grain(p*2.4)'}
// Distance over which the finest relief fades, in metres on the surface.
const fades={carpet:'.0012,.004',trim:'.0009,.0034',liner:'.0009,.0034'}

export function material(light,color,{roughness=.62,metalness=0,surface='plain',env=.5,pile=0,...extra}={}){
 const m=finish(color,metalness,roughness,{envMapIntensity:env,...extra})
 const fade=fades[surface]??'.0006,.0021'
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,light)
  shader.vertexShader='varying vec3 seatLocal;varying vec3 seatNormal;'+(pile?'varying float shell;':'')+'\n'+shader.vertexShader
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    vec4 deckAt=vec4(position,1.);vec3 deckNormal=normal;
    #if defined(USE_INSTANCING) && ${pile?0:1}
     deckAt=instanceMatrix*deckAt;deckNormal=mat3(instanceMatrix)*deckNormal;
    #endif
    seatLocal=(modelMatrix*deckAt).xyz;seatNormal=mat3(modelMatrix)*deckNormal;
    ${pile?`
     // Each instance is one layer of the pile. The locks lean and curl.
     shell=(float(gl_InstanceID)+1.)/${pile.toFixed(1)};
     vec3 lean=vec3(sin(position.y*61.+position.z*83.),-.7+.6*sin(position.x*71.),sin(position.x*77.-position.y*57.));
     transformed+=normal*.0112*shell+(lean-normal*dot(lean,normal))*.0022*shell*shell;`:''}`)
  shader.fragmentShader=`
   varying vec3 seatLocal;varying vec3 seatNormal;${pile?'varying float shell;':''}
   uniform sampler3D windowLight;uniform vec3 lightMin,lightMax,daylight,floorLight;
   float hash3(vec3 c){c=fract(c*.1031);c+=dot(c,c.zyx+31.32);return fract((c.x+c.y)*c.z);}
   float lattice(vec3 q){
    q+=vec3(37.,11.,900.);
    vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
    return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
     mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);
   }
   // Rounded pebbles with narrow creases, about three millimetres across.
   float grain(vec3 p){
    vec3 q=p*330.+1.4*vec3(lattice(p*150.),lattice(p*150.+9.),lattice(p*150.+21.)),c=floor(q),f=fract(q);
    float a=8.,b=8.;
    for(int i=0;i<8;i++){
     vec3 g=vec3(i&1,(i>>1)&1,(i>>2)&1)+step(.5,f)-1.;
     vec3 r=g+.5+.42*(vec3(hash3(c+g),hash3(c+g+17.),hash3(c+g+41.))*2.-1.)-f;
     float d=dot(r,r);
     if(d<a){b=a;a=d;}else b=min(b,d);
    }
    return smoothstep(.0,.42,sqrt(b)-sqrt(a));
   }
   // Daylight is far brighter than the scene can show. This curve keeps
   // differences within the pale trim instead of clipping them to white.
   vec3 expose(vec3 x){
    float l=max(1e-4,dot(x,vec3(.2126,.7152,.0722))),y=1.28*l;
    return x*(y*(1.+y/30.)/(1.+y))/l;
   }
   vec4 arriving(vec3 p){return texture(windowLight,(p-lightMin)/(lightMax-lightMin));}
  `+shader.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    float pebble=0.;
    ${mottle[surface]?`{
     vec3 p=seatLocal;float near=1.-smoothstep(${fade},max(length(dFdx(p)),length(dFdy(p))));
     ${pebbles[surface]?`if(near>0.)pebble=${pebbles[surface]};`:''}
     diffuseColor.rgb*=${mottle[surface]};
    }`:''}
    ${pile?`{
     // Strands gather into curled tufts about a centimetre across, dark
     // between them and at the root.
     vec3 p=seatLocal;
     vec3 curl=vec3(lattice(p*95.),lattice(p*95.+7.),lattice(p*95.+19.))-.5;
     p+=.0075*curl*(.35+shell);
     float tuft=.56*lattice(p*135.)+.44*lattice(p*290.),strand=lattice(p*640.)*.6+lattice(p*1150.)*.4;
     float height=.47+.66*smoothstep(.20,.76,tuft);
     float cover=height*(.55+.7*strand)-shell;
     float soft=max(fwidth(cover),.02);
     diffuseColor.a=smoothstep(-soft,soft,cover);
     if(diffuseColor.a<.06)discard;
     diffuseColor.rgb*=mix(.37,1.10,smoothstep(.05,.95,shell))*(.86+.26*lattice(p*44.))*(.82+.36*strand);
    }`:''}`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    ${!relief[surface]||surface==='plain'?'':`{
     vec3 p=seatLocal;
     float fine=max(length(dFdx(p)),length(dFdy(p)));
     float keep=1.-smoothstep(${fade},fine),h=0.;
     if(keep>0.)h=(${relief[surface]})*keep;
     vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
     vec3 r1=cross(sy,normal),r2=cross(normal,sx);
     float det=dot(sx,r1);
     vec3 tilt=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);
     normal=normalize(abs(det)*normal-tilt);
    }`}`)
   .replace('#include <aomap_fragment>',`
    {
     vec3 n=inverseTransformDirection(normal,viewMatrix);
     vec3 side=normalize(seatNormal);if(!gl_FrontFacing)side=-side;
     // Sample just off the surface, where the grid cell is open.
     vec4 near=arriving(seatLocal+side*.045+n*.012);
     vec4 room=arriving(seatLocal+side*.24);
     float direct=max(0.,.5*near.r+.5*dot(near.gba,n));
     // Light returned by the pale lining, without a direction.
     float returned=.40*room.r;
     reflectedLight.indirectDiffuse=((direct+returned)*daylight+floorLight)*material.diffuseColor;
     // The reflection map holds a clear sky. Keep its shapes and let the light
     // outside set the colour, which is close to neutral under cloud.
     reflectedLight.indirectSpecular=mix(vec3(dot(reflectedLight.indirectSpecular,vec3(.2126,.7152,.0722))),reflectedLight.indirectSpecular,.12);
     reflectedLight.indirectSpecular*=daylight*(.06+1.5*smoothstep(.0,.34,near.r));
     // A soft highlight from the brightest direction of the windows.
     vec3 toEye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
     vec3 from=near.gba+n*.12*near.r;
     vec3 half3=normalize(normalize(from+1e-5)+toEye);
     float tight=max(2.,2./pow(max(.2,roughnessFactor),4.)-2.);
     float gloss=pow(max(0.,dot(n,half3)),tight)*(tight+8.)*.125;
     float edge=.04+.96*pow(1.-max(0.,dot(half3,toEye)),5.);
     reflectedLight.indirectSpecular+=daylight*near.r*gloss*mix(vec3(edge),diffuseColor.rgb,metalnessFactor)*${pile?'.0':'.62'};
    }
   `)
   .replace('#include <opaque_fragment>',`
    outgoingLight=expose(max(vec3(0.),outgoingLight-totalEmissiveRadiance))+totalEmissiveRadiance;
    #include <opaque_fragment>`)
 }
 m.customProgramCacheKey=()=>'deck-'+surface+pile
 return m
}

export const pileLayers=16
export function palette(light){
 const make=(color,options)=>material(light,color,options)
 return {
  // Colours follow the dealer photographs of serial 271 in neutral light.
  slate:make(0x62666f,{roughness:.58,surface:'wrinkle'}),
  slateDark:make(0x44474f,{roughness:.6,surface:'wrinkle'}),
  hide:make(0x141517,{roughness:.6,surface:'leather',env:.26}),
  hideSoft:make(0x1b1d22,{roughness:.66,surface:'leather',env:.4}),
  stitch:make(0x6c6c6c,{roughness:.8}),
  black:make(0x17181a,{roughness:.72}),
  board:make(0x2b2e34,{roughness:.55,env:.5}),
  void:make(0x1f1f20,{roughness:.95,env:.1}),
  rubber:make(0x191a1c,{roughness:.8,env:.3}),
  knob:make(0x17181a,{roughness:.42,surface:'wrinkle',env:.75}),
  grip:make(0x1b1c1f,{roughness:.38,surface:'wrinkle',env:.8}),
  cream:make(0xb7b2a6,{roughness:.50,surface:'trim',env:.34}),
  liner:make(0xb2aea5,{roughness:.78,surface:'liner',env:.2}),
  post:make(0xb8b3a7,{roughness:.44,surface:'trim',env:.34}),
  seam:make(0x6f685a,{roughness:.8}),
  piping:make(0x8a745c,{roughness:.6}),
  // The hide under the sheepskin, then the pile itself in layers.
  wool:make(0x5d5854,{roughness:1,env:0}),
  fleece:make(0x9f9891,{roughness:1,env:0,pile:pileLayers,alphaToCoverage:true}),
  carpet:make(0x463c36,{roughness:1,surface:'carpet',env:0}),
  belt:make(0x1c1d20,{roughness:.8,surface:'cloth',env:.25}),
  chrome:make(0xc8c9cb,{roughness:.22,metalness:.9,env:1.25}),
  steel:make(0x9a9c9f,{roughness:.38,metalness:.75,env:1}),
  lever:make(0xa9adb1,{roughness:.46,metalness:.05,env:.6}),
  spoiler:make(0xc1bfb7,{roughness:.55,env:.5}),
  white:make(0xdedcd4,{roughness:.55}),
  red:make(0x9c1b16,{roughness:.42,env:.7}),
  amber:make(0xb5761a,{roughness:.45,env:.6}),
  green:make(0x1d5a37,{roughness:.45,env:.6}),
  // Cover glass adds only its reflections.
  pane:make(0x000000,{roughness:.2,env:.55,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 }
}
