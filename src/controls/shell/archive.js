import {clock} from '../../data.js'
import {nearestFix,parseClock} from '../../view.js'

// The initial surface reports have long gaps. They are inspectable, but
// the flight replay and its interpolation begin at the first numeric height.
export function surfaceRecords(data){
 const {trace}=data.a9ab17
 return trace.slice(0,trace.length-data.rows.length).map(([t,lat,lon,,gs],i)=>({t,lat,lon,gs,i}))
}

export const surfaceXY=p=>[38+(p.lon+97.663)*16500,29+(30.186-p.lat)*19050]

export function lookupTime(input,rows,utc,snap){
 const stamp=t=>clock(t,utc,true)
 const t=parseClock(input,utc),first=rows[0].t,last=rows.at(-1).t
 if(t==null||t<first-1e-6||t>last+1e-6)return {
  row:null,time:null,note:'Enter a time from '+stamp(first)+' to '+stamp(last)+'.'
 }
 const row=nearestFix(rows,t)
 const prefix=Math.abs(row.t-t)<1e-6?'Recorded position · ':snap?'Nearest report · ':'Interpolated time · nearest fix at '
 return {row,time:snap?row.t:t,note:prefix+stamp(row.t)}
}

// Store the formatted cells once per table. Typing a timestamp should only
// update the two rows whose selection changed.
const whole=new Intl.NumberFormat('en-US',{maximumFractionDigits:0})
const tenth=new Intl.NumberFormat('en-US',{minimumFractionDigits:1,maximumFractionDigits:1})
const value=(n,format=whole)=>n==null?'—':format.format(n)
export function recordCells(rows,flight,utc){
 return rows.map(p=>({
  i:p.i,time:clock(p.t,utc,true),
  cells:flight?
   [value(p.geo),value(p.baro),value(p.gs,tenth),value(p.track,tenth),value(p.rate)]:
   [value(p.gs,tenth),p.lat.toFixed(6),p.lon.toFixed(6)]
 }))
}
