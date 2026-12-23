import { Body, EclipticLongitude, RotationAxis } from 'astronomy-engine'

export const planets = [
  { id: 'mercurio', body: Body.Mercury, size: 47 },
  { id: 'venus', body: Body.Venus, size: 41 },
  { id: 'tierra', body: Body.Earth, size: 40 },
  { id: 'marte', body: Body.Mars, size: 46 },
  { id: 'jupiter', body: Body.Jupiter, size: 100 },
  { id: 'saturno', body: Body.Saturn, size: 132 },
  { id: 'urano', body: Body.Uranus, size: 65 },
  { id: 'neptuno', body: Body.Neptune, size: 56 },
]

const bodies = new Map([...planets.map(p => [p.id, p.body]), ['sol', Body.Sun], ['luna', Body.Moon]])

export function turns(id, start, instant) {
  const body = bodies.get(id)
  return (RotationAxis(body, new Date(instant)).spin - RotationAxis(body, new Date(start)).spin) / 360
}

// The same time factor for every body preserves relative rates in long animations.
export function displayTurns(id, trip, instant, smooth) {
  const count = turns(id, trip.start, instant)
  if (!smooth || id === 'luna') return count
  const fastest = Math.abs(turns('jupiter', trip.start, trip.end))
  return count / Math.max(1, fastest / (trip.duration / 2000))
}

export const periods = [
  { label: '1 día', days: 1, seconds: 5 },
  { label: '1 mes', months: 1, seconds: 10 },
  { label: '1 año', months: 12, seconds: 20 },
  { label: '10 años', months: 120, seconds: 40 },
  { label: '50 años', months: 600, seconds: 60 },
  { label: '100 años', months: 1200, seconds: 90 },
]

export const day = 86400000
export const zone = 'America/Bogota'
const colombiaOffset = -5 * 3600000
const date = new Intl.DateTimeFormat('es-CO', { timeZone: zone, day: 'numeric', month: 'short', year: 'numeric' })
const clock = new Intl.DateTimeFormat('es-CO', { timeZone: zone, timeStyle: 'medium', hourCycle: 'h23' })

export function dateLabel(ms) {
  return date.format(ms)
}

export function timeLabel(ms) {
  return clock.format(ms)
}

export function shiftDate(ms, period, sign) {
  if (period.days) return ms + sign * period.days * day
  const shifted = new Date(ms + colombiaOffset)
  const original = shifted.getUTCDate()
  shifted.setUTCMonth(shifted.getUTCMonth() + period.months * sign, 1)
  const last = new Date(Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth() + 1, 0)).getUTCDate()
  shifted.setUTCDate(Math.min(original, last))
  return shifted.getTime() - colombiaOffset
}

export function position(planet, instant) {
  const longitude = EclipticLongitude(planet.body, instant)
  const angle = longitude * Math.PI / 180
  return { longitude, x: Math.cos(angle), y: -Math.sin(angle) }
}

export function interpolate(trip, fraction) {
  return Math.round(trip.start + (trip.end - trip.start) * Math.max(0, Math.min(1, fraction)))
}
