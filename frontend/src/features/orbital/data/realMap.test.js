import test from 'node:test'
import assert from 'node:assert/strict'
import { AstroTime, Rotation_EQJ_ECT } from 'astronomy-engine'
import { isOcculted, splitTrack } from './orbitalDepth.js'
import { diametersKm } from '../../explorer/data/bodyDiameters.js'
import { readOrbit } from '../../../../../backend/src/station.js'
import { framing, minimumSpan, realLighting, solarPositions, targets, zoomCamera } from './physicalScale.js'
import { fromEquatorial, moons, moonPositions, moonTracks } from './satellites.js'
import { interpolateStation, stationPosition } from './station.js'

const instant = Date.parse('2026-12-22T00:00:00Z')

test('la luz del mapa apunta al Sol en tres dimensiones y el eje es unitario', () => {
  const positions = solarPositions(instant)
  for (const id of targets) {
    const light = realLighting(id, positions, instant)
    assert.ok(Math.abs(Math.hypot(...light.pole) - 1) < 1e-8)
    if (id === 'sol') continue
    const p = positions[id]
    const dot = p.x * light.x + p.y * light.y + p.z * light.z
    assert.ok(Math.abs(dot / Math.hypot(p.x, p.y, p.z) + 1) < 1e-10, id)
  }
})

test('el zoom máximo se adapta al diámetro de cada cuerpo', () => {
  for (const id of targets) {
    const start = framing(id)
    const zoom = zoomCamera(start, .00001, 0, 0, 420)
    assert.equal(zoom.span, minimumSpan(id))
    assert.ok(zoom.span < start.span && zoom.span > 0)
  }
})

// NASA/JPL Horizons, geometric planetocentric vectors, ICRF, km, 2026-12-22 00:00 UTC.
test('las posiciones de cinco sistemas de lunas concuerdan con Horizons', () => {
  const time = new AstroTime(new Date(instant))
  const rotation = Rotation_EQJ_ECT(time)
  const references = [
    ['marte', 'Phobos', [5525, -5163, -5512], 25],
    ['jupiter', 'io', [-368042, -184831, -94084], 100],
    ['saturno', 'Titan', [238462, 1192984, -101132], 600],
    ['urano', 'Titania', [282601, -146365, 298436], 100],
    ['neptuno', 'Triton', [292058, 201352, 3404], 160],
  ]
  for (const [id, name, reference, tolerance] of references) {
    const moon = moonPositions(id, instant).find(item => item.id === name)
    const p = fromEquatorial(reference, time, rotation)
    assert.ok(Math.hypot(p.x - moon.x, p.y - moon.y, p.z - moon.z) < tolerance, name)
  }
})

test('las 19 lunas nuevas quedan sobre sus trazados y conservan distancias plausibles', () => {
  assert.equal(Object.values(moons).flat().length, 19)
  for (const id of Object.keys(moons)) {
    for (const moon of moonTracks(id, instant)) {
      assert.ok(Math.abs(moon.km / moon.distance - 1) < .05, moon.id)
      for (const p of [moon.points[0], moon.points.at(-1)]) {
        assert.ok(Math.hypot(p.x - moon.x, p.y - moon.y, p.z - moon.z) < .00001, moon.id)
      }
    }
  }
})

test('los arcos se unen en el plano de la cámara y mantienen el espaciado de la línea', () => {
  const a = { x: 0, y: 0, z: -1 }
  const b = { x: 6, y: 8, z: 3 }
  const c = { x: 9, y: 12, z: 0 }
  const d = { x: 12, y: 16, z: -2 }
  const cross = { x: 1.5, y: 2, z: 0 }
  assert.deepEqual(splitTrack([a, b, c, d]), [
    { front: false, offset: 0, points: [a, cross] },
    { front: true, offset: 2.5, points: [cross, b, c] },
    { front: false, offset: 15, points: [c, d] },
  ])
  assert.deepEqual(splitTrack([]), [])
  assert.deepEqual(splitTrack([a]), [])
})

test('solo desaparecen los marcadores detrás del disco, a cualquier escala', () => {
  for (const scale of [0.001, 1, 8]) {
    const radius = 5 * scale
    assert.ok(isOcculted({ x: 3 * scale, y: 0, z: -8 * scale }, radius))
    assert.ok(!isOcculted({ x: 3 * scale, y: 0, z: 8 * scale }, radius))
    assert.ok(!isOcculted({ x: 0, y: 6 * scale, z: -8 * scale }, radius))
    assert.ok(!isOcculted({ x: radius, y: 0, z: -8 * scale }, radius))
  }
})

test('Miranda cruza por delante y por detrás de Urano sin interrumpir la órbita', () => {
  const { points } = moonTracks('urano', instant).find(track => track.id === 'Miranda')
  const radius = diametersKm.urano / 2
  const segments = splitTrack(points)
  for (const front of [true, false]) {
    const crossing = segments.filter(s => s.front === front).flatMap(s => s.points)
      .filter(p => Math.hypot(p.x, p.y) < radius)
    assert.ok(crossing.length > 0)
    assert.ok(crossing.every(p => isOcculted(p, radius) === !front))
  }
  for (let i = 1; i < segments.length; i++) {
    assert.deepEqual(segments[i - 1].points.at(-1), segments[i].points[0])
  }
})

const fixture = `CREATION_DATE = 2026-12-18T16:54:39.482
OBJECT_ID = 1998-067-A
REF_FRAME = EME2000
TIME_SYSTEM = UTC
2026-12-22T22:00:00.000 4190.880441926840 1419.178596957140 -5166.573299899520 -0.63835238633764 7.46661430308317 1.52866932037949
2026-12-22T22:04:00.000 3887.985537873040 3138.196395296930 -4616.788274085710 -1.87056432233632 6.77149797703863 3.02512136082372`

test('la EEI interpola estados de la NASA en UTC y descarta intervalos inválidos', () => {
  const orbit = readOrbit(fixture)
  const [a, b] = orbit.states
  assert.deepEqual(interpolateStation(orbit.states, a[0]), a.slice(1, 4))
  assert.deepEqual(interpolateStation(orbit.states, b[0]), b.slice(1, 4))
  const location = stationPosition(orbit, a[0] + 120000)
  assert.ok(location.altitude > 380 && location.altitude < 460)
  assert.ok(Math.abs(location.latitude) < 52)
  assert.ok(Math.abs(location.longitude) <= 180)
  assert.equal(stationPosition(orbit, a[0] - 1), null)
  assert.equal(stationPosition(orbit, b[0] + 1), null)
  assert.equal(interpolateStation([a, [b[0] + 600000, ...b.slice(1)]], b[0]), null)
  assert.throws(() => readOrbit(fixture.replace('EME2000', 'TEME')))
  assert.throws(() => readOrbit(fixture.replace('1998-067-A', 'invalid')))
})
