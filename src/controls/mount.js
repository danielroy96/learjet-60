import {createApp,shallowReactive} from 'vue'
import ui from '@nuxt/ui/vue-plugin'
import FlightUI from './FlightUI.vue'
import './theme.css'

export function mountControls(command){
 const host=document.createElement('div')
 host.id='flight-controls'
 host.className='flight-ui dark'
 document.body.appendChild(host)
 const state=shallowReactive({panel:null,legend:null,settings:{},reading:{},epoch:0,modal:''})
 const app=createApp(FlightUI,{state,command})
 app.use(ui)
 app.mount(host)
 return {
  setTargets(next){
   if(state.panel!==next.panel){
    state.modal=''
    state.epoch++
   }
   Object.assign(state,next)
  },
  setReading(value){state.reading=value}
 }
}
