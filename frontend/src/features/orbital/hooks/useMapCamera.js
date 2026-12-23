import { useCallback, useEffect, useRef, useState } from 'react'
import useMediaQuery from '@mui/material/useMediaQuery'
import { cameraFrame, framing } from '../data/physicalScale'

export default function useMapCamera(points, initial = 'inner') {
  const [view, render] = useState(() => framing(initial))
  const current = useRef(view)
  const destination = useRef(view)
  const frame = useRef(null)
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)', { noSsr: true })

  const move = useCallback(next => {
    cancelAnimationFrame(frame.current)
    current.current = destination.current = typeof next === 'function' ? next(current.current) : next
    render(current.current)
  }, [])

  useEffect(() => {
    if (reduced) move(destination.current)
    return () => cancelAnimationFrame(frame.current)
  }, [reduced, move])

  function fly(next, duration = 850) {
    const end = typeof next === 'function' ? next(destination.current) : next
    if (reduced) return move(end)
    cancelAnimationFrame(frame.current)
    const start = current.current
    destination.current = end
    const began = performance.now()
    function update(time) {
      const progress = (time - began) / duration
      current.current = cameraFrame(start, end, points, progress)
      render(current.current)
      if (progress < 1) frame.current = requestAnimationFrame(update)
    }
    frame.current = requestAnimationFrame(update)
  }

  return { view, move, fly }
}
