import { V, clamp, mix, range, ring, stations, finish, textured } from './jetMesh.js'

const half = Math.PI / 2
// Longitudinal station, half-breadth, keel and crown, all metres.
// With the tip of the radome at -8.95 m the aft limit is the elevator tip, not the tailcone.
const body = [
  [-8.95, .002, -.605, -.602], [-8.931, .09, -.659, -.548],
  [-8.86, .176, -.698, -.479], [-8.67, .274, -.73, -.391],
  [-8.26, .411, -.78, -.255], [-7.71, .549, -.842, -.076],
  [-7.19, .691, -.91, .095], [-6.96, .756, -.935, .18],
  [-6.77, .800, -.95, .294], [-6.48, .87, -.957, .517],
  [-6.125, .927, -.961, .779], [-5.86, .949, -.962, .892],
  [-5.53, .967, -.963, .956], [-5.06, .972, -.963, .978],
  [-4.35, .973, -.964, .98], [-.93, .973, -.964, .98],
  [-.48, .948, -.951, .98], [.59, .835, -.908, .98],
  [1.74, .744, -.827, .982], [2.55, .707, -.722, .985],
  [3.39, .662, -.531, .99], [4.12, .607, -.354, .993],
  [4.96, .539, -.145, 1], [5.81, .429, .062, .992],
  [6.66, .333, .268, .943], [7.6, .225, .447, .887],
  [8.03, .154, .522, .827], [8.165, .072, .589, .761], [8.21, .002, .68, .683],
]
const at = stations(body)
const start = body[0][0], end = body.at(-1)[0]

function point(side, z, angle, offset = 0) {
  const [, r, bottom, top] = at(z)
  return [(r + offset) * side * Math.cos(angle), (bottom + top) / 2 + ((top - bottom) / 2 + offset) * Math.sin(angle), z]
}
function angle(z, y) {
  const [, , bottom, top] = at(z)
  return Math.asin(2 * clamp((y - bottom) / (top - bottom)) - 1)
}

// Glass seen from outside, measured on the photographs of this airframe.
function windshieldParameters(u,v){
 const lower=-6.923+1.215*(1-Math.cos(u*half))
 const upper=-6.176+.548*(1-Math.cos(u*half))
 const sill=mix(1.552-u*1.285,angle(lower,.205-.018*Math.sin(u*Math.PI)+.045*u),clamp(2.8*u))
 return [mix(lower,upper,v),mix(sill,mix(1.552,.696,u),v)]
}
function sideWindowParameters(u,v){
 return [mix(mix(-5.59,-5.525,v),mix(-5.325,-5.29,v),u),mix(.335+.022*u,.682-.030*u,v)]
}
// The openings left by the trim inside, which the cockpit photographs set. They
// lie on the same skin, within 0.09 m of the outer glass.
function innerWindshield(u,v){
 const lower=-6.923+1.278*(1-Math.cos(u*half))
 const upper=-6.176+.642*(1-Math.cos(u*half))
 const sill=mix(1.552-u*1.285,angle(lower,.205-.018*Math.sin(u*Math.PI)+.023*u),clamp(2.8*u))
 return [mix(lower,upper,v),mix(sill,mix(1.552,.696,u),v)]
}
function innerSideWindow(u,v){
 return [mix(mix(-5.614,-5.50,v),mix(-5.203,-5.177,v),u),mix(.244+.037*u,.680-.053*u,v)]
}
export function cockpitSurface(side,u,v,quarter=false,offset=0){
 return point(side,...(quarter?innerSideWindow:innerWindshield)(u,v),offset)
}

// The paint lines were measured on photographs of both sides of this airframe
// (serial 271) through cameras fitted to the model. Heights are metres.
// The two sides agree to about 0.06 m, and these are the means.
const lines = {
  gold: stations([[-4.75, -.425], [-4.1, -.32], [-3.5, -.23], [-3.15, -.175], [-2.2, -.035],
    [-1.25, .09], [-.35, .19], [.78, .28], [1.7, .335], [2.6, .37]]),
  // Upper and lower edges of the band that starts at the radome.
  nose: stations([[-8.36, -.69, -1.2], [-7.16, -.68, -1.2], [-6.1, -.625, -1.2], [-5.38, -.565, -1.1],
    [-4.93, -.525, -.972], [-4.7, -.495, -.81], [-4.43, -.463, -.675], [-3.97, -.40, -.525], [-3.48, -.333, -.43],
    [-3.14, -.27, -.368], [-2.2, -.155, -.232], [-1.25, -.055, -.112], [-.35, .045, .002],
    [1.13, .165, .135], [2.13, .235, .208], [2.6, .255, .23]]),
  // A second band starts at the wing and ends across the belly behind the fairing.
  wing: stations([[-3.2, -.459, -.463], [-2.82, -.41, -.424], [-2.2, -.33, -.364], [-1.6, -.26, -.322],
    [-1, -.195, -.284], [-.36, -.125, -.25], [.4, -.06, -.215], [1.1, -.01, -.195], [1.8, .045, -.2],
    [2.4, .10, -.40], [2.85, .135, -.8], [3.5, .163, -.8], [4.12, .17, -.8], [4.7, .14, -.6], [5.02, .05, -.4], [5.34, -.05, -.3]])
}
export const livery = { black: '#0b0e13', gold: '#c4923f' }

