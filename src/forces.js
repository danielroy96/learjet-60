import {bindDescentProfile,descentProfile} from './descentProfile.js'
import {bindCapability,capabilityCard} from './flightLevels.js'
import {climbStudy,bindClimb} from './climb.js'
import {clock,fmt} from './data.js'
import {$,$$,link,kv,icon} from './ui.js'
const names=['Before climb','Short climb','First descent','Turn begins','Right turn','Later turn']
const labels={geometric:'Geometric height',positions:'Positions and height',pressure:'Pressure altitude',geomRate:'Geometric rate',baroRate:'Barometric rate',frPressure:'FR24 pressure altitude',frRate:'FR24 vertical rate'}
const samples=c=>[c.bins[0],c.climb,...c.bins.slice(1)]
const g=n=>fmt(n,2)+' g'
const span=range=>range.map(n=>fmt(n,2)).join('–')+' g'
const extent=arr=>[Math.min(...arr),Math.max(...arr)]
const note='https://github.com/danielroy96/learjet-60/blob/main/docs/load-check.md'
export function forceStudy(s,d){
 const h=d['load-check'],initial=h.bins[1],gap=h.climb
 return `<article id="forces">
 <div class="eyebrow">Estimated from motion · Six time intervals</div>
 <h2>Estimated specific force during the descent</h2>
 <p>The aircraft lost 2,925 ft of geometric height in 21.05 s with a net ground track change of 0.6°. The estimated upward component of specific force decreased before substantial rightward acceleration developed. The motion alone cannot distinguish pilot inputs, atmospheric effects, and a control malfunction.</p>
 <div class="force-grid">
  <div>
   <h3>Specific force normal to the air-relative velocity</h3>
   <p>In unaccelerated level flight with negligible vertical wind, the normal component is about 1 g. Seven estimates for the first descent interval ranged from <b>${span(initial.range)}</b>. Select an interval to see how the force changed direction.</p>
   <div id="force-rows">
   ${samples(h).map((p,i)=>`<button data-force="${i}"><span>${names[i]}<time>${clock(p.start,s.utc)} ${s.utc?'UTC':'EST'}</time></span>
    <span class="force-bar"><i style="width:${100*p.normal/1.5}%"></i></span><b>${g(p.normal)}</b></button>`).join('')}
   </div>
   <div class="force-scale"><span>0</span><span>0.5</span><span>1 g</span><span>1.5</span></div>
   <p class="fine">The short climb uses Flightradar24 (FR24) to examine a ${fmt(gap.end-gap.start,2)} s gap in adsb.lol. The other bars use adsb.lol. Each estimate uses a separate fit to the interval, with gravitational acceleration removed. The interval averages may obscure transient peaks or reversals.</p>
  </div>
  <div id="force-section"></div>
 </div>
 ${climbStudy(s,d)}
 <details id="lift-test" class="timing-test">
  <summary>Lift and drag · Did the wing stall? How quickly was lift lost?</summary>
  <div id="lift-model"></div>
 </details>
 <details id="pitch-test" class="timing-test">
  <summary>Pitch · What could have pushed the nose down?</summary>
  <div id="pitch-model"></div>
 </details>
 <details id="energy-test" class="timing-test">
  <summary>Energy height · How much of the height loss was offset by increasing speed?</summary>
  <div id="energy-model"></div>
 </details>
 <details id="bank-test" class="timing-test">
  <summary>Bank report · Could the aircraft have sustained a 60° bank?</summary>
  <div id="bank-model"></div>
 </details>
 ${descentProfile(s,d)}
 ${capabilityCard(d)}
 <details id="force-compare"><summary>Check other channels and time windows</summary>
  <div class="force-grid"><div id="force-table"></div>
  <div>
   <h3>First descent · sensitivity</h3>
   ${kv('Shift interval up to 2 s',span(extent(h.sensitivity.shifts.map(a=>a[1]))))}
   ${kv('Change duration to 12–24 s',span(extent(h.sensitivity.widths.map(a=>a[1]))))}
   ${kv('Omit one fix at a time',span(h.sensitivity.omitOne))}
   ${kv('Use only endpoint velocities',g(h.sensitivity.endpoints))}
   <p class="fine">The motion is consistent with less upward support across these checks. Shorter fits disagree on its minimum. Both receivers can capture identical transmissions. The spread does not provide confidence bounds.</p>
   <p>${link(note,'Study method')} · ${link('./data/load-check.json','Results and sensitivity')}</p>
  </div></div>
 </details>
 </article>`
}
function vector(p){
 const x=41,y=188,k=117
 const right=x+k*p.right,up=y-k*p.up
 const arrow=Math.atan2(-p.up,p.right)*180/Math.PI
 const strips=[.5,1,1.5]
 return `<svg viewBox="0 0 340 224" role="img" aria-label="Estimated perpendicular force points ${g(p.up)} up and ${g(p.right)} right relative to the path">
 ${strips.map(q=>'<path d="M'+x+' '+(y-k*q)+'H'+(x+k*1.5)+'M'+(x+k*q)+' '+y+'V'+(y-1.5*k)+'" stroke="#2d4055" fill="none" stroke-dasharray="3 4"/><text x="31" text-anchor="end" y="'+(y-k*q+4)+'">'+q+'</text><text x="'+(x+k*q)+'" y="'+(y+18)+'" text-anchor="middle">'+q+'</text>').join('')}
 <path d="M41 10V188H226" stroke="#879cb6" fill="none"/>
 <text x="234" y="18">Up · g</text><text x="234" y="192">Right · g</text>
 <path d="M41 ${up}H${right}V188" stroke="#ffb656" stroke-width="1.5" stroke-dasharray="5 3" fill="none"/>
 <path d="M41 188L${right} ${up}" stroke="#64dce0" stroke-width="4" stroke-linecap="round"/>
 <path transform="translate(${right},${up}) rotate(${arrow})" d="M4 0L-8 -6V6Z" fill="#64dce0"/>
 <circle cx="41" cy="188" r="4" fill="#fafcff"/>
 <text x="234" y="94" class="force-n">${g(p.normal)}</text><text x="234" y="113">Combined</text></svg>`
}
export function bindForceStudy(s,d,ui){
 bindClimb(s,d,ui)
 bindCapability(s,d,ui)
 bindDescentProfile(s,d,ui)
 const h=d['load-check'],windows=samples(h),buttons=$$('[data-force]')
 function select(i){
  s.forceBin=i
  const p=windows[i],gap=i===1,zone=s.utc?'UTC':'EST'
  const stamp=clock(p.start,s.utc,true)+'–'+clock(p.end,s.utc,true)+' '+zone
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
  $('#force-section').innerHTML=`<h3>${names[i]} · ${fmt(p.end-p.start,2)} s</h3><p class="fine">${stamp}</p>
   ${vector(p)}
   ${kv('Up in path coordinates',g(p.up))}${kv('Rightward',g(p.right))}
   ${kv('Across available channels',span(p.range))}
   <p class="fine">Looking along the estimated air path. The arrow combines both components. It cannot establish the aircraft’s attitude, the load on an individual part or what the occupants felt.</p>
   <button class="text-link" data-seek="${p.start}">Inspect the start in replay ${icon('ArrowRight',14)}</button>`
  $('#force-table').innerHTML='<h3>'+names[i]+' · '+p.n+(gap?' FR24 velocity samples':' adsb.lol fixes')+'</h3>'+
   Object.entries(p.checks).map(([key,n])=>kv(labels[key],fmt(n,3)+' g')).join('')+
   (gap?'<p class="fine">Integrating the reported rates gives a rise of about '+fmt(p.riseFt.rate)+' ft. The geometric endpoints gained '+p.riseFt.geometric+' ft. The receivers agree on the broad climb but do not resolve the instant it ended.</p>':
    '<p class="fine">Ground track from '+fmt(p.track[0],1)+'° to '+fmt(p.track[1],1)+'°. '+(i===5?'Rate estimates are omitted in this interval because the encoded rate hits its limit.':'The estimate uses the midpoint of a fit to all fixes in this window.')+'</p>')
 }
 buttons.forEach((b,i)=>b.onclick=()=>select(i))
 select(s.forceBin)
}
