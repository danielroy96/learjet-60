import {h} from 'vue'
import {icons} from '../../ui.js'

// Nuxt UI accepts a component wherever it accepts an icon name. This gives
// its buttons, menus and alerts the same lucide set as the chart templates,
// drawn in the first frame without an icon request.
const cache=new Map()
export function glyph(name){
 if(!name)return undefined
 if(!cache.has(name)){
  const shape=icons[name]
  if(!shape)throw Error('Unknown icon '+name)
  const draw=()=>h('svg',{
   'aria-hidden':'true',viewBox:'0 0 24 24',width:16,height:16,fill:'none',stroke:'currentColor',
   'stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round'
  },shape.map(([tag,attrs])=>h(tag,attrs)))
  cache.set(name,draw)
 }
 return cache.get(name)
}
