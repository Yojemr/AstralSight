import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Box, useMediaQuery } from '@mui/material'
import { markerImageFor } from '../data/catalog'
import { markerPresentation } from '../data/markerPresentation'
import { makeSkyModel, figures } from '../data/skyModels'
import { diametersKm } from '../data/bodyDiameters'
import { makeGlobe } from '../data/globe'

let supportsWebGL
async function planetModel(canvas, id, size, real) {
  if (supportsWebGL !== false) {
    try {
      const { makePlanet } = await import('../data/planetRenderer')
      const render = await makePlanet(canvas, id, size, real)
      supportsWebGL = true
      return render
    } catch (error) {
      if (error.message === 'WebGL 2 no disponible') supportsWebGL = false
    }
  }
  return makeGlobe(canvas, id, Math.min(1024, size), real)
}

function Globe({ id, size = 320, interactive = false, paused = false, real = false, spin, illumination, sx }) {
  const canvas = useRef(null)
  const [ready, setReady] = useState(false)
  const [visible, setVisible] = useState(false)
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const rotation = useRef(0)
  const drag = useRef(null)
  const paint = useRef(null)
  const elapsed = useRef(0)
  const sunlight = useRef(null)
  const simulated = spin != null
  const phase = useRef(null)
  useLayoutEffect(() => {
    sunlight.current = illumination
    phase.current = spin
    if (simulated) paint.current?.(0, -spin, illumination)
  }, [illumination, simulated, spin])

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer.observe(canvas.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!visible || paused) return
    let stopped = false
    let animation
    let last = 0
    function tick(now) {
      if (stopped) return
      if (!reduced && !simulated) animation = requestAnimationFrame(tick)
      if (now - last < (!diametersKm[id] || size < 150 ? 85 : 42) && last) return
      if (!drag.current && last) elapsed.current += Math.min(120, now - last)
      last = now
      paint.current(simulated ? 0 : elapsed.current, simulated ? -phase.current : rotation.current, sunlight.current)
    }
    const build = diametersKm[id] ? planetModel : makeSkyModel
    build(canvas.current, id, size, real).then(draw => {
      if (stopped) return draw.dispose?.()
      paint.current = draw
      tick(performance.now())
      setReady(true)
    }).catch(() => { if (!stopped) setReady(false) })
    return () => {
      stopped = true
      cancelAnimationFrame(animation)
      paint.current?.dispose?.()
      paint.current = null
    }
  }, [visible, id, size, reduced, paused, simulated, real])

  function rotate(turns) {
    rotation.current = (rotation.current + turns) % 1
    paint.current?.(elapsed.current, rotation.current, sunlight.current)
  }

  return (
    <Box sx={{ position: 'relative', aspectRatio: '1', mixBlendMode: !diametersKm[id] && !figures[id] ? 'screen' : 'normal', pointerEvents: interactive ? 'auto' : 'none', ...sx }}>
      {!ready && <Box component="img" src={markerImageFor(id)} alt="" draggable={false}
        loading={id === 'sol' ? 'eager' : 'lazy'} sx={{ width: '100%', height: '100%', objectFit: 'contain',
          position: 'absolute', inset: 0, ...markerPresentation(id) }} />}
      <Box component="canvas" ref={canvas} aria-hidden={!interactive} tabIndex={interactive ? 0 : undefined}
        aria-label={interactive ? 'Modelo 3D. Arrastra o usa las flechas para cambiar la vista.' : undefined}
        onKeyDown={e => {
          if (!interactive || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return
          e.preventDefault()
          rotate(e.key === 'ArrowLeft' ? 0.05 : -0.05)
        }}
        onPointerDown={e => {
          if (!interactive || e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = e.clientX
        }}
        onPointerMove={e => {
          if (drag.current === null || !e.currentTarget.hasPointerCapture(e.pointerId)) return
          rotate((drag.current - e.clientX) / (e.currentTarget.clientWidth * 1.6))
          drag.current = e.clientX
        }}
        onLostPointerCapture={() => { drag.current = null }}
        sx={{ display: 'block', width: '100%', height: '100%', opacity: ready ? 1 : 0,
          ...(interactive && { cursor: 'grab', touchAction: 'pan-y', '&:active': { cursor: 'grabbing' } }),
          ...(!diametersKm[id] && !figures[id] && { maskImage: 'radial-gradient(closest-side, black 47%, transparent 97%)' }),
          ...(id === 'sol' && { filter: 'drop-shadow(0 0 9px #ffac3377) drop-shadow(0 0 26px #ff832344)' }),
        }} />
    </Box>
  )
}

export default memo(Globe)
