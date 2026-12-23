import test from 'node:test'
import assert from 'node:assert/strict'
import { EclipticGeoMoon, HelioDistance } from 'astronomy-engine'
import { unproject, virtualAngle, auKm, cameraFrame, framing, projectSystem, sampleTracks, scaleBar, separation, solarPositions, zoomCamera } from './physicalScale.js'
import { calendar } from './calendar.js'
import { day, displayTurns, turns, interpolate, periods, planets, position, shiftDate } from './orbits.js'

const start = Date.parse('2026-12-21T00:00:00Z')
const events = calendar(start)

test('el giro sideral respeta el sentido del eje y el periodo de cada planeta', () => {
  const rates = {
    mercurio: 0.01705, venus: -0.004115, tierra: 1.002738, marte: 0.9747,
    jupiter: 2.41816, saturno: 2.25221, urano: -1.3921, neptuno: 1.5032,
  }
  for (const { id } of planets) {
    const delta = turns(id, start, start + day)
    assert.ok(Math.abs(delta - rates[id]) < 0.0002, id)
    assert.equal(turns(id, start, start), 0)
    assert.equal(turns(id, start + day, start), -delta)
  }
  assert.ok(Math.abs(turns('luna', start, start + 27.32166 * day) - 1) < 0.005)
  assert.ok(Math.abs(turns('tierra', start, start + 365 * day) - 365.9993) < 0.0001)
})

test('la rotación suavizada conserva las proporciones al buscar, pausar y viajar al pasado', () => {
  const daily = { start, end: start + day, duration: 5000 }
  assert.equal(displayTurns('tierra', daily, daily.end, true), turns('tierra', start, daily.end))
  for (const direction of [1, -1]) {
    const trip = { start, end: shiftDate(start, periods[5], direction), duration: 90000 }
    const date = interpolate(trip, .35)
    const spin = id => displayTurns(id, trip, date, true)
    assert.equal(displayTurns('tierra', trip, date, false), turns('tierra', start, date))
    assert.equal(displayTurns('tierra', trip, start, true), 0)
    assert.ok(Math.abs(spin('tierra')) < Math.abs(turns('tierra', start, date)))
    assert.equal(Math.sign(spin('urano')), -direction)
    assert.ok(Math.abs(spin('venus') / spin('tierra') - turns('venus', start, date) / turns('tierra', start, date)) < 1e-10)
    assert.equal(spin('luna'), turns('luna', start, date))
    assert.equal(spin('marte'), displayTurns('marte', trip, interpolate(trip, .35), true))
  }
})

test('el cursor invierte la proyección en distintas pantallas, centros, desplazamientos y zoom', () => {
  const points = solarPositions(start)
  for (const [width, height] of [[344, 612], [1920, 910], [780, 780], [1180.5, 600.5]]) {
    for (const id of ['system', 'inner', 'pair', 'tierra', 'jupiter']) {
      const view = zoomCamera(framing(id), 0.72, 48, -35, Math.min(width, height))
      const { bodies } = projectSystem(points, view, width, height)
      for (const body of bodies) {
        const p = unproject(points, view, width, height, body.x, body.y)
        assert.ok(Math.abs(p.x - points[body.id].x) < 0.00001)
        assert.ok(Math.abs(p.y + points[body.id].y) < 0.00001)
      }
    }
  }
  assert.deepEqual(unproject(points, framing('inner'), 800, 600, 400, 300).x, 0)
  assert.ok(unproject(points, framing('inner'), 800, 600, 400, 200).y > 0)
  assert.equal(unproject(points, framing('inner'), 0, 0, 0, 0), null)
})

test('el ángulo virtual respeta la orientación eclíptica', () => {
  assert.equal(virtualAngle(0, 0), null)
  assert.deepEqual([[1, 0], [0, -1], [-1, 0], [0, 1]].map(([x, y]) => virtualAngle(x, y)), [0, 90, 180, 270])
})

test('los intervalos respetan el calendario colombiano y los años bisiestos', () => {
  const jan31 = Date.parse('2028-02-01T04:59:00Z')
  const feb29 = Date.parse('2028-03-01T04:59:00Z')
  assert.equal(shiftDate(jan31, periods[1], 1), feb29)
  assert.equal(shiftDate(feb29, periods[2], -1), Date.parse('2027-03-01T04:59:00Z'))
  assert.equal(shiftDate(start, periods[0], -1), start - day)
})

test('el reproductor termina en la fecha exacta en ambas direcciones', () => {
  for (const sign of [1, -1]) {
    for (const period of periods) {
      const end = shiftDate(start, period, sign)
      assert.equal(interpolate({ start, end }, -0.1), start)
      assert.equal(interpolate({ start, end }, 0.5), (start + end) / 2)
      assert.equal(interpolate({ start, end }, 1.1), end)
    }
  }
})

test('en el equinoccio de marzo la Tierra está en la longitud opuesta al Sol aparente', () => {
  const earth = position(planets[2], new Date('2027-03-20T20:24Z'))
  assert.ok(Math.abs(earth.longitude - 180) < 0.02)
  assert.ok(earth.x < -0.999 && Math.abs(earth.y) < 0.001)
})

