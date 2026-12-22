import {shallowReactive} from 'vue'
import {fmt} from '../../data.js'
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
 // Publish the time only after the matching plot and telemetry have drawn.
 renderControls($('.chart-head'),TimelineHeader,{s})
 renderControls($('.transport'),PlaybackBar,{s,playback})
}

export function renderLayers(s,{flat}){
 const menu=renderControls($('#layer-menu'),LayerMenu,{s,flat})
 menu.setAttribute('role','group')
 menu.setAttribute('aria-labelledby','layer-menu-title')
 menu.hidden=false
}
