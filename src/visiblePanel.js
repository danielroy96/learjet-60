import {clock,fmt,clamp,sectionStart,END} from './data.js'
import {$,kv,link} from './ui.js'
import {heights,displacement,gridPixel} from './visible.js'

const url='https://github.com/danielroy96/learjet-60/blob/main/docs/visible-clouds.md'
const heightLabel=v=>v?v/1000+' km':'Uncorrected'
const span=(f,u)=>clock(f.start,u,true).slice(0,-1)+'–'+clock(f.end,u,true).slice(0,-1)
const menuLabel=(f,u)=>clock(f.start,u).slice(0,5)+(f.start>END?' · After crash':' start')
const fmtPixel=n=>n.toFixed(2)
const label=(n,txt,id)=>`<option value="${n}" ${n===id?'selected':''}>${txt}</option>`
export function visibleControls(s,d){
 const m=d['visible-clouds']
 const pts=d.rows.filter(r=>r.t>=sectionStart).map(r=>{
  const {x,y}=gridPixel(m,r.lat,r.lon)
  return fmtPixel(x)+','+fmtPixel(y)
 }).join(' ')
 return `<div class="mosaic-controls sunlit-controls">
  <label>Scan · ${s.utc?'UTC':'EST'}<select id="sun-frame">${label(-1,'Follow clock',s.visibleFrame)}${m.frames.map((f,i)=>label(i,menuLabel(f,s.utc),s.visibleFrame)).join('')}</select></label>
  <label>Cloud height<select id="sun-height">${heights.map(h=>label(h,heightLabel(h),s.visibleHeight)).join('')}</select></label>
  </div>
  <label class="slider sun-slider">Map opacity<output id="sun-opacity-label">${s.visibleOpacity}%</output>
   <input type="range" id="sun-opacity" min="15" max="100" step="5" value="${s.visibleOpacity}">
  </label>
  <div class="sun-jumps">
   <button class="text-link" data-visible-time="63969">Ice and turbulence</button>
   <button class="text-link" data-visible-time="64094.95">High point</button>
   <button class="text-link" data-visible-time="64119">Overspeed</button>
  </div>
  <div id="sun-scan" class="fine" aria-live="polite"></div>
  <div id="sun-inset" hidden>
   <svg viewBox="0 0 240 152" role="img" aria-label="Uncorrected visible image. Amber marks the ground position on the flight track. Cyan marks the apparent position of a cloud above it.">
    <image id="sun-image" x="-0.5" y="-0.5" width="${m.width}" height="${m.height}"/>
    <polyline points="${pts}" fill="none" stroke="#0d1c2a" stroke-width="3.7" />
    <polyline points="${pts}" fill="none" stroke="#ffa532" stroke-width="1.65" />
    <g id="sun-shift">
     <line id="sun-connector" stroke="#172131" stroke-width="1.5" stroke-dasharray="4 2"/>
     <circle id="sun-cloud" fill="#56f6ff" stroke="#0a283c" stroke-width="2" r="4.2"/>
    </g>
    <circle id="sun-plane" stroke="#201c12" fill="#ffb34e" stroke-width="2" r="4.2"/>
   </svg>
   <div class="sun-labels"><span>Flight track</span><span>Apparent cloud</span></div>
   <p class="fine">This inset keeps the original image. Set a cloud height to see how far the viewing angle shifts its apparent position. The main map corrects for that height everywhere.</p>
  </div>`
}
const move=(dot,{x,y})=>{dot.setAttribute('cx',x);dot.setAttribute('cy',y)}
function scanMessage(s,f){
 const state=f.start>END?'After the accident':s.visibleFrame===-1?'Latest scan started':'Fixed scan'
 const t=s.t<f.start?fmt(f.start-s.t)+' s before scan':s.t>f.end?fmt(s.t-f.end)+' s after scan':'Flight time within scan interval'
 return `<b>${span(f,s.utc)} ${s.utc?'UTC':'EST'}</b><span>${state} · ${t}</span>`
}
export function showVisible(s,d,p,n){
 const m=d['visible-clouds'],a=d.sunlit
 const legend=$('#sun-stamp')
 const stamp=a?.key?(a.frame.start>END?'After crash':'GOES-19')+' · '+clock(a.frame.start,s.utc)+' '+(s.utc?'UTC':'EST')+' · '+heightLabel(s.visibleHeight):
  !a?'No visible scan yet':a.failed?'Visible scan unavailable':'Loading GOES-19…'
 if(legend&&legend.textContent!==stamp)legend.textContent=stamp
 if(s.page!=='weather')return
 const scan=$('#sun-scan'),inset=$('#sun-inset'),wx=$('#wxdata')
 if(!a?.key){
  delete scan.dataset.text;scan.textContent=stamp;inset.hidden=true;wx.innerHTML=''
  return
 }
 const current=scanMessage(s,a.frame)
 scan.classList.toggle('sun-later',a.frame.start>END)
 if(scan.dataset.text!==current){scan.innerHTML=current;scan.dataset.text=current}
 const observed=gridPixel(m,p.lat,p.lon)
 const ap=displacement(m,p.lat,p.lon,s.visibleHeight)
 const valid=observed.inside&&ap.inside&&a.buf[Math.round(observed.y)*m.width*4+Math.round(observed.x)*4+3]>0
 inset.hidden=!observed.inside
 if(observed.inside){
  const svg=inset.querySelector('svg'),img=$('#sun-image')
  if(img.getAttribute('href')!==a.frame.src)img.setAttribute('href',a.frame.src)
  const left=clamp(observed.x-120,0,m.width-240),top=clamp(observed.y-76,0,m.height-152)
  svg.setAttribute('viewBox',fmtPixel(left)+' '+fmtPixel(top)+' 240 152')
  move($('#sun-plane'),observed)
  const show=s.visibleHeight>0&&ap.inside
  $('#sun-shift').style.display=show?'':'none'
  $('.sun-labels span:last-child').hidden=!show
  if(show){
   move($('#sun-cloud'),ap)
   const c=$('#sun-connector')
   for(const [k,v] of Object.entries({x1:observed.x,y1:observed.y,x2:ap.x,y2:ap.y}))c.setAttribute(k,v)
  }
 }
 const shift=s.visibleHeight?kv('Apparent shift',fmt(ap.shiftM/1000,2)+' km')+kv('North / west',fmt(ap.north/1000,1)+' / '+fmt(-ap.east/1000,1)+' km'):''
 wx.innerHTML=`${valid?'':'<p>No usable pixel at this point.</p>'}${shift}
   ${kv('Flashes · 10 km / 60 s',s.t<63660?'Partial interval':n)}
   <p>Sunlight reflected in one band. Bright clouds can hide the ground. This image cannot measure a gust or show the cockpit view. Scan times cover the whole sector. The lower chart shows Miami radar.</p>
   <button class="text-link" data-study="visible">Compare four daylight images ↗</button>
   <p class="fine">${link(url,'Method and raw sources')} · ${link('./'+a.frame.src,'Image')} · ${link(a.frame.url,'NOAA file')}</p>`
}
