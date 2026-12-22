import {ORIGIN,field,parts,events,windows,START,FREEZE,sample,fmt} from './data.js'
import {casesFor,options} from './drift.js'
import {recoveryVector} from './partMap.js'
import {opticalList} from './optical.js'
import {$,icon,link} from './ui.js'

const pdf='https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf'
const source='https://github.com/adsblol/globe_history_2026/releases/tag/v2026.11.01-planes-readsb-prod-0'
const docs='https://github.com/danielroy96/learjet-60/blob/main/docs/'
const utc=t=>new Date(Date.UTC(2026,10,1)+Math.round(t*1000)).toISOString()
const fix=p=>[p.lon,p.lat]
const local=(east,north)=>[ORIGIN[1]+east/99584,ORIGIN[0]+north/110798]
const trail=([,east,north])=>local(east,north)
const ring=field.map(([x,z])=>local(1000*x,-1000*z)).reverse()
const round=x=>Math.round(1e7*x)/1e7
export const mapLayers=[
 ['route','Flight path','Connect the recorded positions in time order.'],
 ['fixes','ADS-B fixes','Individual points with altitude, speed, track and last integrity category.'],
 ['ground','Ground reports at Austin','Separate points only. The archive has gaps.'],
 ['events','Timeline events','Radio call locations use the replay position at the reported time.'],
 ['site','Impact site and recovered parts','Reported site, approximate debris field and eight recovery groups.'],
 ['model','Modelled separations','Eight release points, full trajectories and predicted landings.'],
 ['flashes','Satellite lightning','Selected GOES-18 and 19 flash centres. No strike locations.']
]

// GeoJSON positions are horizontal WGS84 [longitude, latitude] throughout.
// Keep GNSS ellipsoid feet and model heights over the site in separate fields.
export function geoJSON(d,run,range,enabled){
 const start=windows[range][1]
 const rows=d.rows.filter(r=>r.t>=start)
 const tags=new Set(enabled)
 const features=[]
 const add=(id,layer,name,basis,reference,coordinates,fields={},type='Point')=>{
  if(!tags.has(layer))return
  const values=type==='Point'?coordinates.map(round):type==='Polygon'?coordinates.map(r=>r.map(p=>p.map(round))):coordinates.map(p=>p.map(round))
  features.push({type:'Feature',id,properties:{layer,name,basis,source:reference,...fields},geometry:{type,coordinates:values}})
 }
 if(tags.has('route'))add('flight','route','N722BD · flight path','Lines between archived ADS-B fixes',source,rows.map(fix),{
  start_utc:utc(rows[0].t),end_utc:utc(rows.at(-1).t),fix_count:rows.length,
  ends_at_last_fix:true,stroke:'#ee9e33','stroke-width':3
 },'LineString')
 if(tags.has('fixes'))for(const p of rows)add('fix-'+p.i,'fixes','ADS-B · '+utc(p.t).slice(11),'Archived ADS-B fix',source,fix(p),{
  utc:utc(p.t),sec_utc:p.t,gnss_ft:p.geo??null,pressure_ft:p.baro,pressure_held:p.t>=FREEZE,
  ground_speed_kt:p.gs,track_true_deg:p.track,last_nic:p.nic,last_squawk:p.squawk,
  flags:p.flags,rate_fpm:p.rate,rate_source:p.rate==null?null:p.flags&4?'geometric':'barometric'
 })
 if(tags.has('ground')&&range===0)for(const [i,[t,lat,lon,,gs]] of d.a9ab17.trace.entries()){
  if(t>=START)break
  add('ground-'+i,'ground','Surface · '+utc(t).slice(11),'Archived ground report',source,[lon,lat],{utc:utc(t),sec_utc:t,ground_speed_kt:gs})
 }
 if(tags.has('events'))for(const [i,[t,type,name,description,approx]] of events.entries()){
  if(t<start)continue
  const p=sample(d.rows,t)
  const radio=type==='ATC'
  add('event-'+i,'events',name,radio?'NTSB chronology placed on replay clock, possible time offset':'Archive timeline',radio?pdf:source,fix(p),{
   utc:utc(t),sec_utc:t,resolution:approx?'minute':radio?'second':'archive',event_type:type,description,
   position:p.exact?'archived fix':'linear interpolation',gap_s:Math.round(100*p.gap)/100
  })
 }
 if(tags.has('site')){
  add('impact','site','Reported impact site','NTSB preliminary report, p. 7',pdf,[ORIGIN[1],ORIGIN[0]],{kind:'impact','marker-color':'#d74737'})
  add('field','site','Approximate main debris field','NTSB Figure 4 inset, approximate tracing',pdf,[[...ring,ring[0]]],{kind:'field',fill:'#f7b74d','fill-opacity':0.26},'Polygon')
  for(const p of parts)add('recovery-'+p.id,'site',p.id+' · '+p.name,'NTSB Figure 4, approximate map registration',pdf,fix(p),{
   kind:'recovery',group:p.id,description:p.detail,method:docs+'recovery-map.md','marker-color':'#eb9c33'
  })
 }
 if(tags.has('model'))for(const a of casesFor({run},d)){
  const name=a.id+' · '+parts[a.id-1].name
  const v=recoveryVector(a)
  const props={group:a.id,scenario:run,release_to_recovery_m:Math.round(v.distance),release_to_recovery_deg_true:v.bearing===null?null:Math.round(v.bearing)%360,
   release_basis:a.shared?'fitted with a limit on shared release times':a.switchDelay!=null?'shared release fitted with one drag change':a.forced?'fixed for this comparison':'fitted to recovery point',
   ...(a.shared?{release_time_count:a.limit,together:a.shared,weather:a.weather}:{}),
   release_utc:utc(a.release),release_sec_utc:a.release,landing_utc:utc(a.touch),landing_sec_utc:a.touch,
   landing_miss_m:a.miss,beta_kg_m2:a.beta,beta_after_kg_m2:a.betaAfter??null,change_after_s:a.switchDelay??null,glide_after_s:a.delay??null,glide_true_deg:a.toward??null,glide_lift_drag:a.ratio??null,
   beta_glide_kg_m2:a.glideBeta??null,plate_shape:a.plate??null,plate_loading_kg_m2:a.plate?a.sigma:null,
   plate_incidence_degrees:a.plate?a.angle:null,plate_aligned_outside_glide:a.aligned??null,extra_cd:a.addedDrag??null,
   glide_duration_s:a.ratio?(a.duration??+(a.touch-a.release-a.delay).toFixed(3)):null}
  const ref=docs+(a.plate?'plate-glide':a.shared?'group-releases':a.switchDelay!=null?'changing-drag':run==='forecast'?'forecast':a.duration!=null?'glide-duration':a.ratio?'glide':'fragment-method')+'.md'
  const basis='Simulation only, no observed time or path'
  add('release-'+a.id,'model','Model release · '+name,basis,ref,trail(a.path[0]),{...props,kind:'release',above_site_m:a.path[0][3],'marker-color':'#229ba4'})
  add('path-'+a.id,'model','Model trajectory · '+name,basis,ref,a.path.map(trail),{
   ...props,kind:'trajectory',elapsed_s:a.path.map(p=>p[0]),path_above_site_m:a.path.map(p=>p[3]),stroke:'#229ba4','stroke-width':2
  },'LineString')
  add('landing-'+a.id,'model','Model landing · '+name,basis,ref,trail(a.path.at(-1)),{...props,kind:'landing',above_site_m:0,'marker-color':'#4468b7'})
 }
 if(tags.has('flashes'))for(const f of opticalList(d.optical)){
  if(f.start<start)continue
  add('glm-'+f.key,'flashes','GOES-'+f.satellite+' · '+f.id,'Optical flash centre, possible overlapping satellite observations',f.url,fix(f),{
   utc:utc(f.start),sec_utc:f.start,satellite:f.satellite,flash_id:f.id,jet_distance_m:f.distance,
   nearest_pixel_centre_m:f.pixel,illuminated_km2:f.area,events:f.events.length,'marker-color':'#ad6bb2'
  })
 }
 return {type:'FeatureCollection',name:'N722BD · 1 November 2026',metadata:{
  investigation:'ERA27MA026 · preliminary',attribution:'Aircraft tracking and derived flight data © adsb.lol contributors · ODbL 1.0',
  licence:'https://opendatacommons.org/licenses/odbl/1-0/',method:docs+'map-export.md',
  start_filter_utc:utc(start),scenario:tags.has('model')?run:null,
  caution:'Time and position precision do not establish accuracy. The archive ends before impact. Comparison times use the archive clock. Last reported time differs by 9.25 seconds in the preliminary report.'
 },features}
}

