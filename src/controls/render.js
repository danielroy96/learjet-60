import {h,render,getCurrentInstance} from 'vue'

// Vue owns each control subtree. The surrounding canvas can read the new
// labels and bounds synchronously, in the same frame as a change of view.
//
// Every root resolves Nuxt UI's tooltip, portal and locale providers from the
// single UApp in FlightUI. ControlContext sits inside that UApp and hands over
// what it can inject, so a root needs no wrapper of its own and hovering from
// one region to the next keeps the shared tooltip delay.
let context
export const ControlContext={
 name:'ControlContext',
 setup(){
  const {appContext,provides}=getCurrentInstance()
  context={...appContext,provides}
  return ()=>null
 }
}
const roots=new WeakMap()
let count=0
export function renderControls(target,component,props={}){
 if(!target)throw Error('Missing controls host for '+(component.__name||component.name))
 if(!roots.has(target)){
  target.replaceChildren()
  target.classList.add('flight-ui','dark')
  // useId() counts from zero in every root. A prefix keeps label and
  // description references unique across the page.
  roots.set(target,{...context,config:Object.create(context.config,{idPrefix:{value:'r'+count++}})})
 }
 // The replay model is a mutable object. Copy the flags for this render,
 // keeping the large data tables and scene out of the reactive graph.
 const args={...props}
 if(args.s)args.s={...args.s}
 const tree=h(component,args)
 tree.appContext=roots.get(target)
 render(tree,target)
 return target
}
export function clearControls(target){
 if(!target||!roots.delete(target))return
 render(null,target)
 target.classList.remove('flight-ui','dark')
}
