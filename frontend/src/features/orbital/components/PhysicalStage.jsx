import Globe from '../../explorer/components/Globe'
import SatelliteLayer from './SatelliteLayer'
import PointerReading from './PointerReading'
import { useSearchParams } from 'react-router-dom'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Box, ButtonBase, IconButton, Stack, Typography } from '@mui/material'
import AddRounded from '@mui/icons-material/AddRounded'
import RemoveRounded from '@mui/icons-material/RemoveRounded'
import CenterFocusStrongRounded from '@mui/icons-material/CenterFocusStrongRounded'
import { getObject, markerImageFor } from '../../explorer/data/catalog'
import { diametersKm } from '../../explorer/data/bodyDiameters'
import { markerPresentation } from '../../explorer/data/markerPresentation'
import useMapCamera from '../hooks/useMapCamera'
import { contentEntry, locatorPulse, motion, orbitTrace } from '../motion'
import { day } from '../data/orbits'
import {
  auKm, framing, minimumSpan, projectSystem, realLighting, sampleTracks, scaleBar, separation, solarPositions, targets, views, zoomCamera,
} from '../data/physicalScale'

const inner = new Set(['sol', 'mercurio', 'venus', 'tierra', 'marte', 'luna'])
const presets = { system: 'Sistema completo', inner: 'Sistema interior', pair: 'Tierra y Luna' }
const km = value => Math.round(value).toLocaleString('es-CO') + ' km'
const colors = {
  sol: '#ffd17d', mercurio: '#d2c9c4', venus: '#ffe0b1', tierra: '#96caff', luna: '#dedede',
  marte: '#ff9b76', jupiter: '#ffd2af', saturno: '#e2ca98', urano: '#abebea', neptuno: '#94adff',
}

// Center and equatorial width of the physical disc within each square image, in percent.
const crops = {
  sol: [50, 50, 80], mercurio: [54.4, 50.6, 45.6], venus: [48, 50, 79], tierra: [49.5, 49.9, 94],
  luna: [49.9, 50, 97], marte: [50, 50.1, 62.2], jupiter: [49.3, 51.5, 71], saturno: [50.2, 50, 40.7],
  urano: [49.5, 49.6, 81], neptuno: [48.7, 50.8, 86],
}

function Disc({ id, diameter, points, instant }) {
  const detailed = diameter >= 18
  const illumination = useMemo(() => detailed ? realLighting(id, points, instant) : null, [id, points, instant, detailed])
  if (illumination) {
    const span = diameter * (id === 'saturno' ? 2.34 : 1.015)
    const resolution = span * Math.max(1.6, Math.min(2, window.devicePixelRatio))
    const size = resolution < 160 ? 192 : resolution < 360 ? 448 : resolution < 760 ? 896 : resolution < 1200 ? 1280 : 1792
    return <Box style={{ width: span, height: span }} sx={{
      position: 'absolute', left: '50%', top: '50%', translate: '-50% -50%', pointerEvents: 'none',
    }}>
      <Globe id={id} size={size} real spin={0} illumination={illumination} sx={{ width: '100%' }} />
    </Box>
  }
  const [cx, cy, width] = crops[id]
  const size = diameter * 100 / width
  return (
    <Box component="img" src={markerImageFor(id)} alt="" draggable={false}
      style={{ width: size, height: size, translate: '-' + cx + '% -' + cy + '%' }}
      sx={{ position: 'absolute', left: '50%', top: '50%', objectFit: 'contain', pointerEvents: 'none',
        ...markerPresentation(id) }} />
  )
}

