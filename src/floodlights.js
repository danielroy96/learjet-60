import * as T from 'three'
import rows from './floodlights.json' with {type:'json'}

// Masts around the school's sports fields: east, south and height in metres,
// then the point on the field that the lamps face. Positions and heights come
// from the laser survey. The county photograph shows the lamp heads and the
// long shadows that tell them from palms. Poles and lamps are generic.
export function floodlights(ground,uniforms,atmosphere){
 const poles=[],lamps=[],at=new T.Object3D()
 const add=(list,x,y,z,sx,sy,sz,turn=0,tilt=0)=>{
  at.position.set(x,y,z).multiplyScalar(.001);at.scale.set(sx,sy,sz).multiplyScalar(.001)
  at.rotation.set(tilt,turn,0,'YXZ');at.updateMatrix();list.push(...at.matrix.elements)
 }
 for(const [x,z,height,east,south] of rows){
  const base=ground(x*.001,z*.001)*1000,turn=Math.atan2(east-x,south-z)
  const c=Math.cos(turn),s=Math.sin(turn)
  add(poles,x,base+height/2-.1,z,1,height+.2,1)
  // Tall masts carry rows of lamps on crossarms, short ones a single pair.
  const tall=height>17.5,rowsOf=tall?[.25,1.35]:[.2],across=tall?[-1.8,-.9,0,.9,1.8]:[-.75,.75]
  for(const down of rowsOf){
   const y=base+height-down
   add(lamps,x,y-.12,z,across.at(-1)*2+.3,.1,.1,turn)
   for(const u of across)add(lamps,x+c*u+s*.22,y+.12,z-s*u+c*.22,.56,.46,.34,turn,.5)
  }
 }
 const material=new T.ShaderMaterial({uniforms,
  vertexShader:`varying float light;void main(){
    vec3 n=normalize(mat3(instanceMatrix)*normal);light=.72+.3*max(dot(n,vec3(-.17,.79,.59)),0.);
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`${atmosphere} varying float light;void main(){
    vec3 c=vec3(.66,.67,.665)*light;gl_FragColor=vec4(aerial(mix(c*vec3(.28,.40,.5),c,natural),1.),1.);}`})
 const group=new T.Group()
 for(const [geometry,list] of [[new T.CylinderGeometry(.11,.24,1,8,1,true),poles],[new T.BoxGeometry(1,1,1),lamps]]){
  const mesh=new T.InstancedMesh(geometry,material,list.length/16)
  mesh.instanceMatrix.array.set(list);mesh.frustumCulled=false
  group.add(mesh)
 }
 return group
}
