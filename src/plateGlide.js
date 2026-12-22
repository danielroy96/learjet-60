import {$,$$,icon,link} from './ui.js'
import {clock,fmt,parts,clamp} from './data.js'
import {mapFrame} from './comparePaths.js'
import {positionAt,liftPhase} from './drift.js'
const method='https://github.com/danielroy96/learjet-60/blob/main/docs/plate-glide.md'
const examples=[
 ['plate120','Square · 120 s','#7be3ec','none'],
 ['plateDrag','Same piece · extra drag','#fc97bb','9 6'],
 ['plateAligned','Rectangle · aligned','#c1ed8b','2 6']
]
export const plateModels=[['li','Li et al.'],['square','Square'],['rectangle','Rectangle']]
export const loadCaps=[5,15,32,100]
export const rules=['original','higherRatio','higherBeta','both']
export function plateCases(s,file){
 return ['crest','later'].map(launch=>file.cases.find(c=>c.launch===launch&&c.model===s.plateModel&&c.rule===s.plateRule&&c.cap===s.plateLoad))
}
export function pathsForGroup(file,id){
 return examples.map(([key,label,color,dash])=>({key,label,color,dash,p:file[key].find(p=>p.id===id)}))
}
export function plateCard(){
 return `<details class="limits-check" id="plate-test">
 <summary>Could a piece have stayed edge-on to the airflow?</summary>
 <p><b>Its orientation could change the landing by kilometres.</b> Try three ways the same elevator group could have reached the ground if it broke free at the top of the climb. The shapes stand in for broken surfaces. No public record tracks the pieces in flight.</p>
 <div class="pair-tools">
  <h3>Early release · three assumptions</h3>
  <div data-control="plate-group"></div>
 </div>
 <div class="pair-grid">
  <section class="pair-left">
   <div class="pair-map"><svg id="plate-map" role="img" viewBox="0 0 700 530"></svg><small>USGS / USDA · NAIP</small></div>
   <div class="pair-legend"><span>Release</span><span>Recovery marker</span><span>Model position</span></div>
   <label for="plate-seek">Time after release <output id="plate-time"></output></label>
   <span data-control="plate-seek"></span>
   <div class="plate-stops"></div>
  </section>
  <section id="plate-examples"></section>
 </div>
 <p id="plate-story"></p>
 <p class="fine">Each square plate tumbles for 15 s, glides for 120 s and tumbles again. The rectangle stays aligned with the airflow before and after up to 165 s of lift. We impose these attitudes. Whether either fragment could hold the required angle is unknown. The faint lines show the remaining paths.</p>
 <h3>How much lift would the two groups need?</h3>
 <p>We tried both release times with the same choices of mass, angle and direction. The pieces tumble outside the glide. In this test the angle of attack controls both lift and drag, so we can’t pick the two forces independently.</p>
 <div class="plate-controls">
  <div>Lift and drag model <div data-control="plate-model"></div></div>
  <div>Mass per face area up to · kg/m² <div data-control="plate-load"></div></div>
  <div>Maximum lift / drag <div data-control="plate-ratio"></div></div>
  <div>Maximum β · kg/m² <div data-control="plate-beta"></div></div>
 </div>
 <p class="fine">β is mass divided by effective drag area. Higher values let a piece keep more speed. A cap of 300 matches the earlier test. It is a choice in the model. The three sets of coefficients come from plate studies at other scales and speeds.</p>
 <div id="plate-results"></div>
 <p id="plate-conclusion" aria-live="polite"></p>
 <p class="fine">Best miss is the closest landing with up to 165 s of lift. The last column gives the shortest tested glide to come within 500 m, allowing longer flights too. Those can be different paths. The threshold compares assumptions and carries no probability.</p>
 <p>Refitting the glide can offset even the extra drag shown above. Landing close after choosing several settings to match a known location gives little evidence about how the piece actually flew. A later release in the original model can reach both locations with drag and gravity alone.</p>
 <button class="text-link" data-study="duration">Compare flights with constant β ${icon('ArrowRight',14)}</button>
 <p class="fine">${link(method,'Plate experiments and limits')} · ${link('./data/plate-glide.json','Results')} · ${link('./data/plate-replay.json','Replay trajectories')}</p>
 </details>`
}

