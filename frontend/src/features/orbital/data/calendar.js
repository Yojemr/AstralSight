import {
  Body, Ecliptic, GeoVector, SearchGlobalSolarEclipse, SearchLunarEclipse,
  SearchRelativeLongitude, Seasons,
} from 'astronomy-engine'
import { day, planets } from './orbits.js'

const kinds = { annular: 'anular', penumbral: 'penumbral', partial: 'parcial', total: 'total' }
const engine = 'https://github.com/cosinekitty/astronomy/blob/master/source/js/README.md'
const seasonNames = {
  mar_equinox: 'Equinoccio de marzo', jun_solstice: 'Solsticio de junio',
  sep_equinox: 'Equinoccio de septiembre', dec_solstice: 'Solsticio de diciembre',
}

function eclipses(start, end, solar) {
  const search = solar ? SearchGlobalSolarEclipse : SearchLunarEclipse
  const result = []
  for (let from = start; from < end;) {
    const eclipse = search(new Date(from))
    const instant = eclipse.peak.date.getTime()
    if (instant >= end) break
    result.push({
      instant, title: 'Eclipse ' + (solar ? 'solar ' : 'lunar ') + kinds[eclipse.kind],
      type: solar ? 'solar' : 'lunar', ids: ['sol', 'tierra', 'luna'],
      description: solar ? 'La Luna se interpone entre la Tierra y el Sol.' : 'La Luna atraviesa la sombra de la Tierra.',
      source: solar ? 'https://eclipse.gsfc.nasa.gov/solar.html' : 'https://eclipse.gsfc.nasa.gov/lunar.html',
    })
    from = instant + 10 * day
  }
  return result
}

// Each window represents consecutive daily samples of the same group.
function alignments(start, end) {
  const result = []
  const visiblePlanets = planets.filter(p => p.body !== Body.Earth)
  const active = new Map()
  for (let instant = start + 10 * 3600000; instant < end; instant += day) {
    const date = new Date(instant)
    const longitude = body => Ecliptic(GeoVector(body, date, true)).elon
    const sun = longitude(Body.Sun)
    const sorted = visiblePlanets.map(({ id, body }) => ({
      id, offset: (longitude(body) - sun + 540) % 360 - 180,
    })).sort((a, b) => a.offset - b.offset)
    const today = new Set()
    for (let i = 0; i <= sorted.length - 4; i++) {
      const group = sorted.slice(i, i + 4)
      const width = group[3].offset - group[0].offset
      if (width > 45 || group.some(p => Math.abs(p.offset) < 8 || p.offset * group[0].offset < 0)) continue
      const ids = group.map(p => p.id)
      const key = [...ids].sort().join()
      today.add(key)
      if (!active.has(key) || active.get(key).width > width) {
        active.set(key, {
          type: 'alignment', title: 'Alineación aparente', instant, width, ids,
          description: 'Cuatro planetas en un arco de ' + width.toFixed(1).replace('.', ',') +
            '° de longitud eclíptica vistos desde la Tierra, ' +
            (group[0].offset < 0 ? 'al oeste del Sol.' : 'al este del Sol.'),
          source: 'https://science.nasa.gov/solar-system/skywatching/planetary-alignments-and-planet-parades/',
        })
      }
    }
    for (const [key, event] of active) {
      if (!today.has(key)) {
        result.push(event)
        active.delete(key)
      }
    }
  }
  return result.concat([...active.values()])
}

export function calendar(start) {
  const end = start + 548 * day
  const events = [...eclipses(start, end, true), ...eclipses(start, end, false), ...alignments(start, end)]
  for (let year = new Date(start).getUTCFullYear(); year <= new Date(end).getUTCFullYear(); year++) {
    for (const [key, time] of Object.entries(Seasons(year))) {
      events.push({
        instant: time.date.getTime(), title: seasonNames[key], type: 'season', ids: ['tierra', 'sol'],
        description: key.endsWith('equinox') ? 'El Sol cruza el ecuador celeste.' :
          'El Sol alcanza su máxima distancia angular del ecuador celeste en este semestre.',
        source: engine + '#Seasons',
      })
    }
  }
  for (const { body, id } of planets.slice(3)) {
    for (let from = start; from < end;) {
      const instant = SearchRelativeLongitude(body, 0, new Date(from)).date.getTime()
      if (instant >= end) break
      events.push({
        instant, type: 'opposition', title: 'Oposición', ids: [id, 'tierra', 'sol'],
        description: 'La Tierra pasa entre el Sol y el planeta en la proyección sobre el plano orbital.',
        source: engine + '#SearchRelativeLongitude',
      })
      from = instant + 30 * day
    }
  }
  return events.filter(e => e.instant >= start && e.instant < end).sort((a, b) => a.instant - b.instant)
}
