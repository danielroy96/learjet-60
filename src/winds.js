import {clock,fmt} from './data.js'
import {$,kv,link,icon} from './ui.js'
const repo='https://github.com/danielroy96/learjet-60/blob/main/docs/'
const signed=(v,places=1)=>(v>0?'+':'')+fmt(v,places)
export function windStudy(s,d){
 const data=d['wind-check']
 const {profiles,summary,tests}=data
 const base=tests.base.find(p=>p.maxBeta===300),adj=tests.adjusted.find(p=>p.maxBeta===300)
 const time=x=>clock(x,s.utc,true)
 const zone=s.utc?'UTC':'EST'
 const fit=p=>kv('Crest misses',p.crest.map(n=>fmt(n/1000,2)).join(' / ')+' km')+kv('Best shared time · '+zone,time(p.t))+kv('Later misses',p.miss.map(n=>fmt(n)).join(' / ')+' m')
 return `<article id="wind-study">
  <div class="eyebrow">Palm Beach airport radar · TDJT</div>
  <h2>Could stronger winds carry the elevator pieces to their recovery sites?</h2>
  <p>The early release tests needed sustained extra wind toward 130° true, roughly southeast. We compared the NOAA forecast model’s analysed winds with five wind profiles from a nearby airport radar. Of ${summary.samples} height and scan comparisons, ${summary.opposed} differed in the opposite direction. The strongest difference toward 130° was ${signed(summary.max)} m/s.</p>
  <div class="wind-compare">
   <section>
    <label class="wind-list">Scan start · ${zone}<select id="wind-volume">${profiles.map((p,i)=>'<option value="'+i+'">'+clock(p.t,s.utc)+'</option>').join('')}</select></label>
    <div id="wind-plot"></div>
    <label class="slider">Inspect height <output id="wind-level"></output><input type="range" min="0" max="26" value="14" step="1" id="wind-height"></label>
   </section>
   <section id="wind-read"></section>
  </div>
  <h3>How the estimated release changes</h3>
  <p>We added the five-scan average wind difference at each height to the local model, then repeated the paired elevator test with β up to 300 kg/m². The best shared release shifted by ${fmt(adj.t-base.t,2)} s. Both fits got worse. Distances below are for the middle section and the outboard pieces respectively.</p>
  <div class="pair-cards"><section><h3>Original local winds</h3>${fit(base)}</section><section><h3>With radar adjustment</h3>${fit(adj)}</section></div>
  <p class="fine">These profiles combine Doppler velocities around the radar, over several minutes. Later scans help test the conditions during long modelled falls. The 27 selected levels are unevenly spaced and adjacent observations can be related. Local deviations can differ in sign. This test cannot exclude a gust, gliding debris or earlier mechanical damage.</p>
  <button class="text-link" data-study="elevator">Compare release scenarios ${icon('ArrowRight',14)}</button>
  <p class="fine">${link(repo+'wind-check.md','Wind method and local cross-checks')} · ${link('./data/wind-check.json','Profiles and test results')}</p>
 </article>`
}
function windChart(profiles,scan,level){
 const X=v=>52+(v+14)*11.4,Y=h=>264-h*.00665
 const pts=profiles.map(p=>p.rows.slice(0,27))
 const focus=pts[scan][level]
 const line=(r)=>r.map(([z,,,,,diff])=>X(diff)+','+Y(z)).join(' ')
 return `<svg viewBox="0 0 452 309" role="img" aria-label="Wind difference toward 130 degrees true by altitude. Positive values point southeast. The highlighted line is the selected scan.">
  <text x="6" y="14">ft MSL</text>
  ${[5000,10000,15000,20000,25000,30000,35000].map(h=>'<path d="M52 '+Y(h)+'H440" stroke="#2d3c4c"/><text x="39" y="'+(Y(h)+4)+'" text-anchor="end">'+h/1000+'k</text>').join('')}
  ${[-10,-5,0,5,11,18].map(v=>'<path d="M'+X(v)+' 25V264" stroke="'+(v>5?'#fbb457':v===0?'#abbccc':'#2d3c4c')+'" stroke-dasharray="'+(v>5?'4 3':'none')+'"/><text x="'+X(v)+'" y="282" text-anchor="middle">'+signed(v,0)+'</text>').join('')}
  <text x="248" y="305" text-anchor="middle">Difference toward 130° (m/s)</text>
  <text x="${X(14.5)}" y="14" text-anchor="middle" class="gold">Early tests</text>
  ${pts.map(r=>'<polyline points="'+line(r)+'" stroke="#546d88" stroke-width="1.75" fill="none"/>').join('')}
  <polyline points="${line(pts[scan])}" fill="none" stroke="#79e3e8" stroke-width="2.7"/>
  <path d="M52 ${Y(focus[0])}H440" stroke="#dfedff" stroke-dasharray="3,3"/>
  <circle cx="${X(focus[5])}" cy="${Y(focus[0])}" r="5" fill="#f6fcff" stroke="#161f2b" stroke-width="2"/>
 </svg>`
}
export function bindWind(s,d){
 const {profiles}=d['wind-check']
 const selector=$('#wind-volume'),ht=$('#wind-height')
 const update=()=>{
  const scan=+selector.value,i=+ht.value
  const p=profiles[scan]
  const [h,u,v,e,n,diff,rms,dist,elevation]=p.rows[i]
  const zone=s.utc?'UTC':'EST'
  const stamp=t=>clock(t,s.utc)
  const vector=(e,n)=>signed(e)+' / '+signed(n)+' m/s'
  $('#wind-level').textContent=fmt(h)+' ft MSL'
  ht.setAttribute('aria-valuetext',$('#wind-level').textContent)
  $('#wind-plot').innerHTML=windChart(profiles,scan,i)
  $('#wind-read').innerHTML=`<h3>Selected scan at ${fmt(h)} ft</h3>
   <p class="fine">The cyan line shows the selected scan. Grey lines show the others. The two gold lines mark the +11 and +18 m/s offsets tested for early releases.</p>
   ${kv('Scan start · '+zone,stamp(p.t))+kv('Product generated',stamp(p.generated))+kv('Radar · east / north',vector(u,v))+kv('Model · east / north',vector(e,n))+kv('Difference toward 130°',signed(diff)+' m/s')+kv('Slant range / tilt',fmt(dist,2)+' NM / '+fmt(elevation,1)+'°')}
   <p class="fine">East and north are positive. We sampled the model over a comparable radar ring. This does not measure the air at the jet.</p>
   ${link(p.url,'Original wind product')}`
 }
 selector.onchange=ht.oninput=update
 update()
}