function Tracks({ tracks, bodies, scale, width, height }) {
  const earth = bodies.find(b => b.id === 'tierra')
  return (
    <Box component="svg" aria-hidden="true" width="100%" height="100%" sx={{ position: 'absolute', pointerEvents: 'none' }}>
      {tracks.map(({ id, radius, points }) => {
        const center = id === 'luna' ? earth : bodies[0]
        const r = radius * scale
        if (r < 4 || r > Math.max(width, height) * 20 || center.x + r < 0 || center.x - r > width ||
          center.y + r < 0 || center.y - r > height) return null
        const path = points.map(p => (center.x + p.x * scale).toFixed(2) + ',' + (center.y + p.y * scale).toFixed(2)).join(' ')
        return <Box component="polyline" key={id} points={path} sx={id === 'luna' ? {} : orbitTrace}
          pathLength={id === 'luna' ? undefined : 1} fill="none" stroke={colors[id]} strokeOpacity={0.38}
          strokeWidth="1" strokeDasharray={id === 'luna' ? '4 4' : 1} />
      })}
    </Box>
  )
}

function Target({ body, onSelect, width, height, points, instant }) {
  const { id, x, y, diameter } = body
  const object = getObject(id)
  const small = diameter < 12
  const size = Math.max(28, diameter)
  const labelShift = Math.max(40, Math.min(width - 40, x)) - x
  const labelAbove = y + size / 2 + 25 > height || (id === 'jupiter' && width < 600)
  const label = diameter * (id === 'saturno' ? 2.34 : 1) < Math.min(width, height) * 0.5
  return (
    <ButtonBase aria-label={'Explorar ' + object.name} title={object.name + ' · ' + km(diametersKm[id])}
      onClick={() => onSelect(object)} disableRipple
      data-body={id} style={{ left: x, top: y, width: size, height: size }}
      sx={{ position: 'absolute', translate: '-50% -50%', color: colors[id], borderRadius: '50%',
        [motion]: { '& span': { transition: 'color 180ms, background-color 180ms' } },
        '&:hover, &.Mui-focusVisible': { zIndex: 2, outline: '1px solid currentColor', outlineOffset: 3,
          '& span': { opacity: 1, bgcolor: colors[id], color: '#090909' },
          '& [data-reticle]::after': { ...locatorPulse, content: '""', position: 'absolute', inset: -1, borderRadius: '50%', border: '1px solid currentColor', opacity: 0 } } }}>
      {diameter >= 0.5 && <Disc id={id} diameter={diameter} points={points} instant={instant} />}
      {small && <Box data-reticle="" aria-hidden="true" sx={{ position: 'relative', width: 14, height: 14, border: '1px solid currentColor',
        borderRadius: '50%', boxShadow: '0 0 12px currentColor', opacity: 0.9, pointerEvents: 'none' }} />}
      <Typography className="atlas-name" component="span" variant="caption" style={{ transform: 'translateX(' + labelShift + 'px)' }}
        sx={{ position: 'absolute', [labelAbove ? 'bottom' : 'top']: id === 'saturno' && diameter > 24 ? '166%' : 'calc(100% + 2px)',
        bgcolor: '#050505cc', borderRadius: 3, whiteSpace: 'nowrap', fontWeight: 650, px: 1,
        opacity: label ? 1 : 0, pointerEvents: 'none' }}>{object.name}</Typography>
    </ButtonBase>
  )
}

