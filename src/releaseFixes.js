import {clock,fmt,local,parts,sample} from './data.js'
import {casesFor,options,shortNames} from './drift.js'
import {icon,link} from './ui.js'

// A fix is an archived aircraft position. Even a model time equal to a fix
// cannot establish a detachment. Never snap the model to a receiver report.
export function bracket(rows,t){
 const center=sample(rows,t)
 const left=rows[center.i-Number(center.exact)],right=rows[center.i+1]
 let across=null
 if(left&&right&&!center.exact){
  const [x,z]=local(left.lat,left.lon),[u,v]=local(right.lat,right.lon)
  across=1000*Math.hypot(x-u,z-v)
 }
 return {left,center,right,across}
}
export function checkReleases(s,d){
 const data=d['release-fixes']
 return casesFor(s,d).map(a=>({
  id:a.id,...bracket(d.rows,a.release),distances:data.distances_m[a.release.toFixed(2)]
 })).sort((a,b)=>a.center.t-b.center.t||a.id-b.id)
}
export function fixRow(s,d,lo,hi){
 if(s.partSpan!=='focus')return ''
 const fixes=d.rows.filter(p=>p.t>=lo&&p.t<=hi)
 const marks=fixes.map(({t,geo,i})=>{
  const direct=d['height-mode']?.direct.some(p=>p.archive===t)
  const title=`Fix ${i+1} · ${clock(t,s.utc,true)} ${s.utc?'UTC':'EST'} · ${fmt(geo)} ft GNSS`+(direct?' · matches a direct GNSS height in RealTraffic':'')
  return `<button class="fix-tick${direct?' direct':''}" style="left:${100*(t-lo)/(hi-lo)}%" data-fix-time="${t}" title="${title}" aria-label="${title}"><i></i></button>`
 })
 return `<button class="fix-name" data-action="fixComparison" title="Compare the fixes used to place each model release">ADS-B fixes ${icon('ArrowUpRight',12)}</button>
  <div class="fix-ticks" role="group" aria-label="Aircraft fixes in this four-second window">${marks.join('')}<span></span></div>
  <button class="fix-state" data-action="fixComparison"></button>`
}
export function bindFixRow(root,d,lo,hi){
 const line=root.querySelector('.fix-ticks span')
 if(!line)return ()=>{}
 const state=root.querySelector('.fix-state')
 const ticks=root.querySelectorAll('[data-fix-time]')
 let old
 return t=>{
  line.style.left=100*(t-lo)/(hi-lo)+'%'
  const p=sample(d.rows,t)
  const key=p.exact?p.i:-p.i
  if(key===old)return
  old=key
  state.classList.toggle('exact',p.exact)
  state.textContent=p.exact?'Fix '+(p.i+1):p.gap.toFixed(2)+' s gap'
  state.title=(p.exact?'Cursor at an archived aircraft position':'Cursor between fixes '+(p.i+1)+' and '+(p.i+2))+'. Compare all releases'
  state.setAttribute('aria-label',state.title)
  for(const b of ticks)b.classList.toggle('exact',p.exact&&+b.dataset.fixTime===p.t)
 }
}

