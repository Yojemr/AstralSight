import { AstroTime, Rotation_EQJ_ECT, Vector, VectorObserver } from 'astronomy-engine'
import { auKm } from './physicalScale.js'
import { fromEquatorial } from './satellites.js'

// NASA OEM tabulates EME2000 position (km) and velocity (km/s) at UTC epochs.
export function interpolateStation(states, ms) {
  if (!states?.length || ms < states[0][0] || ms > states.at(-1)[0]) return null
  const i = states.findIndex(row => row[0] >= ms)
  if (i < 0) return null
  const end = states[i]
  if (end[0] === ms) return end.slice(1, 4)
  const start = states[i - 1]
  const seconds = (end[0] - start[0]) / 1000
  if (seconds <= 0 || seconds > 300) return null
  const t = (ms - start[0]) / (1000 * seconds)
  const u = 1 - t
  return [1, 2, 3].map(k => u * u * ((1 + 2 * t) * start[k] + t * seconds * start[k + 3]) +
    t * t * ((1 + 2 * u) * end[k] - u * seconds * end[k + 3]))
}

export function stationPosition(orbit, ms) {
  const xyz = interpolateStation(orbit?.states, ms)
  if (!xyz) return null
  const time = new AstroTime(new Date(ms))
  const observer = VectorObserver(new Vector(...xyz.map(km => km / auKm), time), false)
  return {
    ...fromEquatorial(xyz, time, Rotation_EQJ_ECT(time)),
    id: 'iss', name: 'EEI', latitude: observer.latitude, longitude: observer.longitude,
    altitude: observer.height / 1000, km: Math.hypot(...xyz), issued: orbit.issued,
  }
}

export function stationTrack(orbit, ms) {
  const matrix = Rotation_EQJ_ECT(new Date(ms))
  const time = new AstroTime(new Date(ms))
  const points = []
  for (let i = -93; i <= 93; i++) {
    const p = interpolateStation(orbit?.states, ms + i * 30000)
    if (p) points.push(fromEquatorial(p, time, matrix))
  }
  return { id: 'iss', points }
}
