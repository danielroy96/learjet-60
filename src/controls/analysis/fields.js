import {shallowReactive} from 'vue'
import {clearControls,renderControls} from '../render.js'
import Segment from '../shared/Segment.vue'
import ReplayRange from '../shared/ReplayRange.vue'
import MenuField from './MenuField.vue'

// One set of controls per report. Charts supply typed parameters and callbacks,
// and continue to receive native input/change events while the user scrubs.
const hosts=root=>root.querySelectorAll('[data-control]')
export function clearStudyFields(root){
 for(const host of hosts(root))clearControls(host)
}
export function studyFields(root){
 const slots=new Map()
 for(const target of hosts(root)){
  const name=target.dataset.control
  if(slots.has(name))throw Error('Duplicate study control '+name)
  slots.set(name,target)
 }
 function slot(name){
  const target=slots.get(name)
  if(!target)throw Error('Missing study control '+name)
  return target
 }
 function choice(field,label,items,initial,change,{bare=false}={}){
  const target=slot(field)
  let current=Symbol('initial')
  function set(value){
   if(current===value)return
   current=value
   renderControls(target,Segment,{items,field,value,bare,'aria-label':label,onSelect})
  }
  function onSelect(value){
   set(value)
   change(value)
  }
  set(initial)
  return set
 }
 function range(id,label,settings,host=id){
  return renderControls(slot(host),ReplayRange,{id,label,...settings}).querySelector('input')
 }
 function menu(id,label,items,value,settings){
  // Charts treat this like a form field: read value, assign onchange. The
  // reactive state updates the visible menu when a chart sets the value.
  const field=shallowReactive({value,disabled:false})
  const control={
   onchange:null,
   get value(){return String(field.value)},set value(next){field.value=next},
   get disabled(){return field.disabled},set disabled(next){field.disabled=next},
   get selectedIndex(){return items.findIndex(([key])=>String(key)===String(field.value))}
  }
  const onPick=next=>{field.value=next;control.onchange?.()}
  renderControls(slot(id),MenuField,{id,label,items,field,onPick,...settings})
  return control
 }
 return {choice,range,menu}
}
