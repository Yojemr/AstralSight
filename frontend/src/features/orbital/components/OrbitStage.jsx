import { memo, useEffect, useRef, useState } from 'react'
import { Box, ButtonBase, IconButton, Stack, Typography } from '@mui/material'
import AddRounded from '@mui/icons-material/AddRounded'
import RemoveRounded from '@mui/icons-material/RemoveRounded'
import CenterFocusStrongRounded from '@mui/icons-material/CenterFocusStrongRounded'
import { EclipticGeoMoon } from 'astronomy-engine'
import { getObject } from '../../explorer/data/catalog'
import PointerReading from './PointerReading'
import Globe from '../../explorer/components/Globe'
import { corona, easeOut, motion, stageEntry } from '../motion'
import { displayTurns, planets, position } from '../data/orbits'

const sun = { id: 'sol', size: 106 }
const moon = { id: 'luna', size: 13 }
const home = { zoom: 1, x: 0, y: 0 }
const clamp = (n, limit) => Math.min(limit, Math.max(-limit, n))

function camera(zoom, x, y) {
  const scale = Math.max(1, Math.min(4, zoom))
  return { zoom: scale, x: clamp(x, (scale - 1) * 50), y: clamp(y, (scale - 1) * 50) }
}

const Belt = memo(function Belt() {
  return (
    <Box component="svg" viewBox="-500 -500 1000 1000" preserveAspectRatio="none" aria-hidden="true"
      sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
      {Array.from({ length: 850 }, (_, i) => {
        const a = i * 2.39996
        const radius = 302 + 12 * Math.sin(i * 13.72) + 7 * Math.cos(i * 0.53)
        return <circle key={i} cx={Math.cos(a) * radius} cy={Math.sin(a) * radius}
          r={0.5 + (i % 7) * 0.18} fill="#f4d5ad" opacity={0.13 + (i % 5) * 0.09} />
      })}
    </Box>
  )
})

function project(date, bounds, zoom) {
  const factor = Math.max(0.48, Math.min(1, bounds.width / 980, bounds.height / 360))
  const bodies = [sun, ...planets].map((planet, index) => {
    const point = index ? position(planet, date) : { x: 0, y: 0 }
    const radius = (0.5 - (8 - index) * 0.0555) * Math.sqrt(zoom)
    const size = planet.size * factor
    return {
      planet, point, size, x: point.x * bounds.width * radius, y: point.y * bounds.height * radius,
      visibleRadius: size * (planet.id === 'mercurio' ? 0.26 : 0.45),
    }
  })
  for (const body of bodies) {
    let scale = 1
    for (const other of bodies) {
      if (body === other) continue
      const gap = Math.hypot(body.x - other.x, body.y - other.y)
      scale = Math.min(scale, (gap - 3) / (body.visibleRadius + other.visibleRadius))
    }
    body.diameter = Math.max(0.55, scale) * body.size
  }
  const labels = []
  for (const body of bodies) {
    const distance = Math.max(body.diameter, 30) * (body.planet.id === 'saturno' ? 0.26 : 0.5) + 11
    body.label = [1, -1].find(side => {
      const y = body.y + side * distance
      return !labels.some(l => Math.abs(l.x - body.x) < 72 && Math.abs(l.y - y) < 23) &&
        !bodies.some(b => b !== body && Math.abs(b.x - body.x) < 36 + b.visibleRadius &&
          Math.abs(b.y - y) < b.visibleRadius + 10)
    })
    if (body.label) labels.push({ x: body.x, y: body.y + body.label * distance })
  }
  return bodies
}