const active=(el,v)=>{el.classList.toggle('active',v);el.setAttribute('aria-pressed',v)}
function drawExamples(s,d,slider){
 const cases=pathsForGroup(d['plate-replay'],s.plateGroup)
 const map=$('#plate-map')
 const {x,y,px,image}=mapFrame(s.plateGroup,false,d.bounds.area)
 const origin=cases[0].p.path[0],t0=cases[0].p.release
 const last=Math.max(...cases.map(({p})=>p.fall))
 const site=parts[s.plateGroup-1]
 const point=([,east,north])=>x(east).toFixed(2)+','+y(north).toFixed(2)
 const path=p=>p.map(point).join(' ')
 const zone=s.utc?'UTC':'EST'
 const center=[0,site.x*1000,-site.z*1000]
 const distance=2000*px
 slider.max=last
 map.setAttribute('aria-label','Three paths for group '+s.plateGroup+' from the climb high. North up. The white ring marks the approximate recovery site.')
 map.innerHTML=`<image href="${image.href}" x="${image.x}" y="${image.y}" width="${image.w}" height="${image.h}" preserveAspectRatio="none" opacity=".53"/>
    ${cases.map(({key,color,dash,p})=>`<g stroke="${color}" stroke-dasharray="${dash}" fill="none" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">
     <polyline opacity=".28" points="${path(p.path)}"/><polyline id="plate-line-${key}"/>
    </g>`).join('')}
    <g transform="translate(${point(origin)})"><circle r="10" fill="#ffb555" stroke="#16202e" stroke-width="3"/><text x="-23" y="-23">Release</text></g>
    <g transform="translate(${point(center)})"><circle r="16" stroke="white" stroke-width="3" fill="none"/><text y="48" text-anchor="middle">Group ${s.plateGroup}</text></g>
    ${cases.map(({key,color},i)=>`<circle id="plate-at-${key}" r="${10-2*i}" fill="${color}" stroke="#0a172a" stroke-width="2"/>`).join('')}
    <g transform="translate(34,478)"><path d="M0,-6v12m0,-6h${distance}m0,-6v12" stroke="white" stroke-width="3"/><text y="-12">2 km</text></g>
    <g transform="translate(660,40)"><path d="M0,-23 L-11,9 0,4 11,9Z" fill="#fff"/><text text-anchor="middle" y="35">N</text></g>`
 $('#plate-examples').innerHTML=cases.map(({key,label,color,p})=>`
  <div class="pair-case" style="--trial:${color}">
   <div class="pair-label"><b>${label}</b><time id="plate-phase-${key}"></time></div>
   <div class="pair-reading"><span id="plate-high-${key}"></span><strong>${fmt(p.miss)} m miss</strong></div>
   <div class="pair-meta">Glide · ${fmt(p.angle,3)}° · L/D ${fmt(p.ratio,2)} · β ${fmt(p.glideBeta)} kg/m²</div>
   <div class="pair-actions">
    <button data-plate-run="${key}" data-lift-replay="${p.id}">${icon('Play',12)} Watch in 3D</button>
    <button data-sim="${p.id}" data-run="${key}">Landing ${icon('ArrowRight',13)}</button>
   </div>
  </div>`).join('')
 const [square,drag,aligned]=cases.map(c=>c.p)
 $('#plate-story').innerHTML=`The fitted square plate weighs ${fmt(square.sigma)} kg per square metre. Its angle of attack during the glide is only <b>${fmt(square.angle,3)}°</b>. Raising the drag coefficient by 0.005 at that same angle, without refitting, moves the landing <b>${fmt(Math.hypot(square.east-drag.east,square.north-drag.north))} m</b>. The rectangle is a separate fit at ${fmt(aligned.sigma,1)} kg/m² with a 2 to 1 aspect ratio.`
 $('.plate-stops').innerHTML=[[0,'Release'],[15,'Lift starts'],[135,'120 s glide ends'],[last,'Landings']].map(([dt,label])=>`<button data-plate-elapsed="${dt}">${label}</button>`).join('')
 function move(dt){
  const t=t0+dt
  const stamp=clock(t,s.utc,true)+' '+zone
  $('#plate-time').textContent='+'+fmt(dt,1)+' s · '+stamp
  slider.value=dt
  slider.setAttribute('aria-valuetext',fmt(dt,1)+' seconds after release, '+stamp)
  for(const b of $$('[data-plate-elapsed]'))active(b,Math.abs(+b.dataset.plateElapsed-dt)<.0005)
  for(const {key,p} of cases){
   const pos=positionAt(p,t),down=t>=p.touch-.00001
   $('#plate-at-'+key).setAttribute('transform','translate('+point(pos)+')')
   $('#plate-line-'+key).setAttribute('points',path(p.path.filter(q=>q[0]<pos[0]).concat([pos])))
   $('#plate-phase-'+key).textContent=down?'On ground':liftPhase(p,t)==='Gliding'?'Gliding':p.aligned?'Aligned':'Tumbling'
   $('#plate-high-'+key).textContent=down?'Landed':fmt(pos[3])+' m high'
  }
 }
 const change=dt=>{s.plateElapsed=dt>=last?null:dt;move(dt)}
 for(const b of $$('[data-plate-elapsed]'))b.onclick=()=>change(+b.dataset.plateElapsed)
 slider.oninput=()=>change(slider.valueAsNumber)
 change(clamp(s.plateElapsed??last,0,last))
}

