import * as T from 'three'
import {rad} from './data.js'

export const tau=Math.PI*2
export function canvas(w,h=w){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=8
 return [c.getContext('2d'),map]
}
const family='"Arial Narrow","Helvetica Neue Condensed","Roboto Condensed",Arial,sans-serif'
export function text(c,x,y,str,size=12,color='#cdd2d5',align='center',font='"IBM Plex Mono",monospace',weight=600){
 c.fillStyle=color;c.textAlign=align;c.textBaseline='middle'
 c.font=weight+' '+size+'px '+font;c.fillText(str,x,y)
}
// Engraved panel lettering. Several lines share one centre.
export function engrave(c,x,y,str,size=3.4,color='#d5d6d1',align='center'){
 const lines=String(str).split('\n')
 lines.forEach((line,i)=>text(c,x,y+(i-(lines.length-1)/2)*size*1.08,line,size,color,align,family,600))
}
export function path(c,pts,style='#c3cbd1',width=1.5){
 c.strokeStyle=style;c.lineWidth=width
 c.beginPath()
 pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
 c.stroke()
}
export function fill(c,x,y,w,h,color,r=0){
 c.beginPath()
 c.fillStyle=color
 if(r)c.roundRect(x,y,w,h,r)
 else c.rect(x,y,w,h)
 c.fill()
}
export function outline(c,x,y,w,h,color,width=1,r=0){
 c.beginPath()
 c.strokeStyle=color;c.lineWidth=width
 if(r)c.roundRect(x,y,w,h,r)
 else c.rect(x,y,w,h)
 c.stroke()
}
export function circle(c,x,y,r,stroke,w=1,paint){
 c.beginPath()
 c.arc(x,y,r,0,tau)
 if(paint){c.fillStyle=paint;c.fill()}
 if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}
}
export function arc(c,x,y,r,from,to,color,width){
 c.beginPath();c.strokeStyle=color;c.lineWidth=width
 c.arc(x,y,r,from*rad,to*rad);c.stroke()
}
export function gradient(c,x,y,h,colors){
 const g=c.createLinearGradient(x,y,x,y+h)
 colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
 return g
}
