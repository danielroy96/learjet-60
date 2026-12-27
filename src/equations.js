import {clock,fmt,END,NIC,turn} from './data.js'
import {highPoint,worksheet,endpointResidual,plateMassPerArea} from './studyMetrics.js'
import {windExamples} from './windComparison.js'
import {eyeHeight} from './observer.js'
import {icon,link} from './ui.js'

// Native MathML gives the fractions, roots, and indices semantic structure.
// Each numbered expression also has an accessible description.
const row=x=>'<mrow>'+x+'</mrow>'
const op=x=>'<mo>'+x+'</mo>'
const v=x=>'<mi>'+x+'</mi>'
const roman=x=>'<mi mathvariant="normal">'+x+'</mi>'
const scalar=(x,places=0)=>fmt(x,places).replace('-','−')
const n=(x,places=0)=>(x<0?op('−'):'')+'<mn>'+scalar(Math.abs(x),places)+'</mn>'
const vector=x=>'<mi mathvariant="bold">'+x+'</mi>'
const frac=(a,b)=>'<mfrac>'+row(a)+row(b)+'</mfrac>'
const sub=(x,i)=>'<msub>'+x+row(i)+'</msub>'
const sq=x=>'<msup>'+row(x)+n(2)+'</msup>'
const root=x=>'<msqrt>'+x+'</msqrt>'
const unit=x=>'<mspace width="0.22em"/><mtext>'+x+'</mtext>'
const eq=op('='),approx=op('≈'),times=op('×'),minus=op('−'),plus=op('+'),comma=op(',')
const fn=x=>'<mspace width="0.14em"/>'+roman(x)+'<mspace width="0.14em"/>'
const brackets=x=>op('(')+x+op(')')
const norm=x=>'<mo stretchy="false">‖</mo>'+x+'<mo stretchy="false">‖</mo>'
const delta=x=>v('Δ')+v(x)
const formula=(number,label,body)=>`<div class="formula"><div><math xmlns="http://www.w3.org/1998/Math/MathML" display="block" aria-label="${label}">${body}</math></div>${number==null?'':'<span>('+number+')</span>'}</div>`
const caseLink=(key,label)=>`<button class="text-link" data-study="${key}">${label}${icon('ArrowRight',13)}</button>`
const wind=vector('W'),ground=vector('v'),relative=vector('u')
const speed=sub(v('V'),roman('a')),east=sub(v('v'),roman('E')),north=sub(v('v'),roman('N')),up=sub(v('v'),roman('U'))
const q=v('q'),g=v('G'),rho=v('ρ'),chi=v('χ')
const zone=s=>s.utc?'UTC':'EST'
const reportUrl='https://github.com/danielroy96/learjet-60/blob/main/'
const nasa='https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/'

