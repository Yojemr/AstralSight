import { AstroTime, JupiterMoons, RotateVector, Rotation_EQJ_ECT, Vector } from 'astronomy-engine'
import data from './moonFits.json' with { type: 'json' }
import { auKm } from './physicalScale.js'

const rad = Math.PI / 180
const cycle = Math.PI * 2
const { sin, cos } = Math

// Name, display name, JPL mean radius in km, optional Galilean semimajor axis in km.
const systems = {
  marte: [['Phobos', 'Fobos', 11.08], ['Deimos', 'Deimos', 6.2]],
  jupiter: [
    ['io', 'Ío', 1821.49, 421800], ['europa', 'Europa', 1560.8, 671100],
    ['ganymede', 'Ganímedes', 2631.2, 1070400], ['callisto', 'Calisto', 2410.3, 1882700],
  ],
  saturno: [
    ['Mimas', 'Mimas', 198.2], ['Enceladus', 'Encélado', 252.1], ['Tethys', 'Tetis', 531.1],
    ['Dione', 'Dione', 561.4], ['Rhea', 'Rea', 763.5], ['Titan', 'Titán', 2574.76], ['Iapetus', 'Jápeto', 734.3],
  ],
  urano: [
    ['Miranda', 'Miranda', 235.8], ['Ariel', 'Ariel', 578.9], ['Umbriel', 'Umbriel', 584.7],
    ['Titania', 'Titania', 788.9], ['Oberon', 'Oberón', 761.4],
  ],
  neptuno: [['Triton', 'Tritón', 1352.6]],
}

export const moons = Object.fromEntries(Object.entries(systems).map(([planet, entries]) =>
  [planet, entries.map(([id, name, radius, distance]) => ({
    id, name, radius, distance: distance ?? data.fits[id].a,
  }))]))

function rotateZ([x, y, z], angle) {
  return [x * cos(angle) - y * sin(angle), x * sin(angle) + y * cos(angle), z]
}

function rotateX([x, y, z], angle) {
  return [x, y * cos(angle) - z * sin(angle), y * sin(angle) + z * cos(angle)]
}

// Perturbed Kepler ellipse in the satellite's Laplace plane, transformed into EQJ.
function fittedVector(fit, tt) {
  const node = rad * (fit.node0 + tt * fit.nodeRate)
  const peri = rad * (fit.peri0 + tt * fit.periRate)
  const solar = rad * fit.NP * tt
  const correction = { L: 0, R: 0, Z: 0 }
  for (const [kind, period, a, b] of fit.terms ?? []) {
    const phase = cycle * tt / period
    correction[kind] += a * cos(phase) + b * sin(phase)
  }
  const drift = [solar, 2 * solar, node].reduce((sum, angle, i) =>
    sum + fit.lon[i * 2] * cos(angle) + fit.lon[i * 2 + 1] * sin(angle), 0)
  const longitude = fit.L0 + tt * (fit.n + .5 * tt * fit.ndot) + correction.L + drift
  const mean = (longitude * rad - peri) % cycle
  let eccentric = mean
  for (let i = 0; i < 8; i++) eccentric = mean + fit.e * sin(eccentric)
  const a = fit.a * (1 + correction.R)
  const x = a * (cos(eccentric) - fit.e)
  const y = a * Math.sqrt(1 - fit.e ** 2) * sin(eccentric)
  const orbital = rotateZ([x, y, Math.hypot(x, y) * rad * correction.Z], peri - node)
  const laplace = rotateZ(rotateX(orbital, rad * fit.i), node)
  return rotateZ(rotateX(laplace, rad * (90 - fit.poleDec)), rad * (90 + fit.poleRA))
}

export function fromEquatorial(xyz, time, matrix) {
  const vector = new Vector(...xyz, time)
  const { x, y, z } = RotateVector(matrix, vector)
  return { x, y: -y, z }
}

export function moonPositions(planet, ms) {
  if (!moons[planet]) return []
  const time = new AstroTime(new Date(ms))
  const rotation = Rotation_EQJ_ECT(time)
  const galilean = planet === 'jupiter' && JupiterMoons(time)
  return moons[planet].map(moon => {
    const v = galilean && galilean[moon.id]
    const xyz = v ? [v.x * auKm, v.y * auKm, v.z * auKm] : fittedVector(data.fits[moon.id], time.tt)
    return { ...moon, ...fromEquatorial(xyz, time, rotation), km: Math.hypot(...xyz) }
  })
}

export function moonTracks(planet, ms) {
  if (!moons[planet]) return []
  const before = moonPositions(planet, ms - 30000)
  const after = moonPositions(planet, ms + 30000)
  return moonPositions(planet, ms).map((moon, i) => {
    const u = [moon.x, moon.y, moon.z].map(n => n / moon.km)
    const v = ['x', 'y', 'z'].map(key => after[i][key] - before[i][key])
    const radial = v.reduce((sum, n, k) => sum + n * u[k], 0)
    const tangent = v.map((n, k) => n - radial * u[k])
    const norm = Math.hypot(...tangent)
    const points = Array.from({ length: 129 }, (_, step) => {
      const angle = cycle * step / 128
      const position = k => moon.km * (cos(angle) * u[k] + sin(angle) * tangent[k] / norm)
      return { x: position(0), y: position(1), z: position(2) }
    })
    return { ...moon, points }
  })
}
