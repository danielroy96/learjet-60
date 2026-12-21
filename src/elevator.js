import {fmt,clock,sample} from './data.js'
import {kv,icon,link,$,$$,group,sourceLink} from './ui.js'
import {glideCard,bindGlide} from './glide.js'
import {limitsCard,bindLimits} from './elevatorLimits.js'
import {performanceAt} from './performance.js'
const repo='https://github.com/danielroy96/learjet-60/blob/main/docs/'
export function hypothesis(s,d){
 const zone=s.utc?'UTC':'EST',test=d.elevator
 const start=performanceAt(d,64097),fast=performanceAt(d,64119),late=performanceAt(d,64162)
 const point=(t,title,txt,view='flight')=>`<button data-seek="${t}" data-to="${view}"><time>${clock(t,s.utc,true)} ${zone}</time><b>${title}</b><span>${txt}</span></button>`
 const early=test.pair.earlyPair,fall=test.pair.latePair,wind=test.wide[0],glide=test.pair.glide15
 const {excursions,pressure}=d.comparison
 const fixedRows=['Highest GNSS fix','End of pressure peak','Early descent','Speed rising','Turn steepening','Later in the turn','Rapid descent']
 return `<article class="sequence">
 <div class="eyebrow">Working hypothesis · Preliminary investigation</div>
 <h2>The descent may have started before the elevator pieces came off</h2>
 <p>The best-supported sequence is a loss of control during the climb attempt in convective weather, followed by a fast, steepening descent. The jet then turned sharply right. The left elevator lost material before impact. We lean toward those pieces coming off during the dive, with low confidence. That could have made recovery harder. The evidence has yet to identify the first disturbance.</p>
 <div class="sequence-steps">
 ${point(63969,'Turbulence reported','Crew report ice and altitude deviations.','weather')}
 ${point(64094.95,'Top of the climb','37,325 ft GNSS. Ground track 99.3°.')}
 ${point(64116,'Descent accelerates','2,925 ft lost in 21 s with 0.6° net track change.')}
 ${point(64162,'Higher air loads','Modelled dynamic pressure reaches about '+fmt(late.q)+' kPa.')}
 </div>
 <p class="fine">Select a moment to replay it. Radio events use report times and may be offset from the archive. The tracking data cannot tell us pitch, bank, control inputs or the state of the autopilot.</p>
 </article>
 <article id="elevator-study" class="elevator-study">
 <div class="eyebrow">Left elevator · Figure 4 · Groups 1 and 5</div>
 <h2>Could separation have started the dive?</h2>
 <p>At the highest geometric fix the jet was 11.4 km above the site. The two elevator recovery locations were 7.3 and 12.6 km away horizontally. We gave the fragments the aircraft’s velocity, let gravity and air resistance act in the local winds, and compared each landing with the published map.</p>
 <div class="pair-cards">
  ${[[early,'earlyPair','At the top of the climb'],[fall,'latePair','During the dive']].map(([pair,key,title])=>`<section>
   <div class="ev-meta"><time>${clock(pair[0].release,s.utc,true)} ${zone}</time></div>
   <h3>${title}</h3>
   ${kv('Mid-section miss',fmt(pair[0].miss)+' m')+kv('Outboard miss',fmt(pair[1].miss)+' m')}
   <button class="text-link" data-sim="1" data-run="${key}">Compare landings in 3D ${icon('ArrowRight',14)}</button>
  </section>`).join('')}
 </div>
 <p>Both tests use the same weather and let each group have a different drag response. The later time is the best shared time found on the search grid. Choosing it to minimise misses gives it an advantage. The outboard fit also reaches the upper limit of the tested mass-to-drag range. Neither time is a measured separation.</p>
 <div class="section-title"><h3>Closest landing to each recovery point</h3>${group([['base','Base winds'],['suite','17 cases']],'miss','base')}</div>
 <div id="release-scan">
 ${test.fixed.map((p,i)=>`<div class="miss-row"><button data-seek="${p.t}" title="Replay ${fixedRows[i]}"><time>${clock(p.t,s.utc,true)}</time><span>${fixedRows[i]}</span></button>
 <div>${p.base.map((n,j)=>'<div class="miss-bar"><i></i><span></span></div>').join('')}</div></div>`).join('')}
 </div>
 <div class="graph-legend"><span class="swatch path">Mid-section</span><span class="swatch speed">Outboard</span><span>Horizontal miss · m</span></div>
 <p class="fine" id="miss-caption"></p>
 ${limitsCard(d)}
 <h3>What would make early separation fit?</h3>
 <p><b>A sustained glide changes the answer.</b> With release at the high point, a shared southeast glide starting 15 seconds later gives landing misses of about ${fmt(glide[0].miss)} and ${fmt(glide[1].miss)} m. That fit needs about ${fmt((glide[0].touch-glide[0].release-15)/60)} and ${fmt((glide[1].touch-glide[1].release-15)/60)} minutes of directional lift. The recovery sites alone cannot settle the order of events.</p>
 ${glideCard()}
 <p>In a wider test we added a constant wind bias through the whole fall. At the highest fix the first tested offsets to bring each group within 500 m were ${wind.targets[0].first.speed} and ${wind.targets[1].first.speed} m/s toward 130° true. They lasted for about ${fmt(wind.targets[0].first.duration/60)} and ${fmt(wind.targets[1].first.duration/60)} minutes. The best single bias for both still left misses of ${wind.joint.miss[0]} and ${wind.joint.miss[1]} m. Those are hypothetical changes to the wind field.</p>
 <button class="text-link" data-study="wind">Check the wind against Palm Beach radar ${icon('ArrowRight',14)}</button>
 <p>Local storm motion or a different breakup sequence could change these distances. An early hinge failure, crack, control jam or trim problem could affect pitch before any fragment fell free. The wreckage locations cannot date the first damage.</p>
 <details><summary>Test limits and reproducibility</summary><p>The baseline varies β = mass / (drag coefficient × area) over 77 values from 1 to 300 kg/m². The 17 cases also change the wind field or add a small perpendicular force. The wider check tests 39 values of β, 36 directions and 25 magnitudes, from 1 to 25 m/s or 0.05 to 1.25 times drag before projection. Each test changes one assumption. Trajectories leaving the weather domain are excluded. The 500 m screen is illustrative. It cannot supply odds of either sequence.</p>
 <p>${link(repo+'fragment-method.md','Simulation method')} · ${link('./data/elevator.json','Numerical results')} · ${link(repo+'hypotheses.md','Evidence review')}</p></details>
 <button class="text-link" data-sim="1">Explore all eight recovery groups ${icon('ArrowRight',14)}</button>
 </article>
 <div class="study equal" id="loads">
 <article>
 <h2>Why later damage is plausible</h2>
 <p>Faster motion in denser air increases dynamic pressure. For a fixed area and aerodynamic coefficient, force rises in the same proportion. Our five-second estimate rises from ${fmt(start.q,1)} to ${fmt(late.q,1)} kPa between 17:48:17 and 17:49:22 UTC, about ${fmt(late.q/start.q,1)} times the starting value.</p>
 <div id="aero-plot"></div>
 <label class="slider">Inspect model time <output id="aero-at"></output><input type="range" id="aero-time" min="64095" max="64163" value="64119" step="0.25"></label>
 <label class="slider">Extra wind along flight path <output id="bias-at"></output><input type="range" id="aero-bias" min="-30" max="30" step="1" value="0"></label>
 <div id="aero-metrics"></div>
 <p class="fine">The model uses geometric vertical motion, ground velocity and winds from the 3 km HRRR grid. Positive added wind travels with the jet. The plot ends before the pressure-altitude plateau. Dynamic pressure alone cannot establish local loads or flutter.</p>
 </article>
 <article>
 <h2>What could have triggered the upset?</h2>
 <p><b>Weather is the strongest documented context.</b> The crew reported ice, moderate turbulence and precipitation. Vertical-rate swings widened. A local gust or loss of aerodynamic margin could have contributed, but the aircraft’s angle of attack, weight and stall margin are unknown.</p>
 <div class="rate-table">${excursions.map(({start,end,rate})=>kv(clock(start,true)+'–'+clock(end,true),'−'+fmt(-rate.lo)+' to +'+fmt(rate.hi)+' ft/min')).join('')}</div>
 <p class="fine">Flightradar24 granular rate fields · UTC. The corresponding ${pressure.n} pressure-altitude entries span only ${fmt(pressure.hi-pressure.lo)} ft. The recorded heights do not reproduce the crew’s reported 600–700 ft excursions.</p>
 <p><b>The ice mechanism is uncertain.</b> At the reported −46 to −47 °C, fresh conventional liquid-droplet icing is difficult to explain if those temperatures describe the air. Ice crystals can affect heated instruments by another mechanism. A probe failure remains unverified.</p>
 <p><b>A control problem is still possible.</b> The elevators and trimmable stabilizer have different roles. Losing part of one elevator can change pitch authority. Its effect depends on tail load, trim and the remaining linkage. A steepening path alone cannot distinguish a gust, stall, control input or mechanical fault.</p>
 <p>The estimated Mach number of ${fmt(fast.mach,2)} near the reported overspeed supports the crew’s account. Local winds and the unresolved clock discrepancy limit the comparison. An overspeed would not by itself prove overstress.</p>
 <p>${link(repo+'hypotheses.md','Detailed evidence and alternatives')} · ${sourceLink('physics','Physics sources')}</p>
 </article>
 </div>`
}

