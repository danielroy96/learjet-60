import {clamp,rad} from './data.js'

// Measurements of the dashcam recording by Aki Kuusisto, shown by several
// stations. Times are seconds from the first sign of the impact in the clip,
// which this app sets equal to modelled contact. See docs/light-and-fire.md.

// The camera looks back along the road from a northbound car. A least-squares
// fit to utility poles in seven frames gives its lens, place and speed.
export const dashcam=Object.freeze({
 // s = east + .036 * south, the coordinate across the road, in metres.
 across:13.9,south:-70.6,speed:17.8,height:1.9,
 // Field of view across the frame, and up it, in degrees. The horizon lies
 // 20 px below the centre of a 1280 x 735 px frame.
 wide:63.3,tall:39,pitch:1.1,yaw:.13,
 // The last clear frame.
 end:11.8
})
export function dashcamEye(t){
 const south=dashcam.south-dashcam.speed*Math.min(t,dashcam.end)
 return {east:dashcam.across-.036*south,south}
}
export const dashcamFov=aspect=>Math.max(dashcam.tall,2*Math.atan(Math.tan(dashcam.wide*rad/2)/aspect)/rad)

// Linear interpolation in rows of [time, value, ...], held at both ends.
export function curve(rows,t,k=1){
 let i=0
 while(i<rows.length-2&&rows[i+1][0]<t)i++
 const a=rows[i],b=rows[i+1]
 return a[k]+(b[k]-a[k])*clamp((t-a[0])/(b[0]-a[0]),0,1)
}

// How the recording darkened as the camera adjusted to the fire. Red, green and
// blue of one patch of cloud, over their values before the impact.
export const cameraGain=[
 [.25,1,1,1],[.32,.92,.92,.92],[.39,.81,.82,.857],[.49,.528,.605,.67],[.55,.394,.5,.571],[.62,.15,.305,.4],
 [.72,.067,.222,.319],[.82,.033,.183,.275],[.97,.011,.144,.225],[1.12,0,.117,.187],[1.32,0,.117,.187],
 [1.52,.028,.15,.23],[1.82,.139,.255,.34],[2.12,.233,.4,.495],[2.52,.389,.622,.725],[3.02,.522,.744,.846],
 [3.52,.672,.867,.945],[4.22,.828,.983,1],[5.22,.961,.989,1],[6.22,1,1,1]
]

// Outline of the main fire and its smoke, in metres from the crater centre: top,
// west edge and east edge. The top leaves the frame at 3.9 s and the edges are
// clear until 11.8 s. After that the cloud is carried on at the same rate.
export const measuredUntil={top:3.9,edges:11.8}
export const outline=[
 [0,.5,1,1],[.05,2.5,2,2],[.12,7,5,5],[.18,13,12,5],[.28,22,28,6],[.45,25.5,36.5,5.5],[.8,25,39,4.3],[1.3,29,43,4],
 [1.8,33,45,1],[2.5,39.4,49.7,0],[3,43.4,51.5,-2],[3.5,48.6,53,-5],[3.9,52,56,-8],
 [4.8,62,64,-12],[7.2,88,80,-25],[11.8,130,123,-48],[20,190,190,-95],[40,300,370,-245]
]
// Underside of the main cloud.
export const underside=[[0,0],[3.1,0],[4.1,7],[4.8,20],[7.2,34],[11.8,70],[20,115],[40,190]]
// A smaller plume stood apart over the crater, on the left of the main fire. Its
// middle: metres up and west of the crater centre, with its radius.
export const plume=[[.9,7,0,2.4],[1.8,19,1.5,3.6],[3.5,27,3,6],[4.8,37,6,8.4],[7.2,43,18,10.4],[11.8,58,43,13.5],[20,86,88,19],[40,140,200,30]]

// Brightness of the cloud towards the south, 0 to 255, from six frames over 12 s.
// Azimuth runs from 30 degrees east of south to 30 west in steps of 3, and
// elevation from 1 degree upwards in steps of 2. Poles, trees, smoke and drops
// on the glass were left out. The lowest row repeats the one above where trees
// hid the sky. 255 means that the recording was fully white.
export const skyFrom={east:-30,step:3,low:1,rise:2}
export const skyRows=[
 [188,195,205,208,208,211,214,214,205,195,177,185,205,195,186,180,170,170,170,166,164],
 [186,195,208,211,209,212,216,216,208,200,192,191,210,203,185,185,175,178,176,170,166],
 [178,198,215,220,221,231,231,250,243,234,238,245,248,243,232,194,172,178,172,142,136],
 [180,193,199,217,253,252,254,255,253,255,255,254,250,213,166,149,135,127,123,126,120],
 [176,193,204,224,254,255,255,255,250,225,207,188,162,151,140,135,136,130,122,125,126],
 [190,213,224,251,255,255,255,255,254,236,208,197,166,152,139,132,129,121,122,127,125],
 [184,198,230,243,252,254,254,255,254,228,202,179,167,156,143,132,124,121,116,117,113],
 [158,190,199,233,226,207,213,216,203,191,177,169,166,157,148,133,127,118,114,114,111],
 [142,174,180,180,178,184,184,183,176,171,167,160,161,158,146,134,129,122,110,112,112],
 [142,169,162,160,170,176,172,171,169,166,158,155,151,145,135,129,122,117,114,112,112]
]