function Ruler({ scale }) {
  const bar = scaleBar(scale)
  return (
    <Box sx={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-start', gap: 0.5 }}>
      <Typography variant="caption" sx={{ color: '#eed6b1', fontVariantNumeric: 'tabular-nums' }}>{km(bar.km)}</Typography>
      <Box style={{ width: bar.pixels }} sx={{ border: '1px solid #eed6b1', borderTop: 0, height: 6 }} />
    </Box>
  )
}

export default function PhysicalStage({ instant, onSelect }) {
  const [{ width, height }, setBounds] = useState({ width: 0, height: 0 })
  const surface = useRef(null)
  const drag = useRef(null)
  const dragged = useRef(false)
  const epoch = Math.floor(instant / day) * day
  const tracks = useMemo(() => sampleTracks(epoch), [epoch])
  const points = useMemo(() => solarPositions(instant), [instant])
  const [params] = useSearchParams()
  const target = params.get('objeto')
  const { view, move, fly } = useMapCamera(points, targets.includes(target) ? target : 'inner')
  const { bodies, scale } = projectSystem(points, view, width, height)
  const dimension = Math.min(width, height)
  const focused = !presets[view.id]
  const lunar = view.id === 'pair' || view.anchor === 'luna'
  const distance = lunar ? separation(points.luna, points.tierra) : separation(points[view.anchor], points.sol)
  const earth = bodies.find(b => b.id === 'tierra')
  const moon = bodies.find(b => b.id === 'luna')
  const anchor = bodies.find(body => body.id === view.anchor)
  const compact = scale * auKm < 35
  const primary = inner.has(view.anchor) ? view.anchor : 'sol'
  const crowded = Math.hypot(earth.x - moon.x, earth.y - moon.y) < 30

  useEffect(() => {
    const node = surface.current
    const observer = new ResizeObserver(([entry]) => setBounds(entry.contentRect))
    observer.observe(node)
    function wheel(e) {
      if (e.ctrlKey) return
      e.preventDefault()
      const bounds = node.getBoundingClientRect()
      const target = e.target.closest('[data-body]')?.dataset.body
      if (target && e.deltaY < 0 && e.target.closest('[data-body]').clientWidth < 65) {
        move(current => {
          const next = zoomCamera(current, Math.exp(Math.max(-0.85, e.deltaY * 0.003)), 0, 0, Math.min(bounds.width, bounds.height))
          return { ...framing(target), span: Math.max(next.span, minimumSpan(target)) }
        })
        return
      }
      const dx = e.clientX - bounds.left - bounds.width / 2
      const dy = e.clientY - bounds.top - bounds.height / 2
      const factor = Math.exp(Math.max(-0.85, Math.min(0.85, e.deltaY * 0.003)))
      move(current => zoomCamera(current, factor, dx, dy, Math.min(bounds.width, bounds.height)))
    }
    node.addEventListener('wheel', wheel, { passive: false })
    return () => {
      observer.disconnect()
      node.removeEventListener('wheel', wheel)
    }
  }, [move])

  function zoom(factor) {
    fly(current => zoomCamera(current, factor, 0, 0, dimension), 260)
  }

  return (
    <>
      <Box ref={surface} onClickCapture={event => {
        if (dragged.current && event.detail > 0) {
          event.stopPropagation()
          dragged.current = false
        }
      }} onPointerDown={e => {
        dragged.current = false
        const button = e.target.closest('button')
        if (e.button !== 0 || !e.isPrimary || (button && (!button.dataset.body || button.clientWidth < 65))) return
        move(view)
        drag.current = { left: e.clientX, top: e.clientY, view, id: e.pointerId }
      }} onLostPointerCapture={() => { drag.current = null }}
      onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }}
      onPointerLeave={() => { if (!dragged.current) drag.current = null }}
      onPointerMove={e => {
        const start = drag.current
        if (!start || start.id !== e.pointerId || !scale) return
        if (!dragged.current) {
          if (Math.hypot(e.clientX - start.left, e.clientY - start.top) < 5) return
          e.currentTarget.setPointerCapture(e.pointerId)
          dragged.current = true
        }
        move({ ...start.view, dx: start.view.dx - (e.clientX - start.left) / scale,
          dy: start.view.dy - (e.clientY - start.top) / scale })
      }} sx={{ position: 'absolute', top: { xs: 118, md: 66 }, bottom: { xs: 122, md: 83 }, left: 0, right: 0,
        overflow: focused ? 'visible' : 'clip', isolation: 'isolate', cursor: 'grab', '&:active': { cursor: 'grabbing' }, touchAction: 'none', userSelect: 'none' }}>
        {scale > 0 && <>
          <Tracks tracks={tracks} bodies={bodies} scale={scale} width={width} height={height} />
          <Box component="svg" width="100%" height="100%" sx={{ position: 'absolute', pointerEvents: 'none' }} aria-hidden="true">
            {bodies.filter(b => b.diameter < 0.5).map(b => (
              <circle key={b.id} cx={b.x} cy={b.y} r={b.diameter / 2} fill={colors[b.id]} />
            ))}
          </Box>
          {bodies.map(body => {
            const { id, x, y, diameter } = body
            const r = Math.max(14, diameter * (id === 'saturno' ? 1.17 : 0.51))
            if (x < -r || y < -r - 120 || x > width + r || y > height + r + 122) return null
            if (compact && inner.has(id) && id !== primary) return null
            if (crowded && id === (view.anchor === 'luna' ? 'tierra' : 'luna')) return null
            return <Target key={id} body={body} onSelect={onSelect} width={width} height={height} points={points} instant={instant} />
          })}
          {focused && <SatelliteLayer key={anchor.id} body={anchor} scale={scale} width={width} height={height}
            instant={instant} fly={fly} lunarDistance={separation(points.luna, points.tierra)} />}
        </>}
      </Box>
      <PointerReading surface={surface} view={view} points={points} />
      <Stack data-chrome="" sx={{ position: 'absolute', top: { xs: 65, md: '30%' }, left: { xs: '50%', md: '4%' },
        translate: { xs: '-50% 0', md: 'none' }, alignItems: { xs: 'center', md: 'flex-start' }, gap: 1 }}>
        <Typography variant="overline" sx={{ display: { xs: 'none', md: 'block' }, color: '#edca98' }}>Escala real</Typography>
        <Box component="select" aria-label="Enfocar en el mapa" value={view.id}
          onChange={e => fly(framing(e.target.value))}
          sx={{ px: 1.5, py: 1, fontFamily: 'inherit', fontWeight: 600, fontSize: 14, bgcolor: '#101010eb',
            color: '#f6efe4', border: '1px solid #ffffff38', borderRadius: 5, cursor: 'pointer' }}>
          {Object.entries(presets).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
          <optgroup label="Seguir un cuerpo">
            {targets.map(id => <option key={id} value={id}>{getObject(id).name}</option>)}
          </optgroup>
        </Box>
        <Stack key={view.id} direction={{ xs: 'row', md: 'column' }} sx={{ ...contentEntry, gap: 0.75, whiteSpace: 'nowrap', bgcolor: '#0009' }}>
          {focused && <Typography variant="caption">Ø {km(diametersKm[view.id])}</Typography>}
          {distance > 0 && <Typography variant="caption" color="text.secondary">
            {focused && <Box component="span" sx={{ display: { md: 'none' } }}>· </Box>}
            {view.id === 'pair' ? 'Separación · ' + km(distance) : km(distance) + (lunar ? ' de la Tierra' : ' del Sol')}
          </Typography>}
        </Stack>
      </Stack>
      {!!scale && <Stack data-chrome="" sx={{ position: 'absolute', bottom: { xs: 88, md: 26 }, left: { xs: 16, md: '4%' },
        pointerEvents: 'none', gap: 0.75 }}>
        <Ruler scale={scale} />
        <Typography variant="caption" color="text.secondary">
          <Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>Vista eclíptica · </Box>
          {focused && anchor.diameter >= 18 ? 'Iluminación solar' : 'Aros de posición'}
        </Typography>
      </Stack>}
      <Stack data-chrome="" direction={{ xs: 'row', md: 'column' }} sx={{ position: 'absolute', right: { xs: 1.5, md: 3 },
        bottom: { xs: 80, md: 34 }, border: '1px solid #ffffff29', bgcolor: '#080808c9', borderRadius: 6 }}>
        <IconButton aria-label="Acercar" disabled={view.span <= minimumSpan(view.id)} onClick={() => zoom(0.5)}><AddRounded fontSize="small" /></IconButton>
        <IconButton aria-label="Centrar mapa" onClick={() => fly(framing(view.id), 500)}><CenterFocusStrongRounded fontSize="small" /></IconButton>
        <IconButton aria-label="Alejar" disabled={view.span >= views.system} onClick={() => zoom(2)}><RemoveRounded fontSize="small" /></IconButton>
      </Stack>
    </>
  )
}
