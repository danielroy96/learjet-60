import * as T from 'three'

// A small, deterministic clump of leaves shared by all broadleaf crowns.
// RG carries premultiplied brightness and coverage. Its mip levels average
// each separately so gaps between individual leaves close at a distance.
export function leafSpray() {
  const size=256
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
        if(u*u+v*v>1||x<4||x>251||y<4||y>251)continue
        const i=2*(y*size+x)
        pixels[i]=Math.max(0,Math.min(255,value+v*31+(v>0?12:0)))
        pixels[i+1]=255
      }
    }
  }
  for(let i=0;i<57;i++){
    const angle=i*2.4,rx=Math.sqrt(random()),ry=Math.sqrt(random())
    const x=128+98*rx*Math.cos(angle),y=129+99*ry*Math.sin(angle)
    const shade=random()*65+64+42*y/size
    for(let k=0;k<16;k++){
      const a=angle+random()*3-1.5,d=random()*32
      const major=random()*8+3.5
      mark(x+Math.cos(a)*d,y+Math.sin(a)*d,a,major,major*(.33+.22*random()),shade+random()*96-48)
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
  const positions=[],normals=[],uv=[]
  const V=(x,y,z)=>new T.Vector3(x,y,z)
  if(palm){
    const count=close?20:10, segments=close?6:2
    for(let j=0;j<count;j++){
      const age=j/(count-1),theta=j*2.39996
      const c=Math.cos(theta),s=Math.sin(theta)
      function point(t,side){
        const width=(.159+.038*Math.sin(theta*2))*Math.sin(Math.PI*t)**.58
        const r=t*(.56+.43*Math.sin(age*2.33))
        const bend=.127*t*t+side*width
        const h=(.55-age*1.52)*t+(.344+.18*age)*Math.sin(t*Math.PI)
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
    // Interlocking, tilted leaf sprays cover the crown in three dimensions.
    // No planes track the camera. Scale the coarse layer for similar coverage.
    const count=close?105:10
    for(let i=0;i<count;i++){
      const y=1-2*(i+.5)/count,r=Math.sqrt(1-y*y),a=2.39996*i
      const axis=V(Math.cos(a)*r,y,Math.sin(a)*r)
      const u=axis.clone().cross(up).normalize().applyAxisAngle(axis,random()*Math.PI*2)
      const v=axis.clone().cross(u).normalize().applyAxisAngle(u,random()*1.83-.925)
      const h=close?.25+random()*.113:.93
      const w=close?h*(.93+.33*random()):.97
      const c=axis.clone().multiplyScalar(close?.47+.361*random():.225)
      for(const [x,z] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
        const p=c.clone().addScaledVector(u,w*x).addScaledVector(v,h*z)
        const n=axis.clone().multiplyScalar(.62).addScaledVector(p,.46).normalize()
        positions.push(...p.toArray())
        normals.push(...n.toArray())
        uv.push(.5+.5*x,.5+.5*z)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  if(palm)geo.computeVertexNormals()
  else geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  return geo
}

export function leafMaterial(uniforms,atmosphere,palm){
  return new T.ShaderMaterial({
    uniforms,
    defines:{PALM:palm?1:0},
    vertexShader:`
      uniform vec4 atlasRect;
      varying vec2 sampleUV;
      varying vec4 shade;
      varying vec2 blade;
      void main() {
        mat4 world=modelMatrix*instanceMatrix;
        vec2 center=world[3].xz;
        float seed=fract(dot(center,vec2(1823.7,9601.1)));
        vec3 shape=position;
        #if PALM
          shape.y+=position.y*.116*sin(seed*77.+position.x+position.z);
        #else
          shape.xz*=1.+.086*sin(seed*17.+dot(position,vec3(4.,3.,5.)));
          shape.xz+=.084*sin(seed*31.+3.*position.y)*position.y;
        #endif
        vec3 point=(world*vec4(shape,1.)).xyz;
        sampleUV=(mix(center,point.xz,.5)-atlasRect.xy)/atlasRect.zw;
        sampleUV.y=1.-sampleUV.y;
        vec3 n=normalize(mat3(world)*normal);
        float sun=dot(n,vec3(-.191,.739,.646));
        shade=vec4(.79+.31*sun+.143*position.y,seed,position.y,length(position));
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
      void main(){
        if(1./gl_FragCoord.w<.012)discard;
        float nearDetail=1.-smoothstep(.07,.48,1./gl_FragCoord.w);
        vec3 foliage=texture2D(localAtlas,sampleUV).rgb;
        float value;
        #if PALM
          float edge=abs(blade.y);
          float ribs=sin(154.*blade.x-5.*edge);
          float slit=.64+.34*ribs;
          if(edge>mix(.93,slit,nearDetail))discard;
          value=.86+.22*(1.-edge)+.095*ribs*nearDetail;
        #else
          vec2 leaf=texture2D(leaves,blade).rg;
          float edge=length((blade-.5)*2.);
          if(blade.x>=0.&&leaf.g<mix(.235,.428,nearDetail)+.79*smoothstep(.85,1.10,edge))discard;
          float diffuse=leaf.r/max(leaf.g,.36);
          value=(.22+1.40*diffuse)*mix(.52,1.12,smoothstep(.54,1.0,shade.w));
        #endif
        vec3 tone=mix(vec3(.126,.236,.107),vec3(.376,.443,.199),shade.y);
        vec3 color=mix(tone,clamp(foliage,vec3(.07),vec3(.39,.48,.315)),.39);
        color*=value*shade.x;
        if(blade.x<0.)color=vec3(.228,.185,.136)*shade.x;
        gl_FragColor=vec4(aerial(mix(color*vec3(.29,.49,.65),color,natural),1.),1.);
      }`,
    side:T.DoubleSide
  })
}
