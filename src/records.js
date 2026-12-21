import {clock,fmt,sample,START,END} from './data.js'
import {nearestFix,parseClock} from './view.js'
import {$,$$,icon,group,link} from './ui.js'

// The full archive includes ground reports. Never interpolate across those gaps.
export function records(s,data,dialog,onSeek){
 const trace=data.a9ab17.trace,ground=trace.slice(0,trace.length-data.rows.length)
 const groundRows=ground.map(([t,lat,lon,,gs],i)=>({t,lat,lon,gs,i}))
 const zone=s.utc?'UTC':'EST'
 const stamp=t=>clock(t,s.utc,true)
 let mode='replay',active
 const positions=()=>mode==='replay'?data.rows:groundRows
 const textFor=r=>mode==='replay'?[fmt(r.geo),fmt(r.baro),fmt(r.gs,1),fmt(r.track,1),fmt(r.rate)]:[fmt(r.gs,1),r.lat.toFixed(6),r.lon.toFixed(6)]
 const groundXY=p=>[38+(p.lon+97.663)*16500,29+(30.186-p.lat)*19050]
 const path=groundRows.map(p=>groundXY(p).map(n=>n.toFixed(1)).join(',')).join(' ')
 const at=sample(data.rows,s.t)
 dialog('Flight records',`<div class="records">
  <div class="records-mode">${group([['replay','Flight · 833'],['ground','Ground · 195']],'mode',mode)}<span>1 Nov 2026 · ${zone}</span></div>
  <form id="jump">
   <label for="go-time">Time · ${zone}</label><input id="go-time" type="text" spellcheck="false" maxlength="11" placeholder="HH:MM:SS.ss" autocomplete="off">
   <button type="submit">Go to time ${icon('ArrowRight',14)}</button>
  </form>
  <div id="jump-note" role="status"></div>
  <label class="snap-option"><input type="checkbox" id="snap" ${s.snap?'checked':''}> Snap the timeline to recorded fixes while dragging</label>
  <div class="ground-preview" hidden>
   <svg viewBox="0 0 170 180" role="img" aria-label="Ground reports at Austin-Bergstrom, north up">
    <path stroke="#314052" d="M10 45h150M10 90h150M10 135h150M42 10v160M85 10v160M128 10v160"/>
    <polyline points="${path}" stroke="#ffb454" stroke-width="1.7" stroke-linejoin="round" fill="none"/>
    <path d="M21 135V100" stroke="#b9c7de"/><path d="M21 95l-4 10 4-2 4 2Z" fill="#b9c7de"/>
    <text x="18" y="89">N</text><path d="M14 156v3h43v-3" fill="none" stroke="#b9c7de"/><text x="18" y="153">250 m</text>
    <circle id="ground-mark" r="4" fill="#fff" stroke="#18212b" stroke-width="1.6"/>
   </svg>
   <div><h3>Austin · AUS</h3><div id="ground-read"></div><p>Surface reports only. The line joins records in time order. Gaps reach almost 18 minutes.</p></div>
  </div>
  <div class="records-table"><table><thead></thead><tbody></tbody></table></div>
  <div class="records-foot">${link('./data/a9ab17.json','All 1,028 records · JSON')}<button class="text-link" data-action="csv">Flight · CSV ${icon('Download',14)}</button></div>
 </div>`)
 const input=$('#go-time'),note=$('#jump-note'),scroller=$('.records-table')
 $('#snap').onchange=e=>{s.snap=e.target.checked}
 function highlight(p,move=true){
  if(active)active.classList.remove('current')
  active=scroller.querySelector('tbody').rows[p.i]
  active.classList.add('current')
  if(move)scroller.scrollTop=active.offsetTop-(scroller.clientHeight-active.offsetHeight)/2
  if(mode==='ground'){
   const [x,y]=groundXY(p)
   $('#ground-mark').setAttribute('cx',x);$('#ground-mark').setAttribute('cy',y)
   $('#ground-read').textContent=stamp(p.t)+' · '+(p.gs==null?'Speed unknown':fmt(p.gs,1)+' kt')
  }
 }
 function preview(){
  const t=parseClock(input.value,s.utc)
  const rs=positions(),a=rs[0].t,b=rs.at(-1).t
  const valid=t!=null&&t>=a-1e-6&&t<=b+1e-6
  note.classList.toggle('error',!valid)
  $('#jump button').disabled=!valid
  if(!valid){note.textContent='Enter a time from '+stamp(a)+' to '+stamp(b)+'.';return null}
  const near=nearestFix(rs,t)
  highlight(near)
  const snap=s.snap||mode==='ground'
  note.textContent=Math.abs(near.t-t)<1e-6?'Recorded position · '+stamp(near.t):snap?'Nearest report · '+stamp(near.t):'Interpolated time · nearest fix at '+stamp(near.t)
  return snap?near.t:t
 }
 function render(){
  const flight=mode==='replay',rs=positions()
  $$('.records [data-mode]').forEach(el=>el.classList.toggle('active',el.dataset.mode===mode))
  input.value=stamp(flight?at.t:groundRows.at(-1).t)
  $('.snap-option').hidden=!flight
  $('.ground-preview').hidden=flight
  $('#jump button').innerHTML=(flight?'Go to time':'Find fix')+' '+icon('ArrowRight',14)
  const head=flight?['GNSS ft','Baro ft','GS kt','Track °','Rate ft/min']:['GS kt','Latitude','Longitude']
  scroller.querySelector('thead').innerHTML='<tr><th>'+zone+'</th>'+head.map(v=>'<th>'+v+'</th>').join('')+'</tr>'
  scroller.querySelector('tbody').innerHTML=rs.map(p=>'<tr><td><button type="button" data-row="'+p.i+'">'+stamp(p.t)+'</button></td>'+textFor(p).map(t=>'<td>'+t+'</td>').join('')+'</tr>').join('')
  preview()
 }
 $$('.records [data-mode]').forEach(el=>el.onclick=()=>{mode=el.dataset.mode;render()})
 function go(t){
  if(t==null)return
  if(mode==='ground'){input.value=stamp(t);preview();return}
  $('dialog').close()
  onSeek(Math.max(START,Math.min(END,t)))
 }
 scroller.onclick=e=>{
  const row=e.target.closest('tbody tr')
  if(row)go(positions()[row.sectionRowIndex].t)
 }
 input.oninput=preview
 input.onfocus=()=>input.select()
 $('#jump').onsubmit=e=>{e.preventDefault();go(preview())}
 render()
}
