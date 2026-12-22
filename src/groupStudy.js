import {clock,fmt,parts,sample} from './data.js'
import {casesFor,shortNames} from './drift.js'
import {groupRun,minimumTimes} from './grouping.js'
import {$,$$,group,icon,link} from './ui.js'

const radii={250:'near',500:'windows',1000:'wide'}
const counts=[1,2,3,4,5,6,7,8]
export function groupStudy(s){
 return `<details id="groups-test">
 <summary>Which pieces could have come off together? · Compare all 8</summary>
 <p>We tried every way of assigning the eight recovery groups to one or more release times. For each choice we looked for the <b>smallest possible worst landing miss</b> on the model grid. Each group can have a different drag response. All use the same weather.</p>
 <div class="cluster-options">
  <div><b>Weather</b>${group([['main','Base winds'],['forecast','17 UTC forecast']],'group-weather',s.groupWeather)}</div>
  <div><b>Landing within</b>${group(Object.keys(radii).map(r=>[r,fmt(+r)+' m']),'group-radius',String(s.groupRadius))}</div>
 </div>
 <div class="cluster-grid">
  <div>
   <h3>Number of release times</h3>
   <div id="group-count">${counts.map(n=>'<button data-group-count="'+n+'"><b>'+n+'</b><small></small></button>').join('')}</div>
   <p class="fine">Below each number is the largest miss in metres. Eight lets every group choose its own time.</p>
   <div id="group-rows"></div>
   <div class="cluster-key"><span><i></i> Individual range</span><span><em></em> Fitted time</span><span><em class="outside"></em> Outside range</span></div>
   <p class="fine">Each bar shows times that work for that piece alone. Diamonds aligned vertically share a release time. Select any row to open that moment on the flight timeline.</p>
  </div>
  <div>
   <div id="group-score" aria-live="polite"></div>
   <div id="group-moments"></div>
   <button id="group-play" class="text-link">${icon('Play',14)} Watch together from the jet</button>
   <p id="group-sensitivity"></p>
  </div>
 </div>
 <details><summary>Spacing of the tests and other assumptions</summary>
 <p id="group-fine"></p>
 <p>We tested 4,140 ways to divide eight sites into sets. The base and forecast replays use the same 700 possible times and 77 drag values. The finer check adds samples during the final 45 seconds, testing every 0.05 s and 305 drag values there. The landing distance threshold changes the bars and the count of possible groupings. It does not move the fitted points.</p>
 <p>The recovered pieces could have broken away from a larger fragment after it left the jet. Their lift, tumbling and movements after landing are unknown. Different wind assumptions can change which pieces fit together. These results cannot establish the number of failures or identify the initiating event.</p>
 <p>${link('https://github.com/danielroy96/learjet-60/blob/main/docs/group-releases.md','Calculation and checks')} · ${link('./data/group-releases.json','Numerical results')}</p></details>
 </details>`
}

