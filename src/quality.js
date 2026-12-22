import {fmt,clock} from './data.js'
import {kv,link,group,$,$$} from './ui.js'

// Extended records occur once every few track points. No backfilling.
export const accuracyFields=[
 ['nic','Position integrity · NIC'],['rc','Containment radius · RC'],['nac_p','Position accuracy · NACp'],
 ['nac_v','Velocity accuracy · NACv'],['nic_baro','Pressure integrity · NICbaro'],
 ['gva','Geometric vertical accuracy · GVA'],['sil','Source integrity · SIL'],
 ['sda','Design assurance · SDA'],['spi','Special identification · SPI'],['alert','Alert bit'],
 ['emergency','Transponder emergency field'],['squawk','Squawk in this record']
]
const recordLink='https://github.com/wiedehopf/readsb/blob/dev/README-json.md#trace-jsons'
export function qualityValues(p){
 return accuracyFields.map(([key])=>p.quality?.[key]??'')
}
export function qualitySummary(p,utc){
 if(!p.quality)return ''
 const raw=p.quality
 const entries=accuracyFields.map(([key,label])=>{
  const v=raw[key]
  return kv(label,key==='rc'&&v===0?'0 · unknown':v==null?'—':key==='rc'?v+' m':v)
 }).join('')
 const when=clock(p.qualityTime,utc,true)+' '+(utc?'UTC':'EST')
 return '<details class="quality-details"><summary>Receiver fields · '+when+'</summary>'+
  '<p>Latest extended record, '+fmt(p.t-p.qualityTime,2)+' s before the selected time. The receiver combines asynchronous messages. Missing fields are blank.</p>'+
  entries+
  '<p>NIC 0 means no assured containment. A zero radius cannot establish perfect accuracy. NACp is a separate category. The radio call and the transponder emergency field are different records.</p>'+
  '<p>'+link(recordLink,'readsb field definitions')+' · '+link('./data/a9ab17.json','Raw archive')+'</p></details>'
}

export function changes(rows){
 const status=['spi','nic','rc','nac_p','nic_baro']
 let prior
 const updates=[]
 for(const p of rows){
  if(p.qualityTime!==p.t)continue
  if(prior&&p.t>=64080){
   const fields=status.filter(k=>p.quality[k]!=null&&prior[k]!=null&&p.quality[k]!==prior[k])
   if(fields.length)updates.push({t:p.t,values:fields.map(k=>[k,prior[k],p.quality[k]])})
  }
  prior=p.quality
 }
 return updates
}
const pretty={nic:'NIC',rc:'RC',nac_p:'NACp',nic_baro:'NICbaro',spi:'SPI'}
const docs='https://github.com/danielroy96/learjet-60/blob/main/docs/'
export function receiverStudy(s,data){
 const {plateau}=data.comparison
 const stamp=t=>new Date(t*1000).toISOString().slice(11,23)
 return `<details class="timing-test" id="receiver-check">
  <summary>Compare the receivers and check the position quality</summary>
  <p>Flightradar24 and adsb.lol can receive the same broadcast. We compared both the recorded fixes and positions between them. Select a period below.</p>
  ${group([['0','All'],['1','Florida'],['2','5 min'],['3','17:48 UTC+']],'coverage','3')}
  <div class="coverage-stats"></div>
  <p class="fine">For each fix, we looked for coordinates within 2 m and less than 1 s apart. For the intermediate check we applied the median offset, ignored positions less than 0.20 s from either fix, then measured horizontal distances to the replay. These differences cannot detect an error shared by both receivers.</p>
  <h3>What does a third archive add?</h3>
  <p>The RealTraffic project contains 1,542 distinct coordinates. From 17:48 UTC, 87 of the 128 replay fixes had a match within a second and 2 m in its KMZ track. The exported pitch and roll values are all zero. No measured attitude series was available.</p>
  <p>The final exported coordinate matches this replay at 17:49:29 UTC. The last three KMZ descriptions repeat 7,825 ft, the last height derived by adding an offset to pressure altitude. The public viewer also has five direct heights. The final one matches the replay at <b>3,925 ft</b>.</p>
  <button class="text-link" data-study="heights">Compare the five direct heights</button><br>
  <button class="text-link" data-seek="64169">Open the matched position · ${clock(64169,s.utc,true)} ${s.utc?'UTC':'EST'}</button>
  <p class="fine">${link('https://www.flyrealtraffic.com/analysis/?p=efff00115952b572d7409033','RealTraffic project')} · ${link(docs+'additional-records.md','Records and comparison method')}</p>
  <h3>Can a faster receiver trace date the high point?</h3>
  <p>The higher-rate archive contains two observations of 37,325 ft just over a second apart. Its last 325 ft fix is within a tenth of a second of the open trace. Neither recorder clock bridges the difference from the preliminary report.</p>
  <p class="exchange-credit">Data courtesy of ADS-B Exchange · ${link('https://www.adsbexchange.com/data-products/sample-data/','Archive')}</p>
  <button class="text-link" data-study="crest">Compare both high points</button>
  <h3>Which messages stopped first?</h3>
  <p>Flightradar24 has ${plateau.count} consecutive altitude entries at ${fmt(plateau.altitude)} ft from ${stamp(plateau.first)} to ${stamp(plateau.last)} UTC. Later position messages have no altitude in that file. The open archive retains the value until the end. Neither source establishes how long the instrument itself displayed that value.</p>
  <h3>Changes in the final extended records · ${s.utc?'UTC':'EST'}</h3>
  <div class="status-jumps">${changes(data.rows).map(({t,values})=>'<button data-seek="'+t+'"><time>'+clock(t,s.utc,true)+'</time><b>'+values.map(([k,a,b])=>pretty[k]+' '+a+' → '+b).join(' · ')+'</b></button>').join('')}</div>
  <p class="fine">Choose a time to replay. The position integrity category (NIC) fell to zero while the position accuracy category (NACp) was still 10. RC is the reported containment radius in metres. SPI is a special identification bit. NICbaro relates to the barometric altitude integrity check. The changes mark their first appearance in the archive. They cannot establish pilot actions or a system failure.</p>
  <p>${link(docs+'receiver-check.md','Method and limitations')} · ${link('./data/comparison.json','Comparison data')} · ${link(recordLink,'Field definitions')}</p>
 </details>`
}
export function bindReceivers({comparison}){
 const buttons=$$('[data-coverage]')
 function update(i){
  const {matches:[total,,match],interpolated:q}=comparison.coverage[i]
  for(const b of buttons){
   const active=+b.dataset.coverage===i
   b.classList.toggle('active',active)
   b.setAttribute('aria-pressed',active)
  }
  $('.coverage-stats').innerHTML='<section>'+kv('Fixes matched at 2 m',fmt(match)+' / '+fmt(total))+kv('Median time offset','+'+fmt(q.shift,3)+' s')+kv('Intermediate positions',fmt(q.n))+'</section><section>'+kv('Median difference',fmt(q.median,1)+' m')+kv('95th percentile',fmt(q.p95,1)+' m')+kv('Largest difference',fmt(q.maximum,1)+' m')+'</section>'
 }
 buttons.forEach(b=>b.onclick=()=>update(+b.dataset.coverage))
 update(3)
}

