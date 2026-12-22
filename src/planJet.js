// A schematic plan for browsers without WebGL. Profile stations follow
// jetFuselage.js and jetSurfaces.js. The right ventral fin is below the body.
export function drawPlanJet(c,s,width,height,scale,xy){
 const [x,y]=xy([0,0])
 const unit=scale/1000
 c.save()
 c.fillStyle='#112234';c.fillRect(0,0,width,height)
 c.translate(x,y);c.scale(unit,unit)
 c.strokeStyle='#22384b';c.lineWidth=1/unit;c.beginPath()
 const l=Math.hypot(width,height)/unit+Math.max(Math.abs(x-width/2),Math.abs(y-height/2))/unit
 if(l<120)for(let i=-Math.ceil(l);i<l;i++){
  c.moveTo(i,-l);c.lineTo(i,l);c.moveTo(-l,i);c.lineTo(l,i)
 }
 c.stroke()
 const white='#d6e4ef',edge='#86a6bb',mark='#ffb456'
 function path(d,fill=white,stroke=edge){
  const p=new Path2D(d)
  c.lineWidth=.023;c.fillStyle=fill;c.fill(p)
  c.strokeStyle=stroke;c.stroke(p)
 }
 for(const side of [-1,1]){
  c.save();c.scale(side,1)
  path('M.62 -1.05L1.05 -.99 3.26 -.07 6.26 .88 6.67 2.24 6.67 2.52 6.25 2.08 .62 1.92Z')
  path('M3.26 1.41L6.08 1.66 6.08 2.04 3.26 2.01Z',s.component==='aileron'?mark:'#b6cddd')
  path('M.48 2.95L1.4 3.3V4.42L.48 4.12Z','#9fb7ce')
  path('M1.08 2.49Q1.55 2.35 2.05 2.49Q2.25 3.56 1.87 5.15L1.3 5.15Q.93 4.47 1.08 2.49Z')
  path('M1.08 2.49Q1.55 2.35 2.05 2.49L2.06 2.62Q1.55 2.51 1.07 2.62Z','#7e9bb4')
  path('M.37 4.92Q1.24 6.97 .83 8.06L.07 8.06Z',side>0&&s.component==='fin'?mark:'#8ca4b9')
  c.restore()
 }
 path('M0 -8.95C.46 -8.78 .96 -6.88 .97 -5.53L.97 -.93C.79 1.18 .55 6.97 .1 8.17H-.1C-.55 6.97 -.79 1.18 -.97 -.93L-.97 -5.53C-.96 -6.88 -.46 -8.78 0 -8.95Z')
 path('M-.81 -6.13L-.36 -6.7Q0 -6.78 .36 -6.7L.81 -6.13 .86 -5.73 .29 -6.24H-.29L-.86 -5.73Z','#21354c')
 path('M-.12 4L.12 4 .23 8H-.23Z','#23344c')
 for(const side of [-1,1]){
  c.save();c.scale(side,1)
  path('M0 6.98L2.16 8.24 2.16 8.95 0 8.52Z')
  path('M.19 8.07L2.16 8.62 2.16 8.95 .19 8.55Z',side<0&&s.component==='elevator'?mark:'#b6cddd')
  c.restore()
 }
 c.restore()
}
