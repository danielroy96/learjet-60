import {clamp,clock,fmt,local,END,sample} from './data.js'
import {casesFor,options,shortNames} from './drift.js'
import {fromRoad,observer,observers,roadSpeeds,roadStart,sightline} from './observer.js'
import {$,btn,icon,kv,group,link,warn} from './ui.js'

const when=(s,t)=>clock(t,s.utc,true)
const zone=s=>s.utc?'UTC':'EST'
const mapPoint=p=>local(p.lat,p.lon).map(k=>Math.round(k*1000))
const colour='#7df0f2'
const guide=(id,label)=>kv(label,'<output id="road-'+id+'"></output>')
export const roadLink=()=>`<button class="select-row road-open" data-action="roadside">${icon('Eye',16)} Roadside replay · last 8 s ${icon('ChevronRight',14)}</button>`
export function roadViews(s,flat){
 $('.view').innerHTML=`<div class="road-views">
   <button class="model-badge" data-close="true">${icon('ChevronLeft',14)} Site</button>
   ${flat?'':group([[0,'Fixed'],[1,'Track jet']],'road-track',Number(s.trackJet))}
   ${flat?'':`<button class="model-badge" data-action="roadLocate" aria-pressed="${s.locateJet}" aria-label="Locate aircraft" title="Show brackets around the jet at a distance">${icon('Crosshair',15)}</button>`}
 </div>`+(flat?'<button class="model-badge flat-note" data-action="planInfo">2D · WebGL unavailable</button>':'')
 $('.legend').innerHTML=flat?'<span>Blue · Observer</span><span>Gold · Aircraft</span>':
  `<span>${icon('Eye',13)} Simulated view · ${s.south?'South':'North'} </span><span id="road-fov"></span>`
 $('.tools').innerHTML=`<span class="north" hidden></span>
  <div class="zoom">${btn('in','Plus','Zoom in')+btn('out','Minus','Zoom out')}</div>
  ${btn('reset','Scan','Reset view')+btn('expand',document.body.classList.contains('expanded')?'Minimize':'Maximize','Toggle wide view')}`
}

function roadMap(s,d){
 const lens=observer(s)
 const pts=[sample(d.rows,roadStart),...d.rows.filter(p=>p.t>roadStart)].map(mapPoint).join(' ')
 return `<svg viewBox="-164 -264 1230 528" class="road-map" role="img" aria-label="North-up map of the two virtual observers, aircraft ground track, and the reported impact coordinates">
  <image href="./terrain/approach.webp" x="-12500" y="-12000" width="16000" height="16000" preserveAspectRatio="none" opacity=".7"/>
  <polyline points="${pts}" stroke="#172835" stroke-width="20" fill="none"/>
  <polyline points="${pts}" stroke="#ffbe62" stroke-width="10" fill="none"/>
  <line id="road-sight" x1="${lens.x*1000}" y1="${lens.z*1000}" x2="0" y2="0" stroke="${colour}" stroke-width="9" stroke-dasharray="19 14"/>
  <circle cx="0" cy="0" r="16" fill="#f47e6a" stroke="#192139" stroke-width="7"/>
  ${observers.map(o=>`<circle cx="${o.x*1000}" cy="${o.z*1000}" r="${o===lens?22:15}" fill="${o===lens?colour:'#adbfcc'}" stroke="#17222e" stroke-width="8"/>`).join('')}
  <path d="M-121 -132l20 -58 20 58 -20 -10Z" fill="white"/>
  <text x="-120" y="-71">N</text>
  <g id="road-aircraft"><path d="M0 -36L24 25 0 16 -24 25Z" fill="#ffc266" stroke="#142132" stroke-width="9"/></g>
 </svg>`
}