test('la proyección conserva el radio normalizado y el orden angular de las oposiciones', () => {
  for (const e of events.filter(e => e.type === 'opposition')) {
    const date = new Date(e.instant)
    const earth = position(planets[2], date)
    const other = position(planets.find(p => p.id === e.ids[0]), date)
    assert.ok(Math.abs(Math.hypot(other.x, other.y) - 1) < 1e-10)
    assert.ok(earth.x * other.x + earth.y * other.y > 0.999999)
  }
})

test('los cinco eclipses de 2027 coinciden en fecha y tipo con los catálogos de NASA', () => {
  const eclipses = events.filter(e => ['solar', 'lunar'].includes(e.type) && new Date(e.instant).getUTCFullYear() === 2027)
  assert.deepEqual(eclipses.map(e => [new Date(e.instant).toISOString().slice(0, 10), e.title]), [
    ['2027-02-06', 'Eclipse solar anular'],
    ['2027-02-20', 'Eclipse lunar penumbral'],
    ['2027-07-18', 'Eclipse lunar penumbral'],
    ['2027-08-02', 'Eclipse solar total'],
    ['2027-08-17', 'Eclipse lunar penumbral'],
  ])
})

test('el calendario está ordenado y las agrupaciones cumplen el criterio angular', () => {
  assert.ok(events.every((e, i) => e.instant >= start && e.instant < start + 548 * day &&
    (!i || events[i - 1].instant < e.instant)))
  const groups = events.filter(e => e.type === 'alignment')
  assert.ok(groups.length > 0)
  assert.ok(groups.every(e => new Set(e.ids).size === 4 && !e.ids.includes('tierra') && e.width <= 45))
})


test('la proyección conserva la distancia espacial de cada planeta y la separación Tierra-Luna', () => {
  const positions = solarPositions(start)
  const date = new Date(start)
  for (const { id, body } of planets) {
    const expected = HelioDistance(body, date) * auKm
    assert.ok(Math.abs(separation(positions[id], positions.sol) - expected) < 0.01)
  }
  const lunarKm = separation(positions.luna, positions.tierra)
  assert.ok(Math.abs(lunarKm - EclipticGeoMoon(date).dist * auKm) < 0.01)
})

test('diámetros, posiciones y regla comparten los mismos píxeles por kilómetro', () => {
  const points = solarPositions(start)
  for (const id of ['system', 'inner', 'pair', 'mercurio', 'tierra']) {
    const { scale, bodies } = projectSystem(points, framing(id), 1280, 640)
    const earth = bodies.find(p => p.id === 'tierra')
    const moon = bodies.find(p => p.id === 'luna')
    const projected = Math.hypot(points.tierra.x - points.luna.x, points.tierra.y - points.luna.y)
    assert.ok(Math.abs(Math.hypot(earth.x - moon.x, earth.y - moon.y) - projected * scale) < 1e-6)
    assert.ok(Math.abs(earth.diameter / moon.diameter - 12756 / 3474) < 1e-10)
    const bar = scaleBar(scale)
    assert.ok(Math.abs(earth.diameter / bar.pixels - 12756 / bar.km) < 1e-10)
  }
})

test('el zoom conserva el punto bajo el cursor y duplica el diámetro al reducir el campo a la mitad', () => {
  const before = framing('inner')
  const after = zoomCamera(before, 0.5, 60, -120, 500)
  assert.equal(after.dx + 60 * after.span / 500, 60 * before.span / 500)
  assert.equal(after.dy - 120 * after.span / 500, -120 * before.span / 500)
  const points = solarPositions(start)
  const sun = view => projectSystem(points, view, 800, 500).bodies[0]
  assert.equal(sun(after).diameter, sun(before).diameter * 2)
})

test('las trayectorias pasan por los centros calculados en la fecha de referencia', () => {
  const points = solarPositions(start)
  for (const { id, points: path } of sampleTracks(start)) {
    const middle = path[Math.floor(path.length / 2)]
    const center = id === 'luna' ? points.tierra : points.sol
    assert.ok(Math.hypot(middle.x + center.x - points[id].x, middle.y + center.y - points[id].y) < 0.01)
  }
})

test('la cámara conserva el encuadre inicial y llega exactamente al objetivo', () => {
  const points = solarPositions(start)
  for (const [from, to] of [['inner', 'sol'], ['tierra', 'neptuno'], ['pair', 'luna'], ['system', 'inner']]) {
    const a = framing(from)
    const b = framing(to)
    assert.deepEqual(cameraFrame(a, b, points, 0), a)
    assert.deepEqual(cameraFrame(a, b, points, 1), b)
    for (let step = 1; step < 60; step++) {
      const frame = cameraFrame(a, b, points, step / 60)
      assert.ok(Number.isFinite(frame.span) && frame.span >= Math.min(a.span, b.span) - 0.001)
      assert.ok(Number.isFinite(frame.dx) && Number.isFinite(frame.dy))
    }
  }
})

test('al interrumpir el vuelo, el nuevo trayecto parte de la posición visible', () => {
  const points = solarPositions(start)
  const midway = cameraFrame(framing('tierra'), framing('jupiter'), points, 0.48)
  const next = cameraFrame(midway, framing('saturno'), points, 0.000001)
  const screen = view => projectSystem(points, view, 1200, 800).bodies
  const before = screen(midway)
  screen(next).forEach((body, i) => {
    assert.ok(Math.hypot(body.x - before[i].x, body.y - before[i].y) < 0.01)
  })
})
