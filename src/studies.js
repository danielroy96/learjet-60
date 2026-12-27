import {sweepCard,bindSweeps} from './sweeps.js'
import {windStudy,bindWind,forecastStudy,bindForecast} from './winds.js'
import {guidanceCard,bindGuidance} from './guidance.js'
import {nearbyStudy,bindNearby} from './nearby.js'
import {opticalStudy,bindOptical} from './optical.js'
import {groupStudy,bindGroups} from './groupStudy.js'
import {independentStudy} from './report.js'
import {bindStudy} from './controls/paper/index.js'
import {receiverStudy,bindReceivers} from './quality.js'
import {beamStudy} from './radar.js'
import {pressureStudy,bindPressure} from './pressure.js'
import {gapStudy,bindGap} from './gap.js'
import {clockCheck,bindClockCheck} from './timeCheck.js'
import {visibleStudy,bindVisibleStudy} from './visibleStudy.js'
import {heightMessages,bindHeightMessages} from './heightMessages.js'
import {releaseAirStudy,bindReleaseAir} from './releaseAir.js'
import {radarClock,bindRadarClock} from './radarClock.js'
import {areaStudy,bindAreaStudy} from './radarArea.js'
import {cloudStudy,bindCloudStudy} from './cloudStudy.js'
import {observationsStudy} from './observations.js'
import {plateCard,bindPlate} from './plateGlide.js'
import {motionStudy,bindMotionChange} from './motionChange.js'
import {dragStudy,bindDrag} from './changingDrag.js'
import {impulseStudy,bindImpulse} from './impulse.js'
import {forceStudy,bindForceStudy} from './forces.js'
import {loadCard,bindLoadCard} from './airloads.js'
import {durationCard,bindDuration} from './glideDuration.js'
import {glideCard,bindGlide} from './glide.js'
import {limitsCard,bindLimits} from './elevatorLimits.js'
import {climbStudy,bindClimb} from './climb.js'
import {descentProfile,bindDescentProfile} from './descentProfile.js'
import {capabilityCard,bindCapability} from './flightLevels.js'
import {renderControls} from './controls/render.js'
import {$} from './ui.js'
import LiftStudy from './controls/analysis/LiftStudy.vue'
import TailLoad from './controls/analysis/TailLoad.vue'
import WingMark from './controls/analysis/WingMark.vue'
import PartialStudy from './controls/analysis/PartialStudy.vue'
import TailPlan from './controls/analysis/TailPlan.vue'
import TrimStudy from './controls/analysis/TrimStudy.vue'
import OnsetStudy from './controls/analysis/OnsetStudy.vue'
import PitchStudy from './controls/analysis/PitchStudy.vue'
import EnergyStudy from './controls/analysis/EnergyStudy.vue'
import WindFit from './controls/analysis/WindFit.vue'
import TurningStudy from './controls/analysis/TurningStudy.vue'
import AssemblyStudy from './controls/analysis/AssemblyStudy.vue'
import SplitStudy from './controls/analysis/SplitStudy.vue'
import BankStudy from './controls/analysis/BankStudy.vue'
import ElevatorImage from './controls/analysis/ElevatorImage.vue'
import ImpactEvidence from './controls/site/ImpactEvidence.vue'
import AirportStudy from './controls/analysis/AirportStudy.vue'
import ReleaseTimes from './controls/analysis/ReleaseTimes.vue'
import ElevatorSites from './controls/analysis/ElevatorSites.vue'
import ElevatorTiming from './controls/analysis/ElevatorTiming.vue'
import ReleaseEstimate from './controls/analysis/ReleaseEstimate.vue'
import EasingStudy from './controls/analysis/EasingStudy.vue'

