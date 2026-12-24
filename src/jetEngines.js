import { clamp, range, mix, ring, stations } from './jetMesh.js'

// Exterior proportions of the aft-mounted PW305As. Internal fan geometry is illustrative.
export function engines({ surface, oval, rod }) {
  for (const side of [-1, 1]) {
    const x0 = side * 1.317, y0 = .612
    const point = (z, r, a, dy = 0) => [x0 + r * Math.cos(a), y0 + r * Math.sin(a) + dy, z]
    function loft(seq, material, segments = 64) {
      surface(seq.map(([z, r, dy]) => ring(segments, a => point(z, r, a, dy))), material, { closed: true })
    }
    // A smoothly rolled metal inlet rim, dark intake throat and spinner.
    loft([[1.736, .421], [1.632, .43], [1.583, .448], [1.566, .465], [1.562, .487],
      [1.572, .505], [1.594, .524], [1.647, .542], [1.768, .559]], 'chrome')
    loft([[1.736, .421], [1.821, .42], [2.01, .413]], 'dark')
    loft([[2.025, .422], [2.025, .002]], 'carbon')
    loft([[1.763, .002], [1.802, .042], [1.889, .081], [2, .107]], 'trim', 24)
    loft([[1.757, .002], [1.778, .025]], 'chrome', 20)
    for (let j = 0; j < 27; j++) {
      const r = j / 27 * 2 * Math.PI
      surface(range(4, u => range(2, t => {
        const a = r + .301 * u - (.175 + .038 * u) * t
        return point(1.907 + .101 * t + .032 * (u - .5) ** 2, mix(.087, .42, u), a)
      })), 'fan')
      rod(point(1.925, .102, r), point(1.924, .414, r + .303), .0027, 'chrome')
    }
    const shape = stations([
      [1.768, .559, 0], [1.965, .581, -.009], [2.421, .597, -.022], [2.893, .575, -.033],
      [3.338, .536, -.038], [3.94, .477, -.045], [4.301, .407, -.053], [4.599, .307, -.065]
    ])
    loft(range(30, t => shape(mix(1.768, 4.599, t))), 'white')
    for (const z of [2.02, 3.404]) {
      loft([z - .0035, z + .0035].map(z => {
        const [, r, y] = shape(z)
        return [z, r + .002, y]
      }), 'joint')
    }
    // The gold and upper black stripes continue along the outboard side.
    function stripe(rows, material) {
      const edges = stations(rows)
      surface(range(48, t => {
        const [z, y, width] = edges(mix(rows[0][0], rows.at(-1)[0], t)), [, r, dy] = shape(z)
        return range(3, u => {
          const below = Math.asin(clamp((y0 + dy - y - (u - .5) * width) / r))
          return point(z, r + .0025, side > 0 ? -below : Math.PI + below, dy)
        })
      }), material)
    }
    stripe([[1.775, .328, .025], [2.2, .34, .025], [2.9, .385, .025], [3.7, .437, .025], [3.95, .45, .025]], 'gold')
    stripe([[1.775, .127, .03], [2.3, .172, .03], [3, .222, .03], [3.7, .278, .028], [4.2, .33, .006]], 'black')
    // Thrust reverser fairings, tapered exhaust, inner cone and dark annular cavity.
    loft([[4.585, .3125, -.0645], [4.592, .313, -.065], [4.6, .309, -.065], [4.65, .291, -.065],
      [4.7, .271, -.065], [4.725, .259, -.065], [4.731, .251, -.065], [4.727, .243, -.065], [4.70, .238, -.065]], 'heat')
    loft([[4.70, .238, -.065], [4.597, .243, -.065], [4.59, .004, -.065]], 'carbon')
    loft([[4.61, .132, -.065], [4.758, .104, -.065], [4.918, .048, -.065],
      [4.98, .01, -.065], [4.996, .001, -.065]], 'heat', 24)
    // Each fairing carries on the side of the nacelle and ends in a blunt, rounded tip.
    const beam = stations([[3.45, .30, .08, .16], [3.75, .393, .096, .2], [4.05, .419, .094, .197], [4.3, .42, .086, .178], [4.6, .415, .076, .15],
      [4.88, .411, .066, .122], [4.965, .41, .058, .108], [5.005, .41, .043, .084], [5.02, .41, .022, .045], [5.023, .41, .001, .002]])
    // Round where it leaves the nacelle, then squarer towards the tip.
    const power = z => mix(1, .74, clamp((z - 3.75) / .5))
    const soft = (v, z) => Math.sign(v) * Math.abs(v) ** power(z)
    const along = [...range(28, t => mix(3.45, 4.88, t)), 4.93, 4.965, 4.988, 5.005, 5.014, 5.02, 5.023]
    for (const k of [-1, 1]) {
      const outer = k * side > 0
      surface(along.map(z => {
        const [, shift, width, height] = beam(z)
        return ring(32, a => [x0 + k * (shift + width * soft(Math.cos(a), z)), y0 - .045 + height * soft(Math.sin(a), z), z])
      }), 'white', { closed: true })
      if (outer) surface(range(24, t => {
        const z = mix(3.74, 4.985, t), [, shift, width, height] = beam(z)
        return range(2, u => {
          const y = mix(.438, .505, t) + (u - .5) * .025, q = clamp(Math.abs(y - y0 + .045) / height) ** (1 / power(z))
          return [x0 + k * (shift + width * Math.sqrt(1 - q * q) ** power(z) + .0025), y, z]
        })
      }), 'gold')
    }
    // Mounting strut between fuselage and inner side of the nacelle.
    surface([[.42, .426, 1.95, 2.175, .124], [1.19, .523, 2.249, 1.633, .123]].map(([x, y, z, chord, h]) =>
      ring(22, a => [side * x, y + h * Math.sin(a), z + chord * (.5 - .5 * Math.cos(a))])
    ), 'underside', { closed: true })
  }
}
