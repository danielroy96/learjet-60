import {clamp,rad} from './data.js'

// Measurements of the dashcam recording by Aki Kuusisto, shown by several
// stations. Times are seconds from the first sign of the impact in the clip,
// which this app sets equal to modelled contact. See docs/light-and-fire.md.

// The camera looks back along the road from a northbound car. A least-squares
// fit to utility poles in 21 frames, with the lens's barrel distortion, gives
// its lens, place and speed. The view here is free of that distortion.
export const dashcam=Object.freeze({
 // s = east + .036 * south, the coordinate across the road, in metres.
 across:13.8,height:1.6,
 // Metres south of the reported coordinate, as powers of time after contact.
 path:Object.freeze([-61.5,-16.26,-.58,.1032,-.00408]),
 // Field of view across the frame, and up it, in degrees. The recording is
 // about 83 degrees wide, but a straight view that wide would stretch its sides.
 wide:76,tall:48,pitch:2.5,yaw:-.55,
 // The last clear frame.
 end:11.8
})
export function dashcamEye(t){
 const {path,end,across}=dashcam,u=Math.min(t,end)
 // Before contact the car keeps the speed that it had at contact.
 const south=u<0?path[0]+path[1]*u:path.reduceRight((sum,k)=>sum*u+k,0)
 return {east:across-.036*south,south}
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
// west edge and east edge, on a plane across the road. The top leaves the frame
// at 3.6 s. From .4 to .8 s the west edge lies at the edge of the frame, so it
// is a lower limit. After the last clear frame the cloud is carried on.
export const measuredUntil={top:3.49,edges:11.8}
export const outline=[
 [0,.5,1,1],[.05,2.5,2,1.5],[.083,6.5,7,5.5],[.117,8.5,9,4.5],[.15,12,11,6],[.217,16,16,7.5],[.284,21,26,7.5],[.384,27,43,6.5],
 [.517,29,50,7],[.784,29,54,6],[1.285,34,58,2.5],[1.785,42,61,2],[2.49,51,68,1],[3.49,60,72,-5],
 [4.09,68,78,-13],[4.79,78,84,-15],[5.79,90,91,-19],[7.19,105,104,-27],[11.8,152,157,-54],[20,225,240,-105],[40,340,440,-265]
]
// Underside of the main cloud.
export const underside=[[0,0],[3.1,0],[4.09,14],[4.79,40],[5.79,48],[7.19,59],[11.8,90],[20,140],[40,225]]
// A smaller plume stood apart over the crater, on the left of the main fire. Its
// middle: metres up and west of the crater centre, with its radius.
export const plume=[[.9,8,0,2.6],[1.785,16,.5,3.5],[2.49,21,2,4],[3.49,26,4,6],[4.09,29,6.5,6.5],[4.79,31,7,8.5],[5.79,36,13,10],[7.19,40,17,10.5],[11.8,55,44,14],[20,82,95,20],[40,135,215,32]]
// Front of the sheet of dust, in metres west of the crater centre. It moved at
// about 195 m/s until smoke and the edge of the frame hid it.
export const dustFront=[[0,0],[.05,9.5],[.083,13.5],[.117,20.5],[.15,27],[.217,39],[.35,50],[.6,57]]

// Brightness of the cloud towards the south, 0 to 255, from six frames over 9 s.
// Azimuth runs from 40 degrees east of south to 40 west in steps of 4, and
// elevation from 1 degree upwards in steps of 3. Poles, trees, smoke and drops
// on the glass were left out. The lowest row repeats the one above where trees
// hid the sky. 255 means that the recording was fully white.
export const skyFrom={east:-40,step:4,low:1,rise:3}
export const skyRows=[
 [236,236,236,236,236,236,236,236,236,236,236,238,249,242,228,207,197,198,192,192,192],
 [236,236,236,236,236,236,236,236,236,236,236,238,249,242,228,207,197,198,192,192,192],
 [193,193,212,232,251,254,253,255,255,254,254,254,255,244,223,197,149,165,166,152,137],
 [189,189,202,210,236,255,255,255,255,243,222,200,180,164,155,148,151,138,134,143,140],
 [195,208,214,232,254,255,255,255,255,254,222,208,184,166,152,145,141,138,137,140,141],
 [200,218,212,231,248,254,254,254,255,239,213,187,177,171,159,146,136,134,129,141,138],
 [184,208,203,218,234,218,207,210,210,197,185,178,175,171,162,146,141,133,127,128,125],
 [155,194,195,191,186,188,188,188,184,179,174,168,169,168,159,147,144,138,126,123,124]
]
