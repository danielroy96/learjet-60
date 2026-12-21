import * as T from 'three'
import {rad} from './data.js'

// Model space in metres, nose toward -Z, starboard +X. Illustrative stations.
export function setFlightPose(jet,position,track,pathAngle){
 jet.position.copy(position)
 jet.scale.setScalar(1/1000) // Model in metres, map in kilometres.
 jet.userData.highlight()
 jet.userData.pose(track,pathAngle)
}
export function learjet(canvas=()=>document.createElement('canvas')){
 const jet=new T.Group(), tags={}
 const mat=(c,m=.12,r=.34)=>new T.MeshStandardMaterial({color:c,metalness:m,roughness:r,side:T.DoubleSide})
 const white=mat(0xf2f5fa),pearl=mat(0xdde5ed),ink=mat(0x0b172b),glass=mat(0x142940,.43,.19),metal=mat(0x9eafc3,.64,.23),dark=mat(0x172233),gold=mat(0xe8b150)
 const add=(geo,m,parent=jet,tag)=>{
  const o=new T.Mesh(geo,m);parent.add(o)
  if(tag)(tags[tag]??=[]).push(o)
  return o
 }
 const geom=(points,indices)=>{
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
  g.setIndex(indices);g.computeVertexNormals();return g
 }
 const rowsMesh=(rows,m,parent=jet,tag)=>{
  let idx=[],n=rows[0].length
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<n-1;j++){
   const k=i*n+j;idx.push(k,k+n,k+1,k+1,k+n,k+n+1)
  }
  return add(geom(rows.flat(),idx),m,parent,tag)
 }
 const strip=(stations,m,parent=jet,tag)=>rowsMesh(stations.map(([z,x,y,offset=0])=>Array.from({length:49},(_,i)=>[x*Math.cos(i*Math.PI/24),offset+y*Math.sin(i*Math.PI/24),z])),m,parent,tag)
 const body=[[-8.95,.018,.018,-.32],[-8.89,.135,.1,-.32],[-8.67,.268,.188,-.295],[-8.25,.47,.298,-.259],[-7.64,.67,.442,-.2],[-7.15,.796,.559,-.135],[-6.72,.878,.735,-.02],[-6.25,.96,.904,.074],[-5.88,.994,.965,.096],[-5.4,1.014,.996,.106],[-4.86,1.02,1,.11],[.6,1.02,1,.11],[1.9,1,.968,.133],[3.05,.926,.895,.17],[4.3,.781,.755,.216],[5.25,.65,.63,.262],[6.54,.462,.436,.318],[7.63,.262,.248,.398],[8.33,.1,.097,.443],[8.51,.004,.004,.454]]
 strip(body,white)
 const at=z=>{
  let i=body.findIndex(p=>p[0]>=z);i=Math.max(1,i<0?body.length-1:i)
  const a=body[i-1],b=body[i];return a.map((v,j)=>v+(b[j]-v)*(z-a[0])/(b[0]-a[0]))
 }
 const skin=(z,angle,offset=.006)=>{
  let [,rx,ry,h]=at(z)
  return [(rx+offset)*Math.cos(angle),h+(ry+offset)*Math.sin(angle),z]
 }
 // Paint bands follow the compound curvature of the fuselage.
 for(const side of [-1,1]){
  const patch=(z0,z1,a,b,m,off=.009,count=80,segments=2)=>{
   rowsMesh(Array.from({length:count+1},(_,i)=>{
    let z=z0+(z1-z0)*i/count
    return Array.from({length:segments+1},(_,j)=>{
     let p=skin(z,a(z)+(b(z)-a(z))*j/segments,off);p[0]*=side;return p
    })
   }),m)
  }
  let edge=z=>-.29+.042*Math.sin(z*.88)-.07*Math.max(0,-z-5)
  patch(-8.68,6.95,z=>z<-5?-Math.PI/2:Math.max(-Math.PI/2,edge(z)-.13-.058*(z+1)**2),edge,ink,.009,130,16)
  patch(-4.5,6.8,z=>edge(z)-.235,z=>edge(z)-.184,white,.017)
  patch(-6.86,6.8,z=>edge(z)+.038,z=>edge(z)+.061,gold)
  // Windshield polygons wrapped over the nose.
  for(let [a,b,c,d] of [[-7.26,-6.46,-6.5,-6.18],[-6.405,-6.02,-6.132,-5.848]]){
   rowsMesh(Array.from({length:13},(_,i)=>{
    const t=i/12
    return Array.from({length:12},(_,j)=>{
     const u=j/11,z=(a*(1-t)+b*t)*(1-u)+(c*(1-t)+d*t)*u
     let angle=(a<-7?(1.54*(1-t)+.193*t):.18)+u*(a<-7?t*.48:.45)
     let p=skin(z,angle,.019);p[0]*=side;return p
    })
   }),glass)
  }
  // Pressurized cabin window frames.
  function outline(z0,h,w,amp,m,depth){
   let rows=[0,1].map(d=>Array.from({length:37},(_,i)=>{
    let a=i*Math.PI/18,shape=x=>Math.sign(x)*Math.pow(Math.abs(x),.7)
    const z=z0+d*shape(Math.cos(a))*w
    let p=skin(z,h+d*shape(Math.sin(a))*amp,depth);p[0]*=side;return p
   }))
   rowsMesh(rows,m)
  }
  for(let i=0;i<6;i++){
   let z=-4.55+i*.767
   outline(z,.195,.189,.227,metal,.013)
   outline(z,.195,.158,.197,glass,.023)
  }
  if(side<0){
   for(let end of [-5.014,-4.092])patch(end,end+.018,()=>-.683,()=>.725,metal,.024,2,10)
   for(let h of [-.68,.715])patch(-5.012,-4.08,()=>h,()=>h+.016,metal,.024,7)
  }
 }
 // An airfoil loft, with independent control surfaces for the recovery view.
 function foil(stations,m,tag){
  rowsMesh(stations.map(([x,y,z,chord,thickness])=>Array.from({length:33},(_,j)=>{
   let a=j*Math.PI/16, f=(1-Math.cos(a))/2
   return [x,y+Math.sin(a)*thickness*(1.25-f*.65),z+chord*f]
  })),m,jet,tag)
 }
 const tex=canvas();tex.width=512;tex.height=120
 const ctx=tex.getContext('2d');ctx.fillStyle='#ffc264';ctx.font='italic bold 108px Arial';ctx.fillText('N722BD',12,100,487)
 const decal=new T.CanvasTexture(tex);decal.colorSpace=T.SRGBColorSpace
 for(let k of [-1,1]){
  foil([[.58*k,-.45,-.84,3.55,.213],[1.44*k,-.45,-.34,3.08,.157],[3.53*k,-.35,.79,1.94,.11],[6.41*k,-.145,2.275,.745,.058],[6.57*k,-.06,2.41,.562,.049],[6.669*k,.78,2.927,.224,.022]],pearl)
  foil([[3.53*k,-.35,2.72,.45,.044],[6.415*k,-.146,3,.19,.029]],white,'aileron')
  foil([[.98*k,-.45,2.68,.59,.07],[3.53*k,-.35,2.72,.45,.05]],pearl)
  foil([[6.669*k,.775,2.927,.223,.022],[6.67*k,.807,2.966,.18,.009]],ink)
  let lamp=add(new T.SphereGeometry(.04,10,8),new T.MeshBasicMaterial({color:k===1?0x55ffa5:0xff554b}));lamp.position.set(k*6.563,-.034,2.418)
  foil([[.48*k,.23,4.76,1.88,.087],[.79*k,-.785,5.79,.798,.04]],ink,k===1?'fin':'leftFin')
  foil([[0,2.888,6.033,1.746,.091],[2.68*k,2.969,7.698,.92,.045]],pearl)
  foil([[.119*k,2.888,7.778,.612,.044],[2.679*k,2.968,8.59,.36,.016]],white,k<0?'elevator':'rightElevator')
  foil([[.5*k,.32,1.79,2.35,.137],[1.79*k,.456,2.412,1.47,.122]],metal)
  let eng=new T.Group();jet.add(eng);eng.position.set(k*1.61,.573,2.32)
  strip([[-1.49,.56,.564],[-1.33,.618,.625],[-.91,.649,.662],[.173,.637,.642],[.755,.567,.583],[1.27,.485,.49],[1.59,.391,.401]],white,eng)
  strip([[-1.31,.468,.467],[-1.5,.47,.472],[-1.548,.505,.508],[-1.53,.554,.554],[-1.45,.58,.58]],metal,eng)
  strip([[-1.18,.001,.001],[-1.31,.476,.476],[-1.477,.478,.478]],dark,eng)
  strip([[1.5,.405,.403],[1.728,.383,.38],[1.74,.318,.32]],metal,eng)
  strip([[1.714,.001,.001],[1.74,.32,.32]],ink,eng)
  strip([[-1.51,.005,.005],[-1.42,.087,.087],[-1.22,.121,.121]],metal,eng)
  for(let j=0;j<22;j++){
   const a=j*Math.PI/11
   let blade=add(new T.BoxGeometry(.022,.338,.042),metal,eng);blade.position.set(.282*Math.sin(a),.282*Math.cos(a),-1.328);blade.rotation.set(0,.4,-a,'ZXY')
  }
  const number=add(new T.PlaneGeometry(1.74,.412),new T.MeshBasicMaterial({map:decal,transparent:true,depthWrite:false}))
  number.rotation.y=k*Math.PI/2;number.position.set(k*.158,1.271,6.468)
 }
 // Swept fin and dorsal extension.
 rowsMesh([[.24,3.38,7.92,.204],[.84,4.656,7.98,.17],[1.06,5.36,8.025,.162],[2.83,6.604,8.376,.094],[3.083,6.88,8.336,.022]].map(([y,s,e,w])=>Array.from({length:33},(_,j)=>[w*Math.sin(j*Math.PI/16),y,s+(e-s)*(1-Math.cos(j*Math.PI/16))/2])),ink)
 const belly=add(new T.SphereGeometry(1,36,24),pearl);belly.scale.set(1.31,.491,2.82);belly.position.set(0,-.537,1.178)
 const highlight=mat(0xffaa32);highlight.emissive.setHex(0x8f3702)
 jet.userData.highlight=tag=>Object.entries(tags).forEach(([key,list])=>list.forEach(o=>{
  o.userData.original??=o.material
  o.material=key===tag||(tag==='fins'&&['fin','leftFin'].includes(key))?highlight:o.userData.original
 }))
 jet.userData.pose=(track,angle,bank=0)=>{
  jet.rotation.set(angle*rad,-track*rad,-bank*rad,'YXZ')
 }
 return jet
}