function kinematics(s,o){
 const {p,at,dt,span,dh,a,b,velocity,horizontal,angle,speed,short}=o
 const time=t=>clock(t,s.utc,true)
 const ref=p.exact?'Archived position':'Interpolated position across a '+fmt(p.gap,2)+' s interval'
 const rate=sub(v('r'),roman('h'))
 return `<section class="paper-sheet">
  <h2><span>A</span>Flight path</h2>
  <p><b>${time(at)} ${zone(s)}.</b> ${ref}. The horizontal speed was ${fmt(p.gs,1)} kt and the true ground track was ${fmt(p.track,1)}°. Positive axes are east, north, and up. Results use unrounded inputs. Intermediate values are rounded for display.</p>
  ${at>=NIC?'<p class="paper-caution">The reported navigation integrity category was 0. The code did not provide a horizontal containment radius. Near the endpoint, rates depend strongly on the differencing interval.</p>':''}
  <h3>A.1 Geometric vertical speed</h3>
  <p>Let <i>h</i> denote geometric height in feet and <i>t</i> denote time in seconds. The selected interval is ${span} s. ${short?'The interval is truncated at the final observation.':'The interval is centered on the evaluation time.'} Heights between adjacent records are linearly interpolated.</p>
  <dl class="paper-values">
   <div><dt>Initial height at ${time(a.t)}</dt><dd>${fmt(a.geo,1)} ft</dd></div>
   <div><dt>Final height at ${time(b.t)}</dt><dd>${fmt(b.geo,1)} ft</dd></div>
   <div><dt>Change in height (Δ<i>h</i>)</dt><dd>${scalar(dh,1)} ft</dd></div>
   <div><dt>Elapsed time (Δ<i>t</i>)</dt><dd>${fmt(dt,2)} s</dd></div>
  </dl>
  ${formula(1,'Vertical speed in feet per minute equals 60 times height change in feet divided by elapsed seconds',rate+eq+n(60)+frac(delta('h'),delta('t'))+approx+n(o.rate)+unit('ft/min'))}
  ${formula(2,'Upward velocity in meters per second equals 0.3048 times the height change in feet divided by elapsed seconds',up+approx+n(.3048,4)+times+frac(n(dh,1),n(dt,2))+approx+n(velocity[2],2)+unit('m/s'))}
  <h3>A.2 Velocity resolved along local axes</h3>
  <p>The conversion factors are 0.3048 m/ft and 1,852 m per nautical mile. Let <i>G</i> denote horizontal groundspeed in m/s and <i>χ</i> denote true track clockwise from north. Trigonometric calculations use radians.</p>
  ${formula(3,'Horizontal groundspeed converted from knots to meters per second',g+approx+n(p.gs,1)+times+frac(n(1852),n(3600))+approx+n(horizontal,2)+unit('m/s'))}
  ${formula(4,'Eastward velocity equals groundspeed times the sine of true track',east+eq+g+fn('sin')+chi+approx+n(velocity[0],2)+unit('m/s'))}
  ${formula(5,'Northward velocity equals groundspeed times the cosine of true track',north+eq+g+fn('cos')+chi+approx+n(velocity[1],2)+unit('m/s'))}
  ${formula(6,'Flight-path angle from upward velocity and horizontal speed',sub(v('γ'),roman('g'))+eq+roman('atan2')+brackets(up+comma+g)+approx+n(angle,1)+op('°'))}
  ${formula(7,'Earth-relative speed from horizontal and vertical components',norm(ground)+eq+root(sq(g)+plus+sq(up))+approx+n(speed,1)+unit('m/s'))}
  <p class="paper-note">The vertical component is an interval mean. Horizontal components apply at the evaluation time. The ground-relative flight-path angle does not measure airplane pitch. A negative value indicates descent.</p>
  <div class="paper-actions"><button class="text-link" data-seek="${at}" data-to="flight">Replay this time${icon('ArrowRight',13)}</button>${caseLink('trace','Height channels')}</div>
 </section>`
}
function atmosphere(s,o){
 const {air,velocity,wind:w,relative:u,sound}=o
 const k=v('κ'),R=v('R'),T=v('T'),a=v('a')
 return `<section class="paper-sheet">
  <h2><span>B</span>Estimated airspeed and dynamic pressure</h2>
  <p><b>${clock(o.at,s.utc,true)} ${zone(s)} · ${fmt(o.dt,2)} s interval.</b> The High-Resolution Rapid Refresh (HRRR) weather model supplies the local wind vector <b>W</b>, density <i>ρ</i>, and absolute temperature <i>T</i>. The calculation subtracts wind from the ground-relative velocity <b>v</b> to estimate the air-relative velocity <b>u</b>.</p>
  <div class="paper-table"><table><caption>Table B1. Velocity components, m/s.</caption><thead>
   <tr><th scope="col">Vector</th><th scope="col">East</th><th scope="col">North</th><th scope="col">Up</th></tr></thead>
   <tbody>${[['Ground',velocity],['Wind',w],['Air',u]].map(([label,vec])=>`<tr><th scope="row">${label}</th>${vec.map(x=>`<td>${scalar(x,2)}</td>`).join('')}</tr>`).join('')}</tbody>
  </table></div>
  ${formula(8,'Air-relative velocity equals ground-relative velocity minus wind velocity',relative+eq+ground+minus+wind)}
  ${formula(9,'Estimated true airspeed is the length of the air-relative velocity vector',speed+eq+norm(relative)+approx+n(air.tas,1)+unit('m/s'))}
  <h3>B.1 Speed of sound and Mach number</h3>
  <p>The perfect gas approximation uses a specific heat ratio <i>κ</i> of 1.4 and a dry air gas constant <i>R</i> of 287.05 J/(kg·K). At the selected position, <i>T</i> = ${fmt(air.temp,2)} K. The local speed of sound is <i>a</i>. Mach number <i>M</i> is dimensionless.</p>
  ${formula(10,'Local speed of sound equals the square root of the specific heat ratio times the gas constant times absolute temperature',a+eq+root(k+R+T)+approx+n(sound,1)+unit('m/s'))}
  ${formula(11,'Mach number equals estimated true airspeed divided by the local speed of sound',v('M')+eq+frac(speed,a)+approx+frac(n(air.tas,2),n(sound,2))+approx+n(air.mach,3))}
  <h3>B.2 Dynamic pressure</h3>
  <p>The modeled density was ${fmt(air.density,4)} kg/m³. With speed in m/s, the equation yields pascals. The result below uses 1 kPa = 1,000 Pa.</p>
  ${formula(12,'Dynamic pressure equals one half of air density times the square of airspeed',q+eq+frac(rho+sq(speed),n(2))+approx+n(air.q,2)+unit('kPa'))}
  <p class="paper-note">The calculation assumes the interpolated wind represents the air mass at the airplane. The hourly fields cannot resolve all gusts or vertical air motion. The estimate is independent of the repeated pressure-altitude value. True airspeed, Mach number, and dynamic pressure are estimates. No cockpit airspeed indication was available.</p>
  <p class="paper-note">The near-level comparison in the weather section uses a single 18 UTC profile and omits vertical velocity. The present calculation uses three velocity components and time-varying weather.</p>
  <div class="paper-actions">${caseLink('loads','Vary wind and compare limits')}${caseLink('exposure','Compare all releases')}</div>
 </section>`
}

