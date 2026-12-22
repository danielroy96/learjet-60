import {$,$$,group} from './ui.js'
import {shortNames,options,trialSpread} from './drift.js'
import {fmt,clock,END} from './data.js'

export function rangeRows(d,id){
 const cases={...d.drift.scenarios}
 if(d['forecast-check'])cases.forecast=d['forecast-check'].trials
 return options.filter(([k])=>Object.hasOwn(cases,k)).sort(([a],[b])=>Number(a.startsWith('fixed'))-Number(b.startsWith('fixed'))).map(([key,label])=>({
  key,label,trial:cases[key][id-1]
 }))
}
const thresholds={near:250,windows:500,wide:1000}
export function releaseRanges(s,d,dialog,id=s.piece){
 const zone=s.utc?'UTC':'EST'
 let selection=id,threshold='windows'
 dialog('When could the piece have separated?',`<article class="release-ranges">
  <p>Each bar spans tested release times that put this group close to its recovery marker. The diamond is the closest fit in a run. A hollow diamond misses the selected distance. Choose a row to watch that run.</p>
  <button class="text-link" data-study="groups">Compare all eight groups</button>
  <label>Recovery group<select id="range-piece">${shortNames.map((title,i)=>'<option value="'+(i+1)+'" '+(id===i+1?'selected':'')+'>'+(i+1)+' · '+title+'</option>').join('')}</select></label>
  <div class="section-title"><b>Landing within</b>${group(Object.entries(thresholds).map(([k,n])=>[k,fmt(n)+' m']),'tolerance',threshold)}</div>
  <div id="range-result"></div>
  <p class="fine">The standard grid tests 77 drag values at each time under different winds or side forces. The separate 17 UTC forecast and the three fixed β rows are excluded from the count. The paired elevator examples assume a time and are excluded. The bars do not give probabilities.</p>
 </article>`)
 function draw(){
  const rows=rangeRows(d,selection)
  // Keep a common time scale, including the longest qualifying interval.
  const earliest=Math.min(...rows.flatMap(({trial:p})=>[p.release,...p[threshold].map(([a])=>a)]))
  const start=Math.floor(Math.min(earliest-1,END-35)/10)*10,end=64180
  const x=t=>100*(t-start)/(end-start)
  const time=t=>clock(t,s.utc,true)
  const txt=trialSpread(d,selection-1,threshold)
  const spans=trial=>trial[threshold].map(([a,b])=>time(a)+' to '+time(b)).join(' or ')
  const step=(end-start)>90?30:10
  const ticks=Array.from({length:Math.floor((end-start)/step)+1},(_,i)=>start+i*step).filter(t=>t<=END)
  const note=txt.count?txt.count+' of '+txt.total+' standard cases fit. Earliest and latest qualifying times are '+time(txt.first)+' and '+time(txt.last)+' '+zone+'.':'No standard case lands this close.'
  const rowsHTML=rows.map(({key,label,trial:p})=>{
   const good=p[threshold].length>0
   const name=label.replace('Variable drag · local winds','Base winds').replace('Side force toward ','Force ').replace(' · ≤15% of drag','').replace('Freeze weather at ','Weather ').replace('Fixed β · ','β ')
   const bars=p[threshold].map(([a,b])=>'<i style="left:'+x(a)+'%;width:'+Math.max(.3,x(b)-x(a))+'%"></i>').join('')
   const detail=(good?spans(p):'No qualifying time')+' · closest '+time(p.release)+' · '+fmt(p.miss)+' m'
   return '<button data-range-run="'+key+'" class="range-run '+(key==='fixed5'?'fixed ':'')+(key===s.run?'chosen':'')+'" aria-label="'+label+' · '+detail+'" title="'+detail+'"><span>'+name+'</span><div>'+bars+'<em class="'+(good?'fit':'')+'" style="left:'+x(p.release)+'%"></em></div><time>'+time(p.release).slice(3)+'</time></button>'
  }).join('')
  $('#range-result').innerHTML='<p>'+note+'</p><div class="range-run range-axis"><span>'+zone+' · '+time(start).slice(0,2)+' h</span><div>'+ticks.map(t=>'<small style="left:'+x(t)+'%">'+time(t).slice(3,8)+'</small>').join('')+'</div><span>Closest</span></div>'+rowsHTML
  $$('[data-tolerance]').forEach(b=>{
   b.classList.toggle('active',b.dataset.tolerance===threshold)
   b.setAttribute('aria-pressed',b.dataset.tolerance===threshold)
  })
 }
 $('#range-piece').onchange=e=>{selection=+e.target.value;draw()}
 $$('[data-tolerance]').forEach(b=>b.onclick=()=>{threshold=b.dataset.tolerance;draw()})
 draw()
}
