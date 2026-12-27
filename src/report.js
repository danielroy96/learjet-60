import {END,PEAK,FREEZE,clock,fmt,sample} from './data.js'
import {highPoint,earlyEnd,studyMetrics} from './studyMetrics.js'
import {windExamples} from './windComparison.js'
import {calculationRecord,terminalValues,plateLoading,releaseEvidence,responseMisfit,centerShift} from './equations.js'
import {approach,contactAttitude,contactCentre,contactDelay,IMPACT} from './impact.js'
import {crater} from './craterProfile.js'
import {contactOrientation,trueHeading} from './siteGeometry.js'
import {wingLine} from './wingMark.js'
import {sectionTrial,rollTrial} from './sectionResponse.js'
import {laterCurve} from './tailLoad.js'
import {siteTrial} from './elevatorSites.js'
import {measuredMotion,observerMotion,relativeAngle} from './videoProjection.js'
import {easingFacts,estimateFor} from './newStudies.js'
import {trialComparison,firstGroup,earliestComparison} from './elevatorTiming.js'
import {$,icon,link} from './ui.js'

const caseUrl='https://www.ntsb.gov/investigations/Pages/ERA27MA026.aspx'
const preliminary='https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf'
const repo='https://github.com/danielroy96/learjet-60/blob/main/'
const method=(key,label)=>link(repo+'docs/'+key+'.md',label)
const study=(key,label)=>`<button class="text-link" data-study="${key}">${label}${icon('ArrowRight',14)}</button>`
const heading=(num,title)=>`<h2><span>${num}</span>${title}</h2>`
const tabulate=(caption,titles,rows)=>`<div class="paper-table" role="region" aria-label="${caption}" tabindex="0"><table>
 <caption>${caption}</caption><thead><tr>${titles.map(t=>`<th scope="col">${t}</th>`).join('')}</tr></thead>
 <tbody>${rows.map(r=>`<tr>${r.map((v,i)=>i?`<td>${v}</td>`:`<th scope="row">${v}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`

// Two plots with a common time base avoid any implied conversion between
// height and ground track. Only archived samples are plotted.
function figure(rows,s){
 const fixes=rows.filter(r=>r.t>=highPoint&&r.t<=END)
 const x=t=>66+(t-highPoint)/(END-highPoint)*642
 const axes=[
  ['Geometric height (ft)',39,[40000,20000,0],p=>p.geo,'height'],
  ['Ground track (° true)',179,[300,200,100],p=>p.track,'track']
 ]
 return `<figure class="study-plot"><svg viewBox="0 0 742 321" role="img" aria-label="Geometric height decreased while the ground track remained near 100 degrees for the initial 21 seconds. The airplane subsequently turned right.">
 <rect x="66" y="26" width="${x(earlyEnd)-66}" height="263" fill="currentColor" opacity=".055"/>
 ${axes.map(([label,y,values,get,cls])=>{
  const scale=v=>y+100*(values[0]-v)/(values[0]-values.at(-1))
  return `<text x="66" y="${y-18}" class="plot-title">${label}</text>
  ${values.map(v=>`<text x="56" y="${scale(v)+4}" text-anchor="end">${fmt(v)}</text><path d="M66 ${scale(v)}H708" stroke="currentColor" opacity=".25"/>`).join('')}
  <polyline class="plot-${cls}" stroke-width="2.1" fill="none" points="${fixes.map(p=>x(p.t).toFixed(1)+','+scale(get(p)).toFixed(1)).join(' ')}"/>
  ${fixes.filter(p=>[highPoint,earlyEnd,END].includes(p.t)).map(p=>`<circle class="plot-${cls}" cx="${x(p.t)}" cy="${scale(get(p))}" r="3.4"/>`).join('')}`
 }).join('')}
 ${[highPoint,earlyEnd,highPoint+40,highPoint+60,END].map(t=>`<path d="M${x(t)} 26V290" stroke="currentColor" opacity=".35" stroke-dasharray="4 4"/><text x="${x(t)}" y="308" text-anchor="middle">${fmt(t-highPoint,t===highPoint||t-highPoint===40||t-highPoint===60?0:2)} s</text>`).join('')}
 </svg><figcaption><b>Figure 1.</b> Elapsed time from the local geometric maximum at ${clock(highPoint,s.utc,true)} ${s.utc?'UTC':'EST'}. Shading identifies the first 21.05 s. Lines connect archived samples. Track is the direction of horizontal motion.</figcaption></figure>`
}

function factual(s,d,m){
 const zone=s.utc?'UTC':'EST',time=(t,precise=false)=>clock(t,s.utc,precise)
 const fixes=[highPoint,PEAK,64105.85,earlyEnd,64128.85,FREEZE,END].map(t=>sample(d.rows,t))
 return `<section class="paper-sheet">
  ${heading('1','Factual information')}
  <h3>1.1 History of flight</h3>
  <p>On November 1, 2026, about 1250 eastern standard time (EST), a Learjet 60, N722BD, was destroyed in an accident near Greenacres, Florida. Both pilots and seven passengers were fatally injured. Two persons on the ground sustained minor injuries. Aurora Aviation, Inc., doing business as Upper Jets, operated the on-demand flight under 14 CFR Part 135 from Austin, Texas, to North Eleuthera, Bahamas. [1]</p>
  <p>After descending from flight level (FL) 410 to FL350, the crew reported moderate turbulence, light clear ice, and altitude excursions. At ${time(64080)} ${zone}, the crew reported precipitation and requested FL370. Air traffic control (ATC) approved the climb. At ${time(64109)}, the first officer declared an emergency and reported a rapid descent. The first officer reported an overspeed 10 s later and a 60° bank at ${time(64143)}. The last transmission occurred at ${time(64162)}. These times are from the preliminary report. [1]</p>
  <h3>1.2 Surveillance data</h3>
  <p>The automatic dependent surveillance–broadcast (ADS-B) archive contained ${fmt(d.rows.length)} records in the replay interval. Table 1 lists selected observations. Geometric height is referenced to the WGS 84 ellipsoid. Flight levels use pressure altitude. [2]</p>
  ${tabulate('Table 1. Selected ADS-B records, November 1, 2026.',['Time ('+zone+')','Geometric (ft)','Pressure (ft)','Track (° true)','Groundspeed (kt)'],fixes.map(p=>[time(p.t,true),fmt(p.geo),fmt(p.baro)+(p.t>=FREEZE?'¹':''),fmt(p.track,1),fmt(p.gs,1)]))}
  <p class="paper-note">¹ The archive retained 8,750 ft for the final ${fmt(m.final.dt,2)} s. The geometric field continued to change. The final navigation integrity category was 0. An assured horizontal containment radius was unavailable.</p>
  <p>The transponder identification (IDENT) flag changed from off to on by ${time(64129.82)} and again by ${time(64155.53)}. The published recording contains no controller request for it. The data do not show whether the selections were deliberate. [2]</p>
  <h3>1.3 Wreckage and recorders</h3>
  <p>The primary impact area included the sidewalk and westernmost traffic lane. Investigators identified a right wing and winglet impression consistent with a magnetic heading of 011°. Three left elevator fragments were recovered at two locations, about 3.8 statute miles north-northwest and 1.3 statute miles north-northeast of the impact point. Other recovered material included delta fin and aileron skin. [1]</p>
  <p>The flight data recorder had been removed. The damaged cockpit voice recorder was under evaluation when the preliminary report was issued. As of December 27, 2026, the investigation docket remained unreleased. No recorded control positions were public. [1]</p>
  <div class="paper-actions">${study('heights','Inspect height messages')}${study('clock','Compare time sources')}<button class="text-link" data-page="site">Wreckage map${icon('ArrowRight',14)}</button></div>
 </section>`
}

function analysisSheet(s,d,m){
 const easing=easingFacts(d['pitch-recovery']),estimate=estimateFor('doubts',d)
 const {early,q1,q2,later,ratio,pair}=m,lift=d['lift-history'].summary
 const zone=s.utc?'UTC':'EST',time=t=>clock(t,s.utc,true)
 const cases=[['Gravity and drag','earlyPair'],['Gravity and drag','latePair'],['Directed lift, up to 165 s','glide165'],['Sustained glide after 15 s','glide15']]
 return `<section class="paper-sheet">
  ${heading('2','Analysis')}
  <h3>2.1 Development of the descent</h3>
  <p>The highest local pressure altitude was 1,550 ft below FL370. The local geometric maximum preceded the last observation at that pressure altitude by ${fmt(PEAK-highPoint,2)} s. During the ${fmt(early.dt,2)} s following the geometric maximum, the airplane lost ${fmt(-early.dh)} ft. The ${early.samples} reported ground tracks ranged from ${fmt(early.low,1)}° to ${fmt(early.high,1)}°. The small track change indicates that the rapid descent preceded the pronounced right turn. A change in roll could have preceded a measurable change in track. [2]</p>
  <p>Smoothed motion gave the lift coefficient relative to level flight without using weight. It fell to ${fmt(100*lift.minimum[1])}% of the level value by ${time(lift.minimum[0])}, with the 90% to 40% decline taking about ${fmt(d['lift-history'].observed_seconds_90_to_40)} s. With normal pitch stability, a gradual balance change or two steps fitted better than a gust or a single step. A sudden reduction of stability to near neutral could also produce a gradual response. The estimated nose-down moment then decreased by about ${easing.percent}%. Several mechanisms fit. [3]</p>
  ${figure(d.rows,s)}
  <h3>2.2 Estimated air loads and fragment motion</h3>
  <p>Estimated dynamic pressure increased from ${fmt(q1,1)} kPa at ${time(highPoint)} to ${fmt(q2,1)} kPa at ${time(later)} ${zone}, a factor of ${fmt(ratio,1)}. At fixed area and aerodynamic coefficient, force varies in the same proportion. Local airflow, surface deflection, hinge loads, and residual strength were unknown. The increase does not establish structural overload. [3]</p>
  ${tabulate('Table 2. Horizontal distance from the modeled landing to each mapped recovery location.',['Force model','Release ('+zone+')','Middle (m)','Outboard (m)'],cases.map(([label,k])=>[label,time(pair[k][0].release),...pair[k].map(v=>fmt(v.miss))]))}
  <p class="paper-note">Group 1 represents the middle section. Group 5 represents the two outboard pieces at one location. Each calculation begins with the airplane velocity. All cases use the same atmospheric analysis. Distances reflect the refined integration. [4]</p>
  <p>The geometric maximum supplied an independent early release time. The later time was selected to minimize the larger of the two distances, with a separate drag parameter for each group. The outboard solution reached the upper search limit of 300 kg/m² (table 3). Fitting the time favors the later case. Allowing directed lift also produced small distances for early separation. No observation established the fragments’ orientation or lift history. A joint fit to all eight sites, allowing lift and errors in wind, position and drag, gave a first release at about ${clock(estimate.first[1],s.utc)} (90% range ${clock(estimate.first[0],s.utc)} to ${clock(estimate.first[2],s.utc)}) and a last at about ${clock(estimate.last[1],s.utc)}. [4]</p>
  <div class="paper-actions">${study('elevator','Examine trajectories')}${study('duration','Test glide duration')}${study('loads','Examine dynamic pressure')}</div>
 </section>`
}

function sensitivitySheet(s,d){
 const zone=s.utc?'UTC':'EST',time=t=>clock(t,s.utc,true)
 const grid=d['elevator-limits']
 const cap=(set,limit)=>set.caps.find(c=>c.maxBeta===limit).shared
 const baseline=cap(grid,300),lower=cap(grid,100),low=cap(grid,30)
 const finePair=limit=>cap(grid.fine,limit).map(p=>fmt(p.miss)).join(' and ')
 const rows=[300,100,30,1000].map(limit=>{
  const pair=cap(grid,limit)
  return [fmt(limit),time(pair[0].t),...pair.map(p=>fmt(p.miss))]
 })
 const handbook='https://www.faa.gov/about/office_org/headquarters_offices/ast/media/Flight_Safety_Analysis_Handbook_final_9_2011v1.pdf#page=104'
 const earlier='https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GenerateNewestReport/64960/pdf'
 const briefing='https://www.youtube.com/watch?v=_7aLwIMptyc&t='
 return `<section class="paper-sheet">
  <h3>2.3 Sensitivity to the ballistic coefficient</h3>
  <p>For a given air density and airspeed, a larger ballistic coefficient, <i>β</i>, produces less drag per unit mass (equations 13–14). The outboard group reached the upper limit of the baseline search. The mass, projected area, retained balance weights and orientation of the recovered pieces were unknown.</p>
  <p>We varied the upper limit for both groups while retaining the same wind field and initial velocity rule. Each group could have a different constant <i>β</i>. At each candidate time, we selected the smallest horizontal miss for each group. The selected shared time minimized the larger of these two distances. The model excluded lift and separation impulse. [4]</p>
  ${tabulate('Table 3. Effect of the upper limit on shared release time and horizontal miss.',['β limit (kg/m²)','Release ('+zone+')','Middle (m)','Outboard (m)'],rows)}
  <p class="paper-note">The ${fmt(grid.testCount)} trajectories covered ${fmt(grid.timeCount)} times and ${grid.betaCount} coefficients. The largest tested values below 100 and 30 were ${fmt(lower[1].beta,2)} and ${fmt(low[1].beta,2)} kg/m². The final row tests an extension beyond the baseline range. The outboard fit in that row was ${fmt(cap(grid,1000)[1].beta,1)} kg/m².</p>
  <p>Lowering the limit from 300 to 30 kg/m² moved the best shared release ${fmt(low[0].t-baseline[0].t,2)} s later. At limits of 100 kg/m² or less, no tested time placed both groups within 500 m. The 500 m criterion is a comparison distance. It has no assigned probability.</p>
  <p>A finer search included the exact lower limits and 0.05 s increments during the final 45 s. In ${fmt(grid.fine.testCount)} trials, the result at 300 kg/m² was unchanged to the precision shown. At 100 and 30 kg/m² the best times moved 0.15 s earlier, with misses of ${finePair(100)} m and ${finePair(30)} m, respectively. The inferred time depended more on the allowed drag range than on numerical spacing.</p>
  <p>For illustration, a thin plate tumbling randomly at Mach 0.3, with width greater than one fifth of its length, has an approximate mean projected area <i>A</i> of 4/π² times its face area <i>S</i>. With a drag coefficient of 0.75, the fitted outboard value implies the following mass per unit face area.</p>
  ${plateLoading(baseline[1].beta)}
  <p class="paper-note">The ${link(handbook,'FAA Flight Safety Analysis Handbook, §§6.4.3–4, table 6-3')} supplies the plate approximation. It does not identify the aerodynamic properties of these fragments. See ${method('control-surfaces','elevator construction')} and the ${link(repo+'public/data/elevator-limits.json','numerical results')}.</p>
  <h3>2.4 Pitch control and recovery</h3>
  <p>At the ${link(briefing+'265s','November 3 NTSB briefing')}, Member Thomas Chapman left open whether separation contributed to loss of control or resulted from the forces on the airplane. At ${link(briefing+'531s','08:51 in the briefing')}, he questioned whether the elevator would have been effective at the reported speed even if it had remained attached. The available evidence does not establish whether recovery was possible.</p>
  <p>In a Learjet 36 accident, the NTSB placed loss of control before right elevator separation. During recovery, a cabin equipment operator heard a loud bang and felt a pronounced shudder. The vibration then subsided. The pilots recalled wind noise and shuddering without a distinct bang. The missing elevator was identified after landing. See ${link(earlier+'#page=2','LAX07TA051, pp. 2–4')}.</p>
  <p>The account does not identify the instant of fracture. With flaps at or below 3° and a functioning system, the six continuous trim examples predicted a cockpit indication during the Mayday call for each assumed delay. Some brief movements could escape detection. The edited ATC recording cannot establish whether the cockpit indication sounded. [7]</p>
  <div class="paper-actions">${study('weights','Vary the drag limit')}${study('offset','Check the ATC recording')}</div>
 </section>`
}

// Each tick represents one tested release. Keep the actual spacing, including
// the fitted time just 0.50 s before the next regularly sampled release.
function timingFigure(scan,s){
 const x=t=>(93+548*(t-scan[0].t)/(scan.at(-1).t-scan[0].t)).toFixed(2)
 const counts=scan[0].cases.map((_,i)=>scan.filter(p=>Math.max(...p.cases[i].miss)<=500).length)
 return `<figure class="study-plot"><svg viewBox="0 0 724 197" role="img" aria-label="Number of tested release times meeting the distance criterion for each lift limit. ${scan[0].cases.map(({cap},i)=>(cap===null?'All durations':cap+' seconds')+', '+counts[i]+' of '+scan.length).join('. ')}.">
 <text class="plot-title" x="5" y="16">Lift limit</text>
 <text class="plot-title" x="367" y="16" text-anchor="middle">Time of release (${s.utc?'UTC':'EST'})</text>
 <text class="plot-title" x="714" y="16" text-anchor="end">Count</text>
 ${[64095,64110,64125,64140,64155].map(t=>`<path d="M${x(t)} 22V169" stroke="currentColor" opacity=".25" stroke-dasharray="3 2"/><text x="${x(t)}" y="187" text-anchor="middle">${clock(t,s.utc)}</text>`).join('')}
 ${scan[0].cases.map(({cap},i)=>{
  const y=34+21*i
  return `<text x="60" text-anchor="end" y="${y+4}">${cap===null?'All':cap+' s'}</text>
   ${scan.map(p=>{
    const ok=Math.max(...p.cases[i].miss)<=500
    return `<path d="M${x(p.t)} ${y-(ok?7:2)}v${ok?14:4}" stroke="currentColor" stroke-width="${ok?2.5:1.4}" opacity="${ok?1:.52}"/>`
   }).join('')}<text x="714" text-anchor="end" y="${y+4}">${counts[i]}/${scan.length}</text>`
 }).join('')}
 </svg><figcaption><b>Figure 2.</b> Hourly wind analysis. Long marks indicate that both calculated landings were within 500 m of the mapped locations. Short marks indicate that the criterion was not met. The last row includes gliding to ground contact.</figcaption></figure>`
}

function elevatorSheet(s,d){
 const {scan,tests,delay,vertical:[climb]}=d['turning-glide'],staged=d['elevator-split'].cases.staged
 const {fit,free,late}=d['assembly-replay'].cases
 const maximum=v=>Math.max(...v.children.map(p=>p.miss))
 const {centers,channels}=d['descent-profile'],time=t=>clock(t,s.utc),zone=s.utc?'UTC':'EST'
 const angle=i=>fmt(channels.geo.windows[4][i].angle,1).replace('-','−')+'°'
 const first=k=>tests[k].cases.find(v=>v.pair.every(p=>p.miss<=500))?.cap??'—'
 const rows=[['Hourly analysis','analysis'],['Radar adjustment','radar'],['Earlier forecast','forecast']]
 const wind=windExamples(d)
 const fits=scan.filter(p=>Math.max(...p.cases[1].miss)<=500)
 return `<section class="paper-sheet">
  <h3>2.5 Descent profile and elevator loading</h3>
  <p>The descent did not steepen continuously. Ground path angles derived from 4 s intervals centered on ${time(centers[1])}, ${time(centers[2])} and ${time(centers[3])} ${zone} were ${angle(1)}, ${angle(2)} and ${angle(3)}, respectively. The airplane continued to lose altitude. These changes do not identify a control input or the condition of the elevators. [2, 7]</p>
  <p>A change in pitch control effectiveness and the physical departure of a section could occur at different times. The change in pitching moment due to a loss of tail force depends on the direction of that force (equation 22). The available evidence did not establish the tail load immediately before separation.</p>
  <h3>2.6 Effect of lift, wind and subsequent fragmentation</h3>
  <p>A second trajectory model allowed the direction of lift to change with the airflow after ${delay} s of tumbling. At each release time the two groups shared a lift tilt angle. Their masses per unit area, angles of attack and glide durations could differ. The maximum tumbling ballistic coefficient was about 105 kg/m². [8]</p>
  ${timingFigure(scan,s)}
  <p>With lift limited to 60 s, only ${fits.length} times met the criterion, all during the descent between ${clock(fits[0].t,s.utc,true)} and ${clock(fits.at(-1).t,s.utc,true)} ${zone}. Requiring a horizontal airspeed of at least 10 m/s during gliding eliminated all three fits. Longer glides admitted early separation. The 500 m criterion was selected for comparison. The unevenly spaced trials do not provide probabilities.</p>
  ${tabulate('Table 4. First tested lift duration limit meeting the distance criterion.',['Wind field','At geometric high (s)','During descent¹ (s)'],rows.map(([label,k])=>[label,first('high-'+k),first('later-'+k)]))}
  <p class="paper-note">¹ The later time, ${clock(d.elevator.pair.latePair[0].release,s.utc,true)} ${zone}, was selected in the drag analysis. Each wind field was fitted separately.</p>
  <p>Holding fragment properties fixed across the three wind fields gave a different result (equation 27). With up to 60 s of lift, none of seven trial times met the criterion in all three fields. The largest miss was ${fmt(wind.high/1000,2)} km at the geometric high. Its smallest value was ${fmt(wind.bank)} m at the nominal time of the bank report.</p>
  <p>In a separate trial the airplane was still climbing at the selected release time of ${clock(climb.t,s.utc,true)} ${zone}. The reported geometric rate was +${fmt(climb.fpm)} ft/min. Sustaining lift for ${climb.example.map(p=>fmt(p.duration)).join(' and ')} s produced distances of ${climb.example.map(p=>fmt(p.miss)).join(' and ')} m. The ability of the recovered sections to maintain these glides is unknown.</p>
  <p>A single assembly departing at the geometric high and dividing ${fmt(staged.split-staged.release,1)} s later missed by ${staged.children.map(p=>fmt(p.miss)).join(' and ')} m. Its mass per area was below all construction estimates with the balance weight retained. [8]</p>
  <p>With the weight retained, a fitted glide of ${fmt(fit.duration)} s after release at ${clock(fit.release,s.utc,true)} ${zone} gave a larger miss of ${fmt(maximum(fit))} m. The computed load showed no increase to explain division. For identical masses and final drag, the closest of 512 free-rotation trials missed by ${fmt(maximum(free)/1000,2)} km. A later direct release at ${clock(late.release,s.utc,true)} gave ${fmt(maximum(late))} m without sustained lift. These times were fitted or assumed. [8]</p>
  <div class="paper-actions">${study('profile','Descent angles')}${study('turning','Test release times')}${study('windfit','Compare winds')}${study('split','Staged separation')}${study('assembly','Free rotation')}</div>
 </section>`
}

function orderSheet(s,d){
 const zone=s.utc?'UTC':'EST',time=t=>clock(t,s.utc,true).replace(/\.00$/,'').replace(/(\.\d)0$/,'$1')
 const trial=trialComparison(d,'broad').filter(r=>[64095,64109,64119,64143].includes(r.t))
 const early=earliestComparison(d,'broad'),mass=earliestComparison(d,'weighted')
 const [lo,mid,hi]=firstGroup(d).time,heavy=firstGroup(d,'weighted').time
 const isolated=d['elevator-sites'].figure
 const separate=siteTrial(isolated,'broad','lift',50,50),limited=siteTrial(isolated,'weighted','lift',10,5)
 const score=v=>fmt(v,2).replace('-','−')
 return `<section class="paper-sheet">
  <h3>2.7 Separation of individual elevator sections</h3>
  <p>The middle section and two outboard pieces were recovered at two locations. A fit that requires both groups to leave together could obscure an earlier release of one section. This analysis allowed the two groups to separate at different times. It retained common wind and map errors and a separate release interval for the other six groups. [1, 4]</p>
  <p>Each trial restricted one or both elevator groups to a six-second interval. An unrestricted group could separate at any time from ${time(d['first-elevator'].baseline.broad.trials[0].limits[0])} to ${time(END)} ${zone}. The integration included uncertainty in drag and sustained lift. The first column of results uses the original joint fit.</p>
  ${tabulate('Table 5. Change in natural log likelihood from the best of 13 trial intervals in each column.',['Center ('+zone+')','Both','Middle only','Outboard only'],trial.map(r=>[time(r.t),...['paired','middle','outboard'].map(k=>score(r[k]))]))}
  <p>Near the geometric high the fit deteriorated less when the restriction applied only to the middle section. A second integration extended the search to 107 overlapping intervals. Both groups still fit best during the descent. Adjacent intervals use much of the same information.</p>
  <p>With both times unrestricted, the median time of the first elevator release was ${time(mid)} ${zone}. The central 90% of the model distribution extended from ${time(lo)} to ${time(hi)}. With estimated masses and lower assumed frequencies of gliding the median shifted to ${time(heavy[1])}. No measured fragment masses were available.</p>
  <h3>2.8 First separation relative to the onset of the descent</h3>
  <p>For each event, the analysis compared both groups separating later with at least one group separating by that time. The comparison accounts for the unequal time available on either side. The fractions assigned to both releases occurring later were <i>p</i> before fitting and <i>q</i> after fitting. Positive values of the log ratio of mean likelihoods, <i>K</i>, favor later separation.</p>
  ${releaseEvidence()}
  <p>At the geometric high the broad model gave <i>p</i> = ${fmt(d['first-elevator'].baseline.broad.trials[0].prior_after[1],5)} and <i>q</i> = ${fmt(d['first-elevator'].baseline.broad.trials[0].fitted_after[1],5)}. These values depend on the assumed distributions and the flight model. They do not express the probability of a cause.</p>
  ${tabulate('Table 6. Log ratio K for first separation after each reference event.',['Event ('+zone+')','Broad','By section¹'],early.landmarks.map(({t,value},i)=>[['Lift decline','Geometric high','Mayday','Overspeed'][i]+' · '+time(t),score(value),score(mass.landmarks[i].value)]))}
  <p class="paper-note">¹ The section estimates also reduce the assumed glide shares from 50% for both to 10% for the middle and 5% for the outboard group. The inferred lift decline is approximate. Radio calls retain the published times. The clock difference discussed in section 2.11 is unresolved.</p>
  <p>All 16 combinations of time bounds, fragment assumptions and horizontal velocity timing favored later separation. Advancing the velocities by ${fmt(early.lead,2)} s changed <i>K</i> by less than 0.04. When the other six locations were omitted, the two elevator sites alone gave <i>K</i> = ${score(separate.ratio)} and ${score(limited.ratio)} at the inferred lift decline, respectively, for the two cases in table 6. They cannot date initial damage to an attached section.</p>
  <div class="paper-actions">${study('sites','Two elevator sites')}${study('separate','Test individual releases')}${study('estimate','Compare all eight groups')}</div>
 </section>`
}

function responseFigure(plot,cut,s){
 const x=t=>61+(t-cut)*53.9,y=v=>24+(-v-80)*1.49
 const path=a=>a.map(([t,v])=>x(t).toFixed(1)+','+y(v).toFixed(1)).join(' ')
 const [record,loss,trim]=plot.series
 return `<figure class="study-plot report-rates"><svg viewBox="0 0 628 213" role="img" aria-label="Vertical velocity leveled near minus 106 meters per second. Both examples continued to steepen.">
  <text x="61" y="15" class="plot-title">Vertical velocity (m/s)</text>
  ${[-80,-100,-120,-140,-160,-180].map(v=>`<text x="54" y="${y(v)+5}" text-anchor="end">${String(v).replace('-','−')}</text><path d="M61 ${y(v)}H600" stroke="currentColor" opacity=".28"/>`).join('')}
  ${[0,2,4,6,8,10].map(i=>`<text x="${x(cut+i)}" y="196" text-anchor="middle">${i} s</text>`).join('')}
  <polyline class="plot-height" points="${path(loss.points)}" fill="none" stroke-width="2.6"/>
  <polyline class="plot-track" points="${path(trim.points)}" fill="none" stroke-width="2.6" stroke-dasharray="8 4"/>
  ${record.points.map(([t,v])=>`<circle fill="currentColor" cx="${x(t)}" cy="${y(v)}" r="3.4"/>`).join('')}
  <text x="600" y="15" text-anchor="end">Seconds after ${clock(cut,s.utc)} ${s.utc?'UTC':'EST'}</text>
 </svg><figcaption><b>Figure 3.</b> Geometric rates in the archive (points), early elevator loss (solid) and gradual trim (dashed). The models used the parameters fitted through the cutoff and a bank estimate from the subsequent trajectory.</figcaption></figure>`
}

function sequenceSheet(s,d){
 const zone=s.utc?'UTC':'EST',time=(t,precise=false)=>clock(t,s.utc,precise)
 const value=(v,n=2)=>fmt(v,n).replace('-','−')
 const cases=d['tail-load'].filter(v=>v.mode==='gap'&&[-.4,-.24,-.22].includes(v.start))
 const follow=d['tail-continue']
 const plot=laterCurve(follow,{loadMode:'gap',loadChoice:'-0.22',loadTilt:'1',loadChannel:'vertical'})
 const a=d['tail-sites'].broad[0]
 const speed=v=>value(v,1)+' m/s'
 return `<section class="paper-sheet">
  <h3>2.9 Early elevator loss and the initial descent</h3>
  <p>The fixed-mass example removed the aerodynamic effect of the entire left elevator over 0.50 s. A wing and tail model related the change in lift and pitching moment to the load carried by the tail. The estimated change in pitching moment slope was +${value(cases[0].final-cases[0].start,3)} rad⁻¹. A negative slope indicates a restoring moment. A value near zero indicates little static pitch stability. [7]</p>
  <p>The fit used 17 geometric heights, 75 groundspeeds and 64 vertical rates from ${time(64080.9,true)} to ${time(follow.cut)} ${zone}. The velocity reports covered a 12.44 s gap in the position archive. The second schedule advanced velocities 0.21 s. Each model allowed changes in thrust, drag and wind. The three cases represent assumed starting conditions. The actual stability, tail load and control positions were unknown. [2, 6, 7]</p>
  ${tabulate('Table 7. Initial and final pitching moment slopes and discrepancy scores.',['Initial (rad⁻¹)','Final (rad⁻¹)','Aligned','Earlier'],cases.map(r=>[
    value(r.start),(r.final>0?'+':'')+value(r.final,3),value(r.adaptive),value(d['tail-load'].find(v=>v.mode==='gap_advanced'&&v.start===r.start).adaptive)]))}
  ${responseMisfit()}
  <p class="paper-note">For each channel <i>k</i>, <i>n</i> is the sample count and ŷ and <i>y</i> are the modeled and recorded values. The scales σ are 12 m, 1 m/s and 2.5 m/s for height, groundspeed and vertical velocity, respectively. A lower score indicates closer agreement within a column. Scores do not measure probabilities.</p>
  <p>The −0.22 rad⁻¹ case placed this change near ${time(64090)}. The fit required little downward tail load and wind changes near both limits of 5 m/s. With the same drag and thrust allowances but only the background wind, the aligned score increased to ${value(d['tail-wind'].gap[0][1])}. A slow trim change also reproduced the initial descent. [7]</p>
  <h3>2.10 Checks against later motion and recovery locations</h3>
  ${responseFigure(plot,follow.cut,s)}
  <p>At ${time(plot.last,true)} ${zone}, the archive showed ${speed(plot.at)}. The elevator-loss and trim examples predicted ${speed(plot.fit)} and ${speed(plot.trim)}, respectively. Neither reproduced the easing of the descent. The difference could reflect a further change in control, loading or airflow, or limitations of the model.</p>
  <p>Using only the two elevator sites, the analysis compared release during ${time(64088)}–${time(64092)} with release from ${time(64092)} through ${time(END,true)}. The early interval was selected after examining the fits. With equal shares of falling and gliding, the natural log ratio of mean likelihoods favoring the later interval was ${value(a[0][0])} for simultaneous releases and ${value(a[1][0])} for separate release times. Both tests assume separate flight after release. They cannot exclude a detached assembly that later divided. [4, 7, 8]</p>
  <div class="paper-actions">${study('loss','Compare the sequence')}${study('stability','Examine the tail')}${study('trim','Check alert timing')}</div>
 </section>`
}

function sectionSheet(s,d){
 const zone=s.utc?'UTC':'EST',time=t=>clock(t,s.utc,true)
 const fmtN=(n,d=2)=>(n>0?'+':'')+fmt(n,d).replace('-','−')
 const rows=[
  ['Span','centralSpan','weak','fixed'],
  ['Span','centralSpan','weak','loaded'],
  ['Area','centralArea','weak','loaded'],
  ['Whole','complete','weak','loaded'],
  ['Span','centralSpan','positive','loaded'],
  ['Area','centralArea','positive','loaded']
 ].map(([name,cutShape,cutLevel,cutModel])=>{
  const state={cutShape,cutLevel,cutModel,cutLoad:'nominal',cutSchedule:'gap',cutChannel:'vertical',cutTilt:'1',cutRoll:'100'}
  const pitch=sectionTrial(d,state),roll=rollTrial(d,state)
  return {name,...pitch,roll}
 })
 const example=rows[1],bare=rows[0],late=rows[4]
 const r=example.roll,track=d['roll-track']
 const mass=d['cut-reference'].cuts.centralSpan.loaded.body
 const count=Object.values(d['section-response']).filter(v=>v.later).length
 const sweep=Object.values(d['roll-response'].rows).map(v=>v.delta)
 const alt=rows.map(x=>[x.name+' '+fmt(x.mass,2),fmtN(x.active.initial,3),fmt(x.active.score,2),
   fmtN(x.plot.lastError[0],1),fmtN(x.plot.lastError[2],1),fmt(x.roll.delta,2)+'°'])
 return `<section class="paper-sheet">
  <h3>2.11 Extent of elevator loss and effect of mass departure</h3>
  <p>Three pieces of left elevator were recovered away from the impact site. With an effective inboard remnant, matching the construction estimate to the tail drawing by span or area removed about 63% or 73% of the estimated restoring effect of the entire left elevator. The fracture line and actual mass were unknown. [1, 7, 8]</p>
  <p>For a departing mass <i>m</i> located a distance <i>l</i> aft of the original center of gravity, the forward shift follows from the first moment of mass. The reference calculation used <i>m</i> = 8.142 kg, <i>l</i> = 8.198 m and an initial mass <i>M</i> = 8,750 kg.</p>
  ${centerShift(mass)}
  <p>The change of reference added a nose-down moment under positive normal force. The calculation also reduced mass and pitch inertia. Each case in Table 8 allowed changes in wind, thrust and drag and used the aligned velocities. Only the surface effect was removed in the first case. In the whole-effect case the inboard remnant was ineffective.</p>
  ${tabulate('Table 8. Initial fits, later errors and conditional right turn.',['Loss (kg)','Slope','Score','Δh (m)','Δw (m/s)','Turn'],alt)}
  <p class="paper-note">Mass is the amount removed. Initial slopes are in rad⁻¹. The score covers the fit through ${clock(64113,s.utc)}. Δh and Δw are predicted minus recorded geometric height and vertical rate at ${time(late.plot.stop)} ${zone} with the inferred force tilt. Turn is the modeled change in mean direction in Section 2.12.</p>
  <p>All ${count} continuations predicted an excessive descent rate at the last of 12 subsequent reports under both bank assumptions. The first case finished ${fmt(Math.abs(bare.plot.lastError[0]),1)} m above the reported height, but the root mean square height error was ${fmt(bare.plot.rms[0],1)} m. The fifth case fit the early motion more closely and then passed ${fmt(Math.abs(late.plot.lastError[0]))} m below the last comparison height.</p>
  <p>The fitted cases also underestimated groundspeed. An additional force along the air path imposed the change in groundspeed estimated from subsequent velocity messages. In the second case this reduced the magnitude of the final speed error from ${fmt(Math.abs(example.plot.lastError[1]),1)} to ${fmt(Math.abs(example.corrected[1].speed),1)} m/s but increased the vertical-rate discrepancy from ${fmt(Math.abs(example.plot.lastError[2]),1)} to ${fmt(Math.abs(example.corrected[1].rate),1)} m/s. The latter increased in all ${count} cases. The added force was unconstrained. [6, 7]</p>
  <h3>2.12 Lateral motion</h3>
  <p>Between ${time(track.t0)} and ${time(track.t1)} ${zone}, the observed direction changed ${fmt(r.observed.local,2)}° right after correction for the local direction of north. The comparison used 3 s means at either end. Earlier, near ${time(64090)}, a small leftward change in reported velocity was also compatible with a straight line through the 24 position cells. [2, 6]</p>
  <p>At the central roll inertia and damping, the ${sweep.length} unopposed estimates gave ${fmt(Math.min(...sweep),2)}° to ${fmt(Math.max(...sweep),2)}° right. An assumed 5° left-bank offset reduced the second case from ${fmt(r.delta,2)}° to ${fmt(r.delta-5*r.r.unitBank,2)}° right. The effect of the preceding turn, sideslip, lateral wind and opposing moments was uncertain. This check does not measure bank or control movement.</p>
  <p class="paper-note">${method('partial-loss','Partial separation and mass')} · ${method('speed-check','Groundspeed test')} · ${method('rolling-moment','Roll response')} · ${method('direction-check','Position cells')}</p>
  <div class="paper-actions">${study('partial','Compare partial loss')}${study('loss','Examine the fixed-mass case')}</div>
 </section>`
}


function imageFigure(rows,clip){
 const views=[
  ['WPEC',clip],
  ['North fixed',observerMotion(rows,false,false)],['North level',observerMotion(rows,false,true)],
  ['South fixed',observerMotion(rows,true,false)],['South level',observerMotion(rows,true,true)]
 ]
 return `<figure class="study-plot projected-motion">
  <div>${views.map(([name,{points,dx,dy,angle}],i)=>{
   const k=86/dy
   const pts=points.map(p=>[64+(p.x-points[0].x-dx/2)*k,31+(p.y-points[0].y)*k])
   const b=pts.at(-1),cls=i?'plot-track':'plot-height'
   return `<svg viewBox="0 0 128 149" role="img" aria-label="${name}, down and to the ${dx<0?'left':'right'} at ${fmt(angle,1)} degrees below image horizontal">
    <text x="64" y="15" class="plot-title" text-anchor="middle">${name}</text>
    <path d="M14 31H114M14 74H114M14 117H114" stroke="currentColor" stroke-width=".8" opacity=".38"/>
    <path d="M${b[0]} 31V117" stroke="currentColor" stroke-dasharray="4 3"/>
    <polyline class="${cls}" points="${pts.map(p=>p.join(',')).join(' ')}" fill="none" stroke-width="2.6"/>
    ${pts.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.4" class="${cls}"/>`).join('')}
    <text x="64" y="140" text-anchor="middle">${fmt(angle,1)}°</text>
   </svg>`
  }).join('')}</div>
  <figcaption><b>Figure 4.</b> Apparent motion from top to bottom. Each view uses equal horizontal and vertical scales and the same plotted vertical displacement. The four modeled positions are 0.13 s apart. They have no established time correspondence with the video positions.</figcaption>
 </figure>`
}

function terminalSheet(s,d){
 const zone=s.utc?'UTC':'EST',time=t=>clock(t,s.utc,true)
 const a=approach(d.rows),record=d['video-screen']
 const clip=measuredMotion(record,160)
 const angles=record.cuts.map(c=>measuredMotion(record,c).angle)
 const relative=record.background.patches.map(p=>relativeAngle(clip,p))
 const bounds=values=>fmt(Math.min(...values),1)+'° to '+fmt(Math.max(...values),1)+'°'
 const equations=terminalValues(a,clip)
 const motion=contactOrientation(d,true,END)
 return `<section class="paper-sheet">
  <h3>2.13 Final position and ground contact</h3>
  <p>The preliminary report placed the 325 ft observation at ${clock(64182,s.utc)} ${zone}. The archive placed it at ${time(END)}, 9.25 s earlier. The difference remains unresolved. The final archived position was about ${fmt(a.height)} m above and ${fmt(Math.hypot(a.east,a.south))} m southeast of the site reference. [1, 2, 6]</p>
  <p>The last ground track was ${fmt(a.last.track,1)}° true. At that fix, the force model gave ${fmt(motion.bank,1)}° right bank and a nose azimuth of ${fmt(motion.track,1)}° true. In plan, the span perpendicular pointed ${fmt(motion.normal,1)}° true, ${fmt(motion.offset,1)}° from the NTSB heading of ${fmt(trueHeading,1)}° true. At contact the replay assumes ${fmt(contactAttitude.bank)}° right bank, ${fmt(-contactAttitude.slope)}° nose down and a nose azimuth of ${fmt(contactAttitude.track)}° true, about ${fmt(360+trueHeading-contactAttitude.track)}° from the reported heading. Projecting the main leading edge along the path onto the road gives a perpendicular of ${fmt(wingLine('front').normal,1)}° true. Its agreement with the reported direction does not establish heading. The agency’s method is unknown. [1, 9]</p>
  <p>The replay extends the trajectory to estimated nose contact. In the assumed attitude, the nose was ${fmt(contactCentre.height,2)} m below the aircraft reference point. Dividing the remaining vertical distance by the downward speed measured from a second dashcam gave the following time interval. [9]</p>
  ${equations.time}
  <p>The displayed path was offset up to ${fmt(Math.hypot(...a.miss),1)} m during the final 7.11 s of archive time to align the model with the site. The projection then traveled ${fmt(a.speed*contactDelay,1)} m horizontally at the last reported speed and track, ${fmt(-a.slope,1)}° below horizontal. The contact time of ${time(IMPACT)} ${zone} is illustrative. [6, 9]</p>
  <p>The NTSB described a crater approximately 19 by 15 ft (5.8 by 4.6 m) spanning the sidewalk and westernmost lane. Soil was displaced westward. The site view uses the reported dimensions. The center, orientation and main trails of loose material were measured in aerial video. The assumed ${crater.depth} m depth and surface fractures are illustrative. A separate model of the debris field was fitted to the NTSB outline. No impact energy was inferred. [1, 9]</p>
  <h3>2.14 Video evidence</h3>
  <p>Five samples from a WPEC broadcast yielded four distinct image positions. Within a fixed area of sky in the 363 × 645 pixel image, the analysis identified pixels with luma below 160 on a 0–255 scale. From the first to the last sample, their centroid moved ${fmt(-clip.dx,2)} pixels left and ${fmt(clip.dy,2)} pixels down. The inclination relative to the image horizontal was calculated as follows. [9]</p>
  ${equations.angle}
  <p>Varying the threshold from 130 to 175 gave ${bounds(angles)}. Subtracting the displacement of each of three roadside features separately gave ${bounds(relative)}. These ranges describe sensitivity to image selection criteria and reference features. The camera position, orientation and exposure were unknown. One position repeated in the edit. No speed was inferred from the playback times.</p>
  ${imageFigure(d.rows,clip)}
  <p>The modeled cameras were positioned 150 m north and 160 m south of the reference point. At each station, changing the camera direction altered the apparent angle without changing the flight path. A separate dashcam sequence showed a changing outline and a disturbance at road level before a bright region expanded. The images did not establish airborne ignition, loss of an entire wing, or the time of the first elevator fracture. An altered still was excluded. [9]</p>
  <div class="paper-actions">${study('imprint','Inspect the wing mark')}${study('video','Examine video measurements')}${study('gap','Compare trajectories')}<button class="text-link" data-action="wingCompare">Compare wing directions${icon('ArrowRight',14)}</button><button class="text-link" data-action="toImpact">Inspect the crater${icon('ArrowRight',14)}</button></div>
 </section>`
}

function conclusions(d){
 const studyImages=d['elevator-image']
 const shutter=studyImages.shutter.indexOf(60)
 const values=studyImages.views.map(v=>v.frames[shutter])
 const range=(f,n)=>{
  const all=values.map(f)
  return fmt(Math.min(...all),n)+' to '+fmt(Math.max(...all),n)
 }
 return `<section class="paper-sheet">
  <h3>2.15 Visibility of the elevator sections</h3>
  <p>The midpoint test used two observers, two camera directions and banks of 0° and ${fmt(studyImages.views[1].bank,1)}° right. Across these eight views, removing the middle and outboard left elevator sections reduced projected area by ${range(f=>100*f.loss/f.area,2)}% in a 1,920 × 1,080 pixel image with a 1/60 s exposure. The largest change in any pixel’s coverage ranged from ${range(f=>100*f.peak,1)} percentage points. Opaque silhouettes against a uniform background cannot establish detectability in actual footage. [10]</p>
  <div class="paper-actions">${study('silhouette','Test exposure and bank angle')}</div>
  <h3>2.16 Assessment of the initiating event</h3>
  <p>The crew reported light clear ice, moderate turbulence and precipitation. At 11 km above mean sea level the nearest radar mosaic column increased from 16.5 to 27 dBZ between 17:46:37 and 17:48:37 UTC. Contributing scans differed in time. These data cannot establish turbulence intensity at the airplane or ice accumulation. [1, 5]</p>
  <p>An atmospheric disturbance, reduced aerodynamic margin or a pitch control malfunction could have contributed. With normal stability, the estimated moment change was equivalent to ${fmt(d['pitch-model'].equivalents.stabilizer_deg[0],1)}° of stabilizer movement. Public information did not establish angle of attack, trim, airframe icing, pilot inputs, or autopilot status. Early loss fitted part of the motion under restrictive stability and force assumptions. That example missed the subsequent easing of the descent.</p>
  ${heading('3','Conclusions')}
  <h3>3.1 Findings of this study</h3>
  <ol class="paper-findings">
   <li>The airplane did not attain the cleared flight level during the attempted climb over Florida.</li>
   <li>The increase in descent rate preceded the substantial rightward change in ground track. The available surveillance data did not establish the onset of bank.</li>
   <li>Lift relative to dynamic pressure fell over many seconds before the overspeed report.</li>
   <li>The continued reduction in geometric height was inconsistent with level flight at 8,750 ft.</li>
   <li>The two elevator locations favored later release under both falling and gliding assumptions. The inferred release times were sensitive to fragment properties and to the possibility of subsequent breakup.</li>
   <li>The videos were consistent with a steep descent. The apparent motion did not resolve pitch and bank angles or the sequence of structural failures.</li>
  </ol>
  <h3>3.2 Sequence assessment</h3>
  <p class="paper-conclusion"><b>Separation during the descent best fit the recovery locations.</b> Confidence in that sequence was moderate. Confidence in the timing and order of individual releases was low. The evidence did not establish whether aerodynamic loading caused separation or whether earlier damage contributed to the descent. This study makes no determination of probable cause.</p>
  <h3>References</h3>
  <ol class="paper-references">
   <li>${link(preliminary,'NTSB preliminary report, ERA27MA026, pp. 1–7')} · ${link(caseUrl,'Investigation status')} · ${link('https://web.ntsb.gov/Docket/?NTSBNumber=ERA27MA026','Docket')} · ${method('evidence-review','Record review')}</li>
   <li>${link('https://github.com/adsblol/globe_history_2026/releases/tag/v2026.11.01-planes-readsb-prod-0','adsb.lol, November 1, 2026')} · ${link(repo+'public/data/a9ab17.json','Trace A9AB17')} · ${method('time-check','Time comparison')}</li>
   <li>${link('https://rapidrefresh.noaa.gov/hrrr/','NOAA, High-Resolution Rapid Refresh')} · ${link(repo+'public/data/air.json','Atmospheric samples')} · ${method('load-check','Motion')} · ${method('lift-history','Lift and drag')} · ${method('pitch-model','Pitch model')} · ${method('pitch-recovery','Later pitch change')}</li>
   <li>${method('fragment-method','Trajectories')} · ${method('recovery-map','Figure 4 map')} · ${method('glide','Directed lift')} · ${method('combined-release','Joint fit')} · ${method('elevator-order','Individual releases')} · ${method('elevator-sites','Two sites')}</li>
   <li>${method('radar-times','NOAA radar volumes and Multi-Radar Multi-Sensor reflectivity times')}</li>
   <li>${method('observer','Observer geometry')} · ${method('velocity-timing','Velocity and position timing')} · ${method('onset-timing','Velocity observations')}</li>
   <li>${method('descent-profile','Descent angles')} · ${method('elevator-response','Pitch response')} · ${method('elevator-records','FAA service records')} · ${method('tail-plan','Stability')} · ${method('tail-load','Sequence tests')} · ${method('trim-signal','Trim alerts')}</li>
   <li>${method('turning-glide','Turning glides')} · ${method('wind-envelope','Three wind fields')} · ${method('elevator-split','Staged separation')} · ${method('assembly','Matched masses')}</li>
   <li>${method('final-gap','Projection to contact')} · ${method('visual-evidence','WPEC and Kuusisto recordings')} · ${link(repo+'public/data/video-screen.json','Pixel measurements')} · ${method('wing-mark','Wing projection')}</li>
   <li>${method('elevator-image','Elevator silhouette and exposure calculations')} · ${link(repo+'public/data/elevator-image.json','Numerical results')}</li>
  </ol>
  <div class="paper-actions">${study('methods','Calculation record')}${study('rays','Radar sampling times')}${study('motion','Timing of possible damage')}</div>
 </section>`
}

function paper(id,label,subtitle,body,s){
 const isStudy=id==='independent-report'
 return `<details class="paper" id="${id}">
  <summary><span class="paper-symbol">${icon(isStudy?'FileText':'ChartNoAxesCombined',20)}</span>
   <span><b>${label}</b><small>${subtitle}</small></span>${icon('ChevronDown',18)}
  </summary>
  <div class="paper-inner">
   <div class="paper-actions paper-tools"></div>
   <div class="paper-head">
    <div class="eyebrow">Independent analysis &nbsp; / &nbsp; December 27, 2026</div>
    <h2>${isStudy?'In-flight loss of control and component separation':'Calculation record'}</h2>
    <div class="paper-id">Learjet 60, N722BD · Greenacres, Florida · November 1, 2026</div>
    <p class="paper-note">This study is independent of the National Transportation Safety Board (NTSB). The information in investigation ERA27MA026 is preliminary and subject to change. Times are ${s.utc?'coordinated universal time (UTC)':'eastern standard time (EST, UTC−5)'} unless indicated.</p>
   </div>
   ${body}
  </div>
 </details>`
}

export function independentStudy(s,d){
 const m=studyMetrics(d)
 return `<div id="study-files">
  ${paper('independent-report','Independent accident study','Factual information, analysis, findings and references',factual(s,d,m)+analysisSheet(s,d,m)+sensitivitySheet(s,d)+elevatorSheet(s,d)+orderSheet(s,d)+sequenceSheet(s,d)+sectionSheet(s,d)+terminalSheet(s,d)+conclusions(d),s)}
  ${paper('calculation-record','Calculation record','Equations, units, adjustable inputs and worked results',calculationRecord(s,d,m),s)}
 </div>`
}

// The browser's print command uses a single open document. Preserve the
// reader's disclosure state and scroll position on return from the dialog.
let printing
export function printStudy(id){
 const target=document.getElementById(id)
 if(!target?.matches('.paper'))return
 printing?.()
 const wasOpen=target.open
 const scroll=$('#analysis').scrollTop,top=window.scrollY
 target.open=true
 target.classList.add('printing')
 document.body.classList.add('study-print')
 const cleanup=()=>{
  target.classList.remove('printing')
  document.body.classList.remove('study-print')
  target.open=wasOpen
  $('#analysis').scrollTop=scroll
  window.scrollTo(0,top)
  window.removeEventListener('afterprint',cleanup)
  printing=null
 }
 printing=cleanup
 window.addEventListener('afterprint',cleanup,{once:true})
 try{window.print()}catch(e){cleanup();throw e}
}
