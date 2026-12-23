import { memo, useEffect, useState } from 'react'
import { Box, useMediaQuery } from '@mui/material'
import { keyframes } from '@mui/material/styles'

const streak = keyframes({
  '0%': { opacity: 0, transform: 'translateX(-12vw) scaleX(.25)' },
  '14%': { opacity: 0.9 },
  '68%': { opacity: 0.62 },
  '100%': { opacity: 0, transform: 'translateX(62vw) scaleX(1)' },
})
const drift = keyframes({
  '0%': { opacity: 0, transform: 'translate(-15vw, -5vh)' },
  '25%, 70%': { opacity: 0.82 },
  '100%': { opacity: 0, transform: 'translate(50vw, 14vh)' },
})
const appear = keyframes({
  '0%, 100%': { opacity: 0, scale: 0.8 },
  '30%, 70%': { opacity: 0.8, scale: 1 },
})
const turn = keyframes({ to: { transform: 'rotate(1turn)' } })

function AccretionDisc() {
  return (
    <Box sx={{ position: 'relative', width: 'clamp(92px, 13vw, 210px)', aspectRatio: '1',
      rotate: '-18deg', animation: `${appear} 17s ease both` }}>
      <Box sx={{ position: 'absolute', inset: '29%', borderRadius: '50%', bgcolor: 'black',
        boxShadow: '0 0 2px 1px #ffe4b3, 0 0 10px 3px #ff963da6, 0 -6px 25px 2px #f875294f' }} />
      <Box sx={{ position: 'absolute', inset: '-15%', scale: '1 .14', borderRadius: '50%',
        maskImage: 'radial-gradient(closest-side, transparent 24%, black 34%, #0009 50%, transparent 100%)',
        background: 'conic-gradient(#f58538,#fff1c9,#bd5116,#ffbe74,#f58538)',
        animation: `${turn} 6s linear infinite` }} />
      <Box sx={{ position: 'absolute', inset: '30%', borderRadius: '50%',
        background: 'linear-gradient(#000 38%, transparent 54%)' }} />
    </Box>
  )
}

export default memo(function SkyEvents({ active }) {
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [event, setEvent] = useState(null)
  useEffect(() => {
    if (!active || reduced) return
    let timer
    let index = 0
    function next() {
      const kind = ['meteor', 'comet', 'meteor', 'disc'][index++ % 4]
      const duration = { meteor: 1450, comet: 11500, disc: 17000 }[kind]
      setEvent({ kind, duration, left: 10 + Math.random() * (kind === 'disc' ? 64 : 34),
        top: 13 + Math.random() * 41, angle: 12 + Math.random() * 19 })
      timer = setTimeout(() => {
        setEvent(null)
        timer = setTimeout(next, 4000 + Math.random() * 8500)
      }, duration)
    }
    function restart() {
      clearTimeout(timer)
      setEvent(null)
      if (!document.hidden) timer = setTimeout(next, 1900)
    }
    restart()
    document.addEventListener('visibilitychange', restart)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', restart)
    }
  }, [active, reduced])
  if (!active || reduced || !event) return null
  const comet = event.kind === 'comet'
  return (
    <Box aria-hidden="true" data-sky-event={event.kind}
      sx={{ position: 'absolute', pointerEvents: 'none', left: event.left + '%', top: event.top + '%' }}>
      {event.kind === 'disc' ? <AccretionDisc /> : (
        <Box sx={{ rotate: comet ? '0deg' : event.angle + 'deg' }}>
          <Box sx={{ animation: `${comet ? drift : streak} ${event.duration}ms linear both` }}>
            <Box sx={{ position: 'relative', rotate: comet ? '12deg' : '0deg', width: comet ? '19vw' : '12vw',
              height: comet ? 14 : 1.5, borderRadius: '50%', transformOrigin: 'right',
              background: 'linear-gradient(90deg, transparent, #fae5c952 65%, #fffcf1)',
              filter: comet ? 'blur(4px)' : 'drop-shadow(0 0 3px #ffdbad)' }} />
            <Box sx={{ position: 'absolute', right: 0, top: '50%', translate: '50% -50%', width: comet ? 6 : 3,
              aspectRatio: '1', borderRadius: '50%', bgcolor: '#fff', boxShadow: '0 0 7px 2px #ffe4bd' }} />
          </Box>
        </Box>
      )}
    </Box>
  )
})
