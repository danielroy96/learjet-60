import * as T from 'three'

// Ambient contact darkening under the observed outlines and canopy clusters.
// It is independent of sunlight. Directional shadows are already present in
// the aerial photos, whose lighting differs from conditions on November 1.
export function contactField([west,north,east,south],size=2048){
  const values=new Uint8Array(size*size)
  const sx=size/(east-west),sz=size/(south-north)
  function shade(x,z,radius,amount){
    const cx=(x-west)*sx-.5,cy=(z-north)*sz-.5
    const rx=radius*sx,rz=radius*sz
    const x0=Math.max(0,Math.ceil(cx-rx)),x1=Math.min(size-1,Math.floor(cx+rx))
    const y0=Math.max(0,Math.ceil(cy-rz)),y1=Math.min(size-1,Math.floor(cy+rz))
    for(let j=y0;j<=y1;j++){
      const dy=(j-cy)/rz
      for(let i=x0;i<=x1;i++){
        const dx=(i-cx)/rx,u=1-dx*dx-dy*dy
        if(u<=0)continue
        const index=j*size+i,v=amount*u*u
        if(v>values[index])values[index]=v
      }
    }
  }
  function wall(x,z,xe,ze){
    const count=Math.ceil(Math.hypot((xe-x)*sx,(ze-z)*sz)*1.5)
    for(let i=0;i<count;i++){
      const u=i/count
      shade(x+u*(xe-x),z+u*(ze-z),.0021,123)
    }
  }
  function plant(x,z,r,palm){
    shade(x,z,.00141,87)
    shade(x,z,r*1.71,palm?29:49)
  }
  function texture(){
    const t=new T.DataTexture(values,size,size,T.RedFormat)
    t.generateMipmaps=true
    t.minFilter=T.LinearMipmapLinearFilter
    t.magFilter=T.LinearFilter
    t.needsUpdate=true
    return t
  }
  return {wall,plant,texture}
}

