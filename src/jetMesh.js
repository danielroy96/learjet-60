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

// Roll off the brightest tones. Sunlit white paint then keeps its shape and seams
// in place of clipping, and tones below the knee are unchanged.
function softHighlights(shader) {
  shader.fragmentShader = shader.fragmentShader.replace('#include <colorspace_fragment>', `
    vec3 over = max(vec3(0.), gl_FragColor.rgb - .52);
    gl_FragColor.rgb = min(gl_FragColor.rgb, vec3(.52)) + .43 * (1. - exp(-over / .43));
    #include <colorspace_fragment>`)
}
export function finish(color, metalness = .09, roughness = .36, extra = {}) {
  const material = new T.MeshStandardMaterial({
    color, metalness, roughness, side: T.DoubleSide, envMap: env(), envMapIntensity: .67,
    ...extra
  })
  material.onBeforeCompile = softHighlights
  return material
}

// Small procedural maps shared by the installed and tumbling surfaces.
// Tangent-space normals keep the relief independent of the metres-to-km
// scene scale. No fracture image, fittings or damage pattern is assumed.
const panelMaps = new Map()
function panelFinish(kind, metalness, roughness) {
  if (!panelMaps.has(kind)) {
    const section = kind === 'section', back = kind === 'bond'
    const w = section ? 256 : 512, h = section ? 64 : 256
    const color = new Uint8Array(w*h*4), normal = new Uint8Array(w*h*4)
    let seed = 722
    const grain = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296 - .5)
    const line = (x, width) => clamp(1 - Math.abs(x) / width)
    const hex = (x, y) => Math.max(x, .5*x + .866025*y)
    for (let j = 0; j < h; j++) {
      const v = (j + .5) / h
      const brush = grain()
      for (let i = 0; i < w; i++) {
        const u = (i + .5) / w
        const tile = kind === 'elevator' ? w/2 : w
        const x = Math.min(i%tile, tile-1-i%tile), y = Math.min(j, h-1-j)
        const edge = Math.min(x, y)
        const wave = Math.sin(7*u + 1.2*Math.sin(6*v))
        const ripple = .51*wave + .32*Math.sin(27*u + 2*v + 3*wave) + .17*Math.cos(15*v - 5*u)
        let nx = .012*Math.sin(32*u + 2*wave), ny = .013*ripple
        let grey = (kind === 'fin' ? 226 : 207) + 3*ripple + 2*grain()
        let green = 6, blue = 11
        if (section) {
          // A neutral recessed face behind the narrow skin return.
          const lip = Math.min(x, y*(1-u))
          grey = 91 + 9*brush + 11*grain() + 12*ripple + 104*line(lip,2.5) - 27*line(lip-3,2)
          ny += .09*brush
        } else if (back) {
          // A muted print on the bond face of a skin. No retained core.
          const a = (i/7.4)%1, b = (j/7.4)%1.73205
          const d = Math.min(hex(Math.abs(a-.5),Math.abs(b-.866025)),
            hex(Math.min(a,1-a),Math.min(b,1.73205-b)))
          const trace = clamp(9*(d-.38))
          grey = 163 + 11*ripple + 12*grain() + 5*brush - 22*trace - 29*line(edge-2,3)
          green = 1
          blue = -5
          ny += .036*(trace-.3)
        } else {
          // Satin paint. The two subtle folds run along the leading and
          // trailing edges of the elevator. Bonded fin skins have no rivet rows.
          if (kind === 'elevator') {
            const d = Math.min(j-19, h-1-j-15)
            grey += (d < 0 ? -25 : 0) - 62*line(d,2.1) + 17*line(d-2,2.2)
            ny += (v < .5 ? 1 : -1) * (.19*line(d-2,3.7) - .12*line(d+2,2.7))
            // The second half of the atlas includes the illustrative tip cover.
            const tip = i - 1.9*tile
            grey -= 68*line(tip,1.6) + (tip > 0 ? 12 : 0)
            nx += .17*line(tip+2,2.8) - .12*line(tip-2,2.8)
          } else {
            // A narrow, reflective edge distinguishes the satin outer face
            // from the unpainted return without adding invented hardware.
            grey += 3*brush + 7*wave - 25*line(edge-3,5) + 13*line(edge-8,3)
            nx -= .026*wave
            ny += .074*(v-.5)
          }
          grey -= 44*line(edge,4) + 8*line(edge,10)
          nx += (i%tile < tile*.5 ? -1 : 1) * .31*line(x,7)
          ny += (v < .5 ? -1 : 1) * .36*line(y,6)
        }
        const p = 4*(j*w+i)
        color[p] = grey
        color[p+1] = grey+green
        color[p+2] = grey+blue
        normal[p] = 128 + 127*nx
        normal[p+1] = 128 + 127*ny
        normal[p+2] = 255
        color[p+3] = normal[p+3] = 255
      }
    }
    const map = new T.DataTexture(color,w,h), normalMap = new T.DataTexture(normal,w,h)
    map.colorSpace = T.SRGBColorSpace
    for (const t of [map, normalMap]) {
      t.anisotropy = 4
      t.minFilter = T.LinearMipmapLinearFilter
      t.magFilter = T.LinearFilter
      t.generateMipmaps = t.needsUpdate = true
    }
    panelMaps.set(kind,{map,normalMap})
  }
  // Only the outward-facing layer draws on each side of these thin sheets.
  return finish(0xffffff, metalness, roughness, {
    ...panelMaps.get(kind), side:kind === 'section' ? T.DoubleSide : T.FrontSide
  })
}

