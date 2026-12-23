import {clock,events,parts} from '../../data.js'
import {casesFor} from '../../drift.js'
import {questions} from '../../questions.js'
import {pages} from '../../ui.js'
import {glyph} from '../shared/glyph.js'

const purposes={
 flight:'Replay the archived track in 3D with the event log',
 fragments:'Follow eight modelled pieces to their recovery sites',
 weather:'Radar, satellite and lightning along the route',
 aircraft:'Inspect the airframe, its control surfaces and cockpit',
 site:'Terrain, debris field and recovery locations',
 analysis:'Studies, calculations and limits of the evidence'
}
const layers=[
 ['radar','Miami radar','Reflectivity from KAMX','RadioTower'],
 ['mrms','MRMS mosaic','Radar mosaic from many sites','Layers'],
 ['infrared','Infrared satellite','Cloud-top temperature from GOES-19','Satellite'],
 ['visible','Visible satellite','Sunlit cloud at the time of the flight','Sun']
]

const cameras=[
 ['orbit','3D flight path','Orbit the whole track','Box'],
 ['top','Top-down map','Plan view facing north','Map'],
 ['follow','Follow the aircraft','Close-up chase camera','Focus'],
 ['cockpit','Cockpit view','Illustrated view from either seat','View']
]

// One list for everything a reader can jump to. The command objects describe
// the destination; the replay controller decides how to get there.
export function commandGroups({s,data,replay,webgl=()=>true}){
 const zone=s.utc?' UTC':' EST'
 const item=(label,suffix,icon,command,rest)=>({label,suffix,icon:glyph(icon),command,...rest})
 const tools=[
  replay()&&item(s.playing?'Pause replay':'Play replay','',s.playing?'Pause':'Play',{action:'play'},{kbds:['space']}),
  item('Impact crater','Inspect the opening and replay modelled contact','MapPin',{action:'toImpact'},{terms:'site aftermath ground impact road'}),
  item('Find a time or fix','833 flight records','Clock3',{action:'records'}),
  item('Sources and methods','Evidence behind every view','BookOpen',{action:'sources'}),
  item('Watch the film','The Last Climb · 20 minutes','Clapperboard',{action:'film'},{terms:'video documentary movie'}),
  item('Copy link to this view','','Share2',{action:'share'}),
  replay()&&item(s.utc?'Show local time':'Show UTC','','CalendarDays',{action:'utc'}),
  s.page!=='analysis'&&item('Toggle wide view','Hide or show the side panel','Maximize',{action:'expand'}),
  item('Download replay samples','CSV','Download',{action:'csv'}),
  item('Download map data','GeoJSON','Map',{action:'mapExport'}),
  item('Keyboard shortcuts','','Info',{action:'shortcuts'})
 ].filter(Boolean)
 return [
  {id:'views',label:'Views',items:pages.map(([id,name,icon])=>item(name,purposes[id],icon,{page:id},{active:id===s.page}))},
  {id:'moments',label:'Flight events',items:events.map(([t,source,title,,approx],i)=>
   item(title,(approx?'≈ ':'')+clock(t,s.utc)+zone+' · '+source,source==='ATC'?'Radio':'Activity',{event:i}))},
  {id:'separations',label:'Modelled separations',items:casesFor(s,data).map(a=>
   item(a.id+' · '+parts[a.id-1].name,clock(a.release,s.utc,true)+zone+' · estimate','SquareStack',{release:a.id},{terms:'part group fragment piece '+a.id}))},
  webgl()&&{id:'cameras',label:'Cameras',items:[
   ...cameras.map(([cam,name,note,icon])=>item(name,note,icon,{cam},{terms:'camera'})),
   item('Aircraft cockpit','Look around from either seat, apart from the replay','Plane',{action:'seat'},{terms:'camera flight deck sit panel instruments'}),
   item('Roadside view','Simulated from South Military Trail','Eye',{action:'roadside'},{terms:'camera observer ground street'})]},
  {id:'weather',label:'Weather layers',items:layers.map(([layer,name,note,icon])=>item(name,note,icon,{layer}))},
  {id:'tools',label:'Tools',items:tools},
  ...questions.map(([title,rows],i)=>({id:'study-'+i,label:title,items:rows.map(([study,question,answer,terms])=>
   item(question,answer,'ChartNoAxesCombined',{study},{terms}))}))
 ].filter(Boolean)
}