function paint(canvas, side) {
  const sheet = canvas()
  sheet.width = 4096
  sheet.height = 768
  const w = 2048, h = 384
  const c = sheet.getContext('2d')
  if (!c?.beginPath) return finish(0xe6ebee)
  c.scale(2, 2)
  c.fillStyle = '#e3e6e8'
  c.fillRect(0, 0, w, h)
  const x = z => (z - start) / (end - start) * w
  const y = (z, height) => h * (.5 - angle(z, height) / Math.PI)

  function band(a, b, high, low, color) {
    c.beginPath()
    for (let i = 0; i <= 384; i++) {
      const z = mix(a, b, i / 384)
      c.lineTo(x(z), y(z, high(z)))
    }
    for (let i = 384; i >= 0; i--) {
      const z = mix(a, b, i / 384)
      c.lineTo(x(z), y(z, low(z)))
    }
    c.closePath()
    c.fillStyle = color
    c.fill()
  }
  // The black starts on a slanted edge behind the white radome.
  band(-8.34, 2.6, z => mix(-.9, lines.nose(z)[1], clamp((z + 8.34) / .06)), z => lines.nose(z)[2], livery.black)
  band(-3.2, 5.34, z => lines.wing(z)[1], z => lines.wing(z)[2], livery.black)
  const width = z => .0125 * clamp((z + 4.75) / .9)
  band(-4.75, 2.6, z => lines.gold(z)[1] + width(z), z => lines.gold(z)[1] - width(z), livery.gold)

  // Structure and service covers are painted directly on the loft to avoid z-fighting.
  function curve(pts, stroke, lineWidth, close = false) {
    c.beginPath()
    pts.forEach(([z, a]) => c.lineTo(x(z), h * (.5 - a / Math.PI)))
    if (close) c.closePath()
    c.lineJoin = c.lineCap = 'round'
    c.lineWidth = lineWidth
    c.strokeStyle = stroke
    c.stroke()
  }
  const frame = (z, a, width, height, power, color, line) => {
    const s = u => Math.sign(u) * Math.abs(u) ** power
    curve(ring(96, t => [z + width * s(Math.cos(t)), a + height * s(Math.sin(t))]), color, line, true)
  }
  // Frame given by its height limits, for openings measured in the photographs.
  const opening = (z, width, low, high, power, color, line) => {
    const a = angle(z, low), b = angle(z, high)
    frame(z, (a + b) / 2, width / 2, (b - a) / 2, power, color, line)
  }
  curve([[-8.36, -half], [-8.36, half]], '#8b949b', 1.3)
  for (const z of [-7.88, -6.96, -5.04, 1.61, 3.23, 5.43, 7.77]) {
    curve([[z, -half], [z, half]], '#5a687440', .7)
  }
  // Skin laps along the cabin.
  for (const a of [.93, -.98]) curve([[-5.04, a], [5.43, a]], '#5a687426', .6)
  // Stowed nose gear doors and forward avionics seam.
  curve([[-7.343, -half], [-7.343, -1.305], [-7.246, -1.232],
    [-6.152, -1.276], [-6.106, -1.365], [-6.106, -half]], '#59646f', 1)
  curve([[-7.343, -half + .004], [-6.106, -half + .004]], '#59646f', .9)
  if (side < 0) {
    // Two-part forward cabin door. The upper half has a metal surround and no
    // window. The lower half, with the steps, shows only a thin seam.
    opening(-4.61, .68, -.90, -.17, .16, '#5a687470', .9)
    opening(-4.61, .69, -.17, .715, .13, '#8f979d', 4.6)
    opening(-4.61, .69, -.17, .715, .13, '#c3c8cb', 2)
    opening(-4.61, .65, -.15, .70, .13, '#4d5963', .7)
    frame(-4.66, -.02, .125, .045, .7, '#59646f', .8)
    frame(-7.37, -.33, .36, .28, .28, '#52616b60', .9)
    frame(3.28, .42, .32, .2, .24, '#53606d80', .9)
  } else {
    // Emergency exit around the last window. Its pale surround crosses the stripes.
    opening(-.72, .66, -.32, .705, .15, '#e3e6e8', 7)
    opening(-.72, .69, -.335, .72, .15, '#7d868d', 1)
    opening(-.72, .63, -.305, .69, .15, '#98a0a6', .9)
    frame(-7.37, -.33, .36, .28, .28, '#52616b60', .9)
  }
  // A subtle occlusion gradient where the engines, wings and pylons meet the body.
  for (const [z, a, sz, sa] of [[2.77, .64, 225, 89], [1, -.62, 318, 85], [5.99, .32, 140, 55]]) {
    c.save()
    c.translate(x(z), h * (.5 - a / Math.PI))
    c.scale(sz, sa)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, '#18314458')
    g.addColorStop(1, '#18314400')
    c.fillStyle = g
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  return finish(0xffffff, .04, .27, { map: textured(sheet) })
}