export function mapExport(s,d,dialog){
 const scenario=options.find(([id])=>id===s.run)[1]
 const initial=['route','events','site','model']
 dialog('Download map data',`<div class="geo-export">
  <p>Choose layers for one GeoJSON file. The model uses <b>${scenario}</b>. To change the assumptions, open Fragments.</p>
  <label for="geo-period">Flight and weather coverage</label>
  <select id="geo-period"><option value="3">Last 90 seconds</option><option value="2">Last 5 minutes</option><option value="0">Full flight from Austin</option></select>
  <fieldset><legend>Map layers</legend>${mapLayers.map(([id,label,hint])=>`<label class="snap-option">
   <input type="checkbox" value="${id}" ${initial.includes(id)?'checked':''}>
   <span>${label}<small>${hint}</small></span></label>`).join('')}</fieldset>
  <p class="fine">All fragment paths extend to modelled landing. Coordinates are WGS84 longitude and latitude. Height fields use separate units and reference levels. ${link(docs+'map-export.md','Field guide')}</p>
  <div><output id="geo-count" aria-live="polite"></output><button id="geo-save">${icon('Download',15)} Download GeoJSON</button></div>
 </div>`)
 const el=$('.geo-export'),save=$('#geo-save'),range=$('#geo-period'),ground=el.querySelector('[value="ground"]')
 let json=''
 function refresh(){
  const all=range.value==='0'
  ground.disabled=!all
  ground.closest('label').hidden=!all
  const enabled=[...el.querySelectorAll('input:checked:enabled')].map(b=>b.value)
  const file=geoJSON(d,s.run,+range.value,enabled)
  json=JSON.stringify(file)
  save.disabled=!file.features.length
  $('#geo-count').textContent=save.disabled?'Select a layer':fmt(file.features.length)+(file.features.length===1?' feature':' features')+' · '+fmt(new Blob([json]).size/1000,1)+' kB'
 }
 el.onchange=refresh
 refresh()
 save.onclick=()=>{
  const a=document.createElement('a')
  a.download='N722BD-20261101-'+(range.value==='0'?'full':range.value==='2'?'5min':'90s')+'-'+s.run+'.geojson'
  a.href=URL.createObjectURL(new Blob([json],{type:'application/geo+json'}))
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
}