export function jetMesh() {
  const materials = {
    white: finish(0xdfe4e8),
    wing: finish(0xd5dbe0, .2, .31),
    elevatorSkin: panelFinish('elevator', .20, .33),
    finSkin: panelFinish('fin', .1, .3),
    bondFace: panelFinish('bond', .34, .53),
    sectionFace: panelFinish('section', .48, .43),
    underside: finish(0xccd2d7, .12, .42),
    joint: finish(0x707982, .3, .47),
    trim: finish(0x919ea8, .58, .32),
    chrome: finish(0xd9dbdd, .91, .17, { envMapIntensity: 1.23 }),
    glass: finish(0x112637, .38, .14, { envMapIntensity: .72 }),
    seal: finish(0x161e27, .04, .62),
    dark: finish(0x101923, .24, .49),
    black: finish(0x0b0e13, .04, .25, { envMapIntensity: .5 }),
    frame: finish(0xb4babf, .45, .33),
    carbon: finish(0x070a0e, .18, .65, { envMapIntensity: .1 }),
    gold: finish(0xc4923f, .12, .3),
    fan: finish(0x505d67, .72, .29),
    heat: finish(0x8d857a, .77, .31),
    red: finish(0xc71d16, .2, .22, { emissive: 0x650400 }),
    green: finish(0x06a867, .2, .22, { emissive: 0x045528 }),
  }
  // Markings and fittings lie a few millimetres above the skin. Draw them slightly
  // nearer, so that they do not flicker when the aircraft is small in the view.
  for (const [name, layer] of [['frame', 1], ['gold', 1], ['joint', 2], ['chrome', 2], ['seal', 3], ['glass', 4], ['red', 4], ['green', 4]]) {
    Object.assign(materials[name], { polygonOffset: true, polygonOffsetFactor: -layer / 2, polygonOffsetUnits: -4 * layer })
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
    const g = new T.SphereGeometry(1, 20, 12)
    g.scale(...radii)
    g.translate(...center)
    add(g, mat, tag, id)
  }
  function rod(start, end, radius, mat, tag, id) {
    const a = vv(start), b = vv(end), v = b.clone().sub(a)
    const g = new T.CylinderGeometry(radius, radius, v.length(), 10)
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
