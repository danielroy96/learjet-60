import { clamp, mix, range, ring, stations, finish, textured } from './jetMesh.js'

const section = t => 5 * (.2969 * Math.sqrt(t) - .126 * t - .3516 * t ** 2 + .2843 * t ** 3 - .1036 * t ** 4)

// Wing stations list span, centre height, leading edge, trailing edge, thickness,
// control hinge and local dihedral. Winglets continue the wing loft.
const main = [
  [.62, -.664, -1.046, 1.918, .288, 1.47, 2],
  [1.05, -.66, -.985, 1.929, .282, 1.481, 2],
  [1.47, -.647, -.754, 1.949, .255, 1.511, 2],
  [2.09, -.625, -.408, 1.991, .216, 1.546, 2],
  [3.26, -.589, -.067, 2.008, .178, 1.407, 2],
  [4.68, -.55, .36, 2.017, .153, 1.528, 2],
  [6.076, -.51, .811, 2.038, .122, 1.656, 2],
  [6.255, -.503, .884, 2.082, .104, 1.7, 6],
  [6.354, -.475, .965, 2.154, .092, 1.75, 28],
  [6.414, -.399, 1.102, 2.195, .076, 1.786, 64],
  [6.474, -.186, 1.348, 2.211, .063, 1.89, 75],
  [6.57, .226, 1.844, 2.328, .042, 2.16, 79],
  [6.635, .5, 2.153, 2.506, .032, 2.38, 79],
  [6.656, .55, 2.238, 2.523, .018, 2.47, 79],
]
const tail = [
  [.005, 2.554, 6.98, 8.521, .15, 8.016],
  [.194, 2.563, 7.049, 8.547, .152, 8.069],
  [.63, 2.561, 7.314, 8.635, .147, 8.194],
  [1.488, 2.556, 7.808, 8.815, .131, 8.45],
  [1.802, 2.555, 7.992, 8.88, .109, 8.536],
  [2.089, 2.552, 8.158, 8.939, .074, 8.609],
  [2.156, 2.55, 8.238, 8.95, .046, 8.621],
]

