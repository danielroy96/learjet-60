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
}
const kinds=Object.keys(bodies)
export const bodyKind=(length,height)=>height>2.4?'box':length>5.35?'pickup':height>1.69?'tall':'saloon'
// One side of a cross-section, from under the sill to the middle of the roof:
// share of the half width and height, given the sill, waist and roof heights.
const section=(sill,waist,roof,square=0)=>{
 const rise=roof-waist
 if(square)return [[.8,sill],[.98,sill],[1,sill+.02],[1,sill+(waist-sill)*.48],[1,waist-.07],[1,waist-.015],[1,waist],[1,waist+rise*.5],[1,roof-.012],[.98,roof],[0,roof]]
 return [[.8,sill],[.93,sill+.01],[.985,sill+.07],[1,sill+(waist-sill)*.48],[.985,waist-.07],[.955,waist-.015],[.905,waist+Math.min(.012,rise*.2)],
  [.775,waist+rise*.86],[.70,waist+rise*.955],[.4,roof-.006],[0,roof]]
}
const TOP=10

// Every car, its wheels and a soft contact patch, in two draw calls. No
// vehicle identity or motion is known.
export function vehicles(elevation,uniforms,atmosphere,cars){
 const positions=[],paints=[],locals=[],indices=[],shadow=[],uv=[]
 for(const [x,z,yaw,paint,len=4.62,width=1.86,height=1.52] of cars){
  const angle=yaw*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
  const base=elevation(.001*x,.001*z)
  const along=(elevation(.001*(x+s),.001*(z-c))-elevation(.001*(x-s),.001*(z+c)))/2
  const across=(elevation(.001*(x+c),.001*(z+s))-elevation(.001*(x-c),.001*(z-s)))/2
  const point=(u,v,h)=>[(x+c*u+s*v)*.001,base+h*.001+u*across+v*along,(z+s*u-c*v)*.001]
  const rgb=[paint>>16,(paint>>8)&255,paint&255].map(c=>c/255)
  for(const [u,v] of [[-1,-1],[-1,1],[1,1],[-1,-1],[1,1],[1,-1]]){
   shadow.push(...point(u*width*.73,v*len*.614,.012));uv.push(u,v)
  }
  const vertex=(u,v,h,color,a,b,part,kind)=>{
   positions.push(...point(u,v,h));paints.push(...color,2*u/width);locals.push(a,b,part,kind)
   return positions.length/3-1
  }
  const kind=bodyKind(len,height),type=kinds.indexOf(kind),rows=bodies[kind]
  // The ends close on a point in the middle of the last section.
  const loft=[rows[0],...rows,rows.at(-1)].map(([v,w,sill,waist,roof,square],i,all)=>{
   const end=i===0||i===all.length-1,mid=(sill+waist)/2,half=section(sill,waist,roof,square)
   return [...half.map(([u,h],k)=>[-u,h,k]),...half.slice(0,TOP).reverse().map(([u,h],k)=>[u,h,TOP-1-k])]
    .map(([u,h,k])=>vertex(end?0:u*w*width/2,v*len,(end?mid:h)*height,rgb,v,end?mid:h,k,type))
  })
  for(let i=0;i+1<loft.length;i++)for(let k=0;k<loft[i].length;k++){
   const n=(k+1)%loft[i].length,[a,b,d,e]=[loft[i][k],loft[i][n],loft[i+1][n],loft[i+1][k]]
   indices.push(a,b,d,a,d,e)
  }
  // Tyre, shoulder and a dished alloy wheel. The shader draws the spokes.
  const radius=kind==='saloon'?.325:kind==='box'?.4:.37
  for(const side of [-1,1])for(const end of [-1,1]){
   const at=(kind==='box'?end>0?.335:-.27:end*(kind==='pickup'?.31:.295))*len,edge=width/2*(kind==='box'?.93:1)
   const rings=[[1,-.2],[1,-.005],[.93,.026],[.68,.028],[.62,.004],[0,.016]].map(([r,out],k)=>Array.from({length:18},(_,i)=>{
    const a=i*Math.PI/9
    return vertex(side*(edge+out),at+radius*r*Math.cos(a),radius+radius*r*Math.sin(a),[.1,.105,.11],r*Math.cos(a),r*Math.sin(a),k,9)
   }))
   for(let k=0;k+1<rings.length;k++)for(let i=0;i<18;i++){
    const n=(i+1)%18
    indices.push(rings[k][i],rings[k][n],rings[k+1][n],rings[k][i],rings[k+1][n],rings[k+1][i])
   }
  }
  // Door mirrors.
  const cowl={saloon:.2,tall:.175,pickup:.15,box:.37}[kind],tall={saloon:.67,tall:.66,pickup:.66,box:.5}[kind]
  for(const side of [-1,1]){
   const box=[]
   for(const [u,v,h] of [[0,-1,-1],[0,1,-1],[0,1,1],[0,-1,1],[1,-.7,-.8],[1,.6,-.8],[1,.6,.8],[1,-.7,.8]])
    box.push(vertex(side*(width*.455+u*.2),cowl*len+v*.05,tall*height+h*.065,rgb,0,0,0,8))
   for(const [a,b,d,e] of [[4,5,6,7],[0,1,5,4],[3,2,6,7],[0,4,7,3],[1,5,6,2]])indices.push(box[a],box[b],box[d],box[a],box[d],box[e])
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('paint',new T.Float32BufferAttribute(paints,4))
 geometry.setAttribute('local',new T.Float32BufferAttribute(locals,4))
 geometry.setIndex(indices)
 geometry.computeVertexNormals()
 const material=new T.ShaderMaterial({
  uniforms,side:T.DoubleSide,
  vertexShader:`
   attribute vec4 paint;
   attribute vec4 local;
   varying vec4 tint;
   varying vec4 q;
   varying vec3 n;
   varying vec3 eye;
   void main(){
    n=normal;tint=paint;q=local;
    eye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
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
    }else if(q.w>2.5&&q.w<7.5){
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
    gl_FragColor=vec4(aerial(color,1.),1.);
   }`,
 })
 const mesh=new T.Mesh(geometry,material)
 const contact=new T.BufferGeometry()
 contact.setAttribute('position',new T.Float32BufferAttribute(shadow,3))
 contact.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 // A soft patch under the chassis. The sun shadows in the photograph remain
 // the only directional ones.
 const occlusion=new T.Mesh(contact,new T.ShaderMaterial({
  vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 q;void main(){
    vec2 fade=1.-smoothstep(vec2(.45,.62),vec2(1.),abs(q));
    gl_FragColor=vec4(.021,.035,.052,.63*fade.x*fade.y);
   }`,
  side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true
 }))
 occlusion.renderOrder=-11
 mesh.add(occlusion)
 return mesh
}
