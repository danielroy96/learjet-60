import {clock,END,clamp,fmt,local,ORIGIN,parts,sample} from './data.js'
import {seconds,positionAt} from './drift.js'
import {$,$$,icon} from './ui.js'

// Fit one group at a time. The two scenarios at the crest have identical
// release positions. The drag-only fit for either group hits the beta cap.
const trials=[
 ['earlyPair','High point · no glide','#ff94b4','0'],
 ['latePair','Descent · no glide','#68e3ec','8 5'],
 ['glide15','High point · long glide','#b7f68e','2 5']
]
const W=700,H=530
export function mapFrame(id,zoom,bounds,extent){
 const site=parts[id-1]
 const width=zoom?1000:extent?.width??14200
 const px=W/width
 const left=zoom?site.x*1000-width/2:extent?.left??-10600
 const top=zoom?-site.z*1000+H/(2*px):extent?.top??9770
 const x=e=>(e-left)*px,y=n=>(top-n)*px
 // NAIP export uses Web Mercator. Register to the local tangent grid at
 // the middle of this view so the small zoom does not inherit an edge offset.
 const [west,south,east,north]=bounds
 const rad=Math.PI/180,merc=lat=>Math.asinh(Math.tan(lat*rad))
 const mid=ORIGIN[0]+(top-H/(2*px))/110798
 const scale=px*110798*Math.cos(mid*rad)/rad
 const image={x:x((west-ORIGIN[1])*99584),y:H/2+(merc(mid)-merc(north))*scale,
  w:(east-west)*99584*px,h:(merc(north)-merc(south))*scale}
 const href=zoom?'./maps/recovery-'+id+'.jpg':'./maps/area.webp'
 return {x,y,px,image:zoom?{x:0,y:0,w:W,h:H,href}:{...image,href}}
}
export function comparisonCases(pair,id){
 return trials.map(([key,title,color,dash])=>({
  key,title,color,dash,p:pair[key].find(row=>row.id===id)
 }))
}
export function comparisonTime(cases,time){
 const start=cases[0].p.release,end=Math.max(...cases.map(({p})=>p.touch))
 return {start,end,t:time==null?end:clamp(time,start,end)}
}
export function comparisonCard(){
 return `<div class="pair-display">
  <div class="pair-tools">
   <h3>Three paths to the same recovery site</h3>
   <div data-control="match"></div>
  </div>
  <div class="pair-grid">
   <div class="pair-left">
    <div class="pair-map">
     <svg id="pair-plot" role="img" viewBox="0 0 ${W} ${H}"></svg>
     <small>USGS / USDA · NAIP</small>
    </div>
    <div class="pair-legend"><span>Jet track</span><span>Recovery point</span><span>Modelled position</span><button id="pair-zoom"></button></div>
    <small id="pair-detail" hidden>White circle ≈ 35 m radius, the size of the printed dot. The high point release without a glide lands outside this area. Aerial imagery is for reference.</small>
    <label for="pair-seek">Compare at the same time <output id="pair-clock"></output></label>
    <span data-control="pair-seek"></span>
    <div class="pair-jumps"></div>
   </div>
   <div id="pair-summary"></div>
  </div>
  <p class="fine">Drag the slider to see where each path would be at the same moment. A miss is the distance from the landing to the approximate recovery point. Group 1 is the middle section. Group 5 is two outboard pieces found together.</p>
 </div>`
}

