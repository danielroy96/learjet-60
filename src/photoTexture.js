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

// Sending a whole photograph takes up to 80 ms on a laptop. Send it in strips,
// with time for a frame after each one.
const strip=1.1e6
export async function sendPhoto(renderer,texture,rest){
  const {image,source}=texture
  if(typeof ImageBitmap!=='function'||!(image instanceof ImageBitmap)||image.width*image.height<strip)return renderer.initTexture(texture)
  const {width,height}=image,rows=Math.ceil(strip/width),gl=renderer.getContext(),{state}=renderer
  // Reserve the memory first, without the pixels.
  source.dataReady=false
  try{
    renderer.initTexture(texture)
    const target=renderer.properties.get(texture).__webglTexture
    if(!target)return
    for(let y=0;y<height;y+=rows){
      const high=Math.min(rows,height-y)
      // A browser reads all of an image to send a part of it, so cut the part out.
      const part=await createImageBitmap(image,0,y,width,high,{premultiplyAlpha:'none',colorSpaceConversion:'none'})
      await rest()
      // The renderer has a function for this, but it waits for the graphics
      // process each time to read back its settings.
      state.bindTexture(gl.TEXTURE_2D,target)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
      gl.pixelStorei(gl.UNPACK_ALIGNMENT,4)
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,y,texture.format===T.RedFormat?gl.RED:gl.RGBA,gl.UNSIGNED_BYTE,part)
      if(y+high===height&&texture.generateMipmaps)gl.generateMipmap(gl.TEXTURE_2D)
      state.unbindTexture()
      part.close()
    }
  }finally{source.dataReady=true}
}
