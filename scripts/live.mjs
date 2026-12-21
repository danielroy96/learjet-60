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
  const home=await page.goto(url+'#view=flight&t=64150&piece=5',{waitUntil:'networkidle'})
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
  assert.equal(await page.locator('#clock').textContent(),'12:49:08.00')
  await page.locator('nav [data-page="analysis"]').click()
  await page.locator('#elevator-study').waitFor()
  console.log(url,home.status(),builds.at(-1),'8 releases · follow · 12:49:08.00 · analysis',errors)
  assert.deepEqual(errors,[])
  await page.close()
 }
 assert.equal(builds[0],builds[1])
}finally{await browser.close()}
