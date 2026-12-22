import {renderControls,clearControls} from './render.js'
import DialogFrame from './DialogFrame.vue'
import BasicDialog from './BasicDialog.vue'
import QuestionsDialog from './analysis/QuestionsDialog.vue'
import SourcesDialog from './analysis/SourcesDialog.vue'
import RecordsDialog from './shell/RecordsDialog.vue'
import PositionDetails from './replay/PositionDetails.vue'
import PoseDialog from './replay/PoseDialog.vue'
import ObservationDialog from './replay/ObservationDialog.vue'
import RadarDialog from './replay/RadarDialog.vue'
import MapExport from './site/MapExport.vue'
import SiteComparison from './site/SiteComparison.vue'
import FlightEvents from './shell/FlightEvents.vue'
import ReleaseFixes from './shell/ReleaseFixes.vue'
import ReleaseRanges from './shell/ReleaseRanges.vue'
import ModelNotes from './shell/ModelNotes.vue'
import FilmDialog from './shell/FilmDialog.vue'

const topics={
 plan:['2D map',BasicDialog],share:['Share this view',BasicDialog],
 questions:['Explore the evidence',QuestionsDialog],sources:['Sources & methods',SourcesDialog],
 records:['Flight records',RecordsDialog],sample:['Position details',PositionDetails],
 attitude:['Aircraft orientation',PoseDialog],observations:['Weather records',ObservationDialog],
 rays:['Weather radar at flight height',RadarDialog],mapExport:['Download map data',MapExport],
 groundCompare:['The last fix and the ground marks',SiteComparison],
 flightEvents:['Separation and flight events',FlightEvents],
 fixComparison:['Aircraft fixes near release',ReleaseFixes],
 spread:['When could the piece have separated?',ReleaseRanges],
 modelNotes:['How the fragments are modelled',ModelNotes],
 film:['The Last Climb',FilmDialog]
}

// Retain native top-layer behaviour, focus restoration and Escape handling.
// A new body starts a fresh editing session even when reopening the same topic.
const dialog=document.querySelector('dialog')
const content=dialog.querySelector('.dialog-inner')
let session=0
dialog.addEventListener('close',()=>{if(!dialog.open)clearControls(content)})
export function showDialog(id,options){
 const [title,body]=topics[id]
 renderControls(content,DialogFrame,{key:++session,title,body,options})
 if(!dialog.open)dialog.showModal()
 else content.querySelector('[data-action=dismiss]').focus({preventScroll:true})
 content.scrollTop=0
}
