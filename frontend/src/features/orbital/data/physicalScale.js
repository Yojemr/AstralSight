import { Body, GeoMoon, HelioVector, Observer, ObserverVector, PlanetOrbitalPeriod, RotateVector, RotationAxis, Rotation_EQJ_ECT, Vector } from 'astronomy-engine'
import { diametersKm } from '../../explorer/data/bodyDiameters.js'
import { day, planets } from './orbits.js'

export const auKm = 149597870.7
export const targets = ['sol', ...planets.map(p => p.id), 'luna']
export const views = { system: 65 * auKm, inner: 3.7 * auKm, pair: 940000 }
const origin = { x: 0, y: 0, z: 0 }

function coordinates(rotation, vector) {
  const { x, y, z } = RotateVector(rotation, vector)
  return { x: x * auKm, y: -y * auKm, z: z * auKm }
}

export function solarPositions(ms) {
  const date = new Date(ms)
  const rotation = Rotation_EQJ_ECT(date)
  const points = { sol: origin }
  for (const { id, body } of planets) {
    points[id] = coordinates(rotation, HelioVector(body, date))
  }
  const moon = coordinates(rotation, GeoMoon(date))
  points.luna = {
    x: points.tierra.x + moon.x,
    y: points.tierra.y + moon.y,
    z: points.tierra.z + moon.z,
  }
  return points
}

export function realLighting(id, points, ms) {
  const date = new Date(ms)
  const matrix = Rotation_EQJ_ECT(date)
  const body = id === 'sol' ? Body.Sun : id === 'luna' ? Body.Moon : planets.find(p => p.id === id).body
  const { north, spin, ra } = RotationAxis(body, date)
  const pole = RotateVector(matrix, north)
  const angle = ra * Math.PI / 12
  const equator = id === 'tierra'
    ? ObserverVector(date, new Observer(0, 0, 0), false)
    : new Vector(-Math.sin(angle), Math.cos(angle), 0, north.t)
  const prime = RotateVector(matrix, equator)
  const p = points[id]
  const distance = Math.hypot(p.x, p.y, p.z) || 1
  return {
    x: -p.x / distance, y: -p.y / distance, z: -p.z / distance,
    pole: [pole.x, pole.y, pole.z], prime: [prime.x, prime.y, prime.z],
    angle: id === 'tierra' ? 0 : (spin % 360) * Math.PI / 180,
  }
}

export function separation(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
}

export function framing(id) {
  const anchor = id === 'pair' ? 'tierra' : id in views ? 'sol' : id
  return { id, anchor, span: views[id] ?? diametersKm[id] * (id === 'saturno' ? 3.15 : 1.7), dx: 0, dy: 0 }
}

export function projectSystem(points, view, width, height) {
  const scale = Math.min(width, height) / view.span
  const center = points[view.anchor]
  const bodies = targets.map(id => ({
    id, diameter: diametersKm[id] * scale,
    x: width / 2 + (points[id].x - center.x - view.dx) * scale,
    y: height / 2 + (points[id].y - center.y - view.dy) * scale,
  }))
  return { scale, bodies }
}

export function unproject(points, view, width, height, x, y) {
  const scale = Math.min(width, height) / view.span
  if (!scale) return null
  const center = points[view.anchor]
  return {
    x: center.x + view.dx + (x - width / 2) / scale,
    y: -(center.y + view.dy + (y - height / 2) / scale),
  }
}

export function virtualAngle(x, y) {
  if (Math.hypot(x, y) < 0.001) return null
  return (Math.atan2(-y, x) * 180 / Math.PI + 360) % 360
}

export function minimumSpan(id) {
  return Math.max(1400, (diametersKm[id] ?? 12000) * 0.5)
}

export function zoomCamera(view, factor, offsetX, offsetY, dimension) {
  const span = Math.max(minimumSpan(view.id), Math.min(views.system, view.span * factor))
  const delta = (view.span - span) / dimension
  return { ...view, span, dx: view.dx + offsetX * delta, dy: view.dy + offsetY * delta }
}

export function scaleBar(scale) {
  const maximum = 112 / scale
  const unit = 10 ** Math.floor(Math.log10(maximum))
  const km = [5, 2, 1].find(n => n * unit <= maximum) * unit
  return { km, pixels: km * scale }
}

// A common ecliptic frame keeps each sampled trajectory in the same projection.
export function sampleTracks(epoch) {
  const rotation = Rotation_EQJ_ECT(new Date(epoch))
  return [...planets, { id: 'luna', body: Body.Moon }].map(({ id, body }) => {
    const lunar = id === 'luna'
    const period = lunar ? 27.32166 : PlanetOrbitalPeriod(body)
    const points = Array.from({ length: 361 }, (_, i) => {
      const date = new Date(epoch + (i - 180) * period * day / 360)
      return coordinates(rotation, lunar ? GeoMoon(date) : HelioVector(body, date))
    })
    return { id, points, radius: Math.max(...points.map(p => Math.hypot(p.x, p.y))) }
  })
}

const ease = t => t * t * (3 - 2 * t)

export function cameraFrame(start, end, points, progress) {
  if (progress >= 1) return end
  if (progress <= 0) return start
  const dx = points[start.anchor].x - points[end.anchor].x + start.dx - end.dx
  const dy = points[start.anchor].y - points[end.anchor].y + start.dy - end.dy
  const travel = Math.hypot(dx, dy)
  // Pull back before travelling between distant bodies. Pan at the wider scale.
  const wide = Math.max(start.span, end.span, travel * 1.5)
  const out = Math.log(wide / start.span)
  const back = Math.log(wide / end.span)
  const pan = travel / wide * (1 + (out + back) / 2)
  const step = progress * (out + pan + back)
  const remaining = step < out ? out * (1 - ease(step / out))
    : step <= out + pan ? 0 : back * ease((step - out - pan) / back)
  const offset = pan ? 1 - ease(Math.min(1, Math.max(0, (step - out) / pan))) : 0
  return { ...end, span: wide * Math.exp(-remaining), dx: end.dx + offset * dx, dy: end.dy + offset * dy }
}
