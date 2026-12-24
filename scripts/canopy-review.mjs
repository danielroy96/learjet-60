// Remove canopy clusters that stand on bare pale surfaces in the county photograph.
// Laser returns from rooftop equipment can pass the height test where the county has
// no building outline. A cluster goes only if the photograph shows almost no green
// around it on a bright grey surface, and that surface is either featureless or
// shared with featureless neighbours of similar height. Palms in car parks stay.
//   node scripts/canopy-review.mjs [--preview=FILE.json]
// Run after scripts/terrain_features.py. Repeating it changes nothing.
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'

// West, south, east and north limits of the photograph, in metres from the site.
const bounds=[-1200,-900,600,900]
const file='public/terrain/plants.bin',photo='public/terrain/local.webp'

// `green` is the share of green pixels, `spread` the standard deviation of the
// brightness, and the rest are mean 8-bit levels.
const bare=({green,red,g,blue})=>{
 const light=.3*red+.59*g+.11*blue
 return green<.06&&light>95&&Math.max(red,g,blue)-Math.min(red,g,blue)<.16*light
}
export function onRoof(clusters,seen){
 const flat=clusters.filter((c,i)=>bare(seen[i])&&seen[i].spread<18)
 return clusters.map((c,i)=>bare(seen[i])&&(seen[i].spread<18||flat.filter(f=>Math.hypot(f.x-c.x,f.y-c.y)<45&&Math.abs(f.height-c.height)<2.5).length>=2))
}

export async function measure(clusters){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const page=await browser.newPage(),url='data:image/webp;base64,'+readFileSync(photo).toString('base64')
  return await page.evaluate(async([url,clusters,[west,south,east,north]])=>{
   const image=new Image();image.src=url;await image.decode()
   const w=image.naturalWidth,h=image.naturalHeight,context=new OffscreenCanvas(w,h).getContext('2d')
   context.drawImage(image,0,0)
   const pixels=context.getImageData(0,0,w,h).data,k=w/(east-west)
   return clusters.map(({x,y,radius})=>{
    // Tall crowns lean outwards in the photograph, so look a little beyond them.
    const cx=(x-west)*k,cy=(north-y)*k,reach=(radius+2)*k
    let n=0,green=0,red=0,g=0,blue=0,sum=0,squares=0
    for(let j=Math.max(0,Math.ceil(cy-reach));j<=Math.min(h-1,cy+reach);j++)for(let i=Math.max(0,Math.ceil(cx-reach));i<=Math.min(w-1,cx+reach);i++){
     if((i-cx)**2+(j-cy)**2>reach*reach)continue
     const at=4*(j*w+i),[r,v,b]=[pixels[at],pixels[at+1],pixels[at+2]]
     const light=.3*r+.59*v+.11*b
     n++;red+=r;g+=v;blue+=b;sum+=light;squares+=light*light
     if(v>r+2&&v>b+4)green++
    }
    return {spread:Math.sqrt(Math.max(0,squares/n-(sum/n)**2)),green:green/n,red:red/n,g:g/n,blue:blue/n}
   })
  },[url,clusters,bounds])
 }finally{await browser.close()}
}

if(import.meta.url===pathToFileURL(process.argv[1]).href){
 const data=new Int16Array(new Uint8Array(readFileSync(file)).buffer),clusters=[]
 for(let i=0;i<data.length;i+=5)clusters.push({x:data[i]/10,y:-data[i+2]/10,height:data[i+3]/10,radius:data[i+4]/10,row:data.slice(i,i+5)})
 const roof=onRoof(clusters,await measure(clusters)),gone=clusters.filter((c,i)=>roof[i]),kept=clusters.filter((c,i)=>!roof[i])
 console.log(clusters.length,'clusters,',gone.length,'on bare surfaces,',kept.length,'kept')
 const preview=process.argv.find(a=>a.startsWith('--preview='))
 if(preview)writeFileSync(preview.slice(10),JSON.stringify(gone.map(({x,y,height,radius})=>[x,y,height,radius])))
 else writeFileSync(file,Buffer.from(Int16Array.from(kept.flatMap(c=>[...c.row])).buffer))
}
