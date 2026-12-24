import { clamp, mix, range, ring, stations, finish, textured } from './jetMesh.js'
import { livery } from './jetFuselage.js'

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
  [6.6611647, .55, 2.238, 2.523, .018, 2.47, 79],
].flatMap((row, i, list) => {
  // Round the turn into the winglet between the listed stations.
  if (i < 6 || i === list.length - 1) return [row]
  const at = stations(list.map((r, k) => [k, ...r]))
  return range(4, t => at(i + t).slice(1)).slice(0, -1)
})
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
      // The heated leading edge is dark as far as the white tips.
      segment(0, 4, edge, leading, 'black')
      segment(4, p, edge, leading, 'white')
      segment(0, p, leading, fixed, 'white')
      segment(0, p, fixed, hinge, 'joint')
      const tag = side < 0 ? 'elevator' : 'rightElevator'
      segment(0, 1, hinge, trailing, 'wing')
      segment(1, 2, hinge, trailing, 'wing', tag, 0, true)
      segment(2, 3, hinge, trailing, 'wing', tag, side < 0 ? 1 : 0, true)
      segment(3, p, hinge, trailing, 'wing', tag, side < 0 ? 5 : 0, true)
      surface([-1, 1].map(sign => range(20, t => shape(tail[p], mix(edge(tail[p]), hinge(tail[p]), t), sign))), 'white')
    } else {
      // The polished leading edge runs from the root to the top of the winglet.
      const metal = s => s[2] + Math.max(.042 * (s[3] - s[2]), .026)
      segment(0, p, edge, metal, 'chrome')
      segment(0, 6, metal, fixed, 'wing')
      segment(0, 6, fixed, hinge, 'joint')
      segment(0, 4, hinge, trailing, 'white')
      segment(4, 6, hinge, trailing, 'white', 'aileron', 0, true)
      segment(6, p, metal, trailing, 'white')
      surface([-1, 1].map(sign => range(20, t => shape(main[p], mix(edge(main[p]), trailing(main[p]), t), sign))), 'white')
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
      // Navigation light under a flush cover in the leading edge beside the winglet.
      const lens = (from, to, depth, offset, mat) => {
        const stops = [from, mix(from, to, .5), to].map(t => main[6].map((v, i) => mix(v, main[10][i], t)))
        surface(stops.map(s => range(18, t => {
          const u = 2 * t - 1
          return shape(s, s[2] - .002 + depth * u * u, u < 0 ? -1 : 1, Math.sign(u) * offset)
        })), mat)
      }
      lens(.12, .80, .095, .0015, 'seal')
      lens(.17, .75, .083, .002, side === 1 ? 'green' : 'red')
      oval([6.385 * side, -.423, 2.131], [.012, .012, .035], 'chrome')
      for (const x of [4.79, 5.49, 6.21]) {
        const p = [side * x, -.58 + (x - 4.68) * .032, 2.02]
        rod(p, [p[0], p[1], 2.22], .005, 'seal')
      }
    }
  }
}

