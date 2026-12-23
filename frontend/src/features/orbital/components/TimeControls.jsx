import { useState } from 'react'
import { getObject } from '../../explorer/data/catalog'
import { Box, Button, IconButton, MenuItem, TextField, Slider, Stack, Typography } from '@mui/material'
import PauseRounded from '@mui/icons-material/PauseRounded'
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded'
import RestartAltRounded from '@mui/icons-material/RestartAltRounded'
import CatalogBrowser from '../../explorer/components/CatalogBrowser'
import { dateLabel, periods, planets, timeLabel, turns } from '../data/orbits'
import { eventTitle } from '../hooks/useCalendar'

export function Catalog({ group, onSelect }) {
  return <CatalogBrowser groups={[group]} onSelect={onSelect} compact />
}

const choice = {
  borderRadius: 6, minWidth: 0, fontSize: { xs: 12, sm: 13 }, px: { xs: 0.85, sm: 1.4 },
  color: 'text.secondary', '&[aria-pressed=true]': { color: '#ffdaab', bgcolor: '#f8bd721c' },
}

function SpinControls({ sim }) {
  const [id, setId] = useState('tierra')
  const count = turns(id, sim.trip.start, sim.instant)
  return <Stack spacing={0.75} sx={{ borderTop: '1px solid #ffffff26', pt: 1 }}>
    <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 0.5 }}>
      <Typography variant="body2">Rotación axial</Typography>
      <Box>{[true, false].map(smooth => <Button key={String(smooth)} sx={choice}
        aria-pressed={sim.smoothSpin === smooth} onClick={() => sim.setSmoothSpin(smooth)}>
        {smooth ? 'Suavizada' : 'Física'}
      </Button>)}</Box>
    </Stack>
    <Stack direction="row" sx={{ gap: 1, alignItems: 'center', flexWrap: 'wrap', pt: 0.7 }}>
      <TextField select size="small" label="Astro" value={id} onChange={event => setId(event.target.value)} sx={{ minWidth: 120 }}>
        {['sol', ...planets.map(p => p.id), 'luna'].map(key => <MenuItem key={key} value={key}>{getObject(key).name}</MenuItem>)}
      </TextField>
      <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums', color: '#ffdaab', flex: '1 1 114px' }}>
        {count.toLocaleString('es-CO', { maximumFractionDigits: 4 })} vueltas siderales
      </Typography>
    </Stack>
    <Typography variant="caption" color="text.secondary">
      {sim.smoothSpin ? 'Giro visual ralentizado en viajes largos. El contador mantiene las vueltas físicas.' :
        'Giro según la fecha simulada. A gran velocidad puede parecer que cambia de sentido.'}
    </Typography>
  </Stack>
}

export default function TimeControls({ sim, onPlay }) {
  const { trip, period, direction, prepare, progress, seek, running, toggle, speed, setSpeed } = sim
  if (!trip) return (
    <Stack spacing={1.25} sx={{ alignItems: 'center', textAlign: 'center', px: 1 }}>
      <Typography variant="h5" sx={{ fontVariantNumeric: 'tabular-nums' }}>{timeLabel(sim.instant)} COT</Typography>
      <Typography variant="body2" color="text.secondary">
        Diámetros y distancias a la misma escala. Los aros localizan cuerpos pequeños. Elige un objeto en el selector para seguirlo o una región para ver sus órbitas.
      </Typography>
      <Button variant="outlined" sx={{ borderRadius: 6 }} onClick={() => prepare()}>Simular el paso del tiempo</Button>
    </Stack>
  )

  return (
    <Stack spacing={1.5}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          {[-1, 1].map(sign => (
            <Button key={sign} sx={choice} aria-pressed={!trip.event && sign === direction}
              onClick={() => prepare(period, sign)}>{sign === 1 ? 'Futuro' : 'Pasado'}</Button>
          ))}
        </Box>
        <Button size="small" onClick={sim.live}>Volver a hoy</Button>
      </Stack>
      <Box sx={{ display: 'grid', gap: 0.5, gridTemplateColumns: { xs: 'repeat(3, 1fr)', sm: 'repeat(6, 1fr)' } }}>
        {periods.map(item => (
          <Button key={item.label} sx={{ ...choice, border: '1px solid #ffffff20', px: 0.5 }}
            aria-pressed={!trip.event && item === period}
            onClick={() => prepare(item, direction)}>{item.label}</Button>
        ))}
      </Box>
      <SpinControls sim={sim} />
      {trip.event && <Typography variant="body2">{eventTitle(trip.event)}</Typography>}
      <Box sx={{ px: 1 }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 0.5,
            '@media (max-width: 399px)': { '& button': { order: 1, width: '100%' }, '& span': { fontSize: 11 } } }}>
          <Typography variant="caption">{dateLabel(trip.start)}</Typography>
          <Button size="small" onClick={() => seek(1)} sx={{ fontSize: 12, p: 0, minWidth: 0 }}>Ir al final</Button>
          <Typography variant="caption" sx={{ color: '#ffdaab' }}>{dateLabel(trip.end)}</Typography>
        </Stack>
        <Slider size="small" aria-label="Fecha simulada" value={progress} min={0} max={1} step={0.0001}
          getAriaValueText={() => dateLabel(sim.instant) + ' ' + timeLabel(sim.instant)}
          onChange={(_, value) => seek(value)} sx={{ color: '#efbd80', display: 'block' }} />
      </Box>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 0.5 }}>
        <Stack direction="row" spacing={0.5}>
          <IconButton aria-label="Reiniciar" onClick={() => seek(0)}><RestartAltRounded /></IconButton>
          <IconButton aria-label={running ? 'Pausar' : progress === 1 ? 'Repetir' : 'Reproducir'}
            onClick={() => { toggle(); if (!running) onPlay() }}
            sx={{ bgcolor: '#f7d6ac', color: '#15110b', '&:hover': { bgcolor: '#fff1dc' } }}>
            {running ? <PauseRounded /> : <PlayArrowRounded />}
          </IconButton>
        </Stack>
        <Typography variant="caption" color="text.secondary">
          {Number(((1 - progress) * trip.duration / 1000 / speed).toFixed(1)).toLocaleString('es-CO')} s
        </Typography>
        <Box>{[1, 2].map(value => (
          <Button key={value} sx={choice} aria-pressed={speed === value} onClick={() => setSpeed(value)}>{value}×</Button>
        ))}</Box>
      </Stack>
    </Stack>
  )
}
