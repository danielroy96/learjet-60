// Local production build only. Axe runs in the test browser, never on the site.
// These checks supplement the keyboard, focus and scrubbing tests in visual.mjs.
import {preview} from 'vite'
import {chromium} from 'playwright-core'
import {fileURLToPath} from 'node:url'
import {studies} from '../src/questions.js'

const server=await preview({build:{outDir:process.argv.slice(2).find(a=>!a.startsWith('--'))||'dist'},preview:{host:'127.0.0.1',port:4247}})
const url=server.resolvedUrls.local[0]
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
let checked=0,failed=0
const routes=[
 'flight&partSpan=90&release=5','flight&cam=follow&t=64163','flight&partSpan=focus&release=5',
 'flight&compare=1&t=64128','flight&cam=cockpit&t=64164.75','fragments&release=5','fragments&release=1&cam=map&mapAll=1',
 'weather&layer=radar','weather&layer=mrms&cam=orbit&release=5&echo=30','weather&layer=visible',
 'flight&cam=follow&t=64173.11','flight&cam=follow&t=64173.11&contact=1','flight&cam=follow&t=64173.11&measureCrater=1','flight&cam=follow&t=64173.11&debrisView=1',
 'aircraft','aircraft&cut=5','site','site&cam=ground','site&cam=ground&levelRoad=1&t=64172.75',
 'analysis','analysis&section=report','analysis&section=weights&tipCap=100&tipFine=1',
 'analysis&section=silhouette','analysis&section=video','analysis&section=video&videoView=south&videoLevel=1','analysis&section=airport','analysis&section=energy','analysis&section=lift','analysis&section=pitch','analysis&section=easing','analysis&section=estimate','analysis&section=bank','analysis&section=split','fragments&piece=5&run=turnGlide&longFall=1&t=64210','analysis&section=turning','analysis&section=windfit'
]
try{
 // Pass --width=390 to check one width, so that the three can run side by side.
 const widths=process.argv.filter(a=>a.startsWith('--width=')).map(a=>Number(a.slice(8)))
 for(const width of widths.length?widths:[1440,390,320]){
  const page=await browser.newPage({viewport:{width,height:width===1440?900:844}})
  page.setDefaultTimeout(15000)
  page.on('pageerror',error=>{console.error(error);failed++})
  await page.goto(url,{waitUntil:'networkidle'})
  await page.addScriptTag({path:fileURLToPath(import.meta.resolve('axe-core/axe.min.js'))})

  async function scan(view){
   await page.waitForFunction(()=>document.querySelector('#loading')?.hidden)
   await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
   const violations=await page.evaluate(async()=>{
    const results=await axe.run(document,{
     runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},resultTypes:['violations']
    })
    return results.violations.map(({id,nodes})=>[id,nodes.map(n=>n.target.join(' ')),nodes[0].failureSummary])
   })
   checked++
   for(const [rule,targets,reason] of violations){
    failed++
    console.error(width,view,rule,targets,reason)
   }
  }
  async function dialog(button,selector,view){
   await page.click(button)
   await page.locator(selector).waitFor()
   // Let the modal reach its final opacity before measuring contrast.
   await page.locator(selector).evaluate(el=>Promise.all((el.closest('[role=dialog]')??el).getAnimations().map(a=>a.finished)))
   await scan(view)
   await page.keyboard.press('Escape')
   await page.locator(selector).waitFor({state:'hidden'})
  }
  await scan('flight')
  await page.click('[data-action=layers]')
  await page.locator('#layer-menu [role=switch]').first().waitFor()
  await scan('layers')
  await page.keyboard.press('Escape')
  await dialog('header .film-open','.evidence-dialog .film-player','film')
  await dialog('header .sources','.evidence-dialog','sources')
  await dialog('#clock','.evidence-dialog #snap','archive')
  await dialog('#play','.radio-prompt[role=dialog]','First-play warning')
  await dialog('#atc-open','.radio-notes[role=dialog]','ATC')
  for(const route of routes){
   await page.goto(url+'#view='+route,{waitUntil:'networkidle'})
   if(route.startsWith('analysis'))await page.locator('.guide-questions').waitFor()
   if(route.includes('layer=radar'))await page.locator('#wxdata[data-ready="1"]').waitFor()
   if(route.includes('layer=mrms'))await page.locator('button[data-echo-release]').first().waitFor()
   await scan(route)
   if(route==='analysis&section=video'){
    await page.click('#video-test .disclosure button')
    await page.locator('#video-test table').last().scrollIntoViewIfNeeded()
    await scan('video measurements')
   }
   if(route==='flight&cam=follow&t=64173.11')await dialog('#impact-stage [data-action=groundCompare]','.impact-calc','impact evidence')
   if(route.endsWith('debrisView=1'))await dialog('#impact-stage [data-action=groundCompare]','.debris-plan','debris evidence')
   if(route==='flight&cam=follow&t=64173.11&contact=1'){
    await page.click('#impact-stage [data-action=groundCompare]')
    await page.click('[data-site-review=angles]')
    await page.locator('[data-contact-roll]').waitFor()
    // The new tab fades in. Measure contrast once its colours have settled.
    await page.evaluate(()=>Promise.all(document.getAnimations()
     .filter(a=>Number.isFinite(a.effect?.getComputedTiming().endTime)).map(a=>a.finished.catch(()=>{}))))
    await scan('projected wing span')
    await page.keyboard.press('Escape')
    await page.locator('.site-bearings').waitFor({state:'hidden'})
   }
   if(route==='site&cam=ground&levelRoad=1&t=64172.75')await dialog('aside [data-action=videoEvidence]','.evidence-dialog .video-motion','video evidence')
  }
  // Expose the native disclosures in every study, including controls below the fold.
  for(const key of studies.keys()){
   await page.evaluate(k=>{location.hash='#view=analysis&section='+k},key)
   await page.locator('[data-analysis-study="'+key+'"] h1').waitFor()
   await page.locator('#analysis details').evaluateAll(items=>{for(const item of items)item.open=true})
   await scan('expanded '+key)
  }
  await dialog('.guide-questions','#question-query','questions')
  console.log(width+' px checked')
  await page.close()
 }
 console.log(checked+' views checked, '+failed+' failures')
 if(failed)process.exitCode=1
}finally{await browser.close();server.httpServer.close()}