export function workedValues(s,d){
 const o=worksheet(d,s.calcTime,s.calcSpan)
 return kinematics(s,o)+atmosphere(s,o)
}

function fragmentModel(s,m){
 const beta=v('β'),mass=v('m'),cd=sub(v('C'),roman('D')),A=v('A')
 const a=vector('a'),gravity=vector('g'),u=sub(vector('u'),roman('f'))
 const mid=m.pair.latePair[0],miss=endpointResidual(mid)
 const displayMiss=(axis,vv)=>`<div><dt>${axis} residual</dt><dd>${scalar(vv,1)} m</dd></div>`
 return `<section class="paper-sheet">
  <h2><span>C</span>Fragment trajectory model</h2>
  <h3>C.1 Initial conditions and governing equations</h3>
  <p>This fixed example uses the two elevator groups at ${clock(m.later,s.utc,true)} ${zone(s)}. Both groups start at the airplane position with its ground-relative velocity from a 5 s height difference. The model assumes no separation impulse. The model includes gravity and aerodynamic drag. Lift is excluded from this case.</p>
  <p>For fragment mass <i>m</i>, drag coefficient <i>C</i><sub>D</sub>, and reference area <i>A</i>, the ballistic coefficient <i>β</i> has units of kg/m². The fragment velocity relative to the wind is <b>u</b><sub>f</sub>. The vector <b>g</b> points downward with magnitude 9.80665 m/s².</p>
  ${formula(13,'Ballistic coefficient equals mass divided by drag coefficient times reference area',beta+eq+frac(mass,cd+A))}
  ${formula(14,'Acceleration equals gravity minus aerodynamic drag per unit mass',a+eq+gravity+minus+frac(rho,n(2)+beta)+norm(u)+u)}
  <p>A fourth-order Runge–Kutta method advances the trajectory to the first crossing of the site elevation. The search tested 700 release times and 77 logarithmically spaced coefficients from 1 to 300 kg/m². At each time, each fragment had a separate best-fitting coefficient. The selected time minimized the larger horizontal residual of the two groups.</p>
  <h3>C.2 Horizontal residual</h3>
  <p>Let Δ<i>E</i> and Δ<i>N</i> denote modeled landing coordinates less mapped recovery coordinates in meters east and north of the primary impact point. For the middle section, <i>β</i> = ${fmt(mid.beta,3)} kg/m² was fitted to the recovery location. The following components use the rounded endpoint from the refined trajectory.</p>
  <dl class="paper-values">${displayMiss('East',miss.east)}${displayMiss('North',miss.north)}</dl>
  ${formula(15,'Horizontal residual is the square root of the sum of squared east and north offsets',v('d')+eq+root(sq(brackets(delta('E')))+plus+sq(brackets(delta('N'))))+approx+n(miss.distance)+unit('m'))}
  <p class="paper-note">The search interval is an assumption. The outboard value reached the upper bound of ${fmt(m.pair.latePair[1].beta)} kg/m². Both residuals refer to the fitted recovery markers. Their magnitudes provide no probability of separation at this time. A recovery location may differ from the first ground contact.</p>
  <h3>C.3 Interpretation of modeled loads</h3>
  <p>Using the fixed 5 s interval in equation (12), <i>q</i> increased from ${fmt(m.q1,2)} to ${fmt(m.q2,2)} kPa between ${clock(highPoint,s.utc,true)} and ${clock(m.later,s.utc,true)} ${zone(s)}. The ratio ${fmt(m.ratio,2)} is independent of the selected worksheet time. Application to a particular component would require the local flow, geometry, and aerodynamic coefficient.</p>
  <div class="paper-actions">${caseLink('elevator','Compare release hypotheses')}${caseLink('groups','All eight groups')}</div>
 </section>`
}