export function activateStudy(s,d){
 bindLimits(s,d)
 bindGlide(s,d)
 function misses(key){
  $$('[data-miss]').forEach(b=>b.classList.toggle('active',b.dataset.miss===key))
  $$('.miss-row').forEach((row,i)=>{
   const vals=d.elevator.fixed[i][key]
   row.querySelectorAll('.miss-bar').forEach((bar,j)=>{
    bar.querySelector('i').style.width=Math.max(.4,100*vals[j]/11000)+'%'
    bar.querySelector('span').textContent=fmt(vals[j])+' m'
   })
  })
  $('#miss-caption').textContent=(key==='base'?'Base winds use hourly NOAA analyses.':'Each number is the lowest miss across 17 cases. The two sites can select different weather or side forces.')+' Times in '+(s.utc?'UTC':'EST')+'. Shorter bars indicate closer landings.'
 }
 $$('[data-miss]').forEach(b=>b.onclick=()=>misses(b.dataset.miss))
 misses('base')
 function aero(){
  const t=+$('#aero-time').value,bias=+$('#aero-bias').value
  const a=performanceAt(d,t,5,bias)
  $('#aero-at').textContent=clock(t,s.utc,true)+' '+(s.utc?'UTC':'EST')
  $('#bias-at').textContent=(bias>0?'+':'')+bias+' m/s'
  const p=sample(d.rows,t)
  $('#aero-metrics').innerHTML=kv('Dynamic pressure',fmt(a.q,1)+' kPa')+kv('Model Mach',fmt(a.mach,2))+(p.baro>=27000&&p.baro<=37000?kv('Nominal MMO at this level','0.81'):'')+kv('Local model temperature',fmt(a.temp-273.15,1)+' °C')+`<button class="text-link" data-seek="${t}">Replay this time ${icon('ArrowRight',14)}</button>`
  const x=t=>35+(t-64095)/68*438,y=q=>172-q*2.6
  const pts=Array.from({length:137},(_,i)=>64095+i*.5)
  const points=pts.map(t=>x(t).toFixed(2)+','+y(performanceAt(d,t,5,bias).q).toFixed(2)).join(' ')
  $('#aero-plot').innerHTML=`<svg viewBox="0 0 490 204" role="img" aria-label="Estimated dynamic pressure in kilopascals over time">${[0,20,40,60].map(q=>'<path stroke="#304155" stroke-dasharray="3 4" d="M35 '+y(q)+'H473"/><text x="10" y="'+(y(q)+4)+'">'+q+'</text>').join('')}
   ${[64100,64120,64140,64160].map(t=>'<text x="'+x(t)+'" y="193" text-anchor="middle">'+clock(t,s.utc)+'</text>').join('')}
   <polyline points="${points}" stroke="#65dce0" stroke-width="2.4" fill="none"/>
   <path stroke="white" d="M${x(t)} 10V172"/><circle cx="${x(t)}" cy="${y(a.q)}" r="4" fill="#ffb656"/></svg>`
 }
 $('#aero-time').oninput=$('#aero-bias').oninput=aero
 aero()
}
