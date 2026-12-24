// Survey outlines contain collinear vertices at regular intervals. Treat a
// nearly straight run as one facade, even if it crosses the ring's first point.
// Coordinates enter in kilometres. Bay counts and styles are illustrative.
export function facadePlan(positions,start,size,kind,seed,entrance){
  const faces=[]
  for(let j=0;j<size;j++){
    const p=3*(start+j),q=3*(start+(j+1)%size)
    const dx=positions[q]-positions[p],dz=positions[q+2]-positions[p+2]
    const length=Math.hypot(dx,dz)
    if(length<.0001)continue
    const sun=.748+.195*(dx*.646+dz*.191)/length
    faces.push({p,q,dx:dx/length,dz:dz/length,width:length*1000,sun,door:-1})
  }
  const aligned=(a,b)=>a.dx*b.dx+a.dz*b.dz>.997
  const first=Math.max(0,faces.findIndex((f,i)=>!aligned(f,faces.at(i-1))))
  const groups=[]
  for(let i=0;i<faces.length;i++){
    const f=faces[(first+i)%faces.length]
    if(!i||!aligned(f,groups.at(-1).members[0]))groups.push({width:0,members:[]})
    const g=groups.at(-1)
    f.group=g
    g.members.push(f)
    g.width+=f.width
  }
  const longest=entrance?groups.reduce((best,g)=>!best||g.width>best.width?g:best,null):null
  // Shopfronts go on a long wall, on the side of Military Trail if it is near.
  // The outward normal of a ring is (-dz, dx).
  const x=positions[3*start]*1000,side=Math.abs(x-8)<150?Math.sign(8-x):0
  const score=g=>g.width<.6*longest.width?0:g.width*(1-.6*side*g.members[0].dz)
  const front=longest&&groups.reduce((best,g)=>score(g)>score(best)?g:best,longest)
  for(const g of groups){
    const count=g.width<2.6?0:Math.round(g.width/(kind===2?6.5:kind===3?5.2:kind===4?3.9:kind?3.64:4.24))
    let x=0
    for(const f of g.members){
      f.left=x*count/g.width
      x+=f.width
      f.right=x*count/g.width
      f.front=g===front
      if(count&&g===longest)f.door=Math.floor(count*(.22+.56*seed))+.5
    }
  }
  return faces
}

export const facadeVertex=`
  attribute vec4 facade;
  attribute vec2 plan;
  varying vec4 f;
  varying vec2 style;
  varying float distanceToView;
  void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    distanceToView=-p.z;
    f=facade;
    style=plan;
    gl_Position=projectionMatrix*p;
  }`