function foils({ surface, oval, rod }, side) {
  for (const horizontal of [false, true]) {
    const list = horizontal ? tail : main
    function shape(s, z, top, offset = 0) {
      const [x, y, le, te, thickness, , angle = 0] = s
      const t = clamp((z - le) / (te - le))
      const camber = horizontal ? 0 : .038 * (te - le) * t * (1 - t) * clamp(6.46 - x)
      const twist = horizontal ? 0 : -.009 * (z - le) * clamp(6.46 - x)
      const h = top * section(t) * thickness + camber + twist + offset
      const r = angle * Math.PI / 180
      return [side * (x - Math.sin(r) * h), y + Math.cos(r) * h, z]
    }
    const edge = s => s[2]
    const leading = s => s[2] + .042 * (s[3] - s[2])
    const hinge = s => s[5]
    const trailing = s => s[3]
    const fixed = s => s[5] - .011
    // Non-overlapping segments have real thickness. Their cut ends become visible
    // when an elevator segment is hidden during a transport example.
    function segment(a, b, z0, z1, mat, tag, id, close = false) {
      const seq = list.slice(a, b + 1)
      function row(s, sign) {
        return range(15, t => shape(s, mix(z0(s), z1(s), t * t * (2 - t)), sign))
      }
      if (horizontal && id) {
        // Preserve the airfoil, including the original sample positions at
        // both matching cuts. Texture coordinates follow each local chord.
        const span = x => (Math.abs(x)-seq[0][0])/(seq.at(-1)[0]-seq[0][0])
        const uv = ([x,,z], i) => [.5*(span(x)+(id === 5 ? 1 : 0)),
          (z-z0(seq[i]))/(z1(seq[i])-z0(seq[i]))]
        for (const sign of [-1,1]) {
          surface(seq.map(s => row(s, sign)), 'elevatorSkin', { tag, id, uv, reverse:sign < 0 })
        }
        for (const s of [seq[0], seq.at(-1)]) {
          const low = row(s,-1), high = row(s,1)
          if (s === tail.at(-1)) {
            // The existing tip is an exterior surface, not a section plane.
            surface([low,high], 'trim', { tag, id })
            continue
          }
          const inward = side * (s === seq[0] ? 1 : -1)
          const layers = [0,.025,.049,.12,.88,.951,.975,1]
          const profile = z => (z-z0(s))/(z1(s)-z0(s))
          const face = layers.map(t => low.map(([x,y,z],j) => {
            const inset = .002 * clamp((Math.min(t,1-t)-.025)/.03) * clamp(22*profile(z)) * clamp(12*(1-profile(z)))
            return [x+inward*inset, mix(y,high[j][1],t), z]
          }))
          surface(face, 'sectionFace', { tag, id, uv:([,,z],i) => [profile(z),layers[i]] })
        }
        surface(seq.map(s => [-1,1].map(t => shape(s,z0(s),t))),
          'sectionFace', { tag, id, uv:([x],i,j) => [.06+.28*span(x),j] })
        return
      }
      for (const sign of [-1, 1]) surface(seq.map(s => row(s, sign)), mat, { tag, id })
      if (close) for (const s of [seq[0], seq.at(-1)]) surface([row(s, -1), row(s, 1)], 'trim', { tag, id })
      if (close && z0 !== edge) surface(seq.map(s => [-1, 1].map(n => shape(s, z0(s), n))), 'joint', { tag, id })
    }
    const p = list.length - 1
    if (horizontal) {
      segment(0, p, edge, leading, 'chrome')
      segment(0, p, leading, fixed, 'white')
      segment(0, p, fixed, hinge, 'joint')
      const tag = side < 0 ? 'elevator' : 'rightElevator'
      segment(0, 1, hinge, trailing, 'wing')
      segment(1, 2, hinge, trailing, 'wing', tag, 0, true)
      segment(2, 3, hinge, trailing, 'wing', tag, side < 0 ? 1 : 0, true)
      segment(3, p, hinge, trailing, 'wing', tag, side < 0 ? 5 : 0, true)
      surface([-1, 1].map(sign => range(20, t => shape(tail[p], mix(edge(tail[p]), hinge(tail[p]), t), sign))), 'white')
    } else {
      segment(0, 6, edge, leading, 'chrome')
      segment(0, 6, leading, fixed, 'wing')
      segment(0, 6, fixed, hinge, 'joint')
      segment(0, 4, hinge, trailing, 'white')
      segment(4, 6, hinge, trailing, 'white', 'aileron', 0, true)
      segment(6, p - 1, edge, trailing, 'white')
      segment(p - 1, p, edge, trailing, 'blue')
      surface([-1, 1].map(sign => range(20, t => shape(main[p], mix(edge(main[p]), trailing(main[p]), t), sign))), 'blue')
      oval([side * 6.645, .54, 2.413], [.025, .013, .082], 'blue')
      // Thin metal skins, flush spoilers and wing fences.
      function seam(row, a, b, mat = 'joint', h = .004) {
        surface(row.map(s => range(5, t => shape(s, mix(a(s), b(s), t), 1, h))), mat)
      }
      const spoiler = [main[1], main[2], main[3], main[4]]
      seam(spoiler, s => s[5] - .261, s => s[5] - .046, 'underside')
      seam(spoiler, s => s[5] - .267, s => s[5] - .256, 'joint', .006)
      seam(spoiler, s => s[5] - .05, s => s[5] - .039, 'joint', .006)
      for (const i of [2, 4, 5]) {
        const s = main[i], fence = i === 4 ? .063 : .017
        const row = range(21, t => mix(s[2], s[3], t))
        surface([.001, fence].map(h => row.map(z => shape(s, z, 1, h * Math.sin(Math.PI * (z - s[2]) / (s[3] - s[2]))))), 'trim')
        surface([0, .012].map(dx => row.map(z => {
          const p = shape(s, z, 1, .003)
          p[0] += dx * side
          return p
        })), 'trim')
      }
      for (const s of main.slice(1, 6)) {
        const p = shape(s, s[5], -1)
        oval(p, [.046, .042, .206], 'wing')
      }
      const lens = [6.35 * side, -.437, 1.02]
      oval(lens, [.071, .055, .112], 'seal')
      oval([6.364 * side, -.437, .978], [.058, .044, .096], side === 1 ? 'green' : 'red')
      oval([6.385 * side, -.423, 2.131], [.029, .025, .058], 'chrome')
      for (const x of [4.79, 5.49, 6.21]) {
        const p = [side * x, -.58 + (x - 4.68) * .032, 2.02]
        rod(p, [p[0], p[1], 2.22], .005, 'seal')
      }
    }
  }
}

