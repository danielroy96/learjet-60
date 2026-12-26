// Pitch change and candidate causes from scripts/pitch_model.py.
// See docs/pitch-model.md.
export const pitchStart=64070,pitchEnd=64143,pitchLow=64111
// Reference change in the model. The autopilot manual specifies absolute authority.
export const pitchReference=-10

export function pitchRows(file){
 return file.series.map(row=>Object.fromEntries(file.fields.map((k,i)=>[k,row[i]])))
}
export function pitchAt(rows,t){
 return rows.reduce((a,b)=>Math.abs(b.utc_s-t)<Math.abs(a.utc_s-t)?b:a)
}
// The model is referenced to trimmed level flight. Difference both endpoints
// before quoting the change over a particular interval.
export function pitchDrop(file){
 const {utc_s:end,seconds}=file.equivalents
 const rows=pitchRows(file),start=end-seconds
 return {start,end,seconds,down:pitchAt(rows,start).pitch_deg-pitchAt(rows,end).pitch_deg}
}
// Linear time at which the estimate first passes a pitch change.
export function pitchCrossing(rows,level){
 const i=rows.findIndex(p=>p.pitch_deg<level)
 if(i<1)return null
 const [a,b]=[rows[i-1],rows[i]]
 return a.utc_s+(b.utc_s-a.utc_s)*(level-a.pitch_deg)/(b.pitch_deg-a.pitch_deg)
}
const labels={
 'gust+ramp':'Steady nose-down change, with rising air',
 'two steps':'Two sudden changes, 12 s apart',
 ramp:'Steady nose-down change',
 'trim-0.11':'Trim running at 0.11°/s, slow rate','trim-0.44':'Trim running at 0.44°/s, fast rate','trim-0.027':'Trim running at 0.027°/s, autopilot rate',
 step:'One sudden change','step+gust-20':'One sudden change, wind falling by 20 m/s',
 'step-loose':'One small sudden change that also removes pitch stability',
 gust:'Gust alone, up to 60 m/s',none:'No disturbance'
}
export function pitchCases(file){
 return file.cases.filter(p=>labels[p.name]).map(p=>({...p,label:labels[p.name]})).sort((a,b)=>a.score-b.score)
}
