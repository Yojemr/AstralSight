import { memo } from 'react'
import Box from '@mui/material/Box'
import { twinkle } from '../motion'

const clusters = Array.from({ length: 5 }, (_, group) => (
  Array.from({ length: 12 }, (_, i) => {
    const index = i * 5 + group + 1
    const x = (index * 61.8034) % 100
    const y = (index * 37.159 + Math.sin(index) * 8 + 10) % 100
    return x.toFixed(2) + 'vw ' + y.toFixed(2) + 'svh 1px ' + (i % 3 ? '#fff' : '#ffdaa2')
  }).join(',')
))

export default memo(function NightBackdrop({ wide = false }) {
  return (
    <Box aria-hidden="true" sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      {(wide ? [...clusters, ...clusters] : clusters).map((shadows, index) => (
        <Box key={index} sx={{ ...twinkle, position: 'absolute', left: index >= clusters.length ? '100vw' : 0, width: 1.4, height: 1.4,
          borderRadius: '50%', opacity: 0.55, boxShadow: shadows,
        }} style={{ animationDelay: -index * 1.7 + 's', animationDuration: 4 + index * 0.9 + 's' }} />
      ))}
    </Box>
  )
})
