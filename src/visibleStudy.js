import {$,$$,link,group,icon} from './ui.js'
import {END,fmt,clock,rad} from './data.js'
import {heights,gridPixel} from './visible.js'

export function visibleStudy(s){
 return `<details id="sun-study">
 <summary>What did the storm look like in daylight?</summary>
 <p>Four GOES-19 images show reflected sunlight around the highest GNSS position of the Florida climb. Each uses the same contrast. The orange point stays at the aircraft’s ground position there. The cyan circle marks where a cloud directly above it would appear from the satellite.</p>
 <div class="sun-filters"><label>Assumed cloud height
  <select id="sun-altitude">${heights.map(z=>`<option value="${z}" ${s.cloudHeight===z?'selected':''}>${z?z/1000+' km':'Uncorrected'}</option>`).join('')}</select></label>
  <div>Sample radius${group([5,10,15].map(k=>[k,k+' km']),'sun-radius',s.cloudRadius)}</div>
 </div>
 <div id="sun-cards"></div>
 <div class="sun-key"><span>Middle 80% of reflectance values · axis 0.4–1.0</span><span>Median</span></div>
 <p id="sun-findings"></p>
 <p class="fine">The numbers are reflectance factors from the original measurements. The bars share a scale. Brighter pixels reflect more red light. Texture can vary with cloud shape, illumination and shadows. The changing brightness in this fixed area cannot diagnose turbulence or establish that a gust reached the jet.</p>
 <p class="fine">Each time span covers a full US scan. The third contains the high point. The fourth began after the accident. Select any image to see it over the track. The height setting shifts the sample area and assumes a single height throughout the scene.</p>
 <p class="fine">${link('https://github.com/danielroy96/learjet-60/blob/main/docs/visible-clouds.md','Projection and sampling')} ·
 ${link('./data/visible-clouds.json','Data and sources')}</p>
 </details>`
}

export function cloudRegion(m,h,radius){
 const {lat,lon}=m.crest
 const ground=gridPixel(m,lat,lon)
 const top=m.crest.positions.find(p=>p.assumedM===h)
 const [w,s,e,n]=m.bbox
 const rx=radius*(m.width-1)/((e-w)*111.32*Math.cos(top.lat*rad))
 const ry=radius*(m.height-1)/((n-s)*110.8)
 const observations=m.frames.map(f=>f.areas.find(a=>a.assumedM===h&&a.radiusKm===radius))
 return {ground,top,rx,ry,observations}
}
export function bindVisibleStudy(s,d){
 const m=d['visible-clouds'],el=$('#sun-study')
 const buttons=$$('[data-sun-radius]')
 function render(){
  if(!el.open)return
  const {ground,top,rx,ry,observations}=cloudRegion(m,s.cloudHeight,s.cloudRadius)
  const ux=ground.x-104,uy=ground.y-108
  const number=x=>fmt(x,3)
  const scale=x=>100*(x-.4)/.6
  for(const b of buttons){
   const active=+b.dataset.sunRadius===s.cloudRadius
   b.classList.toggle('active',active)
   b.setAttribute('aria-pressed',active)
  }
  $('#sun-cards').innerHTML=m.frames.map(({start,end,src},i)=>{
   const a=observations[i]
   const when=start>END?'After accident':end<m.crest.t?'Before high point':'Includes high point'
   return `<button class="sun-card" data-visible-time="${m.crest.t}" data-visible-height="${s.cloudHeight}" data-pin-frame="${i}">
    <span>${when}${icon('ArrowUpRight',13)}</span>
    <time>${clock(start,s.utc)}–${clock(end,s.utc)} ${s.utc?'UTC':'EST'}</time>
    <svg role="img" aria-label="Fixed ground point and the apparent cloud sample, scan ${i+1}" viewBox="${ux} ${uy} 208 178">
     <image x="-.5" y="-.5" width="${m.width}" height="${m.height}" href="./${src}"/>
     <ellipse cx="${top.x}" cy="${top.y}" rx="${rx}" ry="${ry}" stroke="#10334e" stroke-width="3" fill="none"/>
     <ellipse cx="${top.x}" cy="${top.y}" rx="${rx}" ry="${ry}" stroke="#72f7ff" stroke-width="1.65" fill="none"/>
     <circle cx="${ground.x}" cy="${ground.y}" r="3.6" fill="#ffba5b" stroke="#182234" stroke-width="1.6"/>
    </svg>
    <span class="sun-distribution"><i style="left:${scale(a.p10)}%;width:${scale(a.p90)-scale(a.p10)}%"></i><b style="left:${scale(a.median)}%"></b></span>
    <span class="sun-stat">${number(a.p10)} <strong>${number(a.median)}</strong> ${number(a.p90)}</span>
    <small>${a.good} of ${a.count} pixels usable</small></button>`
  }).join('')
  $('#sun-findings').innerHTML=`The assumed height moves the centre <b>${fmt(top.shiftM/1000,2)} km</b> from the ground position. Within ${s.cloudRadius} km of that centre, the middle 80% spanned <b>${number(observations[2].spread)}</b> during the third scan and <b>${number(observations[3].spread)}</b> after the accident. Each image samples the same area, even as clouds move through it.`
 }
 el.ontoggle=render
 $('#sun-altitude').onchange=e=>{s.cloudHeight=+e.target.value;render()}
 for(const b of buttons)b.onclick=()=>{s.cloudRadius=+b.dataset.sunRadius;render()}
 render()
}
