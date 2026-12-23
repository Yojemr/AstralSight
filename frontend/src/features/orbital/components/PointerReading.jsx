import { useEffect, useState } from 'react'
import { Box } from '@mui/material'
import { auKm, unproject, virtualAngle } from '../data/physicalScale'

const au = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 5, minimumFractionDigits: 3 })
const km = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 })

export default function PointerReading({ surface, plane, view, points }) {
  const [cursor, setCursor] = useState(null)
  useEffect(() => {
    const node = surface.current
    let frame, timeout, pointer
    function hide() {
      cancelAnimationFrame(frame)
      clearTimeout(timeout)
      pointer = null
      setCursor(null)
    }
    function update() {
      if (!pointer) return
      const rect = (plane || surface).current.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const x = (pointer.x - rect.left) / rect.width - 0.5
      const y = (pointer.y - rect.top) / rect.height - 0.5
      setCursor({ x, y, width: rect.width, height: rect.height })
    }
    function track(e) {
      pointer = { x: e.clientX, y: e.clientY }
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(update)
      clearTimeout(timeout)
      if (e.pointerType === 'touch') timeout = setTimeout(hide, 3200)
    }
    function leave(e) { if (e.pointerType !== 'touch') hide() }
    node.addEventListener('pointermove', track)
    node.addEventListener('pointerdown', track)
    node.addEventListener('pointerleave', leave)
    node.addEventListener('transitionend', update)
    window.addEventListener('resize', hide)
    return () => {
      clearTimeout(timeout)
      cancelAnimationFrame(frame)
      node.removeEventListener('pointermove', track)
      node.removeEventListener('pointerdown', track)
      node.removeEventListener('pointerleave', leave)
      node.removeEventListener('transitionend', update)
      window.removeEventListener('resize', hide)
    }
  }, [surface, plane])

  if (!cursor) return null
  const { x, y, width, height } = cursor
  let text
  if (view) {
    const p = unproject(points, view, width, height, (x + 0.5) * width, (y + 0.5) * height)
    const close = view.span < auKm / 10
    const format = value => close ? km.format(value) : au.format(value / auKm)
    text = 'X ' + format(p.x) + '  ·  Y ' + format(p.y) + (close ? ' km' : ' UA')
  } else {
    const angle = virtualAngle(x, y)
    if (angle === null) return null
    text = 'Ángulo orbital · ' + (Math.round(angle * 10) % 3600 / 10).toLocaleString('es-CO') + '°'
  }
  return (
    <Box data-chrome="" sx={{ position: 'absolute', pointerEvents: 'none', left: { xs: '50%', md: '4%' },
      translate: { xs: '-50% 0', md: 'none' }, top: { xs: view ? 122 : 66, md: 'auto' }, bottom: { md: view ? 96 : 62 },
      borderLeft: '1px solid #e4bc83', px: 1.25, py: 0.6, bgcolor: '#060606cc', color: '#f4ddbb',
      fontFamily: 'Consolas, monospace', fontSize: { xs: 11, sm: 12 }, whiteSpace: 'nowrap' }}>
      {view && <Box sx={{ color: '#ccc', fontFamily: 'system-ui', mb: 0.25 }}>Plano eclíptico · origen en el Sol</Box>}
      {text}
    </Box>
  )
}
