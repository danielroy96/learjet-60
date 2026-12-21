// Rendering test in a standalone development page. Uses only local data.
import {chromium,webkit} from 'playwright-core'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const webkitMode=process.argv.includes('--webkit')
const output=join(tmpdir(),'ljterrain')
mkdirSync(output,{recursive:true})
const vite=await createServer({server:{host:'127.0.0.1',port:4217,hmr:false},logLevel:'error'})
await vite.listen()
const browser=webkitMode?await webkit.launch():await chromium.launch({headless:true,channel:'chrome',args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1340,height:850}})
const errors=[]
page.on('pageerror',err=>{console.error(err);errors.push(err)})
page.on('console',msg=>{if(['error','warning'].includes(msg.type()))console.log(msg.type(),msg.text().slice(0,1100));if(msg.type()==='error')errors.push(msg.text())})
const markup=(await vite.transformIndexHtml('/terrain-test.html',`
<body style="margin:0;background:#112333"><script type="module">
import * as T from 'three'
import {createTerrain} from '/src/terrain.js'
import {siteModel} from '/src/site.js'
const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
document.body.appendChild(renderer.domElement)
renderer.setSize(innerWidth,innerHeight)
const camera=new T.PerspectiveCamera(36,innerWidth/innerHeight,.00005,150)
const scene=new T.Scene(),ground=new T.Group(),site=siteModel(),maps={}
scene.add(ground,site,new T.HemisphereLight(0xffffff,0x889999,2.4))
site.visible=false
const state={page:'site',daylight:true,buildings:true}
let groundSpan=.58
const render=()=>{
  terrain.update({camera,state,groundSpan})
  renderer.render(scene,camera)
  window.readyCount=ground.children[0].children.length+ground.children.length
}
const terrain=createTerrain({ground,maps,site,request:render})
window.capture=({eye,aim,span,field,structures,natural})=>{
  camera.position.fromArray(eye)
  camera.lookAt(...aim)
  camera.near=Math.max(.000002,span*.002)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  groundSpan=span
  site.visible=!!field
  state.buildings=structures!==false
  state.daylight=natural!==false
  render()
  return renderer.info.render
}
window.capture({eye:[-.40,.685,.56],aim:[-.216,0,-.027],span:.58})
</script>`)).replace(/<script[^>]*src="\/@vite\/client"[^>]*><\/script>/g,'')
try{
  await page.route('**/terrain-test.html',route=>route.fulfill({status:200,contentType:'text/html',body:markup}))
  await page.goto(vite.resolvedUrls.local[0]+'terrain-test.html',{waitUntil:'networkidle'})
  await page.waitForFunction(()=>window.readyCount>=9,null,{timeout:18000})
  for(const [name,args] of Object.entries({
    survey:{eye:[-.40,.685,.56],aim:[-.216,0,-.027],span:.58},
    road:{eye:[.03,.053,.059],aim:[-.025,.002,-.023],span:.064},
    mobileHomes:{eye:[-.121,.026,.12],aim:[-.163,.002,.045],span:.047},
    field:{eye:[-.32,.135,.36],aim:[-.18,0,-.036],span:.286,field:true},
    flat:{eye:[-.40,.685,.56],aim:[-.216,0,-.027],span:.58,structures:false},
    dark:{eye:[-.40,.685,.56],aim:[-.216,0,-.027],span:.58,natural:false},
  })){
    console.log(name,await page.evaluate(args=>window.capture(args),args))
    await page.screenshot({path:join(output,'test-'+name+'.jpg'),quality:92,timeout:30000})
  }
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  await vite.close()
}
