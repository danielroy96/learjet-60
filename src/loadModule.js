// Code for the 3D view, the map and most panels loads when it is first needed.
// A new release can take a few seconds to reach every Cloudflare location, so
// a file that is missing now is often there a moment later.
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
export async function load(get,wait=sleep){
 for(const delay of [300,1000,2500,0]){
  try{return await get()}
  catch(error){
   if(!delay)throw error
   await wait(delay)
  }
 }
}

// Safari remembers a failed module until the page reloads, and a page from an
// earlier release asks for files that are gone. Reload once with the same view.
// The page in index.html shares this time, so that the two never take turns.
export const reloadKey='n722bd.reload',reloadGap=120000
export async function restart(hash,page=window,request=fetch){
 try{
  const store=page.sessionStorage
  if(Date.now()-Number(store.getItem(reloadKey))<reloadGap)return false
  const url=new URL(page.location.href)
  url.searchParams.set('retry-build',String(Date.now()))
  url.hash=hash
  // Without a connection, the map is better than the browser's error page.
  if(!(await request(url.href,{cache:'no-store'})).ok)return false
  store.setItem(reloadKey,String(Date.now()))
  page.location.replace(url.href)
  return true
 }catch{
  // Without storage, there is no way to be sure that it reloads only once.
  return false
 }
}
