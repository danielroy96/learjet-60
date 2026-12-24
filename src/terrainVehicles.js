import * as T from 'three'

// Generic bodies lofted through cross-sections. Each row gives the position
// along the car from tail (-.5) to nose (.5), then the half width, sill, waist
// and roof line there, as shares of the vehicle's own width and height.
const bodies={
 saloon:[[-.5,.76,.27,.55,.57],[-.49,.87,.2,.62,.645],[-.462,.945,.155,.655,.682],[-.4,.985,.13,.67,.702],[-.345,1,.12,.675,.72],
  [-.28,1,.12,.675,.825],[-.21,1,.12,.675,.927],[-.13,1,.12,.67,.984],[-.03,1,.12,.66,1],[.05,1,.12,.65,.988],[.11,1,.12,.64,.94],
  [.17,1,.12,.63,.842],[.23,1,.12,.62,.732],[.28,1,.12,.61,.648],[.34,1,.12,.59,.626],[.4,.985,.13,.56,.594],[.45,.945,.15,.515,.545],
  [.48,.88,.18,.455,.48],[.494,.8,.21,.4,.42],[.5,.7,.25,.36,.375]],
 tall:[[-.5,.8,.25,.55,.66],[-.492,.9,.19,.6,.78],[-.474,.955,.155,.615,.885],[-.44,.985,.135,.62,.955],[-.37,1,.13,.62,.988],
  [-.22,1,.13,.615,1],[-.04,1,.13,.61,1],[.04,1,.13,.605,.988],[.095,1,.13,.6,.944],[.15,1,.13,.595,.848],[.205,1,.13,.59,.738],
  [.25,1,.13,.585,.632],[.33,1,.13,.57,.61],[.4,.985,.14,.55,.588],[.45,.95,.155,.52,.553],[.48,.89,.18,.47,.5],[.494,.82,.21,.41,.43],[.5,.73,.25,.36,.375]],
 pickup:[[-.5,.9,.28,.56,.566],[-.494,.96,.24,.6,.608],[-.47,.985,.2,.61,.618],[-.35,1,.18,.61,.618],[-.17,1,.17,.61,.618],
  [-.158,1,.17,.61,.64],[-.145,1,.17,.61,.94],[-.11,1,.17,.61,.985],[-.03,1,.17,.61,1],[.05,1,.17,.605,.985],[.095,1,.17,.6,.93],
  [.14,1,.17,.6,.83],[.185,1,.17,.6,.72],[.22,1,.17,.6,.64],[.32,1,.17,.59,.622],[.42,.985,.18,.575,.605],[.468,.95,.2,.545,.575],[.49,.9,.22,.49,.51],[.5,.82,.26,.42,.43]],
 // A cab ahead of a square load box. The last number squares off the section.
 box:[[-.5,1,.2,.6,1,1],[-.498,1,.2,.6,1,1],[.175,1,.2,.6,1,1],[.177,1,.2,.6,1,1],[.18,.9,.13,.42,.6,0],[.2,.9,.12,.42,.75,0],[.25,.9,.12,.42,.77,0],
  [.32,.9,.12,.42,.76,0],[.35,.9,.12,.42,.73,0],[.385,.9,.12,.42,.60,0],[.42,.9,.12,.42,.455,0],[.46,.88,.13,.405,.425,0],[.49,.84,.15,.37,.385,0],[.5,.76,.17,.33,.34,0]],
 // A panel van with a short sloping bonnet.
 van:[[-.5,.93,.22,.55,.93],[-.494,.97,.17,.56,.97],[-.47,.99,.14,.56,.992],[-.3,1,.13,.56,1],[-.05,1,.13,.56,1],[.15,1,.13,.555,.997],[.21,1,.13,.55,.985],
  [.255,1,.13,.545,.93],[.31,1,.13,.535,.76],[.352,1,.13,.52,.60],[.39,.99,.14,.50,.545],[.44,.97,.15,.47,.505],[.48,.92,.17,.42,.445],[.495,.86,.19,.37,.385],[.5,.78,.23,.33,.34]],
 trailer:[[-.5,1,.24,.6,1,1],[-.497,1,.24,.6,1,1],[-.2,1,.24,.6,1,1],[.2,1,.24,.6,1,1],[.497,1,.24,.6,1,1],[.5,1,.24,.6,1,1]],
 // An open boat on a trailer, stern at the tail.
 boat:[[-.5,.86,.42,.70,.705],[-.49,.90,.36,.72,.725],[-.3,.97,.31,.73,.74],[-.1,1,.29,.74,.75],[-.06,1,.29,.74,.90],[0,1,.29,.745,.985],[.05,1,.29,.75,.93],[.09,1,.29,.75,.77],
  [.2,.93,.30,.765,.80],[.3,.78,.34,.785,.82],[.38,.58,.42,.80,.83],[.45,.33,.54,.82,.84],[.49,.12,.68,.84,.85],[.5,.04,.76,.845,.85]],
}
const kinds=Object.keys(bodies)
export const bodyKind=(length,height)=>height>2.4?'box':height>2.05?'van':length>5.35?'pickup':height>1.69?'tall':'saloon'
// One side of a cross-section, from under the sill to the middle of the roof:
// share of the half width and height, given the sill, waist and roof heights.
const section=(sill,waist,roof,square=0)=>{
 const rise=roof-waist
 if(square)return [[.8,sill],[.98,sill],[1,sill+.02],[1,sill+(waist-sill)*.48],[1,waist-.07],[1,waist-.015],[1,waist],[1,waist+rise*.5],[1,roof-.012],[.98,roof],[0,roof]]
 return [[.8,sill],[.93,sill+.01],[.985,sill+.07],[1,sill+(waist-sill)*.48],[.985,waist-.07],[.955,waist-.015],[.905,waist+Math.min(.012,rise*.2)],
  [.775,waist+rise*.86],[.70,waist+rise*.955],[.4,roof-.006],[0,roof]]
}
const TOP=10
// The size that each body was drawn for: length, width and height in metres.
const drawn={saloon:[4.62,1.86,1.5],tall:[4.85,1.92,1.73],pickup:[5.8,2,1.88],box:[6.4,2.3,2.7],van:[5.4,2,2.2],trailer:[5,2.3,2.2],boat:[7.2,2.5,2.45]}
const axles={saloon:[-.295,.295],tall:[-.295,.295],pickup:[-.31,.31],box:[-.27,.335],van:[-.29,.32],trailer:[-.06],boat:[-.17]}
const tyre={saloon:.325,box:.4,trailer:.33,boat:.31}

