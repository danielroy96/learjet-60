import * as T from 'three'

// Aerial photographs run to 3300 pixels a side. An <img> is decoded on the main
// thread when the renderer first uploads it, which stalls playback as the
// aircraft reaches each new photograph. An ImageBitmap is decoded beforehand,
// off that thread, and already has the row order that WebGL expects.
const loader=new T.TextureLoader()
async function bitmap(url){
  const response=await fetch(url)
  if(!response.ok)throw Error(url+' returned '+response.status)
  const image=await createImageBitmap(await response.blob(),{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'})
  const texture=new T.Texture(image)
  texture.flipY=false
  texture.needsUpdate=true
  // Decoded pixels are held until the texture goes, so that they can be sent
  // again if the browser drops the graphics context.
  texture.addEventListener('dispose',()=>image.close())
  return texture
}
export function photoTexture(url){
  if(typeof createImageBitmap!=='function')return loader.loadAsync(url)
  return bitmap(url).catch(()=>loader.loadAsync(url))
}
