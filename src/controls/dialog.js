import {shallowReactive} from 'vue'

// The replay controller opens and closes this without waiting for Vue. The
// open flag changes at once, while UModal plays its leaving transition.
export const dialog=shallowReactive({used:false,ready:false,open:false,id:'',options:{},session:0})
export function openDialog(id,options={}){
 dialog.used=true
 dialog.id=id
 dialog.options=options
 // A new body starts a fresh editing session even when reopening one topic.
 dialog.session++
 dialog.open=true
}
export function closeDialog(){dialog.open=false}
// Leaving a view while the first panel is still downloading drops the request.
export function cancelPendingDialog(){if(!dialog.ready)dialog.open=false}
// Radio, pilot and search panels are separate modals in the same app.
export const isModalOpen=()=>dialog.open||!!document.querySelector('#flight-controls [role=dialog][data-state=open]')
