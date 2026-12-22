import {ref} from 'vue'

// null means no decision yet. A zero volume is an explicit silent replay.
// Never derive permission from the replay URL.
const key='n722bd.atc.volume'
export const radioVolume=ref(null)
try{
 const saved=localStorage.getItem(key)
 if(/^(?:0|[1-9]\d?|100)$/.test(saved))radioVolume.value=Number(saved)
}catch{/* Storage may be disabled. Keep the choice for this page. */}

export function saveRadioVolume(value){
 radioVolume.value=value
 try{localStorage.setItem(key,String(value))}catch{/* Page memory only. */}
}