export function bindPlate(s,d,ui){
 const file=d['plate-glide'],[beta,ratio]=file.rules[s.plateRule]
 const slider=ui.range('plate-seek','Time after release',{min:0,step:0.001})
 ui.choice('plate-group','Elevator group',[[1,'1 · Middle'],[5,'5 · Outboard']],s.plateGroup,value=>{
  s.plateGroup=value
  drawExamples(s,d,slider)
 })
 ui.choice('plate-model','Lift and drag model',plateModels,s.plateModel,value=>{s.plateModel=value;controls()})
 ui.choice('plate-load','Maximum mass per face area · kg/m²',loadCaps.map(v=>[v,String(v)]),s.plateLoad,value=>{s.plateLoad=value;controls()})
 ui.choice('plate-ratio','Maximum lift / drag',[[2,'2'],[5,'5']],ratio,value=>changeRule(file.rules[s.plateRule][0],value))
 ui.choice('plate-beta','Maximum β · kg/m²',[[300,'300'],['free','No cap']],beta??'free',value=>changeRule(value==='free'?null:value,file.rules[s.plateRule][1]))
 function changeRule(cap,next){
  s.plateRule=rules.find(key=>file.rules[key][0]===cap&&file.rules[key][1]===next)
  controls()
 }
 function controls(){
  const fits=plateCases(s,file)
  $('#plate-results').innerHTML=fits.map(({launch,pair,first})=>`<section>
   <div class="pair-label"><b>${launch==='crest'?'At the high point':'During the dive'}</b><time>${clock(file.times[launch],s.utc,true)} ${s.utc?'UTC':'EST'}</time></div>
   <div class="duration-metric duration-head"><span>Group</span><strong>Best miss</strong><small>Least lift time</small></div>
   ${pair.map((p,i)=>`<div class="duration-metric"><span>${p.id} · ${i?'Outer':'Middle'}</span><strong class="${p.miss<=file.radius?'pass':''}">${fmt(p.miss)} m</strong><small>${first[i]===0?'Drag only':fmt(first[i])+' s'}</small></div>`).join('')}
  </section>`).join('')
  const required=fits.map(c=>Math.max(...c.first))
  const tell=v=>v===0?'drag alone':fmt(v)+' s of lift'
  $('#plate-conclusion').innerHTML=`To get both groups within 500 m, the first sampled early fits need up to <b>${tell(required[0])}</b>. The later fits need up to <b>${tell(required[1])}</b>. We chose the later time using the recovery sites, which favours it in this comparison.`
 }
 controls()
 drawExamples(s,d,slider)
}
