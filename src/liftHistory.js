// Lift and drag per unit weight, from scripts/lift_history.py. The lift ratio
// compares normal force per unit dynamic pressure with level flight at FL350.
// Aircraft weight cancels. See docs/lift-history.md.
export const liftStart=64070,liftEnd=64172.5,liftLow=64111
const FT_MIN=60/.3048

export function liftRows(file){
 return file.series.map(row=>Object.fromEntries(file.fields.map((k,i)=>[k,row[i]])))
}
export function liftAt(rows,t){
 const step=rows[1].utc_s-rows[0].utc_s
 const i=Math.round((t-rows[0].utc_s)/step)
 return rows[Math.max(0,Math.min(rows.length-1,i))]
}
// Snapshots bracket each change of the transponder's identification flag.
// A value carried forward between extended records is not a new observation.
export function identChanges(rows,from=0){
 const seen=rows.filter(p=>p.qualityTime===p.t&&p.quality?.spi!=null)
 return seen.flatMap((p,i)=>i&&p.t>=from&&seen[i-1].quality.spi!==p.quality.spi?[{after:seen[i-1].t,by:p.t,on:p.quality.spi===1}]:[])
}
const describe={
 progressive:p=>'Lift falls steadily for '+Math.round(p.fit[1])+' s',
 sudden:()=>'Sudden loss, 1 s response',
 lagged:p=>'Sudden loss, '+Math.round(p.fit[2])+' s response',
 stall:p=>'Sudden loss, drag +'+Math.round(100*p.fit.at(-1))+'% of cruise',
 downdraft:p=>'Vertical wind falling by '+Math.round(p.fit[1])+' m/s ('+(Math.round(p.fit[1]*FT_MIN/100)*100).toLocaleString('en-US')+' ft/min)'
}
export function upsetModels(file){
 return file.scenarios.map(p=>({...p,label:describe[p.model](p),height:p.rms[0],climb:p.rms[2]}))
}