export function fuselage({ materials, surface, oval, rod }, canvas) {
  const zList = body.slice(1).flatMap(([end], i) => {
    const z = body[i][0]
    return range(Math.max(2, Math.ceil((end - z) / .14)), t => mix(z, end, t)).slice(0, -1)
  }).concat(end)
  for (const side of [-1, 1]) {
    const skin = (z, a, offset) => point(side, z, a, offset)
    const label = side < 0 ? 'port' : 'starboard'
    materials[label] = paint(canvas, side)
    surface(zList.map(z => range(36, t => skin(z, (t - .5) * Math.PI))), label, {
      reverse: side === 1,
      uv: ([, , z], i, j) => [(z - start) / (end - start), j / 36],
      normal: (p, i, j) => {
        const z = p[2], a = (j / 36 - .5) * Math.PI
        const tangent = V(...skin(z + .001, a)).sub(V(...skin(z - .001, a)))
        const arc = V(...skin(z, a + .001)).sub(V(...skin(z, a - .001)))
        return arc.cross(tangent).normalize().multiplyScalar(side).toArray()
      }
    })
    // One metal surround holds the main windshield pane and the quarter window.
    const sill = (v, over) => [
      ...range(40, u => { const [z, a] = windshieldParameters(u, v); return [z, a + over * clamp(u * 9)] }),
      ...range(12, u => { const [z, a] = sideWindowParameters(u, v); return [z, a + over] })
    ]
    const low = sill(0, -.052), high = sill(1, .036)
    // Carry the lower edge straight from the main pane to the aft corner.
    for (let i = 36; i < low.length; i++) low[i][1] = mix(low[36][1], .268, (low[i][0] - low[36][0]) / (low.at(-1)[0] - low[36][0]))
    low.push([-5.262, low.at(-1)[1]], [-5.236, low.at(-1)[1] + .02])
    high.push([-5.236, high.at(-1)[1]], [-5.216, high.at(-1)[1] - .02])
    surface(low.map((a, i) => range(12, t => skin(mix(a[0], high[i][0], t), mix(a[1], high[i][1], t), .004))), 'frame')
    function glass(pane, divisions, gap) {
      for (const [k, depth, mat] of [[0, .006, 'seal'], [1, .009, 'glass']]) {
        surface(range(divisions, a => range(12, b => {
          const corner = Math.max(0, Math.abs(2 * b - 1) - .72) ** 2
          const inset = (.012 + .011 * k) * gap, e = inset + corner * .11 * gap
          const v = mix((.02 + .024 * k) * gap, 1 - (.02 + .024 * k) * gap, b)
          return skin(...pane(mix(.012 + .011 * k + corner * .08, 1 - e, a), v), depth)
        })), mat)
      }
    }
    glass(windshieldParameters, 40, 1)
    glass(sideWindowParameters, 14, 2.2)
    // Passenger windows, metal surrounds and rubber seals. The forward door has none.
    for (let k = side < 0 ? 1 : 0; k < 6; k++) {
      const z = -4.47 + k * .746
      const ss = n => Math.sign(n) * Math.abs(n) ** .6
      const outline = (rx, ry, d) => ring(40, a => {
        const x = z + rx * ss(Math.cos(a)), y = .226 + ry * ss(Math.sin(a))
        return skin(x, angle(x, y), d)
      })
      surface([outline(.154, .195, .001), outline(.147, .188, .007), outline(.136, .177, .006)], 'chrome', { closed: true })
      surface([outline(.137, .178, .006), outline(.127, .168, .003)], 'seal', { closed: true })
      surface([outline(.128, .169, .003), outline(.07, .1, .005), outline(0, 0, .006)], 'glass', { closed: true })
    }
    // Air data probes. The photographs show a different set on each side.
    function pitot(z, a, length) {
      const base = skin(z, a, -.004), mast = skin(z - .035, a, .085)
      for (const t of [0, .25, .5, .75]) {
        const p = base.map((v, i) => mix(v, mast[i], t)), q = base.map((v, i) => mix(v, mast[i], t + .25))
        rod(p, q, .02 - .008 * t, 'trim')
      }
      rod([mast[0], mast[1], mast[2] + .035], [mast[0], mast[1], mast[2] - length], .0115, 'chrome')
      oval([mast[0], mast[1], mast[2] - length], [.0085, .0085, .02], 'seal')
      oval(base, [.012, .034, .07], 'trim')
    }
    function vane(z, y) {
      const a = skin(z, angle(z, y), -.004), b = [a[0] + side * .075, a[1] - .028, z - .02]
      oval(a, [.016, .034, .034], 'trim')
      rod(a, b, .011, 'trim')
      surface([[-.01, .012], [-.085, .03]].map(([dy, dz]) =>
        ring(10, t => [b[0] + .006 * Math.cos(t), b[1] + dy, b[2] + dz + .026 * Math.sin(t)])), 'trim', { closed: true })
    }
    if (side < 0) {
      pitot(-6.78, angle(-6.78, -.13), .15)
      vane(-6.96, -.29)
      oval(skin(-5.11, angle(-5.11, .26), .001), [.006, .021, .021], 'seal')
      // Flush handle in the upper door.
      oval(skin(-4.66, angle(-4.66, -.045), .001), [.007, .026, .1], 'seal')
      rod(skin(-4.74, angle(-4.74, -.045), .008), skin(-4.58, angle(-4.58, -.045), .008), .009, 'chrome')
    } else {
      pitot(-6.73, angle(-6.73, .085), .13)
      pitot(-6.75, angle(-6.75, -.10), .11)
      vane(-6.93, -.19)
      surface([1, 0].map(k => ring(24, t => {
        const f = n => Math.sign(n) * Math.abs(n) ** .55 * k
        const z = -5.34 + .062 * f(Math.cos(t)), y = -.127 + .035 * f(Math.sin(t))
        return skin(z, angle(z, y), .003)
      })), 'seal', { closed: true })
    }
    // Static ports.
    for (const y of [-.02, -.12]) oval(skin(-5.86, angle(-5.86, y), 0), [.003, .013, .013], 'trim')
  }
  // Aerials and service fittings along the roof and keel. Positions come from the
  // photographs. The individual antenna types are not identified.
  const crown = z => at(z)[3], keel = z => at(z)[2]
  for (const [z, width, height, length] of [[-2.36, .115, .034, .31], [-3.32, .045, .028, .06], [-3.57, .045, .028, .06],
    [-4.14, .085, .034, .12], [-4.7, .095, .05, .145], [-.2, .13, .028, .42]]) {
    oval([0, crown(z), z], [width, height, length], 'white')
  }
  for (const [z, length] of [[-6.29, .2], [-4.39, .17]]) oval([0, keel(z), z], [.08, .034, length], 'white')
  // Swept blades, each a tapered aerofoil. Two carry a thin whip that points aft.
  function blade(z, s, height, chord, whip = 0) {
    const y = s > 0 ? crown(z) : keel(z)
    surface([[-.02, 0, 1], [.2, .16, .9], [.95, .78, .52], [1, .86, .34]].map(([u, back, c]) => ring(18, t =>
      [.017 * c * Math.sin(t) * (1.2 + Math.cos(t + Math.PI)), y + s * height * u, z + chord * (.66 * back + c * Math.cos(t) / 2)]
    )), 'white', { closed: true })
    if (whip) rod([0, y + s * height * .97, z + chord * .5], [0, y + s * height * .97, z + chord * .5 + whip], .0075, 'white')
  }
  blade(-.86, 1, .215, .23, .36)
  blade(-2.92, -1, .185, .22, .30)
  for (const z of [-1.43, -1.79]) blade(z, 1, .062, .085)
  for (const z of [-5.55, -4.85, -3.46, -2.06, -1.64]) blade(z, -1, .062, .09)
  oval([0, keel(-1.9), -1.33], [.04, .035, .04], 'dark')
  // Air inlet fairing ahead of the dorsal fin.
  const scoop = stations([[.62, .05, -.02], [.8, .13, .035], [1.2, .17, .058], [2.4, .16, .06], [3.4, .12, .045], [4.1, .05, -.02]])
  surface(range(30, t => {
    const [z, width, height] = scoop(mix(.62, 4.1, t))
    return range(14, u => {
      const a = u * Math.PI, y = crown(z) + height
      return [width * Math.cos(a), y - .14 * (1 - Math.sin(a) ** .8), z]
    })
  }), 'white')
}
