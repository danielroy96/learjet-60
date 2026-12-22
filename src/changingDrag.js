import {clock,fmt,clamp} from './data.js'
import {$,kv,link,icon} from './ui.js'

const repo='https://github.com/danielroy96/learjet-60/blob/main/docs/'
const laws=[['plate','Plate · 4.21× change'],['thinPlate','Thin plate · 3.32× change'],['free','Any tested change'],['fixed','Constant drag parameter']]
const modes=[['lowerDrag','Less drag'],['higherDrag','More drag'],['either','Either direction']]
const distance=v=>v<1000?fmt(v)+' m':fmt(v/1000,2)+' km'
const menu=(name,label,options)=>`<label>${label}<select id="drag-${name}">${options.map(([k,title])=>'<option value="'+k+'">'+title+'</option>').join('')}</select></label>`

export function dragStudy(s,d){
 const {bound:b,switch:w,mach}=d['changing-drag']
 const f=d['forecast-bound']
 const q=b.quick,t=b.crest.low,zone=s.utc?'UTC':'EST'
 const at=t=>clock(t,s.utc,true)
 const {trials,models}=mach
 const maxShift=Math.max(...models.map(m=>m.maxShiftFromFixedM))
 const ramp=d['changing-drag'].pressureRamp.rows.at(-1)
 const sample=w.trialSpec
 const p=w.trial[0],o=w.trial[1]
 return `<details id="drag-test">
 <summary>Could changing drag explain an earlier separation?</summary>
 <h3>Could the wind carry the outboard pieces far enough south?</h3>
 <p>Suppose they came off at the top of the climb at ${at(t)} ${zone}. The jet was travelling almost due east. To reach the outboard marker, a piece would have had to travel about 10.6 km east and 6.8 km south.</p>
 <div class="drag-intro">
  <div>
   <p>Consider just one component of that journey, along ${q.bearing}° true, eight degrees west of south. The jet’s speed in that direction was ${fmt(q.speed,2)} m/s. The most favourable wind anywhere in the hourly model was ${fmt(q.wind,2)} m/s. With drag alone, that component of the piece’s speed can never exceed the faster of those two.</p>
   <p class="fine">This short check lets the wind blow at its most favourable speed for the entire fall. A longer fall needs a separate calculation.</p>
  </div>
  <section class="drag-reach">
   <label class="slider">Assumed time aloft <output id="drag-minutes"></output><input id="drag-duration" type="range" min="1" max="10" value="10" step="1"></label>
   <div>Required along ${q.bearing}° <b>${fmt(q.required)} m</b></div><i></i>
   <div>Maximum possible <b id="drag-possible"></b></div><i id="drag-bar"></i>
   <p id="drag-short"></p>
  </section>
 </div>
 <h3>Let drag change as often as needed</h3>
 <p>We also allowed a much longer fall, until 19 UTC, and any variation in drag opposing motion through the air. The table shows minimum distances that the outboard group must still miss by. These limits hold throughout each release interval in <b>both</b> the hourly analysis and the 17 UTC forecast.</p>
 <div class="drag-bounds">
  ${f.tests.slice(1).map(row=>'<div><time>'+at(row.low)+' – '+at(row.high)+' '+zone+'</time><b>Over '+distance(row.radius)+'</b></div>').join('')}
 </div>
 <p class="fine">This calculation assumes the jet’s initial velocity, gravity and drag, a trajectory inside the weather grid and no movement after first contact. It allows no lift or sideways force. Both wind models can miss local gusts. A fragment that glides can land much closer even after an early release.</p>
 <div class="drag-links"><button class="text-link" data-study="glide">Try a sustained glide ${icon('ArrowRight',14)}</button><button class="text-link" data-study="forecast">Compare weather runs ${icon('ArrowRight',14)}</button></div>
 <h3>What if each piece changed orientation once?</h3>
 <p>Try changing how much area faces the airflow. When the effective drag area decreases, mass per drag area (β) increases. Each group can change at a different time. Both start together. We measure the larger of the two distances from the calculated landings to the recovery markers.</p>
 <div class="drag-options">
  ${menu('law','Assumption',laws)}${menu('mode','After the change',modes)}
  ${menu('timing','Change timing',[['any','Independently'],['sameDelay','Together'],['first15','Both within 15 s']])}
  ${menu('cap','Maximum β in kg/m²',[[100,'100'],[300,'300'],[10000,'10,000 · extreme']])}
 </div>
 <div id="drag-result"></div>
 <p class="fine">The plate cases require one change with the given ratio. The unrestricted change test also includes unchanged pieces. The most extreme cases allow very high mass for a given area. These are tests of assumptions. No orientation, β or release time was measured.</p>
 <section class="drag-watch">
  <h3>Replay example · plate, less drag, independent timing</h3>
  <p>At ${at(sample.time)} ${zone}, both groups leave together. The drag area drops by a factor of ${fmt(sample.ratio,2)} as each starts tumbling. The middle group must stay broadside for ${fmt(p.switchDelay/60)} minutes, the outboard group for only ${fmt(o.switchDelay,2)} s. The outboard fit reaches the β limit. A close fit here depends on very different behaviour.</p>
  <p class="fine">The solver exposes each loose part to the full airflow immediately. A piece could rotate or pass through the wake. Letting drag build over ${ramp.duration} s changes these misses to ${fmt(ramp.group[0].miss)} and ${fmt(ramp.group[1].miss)} m without refitting. The illustrated rotation cannot predict fracture or aircraft loads.</p>
  <div class="drag-links">${w.trial.map((r,i)=>'<button class="text-link" data-case="change" data-case-watch="'+r.id+'">'+icon('Play',14)+' '+(i?'Outboard':'Middle')+' · '+fmt(r.miss)+' m miss</button>').join('')}<button class="text-link" data-map-trial="5" data-run="change">Part map ${icon('ArrowRight',14)}</button></div>
 </section>
 <p class="fine">A separate check used two FAA examples for how the drag of tumbling plates varies with Mach number. Across ${fmt(trials/models.length)} trajectories per law, landing points moved by at most ${fmt(maxShift,1)} m from a matched constant-parameter run. Both examples retained the same best shared time. Their coefficients describe generic plates.</p>
 <p class="fine">${link(repo+'changing-drag.md','Method and assumptions')} · ${link('./data/changing-drag.json','Model results')} · ${link('./data/forecast-bound.json','Forecast calculation')}</p>
 </details>`
}
export function getDragCase(w,shape,mode,cap,timing='any'){
 if((shape==='plate'||shape==='thinPlate')&&mode!=='either'&&timing!=='any')return w.timing.find(p=>p.shape===shape&&p.mode===mode&&p.timing===timing)
 if(shape==='plate'||shape==='thinPlate')return w.plates.find(p=>p.shape===shape&&p.mode===mode)
 return w.cases.find(p=>p.cap===cap&&p.mode===(shape==='fixed'?'constant':mode))
}
function plot(w,c,s){
 const left=53,right=526,base=184
 const X=t=>left+(right-left)*(t-64094)/(64174-64094)
 const vMax=Math.max(12000,Math.ceil(Math.max(...c.worst)/4000)*4000)
 const Y=n=>base-163*n/vMax
 const stamps=[64100,64120,64140,64160]
 return `<svg viewBox="0 0 540 222" role="img" aria-label="Larger of the two landing misses at each sampled release time. The gold dot is the best fit.">
  ${[0,1,2,3].map(i=>'<path d="M53 '+Y(i*vMax/3)+'H526" stroke="#334455"/><text x="46" y="'+(Y(i*vMax/3)+4)+'" text-anchor="end">'+fmt(i*vMax/3000)+' km</text>').join('')}
  <rect x="${left}" y="${Y(500)}" width="${right-left}" height="${base-Y(500)}" fill="#70e1da36"/>
  ${stamps.map(t=>'<text x="'+X(t)+'" y="209" text-anchor="middle">'+clock(t,s.utc)+'</text>').join('')}
  ${w.times.map((t,i)=>'<circle cx="'+X(t)+'" cy="'+Y(c.worst[i])+'" fill="#75d8e2" r="2.4"/>').join('')}
  <circle cx="${X(c.best.time)}" cy="${Y(c.best.worst)}" r="5" fill="#ffc26a" stroke="#151923"/>
 </svg>`
}

