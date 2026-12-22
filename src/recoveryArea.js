import {parts,fmt,clock} from './data.js'
import {casesFor,options} from './drift.js'
import {icon,kv,link,sourceLink} from './ui.js'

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
export function areaPanel(s,d){
 const {p,h,a,show,close}=recoveryArea(s,d)
 const label=options.find(([key])=>key===s.run)[1]
 const bearing=d['recovery-check'].groups[p.id-1].bearingDeg
 return `<div class="scroll-pad area-panel">
  <div class="section-title">${icon('MapPinned',18)}<h2>Recovery area</h2><span class="type">Figure 4</span></div>
  <div class="area-parts" role="group" aria-label="Select recovery group">${parts.map(m=>'<button data-area="'+m.id+'" title="'+m.name+'" aria-label="'+m.id+' · '+m.name+'" aria-pressed="'+(s.part===m.id)+'">'+m.id+'</button>').join('')}</div>
  <h3>${p.id} · ${p.name}</h3><p>${p.detail}</p>
  <p>The white circle represents the printed map dot at this scale. The actual location uncertainty is unknown.</p>
  ${kv('Approx. position',p.lat.toFixed(3)+'° N, '+(-p.lon).toFixed(3)+'° W')+kv('From impact',fmt(p.mi,2)+' mi · '+fmt(bearing)+'° true')+kv('Elevation at dot',fmt(h.height,1)+' m NAVD88')+kv('Ground within 35 m',fmt(h.low,1)+'–'+fmt(h.high,1)+' m')}
  <h3>Compare with the simulation</h3>
  <p>${label} · Group ${p.id}</p>
  ${kv('Model release',clock(a.release,s.utc,true)+' '+(s.utc?'UTC':'EST'))+kv('Landing miss',fmt(a.miss)+' m')}
  ${close?'<button class="check-row" data-check="siteFit" aria-pressed="'+show+'">Show projected landing<i class="switch '+(show?'on':'')+'"></i></button>':'<p>This landing falls beyond the close-up. Open the part map to compare.</p>'}
  ${show?'<p>The cyan marker is the horizontal result of a fall to the impact-site elevation. It is drawn on this terrain for comparison. The calculation omits collisions with buildings and vegetation.</p>':''}
  <button class="text-link" data-map-trial="${p.id}" data-landing="1">Open the part map ${icon('Map',14)}</button><br>
  <button class="text-link" data-area-release="${p.id}">Go to release in replay ${icon('ArrowRight',14)}</button>
  <details><summary>Survey and limits</summary>
   <p>The 2026 county photos and 2025 USGS elevations predate the accident. NAVD88 is the survey height reference. Terrain is at true scale. Roofs use laser returns with ${p.id===1?'boundaries estimated from the photo':'county footprint polygons'}. Tree shapes and façades are illustrative. Heights around the approximate dot describe bare ground. They cannot identify a roof, tree or parcel where a piece was recovered.</p>
   ${link('https://github.com/danielroy96/learjet-60/blob/main/docs/terrain.md','Terrain method')}<br>${sourceLink('official','NTSB report and map')}
  </details>
  <button class="text-link" data-close="false">${icon('ChevronLeft',14)} All recovery locations</button>
 </div>`
}

