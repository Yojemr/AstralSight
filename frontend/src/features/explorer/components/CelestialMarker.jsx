import Globe from './Globe'
import { memo } from 'react'
import Box from '@mui/material/Box'
import ButtonBase from '@mui/material/ButtonBase'
import Typography from '@mui/material/Typography'

const reduceMotion = '@media (prefers-reduced-motion: reduce)'
const markerFocus = '&:has(.atlas-target:hover, .atlas-target.Mui-focusVisible) .atlas-body'

function CelestialMarker({ object, fraction, onSelect, paused }) {
  const imageSize = {
    xs: `min(${Math.round(object.size * 0.62)}px, 51cqw)`,
    sm: `${Math.round(object.size * 0.85)}px`,
    md: `min(${object.size}px, 43svh)`,
  }
  const position = {
    position: 'absolute',
    '--atlas-marker-size': imageSize,
    '--atlas-marker-bottom-gap': { xs: '160px', md: '154px' },
    top: `min(${object.position.y}%, calc(100% - var(--atlas-marker-bottom-gap) - var(--atlas-marker-size) / 2))`,
    left: `${fraction * 100}%`,
    '@media (max-height: 720px)': {
      '--atlas-marker-size': `min(${object.size * 0.8}px, 42cqw, 33svh)`,
      '--atlas-marker-bottom-gap': '170px',
      ...(object.id === 'luna' && { marginLeft: 'min(24cqw, 150px)', top: '35%', '--atlas-marker-size': 'min(13svh, 80px)' }),
      ...(object.id === 'tierra' && { marginLeft: '-6cqw', '--atlas-marker-size': 'min(25svh, 39cqw)' }),
    },
    '@media (max-height: 500px)': {
      '--atlas-marker-size': `min(${object.size * 0.6}px, 26cqw, 27svh)`,
      top: '50%',
      ...(object.id === 'luna' && { top: '45%', marginLeft: '13cqw', '--atlas-marker-size': '12svh' }),
    },
    width: 'var(--atlas-marker-size)',
    aspectRatio: '1',
    translate: '-50% -50%',
  }

  return (
    <Box
      sx={{
        display: 'contents',
        [markerFocus]: { scale: '1.1', rotate: '-3deg', filter: 'brightness(1.12)' },
        [reduceMotion]: { [markerFocus]: { scale: 'none', rotate: 'none' } },
      }}
    >
      <Box className="atlas-body" sx={{ ...position, pointerEvents: 'none',
        transition: 'scale 600ms cubic-bezier(.22,1,.36,1), filter 350ms, rotate 600ms',
        [reduceMotion]: { transition: 'none' },
      }}>
        <Globe id={object.id} paused={paused} size={Math.min(420, Math.round(object.size * 1.35))} sx={{ width: '100%' }} />
      </Box>
      <ButtonBase
        className="atlas-target"
        disableRipple
        aria-label={`Explorar ${object.name}`}
        onClick={() => onSelect(object)}
        sx={{
          ...position,
          zIndex: 1,
          cursor: 'pointer',
          borderRadius: '50%',
          '&.Mui-focusVisible': { outline: '1px solid #eee', outlineOffset: 4 },
          '&:hover .atlas-name, &.Mui-focusVisible .atlas-name': { color: '#ffe0aa', letterSpacing: '0.14em' },
        }}
      >
        <Typography
          component="span"
          className="atlas-name"
          variant="caption"
          sx={{
            position: 'absolute',
            top: object.id === 'saturno' ? '76%' : '97%',
            left: '50%', translate: '-50% 0',
            display: 'inline-flex', alignItems: 'center',
            textShadow: '0 1px 6px #000, 0 1px 15px #000', letterSpacing: '0.09em',
            '&::before': { content: '""', height: '2px', width: '2px', borderRadius: '50%', boxShadow: '0 0 5px 1px #eaca92',
              position: 'absolute', left: '50%', top: 0, bgcolor: '#ffdfb3' },
            color: '#f1f1f1', whiteSpace: 'nowrap', px: 1.2, py: 0.6,
            fontWeight: 500, fontSize: { xs: '0.85rem', sm: '0.96rem' },
            transition: 'color 260ms, letter-spacing 380ms',
            [reduceMotion]: { transition: 'none' },
          }}
        >
          {object.name}
        </Typography>
      </ButtonBase>
    </Box>
  )
}

export default memo(CelestialMarker)