export function bindDrag(s,d){
 const {bound:b,switch:w}=d['changing-drag'],q=b.quick
 const duration=$('#drag-duration'),law=$('#drag-law'),mode=$('#drag-mode'),cap=$('#drag-cap'),timing=$('#drag-timing')
 const zone=s.utc?'UTC':'EST',time=t=>clock(t,s.utc,true)
 const reach=()=>{
  const min=duration.valueAsNumber,dist=min*q.maximum/10
  $('#drag-minutes').textContent=min+' min'
  duration.setAttribute('aria-valuetext',min+' minutes')
  $('#drag-possible').textContent=fmt(dist)+' m'
  $('#drag-bar').style.width=100*clamp(dist/q.required,0,1)+'%'
  $('#drag-short').textContent='At least '+fmt(q.required-dist)+' m short in this direction.'
 }
 duration.oninput=reach
 reach()
 law.value=s.dragLaw;mode.value=s.dragMode
 const draw=()=>{
  const limited=['plate','thinPlate'].includes(s.dragLaw)
  mode.disabled=s.dragLaw==='fixed'
  cap.disabled=limited;cap.value=limited?300:s.dragCap
  timing.disabled=!limited||s.dragMode==='either'
  timing.value=timing.disabled?'any':s.dragTiming
  const c=getDragCase(w,s.dragLaw,s.dragMode,s.dragCap,s.dragTiming)
  const {time:t,worst,group}=c.best
  const windows=c.within.map(([a,b])=>time(a)+(a===b?'':' – '+time(b))).join(' or ')
  $('#drag-result').innerHTML=`<div>
   <h3>Miss by release time · ${zone}</h3>
   ${plot(w,c,s)}
   <p class="fine">Each point is one tested time. The gold dot marks the best shared fit. The shaded strip covers misses up to 500 m.</p>
   </div><div class="drag-read">
    ${kv('Miss at top of climb',distance(c.examples[0].worst))}
    ${kv('Best time · '+zone,time(t))}${kv('Larger miss',distance(worst))}
    <span>Both within 500 m · ${zone}</span><time>${windows||'No sampled time'}</time>
    ${group.map((p,i)=>'<p><b>'+(i?'Outboard':'Middle')+' · '+distance(p.miss)+'</b><br>β '+fmt(p.before,2)+(p.delay==null?' throughout':' → '+fmt(p.after,2)+' at +'+fmt(p.delay,p.delay<1?2:1)+' s')+'</p>').join('')}
    <button class="text-link" data-seek="${t}">Jet at this time ${icon('ArrowRight',14)}</button>
   </div>`
 }
 law.onchange=()=>{s.dragLaw=law.value;draw()}
 timing.onchange=()=>{s.dragTiming=timing.value;draw()}
 mode.onchange=()=>{s.dragMode=mode.value;draw()}
 cap.onchange=()=>{s.dragCap=Number(cap.value);draw()}
 draw()
}
