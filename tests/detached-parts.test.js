import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { learjet } from '../src/aircraft.js'

// Rendering regression values in model millimetres. These describe the old
// illustration only. No surveyed fragment dimensions are available.
const panels = [
  [1, [-1059, 2560, 8504.5], [858, 100, 621]],
  [5, [-1822, 2556, 8700], [668, 92, 500]],
  [2, [652, 205, 6500], [548, 368, 950]],
  [7, [625, 153, 7385], [601, 394, 760]],
]
const withinHalfMillimetre = (v, mm) => v.toArray().forEach((n, i) => {
  assert.ok(Math.abs(n * 1000 - mm[i]) <= .501)
})

test('detachable surfaces preserve the parent cutout and release envelope', () => {
  const jet = learjet(() => ({ getContext:() => null }))
  for (const [id, center, size] of panels) {
    const part = jet.userData.fragment(id)
    const origin = jet.userData.origin(id)
    const box = new Box3().setFromObject(part, true)
    withinHalfMillimetre(origin, center)
    withinHalfMillimetre(box.getSize(new Vector3()), size)
    assert.ok(box.getCenter(new Vector3()).length() < 1e-6)
    const installed = part.children.map(panel => {
      const parent = jet.children.find(mesh => mesh.geometry === panel.geometry)
      assert.ok(parent)
      assert.equal(parent.material, panel.material)
      assert.ok(panel.position.clone().add(origin).length() < 1e-6)
      const { position, normal, uv } = panel.geometry.attributes
      assert.equal(position.count, normal.count)
      assert.ok(normal.array.every(Number.isFinite))
      if (panel.material.map) {
        assert.equal(position.count, uv.count)
        assert.ok(uv.array.every(v => v >= 0 && v <= 1))
      }
      return parent
    })
    jet.userData.separate([id])
    assert.deepEqual(jet.children.filter(mesh => !mesh.visible), installed)
    jet.userData.separate([])
    assert.ok(jet.children.every(mesh => mesh.visible))
  }
  for (const id of [3, 4, 6, 8]) assert.equal(jet.userData.fragment(id), null)
})

test('the exterior keeps the published envelope and the cabin windows seen in photographs', () => {
  const jet = learjet(() => ({ getContext:() => null }))
  const size = new Box3().setFromObject(jet, true).getSize(new Vector3())
  assert.ok(Math.abs(size.x - 13.34) < 1e-5 && Math.abs(size.z - 17.9) < 1e-5)
  // The main door on the port side takes the place of the forward window.
  const glass = jet.children.filter(mesh => mesh.material.name === 'glass' || mesh.name === 'glass')
  assert.ok(glass.length)
  const bays = side => {
    const found = new Set(), p = new Vector3()
    for (const mesh of glass) {
      const position = mesh.geometry.attributes.position
      for (let i = 0; i < position.count; i++) {
        p.fromBufferAttribute(position, i).add(mesh.position)
        if (p.x * side > .5 && p.z > -4.6) found.add(Math.round(p.z / .05))
      }
    }
    // Count the runs of occupied 5 cm steps along the cabin.
    return [...found].filter(z => !found.has(z - 1)).length
  }
  assert.deepEqual([bays(-1), bays(1)], [5, 6])
})