export function roadPanel(s,d){
 const flat=$('#scene').classList.contains('is-plan')
 const inView=casesFor(s,d).filter(a=>a.release>=roadStart&&a.release<=END).sort((a,b)=>a.release-b.release||a.id-b.id)
 $('aside').innerHTML=`<div class="scroll-pad road-panel">
  <div class="section-title">${icon('MapPin',18)}<h2>South Military Trail</h2></div>
  <p>Greenacres · 1 November 2026</p>
  ${group([[0,'150 m north'],[1,'160 m south']],'road-south',Number(s.south))}
  ${roadMap(s,d)}
  <div class="road-key"><span>Eye</span><span>Track</span><span>Impact site</span></div>
  <h3>Observer on west sidewalk</h3>
  ${guide('distance','Slant range')+guide('bearing','True bearing')+guide('elevation','Elevation angle')+guide('height','Height above site')}
  <p id="road-accuracy"></p>
  ${flat?'':`<button class="check-row" data-action="roadRoll" aria-pressed="${s.roll}">Modelled bank<i class="switch ${s.roll?'on':''}"></i></button>
   <button class="text-link" data-action="attitude">How is attitude estimated? ${icon('Info',14)}</button>
   <p>Eye height is fixed at 1.70 m above the sidewalk. Drag to change viewing direction. The tracking lens follows the aircraft. Both views retain the same aircraft dimensions. Brackets identify the aircraft at long range.</p>`}
  ${warn('The last archived position was about 122 m above the site elevation. Its horizontal containment radius was unknown. The replay ends at that position.')}
  <button class="text-link" data-study="gap">Examine the final gap ${icon('ArrowRight',14)}</button>
  ${inView.length?`<h3>Modelled separations · ${zone(s)}</h3>
   <p>${options.find(([k])=>s.run===k)[1]}. Estimated times depend on the selected model. Individual fragments may be below display resolution.</p>
   ${inView.map(a=>`<button class="select-row piece-row" data-road-time="${a.release}"><i>${a.id}</i><span>${shortNames[a.id-1]}</span><time>${when(s,a.release)}</time></button>`).join('')}`:''}
  <button class="text-link" data-action="roadParts">All eight on the timeline ${icon('ArrowRight',14)}</button>
  <h3>About this view</h3>
  <p>The two viewpoints are simulated. The terrain, structures, and vehicles represent earlier surveys. Visibility, aircraft attitude, and traffic conditions at the time of the accident could not be determined.</p>
  ${link('https://github.com/danielroy96/learjet-60/blob/main/docs/observer.md','Reconstruction method')}<br>
  <button class="text-link" data-close="true">Return to the impact site ${icon('ArrowRight',14)}</button>
 </div>`
}
export function roadBar(s,d){
 const b=$('#roadbar')
 b.hidden=!fromRoad(s)
 if(b.hidden){b.replaceChildren();return}
 const ticks=d.rows.filter(p=>p.t>=roadStart).map(p=>`<i style="left:${(p.t-roadStart)*12.5}%"></i>`).join('')
 b.innerHTML=`<div class="road-title"><b>Final 8 seconds</b><span id="road-phase"></span>
  <button data-action="roadZone" title="Switch between local and UTC"><time id="road-clock"></time> ${zone(s)} ${icon('ChevronDown',12)}</button></div>
  <div class="road-scrub">
   <div class="road-ticks">${ticks}</div>
   <input type="range" id="road-time" min="0" max="800" step="1" value="${Math.round(100*(s.t-roadStart))}" aria-label="Final eight seconds of archived flight">
   <div class="road-ruler">${[8,6,4,2,0].map(i=>`<button data-road-time="${END-i}">${i?'−'+i+' s':'Last fix'}</button>`).join('')}</div>
  </div>
  <div class="road-player">
   ${btn('roadBack','SkipBack','Previous fix')}
   <button id="road-play" data-action="roadPlay"></button>
   ${btn('roadNext','SkipForward','Next fix')}
   <label class="speed-control"><select id="road-speed" aria-label="Road replay speed">${roadSpeeds.map(v=>`<option value="${v}" ${s.speed===v?'selected':''}>${v}×</option>`).join('')}</select>${icon('ChevronDown',12)}</label>
   <div class="road-switch">${group([[0,'North'],[1,'South']],'road-south',Number(s.south))}</div>
   <button class="cut-return" data-action="roadFlight" aria-label="Open this time in Flight replay" title="Open this time in Flight replay">${icon('Route',15)}<span>Flight replay</span></button>
  </div>`
}
export function roadTelemetry(s,d){
 const p=sample(d.rows,s.t)
 const {x,z,y,bearing,range,elevation}=sightline(s,p)
 const stamp=when(s,s.t)
 const slider=$('#road-time')
 const tick=clamp(Math.round((s.t-roadStart)*100),0,800)
 if(slider.valueAsNumber!==tick)slider.value=tick
 slider.style.setProperty('--played',tick/8+'%')
 slider.setAttribute('aria-valuetext',stamp+' '+zone(s))
 const set=(key,value)=>{
  const el=$('#road-'+key)
  if(el.textContent!==value)el.textContent=value
 }
 set('clock',stamp)
 set('phase',s.t>=END?'Last fix':p.exact?'ADS-B fix':'Interpolated')
 set('distance',fmt(range*1000)+' m')
 set('bearing',fmt(bearing,1)+'°')
 set('elevation',fmt(elevation,1)+'°')
 set('height',fmt(y*1000)+' m · '+fmt(y/.0003048)+' ft')
 set('accuracy',(p.exact?'Archived position':'Interpolated between fixes '+fmt(p.gap,2)+' s apart')+' · '+(p.nic===0?'NIC 0, containment unknown':'NIC '+p.nic))
 $('#road-sight').setAttribute('x2',x*1000)
 $('#road-sight').setAttribute('y2',z*1000)
 $('#road-aircraft').setAttribute('transform',`translate(${x*1000} ${z*1000}) rotate(${p.track})`)
 const play=$('#road-play'),mode=s.playing?'Pause':s.t>=END?'Replay':'Play'
 if(play.dataset.mode!==mode){
  play.dataset.mode=mode
  play.innerHTML=icon(s.playing?'Pause':mode==='Replay'?'RotateCcw':'Play',17)
  play.setAttribute('aria-label',mode+' roadside view')
  play.title=mode+' roadside view'
 }
 $('#roadbar [data-action="roadBack"]').disabled=s.t<=roadStart
 $('#roadbar [data-action="roadNext"]').disabled=s.t>=END
}
