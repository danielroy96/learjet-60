import {clock,fmt} from './data.js'
import {$,icon,link} from './ui.js'

const method='https://github.com/danielroy96/learjet-60/blob/main/docs/descent-profile.md'
const channels=[
 ['geo','adsb.lol · Geometric rate'],
 ['baro','adsb.lol · Barometric rate'],
 ['height','adsb.lol · Geometric height'],
 ['pressure','adsb.lol · Pressure altitude'],
 ['fr24','Flightradar24 · Vertical rate']
]
const notes={
 geo:'The geometric rate field was averaged over each interval.',
 baro:'The barometric rate field may contain repeated or blended values. Changes in atmospheric pressure can affect it.',
 height:'Vertical speed was estimated by fitting a straight line to geometric heights in 25 ft increments. Some heights share information with pressure altitude.',
 pressure:'Vertical speed was estimated by fitting a straight line to pressure altitudes. Local pressure changes can affect the slope.',
 fr24:'Only Flightradar24 records containing rate, track and groundspeed were averaged. The CSV does not identify the vertical rate source.'
}
const signed=(v,d)=>fmt(v,d).replace('-','−')
const zone=s=>s.utc?'UTC':'EST'

export function descentProfile(s,d){
 const [,a,b]=d['descent-profile'].centers
 return `<details id="descent-profile" class="timing-test">
 <summary>Did the descent steepen continuously?</summary>
 <p>The descent briefly became less steep during the right turn, then steepened again. The airplane continued to lose altitude. The comparison below uses intervals centered on ${clock(a,s.utc)} and ${clock(b,s.utc)} ${zone(s)}.</p>
 <div class="pressure-controls">
  <div data-control="descent-source"></div>
  <div class="dp-width"><span>Interval</span><div data-control="descent-width"></div></div>
 </div>
 <div class="dp-grid">
  <div>
   <h3>Ground path angle</h3>
   <div id="descent-plot"></div>
   <p class="fine">Bars span the selected intervals. Dashed lines connect estimates. Negative angles indicate descent. Aircraft pitch was not recorded in these data.</p>
  </div>
  <div>
   <h3>Open a time in flight replay</h3>
   <table>
    <thead><tr><th scope="col">${zone(s)}</th><th scope="col">n</th><th scope="col">ft/min</th><th scope="col">kt</th><th scope="col">Angle</th></tr></thead>
    <tbody id="descent-values"></tbody>
   </table>
   <p class="fine">Times mark interval centers. Each row gives the number of reports, vertical rate, mean groundspeed and estimated trajectory angle. Replay uses a separate height difference.</p>
  </div>
 </div>
 <p id="descent-comparison" role="status"></p>
 <p id="descent-sensitivity" class="fine"></p>
 <p>This change preceded the later elevator releases in the baseline model. The flight path cannot establish whether the elevator was intact, whether the crew made a control input or what initiated the descent.</p>
 <p class="fine">Both archives can contain the same transmissions. The intervals were selected after examining the data. ${link(method,'Calculations and limitations')} · ${link('./data/descent-profile.json','Interval results')} · <button class="text-link" data-study="motion">Compare model release times ${icon('ArrowRight',14)}</button></p>
 </details>`
}

export function descentValues(file,source,width){
 const {windows,sensitivity}=file.channels[source]
 const rows=windows[width]
 const [,a,b]=rows
 return {rows,sensitivity,angle:b.angle-a.angle,rate:b.fpm-a.fpm,speed:b.kt-a.kt,track:b.track-a.track}
}

function chart(file,s,rows,width){
 const minute=Math.floor(file.centers[0]/60)*60
 const x=t=>44+322*(t-minute-24)/40
 const y=a=>14+126*(-10-a)/20
 const points=rows.map((r,i)=>[x(file.centers[i]),y(r.angle)])
 const labels=rows.map((r,i)=>clock(file.centers[i],s.utc)+' '+signed(r.angle,2)+'°')
 return `<svg viewBox="0 0 382 196" role="img" aria-label="Estimated ground path angles, ${zone(s)}. ${labels.join(', ')}">
 ${[-10,-15,-20,-25,-30].map(a=>`<text x="37" y="${y(a)+5}" text-anchor="end">${signed(a,0)}°</text>
  <path d="M44 ${y(a)}H366" stroke="#35475c"/>`).join('')}
 <polyline points="${points.map(p=>p.join(',')).join(' ')}" fill="none" stroke="#a5bad3" stroke-dasharray="4 4" stroke-width="1.8"/>
 ${points.map(([cx,cy],i)=>{
  const color=i===1||i===2?'#ffb656':'#62d2d8'
  const t=file.centers[i]
  return `<g><title>${labels[i]}</title>
   <path d="M${x(t-width/2)} ${cy}H${x(t+width/2)}" stroke="${color}" stroke-width="4"/>
   <circle cx="${cx}" cy="${cy}" r="5.2" fill="${color}" stroke="#111a25" stroke-width="1.5"/>
   <text x="${cx}" y="161" text-anchor="middle">${t-minute}</text></g>`
 }).join('')}
 <text x="205" y="188" text-anchor="middle">Seconds after ${clock(minute,s.utc)} ${zone(s)}</text>
 </svg>`
}

export function bindDescentProfile(s,d,ui){
 const file=d['descent-profile']
 let width=file.widths[0]
 const menu=ui.menu('descent-source','Vertical input',channels,'geo')
 ui.choice('descent-width','Descent comparison interval',file.widths.map(w=>[w,w+' s']),width,w=>{
  width=w
  update()
 })
 function update(){
  const key=menu.value
  const {rows,sensitivity:q,angle,rate,speed,track}=descentValues(file,key,width)
  $('#descent-plot').innerHTML=chart(file,s,rows,width)
  $('#descent-values').innerHTML=rows.map((r,i)=>{
   const t=file.centers[i]
   return `<tr><th scope="row"><button type="button" class="text-link" data-seek="${t}" title="Open interval center in flight replay">${clock(t,s.utc)}</button></th>
    <td>${r.n}</td><td>${signed(r.fpm,0)}</td><td>${fmt(r.kt,1)}</td><td>${signed(r.angle,2)}°</td></tr>`
  }).join('')
  $('#descent-comparison').innerHTML=`<b>The path became ${fmt(Math.abs(angle),2)}° ${angle>0?'less steep':'steeper'}.</b> Between the two highlighted intervals, descent rate ${rate>0?'decreased':'increased'} by ${fmt(Math.abs(rate))} ft/min, groundspeed increased by ${fmt(speed,1)} kt and mean ground track changed ${fmt(track,1)}° to the right.`
  const adjustment=key==='fr24'?` The receiver comparison adds ${fmt(file.frOffset,3)} s to its timestamps.`:''
  $('#descent-sensitivity').textContent=`${notes[key]}${adjustment} Varying the width from ${q.widths[0]} to ${q.widths.at(-1)} s and shifting both intervals by up to 1 s gave a less steep path in ${q.lessSteep} of ${q.comparisons} comparisons and a slower descent in ${q.slower} of ${q.comparisons}. These tests overlap.`
 }
 menu.onchange=update
 update()
}