// Each study supplies its markup and a function that binds it. Only the one
// the reader opens is mounted. `wide` studies bring their own panels.
const plain=(html,bind)=>({html,bind})
const wide=(html,bind)=>({html,bind,wide:true})
const model=(id,component,props)=>({
 html:()=>`<div id="${id}"></div>`,
 bind:(s,d,ui,settings)=>renderControls($('#'+id),component,{utc:s.utc,settings,...props(d)})
})
const paper=wide(independentStudy,(s,d,ui,settings,rerender)=>bindStudy(s,d,rerender))
export const studyViews={
 report:paper,methods:paper,
 capability:plain((s,d)=>capabilityCard(d),bindCapability),
 crest:plain(climbStudy,bindClimb),
 forces:wide(forceStudy,bindForceStudy),
 profile:plain(descentProfile,bindDescentProfile),
 lift:model('lift-test',LiftStudy,d=>({data:d})),
 loss:model('tail-load',TailLoad,data=>({data})),
 partial:model('partial-study',PartialStudy,data=>({data})),
 stability:model('tail-plan',TailPlan,data=>({plan:data['tail-plan'],fits:data['tail-profile']})),
 trim:model('trim-study',TrimStudy,data=>({input:data['trim-signal'],startup:data['trim-startup']})),
 onset:model('onset-study',OnsetStudy,data=>({data})),
 pitch:model('pitch-test',PitchStudy,d=>({data:d})),
 easing:model('easing-test',EasingStudy,d=>({file:d['pitch-recovery']})),
 energy:model('energy-test',EnergyStudy,d=>({data:d})),
 bank:model('bank-test',BankStudy,d=>({data:d})),
 loads:wide(loadCard,bindLoadCard),
 exposure:plain(releaseAirStudy,bindReleaseAir),
 releases:model('release-times',ReleaseTimes,d=>({file:d.elevator})),
 sites:model('elevator-sites',ElevatorSites,data=>({data})),
 separate:model('elevator-timing',ElevatorTiming,data=>({data})),
 estimate:model('release-estimate',ReleaseEstimate,data=>({data})),
 groups:plain(groupStudy,bindGroups),
 motion:plain(motionStudy,bindMotionChange),
 turning:model('turning-test',TurningStudy,d=>({file:d['turning-glide'],bounds:d.bounds.area})),
 windfit:model('wind-fit',WindFit,d=>({file:d['wind-envelope'],markers:d['recovery-check'].groups,bounds:d.bounds.area})),
 assembly:model('assembly-study',AssemblyStudy,data=>({data})),
 split:model('split-test',SplitStudy,d=>({file:d['elevator-split'],bounds:d.bounds.area})),
 weights:plain((s,d)=>limitsCard(d),bindLimits),
 impulse:plain((s,d)=>impulseStudy(d['separation-speed']),bindImpulse),
 drag:plain(dragStudy,bindDrag),
 glide:plain(glideCard,bindGlide),
 duration:plain(durationCard,bindDuration),
 plate:plain(plateCard,bindPlate),
 wind:wide(windStudy,bindWind),
 forecast:plain(forecastStudy,bindForecast),
 heights:plain(heightMessages,bindHeightMessages),
 pressure:plain(pressureStudy,bindPressure),
 quality:plain(receiverStudy,(s,d,ui)=>bindReceivers(d,ui)),
 offset:plain(clockCheck,(s,d,ui)=>bindClockCheck(d,ui)),
 airport:model('airport-test',AirportStudy,d=>({data:d})),
 gap:plain(gapStudy,bindGap),
 imprint:model('wing-mark',WingMark,d=>({raw:d['wing-mark'],rates:d['wing-rates']})),
 video:model('video-test',ImpactEvidence,d=>({data:d,mode:'video'})),
 silhouette:model('silhouette-test',ElevatorImage,d=>({record:d['elevator-image']})),
 clouds:wide(cloudStudy,bindCloudStudy),
 visible:plain(visibleStudy,bindVisibleStudy),
 lightning:plain((s,d)=>opticalStudy(d),bindOptical),
 guidance:plain(guidanceCard,bindGuidance),
 nearby:plain(nearbyStudy,bindNearby),
 radar:wide((s,d)=>beamStudy(d),()=>{}),
 area:plain(areaStudy,bindAreaStudy),
 rays:plain(radarClock,bindRadarClock),
 sweeps:wide(sweepCard,bindSweeps),
 records:wide(observationsStudy,()=>{})
}
