import {shallowReactive} from 'vue'

export const palette=shallowReactive({used:false,open:false,helpUsed:false,help:false,session:0,context:null})
// Supplied once the flight data are ready: the view state, the data and a
// function that runs a command and records the visit.
export function bindPalette(context){palette.context=context}
export function openPalette(){
 if(!palette.context)return
 // A new session focuses the field even while the last panel is fading out.
 palette.session++
 palette.used=palette.open=true
}
export function openShortcuts(){palette.helpUsed=palette.help=true}
export const modifier=/Mac|iP(hone|ad|od)/.test(navigator.platform)?'meta':'ctrl'
