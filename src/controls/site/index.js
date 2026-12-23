import {renderControls,clearControls} from '../render.js'
import {seated} from '../../cockpit.js'
import {fromRoad} from '../../observer.js'
import {focused} from '../../recoveryArea.js'
import {cutActive} from '../../separation.js'
import {siteReadings,areaReadings,roadReadings,roadClock,cutReadings} from './readings.js'
import AircraftPanel from './AircraftPanel.vue'
import SitePanel from './SitePanel.vue'
import AreaPanel from './AreaPanel.vue'
import RoadPanel from './RoadPanel.vue'
import RoadBar from './RoadBar.vue'
import CutPanel from './CutPanel.vue'
import CutBar from './CutBar.vue'

export function sitePanel(s,d){
 const aside=document.querySelector('aside')
 const flat=document.getElementById('scene').classList.contains('is-plan')
 if(cutActive(s))return renderControls(aside,CutPanel,{...cutReadings(s,d),flat})
 if(fromRoad(s))return renderControls(aside,RoadPanel,{...roadReadings(s,d),flat})
 if(s.page==='aircraft')return renderControls(aside,AircraftPanel,{component:s.component,seated:seated(s)&&!flat})
 if(focused(s))return renderControls(aside,AreaPanel,areaReadings(s,d))
 return renderControls(aside,SitePanel,siteReadings(s,d))
}

export function roadBar(s,d){
 const target=document.getElementById('roadbar')
 target.hidden=!fromRoad(s)
 if(target.hidden)return clearControls(target)
 renderControls(target,RoadBar,roadClock(s,d))
}

export function cutBar(s){
 const target=document.getElementById('cutbar')
 target.hidden=!cutActive(s)
 if(target.hidden)return clearControls(target)
 renderControls(target,CutBar,{selected:s.cut,time:Math.round(s.cutMs)})
}
