import {renderControls,clearControls} from '../render.js'
import {workedValues} from '../../equations.js'
import {printStudy} from '../../report.js'
import {calculationTime} from '../../studyMetrics.js'
import {$,$$} from '../../ui.js'
import PaperTools from './PaperTools.vue'
import Worksheet from './Worksheet.vue'

export function unbindStudy(){
 for(const target of $$('#study-files .paper-tools,#study-files .calculation-controls'))clearControls(target)
}

export function bindStudy(s,d,rerender){
 const onZone=section=>{
  s.utc=!s.utc
  s.section=section
  rerender()
  $('[data-report-zone="'+section+'"]')?.focus({preventScroll:true})
 }
 for(const target of $$('#study-files .paper-tools')){
  renderControls(target,PaperTools,{id:target.closest('.paper').id,utc:s.utc,onPrint:printStudy,onZone})
 }

 const controls=$('#study-files .calculation-controls'),worked=$('#worked')
 const later=Number(controls.dataset.later)
 // Update the bookmark state in the input event. Patch the same range so a
 // drag or keyboard adjustment can continue as the worked equations change.
 const onEvaluate=(time,span)=>{
  s.calcTime=calculationTime(time)
  s.calcSpan=span
  renderWorksheet()
  worked.innerHTML=workedValues(s,d)
 }
 const renderWorksheet=()=>renderControls(controls,Worksheet,{
  time:s.calcTime,span:s.calcSpan,utc:s.utc,later,onEvaluate
 })
 renderWorksheet()
}
