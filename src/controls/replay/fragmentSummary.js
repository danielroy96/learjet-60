import {clock,fmt,parts,sample} from '../../data.js'
import {casesFor,seconds,trialSpread} from '../../drift.js'
import {recoveryVector} from '../../partMap.js'

const coordinates=p=>p.lat.toFixed(3)+'° N, '+(-p.lon).toFixed(3)+'° W'

function timingNote(a,windows,zone){
 if(a.shared){
  if(!windows)return 'No shared release time for this set fits within 500 m of every marker.'
  const groups=(a.shared.length===1?'Group ':'Groups ')+a.shared.join(', ')
  return groups+' can fit within 500 m at '+windows+' '+zone+'.'
 }
 if(a.switchDelay!=null)return 'Both elevator groups share the best time for this change in effective drag area. Their individual delays are fitted independently.'
 if(a.tilt!=null)return 'The lift direction follows the changing air-relative velocity. The imposed tilt and incidence are sensitivity tests. No fragment attitude was measured.'
 if(a.addedDrag)return 'The extra drag is applied to the same square-plate case without refitting either piece.'
 if(a.forced)return a.ratio?
  'Release time fixed at the geometric high. The test fits glide direction, lift-to-drag ratio and drag response.':
  'Release time fixed for this comparison. Only the drag parameter varies.'
 return windows?'In this run, a landing within 500 m is possible for releases at '+windows+' '+zone+'.':
  'No tested release in this run landed within 500 m of the marker.'
}

// Per-selection quantities only. The live fragment position and height stay
// in fragmentTelemetry, on the same clock as the scene and chart.
export function fragmentSummary(s,data){
 const paths=casesFor(s,data)
 const index=s.piece-1,a=paths[index],target=parts[index]
 const initial=sample(data.rows,a.release)
 const stamp=t=>clock(t,s.utc,true),zone=s.utc?'UTC':'EST'
 const windows=a.windows.map(([start,end])=>stamp(start)+' – '+stamp(end)).join(' or ')
 const spread=trialSpread(data,index)
 const order=paths.slice().sort((p,q)=>p.release-q.release||p.id-q.id)
 const release=[
  ['Model release',coordinates(initial)],
  ['Height at release',fmt(initial.geo)+' ft GNSS'],
  ['Model fall time',seconds(a.touch-a.release)],
  ['Landing miss',fmt(a.miss)+' m'],
  [a.plate?'Initial β':'Mass / drag area · β',fmt(a.beta,a.beta>30?0:1)+' kg/m²']
 ]
 const offset=recoveryVector(a)
 const recovery=[
  ['Approx. recovery',coordinates(target)],
  ['Release to recovery',fmt(offset.distance/1000,2)+' km · '+(Math.round(offset.bearing)%360)+'° true']
 ]
 return {a,target,stamp,zone,order,release,recovery,spread,timing:timingNote(a,windows,zone)}
}
