import {h,render} from 'vue'

// Vue owns each control subtree. The surrounding canvas can read the new
// labels and bounds synchronously, in the same frame as a change of view.
// All roots share the app's Nuxt UI providers and bundled icon registry.
let context
export function setControlContext(appContext){context=appContext}
const roots=new WeakSet()
export function renderControls(target,component,props={}){
 if(!target)throw Error('Missing controls host for '+(component.__name||component.name))
 if(!roots.has(target)){
  target.replaceChildren()
  target.classList.add('flight-ui','dark')
  roots.add(target)
 }
 // The replay model is a mutable object. Copy the flags for this render,
 // keeping the large data tables and scene out of the reactive graph.
 const args={...props}
 if(args.s)args.s={...args.s}
 const tree=h(component,args)
 tree.appContext=context
 render(tree,target)
 return target
}
export function clearControls(target){
 if(!target||!roots.delete(target))return
 render(null,target)
 target.classList.remove('flight-ui','dark')
}
