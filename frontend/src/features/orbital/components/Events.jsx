import { memo, useEffect, useRef } from 'react'
import { Box, Button, ButtonBase, IconButton, Link, Stack, Typography } from '@mui/material'
import ChevronLeftRounded from '@mui/icons-material/ChevronLeftRounded'
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded'
import { Body, Equator, Horizon, Observer, SearchLocalSolarEclipse } from 'astronomy-engine'
import { contentEntry } from '../motion'
import { countries } from '../../tonight/data/cities'
import { getObject, markerImageFor } from '../../explorer/data/catalog'
import { dateLabel, day, planets, timeLabel } from '../data/orbits'
import { eventTitle } from '../hooks/useCalendar'

const country = countries[0]
const kinds = { partial: 'parcial', total: 'total', annular: 'anular' }

function localDetails(event, city) {
  const observer = new Observer(city.latitude, city.longitude, 0)
  const date = new Date(event.instant)
  if (event.type === 'solar') {
    const local = SearchLocalSolarEclipse(new Date(event.instant - day), observer)
    if (Math.abs(local.peak.time.date - date) > day) return 'El eclipse no se verá desde esta ciudad.'
    return 'Eclipse ' + kinds[local.kind] + ' en ' + city.name + ' · Máximo local ' +
      dateLabel(local.peak.time.date) + ', ' + timeLabel(local.peak.time.date) + '. Usa protección solar certificada.'
  }
  function altitude(body) {
    const eq = Equator(body, date, observer, true, true)
    return Horizon(date, observer, eq.ra, eq.dec, 'normal').altitude
  }
  const ids = event.type === 'lunar' ? ['luna'] : event.ids.filter(id => id !== 'tierra' && id !== 'sol')
  return 'Altura en ese instante · ' + [...ids, 'sol'].map(id => {
    const body = { sol: Body.Sun, luna: Body.Moon }[id] ?? planets.find(p => p.id === id).body
    return getObject(id).name + ' ' + Math.round(altitude(body)) + '°'
  }).join(' · ') + '. Valores negativos indican objetos bajo el horizonte.'
}

const LocalDetails = memo(function LocalDetails({ event, city }) {
  return <Typography variant="body2" color="text.secondary" sx={{ mt: 0.7 }}>{localDetails(event, city)}</Typography>
})

export default function Events({ events, now, onTravel, view, setView }) {
  const list = useRef(null)
  const { filter, cityId, selected } = view
  const city = country.cities.find(c => c.id === (cityId ?? country.defaultCityId))
  const setSelected = instant => setView({ ...view, selected: instant })
  const upcoming = events?.filter(e => e.instant > now && (filter === 'all' ||
    (filter === 'eclipses' ? ['solar', 'lunar'].includes(e.type) : e.type === filter)))
  const active = upcoming?.find(e => e.instant === selected) ?? upcoming?.[0]

  const select = { bgcolor: '#191919', color: 'white', borderRadius: 2, border: '1px solid #ffffff26',
    p: 1, flex: 1, minWidth: 0, fontFamily: 'inherit', fontSize: 13 }
  const index = upcoming?.indexOf(active)
  useEffect(() => {
    const row = list.current
    const card = row?.children[index]
    if (card) row.scrollLeft = card.offsetLeft - row.offsetLeft
  }, [index, filter])
  function step(direction) {
    setSelected(upcoming[index + direction].instant)
  }
  return (
    <Stack spacing={1.5}>
      <Stack direction="row" spacing={1}>
        <Box component="select" aria-label="Tipo de evento" value={filter} onChange={e => setView({ ...view, filter: e.target.value, selected: null })} sx={select}>
          <option value="all">Todos los eventos</option>
          <option value="eclipses">Eclipses</option>
          <option value="alignment">Alineaciones</option>
          <option value="opposition">Oposiciones</option>
          <option value="season">Equinoccios y solsticios</option>
        </Box>
        <Box component="select" aria-label="Ciudad" value={city.id}
          onChange={e => setView({ ...view, cityId: e.target.value })} sx={select}>
          {country.cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Box>
      </Stack>
      {!active ? <Typography variant="body2">{!events ? 'Calculando eventos…' : events.length ?
        'Sin eventos de este tipo en los próximos 18 meses.' : 'No se pudo calcular el calendario.'}</Typography> : (
        <>
          <Stack direction="row" sx={{ alignItems: 'center' }}>
            <IconButton aria-label="Evento anterior" size="small" disabled={index === 0} onClick={() => step(-1)}>
              <ChevronLeftRounded />
            </IconButton>
            <Stack ref={list} key={filter} direction="row" spacing={1} sx={{ overflowX: 'auto', scrollbarWidth: 'none', scrollSnapType: 'x mandatory', flex: 1 }}>
              {upcoming.map(e => (
                <ButtonBase key={e.instant} aria-pressed={e === active} onClick={() => setSelected(e.instant)}
                  sx={{ flex: { xs: '0 0 100%', sm: '0 0 calc(50% - 4px)' }, scrollSnapAlign: 'start', gap: 1, justifyContent: 'flex-start', textAlign: 'left', p: 1,
                    bgcolor: e === active ? '#ffd19915' : '#ffffff07', border: '1px solid',
                    borderColor: e === active ? '#efbd80' : '#ffffff1a', borderRadius: 2,
                    '&.Mui-focusVisible': { outline: '2px solid white', outlineOffset: -2 } }}>
                  <Box component="img" alt="" src={markerImageFor(e.type === 'lunar' ? 'luna' : e.ids[0])}
                    sx={{ width: 34, height: 34, objectFit: 'contain' }} />
                  <Box>
                    <Typography variant="caption" color="text.secondary">{dateLabel(e.instant)}</Typography>
                    <Typography variant="body2" sx={{ fontSize: 13, fontWeight: 650 }}>{eventTitle(e)}</Typography>
                  </Box>
                </ButtonBase>
              ))}
            </Stack>
            <IconButton aria-label="Evento siguiente" size="small" disabled={index === upcoming.length - 1} onClick={() => step(1)}>
              <ChevronRightRounded />
            </IconButton>
          </Stack>
          <Box key={active.instant} sx={contentEntry}>
            <Typography sx={{ fontWeight: 700 }}>{eventTitle(active)}</Typography>
            <Typography variant="caption" sx={{ color: '#efc58e' }}>
              {dateLabel(active.instant)} · {timeLabel(active.instant)} COT · {active.instant - now < day
                ? 'En menos de un día' : 'En ' + Math.ceil((active.instant - now) / day) + ' días'}
            </Typography>
            <Typography variant="body2" sx={{ mt: 1 }}>{active.description} {active.type === 'alignment' &&
              'Muestra diaria de referencia. La cercanía al Sol y el brillo condicionan la visibilidad.'}</Typography>
            <LocalDetails event={active} city={city} />
          </Box>
          <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
            <Link href={active.source} target="_blank" rel="noreferrer" variant="caption">{active.type === 'solar' || active.type === 'lunar' ? 'NASA' : active.type === 'alignment' ? 'Guía de NASA' : 'Cálculo'}</Link>
            <Button variant="contained" sx={{ borderRadius: 6 }} onClick={() => onTravel(active)}>Ver en el mapa</Button>
          </Stack>
        </>
      )}
    </Stack>
  )
}