// One body. `hub` scales with the size of the car. `reach` is in metres, so that
// wheels stay round on a longer car.
export function carBody(kind,close=true){
 const hubs=[],reach=[],locals=[],indices=[],type=kinds.indexOf(kind),[len,width]=drawn[kind]
 const vertex=(u,h,v,a,b,part,sort,x=0,y=0,z=0)=>{hubs.push(u,h,v);reach.push(x,y,z);locals.push(a,b,part,sort);return hubs.length/3-1}
 const keep=close?[...Array(TOP+1).keys()]:[0,3,5,6,8,TOP]
 const rows=close||['trailer','pickup','van','box'].includes(kind)?bodies[kind]:bodies[kind].filter((r,i,all)=>i%3===0||i===all.length-1||[.38,.35].some(e=>Math.abs(all[i-1]?.[4]-r[4])>e*.4))
 const ring=[...keep.map(k=>[-1,k]),...keep.slice(0,-1).reverse().map(k=>[1,k])]
 // The ends close on a point in the middle of the last section.
 const loft=[rows[0],...rows,rows.at(-1)].map(([v,w,sill,waist,roof,square],i,all)=>{
  const end=i===0||i===all.length-1,mid=(sill+waist)/2,half=section(sill,waist,roof,square)
  return ring.map(([side,k])=>{const [u,h]=half[k];return vertex(end?0:side*u*w/2,end?mid:h,v,v,end?mid:h,k,type)})
 })
 for(let i=0;i+1<loft.length;i++)for(let k=0;k<ring.length;k++){
  const n=(k+1)%ring.length,[a,b,d,e]=[loft[i][k],loft[i][n],loft[i+1][n],loft[i+1][k]]
  indices.push(a,b,d,a,d,e)
 }
 // Tyre, shoulder and a dished alloy wheel. The shader draws the spokes.
 const radius=tyre[kind]??.37,around=close?18:8
 const profile=close?[[1,-.2],[1,-.005],[.93,.026],[.68,.028],[.62,.004],[0,.016]]:[[1,-.2],[1,.01],[0,.016]]
 for(const side of [-1,1])for(const at of axles[kind]){
  const inset=kind==='box'?.93:kind==='boat'?.8:1
  const rings=profile.map(([r,out],k)=>Array.from({length:around},(_,i)=>{
   const a=i*2*Math.PI/around
   return vertex(side*inset/2,0,at,r*Math.cos(a),r*Math.sin(a),k,9,side*out,radius+radius*r*Math.sin(a),radius*r*Math.cos(a))
  }))
  for(let k=0;k+1<rings.length;k++)for(let i=0;i<around;i++){
   const n=(i+1)%around
   indices.push(rings[k][i],rings[k][n],rings[k+1][n],rings[k][i],rings[k+1][n],rings[k+1][i])
  }
 }
 // Door mirrors.
 const cowl={saloon:.2,tall:.175,pickup:.15,box:.37,van:.29}[kind],tall={saloon:.67,tall:.66,pickup:.66,box:.5,van:.57}[kind]
 if(close&&cowl)for(const side of [-1,1]){
  const box=[]
  for(const [u,v,h] of [[0,-1,-1],[0,1,-1],[0,1,1],[0,-1,1],[1,-.7,-.8],[1,.6,-.8],[1,.6,.8],[1,-.7,.8]])
   box.push(vertex(side*.455,tall,cowl,0,0,0,8,side*u*.2,h*.065,v*.05))
  for(const [a,b,d,e] of [[4,5,6,7],[0,1,5,4],[3,2,6,7],[0,4,7,3],[1,5,6,2]])indices.push(box[a],box[b],box[d],box[a],box[d],box[e])
 }
 // The drawbar of a trailer.
 if(['trailer','boat'].includes(kind)){
  const bar=[[-.05,.36,-.12],[.05,.36,-.12],[.05,.44,-.12],[-.05,.44,-.12],[-.05,.36,1],[.05,.36,1],[.05,.44,1],[-.05,.44,1]].map(([x,y,z])=>vertex(0,0,.5,0,0,0,10,x,y,z))
  for(const [a,b,d,e] of [[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7]])indices.push(bar[a],bar[b],bar[d],bar[a],bar[d],bar[e])
 }
 const geometry=new T.BufferGeometry(),size=[width,drawn[kind][2],len]
 geometry.setAttribute('position',new T.Float32BufferAttribute(hubs.map((v,i)=>v*size[i%3]+reach[i]),3))
 geometry.setIndex(indices)
 geometry.computeVertexNormals()
 geometry.setAttribute('hub',new T.Float32BufferAttribute(hubs,3))
 geometry.setAttribute('reach',new T.Float32BufferAttribute(reach,3))
 geometry.setAttribute('local',new T.Float32BufferAttribute(locals,4))
 return geometry
}
// Where a car stands, tilted to the ground below it. Kilometres.
function placing(elevation,[x,z,yaw,paint,len=4.62,width=1.86,height=1.52,kind=bodyKind(len,height)]){
 const angle=yaw*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle),base=elevation(.001*x,.001*z)
 const along=(elevation(.001*(x+s),.001*(z-c))-elevation(.001*(x-s),.001*(z+c)))/2
 const across=(elevation(.001*(x+c),.001*(z+s))-elevation(.001*(x-c),.001*(z-s)))/2
 const tone=typeof paint==='string'?parseInt(paint,16):paint
 // Columns: to the right, up and forwards, for each metre.
 const matrix=new T.Matrix4().set(.001*c,0,.001*s,.001*x, across,.001,along,base, .001*s,0,-.001*c,.001*z, 0,0,0,1)
 return {matrix,kind,size:[width,height,len],tone:[tone>>16,(tone>>8)&255,tone&255].map(v=>v/255),at:new T.Vector3(.001*x,base+.0008,.001*z)}
}

