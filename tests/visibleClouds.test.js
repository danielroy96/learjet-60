import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {createHash} from 'node:crypto'

const read = name => JSON.parse(readFileSync('public/data/'+name+'.json'))
const {width,height,bbox,projection,native,frames,display,crest,qualityFlags} = read('visible-clouds')

// Read the delivered grey and alpha samples, independent of Pillow and a browser.
function decode(src) {
 const png = readFileSync('public/'+src)
 assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
 assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[width,height])
 assert.deepEqual([...png.subarray(24,29)],[8,4,0,0,0])
 const chunks = []
 for (let i=8; i<png.length;) {
  const n = png.readUInt32BE(i)
  if (png.toString('ascii',i+4,i+8)==='IDAT') chunks.push(png.subarray(i+8,i+8+n))
  i += n+12
 }
 const raw = inflateSync(Buffer.concat(chunks))
 const stride = 2*width
 assert.equal(raw.length,height*(stride+1))
 const pixels = Buffer.alloc(height*stride)
 for (let y=0; y<height; y++) {
  const row = y*(stride+1)
  const filter = raw[row]
  assert.ok(filter<=4)
  for (let x=0; x<stride; x++) {
   const i = y*stride+x
   const a = x>=2 ? pixels[i-2] : 0
   const b = y ? pixels[i-stride] : 0
   const c = x>=2 && y ? pixels[i-stride-2] : 0
   const pa = Math.abs(b-c), pb = Math.abs(a-c), pc = Math.abs(a+b-2*c)
   const paeth = pa<=pb && pa<=pc ? a : pb<=pc ? b : c
   const predictor = [0,a,b,(a+b)>>1,paeth][filter]
   pixels[i] = raw[row+1+x]+predictor
  }
 }
 return pixels
}

function gray(reflectance) {
 const {reflectance:xs,gray:ys} = display
 const i = xs.findIndex(v => v>=reflectance)
 const fraction = (reflectance-xs[i-1])/(xs[i]-xs[i-1])
 return Math.round(ys[i-1]+fraction*(ys[i]-ys[i-1]))
}

// Compute fixed-grid columns and rows directly from Earth-centred coordinates.
function abi(lon,lat,z=0) {
 const {a,b,h,lon0} = projection
 const phi = lat*Math.PI/180, lambda = (lon-lon0)*Math.PI/180
 const q = (b/a)**2
 const n = a/Math.sqrt(1-(1-q)*Math.sin(phi)**2)
 const r = (n+z)*Math.cos(phi)
 const dx = h+a-r*Math.cos(lambda), dy = r*Math.sin(lambda), dz = (q*n+z)*Math.sin(phi)
 const alpha = Math.asin(dy/Math.hypot(dx,dy,dz)), beta = Math.atan2(dz,dx)
 return [Math.round((alpha-native.x0)/native.dx),Math.round((beta-native.y0)/native.dy)]
}

test('four daytime red-band scans include the two GOES cloud study intervals', () => {
 assert.deepEqual(frames.map(f => f.start),[63377.6,63677.6,63977.6,64277.6])
 assert.deepEqual(frames.map(f => f.end),[63534.9,63834.9,64134.9,64435])
 for (const frame of frames) {
  const stamp = value => new Date(value*1000).toISOString().slice(11,21).replace(/[:.]/g,'')
  const name = 'OR_ABI-L2-CMIPC-M6C02_G19_s2026305'+stamp(frame.start)+
   '_e2026305'+stamp(frame.end)+'_c2026305'+stamp(frame.created)+'.nc'
  assert.equal(frame.url,'https://noaa-goes19.s3.amazonaws.com/ABI-L2-CMIPC/2026/305/17/'+name)
  assert.equal(frame.src,'visible/'+stamp(frame.start).slice(0,4)+'.png')
  assert.match(frame.sha256,/^[a-f0-9]{64}$/)
  assert.ok(frame.start < frame.end && frame.end < frame.created)
 }
 assert.deepEqual(frames.slice(1,3).map(f => [f.start,f.end]),
                  read('cloud').satellite.map(s => [s.start,s.end]))
 const peak = read('a9ab17').trace.find(r => r[0] === crest.t)
 assert.deepEqual(peak.slice(1,3),[crest.lat,crest.lon])
 assert.ok(frames[2].start < crest.t && crest.t < frames[2].end)
})

test('original ABI cells and display cells preserve quality flags, alpha and contrast', () => {
 assert.deepEqual([width,height,native.width,native.height],[640,512,10000,6000])
 assert.equal(qualityFlags[0],'good_pixel_qf')
 assert.equal(qualityFlags[2],'out_of_range_pixel_qf')
 const map = new Uint32Array(width*height)
 const [w,s,e,n] = bbox
 for (let j=0; j<height; j++) for (let i=0; i<width; i++) {
  const [x,y] = abi(w+i*(e-w)/(width-1),n-j*(n-s)/(height-1))
  map[j*width+i] = native.width*y+x
 }
 assert.equal(new Set(map).size,60712)
 assert.equal(native.count,60712)
 for (const [frame,f] of frames.entries()) {
  const pixels = decode(f.src)
  assert.equal(createHash('sha256').update(pixels).digest('hex'),f.pixelSha256)
  const cells = new Map()
  let hidden = 0
  for (let i=0; i<map.length; i++) {
   const value = pixels[2*i]*256+pixels[2*i+1]
   const id = map[i]
   if (cells.has(id)) assert.equal(value,cells.get(id))
   cells.set(id,value)
   if (value===0) hidden++
   else assert.equal(value%256,255)
  }
  const missing = [...cells.values()].filter(x => !x).length
  assert.deepEqual(f.nativeFlags,[native.count-missing,0,missing,0,0])
  assert.equal(f.goodNative,native.count-missing)
  assert.equal(f.maskedPixels,hidden)
  assert.equal(hidden,[12,12,10,39][frame])
  for (const [i,p] of crest.positions.entries()) {
   assert.deepEqual(abi(crest.lon,crest.lat,p.assumedM),[p.nativeCol,p.nativeRow])
   const raw = cells.get(p.nativeRow*native.width+p.nativeCol)
   assert.equal(raw,gray(f.crestReflectance[i])*256+255)
   const j = Math.round(p.y)*width + Math.round(p.x)
   assert.equal(map[j],p.displayNativeRow*native.width+p.displayNativeCol)
   assert.equal(pixels[2*j],gray(f.displayReflectance[i]))
  }
 }
})

test('reflectance ranges use unique native pixels inside each projected neighbourhood', () => {
 for (const f of frames) {
  assert.equal(f.areas.length,crest.positions.length*3)
  for (const p of crest.positions) {
   const rows = f.areas.filter(a => a.assumedM===p.assumedM)
   assert.deepEqual(rows.map(a => a.radiusKm),[5,10,15])
   assert.ok(rows[0].count<rows[1].count && rows[1].count<rows[2].count)
   for (const a of rows) {
    assert.ok(a.good===a.count && a.good>0)
    assert.ok(a.p10<=a.median && a.median<=a.p90)
    assert.ok(Math.abs(a.p90-a.p10-a.spread)<.00002)
   }
  }
 }
 const local = frames.map(f => f.areas.find(a => a.radiusKm===5 && a.assumedM===14700))
 assert.ok(local.every(a => a.good===256))
 assert.deepEqual(local.map(a => a.spread),[.06746,.05460,.07571,.14635])
 assert.equal(crest.positions.find(p => p.assumedM===12000).displayNativeCol,6227)
})
