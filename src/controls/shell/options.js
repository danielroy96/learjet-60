import {windows} from '../../data.js'
import {inCockpit} from '../../cockpit.js'
import {fromRoad} from '../../observer.js'
import {cutActive} from '../../separation.js'
import {focused} from '../../recoveryArea.js'
import {isMRMS} from '../../mrms.js'
import {satelliteLayer} from '../../visible.js'

// The landing map can be selected even when WebGL is available. Only an
// unavailable context should remove the other 3D camera choices.
export function cameraChoices(s,unavailable){
 if(fromRoad(s))return []
 if(s.page==='aircraft'){
  if(unavailable)return []
  return cutActive(s)?
   [['orbit','3D','Box'],['side','Side'],['front','Rear'],['top',s.cut===7?'Under':'Top']]:
   [['orbit','3D model','Box'],['side','Side'],['front','Front'],['top','Top'],['cockpit','Cockpit','View']]
 }
 if(focused(s))return unavailable?[['top','Map','Map']]:[['orbit','3D view','Box'],['top','Overhead','Map']]
 if(s.page==='site')return [['false','Recovery map','Map'],['true','Impact site','LocateFixed']]
 const radar=s.page==='weather'&&!satelliteLayer(s)
 const options=[]
 if(!unavailable)options.push(['orbit',radar?'3D radar':'3D view','Box'])
 options.push(['top',unavailable?'Map':'Top down','Map'],['follow',s.page==='fragments'?'Follow fragment':'Follow','Focus'])
 if(s.page==='flight'&&!unavailable)options.push(['cockpit','Cockpit','View'])
 if(s.page==='fragments')options.push(['map','Landing map','MapPin'])
 return options
}

export function chartChoices(s){
 if(s.page==='fragments')return [['short','Descent'],['long','Full drift']]
 const weather=s.page==='weather'
 return windows.map(([name],i)=>[i,weather&&i===1?(isMRMS(s)?'Full section':'All rays'):name]).slice(weather?1:0)
}

const layers={
 daylight:'Natural colour',clouds:'Modelled clouds · Follow only',labels:'Place names',inset:'Magnified aircraft',
 roll:'Modelled bank',fragmentRoll:'Modelled bank',buildings:'3D buildings',curtain:'Altitude curtain',
 releases:'Modelled separations',shedding:'Animate fragments',points:'ADS-B fixes',debris:'Recovery points',
 flashes:'Lightning · 60 s',showAll:'All groups',fallLines:'Predicted paths',siteTrack:'ADS-B ground track',
 deckRoll:'Modelled bank',deckClouds:'Modelled clouds',deckScreens:'Reconstructed displays'
}
const standard=['daylight','clouds','labels','inset']
const overlays=['curtain','points','debris','flashes']
// Headings in the layer menu. The order of layerSets still decides the rows.
export const layerGroups=[
 ['Map',['daylight','labels','buildings','siteTrack','deckClouds','deckScreens']],
 ['Aircraft',['inset','roll','fragmentRoll','deckRoll','curtain','points']],
 ['Fragments',['releases','shedding','showAll','fallLines','debris']],
 ['Weather',['clouds','flashes']]
]
const layerSets={
 flight:[...standard,'roll','buildings','releases','shedding',...overlays],
 weather:[...standard,'roll','buildings',...overlays],
 fragments:[...standard,'fragmentRoll','showAll','fallLines','buildings'],
 site:['siteTrack','daylight','buildings','labels'],
 cockpit:['deckRoll','deckClouds','deckScreens','buildings','releases']
}
const needs3D=new Set(['clouds','inset','buildings','roll','fragmentRoll','curtain','deckRoll','deckClouds','deckScreens'])

export function layerChoices(s,flat){
 const cockpit=inCockpit(s)
 const choices=layerSets[cockpit?'cockpit':s.page]??[]
 const items=[]
 for(const key of choices){
  if(flat&&needs3D.has(key))continue
  if(key==='siteTrack'&&focused(s))continue
  if(s.cam==='map'&&(key==='showAll'||key==='fallLines'))continue
  let label=layers[key]
  if(key==='curtain'&&s.page==='weather'&&!satelliteLayer(s))label=isMRMS(s)&&s.echo?'3D echo surface':'3D radar section'
  if(cockpit&&key==='releases')label='Separation markers'
  items.push([key,label])
 }
 return items
}
