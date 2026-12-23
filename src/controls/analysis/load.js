import {renderControls,clearControls} from '../render.js'
import AnalysisStatus from './AnalysisStatus.vue'
import {load} from '../../loadModule.js'

// Keep the scientific report, worksheet and chart code off the flight route.
// The view state can change during the request, including a jump back to the
// aircraft. Only the most recent analysis visit can replace the loading view.
let report,visit=0
function clearStatus(target){
 clearControls(target)
 target.removeAttribute('aria-busy')
}
export function hideAnalysis(){
 const target=document.getElementById('analysis')
 if(!target.firstChild)return
 visit++
 clearStatus(target)
 report?.unmountAnalysis()
}
export function showAnalysis(state,data){
 const target=document.getElementById('analysis')
 const ticket=++visit
 function render(){
  clearStatus(target)
  report.analysis(state,data)
 }
 if(report)return render()
 target.setAttribute('aria-busy','true')
 renderControls(target,AnalysisStatus,{section:state.section})
 load(()=>import('../../research.js')).then(module=>{
  report=module
  if(ticket===visit&&!target.hidden)render()
 },error=>{
  if(ticket!==visit||target.hidden)return
  target.removeAttribute('aria-busy')
  renderControls(target,AnalysisStatus,{failed:true,section:state.section})
  console.error('Unable to load analysis',error)
 })
}
