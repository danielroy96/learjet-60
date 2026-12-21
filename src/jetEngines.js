import { range, mix, ring, stations } from './jetMesh.js'

// Exterior proportions of the aft-mounted PW305As. Internal fan geometry is illustrative.
export function engines({ surface, oval, rod }) {
  for (const side of [-1, 1]) {
    const x0 = side * 1.317, y0 = .612
    const point = (z, r, a, dy = 0) => [x0 + r * Math.cos(a), y0 + r * Math.sin(a) + dy, z]
    function loft(seq, material, segments = 48) {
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
    for (const z of [1.79, 2.02, 3.404, 4.24]) {
      loft([z - .006, z + .006].map(z => {
        const [, r, y] = shape(z)
        return [z, r + .003, y]
      }), 'joint')
    }
    // Thrust reverser fairings, tapered exhaust, inner cone and dark annular cavity.
    loft([[4.591, .311, -.065], [4.616, .311, -.065], [4.632, .287, -.065],
      [4.653, .29, -.065], [4.729, .26, -.065], [4.729, .235, -.065]], 'heat')
    loft([[4.73, .235, -.065], [4.597, .243, -.065], [4.59, .004, -.065]], 'carbon')
    loft([[4.61, .132, -.065], [4.758, .104, -.065], [4.918, .048, -.065],
      [4.98, .01, -.065], [4.996, .001, -.065]], 'heat', 24)
    for (const k of [-1, 1]) {
      const shift = .489 * k
      surface([[3.583, .103, .023], [3.981, .16, .07], [4.591, .144, .079],
        [4.896, .107, .052], [5.003, .042, .029], [5.022, .002, .002]].map(([z, h, w]) =>
        ring(16, a => [x0 + shift + w * Math.cos(a), y0 - .055 + h * Math.sin(a), z])
      ), 'wing', { closed: true })
      oval([x0 + shift, y0 - .055, 4.941], [.053, .082, .051], 'trim')
    }
    // Mounting strut between fuselage and inner side of the nacelle.
    surface([[.42, .426, 1.95, 2.175, .124], [1.19, .523, 2.249, 1.633, .123]].map(([x, y, z, chord, h]) =>
      ring(22, a => [side * x, y + h * Math.sin(a), z + chord * (.5 - .5 * Math.cos(a))])
    ), 'underside', { closed: true })
  }
}
