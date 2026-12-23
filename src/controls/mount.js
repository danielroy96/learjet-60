import {createApp,shallowReactive} from 'vue'
import ui from '@nuxt/ui/vue-plugin'
import FlightUI from './FlightUI.vue'
import './theme.css'

export function mountControls(command){
 const host=document.createElement('div')
 host.id='flight-controls'
 host.className='flight-ui dark'
 document.body.appendChild(host)
 const state=shallowReactive({panel:null,legend:null,settings:{},reading:{},epoch:0,modal:'',radioOpened:false,radio:null,radioCaller:null,radioTime:null,notify:null})
 const app=createApp(FlightUI,{state,command})
 app.use(ui)
 app.mount(host)
 return {
  setTargets(next){
   if(state.panel!==next.panel||!next.settings.flight&&!next.settings.parked){
    state.modal=''
    state.epoch++
   }
   Object.assign(state,next)
  },
  notify(toast){state.notify(toast)},
  setReading(value){state.reading=value},
  setRadio(value){
   if(value)state.radioOpened=true
   state.radio=value
  },
  showRadio(caller,t,modal='radio'){
   state.radioOpened=true
   state.radioCaller=caller
   state.radioTime=t
   state.modal=modal
  }
 }
}
