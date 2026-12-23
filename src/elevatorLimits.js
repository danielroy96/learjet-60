import {clock,fmt,local,sample,parts,ORIGIN,rad} from './data.js'
import {$,kv,link,icon} from './ui.js'
import {plateMassPerArea} from './studyMetrics.js'
const study='https://github.com/danielroy96/learjet-60/blob/main/docs/'
const n1=parts[0],n5=parts[4]
const pair=[n1,n5]
const X=x=>338+x*.024,Y=y=>320-y*.024
const point=(x,y)=>X(x).toFixed(2)+','+Y(y).toFixed(2)
function pointOnTrack(rows,t){
 const r=sample(rows,t)
 const [x,z]=local(r.lat,r.lon)
 return [1000*x,-1000*z]
}
function plot(data,trial){
 // Reference map is in Web Mercator. Project its vertical bounds into the
 // same local tangent frame at the origin for this small-area overview.
 const [w,s,e,n]=data.bounds.area
 const merc=y=>Math.asinh(Math.tan(y*rad))
 const north=v=>(merc(v)-merc(ORIGIN[0]))*Math.cos(ORIGIN[0]*rad)*110798/rad
 const bg=[X(local(ORIGIN[0],w)[0]*1000),Y(north(n)),(e-w)*99584*.024,(north(n)-north(s))*.024]
 const track=data.rows.filter(p=>p.t>=64076).map(p=>point(...pointOnTrack(data.rows,p.t))).join(' ')
 const [x,y]=pointOnTrack(data.rows,trial[0].t)
 const releaseX=X(x)-9,releaseY=Y(y)>265?312:Y(y)-12
 const land=trial.map(({x,y})=>[X(x),Y(y)])
 const joined=Math.hypot(land[0][0]-land[1][0],land[0][1]-land[1][1])<16
 return `<svg role="img" aria-label="Calculated landings, actual recovery markers and the aircraft track, north up" viewBox="0 0 446 358" class="limits-map">
  <rect width="446" height="358" fill="#102331"/>
  <image x="${bg[0]}" y="${bg[1]}" width="${bg[2]}" height="${bg[3]}" preserveAspectRatio="none" href="./maps/area.webp" opacity=".43"/>
  <polyline points="${track}" stroke="#ffb754" stroke-width="2.5" fill="none"/>
  ${Y(y)>265?'<path d="M'+X(x)+' '+Y(y)+'L311 308" stroke="#ffbf58" stroke-width="1.5"/>':''}
  <circle cx="${X(x)}" cy="${Y(y)}" r="5" fill="#ffbf58" stroke="#1c1a14" stroke-width="1.5"/>
  <text x="${Y(y)>265?305:releaseX}" y="${releaseY}" text-anchor="end">Release</text>
  <circle cx="${X(0)}" cy="${Y(0)}" r="4" fill="#ff7462"/>
  <text x="${X(0)+8}" y="${Y(0)+4}">Impact</text>
  ${pair.map((part,i)=>{
   const tx=X(part.x*1000),ty=Y(-part.z*1000)
   const [ax,ay]=land[i]
   return '<path d="M'+ax+' '+ay+'L'+tx+' '+ty+'" stroke="#aaf4f8" stroke-width="1.5" stroke-dasharray="4 4"/>'+
    '<circle cx="'+tx+'" cy="'+ty+'" r="8" stroke="#ffdb79" fill="#2a2821aa" stroke-width="2"/>'+
    '<text x="'+(tx+13)+'" y="'+(ty+5)+'" class="survey-hit">'+part.id+'</text>'
  }).join('')}
  ${land.map(([x,y],i)=>joined&&i===1?'':'<path d="M'+x+' '+y+'m0 -6l6 6 -6 6 -6 -6 Z" stroke="#0d1e23" fill="#78edf7" stroke-width="1"/><text class="computed-hit" x="'+(x-9)+'" y="'+(y+4)+'" text-anchor="end">'+(joined?'1 + 5':pair[i].id)+'</text>').join('')}
  <path d="M19 330v5h48v-5" stroke="#cfdfe8" stroke-width="2" fill="none"/>
  <text x="18" y="324">2 km</text><text x="402" y="27">N ↑</text></svg>`
}
export function limitsCard(d){
 const groups=d['parent-check'],early=groups[0].cases[2],late=groups.at(-1).cases[2]
 return `<details id="weights-test" class="limits-check">
 <summary>Could the weight of the elevator tip change the result?</summary>
 <p>Each elevator has three hinges and balance weights near its tip. A fragment carrying a weight could retain more forward speed than a broad piece of skin. The contents of the recovered pieces are unknown.</p>
 <p>The ballistic coefficient β is mass divided by the product of drag coefficient and reference area. Higher values mean less drag per kilogram for a given speed and air density. The baseline limit was 300 kg/m². The search varied β independently for each group, with the winds held fixed and no lift.</p>
 <p>At a shared release time, the model minimises the larger landing error. The finer search adds intermediate times and drag values, including exactly 30 and 100 kg/m². Both searches use the same observations.</p>
 <div class="limit-layout">
  <section><div id="land-map"></div>
  <div class="graph-legend"><span class="swatch path">Aircraft</span><span class="swatch target">Recovery</span><span class="calc-swatch">Landing</span></div>
  <p class="fine">Dashes connect predicted landings with their targets. These distances measure the error. One diamond can represent two nearby or coincident predictions.</p></section>
  <section>
   <div data-control="release-test"></div>
   <div data-control="limit-grid"></div>
   <label class="slider">Maximum β <output id="ceiling"></output><span data-control="cap-index"></span></label>
   <div id="limit-result" aria-live="polite"></div>
  </section>
 </div>
 <p>Increasing the limit to 10,000 kg/m² still leaves the outboard prediction 5.2 km from its target at the high point. The later fit depends on very different drag responses. With β capped at 100 kg/m² no shared time puts both landings within 500 m.</p>
 <h3>One piece splitting later</h3>
 <p>We also let a single section leave the aircraft and then divide. Both pieces inherited the parent’s velocity at the split. With β limited to 300 kg/m², the best tested split after release at the high point missed by ${fmt(early.miss[0])} and ${fmt(early.miss[1])} m. Releasing at ${clock(groups.at(-1).t,true,true)} UTC gave misses of ${fmt(late.miss[0])} and ${fmt(late.miss[1])} m. This test excludes sustained lift and any kick at separation. A change in the controls could precede both events.</p>
 <p class="fine">${link(study+'control-surfaces.md','Construction and mass estimates')} · ${link(study+'fragment-method.md','Expanded tests')} · ${link('./data/elevator-limits.json','Drag grid')} · ${link('./data/parent-check.json','Delayed split')}</p>
 </details>`
}
export function bindLimits(s,d,ui){
 const grid=d['elevator-limits']
 const slider=ui.range('cap-index','Maximum mass per drag area',{min:0,max:grid.caps.length-1,step:1,value:grid.caps.findIndex(c=>c.maxBeta===s.tipCap)})
 function render(){
  const selected=s.tipFine?grid.fine:grid
  const cap=selected.caps[+slider.value]
  const mode=s.tipCrest?'crest':'shared'
  s.tipCap=cap.maxBeta
  const trial=cap[mode]
  const stamp=t=>clock(t,s.utc,true)
  $('#ceiling').textContent=fmt(cap.maxBeta)+' kg/m²'
  slider.setAttribute('aria-valuetext',$('#ceiling').textContent)
  $('#land-map').innerHTML=plot(d,trial)
  const zone=s.utc?'UTC':'EST'
  const summary=kv('Release · '+zone,stamp(trial[0].t))+trial.map((r,i)=>kv(pair[i].id+' · '+(i?'Outboard miss':'Mid-section miss'),fmt(r.miss)+' m')+kv('β / fall duration',fmt(r.beta,1)+' kg/m² / '+fmt(r.seconds)+' s')).join('')
  const range=cap.first==null?'No shared release tested put both groups within 500 m of their targets.':'The first and last tested shared times within 500 m of both markers were '+stamp(cap.first)+' and '+stamp(cap.last)+' '+zone+'.'
  const beta=trial[1].beta
  const plate='For a wide, thin plate tumbling at Mach 0.3, the outboard β would correspond to '+fmt(plateMassPerArea(beta),1)+' kg/m² of face area. The actual mass, area and motion are unknown.'
  const link3D=cap.maxBeta===300?'<button class="text-link" data-sim="1" data-run="'+(mode==='crest'?'earlyPair':'latePair')+'">Show this run in 3D '+icon('ArrowRight',13)+'</button>':''
  $('#limit-result').innerHTML=summary+'<p class="fine">'+fmt(selected.testCount)+' trajectories across all limits. '+range+'</p><p class="fine">'+plate+'</p>'+link3D
 }
 slider.oninput=render
 ui.choice('release-test','Release time',[['crest','At the high point'],['shared','Best shared time']],s.tipCrest?'crest':'shared',value=>{s.tipCrest=value==='crest';render()})
 ui.choice('limit-grid','Search resolution',[[false,'Original grid'],[true,'Finer grid']],s.tipFine,value=>{s.tipFine=value;render()})
 $('#weights-test').ontoggle=e=>{if(e.currentTarget.open)render()}
}
