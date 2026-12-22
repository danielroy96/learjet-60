import {options} from './drift.js'

export function rangeRows(d,id){
 const cases={...d.drift.scenarios}
 if(d['forecast-check'])cases.forecast=d['forecast-check'].trials
 return options.filter(([k])=>Object.hasOwn(cases,k)).sort(([a],[b])=>Number(a.startsWith('fixed'))-Number(b.startsWith('fixed'))).map(([key,label])=>({
  key,label,trial:cases[key][id-1]
 }))
}