function geometry(s,m){
 const ratio=frac(sub(v('V'),roman('S')),sub(v('V'),roman('S,ref')))
 const f=v('f'),phi=v('φ'),load=v('n'),alpha=v('α'),D=v('D')
 const horizontal=root(sq(brackets(delta('E')))+plus+sq(brackets(delta('N'))))
 const example=turn(60,0)
 return `<section class="paper-sheet">
  <h2><span>D</span>Observer geometry and reference conditions</h2>
  <h3>D.1 South Military Trail</h3>
  <p>At ${clock(END,s.utc,true)} ${zone(s)}, the archived geometric height was ${fmt(m.full.last.geo)} ft. The local conversion adds approximately 93 ft for the ellipsoid-to-mean-sea-level correction and subtracts 17 ft for site elevation. The resulting height <i>H</i> is relative to the site reference plane.</p>
  ${formula(16,'Aircraft height relative to the impact reference in meters',v('H')+eq+n(.3048,4)+brackets(n(m.full.last.geo)+plus+n(93)+minus+n(17))+approx+n(m.height)+unit('m'))}
  <p>The assumed eye height was ${fmt(eyeHeight,2)} m above the local surface. The vector from each observer to the airplane has components Δ<i>E</i>, Δ<i>N</i>, and Δ<i>U</i> in meters. The horizontal distance is <i>D</i>, slant range is <i>r</i>, and elevation above the horizon is <i>α</i>. Bearings are clockwise from true north.</p>
  ${formula(17,'Horizontal distance is the Euclidean length of the east and north offsets',D+eq+horizontal)}
  ${formula(18,'Slant range from observer to modeled position',v('r')+eq+root(sq(D)+plus+sq(brackets(delta('U')))))}
  ${formula(19,'Elevation angle is the arctangent of height above eye divided by horizontal range',alpha+eq+roman('atan2')+brackets(delta('U')+comma+D))}
  <div class="paper-table"><table><caption>Table D1. Line of sight at the last archived position.</caption>
   <thead><tr><th scope="col">Observer</th><th scope="col">Range (m)</th><th scope="col">Bearing</th><th scope="col">Elevation</th></tr></thead>
   <tbody>${[m.north,m.south].map((l,i)=>`<tr><th scope="row">${i?'South':'North'}</th><td>${fmt(l.range*1000)}</td><td>${fmt(l.bearing,1)}°</td><td>${fmt(l.elevation,1)}°</td></tr>`).join('')}</tbody>
  </table></div>
  <p class="paper-note">Both viewpoints are hypothetical. The last reported navigation integrity category was 0. The model cannot establish the precise view of a witness or the time of impact.</p>
  <h3>D.2 Steady, coordinated level turn</h3>
  <p>With unchanged weight, density, and reference area, bank angle <i>φ</i> determines the required load factor <i>n</i>. Let <i>f</i> be the fractional reduction in maximum lift coefficient. The reference stall speed <i>V</i><sub>S,ref</sub> is defined here for wings level with no reduction.</p>
  ${formula(20,'Required lift relative to weight in a steady level turn',load+eq+frac(n(1),fn('cos')+phi))}
  ${formula(21,'Stall speed ratio for a coordinated level turn with reduced maximum lift',ratio+eq+root(frac(load,n(1)+minus+f)))}
  <p class="paper-note">For <i>φ</i> = 60° and <i>f</i> = 0, <i>n</i> = ${fmt(example.load,2)} and the stall speed ratio is ${fmt(example.stall,3)}. The level-turn assumption does not apply to the accident descent. This example cannot establish an actual stall speed or load factor.</p>
  <div class="paper-actions"><button class="text-link" data-action="roadside">Observer view${icon('ArrowRight',13)}</button>${caseLink('weather','Level-turn comparison')}</div>
  <h3>Calculation references</h3>
  <p class="paper-note">${link(reportUrl+'src/performance.js','Velocity model')} · ${link(reportUrl+'docs/fragment-method.md','Trajectory solver')} · ${link(reportUrl+'docs/observer.md','Observer geometry')} · NASA Glenn, ${link(nasa+'dynamic-pressure/','dynamic pressure')}, ${link(nasa+'drag-equation/','drag')} and ${link(nasa+'lift-equation/','lift')} · ${link('https://www.nist.gov/pml/special-publication-330/sp-330-section-5','NIST SP 330, section 5')}</p>
 </section>`
}