function vertical({ materials, surface, oval }, canvas) {
  // Swept leading edge with a concave dorsal, sharp upper corner and a cap that slopes aft.
  const outline = stations([
    [.697, 3.408, 8.126, .161], [.946, 3.95, 8.146, .158],
    [1.085, 4.85, 8.163, .145], [1.19, 5.34, 8.18, .138], [1.33, 5.68, 8.205, .132], [1.5, 5.885, 8.235, .125],
    [2.44, 6.802, 8.404, .086], [2.62, 6.978, 8.43, .078], [2.735, 7.09, 8.40, .068],
    [2.772, 7.13, 8.385, .05], [2.787, 7.16, 8.37, .026], [2.79, 7.18, 8.36, .002]
  ])
  // Height at the chosen level. Only the upper part tilts.
  const tilt = (y, z) => y - .095 * clamp((y - 2.3) / .49) * clamp((z - 7.1) / 1.25)
  const ypos = [...range(8, t => mix(.697, .94, t)).slice(0, -1), ...range(24, t => mix(.94, 1.5, t)).slice(0, -1), ...range(24, t => mix(1.5, 2.735, t)), 2.756, 2.772, 2.781, 2.787, 2.79]
  for (const side of [-1, 1]) {
    const label = side < 0 ? 'portFin' : 'starboardFin'
    const sheet = canvas()
    sheet.width = 2048
    sheet.height = 920
    const w = 1024, h = 460
    const c = sheet.getContext('2d')
    const across = z => side < 0 ? (z - 3.39) / 5.12 : (8.51 - z) / 5.12
    const up = y => (y - .68) / 2.18
    if (c?.fillRect) {
      c.scale(2, 2)
      c.fillStyle = livery.black
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#e3a23a'
      c.font = 'italic bold 92px Arial, sans-serif'
      c.textAlign = 'center'
      c.fillText('N722BD', w * across(6.64), h * (1 - up(1.01)), 306)
    }
    materials[label] = finish(0xffffff, .04, .25, { map: textured(sheet), envMapIntensity: .5 })
    const uv = ([, y, z]) => [across(z), up(y)]
    function point(y, z, d = 0) {
      const [, le, te, width] = outline(y)
      const q = clamp((z - le) / (te - le))
      return [side * (width * Math.pow(4 * q * (1 - q), .62) * (1.1 - .44 * q) + d), tilt(y, z), z]
    }
    surface(ypos.map(y => {
      const [, le, te] = outline(y)
      return range(40, t => point(y, mix(le, te, .5 - .5 * Math.cos(t * Math.PI))))
    }), label, { uv })
    // Broad polished leading edge in two lengths, with a short gap below the cap.
    for (const [a, b] of [[1.45, 2.5], [2.53, 2.755]]) {
      surface(range(20, t => {
        const y = mix(a, b, t), le = outline(y)[1]
        return range(12, u => {
          const p = point(y, le + .135 * u * u, .003)
          p[2] -= .004 * (1 - u)
          return p
        })
      }), 'chrome')
    }
    // Rudder hinge and trim tab.
    const cut = (y0, z0, y1, z1) => surface(range(24, t => {
      const y = mix(y0, y1, t), z = mix(z0, z1, t)
      return [-.006, .006].map(d => point(y, z + d, .003))
    }), 'joint')
    cut(.90, 7.54, 2.47, 8.05)
    cut(1.0, 7.93, 1.52, 8.03)
    cut(1.52, 8.03, 1.525, 8.23)
    // Flat navigation aerials, and the small light near the top.
    const aerial = point(1.57, 6.66)
    surface([[-.03, 0, 1], [.03, .01, .98], [.09, .05, .8], [.125, .1, .5], [.13, .12, .1]].map(([out, back, c]) => ring(28, t =>
      [aerial[0] + side * out, aerial[1] + .017 * c * Math.sin(t), 6.66 + back + .27 * c * Math.cos(t)])), 'white', { closed: true })
    oval(point(2.64, 7.27, .001), [.008, .02, .026], 'chrome')
  }
  // The stabilizer fairing ends in a short, blunt tail.
  const bullet = stations([[6.96, .02, .02], [7.1, .085, .07], [7.5, .14, .12], [8, .143, .125], [8.45, .105, .1], [8.7, .078, .08], [8.735, .062, .064], [8.742, .001, .001]])
  surface([...range(28, t => mix(6.96, 8.7, t)), 8.718, 8.73, 8.738, 8.742].map(z => {
    const [, width, height] = bullet(z)
    return ring(28, a => [width * Math.cos(a), 2.57 + height * Math.sin(a), z])
  }), 'black', { closed: true })
  oval([0, 2.575, 8.742], [.03, .03, .012], 'chrome')
  // Red beacon on the fin cap.
  oval([0, 2.758, 7.56], [.05, .02, .08], 'dark')
  oval([0, 2.775, 7.56], [.034, .052, .046], 'red')
}

function ventral({ surface }, side) {
  // The anhedral delta fins are fixed. Only separate illustrative skin patches,
  // leaving the fin structure, for the two identified right-side skin recoveries.
  const profile = stations([
    [4.916, .37, .421, .322], [5.43, .302, .598, .351], [6.369, .191, .938, .425],
    [6.939, .14, 1.049, .485], [7.342, .103, 1.041, .524],
    [7.939, .076, .957, .549], [8.062, .072, .825, .58]
  ])
  const tag = side > 0 ? 'fin' : 'leftFin'
  // Straight-edged planform measured from the photographs: a swept leading edge,
  // a long outer edge and a nearly square trailing edge.
  const nose = 4.93, corner = 6.85, tail = 8.12
  const outer = z => z < corner ? mix(.37, 1.12, (z - nose) / (corner - nose)) : mix(1.12, .99, (z - corner) / (tail - corner))
  const rows = [0, .004, .012, .03, .07, .13, .2, .28, .36, .44, .52, .57, (corner - nose) / (tail - nose), .63, .7, .77, .84, .9, .95, .975, .985, .992, .997, 1]
  const columns = [0, .15, .3, .45, .6, .72, .82, .9, .94, .965, .98, .99, .996, 1]
  for (const sign of [-1, 1]) {
    surface(rows.map(t => columns.map(u => {
      const end = mix(8.06, tail, u), z = mix(nose, end, t)
      const [, root, , y] = profile(z), x = mix(root, Math.max(root, outer(z)), u)
      // Round the edge over its last few centimetres and close the two skins there.
      const edge = clamp(Math.min((outer(z) - x) * .95, end - z) / .034)
      const thick = .017 + .038 * Math.sin(Math.PI * t * .16 + Math.PI * (z - 4.916) / 3.7) * (1 - u)
      return [side * x, y - (x - root) * .632 + sign * thick * Math.sqrt(edge * (2 - edge)), z]
    })), 'white', { tag })
  }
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
    if (side === 1) {
      const above = sideSign > 0
      patch(above ? 6.03 : 7.01, above ? 6.97 : 7.76, .27, .86, sideSign, 'trim', 0, .008)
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
    [-1.748, .08, -.91, -.952], [-1.126, .736, -.723, -.972],
    [-.884, .99, -.574, -.982], [-.331, 1.102, -.408, -.988],
    [.78, 1.066, -.421, -.984], [1.841, .982, -.487, -.952],
    [2.45, .77, -.435, -.86], [3.25, .43, -.33, -.64], [3.65, .24, -.31, -.51], [3.98, .04, -.30, -.375]
  ])
  mesh.surface(range(44, t => {
    const [z, width, upper, lower] = fairing(mix(-1.748, 3.98, t))
    return ring(40, a => [width * Math.cos(a), mix(lower, upper, .5 + .5 * Math.sin(a)), z])
  }), 'white', { closed: true })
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
