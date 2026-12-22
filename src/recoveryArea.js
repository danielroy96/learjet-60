import {parts} from './data.js'
import {casesFor} from './drift.js'

// The photo and elevation frames are aligned to the registered dot, except
// for 7 (shares 6's frame) and 8 (inside the original impact-site survey).
export const outerTiles=parts.slice(0,6).map(p=>({
 id:p.id,box:[p.x-.25,p.z-.25,p.x+.25,p.z+.25],count:251,span:.95,order:-11
}))
export const surroundTiles=parts.slice(0,6).map(p=>({
 id:p.id,box:[p.x-.8,p.z-.8,p.x+.8,p.z+.8],count:49,grid:'district',span:2.4,order:-14.5,context:true
}))
export const focused=s=>s.page==='site'&&s.area&&!s.close
export function recoveryArea(s,d){
 const p=parts[s.part-1],meta=d['recovery-height']
 const h=meta.locations[s.part]
 const a=casesFor(s,d)[s.part-1]
 const [,east,north]=a.path.at(-1)
 const x=east/1000,z=-north/1000
 const frame=outerTiles[h.frame-1]
 const close=frame?Math.abs(x-parts[h.frame-1].x)<.2&&Math.abs(z-parts[h.frame-1].z)<.2:
  x> -1&&x<.45&&Math.abs(z)<.73
 const show=close&&s.siteFit
 const elevation=(h.height-meta.site)*.001
 return {p,h,a,x,z,frame,show,close,elevation,radius:meta.radius*.001}
}