export const facadeFragment=`
  varying vec4 f;
  varying vec2 style;
  varying float distanceToView;
  float band(float d,float w,float aa){
    return 1.-smoothstep(max(0.,w-aa),w+aa,abs(d));
  }
  void main(){
    vec2 b=fract(f.xy);
    vec2 pixel=max(vec2(.002),min(vec2(.17),fwidth(f.xy)));
    float visibility=1.-smoothstep(.22,1.2,distanceToView);
    float detail=1.-smoothstep(.045,.25,distanceToView);
    float house=floor(f.w);
    float seed=fract(f.w);
    float bay=fract(seed*16.71+dot(floor(f.xy),vec2(.642,.217)));
    float top=style.x-f.y;
    if(f.w>4.9999){
      // Fascia boards under the eaves.
      vec3 board=mix(vec3(.80,.78,.72),vec3(.93,.93,.90),step(.45,seed))*f.z*.92;
      gl_FragColor=vec4(aerial(mix(board*vec3(.28,.44,.54),board,natural),1.),1.);
      return;
    }
    if(f.w>2.9999){
      // Stucco over concrete block. Shops have a glazed front below a blank
      // sign band. Elsewhere there are piers, joints and a few steel doors.
      bool school=f.w>3.9999;
      vec3 wall=seed<.34?vec3(.835,.765,.665):seed<.6?vec3(.87,.845,.785):seed<.82?vec3(.80,.70,.61):vec3(.82,.83,.81);
      if(school)wall=vec3(.865,.825,.755);
      vec3 trim=school?vec3(.735,.475,.385):wall*mix(.70,1.13,step(.5,fract(seed*5.3)));
      wall*=.985+.03*bay;
      float pier=band(min(b.x,1.-b.x),.055,pixel.x),reach=clamp(visibility,0.,1.);
      wall*=1.+.045*pier*reach;
      wall*=1.-.17*reach*band(min(b.x,1.-b.x)-.062,.007,pixel.x);
      wall*=1.-.13*reach*band(f.y-(school?1.:.74),.012,pixel.y);
      wall=mix(wall,trim,(school?.92:.8)*(1.-smoothstep(.10-pixel.y,.10+pixel.y,top)));
      wall*=1.-.22*smoothstep(.10,.115,top)*(1.-smoothstep(.115,.19,top));
      wall=mix(wall,trim*.92,smoothstep(.085+pixel.y,.085-pixel.y,f.y));
      wall*=.74+.26*smoothstep(0.,.2,f.y);
      vec3 pane=mix(vec3(.10,.135,.15),vec3(.40,.49,.54),smoothstep(.1,.95,b.y))*(.72+.5*bay);
      if(school){
        // A ribbon of windows on each storey, between salmon bands. The aerial
        // and laser survey show no openings in the stair and roof towers.
        float level=step(floor(f.y)+.96,style.x)*step(-1.5,style.y);
        vec2 frame=abs(b-vec2(.5,.55))-vec2(.40,.21);
        float opening=(1.-smoothstep(-pixel.x,pixel.x,frame.x))*(1.-smoothstep(-pixel.y,pixel.y,frame.y))*level*step(.12,bay);
        float bars=max(band(fract(b.x*4.)-.5,.035,min(.4,pixel.x*4.)),band(b.y-.66,.014,pixel.y))*detail;
        wall=mix(wall,trim,.85*band(b.y-.27,.028,pixel.y)*level*reach);
        wall=mix(wall,mix(pane,vec3(.86,.85,.81),bars*.8),opening*reach);
      }else if(style.y>.5){
        vec2 frame=vec2(abs(b.x-.5)-.415,abs(f.y-.31)-.27);
        float opening=(1.-smoothstep(-pixel.x,pixel.x,frame.x))*(1.-smoothstep(-pixel.y,pixel.y,frame.y));
        float bars=max(band(fract(b.x*4.8+.4)-.5,.045,min(.4,pixel.x*4.8)),band(f.y-.47,.010,pixel.y))*detail;
        vec3 shop=mix(pane*.9,vec3(.70,.71,.70),bars);
        wall=mix(wall,shop*(.58+.42*smoothstep(.58,.40,f.y)),opening*reach);
        // A thin canopy with its shadow, and a blank board above.
        wall=mix(wall,trim*.8,band(f.y-.615,.018,pixel.y)*reach);
        vec2 board=vec2(abs(b.x-.5)-.30,abs(f.y-.735)-.055);
        wall=mix(wall,vec3(.88,.875,.85),step(.35,bay)*(1.-smoothstep(-pixel.x,pixel.x,board.x))*(1.-smoothstep(-pixel.y,pixel.y,board.y))*reach);
      }else{
        float has=step(.70,bay);
        vec2 frame=vec2(abs(b.x-.5)-.10,abs(f.y-.24)-.25);
        float door=has*(1.-smoothstep(-pixel.x,pixel.x,frame.x))*(1.-smoothstep(-pixel.y,pixel.y,frame.y));
        wall=mix(wall,trim*.62,door*reach);
      }
      vec3 face=wall*f.z;
      gl_FragColor=vec4(aerial(mix(face*vec3(.28,.44,.54),face,natural),1.),1.);
      return;
    }
    if(f.w>1.9999){
      // Four bright roofs with industrial facades. Horizontal joint and
      // loading-bay detail fades as it approaches the pixel scale.
      vec3 wall=mix(vec3(.858,.86,.827),vec3(.721,.742,.755),seed);
      float joint=band(min(b.x,1.-b.x),.008,pixel.x);
      wall*=1.-.22*visibility*joint;
      wall*=.66+.34*smoothstep(.02,.24,f.y);
      wall=mix(wall,vec3(.29,.415,.51),.74*band(top-.18,.06,pixel.y));
      float dock=style.y*step(.16,fract(floor(f.x)*.373+seed));
      float frame=max(abs(b.x-.5)-.245,abs(f.y-.83)-.495);
      float door=dock*(1.-smoothstep(-pixel.x,pixel.x,frame));
      float edges=band(frame,.04,pixel.x);
      float seam=band(fract(f.y*8.)-.5,.065,min(.47,pixel.y*8.));
      vec3 steel=mix(vec3(.366,.39,.394),vec3(.787,.789,.769),fract(floor(f.x)*.27));
      wall=mix(wall,steel*(1.-.19*seam*detail),door*visibility);
      wall=mix(wall,vec3(.122,.146,.17),edges*dock*visibility);
      vec3 face=wall*f.z;
      gl_FragColor=vec4(aerial(mix(face*vec3(.28,.44,.54),face,natural),1.),1.);
      return;
    }
    vec3 accent=mix(vec3(.397,.507,.51),vec3(.62,.497,.39),fract(seed*7.283));
    vec3 paint=mix(vec3(.872,.80,.697),vec3(.685,.746,.734),seed);
    paint=mix(paint,vec3(.933,.934,.891),house*.56);
    // Narrow fascia, eave occlusion, foundation and siding.
    float siding=house*detail*(1.-smoothstep(.014,.038,pixel.y))*
      .082*pow(.5+.5*cos(118.*b.y),4.);
    paint*=1.-siding;
    float skirt=mix(.131,.19,house);
    paint=mix(accent*.86,paint,smoothstep(skirt-pixel.y,skirt+pixel.y,f.y));
    paint*=.64+.36*smoothstep(.014,.222,f.y);
    paint=mix(paint,accent,.88*visibility*band(top-.032,.027,pixel.y));
    paint*=1.-.285*smoothstep(.048,.069,top)*(1.-smoothstep(.069,.203,top));
    paint*=1.-.087*band(b.y-.963,.026,pixel.y)*(1.-house)*visibility;
    // Allow a single entrance on the longest outer wall. Other openings
    // vary gently across a building. None are identified in the evidence.
    float door=step(abs(f.x-style.y),.5)*step(f.y,.995);
    vec2 delta=b-vec2(.5,mix(.543,.442,door));
    vec2 opening=vec2(mix(.155+.054*seed,.117,door),mix(.179+.045*bay,.321,door));
    vec2 frame=abs(delta)-opening;
    float aa=max(pixel.x,pixel.y)*.63;
    float border=max(frame.x,frame.y);
    float whole=step(floor(f.y)+.90,style.x);
    float pane=whole*(1.-smoothstep(-aa,aa,border));
    float casement=whole*(1.-smoothstep(.024-aa,.024+aa,border));
    float sill=band(delta.y+opening.y+.033,.008,aa)*step(frame.x,.042);
    float reveal=1.-smoothstep(-.045-aa,-.002+aa,max(frame.x,delta.y-opening.y));
    float shade=.71+.51*fract(seed*4.49+bay*11.);
    vec3 glass=mix(vec3(.112,.15,.149),vec3(.429,.531,.586),smoothstep(.469,.777,b.y));
    glass*=shade*(.67+.33*reveal);
    float blinds=step(b.y,.72)*step(.66,bay)*(1.-door)*house;
    glass=mix(glass,vec3(.644,.622,.548),blinds*(.39+.077*cos(b.y*142.)*detail));
    float mullion=max(band(delta.x,.008,pixel.x),band(delta.y,.009,pixel.y));
    glass=mix(glass,vec3(.855,.868,.835),.76*detail*mullion);
    vec3 wood=accent*(.704+.175*smoothstep(-.23,.30,delta.y));
    float inset=max(abs(delta.x)-.087,abs(delta.y-.123)-.106);
    wood=mix(wood,glass,1.-smoothstep(-aa,aa,inset));
    float knob=length(delta-vec2(.076,-.024));
    wood+=.47*detail*(1.-smoothstep(.008,.016,knob));
    vec3 trim=mix(vec3(.85,.824,.748),vec3(.951,.948,.911),seed);
    vec3 color=mix(paint,trim,casement*detail);
    color=mix(color,mix(glass,wood,door),pane*visibility);
    color*=f.z*(1.-sill*(1.-door)*detail*whole*.291);
    gl_FragColor=vec4(aerial(mix(color*vec3(.28,.44,.54),color,natural),1.),1.);
  }`