function controlModel(d){
 const wind=windExamples(d)
 const {fraction,sigma,sigmaParent,cases:{staged}}=d['elevator-split']
 const tail=x=>sub(v(x),roman('t')),surface=i=>sub(v('σ'),typeof i==='number'?n(i):roman(i))
 const lift=vector('l'),phi=v('φ'),sigmaFace=v('σ'),f=v('f')
 const qf=sub(q,roman('f')),qs=sub(q,roman('s')),vs=sub(v('V'),roman('s'))
 return `<section class="paper-sheet">
  <h2><span>E</span>Elevator separation tests</h2>
  <h3>E.1 Initial pitching moment</h3>
  <p>Let nose-up moment <i>M</i> and upward tail force <i>F</i><sub>t</sub> be positive. With fixed distance ℓ<sub>t</sub> aft of the center of gravity and other moments held constant, the first-order tail contribution is</p>
  ${formula(22,'Change in pitching moment is approximately the negative of the tail arm times the change in upward tail force',delta('M')+approx+minus+tail('ℓ')+v('Δ')+tail('F'))}
  <p>Loss of downforce gives a nose-down increment. Loss of upward force gives a nose-up increment. Missing area alone cannot establish the total response.</p>
  <h3>E.2 Turning flight of an individual fragment</h3>
  <p>Take two unit normals to the fragment’s air-relative velocity. Vector <b>r</b> points horizontally right and <b>n</b> points upward in the vertical plane of motion. Tilt <i>φ</i> rotates lift toward the right. Vertical flight leaves the horizontal direction indeterminate.</p>
  ${formula(23,'Lift direction equals the upward normal times cosine of tilt plus the right normal times sine of tilt',lift+eq+vector('n')+fn('cos')+phi+plus+vector('r')+fn('sin')+phi)}
  <p>For mass per unit face area <i>σ</i> = <i>m</i>/<i>A</i> and lift coefficient <i>C</i><sub>L</sub>, add the lift acceleration to equation (14). Use the fragment airspeed in equation (12) to obtain <i>q</i><sub>f</sub>. The same plate incidence determines both lift and drag during the glide.</p>
  ${formula(24,'Lift acceleration equals fragment dynamic pressure divided by mass per unit area, times lift coefficient and lift direction',sub(vector('a'),roman('L'))+eq+frac(qf,sigmaFace)+sub(v('C'),roman('L'))+lift)}
  <h3>E.3 Separation of a larger assembly</h3>
  <p>In this separate example the face areas add. Assign fraction <i>f</i> = ${fmt(fraction,2)} of the area to group 5. With group loadings of ${fmt(sigma[0],3)} and ${fmt(sigma[1],3)} kg/m², conservation of mass gives an assembly loading of ${fmt(sigmaParent,3)} kg/m².</p>
  ${formula(25,'Assembly mass per unit area equals one minus f times group one loading plus f times group five loading',surface('p')+eq+brackets(n(1)+minus+f)+surface(1)+plus+f+surface(5))}
  <p>The model prescribes a glide of ${fmt(staged.duration,1)} s with a fixed lift plane after ${staged.delay} s of tumbling. Immediately before division the local density was ${fmt(staged.densityAtSplit,4)} kg/m³ and the assembly airspeed was ${fmt(Math.hypot(...staged.relativeAtSplit),2)} m/s.</p>
  ${formula(26,'Assembly dynamic pressure at division equals one half of air density times airspeed squared, about 490 pascals',qs+eq+frac(sub(rho,roman('s'))+sq(vs),n(2))+approx+n(staged.qSplit*1000)+unit('Pa'))}
  <p class="paper-note">Both groups inherit the assembly velocity in this example. A separate <a href="${reportUrl}docs/assembly.md">free-rotation test</a> added the velocity due to rotation at each group’s center. Internal stress and fracture timing remain unknown.</p>
  <h3>E.4 Comparison across three wind fields</h3>
  <p>For a trial parameter vector <b>θ</b>, calculate the horizontal residual in equation (15) for each group <i>i</i> and wind field <i>w</i>. Use the same <b>θ</b> in all three fields. Minimize the largest of the six distances.</p>
  ${formula(27,'The score is the maximum distance for either recovery group in any of the three wind fields',v('J')+brackets(vector('θ'))+eq+sub(roman('max'),v('i')+comma+v('w'))+sub(v('d'),v('i')+comma+v('w'))+brackets(vector('θ')))}
  <p>At the nominal emergency call time, glides lasting up to ${wind.glide.map(t=>fmt(t)).join(' and ')} s gave a maximum miss of ${fmt(wind.mayday)} m. Using a fixed scale to read Figure 4 increased the miss to ${fmt(wind.shifted)} m with identical paths. The call did not date a fracture.</p>
  <p class="paper-note">${link(reportUrl+'docs/wind-envelope.md','Wind comparison')} · ${link(reportUrl+'docs/elevator-response.md','Tail force and moment')} · ${link(reportUrl+'docs/turning-glide.md','Plate coefficients and integration checks')} · ${link(reportUrl+'docs/elevator-split.md','Assembly assumptions and sensitivity')}</p>
  <div class="paper-actions">${caseLink('turning','Turning glides')}${caseLink('split','Staged separation')}${caseLink('assembly','Free rotation')}</div>
 </section>`
}

