import {clock,fmt,END,NIC} from './data.js'
import {useRoll,orientationAt,flightPose} from './performance.js'
import {group,kv,warn,icon,link} from './ui.js'
const signed=n=>fmt(Math.abs(n))+'°'+(Math.abs(n)<.5?'':n>=0?' right':' left')
export function poseDialog(s,d,dialog){
 const t=Math.min(s.t,END)
 const est=orientationAt(d,t)
 const path=flightPose(d,t,false)
 const view=useRoll(s)?'roll':'track'
 const time=clock(t,s.utc,true)+' '+(s.utc?'UTC':'EST')
 const bank=(t,seconds)=>signed(orientationAt(d,t,seconds).bank)
 dialog('Aircraft orientation',`<article class="pose-method">
 ${warn('The archive contains no measured roll, heading or body pitch. Both poses are illustrations. The aircraft and its route use the same physical scale.')}
 ${group([['track','Flight path'],['roll','Modelled bank']],'pose',view)}
 <p><b>Flight path</b> aligns the nose with the ground track and geometric path angle. The wings stay level as a visual reference.</p>
 <p><b>Modelled bank</b> aligns the nose with the estimated velocity through the air. It tilts the wings using the force needed to follow the changing track and descent. It assumes negligible sideslip, angle of attack and side force. Those assumptions are especially uncertain in a loss of control.</p>
 ${!est?'<p>Local wind data cover only the final five minutes. The model falls back to the flight path elsewhere.</p>':`<h3>${time}</h3>
 ${kv('Ground track / path angle',fmt(path.track,1)+'° / '+fmt(path.slope,1)+'°')}
 ${kv('Model air track / slope',fmt(est.track,1)+'° / '+fmt(est.slope,1)+'°')}
 ${kv('Force direction · 8 seconds',signed(est.bank))}
 ${kv('3 s / 12 s comparison',bank(t,3)+' / '+bank(t,12))}
 ${est.shortened||t>=NIC?warn('At the end of the trace the calculation uses a shorter interval. The position integrity value drops to zero. Treat the last few seconds with extra caution.'):''}`}
 <h3>Compare the radio call</h3>
 <p>The crew reported a 60° bank at ${clock(64143,s.utc)}. The eight-second model gives ${bank(64143,8)}. Using three seconds gives ${bank(64143,3)}. A computed direction past 90° does not establish that the aircraft rolled inverted. The model cannot determine load direction relative to the airframe.</p>
 <p>Changing pose leaves the ADS-B positions, separation times and calculated landings unchanged. Top down shows the ground-track projection.</p>
 <p>${link('https://github.com/danielroy96/learjet-60/blob/main/docs/orientation.md','Method and checks')} · <button class="text-link" data-source="physics">References ${icon('ArrowUpRight',14)}</button></p></article>`)
}
