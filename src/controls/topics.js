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

// Title, one line of orientation and body for every evidence panel.
export const topics={
 plan:['2D map','Why this browser shows the flat view',BasicDialog],
 share:['Share this view','The link keeps the view, camera and replay time',BasicDialog],
 questions:['Explore the evidence','Every question in the analysis, by theme',QuestionsDialog],
 sources:['Sources & methods','Public evidence and how each part was reconstructed',SourcesDialog],
 records:['Flight records','ADS-B positions archived by adsb.lol',RecordsDialog],
 sample:['Position details','The aircraft at the selected time',PositionDetails],
 attitude:['Aircraft orientation','Two illustrative assumptions',PoseDialog],
 observations:['Weather records','Airport reports, pilot reports, warnings and forecasts',ObservationDialog],
 rays:['Weather radar at flight height','The nearest beams from two radars',RadarDialog],
 mapExport:['Download map data','Flight, recovery and model layers as GeoJSON',MapExport],
 groundCompare:['Ground impact and video evidence','Site dimensions, camera observations and the final approach',SiteComparison],
 flightEvents:['Separation and flight events','One modelled release against the published chronology',FlightEvents],
 fixComparison:['Aircraft fixes near release','Where the jet was when a group separated in the model',ReleaseFixes],
 spread:['When could the piece have separated?','Tested release times for each set of assumptions',ReleaseRanges],
 modelNotes:['How the fragments are modelled','Inputs, method and limits of the simulation',ModelNotes],
 film:['The Last Climb','The reconstruction on film, in 13 chapters',FilmDialog]
}
