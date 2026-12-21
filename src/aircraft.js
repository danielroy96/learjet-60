import { rad } from './data.js'
import { jetMesh } from './jetMesh.js'
import { fuselage } from './jetFuselage.js'
import { engines } from './jetEngines.js'
import { liftingSurfaces } from './jetSurfaces.js'

// Model space in metres. Nose toward -Z, starboard +X, up +Y.
export function setFlightPose(jet, position, track, pathAngle, bank = 0) {
  jet.position.copy(position)
  jet.scale.setScalar(1 / 1000)
  jet.userData.highlight()
  jet.userData.pose(track, pathAngle, bank)
}

export function learjet(canvas = () => document.createElement('canvas')) {
  const mesh = jetMesh()
  fuselage(mesh, canvas)
  engines(mesh)
  liftingSurfaces(mesh, canvas)
  const jet = mesh.finishModel()
  jet.userData.pose = (track, angle, bank = 0) => {
    jet.rotation.set(angle * rad, -track * rad, -bank * rad, 'YXZ')
  }
  return jet
}
