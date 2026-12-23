import {shallowReactive} from 'vue'
import {END,fmt} from '../../data.js'
import {casesFor} from '../../drift.js'
import {comparingParts,recoveryVector} from '../../partMap.js'
import {focused,recoveryArea} from '../../recoveryArea.js'
import {cutActive} from '../../separation.js'
import {fromRoad} from '../../observer.js'
import {$} from '../../ui.js'
import {renderControls} from '../render.js'
import DashboardHeader from './DashboardHeader.vue'
import SceneViews from './SceneViews.vue'
import SceneTools from './SceneTools.vue'
import SceneLegend from './SceneLegend.vue'
import TimelineHeader from './TimelineHeader.vue'
import PlaybackBar from './PlaybackBar.vue'
import {aftermathEnd,sinceContact} from '../../aftermath.js'
import {canEndAtSite,reviewTick,showCrater} from '../../impact.js'
import ImpactStage from './ImpactStage.vue'
import LayerMenu from './LayerMenu.vue'

export function renderHeader(s){
 renderControls($('header'),DashboardHeader,{page:s.page})
}

export function renderSceneControls(s,data,{flat,unavailable}){
 const landing=focused(s)&&recoveryArea(s,data).show
 const miss=comparingParts(s)?fmt(recoveryVector(casesFor(s,data)[s.piece-1]).distance/1000,2):''
 renderControls($('.view'),SceneViews,{s,flat,unavailable,miss})
 renderControls($('.tools'),SceneTools,{
  model:s.page==='aircraft',road:fromRoad(s),expandOnly:cutActive(s)&&flat,
  expanded:document.body.classList.contains('expanded')
 })
 renderControls($('.legend'),SceneLegend,{s,flat,landing})
}

// Only the transport observes these two fields. A new timestamp does not
// cause an update of the chart, cameras, header or any panel.
const playback=shallowReactive({time:'',playing:false})
export function setClock(time){playback.time=time}
export function setPlaying(playing){playback.playing=playing}

export function renderTimelineControls(s){
 setPlaying(s.playing)
 renderControls($('.chart-head'),TimelineHeader,{s})
 renderControls($('.transport'),PlaybackBar,{s,playback})
}

export function renderLayers(s,{flat}){
 const menu=renderControls($('#layer-menu'),LayerMenu,{s,flat})
 menu.setAttribute('role','group')
 menu.setAttribute('aria-labelledby','layer-menu-title')
 menu.hidden=false
}

// Leave the scene controls and the user's camera in place behind the cut.
// Only a paused inspection updates the fine scrubber. Playback bypasses it.
let lastStage=''
export function renderImpact(s,flat){
 const crater=showCrater(s)
 const mode=crater?'site':s.contact?'contact':canEndAtSite(s)&&s.t>END?'projection':''
 const tick=mode==='contact'&&s.page==='flight'?reviewTick(s.t):null
 const arriving=crater&&!!s.arrival
 // The camera waits while the fire burns, before it moves in.
 const watching=arriving&&!flat&&!s.arrival.closing
 const debris=crater&&s.debrisView&&!flat
 const elapsed=debris?Math.round(sinceContact(s)*10)/10:aftermathEnd
 const key=[mode,tick,flat,s.measureCrater,arriving,watching,debris,elapsed,!!s.after?.playing].join('-')
 if(key===lastStage)return
 lastStage=key
 const host=$('#impact-stage')
 const scene=$('#scene')
 // Only a direct change of view fades the canvas in. An arrival is already
 // showing the same picture when it ends.
 scene.classList.toggle('arrived',crater&&(arriving||scene.classList.contains('arrived')))
 scene.classList.toggle('arriving',arriving)
 scene.classList.toggle('crater',crater)
 scene.classList.toggle('whole-field',debris)
 scene.classList.toggle('at-contact',mode==='contact')
 host.hidden=!mode
 renderControls(host,ImpactStage,{mode,tick,flat,measure:flat||s.measureCrater,watching,debris,elapsed,flying:!!s.after?.playing})
}