export function calculationRecord(s,d,m){
 return `<div class="calculation-controls" data-later="${m.later}"></div><div id="worked">${workedValues(s,d)}</div>`+fragmentModel(s,m)+geometry(s,m)+controlModel(d)
}


// Unnumbered worked values in the report. The calculation record retains
// its existing equation numbers and can still be printed separately.
export function plateLoading(beta){
 const face=v('S'),cd=sub(v('C'),roman('D'))
 const value=plateMassPerArea(beta)
 return formula(null,'Mass per unit face area under the thin plate assumption, approximately '+fmt(value,1)+' kilograms per square meter',
  frac(v('m'),face)+eq+v('β')+cd+frac(v('A'),face)+approx+n(beta)+times+n(.75,2)+times+frac(n(4),sq(v('π')))+approx+n(value,1)+unit('kg/m²'))
}

export function releaseEvidence(){
 const logOdds=x=>fn('ln')+brackets(frac(v(x),n(1)+minus+v(x)))
 return formula(null,'K equals the natural log odds of both sections separating later after fitting, minus the natural log odds before fitting',
  v('K')+eq+logOdds('q')+minus+logOdds('p'))
}

export function responseMisfit(){
 const k=v('k'),j=v('j'),count=sub(v('n'),k),index=k+j
 const sum=(i,upper)=>'<munderover>'+op('∑')+row(i+eq+n(1))+upper+'</munderover>'
 const error=sub('<mover>'+v('y')+op('^')+'</mover>',index)+minus+sub(v('y'),index)
 return formula(null,'J is the sum over the three channels of 17 times the mean of squared residuals divided by the square of the channel scale',
  v('J')+eq+sum(k,n(3))+frac(n(17),count)+sum(j,count)+sq(brackets(frac(error,sub(v('σ'),k)))))
}

export function centerShift(body){
 const mass=8750,shift=1000*body.mass*body.aft/(mass-body.mass)
 return formula(null,'Forward shift of the center of gravity, estimated at '+fmt(shift,2)+' millimeters for the central section mass',
  sub(row(delta('x')),roman('CG'))+eq+frac(v('m')+v('l'),v('M')+minus+v('m'))+
  approx+n(shift,2)+unit('mm'))
}

export function terminalValues(a,clip){
 const time=delta('t')+approx+frac(n(a.drop,2)+unit('m'),n(a.down,2)+unit('m/s'))+approx+n(a.duration,2)+unit('s')
 const angle=v('θ')+eq+fn('arctan')+brackets(frac(n(clip.dy,2),n(Math.abs(clip.dx),2)))+approx+n(clip.angle,1)+op('°')
 return {
  time:formula(null,'Estimated interval from the final archived position to nose contact, '+fmt(a.duration,2)+' seconds',time),
  angle:formula(null,'Inclination below image horizontal, '+fmt(clip.angle,1)+' degrees',angle)
 }
}