export function bindGroups(s,d){
 const file=d['group-releases']
 const zone=s.utc?'UTC':'EST'
 const time=t=>clock(t,s.utc,true)
 // All independent intervals in either weather field fit on this same axis.
 const x=t=>(t-64138)/36*100
 const fmtm=v=>fmt(v)+' m'
 function show(){
  const weather=s.groupWeather,n=s.groupCount,cut=s.groupRadius,rad=file.radii.indexOf(cut)
  const run=groupRun(weather,n)
  const curve=file.models[weather],solution=curve[n-1],dense=file.dense[weather]
  const min=minimumTimes(curve,rad),fine=minimumTimes(dense,rad)
  const individuals=casesFor({run:weather},d)
  const trials=casesFor({run},d).slice().sort((a,b)=>a.release-b.release||a.id-b.id)
  for(const b of $$('[data-group-count]')){
   const k=+b.dataset.groupCount,m=curve[k-1].miss
   b.setAttribute('aria-pressed',String(k===n))
   b.setAttribute('aria-label',k+' release '+(k===1?'time':'times')+' · largest miss '+fmtm(m))
   b.lastElementChild.textContent=fmt(m)
   b.classList.toggle('fits',m<=cut)
  }
  for(const k of ['groupWeather','groupRadius']){
   const key=k==='groupWeather'?'weather':'radius'
   for(const b of $$('[data-group-'+key+']')){
    const active=b.dataset[k]===String(s[k])
    b.classList.toggle('active',active)
    b.setAttribute('aria-pressed',String(active))
   }
  }
  const ticks=[0,10,20,30]
  const hours=time(64140).slice(0,5)
  $('#group-rows').innerHTML='<div class="g-row g-axis"><span>'+hours+' '+zone+'</span><div>'+
   ticks.map(v=>'<small style="left:'+x(64140+v)+'%">'+v+'s</small>').join('')+'</div><span>Time</span></div>'+
   trials.map(a=>{
    const spans=individuals[a.id-1][radii[cut]]
    const okay=spans.some(([l,h])=>l<=a.release&&a.release<=h)
    const bars=spans.map(([lo,hi])=>'<i style="left:'+x(lo)+'%;width:'+Math.max(.25,x(hi)-x(lo))+'%"></i>').join('')
    const help=a.id+' · '+parts[a.id-1].name+' · model '+time(a.release)+' '+zone+' · miss '+fmtm(a.miss)+' · individual times '+(spans.map(([l,h])=>time(l)+'–'+time(h)).join(' or ')||'none')
    return '<button class="g-row" data-group-jump="'+a.id+'" data-group-run="'+run+'" aria-label="'+help+'" title="'+help+'"><span><b>'+a.id+'</b>'+shortNames[a.id-1]+'</span><div>'+bars+'<em class="'+(okay?'':'outside')+'" style="left:'+x(a.release)+'%"></em></div><time>'+time(a.release).slice(6)+'</time></button>'
   }).join('')
  const combinations=solution.fits[rad],possible=file.partitions[n-1]
  $('#group-score').innerHTML='<div><span>Largest miss</span><strong>'+fmtm(solution.miss)+'</strong></div><div><span>Groupings within '+fmtm(cut)+'</span><strong>'+fmt(combinations)+' / '+fmt(possible)+'</strong></div>'
  $('#group-moments').innerHTML=solution.blocks.map(({t,ids})=>{
   const geo=sample(d.rows,t).geo
   return '<button data-group-jump="'+ids[0]+'" data-group-run="'+run+'"><div><time>'+time(t)+' '+zone+'</time><span>'+fmt(geo)+' ft GNSS</span></div><b>'+(ids.length===1?'Group ':'Groups ')+ids.join(' · ')+'</b>'+icon('ChevronRight')+'</button>'
  }).join('')
  $('#group-play').dataset.groupRun=run
  $('#group-play').dataset.groupJump=trials[0].id
  const cases=Object.entries(file.models).filter(([name])=>name!=='forecast').map(([,a])=>minimumTimes(a,rad))
  const same=cases.filter(k=>k===min).length
  const noFit=cases.filter(k=>k===null).length
  const cap=fmtm(cut)
  $('#group-sensitivity').innerHTML='<b>At least '+min+' separate times</b> are needed to get all eight sites within '+cap+' in this run. '+same+' of 17 standard cases have the same minimum. '+noFit+' cannot fit every site even with eight free times. None of these counts gives the odds of an actual breakup sequence.'
  $('#group-fine').textContent='For '+n+' release '+(n===1?'time':'times')+', the largest miss changes from '+fmtm(solution.miss)+' to '+fmtm(dense[n-1].miss)+' on the finer grid. At '+cap+', the minimum number of times '+(min===fine?'stays at '+min:'changes from '+min+' to '+fine)+'.'
 }
 for(const b of $$('[data-group-count],[data-group-radius],[data-group-weather]'))b.onclick=()=>{
  if(b.dataset.groupCount)s.groupCount=+b.dataset.groupCount
  if(b.dataset.groupRadius)s.groupRadius=+b.dataset.groupRadius
  if(b.dataset.groupWeather)s.groupWeather=b.dataset.groupWeather
  show()
 }
 show()
}
