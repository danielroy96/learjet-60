import {END,fmt,local,sample,clock,rad} from './data.js'
import {group,link,kv,$,$$} from './ui.js'

// Magnetic heading from the preliminary report and signed WMM2025 declination
// on 1 November 2026, at the reported site, 0 km altitude.
export const trueHeading=11-7.534
export function siteGeometry(rows,seconds){
 const a=sample(rows,END-seconds),b=sample(rows,END)
 const [x1,z1]=local(a.lat,a.lon),[x2,z2]=local(b.lat,b.lon)
 const drop=(a.geo-b.geo)*.3048
 const distance=Math.hypot(x2-x1,z2-z1)*1000
 return {drop,distance,angle:Math.atan2(drop,distance)/rad,track:b.track,
  fixDistance:Math.hypot(x2,z2)*1000,delta:(trueHeading-b.track+360)%360}
}
const wmm='https://geomag.bgs.ac.uk/web_service/GMModels/wmm/2025/?latitude=26.632833&longitude=-80.113077&altitude=0&date=2026-11-01&format=json'
export function siteCompare(s,data,dialog){
 const at=clock(END,s.utc,true)+' '+(s.utc?'UTC':'EST')
 const a=siteGeometry(data.rows,2.5)
 dialog('The last fix and the ground marks',`<article class="site-check">
 <p>The last position was ${fmt(a.fixDistance)} m southeast of the NTSB coordinate. It was still above the road. The reported navigation integrity category had dropped to zero.</p>
 <div class="site-bearings">
 <svg viewBox="0 0 205 178" role="img" aria-label="Two directions relative to true north. Last track 289.9 degrees and impact heading approximately 3 degrees.">
  <circle cx="103" cy="90" r="68" fill="#0e1720" stroke="#36495d"/>
  ${Array.from({length:36},(_,i)=>'<path d="M103 23v'+(i%9?4:8)+'" stroke="#70879d" transform="rotate('+10*i+' 103 90)"/>').join('')}
  <path d="M35 90H171 M103 22V158" stroke="#536478" stroke-dasharray="3,4"/>
  <text x="103" y="15">N</text><text x="183" y="95">E</text><text x="103" y="175">S</text><text x="23" y="95">W</text>
  ${[[a.track,'#70dfe7'],[trueHeading,'#ffba60']].map(([deg,c])=>'<g transform="rotate('+deg+' 103 90)"><path d="M103 90V42" stroke="'+c+'" stroke-width="3"/><path d="M103 28l-7 18 7-3 7 3Z" fill="'+c+'"/></g>').join('')}
  <circle cx="103" cy="90" r="4" fill="#fff"/>
 </svg>
 <section><h3>Relative to true north</h3>
 <div class="swatch speed">Final ground track</div><strong>${fmt(a.track,1)}°</strong>
 <div class="swatch path">Impact heading</div><strong>≈ ${fmt(trueHeading)}°</strong></section></div>
 <p>The NTSB describes a right wing and winglet impression consistent with 011° magnetic. Local declination was about 7.5° west. The difference of about ${fmt(a.delta)}° compares an earlier direction of travel with an inferred heading at impact. It cannot establish a turn through that angle.</p>
 <div class="section-title"><h3>Interval ending at ${at}</h3>${group([2,2.5,3,5].map(t=>[t,t+' s']),'slope-time',2.5)}</div>
 <div id="ground-slope"></div>
 <p>These are straight-line slopes between the two positions over a curving descent. They cannot determine body pitch or bank. The final approach to the ground is unrecorded here.</p>
 <p>${link(wmm,'Site declination')} · ${link('https://github.com/danielroy96/learjet-60/blob/main/docs/visual-evidence.md','Ground and video evidence')}</p>
 </article>`)
 const draw=t=>{
  const {drop,distance,angle}=siteGeometry(data.rows,t)
  const x1=68,x2=x1+142*distance/drop
  $('#ground-slope').innerHTML=`<svg viewBox="0 0 330 195" role="img" aria-label="Endpoint slope ${fmt(angle,1)} degrees below horizontal">
   <path d="M${x1} 27H${x2}V169H${x1}Z" fill="#1d3040" stroke="#596c81" stroke-dasharray="3 4"/>
   <path d="M${x1} 27L${x2} 169" stroke="#ffbd61" stroke-width="2.6"/>
   <circle cx="${x1}" cy="27" r="3" fill="#ffc66e"/><circle cx="${x2}" cy="169" r="4" fill="#fff"/>
   <text x="${(x1+x2)/2}" y="16">${fmt(distance)} m</text><text x="33" y="103">${fmt(drop)} m</text>
   <text x="228" y="93" class="angle">${fmt(angle,1)}°</text>
   <text x="228" y="111">below horizontal</text><text x="${x2}" y="188">Last fix</text>
  </svg>`
  $$('[data-slope-time]').forEach(b=>{
   const active=+b.dataset.slopeTime===t
   b.classList.toggle('active',active);b.setAttribute('aria-pressed',active)
  })
 }
 $$('[data-slope-time]').forEach(b=>b.onclick=()=>draw(+b.dataset.slopeTime))
 draw(2.5)
}
