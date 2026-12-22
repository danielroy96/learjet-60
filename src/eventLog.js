import {clock,events,fmt,parts,sample} from './data.js'
import {casesFor,options} from './drift.js'
import {group,icon} from './ui.js'

// Keep the source chronology untouched. Only mix in the selected estimates
// while the user has explicitly enabled fragment animation.
export function eventRows(s,d){
 const entries=events.map(([time,source,title,desc,approx],index)=>({time,source,title,desc,approx,index}))
 const rows=entries.filter(row=>s.filter!=='atc'||row.source==='ATC')
 if(s.shedding){
  for(const p of casesFor(s,d)){
   const geo=sample(d.rows,p.release).geo
   rows.push({time:p.release,source:'Model',title:p.id+' · '+parts[p.id-1].name,
    desc:'Estimated release at '+fmt(geo)+' ft GNSS. Separation time unknown.',id:p.id})
  }
 }
 return rows.sort((a,b)=>a.time-b.time||(a.id||0)-(b.id||0))
}
export function eventLog(s,d){
 const filters=group([['all','All'],['atc','ATC']],'filter',s.filter)
 const model=options.find(([key])=>key===s.run)?.[1]
 return `<div class="feed-head">
  <div class="section-title">${icon('Radio',18)}<h2>Event log</h2>${filters}
  <button class="log-parts" data-action="logParts" aria-pressed="${s.shedding}" title="Toggle modelled separations in the log and 3D replay">${icon(s.shedding?'Check':'Plus',13)}Parts</button></div>
  ${s.shedding?`<button class="log-case" data-page="fragments" title="Change fragment model"><span>Model · ${model}</span>${icon('ChevronRight',13)}</button>`:''}
 </div>
 <div class="log">${eventRows(s,d).map(({time,source,title,desc,approx,index,id})=>
  `<button data-log-time="${time}" ${id?'data-log-release="'+id+'"':'data-event="'+index+'"'} class="event"><i></i><div>
   <div class="ev-meta"><time>${approx||id?'≈ ':''}${clock(time,s.utc,!!id||source==='ADS-B')}</time><span>${source}</span></div>
   <b>${title}</b><p>${desc}</p></div></button>`
 ).join('')}</div>`
}
export function highlightEvents(time,piece,log){
 const entries=Array.from(log.children)
 const last=entries.findLast(el=>Number(el.dataset.logTime)<=time)
 const stamp=last?.dataset.logTime
 // Multiple groups can have one release time. Keep all of them highlighted.
 const current=entries.find(b=>b.dataset.logTime===stamp&&Number(b.dataset.logRelease)===piece)||last
 if(log.dataset.active===(stamp??'none')&&log.dataset.piece===String(piece))return
 log.dataset.active=stamp??'none'
 log.dataset.piece=piece
 for(const item of entries){
  const active=item.dataset.logTime===stamp
  item.classList.toggle('current',active)
  item.classList.toggle('past',Number(item.dataset.logTime)<Number(stamp))
  if(active)item.setAttribute('aria-current','time')
  else item.removeAttribute('aria-current')
 }
 log.scrollTop=current?current.offsetTop-Math.min(87,log.clientHeight*.27):0
}
