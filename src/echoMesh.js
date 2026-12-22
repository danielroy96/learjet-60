import * as T from 'three'
import {edgeTable,triTable} from 'three/addons/objects/MarchingCubes.js'
import {local} from './data.js'
import {NO_RETURN} from './mrms.js'
import {beamColor} from './radar.js'

// The NOAA levels have uneven vertical spacing. Use Marching Cubes' topology
// tables only. Each edge connects two actual cell centres, in kilometres.
const edges=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]]
export function contour(m,grid,dbz){
 const vertices=[],indices=[]
 const {width:w,height:h,levels}=m,n=w*h,limit=dbz*10
 if(!grid)return {vertices,indices}
 const offsets=[0,1,w+1,w,n,n+1,n+w+1,n+w]
 const x=Array.from({length:w},(_,i)=>local(m.north,m.west+(i+.5)*m.step)[0])
 const z=Array.from({length:h},(_,i)=>local(m.north-(i+.5)*m.step,m.west)[1])
 const y=levels.map(a=>a-.0051816) // scene zero at 17 ft MSL
 const cache=new Map(),ids=new Uint32Array(12)
 function vertex(a,b){
  if(b<a){const tmp=b;b=a;a=tmp}
  const u=grid[a],v=grid[b],d=b-a
  // Neighbouring cubes share an edge. Exact ties at a grid centre may
  // also share it across several edge directions, so key them by point.
  const key=u===limit?a*4:v===limit?b*4:4*a+(d===1?1:d===w?2:3)
  const hit=cache.get(key)
  if(hit!=null)return hit
  const k=Math.floor(a/n),j=Math.floor((a%n)/w),i=a%w
  const f=(limit-u)/(v-u)
  const id=vertices.length/3
  vertices.push(d===1?x[i]+f*(x[i+1]-x[i]):x[i],
                d===n?y[k]+f*(y[k+1]-y[k]):y[k],
                d===w?z[j]+f*(z[j+1]-z[j]):z[j])
  cache.set(key,id)
  return id
 }
 for(let k=0;k<levels.length-1;k++)for(let j=0;j<h-1;j++){
  const start=k*n+j*w
  cells:for(let base=start;base<start+w-1;base++){
   let mask=0
   for(let t=0;t<8;t++){
    const a=grid[base+offsets[t]]
    // Missing coverage and no retained echo are not quantitative returns.
    if(a<=NO_RETURN)continue cells
    if(a<limit)mask|=1<<t
   }
   const bits=edgeTable[mask]
   if(!bits)continue
   for(let e=0;e<12;e++)if(bits&(1<<e)){
    const pair=edges[e]
    ids[e]=vertex(base+offsets[pair[0]],base+offsets[pair[1]])
   }
   for(let i=mask*16;triTable[i]!==-1;i+=3){
    const a=ids[triTable[i]],b=ids[triTable[i+1]],c=ids[triTable[i+2]]
    if(a!==b&&a!==c&&b!==c)indices.push(a,b,c)
   }
  }
 }
 return {vertices,indices}
}

export function echoMesh(d,value){
 const {vertices,indices}=contour(d.mrms,d.mosaic?.grid,value)
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geometry.setIndex(indices)
 geometry.computeVertexNormals()
 // Shade curvature and height while leaving the flight line legible through
 // the surface. Contour lighting is illustrative, unrelated to cloud opacity.
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  uniforms:{colour:{value:new T.Color(beamColor(value))}},
  vertexShader:`
   varying vec3 N;
   varying vec3 eye;
   varying float height;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    N=normalMatrix*normal;
    eye=-p.xyz;
    height=position.y+.0051816;
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`
   uniform vec3 colour;
   varying vec3 N;
   varying vec3 eye;
   varying float height;
   void main(){
    vec3 n=normalize(N+vec3(.00001));
    float facing=abs(dot(n,normalize(eye)));
    float rim=pow(max(0.,1.-facing),2.);
    float shade=.46+.54*abs(dot(n,normalize(vec3(-.35,.79,.57))));
    float line=abs(fract(height/2.+.5)-.5)*2.;
    float stroke=1.-smoothstep(.006,.006+max(.01,fwidth(height)),line);
    vec3 c=mix(colour*shade,vec3(1.),.26*rim+.1*stroke);
    float a=(.22+.42*rim+.13*stroke)*smoothstep(.3,2.,length(eye));
    gl_FragColor=vec4(c,a);
    #include <colorspace_fragment>
   }`
 })
 return new T.Mesh(geometry,material)
}
