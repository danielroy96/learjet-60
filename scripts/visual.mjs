// Test only the local production build in a throwaway browser context.
import {chromium,webkit} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=await preview({preview:{host:'127.0.0.1',port:4193}})
const isWebkit=process.argv.includes('--webkit')
const browser=isWebkit?await webkit.launch({headless:true}):await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1440,height:900}})
let failures=[]
page.on('pageerror',err=>{if(!failures.length)console.log(err);failures.push(String(err))})
page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,300))})
page.setDefaultTimeout(15000)
const prefix=isWebkit?'wk-':''
async function snap(name){
 await page.waitForTimeout(450)
 await page.screenshot({timeout:30000,path:'/tmp/lj-'+prefix+name+'.png'})
 console.log(name,await page.locator('body').evaluate(el=>[el.scrollWidth,el.scrollHeight,document.querySelector('#loading')?.hidden]))
}
try{
 await page.goto(server.resolvedUrls.local[0],{waitUntil:'networkidle'})
 await snap('desktop')
 assert.equal(await page.locator('#loading').isVisible(),false)
 if(process.argv.includes('--all')){
 for(let name of ['weather','site','aircraft','analysis','flight']){
  await page.click('nav [data-page="'+name+'"]')
  await snap(name)
  if(name==='site'){await page.click('.view [data-close="true"]');await snap('local')}
 }
 await page.setViewportSize({width:1280,height:720});await snap('small')
 await page.setViewportSize({width:390,height:844});await snap('mobile')
 }
 if(process.argv.includes('--flow')){
  const click=selector=>page.locator(selector).first().click()
  const action=name=>click('[data-action="'+name+'"]')
  await page.setViewportSize({width:1360,height:820})
  await click('#clock')
  await page.fill('#go-time','12:49:32.30')
  await snap('records')
  await click('[data-mode="ground"]')
  await snap('taxi')
  await click('[data-mode="replay"]')
  await page.fill('#go-time','12:49:32.29')
  await click('#snap')
  await click('#jump button')
  await page.waitForFunction(()=>document.querySelector('#geo').textContent==='900')
  await click('#clock')
  await click('#snap')
  await page.fill('#go-time','124846.43')
  await click('#jump button')
  await click('[data-range="0"]')
  await snap('full')
  await click('[data-range="1"]');await snap('fl')
  await click('[data-range="2"]');await snap('five')
  await click('[data-range="3"]')
  await click('[data-cam="follow"]');await snap('follow')
  await click('[data-cam="orbit"]')
  const chart=await page.locator('#chart').boundingBox()
  await page.mouse.move(chart.x+chart.width/3,chart.y+20)
  await page.mouse.down();await page.mouse.move(chart.x+chart.width-1,chart.y+30,{steps:5});await page.mouse.up()
  await page.locator('#geo').getByText('325',{exact:true}).waitFor()
  await snap('end')
  await action('back')
  await page.waitForFunction(()=>document.querySelector('#geo').textContent==='900')
  await action('next');await action('sample');await snap('sample')
  await click('dialog [data-source="track"]')
  await page.fill('.source-summary input','GNSS')
  await snap('sources');await action('dismiss')
  await click('button[data-action="utc"]')
  await page.waitForFunction(()=>document.querySelector('#clock').textContent.startsWith('17:49:32'))
  await action('play')
  await page.waitForFunction(()=>document.querySelector('#clock').textContent.startsWith('17:48'))
  await action('play')
  await action('layers')
  await click('[data-check="points"]')
  await click('[data-check="debris"]')
  await click('[data-layer="radar"]')
  await snap('layers')
  await action('layers')
  await click('nav [data-page="weather"]')
  await click('aside [data-layer="infrared"]')
  await snap('infrared')
  await click('nav [data-page="site"]')
  await click('.view [data-close="false"]')
  await click('aside [data-part="5"]')
  await click('aside [data-component="elevator"]');await snap('highlight')
  await click('nav [data-page="analysis"]')
  await click('[data-series="rate"]')
  await snap('rate')
  await click('#calc [data-seek]')
  await page.waitForFunction(()=>document.querySelector('#geo').textContent==='5,073')
  for(let width of [320,390,768,820,960,1024,1280,1600]){
   await page.setViewportSize({width,height:820})
   for(let name of ['flight','weather','site','aircraft','analysis']){
    await click('nav [data-page="'+name+'"]')
    const overflow=await page.evaluate(()=>[...document.querySelectorAll('body,header,main,#timeline,.chart-head,.transport,.panel-link,aside,.scroll-pad,.report')].filter(o=>o.clientWidth&&o.scrollWidth>o.clientWidth+2).map(o=>[o.className||o.tagName,o.scrollWidth-o.clientWidth]))
    if(overflow.length)console.log('Overflow',width,name,overflow)
    if(width===390)await snap('m-'+name)
   }
  }
 }
 assert.deepEqual(failures,[])
}finally{await browser.close();server.httpServer.close()}