const m=x=>x==null?'—':x.toFixed(1)+' m'
const gap=p=>p.exact?'At fix':p.gap.toFixed(2)+' s'
const docs='https://github.com/danielroy96/learjet-60/blob/main/docs/receiver-check.md'
export function releaseComparison(s,d,dialog){
 const list=checkReleases(s,d),stats=d['release-fixes']
 const times=t=>clock(t,s.utc,true)
 const model=options.find(([key])=>s.run===key)[1]
 const zone=s.utc?'UTC':'EST'
 const set=(id)=>{
  const {left,center:p,right,across,distances}=list.find(item=>item.id===id)
  const desc=p.exact?'The release time coincides with archived fix '+(p.i+1)+'.':
   'The fixes are '+gap(p)+' apart. The jet moves about '+fmt(across)+' m horizontally and '+fmt(Math.abs(left.geo-right.geo))+' ft vertically between them.'
  const src=row=>!row.exact?'Model':row===p?'Fix + model':'Fix '+(row.i+1)
  const position=row=>`<button class="rf-position${row===p?' chosen':''}" data-fix-show="${id}" data-time="${row.t}" title="Show this time in the replay">
   <span>${src(row)}</span><time>${times(row.t)}</time><span>${row.lat.toFixed(5)}° N<br>${(-row.lon).toFixed(5)}° W</span>
   <span>${fmt(row.geo)} ft</span>${icon('ArrowUpRight',12)}</button>`
  const [raw,low,mid,high]=distances
  const note=mid==null?'The granular file stops before this release. We do not extend its path.':
    `The horizontal difference is <b>${m(mid)}</b> after shifting the Flightradar24 clock forward by ${stats.delay_s[2].toFixed(3)} s. It is ${m(raw)} with the original clocks. Using ${stats.delay_s[1].toFixed(3)} s or ${stats.delay_s[3].toFixed(3)} s gives ${m(low)} and ${m(high)}.`
  const rows=list.map(v=>`<button class="rf-record" data-fix-group="${v.id}" aria-pressed="${v.id===id}">
   <span>${v.id} · ${shortNames[v.id-1]}</span><time>${times(v.center.t)}</time>
   <span>${gap(v.center)}</span><span>${m(v.distances[2])}</span></button>`)
  return `<article class="rf-compare">
   <p>Model · ${model}</p>
   <h3>${id} · ${parts[id-1].name}</h3>
   <p>${desc} Select a position to open the four-second replay.</p>
   <div class="rf-position rf-heading"><span>Source</span><span>${zone}</span><span>Position</span><span>GNSS</span></div>
   ${[left,p,right].filter(Boolean).map(position).join('')}
   <p class="rf-note">${p.nic===0?'Position integrity was unknown at this time. ':''}The receivers tracked the aircraft. They did not identify when a part came off.</p>
   ${p.t>=64161?'<p>Five aircraft fixes match GNSS heights carried directly in RealTraffic’s decoded position messages. Cyan circles mark the matching fixes in the four-second view.</p><button class="text-link" data-study="heights">Inspect the five direct heights '+icon('ArrowRight',14)+'</button>':''}
   <button class="text-link" data-study="exposure" data-release-air="${id}">Compare air loads at group ${id} ${icon('ArrowRight',14)}</button>
   <h3>Do the two tracks agree?</h3>
   <p>${note}</p>
   <p>Choose a group. Gap is the interval between the adsb.lol fixes at its model time. Offset is the horizontal difference between the interpolated tracks after clock alignment.</p>
   <div class="rf-record rf-heading"><span>Group</span><span>${zone}</span><span>Gap</span><span>Offset</span></div>
   ${rows.join('')}
   <p class="fine">Both networks can receive the same broadcast. The offsets check replay consistency. They cannot establish position accuracy, component damage or the order of separation.</p>
   <details><summary>How the clocks were aligned</summary>
    <p>From 17:48 UTC, ${stats.matches} of ${stats.fixes} aircraft fixes had a Flightradar24 position within two metres and one second. We used the median timestamp difference. The two other shifts are the 5th and 95th percentiles of the matched differences. They illustrate timing sensitivity. No time on the replay was moved.</p>
    ${link(docs,'Method and sources')} · ${link('./data/release-fixes.json','Comparison data')}
   </details>
  </article>`
 }
 dialog('Aircraft fixes near release',set(s.piece))
 const bind=()=>{
  const root=document.querySelector('.rf-compare')
  for(const b of root.querySelectorAll('[data-fix-group]'))b.onclick=()=>{
   const id=+b.dataset.fixGroup
   root.outerHTML=set(id)
   bind()
   const current=document.querySelector('.rf-compare [aria-pressed="true"]')
   current.focus({preventScroll:true})
   document.querySelector('.dialog-inner').scrollTop=0
  }
 }
 bind()
}
