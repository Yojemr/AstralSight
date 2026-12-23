import { useEffect, useState } from 'react'
import { Box, Button, IconButton, Stack, Tooltip, useMediaQuery } from '@mui/material'
import { routeIntervals } from '../data/solarRoute'
import CloseRounded from '@mui/icons-material/CloseRounded'
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded'
import PauseRounded from '@mui/icons-material/PauseRounded'
import LabelOutlined from '@mui/icons-material/LabelOutlined'
import AutoAwesomeOutlined from '@mui/icons-material/AutoAwesomeOutlined'

export function EnterContemplation({ onClick }) {
  return (
    <Tooltip title="Modo contemplación">
      <Button aria-label="Modo contemplación" onClick={onClick} size="small"
        sx={{ color: '#f1d4a6', pointerEvents: 'auto', gap: 0.8, minWidth: 40, borderRadius: 8 }}>
        <AutoAwesomeOutlined fontSize="small" />
        <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>Contemplar</Box>
      </Button>
    </Tooltip>
  )
}

export default function Contemplation({ onExit, labels, onLabels, tour, dialogOpen }) {
  const [playing, setPlaying] = useState(false)
  const [idle, setIdle] = useState(false)
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')

  useEffect(() => {
    if (dialogOpen) return
    let timer
    function wake(e) {
      if (e?.key === 'Escape') return onExit()
      if (['Home', 'End', 'ArrowLeft', 'ArrowRight', 'PageDown', 'PageUp'].includes(e?.key)) setPlaying(false)
      if (e?.type === 'wheel' || (e?.type === 'pointerdown' && !e.target.closest('button'))) setPlaying(false)
      setIdle(false)
      clearTimeout(timer)
      timer = setTimeout(() => setIdle(true), 3400)
    }
    const events = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'focusin']
    events.forEach(type => window.addEventListener(type, wake, { passive: true }))
    wake()
    return () => {
      clearTimeout(timer)
      events.forEach(type => window.removeEventListener(type, wake))
    }
  }, [dialogOpen, onExit])

  useEffect(() => {
    if (!playing || dialogOpen || !tour || reduced) return
    let position = window.scrollY
    let direction = 1
    let last = performance.now()
    let frame
    function advance(time) {
      const limit = (document.documentElement.scrollHeight - window.innerHeight) * (routeIntervals - 1) / routeIntervals
      if (position >= limit) direction = -1
      if (position <= 0) direction = 1
      position = Math.min(limit, Math.max(0, position + direction * Math.min(80, time - last) * 0.023))
      last = time
      window.scrollTo(0, position)
      frame = requestAnimationFrame(advance)
    }
    frame = requestAnimationFrame(advance)
    return () => cancelAnimationFrame(frame)
  }, [playing, tour, dialogOpen, reduced])

  return (
    <Stack direction="row" sx={{ position: 'fixed', zIndex: 8, bottom: 22, left: '50%', translate: '-50% 0',
      gap: 0.6, p: 0.65, bgcolor: '#090909cf', border: '1px solid #ffffff27', borderRadius: 8,
      opacity: idle ? 0 : 1, transition: reduced ? 'none' : 'opacity 450ms', pointerEvents: idle ? 'none' : 'auto',
      '&:has(:focus-visible)': { opacity: 1, pointerEvents: 'auto' } }}>
      {tour && !reduced && <IconButton title={playing ? 'Pausar recorrido' : 'Recorrido automático'}
        onClick={() => setPlaying(!playing)}>{playing ? <PauseRounded /> : <PlayArrowRounded />}</IconButton>}
      <IconButton title={labels ? 'Ocultar nombres' : 'Mostrar nombres'} aria-pressed={labels}
        onClick={onLabels}><LabelOutlined /></IconButton>
      <Button onClick={onExit} startIcon={<CloseRounded />} sx={{ px: 2, borderRadius: 6 }}>Salir</Button>
    </Stack>
  )
}
