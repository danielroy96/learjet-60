// Test only the local production build in a throwaway browser context.
import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=await preview({preview:{host:'127.0.0.1',port:4193}})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1440,height:900}})
let failures=[]
page.on('pageerror',err=>{if(!failures.length)console.log(err);failures.push(String(err))})
page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,300))})
const out=process.env.TMPDIR||'/tmp'
async function snap(name){
 await page.waitForTimeout(450)
 await page.screenshot({path:'/tmp/lj-'+name+'.png'})
 console.log(name,await page.locator('body').evaluate(el=>[el.scrollWidth,el.scrollHeight,document.querySelector('#loading')?.innerText]))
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
 assert.deepEqual(failures,[])
}finally{await browser.close();server.httpServer.close()}
