import {clock,fmt} from './data.js'
import {$,kv,link} from './ui.js'

const sources=[['fr','Flightradar24'],['rt','RealTraffic'],['exchange','ADS-B Exchange']]
const metres=x=>fmt(x,1)+' m'
const when=(s,t)=>clock(t,s.utc,true)
const method='https://github.com/danielroy96/learjet-60/blob/main/docs/evidence-review.md#position-comparison'
const labels=[['linear','Replay','#6ce1ef'],['cubic','Endpoint velocities','#c7a9ff']]

export function receiverSection(s,r){
 return `<h3>How closely does the replay match positions in the gap?</h3>
  <p>There are no adsb.lol positions between ${when(s,r.from)} and ${when(s,r.to)} ${s.utc?'UTC':'EST'}. Three other archives contain positions in this interval. They can include the same transmissions.</p>
  <div class="pressure-compare">
   <div>
    <div class="pressure-controls"><div data-control="gap-source"></div></div>
    <div id="gap-errors"></div>
    <p class="fine">The centre uses the median time difference at matching positions after the gap. The other points move the comparison clock by up to 100 ms. All replay times remain fixed.</p>
   </div>
   <section id="gap-reading" aria-live="polite"></section>
  </div>
  <p class="fine">The alternative curve passes through the same two positions and follows the recorded speed and track at each end. Its advantage depends on clock alignment. Neither curve identifies the instant of a failure. Data courtesy of ADS-B Exchange, Flightradar24 and RealTraffic.</p>
  <p class="fine">${link(method,'Position comparison')} · ${link('./data/receiver-gap.json','Receiver statistics')}</p>`
}

export function receiverPlot(r){
 const x=i=>71+98*i,y=m=>185-4.8*m
 return `<svg viewBox="0 0 510 245" role="img" aria-label="Median horizontal difference in metres by comparison clock shift. The solid line represents replay and the dashed line uses endpoint velocities.">
  <rect x="${x(2)-31}" y="35" width="62" height="150" rx="5" fill="#9fbddb" opacity=".09"/>
  ${[0,10,20,30].map(m=>`<path d="M45 ${y(m)}H488" stroke="#3c495a"/><text x="36" text-anchor="end" y="${y(m)+5}">${m}</text>`).join('')}
  ${r.sensitivity.map(({by},i)=>`<text text-anchor="middle" x="${x(i)}" y="207">${by>0?'+':''}${Math.round(by*1000)}</text>`).join('')}
  <text x="267" y="235" text-anchor="middle">Additional clock shift · ms</text>
  ${labels.map(([key,label,color],j)=>`<g stroke="${color}" fill="none" stroke-width="2.8">
   <path d="M${50+j*144} 15h26" ${j?'stroke-dasharray="6 3"':''}/>
   <text x="${86+j*144}" y="20" stroke="none" fill="${color}">${label} · m</text>
   <polyline ${j?'stroke-dasharray="7 5"':''} points="${r.sensitivity.map((v,i)=>x(i)+','+y(v[key])).join(' ')}"/>
   ${r.sensitivity.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v[key])}" r="4.3" fill="#121c28"><title>${label} · ${metres(v[key])} at ${Math.round(v.by*1000)} ms</title></circle>`).join('')}
  </g>`).join('')}
 </svg>`
}
export function receiverReading(r){
 const {gap,clock,control}=r
 const ms=Math.round(clock.seconds[1]*1000)
 return `<h3>Median horizontal difference</h3>
  ${kv('Positions in gap',gap.n)}
  ${kv('Time adjustment',(ms>0?'+':'')+ms+' ms')}
  ${labels.map(([key,label])=>kv(label,metres(gap[key].distance.median))).join('')}
  <p class="fine">Across the track, the median absolute difference falls from ${metres(gap.linear.right.median)} to ${metres(gap.cubic.right.median)}. Time offsets also affect distance along the track.</p>
  <h3>Earlier comparison intervals</h3>
  <p class="fine">The curve gave smaller median differences in ${control.turning.wins} of ${control.turning.intervals} intervals with track changes of at least 2°, and ${control.straight.wins} of ${control.straight.intervals} below 2°.</p>`
}
export function bindReceiver(s,r,ui){
 const chooser=ui.menu('gap-source','Position source',sources,s.gapSource)
 function refresh(){
  const stats=r[s.gapSource]
  $('#gap-errors').innerHTML=receiverPlot(stats)
  $('#gap-reading').innerHTML=receiverReading(stats)
 }
 chooser.onchange=()=>{s.gapSource=chooser.value;refresh()}
 refresh()
}
