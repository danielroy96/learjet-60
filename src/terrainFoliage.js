import * as T from 'three'

// A small, deterministic clump of leaves shared by all broadleaf crowns.
// RG carries premultiplied brightness and coverage. Its mip levels average
// each separately so gaps between individual leaves close at a distance.
export function leafSpray() {
  const size=512
  const pixels=new Uint8Array(size*size*2)
  let seed=1021
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  function mark(cx,cy,angle,a,b,value){
    const co=Math.cos(angle),si=Math.sin(angle)
    const w=Math.abs(co*a)+Math.abs(si*b),h=Math.abs(si*a)+Math.abs(co*b)
    for(let y=Math.max(0,Math.floor(cy-h));y<Math.min(size,cy+h);y++){
      for(let x=Math.max(0,Math.floor(cx-w));x<Math.min(size,cx+w);x++){
        const u=((x-cx)*co+(y-cy)*si)/a
        const v=((y-cy)*co-(x-cx)*si)/b
        if(Math.abs(v)>(1-u*u)*(1.12-.12*u)||Math.abs(u)>1||x<6||x>505||y<6||y>505)continue
        const i=2*(y*size+x)
        // A pale midrib, one half of the blade catching more light, and a darker foot.
        pixels[i]=Math.max(0,Math.min(255,value+v*22+(v>0?16:0)+(Math.abs(v)<.13?14:0)-18*Math.max(0,-u)))
        pixels[i+1]=255
      }
    }
  }
  // Twigs radiate from the middle and carry their leaves in alternating pairs.
  for(let i=0;i<92;i++){
    const angle=i*2.39996,from=30+128*Math.sqrt(random()),length=48+66*random()
    const lead=angle+random()*1.5-.75,curl=(random()-.5)*.012,shade=62+random()*78
    const inner=i<22?.12:1
    let x=256+from*Math.cos(angle)*inner,y=256+from*Math.sin(angle)*inner
    for(let d=0,k=0;d<length;d+=3.4,k++){
      const along=lead+curl*d,side=k%2?1:-1,major=(7.4+random()*4.4)*(1-.32*d/length)
      x+=3.4*Math.cos(along);y+=3.4*Math.sin(along)
      const a=along+side*(.62+.5*random()),off=3+major*.8
      mark(x+Math.cos(a)*off,y+Math.sin(a)*off,a,major,major*(.36+.14*random()),shade+random()*70-35+22*d/length)
    }
  }
  const texture=new T.DataTexture(pixels,size,size,T.RGFormat)
  texture.generateMipmaps=true
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.magFilter=T.LinearFilter
  texture.needsUpdate=true
  return texture
}

