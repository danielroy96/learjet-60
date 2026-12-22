import {clock,events,END,parts} from './data.js'
import {casesFor,options} from './drift.js'
import {icon,warn} from './ui.js'

// One published chronology across the log, replay, comparison and chart.
// The final call time is 19 seconds after the reported bank, per NTSB p. 4.
export const references=[
 [64094.95,'High','GNSS high'],[64109,'Mayday','Mayday'],[64119,'Overspeed','Overspeed'],
 [64143,'60° bank','60° bank'],[64162,'Last call','Last call'],[END,'Last fix','Last fix']
].map(([t,short,label])=>{
 const index=events.findIndex(e=>e[0]===t)
 const [,source,name,description]=events[index]
 return {t,index,short,label,source,name,description}
})
export function referenceAt(time){
 return references.findLast(a=>a.t<=time)??references[0]
}
export function offsetsAt(release){
 return references.map(a=>({...a,delta:+(release-a.t).toFixed(2)}))
}
const interval=v=>v===0?'Same time':Math.abs(v).toFixed(2)+' s '+(v>0?'after':'before')

export function referenceRow(lo,hi,utc){
 const marks=references.filter(a=>a.t>=lo&&a.t<=hi)
 const show=marks.length>0
 const buttons=marks.map((a,i)=>{
  const pos=(a.t-lo)/(hi-lo)
  const title=[a.name,clock(a.t,utc,a.source==='ADS-B'),utc?'UTC':'EST',a.source].join(' · ')
  // Keep dots at exact times. Only the captions can move to the left.
  const beside=pos>.92||marks.length===1&&pos>.5?'end':pos<=.5?'start':''
  const compact=i&&pos>.92&&(a.t-marks[i-1].t)/(hi-lo)<.18
  return `<button data-call-ref="${a.t}" data-event="${a.index}" class="pt-ref ${beside} ${compact?'tight':''} ${a.source==='ATC'?'pt-atc':'pt-fix'}" style="left:${100*pos}%" aria-label="${title}" title="${title}">
   <i></i><span>${a.short}</span></button>`
 })
 return `<button class="pt-anchor" data-action="flightEvents"><span></span>${icon('ArrowUpRight',12)}</button>
  <div class="pt-refs ${marks.length===1?'single':''}">${show?buttons.join(''):'<button class="pt-other" data-action="flightEvents">Compare events</button>'}</div>
  <button class="pt-delta" data-action="flightEvents"></button>`
}
export function bindReference(root,utc){
 const name=root.querySelector('.pt-anchor'),read=root.querySelector('.pt-delta')
 const markers=root.querySelectorAll('[data-call-ref]')
 let previous=null
 return t=>{
  const event=referenceAt(t)
  if(event!==previous){
   previous=event
   const title=event.name+' · '+clock(event.t,utc,event.source==='ADS-B')+' '+(utc?'UTC':'EST')+' · Compare with selected release'
   name.firstElementChild.textContent=event.source+' · '+event.label
   name.title=read.title=title
   name.setAttribute('aria-label',title)
   for(const b of markers)b.classList.toggle('chosen',+b.dataset.callRef===event.t)
  }
  const v=+(t-event.t).toFixed(2)
  read.textContent=(v<0?'−':v>0?'+':'')+Math.abs(v).toFixed(2)+' s'
  read.setAttribute('aria-label','Cursor relative to '+event.label+' · '+interval(v)+' · Compare events')
 }
}

export function eventComparison(s,d,dialog){
 const a=casesFor(s,d)[s.piece-1],zone=s.utc?'UTC':'EST'
 const model=options.find(([key])=>s.run===key)?.[1]??''
 const stamp=(t,precise)=>clock(t,s.utc,precise)+' '+zone
 const rows=offsetsAt(a.release).map(r=>
  `<button class="ref-entry" data-ref-jump="${r.t}" title="${r.description}">
   <span><b>${r.label}</b><small>${r.source}</small></span>
   <time>${clock(r.t,s.utc,r.source==='ADS-B')}</time>
   <span>${interval(r.delta)}</span>${icon('ArrowUpRight',14)}
  </button>`)
 dialog('Separation and flight events',`<article class="ref-card">
  <p>Model · ${model}</p>
  <button class="ref-back" data-ref-jump="${a.release}"><b>${a.id} · ${parts[a.id-1].name}</b><time>${stamp(a.release,true)}</time>${icon('LocateFixed',15)}</button>
  <p>Select an event to move the replay there. The final column compares the modelled release of group ${a.id} with each event.</p>
  <div class="ref-entry ref-header"><span>Event</span><span>${zone}</span><span>Group ${a.id} release</span></div>
  ${rows.join('')}
  <p class="fine">The timeline shows seconds since the event named on the left. This table keeps the selected release fixed as you move the cursor.</p>
  ${warn('The radio calls use the NTSB chronology. A call can follow the event it describes. The two clocks may differ, and no call confirms a separation time. The last archived fix is above ground.')}
  <button class="text-link" data-action="fixComparison">Compare aircraft fixes near release ${icon('ArrowRight',14)}</button><br>
  <button class="text-link" data-study="offset">Check the radio and tracking clocks ${icon('ArrowRight',14)}</button>
 </article>`)
}
