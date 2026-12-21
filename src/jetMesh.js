import * as T from 'three'

export const mix = (a, b, t) => a + (b - a) * t
export const clamp = v => Math.min(1, Math.max(0, v))
export const range = (count, fn) => Array.from({ length: count + 1 }, (_, i) => fn(i / count, i))
export const ring = (count, fn) => Array.from({ length: count }, (_, i) => fn(Math.PI * 2 * i / count, i))
export const V = (x, y, z) => new T.Vector3(x, y, z)
const vv = p => p.isVector3 ? p : V(...p)

// Monotone cubic Hermite interpolation keeps the curvature continuous along a loft
// without distorting its dimensions beyond the endpoints of each interval.
export function stations(rows) {
  const slopes = rows.slice(1).map((r, i) => r.map((v, j) => (v - rows[i][j]) / (r[0] - rows[i][0])))
  const d = rows.map((r, i) => {
    if (i === 0) return slopes[0]
    if (i === rows.length - 1) return slopes.at(-1)
    return r.map((_, j) => {
      const a = slopes[i - 1][j], b = slopes[i][j]
      return a * b > 0 ? 2 * a * b / (a + b) : 0
    })
  })
  return z => {
    let i = 0
    while (i + 2 < rows.length && rows[i + 1][0] < z) i++
    const a = rows[i], b = rows[i + 1], h = b[0] - a[0]
    const u = clamp((z - a[0]) / h)
    return a.map((v, j) => mix(v, b[j], u * u * (3 - 2 * u))
      + h * u * (1 - u) * ((1 - u) * d[i][j] - u * d[i + 1][j]))
  }
}

let reflection
function env() {
  if (reflection) return reflection
  // A procedural studio sky gives the windows, nacelle lips and paint highlights.
  // No environment image or network lookup is needed.
  const w = 256, h = 128, pixels = new Uint8Array(w * h * 4)
  for (let i = 0; i < h; i++) {
    const t = i / h
    for (let j = 0; j < w; j++) {
      const band = Math.exp(-Math.abs(t - .545) * 28)
      const key = Math.exp(-((t - .665) ** 2) * 380) * Math.max(0, Math.cos(j / w * Math.PI * 8)) ** 6
      const light = .032 + .075 * t + .45 * band + .82 * key
      const sky = Math.max(0, t - .48) * .72
      for (let c = 0; c < 3; c++) {
        pixels[(i * w + j) * 4 + c] = Math.round(255 * clamp(light + sky * [.19, .5, .95][c]))
      }
      pixels[(i * w + j) * 4 + 3] = 255
    }
  }
  reflection = new T.DataTexture(pixels, w, h, T.RGBAFormat)
  reflection.mapping = T.EquirectangularReflectionMapping
  reflection.minFilter = reflection.magFilter = T.LinearFilter
  reflection.needsUpdate = true
  return reflection
}