// Normalized local space. The instance transform supplies width and height
// from the survey. All branches, individual leaves and species are illustrative.
export function crownGeometry(close,palm){
  const positions=[],normals=[],uv=[],cover=[]
  const V=(x,y,z)=>new T.Vector3(x,y,z)
  if(palm){
    const count=close?20:10, segments=close?6:2
    for(let j=0;j<count;j++){
      const age=j/(count-1),theta=j*2.39996
      const c=Math.cos(theta),s=Math.sin(theta)
      function point(t,side){
        const width=(.159+.038*Math.sin(theta*2))*Math.sin(Math.PI*t)**.58
        const r=t*(.56+.43*Math.sin(age*2.33))*(1-.5*Math.max(0,1-age*4.5))
        const bend=.127*t*t+side*width
        // The youngest fronds stand almost upright.
        const young=Math.max(0,1-age*4.5)
        const h=((.55-age*1.52)*t+(.344+.18*age)*Math.sin(t*Math.PI))*(1-young)+.68*t*young
        positions.push(r*c+bend*s,h,r*s-bend*c)
        uv.push(t,side)
      }
      for(let k=0;k<segments;k++){
        const a=k/segments,b=(k+1)/segments
        point(a,-1);point(a,1);point(b,1)
        point(a,-1);point(b,1);point(b,-1)
      }
    }
  }else{
    let seed=421
    const random=()=> (seed=seed*16807%2147483647)/2147483647
    const up=V(0,1,0)
    // Short forked branches connect the shadows inside each crown to the
    // trunk. Skip this geometry in the coarse layer.
    function branch(start,end,r){
      const axis=end.clone().sub(start).normalize()
      const normal=axis.clone().cross(up).normalize()
      const tri=[0,1,2,0,2,3]
      for(let j=0;j<3;j++){
        for(const k of tri){
          const n=normal.clone().applyAxisAngle(axis,(j+(k===1||k===2?1:0))*Math.PI*2/3)
          const high=k>=2
          const p=(high?end:start).clone().addScaledVector(n,r*(high?.36:1.))
          positions.push(...p.toArray())
          normals.push(...n.toArray())
          uv.push(-1,0)
          cover.push(.3)
        }
      }
    }
    if(close){
      for(let j=0;j<8;j++){
        const a=j*2.4,r=.31+.21*random()
        const elbow=V(Math.cos(a)*r,.20*random()-.32,Math.sin(a)*r)
        branch(V(0,-.39-.16*random(),0),elbow,.043)
        branch(elbow,V(elbow.x*1.65,.42*random()-.18,elbow.z*1.65),.022)
      }
    }
    // Real crowns are clusters of foliage on separate limbs, with deep shade
    // between them. Interlocking, tilted leaf sprays cover seven such clusters.
    // No planes track the camera. The coarse layer keeps the same outline.
    const lobes=[[0,.40,0,.56],[.45,.12,.10,.47],[.05,.03,.48,.49],[-.42,.17,.24,.46],[-.36,.02,-.32,.48],[.13,.14,-.46,.47],[.05,-.20,.02,.50]]
    const inner=close?2:0,count=close?18:2
    lobes.forEach(([lx,ly,lz,size],k)=>{
      for(let i=-inner;i<count;i++){
        // Dark sprays through the middle close the gaps between the outer ones.
        const core=i<0,y=core?(i+1.5)*.6:1-2*(i+.5)/count,r=Math.sqrt(1-y*y),a=2.39996*(i+k*7)
        const axis=V(Math.cos(a)*r,y,Math.sin(a)*r)
        const spread=core?.05:close?.60+.30*random():.36
        const c=axis.clone().multiplyScalar(size*spread).add(V(lx,ly,lz))
        // Leave out sprays buried in a neighbouring cluster, and shade the rest by
        // how closely their neighbours press on them.
        let gap=9
        lobes.forEach(([x,y2,z,s],j)=>{if(j!==k)gap=Math.min(gap,Math.hypot(c.x-x,c.y-y2,c.z-z)/s)})
        if(close&&!core&&gap<.66)continue
        const open=core?0:close?Math.min(1,Math.max(0,(gap-.62)/.62)):.72
        const u=axis.clone().cross(up).normalize().applyAxisAngle(axis,random()*Math.PI*2)
        const v=axis.clone().cross(u).normalize().applyAxisAngle(u,random()*1.7-.85)
        const h=core?size*.84:close?size*(.46+random()*.17):size*1.02
        const w=close?h*(.93+.33*random()):size*1.06
        for(const [x,z] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
          const p=c.clone().addScaledVector(u,w*x).addScaledVector(v,h*z)
          const n=axis.clone().multiplyScalar(.85).addScaledVector(p,.35).normalize()
          positions.push(...p.toArray())
          normals.push(...n.toArray())
          uv.push(.5+.5*x,.5+.5*z)
          cover.push(open)
        }
      }
    })
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  if(palm)geo.computeVertexNormals()
  else{
    geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    geo.setAttribute('cover',new T.Float32BufferAttribute(cover,1))
  }
  return geo
}

// A crown is many layers deep. Its outline goes into the depth buffer first, so
// that only the leaves in front are lit. `outline` makes the material for that.
export function leafMaterial(uniforms,atmosphere,palm,outline=false){
  return new T.ShaderMaterial({
    uniforms,
    defines:{PALM:palm?1:0,OUTLINE:outline?1:0},
    colorWrite:!outline,depthWrite:outline,depthFunc:outline?T.LessEqualDepth:T.EqualDepth,
    vertexShader:`
      // Both passes must find exactly the same depth.
      invariant gl_Position;
      uniform vec4 atlasRect;
      varying vec2 sampleUV;
      varying vec4 shade;
      varying vec2 blade;
      #if !PALM
      attribute float cover;
      uniform float overcast;
      varying float airy;
      varying vec3 facing;
      #endif
      void main() {
        mat4 world=modelMatrix*instanceMatrix;
        vec2 center=world[3].xz;
        float seed=fract(dot(center,vec2(1823.7,9601.1)));
        vec3 shape=position;
        #if PALM
          shape.y+=position.y*.116*sin(seed*77.+position.x+position.z);
        #else
          // No two crowns share an outline: vary the lobes, the lean and the spread.
          shape*=1.+.13*sin(seed*17.+dot(position,vec3(2.6,1.9,3.1)))+.07*sin(seed*53.+dot(position,vec3(-4.7,3.3,4.1)));
          shape.xz+=.10*vec2(sin(seed*31.+3.*position.y),cos(seed*43.+2.*position.y))*position.y;
          shape.y*=.94+.16*fract(seed*7.3);
          airy=cover;
        #endif
        vec3 point=(world*vec4(shape,1.)).xyz;
        sampleUV=(mix(center,point.xz,.5)-atlasRect.xy)/atlasRect.zw;
        sampleUV.y=1.-sampleUV.y;
        vec3 n=normalize(mat3(world)*normal);
        float sun=dot(n,vec3(-.191,.739,.646));
        #if PALM
          shade=vec4(.79+.31*sun+.143*position.y,seed,position.y,length(position));
        #else
          // Under thick cloud the light comes evenly from above.
          sun=mix(sun,.30+.55*n.y,overcast);
          facing=normalize(n+vec3(0.,.9,0.));
          shade=vec4(.71+.40*sun+.17*position.y,seed,position.y,length(position));
        #endif
        blade=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader:`
      uniform sampler2D localAtlas;
      uniform sampler2D leaves;
      ${atmosphere}
      varying vec2 sampleUV;
      varying vec4 shade;
      varying vec2 blade;
      #if !PALM
      varying float airy;
      varying vec3 facing;
      #endif
      void main(){
        if(1./gl_FragCoord.w<.012)discard;
        float nearDetail=1.-smoothstep(.07,.48,1./gl_FragCoord.w);
        float value;
        #if PALM
          float edge=abs(blade.y);
          float ribs=sin(154.*blade.x-5.*edge);
          float slit=mix(.93,.64+.34*ribs,nearDetail);
          float kept=clamp((slit-edge)/max(fwidth(slit-edge),.02)+.5,0.,1.);
          if(kept<.06)discard;
          value=.86+.22*(1.-edge)+.095*ribs*nearDetail;
        #else
          vec2 leaf=texture2D(leaves,blade).rg;
          float edge=length((blade-.5)*2.);
          // Smoothed edges can sample just outside a spray, so branches lie well below zero.
          bool wood=blade.x<-.5;
          float cut=mix(.235,.428,nearDetail)+.79*smoothstep(.90,1.06,edge);
          float kept=wood?1.:clamp((leaf.g-cut)/max(fwidth(leaf.g),.08)+.5,0.,1.);
          if(kept<.06)discard;
          float diffuse=leaf.r/max(leaf.g,.36);
          value=(.24+1.36*diffuse)*mix(.40,1.10,airy)*mix(.62,1.08,smoothstep(.35,.95,shade.w));
        #endif
        #if OUTLINE
        gl_FragColor=vec4(kept);
        #else
        vec3 foliage=texture2D(localAtlas,sampleUV).rgb;
        vec3 tone=mix(vec3(.126,.236,.107),vec3(.376,.443,.199),shade.y);
        vec3 color=mix(tone,clamp(foliage,vec3(.07),vec3(.39,.48,.315)),.39);
        color*=value*shade.x;
        #if !PALM
        if(wood)color=vec3(.228,.185,.136)*shade.x;
        #endif
        color=mix(color*vec3(.29,.49,.65),color,natural);
        #if PALM
          gl_FragColor=vec4(aerial(color,1.),kept);
        #else
          // Leaves shade as one crown, not as the separate planes that carry them.
          gl_FragColor=vec4(aerial(color,1.,normalize(facing)),kept);
        #endif
        #endif
      }`,
    // Leaf edges cover part of a pixel. The canvas itself stays opaque there.
    alphaToCoverage:true,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.ZeroFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneFactor,
    side:T.DoubleSide
  })
}
