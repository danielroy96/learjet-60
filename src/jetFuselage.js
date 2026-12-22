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

// Both the exterior and the pilot-eye view use this same curved opening.
function windshieldParameters(u,v){
 const lower=-6.923+1.278*(1-Math.cos(u*half))
 const upper=-6.176+.642*(1-Math.cos(u*half))
 const sill=mix(1.552-u*1.285,angle(lower,.205-.018*Math.sin(u*Math.PI)+.023*u),clamp(2.8*u))
 return [mix(lower,upper,v),mix(sill,mix(1.552,.696,u),v)]
}
function sideWindowParameters(u,v){
 return [mix(mix(-5.614,-5.50,v),mix(-5.203,-5.177,v),u),mix(.244+.037*u,.680-.053*u,v)]
}
export function cockpitSurface(side,u,v,quarter=false,offset=0){
 return point(side,...(quarter?sideWindowParameters:windshieldParameters)(u,v),offset)
}

function paint(canvas, side) {
  const sheet = canvas()
  const w = sheet.width = 2048, h = sheet.height = 384
  const c = sheet.getContext('2d')
  if (!c?.beginPath) return finish(0xe6ebee)
  c.fillStyle = '#dde2e6'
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
  const ribbon = stations([
    [-8.36, -.69, -1.5], [-7.8, -.58, -1.5], [-6.25, -.49, -1.5],
    [-4.7, -.41, -1.1], [-3.4, -.323, -.596], [-1.6, -.222, -.393],
    [.12, -.17, -.344], [1.51, -.145, -.40], [3.24, -.064, -.425],
    [4.63, .01, -.32], [5.62, .165, .051], [6.35, .274, .23], [6.6, .32, .317]
  ])
  band(-8.36, 6.6, z => ribbon(z)[1], z => ribbon(z)[2], '#071424')
  const trim = z => ribbon(z)[1] + .084 * clamp((z + 6.7) * .45)
  band(-6.7, 5.62, z => trim(z) + .019, z => trim(z), '#c99450')
  const bottom = z => ribbon(z)[2] - Math.min(.052, Math.max(0, (z + 3.7) * .038))
  band(-3.68, 5.76, bottom, z => bottom(z) - Math.max(0, Math.min(.072, (z + 3.68) * .042)), '#0a1727')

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
    curve(ring(72, t => [z + width * s(Math.cos(t)), a + height * s(Math.sin(t))]), color, line, true)
  }
  for (const z of [-8.36, -7.78, -5.04, 1.61, 3.23, 5.43, 7.77]) {
    curve([[z, -half], [z, half]], z === -8.36 ? '#8d979f' : '#35495a33', z === -8.36 ? 1.52 : .78)
  }
  // Stowed nose gear doors and forward avionics seam.
  curve([[-7.343, -half], [-7.343, -1.305], [-7.246, -1.232],
    [-6.152, -1.276], [-6.106, -1.365], [-6.106, -half]], '#718096', 1.2)
  curve([[-7.343, -half + .004], [-6.106, -half + .004]], '#949da6', .97)
  if (side < 0) {
    // Two-part forward cabin door with embedded first window.
    const door = -4.47
    frame(door, -.25, .335, 1.026, .15, '#dbe2e8', 7)
    frame(door, -.25, .335, 1.026, .15, '#53606d', 1.5)
    curve([[door - .33, -.17], [door + .33, -.17]], '#687681', 1.2)
    frame(door, -.403, .184, .093, .5, '#e0e4e7', 4.2)
    frame(door, -.403, .181, .09, .5, '#5e6a75', 1.1)
    frame(-7.37, -.45, .36, .49, .28, '#52616b70', 1.13)
    frame(3.28, -.25, .32, .35, .24, '#53606d99', 1.15)
  } else {
    frame(-.72, .156, .36, .569, .26, '#87919d', 1.38)
    frame(-.72, -.13, .113, .034, .43, '#354451', 1)
  }
  // A subtle occlusion gradient where the engines, wings and pylons meet the body.
  for (const [z, a, sz, sa] of [[2.77, .64, 225, 89], [1, -.62, 318, 85], [5.99, .32, 140, 55]]) {
    c.save()
    c.translate(x(z), h * (.5 - a / Math.PI))
    c.scale(sz, sa)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, '#18314472')
    g.addColorStop(1, '#18314400')
    c.fillStyle = g
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  return finish(0xffffff, .115, .29, { map: textured(sheet) })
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
    // Wrap both main windshield panes around the compound nose curvature.
    function glass(pane, divisions) {
      for (const [uGap, vGap, depth, mat] of [[0, 0, .006, 'trim'], [.018, .042, .011, 'seal'], [.036, .079, .016, 'glass']]) {
        surface(range(divisions, a => range(10, b => {
          const corner = Math.max(0, Math.abs(2 * b - 1) - .68) ** 2
          const u = mix(uGap + corner * .24, 1 - uGap - corner * .24, a)
          const v = mix(vGap, 1 - vGap, b)
          return skin(...pane(u, v), depth)
        })), mat)
      }
    }
    glass(windshieldParameters,40)
    glass(sideWindowParameters,12)
    // Passenger windows, metal surrounds and rubber seals.
    for (let k = 0; k < 6; k++) {
      const z = -4.47 + k * .746
      const ss = n => Math.sign(n) * Math.abs(n) ** .66
      const outline = (rx, ry, d) => ring(32, a => {
        const x = z + rx * ss(Math.cos(a)), y = .226 + ry * ss(Math.sin(a))
        return skin(x, angle(x, y), d)
      })
      const edge = outline(.171, .222, .004), band = outline(.154, .205, .014)
      const seal = outline(.14, .19, .017), center = outline(0, 0, .019)
      surface([edge, band], 'chrome', { closed: true })
      surface([band, seal], 'seal', { closed: true })
      surface([seal, outline(.073, .102, .021), center], 'glass', { closed: true })
    }
    // Static ports and probe below the windscreen.
    const mount = skin(-6.412, -.137, .002)
    const tip = [mount[0] + side * .09, mount[1] - .138, -6.44]
    oval(mount, [.024, .031, .08], 'trim')
    rod(mount, tip, .021, 'chrome')
    rod(tip, [tip[0], tip[1], -6.644], .016, 'chrome')
    oval(skin(-6.057, -.047, .006), [.021, .036, .076], 'seal')
    oval(skin(-6.057, -.047, .019), [.012, .025, .063], 'trim')
    oval(skin(-5.45, -.505, .004), [.014, .022, .041], 'joint')
    if (side < 0) {
      const a = skin(-4.62, -.403, .021), b = skin(-4.33, -.403, .021)
      rod(a, b, .024, 'chrome')
    }
  }
  // Low-profile aerials. Their individual antenna types are not identified.
  for (const [z, a, r, h] of [[-2.17, .981, .218, .036], [-.013, .974, .126, .038], [1.39, .995, .185, .055]]) {
    oval([0, a, z], [.103, h, r], 'white')
  }
  for (const [z, y, s] of [[-3.97, .973, 1], [-2.11, -.955, -1], [2.41, -.725, -1]]) {
    surface([[z, y, .217], [z + .124, y + s * .201, .073]].map(([a,b,w]) =>
      ring(12, t => [.019 * Math.sin(t), b, a + w * Math.cos(t) / 2])
    ), 'white', {closed: true})
  }
  oval([0, 1.002, .609], [.041, .041, .052], 'red')
}