function vertical({ materials, surface, oval }, canvas) {
  // Swept leading edge, rudder and stabilizer fairing.
  const outline = stations([
    [.697, 3.408, 8.126, .161], [.946, 3.842, 8.146, .158],
    [1.089, 5.122, 8.163, .14], [1.188, 5.459, 8.164, .138],
    [2.44, 6.781, 8.404, .086], [2.617, 7.046, 8.426, .08],
    [2.717, 7.292, 8.317, .067], [2.786, 7.64, 8.066, .022]
  ])
  const ypos = range(34, t => mix(.697, 2.786, t))
  for (const side of [-1, 1]) {
    const label = side < 0 ? 'portFin' : 'starboardFin'
    const sheet = canvas()
    const w = sheet.width = 1024, h = sheet.height = 460
    const c = sheet.getContext('2d')
    if (c?.fillRect) {
      c.fillStyle = '#091326'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#ffb856'
      c.font = 'italic bold 94px Arial, sans-serif'
      c.textAlign = 'center'
      c.fillText('N722BD', w * (side < 0 ? .686 : .314), 351, 344)
    }
    materials[label] = finish(0xffffff, .08, .33, { map: textured(sheet), envMapIntensity: .27 })
    const uv = ([, y, z]) => [side < 0 ? (z - 3.39) / 5.12 : (8.51 - z) / 5.12, (y - .68) / 2.18]
    function point(y, z, d = 0) {
      const [, le, te, width] = outline(y)
      const q = clamp((z - le) / (te - le))
      return [side * (width * Math.pow(4 * q * (1 - q), .62) * (1.1 - .44 * q) + d), y, z]
    }
    surface(ypos.map(y => {
      const [, le, te] = outline(y)
      return range(40, t => point(y, mix(le, te, .5 - .5 * Math.cos(t * Math.PI))))
    }), label, { uv })
    const levels = range(26, t => mix(.921, 2.746, t))
    surface(levels.map(y => [0, .047].map(d => point(y, outline(y)[1] + d, .004))), 'chrome')
    surface(range(24, t => {
      const y = mix(.93, 2.544, t)
      const z = mix(7.14, 7.921, t)
      return [-.007, .007].map(d => point(y, z + d, .006))
    }), 'joint')
    surface(range(16, t => {
      const y = mix(2.645, 2.725, t)
      return range(12, u => point(y, mix(outline(y)[1] + .074, outline(y)[2] - .021, u), .006))
    }), 'wing')
  }
  oval([0, 2.564, 7.847], [.154, .143, .905], 'blue')
  oval([0, 2.553, 8.713], [.055, .045, .064], 'chrome')
}

