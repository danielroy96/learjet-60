// Use --film to test the error path without accessing R2. --film-stream
// requests only the ranges needed for muted playback and seeking.
import assert from 'node:assert/strict'
import {chapters,film,lastFixCue,radioAt,resumeAt,warningAt} from '../src/film.js'

export async function inspectFilm(page,root,stream,snap=async()=>{}){
 const original=page.viewportSize(),video=page.locator('.film-player')
 const open=page.locator('header .film-open'),omit=page.locator('#film-omit')
 const requests=[],watch=r=>{if(r.url()===film.src)requests.push(r)}
 const offline=route=>route.abort()
 page.on('request',watch)
 if(!stream)await page.route(film.src,offline)
 try{
  await page.goto(root+'?film#view=flight&t=64035',{waitUntil:'networkidle'})
  const audio=await page.evaluate(()=>{
   localStorage.removeItem('n722bd.film.skipAtc')
   const old=localStorage.getItem('n722bd.atc.volume')
   localStorage.setItem('n722bd.atc.volume','0')
   return old
  })
  await page.reload({waitUntil:'networkidle'})
  await page.click('#play')
  await page.waitForSelector('#play[aria-label=Pause]')
  for(const width of [1371,1191,1051,931,621,446,390,381,366,320]){
   await page.setViewportSize({width,height:850})
   // The timeline and canvas update on the next animation frames.
   await page.waitForFunction(()=>document.documentElement.scrollWidth<=innerWidth,null,{timeout:2500})
   const gap=await page.evaluate(()=>{
    const box=s=>document.querySelector(s).getBoundingClientRect()
    return [innerWidth-box('.utilities').right,box('.utilities').left-box('.brand>div').right,innerWidth-document.documentElement.scrollWidth]
   })
   assert.ok(gap[0]>=8&&gap[1]>=5&&gap[2]>=0,width+' px header spacing '+gap)
  }
  await page.setViewportSize(original)
  await open.click()
  await video.waitFor()
  assert.equal(await page.getAttribute('#play','aria-label'),'Play')
  assert.equal(await video.getAttribute('preload'),'none')
  assert.equal(await page.locator('[data-chapter]').count(),chapters.length)
  assert.match(await page.innerText('#film-boundary'),/09:53.*0\.36 s/)
  assert.equal(await omit.getAttribute('aria-checked'),'false')
  await snap('film')
  for(const [width,height] of [[900,640],[390,844],[320,640]]){
   await page.setViewportSize({width,height})
   assert.ok(await video.evaluate(v=>{
    const m=v.closest('.dialog-inner')
    return m.scrollWidth<=m.clientWidth+1&&v.clientWidth>200
   }))
  }
  await snap('film-phone')
  assert.equal(requests.length,0)
  await video.evaluate(v=>{v.muted=true;v.textTracks[0].mode='showing'})
  await page.click('.film-skip')
  if(stream){
   const playingAt=async t=>page.waitForFunction(t=>{
    const v=document.querySelector('.film-player')
    return v.readyState>=2&&!v.paused&&!v.seeking&&v.currentTime>=t&&v.currentTime<t+7
   },t,{timeout:25000})
   // Reaching a time is not enough. A player that keeps seeking to its own
   // position also gets there, then barely moves.
   const sustained=async()=>{
    const [moved,seeks]=await video.evaluate(async v=>{
     let seeks=0;const count=()=>seeks++,from=v.currentTime
     v.addEventListener('seeking',count)
     await new Promise(done=>setTimeout(done,5000))
     v.removeEventListener('seeking',count)
     return [v.currentTime-from,seeks]
    })
    assert.equal(seeks,0,'playback seeks itself')
    assert.ok(moved>3.5,'only '+moved.toFixed(1)+' s played in 5 s')
   }
   await playingAt(resumeAt)
   await page.waitForFunction(()=>document.querySelector('.film-player').textTracks[0]?.cues?.length===300)
   await sustained()
   await omit.press('Space')
   await sustained()
   assert.ok(await page.isDisabled('[data-chapter="3"]'))
   await video.evaluate((v,t)=>{v.currentTime=t-.75},warningAt)
   await page.waitForFunction(()=>document.querySelector('.film-player').currentTime<210)
   await playingAt(resumeAt)
   await video.evaluate((v,t)=>{v.currentTime=t+7},radioAt)
   await playingAt(resumeAt)
   await page.getByRole('button',{name:'Film at 09:53'}).click()
   await playingAt(lastFixCue)
   await page.locator('.film-boundary.relevant').waitFor()
   await page.waitForFunction(()=>Array.from(document.querySelector('.film-player').textTracks[0].activeCues||[]).some(c=>c.id==='154'||c.id==='155'))
   await page.click('[data-chapter="11"]')
   await playingAt(chapters[11][0])
   const box=await video.boundingBox()
   assert.ok(box.y>=0&&box.y+box.height<=page.viewportSize().height)
  }else{
   const retry=page.locator('.film-retry')
   await retry.waitFor()
   assert.equal(await retry.innerText(),'Retry at 05:48')
   assert.equal(await page.getAttribute('.film-error a','href'),film.src)
   const count=requests.length
   await retry.click()
   await retry.waitFor()
   assert.ok(requests.length>count)
   await omit.press('Space')
   await page.click('[data-chapter="11"]')
   await retry.waitFor()
   assert.equal(await retry.innerText(),'Retry at 18:01')
  }
  assert.equal(await page.getAttribute('[data-chapter="11"]','aria-current'),'true')
  await page.click('.film-context [data-study=report]')
  await page.locator('#independent-report[open]').waitFor()
  await video.waitFor({state:'detached'})
  await open.click()
  await video.waitFor()
  assert.equal(await omit.getAttribute('aria-checked'),'true')
  assert.ok(await page.isDisabled('[data-chapter="3"]'))
  await omit.press('Space')
  assert.ok(await page.isEnabled('[data-chapter="3"]'))
  for(const [point,t,status] of [['fix','64172.75','ADS-B fix'],['contact','64173.11','Modelled']]){
   if(point==='contact')await open.click()
   await page.click('[data-inspect-end='+point+']')
   await video.waitFor({state:'detached'})
   await page.locator('#impact-time').waitFor()
   assert.equal(await page.locator('#quality').textContent(),status)
   const view=new URLSearchParams(new URL(page.url()).hash.slice(1))
   assert.equal(view.get('t'),t)
   assert.equal(view.get('contact'),'1')
  }
  assert.equal(await page.evaluate(()=>localStorage.getItem('n722bd.atc.volume')),'0')
  await page.evaluate(old=>{
   if(old===null)localStorage.removeItem('n722bd.atc.volume')
   else localStorage.setItem('n722bd.atc.volume',old)
  },audio)
  console.log('Film check passed',stream?'R2 playback':'offline and retry')
 }finally{
  page.off('request',watch)
  if(!stream)await page.unroute(film.src,offline)
  await page.setViewportSize(original)
 }
}