export function textured(canvas) {
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

export function finish(color, metalness = .09, roughness = .36, extra = {}) {
  return new T.MeshStandardMaterial({
    color, metalness, roughness, side: T.DoubleSide, envMap: env(), envMapIntensity: .67,
    ...extra
  })
}

export function jetMesh() {
  const materials = {
    white: finish(0xdfe4e8),
    wing: finish(0xd5dbe0, .2, .31),
    underside: finish(0xbfcad2, .19, .47),
    joint: finish(0x707982, .3, .47),
    trim: finish(0x919ea8, .58, .32),
    chrome: finish(0xd9dbdd, .91, .17, { envMapIntensity: 1.23 }),
    glass: finish(0x112637, .38, .14, { envMapIntensity: .72 }),
    seal: finish(0x161e27, .04, .62),
    dark: finish(0x101923, .24, .49),
    blue: finish(0x091527, .12, .28, { envMapIntensity: .39 }),
    carbon: finish(0x070a0e, .18, .65, { envMapIntensity: .1 }),
    gold: finish(0xdcb16f, .29),
    fan: finish(0x505d67, .72, .29),
    heat: finish(0x8d857a, .77, .31),
    red: finish(0xc71d16, .2, .22, { emissive: 0x650400 }),
    green: finish(0x06a867, .2, .22, { emissive: 0x045528 }),
  }
  function shade(geometry, positions) {
    // Local ambient occlusion at wing/engine roots, pylon caverns and fairings.
    // The light still comes from the host scene as the aircraft banks.
    const colors = new Float32Array(positions.length)
    for (let i = 0; i < positions.length; i += 3) {
      const x = Math.abs(positions[i]), y = positions[i + 1], z = positions[i + 2]
      let a = 0
      if (y < -.34 && z > -1.16 && z < 2.48) {
        a += .25 * clamp((1.716 - x) / .79) * clamp((y + .93) * 3.5)
        a += .14 * Math.exp(-((x - 1.35) ** 2) / .44 - ((z - 2) ** 2))
      }
      if (z > 1.39 && z < 5.04 && x < 1.427) {
        a += .44 * clamp((1.427 - x) * 1.85) * clamp((z - 1.39) * 2) * clamp((5.04 - z) * 1.25)
          * Math.exp(-((y - .46) ** 2) / .381)
      }
      if (z > 4.95) {
        a += .21 * clamp((z - 4.95) * 1.15) * clamp(1 - x * 1.15) * Math.exp(-((y - .43) ** 2) / .17)
      }
      colors[i] = 1 - a
      colors[i + 1] = 1 - a * .91
      colors[i + 2] = 1 - a * .815
    }
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
  }
  // Batch all rigid detail by finish. Moving panels stay independently addressable.
  const batches = new Map()
  function add(g, mat, tag = '', id = 0) {
    const key = [mat, tag, id].join('/')
    if (!batches.has(key)) batches.set(key, { mat, tag, id, pos: [], normals: [], indices: [], uv: [] })
    const b = batches.get(key)
    const offset = b.pos.length / 3
    if (!g.attributes.normal) {
      g.computeVertexNormals()
      // The airfoil tips converge. Give any zero-area endpoint the adjacent normal.
      const n = g.attributes.normal
      for (let i = 0; i < n.count; i++) {
        if (n.getX(i) || n.getY(i) || n.getZ(i)) continue
        const j = i === 0 ? 1 : i - 1
        n.setXYZ(i, n.getX(j), n.getY(j), n.getZ(j))
      }
    }
    b.pos.push(...g.attributes.position.array)
    b.normals.push(...g.attributes.normal.array)
    if (materials[mat].map) b.uv.push(...g.attributes.uv.array)
    if (g.index) for (const j of g.index.array) b.indices.push(j + offset)
    else for (let j = 0; j < g.attributes.position.count; j++) b.indices.push(j + offset)
    g.dispose()
  }
  function surface(rows, mat, { closed = false, tag, id, normal, uv, reverse = false } = {}) {
    const g = new T.BufferGeometry(), p = [], idx = [], n = [], uvs = []
    const width = rows[0].length
    rows.forEach((row, i) => row.forEach((point, j) => {
      p.push(...point)
      if (normal) n.push(...normal(point, i, j))
      if (uv) uvs.push(...uv(point, i, j))
      if (i + 1 === rows.length || (!closed && j === width - 1)) return
      const a = i * width + j, b = i * width + (j + 1) % width
      if (reverse) idx.push(a, b, a + width, b, b + width, a + width)
      else idx.push(a, a + width, b, b, a + width, b + width)
    }))
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    if (normal) g.setAttribute('normal', new T.Float32BufferAttribute(n, 3))
    if (uv) g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
    g.setIndex(idx)
    add(g, mat, tag, id)
  }
  function oval(center, radii, mat, tag, id) {
    const g = new T.SphereGeometry(1, 14, 8)
    g.scale(...radii)
    g.translate(...center)
    add(g, mat, tag, id)
  }
  function rod(start, end, radius, mat, tag, id) {
    const a = vv(start), b = vv(end), v = b.clone().sub(a)
    const g = new T.CylinderGeometry(radius, radius, v.length(), 7)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), v.normalize()))
    g.translate(...a.lerp(b, .5).toArray())
    add(g, mat, tag, id)
  }
  function finishModel() {
    const model = new T.Group()
    model.name = 'Learjet 60 · N722BD'
    const accent = finish(0xffab33, .15, .35, { emissive: 0x903900 })
    const tagged = [], detachable = new Map()
    for (const b of batches.values()) {
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(b.pos, 3))
      g.setAttribute('normal', new T.Float32BufferAttribute(b.normals, 3))
      if (b.uv.length) g.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2))
      g.setIndex(b.indices)
      const material = materials[b.mat]
      shade(g, b.pos)
      material.vertexColors = true
      const part = new T.Mesh(g, material)
      part.name = [b.tag, b.mat, b.id ? '#' + b.id : ''].filter(Boolean).join(' · ')
      model.add(part)
      if (b.tag) tagged.push({ tag: b.tag, part, material })
      if (b.id) {
        if (!detachable.has(b.id)) detachable.set(b.id, { parts: [], box: new T.Box3() })
        const set = detachable.get(b.id)
        g.computeBoundingBox()
        set.box.union(g.boundingBox)
        set.parts.push({ part, material })
      }
    }
    let lastTag
    model.userData.highlight = tag => {
      if (lastTag === tag) return
      lastTag = tag
      for (const item of tagged) {
        const active = item.tag === tag || (tag === 'fins' && ['fin', 'leftFin'].includes(item.tag))
        item.part.material = active ? accent : item.material
      }
    }
    model.userData.separate = (ids = []) => {
      for (const [id, set] of detachable) {
        const hidden = ids instanceof Set ? ids.has(id) : ids.includes(id)
        for (const { part } of set.parts) part.visible = !hidden
      }
    }
    model.userData.origin = id => detachable.get(id)?.box.getCenter(new T.Vector3()) ?? null
    model.userData.fragment = id => {
      const set = detachable.get(id)
      if (!set) return null
      const result = new T.Group()
      result.name = 'Illustrative fragment ' + id
      const center = set.box.getCenter(new T.Vector3())
      for (const { part, material } of set.parts) {
        const panel = new T.Mesh(part.geometry, material)
        panel.position.sub(center)
        result.add(panel)
      }
      return result
    }
    return model
  }
  return { materials, add, surface, oval, rod, finishModel }
}
