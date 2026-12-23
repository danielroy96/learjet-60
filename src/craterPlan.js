import {crater,deposit,thrownBox,wingMark,rimPoint,rimRatio,seededRandom,setRuler,siteScale} from './craterProfile.js'

// North-up survey diagram for a blocked or lost WebGL context. All drawing
// distances are in metres, using the same camera scale and centre as the
// orthographic 3D measurement view.
export function drawCraterPlan(ctx,container,bar,xy,scale,width,height){
 const m=scale/1000
 const [x,y]=xy([crater.east/1000,crater.south/1000])
 setRuler(container,m,x,y)
 siteScale(bar,m,true)
 ctx.fillStyle='#4b5b47';ctx.fillRect(0,0,width,height)
 ctx.save()
 ctx.translate(...xy([0,0]))
 ctx.scale(m,m)
 ctx.save()
 ctx.transform(1,0,-.036,1,0,0)
 const strip=(x,w,fill)=>{ctx.fillStyle=fill;ctx.fillRect(x,-120,w,240)}
 strip(-5.08,2.42,'#b9b6ae')
 for(let z=-.47-12*1.86;z<24;z+=1.86){ctx.fillStyle='#807e77';ctx.fillRect(-5.08,z,1.83,.024)}
 strip(-2.89,.21,'#e0ddd5');strip(-2.65,11.5,'#5a6066')
 strip(-1.335,.15,'#dfdfd9');strip(8.45,.15,'#ecd067')
 for(const lane of [2.02,5.29])for(let z=1-24.4;z<32;z+=12.2){
  ctx.fillStyle='#dfdfd9';ctx.fillRect(lane-.075,z-1.52,.15,3.04)
 }
 ctx.restore()
 ctx.lineWidth=.17;ctx.strokeStyle='#22262a59'
 ctx.beginPath();for(const p of wingMark)ctx.lineTo(...p)
 ctx.stroke()
 const random=seededRandom(722)
 for(let i=0;i<9000;i++){
  const x=thrownBox.east+random()*thrownBox.width,z=thrownBox.south+random()*thrownBox.height
  if(random()>deposit(x,z))continue
  ctx.fillStyle=random()<.2?'#2a2c2c80':'#d9d3c5a0'
  ctx.beginPath();ctx.arc(x,z,.03+random()**3*.16,0,2*Math.PI);ctx.fill()
 }
 for(let i=0;i<1300;i++){
  const a=Math.PI*2*random(),west=Math.cos(a)<-.4
  const p=rimPoint(a,1+random()**2*(west?1.45:.65))
  ctx.fillStyle=west?'#d9d3c56b':'#1d212859'
  ctx.beginPath();ctx.arc(...p,.006+random()**3*.12,0,2*Math.PI);ctx.fill()
 }
 ctx.beginPath()
 for(let k=0;k<200;k++){
  const a=k*Math.PI/100
  ctx.lineTo(...rimPoint(a,rimRatio(a)))
 }
 const shade=ctx.createRadialGradient(crater.east,crater.south,.3,crater.east,crater.south,crater.major/2)
 shade.addColorStop(0,'#4c4a45');shade.addColorStop(.55,'#6d6961');shade.addColorStop(1,'#b5afa2')
 ctx.closePath();ctx.fillStyle=shade;ctx.fill()
 ctx.strokeStyle='#302a26';ctx.lineWidth=.073;ctx.stroke()
 ctx.restore()
}
