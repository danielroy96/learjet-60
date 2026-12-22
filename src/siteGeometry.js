import {END,local,sample,rad} from './data.js'

// Magnetic heading from the preliminary report and signed WMM2025 declination
// on 1 November 2026, at the reported site, 0 km altitude.
export const trueHeading=11-7.534
export function siteGeometry(rows,seconds){
 const a=sample(rows,END-seconds),b=sample(rows,END)
 const [x1,z1]=local(a.lat,a.lon),[x2,z2]=local(b.lat,b.lon)
 const drop=(a.geo-b.geo)*.3048
 const distance=Math.hypot(x2-x1,z2-z1)*1000
 return {drop,distance,angle:Math.atan2(drop,distance)/rad,track:b.track,
  fixDistance:Math.hypot(x2,z2)*1000,delta:(trueHeading-b.track+360)%360}
}
export const wmm='https://geomag.bgs.ac.uk/web_service/GMModels/wmm/2025/?latitude=26.632833&longitude=-80.113077&altitude=0&date=2026-11-01&format=json'