function ventral({ surface }, side) {
  // The anhedral strakes are fixed. Only separate illustrative skin patches,
  // leaving the strake structure, for the two identified right-side skin recoveries.
  const profile = stations([
    [4.916, .37, .421, .322], [5.43, .302, .598, .351], [6.369, .191, .938, .425],
    [6.939, .14, 1.049, .485], [7.342, .103, 1.041, .524],
    [7.939, .076, .957, .549], [8.062, .072, .825, .58]
  ])
  const tag = side > 0 ? 'fin' : 'leftFin'
  function patch(a, b, r0, r1, sign, mat, id = 0, offset = 0) {
    const skin = range(20, t => {
      const z = mix(a, b, t)
      const [, root, edge, y] = profile(z)
      return range(7, u => {
        const s = mix(r0, r1, u), x = mix(root, edge, s)
        const thickness = .017 + .038 * Math.sin(Math.PI * t * .16 + Math.PI * (z - 4.916) / 3.7) * (1 - s)
        return [side * x, y - (x - root) * .632 + sign * (thickness + offset), z]
      })
    })
    if (!id) return surface(skin, mat, { tag })
    const options = { tag, id, uv:(_, i, j) => [i/20, j/7] }
    surface(skin, 'finSkin', { ...options, reverse:sign < 0 })
    // Give the patch a thin inner face. Keep the same outer contour and
    // attachment bounds. The visual thickness is not a recovered gauge.
    const limit = Math.min(...skin.flat().map(([,y]) => sign*y))
    const inside = skin.map(row => row.map(([x,y,z]) =>
      [x, sign*Math.max(limit,sign*y-.0012), z]))
    surface(inside, 'bondFace', { ...options, reverse:sign > 0 })
    for (const i of [0,20]) surface([skin[i],inside[i]], 'trim', { tag, id })
    for (const j of [0,7]) surface(skin.map((row,i) => [row[j],inside[i][j]]), 'trim', { tag, id })
  }
  for (const sideSign of [-1, 1]) {
    patch(4.916, 8.062, 0, 1, sideSign, 'wing')
    if (side === 1) {
      const above = sideSign > 0
      patch(above ? 6.03 : 7.01, above ? 6.97 : 7.76, .27, .86, sideSign, 'joint', 0, .008)
      patch(above ? 6.025 : 7.005, above ? 6.975 : 7.765, .265, .865, sideSign, 'wing', above ? 2 : 7, .014)
    }
  }
}

export function liftingSurfaces(mesh, canvas) {
  for (const side of [-1, 1]) {
    foils(mesh, side)
    ventral(mesh, side)
  }
  vertical(mesh, canvas)
  // Wing-body fairing with a gently rising keel behind the gear wells.
  const fairing = stations([
    [-1.748, .08, -.91, -.954], [-1.126, .736, -.723, -1.006],
    [-.884, .99, -.574, -1.043], [-.331, 1.102, -.408, -1.067],
    [.78, 1.066, -.421, -1.068], [1.841, .982, -.487, -1.037],
    [2.45, .77, -.435, -.918], [3.486, .374, -.303, -.494], [3.938, .051, -.284, -.317]
  ])
  mesh.surface(range(44, t => {
    const [z, width, upper, lower] = fairing(mix(-1.748, 3.938, t))
    return ring(40, a => [width * Math.cos(a), mix(lower, upper, .5 + .5 * Math.sin(a)), z])
  }), 'wing', { closed: true })
  // Outline the flush main gear doors on the contour of the wing-body fairing.
  for (const side of [-1, 1]) {
    function doorPoint(x, z) {
      const [, w, top, bottom] = fairing(z)
      const q = Math.sqrt(1 - clamp(x / w) ** 2)
      return [side * x, mix(bottom, top, (1 - q) / 2) - .0035, z]
    }
    const cuts = [[.018, .187], [.69, .194], [.849, .39], [.877, .746],
      [.795, 1.04], [.353, 1.039], [.285, 1.274], [.017, 1.278], [.018, .187]]
    for (let i = 1; i < cuts.length; i++) {
      const [a, b] = cuts[i - 1], [c, d] = cuts[i]
      const angle = Math.atan2(d - b, c - a)
      mesh.surface(range(8, t => [-.005, .005].map(k =>
        doorPoint(mix(a, c, t) - k * Math.sin(angle), mix(b, d, t) + k * Math.cos(angle))
      )), 'joint')
    }
  }
}