const fixPoint=({lat,lon})=>{
 const [x,z]=local(lat,lon)
 return [0,x*1000,-z*1000]
}
export function bindComparison(s,d,ui){
 const bounds=d.bounds.area
 const slider=ui.range('pair-seek','Compare at the same time',{step:0.001})
 const plot=$('#pair-plot'),zoom=$('#pair-zoom')
 ui.choice('match','Recovery group',[[1,'1 · Middle'],[5,'5 · Outboard']],s.pairGroup,value=>{s.pairGroup=value;draw()})
 const zone=s.utc?'UTC':'EST'
 const exact=t=>clock(t,s.utc,true)+' '+zone
 function draw(){
  const id=s.pairGroup,site=parts[id-1]
  const cases=comparisonCases(d.elevator.pair,id)
  const {start,end,t}=comparisonTime(cases,s.pairTime)
  const dive=cases[1].p.release
  const {x,y,px,image}=mapFrame(id,s.pairZoom,bounds)
  const point=([,e,n])=>x(e).toFixed(2)+','+y(n).toFixed(2)
  const plane=time=>fixPoint(sample(d.rows,time))
  const track=d.rows.filter(q=>q.t>=start).map(fixPoint)
  const path=data=>data.map(point).join(' ')
  const atStart=cases[0].p.path[0],atDive=cases[1].p.path[0]
  const scale=s.pairZoom?100:2000
  const marker=(p,title,dx,dy,anchor='start')=>`<g transform="translate(${point(p)})"><circle r="8" fill="#121b27" stroke="#ffbd65" stroke-width="3"/><text x="${dx}" y="${dy}" text-anchor="${anchor}">${title}</text></g>`
  slider.min=start;slider.max=end;slider.value=t
  zoom.innerHTML=icon(s.pairZoom?'Minus':'Plus',15)+(s.pairZoom?'Full paths':'Zoom to site')
  $('#pair-detail').hidden=!s.pairZoom
  zoom.onclick=()=>{s.pairZoom=!s.pairZoom;draw()}
  plot.setAttribute('aria-label','North up. Three modelled landing paths for '+site.name+'. Landing errors are listed alongside.')
  plot.innerHTML=`<image href="${image.href}" x="${image.x}" y="${image.y}" width="${image.w}" height="${image.h}" preserveAspectRatio="none" opacity=".48"/>
   <polyline points="${path(track)}" fill="none" stroke="#ffbd65" stroke-width="3"/>
   ${cases.map(({key,p,color,dash})=>`<g stroke="${color}" fill="none" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="${dash}">
    <polyline opacity=".25" points="${path(p.path)}"/>
    <polyline id="trail-${key}"/></g>`).join('')}
   ${s.pairZoom?'':marker(atStart,'High point',-25,-22)+marker(atDive,'Later release',-16,26,'end')}
   <g transform="translate(${x(site.x*1000)},${y(-site.z*1000)})">
    <circle r="${s.pairZoom?35*px:16}" fill="#101721" fill-opacity=".32" stroke="#fff" stroke-width="2.5"/>
    <path d="M-6,0H6 M0,-6V6" stroke="#fff" stroke-width="2.5"/>
    <text text-anchor="middle" y="${s.pairZoom?52:43}">${id} · ${id===1?'Middle':'Outboard'}</text>
   </g>
   <g id="pair-jet"><circle r="9" fill="#ffbd65" stroke="#181e29" stroke-width="3"/></g>
   ${cases.map(({key,color})=>`<circle id="dot-${key}" stroke="#101522" stroke-width="3" fill="${color}" r="7.3"/>`).join('')}
   <g class="pair-scale" transform="translate(25,490)">
    <path d="M0,-6 v12 m0,-6 h${scale*px} m0,-6 v12" fill="none" stroke="white" stroke-width="3"/><text y="-15">${s.pairZoom?'100 m':'2 km'}</text>
   </g>
   <g transform="translate(662,38)"><path d="M0,-20 L-10,8 L0,4 L10,8Z" fill="white"/><text y="32" text-anchor="middle">N</text></g>`
  $('.pair-jumps').innerHTML=[[start,'High point'],[dive,'Later release'],[END,'Last fix'],[end,'Landings']].map(([q,label])=>
   `<button data-pair-jump="${q}" title="${exact(q)}">${label}</button>`).join('')
  $('#pair-summary').innerHTML=cases.map(({key,p,title,color})=>`<div class="pair-case" style="--trial:${color}">
   <div class="pair-label"><b>${title}</b><time title="Model release">${exact(p.release)}</time></div>
   <div class="pair-reading"><span id="at-${key}"></span><strong>${fmt(p.miss)} m miss</strong></div>
   <div class="pair-meta">Time aloft · ${seconds(p.touch-p.release)}</div>
   <div class="pair-actions"><button data-case="${key}" data-case-watch="${id}">${icon('Play',12)}Watch release</button>
    <button data-sim="${id}" data-run="${key}">3D landing ${icon('ArrowRight',13)}</button></div></div>`).join('')
  function move(time){
   $('#pair-clock').textContent=exact(time)
   slider.value=time
   slider.setAttribute('aria-valuetext',exact(time))
   const jet=$('#pair-jet')
   jet.setAttribute('visibility',time>END?'hidden':'visible')
   if(time<=END)jet.setAttribute('transform','translate('+point(plane(time))+')')
   $$('[data-pair-jump]').forEach(b=>b.classList.toggle('active',Math.abs(+b.dataset.pairJump-time)<.001))
   for(const {key,p} of cases){
    const pos=positionAt(p,time),down=time>=p.touch
    const dot=$('#dot-'+key)
    dot.setAttribute('visibility',pos?'visible':'hidden')
    if(pos)dot.setAttribute('transform','translate('+point(pos)+')')
    const tail=pos?p.path.filter(q=>q[0]<pos[0]).concat([pos]):[]
    $('#trail-'+key).setAttribute('points',path(tail))
    $('#at-'+key).textContent=!pos?'On aircraft':down?'On ground':fmt(pos[3])+' m high'
   }
  }
  function change(time){
   s.pairTime=time===end?null:time
   move(time)
  }
  slider.oninput=()=>change(slider.valueAsNumber)
  $$('[data-pair-jump]').forEach(b=>b.onclick=()=>change(+b.dataset.pairJump))
  move(t)
 }
 draw()
}
