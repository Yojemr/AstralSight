import { useMemo, useRef, useState } from 'react'
import { Box, Button, ButtonBase, IconButton, Link, Popover, Stack, Typography } from '@mui/material'
import CloseRounded from '@mui/icons-material/CloseRounded'
import PublicRounded from '@mui/icons-material/PublicRounded'
import { isOcculted, splitTrack } from '../data/orbitalDepth'
import { framing } from '../data/physicalScale'
import { moonPositions, moons, moonTracks } from '../data/satellites'
import { stationPosition, stationTrack } from '../data/station'
import useStation from '../hooks/useStation'
import { getObject } from '../../explorer/data/catalog'
import { timeLabel } from '../data/orbits'

const km = value => Math.round(value).toLocaleString('es-CO') + ' km'
const coord = (v, positive, negative) => Math.abs(v).toLocaleString('es-CO',
  { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '° ' + (v >= 0 ? positive : negative)
const source = 'https://nasa-public-data.s3.amazonaws.com/iss-coords/current/ISS_OEM/ISS.OEM_J2K_EPH.txt'

function StationIcon() {
  return <Box component="svg" viewBox="0 0 36 30" width={32} height={28} sx={{ rotate: '-27deg', filter: 'drop-shadow(0 1px 3px black)' }}>
    <path stroke="#fff2d8" strokeWidth="2" d="M3 15H33 M18 6V24" />
    <rect x="15.5" y="9" width="5" height="12" rx="1.5" fill="#fff2d8" />
    {[3, 9, 23, 29].map(x => <g key={x} transform={'translate(' + x + ' 0)'}>
      <path fill="#98652d" stroke="#f9d9a0" strokeWidth=".9" d="M0 2h4v11H0z M0 17h4v11H0z" />
      <path stroke="#ecc282" strokeWidth=".6" d="M0 6h4M0 10h4M0 21h4M0 25h4" />
    </g>)}
  </Box>
}

function StationDetails({ station, instant, loading }) {
  if (!station) return <Typography variant="body2" color="text.secondary">
    {loading ? 'Consultando la trayectoria de la NASA…' : 'EEI · Sin trayectoria vigente disponible.'}
  </Typography>
  return <Stack spacing={0.5}>
    <Typography variant="subtitle2" color="#f3cf92">Estación Espacial Internacional</Typography>
    <Typography variant="body2">{coord(station.latitude, 'N', 'S')} · {coord(station.longitude, 'E', 'O')}</Typography>
    <Typography variant="body2">{km(station.altitude)} de altitud · {timeLabel(instant)} COT</Typography>
    <Typography variant="caption" color="text.secondary">
      Posición estimada con la <Link color="inherit" href={source} target="_blank" rel="noreferrer">trayectoria de la NASA</Link>
      {' del ' + new Date(station.issued).toLocaleDateString('es-CO', { timeZone: 'UTC', dateStyle: 'medium' })}.
      El icono está ampliado.
    </Typography>
  </Stack>
}

function SatelliteSystem({ body, scale, width, height, instant, fly, lunarDistance }) {
  const { id, x, y, diameter } = body
  const earth = id === 'tierra'
  const menu = useRef(null)
  const [open, setOpen] = useState(false)
  const [highlight, setHighlight] = useState(null)
  const orbit = useStation(earth && (diameter >= 36 || open))
  const station = earth ? stationPosition(orbit, instant) : null
  const entries = earth ? (station && diameter >= 36 ? [station] : []) : moonPositions(id, instant)
  const epoch = Math.floor(instant / 60000) * 60000
  const segments = useMemo(() => {
    const tracks = earth ? (orbit ? [stationTrack(orbit, epoch)] : []) : moonTracks(id, epoch)
    return tracks.flatMap(track => splitTrack(track.points).map(segment => ({
      ...segment, id: track.id, km: track.km,
    })))
  }, [earth, id, epoch, orbit])
  const color = earth ? '#efc785' : '#e1d8c9'
  const name = getObject(id).name
  const hasSpace = width > 550
  const hidden = item => isOcculted(item, diameter / (2 * scale))
  const maxDistance = earth ? lunarDistance : Math.max(...entries.map(item => item.km))

  function focus(distance, key) {
    setHighlight(key)
    setOpen(false)
    fly({ ...framing(id), span: distance * (hasSpace ? 2.55 : 2.85) }, 600)
  }

  return <>
    {entries.length > 0 && [false, true].map(front => (
      <Box key={String(front)} component="svg" width="100%" height="100%" overflow="visible" aria-hidden="true"
        sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: front ? 2 : -1 }}>
        {segments.map(({ id, km, points, offset, front: near }) => {
          if (near !== front || (km && (km * scale < 6 || km * scale > 8 * Math.max(width, height)))) return null
          const path = points.map(p => (x + p.x * scale).toFixed(2) + ',' + (y + p.y * scale).toFixed(2)).join(' ')
          return <g key={id + '-' + offset} fill="none" strokeDasharray={earth ? '4 4' : '2 4'}
            strokeDashoffset={-offset * scale} strokeOpacity={highlight === id || earth ? 0.82 : 0.46}>
            {front && <polyline points={path} stroke="#090706" strokeWidth="2.5" opacity="0.6" />}
            <polyline points={path} stroke={color} />
          </g>
        })}
      </Box>
    ))}
    {entries.map(item => {
      const dx = item.x * scale, dy = item.y * scale
      const left = x + dx, top = y + dy
      if (hidden(item)) return null
      const selected = item.id === highlight
      if (left < 0 || left > width || top < -48 || top > height + 48 || (!earth && item.km * scale < 6)) return null
      const size = earth ? 32 : Math.max(selected ? 6 : 3, 2 * item.radius * scale)
      const hit = Math.max(size, Math.min(22, 0.64 * item.km * scale))
      const showLabel = earth || selected || item.km * scale > (entries.length <= 4 ? 42 : 84)
      const above = top > height - 42 || (dy < 0 && top > 36)
      return <ButtonBase key={item.id} disableRipple data-chrome="" aria-label={earth ? 'Posición de la EEI' : 'Localizar ' + item.name}
        title={item.name + ' · ' + km(earth ? item.altitude : item.km)}
        onClick={() => { setOpen(true); setHighlight(item.id) }}
        style={{ left, top, width: hit, height: hit }}
        sx={{ position: 'absolute', translate: '-50% -50%', borderRadius: '50%', zIndex: selected || earth ? 4 : 3,
          '&:hover, &.Mui-focusVisible': { zIndex: 5, outline: '1px solid #f1c987', '& .satellite-name': { opacity: 1 } } }}>
        {earth ? <StationIcon /> : <Box style={{ width: size, height: size }} sx={{ borderRadius: '50%',
          bgcolor: '#fff1d7', outline: selected ? '1px solid #ffc677' : '1px solid #f6decf9e', boxShadow: '0 0 8px #ffe0bcab' }} />}
        <Typography component="span" variant="caption" className="satellite-name" sx={{
          position: 'absolute', [above ? 'bottom' : 'top']: '100%',
          left: left < 45 ? 0 : 'auto', right: left > width - 45 ? 0 : 'auto',
          borderRadius: 5, bgcolor: '#070706df', color, px: 0.85, whiteSpace: 'nowrap',
          opacity: showLabel ? 1 : 0, pointerEvents: 'none',
        }}>{item.name}</Typography>
      </ButtonBase>
    })}
    <Button ref={menu} data-chrome="" size="small" aria-haspopup="dialog" aria-expanded={open}
      startIcon={<PublicRounded />} onClick={() => setOpen(true)}
      sx={{ position: 'absolute', top: { xs: 16, md: 60 }, right: { xs: 12, md: 28 }, zIndex: 6,
        color: '#edcf9f', fontSize: 12, bgcolor: '#080807cc', border: '1px solid #efc88947', borderRadius: 5, px: 1.4 }}>
      {earth ? 'EEI y Luna' : 'Lunas · ' + entries.length}
    </Button>
    <Popover open={open} anchorEl={() => menu.current} onClose={() => setOpen(false)}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      slotProps={{ paper: { role: 'dialog', 'aria-label': 'Satélites de ' + name, sx: {
        width: 'min(335px, calc(100vw - 32px))', maxHeight: '70svh', p: 2, borderRadius: 3,
        background: '#0a0909f5', border: '1px solid #efc88940', backdropFilter: 'blur(15px)',
      } } }}>
      <Stack spacing={1.2}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography sx={{ fontFamily: 'Georgia, serif', fontSize: 23 }}>{name}</Typography>
          <IconButton size="small" aria-label="Cerrar satélites" onClick={() => setOpen(false)}><CloseRounded /></IconButton>
        </Stack>
        {earth ? <>
          <StationDetails station={station} loading={orbit === undefined} instant={instant} />
          {station && hidden(station) && <Typography variant="caption" color="#edcf9f">EEI oculta detrás de la Tierra</Typography>}
          <Button variant="outlined" disabled={!station} onClick={() => focus(station.km, 'iss')}>Ver órbita de la EEI</Button>
          <Button onClick={() => { setOpen(false); fly(framing('pair')) }}>Tierra y Luna · {km(lunarDistance)}</Button>
        </> : <>
          <Typography variant="caption" color="text.secondary">Lunas principales · Distancia al centro de {name}</Typography>
          {entries.map(moon => <Button key={moon.id} onClick={() => focus(moon.km, moon.id)}
            sx={{ justifyContent: 'space-between', px: 1.1, bgcolor: highlight === moon.id ? '#edcf9f19' : '#ffffff08', color: '#f6d6a4' }}>
            <Box component="span" sx={{ textAlign: 'left' }}>
              {moon.name}{hidden(moon) ? ' · detrás de ' + name : ''}
              <Typography component="span" variant="caption" color="text.secondary" sx={{ display: 'block' }}>Ø {km(2 * moon.radius)}</Typography>
            </Box>
            <Typography variant="caption" color="text.secondary">{km(moon.km)}</Typography>
          </Button>)}
          <Button variant="outlined" onClick={() => focus(maxDistance, null)}>Ver sistema de lunas</Button>
          <Typography variant="caption" color="text.secondary">Posiciones estimadas · Órbitas de referencia · Marcadores ampliados para lunas pequeñas.</Typography>
        </>}
      </Stack>
    </Popover>
  </>
}

export default function SatelliteLayer(props) {
  const id = props.body.id
  return id === 'tierra' || moons[id] ? <SatelliteSystem {...props} /> : null
}
