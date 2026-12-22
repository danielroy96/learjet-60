import {visibleLayer} from './visible.js'
import {isMRMS,mosaicPixels} from './mrms.js'
import {colors,irColors,clamp,radarIndex,scanNames} from './data.js'

export const places=[
 ['West Palm Beach',26.7153,-80.0534,8,140],['Palm Beach',26.705,-80.037,3,21],['Greenacres',26.628,-80.15,2,76],['Lake Worth Beach',26.615,-80.056,5,70],['Palm Springs',26.636,-80.09,1,22],['Wellington',26.659,-80.246,8,105],['Royal Palm Beach',26.707,-80.23,7,60],['KDJT',26.683,-80.096,3,50,'airport'],['Boynton Beach',26.53,-80.077,20,120],['Jupiter',26.93,-80.103,25,150],['Boca Raton',26.36,-80.08,35,170],['Fort Lauderdale',26.121,-80.14,50,550],['Miami',25.765,-80.21,75,2400],['Naples',26.14,-81.8,75,700],['Fort Myers',26.64,-81.87,80,580],['Tampa',27.95,-82.46,140,2500],['Orlando',28.54,-81.38,240,1900],['Freeport',26.54,-78.7,130,850],['North Eleuthera · MYEH',25.475,-76.68,390,3500],['Austin · AUS',30.19,-97.67,250,3600,'airport'],['Houston',29.773,-95.369,250,3600],['New Orleans',29.95,-90.075,300,3600],['ATLANTIC OCEAN',26.643,-79.973,16,84,'water'],['LAKE OKEECHOBEE',26.94,-80.8,62,330,'water'],['GULF OF MEXICO',26.79,-90,500,4100,'water'],
 ['S Military Trail',26.63084,-80.11296,.1,1.5,'road'],['Canal',26.63331,-80.1144,.2,1.6],['School grounds',26.6321,-80.11626,.22,2.3],['10th Ave N',26.6295,-80.115,.25,2.6]
]

export function surfaceKey(state,d){
 if(visibleLayer(state))return d?.sunlit?.key??null
 if(isMRMS(state))return d?.mosaic?.key??null
 if(!['flight','weather'].includes(state.page)||state.layer==='none')return null
 if(state.layer==='infrared')return state.t>=63977?'ir1':state.t>=63677?'ir0':null
 return scanNames[radarIndex(state.t)]??null
}
export function weatherImage(d,s,key){
 if(visibleLayer(s))return {width:d['visible-clouds'].width,height:d['visible-clouds'].height,buf:d.sunlit.buf}
 if(isMRMS(s))return {width:d.mrms.width,height:d.mrms.height,buf:mosaicPixels(d.mrms,d.mosaic)}
 return {width:640,height:512,buf:surfacePixels(d.grids[key],s.layer==='infrared')}
}
export function surfacePixels(array,ir){
 const buf=new Uint8Array(640*512*4)
 const palette=(ir?irColors:colors).map(c=>parseInt(c.slice(1),16))
 array.forEach((v,i)=>{
  const ix=ir?Math.floor((v+80)/10):Math.floor((v/2-10)/8)
  if(ix<0||v===127&&ir)return
  let c=palette[clamp(ix,0,7)]
  buf.set([c>>16,(c>>8)&255,c&255,ir?175:Math.min(204,75+ix*29)],4*i)
 })
 return buf
}