// Every car, its wheels and a soft contact patch. Each body is one draw call for
// the cars close to the camera and one for the rest. Which cars are which is
// settled by `userData.sort`. No vehicle identity or motion is known.
export function vehicles(elevation,uniforms,atmosphere,cars){
 const placed=cars.map(car=>placing(elevation,car)),group=new T.Group()
 const material=new T.ShaderMaterial({
  uniforms,side:T.DoubleSide,
  vertexShader:`
   attribute vec3 hub;
   attribute vec3 reach;
   attribute vec4 local;
   attribute vec3 size;
   attribute vec3 tone;
   varying vec4 tint;
   varying vec4 q;
   varying vec3 n;
   varying vec3 eye;
   void main(){
    n=normalize(mat3(instanceMatrix)*normal);tint=vec4(tone,2.*hub.x);q=local;
    vec4 at=instanceMatrix*vec4(hub*size+reach,1.);
    eye=cameraPosition-(modelMatrix*at).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*at;
   }`,
  // q holds the place along the body, the height, the row of the section
  // (0 at the sill, 6 at the foot of the side glass, 10 on the centre line)
  // and the kind of body. tint.a is the place across it.
  fragmentShader:`
   ${atmosphere}
   varying vec4 tint;
   varying vec4 q;
   varying vec3 n;
   varying vec3 eye;
   float inside(float a,float lo,float hi,float w){return smoothstep(lo-w,lo+w,a)*(1.-smoothstep(hi-w,hi+w,a));}
   float line(float a,float at,float half_,float w){return inside(a,at-half_,at+half_,w);}
   void main(){
    vec3 direction=normalize(eye),surface=normalize(n);
    surface=faceforward(surface,-direction,surface);
    vec3 sun=vec3(.39,.73,.56);
    float light=.59+.329*max(dot(surface,sun),0.)+.17*surface.y;
    vec3 bounce=reflect(-direction,surface);
    float sky=smoothstep(-.15,.75,bounce.y),edge=pow(1.-max(0.,dot(direction,surface)),4.);
    float shine=pow(max(0.,dot(normalize(direction+sun),surface)),48.);
    vec3 base=tint.rgb;
    float glass=0.,matte=0.;
    float ds=max(fwidth(q.x),.0008),dh=max(fwidth(q.y),.0015),dk=max(fwidth(q.z),.02);
    float near=1.-smoothstep(.004,.016,ds);
    if(q.w>8.5){
     // Wheel: dark tyre, then five double spokes over a shaded drum.
     float r=length(q.xy),a=atan(q.y,q.x);
     float spoke=smoothstep(.25,.55,cos(5.*a)*.5+.5+.25*(1.-r)),rim=smoothstep(.56,.6,r);
     vec3 alloy=mix(vec3(.13),vec3(.62,.63,.64),max(max(spoke,rim),1.-smoothstep(.13,.17,r)));
     base=mix(alloy,vec3(.085,.088,.092),smoothstep(.655,.675,r));
     matte=smoothstep(.655,.675,r);
    }else if(q.w>9.5){
     base=vec3(.10,.105,.11);matte=1.;
    }else if(q.w>5.5&&q.w<7.5){
     // A boat: pale hull with a coloured boot stripe, a dark well and a screen.
     float a=abs(tint.a),deck=step(8.,q.z);
     base=mix(base,vec3(.10,.16,.24),inside(q.y,.36,.41,dh)*(1.-deck));
     base=mix(base,base*.55,deck*inside(q.x,-.47,-.08,ds)*(1.-smoothstep(.72,.78,a)));
     glass=inside(q.x,.03,.088,ds)*step(.76,q.y)*step(6.,q.z);
    }else if(q.w>4.5&&q.w<5.5){
     // A closed trailer: flat panels between ribs, and a pair of rear doors.
     float a=abs(tint.a),tail=step(q.x,-.4985);
     base*=1.-near*.20*(1.-tail)*step(q.y,.985)*line(fract(q.x*8.),.5,.018,ds*8.);
     base*=1.-near*.5*tail*(1.-smoothstep(.006,.016,a));
     base=mix(base,vec3(.50,.055,.05),tail*step(.86,a)*inside(q.y,.30,.34,dh));
     base=mix(base,vec3(.42,.43,.44),(1.-smoothstep(.275-dh,.275+dh,q.y)));
     matte=1.-smoothstep(.245-dh,.245+dh,q.y);
    }else if(q.w>3.5&&q.w<4.5){
     // A van: windscreen, front door glass and plain panelled sides.
     float a=abs(tint.a),side=step(q.z,8.),top=step(8.,q.z);
     glass=side*inside(q.z,6.12,6.93,dk*.6)*inside(q.x,.135,.285,ds)+top*inside(q.x,.235,.348,ds);
     glass=max(glass,(1.-smoothstep(-.4985,-.4925,q.x))*inside(q.y,.62,.86,dh)*inside(a,.08,.74,.02));
     float flank=inside(q.z,1.5,5.6,dk);
     base*=1.-near*.55*flank*max(line(q.x,.115,.0012,ds),max(line(q.x,-.13,.0012,ds),line(q.x,.295,.0012,ds)));
     float arch=1.-smoothstep(-.012,.012,min(length(vec2((q.x-.32)*5.4,q.y*2.2-.37)),length(vec2((q.x+.29)*5.4,q.y*2.2-.37)))-.43);
     matte=max(arch*step(q.z,5.),1.-smoothstep(.15-dh,.15+dh,q.y));
     float nose=smoothstep(.462,.468,q.x);
     base=mix(base,vec3(.80,.83,.84),nose*step(.60,a)*inside(q.y,.30,.40,dh));
     base=mix(base,vec3(.045,.048,.052),nose*(1.-smoothstep(.54,.56,a))*inside(q.y,.20,.37,dh));
     base=mix(base,vec3(.50,.055,.05),step(q.x,-.485)*step(.84,a)*inside(q.y,.36,.54,dh));
     base=mix(base,vec3(.036,.038,.041),matte);
    }else if(q.w>2.5&&q.w<3.5){
     float a=abs(tint.a),cab=step(.1785,q.x);
     glass=cab*max(inside(q.z,6.12,6.9,dk*.6)*step(q.z,8.)*inside(q.x,.235,.375,ds),step(8.,q.z)*inside(q.x,.352,.417,ds));
     float up=q.y*2.8-.4,arch=1.-smoothstep(-.012,.012,min(length(vec2((q.x-.335)*6.1,up)),length(vec2((q.x+.27)*6.1,up)))-.46);
     matte=max(max(arch*step(q.z,5.),1.-smoothstep(.14-dh,.14+dh,q.y)),(1.-cab)*(1.-smoothstep(.315-dh,.315+dh,q.y)));
     float nose=smoothstep(.472,.478,q.x);
     base=mix(base,vec3(.80,.83,.84),nose*step(.56,a)*inside(q.y,.235,.295,dh));
     base=mix(base,vec3(.045,.048,.052),nose*(1.-smoothstep(.45,.47,a))*inside(q.y,.20,.30,dh));
     // Ribs and the seam of a roller door.
     base*=1.-near*.22*(1.-cab)*step(q.y,.985)*max(line(fract(q.x*9.),.5,.02,ds*9.)*step(-.499,q.x),step(q.x,-.4985)*line(fract(q.y*12.),.5,.04,dh*12.));
     base=mix(base,vec3(.50,.055,.05),step(q.x,-.4985)*step(.86,a)*inside(q.y,.33,.36,dh));
     base=mix(base,vec3(.036,.038,.041),matte);
    }else if(q.w<7.5){
     bool tall=q.w>.5&&q.w<1.5,truck=q.w>1.5;
     float cowl=truck?.215:tall?.243:.272,header=truck?.075:tall?.075:.09;
     float back=truck?-.15:tall?-.485:-.34,shelf=truck?-.135:tall?-.437:-.19;
     float side=step(q.z,8.),top=step(8.,q.z);
     // Side windows between the waist and the roof rail, split by pillars.
     float rail=inside(q.z,6.12,6.93,dk*.6);
     float pillar=max(line(q.x,truck?-.045:-.055,.008,ds),tall?line(q.x,-.27,.011,ds):0.);
     float open=inside(q.x,truck?-.125:tall?-.43:-.29,cowl-.045,ds);
     glass=side*rail*open*(1.-pillar);
     // Windscreen and rear window lie where the roof line slopes.
     float screen=inside(q.x,header,cowl-.008,ds);
     float rear=tall?0.:inside(q.x,back+.012,shelf,ds);
     glass=max(glass,top*max(screen,rear));
     if(tall)glass=max(glass,inside(q.y,.665,.905,dh)*(1.-smoothstep(-.468,-.460,q.x))*(1.-smoothstep(.70,.72,abs(tint.a))));
     if(truck)glass=max(glass,inside(q.y,.70,.93,dh)*inside(q.x,-.165,-.135,ds)*(1.-smoothstep(.62,.64,abs(tint.a))));
     float flank=inside(q.z,1.5,5.6,dk);
     // Shut lines and handles.
     float shut=max(line(q.x,truck?-.052:-.06,.0011,ds),max(line(q.x,truck?.14:.168,.0011,ds),truck?line(q.x,-.142,.0014,ds):line(q.x,-.245,.0011,ds)));
     float bonnet=top*line(q.x,cowl+.012,.0015,ds)+line(q.z,8.,.05,dk)*step(cowl,q.x)*step(q.x,.46);
     base*=1.-near*.62*min(1.,flank*shut+bonnet);
     float grip=max(line(q.x,-.035,.013,ds),truck?0.:line(q.x,-.215,.013,ds))*line(q.y,.575,.010,dh)*flank;
     base=mix(base,base*.55+.12,near*grip);
     // Wheel openings, sills and the lower bumpers are black plastic.
     float hub=truck?.31:.295,across=(abs(q.x)-hub)*(truck?5.6:tall?4.75:4.66),up=(q.y*(truck?1.8:tall?1.75:1.5))-(truck||tall?.37:.325);
     float arch=1.-smoothstep(-.012,.012,length(vec2(across,up))-(truck||tall?.415:.372));
     matte=max(arch*step(q.z,5.),1.-smoothstep(.17-dh,.17+dh,q.y));
     // Lamps wrap round the corners. The grille and plate sit between them.
     float a=abs(tint.a),da=max(fwidth(tint.a),.004);
     float nose=smoothstep(.455,.462,q.x),tail=1.-smoothstep(-.482,-.474,q.x);
     float high=truck?.05:0.;
     float lamp=nose*smoothstep(.56-da,.56+da,a)*inside(q.y,.345+high+.05*(1.-a),.435+high,dh);
     float red=tail*(truck?smoothstep(.80-da,.80+da,a)*inside(q.y,.42,.59,dh):
       tall?smoothstep(.70-da,.70+da,a)*inside(q.y,.41,.63,dh):smoothstep(.50-da,.50+da,a)*inside(q.y,.45,.56,dh));
     float front=smoothstep(.478,.484,q.x),rows=.75+.5*near*step(.5,fract(q.y*46.));
     float grille=front*(1.-smoothstep(.50-da,.50+da,a))*inside(q.y,.335+high,.425+high,dh);
     grille=max(grille,front*(1.-smoothstep(.62-da,.62+da,a))*inside(q.y,.205,.275+high,dh));
     float plate=(1.-smoothstep(-.4935,-.4915,q.x))*(1.-smoothstep(.165-da,.165+da,a))*inside(q.y,.345,.435,dh);
     base=mix(base,vec3(.80,.83,.84)*(.82+.18*near*cos(a*70.)),lamp);
     base=mix(base,vec3(.50,.055,.05),red);
     base=mix(base,vec3(.045,.048,.052)*rows,grille);
     base=mix(base,vec3(.80,.80,.77),plate);
     base*=1.-near*.5*tail*line(q.y,.325,.004,dh);
     // An open load bed behind the cab.
     if(truck)matte=max(matte,top*inside(q.x,-.478,-.17,ds)*.94);
     base=mix(base,vec3(.036,.038,.041),matte);
    }
    vec3 color=base*light+(1.-matte)*(vec3(.075,.088,.098)*sky*(.5+2.2*edge)+.22*shine);
    vec3 pane=vec3(.035,.045,.052)+vec3(.27,.31,.33)*sky*(.28+.9*edge)+.5*shine;
    color=mix(color,pane,glass);
    // The upright limit on the normal keeps the wet road's sheen off level panels.
    gl_FragColor=vec4(aerial(color,1.,surface*vec3(1.,.9,1.)),1.);
   }`,
 })
 const sets=[...new Set(placed.map(p=>p.kind))].map(kind=>{
  const own=placed.filter(p=>p.kind===kind)
  return {own,meshes:[true,false].map(close=>{
   const geometry=carBody(kind,close)
   for(const name of ['size','tone'])geometry.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(own.length*3),3).setUsage(T.DynamicDrawUsage))
   const mesh=new T.InstancedMesh(geometry,material,own.length)
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.frustumCulled=false
   group.add(mesh)
   return mesh
  })}
 })
 function fill(mesh,cars){
  const {size,tone}=mesh.geometry.attributes
  cars.forEach((p,i)=>{p.matrix.toArray(mesh.instanceMatrix.array,16*i);size.array.set(p.size,3*i);tone.array.set(p.tone,3*i)})
  mesh.count=cars.length
  mesh.visible=cars.length>0
  for(const a of [mesh.instanceMatrix,size,tone])a.needsUpdate=true
 }
 for(const {own,meshes} of sets){fill(meshes[0],own);fill(meshes[1],[])}
 const frustum=new T.Frustum(),view=new T.Matrix4(),last=new T.Matrix4().makeScale(0,0,0),ball=new T.Sphere(new T.Vector3(),.0055)
 // Share the cars between the two versions by their height on the screen, and
 // leave out those outside the view.
 group.userData.sort=camera=>{
  view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  if(view.equals(last))return
  last.copy(view)
  frustum.setFromProjectionMatrix(view)
  const lens=camera.projectionMatrix.elements[5]
  for(const {own,meshes} of sets){
   const near=[],far=[]
   for(const p of own){
    ball.center.copy(p.at)
    if(!frustum.intersectsSphere(ball))continue
    ;(p.at.distanceTo(camera.position)<.028*lens?near:far).push(p)
   }
   fill(meshes[0],near);fill(meshes[1],far)
  }
 }
 // A soft patch under the chassis. The sun shadows in the photograph remain
 // the only directional ones.
 const patch=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),ground=new T.InstancedMesh(patch,new T.ShaderMaterial({
  vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 q;void main(){
    vec2 fade=1.-smoothstep(vec2(.45,.62),vec2(1.),abs(q));
    gl_FragColor=vec4(.021,.035,.052,.63*fade.x*fade.y);
   }`,
  side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true
 }),placed.length)
 const lift=new T.Matrix4()
 placed.forEach((p,i)=>ground.setMatrixAt(i,lift.makeScale(p.size[0]*.73,1,p.size[2]*.614).setPosition(0,.012,0).premultiply(p.matrix)))
 ground.frustumCulled=false
 ground.renderOrder=-11
 group.add(ground)
 return group
}