function Marker({ planet, spin, illumination, point, diameter, label, selected, onSelect, zoom, children }) {
  const { id } = planet
  const object = getObject(id)
  return (
    <Box sx={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
      style={{ '--diameter': diameter + 'px', '--marker-scale': 1 / Math.sqrt(zoom),
        transform: 'translate(' + point.x * 50 + '%, ' + point.y * 50 + '%)' }}>
      <ButtonBase aria-label={'Explorar ' + object.name} disableRipple
        onClick={() => onSelect(object)}
        sx={{
          position: 'absolute', left: '50%', top: '50%', translate: '-50% -50%',
          width: 'var(--diameter)', height: 'var(--diameter)', minWidth: id === 'luna' ? 16 : 30, minHeight: id === 'luna' ? 16 : 30,
          borderRadius: '50%', pointerEvents: 'auto', scale: 'var(--marker-scale)',
          filter: id === 'sol' ? 'drop-shadow(0 0 20px #ff872e88)' : 'drop-shadow(0 2px 4px #0009)',
          ...(id === 'sol' && {
            '&::before': {
              ...corona, content: '""', position: 'absolute', inset: '-42%', pointerEvents: 'none',
              background: 'radial-gradient(circle,#ffa13659 22%,#ff81252e 37%,transparent 69%)',
            },
          }),
          '& canvas': { transition: 'scale 280ms' },
          outline: selected ? '1px solid #ffd39a' : 'none', outlineOffset: 3,
          '&:hover, &.Mui-focusVisible': {
            outline: '1px solid #ffdcac', '& span': { opacity: 1, bgcolor: '#f9ddb4', color: '#111' },
            '& canvas': { scale: '1.09' },
          },
        }}>
        <Globe id={id} spin={spin} illumination={illumination} size={id === 'saturno' || id === 'jupiter' || id === 'sol' ? 144 : 84}
          sx={{ width: 'var(--diameter)', flexShrink: 0 }} />
        <Typography className="atlas-name" component="span" variant="caption" sx={{
          position: 'absolute', [label === -1 ? 'bottom' : 'top']: id === 'saturno' ? '76%' : '100%',
          borderRadius: 4, px: 0.85,
          transition: 'opacity 160ms, color 180ms, background-color 180ms',
          fontWeight: 600, bgcolor: '#050505c9', color: selected ? '#ffdaab' : '#efefef',
          opacity: label ? { xs: 0, sm: 1 } : 0, pointerEvents: 'none',
        }}>{object.name}</Typography>
      </ButtonBase>
      {children}
    </Box>
  )
}

export default function OrbitStage({ instant, trip, smoothSpin, event, onSelect }) {
  const [{ zoom, x, y }, setView] = useState(home)
  const surface = useRef(null)
  const drag = useRef(null)
  const plane = useRef(null)
  const [bounds, setBounds] = useState({ width: 980, height: 360 })
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setBounds(entry.contentRect))
    observer.observe(plane.current)
    return () => observer.disconnect()
  }, [])
  const spin = id => displayTurns(id, trip, instant, smoothSpin)
  const date = new Date(instant)
  const [center, ...orbiters] = project(date, bounds, zoom)
  const eclipse = event?.type === 'lunar' || event?.type === 'solar'
  const lunarAngle = eclipse || zoom >= 1.6 ? EclipticGeoMoon(date).lon * Math.PI / 180 : 0
  const selected = id => event?.ids.includes(id)
  useEffect(() => {
    const el = surface.current
    function wheel(e) {
      if (e.ctrlKey) return
      e.preventDefault()
      setView(v => camera(v.zoom * Math.exp(-e.deltaY * 0.0015), v.x, v.y))
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [])
  return (
    <>
      <Box ref={surface} onPointerDown={e => {
        if (zoom <= 1 || e.button !== 0 || e.target.closest('button')) return
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = { left: e.clientX, top: e.clientY, x, y }
      }} onLostPointerCapture={() => { drag.current = null }} onPointerMove={e => {
        if (!drag.current) return
        const start = drag.current
        setView(camera(zoom, start.x + 100 * (e.clientX - start.left) / e.currentTarget.clientWidth,
          start.y + 100 * (e.clientY - start.top) / e.currentTarget.clientHeight))
      }} sx={{ position: 'absolute', inset: 0, overflow: 'hidden', cursor: zoom > 1 ? 'grab' : 'default',
        touchAction: zoom > 1 ? 'none' : 'auto', userSelect: 'none',
        [motion]: { '&:not(:active) > div': { transition: 'transform 260ms ' + easeOut } } }}>
        <Box sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', containerType: 'size' }}
          style={{ transform: 'translate(' + x + '%, ' + y + '%) scale(' + zoom + ')' }}>
          <Box ref={plane} sx={{ position: 'relative', width: 'min(81cqw, 178cqh)', height: 'min(70cqh, 110cqw)',
            background: 'radial-gradient(ellipse closest-side,#ffa34b12, transparent 65%)',
            '& > div:has(button:hover, button:focus-visible)': { zIndex: 3 } }}>
            <Belt />
            <Marker {...center} spin={spin('sol')} selected={selected('sol')} onSelect={onSelect} zoom={zoom} />
            {orbiters.map(({ planet, point, diameter, label, x: px, y: py }, i) => {
              const length = Math.hypot(px, py) || 1
              const sunlight = { x: -px / length, y: -py / length }
              return (
              <Box key={planet.id} style={{ animationDelay: i * 36 + 'ms' }} sx={{ ...stageEntry,
                transition: 'border-color 220ms', position: 'absolute', inset: (7 - i) * 5.55 + '%',
                borderRadius: '50%', border: '1px solid', pointerEvents: 'none',
                borderColor: selected(planet.id) ? '#ffc780a8' : '#ffffff38',
                '&:has(button:hover, button:focus-visible)': { borderColor: '#ffe0a98a' } }}>
                <Marker spin={spin(planet.id)} illumination={sunlight} planet={planet} point={point} diameter={diameter} label={label} selected={selected(planet.id)} onSelect={onSelect} zoom={zoom}>
                  {planet.id === 'tierra' && (eclipse || zoom >= 1.6) && (
                    <Box sx={{ ...stageEntry, position: 'absolute', left: '50%', top: '50%', translate: '-50% -50%',
                      width: { xs: 54, sm: 74 }, aspectRatio: '1', borderRadius: '50%', border: '1px dashed #ffffff38' }}>
                      <Marker spin={spin('luna')} illumination={sunlight} planet={moon} diameter={moon.size} point={{ x: Math.cos(lunarAngle), y: -Math.sin(lunarAngle) }}
                        selected={eclipse} onSelect={onSelect} zoom={zoom} />
                    </Box>
                  )}
                </Marker>
              </Box>
              )
            })}
          </Box>
        </Box>
      </Box>
      <PointerReading surface={surface} plane={plane} />
      <Stack data-chrome="" sx={{ position: 'absolute', right: { xs: 1, md: 3 }, bottom: { xs: 92, md: 34 },
        border: '1px solid #ffffff29', bgcolor: '#080808c9', borderRadius: 6, p: 0.25 }}>
        <IconButton aria-label="Acercar" disabled={zoom >= 4} onClick={() => setView(camera(zoom + 0.5, x, y))}><AddRounded fontSize="small" /></IconButton>
        <IconButton aria-label="Centrar mapa" onClick={() => setView(home)}><CenterFocusStrongRounded fontSize="small" /></IconButton>
        <IconButton aria-label="Alejar" disabled={zoom <= 1} onClick={() => setView(camera(zoom - 0.5, x, y))}><RemoveRounded fontSize="small" /></IconButton>
      </Stack>
    </>
  )
}
