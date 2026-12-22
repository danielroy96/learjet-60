import {renderControls} from '../render.js'
import FlightPanel from './FlightPanel.vue'
import FragmentPanel from './FragmentPanel.vue'
import WeatherPanel from './WeatherPanel.vue'

const panels={flight:FlightPanel,fragments:FragmentPanel,weather:WeatherPanel}
export function renderReplayPanel(s,data){
 const props={s,data}
 if(s.page==='weather')props.webgl=!document.getElementById('scene').classList.contains('no-webgl')
 return renderControls(document.querySelector('aside'),panels[s.page],props)
}
