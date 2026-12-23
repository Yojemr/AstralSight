import { useEffect, useState } from 'react'
import { interpolate, periods, shiftDate } from '../data/orbits'

function createTrip(period, direction, event = null) {
  const start = Date.now()
  return {
    start, end: event?.instant ?? shiftDate(start, period, direction),
    duration: event ? 8000 : period.seconds * 1000, event,
  }
}

export default function useSimulation(suspended) {
  const [now, setNow] = useState(Date.now)
  const [trip, setTrip] = useState(null)
  const [progress, setProgress] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [smoothSpin, setSmoothSpin] = useState(true)
  const [speed, setSpeed] = useState(1)
  const [period, setPeriod] = useState(periods[2])
  const [direction, setDirection] = useState(1)
  const running = playing && progress < 1
  const instant = trip ? interpolate(trip, progress) : now

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!running || suspended || !trip) return
    let previous = performance.now()
    let frame
    function advance(time) {
      const delta = time - previous
      if (delta >= 1000 / 40) {
        previous = time
        if (!document.hidden) setProgress(value => Math.min(1, value + delta * speed / trip.duration))
      }
      frame = requestAnimationFrame(advance)
    }
    function resume() { previous = performance.now() }
    document.addEventListener('visibilitychange', resume)
    frame = requestAnimationFrame(advance)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [running, suspended, speed, trip])

  function prepare(nextPeriod = period, nextDirection = direction, event = null, play = false) {
    setPeriod(nextPeriod)
    setDirection(nextDirection)
    setTrip(createTrip(nextPeriod, nextDirection, event))
    setProgress(0)
    setPlaying(play)
  }

  function live() {
    setNow(Date.now())
    setTrip(null)
    setProgress(0)
    setPlaying(false)
  }

  function toggle() {
    if (progress === 1) setProgress(0)
    setPlaying(!running)
  }

  function seek(value) {
    setPlaying(false)
    setProgress(value)
  }

  return {
    smoothSpin, setSmoothSpin, now, instant, trip, running, progress, speed, setSpeed, period, direction,
    prepare, live, toggle, seek,
  }
}
