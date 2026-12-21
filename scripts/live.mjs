// Read-only smoke check of the two deployed aliases from a fresh browser context.
// Call explicitly after Pages has promoted a release.
import {chromium,webkit} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=process.argv.includes('--webkit')?await webkit.launch():await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const urls=['https://learjet60.danroy.uk/','https://n722bd.danroy.uk/']
 const builds=[]
 for(const url of urls){
  const page=await browser.newPage({viewport:{width:1370,height:900}})
  const errors=[]
  page.on('pageerror',error=>errors.push(String(error)))
  page.on('response',r=>{if(!r.ok()&&r.status()!==304)errors.push(r.status()+' '+r.url())})
  const home=await page.goto(url+'#view=flight&release=5',{waitUntil:'networkidle'})
  assert.equal(home.status(),200)
  assert.equal(new URL(page.url()).origin,new URL(url).origin)
  builds.push(await page.locator('script[type=module]').first().getAttribute('src'))
  const watch=page.locator('[data-watch="5"]')
  await watch.waitFor()
  assert.equal(await page.locator('[data-release]').count(),8)
  assert.equal(await page.locator('#loading').isVisible(),false)
  await watch.click()
  await page.locator('[aria-label=Pause]').first().click()
  assert.equal(await page.locator('.view .active').getAttribute('data-cam'),'follow')
  await page.locator('[data-release="1"]').click()
  await page.locator('[data-watch="1"]').waitFor()
  assert.equal(await page.locator('#clock').textContent(),'12:49:08.50')
  await page.locator('nav [data-page="analysis"]').click()
  await page.locator('#elevator-study').waitFor()
  const open=hash=>page.goto(url+'#'+hash,{waitUntil:'networkidle'})
  await open('view=analysis&section=glide')
  await page.locator('#glide-test[open]').waitFor()
  await page.click('[data-glide="15"]')
  assert.match(await page.innerText('#glide-errors'),/139 m/)
  await open('view=analysis&section=weights')
  await page.locator('details.limits-check[open]:not(#glide-test)').waitFor()
  await open('view=analysis&section=sweeps&sweep=5&product=v&utc=1')
  await page.waitForFunction(()=>document.querySelector('#sweep-load')?.hidden)
  assert.match(await page.innerText('#sweep-sample'),/17:48:57/)
  await open('view=fragments&run=latePair&release=5')
  await page.waitForFunction(()=>document.querySelector('#clock')?.textContent==='12:49:09.50')
  assert.equal(await page.locator('.release-point.active').count(),2)
  await open('view=flight&cam=follow&roll=1&clouds=1&shedding=1&release=5')
  await page.waitForFunction(()=>document.querySelector('#release-count')?.textContent==='Simulation · 2 of 8 released')
  await page.locator('[data-watch-jet="5"]').click()
  await page.locator('#play[aria-label="Pause"]').click()
  assert.equal(await page.locator('nav .active').getAttribute('data-page'),'flight')
  await open('view=flight&cam=follow&clouds=1&t=64094.95')
  await page.locator('#cloud-state[data-status="visible"]').waitFor()
  await page.locator('.cloud-control [data-study="clouds"]').click()
  assert.match(await page.innerText('#cloud-satellite'),/147 of 147/)
  console.log(url,home.status(),builds.at(-1),'8 releases · follow · timing · glide · mass limits · airport radar · simultaneous release · clouds',errors)
  assert.deepEqual(errors,[])
  await page.close()
 }
 assert.equal(builds[0],builds[1])
}finally{await browser.close()}
